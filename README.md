# Job Blocking V2 (채용 사이트 공고 필터링)

<p align="left">
  <img src="https://img.shields.io/badge/Chrome-Manifest_V3-4285F4?style=flat-square&logo=googlechrome&logoColor=white" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-6.0-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Vitest-100%25_Passed-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Playwright-E2E_Passed-2EAD33?style=flat-square&logo=playwright&logoColor=white" alt="Playwright" />
  <img src="https://img.shields.io/badge/Privacy-Zero_Data_Collection-success?style=flat-square" alt="Privacy" />
</p>

채용 플랫폼(원티드, 사람인, 잡코리아, 리멤버, 점핏 등)에서 원하지 않는 기업 및 불필요한 추천/스폰서 광고 공고를 숨기거나 흐리게(블러) 처리해 주는 고성능 크롬 확장 프로그램(Manifest V3)입니다.

---

## 🌐 지원 채용 플랫폼 요약 (Supported Platforms)

| 채용 플랫폼 | 지원 페이지 범위 | 공고 숨김 / 회사 차단 | 기업 평점 뱃지 (잡플래닛·블라인드) | 광고/프로모션 자동 숨김 | 페이지네이션→무한 스크롤 변환 | 상세페이지 스마트 이탈 가드 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **원티드 (Wanted)** | 채용목록(`/wdlist/*`), 메인 홈(미니공고), 상세페이지(`/wd/*`), 큐레이션 캐러셀 | ✅ | ✅ (듀얼 뱃지 가로 정렬) | ✅ (적극 채용 슬라이더) | ➖ (사이트 자체 무한 스크롤) | ✅ (뒤로가기 / 탭 종료) |
| **사람인 (Saramin)** | 검색목록, 지역·직무별 목록(`/jobs/list/*`), 상세페이지(`/zf_user/jobs/view?rec_idx=*`, 릴레이 뷰 `/jobs/relay/view`) | ✅ | ✅ (듀얼 뱃지) | ✅ (스폰서광고·Nest배너·AI검색) | ✅ (Auto-Refill 지원) | ✅ (뒤로가기 / 탭 종료) |
| **잡코리아 (JobKorea)** | 메인 홈, 채용목록, 통합검색(`/Search/`), 인기 TOP 100, AI추천, 상세페이지 | ✅ | ✅ (듀얼 뱃지) | ✅ (메인 4대 광고·파워링크·TOP 헤드라인) | ✅ (POST / `Page_No` 무한 스크롤) | ✅ (뒤로가기 / 탭 종료) |
| **리멤버 (Remember)** | 채용목록, 인기/큐레이션 공고, 상세페이지(`/job/posting/*`) & 추천공고 | ✅ | ✅ (듀얼 뱃지) | ✅ (프리미엄기업·광고배너) | ➖ (사이트 자체 무한 스크롤) | ✅ (뒤로가기 / 탭 종료) |
| **점핏 (Jumpit)** | 채용목록(`/positions`), 상세페이지(`/position/*`) | ✅ | ✅ (듀얼 뱃지) | ✅ (사이드 윙·프로모션) | ➖ (사이트 자체 무한 스크롤) | ✅ (뒤로가기 / 탭 종료) |

> **범례**: ✅ 지원 · ➖ 해당 없음(사이트가 이미 무한 스크롤) · ❌ 미지원
>
> - **페이지네이션 → 무한 스크롤 변환**은 번호 페이지를 클릭해야 하는 **사람인·잡코리아**에서만 필요/동작합니다. 원티드·리멤버·점핏은 이미 SPA 무한 스크롤이므로 변환 대상이 아닙니다.
> - **상세페이지 스마트 이탈 가드**는 5개 플랫폼 모두 지원합니다. 상세페이지에서 [공고숨김]/[회사차단] 시 히스토리가 있으면 뒤로가기, 새 탭이면 탭을 닫습니다.

---

## ✨ 핵심 기능 (Features)

### 1. 🎯 직관적인 공고 숨김 & 회사 일괄 차단
- **[공고숨김] (단일 포지션 은닉)**: 특정 공고만 즉시 완전 은닉합니다. 블러/숨김 모드 설정과 무관하게 사용자의 명시적 숨김 의도를 최우선으로 반영하며, 동일 기업의 다른 포지션은 정상적으로 탐색할 수 있습니다.
- **[회사차단] (기업 단위 일괄 차단)**: 해당 기업의 모든 채용 공고를 원클릭으로 일괄 차단합니다.
- **지능형 기업명 정규화 (Smart Deduplication)**: `(주)`, `주식회사`, 공백, 특수문자 등의 표기 변형이 달라도 동일 기업으로 완벽히 인식하여 중복 등록을 원천 차단하고 공식 명칭으로 자동 최적화합니다.
- **정확한 차단 판정 규칙**:
  - **키워드**: 제목과 회사명 **양쪽**을 검사합니다. 연속 공백·전각 공백·NBSP·탭은 1칸으로 정규화해 비교하므로 표기 흔들림에 의한 미탐이 없습니다.
  - **공고(jobId)**: 사이트별 번호 체계가 달라, 차단 항목에 기록된 **플랫폼이 다르면 매칭에서 제외**합니다. 잡코리아에서 숨긴 공고 번호가 다른 사이트의 동일 번호 공고를 잘못 가리지 않습니다. (직접 등록한 항목은 모든 사이트에 적용)
  - **만료 항목**: 마감 후 30일이 지난 공고 차단 항목은 판정에서 제외되어 불필요하게 재차단하지 않습니다.
