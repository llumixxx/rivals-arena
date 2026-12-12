/* 점프 패밀리 — 각자 폰으로 하는 협동 점프 게임 */
(()=>{'use strict';
const W=window.JF_WORLD,A=window.JF_ART,T=W.T,$=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const qs=new URLSearchParams(location.search);const TEST=qs.get('net')==='local';

// ---------------- 저장
const SKEY='jumpfamily-save-v1';
let SV={me:null,unlocked:0,stars:{},sound:true};
try{const s=JSON.parse(localStorage.getItem(SKEY));if(s)SV=Object.assign(SV,s)}catch(e){}
const persist=()=>{if(TEST)return;try{localStorage.setItem(SKEY,JSON.stringify(SV))}catch(e){}};
if(!SV.me||!SV.me.id){SV.me={id:'p'+Math.random().toString(36).slice(2,9),name:'',ch:A.CHARS[Math.floor(Math.random()*A.CHARS.length)].id};persist()}
if(TEST){SV.me={id:'t'+Math.random().toString(36).slice(2,8),name:qs.get('nm')||'테스터',ch:qs.get('ch')||'bear'};SV.unlocked=+(qs.get('un')||0)}
const ME=SV.me;

// ---------------- 소리·알림
let actx=null;
function tone(f,d=0.1,type='square',v=0.05,f2){if(!SV.sound)return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();const o=actx.createOscillator(),g=actx.createGain();o.type=type;const t=actx.currentTime;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);o.start(t);o.stop(t+d+0.02)}catch(e){}}
const SND={jump:()=>tone(330,0.14,'square',0.035,660),coin:()=>{tone(988,0.06,'square',0.035);setTimeout(()=>tone(1319,0.14,'square',0.035),60)},
 stomp:()=>tone(220,0.12,'triangle',0.09,80),bump:()=>tone(140,0.08,'triangle',0.08),boing:()=>tone(260,0.22,'sine',0.09,900),
 hurt:()=>tone(500,0.4,'sawtooth',0.05,120),revive:()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,0.1,'triangle',0.07),i*70)),
 door:()=>[392,523,659].forEach((f,i)=>setTimeout(()=>tone(f,0.16,'triangle',0.08),i*90)),star:()=>[784,988,1175,1568].forEach((f,i)=>setTimeout(()=>tone(f,0.12,'square',0.04),i*60)),
 goal:()=>[523,659,784,1047,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,0.16,'triangle',0.08),i*110)),cp:()=>tone(660,0.2,'triangle',0.08,990)};
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
let toastT;function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2400)}
function sheet(html){$('sheetIn').innerHTML=html;$('sheet').hidden=false}
const closeSheet=()=>$('sheet').hidden=true;
$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
function sndBtns(){const t=SV.sound?'🔊':'🔇';$('sndBtn').textContent=t;$('sndBtn2').textContent=t}
[$('sndBtn'),$('sndBtn2')].forEach(b=>b.onclick=()=>{SV.sound=!SV.sound;persist();sndBtns();if(SV.sound)SND.coin()});sndBtns();
let wake=null;async function keepAwake(){try{if('wakeLock' in navigator&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>wake=null)}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&code)keepAwake()});

// ---------------- 방·연결
let net=null,code='',players={},POS={},ST=null,H=null,isHost=false,unActs=null,hostIv=null,hostGone=0;
const present=()=>Object.keys(players).sort((a,b)=>(players[a].ts0||0)-(players[b].ts0||0)||a.localeCompare(b));
function connect(){if(net)return true;net=NET.create();if(!net.ok){toast('인터넷 연결이 필요해요 📶');net=null;return false}return true}
const newCode=()=>String(1000+Math.floor(Math.random()*9000));
async function createRoom(){if(!connect())return;let c=newCode();for(let i=0;i<6;i++){if(!(await net.exists(c)))break;c=newCode()}enterRoom(c,true)}
async function joinRoom(c){c=String(c||'').replace(/\D/g,'').slice(0,4);if(c.length!==4){toast('방 코드 4자리를 넣어 주세요');return}if(!connect())return;
 if(!(await net.exists(c))){toast('그 방이 없어요. 코드를 다시 확인해 주세요');return}enterRoom(c,false)}
function meRec(){return{id:ME.id,name:ME.name,ch:ME.ch,un:SV.unlocked,ts0:enterTs}}
let enterTs=0;
function enterRoom(c,create){code=c;ST=null;players={};POS={};enterTs=Date.now();net.join(code,meRec());
 net.onPlayers(p=>{players=p;if(isHost)syncWho();refreshUI()});
 net.onPos(p=>{POS=p;feedRemote(p)});
 net.onState(st=>{if(!st)return;ST=st;if(st.host===ME.id&&!isHost)becomeHost();else if(st.host!==ME.id&&isHost)stopHost();onStateChange()});
 net.onOnline(on=>{if(!on)toast('연결이 잠깐 끊겼어요… 다시 잇는 중 📶')});
 if(create){H={host:ME.id,v:1,ts:net.now(),phase:'lobby',lv:0,tok:'',t0:0,goalAt:0,res:null,nextAt:0,who:{}};ST=clone(H);becomeHost();commit()}
 $('exitBtn').hidden=false;try{history.replaceState(null,'','?'+(TEST?'net=local&':'')+'room='+code)}catch(e){}keepAwake();refreshUI()}
