/* 가족 파티 — 미니게임 6종. 점수는 모두 "작을수록 좋음" */
(()=>{'use strict';
const MG=window.FP.MG;
function waitBox(ctx,txt){return`<div class="card center col" style="margin-top:10px"><div style="font-size:46px;line-height:1">⏳</div><b style="font-size:20px">${txt}</b><div class="muted">다른 가족을 기다리는 중…</div></div>`}
function hd(ctx,title){return`<div class="mghd"><h2>${title}</h2><span class="timer" id="mgT">--</span></div>`}
function timerLoop(ctx,onEnd){let iv=setInterval(()=>{const el=document.getElementById('mgT');const left=Math.max(0,Math.ceil((ctx.end-ctx.now())/1000));if(el)el.textContent='⏱ '+left;if(ctx.now()>ctx.end){clearInterval(iv);onEnd&&onEnd()}},200);return()=>clearInterval(iv)}

// 1) 카트 레이스
const L=6000;
MG.race={name:'카트 레이스',e:'🏎️',dur:45,how:'◀ ▶ 버튼으로 차선을 바꿔요. 🍌 바나나는 피하고 ⚡ 번개를 먹으면 슝! 먼저 결승선에 들어오면 1등',
 fmt:s=>s>=100000?'완주 못 함':(s/1000).toFixed(2)+'초',bot:(k,r)=>Math.round(L/(205+k*85)*1000+r()*800),botLive:(k,el)=>({d:Math.min(L,el*(205+k*85)),lane:Math.floor(el*0.6+k*7)%3}),
 run(ctx){const r=ctx.rng();const obs=[];for(let d=350;d<L-150;d+=95+r()*110){obs.push({d,lane:Math.floor(r()*3),k:r()<0.72?'b':'z',hit:false});if(r()<0.25)obs.push({d:d+10,lane:Math.floor(r()*3),k:'b',hit:false})}
  ctx.root.innerHTML=`<div class="mgwrap">${hd(ctx,'🏎️ 카트 레이스')}<canvas id="cv"></canvas><div class="row" style="flex:none"><button class="btn y" id="lB" style="min-height:76px;font-size:34px">◀</button><button class="btn y" id="rB" style="min-height:76px;font-size:34px">▶</button></div></div>`;
  const cv=document.getElementById('cv'),x=cv.getContext('2d');let W=0,Hh=0,dpr=1;const rs=()=>{const b=cv.getBoundingClientRect();dpr=Math.min(2,devicePixelRatio||1);W=b.width;Hh=b.height;cv.width=W*dpr;cv.height=Hh*dpr};rs();
  const S={d:0,lane:1,lx:1,v:0,slow:0,boost:0,spin:0,done:false,last:performance.now(),sent:0};
  const mv=dir=>{if(S.done)return;S.lane=Math.max(0,Math.min(2,S.lane+dir));ctx.sound.tap()};
  document.getElementById('lB').onpointerdown=e=>{e.preventDefault();mv(-1)};document.getElementById('rB').onpointerdown=e=>{e.preventDefault();mv(1)};
  cv.onpointerdown=e=>{const b=cv.getBoundingClientRect();mv(e.clientX<b.left+b.width/2?-1:1)};
  const key=e=>{if(e.key==='ArrowLeft')mv(-1);if(e.key==='ArrowRight')mv(1)};addEventListener('keydown',key);
  const finish=sc=>{if(S.done)return;S.done=true;ctx.done(sc)};
  const stopT=timerLoop(ctx,()=>finish(100000+Math.round(L-S.d)));let raf;
  function loop(t){raf=requestAnimationFrame(loop);const dt=Math.min(0.05,(t-S.last)/1000);S.last=t;const now=ctx.now();
   if(!S.done){const tv=now<S.slow?80:now<S.boost?430:265;S.v+=(tv-S.v)*Math.min(1,dt*3);S.d+=S.v*dt;S.lx+=(S.lane-S.lx)*Math.min(1,dt*12);
    for(const o of obs){if(o.hit||Math.abs(o.d-S.d)>16||o.lane!==S.lane)continue;o.hit=true;if(o.k==='b'){S.slow=now+900;S.spin=now+900;ctx.sound.bad();try{navigator.vibrate(80)}catch(e){}}else{S.boost=now+1300;ctx.sound.coin()}}
    if(S.d>=L){S.d=L;finish(Math.round(now-ctx.t0))}
    if(now-S.sent>250){S.sent=now;ctx.live({d:Math.round(S.d),lane:S.lane})}}
   // 그리기
   x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle='#4caf50';x.fillRect(0,0,W,Hh);const rw=Math.min(W*0.86,320),rx=(W-rw)/2,lw=rw/3,py=Hh*0.78,sc=1.6;
   x.fillStyle='#3b3b48';x.fillRect(rx,0,rw,Hh);x.fillStyle='#fff';for(let i=0;i<2;i++){for(let y=-((S.d*sc)%40);y<Hh;y+=40)x.fillRect(rx+lw*(i+1)-2,y,4,20)}
   x.fillStyle='#ff5a5f';for(let y=-((S.d*sc)%30);y<Hh;y+=30){x.fillRect(rx-8,y,8,15);x.fillRect(rx+rw,y+15,8,15)}x.fillStyle='#fff';for(let y=-((S.d*sc)%30)+15;y<Hh;y+=30){x.fillRect(rx-8,y,8,15);x.fillRect(rx+rw,y-15,8,15)}
   const fy=py-(L-S.d)*sc;if(fy>-30){for(let i=0;i<12;i++){x.fillStyle=i%2?'#fff':'#111';x.fillRect(rx+i*rw/12,fy-10,rw/12,10);x.fillStyle=i%2?'#111':'#fff';x.fillRect(rx+i*rw/12,fy,rw/12,10)}}
   x.textAlign='center';x.textBaseline='middle';x.font='28px sans-serif';
   for(const o of obs){if(o.hit&&o.k==='z')continue;const y=py-(o.d-S.d)*sc;if(y<-30||y>Hh+30)continue;x.globalAlpha=o.hit?.35:1;x.fillText(o.k==='b'?'🍌':'⚡',rx+lw*(o.lane+.5),y);x.globalAlpha=1}
   // 다른 가족
   x.font='26px sans-serif';for(const p of ctx.P()){if(p.id===ctx.me)continue;const l=ctx.liveOf(p.id);if(!l)continue;const y=py-(l.d-S.d)*sc;if(y<-40||y>Hh+40)continue;x.globalAlpha=.75;kart(x,rx+lw*(l.lane+.5),y,p.col,p.e,0);x.globalAlpha=1}
   const me=ctx.P().find(p=>p.id===ctx.me)||{col:'#ffd23f',e:'🙂'};kart(x,rx+lw*(S.lx+.5),py,me.col,me.e,now<S.spin?(S.spin-now)/60:0);
   if(now<S.boost){x.fillStyle='rgba(255,210,63,.7)';x.beginPath();x.moveTo(rx+lw*(S.lx+.5)-10,py+26);x.lineTo(rx+lw*(S.lx+.5),py+48+Math.random()*10);x.lineTo(rx+lw*(S.lx+.5)+10,py+26);x.fill()}
   // 진행 막대
   x.fillStyle='rgba(0,0,0,.45)';x.fillRect(10,10,W-20,22);x.fillStyle='#fff';x.font='bold 12px sans-serif';x.fillText('🏁',W-20,21);
   const dot=(d,p)=>{const px=14+(W-50)*(Math.min(L,d)/L);x.font='16px sans-serif';x.fillText(p.e,px,21)};for(const p of ctx.P()){if(p.id===ctx.me)continue;const l=ctx.liveOf(p.id);if(l)dot(l.d,p)}dot(S.d,me);
   if(S.done){x.fillStyle='rgba(0,0,0,.55)';x.fillRect(0,Hh/2-34,W,68);x.fillStyle='#ffd23f';x.font='28px Jua, sans-serif';x.fillText(S.d>=L?'🏁 골인! '+((ctx.now()-ctx.t0)/1000).toFixed(1)+'초':'⏰ 시간 끝!',W/2,Hh/2-6);x.fillStyle='#fff';x.font='14px sans-serif';x.fillText('다른 가족을 기다리는 중…',W/2,Hh/2+20)}}
  raf=requestAnimationFrame(loop);const onR=()=>rs();addEventListener('resize',onR);
  return{stop(){cancelAnimationFrame(raf);stopT();removeEventListener('keydown',key);removeEventListener('resize',onR)}}}};
function kart(x,cx,cy,col,e,spin){x.save();x.translate(cx,cy);if(spin)x.rotate(spin);x.fillStyle='#111';x.fillRect(-17,-16,7,11);x.fillRect(10,-16,7,11);x.fillRect(-17,8,7,11);x.fillRect(10,8,7,11);
 x.fillStyle=col;x.beginPath();x.moveTo(-12,-22);x.lineTo(12,-22);x.lineTo(15,20);x.lineTo(-15,20);x.closePath();x.fill();x.fillStyle='rgba(255,255,255,.35)';x.fillRect(-9,-18,18,5);x.font='20px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(e,0,2);x.restore()}

// 2) 줄다리기 (팀전)
MG.tug={name:'줄다리기',e:'🪢',dur:15,team:true,lead:22,how:'우리 팀이랑 힘을 합쳐 <b>당겨!</b> 버튼을 마구마구 눌러요. 줄을 우리 쪽으로 끌어오면 승리!',
 fmt:()=>'',botLive:(k,el)=>({n:el*(4.8+k*3.6)}),bot:()=>0,
 run(ctx){const my=ctx.team(ctx.me);let n=0,sent=0;const col=my==='A'?'#ff5a5f':'#3fa9f5';
  ctx.root.innerHTML=`<div class="mgwrap">${hd(ctx,'🪢 줄다리기')}<div class="center" style="color:#fff;font-weight:800">나는 ${my==='A'?'🔴 빨강':'🔵 파랑'} 팀 · ${my==='A'?'왼쪽':'오른쪽'}으로 당겨요!</div>
   <div class="rope" id="rope"><div style="position:absolute;left:6px;top:8px;font-size:13px;font-weight:800">🔴 빨강</div><div style="position:absolute;right:6px;top:8px;font-size:13px;font-weight:800">파랑 🔵</div>
    <div style="position:absolute;left:0;right:0;top:58px;height:8px;background:#b5793f;border-radius:4px"></div><div id="knot" style="position:absolute;top:44px;left:50%;width:36px;height:36px;margin-left:-18px;border-radius:50%;background:#ffd23f;border:4px solid #1d1b3a;font-size:16px;display:flex;align-items:center;justify-content:center">🎀</div>
    <div style="position:absolute;left:25%;top:30px;bottom:30px;border-left:3px dashed #ff5a5f"></div><div style="position:absolute;left:75%;top:30px;bottom:30px;border-left:3px dashed #3fa9f5"></div></div>
   <div class="card center" style="padding:8px;font-weight:800" id="tugInfo">누른 횟수 0</div>
   <button class="mash" id="mash" style="background:${col};color:#fff;box-shadow:0 8px 0 rgba(0,0,0,.25)">당겨! 💪</button></div>`;
  const tap=e=>{e.preventDefault();if(ctx.now()>ctx.end)return;n++;ctx.sound.tap();if(ctx.now()-sent>180){sent=ctx.now();ctx.live({n})}};
  document.getElementById('mash').addEventListener('pointerdown',tap);
  const stopT=timerLoop(ctx);let raf;const lead=MG.tug.lead;
  (function loop(){raf=requestAnimationFrame(loop);const s=ctx.tug();const off=Math.max(-1,Math.min(1,(s.b-s.a)/lead));const k=document.getElementById('knot');if(k)k.style.left=(50+off*25)+'%';const i=document.getElementById('tugInfo');if(i)i.textContent='누른 횟수 '+n+' · '+(Math.abs(s.a-s.b)<1?'팽팽해요!':(s.a>s.b?'🔴 빨강':'🔵 파랑')+' 팀이 이기는 중')})();
  const iv=setInterval(()=>ctx.live({n}),400);
  return{stop(){cancelAnimationFrame(raf);stopT();clearInterval(iv)}}}};

// 3) 반응속도
MG.react={name:'반응속도',e:'🚦',dur:30,how:'화면이 <b>초록색</b>으로 바뀌는 순간 터치! 빨간색일 때 누르면 벌칙 1초. 3번의 시간을 합쳐서 제일 빠른 사람이 1등',
 fmt:s=>'합계 '+(s/1000).toFixed(3)+'초',bot:(k,r)=>Math.round([0,1,2].reduce(a=>a+230+(1-k)*230+r()*70,0)),
 run(ctx){const r=ctx.rng();const waits=[0,1,2].map(()=>1500+r()*2600);let round=0,total=0,state='wait',greenAt=0,tm=null,results=[];
  ctx.root.innerHTML=`<div class="mgwrap">${hd(ctx,'🚦 반응속도')}<button id="pad" style="flex:1;border-radius:28px;font-family:Jua;font-size:34px;color:#fff;box-shadow:0 8px 0 rgba(0,0,0,.25)"></button><div class="card center" id="rs" style="padding:8px;font-weight:800"></div></div>`;
  const pad=document.getElementById('pad'),rs=document.getElementById('rs');
  const show=()=>{rs.textContent=results.length?results.map((v,i)=>(i+1)+'번: '+(v>=1000?'벌칙':v+'ms')).join(' · '):'3번 해요'};
  function next(){if(round>=3){state='end';pad.style.background='#6c4cf0';pad.innerHTML='끝! 합계<br>'+(total/1000).toFixed(3)+'초';ctx.done(total);return}
   state='wait';pad.style.background='#ff5a5f';pad.innerHTML=(round+1)+'번째<br>기다려요…';tm=setTimeout(()=>{state='go';greenAt=performance.now();pad.style.background='#20a862';pad.innerHTML='지금! 👆';ctx.sound.go();tm=setTimeout(()=>{if(state==='go')rec(2000)},2000)},waits[round])}
  function rec(v){clearTimeout(tm);results.push(v);total+=v;round++;show();state='gap';pad.style.background='#6c4cf0';pad.innerHTML=v>=1000?(v===2000?'너무 늦었어요 😴':'너무 빨랐어요! 벌칙'):v+'ms ⚡';tm=setTimeout(next,1300)}
  pad.addEventListener('pointerdown',e=>{e.preventDefault();if(state==='wait'){ctx.sound.bad();rec(1000)}else if(state==='go')rec(Math.round(performance.now()-greenAt))});
  show();next();const stopT=timerLoop(ctx,()=>{if(state!=='end'){state='end';ctx.done(total+(3-round)*2000)}});
  return{stop(){clearTimeout(tm);stopT()}}}};

// 4) 그림 찾기
const POOL=['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🐤','🦆','🍎','🍊','🍋','🍉','🍇','🍓','🍒','🍑','🍍','🥝','🚗','🚕','🚙','🚌','🚓','🚑','🚒','🚜','🚲','✈️'];
MG.find={name:'그림 찾기',e:'🔍',dur:40,how:'위에 나온 그림을 아래 16칸에서 빨리 찾아 눌러요. 틀리면 2초 벌칙! 5문제를 제일 빨리 끝내면 1등',
 fmt:s=>s>=1e8?'못 끝냄':(s/1000).toFixed(2)+'초',bot:(k,r)=>Math.round((5*(1.3+(1-k)*1.7)+r())*1000),
 run(ctx){const r=ctx.rng();const rounds=[0,1,2,3,4].map(()=>{const base=Math.floor(r()*4)*10;const set=POOL.slice(base,base+10).concat(POOL.filter((_,i)=>i<base||i>=base+10).sort(()=>r()-.5).slice(0,6));const tgt=set[Math.floor(r()*set.length)];const g=set.filter(e=>e!==tgt).sort(()=>r()-.5).slice(0,15);g.splice(Math.floor(r()*16),0,tgt);return{tgt,g}});
  let ri=0,pen=0,fin=false;
  function draw(){if(ri>=5){fin=true;const t=Math.round(ctx.now()-ctx.t0+pen);ctx.root.innerHTML=`<div class="mgwrap">${hd(ctx,'🔍 그림 찾기')}${waitBox(ctx,'다 찾았어요! '+(t/1000).toFixed(2)+'초')}</div>`;ctx.done(t);return}
   const R=rounds[ri];ctx.root.innerHTML=`<div class="mgwrap">${hd(ctx,'🔍 그림 찾기 '+(ri+1)+'/5')}<div class="card center" style="padding:8px"><span class="muted">이걸 찾아요!</span><div style="font-size:60px;line-height:1.1">${R.tgt}</div>${pen?`<span class="muted">벌칙 +${pen/1000}초</span>`:''}</div><div class="grid4" id="g4">${R.g.map((e,i)=>`<button data-i="${i}">${e}</button>`).join('')}</div></div>`;
   document.getElementById('g4').onpointerdown=e=>{const b=e.target.closest('[data-i]');if(!b)return;e.preventDefault();if(R.g[+b.dataset.i]===R.tgt){ctx.sound.coin();ri++;draw()}else{pen+=2000;ctx.sound.bad();b.style.background='#ffd0d0';b.disabled=true;try{navigator.vibrate(60)}catch(_){}}}}
  draw();const stopT=timerLoop(ctx,()=>{if(!fin){fin=true;ctx.done(1e8+(5-ri))}});return{stop:stopT}}};

// 5) 풍선 터뜨리기
const NEED=[20,24,28],TOT=72;
MG.balloon={name:'풍선 터뜨리기',e:'🎈',dur:25,how:'펌프 버튼을 마구 눌러 풍선을 불어요. 풍선 3개를 제일 먼저 터뜨리면 1등!',
 fmt:s=>s>=100000?'다 못 터뜨림':(s/1000).toFixed(2)+'초',bot:(k,r)=>Math.round(TOT/(5+k*3.6)*1000+r()*600),botLive:(k,el)=>({n:Math.min(TOT,Math.floor(el*(5+k*3.6)))}),
 run(ctx){let n=0,b=0,cur=0,fin=false,sent=0;
  ctx.root.innerHTML=`<div class="mgwrap">${hd(ctx,'🎈 풍선 터뜨리기')}<div class="card center" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:0"><div id="bl" style="font-size:40px;line-height:1;transition:font-size .05s">🎈</div><b id="bc">풍선 1 / 3</b></div><div class="card" id="others" style="padding:8px 12px;font-size:13px"></div><button class="mash" id="pump">펌프! 💨</button></div>`;
  const bl=document.getElementById('bl'),bc=document.getElementById('bc');
  const up=()=>{bl.style.fontSize=(40+cur/NEED[Math.min(b,2)]*120)+'px'};
  document.getElementById('pump').addEventListener('pointerdown',e=>{e.preventDefault();if(fin||ctx.now()>ctx.end)return;n++;cur++;ctx.sound.tap();
   if(cur>=NEED[b]){b++;cur=0;ctx.sound.coin();try{navigator.vibrate(50)}catch(_){}bl.textContent='💥';setTimeout(()=>{if(!fin)bl.textContent='🎈'},250);
    if(b>=3){fin=true;const t=Math.round(ctx.now()-ctx.t0);bc.textContent='다 터뜨렸어요! '+(t/1000).toFixed(2)+'초';ctx.live({n:TOT});ctx.done(t);return}bc.textContent='풍선 '+(b+1)+' / 3'}
   up();if(ctx.now()-sent>250){sent=ctx.now();ctx.live({n})}});
  const iv=setInterval(()=>{const el=document.getElementById('others');if(!el)return;el.innerHTML=ctx.P().map(p=>{const v=p.id===ctx.me?n:((ctx.liveOf(p.id)||{}).n||0);return`<div style="display:flex;align-items:center;gap:6px;margin:2px 0"><span>${ctx.esc(p.e)}</span><div style="flex:1;height:10px;background:#eee;border-radius:5px;overflow:hidden"><div style="width:${Math.min(100,v/TOT*100)}%;height:100%;background:${p.col}"></div></div></div>`}).join('')},300);
  const stopT=timerLoop(ctx,()=>{if(!fin){fin=true;ctx.done(100000+(TOT-n))}});return{stop(){stopT();clearInterval(iv)}}}};

// 6) 10초 맞추기
MG.timer={name:'10초 맞추기',e:'⏱️',dur:18,how:'시계가 3초 뒤에 사라져요. 마음속으로 세다가 딱 <b>10.00초</b>라고 생각될 때 멈춤! 제일 가까운 사람이 1등',
 fmt:s=>s>=1e6?'안 누름':'±'+(s/1000).toFixed(2)+'초',bot:(k,r)=>Math.round(Math.abs((r()+r()+r()-1.5)*(300+(1-k)*1500))),
 run(ctx){let fin=false,raf;
  ctx.root.innerHTML=`<div class="mgwrap">${hd(ctx,'⏱️ 10초 맞추기')}<div class="card center" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center"><div id="clk" style="font-family:Jua;font-size:78px;line-height:1">0.00</div><div class="muted" id="hint">시계를 잘 보세요</div></div><button class="mash" id="stop">멈춤! ✋</button></div>`;
  const clk=document.getElementById('clk'),hint=document.getElementById('hint');
  (function loop(){raf=requestAnimationFrame(loop);if(fin)return;const t=(ctx.now()-ctx.t0)/1000;if(t<3){clk.textContent=t.toFixed(2)}else{clk.textContent='?.??';hint.textContent='마음속으로 세어요… 10초에 멈춤!'}})();
  document.getElementById('stop').addEventListener('pointerdown',e=>{e.preventDefault();if(fin)return;fin=true;const t=ctx.now()-ctx.t0;const err=Math.round(Math.abs(t-10000));clk.textContent=(t/1000).toFixed(2);hint.innerHTML='<b>'+(err<300?'우와! 거의 딱 맞았어요 🎯':t<10000?'조금 빨랐어요':'조금 늦었어요')+'</b> (차이 '+(err/1000).toFixed(2)+'초)';ctx.done(err)});
  const stopT=timerLoop(ctx,()=>{if(!fin){fin=true;ctx.done(1e6)}});return{stop(){cancelAnimationFrame(raf);stopT()}}}};
})();
