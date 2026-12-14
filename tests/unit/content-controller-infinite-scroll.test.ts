import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ContentController } from '../../src/content';
import { StorageManager } from '../../src/core/storage';
import { INFINITE_SCROLL_CONFIG } from '../../src/constants';
import { DEFAULT_SETTINGS } from '../../src/types';

describe('ContentController 무한 스크롤 지연 활성화 및 AJAX DOM 교체 복구 검증', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    delete (window as any).location;
    (window as any).location = new URL(
      'https://www.saramin.co.kr/zf_user/jobs/list/domestic'
    );

    vi.spyOn(StorageManager, 'getSettings').mockResolvedValue({
      ...DEFAULT_SETTINGS,
      enableInfiniteScroll: true,
      showJobplanetRating: false,
      showBlindRating: false,
      hideAds: true,
    });
    vi.spyOn(StorageManager, 'getBlockList').mockResolvedValue([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  const renderDomesticListHtml = (cardCount = 10, prefix = '공고') => {
    const cards = Array.from(
      { length: cardCount },
      (_, idx) => `
      <div id="rec-${1000 + idx}" class="list_item">
        <div class="box_item">
          <div class="col company_nm"><a href="#">${prefix}회사${idx}</a></div>
          <div class="col notification_info"><div class="job_tit"><a class="str_tit" href="#">${prefix}제목${idx}</a></div></div>
        </div>
      </div>
    `
    ).join('');

    return `
      <div id="default_list_wrap">
        <section class="list_recruiting">
          <div class="list_body">
            ${cards}
          </div>
        </section>
        <div class="PageBox">
          <span class="BtnType SizeS active">1</span>
          <button class="BtnType SizeS" page="2">2</button>
        </div>
      </div>
    `;
  };

  it('초기 HTML 에 목록과 페이지네이션이 없던 상태(기본 진입 URL)에서 비동기로 DOM 이 삽입되면 지연 활성화되어야 한다', async () => {
    // 1. 초기 진입 시 비어 있는 목록 래퍼만 존재
    document.body.innerHTML = `<div class="recruit_list_renew"></div>`;

    const controller = new ContentController();
    await controller.init();

    // 아직 DOM 이 비어 있으므로 센티넬 미생성
    expect(document.getElementById(INFINITE_SCROLL_CONFIG.SENTINEL_ID)).toBeNull();

    // 2. 이후 검색 패널/비동기 JS 가 실제 목록과 PageBox 를 렌더링
    document.querySelector('.recruit_list_renew')!.innerHTML = renderDomesticListHtml(10, '비동기');
    controller.scanAndFilter();

    // 실패했던 빈 인스턴스가 남아 막지 않고 지연 활성화가 정상 동작해야 한다
    const pageBox = document.querySelector<HTMLElement>('.PageBox');
    expect(pageBox?.style.display).toBe('none');
    expect(document.getElementById(INFINITE_SCROLL_CONFIG.SENTINEL_ID)).not.toBeNull();
  });

  it('MAIN world 의 pushState 이벤트를 감지하지 못한 채 AJAX 로 #default_list_wrap 이 통째 교체되어도 새 PageBox 를 숨기고 센티넬을 재부착해야 한다', async () => {
    delete (window as any).location;
    (window as any).location = new URL(
      'https://www.saramin.co.kr/zf_user/jobs/list/domestic?loc_mcd=104000'
    );
    document.body.innerHTML = `<div class="recruit_list_renew">${renderDomesticListHtml(10, '초기')}</div>`;

    const controller = new ContentController();
    await controller.init();

    const firstPageBox = document.querySelector<HTMLElement>('.PageBox');
    expect(firstPageBox?.style.display).toBe('none');
    const firstSentinel = document.getElementById(INFINITE_SCROLL_CONFIG.SENTINEL_ID);
    expect(firstSentinel).not.toBeNull();

    // 사람인 setJobList() 처럼 #default_list_wrap 내부가 새 HTML 로 통째 교체됨 (이벤트 미발생 가정)
    document.getElementById('default_list_wrap')!.innerHTML = `
      <section class="list_recruiting">
        <div class="list_body">
          ${Array.from({ length: 10 }, (_, idx) => `
            <div id="rec-${2000 + idx}" class="list_item">
              <div class="box_item">
                <div class="col company_nm"><a href="#">교체회사${idx}</a></div>
                <div class="col notification_info"><div class="job_tit"><a class="str_tit" href="#">교체제목${idx}</a></div></div>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
      <div class="PageBox">
        <span class="BtnType SizeS active">1</span>
        <button class="BtnType SizeS" page="2">2</button>
      </div>
    `;

    controller.scanAndFilter();

    const newPageBox = document.querySelector<HTMLElement>('.PageBox');
    expect(newPageBox).not.toBe(firstPageBox);
    expect(newPageBox?.style.display).toBe('none');
    const newSentinel = document.getElementById(INFINITE_SCROLL_CONFIG.SENTINEL_ID);
    expect(newSentinel).not.toBeNull();
    expect(newSentinel?.isConnected).toBe(true);
  });

  it('ISOLATED world 래퍼를 거치지 않고 window.location 이 변경된 경우에도 scanAndFilter() 가 URL 변화를 감지해 재초기화해야 한다', async () => {
    delete (window as any).location;
    (window as any).location = new URL(
      'https://www.saramin.co.kr/zf_user/jobs/list/domestic?loc_mcd=104000'
    );
    document.body.innerHTML = `<div class="recruit_list_renew">${renderDomesticListHtml(10, '서울')}</div>`;

    const controller = new ContentController();
    await controller.init();
    const oldSentinel = document.getElementById(INFINITE_SCROLL_CONFIG.SENTINEL_ID);
    expect(oldSentinel).not.toBeNull();

    // MAIN world pushState 를 모사해 URL 만 바뀌고 DOM 이 교체된 상황 (job-filter-url-change 이벤트 없음)
    delete (window as any).location;
    (window as any).location = new URL(
      'https://www.saramin.co.kr/zf_user/jobs/list/domestic?loc_mcd=101000&sort=RD'
    );
    document.querySelector('.recruit_list_renew')!.innerHTML = renderDomesticListHtml(10, '부산');

    controller.scanAndFilter();

    const pageBox = document.querySelector<HTMLElement>('.PageBox');
    expect(pageBox?.style.display).toBe('none');
    const currentSentinel = document.getElementById(INFINITE_SCROLL_CONFIG.SENTINEL_ID);
    expect(currentSentinel).not.toBeNull();
    expect(currentSentinel).not.toBe(oldSentinel);
  });
});
