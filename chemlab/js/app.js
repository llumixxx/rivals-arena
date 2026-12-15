/* 내가바로 화학자! — 화면과 시뮬레이션 */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const E=window.CL_ELEMENTS,C=window.CL_CHEM,SP=C.SP,R=C.R;const BYS=C.BYS;
const rnd=(a,b)=>a+Math.random()*(b-a);
// ---------- 저장
const SKEY='chemlab-save-v1';let SV={found:{},sound:true,seenHelp:false};
try{const s=JSON.parse(localStorage.getItem(SKEY));if(s)SV=Object.assign(SV,s)}catch(e){}
const persist=()=>{try{localStorage.setItem(SKEY,JSON.stringify(SV))}catch(e){}};
// ---------- 소리
let actx=null;function tone(f,d=0.12,type='sine',v=0.06,f2){if(!SV.sound)return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();const o=actx.createOscillator(),g=actx.createGain();o.type=type;const t=actx.currentTime;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);o.start(t);o.stop(t+d+0.02)}catch(e){}}
function noise(d=0.5,v=0.25){if(!SV.sound)return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();const n=actx.sampleRate*d,b=actx.createBuffer(1,n,actx.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const s=actx.createBufferSource();s.buffer=b;const g=actx.createGain();g.gain.value=v;s.connect(g);g.connect(actx.destination);s.start()}catch(e){}}
const SND={tap:()=>tone(660,0.05,'triangle',0.05),add:()=>tone(520,0.08,'sine',0.07,780),boom:()=>{noise(0.7,0.4);tone(80,0.5,'sawtooth',0.08,40)},fizz:()=>noise(1.2,0.08),ding:()=>[784,988,1319].forEach((f,i)=>setTimeout(()=>tone(f,0.16,'triangle',0.07),i*90)),no:()=>tone(240,0.25,'triangle',0.07,180),zap:()=>tone(1200,0.25,'square',0.03,200)};
$('snd').onclick=()=>{SV.sound=!SV.sound;persist();$('snd').textContent=SV.sound?'🔊':'🔇'};$('snd').textContent=SV.sound?'🔊':'🔇';
let toastT;function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2600)}
function sheet(html){$('sheetIn').innerHTML=html;$('sheet').hidden=false;$('sheetIn').scrollTop=0}
const closeSheet=()=>$('sheet').hidden=true;$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
const updScore=()=>{$('score').textContent='📒 '+Object.keys(SV.found).length+' / '+R.length};updScore();

// ---------- 화학식 도구
const SUB='₀₁₂₃₄₅₆₇₈₉';const sub=f=>String(f).replace(/\d/g,d=>SUB[d]);
function parse(f){const s=f.replace('CH3COONa','C2H3O2Na').replace('CH3COOH','C2H4O2').replace('C2H5OH','C2H6O');let i=0;
 function grp(){const m={};while(i<s.length&&s[i]!==')'){if(s[i]==='('){i++;const g=grp();i++;let n='';while(i<s.length&&/\d/.test(s[i]))n+=s[i++];const k=+(n||1);for(const e in g)m[e]=(m[e]||0)+g[e]*k}else{let e=s[i++];while(i<s.length&&/[a-z]/.test(s[i]))e+=s[i++];let n='';while(i<s.length&&/\d/.test(s[i]))n+=s[i++];m[e]=(m[e]||0)+(+(n||1))}}return m}return grp()}
const spName=k=>(SP[k]&&SP[k].ko)||k;
const K2C=K=>K-273.15;const fmtC=K=>{const c=K2C(K);return(Math.abs(c)<10?c.toFixed(1):Math.round(c))+' °C'};
const fmtK=K=>(K<100?K.toFixed(2):Math.round(K*10)/10)+' K';
function eqStr(side){return side.map(([n,k])=>(n>1?n:'')+sub(k)).join(' + ')}
function eqHTML(r){return eqStr(r.r)+(r.type.includes('가역')?' ⇌ ':' → ')+eqStr(r.p)}
// 물질의 온도별 상태 (1기압)
function stateAt(k,T){const s=SP[k];if(!s)return's';if(s.el==='He')return T<4.222?'l':'g';
 if(s.st==='aq')return T>=373.15?'boil':T<=263?'s':'aq';
 if(s.sub||s.el==='C'||s.el==='As'){const p=s.mp||(s.el==='C'?3915:887);return T>=p?'g':'s'}
 if(s.mp==null&&s.bp==null)return s.st;if(s.mp!=null&&T<s.mp)return's';if(s.bp!=null&&T<s.bp)return'l';if(s.bp!=null)return'g';return s.st==='g'?'g':'l'}
const STKO={s:'고체',l:'액체',g:'기체',aq:'수용액',boil:'끓는 중'};

// ---------- 분자 모양 (원자 배치)
const ER=el=>el==='H'?5.5:(BYS[el]&&BYS[el].m>80?10:8.5);
const ECOL=el=>BYS[el]?BYS[el].col:'#cccccc';
function shape(k){if(shape.c[k])return shape.c[k];const m=parse(k);const atoms=[];for(const e in m)for(let i=0;i<m[e];i++)atoms.push(e);let pos=[];
 if(atoms.length===1)pos=[[0,0]];
 else if(atoms.length===2)pos=[[-7,0],[7,0]];
 else{const cnt={};atoms.forEach(a=>cnt[a]=(cnt[a]||0)+1);const singles=Object.keys(cnt).filter(e=>cnt[e]===1&&e!=='H');
  const center=singles.sort((a,b)=>(BYS[b]?BYS[b].m:0)-(BYS[a]?BYS[a].m:0))[0];
  if(center&&atoms.length<=6){const others=atoms.filter((a,i)=>!(a===center&&i===atoms.indexOf(center)));pos=[];const ordered=[center,...others];atoms.splice(0,atoms.length,...ordered);pos.push([0,0]);
   const n=others.length;const bent=n===2&&['O','S','N'].includes(center)&&k!=='CO2'&&k!=='SiO2';
   others.forEach((o,i)=>{const a=bent?(-Math.PI/2+(i?1:-1)*0.91+Math.PI):(i/n*Math.PI*2-Math.PI/2+(n===3?Math.PI/2:0));const d=ER(center)+ER(o)-1;pos.push([Math.cos(a)*d,Math.sin(a)*d])})}
  else{atoms.sort((a,b)=>(BYS[b]?BYS[b].m:0)-(BYS[a]?BYS[a].m:0));let ring=0,idx=0;pos=[];while(idx<atoms.length){if(ring===0){pos.push([0,0]);idx++;ring=1;continue}const cap=ring*6;for(let j=0;j<cap&&idx<atoms.length;j++,idx++){const a=j/cap*Math.PI*2;pos.push([Math.cos(a)*ring*13,Math.sin(a)*ring*13])}ring++}}}
 return shape.c[k]=atoms.map((e,i)=>({el:e,dx:pos[i][0],dy:pos[i][1]}))}
shape.c={};