- **인덱스 기반 고속 판정**: 차단 목록을 회사명/공고ID/키워드 인덱스로 미리 구성해 두고 카드 판정은 O(1) 조회로 처리합니다. 5,000건 목록에서 60개 카드 스캔 기준 **38.2ms → 0.03ms**.
- **회사명 매칭 정책 선택 (정확 일치 / 부분 일치)**: 기본값은 **정확 일치**로, `카카오`를 차단해도 `카카오뱅크`·`카카오페이`는 그대로 노출됩니다. 계열사까지 한 번에 막고 싶다면 옵션 페이지에서 **부분 일치**로 전환할 수 있습니다.
- **차단 해제 시 즉시 복원**: 회사 차단을 해제하거나 "광고 숨김"을 끄면, 이미 숨겨져 있던 카드·배너가 **새로고침 없이 즉시 원래대로 복원**됩니다. (사용자가 카드에서 직접 누른 [공고숨김]만 유지) 옵션 페이지에서 변경한 내용도 열려 있는 탭에 즉시 전파됩니다.
- **모던 플로팅 툴바 (Hover Reveal)**: 평상시에는 사이트 본래의 UI를 전혀 해치지 않으며, 공고 카드에 마우스를 올릴 때만 우측 상단에 정제된 알약(Pill) 형태로 부드럽게 노출됩니다. 목록 카드의 툴바는 **절대 배치(absolute)** 로 카드 내부에 앵커되어 행 높이/레이아웃을 밀어내지 않으며, 상세페이지에서만 문서 흐름 안에 인라인으로 배치됩니다(상세 여부는 JS가 부여하는 `.job-filter-btn-group-detail` 클래스로만 판별 — 페이지 레이아웃을 추정하는 구조 셀렉터는 사용하지 않습니다).
- **공백 없는 자연스러운 재정렬 (CSS Grid & Cross-Slide Reflow)**: 공고가 숨겨질 때 어색한 빈 여백이 남지 않도록 그리드 셀 자체를 완전 은닉합니다. 특히 **잡코리아 메인 페이지 캐러셀 컴포넌트**의 경우, 슬라이드 내에서 공고가 숨겨지면 다음 슬라이드의 첫 번째 유효 카드를 앞 슬라이드의 빈 슬롯으로 즉시 당겨와 4열 그리드를 빈틈없이 꽉 채우고(Cross-Slide Reflow), 모든 카드가 당겨져 비어버린 슬라이드는 자동으로 숨김 처리합니다.

