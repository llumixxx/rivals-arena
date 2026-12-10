# 놀이공원 타이쿤 — 규칙과 파일 구조

롤러코스터 타이쿤 3 느낌의 3D 놀이공원 경영 게임. 주소: https://rivals-arenaharang2.vercel.app/themepark/

## 만드는 규칙 (꼭 지킬 것)
- 빌드 도구·설치 없음. HTML·CSS·JS만. `index.html` 더블클릭으로도 돌아가야 함 → ES 모듈·`fetch` 금지.
- three.js는 `js/three.min.js`(r160, 전역 `THREE`)를 `<script src>`로. 게임 코드는 `index.html` 안 `<script>` 하나, `(()=>{'use strict'; … })()`로 감쌈.
- 경로는 전부 상대경로 (`js/...`). `/`로 시작하면 다른 게임 파일을 가리켜서 깨짐.
- 저장: `localStorage` 키 `themepark-save-v1` (같은 사이트의 다른 게임과 겹치지 않게). 형식 바꾸면 v2로 올리고 옮기는 코드.
- 저장소 루트의 다른 게임 파일(`/index.html`, `/game.js`, `/alchemy/`, `vercel.json`, `README.md`)은 건드리지 않는다.
- 모든 글은 한국어. 사용자는 중간 질문 없이 끝까지 만들고 Playwright로 직접 플레이해 본 뒤 짧게 보고받길 원함.

## 코드 구조 (index.html 안, 위에서 아래 순서)
- 카탈로그: `RIDES`(39종: id,이름,이모지,분류,가로,세로,건설비,탑승료,흥미ex,강도in,멀미na,정원cap,운행초dur,빌더b,옵션p), `SHOPS`(19), `ANIMALS`(52: 비용,우리크기s,인기ap,맹수pred,물aq,서식지hab), `DECO`, `PADD`(벤치·쓰레기통·가로등 — 길 위 시설), `STAFF_T`, `ADS`, `GOALS`.
- 상태 `S`: 돈, 시간 `S.t`(하루 `DAY`=40초, 한 달 `MDAYS`=10일), 평점, 입장료, 성과급 `S.share`, 지형 `terrain`(0 잔디/1 물), `path`, `padd`, `bin`, `objs`, `staff`, `ads`, `fin`(cur/hist), `goals`, `stats`, `log`.
- 3D: `MB.*` 놀이기구 모델 빌더(각 모델 `userData.anim(ph,sp,t,dt)`), `MB.track`은 코스터·기차·모노레일·후룸·고카트·급류 공용(CatmullRom 곡선 + 프레임). `buildShop`, `buildDeco`, `buildPadd`, `buildPen`.
- 오브젝트: `placeObj/removeObj`, 입구 `o.ent`·출구 `o.ex` = 시설 바로 옆 칸(길이어야 손님이 옴). `rebuildLists()`가 `lists`(rides/shops/pens/deco/bench/bin/lamp) 갱신.
- 손님: 그룹 단위(`groups`, 가족·연인·친구·혼자·노부부), 멤버별 욕구(hap,hun,thi,bla,en,nau,tol). `decide()`가 BFS(`bfs/pathTo`)로 목적지 고름. 렌더는 InstancedMesh(`P.*`, 최대 `MAXP`=800).
- 놀이기구 운영 `rideStep`: idle→load→run→unload, 신뢰도 `rel` 떨어지면 고장(`broken`) → 수리공이 고침.
- 구토: 멀미 70+ 이고 반경 4칸 안에 벤치가 없을 때만. 쓰레기: 다 먹으면 근처 쓰레기통, 없으면 45% 확률로 바닥.
- 직원 `staffStep`: 미화원(청소·통 비우기), 수리공(수리·점검), 인형탈(주변 기분 UP). 숙련도·사기·땡땡이·징계·교육·월급.
- 손님 들기: `pickUp` → `dropGuest`: 맹수 우리 → 잡아먹힘, 물/수조 → 익사, 그 외 → 길로 돌아감.
- 경제: 월말 `newMonth` 급여(기본급+매출×성과급%) + 운영비. 유입 `attractRate()` = 매력×(평점/600)^1.6×입장료 계수×(1+광고)×3.2.
- 시험용 전역 `window.__T` (step, placeObj, hire, pickUp, dropGuest, save, load …).

## 시험 방법
Playwright로 `file://…/themepark/index.html` 열기 → `[data-m="close"]` 누르고 `__T`로 공원 짓고 `__T.step(0.05)` 여러 번 → 오류·수치 확인. 휴대폰 크기(390x844)도 탭으로 확인.