function leaveRoom(){stopGame();if(net){stopHost();net.leave()}net=null;code='';ST=null;H=null;players={};$('exitBtn').hidden=true;
 try{history.replaceState(null,'',location.pathname+(TEST?'?net=local':''))}catch(e){}try{wake&&wake.release()}catch(e){}showUI();renderStart()}
$('exitBtn').onclick=()=>{sheet(`<h2>방에서 나갈까요?</h2><p class="muted">같은 코드로 다시 들어올 수 있어요.</p><div class="row" style="margin-top:12px"><button class="btn" id="shNo">계속하기</button><button class="btn r" id="shYes">나가기</button></div>`);$('shNo').onclick=closeSheet;$('shYes').onclick=()=>{closeSheet();leaveRoom()}};
setInterval(()=>{if(!ST||!code||isHost)return;if(players[ST.host]){hostGone=0;return}hostGone+=2;if(hostGone>=6&&present()[0]===ME.id){H=clone(ST);H.host=ME.id;becomeHost();commit();toast('👑 방장이 나가서 제가 이어받았어요')}},2000);
function becomeHost(){if(isHost)return;isHost=true;if(!H||H.v<(ST?ST.v:0))H=clone(ST);unActs=net.listenActs(onAct);hostIv=setInterval(hostTick,250);syncWho()}
function stopHost(){if(!isHost)return;isHost=false;if(unActs)unActs();unActs=null;clearInterval(hostIv)}
function commit(){H.v++;H.ts=net.now();net.setState(H)}
function syncWho(){if(!H)return;let ch=false;for(const id in players){const p=players[id];const w=[p.name||'?',p.ch||'bear'];const o=H.who[id];if(!o||o[0]!==w[0]||o[1]!==w[1]){H.who[id]=w;ch=true}}if(ch)commit()}
const send=a=>{a.from=ME.id;net.send(a)};
const maxUnlocked=()=>Math.max(SV.unlocked,...Object.values(players).map(p=>p.un||0));
function startLevel(lv){H.phase='play';H.lv=lv;H.tok=Math.random().toString(36).slice(2,8);H.t0=net.now()+3500;H.goalAt=0;H.res=null;net.clearEv()}
function onAct(a){if(!H)return;
 if(a.t==='start'){const lv=a.lv|0;if(lv<0||lv>=W.LEVELS.length)return;startLevel(lv);commit()}
 else if(a.t==='lobby'){H.phase='lobby';H.tok='';commit()}
 else if(a.t==='next'&&H.phase==='clear'){H.nextAt=0;hostTick()}}
function hostTick(){if(!H)return;const now=net.now();
 if(H.phase==='play'&&now>H.t0){const ids=present();if(!ids.length)return;
  const sOf=id=>id===ME.id?(G&&G.tok===H.tok?G.me.s:''):(POS[id]&&POS[id].tok===H.tok?POS[id].s:'');
  const all=ids.every(id=>sOf(id)==='g'),any=ids.some(id=>sOf(id)==='g');
  if(any&&!H.goalAt){H.goalAt=now;commit()}
  if(all||(H.goalAt&&now-H.goalAt>20000)){H.phase='clear';H.res={lv:H.lv,coins:G?G.coins.size:0,stars:G?G.stars.size:0,starsT:G?G.lv.stars.length:0,goal:ids.filter(id=>sOf(id)==='g').length,n:ids.length};H.nextAt=now+7000;commit()}}
 else if(H.phase==='clear'&&now>H.nextAt){if(H.lv+1<W.LEVELS.length)startLevel(H.lv+1);else H.phase='end';commit()}}

// ---------------- 화면 전환
const scr=$('scr');
function showUI(){$('ui').hidden=false;$('play').hidden=true}
function showPlay(){$('ui').hidden=true;$('play').hidden=false;resize()}
let lastPhase='',savedRes='';
function onStateChange(){if(!ST)return;
 if(ST.phase==='lobby'){if(G)stopGame();showUI();renderLobby()}
 else{if(!G||G.tok!==ST.tok)loadLevel(ST.lv,ST.tok,ST.t0);showPlay();
  if(ST.phase==='clear'&&ST.res&&savedRes!==ST.tok){savedRes=ST.tok;SV.unlocked=Math.max(SV.unlocked,Math.min(W.LEVELS.length-1,ST.res.lv+1));SV.stars[ST.res.lv]=Math.max(SV.stars[ST.res.lv]||0,ST.res.stars);persist();net.updateMe({un:SV.unlocked});SND.goal()}
  renderOv()}
 lastPhase=ST.phase}
function refreshUI(){if(!code)return;if(!ST){scr.innerHTML='<div class="card center" style="margin-top:30px"><div style="font-size:44px">🐾</div><p>방에 연결하는 중…</p></div>';return}if(ST.phase==='lobby')renderLobby();else renderOv()}