// ---------- 비커 시뮬레이터
function Beaker(cv){const B={cv,x:cv.getContext('2d'),mols:[],fx:[],parts:[],T:298.15,cond:{},tint:null,liqCol:null,precip:null,shake:0,flash:0,flashCol:'#fff',label:'',lastT:0,running:true};
 B.size=()=>{const r=cv.getBoundingClientRect();B.dpr=Math.min(2,devicePixelRatio||1);B.w=r.width;B.h=r.height;cv.width=Math.round(B.w*B.dpr);cv.height=Math.round(B.h*B.dpr);B.geo()};
 B.geo=()=>{const w=Math.min(B.w*0.62,260),h=Math.min(B.h*0.68,230);B.bx=(B.w-w)/2;B.by=B.h*0.08;B.bw=w;B.bh=h;B.bot=B.by+h;B.liq=B.by+h*0.5};
 B.mol=(k,x,y)=>{const st=stateAt(k,B.T);const m={k,atoms:shape(k).map(a=>({...a,ax:0,ay:0})),x:x??rnd(B.bx+20,B.bx+B.bw-20),y:y??rnd(B.by+20,B.bot-20),vx:rnd(-1,1),vy:rnd(-1,1),st,rot:rnd(0,6),vr:rnd(-.02,.02)};return m};
 B.setContents=(list)=>{B.mols=[];for(const k of list){const n=Math.max(2,Math.min(5,Math.round(12/shape(k).length)));for(let i=0;i<n;i++)B.mols.push(B.mol(k))}B.liqCol=null;B.precip=null;B.tint=null;B.fx=[]};
 B.hasLiquid=()=>B.mols.some(m=>m.st==='l'||m.st==='aq'||m.st==='boil')||B.liqCol;
 B.step=(dt)=>{const T=B.T;const liquid=B.hasLiquid();const sp=Math.min(3.2,0.4+Math.sqrt(T/300)*1.1);
  for(const m of B.mols){if(!m.fly)m.st=stateAt(m.k,T);if(m.fly){m.fly.t+=dt/m.fly.d;const t=Math.min(1,m.fly.t),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;m.x=m.fly.x0+(m.fly.x1-m.fly.x0)*e;m.y=m.fly.y0+(m.fly.y1-m.fly.y0)*e;if(t>=1)m.fly=null;continue}
   if(m.pull){m.vx+=(B.bx+B.bw/2-m.x)*0.004;m.vy+=(B.by+B.bh*0.55-m.y)*0.004;m.vx*=.92;m.vy*=.92}
   else if(m.st==='g'){const s=Math.hypot(m.vx,m.vy)||1;m.vx=m.vx/s*sp*1.6;m.vy=m.vy/s*sp*1.6}
   else if(m.st==='l'||m.st==='aq'||m.st==='boil'){m.vx+=rnd(-.15,.15);m.vy+=rnd(-.15,.15)+(m.y<B.liq?0.25:0);m.vx*=.95;m.vy*=.95}
   else{m.vx*=.6;m.vy=m.vy*.6+0.6;m.x+=rnd(-1,1)*Math.min(1.5,T/1500)}
   m.x+=m.vx;m.y+=m.vy;m.rot+=m.vr*(m.st==='s'?0.2:1);
   const pad=12,minY=(m.st==='l'||m.st==='aq'||m.st==='boil')&&!m.pull?B.liq+pad:B.by+pad;
   if(m.x<B.bx+pad){m.x=B.bx+pad;m.vx=Math.abs(m.vx)}if(m.x>B.bx+B.bw-pad){m.x=B.bx+B.bw-pad;m.vx=-Math.abs(m.vx)}
   if(m.y<minY){m.y=minY;m.vy=Math.abs(m.vy)}if(m.y>B.bot-pad){m.y=B.bot-pad;m.vy=-Math.abs(m.vy)*(m.st==='g'?1:.2)}}
  // 고체끼리 겹치지 않게
  const sol=B.mols.filter(m=>m.st==='s'&&!m.fly);for(let i=0;i<sol.length;i++)for(let j=i+1;j<sol.length;j++){const a=sol[i],b=sol[j];const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;const mn=18;if(d<mn){const p=(mn-d)/2;a.x-=dx/d*p;a.y-=dy/d*p;b.x+=dx/d*p;b.y+=dy/d*p}}
  // 끓는 물 거품
  if(B.mols.some(m=>m.st==='boil')&&Math.random()<0.4)B.parts.push({t:'bub',x:rnd(B.bx+15,B.bx+B.bw-15),y:B.bot-8,vy:-rnd(1,2.2),r:rnd(2,5),life:80,col:'#ffffff'});
  for(const f of B.fx){f.t+=dt;emit(B,f)}B.fx=B.fx.filter(f=>f.t<f.dur);
  B.parts=B.parts.filter(p=>{p.life--;p.x+=p.vx||0;p.y+=p.vy||0;if(p.t==='bub'&&p.y<B.liq&&B.hasLiquid())p.life=0;if(p.t==='spk')p.vy+=0.08;if(p.t==='prc'&&p.y>B.bot-10){p.y=B.bot-10;p.vy=0}return p.life>0});
  if(B.shake>0)B.shake-=dt*1.6;if(B.flash>0)B.flash-=dt*1.8};
 function emit(B,f){const cx=B.bx+B.bw/2,cy=B.by+B.bh*0.55;const on=f.t<f.dur*0.85;if(!on)return;
  if(f.k==='bubbles'&&Math.random()<0.7)B.parts.push({t:'bub',x:rnd(B.bx+15,B.bx+B.bw-15),y:B.bot-8,vy:-rnd(1,2.5),vx:rnd(-.2,.2),r:rnd(2,5),life:90,col:f.v||'#fff'});
  if(f.k==='foam'&&Math.random()<0.9)B.parts.push({t:'foam',x:rnd(B.bx+8,B.bx+B.bw-8),y:B.liq-rnd(0,f.t*30),vy:-rnd(0,.4),r:rnd(4,9),life:60});
  if(f.k==='smoke'&&Math.random()<0.5)B.parts.push({t:'smk',x:cx+rnd(-30,30),y:cy,vy:-rnd(.6,1.4),vx:rnd(-.4,.4),r:rnd(6,14),life:120,col:f.v});
  if(f.k==='steam'&&Math.random()<0.4)B.parts.push({t:'smk',x:cx+rnd(-40,40),y:B.liq,vy:-rnd(.8,1.6),vx:rnd(-.3,.3),r:rnd(5,10),life:90,col:'#ffffff'});
  if(f.k==='sparks'&&Math.random()<0.9)for(let i=0;i<3;i++){const a=rnd(0,Math.PI*2),s=rnd(1.5,4);B.parts.push({t:'spk',x:cx,y:cy,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,life:rnd(20,40),col:f.v})}
  if(f.k==='precip'&&Math.random()<0.8)B.parts.push({t:'prc',x:rnd(B.bx+15,B.bx+B.bw-15),y:rnd(B.liq,B.bot-20),vy:rnd(.3,.8),r:rnd(1.5,3),life:9999,col:f.v});
  if(f.k==='drops'&&Math.random()<0.25)B.parts.push({t:'drop',x:Math.random()<.5?B.bx+6:B.bx+B.bw-6,y:rnd(B.by+10,B.bot-30),vy:.25,r:rnd(2,3.5),life:200,col:'#9ad4ff'})}
 B.draw=()=>{const x=B.x,w=B.w,h=B.h;x.setTransform(B.dpr,0,0,B.dpr,0,0);x.clearRect(0,0,w,h);const now=performance.now()/1000;
  const sh=B.shake>0?B.shake*8:0;x.save();x.translate(rnd(-sh,sh),rnd(-sh,sh));
  const T=B.T;
  // 받침대·버너
  x.fillStyle='rgba(255,255,255,.08)';x.fillRect(B.bx-30,B.bot+6,B.bw+60,6);
  if(T>310){const s=Math.min(1,(T-300)/1500);const fx0=B.bx+B.bw/2;x.fillStyle='#55606e';x.fillRect(fx0-14,B.bot+14,28,h-B.bot-14);for(let i=0;i<3;i++){const fh=(18+s*40)*(1+Math.sin(now*14+i)*.08);x.fillStyle=i===0?'rgba(80,140,255,.85)':i===1?'rgba(150,200,255,.7)':'rgba(255,255,255,.6)';x.beginPath();x.moveTo(fx0-10+i*3,B.bot+14);x.quadraticCurveTo(fx0,B.bot+14-fh*(1-i*.25)*1.2,fx0+10-i*3,B.bot+14);x.fill()}}
  // 용기 안
  x.save();rr(x,B.bx,B.by,B.bw,B.bh,22);x.clip();
  if(T<250){x.fillStyle='rgba(180,220,255,'+Math.min(.35,(250-T)/600)+')';x.fillRect(B.bx,B.by,B.bw,B.bh)}
  if(B.tint){x.fillStyle=B.tint;x.globalAlpha=.35;x.fillRect(B.bx,B.by,B.bw,B.liq-B.by);x.globalAlpha=1}
  if(B.hasLiquid()){const lc=B.liqCol||mixLiq(B);x.fillStyle=lc;x.globalAlpha=.55;x.fillRect(B.bx,B.liq,B.bw,B.bot-B.liq);x.globalAlpha=1;x.fillStyle='rgba(255,255,255,.35)';x.fillRect(B.bx,B.liq,B.bw,2)}
  // 고체 더미 색
  const sols=B.mols.filter(m=>m.st==='s'&&!m.fly);for(const m of sols){const c=SP[m.k]?SP[m.k].col:'#ccc';x.fillStyle=c;x.globalAlpha=.55;x.beginPath();x.arc(m.x,m.y+4,14,0,7);x.fill();x.globalAlpha=1}
  if(B.precip){x.fillStyle=B.precip;x.fillRect(B.bx,B.bot-12,B.bw,12)}
  for(const p of B.parts){if(p.t==='prc'){x.fillStyle=p.col;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}}
  // 분자
  for(const m of B.mols){x.save();x.translate(m.x,m.y);x.rotate(m.rot);const ats=m.atoms;
   for(const a of ats){const r=ER(a.el);if(!BYS[a.el]){x.font='22px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText((SP[m.k]&&SP[m.k].icon)||'❔',a.dx,a.dy);continue}x.fillStyle=ECOL(a.el);x.beginPath();x.arc(a.dx+a.ax,a.dy+a.ay,r,0,7);x.fill();x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=1;x.stroke();x.fillStyle='rgba(255,255,255,.5)';x.beginPath();x.arc(a.dx+a.ax-r*.3,a.dy+a.ay-r*.3,r*.3,0,7);x.fill()}
   if(ats.length<=3){x.rotate(-m.rot);x.fillStyle='#14233a';x.font='bold 9px sans-serif';x.textAlign='center';x.textBaseline='middle';for(const a of ats){const r=ER(a.el);if(r<8)continue;const c=Math.cos(m.rot),s=Math.sin(m.rot);const ax=(a.dx+a.ax)*c-(a.dy+a.ay)*s,ay=(a.dx+a.ax)*s+(a.dy+a.ay)*c;x.fillStyle=lum(ECOL(a.el))>0.5?'#14233a':'#ffffff';x.fillText(a.el,ax,ay)}}
   x.restore()}
  for(const p of B.parts){if(p.t==='bub'){x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=1;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.stroke()}
   else if(p.t==='foam'){x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}
   else if(p.t==='smk'){x.fillStyle=p.col;x.globalAlpha=Math.min(.5,p.life/120);x.beginPath();x.arc(p.x,p.y,p.r*(1.5-p.life/120),0,7);x.fill();x.globalAlpha=1}
   else if(p.t==='spk'){x.fillStyle=p.col;x.fillRect(p.x,p.y,2.5,2.5)}
   else if(p.t==='drop'){x.fillStyle=p.col;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}}
  // 불꽃·빛
  for(const f of B.fx){if(f.t>f.dur*0.9)continue;const cx=B.bx+B.bw/2,cy=B.by+B.bh*0.6;
   if(f.k==='flame'){for(let i=0;i<3;i++){const fh=60*(1-i*.25)*(1+Math.sin(now*16+i)*.1);x.fillStyle=f.v;x.globalAlpha=.55-i*.12;x.beginPath();x.moveTo(cx-24+i*6,cy+20);x.quadraticCurveTo(cx,cy+20-fh*1.6,cx+24-i*6,cy+20);x.fill()}x.globalAlpha=1}
   if(f.k==='glow'){const g=x.createRadialGradient(cx,cy,4,cx,cy,90);g.addColorStop(0,f.v);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.globalAlpha=.7*(1-f.t/f.dur);x.fillRect(B.bx,B.by,B.bw,B.bh);x.globalAlpha=1}
   if(f.k==='zap'&&Math.random()<.5){x.strokeStyle='#e8f4ff';x.lineWidth=2.5;x.beginPath();let px=cx+rnd(-30,30),py=B.by;x.moveTo(px,py);while(py<cy){px+=rnd(-14,14);py+=rnd(8,16);x.lineTo(px,py)}x.stroke()}}
  x.restore();
  // 유리 비커
  x.strokeStyle='rgba(220,240,255,.85)';x.lineWidth=3;rr(x,B.bx,B.by,B.bw,B.bh,22);x.stroke();x.fillStyle='rgba(255,255,255,.08)';x.fillRect(B.bx+8,B.by+10,8,B.bh-30);
  for(let i=1;i<4;i++){x.fillStyle='rgba(220,240,255,.6)';x.fillRect(B.bx+B.bw-18,B.by+B.bh*i/4,10,1.5)}
  // 조건 표시
  const ic=[];if(B.cond.spark)ic.push('⚡');if(B.cond.light)ic.push('☀️');if(B.cond.elec)ic.push('🔌');if(B.cond.pres)ic.push('💨');
  x.font='20px sans-serif';x.textAlign='left';ic.forEach((s,i)=>x.fillText(s,10,26+i*26));
  if(B.cond.elec){x.fillStyle='#c0c8d0';x.fillRect(B.bx+B.bw*.3,B.by-14,5,B.bh*.7);x.fillRect(B.bx+B.bw*.7,B.by-14,5,B.bh*.7);x.fillStyle='#fff';x.font='bold 12px sans-serif';x.fillText('−',B.bx+B.bw*.3-2,B.by-18);x.fillText('+',B.bx+B.bw*.7-2,B.by-18)}
  if(B.cond.light){x.strokeStyle='rgba(255,230,120,.5)';x.lineWidth=3;for(let i=0;i<5;i++){x.beginPath();x.moveTo(w-10,0);x.lineTo(B.bx+B.bw*(.3+i*.15),B.by+B.bh*.4);x.stroke()}}
  x.restore();
  if(B.flash>0){x.fillStyle=B.flashCol;x.globalAlpha=Math.min(.9,B.flash);x.fillRect(0,0,w,h);x.globalAlpha=1}
  if(B.label){x.font='22px Jua, sans-serif';x.textAlign='center';x.lineWidth=5;x.strokeStyle='rgba(13,34,54,.9)';x.strokeText(B.label,w/2,h-14);x.fillStyle='#ffd23f';x.fillText(B.label,w/2,h-14)}
  if(!B.mols.length){x.fillStyle='rgba(255,255,255,.55)';x.font='15px "Gothic A1", sans-serif';x.textAlign='center';x.fillText('아래 [+ 물질 넣기]로 시작해요',w/2,B.by+B.bh/2)}};
 function mixLiq(B){const ls=B.mols.filter(m=>m.st==='l'||m.st==='aq'||m.st==='boil');let best=null;for(const m of ls){const c=SP[m.k]&&SP[m.k].col;if(c&&c!=='#fafafa'&&c!=='#fbfbfb'&&c!=='#f4f4ff'&&c!=='#f2fbff'){best=c;if(c!=='#7fc8ff')break}}return best||'#9fd4ff'}
 let raf;const loop=t=>{raf=requestAnimationFrame(loop);const dt=Math.min(.05,(t-B.lastT)/1000||0);B.lastT=t;B.step(dt);B.draw()};raf=requestAnimationFrame(loop);
 B.stop=()=>cancelAnimationFrame(raf);B.size();return B}
function rr(x,X,Y,w,h,r){x.beginPath();x.moveTo(X,Y);x.lineTo(X,Y+h-r);x.arcTo(X,Y+h,X+r,Y+h,r);x.lineTo(X+w-r,Y+h);x.arcTo(X+w,Y+h,X+w,Y+h-r,r);x.lineTo(X+w,Y)}
function lum(hex){const n=parseInt(hex.slice(1),16);return(((n>>16)&255)*.299+((n>>8)&255)*.587+(n&255)*.114)/255}

// ---------- 반응 찾기
function condMet(r,V,cd){const n=r.need||{},T=cd.T;const miss=[];
 if(n.heat&&T<n.heat)miss.push('🔥 '+Math.round(K2C(n.heat))+' °C 이상으로 가열');
 if(n.max&&T>n.max)miss.push('🌡️ '+Math.round(K2C(n.max))+' °C 이하로 맞추기 (더 뜨거우면 거꾸로 분해돼요)');
 if(n.ignite&&!(cd.spark||T>=773))miss.push('⚡ 점화(불꽃) 또는 500 °C 이상');
 if(n.lightOrIgnite&&!(cd.light||cd.spark||T>=773))miss.push('☀️ 빛 또는 ⚡ 점화');
 if(n.lightOrHeat&&!(cd.light||T>=673))miss.push('☀️ 빛 또는 🔥 400 °C 이상');
 if(n.elecOrHeat&&!(cd.elec||T>=n.elecOrHeat))miss.push('🔌 전기(번개) 또는 '+Math.round(K2C(n.elecOrHeat))+' °C 이상');
 if(n.light&&!cd.light)miss.push('☀️ 빛');if(n.elec&&!cd.elec)miss.push('🔌 전기');if(n.pres&&!cd.pres)miss.push('💨 높은 압력');
 if(n.water&&!V.includes('H2O'))miss.push('💧 물(H₂O) 함께 넣기');
 if(r.cat&&SP[r.cat]&&!V.includes(r.cat))miss.push((r.cat==='잎'?'🌿 ':'촉매 '+sub(r.cat)+' ')+'('+spName(r.cat)+') 넣기');
 return miss}
function findReaction(V,cd){const cand=R.filter(r=>r.r.every(([,k])=>V.includes(k)));
 cand.sort((a,b)=>b.r.length-a.r.length);const ok=cand.filter(r=>!condMet(r,V,cd).length);
 if(ok.length){const top=ok.filter(r=>r.r.length===ok[0].r.length);return{r:top[0]}}
 if(cand.length)return{need:cand[0],miss:condMet(cand[0],V,cd)};return null}
function whyNot(V){const no=C.NO.find(n=>n.r.every(k=>V.includes(k)));if(no&&!no.soft)return no.t;
 const nob=V.filter(k=>C.NOBLE.includes(k));if(nob.length)return spName(nob[0])+'은(는) 비활성 기체라서 보통 조건에서는 다른 물질과 반응하지 않아요. (제논은 플루오린과 화합물을 만들 수 있어요!)';
 if(V.some(k=>{const s=SP[k];return s&&s.el&&BYS[s.el].fl==='pred'}))return '원자 번호 100번 이후 원소는 실험실에서 원자 몇 개를 아주 잠깐 만들 수 있을 뿐이라, 화학 반응을 직접 관찰한 기록이 거의 없어요.';
 return null}

// ---------- 화면: 실험대
const SHELF=['잎','H2O','HCl','NaOH','H2O2','MnO2','CuSO4','AgNO3','NaCl','CaCO3','CaO','Ca(OH)2','CO2','NH3','NO','CH4','C6H12O6','NaHCO3','CH3COOH','HNO3','H2SO4','NaBr','KI','KClO3','Fe2O3','HgO','SO3','ZnSO4','C2H5OH'];
const MISSIONS=[
 {e:'💧',t:'물 만들기',v:['H2','O2'],c:{spark:true},h:'수소 + 산소 + ⚡점화'},
 {e:'🧂',t:'소금 만들기',v:['Na','Cl2'],c:{spark:true},h:'소듐 + 염소 + ⚡점화'},
 {e:'🌋',t:'화산 거품',v:['NaHCO3','CH3COOH'],c:{},h:'베이킹소다 + 식초'},
 {e:'💥',t:'물속에서 불타는 금속',v:['K','H2O'],c:{},h:'포타슘 + 물'},
 {e:'✨',t:'눈부신 빛',v:['Mg','O2'],c:{spark:true},h:'마그네슘 + 산소 + ⚡점화'},
 {e:'🫧',t:'산소 거품 만들기',v:['H2O2','MnO2'],c:{},h:'과산화수소수 + 이산화망가니즈(촉매)'},
 {e:'🪙',t:'구리 꺼내기',v:['Fe','CuSO4'],c:{},h:'철 + 황산구리 수용액'},
 {e:'⚪',t:'하얀 앙금',v:['AgNO3','NaCl'],c:{},h:'질산은 + 소금'},
 {e:'🔵',t:'파란 불꽃',v:['S','O2'],c:{spark:true},h:'황 + 산소 + ⚡점화'},
 {e:'⚡',t:'물 전기 분해',v:['H2O'],c:{elec:true},h:'물 + 🔌전기'},
 {e:'🔥',t:'테르밋',v:['Al','Fe2O3'],c:{T:1600},h:'알루미늄 + 산화철 + 아주 뜨겁게'},
 {e:'👑',t:'금 녹이기',v:['Au','HNO3','HCl'],c:{},h:'금 + 질산 + 염산 (왕수)'}];
const LAB={V:[],T:298.15,spark:false,light:false,elec:false,pres:false,B:null,res:null};
const main=$('main');let TAB='lab';
function setTab(t){TAB=t;document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));if(LAB.B){LAB.B.stop();LAB.B=null}if(PH.stop){PH.stop();PH.stop=null}if(FL.stop){FL.stop();FL.stop=null}main.scrollTop=0;({lab:renderLab,temp:renderTemp,flame:renderFlame,table:renderTable,book:renderBook})[t]()}
$('nav').onclick=e=>{const b=e.target.closest('[data-t]');if(b){SND.tap();setTab(b.dataset.t)}};
const tSlider=K=>Math.round(K2C(K));
function renderLab(){const L=LAB;
 main.innerHTML=`<div class="stage" style="margin-top:2px"><canvas id="bk" style="height:min(42vh,330px)"></canvas></div>
  <div class="vchips" id="vch"></div>
  <div class="temp"><div class="row"><span>🌡️ 온도</span><span class="tv" id="tv" style="margin-left:auto"></span></div><input type="range" id="tr" min="-200" max="3000" step="1" aria-label="온도">
   <div class="qb"><button data-q="-196">−196 °C 액체질소</button><button data-q="0">0 °C</button><button data-q="25">25 °C 실온</button><button data-q="100">100 °C</button><button data-q="500">500 °C</button><button data-q="1000">1000 °C</button><button data-q="2000">2000 °C</button></div></div>
  <div class="conds"><button class="cond" data-c="spark"><b>⚡</b>점화</button><button class="cond" data-c="light"><b>☀️</b>빛</button><button class="cond" data-c="elec"><b>🔌</b>전기</button><button class="cond" data-c="pres"><b>💨</b>고압</button></div>
  <div class="row" style="margin-top:10px"><button class="btn" id="clr" style="flex:none;background:rgba(255,255,255,.14);color:#fff">🧽 비우기</button><button class="btn go" id="go" style="flex:1">⚗️ 반응 시작!</button></div>
  <div id="res"></div>
  <div class="card"><h3 style="font-size:18px">🎯 추천 실험</h3><div class="muted">눌러서 바로 준비해 보세요. 결과는 직접 확인!</div><div class="list" id="mis">${MISSIONS.map((m,i)=>`<button data-m="${i}"><span style="font-size:24px">${m.e}</span><span style="flex:1">${m.t}<small>${esc(m.h)}</small></span>${missionDone(m)?'✅':'▶'}</button>`).join('')}</div></div>`;
 L.B=Beaker($('bk'));syncLab();
 $('tr').oninput=e=>{L.T=+e.target.value+273.15;syncCond()};
 main.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{L.T=+b.dataset.q+273.15;syncCond();SND.tap()});
 main.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{L[b.dataset.c]=!L[b.dataset.c];syncCond();SND.tap();if(b.dataset.c==='spark'&&L.spark)SND.zap()});
 $('clr').onclick=()=>{L.V=[];L.res=null;syncLab()};$('go').onclick=runReaction;
 $('mis').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=MISSIONS[+b.dataset.m];L.V=m.v.map(v=>v);L.spark=!!m.c.spark;L.light=!!m.c.light;L.elec=!!m.c.elec;L.pres=!!m.c.pres;L.T=m.c.T?m.c.T+273.15:298.15;L.res=null;syncLab();main.scrollTo({top:0,behavior:'smooth'});toast('준비 완료! ⚗️ 반응 시작을 눌러 보세요')};
 addEventListener('resize',onRs)}
