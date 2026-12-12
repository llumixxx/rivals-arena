/* 우리 가족 드라이브 게임 — 각자 폰으로 하는 협동 미니게임 */
(()=>{'use strict';
const D=window.FC_DATA,$=id=>document.getElementById(id);
const rnd=Math.random,RI=(a,b)=>Math.floor(a+rnd()*(b-a+1)),pick=a=>a[Math.floor(rnd()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));

// ---------------- 저장 (이 폰에만)
const SKEY='familycar-save-v1';
let SV={me:null,stars:0,sound:true,played:0};
try{const s=JSON.parse(localStorage.getItem(SKEY));if(s)SV=Object.assign(SV,s)}catch(e){}
const persist=()=>{try{localStorage.setItem(SKEY,JSON.stringify(SV))}catch(e){}};
if(!SV.me||!SV.me.id){SV.me={id:'p'+Math.random().toString(36).slice(2,9),name:'',emoji:pick(D.AVATARS)};persist()}
const TEST=/[?&]net=local/.test(location.search);
const ME=TEST?{id:'t'+Math.random().toString(36).slice(2,8),name:new URLSearchParams(location.search).get('nm')||'테스터',emoji:pick(D.AVATARS)}:SV.me;

// ---------------- 소리·진동·알림
let actx=null;
function beep(f=660,d=0.12,type='sine',v=0.08){if(!SV.sound)return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.value=f;o.connect(g);g.connect(actx.destination);const t=actx.currentTime;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);o.start(t);o.stop(t+d+0.02)}catch(e){}}
const tune=(arr)=>arr.forEach(([f,t],i)=>setTimeout(()=>beep(f,0.14,'triangle'),t||i*110));
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
let toastT;function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2300)}
function cele(e,txt){const c=$('cele');c.innerHTML=`<div><b>${esc(e)}</b>${esc(txt)}</div>`;c.hidden=false;clearTimeout(cele.t);cele.t=setTimeout(()=>c.hidden=true,1650)}
function sheet(html){$('sheetIn').innerHTML=html;$('sheet').hidden=false}
const closeSheet=()=>$('sheet').hidden=true;
$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
$('sndBtn').onclick=()=>{SV.sound=!SV.sound;persist();$('sndBtn').textContent=SV.sound?'🔊':'🔇';if(SV.sound)beep(880)};
$('sndBtn').textContent=SV.sound?'🔊':'🔇';
const updStars=()=>{$('stars').textContent='⭐ '+SV.stars};updStars();

// ---------------- 화면 꺼짐 방지
let wake=null;async function keepAwake(){try{if('wakeLock' in navigator&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>wake=null)}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&code)keepAwake()});

// ---------------- 게임 목록
const GAMES={
 bingo:{n:'창밖 빙고',e:'🚗',d:'창밖에서 찾으면 누구든 눌러요. 다 같이 줄을 완성!',min:1},
 mind:{n:'마음 맞추기',e:'🔢',d:'숫자는 말하지 말고 눈치로 작은 카드부터 내요',min:2},
 bomb:{n:'폭탄 해체',e:'💣',d:'한 명은 폭탄, 나머지는 설명서! 말로 협동해요',min:2},
 draw:{n:'그림 릴레이',e:'🎨',d:'내 폰에 그리면 가족 폰에 실시간으로! 맞혀요',min:2},
 clue:{n:'단서 탐정',e:'🔍',d:'각자 다른 단서를 받아요. 모아서 정답 찾기',min:1}};

// ---------------- 연결·방
let net=null,code='',players={},ST=null,H=null,isHost=false,unActs=null,hostIv=null,lastFx=null,hostGone=0,online=true;
const scr=$('scr');
function who(id){const p=players[id];if(p)return[p.name||'?',p.emoji||'🙂'];const w=ST&&ST.who&&ST.who[id];return w||['?','🙂']}
const nm=id=>who(id)[0],em=id=>who(id)[1];
function present(){return Object.keys(players).sort((a,b)=>(players[a].ts0||0)-(players[b].ts0||0)||a.localeCompare(b))}
function newCode(){return String(RI(1000,9999))}
function connect(){if(net)return true;net=NET.create();if(!net.ok){toast('인터넷 연결이 필요해요 📶');net=null;return false}return true}
async function createRoom(){if(!connect())return;let c=newCode();for(let i=0;i<6;i++){if(!(await net.exists(c)))break;c=newCode()}
 enterRoom(c,true)}
async function joinRoom(c){c=String(c||'').replace(/\D/g,'').slice(0,4);if(c.length!==4){toast('방 코드 4자리를 넣어 주세요');return}if(!connect())return;
 const ok=await net.exists(c);if(!ok){toast('그 방이 없어요. 코드를 다시 확인해 주세요');return}enterRoom(c,false)}
function enterRoom(c,create){code=c;ST=null;lastFx=null;players={};const m={id:ME.id,name:ME.name,emoji:ME.emoji,ts0:Date.now()};net.join(code,m);
 net.onPlayers(p=>{players=p;if(isHost)syncWho();render()});
 net.onState(st=>{if(!st)return;ST=st;
  if(lastFx===null)lastFx=st.fx?st.fx.n:0;else if(st.fx&&st.fx.n>lastFx){lastFx=st.fx.n;showFx(st.fx)}
  if(st.host===ME.id&&!isHost)becomeHost();else if(st.host!==ME.id&&isHost)stopHost();render()});
 net.onInk(o=>{inkIn=o;drawInk()});
 net.onOnline(on=>{if(!on&&online)toast('연결이 잠깐 끊겼어요… 다시 잇는 중 📶');online=on});
 if(create){H={host:ME.id,v:1,ts:net.now(),phase:'lobby',game:'',g:{},stars:0,fx:{n:0},who:{},order:[]};ST=clone(H);becomeHost();commit()}
 $('exitBtn').hidden=false;try{history.replaceState(null,'','?'+(location.search.includes('net=local')?'net=local&':'')+'room='+code)}catch(e){}
 keepAwake();render()}
