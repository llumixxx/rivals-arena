/* 가족 파티 — 각자 폰으로 하는 보드게임 + 미니게임 */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const qs=new URLSearchParams(location.search);const TEST=qs.get('net')==='local';const FAST=qs.get('fast')==='1';
const D=ms=>FAST?Math.round(ms*0.25):ms;
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}

const AVATARS=['🐻','🐰','🐱','🐶','🦊','🐼','🐯','🐸','🐵','🐧','🐥','🦄','🐨','🐷','🐮','🦁','🐙','🦖','👦','👧','👨','👩','👴','👵'];
const COLORS=['#ff5a5f','#3fa9f5','#20a862','#ffb300','#9b59b6','#ff7ac1'];
const BOTS=[['로봇 삐삐','🤖'],['로봇 뚜뚜','👾'],['로봇 빵빵','🦾'],['로봇 콩콩','🛸'],['로봇 뿅뿅','🎃']];
// 보드 24칸 (시계 방향)
const BOARD=[
 {t:'S',n:'출발',ic:'🏁'},{t:'l',n:'분식집',p:6,ic:'🍢'},{t:'b'},{t:'k'},{t:'l',n:'놀이터',p:6,ic:'🛝'},{t:'b'},{t:'w',n:'워프',ic:'🌀'},
 {t:'l',n:'문방구',p:8,ic:'✏️'},{t:'b'},{t:'r'},{t:'l',n:'수영장',p:8,ic:'🏊'},{t:'k'},{t:'f',n:'휴게소',ic:'☕'},
 {t:'l',n:'캠핑장',p:10,ic:'⛺'},{t:'b'},{t:'k'},{t:'l',n:'동물원',p:10,ic:'🦒'},{t:'r'},{t:'g',n:'보물상자',ic:'🎁'},
 {t:'l',n:'놀이공원',p:12,ic:'🎡'},{t:'b'},{t:'r'},{t:'l',n:'별빛타워',p:14,ic:'🗼'},{t:'b'}];
const CELLSTYLE={S:['#1d1b3a','🏁','출발'],b:['#3fa9f5','🔵','+3'],r:['#ff5a5f','🔴','-3'],k:['#20a862','🍀','행운'],w:['#9b59b6','🌀','워프'],f:['#ff9f43','☕','휴게소'],g:['#e1a400','🎁','보물']};
function cellRC(i){if(i<=6)return[0,i];if(i<=12)return[i-6,6];if(i<=18)return[6,6-(i-12)];return[6-(i-18),0]}
const BLUES=BOARD.map((c,i)=>c.t==='b'?i:-1).filter(i=>i>=0);

// ---------------- 저장
const SKEY='familyparty-save-v1';
let SV={me:null,sound:true,wins:0};
try{const s=JSON.parse(localStorage.getItem(SKEY));if(s)SV=Object.assign(SV,s)}catch(e){}
const persist=()=>{if(TEST)return;try{localStorage.setItem(SKEY,JSON.stringify(SV))}catch(e){}};
if(!SV.me||!SV.me.id){SV.me={id:'p'+Math.random().toString(36).slice(2,9),name:'',emoji:pick(AVATARS)};persist()}
if(TEST)SV.me={id:'t'+Math.random().toString(36).slice(2,8),name:qs.get('nm')||'테스터',emoji:pick(AVATARS)};
const ME=SV.me;

// ---------------- 소리·알림
let actx=null;
function tone(f,d=0.12,type='triangle',v=0.07,f2){if(!SV.sound)return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();const o=actx.createOscillator(),g=actx.createGain();o.type=type;const t=actx.currentTime;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);o.start(t);o.stop(t+d+0.02)}catch(e){}}
const SND={tap:()=>tone(700,0.05,'square',0.03),step:()=>tone(520,0.06,'square',0.03),coin:()=>{tone(988,0.06,'square',0.04);setTimeout(()=>tone(1319,0.12,'square',0.04),60)},
 bad:()=>tone(300,0.3,'sawtooth',0.05,120),star:()=>[784,988,1175,1568].forEach((f,i)=>setTimeout(()=>tone(f,0.12,'square',0.04),i*70)),
 turn:()=>[523,784].forEach((f,i)=>setTimeout(()=>tone(f,0.12),i*100)),fan:()=>[523,659,784,1047,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,0.15),i*110)),
 go:()=>tone(880,0.3,'square',0.05),tick:()=>tone(440,0.08,'square',0.04)};
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
let toastT;function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2400)}
let fxT;function popFx(e,txt){const f=$('fx');f.innerHTML=`<div><b>${esc(e)}</b>${esc(txt)}</div>`;f.hidden=false;clearTimeout(fxT);fxT=setTimeout(()=>f.hidden=true,D(1600))}
function sheet(html){$('sheetIn').innerHTML=html;$('sheet').hidden=false}
const closeSheet=()=>$('sheet').hidden=true;
$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
$('sndBtn').onclick=()=>{SV.sound=!SV.sound;persist();$('sndBtn').textContent=SV.sound?'🔊':'🔇';if(SV.sound)SND.coin()};$('sndBtn').textContent=SV.sound?'🔊':'🔇';
let wake=null;async function keepAwake(){try{if('wakeLock' in navigator&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>wake=null)}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&code)keepAwake()});