const onRs=()=>{if(LAB.B)LAB.B.size()};
function missionDone(m){return R.some(r=>SV.found[r.id]&&r.r.every(([,k])=>m.v.includes(k)))}
function syncCond(){const L=LAB;$('tr').value=Math.round(K2C(L.T));$('tv').textContent=fmtC(L.T)+' ('+fmtK(L.T)+')';main.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',!!L[b.dataset.c]));
 if(L.B){L.B.T=L.T;L.B.cond={spark:L.spark,light:L.light,elec:L.elec,pres:L.pres}}renderChips()}
function renderChips(){const L=LAB;$('vch').innerHTML=L.V.map((k,i)=>`<span class="vchip">${sub(k)} <span class="muted" style="font-size:11px">${esc(spName(k))}${L.B?' · '+STKO[stateAt(k,L.T)]:''}</span><i data-x="${i}" role="button" aria-label="빼기">✕</i></span>`).join('')+(L.V.length<4?'<button class="vchip add" id="addB">+ 물질 넣기</button>':'');
 $('vch').querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{L.V.splice(+b.dataset.x,1);L.res=null;syncLab()});const a=$('addB');if(a)a.onclick=openShelf}
function syncLab(){const L=LAB;if(L.B){L.B.T=L.T;L.B.label='';L.B.setContents(L.V)}syncCond();$('res').innerHTML=''}
function addSp(k){const L=LAB;if(L.V.includes(k)){toast('이미 들어 있어요');return}if(L.V.length>=4){toast('한 번에 4가지까지 넣을 수 있어요');return}L.V.push(k);SND.add();L.res=null;if(L.B){L.B.label='';for(let i=0;i<Math.max(2,Math.min(5,Math.round(12/shape(k).length)));i++)L.B.mols.push(L.B.mol(k,null,L.B.by+10))}renderChips();$('res').innerHTML=''}
function openShelf(){sheet(`<div class="row"><h2 style="flex:1">물질 넣기</h2><button class="btn" onclick="document.getElementById('sheet').hidden=true">닫기</button></div>
 <div class="tabs2" style="margin-top:8px"><button class="on" data-s="el">원소 118개</button><button data-s="cp">화합물·용액</button></div><div id="shelfBody"></div>`);
 const body=$('shelfBody');const show=w=>{$('sheetIn').querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('on',b.dataset.s===w));
  if(w==='el'){body.innerHTML=`<div class="muted">원소는 자연 상태로 들어가요 (예: 수소 → H₂ 분자, 인 → 백린 P₄)</div><div class="ptwrap" style="background:#f2f6fa">${ptHTML()}</div>`;body.querySelector('.pt').onclick=e=>{const b=e.target.closest('[data-z]');if(!b)return;const el=E[+b.dataset.z-1];addSp(C.elKey(el.s));closeSheet()}}
  else{body.innerHTML=`<div class="list">${SHELF.map(k=>`<button data-k="${esc(k)}"><b style="font-family:Jua;font-size:20px;min-width:74px;font-weight:400">${sub(k)}</b><span style="flex:1">${esc(spName(k))}<small>${esc(SP[k].d)}</small></span></button>`).join('')}</div>`;body.querySelector('.list').onclick=e=>{const b=e.target.closest('[data-k]');if(b){addSp(b.dataset.k);closeSheet()}}}};
 $('sheetIn').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>show(b.dataset.s));show('el')}
