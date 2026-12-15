# 허리띠 가계부 (budget)

카드 결제 문자를 넣으면 자동 분류·분석·추천하고, 배달 줄이기용 식단표와 쿠팡 장보기 링크를 주는 개인 가계부 웹앱.
주소: https://rivals-arenaharang2.vercel.app/budget/

## 규칙
- 빌드 도구 없이 HTML/CSS/JS. 경로는 전부 상대경로. 저장소 루트의 다른 파일은 건드리지 마.
- localStorage 키: `budget-save-v1`. 데이터는 기기에만 저장 (서버 없음).
- 대화와 보고는 한국어로.

## 구조
- `index.html` — 화면 틀과 CSS (Pretendard CDN)
- `js/data.js` — 분류(CATS), 가게 키워드 규칙(RULES), 카드사, 레시피(RECIPES: 아침/저녁/야식, cost·tags·prep·ing), 기본 양념
- `js/parse.js` — `BD.parseSms` 결제 문자 인식(금액·가게·카드·시각·취소), `BD.splitSms`, `BD.categorize`(학습 규칙 우선)
- `js/app.js` — 홈(예산·식비·주간 배달·추천), 내역(필터·수정·분류 학습), 식단(목표별 주간 식단·미리 만들기·집밥 체크·장보기), 설정(예산·단축어 안내·백업)
- `?sms=<문자 내용>` 으로 열면 자동 추가 (아이폰 단축어 자동화용), 같은 문자는 해시로 중복 방지
- 테스트용 `window.__BD`

## 테스트
`python3 -m http.server`로 저장소 루트를 열고 Playwright로 393x852 화면에서 온보딩 → ?sms= → 붙여넣기 → 수정 → 예시 데이터 → 식단 → 설정·백업까지 확인.