function leaveRoom(){if(net){stopHost();net.leave()}net=null;code='';ST=null;H=null;players={};$('exitBtn').hidden=true;try{history.replaceState(null,'',location.pathname+(location.search.includes('net=local')?'?net=local':''))}catch(e){}try{wake&&wake.release()}catch(e){}renderStart()}
$('exitBtn').onclick=()=>sheet(`<h2>방에서 나갈까요?</h2><p class="muted">다시 같은 코드로 들어올 수 있어요.</p><div class="row" style="margin-top:12px"><button class="btn" data-x="no">계속하기</button><button class="btn r" data-x="yes">나가기</button></div>`);
$('sheetIn').addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;if(b.dataset.x==='yes'){closeSheet();leaveRoom()}else if(b.dataset.x==='no')closeSheet()});
// 방장이 사라지면 남은 사람 중 첫 번째가 이어받음
setInterval(()=>{if(!ST||!code||isHost)return;if(players[ST.host]){hostGone=0;return}hostGone+=2;if(hostGone>=6){const pr=present();if(pr[0]===ME.id){H=clone(ST);H.host=ME.id;becomeHost();commit();toast('👑 방장이 나가서 제가 이어받았어요')}}},2000);
function becomeHost(){if(isHost)return;isHost=true;if(!H||H.v<(ST?ST.v:0))H=clone(ST);unActs=net.listenActs(onAct);hostIv=setInterval(hostTick,250);syncWho()}
function stopHost(){if(!isHost)return;isHost=false;if(unActs)unActs();unActs=null;clearInterval(hostIv)}
function commit(){H.v++;H.ts=net.now();net.setState(H)}
function syncWho(){if(!H)return;let ch=false;for(const id in players){const p=players[id];const w=[p.name||'?',p.emoji||'🙂'];if(!H.who[id]||H.who[id][0]!==w[0]||H.who[id][1]!==w[1]){H.who[id]=w;ch=true}}if(ch)commit()}
function send(a){a.from=ME.id;net.send(a)}
function fx(e,t,s=0,snd='ok'){H.fx={n:(H.fx?H.fx.n:0)+1,e,t,s,snd};if(s)H.stars+=s}
function showFx(f){cele(f.e,f.t);if(f.s>0){SV.stars+=f.s;persist();updStars()}
 if(f.snd==='ok')tune([[660],[880],[1100]]);else if(f.snd==='bad'){beep(200,0.35,'sawtooth',0.07);buzz([80,60,80])}else if(f.snd==='boom'){beep(90,0.6,'sawtooth',0.1);buzz(400)}else beep(700)}

// ---------------- 방장: 행동 처리
function onAct(a){if(!H)return;const g=H.g;
 if(a.t==='start'){const G=GAMES[a.game];if(!G)return;const pr=present();if(pr.length<G.min)return;H.order=pr;H.game=a.game;H.phase='play';H.res=null;H.g={s0:H.stars};INIT[a.game]();commit();return}
 if(a.t==='lobby'){H.phase='lobby';H.game='';H.g={};commit();return}
 if(H.phase!=='play')return;const f=ACT[H.game];if(f&&f(a,g)!==false)commit()}
function hostTick(){if(!H||H.phase!=='play')return;const f=TICK[H.game];if(f&&f(H.g,net.now()))commit()}
function finish(title,sub,win){H.phase='result';H.res={game:H.game,title,sub,win,stars:H.stars-(H.g.s0||0)}}
function nextPresent(i){const n=H.order.length;for(let k=0;k<n;k++){const id=H.order[(i+k)%n];if(players[id])return[(i+k)%n,id]}return[i%n,H.order[i%n]]}

const INIT={},ACT={},TICK={};
// ---- 창밖 빙고
INIT.bingo=()=>{const it=shuffle(D.BINGO).slice(0,24);it.splice(12,0,['🚗','우리 차']);Object.assign(H.g,{items:it,marks:it.map((x,i)=>i===12?'🚗':''),lines:0,best:0,full:false})};
function bingoLines(m){const L=[];for(let r=0;r<5;r++)L.push([0,1,2,3,4].map(c=>r*5+c));for(let c=0;c<5;c++)L.push([0,1,2,3,4].map(r=>r*5+c));L.push([0,6,12,18,24],[4,8,12,16,20]);return L.filter(l=>l.every(i=>m[i])).length}
ACT.bingo=(a,g)=>{if(a.t==='mark'){const i=a.i|0;if(i===12||i<0||i>24)return false;g.marks[i]=g.marks[i]?'':em(a.from);const L=bingoLines(g.marks);g.lines=L;
  if(L>g.best){fx('🎉',L+'줄 빙고!',L-g.best);g.best=L}if(!g.full&&g.marks.every(x=>x)){g.full=true;fx('🏆','전부 다 찾았어요!',5)}return}
 if(a.t==='newboard'){const s0=g.s0;INIT.bingo();H.g.s0=s0;return}return false};
// ---- 마음 맞추기
INIT.mind=()=>{const n=H.order.length;Object.assign(H.g,{L:1,maxL:n<=2?10:n===3?8:6,lives:Math.min(4,Math.max(2,n)),pile:[],miss:[],status:'play'});dealMind()};
function dealMind(){const g=H.g;const deck=shuffle([...Array(100)].map((_,i)=>i+1));g.hands={};for(const id of H.order)g.hands[id]=deck.splice(0,g.L).sort((a,b)=>a-b);g.pile=[];g.miss=[]}
ACT.mind=(a,g)=>{if(a.t!=='play'||g.status!=='play')return false;const h=g.hands[a.from];if(!h||!h.length)return false;const c=h.shift();g.pile.push([c,a.from]);
 const low=[];for(const id in g.hands){const hh=g.hands[id];while(hh.length&&hh[0]<c)low.push([hh.shift(),id])}
 if(low.length){g.lives--;g.miss=low;fx('💥','앗! '+low.map(([c,id])=>nm(id)+' '+c).join(', ')+' 이(가) 더 작았어요',0,'bad');if(g.lives<=0){g.status='over';g.nextAt=net.now()+2600;return}}
 if(Object.values(g.hands).every(h=>!h.length)){if(g.L>=g.maxL){fx('🏆','모든 단계 성공!',5);finish('마음이 딱 맞았어요!','레벨 '+g.L+'까지 전부 성공',true);return}
  const bonus=[3,6,9].includes(g.L);if(bonus)g.lives++;fx('✨','레벨 '+g.L+' 성공!'+(bonus?' ❤️ +1':''),1);g.status='clear';g.nextAt=net.now()+2300}};