let running=false;
function runReaction(){const L=LAB;const B=L.B;if(running||!B)return;if(!L.V.length){toast('먼저 물질을 넣어 주세요');return}
 const cd={T:L.T,spark:L.spark,light:L.light,elec:L.elec,pres:L.pres};const f=findReaction(L.V,cd);
 if(f&&f.r){animate(f.r)}
 else{SND.no();B.shake=.3;let html;
  if(f&&f.need)html=`<div class="card res"><h2>🤔 아직 반응하지 않아요</h2><p>이 물질들로 <b>${esc(f.need.name)}</b> 반응을 할 수 있어요. 이런 조건이 더 필요해요:</p><p>${f.need&&f.miss.map(m=>'<span class="tag">'+esc(m)+'</span>').join(' ')}</p></div>`;
  else{const w=whyNot(L.V);const single=L.V.length===1?L.V[0]:null;
   html=`<div class="card res"><h2>${w?'🙅 반응하지 않아요':'📭 기록된 반응이 없어요'}</h2><p>${w?esc(w):'이 앱은 실험으로 확인된 반응만 보여 줘요. 이 조합·조건에 대한 검증된 반응은 아직 이 앱에 없어서, 지어내지 않고 비워 뒀어요.'}</p>${single?`<p class="muted">대신 온도를 바꾸면 ${esc(spName(single))}의 상태 변화를 볼 수 있어요. 지금 ${fmtC(L.T)}에서는 <b>${STKO[stateAt(single,L.T)]}</b> 상태예요.</p>`:''}<p class="muted">💡 아래 🎯 추천 실험이나 📒 반응 도감의 힌트를 참고해 보세요.</p></div>`}
  $('res').innerHTML=html;$('res').scrollIntoView({behavior:'smooth',block:'nearest'})}}