### 2. 🏢 5대 채용 플랫폼 맞춤 지원
| 플랫폼 | 지원 페이지 범위 | 주요 특화 기능 |
| :--- | :--- | :--- |
| **원티드 (Wanted)** | 채용목록(`/wdlist/*`), 메인 홈(미니공고), 상세페이지(`/wd/*`), 큐레이션 캐러셀 | 상단 **"🔥 적극 채용 중인 회사"** 광고 슬라이더 자동 숨김, 채용목록(`/wdlist/*`) 및 메인 홈(`MiniJobCard`), 상세페이지(`/wd/*`) 헤더 기업 평점 뱃지(잡플래닛·블라인드) 가로 인라인 정렬 지원 및 테마 캐러셀 카드 정밀 은닉 |
| **사람인 (Saramin)** | 메인 홈, 검색목록, 지역·직무·산업별 목록(`/jobs/list/*`), 상세페이지 및 릴레이 뷰(`.jview`), 우측 윙 Ai매치 추천 공고 | 메인 홈 주요채용 유료 광고 섹션(회원님이 꼭 봐야 할 공고, 플래티넘·프라임·스페셜·으뜸·알짜 상품 배너 및 상품안내 블록) 전면 차단, 상단 그랜드/프리미엄 상품 배너 및 일반 공고 행 지원, 지역·직무별 공고 행(.list_item) 4열 가로 Flex 레이아웃 보장, 직업별/지역별 동적 패널 검색(RequireJS) 무한 스크롤 지연 활성화 및 PageBox(.BtnNext) 연동, 스폰서 상품 그리드 배너(그랜드·프리미엄 배너, Nest 광고, 네이버 파워링크) 및 AI 배너/스토어 프로모션 자동 일괄 은닉, 비정형 그리드·네이버 파워링크 광고 목록 컨테이너 하이재킹 방지, 로딩 스피너 상시 회전 및 연속 실패 무한 재시도 방지, 비동기 AJAX 릴레이 뷰(`/jobs/relay/view`) 화면 백지화 방지(상세 뷰어 blur 안전 대체) 및 우측 윙 Ai매치 추천 공고(`ul.offer.list > li`) 필터링/평점 뱃지 지원, 최근 본 공고 하단 "방금 본 공고와 유사해요!" 추천 목록(`.similar_recruit`) 긴 근무지역 텍스트 레이아웃 겹침(Overhang) 방지 보정 및 셀 레이아웃 보존을 위한 차단·평점 뱃지·인라인 버튼 주입 제외 |
| **잡코리아 (JobKorea)** | 메인 홈, 채용목록(`/recruit/joblist` — 지역·직무·산업·직종별 포함), 통합검색(`/Search/`), 인기 TOP 100, AI추천, 상세페이지 | 메인 페이지 큐레이션·추천 공고 카드(`CardJobBasic`) 및 통합검색 신규 카드(`CardJob`) 전면 차단/평점·`Page_No` 무한 스크롤 지원, 공고 숨김 시 다음 슬라이드 카드를 당겨와 빈 슬롯 없이 4열 그리드를 채우는 **캐러셀 슬라이드 자동 재정렬(Cross-Slide Reflow)** 지원, 4대 메인 광고 섹션("나에게 꼭 맞는 공고", "주목할 만한 JOB", "놓치면 아쉬운 JOB", "지원자가 몰리는 JOB") 및 파워링크(`[data-sentry-component="PowerLink"]`)·"TOP 헤드라인 채용관" 프로모션 배너 자동 차단, 비동기 POST 무한 스크롤 자동 변환 |
| **리멤버 (Remember)** | 채용목록, 인기/큐레이션 공고, 상세페이지(`/job/posting/*`) 및 하단·우측 추천 공고 | 상단 **"프리미엄 대표기업"** 및 대형 광고 캐러셀 배너 자동 숨김, 인기 공고 가로 캐러셀 필터링, 개편된 상세페이지 헤더(`a[href*="/job/company/"]` + `#posting-detail-title` 조합 및 `.stickyBoundary` 복제 바 제외)·관련 추천 공고(`sc-f052dd95-*`, `sc-3d960575-*`) 평점 뱃지 가로 인라인 및 차단 지원 |
| **점핏 (Jumpit)** | 채용목록(`/positions`), 상세페이지(`/position/*`) | Next.js 모던 SPA 그리드 최적화, 사이드 윙 배너 및 상단 프로모션 배너 자동 차단 |

> **💡 스마트 상세페이지 이탈 가드**: 단일 공고 상세페이지에서 [공고숨김] 또는 [회사차단] 시, 브라우저 히스토리가 있으면 **이전 목록으로 즉시 뒤로가기**, 새 탭으로 열렸으면 **현재 탭을 자동 종료**하여 탐색 흐름을 매끄럽게 유지합니다.

### 3. ⭐ 잡플래닛 & 블라인드 듀얼 기업 평점 연동
- **기업명 옆 실시간 듀얼 뱃지**: 원티드, 사람인, 잡코리아, 리멤버, 점핏 등 모든 지원 사이트의 회사명 바로 옆에 **초록색 잡플래닛**과 **빨간색 블라인드** 평점 뱃지를 나란히 렌더링합니다.
- **항상 동일한 좌→우 순서**: 잡플래닛·블라인드 평점은 서로 다른 네트워크 요청으로 **비동기 도착**하기 때문에, 도착 순서대로 붙이면 카드마다 뱃지 순서가 뒤바뀌었습니다. 이제 도착 순서와 무관하게 **잡플래닛 ➔ 블라인드** 순서로 고정 배치합니다.
- **좁은 카드에서도 한 줄 유지**: 잡코리아 메인 카드처럼 폭이 좁은 카드에서 뱃지가 flex 압축을 받아 라벨("잡플래닛")이 **한 글자씩 세로로 쪼개지던** 문제를 해결했습니다. 뱃지·라벨은 줄바꿈/압축을 금지(`nowrap`, `flex-shrink: 0`)하고 회사명 쪽이 말줄임으로 줄어듭니다.
- **TOP 100 레거시 레이아웃 대응**: 잡코리아 인기 TOP 100(`/top100/`)은 메인과 다른 구형 레이아웃이고 회사명 열이 **150px 고정 폭**입니다. 뱃지 두 개(내용폭 약 163.5px)가 이 열보다 넓어 넘치지 않도록, 뱃지가 삽입된 행에만 `.coTit` 최소 폭을 170px로 넓힙니다(`:has()`로 스코프). 뱃지가 없는 행은 사이트 원래 레이아웃 그대로 유지됩니다.
- **상세 안내 툴팁 & 원클릭 이동**: 뱃지에 마우스를 올리면 평점 상세 안내가 노출되며, 클릭 시 해당 기업의 리뷰 페이지로 즉시 이동합니다.
- **동명 기업 오표기 원천 차단 (Anti-Ambiguity)**: 동일 상호(동명) 기업이 복수로 검색되거나 평점이 특정되지 않는 경우, 잘못된 정보 노출을 방지하기 위해 뱃지를 자동으로 제외합니다.
- **2계층 스마트 캐시 & WAF 보호**: 인메모리 및 로컬 스토리지 2계층 캐시와 동시성 스로틀링(풀링)을 적용하여 플랫폼 차단 없이 수초 내에 평점을 안전하게 로드합니다.
- **독립적 ON/OFF 제어**: 팝업 설정에서 잡플래닛과 블라인드 평점 표시 여부를 각각 개별적으로 켜고 끌 수 있습니다.