function charPicker(){return`<div class="chars" id="chG">${A.CHARS.map(c=>`<button data-c="${c.id}" class="${c.id===ME.ch?'on':''}"><canvas width="72" height="72" data-ic="${c.id}"></canvas>${c.n}</button>`).join('')}</div>`}
function paintIcons(root){root.querySelectorAll('canvas[data-ic]').forEach(cv=>A.charIcon(cv,cv.dataset.ic))}
function bindPicker(after){const g=$('chG');g.onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;ME.ch=b.dataset.c;persist();[...g.children].forEach(x=>x.classList.toggle('on',x===b));SND.coin();if(after)after()}}
function renderSetup(){$('title').textContent='🐾 점프 패밀리';
 scr.innerHTML=`<div class="card col"><h2 style="font-size:26px">내 이름</h2><input class="txt" id="nmIn" maxlength="8" placeholder="예: 아빠, 하랑" value="${esc(ME.name)}"><h2 style="font-size:22px;margin-top:4px">내 캐릭터</h2>${charPicker()}<button class="btn y" id="saveMe">좋아요!</button></div>`;
 paintIcons(scr);bindPicker();$('saveMe').onclick=()=>{const n=$('nmIn').value.trim().slice(0,8);if(!n){toast('이름을 써 주세요');return}ME.name=n;persist();if(net&&code){net.updateMe({name:ME.name,ch:ME.ch});renderLobby()}else renderStart()}}
function renderStart(){$('title').textContent='🐾 점프 패밀리';const q=qs.get('room')||'';
 scr.innerHTML=`<button class="card" id="meCard" style="display:flex;align-items:center;gap:12px;text-align:left"><canvas width="96" height="96" data-ic="${ME.ch}" style="width:52px;height:52px"></canvas><span style="flex:1"><b style="font-size:20px">${esc(ME.name)}</b><br><span class="muted">눌러서 이름·캐릭터 바꾸기</span></span>✏️</button>
  <div class="card col"><h2 style="font-size:24px">👨‍👩‍👧‍👦 각자 폰으로 같이 달려요</h2><p class="muted" style="margin:0">한 명이 방을 만들고, 나머지는 같은 4자리 코드로 들어와요. 데이터(인터넷)만 켜져 있으면 돼요.</p>
   <button class="btn y" id="mk">🏁 방 만들기</button>
   <div class="row" style="align-items:stretch"><input class="txt" id="cdIn" inputmode="numeric" maxlength="4" placeholder="방 코드" value="${esc(q)}" style="flex:1.3;text-align:center;letter-spacing:6px;font-weight:800"><button class="btn g" id="jn">들어가기</button></div></div>
  <div class="card how"><h3 style="font-size:20px;margin-bottom:4px">🤝 이렇게 협동해요</h3><ul style="margin:0;padding-left:20px">
   <li><b>가족 머리 밟기</b> — 가족 머리 위로 떨어지면 엄청 높이 뛰어요 (점프를 꾹!)</li>
   <li><b>스위치 같이 밟기</b> — 빨간 스위치를 동시에 밟아야 문이 열려요</li>
   <li><b>비눗방울 구조</b> — 쓰러지면 방울이 되어 가족에게 날아가요. 닿으면 부활!</li>
   <li><b>별 동전</b> — 높은 곳의 별은 머리 밟기로만 닿아요</li>
   <li><b>골 깃발</b> — 모두 깃발에 닿으면 스테이지 클리어</li></ul></div>`;
 paintIcons(scr);$('meCard').onclick=renderSetup;$('mk').onclick=()=>{SND.coin();createRoom()};$('jn').onclick=()=>{SND.coin();joinRoom($('cdIn').value)};
 $('cdIn').addEventListener('keydown',e=>{if(e.key==='Enter')joinRoom($('cdIn').value)})}
const LVCOL=['linear-gradient(135deg,#5cc84a,#3fa9f5)','linear-gradient(135deg,#7a5cb3,#2a2140)','linear-gradient(135deg,#7fd3ff,#ffb38a)','linear-gradient(135deg,#ff8a6a,#5c3c6e)'];
function renderLobby(){showUI();$('title').textContent='🐾 방 '+code;const ids=present();const mu=maxUnlocked();
 const who=id=>{const p=players[id]||{};return[p.name||'?',p.ch||'bear']};
 scr.innerHTML=`<div class="card center"><div class="muted">방 코드 — 가족에게 알려주세요</div><div class="code" style="margin:6px 0">${code}</div><button class="btn" id="share" style="min-height:44px;font-size:16px;padding:8px 14px">🔗 초대 링크 보내기</button></div>
  <div class="fam">${ids.map(id=>`<div class="av ${id===ME.id?'me':''}"><canvas width="68" height="68" data-ic="${esc(who(id)[1])}"></canvas>${esc(who(id)[0])}${ST&&ST.host===id?' 👑':''}</div>`).join('')}</div>
  <div class="card"><h3 style="font-size:19px;margin-bottom:8px">내 캐릭터</h3>${charPicker()}</div>
  <h2 style="color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.2);font-size:24px">🗺️ 스테이지 고르기</h2>
  <div class="lvs">${W.LEVELS.map((L,i)=>{const lk=i>mu;const st=SV.stars[i]||0;const tot=W.build(i).stars.length;return`<button class="lv ${lk?'lock':''}" data-lv="${i}" style="background:${LVCOL[i]}"><span>스테이지 ${i+1}</span><b>${lk?'🔒 ':''}${L.name}</b><span style="margin-top:auto">${'★'.repeat(st)}${'☆'.repeat(Math.max(0,tot-st))}</span></button>`}).join('')}</div>
  <p class="muted center" style="color:#1d2540;margin:0">아무나 눌러서 시작할 수 있어요 · 앞 스테이지를 깨면 다음이 열려요</p>`;
 paintIcons(scr);bindPicker(()=>{net.updateMe({ch:ME.ch});renderLobby()});
 scr.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{const i=+b.dataset.lv;if(i>maxUnlocked()){toast('앞 스테이지를 먼저 깨야 열려요 🔒');return}SND.coin();send({t:'start',lv:i})});
 $('share').onclick=async()=>{const url=location.origin+location.pathname+'?room='+code;try{if(navigator.share){await navigator.share({title:'점프 패밀리',text:'방 코드 '+code+' 로 들어와요!',url});return}}catch(e){}try{await navigator.clipboard.writeText(url);toast('링크를 복사했어요 📋')}catch(e){toast('방 코드: '+code)}}}