// ---------------- 방·연결
let net=null,code='',players={},LIVE={},ST=null,H=null,isHost=false,unActs=null,hostIv=null,hostGone=0,lastFx=null;
const present=()=>Object.keys(players).sort((a,b)=>(players[a].ts0||0)-(players[b].ts0||0)||a.localeCompare(b));
function connect(){if(net)return true;net=NET.create();if(!net.ok){toast('인터넷 연결이 필요해요 📶');net=null;return false}return true}
const newCode=()=>String(1000+Math.floor(Math.random()*9000));
async function createRoom(){if(!connect())return;let c=newCode();for(let i=0;i<6;i++){if(!(await net.exists(c)))break;c=newCode()}enterRoom(c,true)}
async function joinRoom(c){c=String(c||'').replace(/\D/g,'').slice(0,4);if(c.length!==4){toast('방 코드 4자리를 넣어 주세요');return}if(!connect())return;
 if(!(await net.exists(c))){toast('그 방이 없어요. 코드를 다시 확인해 주세요');return}enterRoom(c,false)}
function enterRoom(c,create){code=c;ST=null;players={};LIVE={};lastFx=null;net.join(code,{id:ME.id,name:ME.name,emoji:ME.emoji,ts0:Date.now()});
 net.onPlayers(p=>{players=p;render()});
 net.onLive(v=>{LIVE=v;if(window.FP.onLive)window.FP.onLive()});
 net.onState(st=>{if(!st)return;const prev=ST;ST=st;
  if(lastFx===null)lastFx=st.fx?st.fx.n:0;else if(st.fx&&st.fx.n>lastFx){lastFx=st.fx.n;popFx(st.fx.e,st.fx.t);(SND[st.fx.s]||SND.coin)()}
  if(st.host===ME.id&&!isHost)becomeHost();else if(st.host!==ME.id&&isHost)stopHost();
  if(st.phase==='board'&&st.sub==='roll'&&curP()&&curP().id===ME.id&&!(prev&&prev.phase==='board'&&prev.sub==='roll'&&prev.cur===st.cur)){SND.turn();buzz([60,40,60])}
  if(st.phase==='board'&&st.sub==='move'&&prev&&prev.sub==='move'&&curP()&&prevPos(prev)!==curP().pos)SND.step();
  render()});
 net.onOnline(on=>{if(!on)toast('연결이 잠깐 끊겼어요… 다시 잇는 중 📶')});
 if(create){H={host:ME.id,v:1,ts:net.now(),phase:'lobby',bots:0,rounds:8,fx:{n:0}};ST=clone(H);becomeHost();commit()}
 $('exitBtn').hidden=false;try{history.replaceState(null,'','?'+(TEST?'net=local&'+(FAST?'fast=1&':''):'')+'room='+code)}catch(e){}keepAwake();render()}
const prevPos=s=>s.P&&s.P[s.cur]?s.P[s.cur].pos:-1;
function leaveRoom(){if(net){stopHost();net.leave()}net=null;code='';ST=null;H=null;players={};$('exitBtn').hidden=true;stopMG();
 try{history.replaceState(null,'',location.pathname+(TEST?'?net=local':''))}catch(e){}try{wake&&wake.release()}catch(e){}renderStart()}
$('exitBtn').onclick=()=>{sheet(`<h2>방에서 나갈까요?</h2><p class="muted">같은 코드로 다시 들어오면 이어서 할 수 있어요.</p><div class="row" style="margin-top:12px"><button class="btn" id="shNo">계속하기</button><button class="btn r" id="shYes">나가기</button></div>`);$('shNo').onclick=closeSheet;$('shYes').onclick=()=>{closeSheet();leaveRoom()}};
setInterval(()=>{if(!ST||!code||isHost)return;if(players[ST.host]){hostGone=0;return}hostGone+=2;if(hostGone>=6&&present()[0]===ME.id){H=clone(ST);H.host=ME.id;becomeHost();H.at=net.now();commit();toast('👑 방장이 나가서 제가 이어받았어요')}},2000);
function becomeHost(){if(isHost)return;isHost=true;if(!H||H.v<(ST?ST.v:0))H=clone(ST);unActs=net.listenActs(onAct);hostIv=setInterval(hostTick,150)}
function stopHost(){if(!isHost)return;isHost=false;if(unActs)unActs();unActs=null;clearInterval(hostIv)}
function commit(){H.v++;H.ts=net.now();net.setState(H)}
const send=a=>{a.from=ME.id;net.send(a)};
function fx(e,t,s){H.fx={n:(H.fx?H.fx.n:0)+1,e,t,s}}
function curP(){const s=ST;return s&&s.P?s.P[s.cur]:null}
function logMsg(t){H.log=(H.log||[]).concat([t]).slice(-3)}