### 4. 🔄 페이지네이션 ➔ 무한 스크롤 변환 & 초고속 프리페치
- **무한 스크롤 자동 변환**: 사람인, 잡코리아 등 번호를 일일이 클릭해야 하는 구형 페이지네이션을 스크롤만으로 다음 공고를 계속 불러오는 무한 스크롤로 자동 개조합니다.
- **초고속 백그라운드 프리페치 (Optimized Prefetch)**: 화면 바닥에 닿기 약 1화면 전(`rootMargin: 600px`)에 백그라운드에서 다음 공고를 선제적으로 수신하며, 사용자 스크롤 시 WAF 보호용 안전 딜레이(450ms) 및 모든 요청 간 최소 간격(1,000ms)을 적용하여 로딩 스피너 대기 시간을 최소화하면서도 서버 보안 정책을 준수합니다.
- **단일 Reflow 배치 렌더링 (DocumentFragment)**: 수십 개의 공고 카드를 브라우저 메모리 상에서 일괄 조립한 뒤 단 1회만 DOM에 삽입하여, 다중 리플로우로 인한 화면 깜빡임과 버벅임을 원천 제거합니다.
- **빈 화면 방지 자동 채우기 (Auto-Refill)**: 차단된 공고가 많아 화면이 텅 비는 경우, 백그라운드에서 다음 페이지 공고를 즉시 긁어와 유효한 공고로 화면을 자동으로 채워줍니다 (최대 2페이지 연속 탐색, WAF 보호용 900ms 안전 간격 적용).
- **웹 방화벽(WAF) 차단 방지·오탐 차단 & 서킷 브레이커 (WAF Protection & Circuit Breaker)**: 사람인·잡코리아 등 국내 주요 채용 사이트의 웹 방화벽(WAF) 단시간 과도 요청 탐지(Rate Limiting)에 의한 일시적 차단(`The request / response that are contrary to the Web firewall security policies have been blocked.`)을 원천 방지합니다. 요청 간 최소 1초 스로틀링과 표준 브라우저 네비게이션 헤더(`Accept`, `Accept-Language`)를 적용해 봇 오탐을 막으며, 200 OK 응답은 실제 공고 카드 파싱 결과가 0건일 때만 구체적 WAF 차단 구문을 판정해 채용 공고 내 `"방화벽"` 직무 태그·제목에 의한 오탐을 완전히 제거했습니다. 실제 WAF 차단 응답(403/429 또는 차단 페이지) 감지 시에는 즉시 요청을 중단하고 숨겨 두었던 원본 페이지네이션을 복원해 사용자가 페이지 번호로 이동할 수 있도록 보호합니다.
- **무한 루프 방지 & 네트워크 안정성**: 10초 타임아웃 가드와 중복 공고 감지 로직을 적용하여 네트워크 지연이나 마지막 페이지 도달 시 로딩 스피너가 멈추지 않는 현상을 원천 방지합니다.
- **스피너 표시 상태 머신 (`.is-active`)**: 로딩 인디케이터의 표시 여부를 인라인 스타일이 아닌 상태 클래스로만 제어합니다. 콘텐츠 스크립트 CSS의 `display: flex !important` 가 인라인 `display: none` 을 덮어써 **로딩 중이 아닐 때도 스피너가 화면 하단에서 무한 회전하던 버그**를 차단했고, 회전 애니메이션도 실제 로딩 중에만 구동되어 유휴 시 CPU/GPU 를 낭비하지 않습니다.
- **연속 실패 시 안전 종료 (Fail-Fast) & 페이지네이션 복원**: 다음 페이지 요청이 연속 3회 실패하면(서버 오류·WAF 차단·네트워크 리셋 등) 센티넬을 제거하고 무한 스크롤을 종료한 뒤 안내 문구를 표시하고 원본 페이지네이션을 복원합니다. 실패 시 센티넬이 화면에 남아 `요청→실패→재요청` 을 무한 반복하며 스피너가 영구히 도는 현상을 방지합니다.
- **광고 영역 컨테이너 하이재킹 차단**: 사람인 직업별 목록(`/jobs/list/job-category`)의 초기 HTML 은 실제 공고 목록이 RequireJS 로 나중에 채워지고, 그 전에는 네이버 파워링크 광고 블록(`#powerLink`) 안에만 `.list_item` 이 존재합니다. 광고 목록을 공고 컨테이너로 오인해 그 안에 다음 페이지 공고를 주입하던 오염 경로를 `NON_LIST_REGIONS` 셀렉터로 원천 차단했습니다.
- **10페이지 단위 페이지 블록 경계 처리 (사람인)**: 사람인 목록은 페이지 번호가 10개 단위 블록(1~10, 11~20 …)으로 끊겨 있고 "다음" 버튼은 **다음 블록의 첫 페이지**를 가리킵니다. 즉 1페이지 화면의 "다음" 버튼은 언제나 `page=11` 이므로, 링크 URL 을 그대로 사용하면 **11페이지 이후로는 계속 11페이지를 다시 받아와 목록이 더 이상 늘지 않고 조용히 멈추는 문제**가 있었습니다. 링크가 가리키는 페이지 번호와 실제로 찾는 페이지 번호를 대조하여 이 경우 현재 URL 의 쿼리를 유지한 채 페이지 번호만 갱신하도록 수정했습니다. (`page` / `recruitPage` 파라미터 자동 판별)
- **페이지 번호 URL 진입 지원**: `?page=11` / `?recruitPage=11` 처럼 페이지가 지정된 URL 로 바로 진입한 경우, 1페이지부터 다시 받아와 중복 공고만 쌓이던 문제를 막고 **현재 화면의 페이지 번호(활성 페이지 마커·URL)에서 이어서** 로딩합니다.
- **바닥 고정 시 연속 로딩 (IO 재확인)**: `IntersectionObserver` 는 교차 상태가 **바뀔 때만** 이벤트를 주므로, 사용자가 바닥에 머문 채 로딩이 끝나면 새 이벤트가 오지 않아 목록이 멈춘 것처럼 보였습니다. 로딩 종료 후 센티넬이 여전히 화면 안이면 스스로 재확인하여 다음 페이지를 이어서 불러옵니다(연속 자동 로딩 시 서버 보호를 위해 2회마다 2.5초 휴지).
- **비동기 지연 활성화 & AJAX DOM 교체 자동 복구**: 사람인 기본 목록 URL(`/jobs/list/domestic`, `/jobs/list/job-category`)처럼 초기 HTML 에 목록이 비어 있는 경우 초기 `init()` 실패 시 유령 인스턴스를 남기지 않아 비동기 렌더링 후 지연 활성화가 정상 동작합니다. 또한 `MAIN` world `history.pushState` 및 정렬·필터 AJAX 호출로 `#default_list_wrap`·`.PageBox` 가 통째 교체될 때 바인딩 유효성 검사(`hasBindingChanged`)와 URL 폴백 감지를 통해 새 페이지네이션을 숨기고 센티넬을 자동 재부착합니다.
- **동일 페이지 반복 요청 가드**: 페이지네이션 링크가 stale 하여 직전에 성공한 요청과 완전히 같은 URL(또는 POST body)을 다시 요청하려 하면, 중복 카드 무한 루프 대신 안전하게 종료합니다.

