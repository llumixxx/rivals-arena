# 가족 파티 (familyparty)

마리오 파티 같은 게임: 가족이 **각자 폰으로** 같은 방에 들어가 주사위 보드판(부루마블처럼 땅 사기·통행료)을 돌고,
한 라운드마다 미니게임으로 코인을 벌어 별을 모은다. 컴퓨터(로봇) 참가자도 넣을 수 있음.
주소: https://rivals-arenaharang2.vercel.app/familyparty/

## 규칙
- 빌드 도구 없이 HTML/CSS/JS만. 상대경로만. 다른 게임 폴더는 건드리지 마.
- 닌텐도 캐릭터·이름은 쓰지 않음 (이모지 얼굴만).
- localStorage 키: `familyparty-save-v1`. 대화·보고는 한국어.

## 구조
- `js/net.js` — Firebase RTDB(lomxx-calculator, `familyparty/rooms/{코드}`): `p` 접속자, `state`(JSON 문자열, 방장이 씀), `a` 행동 큐, `live/{id}` 미니게임 실시간 값. `?net=local`이면 BroadcastChannel
- `js/game.js` — 방/대기실/보드/결과 화면 + 방장 진행
  - 방장만 진행(hostTick 150ms): board(roll→rolling→move→ask→after) → mgintro(7초 설명) → mg → mgres(7초) → 다음 라운드 … → end
  - 보드 24칸 `BOARD` (t: S 출발, l 땅, b 파랑+3, r 빨강-3, k 행운카드, w 워프, f 휴게소, g 보물상자). 별은 파랑 칸 중 하나에 있고 지나가면 20코인에 살 수 있음
  - 땅: 사면 통행료 = ceil(가격/2)×레벨, 내 땅에 다시 서면 업그레이드(레벨2)
  - 출발을 지나면 월급 +5. 끝나면 미니게임왕·코인왕에게 보너스 별, 별→코인 순으로 순위
  - 로봇: 방장이 대신 주사위/선택, 미니게임 점수는 `bot(skill)`, 실시간 값은 `botLive(skill, 경과초)`
  - 테스트용 `?fast=1`(대기시간 1/4), `window.__FP.autoMg`, `window.__FP.forceMg='race'`
- `js/minigames.js` — `FP.MG[이름]={name,e,how,dur,fmt,bot,botLive?,team?,run(ctx)}`. 점수는 전부 **작을수록 좋음**
  - race 카트 레이스(시드로 같은 장애물), tug 줄다리기(팀전, live 합계 평균 비교), react 반응속도, find 그림 찾기, balloon 풍선, timer 10초 맞추기
  - 상금: 1등 10, 2등 6, 3등 4, 4등 2 / 줄다리기는 이긴 팀 8, 진 팀 2

## 테스트
`/home/claude/fptest/a.mjs`(사람 2 + 로봇 2로 5라운드 끝까지), `b.mjs`(미니게임 6개를 실제로 눌러서 플레이)
