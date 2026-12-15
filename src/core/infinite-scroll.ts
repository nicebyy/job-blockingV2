import { SiteAdapter } from '../adapters';
import { INFINITE_SCROLL_CONFIG } from '../constants';

export interface InfiniteScrollOptions {
  adapter: SiteAdapter;
  onCardsAppended: (newCards: HTMLElement[]) => void;
  fetchFn?: typeof fetch;
}

export class InfiniteScrollManager {
  private adapter: SiteAdapter;
  private onCardsAppended: (newCards: HTMLElement[]) => void;
  private fetchFn: typeof fetch;

  private currentPage = 1;
  private isLoading = false;
  private hasMorePages = true;
  private consecutiveAutoRefills = 0;
  /** 연속 fetch 실패 횟수 (무한 재시도 루프 방지용) */
  private consecutiveFailures = 0;

  private sentinelElement: HTMLElement | null = null;
  private loadingIndicator: HTMLElement | null = null;
  private observer: IntersectionObserver | null = null;
  /** init() 시점에 바인딩된 공고 컨테이너 및 페이지네이션 참조 (AJAX DOM 교체 감지용) */
  private boundContainer: HTMLElement | null = null;
  private boundPagination: HTMLElement | null = null;

  /** destroy() 이후 늦게 도착한 비동기 작업이 DOM 을 건드리지 않도록 하는 플래그 */
  private destroyed = false;
  /** 진행 중인 fetch 를 취소하기 위한 컨트롤러 */
  private currentController: AbortController | null = null;
  /** 삭제 시 정리해야 하는 대기 타이머 (딜레이 / 타임아웃) */
  private pendingTimers: Set<ReturnType<typeof setTimeout>> = new Set();
  /**
   * 직전에 "성공적으로" 요청했던 페이지 URL.
   * 페이지네이션 링크가 stale 하여 같은 페이지를 계속 재요청하는 루프를 감지하는 안전장치.
   * (실패 후 재시도는 정상 동작이므로 성공한 요청만 기록한다)
   */
  private lastSuccessfulUrl: string | null = null;
  /** 센티넬의 마지막 교차 상태 (로딩 완료 후 누락된 트리거 재확인용) */
  private sentinelIntersecting = false;
  /** 바닥에 머문 채 연속 자동 로딩한 횟수 (서버 보호 — 한도 도달 시 잠시 쉬었다 재개) */
  private consecutiveIntersectionLoads = 0;
  /** 센티넬 재확인 예약 타이머 */
  private pendingRefillTimer: ReturnType<typeof setTimeout> | null = null;
  /** 직전 fetch 요청 시각 (요청 간 최소 간격 강제로 WAF Rate Limiting 예방) */
  private lastFetchTimestamp = 0;

  constructor(options: InfiniteScrollOptions) {
    this.adapter = options.adapter;
    this.onCardsAppended = options.onCardsAppended;
    this.fetchFn = options.fetchFn || (typeof window !== 'undefined' ? window.fetch.bind(window) : fetch);
  }

  public init(): boolean {
    if (!this.adapter.supportsInfiniteScroll) {
      return false;
    }

    const container = this.adapter.getCardListContainer?.(document);
    if (!container) {
      return false;
    }

    // 기존 페이지네이션 UI 숨기기
    const pagination = this.adapter.getPaginationElement?.(document);
    if (!pagination) {
      // 페이지네이션 요소가 없는 페이지(정적/단일 페이지)에서는 무한 스크롤 비활성화
      return false;
    }
    pagination.style.display = 'none';
    this.boundContainer = container;
    this.boundPagination = pagination;

    // [중요] ?page=N / ?recruitPage=N 처럼 페이지가 지정된 URL 로 진입한 경우,
    // 1페이지부터 다시 받아오면 중복 공고만 쌓이고 목록이 이어지지 않는다.
    // 어댑터가 알려주는 현재 페이지 번호에서 이어서 로딩한다.
    const detectedPage = this.adapter.getCurrentPageNumber?.(document);
    if (typeof detectedPage === 'number' && Number.isFinite(detectedPage) && detectedPage > 0) {
      this.currentPage = detectedPage;
    }

    // 센티넬 및 로딩 인디케이터 생성
    this.setupSentinel(container);
    return true;
  }