### 5. 📊 대시보드 통계 & 세분화된 필터 관리 (Popup & Options)
- **팝업 통계 듀얼 모드**:
  - **[전체 등록]**: 등록된 전체 차단 회사, 숨긴 공고, 키워드 누적 건수를 직관적으로 표시
  - **[현재 페이지]**: 현재 열린 채용 사이트 화면에서 실시간으로 필터링된 공고/회사/광고 차단 수치를 즉시 집계
- **다차원 2단 필터 탭 (Options)**:
  - **유형별 탭**: [전체] / [회사] / [공고] / [키워드]
  - **플랫폼별 탭**: [전체 플랫폼] / [원티드] / [사람인] / [잡코리아] / [리멤버] / [점핏] / [직접등록]
  - **점진적 렌더링(페이지네이션)**: 차단 항목이 많아도 처음에는 50개만 렌더링하고
    `[↓ 100개 더 보기]` / `[전체 N개 모두 보기]` 로 확장합니다. 수천 건을 차단해도
    옵션 페이지 스크롤이 가볍게 유지되며, 필터·검색어를 바꾸면 표시 개수가 초기화됩니다.
  - **2줄 말줄임**: 공고 제목이 길면 최대 2줄까지만 표시하고 생략하며, 전체 제목은
    마우스를 올리면 툴팁으로 확인할 수 있습니다. 삭제 버튼은 폭이 고정되어
    제목이 길어져도 절대 세로로 깨지지 않습니다.