function renderOv(){const ov=$('ov');if(ST&&ST.phase!=='play')$('toast').hidden=true;if(!ST||ST.phase==='play'){ov.hidden=true;return}ov.hidden=false;
 if(ST.phase==='clear'){const r=ST.res||{};const last=r.lv+1>=W.LEVELS.length;
  ov.innerHTML=`<div class="card col"><div style="font-size:54px;line-height:1">🎉</div><h2 style="font-size:30px">${esc(W.LEVELS[r.lv].name)} 클리어!</h2>
   <div style="font-size:20px;font-weight:800">🪙 동전 ${r.coins}개 · <span style="color:#e09b00">★ ${r.stars} / ${r.starsT}</span></div>
   <div class="muted">${r.goal<r.n?'깃발에 못 온 가족도 같이 다음으로 가요':'모두 깃발에 도착했어요!'}</div>
   <div style="font-weight:800" id="nextT">${last?'마지막 스테이지였어요!':'곧 다음 스테이지로…'}</div>
   ${last?'':'<button class="btn y" id="goNext">바로 다음으로 ▶</button>'}<button class="btn" id="goLob">🗺️ 스테이지 고르기</button></div>`;
  const gn=$('goNext');if(gn)gn.onclick=()=>send({t:'next'});$('goLob').onclick=()=>send({t:'lobby'})}
 else if(ST.phase==='end'){ov.innerHTML=`<div class="card col"><div style="font-size:60px;line-height:1">🏆</div><h2 style="font-size:28px">모든 스테이지 클리어!</h2><p style="margin:0">최고의 협동 가족이에요 👏</p><button class="btn y" id="goLob">🗺️ 스테이지 고르기</button></div>`;$('goLob').onclick=()=>send({t:'lobby'})}}
$('homeBtn').onclick=()=>{sheet(`<h2>스테이지 고르기로 갈까요?</h2><p class="muted">모든 가족이 함께 스테이지 고르기 화면으로 가요.</p><div class="row" style="margin-top:12px"><button class="btn" id="shNo">계속하기</button><button class="btn r" id="shYes">그만하기</button></div>`);$('shNo').onclick=closeSheet;$('shYes').onclick=()=>{closeSheet();send({t:'lobby'})}};

// ---------------- 조작
const KEY={l:false,r:false,j:false};const PADP=new Map(),JP=new Set();
const input=()=>{let l=KEY.l,r=KEY.r;if(PADP.size){const last=[...PADP.values()].pop();if(last<0)l=true;else r=true}return{l,r,j:KEY.j||JP.size>0}};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key;if(k==='ArrowLeft'||k==='a')KEY.l=true;else if(k==='ArrowRight'||k==='d')KEY.r=true;else if(k===' '||k==='ArrowUp'||k==='w'||k==='z'){KEY.j=true;e.preventDefault()}});
addEventListener('keyup',e=>{const k=e.key;if(k==='ArrowLeft'||k==='a')KEY.l=false;else if(k==='ArrowRight'||k==='d')KEY.r=false;else if(k===' '||k==='ArrowUp'||k==='w'||k==='z')KEY.j=false});
const pad=$('pad'),jb=$('jbtn');
function padSet(e){const r=pad.getBoundingClientRect();PADP.delete(e.pointerId);PADP.set(e.pointerId,e.clientX<r.left+r.width/2?-1:1);padVis()}
function padVis(){const v=[...PADP.values()].pop();$('padL').classList.toggle('on',PADP.size>0&&v<0);$('padR').classList.toggle('on',PADP.size>0&&v>0)}
pad.addEventListener('pointerdown',e=>{e.preventDefault();try{pad.setPointerCapture(e.pointerId)}catch(_){}padSet(e)});
pad.addEventListener('pointermove',e=>{if(PADP.has(e.pointerId))padSet(e)});
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>pad.addEventListener(ev,e=>{PADP.delete(e.pointerId);padVis()}));
jb.addEventListener('pointerdown',e=>{e.preventDefault();try{jb.setPointerCapture(e.pointerId)}catch(_){}JP.add(e.pointerId);jb.classList.add('on')});
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>jb.addEventListener(ev,e=>{JP.delete(e.pointerId);if(!JP.size)jb.classList.remove('on')}));
['contextmenu','selectstart'].forEach(ev=>$('play').addEventListener(ev,e=>e.preventDefault()));

