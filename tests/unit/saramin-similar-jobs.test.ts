import { describe, it, expect, beforeEach } from 'vitest';
import { SaraminAdapter } from '../../src/adapters/saramin';
import { RATING_BADGE_CONFIG, INLINE_BUTTON_CONFIG } from '../../src/constants';
import { FilterEngine } from '../../src/core/filter-engine';
import { BlockItem, DEFAULT_SETTINGS, CompanyRatingInfo, JobCardInfo } from '../../src/types';

describe('사람인 최근 본 공고 하단 "유사해요"(.similar_recruit) 공고 제외 검증', () => {
  let adapter: SaraminAdapter;

  beforeEach(() => {
    adapter = new SaraminAdapter();
  });

  const sampleSimilarHtml = `
    <div class="list_item has_similar_list">
      <div class="box_item">
        <div class="col company_nm"><a href="#">(주)소프트아이텍</a></div>
        <div class="col notification_info"><a class="str_tit" href="/zf_user/jobs/relay/view?rec_idx=55586302">SW 개발자 모집</a></div>
      </div>
      <div class="similar_recruit" style="display: block;">
        <strong class="tit">방금 본 공고와 <b class="color_blue">유사</b>해요!</strong>
        <ul class="list_ongoing ScrollBar">
          <li id="similar_job_0">
            <span class="corp_name">
              <a href="/zf_user/jobs/relay/view?rec_idx=55470143" idx="55470143">
                <span>(주)텍드원</span>
              </a>
            </span>
            <h2 class="job_tit">
              <a href="/zf_user/jobs/relay/view?rec_idx=55470143">
                <span>JAVA JSP Springframe egov WEB/APP 경력[경기/안양]</span>
              </a>
            </h2>
            <div class="job_condition">
              <span><a href="#">서울전체</a>, <a href="#">경기 경기전체</a></span>
              <span>경력3년↑</span>
            </div>
            <div class="job_date">
              <span class="date">~11.27(금)</span>
              <button class="sri_btn_sm"><span class="sri_btn_immediately">입사지원</span></button>
            </div>
          </li>
          <li id="similar_job_1" class="list_item item_recommend">
            <span class="corp_name">
              <a href="/zf_user/jobs/relay/view?rec_idx=55136476" idx="55136476">
                <span>(주)누리어시스템</span>
              </a>
            </span>
            <h2 class="job_tit">
              <a href="/zf_user/jobs/relay/view?rec_idx=55136476">
                <span>[금융SI] Java, jsp 정규직 웹개발자 채용</span>
              </a>
            </h2>
            <div class="job_condition">
              <span><a href="#">서울전체</a>, <a href="#">강남구</a></span>
              <span>경력3~20년</span>
            </div>
            <div class="job_date">
              <span class="date">~11.26(목)</span>
              <button class="sri_btn_sm"><span class="sri_btn_immediately">입사지원</span></button>
            </div>
          </li>
        </ul>
      </div>
    </div>
  `;

  it('getJobCardElements()는 바깥 메인 공고 카드만 추출하고 .similar_recruit 내부 유사 공고는 제외해야 한다', () => {
    const container = document.createElement('div');
    container.innerHTML = sampleSimilarHtml;

    const cards = adapter.getJobCardElements(container);
    // 바깥 .list_item 1개만 추출되어야 함 (.similar_recruit 내부에 list_item/item_recommend 클래스가 있어도 제외)
    expect(cards.length).toBe(1);
    expect(cards[0].classList.contains('has_similar_list')).toBe(true);

    const similarCards = cards.filter((el) => el.closest('.similar_recruit'));
    expect(similarCards.length).toBe(0);
  });

  it('parseCard()와 getCompanyElement()에 유사 공고 요소를 직접 전달해도 null을 반환해야 한다', () => {
    const container = document.createElement('div');
    container.innerHTML = sampleSimilarHtml;

    const li0 = container.querySelector<HTMLElement>('#similar_job_0')!;
    const li1 = container.querySelector<HTMLElement>('#similar_job_1')!;

    expect(adapter.parseCard(li0)).toBeNull();
    expect(adapter.parseCard(li1)).toBeNull();
    expect(adapter.getCompanyElement(li0)).toBeNull();
    expect(adapter.getCompanyElement(li1)).toBeNull();
  });

  it('유사 공고 요소에 injectInlineButton()과 injectRatingBadge()를 호출해도 버튼과 평점 뱃지가 주입되지 않아야 한다', () => {
    const container = document.createElement('div');
    container.innerHTML = sampleSimilarHtml;

    const li0 = container.querySelector<HTMLElement>('#similar_job_0')!;
    const fakeCardInfo: JobCardInfo = {
      cardElement: li0,
      companyName: '(주)텍드원',
      title: 'JAVA JSP Springframe egov WEB/APP 경력[경기/안양]',
      isAd: false,
      jobId: '55470143',
    };

    const ratingInfo: CompanyRatingInfo = {
      companyName: '(주)텍드원',
      rating: 3.2,
      platform: 'jobplanet',
      status: 'found',
      companyId: 99999,
      cachedAt: Date.now(),
    };

    adapter.injectRatingBadge(fakeCardInfo, ratingInfo);
    adapter.injectInlineButton(fakeCardInfo, {
      onBlockCompany: () => {},
      onBlockJob: () => {},
    });

    expect(li0.querySelector(`.${RATING_BADGE_CONFIG.CLASSES.WRAP}`)).toBeNull();
    expect(li0.querySelector(`.${RATING_BADGE_CONFIG.CLASSES.BADGE}`)).toBeNull();
    expect(li0.querySelector(`.${INLINE_BUTTON_CONFIG.CLASSES.CONTAINER}`)).toBeNull();
  });

  it('유사 공고 내 차단 기업이 있더라도 필터링되지 않으며, 바깥 메인 공고 파싱이 내부 유사 공고로 오염되지 않아야 한다', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <div class="list_item has_similar_list">
        <div class="box_item">
          <div class="col company_nm"><span>기업정보</span></div>
          <div class="col notification_info">
            <div class="job_tit"><a class="str_tit" href="/zf_user/jobs/relay/view?rec_idx=55586302">메인 공고 제목</a></div>
          </div>
        </div>
        <div class="similar_recruit" style="display: block;">
          <ul class="list_ongoing">
            <li id="similar_job_0">
              <span class="corp_name"><a href="/zf_user/jobs/relay/view?rec_idx=55470143">(주)텍드원</a></span>
              <h2 class="job_tit"><a href="/zf_user/jobs/relay/view?rec_idx=55470143">유사 공고 제목</a></h2>
            </li>
          </ul>
        </div>
      </div>
    `;

    const mainCard = container.querySelector<HTMLElement>('.list_item.has_similar_list')!;
    const mainParsed = adapter.parseCard(mainCard);

    // 바깥 공고의 회사명이 '기업정보'인 경우 내부 유사 공고의 '(주)텍드원'으로 오염되지 않아야 함
    expect(mainParsed).not.toBeNull();
    expect(mainParsed?.companyName).toBe('');
    expect(mainParsed?.title).toBe('메인 공고 제목');
    expect(mainParsed?.jobId).toBe('55586302');

    // getJobCardElements() 기준 전체 파이프라인에서도 유사 공고는 필터링 대상에서 제외됨
    const blockList: BlockItem[] = [
      {
        id: 'block_1',
        pattern: '(주)텍드원',
        type: 'company',
        platform: 'saramin',
        createdAt: Date.now(),
      },
    ];
    const filterEngine = new FilterEngine({ ...DEFAULT_SETTINGS, mode: 'hide' }, blockList, 'saramin');
    const extractedCards = adapter.getJobCardElements(container);

    for (const el of extractedCards) {
      const info = adapter.parseCard(el);
      if (info && filterEngine.evaluateJobCard(info).shouldFilter) {
        filterEngine.applyFilter(el, 'hide');
      }
    }

    const li0 = container.querySelector<HTMLElement>('#similar_job_0')!;
    expect(li0.style.display).toBe('');
    expect(li0.getAttribute('data-job-filtered')).toBeNull();
  });
});