- **스마트 수명 관리 (TTL) & 백업**:
  - 공고 마감일시를 자동 인식하여 마감 후 30일 경과 시 백그라운드 자동 청소(Lazy Auto-Purge)
  - 환경설정에서 `[🧹 만료 공고 정리]` 수동 원클릭 지원 및 JSON 백업/복원 기능 제공
  - 액션 툴바는 **차단 목록 위**에 고정 배치되어, 수천 건을 차단한 상태에서도 목록 끝까지
    스크롤할 필요 없이 바로 접근할 수 있습니다. 버튼 라벨에 **현재 만료된 공고 개수**가 표시되어
    (`🧹 만료 공고 N개 정리`) 정리 대상이 있을 때만 강조됩니다.

### 6. 🔒 안심 개인정보 보호 & 온보딩 가이드 · 사용자 소통
- **설치 환영 & 인터랙티브 사용 가이드 (`src/welcome/`)**: 확장 프로그램 최초 설치 시 자동으로 환영 및 4단계 사용 가이드 탭이 열리며, 공고 숨김/블러 데모 체험과 5대 채용 사이트 바로가기를 제공합니다. (팝업 및 설정 하단의 `[📖 사용 가이드]` 버튼으로 언제든 다시 열람 가능)
- **무수집 원칙 (Zero Data Collection)**: 사용자 계정, 이력서, 탐색 기록 등 어떠한 개인 식별 정보(PII)도 수집하거나 외부 서버로 전송하지 않으며, 모든 데이터는 브라우저 로컬 저장소에만 보관됩니다 ([개인정보처리방침](./PRIVACY_POLICY.md)).
- **Google Forms 원클릭 피드백**: 팝업 및 옵션 푸터의 `[💬 문의/피드백]` 링크를 통해 별도 로그인 없이 건의사항 및 버그를 간편하게 전달할 수 있습니다.
- **크롬 웹스토어 리뷰 유도 배너**: 팝업 상단에 친근한 리뷰 유도 배너를 제공하며, `[다시 보지 않기]` 클릭 시 영구 숨김 처리됩니다.

---

## 🛠️ 기술 스택 (Tech Stack)

- **언어 & 프레임워크**: TypeScript, React 18, Vite 6
- **확장 프로그램 번들러**: `@crxjs/vite-plugin` (Manifest V3 단일 파이프라인 번들링 & HMR 지원)
- **단위 테스트 (Unit Test)**: Vitest + happy-dom
- **E2E 테스트 (End-to-End Test)**: Playwright (Chromium Extension 로드 기반 테스트)

---

## 📂 프로젝트 구조 (Modular Architecture)

```
public/
└── icons/                     # 확장 프로그램 아이콘 (16, 32, 48, 128px)
src/
├── manifest.json              # Chrome Manifest V3 설정
├── constants/                 # 설정값, DOM 셀렉터, 뱃지, UI 메시지 중앙 집중 상수
│   └── index.ts
├── types/                     # 공통 데이터 모델 및 메시지 프로토콜
│   └── index.ts
├── core/                      # 순수 비즈니스 로직
│   ├── filter-engine.ts       # 정규화, 기업명/키워드 매칭, DOM 블러/숨김 판정
│   ├── infinite-scroll.ts     # 페이지네이션 무한 스크롤 변환 및 빈 페이지 방지 자동 채우기(Auto-Refill)
│   ├── jobplanet.ts           # 잡플래닛 RSC 스트림 파서, 봇 우회 요청 큐, 평점 캐시
│   ├── blind.ts               # 팀블라인드 JSON-LD/검색 파서, 요청 큐 및 평점 캐시
│   └── storage.ts             # chrome.storage.sync / local 추상화 및 폴백
├── utils/                     # 공통 유틸리티
│   ├── text.ts                # 회사명 정규화(normalizeCompanyName)
│   └── date.ts                # 공고 마감일시 파싱 및 만료시간 계산
├── adapters/                  # 플랫폼별 고유 DOM 셀렉터 및 파서 (어댑터 패턴)
│   ├── base.ts                # BaseSiteAdapter 추상 클래스 ([차단] 인라인 버튼 주입)
│   ├── wanted.ts              # 원티드(Wanted) 어댑터
│   ├── jumpit.ts              # 점핏(Jumpit) 어댑터
│   ├── saramin.ts             # 사람인(Saramin) 어댑터
│   ├── jobkorea.ts            # 잡코리아(JobKorea) 어댑터
│   ├── remember.ts            # 리멤버(Remember) 어댑터
│   └── index.ts               # AdapterRegistry (신규 사이트 손쉬운 확장)
├── content/                   # 채용 사이트에 삽입되는 Content Script
│   ├── index.ts               # MutationObserver 무한 스크롤 감지 및 실시간 필터링
│   └── style.css              # 블러/숨김 효과 및 인라인 [차단] 버튼 UI 스타일
├── background/                # Background Service Worker
│   └── index.ts               # 백그라운드 서비스 워커 (초기 설치 웰컴 탭 오픈, 뱃지/평점 제어)
├── welcome/                   # 최초 설치 환영 및 인터랙티브 온보딩/사용 가이드 페이지
│   ├── index.html
│   ├── main.tsx
│   ├── Welcome.tsx            # 핀 고정 안내, 블러 체험 데모 카드, 4단계 핵심 가이드
│   └── welcome.css
├── popup/                     # 브라우저 툴바 팝업 UI
│   ├── index.html
│   ├── main.tsx
│   ├── Popup.tsx              # 현재 탭 차단 현황 통계, 빠른 차단, 모드 토글
│   └── popup.css
└── options/                   # 차단 목록 상세 관리 페이지
    ├── index.html
    ├── main.tsx
    ├── Options.tsx            # 차단 목록 검색/삭제, JSON 백업 및 복원
    └── options.css
```

