/* 점프 패밀리 — 그림 (전부 직접 그린 모양, 외부 이미지 없음) */
(()=>{'use strict';
const TH={
 meadow:{sky:['#7fd3ff','#d4f4ff'],far:'#a8e59a',near:'#7fd06b',top:'#5cc84a',topD:'#3fa535',dirt:'#c98a4b',dirtD:'#a96f36',plank:'#b5793f',deco:'flower'},
 cave:{sky:['#2a2140','#4b3a66'],far:'#3a2e55',near:'#4a3b68',top:'#9b7bd1',topD:'#7a5cb3',dirt:'#5b4a72',dirtD:'#47395c',plank:'#8a6a4a',deco:'crystal'},
 sky:{sky:['#9fd2ff','#fff1de'],far:'#ffffff',near:'#f1f7ff',top:'#ffffff',topD:'#dbe9ff',dirt:'#e6f1ff',dirtD:'#c8dcf5',plank:'#fff',deco:'cloud'},
 castle:{sky:['#ff9f7f','#5c3c6e'],far:'#6b4a7a',near:'#4d365c',top:'#a4aab8',topD:'#7f8696',dirt:'#6b7080',dirtD:'#565a68',plank:'#7a5a3a',deco:'torch'}
};
const CHARS=[
 {id:'rabbit',n:'토끼',c:'#ff9ec7',d:'#e5739f'},
 {id:'bear',n:'곰',c:'#c08552',d:'#94623a'},
 {id:'cat',n:'고양이',c:'#ffab4c',d:'#e08a2a'},
 {id:'frog',n:'개구리',c:'#6fd36a',d:'#46a843'},
 {id:'penguin',n:'펭귄',c:'#4a5f8f',d:'#33456d'},
 {id:'chick',n:'병아리',c:'#ffd84a',d:'#e6b820'}];
const charOf=id=>CHARS.find(c=>c.id===id)||CHARS[0];
function rr(x,X,y,w,h,r){x.beginPath();x.moveTo(X+r,y);x.arcTo(X+w,y,X+w,y+h,r);x.arcTo(X+w,y+h,X,y+h,r);x.arcTo(X,y+h,X,y,r);x.arcTo(X,y,X+w,y,r);x.closePath()}
// 캐릭터: (x,y)=몸 왼쪽 위, 크기 16x16 기준. f=바라보는 방향, a=걸음(0~1), air=공중
function drawChar(x,id,X,Y,f,a,air,alpha){const C=charOf(id);x.save();x.globalAlpha=alpha==null?1:alpha;x.translate(X+8,Y+16);if(f<0)x.scale(-1,1);
 const bob=air?0:Math.abs(Math.sin(a*Math.PI))*-1.2;x.translate(0,bob);
 // 발
 const st=air?0.6:Math.sin(a*Math.PI*2)*2.2;x.fillStyle=C.d;x.beginPath();x.ellipse(-3.5+st,-1.2,2.6,1.6,0,0,7);x.ellipse(3.5-st,-1.2,2.6,1.6,0,0,7);x.fill();
 // 귀·머리 장식
 x.fillStyle=C.c;
 if(C.id==='rabbit'){x.beginPath();x.ellipse(-3,-17,1.9,5,-.15,0,7);x.ellipse(2.5,-17.5,1.9,5,.2,0,7);x.fill();x.fillStyle='#ffd1e4';x.beginPath();x.ellipse(-3,-17,.9,3.4,-.15,0,7);x.ellipse(2.5,-17.5,.9,3.4,.2,0,7);x.fill()}
 else if(C.id==='bear'){x.beginPath();x.arc(-5,-13,2.6,0,7);x.arc(5,-13,2.6,0,7);x.fill();x.fillStyle=C.d;x.beginPath();x.arc(-5,-13,1.3,0,7);x.arc(5,-13,1.3,0,7);x.fill()}
 else if(C.id==='cat'){x.beginPath();x.moveTo(-7,-11);x.lineTo(-5.5,-16.5);x.lineTo(-2,-13);x.moveTo(7,-11);x.lineTo(5.5,-16.5);x.lineTo(2,-13);x.fill()}
 else if(C.id==='frog'){x.beginPath();x.arc(-3.6,-12.6,3,0,7);x.arc(3.6,-12.6,3,0,7);x.fill()}
 else if(C.id==='chick'){x.fillStyle='#ffb300';x.beginPath();x.ellipse(0,-14.5,1.4,2.6,0,0,7);x.fill()}
 // 몸
 x.fillStyle=C.c;rr(x,-7,-14,14,13,6);x.fill();
 if(C.id==='penguin'||C.id==='bear'||C.id==='chick'){x.fillStyle=C.id==='penguin'?'#fff':C.id==='bear'?'#e7c39a':'#fff2a8';x.beginPath();x.ellipse(1,-5.5,4.3,4.6,0,0,7);x.fill()}
 // 눈
 const ey=C.id==='frog'?-12.8:-9;x.fillStyle='#fff';if(C.id==='frog'){x.beginPath();x.arc(-3.6,ey,2,0,7);x.arc(3.6,ey,2,0,7);x.fill()}
 x.fillStyle='#1d2540';x.beginPath();x.arc(C.id==='frog'?-3:-1.2,ey,1.15,0,7);x.arc(C.id==='frog'?4.2:3.8,ey,1.15,0,7);x.fill();
 x.fillStyle='#fff';x.beginPath();x.arc(C.id==='frog'?-2.6:-0.8,ey-.4,.4,0,7);x.arc(C.id==='frog'?4.6:4.2,ey-.4,.4,0,7);x.fill();
 // 볼·입
 x.fillStyle='rgba(255,90,120,.45)';x.beginPath();x.arc(-3.4,-6.4,1.3,0,7);x.arc(6,-6.4,1.1,0,7);x.fill();
 if(C.id==='chick'||C.id==='penguin'){x.fillStyle='#ff9f1a';x.beginPath();x.moveTo(1,-7.4);x.lineTo(5.2,-6.4);x.lineTo(1,-5.4);x.fill()}
 else{x.strokeStyle='#1d2540';x.lineWidth=.7;x.beginPath();x.arc(1.4,-6.6,1.2,.2,Math.PI-.2);x.stroke()}
 x.restore()}
function charIcon(cv,id){const x=cv.getContext('2d');const s=cv.width/24;x.setTransform(s,0,0,s,0,0);x.clearRect(0,0,24,24);drawChar(x,id,4,6,1,0,false)}

function drawSky(x,th,w,h,camX,sc){const T=TH[th];const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,T.sky[0]);g.addColorStop(1,T.sky[1]);x.fillStyle=g;x.fillRect(0,0,w,h);
 // 먼 언덕/구름 (시차)
 const layer=(col,par,amp,base,period)=>{x.fillStyle=col;x.beginPath();x.moveTo(0,h);for(let i=0;i<=w;i+=8){const wx=(i+camX*sc*par)/sc;x.lineTo(i,h*base-Math.sin(wx/period)*amp*sc-Math.sin(wx/period*2.3+1)*amp*.4*sc)}x.lineTo(w,h);x.fill()};
 if(th==='cave'){layer(T.far,.2,10,.55,40);layer(T.near,.45,14,.75,26);for(let i=0;i<14;i++){const px=((i*97-camX*sc*.3)%(w+60)+w+60)%(w+60)-30;x.fillStyle='rgba(180,140,255,.35)';x.beginPath();x.moveTo(px,0);x.lineTo(px+10*sc,0);x.lineTo(px+5*sc,(18+(i*7)%20)*sc);x.fill()}}
 else if(th==='sky'){for(let i=0;i<9;i++){const px=((i*170-camX*sc*.25)%(w+200)+w+200)%(w+200)-100;const py=(30+(i*53)%110)*sc;x.fillStyle='rgba(255,255,255,.8)';x.beginPath();x.arc(px,py,14*sc,0,7);x.arc(px+16*sc,py-6*sc,17*sc,0,7);x.arc(px+34*sc,py,13*sc,0,7);x.fill()}layer('rgba(255,255,255,.6)',.4,8,.85,30)}
 else if(th==='castle'){x.fillStyle='rgba(255,240,200,.9)';x.beginPath();x.arc(w*.78,h*.2,16*sc,0,7);x.fill();layer(T.far,.2,8,.6,45);
  x.fillStyle=T.near;for(let i=0;i<8;i++){const px=((i*150-camX*sc*.4)%(w+160)+w+160)%(w+160)-80;const bh=(60+(i*29)%50)*sc;x.fillRect(px,h*.78-bh,26*sc,bh+h);for(let k=0;k<3;k++)x.fillRect(px+k*10*sc,h*.78-bh-6*sc,6*sc,6*sc)}}
 else{for(let i=0;i<6;i++){const px=((i*190-camX*sc*.15)%(w+200)+w+200)%(w+200)-100;const py=(24+(i*41)%60)*sc;x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.arc(px,py,10*sc,0,7);x.arc(px+12*sc,py-5*sc,13*sc,0,7);x.arc(px+26*sc,py,10*sc,0,7);x.fill()}layer(T.far,.25,12,.62,38);layer(T.near,.5,10,.78,22)}}

// 타일 하나 (월드 좌표, 16x16)
function drawTile(x,th,c,X,Y,above,t,extra){const T=TH[th];
 if(c==='#'){x.fillStyle=T.dirt;x.fillRect(X,Y,16,16);x.fillStyle=T.dirtD;x.fillRect(X+3,Y+9,2,2);x.fillRect(X+11,Y+4,2,2);x.fillRect(X+8,Y+13,2,1);
  if(above!=='#'){x.fillStyle=T.top;x.fillRect(X,Y,16,5);x.fillStyle=T.topD;x.fillRect(X,Y+5,16,1.5);for(let i=0;i<4;i++){x.fillStyle=T.top;x.beginPath();x.arc(X+2+i*4,Y+5,2,0,Math.PI);x.fill()}
   if(T.deco==='flower'&&((X/16)%5===2)&&above==='.'){x.fillStyle='#3fa535';x.fillRect(X+7.5,Y-4,1,4);x.fillStyle='#ff6fa5';x.beginPath();x.arc(X+8,Y-5,2,0,7);x.fill();x.fillStyle='#ffe066';x.beginPath();x.arc(X+8,Y-5,.8,0,7);x.fill()}
   if(T.deco==='crystal'&&((X/16)%7===3)&&above==='.'){x.fillStyle='#c9a6ff';x.beginPath();x.moveTo(X+6,Y);x.lineTo(X+8,Y-7);x.lineTo(X+10,Y);x.fill()}}}
 else if(c==='B'){x.fillStyle='#d9783f';x.fillRect(X,Y,16,16);x.fillStyle='#a8552a';x.fillRect(X,Y+7,16,1.5);x.fillRect(X,Y+15,16,1);x.fillRect(X+7,Y,1.5,7);x.fillRect(X+3,Y+8,1.5,7);x.fillRect(X+12,Y+8,1.5,7);x.fillStyle='rgba(255,255,255,.25)';x.fillRect(X,Y,16,1.5)}
 else if(c==='?'||c==='U'){const bump=extra||0;const yy=Y-bump;
  if(c==='?'){x.fillStyle='#ffc93c';rr(x,X+.5,yy+.5,15,15,3);x.fill();x.strokeStyle='#d08a00';x.lineWidth=1.2;x.stroke();x.fillStyle='#fff';star(x,X+8,yy+8,4.6,2,t*2);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(X+2,yy+2,12,2)}
  else{x.fillStyle='#b98a5a';rr(x,X+.5,yy+.5,15,15,3);x.fill();x.fillStyle='#8a6440';x.fillRect(X+3,yy+3,2,2);x.fillRect(X+11,yy+3,2,2);x.fillRect(X+3,yy+11,2,2);x.fillRect(X+11,yy+11,2,2)}}
 else if(c==='='){if(th==='sky'){x.fillStyle='#fff';x.beginPath();x.arc(X+4,Y+4,4,0,7);x.arc(X+10,Y+3,5,0,7);x.arc(X+14,Y+5,3,0,7);x.fill()}else{x.fillStyle=T.plank;x.fillRect(X,Y,16,5);x.fillStyle='rgba(0,0,0,.2)';x.fillRect(X,Y+4,16,1.5);x.fillRect(X+7,Y,1,5)}}
 else if(c==='^'){x.fillStyle='#c7ccd8';for(let i=0;i<3;i++){x.beginPath();x.moveTo(X+i*5.3,Y+16);x.lineTo(X+2.7+i*5.3,Y+7);x.lineTo(X+5.3+i*5.3,Y+16);x.fill()}x.fillStyle='#7f8696';x.fillRect(X,Y+14,16,2)}
 else if(c==='T'){const sq=extra||0;x.fillStyle='#555';x.fillRect(X+2,Y+11,2,5);x.fillRect(X+12,Y+11,2,5);x.fillStyle='#ff5a5f';rr(x,X,Y+6+sq,16,5-sq*.5,2);x.fill();x.fillStyle='#fff';x.fillRect(X+3,Y+7+sq,3,2);x.fillRect(X+10,Y+7+sq,3,2)}
 else if(c==='D'){x.fillStyle='#6b4a2e';x.fillRect(X+1,Y,14,16);x.fillStyle='#8a6440';x.fillRect(X+3,Y,3,16);x.fillRect(X+10,Y,3,16);x.fillStyle='#ffd23f';x.fillRect(X+1,Y+6,14,3)}}
function star(x,cx,cy,R,r,rot){x.beginPath();for(let i=0;i<10;i++){const a=rot+i*Math.PI/5-Math.PI/2;const rad=i%2?r:R;x.lineTo(cx+Math.cos(a)*rad,cy+Math.sin(a)*rad)}x.closePath();x.fill()}
function drawCoin(x,X,Y,t){const s=Math.abs(Math.cos(t*4));x.fillStyle='#ffcc00';x.beginPath();x.ellipse(X+8,Y+8,5*s+.6,6,0,0,7);x.fill();x.fillStyle='#fff3a0';x.beginPath();x.ellipse(X+8-s,Y+7,1.6*s+.3,3.2,0,0,7);x.fill();x.strokeStyle='#d09a00';x.lineWidth=1;x.beginPath();x.ellipse(X+8,Y+8,5*s+.6,6,0,0,7);x.stroke()}
function drawStarCoin(x,X,Y,t){const b=Math.sin(t*3)*1.5;x.fillStyle='rgba(255,230,120,.45)';x.beginPath();x.arc(X+8,Y+8+b,9,0,7);x.fill();x.fillStyle='#ffd23f';star(x,X+8,Y+8+b,8,3.6,0);x.strokeStyle='#e09b00';x.lineWidth=1;x.stroke();x.fillStyle='#1d2540';x.fillRect(X+5.5,Y+6+b,1.3,2.4);x.fillRect(X+9.5,Y+6+b,1.3,2.4)}
function drawSwitch(x,X,Y,pressed,open){x.fillStyle='#4a4f5c';rr(x,X-1,Y+12,18,4,1.5);x.fill();x.fillStyle=open?'#20a862':pressed?'#ffd23f':'#ff5a5f';const h=pressed||open?2:6;rr(x,X+1,Y+12-h,14,h+1,3);x.fill();if(!pressed&&!open){x.fillStyle='#fff';x.fillRect(X+7.2,Y+6.6,1.6,2.6);x.fillRect(X+7.2,Y+9.8,1.6,1.2)}}
function drawCheck(x,X,Y,on,t){x.fillStyle='#8a6440';x.fillRect(X+7,Y-14,2,30);x.fillStyle=on?'#20a862':'#bbb';const w=Math.sin(t*5)*1.5;x.beginPath();x.moveTo(X+9,Y-14);x.lineTo(X+19,Y-10+w);x.lineTo(X+9,Y-6);x.fill()}
function drawFlag(x,X,Y,t){x.fillStyle='#e8e8e8';x.fillRect(X+7,Y-120,2.5,136);x.fillStyle='#ffd23f';x.beginPath();x.arc(X+8.2,Y-121,3,0,7);x.fill();
 const w=Math.sin(t*4);x.fillStyle='#ff5a5f';x.beginPath();x.moveTo(X+9.5,Y-116);x.quadraticCurveTo(X+20,Y-112+w*2,X+32,Y-108+w*3);x.lineTo(X+9.5,Y-98);x.fill();x.fillStyle='#fff';star(x,X+17,Y-108+w,3.2,1.4,0);
 x.fillStyle='#a4aab8';x.fillRect(X+2,Y+12,12,4)}
function drawEnemy(x,e,p,t,th){const X=p.x,Y=p.y;x.save();x.translate(X+p.w/2,Y+p.h);if(p.f<0)x.scale(-1,1);
 if(e.type==='g'){const st=Math.sin(t*12+e.k)*1.5;x.fillStyle='#5a3a1e';x.fillRect(-5+st,-2,4,2);x.fillRect(1-st,-2,4,2);x.fillStyle='#9a5a2a';x.beginPath();for(let i=0;i<14;i++){const a=i/14*Math.PI*2;const r=i%2?6:8;x.lineTo(Math.cos(a)*r,-8+Math.sin(a)*r)}x.fill();x.fillStyle='#d9a066';x.beginPath();x.ellipse(0,-6,5,4,0,0,7);x.fill();x.fillStyle='#1d2540';x.fillRect(-2.5,-8,1.4,2.4);x.fillRect(1.6,-8,1.4,2.4);x.fillRect(-3,-11,3,1);x.fillRect(1,-11,3,1)}
 else if(e.type==='s'){x.fillStyle='#b4e07a';x.beginPath();x.ellipse(1,-2,8,2.5,0,0,7);x.fill();x.fillRect(4,-8,3,6);x.fillStyle='#1d2540';x.fillRect(5,-10,1,2);x.fillRect(6.5,-10,1,2);x.fillStyle='#e07a9a';x.beginPath();x.arc(-1,-6,5.5,0,7);x.fill();x.strokeStyle='#a84a6a';x.lineWidth=1;x.beginPath();x.arc(-1,-6,3,0,5);x.stroke()}
 else if(e.type==='h'){const st=Math.sin(t*10+e.k)*1.2;x.fillStyle='#4a4a55';x.fillRect(-5+st,-2,3,2);x.fillRect(2-st,-2,3,2);x.fillStyle='#6d6d7d';x.beginPath();x.moveTo(-8,-2);for(let i=0;i<7;i++){x.lineTo(-7+i*2.2,-14+(i%2)*3);x.lineTo(-6+i*2.2,-6)}x.lineTo(5,-2);x.fill();x.fillStyle='#e8c9a0';x.beginPath();x.ellipse(4,-5,4,3.5,0,0,7);x.fill();x.fillStyle='#ff5a5f';x.beginPath();x.arc(8,-5,1.4,0,7);x.fill();x.fillStyle='#1d2540';x.fillRect(4.5,-7,1.2,1.6)}
 else if(e.type==='b'){const fl=Math.sin(t*40)*2;x.fillStyle='rgba(255,255,255,.75)';x.beginPath();x.ellipse(-2,-12-fl*.3,3,4+fl*.3,-.4,0,7);x.ellipse(2,-12-fl*.3,3,4+fl*.3,.4,0,7);x.fill();
  x.fillStyle=th==='cave'?'#7a5cb3':'#ffcc00';x.beginPath();x.ellipse(0,-6,7,5.5,0,0,7);x.fill();x.fillStyle='#1d2540';x.fillRect(-2.5,-11,1.8,10);x.fillRect(1,-11,1.8,10);x.fillStyle='#fff';x.beginPath();x.arc(4.5,-7,1.6,0,7);x.fill();x.fillStyle='#1d2540';x.beginPath();x.arc(5,-7,.8,0,7);x.fill();x.beginPath();x.moveTo(-7,-6);x.lineTo(-10,-5);x.lineTo(-7,-4);x.fill()}
 x.restore()}
function drawBubble(x,X,Y,t){const r=12+Math.sin(t*5)*.8;x.fillStyle='rgba(180,230,255,.35)';x.beginPath();x.arc(X+8,Y+8,r,0,7);x.fill();x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=1.2;x.stroke();x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.ellipse(X+3,Y+2,2.5,1.5,-.6,0,7);x.fill()}

window.JF_ART={TH,CHARS,charOf,drawChar,charIcon,drawSky,drawTile,drawCoin,drawStarCoin,drawSwitch,drawCheck,drawFlag,drawEnemy,drawBubble,star,rr};
})();