function animate(r){const L=LAB,B=L.B;running=true;$('res').innerHTML='';B.label='';
 // 반응식 한 세트만큼 분자를 새로 배치 (원자 수가 적으면 2세트)
 const mult=r.r.reduce((a,[n,k])=>a+n*shape(k).length,0)<=8?2:1;
 const spect=L.V.filter(k=>!r.r.some(([,s])=>s===k));
 const keep=B.mols.filter(m=>spect.includes(m.k));B.mols=keep;
 const reac=[];for(let t=0;t<mult;t++)for(const[n,k] of r.r)for(let i=0;i<n;i++){const m=B.mol(k);reac.push(m);B.mols.push(m)}
 B.T=L.T;const atomsBefore=reac.reduce((a,m)=>a+m.atoms.length,0);
 reac.forEach(m=>m.pull=true);
 setTimeout(()=>{// 반응!
  const fx=r.fx||{};const cx=B.bx+B.bw/2,cy=B.by+B.bh*.55;
  if(fx.boom){B.shake=1;B.flash=1;B.flashCol=fx.flash||'#ffffff';SND.boom();try{navigator.vibrate(150)}catch(e){}}else if(fx.flash){B.flash=.8;B.flashCol=fx.flash;SND.zap()}else SND.fizz();
  const add=(k,v,dur)=>{if(v)B.fx.push({k,v,t:0,dur:dur||(fx.slow?6:4)})};
  add('flame',fx.flame);add('glow',fx.glow);add('sparks',fx.sparks);add('smoke',fx.smoke);add('bubbles',fx.bubbles);add('foam',fx.foam);add('steam',fx.steam);add('precip',fx.precip,3);add('drops',fx.drops,5);add('zap',fx.zap?1:0,1.6);
  // 원자 → 생성물
  const pool={};reac.forEach(m=>{const c=Math.cos(m.rot),s=Math.sin(m.rot);m.atoms.forEach(a=>{(pool[a.el]=pool[a.el]||[]).push({x:m.x+a.dx*c-a.dy*s,y:m.y+a.dx*s+a.dy*c})})});
  B.mols=B.mols.filter(m=>!reac.includes(m));const prods=[];
  for(let t=0;t<mult;t++)for(const[n,k] of r.p)for(let i=0;i<n;i++){const st=stateAt(k,L.T);const tx=rnd(B.bx+24,B.bx+B.bw-24);const ty=st==='g'?rnd(B.by+20,B.by+B.bh*.5):st==='s'?B.bot-14:rnd(B.liq+14,B.bot-16);
   const m=B.mol(k,tx,ty);m.rot=0;
   // 각 원자가 반응물 자리에서 날아오게
   m.atoms.forEach(a=>{const p=(pool[a.el]||[]).pop()||{x:cx,y:cy};a.ax=p.x-(tx+a.dx);a.ay=p.y-(ty+a.dy)});m.morph=0;prods.push(m);B.mols.push(m)}
  const t0=performance.now();(function mv(){const t=Math.min(1,(performance.now()-t0)/1300);const e=1-Math.pow(1-t,3);for(const m of prods)for(const a of m.atoms){if(a.sx==null){a.sx=a.ax;a.sy=a.ay}a.ax=a.sx*(1-e);a.ay=a.sy*(1-e)}if(t<1)requestAnimationFrame(mv);else prods.forEach(m=>m.atoms.forEach(a=>{a.ax=a.ay=0;delete a.sx;delete a.sy}))})();
  if(fx.tint)setTimeout(()=>{B.tint=fx.tint;if(B.hasLiquid())B.liqCol=fx.tint},600);if(fx.fadeTo)setTimeout(()=>B.liqCol=fx.fadeTo,900);if(fx.precip)setTimeout(()=>B.liqCol='#e8e8e8',400);if(fx.cloudy)B.liqCol='#e6e6e6';if(fx.fade)setTimeout(()=>B.tint=null,500);
  B.label=r.type.includes('가역')?'⇌ 평형':'';
  setTimeout(()=>{running=false;const atomsAfter=prods.reduce((a,m)=>a+m.atoms.length,0);showResult(r,atomsBefore,atomsAfter,mult,spect)},1500)},900)}