TICK.mind=(g,now)=>{if(g.status==='clear'&&now>g.nextAt){g.L++;g.status='play';dealMind();return true}if(g.status==='over'&&now>g.nextAt){finish('하트가 다 떨어졌어요','레벨 '+g.L+'까지 갔어요',false);return true}};
// ---- 폭탄 해체
const COLS=Object.keys(D.WIRE);
function wireAns(c,odd){const n=c.length,cnt=k=>c.filter(x=>x===k).length,last=c[n-1],lastIdx=k=>c.lastIndexOf(k);
 if(n===3){if(!cnt('red'))return 1;if(last==='white')return n-1;if(cnt('blue')>1)return lastIdx('blue');return n-1}
 if(n===4){if(cnt('red')>1&&odd)return lastIdx('red');if(last==='yellow'&&!cnt('red'))return 0;if(cnt('blue')===1)return 0;if(cnt('yellow')>1)return n-1;return 1}
 if(n===5){if(last==='black'&&odd)return 3;if(cnt('red')===1&&cnt('yellow')>1)return 0;if(!cnt('black'))return 1;return 0}
 if(!cnt('yellow')&&odd)return 2;if(cnt('yellow')===1&&cnt('white')>1)return 3;if(!cnt('red'))return n-1;return 3}
function newBomb(){const g=H.g;const[ix,def]=nextPresent(g.round);g.def=def;const dig=RI(0,9);const L='ABCDEFGHJKLMNPQRSTUVWXZ';g.serial=pick(L)+pick(L)+RI(1,9)+pick(L)+RI(0,9)+dig;
 const n=RI(3,6);const cols=[...Array(n)].map(()=>pick(COLS));g.w={cols,ans:wireAns(cols,dig%2===1),cut:[],done:false};
 g.k=null;if(g.round>=1){for(let t=0;t<50;t++){const ci=RI(0,5);const col=D.KEYPAD[ci];const s=shuffle(col).slice(0,4);if(D.KEYPAD.filter((cc,i)=>i!==ci&&s.every(x=>cc.includes(x))).length)continue;g.k={syms:shuffle(s),ord:s.slice().sort((a,b)=>col.indexOf(a)-col.indexOf(b)),prog:0,done:false};break}}
 g.strikes=0;g.endAt=net.now()+[90,80,70][g.round]*1000;g.status='live';
 const readers=H.order.filter(id=>id!==def);const pages=['w1','w2'];if(g.k)pages.push('k');g.pages={};readers.forEach(id=>g.pages[id]=[]);pages.forEach((p,i)=>{if(readers.length)g.pages[readers[i%readers.length]].push(p)})}
INIT.bomb=()=>{Object.assign(H.g,{round:0,res:[]});newBomb()};
function bombStrike(g){g.strikes++;if(g.strikes>=3){bombBoom(g);return}fx('⚠️','실수! ('+g.strikes+'/3)',0,'bad')}
function bombBoom(g){g.status='boom';g.res.push(false);g.nextAt=net.now()+3200;fx('💥','펑!! 폭탄이 터졌어요',0,'boom')}
function bombCheck(g){if(g.w.done&&(!g.k||g.k.done)){g.status='ok';g.res.push(true);g.nextAt=net.now()+3200;fx('💚','해체 성공!',2)}}
ACT.bomb=(a,g)=>{if(g.status!=='live'||a.from!==g.def)return false;
 if(a.t==='cut'){const i=a.i|0;if(g.w.done||g.w.cut.includes(i))return false;g.w.cut.push(i);if(i===g.w.ans)g.w.done=true;else bombStrike(g);if(g.status==='live')bombCheck(g);return}
 if(a.t==='key'&&g.k&&!g.k.done){if(a.s===g.k.ord[g.k.prog]){g.k.prog++;if(g.k.prog>=4)g.k.done=true;bombCheck(g)}else{g.k.prog=0;bombStrike(g)}return}return false};
TICK.bomb=(g,now)=>{if(g.status==='live'&&now>g.endAt){bombBoom(g);return true}if((g.status==='ok'||g.status==='boom')&&now>g.nextAt){g.round++;if(g.round>=3){const w=g.res.filter(x=>x).length;if(w===3)fx('🏆','폭탄 3개 모두 해체!',3);finish(w===3?'완벽한 폭탄 해체반!':w?'폭탄 '+w+'개 해체!':'다음엔 꼭 해체해요!',w+' / 3 성공',w>0);return true}newBomb();return true}};
// ---- 그림 릴레이
function norm(s){return String(s||'').replace(/\s+/g,'').toLowerCase()}
function newDrawWord(g){if(!g.deck.length)g.deck=shuffle(D.DRAW);g.word=g.deck.pop();g.ink=(g.ink||0)+1;net.setInk({id:g.ink,s:[]})}
function newDrawTurn(){const g=H.g;const[ix,id]=nextPresent(g.turn);g.drawer=id;g.skips=2;g.endAt=net.now()+75000;g.status='draw';newDrawWord(g)}
INIT.draw=()=>{Object.assign(H.g,{turn:0,turns:Math.max(2,H.order.length),score:0,chat:[],deck:shuffle(D.DRAW)});newDrawTurn()};
ACT.draw=(a,g)=>{if(g.status!=='draw')return false;
 if(a.t==='guess'&&a.from!==g.drawer){const ok=norm(a.text)===norm(g.word);g.chat.push([a.from,String(a.text).slice(0,20),ok?1:0]);if(g.chat.length>8)g.chat.shift();
  if(ok){g.score++;fx('🎉',nm(a.from)+' 정답! "'+g.word+'"',g.score%2===0?1:0);newDrawWord(g)}return}
 if(a.t==='skip'&&a.from===g.drawer&&g.skips>0){g.skips--;g.chat.push(['',`패스! 정답은 "${g.word}"`,2]);if(g.chat.length>8)g.chat.shift();newDrawWord(g);return}return false};