// ---------------- 방장: 게임 진행
function lobbyList(){const ids=present();const L=ids.map((id,i)=>({id,bot:false,name:players[id].name||'?',e:players[id].emoji||'🙂'}));for(let i=0;i<H.bots&&L.length<6;i++)L.push({id:'bot'+i,bot:true,name:BOTS[i][0],e:BOTS[i][1]});return L}
function onAct(a){if(!H)return;const now=net.now();
 if(a.t==='bot'&&H.phase==='lobby'){const n=present().length;H.bots=Math.max(0,Math.min(6-n,5,H.bots+(a.add?1:-1)));commit();return}
 if(a.t==='rounds'&&H.phase==='lobby'){H.rounds=[5,8,12].includes(a.n)?a.n:8;commit();return}
 if(a.t==='start'&&(H.phase==='lobby'||H.phase==='end')){const L=lobbyList();if(L.length<2)return;
  H.P=shuffle(L).map((p,i)=>({...p,col:COLORS[i],pos:0,coins:10,stars:0,wins:0}));H.own={};H.star=pick(BLUES);H.round=1;H.cur=0;H.phase='board';H.sub='roll';H.at=now;H.log=[];H.mg=null;H.lastMg='';H.final=null;
  fx('🎉','파티 시작! '+H.rounds+'라운드','fan');commit();return}
 if(a.t==='lobby'){H.phase='lobby';commit();return}
 if(H.phase==='board'){const p=H.P[H.cur];if(!p||a.from!==p.id)return;
  if(a.t==='roll'&&H.sub==='roll'){doRoll();commit()}
  else if(a.t==='ans'&&H.sub==='ask'){answer(!!a.yes);commit()}return}
 if(a.t==='mgdone'&&H.mg&&a.tok===H.mg.tok&&(H.phase==='mg'||H.phase==='mgintro')){if(H.mg.res[a.from]==null){H.mg.res[a.from]=+a.score;commit()}}}
function doRoll(){H.dice=1+Math.floor(Math.random()*6);H.sub='rolling';H.at=net.now()}
function ask(k,cost,resume){H.sub='ask';H.ask={k,cost,resume};H.at=net.now()}
function answer(yes){const p=H.P[H.cur];const a=H.ask;const cell=BOARD[p.pos];
 if(yes&&p.coins>=a.cost){p.coins-=a.cost;
  if(a.k==='star'){p.stars++;const old=H.star;H.star=pick(BLUES.filter(i=>i!==old));fx('⭐',p.name+' 별 획득!','star');logMsg(p.e+' 별 획득!')}
  else if(a.k==='buy'){H.own[p.pos]={o:p.id,lv:1};fx('🏠',p.name+' '+cell.n+' 구입!','coin');logMsg(p.e+' '+cell.n+' 구입')}
  else if(a.k==='up'){H.own[p.pos].lv=2;fx('🏢',cell.n+' 업그레이드! 통행료 2배','coin');logMsg(p.e+' '+cell.n+' 업그레이드')}}
 if(a.resume==='move'&&H.steps>0){H.sub='move';H.at=net.now()}else if(a.resume==='move')land();else afterTurn()}
function stepOne(){const p=H.P[H.cur];p.pos=(p.pos+1)%24;H.steps--;H.at=net.now();
 if(p.pos===0){p.coins+=5;fx('💰','한 바퀴! 월급 +5','coin');logMsg(p.e+' 월급 +5')}
 if(p.pos===H.star){if(p.coins>=20){ask('star',20,'move');return}else{fx('⭐','별을 사려면 20코인이 필요해요','bad')}}
 if(H.steps<=0)land()}
const toll=(c,o)=>Math.ceil(c.p/2)*o.lv;
function land(){const p=H.P[H.cur];const c=BOARD[p.pos];const now=net.now();H.at=now;
 if(c.t==='b'){p.coins+=3;fx('🔵','+3 코인','coin');logMsg(p.e+' +3')}
 else if(c.t==='r'){p.coins=Math.max(0,p.coins-3);fx('🔴','-3 코인','bad');logMsg(p.e+' -3')}
 else if(c.t==='f'){p.coins+=2;fx('☕','휴게소에서 쉬어요 +2','coin')}
 else if(c.t==='g'){const v=pick([-5,-3,3,5,8,10,15]);p.coins=Math.max(0,p.coins+v);fx('🎁','보물상자 '+(v>0?'+':'')+v+' 코인',v>0?'coin':'bad');logMsg(p.e+' 보물상자 '+v)}
 else if(c.t==='w'){let np=Math.floor(Math.random()*24);if(np===p.pos)np=(np+7)%24;p.pos=np;fx('🌀','워프! '+(BOARD[np].n||'다른 칸')+'(으)로 슝','tap')}
 else if(c.t==='k'){if(card(p))return}
 else if(c.t==='l'){const o=H.own[p.pos];
  if(!o){if(p.coins>=c.p){ask('buy',c.p,'end');return}fx(c.ic,c.n+' — 살 돈이 모자라요','bad')}
  else if(o.o===p.id){if(o.lv===1&&p.coins>=c.p){ask('up',c.p,'end');return}fx(c.ic,'내 땅이에요 😎','tap')}
  else{const own=H.P.find(q=>q.id===o.o);const pay=Math.min(p.coins,toll(c,o));p.coins-=pay;if(own)own.coins+=pay;fx('💸',own?(own.name+'에게 통행료 '+pay):'통행료 '+pay,'bad');logMsg(p.e+'→'+(own?own.e:'')+' 통행료 '+pay)}}
 afterTurn()}