function showResult(r,before,after,mult,spect){const isNew=!SV.found[r.id];SV.found[r.id]=SV.found[r.id]||Date.now();persist();updScore();if(isNew){SND.ding();toast('📒 새 반응 발견! '+r.name)}
 LAB.res=r;const L=LAB;
 const prodStates=r.p.map(([,k])=>`<span class="tag">${sub(k)} ${esc(spName(k))} · ${STKO[stateAt(k,L.T)]}</span>`).join('');
 $('res').innerHTML=`<div class="card res">${isNew?'<span class="newbadge">NEW 도감 등록!</span>':''}<h2 style="margin-top:4px">${esc(r.name)}</h2>
  <div class="eq" style="margin:8px 0">${eqHTML(r)}</div>
  <div><span class="tag">${esc(r.type)}</span>${r.dH?`<span class="tag">ΔH = ${esc(r.dH)}${r.dH.includes('−')?' (발열)':' (흡열)'}</span>`:''}${r.cat?`<span class="tag">촉매: ${esc(SP[r.cat]?sub(r.cat):r.cat)}</span>`:''}</div>
  <div class="lab">👀 이렇게 보여요</div><p>${esc(r.obs)}</p>
  <div class="lab">🧪 생긴 물질 (지금 ${fmtC(L.T)})</div><div>${prodStates}</div>
  <div class="lab">⚖️ 질량 보존</div><p>원자 수: 반응 전 <b>${before}</b>개 → 반응 후 <b>${after}</b>개. 원자는 사라지지 않고 짝만 바뀌어요!</p>
  <div class="lab">💡 알고 있나요?</div><p>${esc(r.fact)}</p>
  ${spect.length?`<p class="muted">${spect.map(k=>sub(k)).join(', ')}은(는) 이번 반응에 참여하지 않았어요.</p>`:''}
  ${r.warn?`<div class="warnbar">⚠️ ${esc(r.warn)} — 실제로 따라 하지 마세요. 화면 속에서만 안전하게!</div>`:''}
  ${r.dH?'<p class="muted" style="margin-top:8px">ΔH: 25 °C 표준 생성 엔탈피로 계산한 반응식 그대로의 반응열</p>':''}</div>`;
 $('res').scrollIntoView({behavior:'smooth',block:'nearest'})}

// ---------- 주기율표
const CATCOL={'알칼리 금속':'#ff9a8a','알칼리 토금속':'#ffcf8a','전이 금속':'#ffe08a','전이후 금속':'#b8e0c8','준금속':'#a8e0d8','비금속':'#a8d8ff','비활성 기체':'#d4c4ff','란타넘족':'#ffc4e4','악티늄족':'#f4b8d0','성질 미확인':'#d8dde4'};
function ptHTML(hl){return`<div class="pt">${E.map(e=>`<button class="el" data-z="${e.z}" style="grid-column:${e.x};grid-row:${e.y};background:${CATCOL[e.c]};${hl===e.z?'outline:3px solid #ff6b5a':''}" aria-label="${e.ko}"><span>${e.z}</span><b>${e.s}</b><span>${e.ko}</span></button>`).join('')}</div>`}
function renderTable(){main.innerHTML=`<div class="card" style="padding:10px"><h3 style="font-size:19px">🔬 주기율표 — 원소 118개</h3><div class="muted">원소를 누르면 자세히 볼 수 있어요. 옆으로 밀어서 보세요 →</div>
  <div class="legend">${Object.entries(CATCOL).map(([k,c])=>`<span style="background:${c}">${k}</span>`).join('')}</div></div><div class="ptwrap">${ptHTML()}</div>
  <p class="muted" style="color:#cfe0f0;padding:0 4px">자료: 위키백과 기반 원소 자료(Periodic-Table-JSON), 한국어 이름은 대한화학회 표기. 녹는점·끓는점은 1기압 기준.</p>`;
 main.querySelector('.pt').onclick=e=>{const b=e.target.closest('[data-z]');if(b)elSheet(+b.dataset.z)}}
function elSheet(z){const e=E[z-1];const dU=e.ph==='g'?'g/L':'g/cm³';
 const mpbp=e.fl==='pred'?'<b>녹는점·끓는점</b><span>실험으로 측정된 값이 없어요</span>':`<b>녹는점</b><span>${e.mp!=null?fmtK(e.mp)+' ('+fmtC(e.mp)+')':'—'}${e.fl==='est'?' · 추정값':''}${e.z===2?' (높은 압력에서만)':''}</span><b>끓는점</b><span>${e.bp!=null?fmtK(e.bp)+' ('+fmtC(e.bp)+')':'—'}${e.fl==='est'?' · 추정값':''}</span>`;
 sheet(`<div class="row"><div class="el" style="width:74px;height:84px;background:${CATCOL[e.c]};font-size:12px"><span>${e.z}</span><b style="font-size:32px">${e.s}</b><span style="font-size:11px">${e.m.toFixed(3)}</span></div><div style="flex:1"><h2 style="font-size:28px">${e.ko}</h2><div class="muted">${e.en}${e.old?' · 예전 이름: '+e.old:''}</div><span class="tag">${e.c}</span></div></div>
  <div class="kv"><b>원자 번호</b><span>${e.z}</span><b>원자량</b><span>${e.m}</span><b>실온 상태</b><span>${e.ph==='?'?'알 수 없음':STKO[e.ph]}</span>${mpbp}
  <b>밀도</b><span>${e.d!=null?e.d+' '+dU:'—'}</span><b>전기음성도</b><span>${e.eneg!=null?e.eneg:'—'}</span><b>전자 배치</b><span>${esc(e.cfg)}</span><b>발견</b><span>${esc(e.by||'—')}</span></div>
  ${e.note?`<div class="warnbar">ℹ️ ${esc(e.note)}</div>`:''}${e.fl==='pred'?'<div class="warnbar">ℹ️ 원자를 아주 조금, 아주 잠깐만 만들 수 있는 원소라 성질 대부분이 아직 실험으로 확인되지 않았어요.</div>':''}
  <div class="row" style="margin-top:12px"><button class="btn" id="toT" style="flex:1">🌡️ 온도 실험</button><button class="btn go" id="toL" style="flex:1;font-size:16px;min-height:46px">🧪 실험대에 넣기</button></div>`);
 $('toT').onclick=()=>{closeSheet();PH.k=C.elKey(e.s);PH.z=e.z;setTab('temp')};$('toL').onclick=()=>{closeSheet();setTab('lab');addSp(C.elKey(e.s))}}

