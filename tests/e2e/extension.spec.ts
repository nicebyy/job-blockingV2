import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from './fixtures';
import { UI_MESSAGES, POPUP_STATS_CONFIG, SUPPORT_CONFIG, WELCOME_CONFIG } from '../../src/constants';

test.describe('크롬 확장 프로그램 E2E 테스트', () => {
  test('팝업 창(Popup UI)이 정상적으로 렌더링되어야 한다', async ({ page, extensionId }) => {
    await page.goto(`chrome-extension://${extensionId}/src/popup/index.html`);

    // 헤더 타이틀 확인
    await expect(page.locator('h1')).toContainText(UI_MESSAGES.POPUP_TITLE);

    // 기본 모드 (전체 등록 누적 통계) 확인
    await expect(page.locator('.stats-card')).toBeVisible();
    await expect(page.locator('.stat-label').first()).toContainText(POPUP_STATS_CONFIG.TOTAL_LABELS.TOTAL);

    // 현재 페이지 탭 클릭 시 페이지 통계 모드로 전환 확인
    await page.locator('.stats-tab-btn').nth(1).click();
    await expect(page.locator('.stat-label').first()).toContainText(POPUP_STATS_CONFIG.PAGE_LABELS.TOTAL);

    // 빠른 추가 인풋 및 버튼 확인
    await expect(page.locator('.add-input')).toBeVisible();
    await expect(page.locator('.add-btn')).toBeVisible();

    // 무한 스크롤 및 잡플래닛/블라인드 평점 표시 토글 옵션 확인
    await expect(page.locator('.section').first()).toContainText('무한 스크롤 & 자동 채우기');
    await expect(page.locator('.section').first()).toContainText('잡플래닛 평점 표시');
    await expect(page.locator('.section').first()).toContainText('블라인드 평점 표시');

    // 리뷰 유도 배너 및 문의/개인정보처리방침 푸터 링크 확인
    await expect(page.locator('.rating-banner')).toBeVisible();
    await expect(page.locator('.rating-banner-title')).toContainText(SUPPORT_CONFIG.LABELS.RATING_BANNER_TITLE);
    await expect(page.locator('.footer-links')).toContainText(SUPPORT_CONFIG.LABELS.FEEDBACK);
    await expect(page.locator('.footer-links')).toContainText(SUPPORT_CONFIG.LABELS.PRIVACY);
  });

  test('옵션 페이지(Options UI)에서 회사를 차단 목록에 등록하고 삭제할 수 있어야 한다', async ({
    page,
    extensionId,
  }) => {
    await page.goto(`chrome-extension://${extensionId}/src/options/index.html`);

    // 타이틀 확인
    await expect(page.locator('h1')).toContainText(UI_MESSAGES.OPTIONS_TITLE);

    // 회사 등록
    const testCompany = '테스트블랙기업';
    await page.getByPlaceholder('차단할 회사명 입력').fill(testCompany);
    await page.locator('.btn-primary').click();

    // 플랫폼 필터 탭에 '점핏' 탭이 노출되는지 확인
    const jumpitTab = page.locator('.platform-tab-btn', { hasText: '점핏' });
    await expect(jumpitTab).toBeVisible();

    // 목록에 추가되었는지 확인
    await expect(page.locator('.block-list')).toContainText(testCompany);

    // 삭제 버튼 클릭
    await page.locator('.btn-delete').click();

    // 삭제 후 빈 상태가 표시되는지 확인
    await expect(page.locator('.empty-state')).toContainText('등록된 차단 항목이 없습니다');

    // 하단 리뷰 유도 카드 및 피드백/개인정보처리방침 링크 확인
    await expect(page.locator('.options-review-card')).toBeVisible();
    await expect(page.locator('.options-review-card')).toContainText(SUPPORT_CONFIG.LABELS.RATING_BANNER_TITLE);
    await expect(page.locator('.options-footer-links')).toContainText(SUPPORT_CONFIG.LABELS.FEEDBACK);
    await expect(page.locator('.options-footer-links')).toContainText(SUPPORT_CONFIG.LABELS.PRIVACY);
  });

  test('점핏(Jumpit) 페이지에서 잡플래닛 및 블라인드 평점 뱃지가 공고 카드 회사명 옆에 정상 주입되어야 한다', async ({
    page,
  }) => {
    const fixturePath = path.resolve(process.cwd(), 'tests/fixtures/jumpit_positions.html');
    const fixtureHtml = fs.readFileSync(fixturePath, 'utf8');

    // 점핏 실제 Next.js 하이드레이션 청크가 로드되면 픽스처의 SSR DOM 이 라이브 데이터로
    // 교체되어 '와탭랩스' 카드 구성이 달라진다. 청크 로드를 차단해 픽스처 DOM 을 고정한다.
    await page.route('**/_next/static/**/*.js', (route) => route.abort());
    await page.route('https://jumpit.saramin.co.kr/positions?sort=popular', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: fixtureHtml,
      });
    });

    await page.goto('https://jumpit.saramin.co.kr/positions?sort=popular', {
      waitUntil: 'domcontentloaded',
    });

    await page.waitForTimeout(3000);

    const badges = await page.locator('.job-filter-rating-badge').all();
    expect(badges.length).toBeGreaterThan(0);

    // 와탭랩스 카드 평점 뱃지 가시성 및 회사명 옆 인라인 정렬 확인
    const wtableCard = page.locator('.sc-d609d44f-0:has-text("와탭랩스")').first();
    const wrap = wtableCard.locator('.job-filter-ratings-wrap');
    await expect(wrap).toBeVisible();

    // 썸네일 이미지 박스(.img_box) 내부가 아닌 본문(.sc-15ba67b8-0) 영역에 위치하는지 검증
    const insideImgBox = await wtableCard.locator('.img_box .job-filter-ratings-wrap').count();
    expect(insideImgBox).toBe(0);
  });

  test('원티드(Wanted) 채용 목록 페이지에서 잡플래닛 및 블라인드 평점 뱃지가 공고 카드 회사명 옆에 동일 행(가로 인라인)으로 정상 주입되어야 한다', async ({
    page,
  }) => {
    const fixturePath = path.resolve(process.cwd(), 'tests/fixtures/wanted_wdlist.html');
    const fixtureHtml = fs.readFileSync(fixturePath, 'utf8');

    await page.route('**/_next/static/**/*.js', (route) => route.abort());
    await page.route('https://www.wanted.co.kr/wdlist/518/872', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: fixtureHtml,
      });
    });

    await page.goto('https://www.wanted.co.kr/wdlist/518/872', {
      waitUntil: 'domcontentloaded',
    });

    await page.waitForTimeout(3000);

    const badges = await page.locator('.job-filter-rating-badge').all();
    expect(badges.length).toBeGreaterThan(0);

    // 첫 번째 카드(매드업)의 회사명 및 평점 뱃지 가시성 및 가로 인라인 정렬 확인
    const targetCard = page.locator('li:has-text("매드업")').first();
    const wrap = targetCard.locator('.job-filter-ratings-wrap');
    await expect(wrap).toBeVisible();

    // 회사명 요소와 평점 뱃지가 동일 행(같은 Y좌표 라인)에 배치되었는지 검증
    const compBox = await targetCard.locator('span[class*="CompanyNameWithLocationPeriod__company"]').boundingBox();
    const wrapBox = await wrap.boundingBox();
    expect(compBox).not.toBeNull();
    expect(wrapBox).not.toBeNull();
    expect(Math.abs(compBox!.y - wrapBox!.y)).toBeLessThan(6);
  });

  test('팝업 창에서 환경 설정(블러/숨김 모드, 광고 숨김, 무한 스크롤, 평점 토글)을 정상적으로 변경하고 저장할 수 있어야 한다', async ({
    page,
    extensionId,
  }) => {
    await page.goto(`chrome-extension://${extensionId}/src/popup/index.html`);

    // 1. 블러/숨김 모드 토글 (기본: blur)
    const modeSlider = page.locator('.switch .slider').nth(0);
    await expect(page.locator('.toggle-label').first()).toContainText(UI_MESSAGES.TOGGLE_LABELS.MODE_BLUR);
    await modeSlider.click();
    await expect(page.locator('.toggle-label').first()).toContainText(UI_MESSAGES.TOGGLE_LABELS.MODE_HIDE);

    // 2. 광고 숨기기 토글 (기본: true -> checked)
    const adsSlider = page.locator('.switch .slider').nth(1);
    await expect(page.locator('.switch input[type="checkbox"]').nth(1)).toBeChecked();
    await adsSlider.click();
    await expect(page.locator('.switch input[type="checkbox"]').nth(1)).not.toBeChecked();

    // 3. 무한 스크롤 토글 (기본: true -> checked)
    const scrollSlider = page.locator('.switch .slider').nth(2);
    await expect(page.locator('.switch input[type="checkbox"]').nth(2)).toBeChecked();
    await scrollSlider.click();
    await expect(page.locator('.switch input[type="checkbox"]').nth(2)).not.toBeChecked();

    // 4. 잡플래닛 평점 토글 (기본: true -> checked)
    const jpSlider = page.locator('.switch .slider').nth(3);
    await expect(page.locator('.switch input[type="checkbox"]').nth(3)).toBeChecked();
    await jpSlider.click();
    await expect(page.locator('.switch input[type="checkbox"]').nth(3)).not.toBeChecked();

    // 5. 블라인드 평점 토글 (기본: true -> checked)
    const blindSlider = page.locator('.switch .slider').nth(4);
    await expect(page.locator('.switch input[type="checkbox"]').nth(4)).toBeChecked();
    await blindSlider.click();
    await expect(page.locator('.switch input[type="checkbox"]').nth(4)).not.toBeChecked();

    // 새로고침 후에도 변경된 환경 설정이 유지되는지 검증
    await page.reload();
    await expect(page.locator('.toggle-label').first()).toContainText(UI_MESSAGES.TOGGLE_LABELS.MODE_HIDE);
    await expect(page.locator('.switch input[type="checkbox"]').nth(0)).toBeChecked();
    await expect(page.locator('.switch input[type="checkbox"]').nth(1)).not.toBeChecked();
    await expect(page.locator('.switch input[type="checkbox"]').nth(2)).not.toBeChecked();
    await expect(page.locator('.switch input[type="checkbox"]').nth(3)).not.toBeChecked();
    await expect(page.locator('.switch input[type="checkbox"]').nth(4)).not.toBeChecked();
  });

  test('점핏(Jumpit) 페이지에서 [공고숨김] 및 [회사차단] 클릭 시 카드가 숨김/블러 처리되고 차단 집계가 정확히 반영되어야 한다', async ({
    page,
    extensionId,
  }) => {
    const fixturePath = path.resolve(process.cwd(), 'tests/fixtures/jumpit_positions.html');
    const fixtureHtml = fs.readFileSync(fixturePath, 'utf8');

    // 점핏 실제 Next.js 하이드레이션이 픽스처 SSR DOM 을 라이브 데이터로 교체해
    // 테스트 픽스처의 '위볼린' 카드가 사라진다. 청크 로드를 차단해 픽스처 DOM 을 고정한다.
    await page.route('**/_next/static/**/*.js', (route) => route.abort());
    await page.route('https://jumpit.saramin.co.kr/positions?sort=popular', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: fixtureHtml,
      });
    });

    await page.goto('https://jumpit.saramin.co.kr/positions?sort=popular', {
      waitUntil: 'domcontentloaded',
    });

    await page.waitForTimeout(3000);

    // 1. 위볼린 공고 카드 확인
    const weibolinCard = page.locator('.sc-d609d44f-0:has-text("위볼린")').first();
    await expect(weibolinCard).toBeVisible();

    // [공고숨김] 버튼 클릭 (사용자 명시적 의도로 블러 모드와 관계없이 항상 완전 숨김)
    const hideJobBtn = weibolinCard.locator('.job-filter-btn-job');
    await hideJobBtn.click({ force: true });

    // 위볼린 공고 카드가 완전 숨김(hidden) 처리되었는지 확인
    await expect(weibolinCard).toBeHidden();

    // 2. 와탭랩스 공고 카드 (2개 존재) 확인
    const wtableCards = page.locator('.sc-d609d44f-0:has-text("와탭랩스")');
    await expect(wtableCards).toHaveCount(2);

    // 첫 번째 와탭랩스 카드의 [회사차단] 버튼 클릭 (기본 설정인 블러 모드에 따라 흐리게 처리)
    const blockCompanyBtn = wtableCards.first().locator('.job-filter-btn-company');
    await blockCompanyBtn.click({ force: true });

    // 와탭랩스의 모든 카드에 블러 필터 속성이 일괄 적용되었는지 확인
    await expect(wtableCards.first()).toHaveAttribute('data-job-filtered', 'true');
    await expect(wtableCards.first()).toHaveAttribute('data-filter-mode', 'blur');
    await expect(wtableCards.nth(1)).toHaveAttribute('data-job-filtered', 'true');
    await expect(wtableCards.nth(1)).toHaveAttribute('data-filter-mode', 'blur');

    // 3. 팝업 창을 열어서 통계 집계가 정확히 연동되었는지 확인
    const popupPage = await page.context().newPage();
    await popupPage.goto(`chrome-extension://${extensionId}/src/popup/index.html`);

    // 전체 등록 누적 모드 확인: 공고 1건 + 회사 1건 -> 총 2건
    const statValues = popupPage.locator('.stat-value');
    await expect(statValues.nth(0)).toHaveText('2'); // 전체
    await expect(statValues.nth(1)).toHaveText('1'); // 회사 (와탭랩스)
    await expect(statValues.nth(2)).toHaveText('1'); // 공고 (위볼린)

    await popupPage.close();
  });

  test('잡코리아 채용목록에서 [공고숨김/회사차단] 툴바는 마우스를 올린 행에만 보여야 한다', async ({
    page,
  }) => {
    const fixturePath = path.resolve(process.cwd(), 'tests/fixtures/jobkorea_joblist.html');
    const fixtureHtml = fs.readFileSync(fixturePath, 'utf8');

    await page.route('https://www.jobkorea.co.kr/recruit/joblist*', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: fixtureHtml,
      });
    });

    await page.goto('https://www.jobkorea.co.kr/recruit/joblist?menucode=local&localorder=1', {
      waitUntil: 'domcontentloaded',
    });

    // 확장 주입 완료 대기
    const toolbar = page.locator('.job-filter-btn-group');
    await expect(toolbar.first()).toBeAttached({ timeout: 15_000 });

    const rowCount = await page.locator('tr.devloopArea').count();
    expect(rowCount).toBeGreaterThan(0);

    // [회귀 재현 조건] 로그인 세션·배너로 #content 내부에 기업 링크가 존재하는 상황을 만든다.
    // 과거에는 이 링크 때문에 구조 셀렉터가 목록 래퍼(#content)에 매칭되어 전 행 툴바가
    // 상시 노출 + 정적 배치로 흘러내렸다.
    await page.evaluate(() => {
      const content = document.querySelector('#content');
      if (!content) return;
      const banner = document.createElement('div');
      banner.className = 'list-banner';
      banner.innerHTML =
        '<a href="https://www.jobkorea.co.kr/company/12345">기업정보</a>';
      content.insertBefore(banner, content.firstChild);
    });
    // DOM 변경 후 확장의 재스캔(디바운스)이 돌도록 잠시 대기
    await page.waitForTimeout(1200);

    // 1) 어떤 행에도 마우스를 올리지 않은 상태에서는 모든 툴바가 숨겨져 있어야 한다.
    const hidden = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.job-filter-btn-group')).map((el) => {
        const cs = getComputedStyle(el);
        return { opacity: Number(cs.opacity), position: cs.position };
      })
    );
    expect(hidden.length).toBeGreaterThan(0);
    const visibleWithoutHover = hidden.filter((s) => s.opacity > 0.01);
    expect(
      visibleWithoutHover.length,
      `호버하지 않았는데 툴바 ${visibleWithoutHover.length}개가 노출됨 (전 행 상시 노출 회귀)`
    ).toBe(0);

    // 2) 정적 배치로 흘러내리지 않아야 한다 (절대 배치 유지)
    const staticPlaced = hidden.filter((s) => s.position === 'static');
    expect(
      staticPlaced.length,
      `툴바 ${staticPlaced.length}개가 position: static 으로 목록 흐름에 끼어듦`
    ).toBe(0);

    // 3) 특정 행에 호버하면 그 행의 툴바만 노출되어야 한다.
    await page.locator('tr.devloopArea').nth(2).hover();
    await page.waitForTimeout(400);

    const afterHover = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.job-filter-btn-group')).map(
        (el) => Number(getComputedStyle(el).opacity)
      )
    );
    const visibleAfterHover = afterHover.filter((o) => o > 0.01).length;
    expect(
      visibleAfterHover,
      `한 행에만 호버했는데 툴바 ${visibleAfterHover}개가 노출됨`
    ).toBeLessThanOrEqual(2);
    expect(visibleAfterHover).toBeGreaterThanOrEqual(1);

    // 4) 툴바가 제목 텍스트를 덮지 않아야 한다 (자연스러운 위치)
    const overlapsText = await page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll('tr.devloopArea'));
      let hits = 0;
      for (const row of rows) {
        const group = row.querySelector('.job-filter-btn-group');
        if (!group) continue;
        const gr = group.getBoundingClientRect();
        if (gr.width === 0 || gr.height === 0) continue;
        const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const text = (node.nodeValue || '').trim();
          if (!text) continue;
          const parent = node.parentElement;
          if (!parent || group.contains(parent)) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const rect of Array.from(range.getClientRects())) {
            if (rect.width < 2 || rect.height < 2) continue;
            const overlaps = !(
              rect.right <= gr.left ||
              gr.right <= rect.left ||
              rect.bottom <= gr.top ||
              gr.bottom <= rect.top
            );
            if (overlaps) hits++;
          }
        }
      }
      return hits;
    });
    expect(overlapsText, '툴바가 공고 제목/설명 텍스트를 덮고 있음').toBe(0);
  });

  test('최초 설치 환영 및 사용 가이드(Welcome UI) 페이지가 정상 렌더링되고 인터랙티브 데모가 동작해야 한다', async ({
    page,
    extensionId,
  }) => {
    await page.goto(`chrome-extension://${extensionId}/${WELCOME_CONFIG.PAGE_PATH}`);

    await expect(page.locator('h1')).toContainText(WELCOME_CONFIG.LABELS.HERO_TITLE);
    await expect(page.locator('.pin-tip-card')).toContainText(WELCOME_CONFIG.LABELS.PIN_TIP_TITLE);

    // 4단계 가이드 카드 확인
    await expect(page.locator('.step-card')).toHaveCount(WELCOME_CONFIG.STEPS.length);

    // 5대 채용 플랫폼 바로가기 링크 확인
    await expect(page.locator('.platform-card')).toHaveCount(WELCOME_CONFIG.PLATFORMS.length);

    // 인터랙티브 데모 카드 [공고숨김] 클릭 -> 블러 처리 및 초기화 동작 확인
    const demoCard = page.locator('.demo-job-card');
    await expect(demoCard).not.toHaveClass(/is-blocked/);

    await page.locator('.demo-btn-hide').click();
    await expect(demoCard).toHaveClass(/is-blocked/);
    await expect(page.locator('.demo-blocked-notice')).toContainText(WELCOME_CONFIG.LABELS.DEMO_BLOCKED_MSG);

    await page.locator('.demo-reset-inline-btn').click();
    await expect(demoCard).not.toHaveClass(/is-blocked/);
  });

  test('사람인 채용목록의 유사 공고(.similar_recruit) 영역에는 차단 버튼과 평점 뱃지가 주입되지 않아야 한다', async ({
    page,
  }) => {
    const mockSaraminHtml = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><title>사람인 지역별 채용정보</title></head>
      <body>
        <div id="default_list_wrap">
          <section class="list_recruiting">
            <div class="list_body">
              <div id="rec-55586302" class="list_item has_similar_list">
                <div class="box_item">
                  <div class="col company_nm">
                    <a href="/zf_user/company-info/view-inner-recruit?csn=1" class="str_tit">(주)바르미</a>
                  </div>
                  <div class="col notification_info">
                    <div class="job_tit">
                      <a class="str_tit" href="/zf_user/jobs/relay/view?rec_idx=55586302"><span>전략기획 및 전산 담당자 채용</span></a>
                    </div>
                  </div>
                  <div class="col support_info">
                    <p class="support_detail"><span class="date">~ 01/09(토)</span></p>
                  </div>
                </div>
                <div class="similar_recruit" style="display: block;">
                  <strong class="tit">방금 본 공고와 유사해요 2건</strong>
                  <ul class="list_ongoing">
                    <li id="similar_job_0">
                      <span class="corp_name"><a href="/zf_user/jobs/relay/view?rec_idx=55470143" idx="55470143"><span>삼성전자</span></a></span>
                      <h2 class="job_tit"><a href="/zf_user/jobs/relay/view?rec_idx=55470143"><span>유사 공고 1</span></a></h2>
                      <div class="job_condition"><span><a href="#">대구전체</a></span><span>경력</span></div>
                      <div class="job_date"><span class="date">채용시</span><button class="sri_btn_sm">입사지원</button></div>
                    </li>
                    <li id="similar_job_1">
                      <span class="corp_name"><a href="/zf_user/jobs/relay/view?rec_idx=55136476" idx="55136476"><span>네이버</span></a></span>
                      <h2 class="job_tit"><a href="/zf_user/jobs/relay/view?rec_idx=55136476"><span>유사 공고 2</span></a></h2>
                      <div class="job_condition"><span><a href="#">서울전체</a></span><span>신입·경력</span></div>
                      <div class="job_date"><span class="date">~12/25(금)</span><button class="sri_btn_sm">입사지원</button></div>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </div>
      </body>
      </html>
    `;

    await page.route('https://www.saramin.co.kr/zf_user/jobs/list/domestic', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: mockSaraminHtml,
      });
    });

    await page.goto('https://www.saramin.co.kr/zf_user/jobs/list/domestic', {
      waitUntil: 'domcontentloaded',
    });

    // 바깥 메인 공고 카드에는 확장 인라인 버튼 그룹이 주입될 때까지 대기
    const mainCard = page.locator('#rec-55586302');
    await expect(mainCard.locator('> .job-filter-btn-group')).toBeAttached({ timeout: 5000 });

    // 평점 비동기 응답까지 여유 대기 후 유사 공고 내부 검사
    await page.waitForTimeout(2000);

    const similarButtonsCount = await page.locator('.similar_recruit .job-filter-btn-group').count();
    const similarRatingsCount = await page.locator('.similar_recruit .job-filter-ratings-wrap').count();
    const similarFilteredCount = await page.locator('.similar_recruit [data-job-filtered="true"]').count();

    expect(similarButtonsCount).toBe(0);
    expect(similarRatingsCount).toBe(0);
    expect(similarFilteredCount).toBe(0);
  });

  test('사람인 목록 비동기 렌더링 및 MAIN world pushState·AJAX DOM 교체 후에도 페이지네이션이 숨겨지고 무한 스크롤이 동작해야 한다', async ({
    page,
  }) => {
    const buildCardsHtml = (prefix: string, startId: number, count: number) =>
      Array.from(
        { length: count },
        (_, i) => `
          <div id="rec-${startId + i}" class="list_item">
            <div class="box_item">
              <div class="col company_nm"><a href="#" class="str_tit">${prefix}기업${i}</a></div>
              <div class="col notification_info"><div class="job_tit"><a class="str_tit" href="/zf_user/jobs/relay/view?rec_idx=${startId + i}"><span>${prefix}공고${i}</span></a></div></div>
              <div class="col support_info"><p class="support_detail"><span class="date">~12/31</span></p></div>
            </div>
          </div>
        `
      ).join('');

    const initialEmptyHtml = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><title>사람인 지역별 채용정보</title></head>
      <body>
        <div class="recruit_list_renew"></div>
      </body>
      </html>
    `;

    const page2Html = `
      <!DOCTYPE html>
      <html>
      <body>
        <div id="default_list_wrap">
          <section class="list_recruiting">
            <div class="list_body">
              ${buildCardsHtml('2페이지', 9000, 10)}
            </div>
          </section>
        </div>
      </body>
      </html>
    `;

    await page.route('https://www.saramin.co.kr/zf_user/jobs/list/domestic*', (route) => {
      const url = route.request().url();
      if (url.includes('page=2')) {
        route.fulfill({
          status: 200,
          contentType: 'text/html; charset=utf-8',
          body: page2Html,
        });
        return;
      }
      route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: initialEmptyHtml,
      });
    });

    await page.goto('https://www.saramin.co.kr/zf_user/jobs/list/domestic', {
      waitUntil: 'domcontentloaded',
    });

    // 초기 빈 DOM 상태에서 확장이 초기화된 후 비동기로 첫 목록 삽입
    await page.waitForTimeout(800);
    await page.evaluate((cardsHtml) => {
      const renew = document.querySelector('.recruit_list_renew')!;
      renew.innerHTML = `
        <div id="default_list_wrap">
          <section class="list_recruiting">
            <div class="list_body">${cardsHtml}</div>
          </section>
          <div class="PageBox">
            <span class="BtnType SizeS active">1</span>
            <button class="BtnType SizeS" page="2">2</button>
          </div>
        </div>
      `;
    }, buildCardsHtml('1차', 1000, 10));

    // 지연 활성화: PageBox 숨김 + 센티넬 부착 확인
    await expect(page.locator('#job-filter-scroll-sentinel')).toBeAttached({ timeout: 5000 });
    await expect(page.locator('.PageBox')).toHaveCSS('display', 'none');

    // MAIN world pushState + AJAX 로 #default_list_wrap 통째 교체 시뮬레이션
    await page.evaluate((cardsHtml) => {
      history.pushState(null, '', '/zf_user/jobs/list/domestic?loc_mcd=101000&sort=RD');
      const wrap = document.getElementById('default_list_wrap')!;
      wrap.innerHTML = `
        <section class="list_recruiting">
          <div class="list_body">${cardsHtml}</div>
        </section>
        <div class="PageBox">
          <span class="BtnType SizeS active">1</span>
          <button class="BtnType SizeS" page="2">2</button>
        </div>
      `;
    }, buildCardsHtml('필터교체', 2000, 10));

    // 교체된 새 PageBox 도 다시 숨겨지고 센티넬이 재부착되어야 함
    await expect(page.locator('.PageBox')).toHaveCSS('display', 'none', { timeout: 5000 });
    await expect(page.locator('#job-filter-scroll-sentinel')).toBeAttached({ timeout: 5000 });

    // 센티넬을 뷰포트에 노출시켜 2페이지 무한 스크롤 로드 확인
    await page.locator('#job-filter-scroll-sentinel').scrollIntoViewIfNeeded();
    await expect(page.locator('#rec-9000')).toBeAttached({ timeout: 5000 });
  });
});