TICK.draw=(g,now)=>{if(g.status==='draw'&&now>g.endAt){g.status='end';g.nextAt=now+3000;g.chat.push(['',`⏰ 시간 끝! 정답은 "${g.word}"`,2]);if(g.chat.length>8)g.chat.shift();return true}
 if(g.status==='end'&&now>g.nextAt){g.turn++;if(g.turn>=g.turns){const goal=g.turns*2;if(g.score>=goal)fx('🏆','목표 달성!',2);finish(g.score>=goal?'그림 천재 가족!':'재밌었어요!','모두 '+g.score+'개 맞혔어요 (목표 '+goal+'개)',g.score>=goal);return true}newDrawTurn();return true}};
// ---- 단서 탐정
INIT.clue=()=>{Object.assign(H.g,{deck:shuffle(D.CLUE).slice(0,5),idx:0,lives:3});newClue()};
function newClue(){const g=H.g;const p=g.deck[g.idx];g.ans=p.a;g.opts=shuffle([p.a,...shuffle(p.d).slice(0,5)]);g.wrong=[];g.status='play';const ids=H.order;g.hints={};ids.forEach(id=>g.hints[id]=[]);
 const hs=shuffle(p.h);hs.forEach((h,i)=>g.hints[ids[i%ids.length]].push(h));if(ids.length>=4)ids.forEach((id,i)=>{if(g.hints[id].length<2)g.hints[id].push(hs[(i+3)%hs.length])})}
ACT.clue=(a,g)=>{if(a.t!=='guess'||g.status!=='play'||g.wrong.includes(a.o))return false;
 if(a.o===g.ans){g.status='ok';g.nextAt=net.now()+2400;fx('🎯','정답! '+g.ans+' ('+nm(a.from)+')',1);return}
 g.wrong.push(a.o);g.lives--;if(g.lives<=0){g.status='fail';g.nextAt=net.now()+2600;fx('😢','정답은 '+g.ans+'였어요',0,'bad');return}fx('❌','땡! 단서를 더 모아 봐요',0,'bad')};
TICK.clue=(g,now)=>{if(g.status==='ok'&&now>g.nextAt){g.idx++;if(g.idx>=g.deck.length){fx('🏆','사건 전부 해결!',3);finish('명탐정 가족!','5문제 모두 해결',true);return true}newClue();return true}
 if(g.status==='fail'&&now>g.nextAt){finish('이번 사건은 어려웠어요','5문제 중 '+g.idx+'개 해결',false);return true}};

// ---------------- 화면
function renderSetup(back){$('title').textContent='🚗 우리 가족 드라이브 게임';
 scr.innerHTML=`<div class="scroll"><div class="card col"><h2 style="font-size:26px">내 이름과 얼굴</h2><input class="txt" id="nmIn" maxlength="8" placeholder="예: 아빠, 하랑" value="${esc(ME.name)}">
  <div class="emo" id="emoG">${D.AVATARS.map(e=>`<button data-e="${e}" class="${e===ME.emoji?'on':''}">${e}</button>`).join('')}</div>
  <button class="btn y" id="saveMe">좋아요!</button></div></div>`;
 $('emoG').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;ME.emoji=b.dataset.e;[...$('emoG').children].forEach(x=>x.classList.toggle('on',x===b))};
 $('saveMe').onclick=()=>{const n=$('nmIn').value.trim().slice(0,8);if(!n){toast('이름을 써 주세요');return}ME.name=n;persist();if(net&&code){net.updateMe({name:ME.name,emoji:ME.emoji});render()}else renderStart()}}
function renderStart(){$('title').textContent='🚗 우리 가족 드라이브 게임';const q=new URLSearchParams(location.search).get('room')||'';
 const unl=Math.floor(SV.stars/10);
 scr.innerHTML=`<div class="scroll col">
  <a href="../familyparty/index.html" class="card" style="display:flex;align-items:center;gap:10px;text-decoration:none;color:inherit;background:#e9e3ff"><span style="font-size:34px">🎲</span><span style="flex:1"><b style="font-size:19px">새 게임: 가족 파티</b><br><span class="muted">주사위 보드판 + 카트 레이스·줄다리기 미니게임</span></span>▶</a>
  <a href="../jumpfamily/index.html" class="card" style="display:flex;align-items:center;gap:10px;text-decoration:none;color:inherit;background:var(--y)"><span style="font-size:34px">🐾</span><span style="flex:1"><b style="font-size:19px">새 게임: 점프 패밀리</b><br><span class="muted">각자 캐릭터로 같이 달리는 협동 점프 게임</span></span>▶</a>
  <button class="card" id="meCard" style="display:flex;align-items:center;gap:12px;text-align:left"><span style="font-size:42px">${ME.emoji}</span><span style="flex:1"><b style="font-size:20px">${esc(ME.name)}</b><br><span class="muted">눌러서 이름·얼굴 바꾸기</span></span>✏️</button>
  <div class="card col"><h2 style="font-size:24px">👨‍👩‍👧‍👦 각자 폰으로 같이 해요</h2><p class="muted" style="margin:0">한 명이 방을 만들고, 나머지는 같은 4자리 코드로 들어와요. 차에서 데이터만 켜져 있으면 돼요.</p>
   <button class="btn y" id="mk">🚗 방 만들기</button>
   <div class="row" style="align-items:stretch"><input class="txt" id="cdIn" inputmode="numeric" maxlength="4" placeholder="방 코드 4자리" value="${esc(q)}" style="flex:1.4;text-align:center;letter-spacing:6px;font-weight:800"><button class="btn g" id="jn">들어가기</button></div></div>
  <div class="road"></div>
  <div class="card"><h3 style="font-size:19px">🏅 우리 가족 여행 스티커 <span class="muted">(별 10개마다 하나)</span></h3><div class="stk">${D.STICKERS.map((s,i)=>`<div class="${i<unl?'':'off'}">${s}</div>`).join('')}</div></div>
  <div class="card"><h3 style="font-size:19px;margin-bottom:6px">🎮 들어 있는 게임</h3>${Object.values(GAMES).map(g=>`<div style="padding:4px 0"><b>${g.e} ${g.n}</b> <span class="muted">${g.d}</span></div>`).join('')}</div></div>`;
 $('meCard').onclick=()=>renderSetup();$('mk').onclick=()=>{beep(700);createRoom()};$('jn').onclick=()=>{beep(700);joinRoom($('cdIn').value)};
 $('cdIn').addEventListener('keydown',e=>{if(e.key==='Enter')joinRoom($('cdIn').value)})}
