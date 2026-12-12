# 우리 가족 드라이브 게임 (familycar)

차에서 가족이 **각자 폰으로** 같이 하는 협동 미니게임 모음.
주소: https://rivals-arenaharang2.vercel.app/familycar/

## 규칙
- 빌드 도구 없이 HTML/CSS/JS만 써. 경로는 전부 상대경로(`js/game.js`). `/`로 시작하면 안 됨.
- 저장소 루트의 다른 게임 파일(/index.html, /game.js, /alchemy/, /themepark/, /vercel.json, /README.md)은 건드리지 마.
- localStorage 키: `familycar-save-v1` (이름·얼굴·별·소리 설정).
- 대화와 보고는 한국어로.

## 구조
- `index.html` — 화면 틀과 CSS, Firebase compat SDK 9.22.0 (gstatic) 불러옴
- `js/net.js` — 통신. `NET.create()`
  - 기본: Firebase Realtime DB (캠프파이어와 같은 lomxx-calculator 프로젝트), 경로 `familycar/rooms/{4자리코드}`
    - `players/{id}` 접속자(onDisconnect 삭제, 15초 하트비트, 45초 지나면 빠진 걸로 봄)
    - `state` = `{j: JSON문자열, ts}` (Firebase 배열/null 문제를 피하려고 문자열로 저장)
    - `a` 행동 큐(방장만 읽고 지움), `ink` 그림 획(JSON 문자열)
  - `?net=local` → BroadcastChannel (같은 브라우저 탭끼리 테스트용, `&nm=이름`으로 이름을 정함)
- `js/data.js` — 빙고 물건, 그림 단어, 단서 문제, 키패드 기호, 전선 색
- `js/game.js` — 화면과 게임 진행
  - **방장이 진행을 맡음**: 다른 폰은 `send({t:...})`로 행동만 보내고, 방장 폰이 `onAct`에서 처리한 뒤 `commit()`으로 전체 상태를 씀
  - 방장이 사라지면(접속자 목록에서 빠지고 6초 더 지나면) 남은 사람 중 먼저 들어온 사람이 이어받음
  - 시간 제한은 서버 시각 기준 `endAt`, 방장이 250ms마다 `hostTick`
  - 게임마다 `INIT.x / ACT.x / TICK.x / RENDER.x`
  - 축하/실패 연출은 `H.fx` (n이 커지면 모든 폰에 표시되고, 별이 각 폰에 쌓임)
  - 테스트용 `window.__FC`

## 게임 (모두 협동)
1. 창밖 빙고 — 5×5 공용판, 누구든 눌러서 표시(누른 사람 얼굴이 찍힘)
2. 마음 맞추기 — The Mind 방식, 숫자 말하지 않고 작은 카드부터 내기, 2명부터
3. 폭탄 해체 — 담당 1명만 폭탄을 보고, 나머지는 설명서를 나눠 봄, 3라운드, 2명부터
4. 그림 릴레이 — 그리는 사람 폰의 획이 다른 폰에 실시간으로 보이고, 각자 폰으로 정답 입력, 2명부터
5. 단서 탐정 — 단서를 사람마다 나눠 주고 보기 6개 중에서 정답 맞히기, 하트 3개

## 테스트
`python3 -m http.server`로 폴더를 열고 Playwright로 같은 context에 페이지 3개(`index.html?net=local&nm=아빠` 등)를 띄워 끝까지 플레이.