// ---------------- 게임 진행
let G=null;const REM={};
function loadLevel(li,tok,t0){stopGame();const lv=W.build(li);
 G={li,lv,tok,t0,dyn:{open:new Set(),used:new Set()},got:new Set(),coins:new Set(),stars:new Set(),killed:new Set(),cp:-1,sentDoor:new Set(),
  bumps:new Map(),tramp:new Map(),parts:[],camX:0,pressed:new Set(),lastSend:0,time:0,
  me:{b:W.newBody(lv.start.x*T+2,lv.start.y*T+2),s:'a',inv:0,rt:0,anim:0,safe:{x:lv.start.x*T+2,y:lv.start.y*T+2},bx:0,by:0}};
 for(const k in REM)delete REM[k];
 G.unEv=net.pushEv?net.onEv(tok,applyEv):null;
 // 늦게 들어온 사람은 중간 깃발로
 setTimeout(()=>{if(G&&G.tok===tok&&G.cp>=0&&G.me.b.x<lv.cps[G.cp].x*T-40&&net.now()>t0+3000)respawn()},1500);
 G.camX=0;feedRemote(POS)}
function stopGame(){if(G&&G.unEv)G.unEv();G=null}
function cpList(){return G.lv.cps}
function applyEv(e){if(!G)return;const key=e.t+':'+e.k;if(G.got.has(key))return;G.got.add(key);const lv=G.lv,mine=e.by===ME.id;
 const tc=i=>({x:(i%lv.W)*T,y:Math.floor(i/lv.W)*T});
 if(e.t==='coin'){G.coins.add(e.k);if(!mine){const p=tc(e.k);spark(p.x+8,p.y+8,'#ffd23f',5)}}
 else if(e.t==='star'){G.stars.add(e.k);const p=tc(e.k);spark(p.x+8,p.y+8,'#ffd23f',14);floatTxt(p.x+8,p.y,'★ 별 동전!');if(!mine)SND.star()}
 else if(e.t==='block'){G.dyn.used.add(e.k);G.coins.add('b'+e.k);G.bumps.set(e.k,0);const p=tc(e.k);G.parts.push({t:'coin',x:p.x+4,y:p.y-14,vy:-3.2,life:30})}
 else if(e.t==='kill'){G.killed.add(e.k);const en=lv.ents[e.k];if(en){const p=W.entPos(en,G.time);poof(p.x+p.w/2,p.y+p.h/2)}}
 else if(e.t==='door'){G.dyn.open.add(e.k);SND.door();toast('🔓 문이 열렸어요!');const d=lv.doors[e.k]||[];d.forEach(i=>{const p=tc(i);spark(p.x+8,p.y+8,'#ffd23f',3)})}
 else if(e.t==='cp'){if(e.k>G.cp){G.cp=e.k;if(!mine){SND.cp();toast('🚩 중간 깃발! 여기서 다시 시작해요')}}}}
function localEv(t,k){const e={t,k,by:ME.id};applyEv(e);net.pushEv(G.tok,e)}
// 다른 가족 위치 (조금 늦게 보여 주며 부드럽게 이어 줌)
function feedRemote(p){if(!G)return;for(const id in p){if(id===ME.id)continue;const s=p[id];if(!s||s.tok!==G.tok)continue;const r=REM[id]=REM[id]||{buf:[]};const last=r.buf[r.buf.length-1];if(last&&s.t<=last.t)continue;r.buf.push(s);if(r.buf.length>12)r.buf.shift()}
 for(const id in REM)if(!p[id]||!players[id])delete REM[id]}
function remote(id){const r=REM[id];if(!r||!r.buf.length)return null;const t=net.now()-160;const b=r.buf;if(net.now()-b[b.length-1].t>8000)return null;
 let a=b[0],c=b[b.length-1];if(t<=a.t)return a;if(t>=c.t)return c;for(let i=1;i<b.length;i++)if(b[i].t>=t){a=b[i-1];c=b[i];break}
 const k=(t-a.t)/Math.max(1,c.t-a.t);if(Math.abs(c.x-a.x)>64||a.s!==c.s)return k<.5?a:c;return{...c,x:a.x+(c.x-a.x)*k,y:a.y+(c.y-a.y)*k}}
function remotes(){const o=[];for(const id in REM){const r=remote(id);if(r)o.push([id,r])}return o}
function spark(x,y,col,n){for(let i=0;i<n;i++){const a=Math.random()*7;G.parts.push({t:'sp',x,y,vx:Math.cos(a)*1.6,vy:Math.sin(a)*1.6-1,life:24+Math.random()*12,col})}}
function poof(x,y){for(let i=0;i<8;i++){const a=i/8*7;G.parts.push({t:'sp',x,y,vx:Math.cos(a)*1.3,vy:Math.sin(a)*1.3,life:20,col:'#fff'})}}
function floatTxt(x,y,txt){G.parts.push({t:'tx',x,y,vy:-.5,life:60,txt})}
function die(why){const m=G.me;if(m.s!=='a')return;m.s='b';m.rt=0;SND.hurt();buzz(120);
 if(why==='pit'){m.bx=m.safe.x;m.by=Math.max(8,m.safe.y-40)}else{m.bx=m.b.x;m.by=m.b.y-6}poof(m.b.x+6,Math.min(m.b.y,G.lv.H*T-10))}