const CARDS=[
 {e:'💵',t:'용돈 받기! +8',f:p=>{p.coins+=8}},
 {e:'👛',t:'지갑을 잃어버렸어요 -5',f:p=>{p.coins=Math.max(0,p.coins-5)}},
 {e:'👟',t:'신난다! 앞으로 3칸',move:3},
 {e:'🎂',t:'오늘 내 생일! 모두에게 2코인씩 받기',f:p=>{H.P.forEach(q=>{if(q!==p){const v=Math.min(2,q.coins);q.coins-=v;p.coins+=v}})}},
 {e:'🍦',t:'한턱 쏘기! 모두에게 2코인씩 주기',f:p=>{H.P.forEach(q=>{if(q!==p){const v=Math.min(2,p.coins);p.coins-=v;q.coins+=v}})}},
 {e:'✨',t:'별이 있는 곳으로 순간이동!',star:true},
 {e:'🪙',t:'코인 2배! (최대 +15)',f:p=>{p.coins+=Math.min(15,p.coins)}},
 {e:'🎁',t:'코인이 제일 적은 가족에게 5코인 선물',f:p=>{const o=H.P.filter(q=>q!==p).sort((a,b)=>a.coins-b.coins)[0];if(o){const v=Math.min(5,p.coins);p.coins-=v;o.coins+=v}}},
 {e:'🔄',t:'랜덤 한 명과 코인 바꾸기!',f:p=>{const o=pick(H.P.filter(q=>q!==p));if(o){const t=o.coins;o.coins=p.coins;p.coins=t;logMsg(p.e+'↔'+o.e+' 코인 교환')}}}];
function card(p){const c=pick(CARDS);fx(c.e,c.t,'turn');logMsg(p.e+' '+c.t);
 if(c.move){H.steps=c.move;H.sub='move';H.at=net.now()+D(1200);return true}
 if(c.star){p.pos=H.star;if(p.coins>=20){H.steps=0;ask('star',20,'end');H.at=net.now()+D(800);return true}return false}
 c.f(p);return false}
function afterTurn(){H.sub='after';H.at=net.now()}
function startMg(){const types=Object.keys(window.FP.MG).filter(t=>t!==H.lastMg);const type=window.__FP.forceMg||pick(types);H.lastMg=type;const M=window.FP.MG[type];const now=net.now();
 const skill={};H.P.forEach(p=>{if(p.bot)skill[p.id]=0.25+Math.random()*0.6});
 let teams=null;if(type==='tug'){const s=H.P.slice().sort((a,b)=>b.coins-a.coins||Math.random()-.5);teams={};s.forEach((p,i)=>teams[p.id]=(i%4===0||i%4===3)?'A':'B')}
 H.mg={type,seed:Math.floor(Math.random()*1e9),tok:Math.random().toString(36).slice(2,8),t0:now+D(7000),end:now+D(7000)+M.dur*1000,skill,teams,res:{}};H.phase='mgintro';H.at=now}
function finishMg(){const M=window.FP.MG[H.mg.type];const g=H.mg;const r=rng(g.seed^0x5151);
 let scores={};
 if(M.team){const w=tugWinner();H.P.forEach(p=>scores[p.id]=w==='=' ?0:(g.teams[p.id]===w?0:1));g.win=w}
 else H.P.forEach(p=>{scores[p.id]=p.bot?M.bot(g.skill[p.id],r):(g.res[p.id]!=null?g.res[p.id]:1e9)});
 const order=H.P.slice().sort((a,b)=>scores[a.id]-scores[b.id]);const PRIZE=[10,6,4,2,1,1];let place=0;
 g.rank=order.map((p,i)=>{if(i===0||scores[p.id]!==scores[order[i-1].id])place=i;const coins=M.team?(scores[p.id]===0?8:2):PRIZE[place];p.coins+=coins;if(place===0)p.wins++;return{id:p.id,score:scores[p.id],place,coins}});
 H.phase='mgres';H.at=net.now()}
function tugSums(){const S=isHost&&H?H:ST;const g=S.mg;const P=S.P;const el=Math.max(0,(net.now()-g.t0)/1000);const M=window.FP.MG.tug;const s={A:[0,0],B:[0,0]};
 P.forEach(p=>{const v=p.bot?M.botLive(g.skill[p.id],el):((LIVE[p.id]&&LIVE[p.id].tok===g.tok)?LIVE[p.id].n:0);const t=g.teams[p.id];s[t][0]+=v;s[t][1]++});
 const avg=k=>s[k][1]?s[k][0]/s[k][1]:0;return{a:avg('A'),b:avg('B')}}
function tugWinner(){const s=tugSums();return Math.abs(s.a-s.b)<0.5?'=':(s.a>s.b?'A':'B')}
function endGame(){const P=H.P;const mw=Math.max(...P.map(p=>p.wins)),mc=Math.max(...P.map(p=>p.coins));const bonus=[];
 if(mw>0)P.filter(p=>p.wins===mw).forEach(p=>{p.stars++;bonus.push([p.id,'🎮 미니게임왕'])});P.filter(p=>p.coins===mc).forEach(p=>{p.stars++;bonus.push([p.id,'💰 코인왕'])});
 H.final=P.slice().sort((a,b)=>b.stars-a.stars||b.coins-a.coins).map(p=>p.id);H.bonus=bonus;H.phase='end';fx('🏆',P.find(p=>p.id===H.final[0]).name+' 우승!','fan')}