// ---------- 온도 실험 (상태 변화)
const PH={z:1,k:null,T:298.15,stop:null};
const PHEXTRA=['H2O','CO2','NaCl','NH3','CH4','C2H5OH'];
const tToS=T=>Math.round(Math.log(Math.max(1,T))/Math.log(6000)*1000);const sToT=v=>Math.pow(6000,v/1000);
function renderTemp(){if(!PH.k)PH.k='H2O';const k=PH.k;const s=SP[k];const el=s.el?BYS[s.el]:null;
 main.innerHTML=`<div class="stage" style="margin-top:2px"><canvas id="pc" style="height:min(38vh,300px)"></canvas></div>
  <div class="card" style="padding:10px"><div class="row"><div style="flex:1"><h3 style="font-size:22px">${sub(k)} ${esc(spName(k))}</h3><div class="muted" id="phInfo"></div></div><button class="btn" id="pick">바꾸기</button></div>
   <div id="phState" style="font-family:Jua;font-size:28px;margin-top:4px"></div></div>
  <div class="temp"><div class="row"><span>🌡️ 온도</span><span class="tv" id="pv" style="margin-left:auto"></span></div><input type="range" id="pr" min="0" max="1000" aria-label="온도">
   <div class="qb"><button data-t="1">1 K (절대영도 근처)</button><button data-t="77">−196 °C</button><button data-t="273.15">0 °C</button><button data-t="298.15">25 °C</button><button data-t="373.15">100 °C</button><button data-t="1273">1000 °C</button><button data-t="5800">태양 표면 약 5500 °C</button>${s.mp?`<button data-t="${s.mp}">녹는점</button>`:''}${s.bp&&s.bp!==s.mp?`<button data-t="${s.bp}">끓는점</button>`:''}</div></div>
  <div class="card" id="phNote"></div>`;
 const cv=$('pc');const x=cv.getContext('2d');let W=0,H=0,dpr=1;const rs=()=>{const r=cv.getBoundingClientRect();dpr=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr};rs();
 const pred=el&&el.fl==='pred';const atoms=shape(k);const N=atoms.length>3?14:atoms.length>1?20:36;const cols=Math.ceil(Math.sqrt(N*1.6));
 const P=[];for(let i=0;i<N;i++)P.push({i,x:W/2,y:H/2,vx:rnd(-1,1),vy:rnd(-1,1),rot:rnd(0,6)});
 const mass=Object.entries(parse(k)).reduce((a,[e,n])=>a+(BYS[e]?BYS[e].m:12)*n,0);let lastSt='';
 function upd(){const T=PH.T;$('pr').value=tToS(T);$('pv').textContent=fmtC(T)+' ('+fmtK(T)+')';const st=pred?'?':stateAt(k,T);
  $('phState').textContent=pred?'❓ 알 수 없음':{s:'🧊 고체',l:'💧 액체',g:'💨 기체',aq:'💧 수용액',boil:'♨️ 끓는 중'}[st];
  if(lastSt&&st!==lastSt&&!pred){const msg={'s>l':'녹았어요! (융해)','l>g':'끓어서 기체가 됐어요! (기화)','s>g':'고체에서 바로 기체로! (승화)','g>l':'액체로 돌아왔어요 (액화)','l>s':'얼었어요! (응고)','g>s':'기체에서 바로 고체로! (승화)'}[lastSt+'>'+st];if(msg){toast(msg);SND.add()}}lastSt=st}
 function info(){const mp=s.mp,bp=s.bp;let t=pred?'측정된 녹는점·끓는점이 없어요':(mp!=null?'녹는점 '+fmtC(mp):'')+(bp!=null&&bp!==mp?' · 끓는점 '+fmtC(bp):'');if(s.sub||s.el==='C'||s.el==='As')t='1기압에서 '+fmtC(s.mp||(s.el==='C'?3915:887))+'에 승화';if(s.el==='He')t='끓는점 '+fmtC(4.222)+' · 1기압에서는 얼지 않음';$('phInfo').textContent=t;
  const notes=[];if(el&&el.note)notes.push(el.note);if(s.d)notes.push(s.d);if(el&&el.fl==='est')notes.push('이 원소는 방사능이 강하고 아주 조금만 만들 수 있어서, 녹는점·끓는점은 정확히 재지 못한 추정값이에요.');if(pred)notes.push('원자 번호 100번 이후 원소는 원자 몇 개를 아주 잠깐 만들 수 있을 뿐이라 녹는점·끓는점을 잰 적이 없어요. 그래서 상태 변화를 지어내지 않았어요.');
  notes.push('모든 값은 1기압 기준이에요. 압력이 바뀌면 녹는점·끓는점도 바뀌어요.');$('phNote').innerHTML='<h3 style="font-size:17px">📖 알아 두기</h3>'+notes.map(n=>'<p style="margin:6px 0">'+esc(n)+'</p>').join('')}
 $('pr').oninput=e=>{PH.T=sToT(+e.target.value);upd()};main.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{PH.T=+b.dataset.t;upd();SND.tap()});
 $('pick').onclick=()=>{sheet(`<div class="row"><h2 style="flex:1">무엇을 실험할까요?</h2><button class="btn" id="cx">닫기</button></div><div class="list">${PHEXTRA.map(q=>`<button data-k="${q}"><b style="font-family:Jua;font-size:20px;min-width:70px;font-weight:400">${sub(q)}</b>${esc(spName(q))}</button>`).join('')}</div><h3 style="font-size:17px;margin-top:12px">원소 118개</h3><div class="ptwrap" style="background:#f2f6fa">${ptHTML(el?el.z:0)}</div>`);
  $('cx').onclick=closeSheet;$('sheetIn').querySelector('.list').onclick=e=>{const b=e.target.closest('[data-k]');if(b){PH.k=b.dataset.k;closeSheet();renderTemp()}};$('sheetIn').querySelector('.pt').onclick=e=>{const b=e.target.closest('[data-z]');if(b){PH.k=C.elKey(E[+b.dataset.z-1].s);closeSheet();renderTemp()}}};
 upd();info();lastSt=pred?'?':stateAt(k,PH.T);
 let raf;const box={l:18,t:16};
 function frame(){raf=requestAnimationFrame(frame);const T=PH.T;const st=pred?'?':stateAt(k,T);const bw=W-36,bh=H-32;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
  // 상자
  x.fillStyle=T<200?'rgba(150,200,255,.12)':T>1200?'rgba(255,140,60,'+Math.min(.25,(T-1200)/8000)+')':'rgba(255,255,255,.04)';x.fillRect(box.l,box.t,bw,bh);x.strokeStyle='rgba(220,240,255,.7)';x.lineWidth=2;x.strokeRect(box.l,box.t,bw,bh);
  const sp=Math.min(9,Math.sqrt(T/mass)*1.6+0.05);const cell=Math.min(30,bw/(cols+1));
  P.forEach((p,i)=>{if(st==='s'||st==='?'){const cx=box.l+bw/2-(cols-1)*cell/2+(i%cols)*cell,cy=box.t+bh-cell/2-6-Math.floor(i/cols)*cell;const amp=st==='?'?0.3:Math.min(cell*.25,0.5+(T/(s.mp||T+1))*cell*.22);p.x+=(cx-p.x)*.2+rnd(-amp,amp);p.y+=(cy-p.y)*.2+rnd(-amp,amp);p.vx=rnd(-1,1);p.vy=rnd(-1,1)}
   else if(st==='l'||st==='aq'||st==='boil'){p.vx+=rnd(-.4,.4);p.vy+=rnd(-.4,.4)+.15;const s2=Math.hypot(p.vx,p.vy);const m=Math.min(3,sp*.6+.4);if(s2>m){p.vx*=m/s2;p.vy*=m/s2}p.x+=p.vx;p.y+=p.vy;const top=box.t+bh-Math.ceil(N/cols)*cell*1.25-10;if(p.y<top){p.y=top;p.vy=Math.abs(p.vy)}}
   else{const s2=Math.hypot(p.vx,p.vy)||1;p.vx=p.vx/s2*sp;p.vy=p.vy/s2*sp;p.x+=p.vx;p.y+=p.vy}
   if(p.x<box.l+10){p.x=box.l+10;p.vx=Math.abs(p.vx)}if(p.x>box.l+bw-10){p.x=box.l+bw-10;p.vx=-Math.abs(p.vx)}if(p.y<box.t+10){p.y=box.t+10;p.vy=Math.abs(p.vy)}if(p.y>box.t+bh-10){p.y=box.t+bh-10;p.vy=-Math.abs(p.vy)}
   if(st!=='s')p.rot+=0.03*sp;
   x.save();x.translate(p.x,p.y);x.rotate(p.rot);for(const a of atoms){const r=ER(a.el);x.fillStyle=pred?'#9aa4b2':ECOL(a.el);x.beginPath();x.arc(a.dx,a.dy,r,0,7);x.fill();x.strokeStyle='rgba(0,0,0,.3)';x.stroke()}x.restore();if(pred){x.fillStyle='#fff';x.font='bold 10px sans-serif';x.textAlign='center';x.fillText('?',p.x,p.y+3)}});
  if(st==='l'||st==='boil'||st==='aq'){x.fillStyle='rgba(120,190,255,.12)';const top=box.t+bh-Math.ceil(N/cols)*cell*1.25-14;x.fillRect(box.l,top,bw,box.t+bh-top)}}
 raf=requestAnimationFrame(frame);addEventListener('resize',rs);PH.stop=()=>{cancelAnimationFrame(raf);removeEventListener('resize',rs)}}

// ---------- 불꽃 반응
const FLAMES=[
 {s:'Li',c:'#e0103a',n:'진홍색',f:'리튬 이온 배터리의 리튬도 같은 색을 내요. 빨간 빛(약 671 nm)이 가장 밝아요.'},
 {s:'Na',c:'#ffc400',n:'노란색',f:'약 589 nm의 노란빛을 내요. 도로의 노란 나트륨등이 이 빛이에요. 아주 조금만 섞여도 다른 색을 덮을 만큼 강해요.'},
 {s:'K',c:'#c08aff',n:'연보라색',f:'소듐의 노란빛에 쉽게 가려져서, 파란 코발트 유리를 통해 보면 잘 보여요.'},
 {s:'Rb',c:'#d0306a',n:'붉은 보라색',f:'루비듐(Rubidium)이라는 이름은 "짙은 빨강"이라는 라틴어에서 왔어요.'},
 {s:'Cs',c:'#6a6aff',n:'청자색',f:'세슘(Caesium)이라는 이름은 "하늘색"이라는 라틴어에서 왔어요. 분광기로 파란 선을 보고 발견했어요.'},
 {s:'Ca',c:'#ff5a1a',n:'주황빛 빨간색',f:'벽돌색이라고도 해요.'},
 {s:'Sr',c:'#ff1030',n:'진한 빨간색',f:'빨간 불꽃놀이와 도로의 비상용 불꽃(신호탄)에 써요.'},
 {s:'Ba',c:'#a8e040',n:'황록색',f:'초록색 불꽃놀이에 써요.'},
 {s:'Cu',c:'#20d0a0',n:'청록색',f:'구리 화합물을 불에 넣으면 초록빛 파란 불꽃이 나요.'},
 {s:'B',c:'#40e060',n:'밝은 초록색',f:'붕산을 알코올과 함께 태우면 초록 불꽃이 나요.'}];
