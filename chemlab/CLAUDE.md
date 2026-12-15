# 내가바로 화학자! (chemlab)

놀이처럼 배우는 가상 화학 실험실. 주소: https://rivals-arenaharang2.vercel.app/chemlab/

## 가장 중요한 규칙
- **검증된 사실만.** 반응·관찰·수치는 교과서/위키백과/NIST 등에서 확인된 것만 넣는다. 모르는 조합은 지어내지 말고 "기록된 반응이 없어요"로 둔다.
- ΔH는 25 °C 표준 생성 엔탈피로 계산 가능한 것만 적는다. 애매하면 비워 둔다.
- 빌드 도구 없이 HTML/CSS/JS만, 상대경로만. 다른 게임 폴더는 건드리지 않는다. localStorage 키 `chemlab-save-v1`. 대화·보고는 한국어.

## 구조
- `js/elements.js` — 원소 118개 (생성 스크립트: /home/claude/chemsrc/gen.py)
  - 출처: github.com/Bowserinator/Periodic-Table-JSON (위키백과 기반), 한국어 이름: 대한화학회 표기
  - mp/bp = 1기압 녹는점/끓는점(K). `fl:'est'`(At, Fr 추정값), `fl:'pred'`(100번 이후: 측정값 없음 → 값 숨김)
  - `note`: He(1기압에서 안 얼음), C·As(1기압에서 승화)
- `js/reactions.js` — `SP`(물질: 이름, 25 °C 상태, 색, mp/bp), `R`(반응 106개), `NO`(반응 안 하는 것으로 알려진 조합)
  - 반응 형식: `{id,name,r:[[계수,'H2'],...],p:[...],need:{heat,max,ignite,lightOrIgnite,lightOrHeat,elecOrHeat,light,elec,pres,water},cat,type,fx,dH,obs,fact,warn}`
  - 알칼리 금속(Li~Cs) + 물/할로젠은 규칙으로 생성
  - 원자 균형 검사: `node /home/claude/chemsrc/check.mjs` (반드시 bad 0)
- `js/app.js` — 탭 5개: 실험대(비커 캔버스, 원자 이동 애니메이션으로 질량 보존 표시), 온도 실험(1 K~6000 K, 입자 상태 변화), 불꽃 반응(10종), 주기율표, 반응 도감
  - 반응 찾기 `findReaction(V, 조건)`: 넣은 물질에 반응물이 모두 있고 조건을 만족하는 것 중 반응물 종류가 많은 것 우선. 조건이 모자라면 필요한 조건을 알려 줌
  - 테스트용 `window.__CL`

## 테스트
`/home/claude/cltest/t.mjs`: 106개 반응이 도감의 '다시 실험' 조건으로 모두 정확히 찾아지는지 + 화면별 스크린샷