function hostTick(){if(!H)return;const now=net.now();
 if(H.phase==='board'){const p=H.P[H.cur];if(!p)return;const here=p.bot||!!players[p.id];
  if(H.sub==='roll'){if((p.bot&&now>H.at+D(1300))||(!here&&now>H.at+D(5000))){doRoll();commit()}}
  else if(H.sub==='rolling'){if(now>H.at+D(1000)){H.steps=H.dice;H.sub='move';H.at=now;commit()}}
  else if(H.sub==='move'){if(now>H.at+D(340)){stepOne();commit()}}
  else if(H.sub==='ask'){if(p.bot&&now>H.at+D(1100)){answer(H.ask.k==='buy'?Math.random()<0.8:true);commit()}else if((!here&&now>H.at+D(3000))||now>H.at+D(15000)){answer(false);commit()}}
  else if(H.sub==='after'){if(now>H.at+D(1500)){H.cur++;if(H.cur>=H.P.length)startMg();else{H.sub='roll';H.at=now}commit()}}}
 else if(H.phase==='mgintro'){if(now>=H.mg.t0){H.phase='mg';commit()}}
 else if(H.phase==='mg'){const M=window.FP.MG[H.mg.type];
  if(M.team){const s=tugSums();if(Math.abs(s.a-s.b)>=M.lead||now>H.mg.end){finishMg();commit()}return}
  const humans=H.P.filter(p=>!p.bot&&players[p.id]);if((humans.length&&humans.every(p=>H.mg.res[p.id]!=null))||now>H.mg.end+D(2500)){finishMg();commit()}}
 else if(H.phase==='mgres'){if(now>H.at+D(7000)){if(H.round<H.rounds){H.round++;H.cur=0;H.phase='board';H.sub='roll';H.at=now;fx('🎲',H.round+'라운드!'+(H.round===H.rounds?' (마지막)':''),'turn')}else endGame();commit()}}}

// ---------------- 화면
const scr=$('scr');
function render(){if(!code)return;$('title').textContent='🎉 방 '+code;
 if(!ST){scr.innerHTML='<div class="scroll"><div class="card center" style="margin-top:30px"><div style="font-size:44px">🎉</div><p>방에 연결하는 중…</p></div></div>';return}
 const ph=ST.phase;if(ph!=='mg')stopMG();
 if(ph==='lobby')renderLobby();else if(ph==='board')renderBoard();else if(ph==='mgintro')renderIntro();else if(ph==='mg')runMG();else if(ph==='mgres')renderMgRes();else if(ph==='end')renderEnd()}
function renderSetup(){$('title').textContent='🎉 가족 파티';
 scr.innerHTML=`<div class="scroll"><div class="card col"><h2 style="font-size:26px">내 이름과 얼굴</h2><input class="txt" id="nmIn" maxlength="8" placeholder="예: 아빠, 하랑" value="${esc(ME.name)}">
  <div class="emo" id="emoG">${AVATARS.map(e=>`<button data-e="${e}" class="${e===ME.emoji?'on':''}">${e}</button>`).join('')}</div><button class="btn y" id="saveMe">좋아요!</button></div></div>`;
 $('emoG').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;ME.emoji=b.dataset.e;[...$('emoG').children].forEach(x=>x.classList.toggle('on',x===b))};
 $('saveMe').onclick=()=>{const n=$('nmIn').value.trim().slice(0,8);if(!n){toast('이름을 써 주세요');return}ME.name=n;persist();if(net&&code){net.updateMe({name:ME.name,emoji:ME.emoji});render()}else renderStart()}}
function renderStart(){$('title').textContent='🎉 가족 파티';const q=qs.get('room')||'';
 scr.innerHTML=`<div class="scroll"><button class="card" id="meCard" style="display:flex;align-items:center;gap:12px;text-align:left"><span style="font-size:42px">${ME.emoji}</span><span style="flex:1"><b style="font-size:20px">${esc(ME.name)}</b><br><span class="muted">눌러서 이름·얼굴 바꾸기</span></span>✏️</button>
  <div class="card col"><h2 style="font-size:24px">🎲 각자 폰으로 파티해요</h2><p class="muted" style="margin:0">한 명이 방을 만들고, 나머지는 같은 4자리 코드로 들어와요. 인원이 모자라면 컴퓨터 친구를 넣을 수 있어요.</p>
   <button class="btn y" id="mk">🎉 방 만들기</button>
   <div class="row" style="align-items:stretch"><input class="txt" id="cdIn" inputmode="numeric" maxlength="4" placeholder="방 코드" value="${esc(q)}" style="flex:1.3;text-align:center;letter-spacing:6px;font-weight:800"><button class="btn g" id="jn">들어가기</button></div></div>
  <div class="card"><h3 style="font-size:20px;margin-bottom:4px">📖 이렇게 놀아요</h3><ul style="margin:0;padding-left:20px;line-height:1.6">
   <li>차례가 오면 내 폰에서 <b>🎲 주사위</b>를 굴려요</li><li>빈 땅은 <b>사고</b>, 남의 땅에 서면 <b>통행료</b>를 내요</li><li>반짝이는 <b>⭐ 별</b>을 지나가면 20코인에 살 수 있어요</li>
   <li>모두 한 번씩 움직이면 <b>미니게임</b>! 카트 레이스, 줄다리기, 반응속도, 그림 찾기, 풍선, 10초 맞추기</li><li>마지막에 <b>별이 제일 많은 사람</b>이 우승 (같으면 코인)</li></ul></div></div>`;
 $('meCard').onclick=renderSetup;$('mk').onclick=()=>{SND.tap();createRoom()};$('jn').onclick=()=>{SND.tap();joinRoom($('cdIn').value)};
 $('cdIn').addEventListener('keydown',e=>{if(e.key==='Enter')joinRoom($('cdIn').value)})}