function famBar(){const pr=present();return`<div class="fam">${pr.map(id=>`<div class="av ${id===ME.id?'me':''} ${ST&&ST.host===id?'host':''}"><div class="e">${esc(em(id))}</div><div class="n">${esc(nm(id))}</div></div>`).join('')}</div>`}
let lastKey='';
function render(){if(!code){return}$('title').textContent='🚗 방 '+code;
 if(!ST){scr.innerHTML='<div class="scroll center"><div class="card" style="margin-top:30px"><div class="big">🚗</div><p>방에 연결하는 중…</p></div></div>';lastKey='';return}
 const key=ST.phase+'|'+ST.game+'|'+(ST.game==='draw'&&ST.g?ST.g.turn+'|'+ST.g.drawer:'');
 if(ST.phase==='lobby')renderLobby();else if(ST.phase==='result')renderResult();else if(ST.game==='draw')renderDraw(key!==lastKey);else (RENDER[ST.game]||(()=>{}))();
 lastKey=key;tickTimers()}
function renderLobby(){const n=present().length;
 scr.innerHTML=`<div class="scroll col">${famBar()}
  <div class="card center"><div class="muted">방 코드 — 가족에게 알려주세요</div><div class="big" style="letter-spacing:10px;margin:4px 0">${code}</div><button class="btn" id="share" style="min-height:44px;font-size:16px;padding:8px 14px">🔗 초대 링크 보내기</button></div>
  <div class="hd"><h2>🎮 게임 고르기</h2><span>${n}명 접속</span></div>
  <div class="games">${Object.entries(GAMES).map(([k,g])=>`<button class="gc" data-g="${k}" ${n<g.min?'style="opacity:.5"':''}><span class="e">${g.e}</span><b>${g.n}</b><span>${g.d}</span><small>${n<g.min?'👥 '+g.min+'명부터':'협동 · 누구나 시작 가능'}</small></button>`).join('')}</div>
  <p class="muted center" style="color:#14213d">아무나 게임을 눌러 시작할 수 있어요 · 별은 모두 같이 모아요</p></div>`;
 scr.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const g=GAMES[b.dataset.g];if(present().length<g.min){toast(g.n+'은(는) '+g.min+'명부터 할 수 있어요');return}beep(700);send({t:'start',game:b.dataset.g})});
 $('share').onclick=async()=>{const url=location.origin+location.pathname+'?room='+code;try{if(navigator.share){await navigator.share({title:'우리 가족 드라이브 게임',text:'방 코드 '+code+' 로 들어와요!',url});return}}catch(e){}try{await navigator.clipboard.writeText(url);toast('링크를 복사했어요 📋')}catch(e){toast('방 코드: '+code)}}}
function renderResult(){const r=ST.res||{};const G=GAMES[r.game]||{e:'🎮',n:''};
 scr.innerHTML=`<div class="scroll col">${famBar()}<div class="card center col" style="margin-top:8px"><div class="big" style="font-size:72px">${r.win?'🏆':G.e}</div><h2 style="font-size:30px">${esc(r.title)}</h2><p class="muted" style="margin:0">${esc(G.n)} · ${esc(r.sub)}</p>
  <div class="chip" style="align-self:center;font-size:20px;background:var(--y)">가족 별 +${r.stars||0} ⭐</div>
  <button class="btn y" id="again">🔁 한 번 더</button><button class="btn" id="lob">🎮 다른 게임 고르기</button></div></div>`;
 $('again').onclick=()=>send({t:'start',game:r.game});$('lob').onclick=()=>send({t:'lobby'})}
function hdr(title,right){return`<div class="hd"><h2>${title}</h2><span>${right||''}</span></div>`}
const backBtn=()=>`<button class="btn" data-lobby style="min-height:44px;font-size:15px;padding:8px">🏠 게임 그만하고 고르기</button>`;
function bindBack(){scr.querySelectorAll('[data-lobby]').forEach(b=>b.onclick=()=>sheet(`<h2>게임을 끝낼까요?</h2><p class="muted">모두 게임 고르기 화면으로 돌아가요.</p><div class="row" style="margin-top:12px"><button class="btn" data-x="no">계속하기</button><button class="btn r" id="endG">끝내기</button></div>`)||setTimeout(()=>{const e=$('endG');if(e)e.onclick=()=>{closeSheet();send({t:'lobby'})}},0))}
const RENDER={};
// ---- 빙고 화면
RENDER.bingo=()=>{const g=ST.g;
 scr.innerHTML=`<div class="scroll col">${hdr('🚗 창밖 빙고','<b style="background:var(--y);color:#14213d;border-radius:99px;padding:4px 12px">'+g.lines+'줄 빙고</b>')}
  <style>.bg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}.bc{position:relative;background:#fff;border-radius:12px;aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px;box-shadow:0 3px 0 rgba(0,0,0,.1)}
  .bc .i{font-size:22px;line-height:1}.bc .t{font-size:10px;font-weight:800;line-height:1.15;text-align:center;word-break:keep-all}.bc.on{background:var(--y)}.bc .m{position:absolute;right:2px;top:1px;font-size:15px}</style>
  <div class="bg">${g.items.map((it,i)=>`<button class="bc ${g.marks[i]?'on':''}" data-i="${i}"><span class="i">${it[0]}</span><span class="t">${esc(it[1])}</span>${g.marks[i]&&i!==12?`<span class="m">${esc(g.marks[i])}</span>`:''}</button>`).join('')}</div>
  <p class="muted center" style="margin:2px 0;color:#14213d">창밖에서 찾으면 누구든 눌러요. 잘못 눌렀으면 다시 누르면 취소!</p>
  <div class="row"><button class="btn" id="nb" style="min-height:44px;font-size:15px">🔄 새 빙고판</button>${backBtn()}</div></div>`;
 scr.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{beep(800,0.06);send({t:'mark',i:+b.dataset.i})});$('nb').onclick=()=>send({t:'newboard'});bindBack()};