  private setupSentinel(container: HTMLElement): void {
    if (typeof document === 'undefined') return;

    // [중요] 확장 리로드 / SPA 전환 / URL 변경 등으로 매니저가 다시 생성되면
    // 이전 인스턴스가 남긴 인디케이터·센티넬이 DOM 에 그대로 남아 누적된다.
    // 그중 하나라도 is-active 상태로 남으면 스피너가 "영구히 도는" 것처럼 보인다.
    // 새로 만들기 전에 동일 ID 의 잔여 요소를 제거한다.
    document.getElementById(INFINITE_SCROLL_CONFIG.LOADING_INDICATOR_ID)?.remove();
    document.getElementById(INFINITE_SCROLL_CONFIG.SENTINEL_ID)?.remove();

    // 로딩 인디케이터 (표시 여부는 CSS 의 .is-active 상태 클래스로만 제어한다)
    const indicator = document.createElement('div');
    indicator.id = INFINITE_SCROLL_CONFIG.LOADING_INDICATOR_ID;
    indicator.className = 'job-filter-infinite-loading';
    indicator.setAttribute('role', 'status');
    indicator.setAttribute('aria-live', 'polite');
    indicator.setAttribute('aria-hidden', 'true');
    indicator.innerHTML = `
      <div class="job-filter-spinner"></div>
      <span>${INFINITE_SCROLL_CONFIG.LABELS.LOADING}</span>
    `;
    this.loadingIndicator = indicator;

    // 바닥 감지용 센서
    const sentinel = document.createElement('div');
    sentinel.id = INFINITE_SCROLL_CONFIG.SENTINEL_ID;
    sentinel.style.height = '10px';
    sentinel.style.margin = '20px 0';
    this.sentinelElement = sentinel;

    let targetParent: HTMLElement = container;
    if (container.tagName.toUpperCase() === 'TBODY' || container.tagName.toUpperCase() === 'TABLE') {
      const tableWrapper = container.closest<HTMLElement>('.tplList, .lists-wrap, .lists-cnt');
      targetParent =
        tableWrapper || container.closest('table')?.parentElement || container.parentElement || container;
    } else {
      targetParent = container.parentElement || container;
    }
    targetParent.appendChild(indicator);
    targetParent.appendChild(sentinel);

    if (typeof IntersectionObserver !== 'undefined') {
      this.observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;

          // [중요] 교차 상태는 "변화할 때만" 콜백이 온다.
          // 로딩 중에는 센티넬이 화면 안에 계속 머무르므로(isIntersecting === true 유지)
          // 로딩이 끝난 뒤에도 다시 콜백이 오지 않아, 사용자가 바닥에 머무르면
          // 다음 페이지가 영원히 로딩되지 않는 "스크롤 정지"가 발생한다.
          // 따라서 마지막 교차 상태를 기억해 두고 로딩 종료 후 스스로 재확인한다.
          this.sentinelIntersecting = entry.isIntersecting;
          if (!entry.isIntersecting) {
            // 화면 밖으로 나가면 재확인 연쇄 카운트를 초기화한다
            this.consecutiveIntersectionLoads = 0;
            return;
          }

          if (!this.isLoading && this.hasMorePages) {
            this.consecutiveAutoRefills = 0; // 유저 스크롤 시 카운트 리셋
            this.loadNextPage(false);
          }
        },
        { rootMargin: INFINITE_SCROLL_CONFIG.ROOT_MARGIN }
      );
      this.observer.observe(sentinel);
    }
  }

  /**
   * 로딩이 끝난 뒤 센티넬이 여전히 화면 안(여유 영역 포함)에 있으면 다음 페이지 로딩을 이어간다.
   *
   * IntersectionObserver 는 교차 상태가 "바뀔 때만" 이벤트를 주므로, 로딩 중에 센티넬이
   * 계속 보이는 상태(사용자가 바닥에 머무르는 경우)에서는 로딩 완료 후 이벤트가 오지 않는다.
   * 이 메서드가 그 누락된 트리거를 메운다.
   *
   * 서버 보호를 위해 연속 자동 로딩 횟수에 한도를 두되, 한도에 도달하면 영구 정지하지 않고
   * 더 긴 휴지 시간을 둔 뒤 다시 이어간다(사용자는 "잠깐 멈췄다 이어짐"으로 인지).
   */
  private scheduleIntersectionRefill(): void {
    if (this.destroyed || !this.hasMorePages || this.isLoading) return;
    if (!this.sentinelIntersecting || !this.sentinelElement) return;
    if (this.pendingRefillTimer) return;

    const reachedBatchLimit =
      this.consecutiveIntersectionLoads >= INFINITE_SCROLL_CONFIG.MAX_CONSECUTIVE_FETCHES;

    const delayMs = reachedBatchLimit
      ? INFINITE_SCROLL_CONFIG.INTERSECTION_REFILL_COOLDOWN_MS
      : INFINITE_SCROLL_CONFIG.INTERSECTION_REFILL_DELAY_MS;

    const timer = setTimeout(() => {
      this.pendingRefillTimer = null;
      this.pendingTimers.delete(timer);
      if (this.destroyed || this.isLoading || !this.hasMorePages) return;
      if (!this.sentinelIntersecting) return;

      if (reachedBatchLimit) {
        // 휴지 시간이 지나면 배치 카운터를 리셋하고 이어서 로딩한다
        this.consecutiveIntersectionLoads = 0;
      }
      this.consecutiveIntersectionLoads++;
      this.loadNextPage(false);
    }, delayMs);
    this.pendingRefillTimer = timer;
    this.pendingTimers.add(timer);
  }

  /**
   * 화면에 남은 유효 공고 개수에 따라 자동으로 빈자리 채우기 (Auto-Refill)
   */
  public async checkAndAutoRefill(visibleCount: number): Promise<boolean> {
    if (!this.hasMorePages || this.isLoading) {
      return false;
    }

    // 화면에 남은 유효 공고가 기준치 미만이고, 최대 연속 탐색 한도 내인 경우
    if (
      visibleCount < INFINITE_SCROLL_CONFIG.MIN_VISIBLE_CARDS &&
      this.consecutiveAutoRefills < INFINITE_SCROLL_CONFIG.MAX_CONSECUTIVE_FETCHES
    ) {
      this.consecutiveAutoRefills++;
      return await this.loadNextPage(true);
    }

    return false;
  }

  /**
   * 요청의 고유 키(URL + 메서드 + body)를 만든다.
   * 잡코리아처럼 URL 은 고정이고 POST body 의 page 로 구분되는 사이트도 정확히 구분하기 위함.
   */
  private buildRequestKey(url: string, options?: RequestInit): string {
    const method = (options?.method || 'GET').toUpperCase();
    const body = typeof options?.body === 'string' ? options.body : '';
    return `${method} ${url}${body ? ` | ${body}` : ''}`;
  }

  /**
   * 다음 페이지 URL/요청을 계산하고, 같은 페이지를 반복 요청하려는지 검사한다.
   * @returns 유효한 요청이면 { url, options, key }, 그렇지 않으면 null
   */
  private resolveNextRequest(): { url: string; options?: RequestInit; key: string } | null {
    const nextRequest = this.adapter.getNextPageRequest
      ? this.adapter.getNextPageRequest(document, this.currentPage)
      : null;
    const nextUrl = nextRequest?.url || this.adapter.getNextPageUrl?.(document, this.currentPage);

    if (!nextUrl) {
      return null;
    }

    const key = this.buildRequestKey(nextUrl, nextRequest?.options);

    // [중요] 페이지네이션 링크가 stale 하여 "이미 받아온 페이지"를 다시 요청하는 경우,
    // 중복 공고만 반환되므로 신규 카드 0개로 조용히 종료되거나 같은 요청을 무한 반복하게 된다.
    // (예: 사람인 목록의 "다음" 버튼은 1페이지 DOM 에서 항상 page=11 을 가리킨다)
    if (this.lastSuccessfulUrl !== null && key === this.lastSuccessfulUrl) {
      console.warn(
        '[JobFilter] 다음 페이지 URL 이 직전에 성공한 요청과 동일하여 무한 스크롤을 종료합니다:',
        nextUrl
      );
      return null;
    }

    return { url: nextUrl, options: nextRequest?.options, key };
  }

  /**
   * 다음 페이지의 공고를 백그라운드에서 fetch하여 현재 목록에 추가
   * @param isAutoRefill 화면 내 유효 공고 부족으로 인한 연속 자동 리필 여부 (서버 보호용 딜레이 적용)
   */
  public async loadNextPage(isAutoRefill = false): Promise<boolean> {
    if (this.isLoading || !this.hasMorePages || this.destroyed) {
      return false;
    }

    const nextRequest = this.resolveNextRequest();
    if (!nextRequest) {
      this.hasMorePages = false;
      this.destroy();
      return false;
    }

    const nextUrl = nextRequest.url;

    this.isLoading = true;
    this.setLoadingVisible(true);

    try {
      // 딜레이 적용 + 최소 요청 간격(MIN_REQUEST_INTERVAL_MS) 강제로 WAF Rate Limiting 예방
      const baseDelay = isAutoRefill
        ? INFINITE_SCROLL_CONFIG.AUTO_REFILL_DELAY_MS
        : INFINITE_SCROLL_CONFIG.FETCH_DELAY_MS;
      const elapsed =
        this.lastFetchTimestamp > 0 ? Date.now() - this.lastFetchTimestamp : Infinity;
      const throttleDelay =
        this.lastFetchTimestamp > 0
          ? Math.max(0, INFINITE_SCROLL_CONFIG.MIN_REQUEST_INTERVAL_MS - elapsed)
          : 0;
      const delayMs = Math.max(baseDelay, throttleDelay);

      if (delayMs > 0) {
        await new Promise((resolve) => {
          const timer = setTimeout(() => {
            this.pendingTimers.delete(timer);
            resolve(undefined);
          }, delayMs);
          this.pendingTimers.add(timer);
        });
      }

      // 딜레이 대기 중 destroy() 되었다면 즉시 중단 (파괴된 매니저가 DOM 을 건드리는 것을 방지)
      if (this.destroyed) {
        return false;
      }

      // 타임아웃 적용 (서버 묵묵부답/WAF 방어벽 무한 행잉 방지)
      // 주의: 타임아웃 타이머는 response.text() 까지 유지해야 body 지연 응답에도 적용된다
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      this.currentController = controller;
      const timeoutId = controller
        ? setTimeout(() => controller.abort(), INFINITE_SCROLL_CONFIG.FETCH_TIMEOUT_MS)
        : null;
      if (timeoutId) this.pendingTimers.add(timeoutId);

      let htmlText: string;
      let responseStatus: number;
      try {
        const headers = {
          ...INFINITE_SCROLL_CONFIG.DEFAULT_HEADERS,
          ...(nextRequest?.options?.headers || {}),
        };

        this.lastFetchTimestamp = Date.now();
        const response = await this.fetchFn(nextUrl, {
          ...nextRequest?.options,
          headers,
          signal: controller?.signal,
        });
        responseStatus = response.status;

        // WAF 차단 페이지는 200 OK 또는 403/429 등으로 반환될 수 있으므로 본문 확보
        try {
          htmlText = await response.text();
        } catch {
          htmlText = '';
        }
        this.lastFetchTimestamp = Date.now();

        // 429 / 403 등 HTTP 상태 기반 명백한 WAF 차단 선제 검사
        if (this.isHttpWafBlocked(htmlText, responseStatus)) {
          console.warn(
            '[JobFilter] 웹 방화벽(WAF) 보안 정책에 의해 요청이 차단되어 무한 스크롤을 즉시 중단합니다:',
            nextUrl
          );
          this.hasMorePages = false;
          this.showWafFailure();
          this.restorePagination();
          this.destroy();
          return false;
        }

        if (!response.ok) {
          throw new Error(`Fetch failed with status ${response.status}`);
        }

        // fetch 완료 후에도 파괴되었으면 중단
        if (this.destroyed) {
          return false;
        }
      } finally {
        if (timeoutId) {
          clearTimeout(timeoutId);
          this.pendingTimers.delete(timeoutId);
        }
        this.currentController = null;
      }

      const parser = new DOMParser();
      const parsedDoc = parser.parseFromString(htmlText, 'text/html');

      const nextCards = this.adapter.getJobCardElements(parsedDoc);
      if (!nextCards || nextCards.length === 0) {
        // 200 OK 응답인데 카드가 0개일 때만 본문 내 WAF 차단 문구 검사 (정상 목록 내 '방화벽' 단어 오탐 방지)
        if (this.isBodyWafBlocked(htmlText)) {
          console.warn(
            '[JobFilter] 웹 방화벽(WAF) 보안 정책에 의해 요청이 차단되어 무한 스크롤을 즉시 중단합니다:',
            nextUrl
          );
          this.hasMorePages = false;
          this.showWafFailure();
          this.restorePagination();
          this.destroy();
          return false;
        }
        this.hasMorePages = false;
        this.destroy();
        return false;
      }

      const currentContainer = this.adapter.getCardListContainer?.(document);
      if (!currentContainer) {
        // [중요] 여기서 그냥 return false 하면 실패 카운터가 증가하지 않아,
        // finally 의 scheduleIntersectionRefill 이 곧바로 재요청 → 또 컨테이너 없음 →
        // 재요청 ... 을 영구 반복한다. 스피너가 꺼지지 않고 계속 도는 직접 원인이었다.
        // 컨테이너 소실은 "복구 불가능한 실패"로 취급해 무한 스크롤을 종료한다.
        throw new Error('Card list container disappeared');
      }

      // 기존 공고 중 중복 검사 (이미 DOM에 존재하는 공고는 중복 추가하지 않음)
      const existingCards = this.adapter.getJobCardElements(document);
      const existingKeys = new Set(
        existingCards
          .map((c) => {
            const parsed = this.adapter.parseCard(c);
            return parsed?.jobId || (parsed ? `${parsed.companyName}:::${parsed.title}` : null);
          })
          .filter(Boolean)
      );

      // 카드 요소들을 현재 문서에 복제/추가 (DocumentFragment 일괄 삽입으로 Reflow 최소화)
      const fragment = document.createDocumentFragment();
      const importedCards: HTMLElement[] = [];
      for (const card of nextCards) {
        const parsed = this.adapter.parseCard(card);
        const key = parsed?.jobId || (parsed ? `${parsed.companyName}:::${parsed.title}` : null);
        if (key && existingKeys.has(key)) {
          continue;
        }
        if (key) {
          existingKeys.add(key);
        }

        const imported = document.importNode(card, true);
        fragment.appendChild(imported);
        importedCards.push(imported);
      }

      // DOM 반영 직전 마지막 확인 — 파괴되었으면 추가하지 않고 종료
      if (this.destroyed) {
        return false;
      }

      // 신규 추가된 카드가 0개라면 (동일 페이지 재반환 혹은 마지막 페이지 도달)
      if (importedCards.length === 0) {
        this.hasMorePages = false;
        this.destroy();
        return false;
      }

      currentContainer.appendChild(fragment);

      this.currentPage++;
      // 성공한 요청을 기록해, 같은 페이지를 반복 요청하는 stale 페이지네이션 루프를 감지한다
      this.lastSuccessfulUrl = nextRequest.key;
      // 성공적으로 페이지를 받아왔으므로 연속 실패 카운터를 초기화한다
      this.consecutiveFailures = 0;
      this.onCardsAppended(importedCards);
      return true;
    } catch (error) {
      // [중요] 실패를 그대로 두면 센티넬이 화면에 남아 IntersectionObserver 가
      // 즉시 재요청 → 실패 → 재요청을 무한 반복한다. 스피너가 영구히 도는
      // "무한 대기" 현상의 직접 원인이다. 연속 실패 횟수를 세어 한도를 넘으면
      // 무한 스크롤을 종료(destroy)하고 사용자에게 실패를 알린다.
      this.consecutiveFailures++;
      if (!this.destroyed) {
        console.warn(
          `[JobFilter] 다음 페이지 로딩 실패 (${this.consecutiveFailures}/${INFINITE_SCROLL_CONFIG.MAX_CONSECUTIVE_FAILURES}):`,
          error
        );
      }

      if (this.consecutiveFailures >= INFINITE_SCROLL_CONFIG.MAX_CONSECUTIVE_FAILURES) {
        if (!this.destroyed) {
          this.hasMorePages = false;
          this.showLoadFailure();
          this.restorePagination();
          this.destroy();
        }
      }
      return false;
    } finally {
      this.isLoading = false;
      this.setLoadingVisible(false);
      // 로딩 중 센티넬이 계속 화면 안에 있었던 경우 IntersectionObserver 이벤트가
      // 다시 오지 않으므로(=스크롤 정지), 여기서 다음 페이지 로딩을 이어준다.
      this.scheduleIntersectionRefill();
    }
  }

  /**
   * 연속 실패로 무한 스크롤을 포기할 때, 사용자가 "왜 더 안 불러오지?" 하고
   * 헤매지 않도록 명시적 안내 문구를 남긴다.
   */
  private showLoadFailure(): void {
    if (!this.loadingIndicator || typeof document === 'undefined') return;

    const host = this.loadingIndicator.parentElement;
    if (!host) return;

    const notice = document.createElement('div');
    notice.className = INFINITE_SCROLL_CONFIG.FAILURE_NOTICE_CLASS;
    notice.textContent = INFINITE_SCROLL_CONFIG.LABELS.LOAD_FAILURE;
    host.insertBefore(notice, this.loadingIndicator);
  }

  /**
   * 웹 방화벽(WAF) 보안 정책 차단 감지 시 전용 안내 문구를 노출
   */
  private showWafFailure(): void {
    if (!this.loadingIndicator || typeof document === 'undefined') return;

    const host = this.loadingIndicator.parentElement;
    if (!host) return;

    const notice = document.createElement('div');
    notice.className = `${INFINITE_SCROLL_CONFIG.FAILURE_NOTICE_CLASS} job-filter-waf-notice`;
    notice.textContent = INFINITE_SCROLL_CONFIG.LABELS.WAF_FAILURE;
    host.insertBefore(notice, this.loadingIndicator);
  }

  /**
   * WAF 차단이나 연속 오류로 무한 스크롤이 중단될 때 사용자가 페이지 번호로
   * 직접 이동할 수 있도록 숨겨 두었던 원본 페이지네이션을 다시 표시한다.
   */
  private restorePagination(): void {
    if (this.boundPagination && this.boundPagination.isConnected) {
      this.boundPagination.style.display = '';
    }
  }

  /**
   * HTTP 상태 코드(429, 403) 기반 명백한 웹 방화벽(WAF) 차단 여부를 감지
   */
  private isHttpWafBlocked(text: string, status: number): boolean {
    if (status === 429) {
      return true;
    }
    if (status === 403) {
      const lower = text.toLowerCase();
      return (
        lower.includes('forbidden') ||
        lower.includes('firewall') ||
        lower.includes('방화벽') ||
        text.length < 5000 ||
        this.isBodyWafBlocked(text)
      );
    }
    return false;
  }

  /**
   * 200 OK 등으로 반환된 응답 본문 내 WAF 차단 전용 문구 포함 여부를 감지
   * (공고 카드가 0개일 때만 호출해 정상 채용 공고 내 '방화벽' 단어 오탐을 차단한다)
   */
  private isBodyWafBlocked(text: string): boolean {
    if (!text) return false;
    const lower = text.toLowerCase();
    return INFINITE_SCROLL_CONFIG.WAF_BLOCK_KEYWORDS.some((keyword) =>
      lower.includes(keyword.toLowerCase())
    );
  }

  private setLoadingVisible(visible: boolean): void {
    if (!this.loadingIndicator) return;
    // [중요] 인라인 style.display 대신 상태 클래스로 제어한다.
    // CSS 에 `display: flex !important` 가 걸려 있으면 인라인 일반 선언은 무시되므로
    // (캐스케이드: !important > 인라인 일반) 스피너가 유휴 상태에서도 항상 보이는 버그가 있었다.
    this.loadingIndicator.classList.toggle(INFINITE_SCROLL_CONFIG.LOADING_ACTIVE_CLASS, visible);
    this.loadingIndicator.setAttribute('aria-hidden', visible ? 'false' : 'true');
  }

  public destroy(): void {
    // 이후 도착하는 비동기 결과가 DOM 을 건드리지 않도록 먼저 플래그를 세운다
    this.destroyed = true;

    // 센티넬 재확인 예약 취소
    if (this.pendingRefillTimer) {
      clearTimeout(this.pendingRefillTimer);
      this.pendingTimers.delete(this.pendingRefillTimer);
      this.pendingRefillTimer = null;
    }
    this.sentinelIntersecting = false;

    // 진행 중인 fetch 취소
    if (this.currentController) {
      try {
        this.currentController.abort();
      } catch {
        // abort 미지원/이미 종료된 경우 무시
      }
      this.currentController = null;
    }

    // 대기 중인 타이머 정리 (딜레이/타임아웃)
    for (const timer of this.pendingTimers) {
      clearTimeout(timer);
    }
    this.pendingTimers.clear();

    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.sentinelElement) {
      this.sentinelElement.remove();
      this.sentinelElement = null;
    }
    if (this.loadingIndicator) {
      this.loadingIndicator.remove();
      this.loadingIndicator = null;
    }
  }

  /**
   * AJAX 필터/정렬 변경 등으로 목록 컨테이너나 페이지네이션 DOM 이 새 요소로 교체되었거나,
   * 활성 상태의 센티넬·페이지네이션 숨김 연결이 깨졌는지 확인한다.
   *
   * - 동일 DOM 에서 WAF/오류/마지막 페이지로 destroy() 된 경우에는 false 를 반환하여
   *   무한 재기동 루프를 방지한다.
   */
  public hasBindingChanged(doc: Document = document): boolean {
    if (!this.boundContainer || !this.boundPagination) {
      return true;
    }

    const currentContainer = this.adapter.getCardListContainer?.(doc) || null;
    const currentPagination = this.adapter.getPaginationElement?.(doc) || null;

    if (!currentContainer || !currentPagination) {
      return false;
    }

    if (currentContainer !== this.boundContainer || currentPagination !== this.boundPagination) {
      return true;
    }

    if (!this.destroyed) {
      if (this.sentinelElement && !this.sentinelElement.isConnected) {
        return true;
      }
      if (currentPagination.style.display !== 'none') {
        return true;
      }
    }

    return false;
  }

  public isDestroyed(): boolean {
    return this.destroyed;
  }

  public getCurrentPage(): number {
    return this.currentPage;
  }

  public getIsLoading(): boolean {
    return this.isLoading;
  }
}