function renderLobby(){const ids=present();const n=ids.length+ST.bots;
 scr.innerHTML=`<div class="scroll"><div class="card center"><div class="muted">방 코드 — 가족에게 알려주세요</div><div class="code" style="margin:6px 0">${code}</div><button class="btn sm" id="share">🔗 초대 링크 보내기</button></div>
  <div class="card col"><h3 style="font-size:20px">👨‍👩‍👧‍👦 참가자 ${n}명</h3><div class="plist">${ids.map(id=>`<div class="pl"><span class="e">${esc(players[id].emoji)}</span>${esc(players[id].name)}${id===ME.id?' (나)':''}${ST.host===id?' 👑':''}</div>`).join('')}
   ${Array.from({length:ST.bots},(_,i)=>`<div class="pl" style="opacity:.8"><span class="e">${BOTS[i][1]}</span>${BOTS[i][0]} <span class="muted">컴퓨터</span></div>`).join('')}</div>
   <div class="row"><button class="btn sm" id="botAdd" ${n>=6?'disabled':''}>🤖 컴퓨터 추가</button><button class="btn sm" id="botDel" ${ST.bots?'':'disabled'}>컴퓨터 빼기</button></div></div>
  <div class="card col"><h3 style="font-size:20px">🔁 라운드 수</h3><div class="seg" id="rnd">${[5,8,12].map(r=>`<button data-r="${r}" class="${ST.rounds===r?'on':''}">${r}라운드<br><span class="muted">${r===5?'약 15분':r===8?'약 25분':'약 35분'}</span></button>`).join('')}</div></div>
  <button class="btn y" id="go" style="min-height:64px;font-size:22px" ${n<2?'disabled':''}>${n<2?'2명 이상 모이면 시작해요':'🎉 파티 시작!'}</button></div>`;
 $('botAdd').onclick=()=>send({t:'bot',add:true});$('botDel').onclick=()=>send({t:'bot',add:false});
 $('rnd').onclick=e=>{const b=e.target.closest('[data-r]');if(b)send({t:'rounds',n:+b.dataset.r})};
 $('go').onclick=()=>{SND.go();send({t:'start'})};
 $('share').onclick=async()=>{const url=location.origin+location.pathname+'?room='+code;try{if(navigator.share){await navigator.share({title:'가족 파티',text:'방 코드 '+code+' 로 들어와요!',url});return}}catch(e){}try{await navigator.clipboard.writeText(url);toast('링크를 복사했어요 📋')}catch(e){toast('방 코드: '+code)}}}