function respawn(){const m=G.me;const lv=G.lv;const c=G.cp>=0?lv.cps[G.cp]:lv.start;m.b=W.newBody(c.x*T+2,c.y*T+2);m.s='a';m.inv=100;m.safe={x:m.b.x,y:m.b.y};SND.revive()}
function tick(){const g=G,lv=g.lv,m=g.me,now=net.now();g.time=Math.max(0,(now-g.t0)/1000);const started=now>=g.t0&&ST&&ST.phase==='play';
 const inp=started?input():{l:false,r:false,j:false};const rem=remotes();const alive=rem.filter(([,r])=>r.s==='a');
 if(m.s==='a'){const b=m.b;const prevBot=b.y+b.h;const o=W.step(b,inp,lv,g.dyn);
  if(o.jump)SND.jump();if(o.tramp){SND.boing();const tx=Math.floor((b.x+6)/T);g.tramp.set(tx,8)}
  if(o.bump){const[tx,ty]=o.bump;const i=ty*lv.W+tx;const c=W.tileAt(lv,g.dyn,tx,ty);if(c==='?'){localEv('block',i);SND.coin()}else{g.bumps.set(i,0);SND.bump()}}
  // 가족 머리 밟기
  if(b.vy>=0)for(const[id,r] of alive){if(prevBot<=r.y+4&&b.y+b.h>=r.y&&b.y+b.h<=r.y+12&&b.x<r.x+12&&b.x+12>r.x){b.y=r.y-b.h;b.vy=inp.j?-W.PH.HEAD:-W.PH.HEADLOW;b.og=false;SND.boing();spark(b.x+6,b.y+b.h,'#fff',6);break}}
  if(b.og)m.safe={x:b.x,y:b.y};
  if(o.dead)die(o.dead);
  if(m.s==='a'){// 동전·별·중간 깃발
   const x0=Math.floor(b.x/T),x1=Math.floor((b.x+b.w-1)/T),y0=Math.max(0,Math.floor(b.y/T)),y1=Math.min(lv.H-1,Math.floor((b.y+b.h-1)/T));
   for(let tx=x0;tx<=x1;tx++)for(let ty=y0;ty<=y1;ty++){const i=ty*lv.W+tx;const c=lv.tiles[i];
    if(c==='o'&&!g.coins.has(i)){localEv('coin',i);SND.coin();spark(tx*T+8,ty*T+8,'#ffd23f',4)}
    else if(c==='*'&&!g.stars.has(i)){localEv('star',i);SND.star()}
    else if(c==='C'){const k=lv.cps.findIndex(p=>p.i===i);if(k>g.cp){localEv('cp',k);SND.cp();floatTxt(tx*T+8,ty*T-10,'🚩 중간 깃발')}}}
   // 적
   for(const e of lv.ents){if(g.killed.has(e.k))continue;const p=W.entPos(e,g.time);if(!W.overlap(b,p))continue;
    if(e.type!=='h'&&prevBot<=p.y+7&&(b.vy>0||prevBot<b.y+b.h)){localEv('kill',e.k);SND.stomp();b.vy=inp.j?-W.PH.STOMPHI:-W.PH.STOMP;floatTxt(p.x+7,p.y-4,'+1');g.coins.add('k'+e.k)}
    else if(m.inv<=0){die('enemy');break}}
   // 골
   if(m.s==='a'&&b.x+b.w/2>=lv.flag.x*T+4){m.s='g';b.vx=0;SND.goal();toast('🏁 골인! 가족을 기다려요');spark(b.x+6,b.y,'#ffd23f',20)}
   if(b.og&&Math.abs(b.vx)>0.2)m.anim+=Math.abs(b.vx)*0.07}
  if(m.inv>0)m.inv--}
 else if(m.s==='b'){m.rt++;let best=null,bd=1e9;for(const[id,r] of alive){const d=Math.hypot(r.x-m.bx,r.y-m.by);if(d<bd){bd=d;best=r}}
  if(inp.l)m.bx-=0.9;if(inp.r)m.bx+=0.9;
  if(best){const dx=best.x-m.bx,dy=best.y-6-m.by;const d=Math.hypot(dx,dy)||1;const sp=Math.min(d,1.9+Math.min(2,m.rt/200));m.bx+=dx/d*sp;m.by+=dy/d*sp;
   if(d<16&&m.rt>30){m.s='a';m.b=W.newBody(best.x,best.y-16);m.b.vy=-4;m.inv=100;SND.revive();spark(best.x+6,best.y-8,'#7fd3ff',14);floatTxt(best.x+6,best.y-20,'💖 부활!')}}
  else{m.by+=Math.sin(m.rt/12)*.3;if(m.rt>90)respawn()}
  m.bx=Math.max(0,Math.min(lv.W*T-16,m.bx));m.by=Math.max(4,Math.min(lv.H*T-20,m.by))}
 // 스위치: 누군가 올라서 있으면 눌림
 g.pressed.clear();const feet=[];if(m.s==='a'&&m.b.og)feet.push(m.b);for(const[,r] of alive)feet.push({x:r.x,y:r.y,w:12,h:14});
 lv.switches.forEach((s,k)=>{for(const f of feet){if(f.x<s.x*T+15&&f.x+f.w>s.x*T+1&&f.y+f.h>=s.y*T+9&&f.y+f.h<=s.y*T+17){g.pressed.add(k);break}}});
 const nP=Math.max(1,present().length);
 for(const gid in lv.doors){const gi=+gid;if(g.dyn.open.has(gi)||g.sentDoor.has(gi))continue;const sws=lv.switches.map((s,k)=>[s,k]).filter(([s])=>s.g===gi);const need=Math.min(nP,sws.length);
  if(sws.filter(([,k])=>g.pressed.has(k)).length>=need){g.sentDoor.add(gi);localEv('door',gi)}}
 // 위치 보내기
 if(now-g.lastSend>100){g.lastSend=now;const b=m.b;const bub=m.s==='b';net.setPos({x:Math.round((bub?m.bx:b.x)*10)/10,y:Math.round((bub?m.by:b.y)*10)/10,f:b.f,s:m.s,a:Math.round(m.anim*100)/100,air:b.og?0:1,tok:g.tok,t:now,c:ME.ch,n:ME.name})}
 for(const[k,v] of g.bumps){if(v>10)g.bumps.delete(k);else g.bumps.set(k,v+1)}for(const[k,v] of g.tramp){if(v<=0)g.tramp.delete(k);else g.tramp.set(k,v-1)}
 g.parts=g.parts.filter(p=>{p.life--;if(p.t==='sp'){p.x+=p.vx;p.y+=p.vy;p.vy+=.08}else if(p.t==='coin'){p.y+=p.vy;p.vy+=.25}else p.y+=p.vy;return p.life>0})}