// ---- 마음 맞추기 화면
RENDER.mind=()=>{const g=ST.g;const my=(g.hands&&g.hands[ME.id])||[];const top=g.pile.length?g.pile[g.pile.length-1]:null;
 scr.innerHTML=`<div class="scroll col">${hdr('🔢 레벨 '+g.L+' / '+g.maxL,'<span class="lives">'+'❤️'.repeat(Math.max(0,g.lives))+'</span>')}
  <div class="card center"><div class="muted">지금까지 낸 카드</div><div class="big" style="font-size:76px;margin:6px 0">${top?top[0]:'—'}</div><div class="muted">${top?esc(em(top[1])+' '+nm(top[1]))+'님이 냈어요':'아직 아무도 안 냈어요'}</div>
   ${g.pile.length>1?`<div style="margin-top:6px;font-weight:800;opacity:.6">${g.pile.slice(-7,-1).map(p=>p[0]).join(' · ')}</div>`:''}
   ${g.miss&&g.miss.length?`<div style="margin-top:6px;color:var(--bad);font-weight:800">💥 버려진 카드: ${g.miss.map(([c,id])=>c+'('+esc(nm(id))+')').join(', ')}</div>`:''}</div>
  <div class="card"><div class="muted" style="margin-bottom:6px">내 카드 (작은 것부터 나가요)</div><div style="display:flex;flex-wrap:wrap;gap:8px">${my.map(c=>`<div style="background:var(--y);border-radius:14px;padding:12px 0;width:64px;text-align:center;font-family:Jua;font-size:30px">${c}</div>`).join('')||'<span class="muted">다 냈어요! 기다려요 😊</span>'}</div></div>
  <button class="btn ${my.length&&g.status==='play'?'y':''}" id="play" style="min-height:70px;font-size:22px" ${my.length&&g.status==='play'?'':'disabled'}>👉 ${my.length?my[0]+' 내기':'다 냈어요'}</button>
  <div class="card" style="padding:10px 12px">${H_order().map(id=>`<span style="display:inline-block;margin:2px 8px 2px 0;font-weight:800">${esc(em(id))} ${esc(nm(id))}: ${(g.hands[id]||[]).length}장</span>`).join('')}</div>
  <p class="muted center" style="margin:0;color:#14213d">🤫 숫자는 말하면 안 돼요! "이제 낼게~" 정도만 OK. 1~100 중 가장 작은 카드부터 차례로!</p>${backBtn()}</div>`;
 const b=$('play');if(b)b.onclick=()=>{beep(600);send({t:'play'})};bindBack()};
const H_order=()=>(ST.order||[]);
// ---- 폭탄 해체 화면
function manualHTML(pages,g){const P={
 w1:`<div class="card"><h3>✂️ 전선이 3개일 때</h3><ol><li>빨간 선이 없으면 → <b>두 번째</b> 선</li><li>마지막 선이 하양이면 → <b>마지막</b> 선</li><li>파란 선이 2개 이상이면 → <b>마지막 파란</b> 선</li><li>그 밖에는 → <b>마지막</b> 선</li></ol>
  <h3>✂️ 전선이 4개일 때</h3><ol><li>빨간 선이 2개 이상이고 시리얼 마지막 숫자가 홀수면 → <b>마지막 빨간</b> 선</li><li>마지막 선이 노랑이고 빨간 선이 없으면 → <b>첫 번째</b> 선</li><li>파란 선이 딱 1개면 → <b>첫 번째</b> 선</li><li>노란 선이 2개 이상이면 → <b>마지막</b> 선</li><li>그 밖에는 → <b>두 번째</b> 선</li></ol></div>`,
 w2:`<div class="card"><h3>✂️ 전선이 5개일 때</h3><ol><li>마지막 선이 검정이고 시리얼 마지막 숫자가 홀수면 → <b>네 번째</b> 선</li><li>빨간 선이 딱 1개이고 노란 선이 2개 이상이면 → <b>첫 번째</b> 선</li><li>검은 선이 없으면 → <b>두 번째</b> 선</li><li>그 밖에는 → <b>첫 번째</b> 선</li></ol>
  <h3>✂️ 전선이 6개일 때</h3><ol><li>노란 선이 없고 시리얼 마지막 숫자가 홀수면 → <b>세 번째</b> 선</li><li>노란 선이 딱 1개이고 하얀 선이 2개 이상이면 → <b>네 번째</b> 선</li><li>빨간 선이 없으면 → <b>마지막</b> 선</li><li>그 밖에는 → <b>네 번째</b> 선</li></ol></div>`,
 k:`<div class="card"><h3>🔣 기호 키패드</h3><p class="muted" style="margin:4px 0 8px">폭탄의 기호 4개가 <b>모두</b> 들어 있는 줄을 찾아서, 그 줄의 <b>위에서부터</b> 순서대로 누르라고 알려주세요.</p>
  <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:4px;text-align:center;font-size:24px">${D.KEYPAD.map((c,i)=>`<div style="background:#eef6fc;border-radius:10px;padding:4px 0"><div style="font-size:12px;font-weight:800">${i+1}줄</div>${c.map(s=>`<div>${s}</div>`).join('')}</div>`).join('')}</div></div>`};
 return`<div class="card" style="background:#fff8d6"><b>📖 설명서 읽는 법</b><div class="muted">규칙은 위에서부터 보고 <b>처음 맞는 것 하나</b>만 따라요. 선 순서는 맨 위가 첫 번째예요. 시리얼 번호는 폭탄 담당에게 물어보세요!</div></div>`+pages.map(p=>P[p]).join('')}