function strip(hl){const s=ST;return`<div class="strip">${s.P.map((p,i)=>`<div class="ps ${hl&&i===s.cur?'cur':''}"><div class="nm"><i style="background:${p.col}"></i>${esc(p.e)} ${esc(p.name)}${p.id===ME.id?'(나)':''}</div>⭐${p.stars} · 🪙${p.coins}</div>`).join('')}</div>`}
function renderBoard(){const s=ST;const cp=curP();const mine=cp&&cp.id===ME.id;
 const cells=BOARD.map((c,i)=>{const[r,col]=cellRC(i);const tk=s.P.filter(p=>p.pos===i).map(p=>p.e).join('');let inner,cls='cell',st='';
  if(c.t==='l'){const o=s.own[i];const ow=o&&s.P.find(p=>p.id===o.o);cls+=' l';if(ow)st=`border-color:${ow.col};background:${ow.col}22`;inner=`<span class="ic">${c.ic}</span>${c.n}<br><span style="opacity:.7">${ow?(o.lv>1?'🏢':'🏠')+' '+Math.ceil(c.p/2)*o.lv:c.p+'코인'}</span>`}
  else{const cs=CELLSTYLE[c.t];st=`background:${cs[0]}`;inner=`<span class="ic">${cs[1]}</span>${cs[2]}`}
  return`<div class="${cls}${cp&&cp.pos===i?' hl':''}" style="grid-row:${r+1};grid-column:${col+1};${st}">${inner}${s.star===i?'<span class="stars">⭐</span>':''}${tk?`<span class="tk">${esc(tk)}</span>`:''}</div>`}).join('');
 let mid=`<div class="muted" style="font-weight:800">${s.round} / ${s.rounds} 라운드</div>`;
 if(s.sub==='roll'){mid+=mine?`<div class="msg">${esc(cp.e)} 내 차례예요!</div><button class="btn y" id="rollBtn" style="min-height:70px;font-size:24px;width:90%">🎲 주사위 굴리기</button>`:`<div class="dice">🎲</div><div class="msg">${esc(cp.e)} ${esc(cp.name)} 차례${cp.bot?'':'… 주사위를 기다려요'}</div>`}
 else if(s.sub==='rolling')mid+=`<div class="dice spin">${s.dice}</div><div class="msg">${esc(cp.name)} 주사위 굴리는 중…</div>`;
 else if(s.sub==='move'||s.sub==='after')mid+=`<div class="dice">${s.dice}</div><div class="msg">${esc(cp.e)} ${esc(cp.name)} ${s.sub==='move'?'이동 중… 남은 '+Math.max(0,s.steps)+'칸':''}</div>`;
 else if(s.sub==='ask'){const a=s.ask;const c=BOARD[cp.pos];const q=a.k==='star'?'⭐ 별을 살까요? (20코인)':a.k==='buy'?`${c.ic} ${c.n}을(를) 살까요? (${a.cost}코인)<br><span class="muted">다른 가족이 서면 통행료 ${Math.ceil(c.p/2)}</span>`:`${c.ic} ${c.n} 업그레이드? (${a.cost}코인)<br><span class="muted">통행료가 2배가 돼요</span>`;
  mid+=mine?`<div class="msg">${q}</div><div class="row" style="width:100%"><button class="btn g" id="yesB">살래요!</button><button class="btn" id="noB">안 살래요</button></div><div class="muted">내 코인 ${cp.coins}</div>`:`<div style="font-size:40px">🤔</div><div class="msg">${esc(cp.name)} 고민 중…</div><div class="muted">${a.k==='star'?'별을 살까 말까':a.k==='buy'?c.n+' 살까 말까':c.n+' 업그레이드할까'}</div>`}
 mid+=`<div class="log">${(s.log||[]).slice(-2).map(esc).join('<br>')}</div>`;
 scr.innerHTML=`${strip(true)}<div style="flex:1;min-height:0;display:flex;align-items:flex-start;justify-content:center"><div id="board">${cells}<div class="mid">${mid}</div></div></div>
  <div class="row" style="flex:none;margin-top:6px"><button class="btn sm" id="helpB" style="flex:none">❓ 칸 설명</button><button class="btn sm" id="endB" style="flex:none;margin-left:auto">🏠 그만하기</button></div>`;
 const rb=$('rollBtn');if(rb)rb.onclick=()=>{rb.disabled=true;SND.tap();send({t:'roll'})};
 const yb=$('yesB');if(yb){yb.onclick=()=>{send({t:'ans',yes:true})};$('noB').onclick=()=>send({t:'ans',yes:false})}
 $('helpB').onclick=()=>sheet(`<h2>칸 설명</h2><div style="line-height:1.8">🔵 파랑 +3 코인 · 🔴 빨강 -3 코인<br>🍀 행운 카드 (좋은 일도 나쁜 일도!)<br>🏠 땅: 사면 남이 설 때 통행료, 내 땅에 다시 서면 업그레이드<br>⭐ 별: 지나가기만 해도 20코인에 살 수 있어요<br>🏁 출발을 지나면 월급 +5 · ☕ 휴게소 +2<br>🌀 워프: 아무 칸으로 순간이동 · 🎁 보물상자: 두근두근</div><button class="btn y" style="width:100%;margin-top:12px" id="shOk">알겠어요</button>`)||($('shOk').onclick=closeSheet);
 $('endB').onclick=()=>{sheet(`<h2>파티를 그만할까요?</h2><p class="muted">모두 대기실로 돌아가요.</p><div class="row" style="margin-top:12px"><button class="btn" id="shNo">계속하기</button><button class="btn r" id="shYes">그만하기</button></div>`);$('shNo').onclick=closeSheet;$('shYes').onclick=()=>{closeSheet();send({t:'lobby'})}}}
function renderIntro(){const g=ST.mg;const M=window.FP.MG[g.type];let team='';
 if(M.team){const my=g.teams[ME.id];team=`<div class="row" style="text-align:center">${['A','B'].map(t=>`<div class="card" style="background:${t==='A'?'#ffe3e4':'#e0f1ff'};padding:8px"><b>${t==='A'?'🔴 빨강 팀':'🔵 파랑 팀'}</b><br>${ST.P.filter(p=>g.teams[p.id]===t).map(p=>esc(p.e)+' '+esc(p.name)).join('<br>')}</div>`).join('')}</div>${my?`<div class="center" style="font-weight:800;color:#fff">나는 ${my==='A'?'🔴 빨강':'🔵 파랑'} 팀!</div>`:''}`}
 scr.innerHTML=`<div class="scroll">${strip(false)}<div class="card col center"><div class="muted" style="font-weight:800">🎮 미니게임!</div><div style="font-size:64px;line-height:1">${M.e}</div><h2 style="font-size:32px">${M.name}</h2><p style="margin:0;font-size:17px">${M.how}</p>
  <div class="big" id="cd" style="color:#6c4cf0">${Math.max(0,Math.ceil((g.t0-net.now())/1000))}</div><div class="muted">${M.team?'이긴 팀 모두 +8, 진 팀 +2':'1등 +10 · 2등 +6 · 3등 +4 · 4등 +2'}</div></div>${team}</div>`;
 clearInterval(renderIntro.iv);let last=-1;renderIntro.iv=setInterval(()=>{const el=$('cd');if(!el||!ST||ST.phase!=='mgintro'){clearInterval(renderIntro.iv);return}const n=Math.max(0,Math.ceil((ST.mg.t0-net.now())/1000));if(n!==last){last=n;el.textContent=n||'시작!';if(n<=3)SND.tick()}},200)}