// ---------------- 그리기
const cv=$('cv'),cx=cv.getContext('2d');let DPR=1,CW=0,CH=0;
function resize(){const r=$('cvWrap').getBoundingClientRect();DPR=Math.min(2,devicePixelRatio||1);CW=r.width;CH=r.height;cv.width=Math.max(1,Math.round(CW*DPR));cv.height=Math.max(1,Math.round(CH*DPR))}
addEventListener('resize',()=>{if(!$('play').hidden)resize()});addEventListener('orientationchange',()=>setTimeout(resize,300));
function render(){const g=G;if(!g||!CW)return;const lv=g.lv,m=g.me,t=g.time,now=net.now();
 const sc=CH/(lv.H*T);const vw=CW/sc;
 const fx=m.s==='b'?m.bx:m.b.x;const target=Math.max(0,Math.min(lv.W*T-vw,fx+6-vw*0.42));g.camX+=(target-g.camX)*0.15;if(Math.abs(target-g.camX)>vw)g.camX=target;
 const camX=Math.round(g.camX*sc)/sc;
 cx.setTransform(DPR,0,0,DPR,0,0);A.drawSky(cx,lv.th,CW,CH,camX,sc);
 cx.setTransform(sc*DPR,0,0,sc*DPR,-camX*sc*DPR,0);
 const x0=Math.max(0,Math.floor(camX/T)-1),x1=Math.min(lv.W-1,Math.ceil((camX+vw)/T)+1);
 // 골 깃발은 뒤에
 if(lv.flag.x>=x0-3&&lv.flag.x<=x1+3)A.drawFlag(cx,lv.flag.x*T,lv.flag.y*T,t);
 for(let tx=x0;tx<=x1;tx++)for(let ty=0;ty<lv.H;ty++){const i=ty*lv.W+tx;const c=W.tileAt(lv,g.dyn,tx,ty);const X=tx*T,Y=ty*T;
  if(c==='.'||c==='S'||c==='F')continue;
  if(c==='o'){if(!g.coins.has(i))A.drawCoin(cx,X,Y,t+tx*.3);continue}
  if(c==='*'){if(!g.stars.has(i))A.drawStarCoin(cx,X,Y,t);continue}
  if(c==='1'){const k=lv.switches.findIndex(s=>s.x===tx&&s.y===ty);A.drawSwitch(cx,X,Y,g.pressed.has(k),g.dyn.open.has(lv.switches[k].g));continue}
  if(c==='C'){const k=lv.cps.findIndex(p=>p.i===i);A.drawCheck(cx,X,Y,g.cp>=k,t);continue}
  let ex=0;if(c==='?'||c==='U'||c==='B'){const bv=g.bumps.get(i);if(bv!=null)ex=Math.sin(bv/10*Math.PI)*4}if(c==='T')ex=g.tramp.has(tx)?2:0;
  A.drawTile(cx,lv.th,c,X,Y,W.tileAt(lv,g.dyn,tx,ty-1),t,ex)}
 for(const e of lv.ents){if(g.killed.has(e.k))continue;const p=W.entPos(e,t);if(p.x<camX-20||p.x>camX+vw+20)continue;A.drawEnemy(cx,e,p,t,lv.th)}
 // 가족
 const tags=[];
 for(const[id,r] of remotes()){if(r.s==='b'){A.drawChar(cx,r.c,r.x,r.y,r.f,0,true,.8);A.drawBubble(cx,r.x,r.y,t)}else A.drawChar(cx,r.c,r.x-2,r.y-2,r.f,r.a,!!r.air);tags.push([r.x+6,r.y-(r.s==='b'?14:8),r.n,r.s,r.c])}
 if(m.s==='b'){A.drawChar(cx,ME.ch,m.bx,m.by,m.b.f,0,true,.85);A.drawBubble(cx,m.bx,m.by,t)}
 else if(!(m.inv>0&&Math.floor(m.inv/4)%2))A.drawChar(cx,ME.ch,m.b.x-2,m.b.y-2,m.b.f,m.anim,!m.b.og&&m.s==='a');
 for(const p of g.parts){if(p.t==='sp'){cx.globalAlpha=Math.min(1,p.life/15);cx.fillStyle=p.col;cx.fillRect(p.x-1,p.y-1,2.2,2.2);cx.globalAlpha=1}else if(p.t==='coin')A.drawCoin(cx,p.x,p.y,t*3)}
 // 화면 좌표 글자들
 cx.setTransform(DPR,0,0,DPR,0,0);cx.textAlign='center';cx.textBaseline='middle';
 const SX=x=>(x-camX)*sc,SY=y=>y*sc;
 for(const p of g.parts)if(p.t==='tx'){cx.globalAlpha=Math.min(1,p.life/20);outlined(p.txt,SX(p.x),SY(p.y),15,'#fff');cx.globalAlpha=1}
 for(const[x,y,n,s] of tags){const X=SX(x),Y=SY(y);if(X<-40||X>CW+40)continue;outlined((s==='b'?'🫧 ':s==='g'?'🏁 ':'')+n,X,Y,13,'#fff')}
 // 화면 밖 가족 화살표
 for(const[x,y,n,s,c] of tags){const X=SX(x);if(X>=0&&X<=CW)continue;const left=X<0;const ax=left?22:CW-22,ay=Math.max(70,Math.min(CH-30,SY(y)));
  cx.fillStyle='rgba(255,255,255,.9)';cx.beginPath();cx.arc(ax,ay,16,0,7);cx.fill();cx.fillStyle=A.charOf(c).c;cx.beginPath();cx.arc(ax,ay,11,0,7);cx.fill();
  cx.fillStyle='#1d2540';cx.beginPath();if(left){cx.moveTo(ax-24,ay);cx.lineTo(ax-15,ay-7);cx.lineTo(ax-15,ay+7)}else{cx.moveTo(ax+24,ay);cx.lineTo(ax+15,ay-7);cx.lineTo(ax+15,ay+7)}cx.fill();outlined(n,ax,ay+24,11,'#fff')}
 // HUD
 cx.textAlign='left';const top=Math.max(8,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat'))||8);
 cx.fillStyle='rgba(29,37,64,.55)';A.rr(cx,8,top,Math.min(CW-110,236),50,14);cx.fill();
 cx.fillStyle='#fff';cx.font='16px Jua, sans-serif';cx.fillText('스테이지 '+(g.li+1)+' · '+lv.name,18,top+15);
 cx.font='bold 15px "Gothic A1", sans-serif';cx.fillText('🪙 '+g.coins.size,18,top+37);cx.fillStyle='#ffd23f';cx.fillText('★ '+g.stars.size+'/'+lv.stars.length,82,top+37);
 // 가족 상태
 let px=146;cx.font='13px sans-serif';const all=[[ME.id,{s:m.s,c:ME.ch}],...remotes()];for(const[id,r] of all.slice(0,6)){if(px>Math.min(CW-110,236))break;cx.fillStyle=A.charOf(r.c).c;cx.beginPath();cx.arc(px,top+36,7,0,7);cx.fill();if(r.s!=='a'){cx.fillText(r.s==='b'?'🫧':'🏁',px+3,top+30)}px+=20}
 const sx=CW/2;cx.textAlign='center';
 if(now<g.t0){const n=Math.ceil((g.t0-now)/1000);outlined(n>0?String(n):'',sx,CH*0.4,64,'#ffd23f');outlined('모두 준비!',sx,CH*0.4+50,22,'#fff')}
 else if(now<g.t0+900)outlined('출발!',sx,CH*0.4,56,'#ffd23f');
 if(ST&&ST.goalAt&&ST.phase==='play'){const left=Math.max(0,Math.ceil((ST.goalAt+20000-now)/1000));outlined(m.s==='g'?'🏁 가족을 기다리는 중… '+left+'초':'⏰ '+left+'초 안에 깃발로!',sx,top+76,18,m.s==='g'?'#fff':'#ffd23f')}
 if(m.s==='b')outlined(anyAlive()?'🫧 가족에게 날아가는 중… (◀ ▶로 움직여요)':'🫧 잠시 뒤 다시 시작해요',sx,CH-22,15,'#fff')}
const anyAlive=()=>remotes().some(([,r])=>r.s==='a');
function outlined(txt,x,y,size,col){cx.font=size+'px Jua, "Gothic A1", sans-serif';cx.lineWidth=Math.max(3,size/5);cx.strokeStyle='rgba(29,37,64,.85)';cx.lineJoin='round';cx.strokeText(txt,x,y);cx.fillStyle=col;cx.fillText(txt,x,y)}
let lastT=0,acc=0;
function frame(ts){requestAnimationFrame(frame);if(!G||$('play').hidden){lastT=ts;return}const dt=Math.min(0.1,(ts-lastT)/1000||0);lastT=ts;acc+=dt;let n=0;if(window.__JF&&window.__JF.manual)acc=0;while(acc>=1/60&&n<6){tick();acc-=1/60;n++}if(n>=6)acc=0;render()}
requestAnimationFrame(frame);

// ---------------- 시작
if(!ME.name)renderSetup();else{renderStart();const q=qs.get('room');if(q&&q.length===4)setTimeout(()=>joinRoom(q),300)}
window.__JF={manual:false,get ST(){return ST},get G(){return G},get isHost(){return isHost},get players(){return players},get POS(){return POS},send,ME,KEY,joinRoom,createRoom,get code(){return code},leaveRoom,tick,respawn};
})();