RENDER.bomb=()=>{const g=ST.g;const amDef=g.def===ME.id;const solo=H_order().length<2;const end=g.status!=='live';
 let h=`<div class="scroll col">${hdr('💣 폭탄 '+(g.round+1)+' / 3',`<span class="timer" data-end="${g.endAt}">--</span>`)}`;
 if(amDef||solo){h+=`<div class="card" style="background:#2b2f38;color:#fff"><div class="row" style="align-items:center"><div><div style="font-size:12px;opacity:.7">시리얼 번호</div><div style="font-family:monospace;font-size:24px;font-weight:800;letter-spacing:2px">${g.serial}</div></div><div style="text-align:right;font-size:22px">${'❌'.repeat(g.strikes)}${'⬜'.repeat(Math.max(0,3-g.strikes))}</div></div>
   <div style="margin-top:12px;font-weight:800">✂️ 전선 ${g.w.done?'✅':''}</div>${g.w.cols.map((c,i)=>{const cut=g.w.cut.includes(i);return`<button data-cut="${i}" ${cut||end||g.w.done?'disabled':''} style="display:flex;align-items:center;gap:10px;width:100%;padding:7px 4px;color:#fff"><span style="width:22px;font-weight:800">${i+1}</span><span style="flex:1;height:16px;border-radius:8px;background:${D.WIRE[c][1]};${cut?'background:repeating-linear-gradient(90deg,'+D.WIRE[c][1]+' 0 40%,transparent 40% 60%,'+D.WIRE[c][1]+' 60%);opacity:.5':''}"></span><span style="width:46px;font-size:13px">${D.WIRE[c][0]}</span><span style="font-size:20px">${cut?'💥':'✂️'}</span></button>`}).join('')}
   ${g.k?`<div style="margin-top:12px;font-weight:800">🔣 키패드 ${g.k.done?'✅':'('+g.k.prog+'/4)'}</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:6px">${g.k.syms.map(s=>{const done=g.k.done||g.k.ord.indexOf(s)<g.k.prog;return`<button data-key="${s}" ${end||g.k.done?'disabled':''} style="font-size:34px;background:${done?'#20a862':'#eee'};border-radius:14px;aspect-ratio:1">${s}</button>`}).join('')}</div>`:''}</div>
   ${amDef?'<p class="muted center" style="margin:0;color:#14213d">📢 <b>폭탄 담당!</b> 전선 색깔·개수, 시리얼 번호, 기호를 가족에게 말로 설명하고 시키는 대로 하세요</p>':''}`}
 if(!amDef){h+=`<div class="card center" style="padding:10px"><b>💣 폭탄 담당: ${esc(em(g.def))} ${esc(nm(g.def))}</b><div class="muted">폭탄은 담당 폰에만 보여요. 설명을 듣고 아래 설명서에서 답을 찾아 알려주세요!</div></div>`+manualHTML(solo?['w1','w2'].concat(g.k?['k']:[]):(g.pages[ME.id]||[]),g)}
 if(end)h+=`<div class="card center"><div class="big">${g.status==='ok'?'💚':'💥'}</div><b>${g.status==='ok'?'해체 성공!':'펑! 다음 폭탄으로…'}</b></div>`;
 h+=backBtn()+'</div>';scr.innerHTML=h;
 scr.querySelectorAll('[data-cut]').forEach(b=>b.onclick=()=>{beep(300,0.1,'square');send({t:'cut',i:+b.dataset.cut})});scr.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{beep(900,0.06);send({t:'key',s:b.dataset.key})});bindBack()};
// ---- 단서 탐정 화면
RENDER.clue=()=>{const g=ST.g;const mine=(g.hints&&g.hints[ME.id])||[];
 scr.innerHTML=`<div class="scroll col">${hdr('🔍 사건 '+(g.idx+1)+' / '+g.deck.length,'<span class="lives">'+'❤️'.repeat(Math.max(0,g.lives))+'</span>')}
  <div class="card" style="background:#fff8d6"><b>🕵️ 나만 아는 단서</b><div class="muted">가족에게 말로 알려주고, 가족 단서도 들어 보세요!</div>${mine.map(h=>`<div style="background:#fff;border-radius:14px;padding:10px 12px;margin-top:8px;font-weight:800;font-size:18px">📝 ${esc(h)}</div>`).join('')||'<p class="muted">이번엔 단서가 없어요. 가족 이야기를 잘 들어 보세요!</p>'}</div>
  <div class="hd" style="margin-top:4px"><h2 style="font-size:20px">정답은 뭘까요?</h2><span>누구든 골라요</span></div>
  <div class="games">${g.opts.map(o=>{const w=g.wrong.includes(o),ok=g.status!=='play'&&o===g.ans;return`<button class="btn ${ok?'g':''}" data-o="${esc(o)}" ${w||g.status!=='play'?'disabled':''} style="${w?'text-decoration:line-through':''}">${w?'❌ ':''}${esc(o)}</button>`}).join('')}</div>${backBtn()}</div>`;
 scr.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{beep(700);send({t:'guess',o:b.dataset.o})});bindBack()};
// ---- 그림 릴레이 화면
let inkIn=null,myStrokes=[],myInkId=0,penCol='#14213d',inkDirty=false,cvEl=null;
function renderDraw(rebuild){const g=ST.g;const amD=g.drawer===ME.id;
 if(rebuild||!$('dcv')){
  scr.innerHTML=`<div class="scroll col" style="gap:8px">${hdr('🎨 '+esc(em(g.drawer))+' '+esc(nm(g.drawer))+'의 그림','<span class="timer" data-end="'+g.endAt+'">--</span>')}
   <div class="card center" id="dword" style="padding:10px"></div>
   <div style="position:relative"><canvas id="dcv" width="900" height="900" style="width:100%;aspect-ratio:1;background:#fff;border-radius:20px;box-shadow:0 5px 0 rgba(0,0,0,.1);touch-action:none;display:block"></canvas></div>
   <div id="dtools"></div><div class="card" id="dchat" style="padding:10px 12px;min-height:60px"></div>${backBtn()}</div>`;
  cvEl=$('dcv');bindBack();if(amD)bindPen();else{$('dtools').innerHTML=`<form id="gf" class="row" style="align-items:stretch"><input class="txt" id="gIn" maxlength="20" placeholder="정답을 써 보세요" autocomplete="off" style="flex:2"><button class="btn y">보내기</button></form>`;
   $('gf').onsubmit=e=>{e.preventDefault();const v=$('gIn').value.trim();if(!v)return;send({t:'guess',text:v});$('gIn').value=''}}}
 if(amD&&myInkId!==g.ink){myInkId=g.ink;myStrokes=[];drawInk()}
 $('dword').innerHTML=amD?(g.status==='draw'?`<div class="muted">이걸 그려요 (가족한테는 안 보여요)</div><div class="big" style="font-size:38px">${esc(g.word)}</div>`:'<b>⏰ 시간 끝! 다음 사람 차례…</b>'):`<b>무엇을 그리고 있을까요? 🤔</b> <span class="muted">· 맞힌 개수 ${g.score}</span>`;
 if(amD){$('dtools').innerHTML=`<div class="row">${['#14213d','#e53935','#1e6fd9','#20a862','#ffb300'].map(c=>`<button data-pc="${c}" style="height:44px;border-radius:12px;background:${c};border:4px solid ${c===penCol?'#fff':'transparent'};box-shadow:0 3px 0 rgba(0,0,0,.15)"></button>`).join('')}</div><div class="row" style="margin-top:8px"><button class="btn" id="clr" style="min-height:44px;font-size:16px;padding:6px">🧽 다 지우기</button><button class="btn" id="skp" style="min-height:44px;font-size:16px;padding:6px" ${g.skips>0?'':'disabled'}>⏭ 패스 (${g.skips}번)</button></div>`;
  $('dtools').querySelectorAll('[data-pc]').forEach(b=>b.onclick=()=>{penCol=b.dataset.pc;renderDraw(false)});$('clr').onclick=()=>{myStrokes=[];inkDirty=true;drawInk()};$('skp').onclick=()=>send({t:'skip'})}
 $('dchat').innerHTML=(g.chat||[]).slice(-6).map(([id,t,ok])=>`<div style="padding:2px 0;font-weight:${ok?800:600};color:${ok===1?'var(--good)':ok===2?'#b07d00':'inherit'}">${id?esc(em(id))+' '+esc(nm(id))+': ':''}${esc(t)}${ok===1?' ✅':''}</div>`).join('')||'<span class="muted">맞히는 글이 여기에 나와요</span>';
 drawInk()}
function bindPen(){const c=cvEl;let cur=null;const pt=e=>{const r=c.getBoundingClientRect();return[Math.round((e.clientX-r.left)/r.width*1000),Math.round((e.clientY-r.top)/r.height*1000)]};
 c.onpointerdown=e=>{if(!ST||ST.g.status!=='draw')return;c.setPointerCapture(e.pointerId);cur=[penCol,...pt(e)];myStrokes.push(cur);inkDirty=true;drawInk()};
 c.onpointermove=e=>{if(!cur)return;const p=pt(e);const n=cur.length;if(Math.abs(cur[n-2]-p[0])+Math.abs(cur[n-1]-p[1])<6)return;cur.push(p[0],p[1]);inkDirty=true;drawInk()};
 c.onpointerup=c.onpointercancel=()=>{cur=null}}
setInterval(()=>{if(inkDirty&&net&&ST&&ST.game==='draw'&&ST.g.drawer===ME.id){inkDirty=false;net.setInk({id:myInkId,s:myStrokes})}},160);
function drawInk(){const c=$('dcv');if(!c||!ST||ST.game!=='draw')return;const x=c.getContext('2d');x.clearRect(0,0,900,900);const amD=ST.g.drawer===ME.id;
 const strokes=amD?myStrokes:(inkIn&&inkIn.id===ST.g.ink?inkIn.s||[]:[]);x.lineCap='round';x.lineJoin='round';x.lineWidth=14;
 for(const s of strokes){if(!s||s.length<3)continue;x.strokeStyle=s[0];x.beginPath();x.moveTo(s[1]*0.9,s[2]*0.9);if(s.length===3)x.lineTo(s[1]*0.9+0.1,s[2]*0.9);for(let i=3;i<s.length;i+=2)x.lineTo(s[i]*0.9,s[i+1]*0.9);x.stroke()}}
// ---- 남은 시간 표시
function tickTimers(){if(!net)return;document.querySelectorAll('[data-end]').forEach(el=>{const s=Math.max(0,Math.ceil((+el.dataset.end-net.now())/1000));el.textContent='⏱ '+s;el.classList.toggle('low',s<=10)})}
setInterval(tickTimers,300);

// ---------------- 시작
if(!ME.name)renderSetup();else{const q=new URLSearchParams(location.search).get('room');renderStart();if(q&&q.length===4)setTimeout(()=>joinRoom(q),300)}
window.__FC={get ST(){return ST},get H(){return H},get isHost(){return isHost},get players(){return players},send,ME,joinRoom,createRoom,get code(){return code},leaveRoom};
})();