const FL={i:1,stop:null};
function renderFlame(){const F=FLAMES[FL.i];const el=BYS[F.s];
 main.innerHTML=`<div class="stage" style="margin-top:2px"><canvas id="fc" style="height:min(40vh,320px)"></canvas></div>
  <div class="flame-btns">${FLAMES.map((f,i)=>`<button data-i="${i}" class="${i===FL.i?'on':''}"><b>${f.s}</b>${BYS[f.s].ko}</button>`).join('')}</div>
  <div class="card"><h3 style="font-size:22px">${el.ko}(${F.s}) — <span style="color:${F.c};text-shadow:0 0 1px #000">${F.n}</span></h3><p style="margin:6px 0">${esc(F.f)}</p>
   <div class="lab" style="font-weight:800;font-size:13px;opacity:.6;margin-top:8px">🔬 왜 색이 날까요?</div><p style="margin:6px 0">불꽃의 열을 받은 원자 속 전자가 높은 에너지 상태로 올라갔다가 내려오면서, 원소마다 정해진 색(파장)의 빛을 내요. 그래서 불꽃 색으로 어떤 금속이 들어 있는지 알 수 있어요.</p>
   <p class="muted">실제 실험에서는 보통 금속 대신 그 금속의 염화물 같은 화합물을 백금선이나 나무 막대에 묻혀 불꽃에 넣어요.</p></div>`;
 main.querySelector('.flame-btns').onclick=e=>{const b=e.target.closest('[data-i]');if(b){FL.i=+b.dataset.i;SND.fizz();if(FL.stop)FL.stop();renderFlame()}};
 const cv=$('fc'),x=cv.getContext('2d');let W,H,dpr;const rs=()=>{const r=cv.getBoundingClientRect();dpr=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr};rs();
 let raf,t0=performance.now();const parts=[];
 (function fr(){raf=requestAnimationFrame(fr);const t=(performance.now()-t0)/1000;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);const cx=W/2,by=H-40;
  x.fillStyle='#55606e';x.fillRect(cx-16,by,32,40);x.fillStyle='#3b434e';x.fillRect(cx-26,H-10,52,10);
  const mix=Math.min(1,t/0.6);for(let i=0;i<40;i++)if(Math.random()<.8)parts.push({x:cx+rnd(-12,12),y:by,vx:rnd(-.4,.4),vy:-rnd(2,4.5),life:rnd(30,55),m:Math.random()<mix});
  for(const p of parts){p.x+=p.vx+(cx-p.x)*.03;p.y+=p.vy;p.life--}
  for(let i=parts.length-1;i>=0;i--)if(parts[i].life<=0)parts.splice(i,1);
  x.globalCompositeOperation='lighter';for(const p of parts){const a=Math.min(1,p.life/40)*.18;x.fillStyle=p.m?F.c:'#3a7aff';x.globalAlpha=a;x.beginPath();x.arc(p.x,p.y,10+(1-p.life/55)*10,0,7);x.fill()}x.globalAlpha=1;x.globalCompositeOperation='source-over';
  x.strokeStyle='#ddd';x.lineWidth=2;x.beginPath();x.moveTo(cx+80,by-140);x.lineTo(cx+8,by-70);x.stroke();x.fillStyle='#eee';x.beginPath();x.arc(cx+8,by-70,4,0,7);x.fill()})();
 addEventListener('resize',rs);FL.stop=()=>{cancelAnimationFrame(raf);removeEventListener('resize',rs)}}

// ---------- 반응 도감
function renderBook(){const n=Object.keys(SV.found).length;const groups={};R.forEach(r=>{const g=r.type.split(' ')[0];(groups[g]=groups[g]||[]).push(r)});
 main.innerHTML=`<div class="card"><h3 style="font-size:21px">📒 반응 도감</h3><div class="muted">실험대에서 반응을 일으키면 여기에 기록돼요.</div><div class="row" style="margin-top:8px"><div class="progress" style="flex:1"><i style="width:${n/R.length*100}%"></i></div><b>${n} / ${R.length}</b></div>
  <div class="muted" style="margin-top:6px">${n>=R.length?'🏆 모든 반응을 발견했어요! 진짜 화학자예요!':n>=50?'🥇 대단해요! 숙련된 화학자':n>=20?'🥈 멋져요! 꼬마 화학자':n>=5?'🥉 좋아요! 화학 탐험가':'첫 반응을 찾아보세요!'}</div></div>
  ${Object.entries(groups).map(([g,list])=>`<div class="card"><h3 style="font-size:18px">${esc(g)} <span class="muted">${list.filter(r=>SV.found[r.id]).length}/${list.length}</span></h3><div class="list">${list.map(r=>SV.found[r.id]?`<button data-r="${r.id}"><span style="flex:1">${esc(r.name)}<small>${eqHTML(r)}</small></span>✅</button>`:`<button data-h="${r.id}"><span style="flex:1">??? <small>힌트: ${r.r.map(([,k])=>'<b>'+esc(hintOf(k))+'</b>').join(' + ')}</small></span>🔒</button>`).join('')}</div></div>`).join('')}
  <p class="muted" style="color:#cfe0f0;padding:0 4px">모든 반응은 교과서와 백과사전에 실린, 실제로 확인된 반응이에요. ΔH는 25 °C 표준 생성 엔탈피로 계산했어요.</p>`;
 main.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const r=R.find(q=>q.id===b.dataset.r);sheet(`<h2>${esc(r.name)}</h2><div class="eq" style="margin:8px 0">${eqHTML(r)}</div><span class="tag">${esc(r.type)}</span>${r.dH?`<span class="tag">ΔH = ${esc(r.dH)}</span>`:''}<p>${esc(r.obs)}</p><p class="muted">💡 ${esc(r.fact)}</p><button class="btn go" id="redo" style="width:100%">🧪 다시 실험하기</button>`);$('redo').onclick=()=>{closeSheet();redo(r)}})}
function hintOf(k){const s=SP[k];if(s&&s.el){const e=BYS[s.el];return e.c}return'화합물'}
function redo(r){LAB.V=r.r.map(([,k])=>k);if(r.cat&&SP[r.cat])LAB.V.push(r.cat);if(r.need&&r.need.water&&!LAB.V.includes('H2O'))LAB.V.push('H2O');const n=r.need||{};LAB.spark=!!(n.ignite||n.lightOrIgnite);LAB.light=!!(n.light||n.lightOrHeat);LAB.elec=!!(n.elec||n.elecOrHeat);LAB.pres=!!n.pres;LAB.T=n.heat?Math.min(n.max||1e9,n.heat+30):298.15;setTab('lab')}

// ---------- 시작
setTab('lab');
if(!SV.seenHelp){SV.seenHelp=true;persist();setTimeout(()=>sheet(`<h2>🧪 내가바로 화학자!에 온 걸 환영해요</h2><ol style="line-height:1.8;padding-left:20px"><li><b>+ 물질 넣기</b>로 원소나 화합물을 비커에 넣어요</li><li>🌡️ 온도와 ⚡점화·☀️빛·🔌전기·💨고압 조건을 골라요</li><li><b>⚗️ 반응 시작!</b> 원자들이 짝을 바꾸는 모습을 봐요</li></ol><p class="muted">이 앱은 실제로 확인된 반응만 보여 줘요. 모르는 조합은 지어내지 않고 "기록된 반응이 없어요"라고 알려 줘요.</p><button class="btn go" style="width:100%" id="hOk">실험 시작!</button>`)||($('hOk').onclick=closeSheet),400)}
window.__CL={LAB,findReaction,R,SP,stateAt,setTab,addSp,redo,PH,get running(){return running}};
})();