---

## 🚀 개발 및 빌드 명령어

### 1. 의존성 설치
```bash
npm install
```

### 2. 개발 모드 (HMR 지원)
```bash
npm run dev
```

### 3. 프로덕션 빌드
```bash
npm run build
```
- 빌드 결과물은 `dist/` 폴더에 생성됩니다.
- Chrome 브라우저의 `chrome://extensions` 접속 ➔ **[개발자 모드]** 켬 ➔ **[압축해제된 확장 프로그램을 로드합니다]** 클릭 후 프로젝트의 `dist` 폴더를 선택하면 브라우저에 바로 로드됩니다.

### 4. 채용 사이트 HTML 샘플 안전 다운로드
```bash
npm run fetch:sample -- "<URL>" [저장파일명] [타임아웃(초)]
```
- PowerShell 5.1의 `mshtml` 엔진 무한 행잉(Hang) 및 봇 차단을 우회하여 10초 타임아웃 보장 하에 대상 사이트의 HTML을 안전하게 수집합니다.

### 5. TypeScript 코드 조각 안전 평가 (Safe Eval)
```bash
npm run eval:ts -- "<단일행_TS_코드>"
```
- REPL 대화형 프롬프트 대기 락을 방지하고 `stdin` 차단 및 10초 타임아웃 보장 하에 TypeScript 코드를 안전하게 실행합니다.

---

## 🧪 테스트 실행 가이드

프로젝트 품질 관리 기준에 따라 모든 단위 테스트와 E2E 테스트가 100% 통과해야 합니다.

### 단위 테스트 (Unit Tests)
```bash
npm run test
```

### E2E 테스트 (Playwright)
```bash
npm run test:e2e
```

> **headless 제어**: 로컬에서는 기본적으로 실제 브라우저 창이 열립니다(`headless: false`).
> CI 등 무GUI 환경에서는 환경변수로 강제할 수 있습니다.
> ```bash
> PW_HEADLESS=true npm run test:e2e   # 또는 CI=true
> ```

E2E 스펙은 **확장 빌드 산출물(`dist/`)을 로드하는 통합 테스트** 외에,
라이브 실측 DOM/CSS를 `page.setContent()` 로 재현해 **레이아웃 회귀만** 검증하는 스펙을 함께 운영합니다
(네트워크 요청 없음).

| 스펙 | 검증 대상 |
| :--- | :--- |
| `tests/e2e/extension.spec.ts` | 팝업·옵션·웰컴 UI, 평점 뱃지 주입, 차단 동작 |
| `tests/e2e/jobkorea-rating-layout.spec.ts` | 잡코리아 메인 CardJobBasic / TOP100 뱃지 한 줄 정렬·overhang |
| `tests/e2e/saramin-hot100-toolbar.spec.ts` | 사람인 HOT 100 카드 `[공고숨김 \| 회사차단]` 툴바 잘림·지원 버튼 겹침 |

### 통합 검증 (한 번에 실행)
```bash
npm run verify:all
```
타입 검사 → 단위 테스트 → 빌드 → 버전 일관성 → 배포 산출물 무결성을 순차 실행합니다.
커밋 전 또는 PR 생성 전에 실행하는 것을 권장합니다.

| 명령 | 설명 |
| :--- | :--- |
| `npm run typecheck` | TypeScript 타입 검사 (`tsc --noEmit`) |
| `npm run verify:version` | 4개 위치의 배포 버전 일관성 검사 |
| `npm run verify:dist` | `dist/` 가 실제 로드 가능한 확장인지 무결성 검사 |

