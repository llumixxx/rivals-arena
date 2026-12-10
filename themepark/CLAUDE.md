# 놀이공원 타이쿤 — 규칙과 파일 구조 (v2)

롤러코스터 타이쿤 느낌의 3D 놀이공원 경영 게임. 주소: https://rivals-arenaharang2.vercel.app/themepark/

## 만드는 규칙 (꼭 지킬 것)
- 빌드 도구·설치 없음. HTML·CSS·JS만. `index.html` 더블클릭으로도 돌아가야 함 → ES 모듈·`fetch` 금지, 전부 `<script src>`.
- 스크립트 순서: `js/three.min.js`(r160, 전역 `THREE`) → `js/models.js`(Kenney 모델 데이터, `window.TP_MODELS`) → `js/game.js`(게임 전체, `(()=>{'use strict'; … })()`).
- 경로는 전부 상대경로 (`js/...`). `/`로 시작하면 다른 게임 파일을 가리켜서 깨짐.
- 저장: `localStorage` 키 `themepark-save-v2` (v1은 40칸 맵이라 호환 안 됨). 형식 바꾸면 v3로.
- 저장소 루트의 다른 게임 파일(`/index.html`, `/game.js`, `/alchemy/`, `vercel.json`, `README.md`)은 건드리지 않는다.
- 모든 글은 한국어. 사용자는 중간 질문 없이 끝까지 만들고 Playwright로 직접 플레이해 본 뒤 짧게 보고받길 원함.

## 그림
- Kenney Coaster Kit (CC0, kenney.nl) 49개 모델을 `js/models.js`에 base64로 넣음 (위치·법선·UV·인덱스 + colormap.png). 라이선스 `js/KENNEY-LICENSE.txt`.
- `kGeo(이름, 회전)`/`kMesh(...)`로 씀. 가판대·입구 건물·열차는 원래 −z를 보고 있어서 π 돌려 씀. 텍스처 `flipY=false`.
- 길·대기줄: Kenney 길 조각(`path-*`, `queue-*`) 자동 연결 (`pathVar`: straight/corner/split/crossing + 회전).
- 트랙: Kenney `coaster-*-track`(1칸짜리)을 곡선을 따라 휘어 하나의 메쉬로 (`bendTrack`), 침목 `*-segment`, 지지대 `support-*`. 완성형 코스터(`MB.track`)도 같은 방식.
- 모델 다시 만들기: `/home/claude/tools2/glb2js.py`(GLB → models.js) 방식. Kenney 원본 zip은 opengameart.org에서 받음.
- 평평한 놀이기구(회전목마 등)·동물(이모지 스프라이트)·사람(인스턴스 박스)은 직접 만든 3D.

## 코드 구조 (js/game.js, 위에서 아래)
- 맵 `N=80`, 땅 덩어리 `CH=10`. `S.own`(산 땅), 처음엔 x20~59·z40~79. `buyChunk`로 붙은 10×10 구역 구매(가격 `landPrice`).
- `S.path`: 0 없음 / 1 길 / 2 대기줄. 손님 길찾기 `bfs`는 1만 다님. 놀이기구 입구가 대기줄이면 `calcJoin`이 대기줄 끝과 붙은 일반 길(`o.join`)을 찾고 `o.qchain`(입구→끝)을 따라 줄을 세움.
- 카탈로그: `RIDES`(39 완성형 + `CTRACK` 6종 직접 만들기 `c_steel/c_wood/c_hang/c_mouse/c_mono/c_flume`), `SHOPS`(우산 가게 포함), `ANIMALS`, `DECO`, `PADD`, `STAFF_T`(미화원·수리공·인형탈·경비원), `ADS`, `GOALS`.
- 연구: `START_UNL`만 처음에 열림. `S.res`(lv 0~3, cats, cur, pts), 매일 `RES_LV` 점수, `resCost(d)=건설비/5만(20~400)`.
- **직접 까는 트랙**: 역(3×2칸, `stationStart`) + 조각 `S,L,R,LL,RR,U,D,U2,D2,LOOP,B,K` (`pieceStep`). 높이 1칸=0.5. `canAddPiece`로 충돌 검사(`tocc` 맵: 칸별 트랙 높이 범위), 출발점에 같은 방향·높이 0으로 돌아오면 완성 → `trackGeo`(곡선·부드럽게·뱅킹) → `trackPhys`(1칸=4m, g=2.45, 체인 2.2, 부스터/브레이크, 모노레일은 자체 동력) → 흥미/강도/멀미/속도/낙차/G. `o.trk={k,pcs,laps,done}`, `o.cdef`가 완성된 놀이기구 정보.
- 손님: 그룹(가족·연인·친구·혼자·노부부), 머리 위 감정 말풍선(`bub`, `renderBubbles`). 화장실 없으면 😡(오래 참으면 집에 감), 배고프면 😠, 비싸면 💸, 강도가 내성+2 넘으면 50% 길바닥 구토, 멀미 70+ 이고 근처 4칸에 벤치 없으면 구토. 비 오면 우산 없는 손님 기분↓(우산 가게). 화난 손님(평균 행복 26 미만, 가족 제외)은 경비원이 없으면 벤치·쓰레기통·가로등을 부숨(`S.pbroken`) → 미화원이 고침.
- 경제: 월말 `newMonth` 급여(기본급+매출×성과급%) + 운영비(놀이기구 건설비 4%) + 대출 이자(`LOAN_RATE` 1.2%/월). 대출 한도 1.5억. 평점(`updateRating`)이 유입(`attractRate`)을 결정.
- 날씨 `S.weather`(맑음/흐림/비), `applyWeather`, 비 입자 `updRain`.
- 입력: 휴대폰에서 설치 도구일 땐 한 손가락 = 위치 정하기/그리기(화면 안 움직임), 두 손가락 = 이동·확대·회전, `✋ 화면 이동` 버튼(`panLock`)으로 한 손가락 이동. 설치는 `✔ 설치`(`tryPlace`).
- 시험용 전역 `window.__T` (step, placeObj, tbAdd, tbUndo, openTB, canAddPiece, buyChunk, act, save, load …).

## 시험 방법
Playwright로 `file://…/themepark/index.html` 열기 → `[data-m="close"]` → `__T`로 공원·트랙 만들고 `__T.step(0.05)` 반복 → 오류·수치 확인. 휴대폰은 `hasTouch` + CDP `Input.dispatchTouchEvent`로 진짜 터치 드래그 확인.