function nameOf(id){const p=ST.P.find(q=>q.id===id);return p?[p.e,p.name,p.col]:['🙂','?','#999']}
function renderMgRes(){const g=ST.mg;const M=window.FP.MG[g.type];
 scr.innerHTML=`<div class="scroll"><div class="card col"><div class="center"><div style="font-size:44px;line-height:1">${M.e}</div><h2 style="font-size:26px">${M.name} 결과</h2>${M.team?`<div style="font-weight:800;margin-top:4px">${g.win==='='?'🤝 무승부!':(g.win==='A'?'🔴 빨강':'🔵 파랑')+' 팀 승리!'}</div>`:''}</div>
  ${g.rank.map(r=>{const[e,n]=nameOf(r.id);return`<div class="rank"><b>${M.team?(r.score===0?'🏆':'💪'):['🥇','🥈','🥉'][r.place]||(r.place+1)}</b><span style="font-size:24px">${esc(e)}</span><span style="flex:1">${esc(n)}${r.id===ME.id?' (나)':''}<br><span class="muted">${M.team?'':esc(M.fmt(r.score))}</span></span><span style="color:#b07d00">+${r.coins} 🪙</span></div>`}).join('')}
  <div class="muted center">${ST.round<ST.rounds?'곧 '+(ST.round+1)+'라운드!':'곧 최종 결과 발표!'}</div></div></div>`}
function renderEnd(){const s=ST;const fin=s.final.map(id=>s.P.find(p=>p.id===id));const w=fin[0];
 scr.innerHTML=`<div class="scroll"><div class="card col center"><div style="font-size:70px;line-height:1">🏆</div><h2 style="font-size:30px">${esc(w.e)} ${esc(w.name)} 우승!</h2>
  <div class="muted">보너스 별: ${s.bonus.map(([id,t])=>esc(nameOf(id)[1])+' '+t).join(' · ')||'없음'}</div>
  ${fin.map((p,i)=>`<div class="rank"><b>${['🥇','🥈','🥉'][i]||i+1}</b><span style="font-size:24px">${esc(p.e)}</span><span style="flex:1;text-align:left">${esc(p.name)}${p.id===ME.id?' (나)':''}</span>⭐${p.stars} · 🪙${p.coins}</div>`).join('')}
  <button class="btn y" id="again">🔁 한 판 더</button><button class="btn" id="lob">대기실로</button></div></div>`;
 $('again').onclick=()=>send({t:'start'});$('lob').onclick=()=>send({t:'lobby'})}

// ---------------- 미니게임 실행 (내용은 minigames.js)
let MGRUN=null;
function stopMG(){if(MGRUN){try{MGRUN.stop&&MGRUN.stop()}catch(e){}MGRUN=null;window.FP.onLive=null}}
function runMG(){const g=ST.mg;if(MGRUN&&MGRUN.tok===g.tok){if(MGRUN.update)MGRUN.update();return}stopMG();const M=window.FP.MG[g.type];
 const ctx={root:scr,seed:g.seed,t0:g.t0,end:g.end,tok:g.tok,me:ME.id,mg:g,now:()=>net.now(),rng:()=>rng(g.seed),P:()=>ST.P,team:id=>g.teams&&g.teams[id],
  live:v=>net.setLive({...v,tok:g.tok}),
  liveOf:id=>{const p=ST.P.find(q=>q.id===id);if(p&&p.bot){const el=Math.max(0,(net.now()-g.t0)/1000);return M.botLive?M.botLive(g.skill[id],el):null}const l=LIVE[id];return l&&l.tok===g.tok?l:null},
  done:score=>{if(MGRUN&&MGRUN.sent)return;if(MGRUN)MGRUN.sent=true;send({t:'mgdone',score,tok:g.tok});SND.fan()},
  tug:()=>tugSums(),sound:SND,esc,strip:()=>strip(false),fmt:M.fmt};
 MGRUN={tok:g.tok};const r=M.run(ctx)||{};MGRUN.stop=r.stop;MGRUN.update=r.update;window.FP.onLive=r.onLive||null;
 if(window.__FP.autoMg)setTimeout(()=>ctx.done(M.auto?M.auto():Math.round(Math.random()*5000)),300)}

// ---------------- 시작
window.FP={MG:{},onLive:null};
window.__FP={autoMg:false,get ST(){return ST},get isHost(){return isHost},get players(){return players},send,ME,createRoom,joinRoom,get code(){return code},leaveRoom,BOARD};
setTimeout(()=>{if(!ME.name)renderSetup();else{renderStart();const q=qs.get('room');if(q&&q.length===4)setTimeout(()=>joinRoom(q),300)}},0);
})();
