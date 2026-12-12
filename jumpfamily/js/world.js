/* 점프 패밀리 — 맵과 물리 (화면과 상관없는 순수 코드, 테스트에서도 그대로 씀) */
(function(G){'use strict';
const T=16,ROWS=15;
const PH={MAXV:2.1,ACC:0.24,AIR:0.15,FRIC:0.28,AFRIC:0.06,JUMP:6.25,GHOLD:0.3,GREL:0.72,FALL:7,HEAD:7.7,HEADLOW:6.4,TRAMP:9.3,STOMP:5.2,STOMPHI:7};

/* 조각(chunk): g = 바닥 두 줄(13·14행) 무늬, r = 12행에서 끝나도록 아래 정렬한 위쪽 줄들
   . 빈칸  # 땅  B 벽돌  ? 선물 블록  o 동전  * 별 동전  = 밟고 올라서는 발판  ^ 가시
   T 트램펄린  S 출발  C 중간 깃발  F 골 깃발  1 스위치  D 문(스위치를 다 밟으면 열림)
   g 밤송이  s 달팽이  h 고슴도치(못 밟음)  b 벌(위아래로 날아다님) */
const CH={
 start:{g:'############',r:['...o.o.o....','............','.S..........']},
 blocks:{g:'##############',r:['.....ooo......','..............','....B?B?B.....','..............','..............','...........g..']},
 gap:{g:'#####...######',r:['.....ooo......','..............','..............','..............']},
 pyramid:{g:'##############',r:['.......*......','..............','..............','..............','..............','..............','.......##.....','......###.....','.....####.....','....#####..g..']},
 stumps:{g:'################',r:['.....o....o.....','....###..###....','....###..###....','....###g.###..s.']},
 check:{g:'########',r:['........','...C....']},
 clouds:{g:'####........####',r:['........*.......','................','................','................','......oooo......','......====......','................','..====....====..','................','................']},
 spikes:{g:'################',r:['.......ooo......','................','................','................','................','...T..^^^^^.....']},
 door:{g:'##################',r:['.............D....','.............D....','.............D....','.............D....','.............D....','.............D....','...1......1..D..o.']},
 tunnel:{g:'################',r:['BBBBBBBBBBBBBBBB','..o.o.o.o.o.o...','................','......g.....s...']},
 bees:{g:'###...####...###',r:['....b......b....','................','................','................','................']},
 hedge:{g:'################',r:['....?...?...?...','................','................','.......h........']},
 tower:{g:'############',r:['.....*......','............','............','............','............','............','............']},
 dgap:{g:'####...###...###',r:['..o..o...o..o...','................','................','................']},
 ledges:{g:'################',r:['...........oo...','..........####..','................','......###.......','................','..###.......g...']},
 goal:{g:'##############',r:['..............','..........F...']}
};
const LEVELS=[
 {name:'꽃밭 소풍',th:'meadow',c:['start','blocks','gap','stumps','check','pyramid','clouds','hedge','tower','goal']},
 {name:'버섯 동굴',th:'cave',c:['start','tunnel','gap','door','check','stumps','bees','spikes','ledges','tower','goal']},
 {name:'구름 위 하늘',th:'sky',c:['start','clouds','bees','dgap','check','spikes','pyramid','clouds','door','goal']},
 {name:'가시 성',th:'castle',c:['start','spikes','door','hedge','check','tunnel','dgap','bees','ledges','door','pyramid','tower','goal']}
];

function build(li){const L=LEVELS[li];const cols=[];const groups=[];let x0=0;
 L.c.forEach((name,ci)=>{const c=CH[name];const w=c.g.length;const rows=[];for(let r=0;r<ROWS;r++)rows.push('.'.repeat(w));
  const top=13-c.r.length;c.r.forEach((s,i)=>{if(s.length!==w)throw new Error('chunk width '+name+' row '+i);rows[top+i]=s});rows[13]=rows[14]=c.g;
  for(let x=0;x<w;x++){const col=[];for(let r=0;r<ROWS;r++)col.push(rows[r][x]);cols.push(col);groups.push(ci)}x0+=w});
 const W=cols.length;const tiles=new Array(W*ROWS);const grp=new Array(W*ROWS).fill(-1);
 const ents=[],coins=[],stars=[],switches=[],doors={},cps=[];let start={x:2,y:12},flag={x:W-4,y:12};
 for(let x=0;x<W;x++)for(let y=0;y<ROWS;y++){let c=cols[x][y];const i=y*W+x;
  if('gshb'.includes(c)){ents.push({type:c,tx:x,ty:y});c='.'}
  else if(c==='o'){coins.push(i)}else if(c==='*'){stars.push(i)}
  else if(c==='S'){start={x,y};c='.'}else if(c==='F'){flag={x,y}}else if(c==='C'){cps.push({x,y,i})}
  else if(c==='1'){switches.push({x,y,g:groups[x]})}else if(c==='D'){(doors[groups[x]]=doors[groups[x]]||[]).push(i)}
  tiles[i]=c;grp[i]=groups[x]}
 const lv={li,name:L.name,th:L.th,W,H:ROWS,tiles,grp,ents,coins,stars,switches,doors,cps,start,flag};
 // 걸어 다니는 적의 순찰 범위 계산
 ents.forEach((e,k)=>{e.k=k;if(e.type==='b'){e.y0=e.ty*T;return}
  let a=e.tx,b=e.tx;const ok=x=>x>=0&&x<W&&!solidT(lv.tiles[e.ty*W+x])&&solidT(lv.tiles[(e.ty+1)*W+x]);
  while(a-1>=0&&ok(a-1)&&e.tx-a<7)a--;while(b+1<W&&ok(b+1)&&b-e.tx<7)b++;e.minX=a*T;e.maxX=b*T+2;e.spd=e.type==='s'?0.32:e.type==='h'?0.5:0.6});
 return lv}
function solidT(c){return c==='#'||c==='B'||c==='?'||c==='U'||c==='D'}
// dyn: {open:Set(그룹), used:Set(타일 번호)} — 열린 문과 써 버린 선물 블록
function tileAt(lv,dyn,tx,ty){if(tx<0||tx>=lv.W)return'#';if(ty<0)return'.';if(ty>=lv.H)return'.';const i=ty*lv.W+tx;let c=lv.tiles[i];
 if(c==='D'&&dyn&&dyn.open.has(lv.grp[i]))return'.';if(c==='?'&&dyn&&dyn.used.has(i))return'U';return c}
function isSolid(lv,dyn,tx,ty){return solidT(tileAt(lv,dyn,tx,ty))}

function newBody(x,y){return{x,y,w:12,h:14,vx:0,vy:0,og:false,jh:false,coy:0,jb:0,f:1}}
// 한 프레임(1/60초) 이동. inp={l,r,j}. 돌아오는 값: {bump:[tx,ty]|null, land, jump, tramp, dead:'pit'|'spike'|null}
function step(b,inp,lv,dyn){const out={bump:null,land:false,jump:false,tramp:false,dead:null};
 const dir=(inp.r?1:0)-(inp.l?1:0);if(dir)b.f=dir;
 if(dir){const a=b.og?PH.ACC:PH.AIR;b.vx+=dir*a;if(Math.abs(b.vx)>PH.MAXV)b.vx=Math.sign(b.vx)*PH.MAXV}
 else{const fr=b.og?PH.FRIC:PH.AFRIC;if(Math.abs(b.vx)<=fr)b.vx=0;else b.vx-=Math.sign(b.vx)*fr}
 if(inp.j&&!b.jh)b.jb=7;b.jh=!!inp.j;
 if(b.jb>0&&(b.og||b.coy>0)){b.vy=-PH.JUMP;b.og=false;b.coy=0;b.jb=0;out.jump=true}
 if(b.jb>0)b.jb--;
 b.vy+=(b.vy<0&&inp.j)?PH.GHOLD:PH.GREL;if(b.vy>PH.FALL)b.vy=PH.FALL;
 // 가로 이동
 b.x+=b.vx;
 {const y0=Math.floor(b.y/T),y1=Math.floor((b.y+b.h-1)/T);
  if(b.vx>0){const tx=Math.floor((b.x+b.w-1)/T);for(let ty=y0;ty<=y1;ty++)if(isSolid(lv,dyn,tx,ty)){b.x=tx*T-b.w;b.vx=0;break}}
  else if(b.vx<0){const tx=Math.floor(b.x/T);for(let ty=y0;ty<=y1;ty++)if(isSolid(lv,dyn,tx,ty)){b.x=(tx+1)*T;b.vx=0;break}}}
 if(b.x<0){b.x=0;b.vx=0}if(b.x>lv.W*T-b.w){b.x=lv.W*T-b.w;b.vx=0}
 // 세로 이동
 const prevBot=b.y+b.h;b.y+=b.vy;const wasOg=b.og;b.og=false;
 {const x0=Math.floor(b.x/T),x1=Math.floor((b.x+b.w-1)/T);
  if(b.vy>=0){const ty=Math.floor((b.y+b.h-1)/T);
   for(let tx=x0;tx<=x1;tx++){const c=tileAt(lv,dyn,tx,ty);const top=ty*T;
    if(solidT(c)||((c==='='||c==='T')&&prevBot<=top+0.01)){b.y=top-b.h;
     if(c==='T'){b.vy=-PH.TRAMP;out.tramp=true}else{b.vy=0;b.og=true;if(!wasOg)out.land=true}break}}}
  else{const ty=Math.floor(b.y/T);let best=null,bd=99;for(let tx=x0;tx<=x1;tx++)if(isSolid(lv,dyn,tx,ty)){const d=Math.abs(tx*T+8-(b.x+b.w/2));if(d<bd){bd=d;best=tx}}
   if(best!==null){b.y=(ty+1)*T;b.vy=0;out.bump=[best,ty]}}}
 if(b.og)b.coy=6;else if(b.coy>0)b.coy--;
 // 가시·낭떠러지
 if(b.y>lv.H*T+8)out.dead='pit';
 else{const x0=Math.floor((b.x+2)/T),x1=Math.floor((b.x+b.w-3)/T),y0=Math.floor((b.y+4)/T),y1=Math.floor((b.y+b.h-1)/T);
  for(let tx=x0;tx<=x1&&!out.dead;tx++)for(let ty=y0;ty<=y1;ty++)if(tileAt(lv,dyn,tx,ty)==='^'){out.dead='spike';break}}
 return out}

// 적의 위치 (시간 t초에 따라 정해짐 → 모든 폰에서 똑같이 보임)
function entPos(e,t){if(e.type==='b'){return{x:e.tx*T+2,y:e.y0+Math.sin(t*2.2+e.k)*26,w:12,h:12,f:Math.cos(t*2.2+e.k)>0?1:-1}}
 const span=Math.max(1,e.maxX-e.minX);const d=(t*60*e.spd+(e.tx*T-e.minX)+e.k*37)%(span*2);const fwd=d<span;const x=e.minX+(fwd?d:span*2-d);
 return{x,y:e.ty*T+(e.type==='s'?4:2),w:14,h:e.type==='s'?12:14,f:fwd?1:-1}}
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;

G.JF_WORLD={T,ROWS,PH,CH,LEVELS,build,tileAt,isSolid,solidT,newBody,step,entPos,overlap};
})(typeof window!=='undefined'?window:globalThis);