---

## 📦 릴리스 절차 (Release Process)

`main` 브랜치는 **프로덕션(크롬 웹스토어 배포) 전용**이며, `develop` 은 통합 개발 브랜치입니다.
릴리스는 아래 순서로 진행합니다.

### 1. 버전 범프
4곳의 버전을 모두 갱신해야 합니다 (`npm run verify:version` 으로 검증).

```bash
npm version <x.y.z> --no-git-tag-version
# 그리고 아래 2개 파일을 같은 값으로 수동 수정
#   src/manifest.json          -> "version"
#   src/constants/index.ts     -> APP_INFO.VERSION
npm run verify:version
```

### 2. 전체 검증
```bash
npm run verify:all
npm run test:e2e
```

### 3. develop → main 병합
```bash
git checkout main
git merge --no-ff develop -m "release: v<x.y.z> 프로덕션 릴리스 (develop -> main)"
```

### 4. 배포 패키지 생성
```bash
npm run release
# -> release/job-blocking-v2-v<x.y.z>.zip
```
`npm run release` 는 빌드 → 버전 검사 → 산출물 무결성 검사 → 패키징을 자동 수행합니다.
생성된 zip 은 `manifest.json` 이 루트에 오도록 구성되며, 크롬 웹스토어 업로드에 바로 사용할 수 있습니다.

### 5. 태그 및 푸시
```bash
git tag -a v<x.y.z> -m "v<x.y.z>"
git push origin main
git push origin v<x.y.z>
```

### 6. 크롬 웹스토어 제출
1. `chrome://extensions` → 개발자 모드 → `dist` 로드하여 최종 동작 확인
2. [Chrome Web Store 개발자 콘솔](https://chrome.google.com/webstore/devconsole)에서 zip 업로드
3. 스토어 등록정보(스크린샷, 설명) 갱신 후 심사 제출

### CI / CD (GitHub Actions)

#### 1. 지속적 통합 검증 (`.github/workflows/ci.yml`)
`main`/`develop` 푸시 및 PR 시 아래가 자동 실행됩니다.

| 잡 | 내용 |
| :--- | :--- |
| `verify` | TypeScript 타입 검사 + 단위 테스트 |
| `build` | 프로덕션 빌드 + 버전 일관성 + 산출물 무결성 + 패키지 아티팩트 업로드 |
| `e2e` | Chromium 확장 로드 기반 E2E (headless) |

#### 2. 프로덕션 릴리스 & 크롬 웹스토어 자동 배포 (`.github/workflows/release.yml`)
`main` 브랜치에 병합(Push)되면 자동으로 아래 파이프라인이 실행됩니다:
1. `npm run verify:all` 및 `release/job-blocking-v2-v<버전>.zip` 패키지 생성
2. **GitHub Release (`v<버전>`)** 자동 생성 및 `.zip` 파일 첨부
3. GitHub Repository Secrets에 아래 4개 환경변수가 등록되어 있으면 **Chrome Web Store API를 통해 새 패키지 업로드 및 심사 제출(`--auto-publish`)**까지 자동 수행:
   - `CWS_EXTENSION_ID`: 크롬 웹스토어 확장 프로그램 32자리 ID
   - `CWS_CLIENT_ID`: Google Cloud Console OAuth 2.0 클라이언트 ID
   - `CWS_CLIENT_SECRET`: Google Cloud Console OAuth 2.0 클라이언트 보안 비밀번호
   - `CWS_REFRESH_TOKEN`: Chrome Web Store API(`https://www.googleapis.com/auth/chromewebstore`) 권한으로 발급받은 Refresh Token

---

## 🔒 개인정보처리방침 (Privacy Policy)

본 확장 프로그램은 사용자의 어떠한 개인 식별 정보(PII)나 탐색 기록도 수집·저장·전송하지 않습니다. 모든 차단 데이터 및 설정값은 사용자 기기의 브라우저 로컬 저장소(`chrome.storage.sync` / `local`)에만 안전하게 보관됩니다.
상세한 내용은 [PRIVACY_POLICY.md](./PRIVACY_POLICY.md) 문서를 참고하시기 바랍니다.

---

## 💬 문의 및 피드백 (Support & Feedback)

- **온라인 문의 및 버그 제보**: [Google Forms 온라인 접수](https://docs.google.com/forms/d/e/1FAIpQLSc8dy59w4vzCQZ5oWlTtMY8DEEeFbX5ktvS4I7ZOOlLwWZcKQ/viewform)
- **GitHub 저장소 및 이슈 제보**: [nicebyy/job-blockingV2](https://github.com/nicebyy/job-blockingV2)
- **크롬 웹스토어 리뷰**: 확장 프로그램 사용 후 유용하셨다면 웹스토어에 별점 5점과 따뜻한 리뷰를 남겨주세요! ⭐

