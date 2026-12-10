/* 놀이공원 타이쿤 — 게임 코드 */
(()=>{'use strict';
const THREE=window.THREE;

// ================================================================ 기본 도구
const rnd=Math.random,R=(a,b)=>a+rnd()*(b-a),RI=(a,b)=>Math.floor(R(a,b+1)),pick=a=>a[Math.floor(rnd()*a.length)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const won=v=>(v<0?'-₩':'₩')+Math.abs(Math.round(v)).toLocaleString('ko-KR');
const wonS=v=>{const a=Math.abs(v);const s=v<0?'-':'';if(a>=1e8)return s+'₩'+(a/1e8).toFixed(a>=1e9?0:1)+'억';if(a>=1e4)return s+'₩'+Math.round(a/1e4).toLocaleString('ko-KR')+'만';return won(v)};
const $=id=>document.getElementById(id);
const jo=(w,a,b)=>{const c=String(w).charCodeAt(String(w).length-1);const has=c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28!==0;return w+(has?a:b)};

const N=80, GX=40, GZ=N-1, GATE=GZ*N+GX, CH=10, NCH=N/CH;
const DAY=40, MDAYS=10, MAXP=1000;
const idx=(x,z)=>z*N+x, inb=(x,z)=>x>=0&&z>=0&&x<N&&z<N;
const DIRV=[[0,1],[1,0],[0,-1],[-1,0]];
const PATHY=0.06;

// ================================================================ 카탈로그
const RIDE_CATS={gentle:'잔잔한',thrill:'스릴',coaster:'롤러코스터',water:'물놀이',other:'실내·공연'};
const RIDES=[
 ['carousel','회전목마','🎠','gentle',3,3,900000,3000,4,1,1,16,12,'carousel',{col:0xff6fa8}],
 ['teacup','커피잔','☕','gentle',3,3,800000,3000,4,3,5,12,10,'teacups',{}],
 ['ferris','대관람차','🎡','gentle',5,2,1600000,4000,5,1,1,24,20,'ferris',{}],
 ['minitrain','꼬마기차','🚂','gentle',7,4,1200000,3000,4,1,0,18,18,'track',{style:'train',col:0xd93b3b}],
 ['bumper','범퍼카','🚗','gentle',4,4,1100000,4000,5,3,2,12,12,'bumper',{}],
 ['kiddie','꼬마 용열차','🐉','coaster',5,4,1500000,4000,5,3,2,12,14,'track',{style:'coaster',H:2,col:0x3ecf6e,rail:0xffd24a,cars:3}],
 ['swing','회전그네','🎐','thrill',4,4,1400000,4000,6,4,4,20,12,'swing',{}],
 ['viking','바이킹','🏴‍☠️','thrill',5,3,2000000,5000,7,6,7,24,14,'pendulum',{style:'ship'}],
 ['gyro','자이로스윙','🌀','thrill',4,4,3000000,6000,8,8,8,20,14,'pendulum',{style:'disk'}],
 ['carpet','매직카펫','🧞','thrill',4,3,1800000,4500,6,5,6,16,12,'pendulum',{style:'carpet'}],
 ['drop','자이로드롭','🗼','thrill',3,3,3500000,6000,8,9,6,16,14,'tower',{style:'drop',h:12}],
 ['obs','전망 타워','🔭','gentle',3,3,2200000,4000,5,1,1,20,18,'tower',{style:'obs',h:10}],
 ['bungee','번지점프','🪂','thrill',3,3,1600000,8000,7,9,5,2,10,'tower',{style:'bungee',h:9}],
 ['octopus','문어발','🐙','thrill',4,4,1500000,4500,6,5,6,18,12,'octopus',{}],
 ['topspin','탑스핀','🌪️','thrill',4,3,2800000,6000,8,9,9,16,12,'topspin',{}],
 ['enterprise','엔터프라이즈','🎆','thrill',4,4,2500000,5500,7,8,8,20,12,'wheeltilt',{}],
 ['woodcoaster','나무 롤러코스터','🪵','coaster',8,5,4500000,6000,8,6,5,24,20,'track',{style:'coaster',H:6,wood:1,col:0xe23b3b,rail:0x9a6a3a}],
 ['steelcoaster','스틸 루핑 코스터','🎢','coaster',9,6,6000000,7000,9,8,7,24,20,'track',{style:'coaster',H:8,loop:1,col:0x2b6cff,rail:0xff4fa0}],
 ['hyper','하이퍼 코스터','⚡','coaster',10,6,8000000,8000,10,9,7,28,22,'track',{style:'coaster',H:12,col:0xffc21a,rail:0x22c3ff,cars:5}],
 ['inverted','인버티드 코스터','🦇','coaster',9,6,7000000,7500,9,9,8,24,20,'track',{style:'coaster',H:9,loop:2,invert:1,col:0x6a2bd9,rail:0x35e07a}],
 ['mine','광산열차','⛏️','coaster',7,5,3000000,5000,7,5,4,20,18,'track',{style:'coaster',H:3,col:0x8a5a2b,rail:0x777777,mine:1}],
 ['flume','후룸라이드','🛶','water',7,5,3200000,5000,7,4,3,16,18,'track',{style:'flume',H:4}],
 ['rapids','급류타기','🌊','water',7,5,2800000,5000,7,5,4,18,18,'track',{style:'raft'}],
 ['monorail','모노레일','🚝','gentle',8,5,2500000,3000,5,1,1,24,20,'track',{style:'monorail',H:2.5,col:0x3fd0c9}],
 ['skycycle','하늘자전거','🚲','gentle',7,4,1500000,3500,5,2,1,8,16,'track',{style:'monorail',H:2,col:0xffc93f,small:1}],
 ['gokart','고카트','🏎️','thrill',7,5,2000000,5000,7,4,2,8,16,'track',{style:'kart'}],
 ['haunted','귀신의 집','👻','other',3,3,1300000,4000,6,4,1,12,14,'house',{col:0x4b3a6b,roof:0x231a33,e:'👻'}],
 ['cinema','4D 영화관','🎬','other',4,3,2000000,5000,6,3,2,30,18,'house',{col:0x2c3e66,roof:0xd8343f,e:'🎬'}],
 ['arcade','오락실','🕹️','other',3,2,900000,3000,4,1,0,16,14,'house',{col:0xff4fa0,roof:0x2b2b44,e:'🕹️'}],
 ['mirror','거울의 집','🪞','other',3,3,900000,3000,4,1,2,12,12,'house',{col:0x8ad8f0,roof:0xe0e8ff,e:'🪞'}],
 ['vr','VR 시뮬레이터','🥽','thrill',3,3,2400000,6000,7,6,7,12,12,'house',{col:0x222831,roof:0x00e5ff,e:'🥽'}],
 ['circus','서커스 공연','🎪','other',4,4,2200000,6000,7,1,0,40,22,'tent',{}],
 ['maze','미로','🌿','gentle',5,5,700000,2000,3,1,0,20,20,'maze',{}],
 ['helter','나선 미끄럼틀','🛝','gentle',2,2,600000,2000,4,2,1,4,8,'spiral',{}],
 ['waterslide','워터슬라이드','💦','water',5,4,2600000,5000,7,6,3,10,12,'waterslide',{}],
 ['bumperboat','범퍼보트','🚤','water',4,4,1200000,4000,5,2,1,10,12,'boats',{}],
 ['swanboat','오리배','🦢','water',5,4,900000,3000,4,1,0,12,16,'boats',{swan:1}],
 ['trampoline','트램펄린','🤸','gentle',3,3,600000,3000,4,2,2,8,10,'trampoline',{}],
 ['balloon','열기구','🎈','gentle',3,3,2000000,6000,6,2,2,6,16,'balloon',{}],
].map(a=>({id:a[0],n:a[1],e:a[2],cat:a[3],w:a[4],h:a[5],cost:a[6],price:a[7],ex:a[8],in:a[9],na:a[10],cap:a[11],dur:a[12],b:a[13],p:a[14],kind:'ride'}));
const SHOPS=[
 ['burger','햄버거 가게','🍔','food',300000,6000,{f:45},0xe8543a],
 ['pizza','피자 가게','🍕','food',350000,7000,{f:50},0xf08a24],
 ['hotdog','핫도그','🌭','food',200000,4000,{f:30},0xd9483b],
 ['chicken','치킨집','🍗','food',400000,8000,{f:55},0xffb02e],
 ['tteok','떡볶이·어묵','🍢','food',220000,4000,{f:32},0xe23b5a],
 ['popcorn','팝콘','🍿','food',150000,3000,{f:15},0xff3b3b],
 ['cotton','솜사탕','🍭','food',150000,3000,{f:10,h:6},0xff8fd0],
 ['churros','츄러스','🥨','food',180000,3500,{f:18},0xc8843a],
 ['icecream','아이스크림','🍦','food',200000,3500,{f:12,t:12,h:4},0x8fd8ff],
 ['drink','음료 가게','🥤','drink',180000,3000,{t:50},0x3b8cff],
 ['coffee','카페','☕','drink',300000,4500,{t:40,en:15},0x7a4a2a],
 ['juice','생과일주스','🧃','drink',220000,4000,{t:45,h:3},0x5fd16a],
 ['gift','기념품 가게','🎁','gift',400000,12000,{h:15},0xa04bff],
 ['balloonshop','풍선 가게','🎈','gift',150000,5000,{h:10,bal:1},0xff5b8a],
 ['hat','모자 가게','🧢','gift',200000,8000,{h:10,hat:1},0x2f9d4a],
 ['toilet','화장실','🚻','toilet',250000,0,{},0x4fa3e0],
 ['atm','ATM','🏧','atm',300000,0,{},0x2a7a4a],
 ['info','안내소','ℹ️','info',250000,2000,{h:4},0x1e88e5],
 ['firstaid','구급실','🏥','aid',350000,0,{},0xffffff],
].map(a=>({id:a[0],n:a[1],e:a[2],k:a[3],cost:a[4],price:a[5],fx:a[6],col:a[7],w:1,h:1,kind:'shop'}));
const SHOP_K={food:'음식',drink:'음료',gift:'기념품',toilet:'편의',atm:'편의',info:'편의',aid:'편의'};
const HAB={savanna:[0xd9c27a,'초원'],forest:[0x4f8a3c,'숲'],snow:[0xeef4f8,'설원'],water:[0x3f9fe0,'수조'],jungle:[0x2f7a3a,'정글'],farm:[0x8fc45a,'목장'],desert:[0xe6cf8f,'사막'],swamp:[0x5e7a4a,'늪']};
const ANIMALS=[
 ['tiger','호랑이','🐅',3500000,4,9,1,0,'jungle'],['lion','사자','🦁',3500000,4,9,1,0,'savanna'],['leopard','표범','🐆',2800000,4,8,1,0,'savanna'],
 ['wolf','늑대','🐺',1800000,3,6,1,0,'forest'],['bear','불곰','🐻',2500000,4,7,1,0,'forest'],['polar','북극곰','🐻‍❄️',3800000,4,9,1,0,'snow'],
 ['croc','악어','🐊',2200000,4,7,1,1,'swamp'],['shark','상어','🦈',4500000,5,9,1,1,'water'],['hippo','하마','🦛',3000000,4,7,1,1,'swamp'],
 ['snake','뱀','🐍',800000,3,5,1,0,'desert'],['trex','티라노사우루스','🦖',20000000,5,10,1,0,'jungle'],['dragon','드래곤','🐉',50000000,5,10,1,0,'desert'],
 ['elephant','코끼리','🐘',5000000,5,9,0,0,'savanna'],['giraffe','기린','🦒',3500000,4,8,0,0,'savanna'],['zebra','얼룩말','🦓',1500000,4,6,0,0,'savanna'],
 ['rhino','코뿔소','🦏',4000000,4,8,0,0,'savanna'],['bison','들소','🦬',1500000,4,5,0,0,'savanna'],['gorilla','고릴라','🦍',3500000,4,8,0,0,'jungle'],
 ['orangutan','오랑우탄','🦧',3000000,3,7,0,0,'jungle'],['monkey','원숭이','🐒',1000000,3,7,0,0,'jungle'],['sloth','나무늘보','🦥',1500000,3,7,0,0,'jungle'],
 ['parrot','앵무새','🦜',600000,3,5,0,0,'jungle'],['panda','판다','🐼',6000000,4,10,0,0,'forest'],['koala','코알라','🐨',2500000,3,7,0,0,'forest'],
 ['deer','사슴','🦌',800000,3,4,0,0,'forest'],['owl','부엉이','🦉',600000,3,5,0,0,'forest'],['raccoon','너구리','🦝',500000,3,4,0,0,'forest'],
 ['kangaroo','캥거루','🦘',1800000,4,6,0,0,'desert'],['camel','낙타','🐫',1500000,4,5,0,0,'desert'],['eagle','독수리','🦅',1200000,3,6,0,0,'desert'],
 ['penguin','펭귄','🐧',1800000,3,8,0,1,'snow'],['mammoth','매머드','🦣',18000000,5,10,0,0,'snow'],
 ['dolphin','돌고래','🐬',5000000,5,9,0,1,'water'],['whale','고래','🐋',15000000,5,10,0,1,'water'],['seal','물개','🦭',1800000,3,7,0,1,'water'],
 ['otter','수달','🦦',1200000,3,7,0,1,'water'],['turtle','바다거북','🐢',900000,3,5,0,1,'water'],['octo','문어','🐙',900000,3,5,0,1,'water'],
 ['flamingo','홍학','🦩',900000,3,6,0,1,'swamp'],['frog','개구리','🐸',200000,3,3,0,1,'swamp'],
 ['peacock','공작','🦚',800000,3,6,0,0,'farm'],['llama','라마','🦙',1000000,3,5,0,0,'farm'],['horse','말','🐎',900000,4,4,0,0,'farm'],
 ['cow','젖소','🐄',500000,4,3,0,0,'farm'],['pig','돼지','🐖',300000,3,3,0,0,'farm'],['sheep','양','🐑',300000,3,3,0,0,'farm'],
 ['goat','염소','🐐',300000,3,3,0,0,'farm'],['rabbit','토끼','🐇',200000,3,4,0,0,'farm'],['hedgehog','고슴도치','🦔',400000,3,4,0,0,'farm'],
 ['brachio','브라키오사우루스','🦕',18000000,5,10,0,0,'jungle'],['unicorn','유니콘','🦄',30000000,4,10,0,0,'farm'],
].map(a=>({id:a[0],n:a[1],e:a[2],cost:a[3],s:a[4],ap:a[5],pred:!!a[6],aq:!!a[7],hab:a[8],kind:'pen',w:a[4],h:a[4]}));
const DECO=[
 ['tree','둥근 나무','🌳',30000],['pine','소나무','🌲',30000],['palm','야자수','🌴',50000],['cherry','벚꽃나무','🌸',60000],
 ['flower','꽃밭','🌷',20000],['bush','덤불','🌿',15000],['fountain','분수','⛲',400000,2],['statue','동상','🗽',300000],
].map(a=>({id:a[0],n:a[1],e:a[2],cost:a[3],w:a[4]||1,h:a[4]||1,kind:'deco'}));
const PADD=[['bench','벤치','🪑',50000],['bin','쓰레기통','🗑️',40000],['lamp','가로등','💡',30000]].map(a=>({id:a[0],n:a[1],e:a[2],cost:a[3]}));
const LAND={path:15000,water:20000,grass:10000};
const STAFF_T={
 janitor:{n:'미화원',e:'🧹',wage:2200000,col:0x2e9e4f,desc:'쓰레기·구토 청소, 쓰레기통 비우기'},
 mech:{n:'수리공',e:'🔧',wage:2800000,col:0x2d4f9e,desc:'고장 수리, 정기 점검'},
 ent:{n:'인형탈',e:'🐻',wage:2400000,col:0xff8a3d,desc:'근처 손님 기분 UP, 줄 서기 짜증 DOWN'},
};
const MASCOTS=['🐻','🐰','🐼','🐯','🐸','🦁','🐶','🐱','🐷','🐨'];
const ADS=[
 ['flyer','전단지 배포','📄',300000,5,.25],['news','신문 광고','📰',800000,7,.4],['radio','라디오 광고','📻',1500000,8,.55],
 ['mag','잡지 광고','📖',1200000,12,.45],['web','인터넷 광고','💻',2500000,10,.8],['sns','SNS 인플루언서','📱',3500000,8,1.0],
 ['board','옥외 전광판','🪧',2000000,20,.35],['tv','TV 광고','📺',6000000,10,1.5],
].map(a=>({id:a[0],n:a[1],e:a[2],cost:a[3],days:a[4],buff:a[5]}));
SHOPS.push({id:'umbrella',n:'우산 가게',e:'☂️',k:'gift',cost:200000,price:6000,fx:{h:4,umb:1},col:0x3b6cff,w:1,h:1,kind:'shop'});
STAFF_T.guard={n:'경비원',e:'👮',wage:2300000,col:0x22305a,desc:'기물 파손 막기, 화난 손님 진정'};
// 직접 트랙을 까는 놀이기구
const CTRACK={
 steel:{n:'스틸 코스터',e:'🎢',m:'steel',tr:'coaster-train',fr:'coaster-train-front',cars:5,loop:1,steep:1,piece:45000,cost:900000,cap:20,cat:'coaster',price:6000},
 wood:{n:'나무 코스터',e:'🪵',m:'wood',tr:'coaster-train-wooden',fr:'coaster-train-wooden',cars:5,loop:0,steep:1,piece:38000,cost:800000,cap:20,cat:'coaster',price:5500},
 hang:{n:'인버티드 코스터',e:'🦇',m:'hanging',tr:'coaster-train-hanging',fr:'coaster-train-hanging',cars:6,loop:1,steep:1,piece:60000,cost:1300000,cap:12,cat:'coaster',price:7000,hang:1},
 mouse:{n:'와일드 마우스',e:'🐭',m:'mouse',tr:'coaster-train-safety',fr:'coaster-train-safety',cars:2,loop:0,steep:1,piece:30000,cost:600000,cap:8,cat:'coaster',price:4500},
 mono:{n:'모노레일',e:'🚝',m:'monorail',tr:'train-monorail',fr:'train-monorail',cars:3,loop:0,steep:0,piece:28000,cost:700000,cap:18,cat:'gentle',price:3000},
 flume:{n:'후룸라이드',e:'🛶',m:'flume',tr:'train-log-flume',fr:'train-log-flume',cars:2,loop:0,steep:1,piece:40000,cost:900000,cap:8,cat:'water',price:5000},
};
const KTOP={steel:0.3,wood:0.3,hanging:0.4,mouse:0.1,monorail:0.2,flume:0.3};
for(const k in CTRACK){const c=CTRACK[k];RIDES.push({id:'c_'+k,ck:k,n:c.n+' (직접 만들기)',e:c.e,cat:c.cat,w:3,h:2,cost:c.cost,price:c.price,ex:0,in:0,na:0,cap:c.cap,dur:20,b:'custom',p:{},kind:'ride',custom:1})}
const START_UNL=new Set(['ride:carousel','ride:teacup','ride:ferris','ride:bumper','ride:minitrain','ride:swing','ride:haunted','ride:maze','ride:helter','ride:trampoline','ride:swanboat','ride:arcade','ride:kiddie','ride:c_wood','ride:c_mouse','ride:c_mono',
 'shop:burger','shop:hotdog','shop:popcorn','shop:drink','shop:icecream','shop:toilet','shop:info','shop:balloonshop','shop:umbrella','shop:cotton']);
const RES_CAT={gentle:'잔잔한 기구',thrill:'스릴 기구',coaster:'롤러코스터',water:'물놀이',other:'실내·공연',shop:'상점',zoo:'동물'};
const RES_LV=[[0,0,'중단'],[600000,8,'조금'],[1500000,20,'보통'],[3000000,40,'최대']];
const DEF={};[...RIDES,...SHOPS,...ANIMALS,...DECO].forEach(d=>DEF[d.kind+':'+d.id]=d);
for(const a of ANIMALS)if(a.cost<=1800000)START_UNL.add('pen:'+a.id);
const getDef=o=>o.cdef||DEF[o.kind+':'+o.type];
const resCat=d=>d.kind==='shop'?'shop':d.kind==='pen'?'zoo':d.cat;
const resCost=d=>Math.round(clamp(d.cost/50000,20,400));
const dkey=d=>d.kind+':'+d.id;
const isUnl=d=>!(d.kind in{ride:1,shop:1,pen:1})||S.unl.includes(dkey(d));

// ================================================================ 상태
let S, occ, objMap, groups=[], litter=[], gid=1, mid=1;
let litCnt, vomCnt;
const tocc=new Map();
function newState(){
 S={v:2,money:20000000,t:0,day:0,rating:420,fee:6000,share:2,terrain:new Uint8Array(N*N),path:new Uint8Array(N*N),padd:new Array(N*N).fill(null),bin:new Float32Array(N*N),pbroken:new Uint8Array(N*N),own:new Uint8Array(N*N),
  objs:[],nid:1,staff:[],ads:[],fin:{cur:blankFin(),hist:[]},goals:{},stats:{total:0,deaths:0,vomit:0,left:0,vandal:0},deathHeat:0,speed:1,log:[],won:false,
  loan:0,loanMax:150000000,landBought:0,res:{lv:1,pts:0,cur:null,cats:Object.keys(RES_CAT)},unl:[...START_UNL],weather:{k:'sun',left:3},showMoney:true,sound:false};
}
function blankFin(){return{fee:0,ride:0,shop:0,etc:0,build:0,land:0,wage:0,upkeep:0,goods:0,ads:0,research:0,train:0,interest:0}}
const FIN_L={fee:'입장료',ride:'놀이기구',shop:'상점 판매',etc:'기타',build:'건설',land:'토지 구매',wage:'급여',upkeep:'운영·사육비',goods:'재료비',ads:'광고',research:'연구비',train:'교육',interest:'대출 이자'};
const INC_K=['fee','ride','shop','etc'],EXP_K=['build','land','wage','upkeep','goods','ads','research','train','interest'];
function earn(k,v){S.money+=v;S.fin.cur[k]+=v}
function spend(k,v){S.money-=v;S.fin.cur[k]+=v}
function canPay(v){if(S.money>=v)return true;toast('💸 돈이 부족해요! ('+won(v)+' 필요) · 재정 창에서 대출 가능','bad');return false}

// ================================================================ 3D 셋업
const cv=$('cv');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9fd4f5);
scene.fog=new THREE.Fog(0x9fd4f5,70,160);
const camera=new THREE.PerspectiveCamera(45,1,0.1,400);
scene.add(new THREE.HemisphereLight(0xdff3ff,0x4a7a3a,0.85));
const sun=new THREE.DirectionalLight(0xfff2dc,1.6);
sun.position.set(N/2+22,40,N/2+14);sun.target.position.set(N/2,0,N/2);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:120});sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.02;
scene.add(sun,sun.target);

const matCache=new Map();
function M(c,o){const k=c+(o?JSON.stringify(o):'');let m=matCache.get(k);if(!m){m=new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));matCache.set(k,m)}return m}
function mesh(geo,c,o){const m=new THREE.Mesh(geo,typeof c==='object'&&c.isMaterial?c:M(c,o));m.castShadow=true;m.receiveShadow=true;return m}
function box(p,w,h,d,c,x=0,y=0,z=0){const m=mesh(new THREE.BoxGeometry(w,h,d),c);m.position.set(x,y+h/2,z);p&&p.add(m);return m}
function cyl(p,rt,rb,h,c,x=0,y=0,z=0,seg=14){const m=mesh(new THREE.CylinderGeometry(rt,rb,h,seg),c);m.position.set(x,y+h/2,z);p&&p.add(m);return m}
function beam(p,a,b,t,c){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b);const d=B.clone().sub(A);const m=mesh(new THREE.BoxGeometry(t,d.length(),t),c);m.position.copy(A).add(B).multiplyScalar(0.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());p&&p.add(m);return m}
function sph(p,r,c,x=0,y=0,z=0,seg=12){const m=mesh(new THREE.SphereGeometry(r,seg,Math.max(6,seg*0.7|0)),c);m.position.set(x,y,z);p&&p.add(m);return m}
function cone(p,r,h,c,x=0,y=0,z=0,seg=14){const m=mesh(new THREE.ConeGeometry(r,h,seg),c);m.position.set(x,y+h/2,z);p&&p.add(m);return m}

const texCache=new Map();
function emojiTex(e){let t=texCache.get(e);if(t)return t;const s=128,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d');
 x.font=`${s*0.78}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Segoe UI Symbol",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(e,s/2,s/2+s*0.06);
 t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;texCache.set(e,t);return t}
const texCacheF=new Map();
function emojiTexF(e){let t=texCacheF.get(e);if(t)return t;const src=emojiTex(e).image;const c=document.createElement('canvas');c.width=c.height=src.width;const x=c.getContext('2d');x.translate(c.width,0);x.scale(-1,1);x.drawImage(src,0,0);t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;texCacheF.set(e,t);return t}
const spMatCache=new Map();
function emojiSprite(e,s,own){let m;if(own)m=new THREE.SpriteMaterial({map:emojiTex(e),transparent:true,depthWrite:false});else{m=spMatCache.get(e);if(!m){m=new THREE.SpriteMaterial({map:emojiTex(e),transparent:true,depthWrite:false});spMatCache.set(e,m)}}
 const sp=new THREE.Sprite(m);sp.scale.set(s,s,1);return sp}
function textSprite(txt,bg,fg='#fff',h=0.4){const c=document.createElement('canvas');const x=c.getContext('2d');x.font='800 44px "Gothic A1",sans-serif';const w=Math.ceil(x.measureText(txt).width)+36;c.width=w;c.height=64;
 x.font='800 44px "Gothic A1",sans-serif';x.fillStyle=bg;x.beginPath();x.roundRect(0,0,w,64,18);x.fill();x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,34);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));sp.scale.set(h*w/64,h,1);return sp}

// 지면
function canvasTex(sz,draw,rep){const c=document.createElement('canvas');c.width=c.height=sz;draw(c.getContext('2d'),sz);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep)}t.anisotropy=4;return t}
const grassT=canvasTex(2048,(x,s)=>{x.fillStyle='#62b04a';x.fillRect(0,0,s,s);for(let i=0;i<42000;i++){x.fillStyle=`hsl(${92+rnd()*26},${42+rnd()*18}%,${30+rnd()*20}%)`;x.fillRect(rnd()*s,rnd()*s,2,2+rnd()*4)}
 x.strokeStyle='rgba(0,40,0,.06)';x.lineWidth=1.5;for(let i=0;i<=N;i++){const p=i*s/N;x.beginPath();x.moveTo(p,0);x.lineTo(p,s);x.stroke();x.beginPath();x.moveTo(0,p);x.lineTo(s,p);x.stroke()}});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(N,N),new THREE.MeshLambertMaterial({map:grassT}));
ground.rotation.x=-Math.PI/2;ground.position.set(N/2,0,N/2);ground.receiveShadow=true;scene.add(ground);
const outT=canvasTex(512,(x,s)=>{x.fillStyle='#4f9a3d';x.fillRect(0,0,s,s);for(let i=0;i<5000;i++){x.fillStyle=`hsl(${95+rnd()*20},40%,${26+rnd()*14}%)`;x.fillRect(rnd()*s,rnd()*s,3,3)}},60);
const outer=new THREE.Mesh(new THREE.PlaneGeometry(520,520),new THREE.MeshLambertMaterial({map:outT}));outer.rotation.x=-Math.PI/2;outer.position.set(N/2,-0.02,N/2);outer.receiveShadow=true;scene.add(outer);
box(scene,8,0.02,46,0x555a60,GX+0.5,-0.01,N+23);box(scene,0.3,0.03,46,0xf2f2f2,GX+0.5,-0.005,N+23).castShadow=false;box(scene,110,0.02,6,0x555a60,GX+0.5,-0.01,N+7);
const dummy=new THREE.Object3D();

// ---------------- Kenney 모델 (CC0, www.kenney.nl)
const KD=window.TP_MODELS;
const b64=s=>{const a=atob(s),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);return u.buffer};
const kTex=new THREE.TextureLoader().load(KD.tex);kTex.flipY=false;kTex.colorSpace=THREE.SRGBColorSpace;
const kMat=new THREE.MeshLambertMaterial({map:kTex});
const kGeoC=new Map();
function kGeo(n,rotY=0){const key=n+'|'+rotY;let g=kGeoC.get(key);if(g)return g;const m=KD.m[n];g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(b64(m.p)),3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b64(m.n)),3,true));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(b64(m.u)),2));
 g.setIndex(new THREE.BufferAttribute(m.w===2?new Uint16Array(b64(m.i)):new Uint32Array(b64(m.i)),1));if(rotY)g.rotateY(rotY);g.computeBoundingSphere();kGeoC.set(key,g);return g}
function kMesh(n,p,x=0,y=0,z=0,ry=0,s=1){const m=new THREE.Mesh(kGeo(n),kMat);m.position.set(x,y,z);m.rotation.y=ry;if(s!==1)m.scale.setScalar(s);m.castShadow=true;m.receiveShadow=true;p&&p.add(m);return m}

// ---------------- 길 (Kenney 길 조각 자동 연결)
const PV=['straight','corner','split','crossing'],PSY=0.4;
const pathIM={path:{},queue:{}};
for(const k of['path','queue'])for(const v of PV){const im=new THREE.InstancedMesh(kGeo(k+'-'+v),kMat,N*N);im.count=0;im.receiveShadow=true;scene.add(im);pathIM[k][v]=im}
function pathVar(x,z,type){const me=idx(x,z);const nb=(X,Z)=>{if(!inb(X,Z))return type===1&&X===GX&&Z===N;const n=idx(X,Z),v=S.path[n];if(type===1)return v===1||v===2&&qPairs.has(me*N*N+n);return v===2||v===1&&qPairs.has(n*N*N+me)};
 const n=nb(x,z-1),e=nb(x+1,z),s=nb(x,z+1),w=nb(x-1,z);const c=n+e+s+w;
 if(c===4)return['crossing',0];if(c===3)return['split',!e?0:!n?1:!w?2:3];
 if(c===2){if(n&&s)return['straight',0];if(e&&w)return['straight',1];if(s&&w)return['corner',0];if(e&&s)return['corner',1];if(n&&e)return['corner',2];return['corner',3]}
 return['straight',(e||w)?1:0]}
let qPairs=new Set();
const waterMat=new THREE.MeshLambertMaterial({color:0x2f8fe0,transparent:true,opacity:0.88,emissive:0x0a2a55});
const waterMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,0.05,1).translate(0,-0.02,0),waterMat,N*N);waterMesh.count=0;waterMesh.receiveShadow=true;scene.add(waterMesh);
const bankMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,0.02,1).translate(0,-0.06,0),M(0x1d4f80),N*N);bankMesh.count=0;scene.add(bankMesh);
let pathCount=0;
function rebuildGround(){if(typeof rebuildLists==='function'&&S.objs)rebuildLists();const cnt={path:{},queue:{}};for(const k in cnt)for(const v of PV)cnt[k][v]=0;let w=0;pathCount=0;
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){const i=idx(x,z);const pv=S.path[i];
  if(pv){const k=pv===2?'queue':'path';const[v,r]=pathVar(x,z,pv);dummy.position.set(x+.5,0,z+.5);dummy.rotation.set(0,r*Math.PI/2,0);dummy.scale.set(1,PSY,1);dummy.updateMatrix();pathIM[k][v].setMatrixAt(cnt[k][v]++,dummy.matrix);if(pv===1)pathCount++}
  if(S.terrain[i]===1){dummy.position.set(x+.5,0,z+.5);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();waterMesh.setMatrixAt(w,dummy.matrix);bankMesh.setMatrixAt(w,dummy.matrix);w++}}
 for(const k in cnt)for(const v of PV){const im=pathIM[k][v];im.count=cnt[k][v];im.instanceMatrix.needsUpdate=true}
 waterMesh.count=w;bankMesh.count=w;waterMesh.instanceMatrix.needsUpdate=true;bankMesh.instanceMatrix.needsUpdate=true;dummy.scale.set(1,1,1);dummy.rotation.set(0,0,0)}

// ---------------- 땅 소유 (판매 중인 땅은 어둡게) + 울타리
const landMat=new THREE.MeshBasicMaterial({color:0x10213a,transparent:true,opacity:0.38,depthWrite:false});
const landIM=new THREE.InstancedMesh(new THREE.PlaneGeometry(CH,CH).rotateX(-Math.PI/2),landMat,NCH*NCH);landIM.count=0;landIM.renderOrder=2;scene.add(landIM);
const fenceRail=new THREE.InstancedMesh(new THREE.BoxGeometry(1,0.06,0.06),M(0x9a6a3a),3200),fencePost=new THREE.InstancedMesh(new THREE.BoxGeometry(0.1,0.7,0.1).translate(0,0.35,0),M(0x7a5230),1700);
fenceRail.castShadow=fencePost.castShadow=true;scene.add(fenceRail,fencePost);
const landSigns=[];
function owned(x,z){return inb(x,z)&&S.own[idx(x,z)]===1}
function chunkOwned(cx,cz){return owned(cx*CH,cz*CH)}
function rebuildLand(){let k=0;for(let cz=0;cz<NCH;cz++)for(let cx=0;cx<NCH;cx++){if(chunkOwned(cx,cz))continue;dummy.position.set(cx*CH+CH/2,0.03,cz*CH+CH/2);dummy.updateMatrix();landIM.setMatrixAt(k++,dummy.matrix)}landIM.count=k;landIM.instanceMatrix.needsUpdate=true;
 let r=0,p=0;const seg=(x,z,horiz)=>{for(const y of[0.25,0.55]){dummy.position.set(horiz?x+0.5:x,y,horiz?z:z+0.5);dummy.rotation.set(0,horiz?0:Math.PI/2,0);dummy.updateMatrix();if(r<3200)fenceRail.setMatrixAt(r++,dummy.matrix)}dummy.rotation.set(0,0,0);dummy.position.set(x,0,z);dummy.updateMatrix();if(p<1700)fencePost.setMatrixAt(p++,dummy.matrix)};
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){if(!owned(x,z))continue;if(!owned(x,z-1))seg(x,z,true);if(!owned(x,z+1)&&!(z===N-1&&x===GX))seg(x,z+1,true);if(!owned(x-1,z))seg(x,z,false);if(!owned(x+1,z))seg(x+1,z,false)}
 fenceRail.count=r;fencePost.count=p;fenceRail.instanceMatrix.needsUpdate=true;fencePost.instanceMatrix.needsUpdate=true}
function landPrice(){return 2500000+S.landBought*1500000}
function showLandSigns(on){for(const s of landSigns)scene.remove(s);landSigns.length=0;if(!on)return;for(let cz=0;cz<NCH;cz++)for(let cx=0;cx<NCH;cx++){if(chunkOwned(cx,cz))continue;const sp=textSprite('🏷️ '+wonS(landPrice()),'#2a3b66','#ffe14a',0.7);sp.position.set(cx*CH+CH/2,1.2,cz*CH+CH/2);scene.add(sp);landSigns.push(sp)}}
function buyChunk(cx,cz){if(cx<0||cz<0||cx>=NCH||cz>=NCH)return;if(chunkOwned(cx,cz)){toast('이미 공원 땅이에요');return}
 const adj=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>cx+a>=0&&cz+b>=0&&cx+a<NCH&&cz+b<NCH&&chunkOwned(cx+a,cz+b));if(!adj){toast('공원 땅과 붙어 있는 땅만 살 수 있어요','bad');return}
 const pr=landPrice();if(!canPay(pr))return;spend('land',pr);S.landBought++;for(let z=cz*CH;z<cz*CH+CH;z++)for(let x=cx*CH;x<cx*CH+CH;x++)S.own[idx(x,z)]=1;rebuildLand();showLandSigns(tool==='land');toast('🏞️ 땅을 샀어요! ('+won(pr)+')','good');sfx('build')}

// ---------------- 정문 + 바깥 나무
(function staticScene(){
 const g=new THREE.Group();g.position.set(GX+.5,0,N);kMesh('park-entrance',g,0,0,0,0,1.25);const t=textSprite('🎡 꿈의 놀이공원','#ffcf3f','#5a2a00',0.55);t.position.set(0,3.7,0.4);g.add(t);scene.add(g);
 const tr=[kGeo('tree'),kGeo('tree-large')].map(gg=>{const im=new THREE.InstancedMesh(gg,kMat,260);im.castShadow=true;im.count=0;scene.add(im);return im});
 for(let i=0;i<700;i++){const a=rnd()*Math.PI*2,r=R(N*0.55,N*1.4);const x=N/2+Math.cos(a)*r,z=N/2+Math.sin(a)*r;if(x>-1.5&&x<N+1.5&&z>-1.5&&z<N+1.5)continue;if(Math.abs(x-GX)<8&&z>N)continue;
  const im=tr[i%2];if(im.count>=260)continue;const s=R(1.1,2.0);dummy.position.set(x,0,z);dummy.scale.set(s,s,s);dummy.rotation.y=rnd()*6;dummy.updateMatrix();im.setMatrixAt(im.count++,dummy.matrix)}
 dummy.scale.set(1,1,1);dummy.rotation.set(0,0,0);
})();

// ---------------- 비
const RAINN=1600,rainGeo=new THREE.BufferGeometry(),rp=new Float32Array(RAINN*6);rainGeo.setAttribute('position',new THREE.BufferAttribute(rp,3));
const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xc8dcff,transparent:true,opacity:0.55}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
const rainD=[];for(let i=0;i<RAINN;i++)rainD.push([R(-28,28),R(0,22),R(-28,28)]);
function updRain(dt){if(!rain.visible)return;for(let i=0;i<RAINN;i++){const d=rainD[i];d[1]-=dt*20;if(d[1]<0){d[1]+=22;d[0]=R(-28,28);d[2]=R(-28,28)}const x=cam.tx+d[0],z=cam.tz+d[2];const o=i*6;rp[o]=x;rp[o+1]=d[1];rp[o+2]=z;rp[o+3]=x+0.04;rp[o+4]=d[1]+0.55;rp[o+5]=z}rainGeo.attributes.position.needsUpdate=true}
const SKY={sun:new THREE.Color(0x9fd4f5),cloud:new THREE.Color(0xb7c6d2),rain:new THREE.Color(0x7d8b99)};
function applyWeather(){const k=S.weather.k;scene.background.copy(SKY[k]);scene.fog.color.copy(SKY[k]);sun.intensity=k==='sun'?1.6:k==='cloud'?1.1:0.75;rain.visible=k==='rain'}
// 하이라이트/그리드
const hiMat=new THREE.MeshBasicMaterial({color:0x5fd16a,transparent:true,opacity:0.45,depthWrite:false});
const hiMesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),hiMat);hiMesh.rotation.x=-Math.PI/2;hiMesh.visible=false;hiMesh.renderOrder=3;scene.add(hiMesh);
const grid=new THREE.GridHelper(N,N,0xffffff,0xffffff);grid.position.set(N/2,0.07,N/2);grid.material.transparent=true;grid.material.opacity=0.18;grid.visible=false;scene.add(grid);
const selBox=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),new THREE.LineBasicMaterial({color:0xffcf3f}));selBox.visible=false;scene.add(selBox);
const selRing=new THREE.Mesh(new THREE.RingGeometry(0.16,0.24,20),new THREE.MeshBasicMaterial({color:0xffcf3f,side:THREE.DoubleSide,depthWrite:false}));selRing.rotation.x=-Math.PI/2;selRing.visible=false;scene.add(selRing);

// ================================================================ 모델 빌더
const BRIGHT=[0xff4f6d,0xffc21a,0x2b9bff,0x35d07a,0xa25bff,0xff8a2b,0x18c8c0,0xff6fd0];
const MB={};
MB.carousel=(w,h,p)=>{const g=new THREE.Group(),r=Math.min(w,h)/2-0.15;cyl(g,r,r+0.05,0.25,0xe9dcc0,0,0,0,28);const rot=new THREE.Group();g.add(rot);
 cyl(rot,0.22,0.22,2.1,0xffe08a,0,0.25,0);cyl(rot,r+0.12,r+0.12,0.2,0xffffff,0,2.1,0,24);
 for(let i=0;i<16;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(r+0.2,1.0,4,1,false,i/16*6.283,6.283/16),M(i%2?p.col:0xffffff));c.position.y=2.8;c.castShadow=true;rot.add(c)}
 for(let i=0;i<16;i++){const c=new THREE.Mesh(new THREE.CylinderGeometry(r+0.13,r+0.13,0.32,2,1,true,i/16*6.283,6.283/16),M(i%2?0xffffff:p.col,{side:THREE.DoubleSide}));c.position.y=2.15;rot.add(c)}sph(rot,0.15,0xffcf3f,0,3.4,0);
 const hs=[];for(let i=0;i<8;i++){const a=i/8*6.283,hg=new THREE.Group();hg.position.set(Math.cos(a)*(r-0.45),0.8,Math.sin(a)*(r-0.45));hg.rotation.y=-a;
  cyl(hg,0.025,0.025,1.6,0xd8d8d8,0,-0.45,0,6);const c=BRIGHT[i%8];box(hg,0.16,0.2,0.5,c,0,-0.1,0);box(hg,0.12,0.22,0.12,c,0,0.02,0.25);box(hg,0.04,0.25,0.04,0xffffff,0.05,-0.32,0.18);box(hg,0.04,0.25,0.04,0xffffff,-0.05,-0.32,-0.18);rot.add(hg);hs.push(hg)}
 g.userData.anim=(ph,sp)=>{rot.rotation.y=ph*0.9;hs.forEach((x,i)=>x.position.y=0.8+Math.sin(ph*3+i*1.4)*0.14*sp)};return g};
MB.teacups=(w,h)=>{const g=new THREE.Group(),r=Math.min(w,h)/2-0.15;cyl(g,r,r,0.15,0xf4e3ff,0,0,0,28);const plate=new THREE.Group();plate.position.y=0.15;g.add(plate);cyl(plate,r-0.1,r-0.1,0.06,0xb06cff,0,0,0,28);
 const cups=[];for(let i=0;i<4;i++){const a=i/4*6.283,c=new THREE.Group();c.position.set(Math.cos(a)*r*0.5,0.06,Math.sin(a)*r*0.5);const col=BRIGHT[i*2];cyl(c,0.42,0.3,0.45,col,0,0,0,16);cyl(c,0.36,0.36,0.02,0xffffff,0,0.44,0,16);
  const hd=mesh(new THREE.TorusGeometry(0.12,0.035,6,12),col);hd.position.set(0.45,0.25,0);c.add(hd);plate.add(c);cups.push(c)}
 cyl(plate,0.2,0.3,0.5,0xffcf3f);cone(plate,0.5,0.5,0xff6fa8,0,0.5,0,12);
 g.userData.anim=(ph,sp)=>{plate.rotation.y=ph*0.7;cups.forEach((c,i)=>c.rotation.y=ph*(i%2?2.4:-2.0))};return g};
MB.ferris=(w,h)=>{const g=new THREE.Group(),Rr=w/2+0.25,cy=Rr+0.6;box(g,w-0.2,0.15,h-0.2,0xdcdcdc);
 for(const s of[-1,1]){const l1=box(g,0.14,cy*1.12,0.14,0xeeeeee,0,0,s*0.55);l1.rotation.z=0.35;l1.position.x=-cy*0.19;const l2=box(g,0.14,cy*1.12,0.14,0xeeeeee,0,0,s*0.55);l2.rotation.z=-0.35;l2.position.x=cy*0.19}
 const wh=new THREE.Group();wh.position.set(0,cy,0);g.add(wh);for(const s of[-0.4,0.4]){const t=mesh(new THREE.TorusGeometry(Rr,0.06,6,40),0xff4f6d);t.position.z=s;wh.add(t);const t2=mesh(new THREE.TorusGeometry(Rr*0.55,0.04,6,30),0xffc21a);t2.position.z=s;wh.add(t2)}
 for(let i=0;i<12;i++){const sp=box(null,0.05,Rr,0.05,0xffffff);sp.geometry.translate(0,0,0);sp.position.set(0,0,0);const gp=new THREE.Group();gp.rotation.z=i/12*6.283;const s1=box(gp,0.05,Rr,0.05,0xffffff,0,0,0.4);const s2=box(gp,0.05,Rr,0.05,0xffffff,0,0,-0.4);wh.add(gp)}
 cyl(wh,0.2,0.2,1.0,0x888888).rotation.x=Math.PI/2;
 const gon=[];for(let i=0;i<12;i++){const a=i/12*6.283,gg=new THREE.Group();gg.position.set(Math.cos(a)*Rr,Math.sin(a)*Rr,0);const c=BRIGHT[i%8];box(gg,0.36,0.32,0.5,c,0,-0.45,0);box(gg,0.4,0.05,0.54,0xffffff,0,-0.13,0);cyl(gg,0.015,0.015,0.3,0x999999,0,-0.15,0,4);wh.add(gg);gon.push(gg)}
 g.userData.anim=(ph)=>{wh.rotation.z=-ph*0.25;gon.forEach(x=>x.rotation.z=ph*0.25)};return g};
MB.pendulum=(w,h,p)=>{const g=new THREE.Group();box(g,w-0.2,0.12,h-0.2,0xcfc6b8);const H=p.style==='disk'?4.2:p.style==='carpet'?2.6:3.4;
 for(const s of[-1,1]){const zz=s*(h/2-0.3);beam(g,[-H*0.42,0,zz],[0,H,zz*0.8],0.13,0x9aa3b3);beam(g,[H*0.42,0,zz],[0,H,zz*0.8],0.13,0x9aa3b3);beam(g,[-H*0.21,H/2,zz*0.9],[H*0.21,H/2,zz*0.9],0.08,0x9aa3b3)}
 const axle=cyl(g,0.12,0.12,h-0.4,0x777777,0,H,0);axle.rotation.x=Math.PI/2;axle.position.y=H;
 const arm=new THREE.Group();arm.position.y=H;g.add(arm);let disk=null,carpet=null;
 if(p.style==='ship'){const L=H-0.7;box(arm,0.12,L,0.12,0xffc21a,0,-L,-0.3);box(arm,0.12,L,0.12,0xffc21a,0,-L,0.3);const ship=new THREE.Group();ship.position.y=-L-0.3;arm.add(ship);
  box(ship,3.2,0.55,1.1,0x8a4a1e,0,-0.3,0);box(ship,0.6,0.8,1.0,0x8a4a1e,1.75,-0.15,0).rotation.z=0.5;box(ship,0.6,0.8,1.0,0x8a4a1e,-1.75,-0.15,0).rotation.z=-0.5;box(ship,3.0,0.08,1.12,0xffcf3f,0,0.2,0);
  for(let i=-2;i<=2;i++)box(ship,0.08,0.3,1.0,0x5a2a0a,i*0.6,0.25,0);const fl=emojiSprite('🏴‍☠️',0.8);fl.position.set(0,1.3,0);ship.add(fl);box(ship,0.06,1.2,0.06,0x5a2a0a,0,0.2,0)}
 else if(p.style==='disk'){const L=H-0.9;box(arm,0.28,L,0.28,0xff4f6d,0,-L,0);disk=new THREE.Group();disk.position.y=-L-0.1;arm.add(disk);cyl(disk,1.3,1.1,0.3,0x2b9bff,0,0,0,20);for(let i=0;i<10;i++){const a=i/10*6.283;box(disk,0.22,0.35,0.22,BRIGHT[i%8],Math.cos(a)*1.05,0.3,Math.sin(a)*1.05)}}
 else{const L=1.4;for(const s of[-1,1])box(arm,0.1,L,0.1,0x2b9bff,s*1.0,-L,0);carpet=new THREE.Group();g.add(carpet);box(carpet,2.6,0.18,1.3,0xa25bff,0,0,0);box(carpet,2.6,0.05,1.3,0xffc21a,0,0.18,0);for(let i=-3;i<=3;i++)box(carpet,0.18,0.25,0.18,0xff4f6d,i*0.35,0.2,0.4)}
 g.userData.anim=(ph,sp)=>{const amp=p.style==='disk'?1.9:p.style==='carpet'?Math.PI:1.25;let a;
  if(p.style==='carpet'){a=ph*1.4*sp;arm.rotation.z=a;carpet.position.set(Math.sin(a)*1.4,H-Math.cos(a)*1.4-0.1,0)}
  else{a=Math.sin(ph*1.15)*amp*sp;arm.rotation.z=a;if(disk)disk.rotation.y=ph*1.5}};
 if(carpet)carpet.position.set(0,H-1.5,0);return g};
MB.tower=(w,h,p)=>{const g=new THREE.Group(),H=p.h;cyl(g,1.3,1.4,0.25,0xcfc6b8,0,0,0,20);cyl(g,0.32,0.4,H,p.style==='obs'?0xf0f0f0:0xff4f6d,0,0.25,0,12);cone(g,0.45,0.8,0xffcf3f,0,H+0.25,0,12);
 for(let y=1;y<H;y+=1.4){cyl(g,0.42,0.42,0.08,0xffffff,0,y,0,12)}
 const car=new THREE.Group();g.add(car);let fig=null,rope=null;
 if(p.style==='drop'){cyl(car,0.95,0.95,0.35,0x2b9bff,0,0,0,18);for(let i=0;i<8;i++){const a=i/8*6.283;box(car,0.24,0.38,0.24,BRIGHT[i%8],Math.cos(a)*0.95,-0.38,Math.sin(a)*0.95)}}
 else if(p.style==='obs'){const t=mesh(new THREE.CylinderGeometry(1.05,1.05,0.7,20,1,true),M(0x8fe0ff,{transparent:true,opacity:0.6,side:THREE.DoubleSide}));t.position.y=0.35;car.add(t);cyl(car,1.1,1.1,0.12,0xffc21a,0,0,0,20);cyl(car,1.1,1.1,0.12,0xffc21a,0,0.7,0,20)}
 else{const armB=box(g,1.8,0.18,0.18,0x4a4f5a,0.9,H-0.3,0);fig=new THREE.Group();g.add(fig);box(fig,0.16,0.3,0.12,0xff4f6d,0,0,0);sph(fig,0.09,0xffd2a8,0,-0.08,0);
  rope=mesh(new THREE.CylinderGeometry(0.015,0.015,1,4),0x222222);g.add(rope);box(g,1.6,0.3,1.6,0x2b9bff,1.6,0,0)}
 g.userData.anim=(ph,sp,t)=>{if(p.style==='drop'){const c=(ph*0.12)%1;let y;if(c<0.65)y=0.5+(H-1.4)*(c/0.65);else if(c<0.75)y=H-0.9;else if(c<0.82)y=lerp(H-0.9,0.5,(c-0.75)/0.07);else y=0.5;car.position.y=sp>0.05||car.position.y>0.6?y:0.5}
  else if(p.style==='obs'){car.position.y=0.5+(H-2)*(0.5-0.5*Math.cos(ph*0.3));car.rotation.y=ph*0.3}
  else{const c=(ph*0.35)%1;const top=H-0.3;const y=sp>0.05?top-(top-0.6)*Math.abs(Math.sin(c*Math.PI*2.5))*Math.exp(-c*1.6)-(c<0.05?0:0):top-0.4;fig.position.set(1.7,y-0.4,0);rope.position.set(1.7,(top+y)/2,0);rope.scale.y=Math.max(0.05,top-y)}};
 if(p.style==='bungee')g.userData.anim(0,0,0);return g};
MB.swing=(w,h)=>{const g=new THREE.Group();cyl(g,1.8,1.9,0.2,0xcfc6b8,0,0,0,24);cyl(g,0.25,0.32,3.6,0xffc21a,0,0.2,0,12);const top=new THREE.Group();top.position.y=3.6;g.add(top);
 cone(top,1.6,0.8,0x2b9bff,0,0,0,24);cyl(top,1.6,1.6,0.2,0xffffff,0,-0.1,0,24);sph(top,0.18,0xff4f6d,0,0.9,0);
 const ps=[];for(let i=0;i<14;i++){const a=i/14*6.283,pv=new THREE.Group();pv.position.set(Math.cos(a)*1.35,0,Math.sin(a)*1.35);pv.rotation.y=-a;const ch=box(pv,0.02,1.8,0.02,0xbbbbbb,0,-1.8,0);box(pv,0.22,0.05,0.22,BRIGHT[i%8],0,-1.9,0);box(pv,0.04,0.2,0.22,BRIGHT[i%8],-0.1,-1.9,0);top.add(pv);ps.push(pv)}
 g.userData.anim=(ph,sp)=>{top.rotation.y=ph*1.3;top.position.y=3.6+sp*0.3;ps.forEach(x=>x.rotation.z=sp*0.75)};return g};
MB.octopus=(w,h)=>{const g=new THREE.Group();cyl(g,1.8,1.9,0.2,0xcfc6b8,0,0,0,24);const hub=new THREE.Group();g.add(hub);cyl(hub,0.5,0.7,1.6,0xa25bff,0,0.2,0,14);sph(hub,0.7,0xa25bff,0,1.9,0);sph(hub,0.12,0xffffff,0.3,2.1,0.55);sph(hub,0.12,0xffffff,-0.3,2.1,0.55);
 const arms=[];for(let i=0;i<6;i++){const a=i/6*6.283,pv=new THREE.Group();pv.position.set(0,1.5,0);pv.rotation.y=-a;const L=box(pv,1.6,0.14,0.14,0xa25bff,0.8,0,0);const car=new THREE.Group();car.position.set(1.6,-0.6,0);pv.add(car);box(car,0.1,0.6,0.1,0xdddddd,0,0,0);cyl(car,0.38,0.3,0.4,BRIGHT[i],0,-0.2,0,12);hub.add(pv);arms.push([pv,car])}
 g.userData.anim=(ph,sp)=>{hub.rotation.y=ph*1.1;arms.forEach(([pv,car],i)=>{pv.rotation.z=Math.sin(ph*1.6+i*1.05)*0.35*sp;car.rotation.y=ph*2})};return g};
MB.topspin=(w,h)=>{const g=new THREE.Group();box(g,w-0.2,0.15,h-0.2,0xcfc6b8);for(const s of[-1,1]){box(g,0.4,2.8,0.4,0x222831,s*1.6,0,0);box(g,0.6,0.3,0.6,0xff2fd0,s*1.6,2.8,0)}
 const arm=new THREE.Group();arm.position.y=2.9;g.add(arm);for(const s of[-1,1])box(arm,0.16,1.7,0.16,0xffc21a,s*1.3,-1.7,0);const gon=new THREE.Group();gon.position.y=-1.8;arm.add(gon);box(gon,2.7,0.35,0.9,0x18c8c0,0,0,0);for(let i=0;i<6;i++)box(gon,0.3,0.4,0.3,BRIGHT[i],-1.05+i*0.42,0.35,0.15);
 g.userData.anim=(ph,sp)=>{arm.rotation.x=sp>0.02?ph*1.6:arm.rotation.x*0.95;gon.rotation.x=Math.sin(ph*2.2)*1.2*sp};return g};
MB.wheeltilt=(w,h)=>{const g=new THREE.Group();cyl(g,1.9,2.0,0.2,0xcfc6b8,0,0,0,24);box(g,0.5,1.2,0.5,0x4a4f5a,0,0.2,0);const tilt=new THREE.Group();tilt.position.y=1.6;g.add(tilt);const wh=new THREE.Group();tilt.add(wh);
 const r=mesh(new THREE.TorusGeometry(1.5,0.08,6,32),0xffc21a);r.rotation.x=Math.PI/2;wh.add(r);for(let i=0;i<10;i++){const a=i/10*6.283;box(wh,0.4,0.35,0.3,BRIGHT[i%8],Math.cos(a)*1.55,-0.15,Math.sin(a)*1.55).rotation.y=-a;const sp=box(wh,1.5,0.05,0.05,0xffffff,Math.cos(a)*0.75,0,Math.sin(a)*0.75);sp.rotation.y=-a}
 g.userData.anim=(ph,sp)=>{wh.rotation.y=ph*1.8;tilt.rotation.x=sp*1.35;tilt.position.y=1.6+sp*0.7};return g};
MB.bumper=(w,h)=>{const g=new THREE.Group();box(g,w-0.1,0.12,h-0.1,0x3a3f4a);box(g,w-0.3,0.02,h-0.3,0x555c6b,0,0.12,0);
 for(const s of[-1,1]){box(g,w-0.1,0.25,0.08,0xffc21a,0,0.12,s*(h/2-0.1));box(g,0.08,0.25,h-0.1,0xffc21a,s*(w/2-0.1),0.12,0)}
 for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])box(g,0.1,2.1,0.1,0xdddddd,sx*(w/2-0.15),0.12,sz*(h/2-0.15));const roof=box(g,w-0.1,0.08,h-0.1,0xff4f6d,0,2.2,0);roof.material=M(0xff4f6d,{transparent:true,opacity:0.85});
 const cars=[];for(let i=0;i<7;i++){const c=new THREE.Group();const col=BRIGHT[i%8];box(c,0.46,0.18,0.62,col,0,0.14,0);box(c,0.5,0.08,0.66,0x222222,0,0.12,0);box(c,0.03,1.6,0.03,0x999999,0,0.3,-0.25);sph(c,0.09,0xffd2a8,0,0.45,0.05);
  c.position.set(R(-1,1)*(w/2-0.6),0,R(-1,1)*(h/2-0.6));c.userData.v=new THREE.Vector2(R(-1,1),R(-1,1)).normalize();g.add(c);cars.push(c)}
 let last=0;g.userData.anim=(ph,sp,t,dt)=>{cars.forEach(c=>{const v=c.userData.v;c.position.x+=v.x*dt*1.4*sp;c.position.z+=v.y*dt*1.4*sp;const bx=w/2-0.5,bz=h/2-0.5;
  if(Math.abs(c.position.x)>bx){v.x*=-1;c.position.x=Math.sign(c.position.x)*bx}if(Math.abs(c.position.z)>bz){v.y*=-1;c.position.z=Math.sign(c.position.z)*bz}c.rotation.y=Math.atan2(v.x,v.y)})};return g};
MB.house=(w,h,p)=>{const g=new THREE.Group();const W=w-0.3,D=h-0.3;box(g,W,1.9,D,p.col,0,0,0);box(g,W+0.15,0.2,D+0.15,0xffffff,0,1.9,0);const r=mesh(new THREE.ConeGeometry(Math.max(W,D)*0.72,1.1,4),p.roof);r.rotation.y=Math.PI/4;r.scale.set(W/Math.max(W,D),1,D/Math.max(W,D));r.position.y=2.65;g.add(r);
 box(g,0.8,1.1,0.08,0x1a1a1a,0,0,D/2+0.02);box(g,W*0.8,0.5,0.1,0xffcf3f,0,1.35,D/2+0.04);const e=emojiSprite(p.e,1.1);e.position.set(0,3.6,0);g.add(e);
 for(const s of[-1,1])box(g,0.5,0.5,0.06,0x8fe0ff,s*W*0.32,0.8,D/2+0.02);let t0=0;g.userData.anim=(ph,sp)=>{e.position.y=3.6+Math.sin(ph*2)*0.12*sp};return g};
MB.tent=(w,h)=>{const g=new THREE.Group();const r=Math.min(w,h)/2-0.2;for(let i=0;i<16;i++){const a0=i/16*6.283;const seg=mesh(new THREE.CylinderGeometry(r,r,1.6,2,1,true,a0,6.283/16),i%2?0xffffff:0xe23b3b);seg.material=M(i%2?0xffffff:0xe23b3b,{side:THREE.DoubleSide});seg.position.y=0.8;g.add(seg)}
 for(let i=0;i<16;i++){const c=mesh(new THREE.ConeGeometry(r+0.1,1.8,16,1,true,i/16*6.283,6.283/16),0);c.material=M(i%2?0xe23b3b:0xffffff,{side:THREE.DoubleSide});c.position.y=2.5;g.add(c)}
 cyl(g,0.04,0.04,0.8,0x666666,0,3.4,0,4);const fl=box(g,0.5,0.3,0.02,0xffcf3f,0.25,3.9,0);const e=emojiSprite('🎪',1.0);e.position.set(0,4.6,0);g.add(e);box(g,1.0,1.2,0.1,0x2b1a0a,0,0,r-0.02);
 g.userData.anim=(ph)=>{fl.rotation.y=Math.sin(ph*3)*0.4};return g};
MB.maze=(w,h)=>{const g=new THREE.Group();box(g,w-0.1,0.05,h-0.1,0xc9b48a);const n=7,c=(w-0.4)/n;const hm=M(0x2f7a3a);
 const walls=[];for(let i=0;i<=n;i++)for(let j=0;j<n;j++){if(rnd()<0.45||i===0||i===n){if(!(i===n&&j===3)&&!(i===0&&j===3))walls.push([-(w-0.4)/2+i*c,-(h-0.4)/2+j*c+c/2,0])}}
 for(let i=0;i<n;i++)for(let j=0;j<=n;j++){if(rnd()<0.45||j===0||j===n)walls.push([-(w-0.4)/2+i*c+c/2,-(h-0.4)/2+j*c,1])}
 for(const[x,z,o]of walls){const m=new THREE.Mesh(new THREE.BoxGeometry(o?c+0.12:0.12,0.7,o?0.12:c+0.12),hm);m.castShadow=m.receiveShadow=true;m.position.set(x,0.37,z);g.add(m)}
 g.userData.anim=()=>{};return g};
MB.spiral=(w,h)=>{const g=new THREE.Group();for(let i=0;i<6;i++)cyl(g,0.45,0.5,0.55,i%2?0xffffff:0xff4f6d,0,i*0.55,0,12);cone(g,0.65,0.7,0xffc21a,0,3.3,0,12);
 const pts=[];for(let i=0;i<=60;i++){const a=i/60*6.283*2.2,y=3.0-i/60*2.9;pts.push(new THREE.Vector3(Math.cos(a)*0.75,y,Math.sin(a)*0.75))}const tb=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,0.17,6,false),0x2b9bff);g.add(tb);
 const f=new THREE.Group();g.add(f);box(f,0.12,0.2,0.1,0xffc21a,0,0,0);g.userData.anim=(ph,sp)=>{const c=(ph*0.4)%1;const a=c*6.283*2.2;f.position.set(Math.cos(a)*0.75,3.1-c*2.9,Math.sin(a)*0.75);f.visible=sp>0.1};return g};
MB.waterslide=(w,h)=>{const g=new THREE.Group();const pool=box(g,w-0.4,0.12,1.6,0,0,0,h/2-1.0);pool.material=M(0x38b6ff,{emissive:0x0a3355});box(g,w-0.2,0.08,1.8,0xe8e8e8,0,-0.02,h/2-1.0);
 const tw=new THREE.Group();tw.position.set(-w/2+0.8,0,-h/2+0.8);g.add(tw);for(const[a,b]of[[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]])box(tw,0.1,3.2,0.1,0xdddddd,a,0,b);box(tw,1.0,0.12,1.0,0xffc21a,0,3.2,0);cone(tw,0.8,0.6,0xff4f6d,0,3.9,0,4).rotation.y=0.785;box(tw,0.06,0.7,0.06,0xdddddd,0,3.25,0);
 const mk=(pts,c)=>{const m=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),80,0.2,8,false),c);g.add(m)};
 const x0=-w/2+0.8,z0=-h/2+0.8;mk([[x0+0.4,3.2,z0],[x0+1.6,2.6,z0-0.1],[x0+2.2,2.0,z0+0.8],[x0+1.2,1.4,z0+1.5],[x0+1.5,0.6,h/2-1.6],[x0+1.8,0.25,h/2-1.0]],0xff4fa0);
 mk([[x0+0.3,3.2,z0+0.4],[x0+0.5,2.4,z0+1.4],[x0+2.6,1.6,z0+1.2],[x0+3.2,0.9,z0+2.0],[x0+3.0,0.25,h/2-1.0]],0x35d07a);
 const sp=emojiSprite('💦',0.8);sp.position.set(0,0.6,h/2-1.0);g.add(sp);g.userData.anim=(ph,s)=>{sp.visible=s>0.3&&Math.sin(ph*4)>0;};return g};
MB.boats=(w,h,p)=>{const g=new THREE.Group();const pool=box(g,w-0.3,0.1,h-0.3,0,0,0,0);pool.material=M(0x2f9fe0,{emissive:0x0a2a55});box(g,w-0.1,0.18,0.1,0xe0e0e0,0,0,h/2-0.1);box(g,w-0.1,0.18,0.1,0xe0e0e0,0,0,-h/2+0.1);box(g,0.1,0.18,h-0.1,0xe0e0e0,w/2-0.1,0,0);box(g,0.1,0.18,h-0.1,0xe0e0e0,-w/2+0.1,0,0);
 const bs=[];for(let i=0;i<6;i++){const b=new THREE.Group();if(p.swan){box(b,0.45,0.25,0.6,0xffffff,0,0.08,0);cyl(b,0.05,0.07,0.45,0xffffff,0,0.3,0.25,6);box(b,0.07,0.06,0.12,0xffa020,0,0.75,0.32);box(b,0.42,0.12,0.15,0xff8fd0,0,0.33,-0.15)}
  else{cyl(b,0.32,0.32,0.22,BRIGHT[i%8],0,0.08,0,12);const t=mesh(new THREE.TorusGeometry(0.32,0.08,6,14),0x222222);t.rotation.x=Math.PI/2;t.position.y=0.15;b.add(t);sph(b,0.08,0xffd2a8,0,0.42,0)}
  b.userData={a:rnd()*6.28,r:R(0.3,0.95),s:R(0.4,0.8)*(rnd()<.5?-1:1)};g.add(b);bs.push(b)}
 g.userData.anim=(ph,sp,t,dt)=>{bs.forEach((b,i)=>{const u=b.userData;u.a+=dt*u.s*sp;const x=Math.cos(u.a)*u.r*(w/2-0.7),z=Math.sin(u.a)*u.r*(h/2-0.7);b.position.set(x,0.02+Math.sin(t*2+i)*0.03,z);b.rotation.y=-u.a+(u.s>0?0:Math.PI)})};return g};
MB.trampoline=(w,h)=>{const g=new THREE.Group();box(g,w-0.2,0.08,h-0.2,0x9ad06a);const ks=[];[[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]].forEach(([x,z],i)=>{cyl(g,0.55,0.55,0.25,0x2b9bff,x,0,z,16);cyl(g,0.48,0.48,0.03,0x222222,x,0.25,z,16);
 const k=new THREE.Group();k.position.set(x,0.3,z);box(k,0.14,0.22,0.1,BRIGHT[i*2],0,0.1,0);sph(k,0.08,0xffd2a8,0,0.4,0);g.add(k);ks.push(k)});
 g.userData.anim=(ph,sp)=>{ks.forEach((k,i)=>{k.position.y=0.3+Math.abs(Math.sin(ph*3+i))*0.9*sp;k.rotation.y=ph*(i%2?1:-1)})};return g};
MB.balloon=(w,h)=>{const g=new THREE.Group();cyl(g,1.2,1.2,0.12,0xcfc6b8,0,0,0,18);const b=new THREE.Group();g.add(b);box(b,0.6,0.4,0.6,0x8a5a2b,0,0,0);for(const[x,z]of[[-.28,-.28],[.28,-.28],[-.28,.28],[.28,.28]])box(b,0.03,0.75,0.03,0x555555,x,0.4,z);
 const env=new THREE.Group();env.position.y=1.9;b.add(env);for(let i=0;i<10;i++){const s=mesh(new THREE.SphereGeometry(0.95,12,10,i/10*6.283,6.283/10),i%2?0xff4f6d:0xffc21a);s.scale.y=1.2;env.add(s)}
 const rope=mesh(new THREE.CylinderGeometry(0.02,0.02,1,4),0xdddddd);g.add(rope);
 g.userData.anim=(ph,sp)=>{const y=0.15+5*(0.5-0.5*Math.cos(ph*0.35))*Math.min(1,sp*1.5+ (b.position.y>0.3?1:0));b.position.y=y;env.rotation.y=ph*0.2;rope.position.y=y/2+0.1;rope.scale.y=Math.max(0.05,y)};
 return g};

// ---- 트랙 계열
function trackShape(w,h,n,p){const a=w/2-0.75,b=h/2-0.75,pts=[];const H=p.H||0.6;const hills=p.H>=8?3:2;
 for(let i=0;i<n;i++){const u=i/n,t=Math.PI/2+u*Math.PI*2,c=Math.cos(t),s=Math.sin(t);const x=a*Math.sign(c)*Math.pow(Math.abs(c),0.55),z=b*Math.sign(s)*Math.pow(Math.abs(s),0.55);
  let y;if(p.style==='coaster'||p.style==='flume'){if(u<0.08||u>0.95)y=0.55;else if(u<0.3)y=lerp(0.55,H,(u-0.08)/0.22);else{const k=(u-0.3)/0.65;y=0.55+(H-0.55)*(1-k)*(0.55+0.45*Math.cos(k*Math.PI*2*hills))}}
  else if(p.style==='monorail')y=H;else y=0.12;pts.push(new THREE.Vector3(x,y,z))}
 const loops=p.loop||0;for(let L=0;L<loops;L++){const at=Math.floor(n*(0.52+L*0.18));const P=pts[at],Q=pts[(at+1)%n];const d=Q.clone().sub(P);d.y=0;d.normalize();const side=new THREE.Vector3(-d.z,0,d.x);const Rr=Math.min(1.5,Math.max(0.9,P.y*0.35));const add=[];const m=10;
  for(let j=1;j<m;j++){const th=j/m*Math.PI*2;add.push(P.clone().add(d.clone().multiplyScalar(Math.sin(th)*Rr+j/m*0.4)).add(new THREE.Vector3(0,Rr-Math.cos(th)*Rr,0)).add(side.clone().multiplyScalar(j/m*0.35)))}
  pts.splice(at+1,0,...add);for(let k=at+1+add.length;k<pts.length&&k<at+add.length+4;k++){pts[k].add(side.clone().multiplyScalar(0.35*(1-(k-at-add.length)/4)))}n=pts.length}
 return pts}
function frames(curve,S){const P=curve.getSpacedPoints(S);P.pop();const T=[],Rt=[],U=[];let prev=new THREE.Vector3(1,0,0);const up=new THREE.Vector3(0,1,0);
 for(let i=0;i<S;i++){const t=P[(i+1)%S].clone().sub(P[(i-1+S)%S]).normalize();T.push(t);let r=new THREE.Vector3().crossVectors(t,up);if(r.length()<0.25)r.copy(prev);else{r.normalize();if(r.dot(prev)<0&&i>0)r.negate()}prev=r;Rt.push(r);U.push(new THREE.Vector3().crossVectors(r,t).normalize())}
 return{P,T,Rt,U,S}}
function carAt(F,u,out){const S=F.S,f=((u%1)+1)%1*S,i=Math.floor(f),j=(i+1)%S,k=f-i;out.p.lerpVectors(F.P[i],F.P[j],k);out.t.lerpVectors(F.T[i],F.T[j],k).normalize();out.r.lerpVectors(F.Rt[i],F.Rt[j],k).normalize();out.u.lerpVectors(F.U[i],F.U[j],k).normalize();return out}
const _co={p:new THREE.Vector3(),t:new THREE.Vector3(),r:new THREE.Vector3(),u:new THREE.Vector3()},_mx=new THREE.Matrix4();
// ---------------- 트랙 공통: Kenney 트랙 조각을 곡선을 따라 휘어 붙임
const _fo={p:new THREE.Vector3(),t:new THREE.Vector3(),l:new THREE.Vector3(),u:new THREE.Vector3()};
function frameAt(F,s,o){const n=F.n,div=F.closed?n:n-1;let f=s/F.len*div;if(F.closed)f=((f%n)+n)%n;else f=clamp(f,0,n-1.0001);const i=Math.floor(f),j=F.closed?(i+1)%n:Math.min(i+1,n-1),k=f-i;
 o.p.lerpVectors(F.P[i],F.P[j],k);o.t.lerpVectors(F.T[i],F.T[j],k).normalize();o.l.lerpVectors(F.L[i],F.L[j],k).normalize();o.u.lerpVectors(F.U[i],F.U[j],k).normalize();return o}
function bendTrack(F,model,top){const base=kGeo('coaster-'+model+'-track');const bp=base.attributes.position.array,bn=base.attributes.normal,bu=base.attributes.uv.array,bi=base.index.array;const nv=bp.length/3;
 const segs=Math.max(1,Math.round(F.len));const sl=F.len/segs;const pos=new Float32Array(segs*nv*3),nor=new Float32Array(segs*nv*3),uv=new Float32Array(segs*nv*2),ind=new Uint32Array(segs*bi.length);const o=_fo,nn=new THREE.Vector3();
 for(let k=0;k<segs;k++){for(let v=0;v<nv;v++){const x=bp[v*3],y=bp[v*3+1]-top,z=bp[v*3+2];frameAt(F,(k+z+0.5)*sl,o);const q=(k*nv+v)*3;
   pos[q]=o.p.x+o.l.x*x+o.u.x*y;pos[q+1]=o.p.y+o.l.y*x+o.u.y*y;pos[q+2]=o.p.z+o.l.z*x+o.u.z*y;
   const nx=bn.getX(v),ny=bn.getY(v),nz=bn.getZ(v);nn.set(o.l.x*nx+o.u.x*ny+o.t.x*nz,o.l.y*nx+o.u.y*ny+o.t.y*nz,o.l.z*nx+o.u.z*ny+o.t.z*nz).normalize();nor[q]=nn.x;nor[q+1]=nn.y;nor[q+2]=nn.z;
   uv[(k*nv+v)*2]=bu[v*2];uv[(k*nv+v)*2+1]=bu[v*2+1]}
  for(let t=0;t<bi.length;t++)ind[k*bi.length+t]=bi[t]+k*nv}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(ind,1));g.computeBoundingSphere();
 const m=new THREE.Mesh(g,kMat);m.castShadow=true;m.receiveShadow=true;return m}
function trackTies(F,model,top,step){const n=Math.max(1,Math.floor(F.len/step));const im=new THREE.InstancedMesh(kGeo('coaster-'+model+'-segment'),kMat,n);const o=_fo;
 for(let i=0;i<n;i++){frameAt(F,i*step+step/2,o);_mx.makeBasis(o.l,o.u,o.t);_mx.setPosition(o.p.x-o.u.x*top,o.p.y-o.u.y*top,o.p.z-o.u.z*top);im.setMatrixAt(i,_mx)}im.castShadow=true;return im}
function trackSupports(F,model,top,side,skip){const pts=[];const o=_fo;const big=model==='wood';
 for(let s=0.5;s<F.len;s+=big?0.9:1.3){frameAt(F,s,o);if(o.u.y<0.55||o.p.y<0.45+top)continue;const x=o.p.x+o.l.x*side,z=o.p.z+o.l.z*side;const t=tileOf({x,z});if(skip&&skip(t))continue;pts.push([x,o.p.y-o.u.y*top-0.02,z,o.p.x,o.p.z])}
 const a=new THREE.InstancedMesh(kGeo(big?'support-large':'support-small'),kMat,Math.max(1,pts.length)),b=new THREE.InstancedMesh(kGeo(big?'support-large-bottom':'support-small-bottom'),kMat,Math.max(1,pts.length));
 pts.forEach((q,i)=>{dummy.rotation.set(0,0,0);dummy.position.set(q[0],0,q[2]);dummy.scale.set(0.55,Math.max(0.05,q[1]+(side?0.45:0)),0.55);dummy.updateMatrix();a.setMatrixAt(i,dummy.matrix);dummy.scale.set(0.55,0.22,0.55);dummy.updateMatrix();b.setMatrixAt(i,dummy.matrix)});
 a.count=b.count=pts.length;a.castShadow=b.castShadow=true;dummy.scale.set(1,1,1);const out=[a,b];
 if(side&&pts.length){const arm=new THREE.InstancedMesh(new THREE.BoxGeometry(0.08,0.08,1),M(0x8a93a3),pts.length);pts.forEach((q,i)=>{const dx=q[3]-q[0],dz=q[4]-q[2];dummy.position.set((q[0]+q[3])/2,q[1]+0.45,(q[2]+q[4])/2);dummy.rotation.set(0,Math.atan2(dx,dz),0);dummy.scale.set(1,1,Math.hypot(dx,dz)+0.1);dummy.updateMatrix();arm.setMatrixAt(i,dummy.matrix)});dummy.scale.set(1,1,1);dummy.rotation.set(0,0,0);out.push(arm)}
 return out}
function kCar(name,hang){const g=new THREE.Group();const m=new THREE.Mesh(kGeo(name,Math.PI),kMat);m.castShadow=true;if(hang)m.position.x=-0.325;g.add(m);const heads=[];
 if(!/monorail|log/.test(name)){const zs=hang?[0]:[0.3,-0.2];for(const z of zs)for(const x of[-0.13,0.13]){const h=sph(g,0.075,pick(SKIN),x+(hang?-0.33:0),hang?-0.33:0.44,z,8);h.castShadow=false;h.visible=false;heads.push(h)}}
 g.userData.heads=heads;return g}

// ---------------- 완성형 트랙 놀이기구 (Kenney 트랙 + 열차)
MB.track=(w,h,p)=>{const g=new THREE.Group();const st=p.style;const pts=trackShape(w,h,st==='coaster'||st==='flume'?28:20,p);const curve=new THREE.CatmullRomCurve3(pts,true,'centripetal');const S=480;const F=frames(curve,S);const Lc=curve.getLength();
 const KM=st==='coaster'?(p.invert?'hanging':(p.wood||p.mine)?'wood':'steel'):st==='flume'?'flume':st==='monorail'?'monorail':null;
 if(KM){const KF={P:F.P,T:F.T,L:F.Rt.map(r=>r.clone().negate()),U:F.U,n:S,len:Lc,closed:true};const top=KTOP[KM];g.add(bendTrack(KF,KM,top));g.add(trackTies(KF,KM,top,KM==='wood'?0.45:0.6));trackSupports(KF,KM,top,p.invert?0.6:0,null).forEach(m=>g.add(m))}
 else{const offCurve=off=>new THREE.CatmullRomCurve3(F.P.map((q,i)=>q.clone().add(F.Rt[i].clone().multiplyScalar(off))),true);
  const tube=(c,r,col,sy)=>{const m=mesh(new THREE.TubeGeometry(c,S,r,st==='kart'||st==='raft'?10:6,true),col);if(sy)m.scale.y=sy;g.add(m);return m};
  if(st==='train'){tube(offCurve(0.14),0.035,0x777777);tube(offCurve(-0.14),0.035,0x777777);const ties=new THREE.InstancedMesh(new THREE.BoxGeometry(0.42,0.035,0.08),M(0x6b4423),Math.ceil(S/3));let k=0;for(let i=0;i<S;i+=3){_mx.makeBasis(F.Rt[i],F.U[i],F.T[i]);_mx.setPosition(F.P[i].clone().add(F.U[i].clone().multiplyScalar(-0.04)));ties.setMatrixAt(k++,_mx)}ties.count=k;g.add(ties)}
  else if(st==='kart'){tube(new THREE.CatmullRomCurve3(F.P.map(q=>new THREE.Vector3(q.x,0.03,q.z)),true),0.55,0x3a3d44,0.12);for(let i=0;i<S;i+=12){const c=i%24?0xffffff:0xe23b3b;box(g,0.12,0.08,0.12,c,F.P[i].x+F.Rt[i].x*0.6,0,F.P[i].z+F.Rt[i].z*0.6);box(g,0.12,0.08,0.12,c,F.P[i].x-F.Rt[i].x*0.6,0,F.P[i].z-F.Rt[i].z*0.6)}}
  else if(st==='raft'){const m=tube(new THREE.CatmullRomCurve3(F.P.map(q=>new THREE.Vector3(q.x,0.03,q.z)),true),0.5,0,0.15);m.material=M(0x2f9fe0,{emissive:0x0a3355});tube(new THREE.CatmullRomCurve3(F.P.map(q=>new THREE.Vector3(q.x,0.0,q.z)),true),0.62,0x8a8a7a,0.08);
   for(let i=0;i<10;i++){const q=F.P[(i*47)%S];sph(g,R(0.12,0.22),0x777777,q.x+F.Rt[(i*47)%S].x*0.55,0.05,q.z+F.Rt[(i*47)%S].z*0.55,6)}}}
 // 승강장
 const s0=F.P[2],t0=F.T[2];const r0=F.Rt[2].clone();if(r0.x*s0.x+r0.z*s0.z<0)r0.negate();const ph=st==='monorail'?F.P[2].y-0.25:0.3;const plat=box(g,1.0,ph,1.8,0xd8cfc0,0,0,0);plat.position.set(s0.x+r0.x*0.75,plat.position.y,s0.z+r0.z*0.75);plat.rotation.y=Math.atan2(t0.x,t0.z);
 const roof=box(g,1.1,0.08,2.0,0xff4f6d,0,ph+1.1,0);roof.position.x=plat.position.x;roof.position.z=plat.position.z;roof.rotation.y=plat.rotation.y;
 // 차량
 const cars=[];const col=p.col||0xff4f6d;
 if(KM){const nc=p.cars||(KM==='flume'?3:KM==='monorail'?3:4);const tr=KM==='hanging'?'coaster-train-hanging':KM==='wood'?'coaster-train-wooden':KM==='monorail'?'train-monorail':KM==='flume'?'train-log-flume':'coaster-train';
  for(let i=0;i<nc;i++){const c=kCar(i===0&&KM==='steel'?'coaster-train-front':tr,KM==='hanging');c.userData.off=(KM==='flume'?i*Lc/nc:i*(KM==='hanging'?0.75:1.35))/Lc;g.add(c);cars.push(c)}}
 else{const nc=p.cars||(st==='train'?4:st==='kart'?5:4);
  for(let i=0;i<nc;i++){const c=new THREE.Group();
   if(st==='train'){if(i===0){box(c,0.34,0.34,0.6,col,0,0.05,0);cyl(c,0.08,0.1,0.25,0x222222,0,0.39,0.18,8);box(c,0.36,0.2,0.2,0x222222,0,0.39,-0.18)}else{box(c,0.34,0.2,0.5,BRIGHT[i%8],0,0.05,0);sph(c,0.07,0xffd2a8,0,0.32,0)}}
   else if(st==='kart'){box(c,0.26,0.1,0.42,BRIGHT[i%8],0,0.06,0);sph(c,0.08,0xffd2a8,0,0.24,-0.03);for(const[x,z]of[[-.14,-.14],[.14,-.14],[-.14,.14],[.14,.14]])box(c,0.06,0.08,0.08,0x111111,x,0.02,z)}
   else{cyl(c,0.32,0.32,0.14,0xffa020,0,0.06,0,12);sph(c,0.07,0xffd2a8,0.1,0.3,0);sph(c,0.07,0xffd2a8,-0.1,0.3,0)}
   c.userData={off:i*(st==='kart'?R(0.1,0.25):st==='raft'?0.25:0.016),lat:st==='kart'?R(-0.25,0.25):0,spd:st==='kart'?R(0.85,1.15):1,heads:[]};g.add(c);cars.push(c)}}
 const Hmax=Math.max(...F.P.map(q=>q.y));let u=0,v=0;
 g.userData.anim=(ph,sp,t,dt)=>{const running=sp>0.5;let target;
  if(st==='coaster'||st==='flume'){const q=carAt(F,u,_co);const lift=(u%1)>0.08&&(u%1)<0.3;target=lift?1.6:1.2+2.3*Math.sqrt(Math.max(0,Hmax-q.p.y))}else if(st==='kart'||st==='raft')target=2.2;else target=1.4;
  const fu=((u%1)+1)%1;const free=st==='kart'||st==='raft'||KM==='flume';
  if(!running&&fu<0.04&&!free)v=0;else if(!running&&free)v=lerp(v,0,Math.min(1,dt*2));else{v=lerp(v,target,Math.min(1,dt*3));if(!running)v=Math.max(v,0.8)}
  u+=v*dt/Lc;
  for(const c of cars){const d=c.userData;const uu=st==='kart'||st==='raft'?u*d.spd+d.off:u-d.off;carAt(F,uu,_co);
   if(KM){_mx.makeBasis(_co.r.clone().negate(),_co.u,_co.t);c.quaternion.setFromRotationMatrix(_mx);c.position.copy(_co.p);
    if(KM==='hanging')c.position.addScaledVector(_co.u,-0.42);else if(KM==='monorail')c.position.addScaledVector(_co.u,-0.22);else if(KM==='flume')c.position.addScaledVector(_co.u,-0.15);for(const h of d.heads)h.visible=running}
   else{_mx.makeBasis(_co.r,_co.u,_co.t);c.quaternion.setFromRotationMatrix(_mx);c.position.copy(_co.p).add(_co.r.clone().multiplyScalar(d.lat))}}};
 g.userData.anim(0,0,0,0.01);return g};

// ---------------- 직접 까는 트랙 (롤러코스터 타이쿤처럼 한 칸씩)
const PIECES={S:{n:'직진',e:'⬆️'},L:{n:'좌회전',e:'↰'},R:{n:'우회전',e:'↱'},LL:{n:'크게 좌회전',e:'⤺'},RR:{n:'크게 우회전',e:'⤻'},
 U:{n:'오르막',e:'↗️'},U2:{n:'급경사 오르막',e:'⏫'},D:{n:'내리막',e:'↘️'},D2:{n:'급경사 내리막',e:'⏬'},LOOP:{n:'수직 루프',e:'🔁'},B:{n:'부스터',e:'⚡'},K:{n:'브레이크',e:'🛑'},ST:{n:'역',e:'🚉'}};
const HU=0.5,TY0=0.36;
function stationStart(o){const r=o.rot;const d=(1+r)%4;const p=r===0?[o.x,o.z]:r===1?[o.x,o.z+2]:r===2?[o.x+2,o.z+1]:[o.x+1,o.z];return{x:p[0],z:p[1],d,h:0}}
function pieceStep(c,t){const[dx,dz]=DIRV[c.d];const n={x:c.x,z:c.z,d:c.d,h:c.h};let tiles;
 if(t==='L'||t==='R'){const nd=t==='L'?(c.d+1)%4:(c.d+3)%4;tiles=[[c.x,c.z,c.h,c.h]];n.d=nd;n.x=c.x+DIRV[nd][0];n.z=c.z+DIRV[nd][1]}
 else if(t==='LL'||t==='RR'){const nd=t==='LL'?(c.d+1)%4:(c.d+3)%4;const[sx,sz]=DIRV[nd];tiles=[[c.x,c.z,c.h,c.h],[c.x+dx,c.z+dz,c.h,c.h],[c.x+dx+sx,c.z+dz+sz,c.h,c.h]];n.d=nd;n.x=c.x+dx+2*sx;n.z=c.z+dz+2*sz}
 else if(t==='LOOP'){tiles=[[c.x,c.z,c.h,c.h+7],[c.x+dx,c.z+dz,c.h,c.h+7]];n.x=c.x+2*dx;n.z=c.z+2*dz}
 else{const dh={U:1,D:-1,U2:3,D2:-3}[t]||0;n.h=c.h+dh;tiles=[[c.x,c.z,Math.min(c.h,n.h),Math.max(c.h,n.h)]];n.x=c.x+dx;n.z=c.z+dz}
 return{tiles,n}}
function trackWalk(o){let c=stationStart(o);const list=[];for(const p of o.trk.pcs){const r=pieceStep(c,p.t);list.push({c,r});c=r.n}return{list,end:c}}
function setTocc(o,on){for(const[k,arr]of[...tocc]){const f=arr.filter(e=>e.id!==o.id);if(f.length)tocc.set(k,f);else tocc.delete(k)}if(!on||!o.trk)return;
 trackWalk(o).list.forEach((it,pi)=>{for(const[x,z,h0,h1]of it.r.tiles){if(!inb(x,z))continue;const k=idx(x,z);const a=tocc.get(k)||[];a.push({id:o.id,pi,h0,h1});tocc.set(k,a)}})}
function trackBlocksGround(i){const a=tocc.get(i);return!!a&&a.some(e=>e.h0<6)}
function trackBlocksPath(i){const a=tocc.get(i);return!!a&&a.some(e=>e.h0<4)}
function canAddPiece(o,t){const k=CTRACK[o.trk.k];if(o.trk.done)return'트랙이 이미 이어졌어요 (되돌리기로 고칠 수 있어요)';
 if((t==='U2'||t==='D2')&&!k.steep)return k.n+'은(는) 급경사를 못 만들어요';if(t==='LOOP'&&!k.loop)return k.n+'은(는) 루프를 못 만들어요';
 const c=trackWalk(o).end;const r=pieceStep(c,t);if(r.n.h<0)return'땅 아래로는 못 내려가요';if(r.n.h>36)return'너무 높아요 (최대 18칸)';if(o.trk.pcs.length>=220)return'트랙이 너무 길어요';
 const pi=o.trk.pcs.length;
 for(const[x,z,h0,h1]of r.tiles){if(!inb(x,z))return'맵 밖이에요';const i=idx(x,z);if(!S.own[i])return'공원 땅이 아니에요 (땅을 사세요)';
  if(occ[i]===o.id)return'역과 겹쳐요';if(occ[i]&&h0<6){const d=objMap.get(occ[i]);if(!d||d.kind!=='deco')return'다른 시설과 겹쳐요 (3칸 이상 높이면 위로 지나갈 수 있어요)'}
  if(S.path[i]&&h0<4)return'길 위로는 2칸 이상 띄워야 해요';
  for(const e of tocc.get(i)||[]){if(e.id===o.id&&e.pi>=pi-1)continue;if(!(h1+3<=e.h0||e.h1+3<=h0))return'다른 트랙과 겹쳐요 (높이 차 1.5칸 이상 필요)'}}
 return null}
function pieceCost(o,t,ch){const k=CTRACK[o.trk.k];return k.piece*(t==='LOOP'?6:t==='LL'||t==='RR'?2:1)+(ch?15000:0)+(t==='B'?120000:t==='K'?30000:0)}
function tbAdd(o,t,chain){const why=canAddPiece(o,t);if(why){toast('❌ '+why,'bad');return false}
 const ch=chain&&(t==='U'||t==='U2'||t==='S')?1:0;const cost=pieceCost(o,t,ch);if(!canPay(cost))return false;spend('build',cost);o.tcost=(o.tcost||0)+cost;
 const r=pieceStep(trackWalk(o).end,t);for(const[x,z,h0]of r.tiles){const i=idx(x,z);if(occ[i]&&occ[i]!==o.id&&h0<6){const d=objMap.get(occ[i]);if(d&&d.kind==='deco')removeObj(d,false)}}
 o.trk.pcs.push({t,ch,c:cost});setTocc(o,true);const e=trackWalk(o).end,s=stationStart(o);if(e.x===s.x&&e.z===s.z&&e.d===s.d&&e.h===0)o.trk.done=true;
 buildVis(o);if(o.trk.done)finishTrack(o);markDirty();return true}
function tbUndo(o){if(o.trk.pcs.length<=3){toast('역은 지울 수 없어요');return}const p=o.trk.pcs.pop();earn('etc',Math.round((p.c||0)*0.9));o.tcost=Math.max(0,(o.tcost||0)-(p.c||0));
 o.trk.done=false;o.cdef=null;o.vtab=null;o.stat=null;o.testFail=null;o.open=false;o.queue.splice(0).forEach(g=>{g.st='idle';g.t=0.3});setTocc(o,true);buildVis(o);markDirty()}
// 트랙 곡선 만들기
function hermiteY(Y,Sx,m,i,s){const d=Sx[i+1]-Sx[i]||1,u=(s-Sx[i])/d,u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*Y[i]+(u3-2*u2+u)*d*m[i]+(-2*u3+3*u2)*Y[i+1]+(u3-u2)*d*m[i+1]}
function trackGeo(o){const w=trackWalk(o);const segs=[];let sAcc=0;const pcs=o.trk.pcs;
 w.list.forEach((it,pi)=>{const c=it.c,t=pcs[pi].t;const[dx,dz]=DIRV[c.d];const E={x:c.x+0.5-dx*0.5,z:c.z+0.5-dz*0.5};const pts=[];let len;
  if(t==='L'||t==='R'||t==='LL'||t==='RR'){const nd=(t==='L'||t==='LL')?(c.d+1)%4:(c.d+3)%4;const[sx,sz]=DIRV[nd];const rad=t.length===1?0.5:1.5;const Cx=E.x+sx*rad,Cz=E.z+sz*rad;const m=t.length===1?8:20;
   for(let j=0;j<=m;j++){const th=j/m*Math.PI/2;pts.push({x:Cx-sx*rad*Math.cos(th)+dx*rad*Math.sin(th),z:Cz-sz*rad*Math.cos(th)+dz*rad*Math.sin(th),u:j/m,lift:0})}len=rad*Math.PI/2}
  else{const L2=t==='LOOP'?2:1,m=t==='LOOP'?56:8;const[lx,lz]=DIRV[(c.d+1)%4];for(let j=0;j<=m;j++){const u=j/m;let f=u*L2,side=0,lift=0;if(t==='LOOP'){const Rl=1.3;f=L2*u+Rl*0.95*Math.sin(2*Math.PI*u);lift=Rl*(1-Math.cos(2*Math.PI*u));side=0.45*Math.sin(Math.PI*u)}
    pts.push({x:E.x+dx*f+lx*side,z:E.z+dz*f+lz*side,u,lift})}len=L2}
  segs.push({pi,pts,len,s0:sAcc});sAcc+=len});
 const nb=segs.length,closed=!!o.trk.done;const Sx=segs.map(s=>s.s0).concat([sAcc]);const Y=w.list.map(it=>TY0+it.c.h*HU).concat([TY0+w.end.h*HU]);
 const dd=[];for(let i=0;i<nb;i++)dd.push((Y[i+1]-Y[i])/(Sx[i+1]-Sx[i]||1));const m=new Array(nb+1).fill(0);
 for(let i=0;i<=nb;i++){const a=i>0?dd[i-1]:(closed?dd[nb-1]:0),b=i<nb?dd[i]:(closed?dd[0]:0);m[i]=a*b<=0?0:2/(1/a+1/b)}
 const raw=[];segs.forEach((sg,k)=>{sg.pts.forEach((p,j)=>{if(j===0&&k>0)return;if(closed&&k===nb-1&&j===sg.pts.length-1)return;raw.push({x:p.x,by:hermiteY(Y,Sx,m,k,sg.s0+p.u*sg.len),lift:p.lift,z:p.z,pi:sg.pi,sh:sg.s0+p.u*sg.len})})});
 // 높이 부드럽게 (급경사 전환부 G 완화)
 {const nr0=raw.length,W=1.2;const sm=new Float32Array(nr0);for(let i=0;i<nr0;i++){let a=0,c=0;for(let d=-70;d<=70;d++){let q=i+d;if(closed)q=(q+nr0)%nr0;else if(q<0||q>=nr0)continue;let ds2=raw[q].sh-raw[i].sh;if(closed){if(ds2>sAcc/2)ds2-=sAcc;if(ds2<-sAcc/2)ds2+=sAcc}if(Math.abs(ds2)>W)continue;const w=1-Math.abs(ds2)/W;a+=raw[q].by*w;c+=w}sm[i]=c?a/c:raw[i].by}
  for(let i=0;i<nr0;i++){const r=raw[i];r.y=(r.pi<3?TY0:sm[i])+r.lift}}
 // 같은 간격으로 다시 샘플
 const nr=raw.length;if(nr<2)return{n:0,len:0,P:[],T:[],L:[],U:[],closed:false,pi:[]};const cum=[0];for(let i=1;i<nr;i++)cum.push(cum[i-1]+Math.hypot(raw[i].x-raw[i-1].x,raw[i].y-raw[i-1].y,raw[i].z-raw[i-1].z));
 let total=cum[nr-1];if(closed){total+=Math.hypot(raw[0].x-raw[nr-1].x,raw[0].y-raw[nr-1].y,raw[0].z-raw[nr-1].z)}
 const n=Math.max(4,Math.round(total/0.1));const ds=total/(closed?n:n-1);const P=[],PI=new Int16Array(n);let j=0;
 for(let k=0;k<n;k++){const s=k*ds;while(j<nr-1&&cum[j+1]<s)j++;let a=raw[j],b=j<nr-1?raw[j+1]:raw[0],s0=cum[j],s1=j<nr-1?cum[j+1]:total;const f=s1>s0?clamp((s-s0)/(s1-s0),0,1):0;
  P.push(new THREE.Vector3(lerp(a.x,b.x,f),lerp(a.y,b.y,f),lerp(a.z,b.z,f)));PI[k]=f<0.5?a.pi:b.pi}
 const T=[],L=[],U=[];const up=new THREE.Vector3(0,1,0);let prev=null;
 for(let i=0;i<n;i++){const a=closed?P[(i-1+n)%n]:P[Math.max(0,i-1)],b=closed?P[(i+1)%n]:P[Math.min(n-1,i+1)];const t=b.clone().sub(a).normalize();T.push(t);let l=new THREE.Vector3().crossVectors(up,t);
  if(l.length()<0.2&&prev)l.copy(prev);else{l.normalize();if(prev&&l.dot(prev)<0)l.negate()}prev=l.clone();L.push(l)}
 // 기울기(뱅킹)
 const kap=new Float32Array(n);for(let i=0;i<n;i++){const t0=T[closed?(i-1+n)%n:Math.max(0,i-1)],t1=T[closed?(i+1)%n:Math.min(n-1,i+1)];if(Math.abs(T[i].y)>0.6){kap[i]=0;continue}let d=Math.atan2(t1.x,t1.z)-Math.atan2(t0.x,t0.z);while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;kap[i]=d/(2*ds)}
 for(let i=0;i<n;i++){let s=0,c=0;for(let k=-10;k<=10;k++){const q=closed?(i+k+n)%n:i+k;if(q<0||q>=n)continue;s+=kap[q];c++}const ph=clamp(s/c*0.5,-0.75,0.75);const t=T[i];const l=L[i];const u=new THREE.Vector3().crossVectors(t,l).normalize();
  const cs=Math.cos(ph),sn=Math.sin(ph);const l2=l.clone().multiplyScalar(cs).addScaledVector(u,-sn),u2=u.clone().multiplyScalar(cs).addScaledVector(l,sn);L[i]=l2.normalize();U.push(u2.normalize())}
 return{P,T,L,U,n,len:total,closed,pi:PI}}
// 시험 운행 (물리 계산) → 흥미·강도·멀미
function trackPhys(o,F){const n=F.n,ds=F.len/n;const pc=o.trk.pcs;const G=2.45;let i0=0;for(let i=0;i<n;i++)if(F.pi[i]===2)i0=i;
 const v=new Float32Array(n);let vel=1.2,lap=0,maxV=0,maxGv=1,minGv=1,maxGl=0,air=0;const kv=new THREE.Vector3(),acc=new THREE.Vector3();
 for(let k=0;k<n;k++){const i=(i0+k)%n,j=(i+1)%n;const p=pc[F.pi[i]]||{t:'S'};const t=p.t;let a=-G*F.T[i].y-0.05-0.004*vel*vel;if(t==='B')a+=4.5;if(t==='K'&&vel>1.5)a-=6;
  let v2=vel*vel+2*a*ds;if(p.ch&&v2<4.84)v2=4.84;if(o.trk.k==='mono')v2=t==='K'?1.44:3.24;if(t==='ST'&&v2<1.44)v2=1.44;if(v2<=0.01)return{fail:'열차가 출발 후 '+Math.round(k*ds*4)+'m 지점에서 멈춰요! 오르막에 ⛓체인을 켜고 다시 깔아 보세요',at:i};
  const nv=Math.sqrt(v2);const wk=6,ia=(i-wk+n)%n,ib=(i+wk)%n;kv.subVectors(F.T[ib],F.T[ia]).divideScalar(2*wk*ds);acc.copy(kv).multiplyScalar(vel*vel);acc.y+=G;const gv=clamp(acc.dot(F.U[i])/G,-2.5,7),gl=clamp(Math.abs(acc.dot(F.L[i]))/G*0.55,0,5);
  v[i]=vel;lap+=ds/((vel+nv)/2);vel=nv;maxV=Math.max(maxV,vel);if(t!=='ST'){if(gv>maxGv){maxGv=gv;o._gpi=F.pi[i];o._gv=vel}minGv=Math.min(minGv,gv);maxGl=Math.max(maxGl,gl)}if(gv<0.25)air+=ds/Math.max(0.3,vel)}
 // 낙차
 let nDrops=0,maxDrop=0,peak=F.P[i0].y,lo=peak,hMax=0;for(let k=0;k<=n;k++){const y=F.P[(i0+k)%n].y;hMax=Math.max(hMax,y);if(y>peak){if(peak-lo>0.8){nDrops++;maxDrop=Math.max(maxDrop,peak-lo)}peak=y;lo=y}else if(y<lo)lo=y}if(peak-lo>0.8){nDrops++;maxDrop=Math.max(maxDrop,peak-lo)}
 const inv=pc.filter(p=>p.t==='LOOP').length;const kmh=maxV*14.4,dropM=maxDrop*4,lenM=F.len*4;const k=o.trk.k;
 let ex=1.2+Math.min(kmh/20,4.4)+Math.min(dropM/12,2.2)+inv*0.8+Math.min(air,4)*0.4+Math.min(lenM/400,1.3)+Math.min(nDrops,8)*0.15-Math.max(0,maxGl-2.4)*0.8-Math.max(0,maxGv-5.5)*0.6;
 let it=kmh/18+Math.max(0,maxGv-1.5)*0.55+maxGl*1.1+inv*0.5+Math.max(0,-minGv)*1.1;let na=0.3+maxGl*0.9+inv*0.9+Math.max(0,maxGv-2.5)*0.45+Math.max(0,-minGv)*0.8;
 if(k==='mono'){ex=ex*0.55+0.9;it*=0.35;na*=0.3}else if(k==='flume'){ex+=1.2;it*=0.8}else if(k==='mouse'){ex+=0.4;it+=0.5}else if(k==='wood'||k==='hang')ex+=0.3;
 const r1=x=>Math.round(x*10)/10;
 return{ex:r1(clamp(ex,0,10)),in:r1(clamp(it,0,12)),na:r1(clamp(na,0,10)),kmh:Math.round(kmh),dropM:Math.round(dropM),hM:Math.round(hMax*4),inv,air:r1(air),lenM:Math.round(lenM),lap:r1(lap),maxGv:r1(maxGv),minGv:r1(minGv),maxGl:r1(maxGl),v,sPark:i0*ds}}
function finishTrack(o,quiet){const F=o.tF;const ph=trackPhys(o,F);if(ph.fail){o.testFail=ph.fail;o.open=false;o.cdef=null;if(!quiet)toast('⚠️ 시험 운행 실패: '+ph.fail,'bad');return false}
 o.testFail=null;o.stat=ph;o.vtab=ph.v;o.sPark=ph.sPark;o.trainS=ph.sPark;const base=DEF['ride:c_'+o.trk.k];o.cdef=Object.assign({},base,{n:o.name,ex:ph.ex,in:ph.in,na:ph.na,dur:Math.round(ph.lap*(o.trk.laps||1)+4)});
 if(!quiet){o.open=true;toast('✅ '+o.name+' 완성! 흥미 '+ph.ex+' · 강도 '+ph.in+' · 멀미 '+ph.na,'good');sfx('win')}return true}
function buildCustom(o){const g=new THREE.Group();const k=CTRACK[o.trk.k];const top=KTOP[k.m];const F=trackGeo(o);o.tF=F;
 if(F.n>2){g.add(bendTrack(F,k.m,top));g.add(trackTies(F,k.m,top,k.m==='wood'?0.45:0.6));trackSupports(F,k.m,top,k.hang?0.6:0,i=>i<0||S.path[i]>0||occ[i]===o.id).forEach(m=>g.add(m))}
 const ss=stationStart(o);const[dx,dz]=DIRV[ss.d];const[rx,rz]=DIRV[(ss.d+3)%4];const ry=Math.atan2(dx,dz);
 for(let i=0;i<3;i++){const x=ss.x+dx*i+.5,z=ss.z+dz*i+.5;kMesh('station',g,x,0,z,ry,1);box(g,1,0.28,1,0xd8cfc0,x+rx,0,z+rz);for(const s of[-0.45,0.45])box(g,0.08,1.6,0.08,0xffffff,x+rx*0.95+dx*s,0,z+rz*0.95+dz*s)}
 const rf=box(g,(dx?3:1.9),0.1,(dz?3:1.9),0xff4f6d,ss.x+dx+.5+rx*0.5,1.6,ss.z+dz+.5+rz*0.5);rf.material=M(0xff4f6d);
 const sign=textSprite(k.e+' '+o.name,'#2a3b66','#fff',0.36);sign.position.set(ss.x+dx+.5+rx,2.2,ss.z+dz+.5+rz);g.add(sign);
 const cars=[];for(let i=0;i<k.cars;i++){const c=kCar(i===0?k.fr:k.tr,!!k.hang);c.visible=false;g.add(c);cars.push(c)}
 const gap=k.hang?0.75:k.m==='flume'?1.7:1.35;
 g.userData.anim=()=>{const F=o.tF;if(!F||F.n<3||!o.cdef){cars.forEach(c=>c.visible=false);return}const run=o.st==='run';const s0=o.trainS??o.sPark;
  cars.forEach((c,i)=>{c.visible=true;frameAt(F,s0-i*gap,_fo);_mx.makeBasis(_fo.l,_fo.u,_fo.t);c.quaternion.setFromRotationMatrix(_mx);c.position.copy(_fo.p);
   if(k.hang)c.position.addScaledVector(_fo.u,-0.42);else if(k.m==='monorail')c.position.addScaledVector(_fo.u,-0.22);else if(k.m==='flume')c.position.addScaledVector(_fo.u,-0.15);for(const h of c.userData.heads)h.visible=run})};
 return g}
// 상점
// 상점 (음식·음료·화장실·안내소는 Kenney 가판대)
function buildShop(d){const g=new THREE.Group();const km=d.k==='food'?'stall-food':d.k==='drink'?'stall-drinks':d.k==='toilet'?'stall-toilets':d.k==='info'?'stall-information':d.k==='gift'?'stall-drinks':null;
 if(km){kMesh(km,g,0,0,0.05,Math.PI,0.92);if(d.k==='gift'){box(g,0.9,0.06,0.5,d.col,0,1.25,0.25)}}
 else if(d.k==='aid'){box(g,0.86,0.95,0.86,0xffffff);box(g,0.95,0.1,0.95,0xeeeeee,0,0.95,0);box(g,0.3,0.6,0.04,0x222222,0,0,0.44);box(g,0.4,0.12,0.05,0xe23b3b,0,0.7,0.45);box(g,0.12,0.4,0.05,0xe23b3b,0,0.56,0.45)}
 else{box(g,0.5,0.9,0.4,0x2a7a4a,0,0,0);box(g,0.36,0.25,0.03,0x9fe8ff,0,0.55,0.2)}
 const e=emojiSprite(d.e,0.62);e.position.set(0,2.15,0);g.add(e);g.userData.anim=(ph,sp,t)=>{e.position.y=2.15+Math.sin(t*2.5+(g.userData.sid||0))*0.06};return g}
// 조경
function buildDeco(d){const g=new THREE.Group();const id=d.id;
 if(id==='tree'){kMesh(rnd()<0.5?'tree':'tree-large',g,0,0,0,rnd()*6,R(0.85,1.05))}
 else if(id==='pine'){cyl(g,0.06,0.08,0.4,0x6b4423,0,0,0,6);[0.35,0.65,0.95].forEach((y,i)=>{const c=mesh(new THREE.ConeGeometry(0.42-i*0.1,0.55,7),M(0x2e7d32,{flatShading:true}));c.position.y=y+0.25;g.add(c)})}
 else if(id==='palm'){const tr=cyl(g,0.05,0.08,1.4,0x9a7a4a,0,0,0,6);tr.rotation.z=0.12;for(let i=0;i<6;i++){const l=box(g,0.85,0.04,0.18,0x3bb34a,0,1.35,0);l.geometry.translate(0.42,0,0);l.rotation.y=i/6*6.283;l.rotation.z=-0.35}}
 else if(id==='cherry'){cyl(g,0.07,0.1,0.6,0x5a3a2a,0,0,0,6);const m=M(0xffb7d5,{flatShading:true});[[0,1.0,0,0.42],[0.2,0.82,0.1,0.3],[-0.18,0.85,-0.1,0.3]].forEach(([x,y,z,r])=>{const s=new THREE.Mesh(new THREE.IcosahedronGeometry(r,0),m);s.position.set(x,y,z);s.castShadow=true;g.add(s)})}
 else if(id==='flower'){box(g,0.9,0.05,0.9,0x6b4a2a);kMesh('flowers',g,0,0.05,0,rnd()*6,1.1)}
 else if(id==='bush'){kMesh('grass',g,0,0,0,rnd()*6,1.6)}
 else if(id==='fountain'){cyl(g,0.95,1.0,0.3,0xd8d0c0,0,0,0,24);const w=cyl(g,0.85,0.85,0.02,0,0,0.29,0,24);w.material=M(0x5fc8ff,{emissive:0x104060});cyl(g,0.12,0.16,0.8,0xd8d0c0,0,0.3,0,10);cyl(g,0.4,0.3,0.12,0xd8d0c0,0,1.05,0,14);
  const jet=mesh(new THREE.ConeGeometry(0.12,0.6,8),M(0xbfeaff,{transparent:true,opacity:0.7}));jet.position.y=1.45;g.add(jet);g.userData.anim=(ph,sp,t)=>{jet.scale.y=0.8+Math.sin(t*6)*0.2}}
 else if(id==='statue'){box(g,0.6,0.5,0.6,0xd0c8b8);box(g,0.2,0.45,0.14,0xd4a017,0,0.5,0);sph(g,0.1,0xd4a017,0,1.05,0);const a=box(g,0.06,0.4,0.06,0xd4a017,0.12,0.75,0);a.rotation.z=-0.3;cone(g,0.08,0.15,0xffcf3f,0.22,1.12,0,6)}
 return g}
// 길 위 시설
function buildPadd(t,broken){const g=new THREE.Group();let m;
 if(t==='bench'){m=kMesh('bench',g,0,PATHY,-0.32,0,0.62)}
 else if(t==='bin'){m=kMesh('trash',g,0.34,PATHY,0.34,0,0.72)}
 else{m=new THREE.Group();g.add(m);cyl(m,0.03,0.04,1.4,0x333333,-0.38,0,-0.38,6);const b=sph(m,0.09,0,-0.38,1.45,-0.38,8);b.material=M(broken?0x555555:0xfff2b0,broken?null:{emissive:0xffe080});b.castShadow=false}
 if(broken){m.rotation.z=1.1;m.position.y=0.12;const e=emojiSprite('💥',0.4);e.position.set(0,0.6,0);g.add(e)}
 return g}
// 동물 우리
function buildPen(o,d){const g=new THREE.Group();const w=o.w,h=o.h;const hab=HAB[d.hab];const gr=box(g,w-0.1,0.04,h-0.1,hab[0]);gr.castShadow=false;
 const pool=pool4(o,d);if(pool){const pw=pool.w,ph=pool.h;const pm=box(g,pw,0.05,ph,0,pool.cx,0.01,pool.cz);pm.material=M(0x2f8fe0,{transparent:true,opacity:0.9,emissive:0x0a2a55});pm.castShadow=false}
 const posts=[];for(let i=0;i<=w;i++){posts.push([i-w/2,-h/2],[i-w/2,h/2])}for(let j=1;j<h;j++){posts.push([-w/2,j-h/2],[w/2,j-h/2])}
 const pc=d.pred?0x555555:0x8a6a3a;posts.forEach(([x,z])=>box(g,0.08,d.pred?1.1:0.7,0.08,pc,x*0.98,0,z*0.98));
 for(const y of d.pred?[0.35,0.7,1.05]:[0.3,0.6]){box(g,w,0.05,0.05,pc,0,y,-h/2*0.98);box(g,w,0.05,0.05,pc,0,y,h/2*0.98);box(g,0.05,0.05,h,pc,-w/2*0.98,y,0);box(g,0.05,0.05,h,pc,w/2*0.98,y,0)}
 if(d.pred&&d.hab!=='water'){const den=sph(g,0.85,0x7a7a7a,-w/2+1,0,-h/2+1,8);den.scale.y=0.7;box(g,0.6,0.5,0.1,0x111111,-w/2+1,0,-h/2+1.6)}
 if(['forest','jungle','farm','savanna'].includes(d.hab)){const t=buildDeco({id:d.hab==='savanna'?'palm':d.hab==='farm'?'bush':'tree'});t.position.set(w/2-0.6,0,-h/2+0.6);g.add(t)}
 if(d.hab==='snow'){const r=sph(g,0.5,0xffffff,w/2-0.7,0,-h/2+0.7,8);r.scale.y=0.6}
 const sign=textSprite(d.e+' '+d.n,'#2a3b66','#fff',0.32);sign.position.set(0,1.3,h/2);g.add(sign);
 return g}
function pool4(o,d){if(!d.aq)return null;if(d.hab==='water')return{cx:0,cz:0,w:o.w-0.4,h:o.h-0.4,x0:o.x,z0:o.z,x1:o.x+o.w,z1:o.z+o.h};return{cx:0,cz:-o.h/4,w:o.w-0.4,h:o.h/2-0.2,x0:o.x,z0:o.z,x1:o.x+o.w,z1:o.z+Math.floor(o.h/2)}}

// ================================================================ 오브젝트 관리
const objRoot=new THREE.Group();scene.add(objRoot);
const paddVis=new Map();
const kGeoSet=()=>new Set(kGeoC.values());
function disposeGroup(g){const keep=kGeoSet();g.traverse(m=>{if(m.isMesh&&m.geometry&&!keep.has(m.geometry))m.geometry.dispose()})}
function fp(def,rot){return rot%2?[def.h,def.w]:[def.w,def.h]}
function frontCells(o){const a=[];const{x,z,w,h,rot}=o;if(rot===0)for(let i=0;i<w;i++)a.push([x+i,z+h]);else if(rot===1)for(let j=0;j<h;j++)a.push([x+w,z+j]);else if(rot===2)for(let i=0;i<w;i++)a.push([x+i,z-1]);else for(let j=0;j<h;j++)a.push([x-1,z+j]);return a}
function perim(o){const a=[];for(let i=0;i<o.w;i++){a.push([o.x+i,o.z-1],[o.x+i,o.z+o.h])}for(let j=0;j<o.h;j++){a.push([o.x-1,o.z+j],[o.x+o.w,o.z+j])}return a.filter(([x,z])=>inb(x,z))}
function checkPlace(def,x,z,rot){const[w,h]=fp(def,rot);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=x+i,Z=z+j;if(!inb(X,Z))return'맵 밖이에요';const k=idx(X,Z);if(!S.own[k])return'공원 땅이 아니에요 (지형 → 땅 구매)';if(S.terrain[k])return'물 위에는 못 지어요';if(S.path[k])return'길 위에는 못 지어요';if(occ[k]){const d=objMap.get(occ[k]);if(!d||d.kind!=='deco'||def.kind==='deco')return'다른 시설이 있어요'}if(trackBlocksGround(k))return'트랙 아래에는 못 지어요'}return null}
function costOf(def){return def.kind==='pen'?def.cost+def.s*def.s*50000:def.cost}
function objValue(o){return costOf(DEF[o.kind+':'+o.type])+(o.tcost||0)+(o.kind==='pen'?getDef(o).cost*(o.an-1):0)}
function placeObj(def,x,z,rot,free,load){const[w,h]=fp(def,rot);const o=load||{id:S.nid++,kind:def.kind,type:def.id,x,z,w,h,rot,price:def.price||0,open:true,inc:0,riders:0,rel:100,an:1,sales:0};
 if(!load)for(let j=0;j<h;j++)for(let i=0;i<w;i++){const d=objMap.get(occ[idx(x+i,z+j)]);if(d&&d.kind==='deco')removeObj(d,false)}
 o.w=w;o.h=h;if(!load)S.objs.push(o);objMap.set(o.id,o);for(let j=0;j<h;j++)for(let i=0;i<w;i++)occ[idx(x+i,z+j)]=o.id;
 if(def.kind==='ride'||def.kind==='shop'){if(!o.ent){const fc=frontCells(o).filter(([a,b])=>inb(a,b));const m=Math.floor((fc.length-1)/2);o.ent=fc[m]||perim(o)[0];if(def.kind==='ride')o.ex=fc[m+1]||fc[m-1]||perim(o)[1]}}
 if(!load&&(def.kind==='ride'||def.kind==='shop')&&!def.custom){const isP=c=>c&&inb(...c)&&S.path[idx(...c)]>=1;if(!isP(o.ent)){const ps=perim(o).filter(isP);if(ps.length){o.ent=ps[0];if(def.kind==='ride'){const nb=ps.find(c=>c!==ps[0]&&Math.abs(c[0]-ps[0][0])+Math.abs(c[1]-ps[0][1])===1);o.ex=nb||ps[1]||o.ex}}}}
 if(def.custom){if(!o.trk){o.trk={k:def.ck,pcs:[{t:'ST'},{t:'ST'},{t:'ST'}],laps:1,done:false};o.open=false;o.tcost=0;o.name=CTRACK[def.ck].n+' '+S.objs.filter(q=>q.trk&&q.trk.k===def.ck).length}setTocc(o,true)}
 Object.assign(o,{st:o.broken?'broken':'idle',queue:[],riding:[],t:0,ph:0,sp:0,mech:0,pop:o.pop||0});
 buildVis(o);if(def.custom&&o.trk.done)finishTrack(o,true);
 if(!free&&!load){spend('build',costOf(def));sfx('build')}markDirty();return o}
function hut(model,label,col){const g=new THREE.Group();kMesh(model,g,0,0,0,0,0.55);const t=textSprite(label,col,'#fff',0.24);t.position.set(0,1.05,0);g.add(t);scene.add(g);return g}
function buildVis(o){if(o.vis){objRoot.remove(o.vis);disposeGroup(o.vis)}const def=getDef(o);let g;const custom=!!o.trk;
 if(custom)g=buildCustom(o);else if(o.kind==='ride')g=MB[def.b](def.w,def.h,def.p);else if(o.kind==='shop')g=buildShop(def);else if(o.kind==='deco')g=buildDeco(def);else g=buildPen(o,def);
 const root=new THREE.Group();root.add(g);if(!custom){root.position.set(o.x+o.w/2,0,o.z+o.h/2);if(o.kind!=='pen')g.rotation.y=o.rot*Math.PI/2}g.userData.sid=o.id;objRoot.add(root);o.vis=root;o.model=g;
 if(o.kind==='ride'){if(o.mk)Object.values(o.mk).forEach(s=>scene.remove(s));o.mk={i:hut('ride-entrance','입구','#2f9d4a'),e:hut('ride-exit','출구','#c8383f')};const warn=emojiSprite('⚠️',0.9,true);warn.visible=false;scene.add(warn);o.mk.w=warn;const br=emojiSprite('🔧',1.0,true);br.visible=false;scene.add(br);o.mk.b=br;placeMarkers(o)}
 if(o.kind==='shop')faceShop(o);
 if(o.kind==='pen'){if(o.sprites)o.sprites.forEach(a=>scene.remove(a.sp));o.sprites=[];for(let i=0;i<o.an;i++)addAnimalSprite(o,def)}}
function addAnimalSprite(o,def){const s=def.s===3?0.95:def.s===4?1.3:1.75;const sp=emojiSprite(def.e,s,true);const a={x:o.x+R(0.8,o.w-0.8),z:o.z+R(0.8,o.h-0.8),tx:0,tz:0,t:0,sp,s,prey:null,e:def.e,fl0:false};a.tx=a.x;a.tz=a.z;sp.position.set(a.x,s*0.45,a.z);scene.add(sp);o.sprites.push(a)}
function faceShop(o){if(!o.ent)return;const dx=o.ent[0]-o.x,dz=o.ent[1]-o.z;const r=dz>0?0:dx>0?1:dz<0?2:3;o.rot=r;o.model.rotation.y=r*Math.PI/2}
function placeMarkers(o){if(!o.mk)return;const set=(g,c)=>{if(!c){g.visible=false;return}g.visible=true;let dx=0,dz=0;for(const[a,b]of DIRV){const X=c[0]+a,Z=c[1]+b;if(X>=o.x&&X<o.x+o.w&&Z>=o.z&&Z<o.z+o.h){dx=a;dz=b;break}}
  g.position.set(c[0]+.5+dx*0.72,0,c[1]+.5+dz*0.72);g.rotation.y=Math.atan2(dx,dz)};set(o.mk.i,o.ent);set(o.mk.e,o.ex)}
function removeObj(o,refund=true){if(refund){const v=Math.round(objValue(o)*0.5);earn('etc',v);toast('🧨 '+getDef(o).n+' 철거 (+'+won(v)+')')}
 for(let j=0;j<o.h;j++)for(let i=0;i<o.w;i++)occ[idx(o.x+i,o.z+j)]=0;objRoot.remove(o.vis);disposeGroup(o.vis);if(o.mk)Object.values(o.mk).forEach(s=>scene.remove(s));
 if(o.sprites)o.sprites.forEach(a=>{scene.remove(a.sp);if(a.prey){const m=a.prey;m.prey=null;goOff(m.g)}});if(o.trk)setTocc(o,false);
 if(o.queue)o.queue.slice().forEach(g=>{g.st='idle';g.t=0.2;g.qride=null});if(o.riding)o.riding.slice().forEach(g=>{g.st='idle';g.t=0.2;placeGroupAt(g,o.ent||perim(o)[0])});
 S.objs=S.objs.filter(x=>x!==o);objMap.delete(o.id);if(sel&&sel.o===o)closeInfo();if(tb&&tb.o===o)closeTB();markDirty()}
function refreshPadd(i){const old=paddVis.get(i);if(old){scene.remove(old);paddVis.delete(i)}const t=S.padd[i];if(t){const g=buildPadd(t,S.pbroken[i]);g.position.set(i%N+.5,0,(i/N|0)+.5);scene.add(g);paddVis.set(i,g)}}
function setPadd(i,t){S.padd[i]=t;S.pbroken[i]=0;refreshPadd(i);markDirty()}
let lists={bench:[],bin:[],lamp:[],deco:[],rides:[],shops:[],pens:[]};let dirty=true;
function markDirty(){dirty=true}
function calcJoin(o){o.qchain=null;o.join=-1;if(!o.ent||!inb(...o.ent))return;const e=idx(...o.ent);const pv=S.path[e];if(pv===1){o.join=e;return}if(pv!==2)return;
 const par=new Map([[e,-1]]),dep=new Map([[e,0]]),q=[e];for(let h=0;h<q.length;h++){const c=q[h],x=c%N,z=c/N|0;for(const[dx,dz]of DIRV){const X=x+dx,Z=z+dz;if(!inb(X,Z))continue;const n=idx(X,Z);if(S.path[n]===2&&!par.has(n)){par.set(n,c);dep.set(n,dep.get(c)+1);q.push(n)}}}
 let best=-1,bq=-1,bd=-1;for(const c of q){const x=c%N,z=c/N|0;for(const[dx,dz]of DIRV){const X=x+dx,Z=z+dz;if(!inb(X,Z))continue;const n=idx(X,Z);if(S.path[n]===1&&dep.get(c)>bd){bd=dep.get(c);best=n;bq=c}}}
 if(best<0)return;o.join=best;const ch=[];let c=bq;while(c!==-1&&c!==undefined){ch.push(c);c=par.get(c)}o.qchain=ch.reverse();qPairs.add(best*N*N+bq)}
function rebuildLists(){lists={bench:[],bin:[],lamp:[],deco:[],rides:[],shops:[],pens:[]};for(let i=0;i<N*N;i++){const p=S.padd[i];if(p&&S.path[i]===1&&!S.pbroken[i])lists[p].push(i)}
 for(const o of S.objs){if(o.kind==='ride')lists.rides.push(o);else if(o.kind==='shop')lists.shops.push(o);else if(o.kind==='pen')lists.pens.push(o);else lists.deco.push(o)}
 penAdj.fill(0);for(const o of lists.pens){const d=getDef(o);for(const[x,z]of perim(o)){const k=idx(x,z);penAdj[k]=Math.max(penAdj[k],d.ap)}}
 qPairs=new Set();for(const o of lists.rides){calcJoin(o);o.qslots=null;const ok=o.join>=0,show=!ok&&(!o.trk||o.trk.done);o.mk.w.visible=show;if(show)o.mk.w.position.set(o.ent[0]+.5,1.7,o.ent[1]+.5)}
 for(const o of lists.shops){o.join=o.ent&&inb(...o.ent)&&S.path[idx(...o.ent)]===1?idx(...o.ent):-1}
 decoNear.fill(0);for(const o of lists.deco){for(let dz=-2;dz<=1+o.h;dz++)for(let dx=-2;dx<=1+o.w;dx++){const X=o.x+dx,Z=o.z+dz;if(inb(X,Z))decoNear[idx(X,Z)]++}}
 for(const i of lists.lamp){const x=i%N,z=i/N|0;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(inb(x+dx,z+dz))decoNear[idx(x+dx,z+dz)]+=0.5}
 dirty=false}
const penAdj=new Uint8Array(N*N),decoNear=new Float32Array(N*N);

// ================================================================ 길찾기 (일반 길=1 만 걸어다님, 대기줄=2)
const Qb=new Int32Array(N*N),dist=new Int32Array(N*N),prev=new Int32Array(N*N);
function bfs(st){dist.fill(-1);if(st<0||S.path[st]!==1)return;let h=0,t=0;Qb[t++]=st;dist[st]=0;prev[st]=-1;const P=S.path;
 while(h<t){const c=Qb[h++],x=c%N,d=dist[c]+1;if(x>0){const n=c-1;if(P[n]===1&&dist[n]<0){dist[n]=d;prev[n]=c;Qb[t++]=n}}if(x<N-1){const n=c+1;if(P[n]===1&&dist[n]<0){dist[n]=d;prev[n]=c;Qb[t++]=n}}
  if(c>=N){const n=c-N;if(P[n]===1&&dist[n]<0){dist[n]=d;prev[n]=c;Qb[t++]=n}}if(c<N*N-N){const n=c+N;if(P[n]===1&&dist[n]<0){dist[n]=d;prev[n]=c;Qb[t++]=n}}}}
function pathTo(t){const a=[];let c=t;while(c>=0&&dist[c]>0){a.push(c);c=prev[c]}return a.reverse()}
function tileOf(e){const x=Math.floor(e.x),z=Math.floor(e.z);return inb(x,z)?idx(x,z):-1}
function nearestPath(x,z){let b=-1,bd=1e9;for(let i=0;i<N*N;i++)if(S.path[i]===1){const dx=i%N+.5-x,dz=(i/N|0)+.5-z,d=dx*dx+dz*dz;if(d<bd){bd=d;b=i}}return b}
// ================================================================ 손님
const SUR='김이박최정강조윤장임한오서신권황안송류홍전고문양손배백허유남심노하곽성차주우구민진'.split('');
const GN_M=['민준','서준','도윤','예준','시우','하준','주원','지호','지후','준우','현우','건우','우진','선우','연우','정우','승현','태윤','동현','재원','광수','영호','성민','철수'];
const GN_F=['서연','서윤','지우','서현','민서','하은','하윤','윤서','지민','채원','지유','수아','지아','다은','예은','소율','은서','예린','수빈','유나','영희','미숙','정희','순자'];
const SKIN=[0xffdbb5,0xf2c79b,0xe0ac7e,0xc68a5c,0x9a6440,0x6b4429];
const HAIR=[0x1b1b1b,0x2b1d14,0x4a2f1d,0x6b4a2b,0x1b1b1b,0x2b1d14,0xd9b25c,0xa04a1e,0xff7fb8,0x6fa8ff];
const SHIRT=[0xff4f6d,0xffc21a,0x2b9bff,0x35d07a,0xa25bff,0xff8a2b,0x18c8c0,0xffffff,0x222831,0xff6fd0,0x9bd16a,0xe8e8e8];
const PANTS=[0x2b3a67,0x1e1e1e,0x5a4a3a,0x3f6fb5,0x7a7a7a,0xd0c0a0];
const AGE_L={child:'어린이',teen:'청소년',adult:'어른',senior:'어르신'};
const GTYPE={family:'가족',couple:'연인',friends:'친구들',solo:'혼자',seniors:'노부부'};
const freeSlots=[];for(let i=MAXP-1;i>=0;i--)freeSlots.push(i);
function mkMember(g,age,sex){const a=age==='child'?RI(5,12):age==='teen'?RI(13,19):age==='adult'?RI(22,55):RI(61,82);
 const m={id:mid++,g,age,sex,yrs:a,name:pick(SUR)+pick(sex==='m'?GN_M:GN_F),skin:pick(SKIN),hair:age==='senior'?pick([0xdddddd,0xaaaaaa,0x888888]):pick(HAIR),shirt:pick(SHIRT),pants:pick(PANTS),skirt:sex==='f'&&rnd()<0.5,longHair:sex==='f'&&rnd()<0.7,
  sc:(age==='child'?0.62:age==='teen'?0.88:age==='senior'?0.94:1)*1.15,hap:R(60,80),hun:R(0,40),thi:R(0,40),bla:R(0,30),en:R(80,100),nau:0,tol:age==='child'?R(2.5,5.5):age==='teen'?R(6.5,10):age==='senior'?R(1.5,5):R(4.5,10),ntol:R(0,0.5),
  th:[],eat:0,bal:false,hat:false,x:g.x,z:g.z,rx:g.x,rz:g.z,slot:freeSlots.pop(),rides:0};
 if(m.slot===undefined){m.slot=-1}setMemberColors(m);return m}
function mkGroup(){const r=rnd();let type=r<0.4?'family':r<0.6?'couple':r<0.85?'friends':r<0.95?'solo':'seniors';
 const g={id:gid++,type,members:[],money:0,x:GX+.5,z:N+2.5,st:'enter',path:[],goal:null,t:0,wait:0,pat:R(50,110),lane:[R(-0.22,0.22),R(-0.22,0.22)],head:Math.PI,stay:R(1.6,3.2)*DAY,age:0,bench:-1,cool:0,thinkT:R(5,12)};
 const add=(a,s)=>g.members.push(mkMember(g,a,s));
 if(type==='family'){add('adult','m');add('adult','f');const k=RI(1,3);for(let i=0;i<k;i++)add('child',rnd()<.5?'m':'f');if(rnd()<0.2)add('senior',rnd()<.5?'m':'f')}
 else if(type==='couple'){const a=rnd()<0.75?'adult':'teen';add(a,'m');add(a,rnd()<0.9?'f':'m')}
 else if(type==='friends'){const a=rnd()<0.6?'teen':'adult';const k=RI(2,4);for(let i=0;i<k;i++)add(a,rnd()<.5?'m':'f')}
 else if(type==='solo')add(rnd()<0.8?'adult':'teen',rnd()<.5?'m':'f');else{add('senior','m');add('senior','f')}
 g.members=g.members.filter(m=>m.slot>=0);for(const m of g.members){if(m.age==='adult'||m.age==='senior')g.money+=RI(4,10)*10000;else if(m.age==='teen')g.money+=RI(2,5)*10000}
 if(g.money===0)g.money=30000;return g}
function think(m,txt){m.th.unshift({t:txt,d:dayStr()});if(m.th.length>5)m.th.pop()}
function gThink(g,txt){g.members.forEach(m=>think(m,txt))}
function gAvg(g,k){let s=0;for(const m of g.members)s+=m[k];return s/g.members.length}
function gMax(g,k){let s=-1e9;for(const m of g.members)s=Math.max(s,m[k]);return s}
function gMin(g,k){let s=1e9;for(const m of g.members)s=Math.min(s,m[k]);return s}
function addHap(g,v){for(const m of g.members)m.hap=clamp(m.hap+v,0,100)}
function removeGroup(g){for(const m of g.members)freeMember(m);g.members=[];g.st='gone';const i=groups.indexOf(g);if(i>=0)groups.splice(i,1)}
function freeMember(m){if(m.slot>=0){hideSlot(m.slot);freeSlots.push(m.slot);m.slot=-1}if(sel&&sel.m===m)closeInfo();if(carry&&carry.m===m)carry=null}
function placeGroupAt(g,c){g.x=c[0]+.5+g.lane[0];g.z=c[1]+.5+g.lane[1];g.path=[];for(const m of g.members){m.x=m.rx=g.x;m.z=m.rz=g.z}}
function spawnGroup(){const g=mkGroup();if(!g.members.length)return;groups.push(g);g.x+=R(-1.5,1.5);g.z+=R(0,2)}

function bub(g,e){g.bub=e;g.bubT=4.5}
function rideOk(o){return o.open&&!o.broken&&(!o.trk||!!o.cdef)}
function decide(g){g.goal=null;g.path=[];const ti=tileOf(g);if(ti<0||S.path[ti]!==1){goOff(g);return}
 bfs(ti);const n=g.members.length;const rainy=S.weather.k==='rain';
 const hap=gAvg(g,'hap'),hun=gMax(g,'hun'),thi=gMax(g,'thi'),bla=gMax(g,'bla'),en=gMin(g,'en'),nau=gMax(g,'nau');
 const leave=(why,e)=>{if(why)gThink(g,why);if(e)bub(g,e);if(dist[GATE]>=0)goTo(g,GATE,'leave');else{g.goal={kind:'leave'};g.st='off';g.tx=GX+.5;g.tz=GZ+.5}};
 if(hap<18){leave('이 공원 별로야… 집에 갈래 😞','😞');return}
 if(g.age>g.stay*(rainy?0.75:1)||en<12){leave('피곤해, 이제 집에 가자 🥱','🥱');return}
 if(g.money<3000){const atm=findShop(g,'atm');if(atm&&!g.atm){goTo(g,atm.t,'shop',atm.o);return}leave('돈을 다 썼어 💸','💸');return}
 if((g.bladT||0)>25){leave('화장실이 없어서 집에 간다!! 😡','😡');return}
 if(nau>55){const b=findBench(g,10);if(b>=0){goTo(g,b,'bench');return}}
 if(nau>75){const a=findShop(g,'aid');if(a){goTo(g,a.t,'shop',a.o);return}}
 if(bla>70){const s=findShop(g,'toilet');if(s){goTo(g,s.t,'shop',s.o);return}gThink(g,'화장실이 없잖아!! 😡');bub(g,'😡');addHap(g,-5)}
 if(hun>60){const s=findShop(g,'food');if(s){goTo(g,s.t,'shop',s.o);return}gThink(g,'배고파 죽겠는데 먹을 데가 없어 😠');bub(g,'😠');addHap(g,-3)}
 if(thi>60){const s=findShop(g,'drink');if(s){goTo(g,s.t,'shop',s.o);return}gThink(g,'목말라… 음료 파는 곳 없나 🥤');bub(g,'🥤');addHap(g,-2)}
 if(rainy&&g.members.some(m=>!m.umb)&&g.money>10000&&rnd()<0.7){const s=findShop(g,'umbrella');if(s){goTo(g,s.t,'shop',s.o);return}}
 if(en<35){const b=findBench(g,12);if(b>=0){goTo(g,b,'bench');return}}
 const r=rnd();
 if(r<0.68){const ride=chooseRide(g);if(ride){goTo(g,ride.join,'ride',ride);return}}
 if(r<0.86&&lists.pens.length){const p=choosePen(g);if(p){goTo(g,p.t,'watch',p.o);return}}
 if(r<0.93){const s=findShop(g,'gift',true)||findShop(g,'info',true);if(s&&g.money>20000){goTo(g,s.t,'shop',s.o);return}}
 wander(g)}
function goTo(g,t,kind,ref){g.goal={kind,ref,t};g.path=pathTo(t);g.st='walk'}
function goOff(g){const t=nearestPath(g.x,g.z);if(t<0){g.st='off';g.tx=GX+.5;g.tz=GZ+.5;g.goal={kind:'leave'};return}g.st='off';g.tx=t%N+.5+g.lane[0];g.tz=(t/N|0)+.5+g.lane[1];g.goal={kind:'wander'}}
function wander(g){const c=[];for(let i=0;i<N*N;i++)if(dist[i]>=3&&dist[i]<=12)c.push(i);if(c.length){goTo(g,pick(c),'wander')}else{g.st='idle';g.t=R(1,3)}}
function findShop(g,k,any){let best=null,bd=1e9;for(const o of lists.shops){const d=getDef(o);if(k==='umbrella'?!d.fx.umb:d.k!==k)continue;if(!o.open||o.join<0)continue;const t=o.join;if(dist[t]<0)continue;const s=dist[t]+(any?R(0,12):R(0,4));if(s<bd){bd=s;best={o,t}}}return best}
function findBench(g,maxD){let b=-1,bd=1e9;for(const t of lists.bench){if(dist[t]<0||dist[t]>maxD)continue;if((benchUse.get(t)||0)>=2)continue;if(dist[t]<bd){bd=dist[t];b=t}}return b}
const benchUse=new Map();
function rideValue(d){return d.ex*900+d.in*250+1500}
function chooseRide(g){const tol=g.type==='family'||g.type==='seniors'?gMin(g,'tol'):gAvg(g,'tol'),n=g.members.length;let tot=0;const c=[];
 for(const o of lists.rides){if(!rideOk(o)||o.join<0)continue;const t=o.join;if(dist[t]<0)continue;const d=getDef(o);if(d.in>tol+1)continue;if(d.cap<n)continue;
  const qp=o.queue.reduce((a,q)=>a+q.members.length,0);const wait=qp/d.cap*(d.dur+2);
  let w=(d.ex*d.ex)*(1+Math.min(o.queue.length,6)*0.06)*(1+Math.min(o.pop,30)*0.02)/(1+wait/25)/(1+dist[t]*0.025)*(d.in>4&&g.type!=='family'&&g.type!=='seniors'?1.4:1);
  if(o.lastG&&o.lastG.has(g.id))w*=0.15;if(o.price>rideValue(d)*1.8)w*=0.25;if(o.price*n>g.money)continue;c.push([o,w]);tot+=w}
 if(!c.length)return null;let r=rnd()*tot;for(const[o,w]of c){r-=w;if(r<=0)return o}return c[0][0]}
function choosePen(g){let best=null,bs=-1;for(const o of lists.pens){let bt=-1,bd=1e9;for(const[x,z]of perim(o)){const t=idx(x,z);if(dist[t]>=0&&dist[t]<bd){bd=dist[t];bt=t}}if(bt<0)continue;const s=getDef(o).ap*o.an*R(0.5,1.5)/(1+bd*0.04)*(o.seen&&o.seen.has(g.id)?0.2:1);if(s>bs){bs=s;best={o,t:bt}}}return best}
function arrive(g){const G=g.goal;if(!G){g.st='idle';g.t=0.3;return}const o=G.ref;
 switch(G.kind){
 case'ride':{if(!objMap.has(o.id)||!o.open){g.st='idle';g.t=0.5;return}if(o.broken){gThink(g,getDef(o).n+' 고장났네… 😒');bub(g,'😒');addHap(g,-4);g.st='idle';g.t=0.5;return}
  if(o.queue.length*g.members.length>getDef(o).cap*4&&rnd()<0.5){gThink(g,getDef(o).n+' 줄이 너무 길어 😩');bub(g,'😩');g.st='idle';g.t=0.3;return}
  o.queue.push(g);g.st='queue';g.wait=0;g.qride=o;return}
 case'shop':buyAt(g,o);return;
 case'bench':{const c=benchUse.get(G.t)||0;if(c>=2||S.pbroken[G.t]){g.st='idle';g.t=0.2;return}benchUse.set(G.t,c+1);g.bench=G.t;g.st='sit';g.t=R(8,16);const x=G.t%N,z=G.t/N|0;g.x=x+.5;g.z=z+.25;g.head=0;return}
 case'watch':{if(!objMap.has(o.id)){g.st='idle';return}g.st='watch';g.t=R(5,9);(o.seen=o.seen||new Set()).add(g.id);g.wref=o;const d=getDef(o);gThink(g,d.e+' '+d.n+' 귀여워/멋져!');if(rnd()<0.5)bub(g,d.e);return}
 case'leave':g.st='exit';return;
 default:g.st='idle';g.t=R(0.3,1.5)}}
function buyAt(g,o){if(!objMap.has(o.id)){g.st='idle';return}const d=getDef(o);let buyers=g.members;
 if(d.k==='food')buyers=g.members.filter(m=>m.hun>35||rnd()<0.4);else if(d.k==='drink')buyers=g.members.filter(m=>m.thi>35||rnd()<0.4);else if(d.k==='toilet')buyers=g.members.filter(m=>m.bla>30);else if(d.k==='aid')buyers=g.members.filter(m=>m.nau>40);
 else if(d.fx.umb)buyers=g.members.filter(m=>!m.umb);else if(d.k==='gift')buyers=g.members.filter(m=>rnd()<0.6);
 if(!buyers.length)buyers=[g.members[0]];
 if(d.k==='atm'){const v=g.members.filter(m=>m.age==='adult'||m.age==='senior').length*RI(3,6)*10000||30000;g.money+=v;g.atm=true;gThink(g,'ATM에서 돈 뽑았다 🏧');g.st='shop';g.t=1.5;return}
 const fair=d.fx.umb?7000:d.k==='food'?(d.fx.f||10)*150:d.k==='drink'?(d.fx.t||10)*100:d.k==='gift'?(d.fx.h||5)*1000:3000;
 if(o.price>fair*2.2&&d.price>0){gThink(g,d.n+' 너무 비싸! 바가지야 😤');bub(g,'💸');addHap(g,-5);g.st='idle';g.t=0.5;return}
 const cost=o.price*buyers.length;if(cost>g.money){gThink(g,'돈이 모자라 😢');g.st='idle';g.t=0.5;return}
 g.money-=cost;if(cost>0){earn('shop',cost);spend('goods',Math.round(cost*(d.k==='gift'?0.45:0.35)));o.inc+=cost;floatMoney(o.x+.5,2.2,o.z+.5,cost)}o.sales+=buyers.length;
 for(const m of buyers){const f=d.fx;if(f.f){m.hun=Math.max(0,m.hun-f.f*1.6);m.eat=R(15,35)}if(f.t){m.thi=Math.max(0,m.thi-f.t*1.6);m.bla=Math.min(100,m.bla+15);m.eat=Math.max(m.eat,R(10,25))}if(f.en)m.en=Math.min(100,m.en+f.en);if(f.h)m.hap=Math.min(100,m.hap+f.h);
  if(f.bal){m.bal=true;setMemberColors(m)}if(f.hat){m.hat=true;setMemberColors(m)}if(f.umb){m.umb=true;setMemberColors(m)}if(d.k==='toilet'){m.bla=0;m.hap=Math.min(100,m.hap+3)}if(d.k==='aid'){m.nau=0;m.hap+=5}if(d.k==='info')m.hap=Math.min(100,m.hap+4)}
 if(d.k==='toilet')g.bladT=0;
 if(d.k==='food'){gThink(g,d.e+' 맛있다!');bub(g,d.e)}else if(d.k==='drink')gThink(g,d.e+' 시원해~');else if(d.k==='toilet'){gThink(g,'휴, 살았다 🚻');bub(g,'😌')}else if(d.fx.umb)gThink(g,'우산 샀다 ☂️');
 g.st='shop';g.t=d.k==='toilet'?3:1.5}

// 놀이기구 운영
function qSlots(o){if(o.qslots)return o.qslots;const s=[];
 if(o.qchain&&o.qchain.length){const ch=o.qchain;for(let i=0;i<ch.length;i++){const a=ch[i],b=ch[Math.min(i+1,ch.length-1)],c0=ch[Math.max(i-1,0)];let dx=(b%N)-(c0%N),dz=((b/N)|0)-((c0/N)|0);const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
   for(const f of[-0.3,0,0.3])s.push([a%N+.5+dx*f,(a/N|0)+.5+dz*f])}}
 const e=o.join>=0?o.join:-1;if(e>=0){bfs(e);const tiles=[];for(let i=0;i<N*N;i++)if(dist[i]>=0&&dist[i]<=3)tiles.push(i);tiles.sort((a,b)=>dist[a]-dist[b]);const offs=[[0,0],[0.28,0.22],[-0.28,-0.22],[0.28,-0.22],[-0.28,0.22]];
  for(const t of tiles)for(const f of offs)s.push([t%N+.5+f[0],(t/N|0)+.5+f[1]])}
 o.qslots=s.length?s:[[o.ent[0]+.5,o.ent[1]+.5]];return o.qslots}
function rideStep(o,dt){const d=getDef(o);if(o.broken)return;if(o.trk&&!o.cdef)return;
 if(o.st==='idle'){if(o.open&&o.queue.length){o.st='load';o.t=1.8}}
 else if(o.st==='load'){o.t-=dt;if(o.t<=0){let seats=d.cap;const q=o.queue;for(let i=0;i<q.length&&seats>0;){const g=q[i];const n=g.members.length;if(n>seats){i++;continue}const cost=o.price*n;
   if(o.price>rideValue(d)*1.8&&rnd()<0.6){gThink(g,d.n+' 가격이 너무 비싸 😤');bub(g,'💸');addHap(g,-6);q.splice(i,1);g.st='idle';g.t=0.3;g.qride=null;continue}
   if(cost>g.money){gThink(g,'탈 돈이 없어 😢');q.splice(i,1);g.st='idle';g.t=0.3;g.qride=null;continue}
   g.money-=cost;if(cost>0){earn('ride',cost);o.inc+=cost}q.splice(i,1);o.riding.push(g);g.st='ride';g.qride=null;seats-=n}
  if(o.riding.length){o.st='run';o.t=d.dur;o.travel=0;o.trainS=o.sPark;const tot=o.riding.reduce((a,g)=>a+g.members.length,0)*o.price;if(tot)floatMoney(o.x+o.w/2,3,o.z+o.h/2,tot)}else o.st='idle'}}
 else if(o.st==='run'){if(o.trk){const F=o.tF,n=F.n,ds=F.len/n;const i=Math.floor((((o.trainS%F.len)+F.len)%F.len)/ds)%n;const v=Math.max(0.6,o.vtab[i]||1);o.trainS+=v*dt;o.travel+=v*dt;if(o.travel>=(o.trk.laps||1)*F.len){o.trainS=o.sPark;o.t=0}else o.t=1}else o.t-=dt;
  if(o.t<=0){unload(o);o.rel=Math.max(0,o.rel-(0.7+d.in*0.18));const ch=Math.pow((100-o.rel)/100,1.5)*0.38+0.007;
   if(rnd()<ch){o.broken=true;o.st='broken';toast('🔧 '+d.e+' '+jo(d.n,'이','가')+' 고장났어요!','bad');sfx('break');const leaving=o.queue.splice(0);leaving.forEach(g=>{gThink(g,d.n+' 고장이래… 😠');bub(g,'😠');addHap(g,-6);g.st='idle';g.t=R(0.2,1);g.qride=null})}else o.st='idle'}}}
function unload(o){const d=getDef(o);const exOk=o.ex&&inb(...o.ex)&&S.path[idx(...o.ex)]===1;const ex=exOk?o.ex:(o.join>=0?[o.join%N,o.join/N|0]:o.ent);(o.lastG=o.lastG||new Set());
 for(const g of o.riding){placeGroupAt(g,ex);g.st='idle';g.t=R(0.5,1.5);o.lastG.add(g.id);if(o.lastG.size>300)o.lastG.clear();let scared=false,vom=false;
  for(const m of g.members){m.rides++;o.riders++;let h=d.ex*2.6+3;if(d.in>m.tol){h-=12;scared=true;think(m,d.n+' 너무 무서웠어 😱');
    if(d.in>m.tol+2&&rnd()<0.5){addLitter(g.x+R(-0.3,0.3),g.z+R(-0.3,0.3),'v');m.nau=Math.max(0,m.nau-30);m.hap=Math.max(0,m.hap-6);think(m,'너무 무서워서 길바닥에 토했어 🤮');S.stats.vomit++;vom=true}}
   else think(m,d.n+' 최고야! '+d.e);m.hap=clamp(m.hap+h,0,100);m.nau=clamp(m.nau+d.na*11*(1-m.ntol)*R(0.75,1.3),0,100);m.en=Math.max(0,m.en-3);if(m.nau>60)think(m,'우욱… 속이 안 좋아 🤢')}
  if(vom){bub(g,'🤮');for(const q of groups)if(q!==g&&Math.abs(q.x-g.x)<2&&Math.abs(q.z-g.z)<2)addHap(q,-3)}else if(scared)bub(g,'😱');else if(g.members.some(m=>m.nau>60))bub(g,'🤢');else if(rnd()<0.35)bub(g,'😍')}
 o.pop=o.pop*0.9+o.riding.length;o.riding=[]}
// ================================================================ 직원
function hire(type){const T=STAFF_T[type];if(!canPay(200000))return;spend('wage',200000);const s={id:S.nid++,type,name:pick(SUR)+pick(rnd()<.5?GN_M:GN_F),skill:1,morale:65,wage:T.wage,lazy:R(0.3,1),disc:0,x:GX+.5,z:GZ+.5,
 mascot:type==='ent'?pick(MASCOTS):null,hired:S.day};S.staff.push(s);initStaff(s);toast(T.e+' '+T.n+' '+s.name+' 고용!','good');sfx('build');return s}
function initStaff(s){s.path=[];s.st='idle';s.t=R(0.2,1);s.task=null;s.vx=s.x;s.vz=s.z;const T=STAFF_T[s.type];const g=new THREE.Group();
 box(g,0.13,0.28,0.09,0x2b2b2b);
 if(s.type==='ent'){const b=sph(g,0.2,T.col,0,0.45,0,10);b.scale.y=1.2;const h=emojiSprite(s.mascot,0.62);h.position.y=0.92;g.add(h)}
 else{box(g,0.19,0.26,0.12,T.col,0,0.28,0);sph(g,0.085,0xffdbb5,0,0.62,0,10);
  if(s.type==='mech'){cyl(g,0.1,0.1,0.06,0xffc21a,0,0.68,0,10)}
  else if(s.type==='guard'){cyl(g,0.1,0.1,0.07,0x1a2340,0,0.68,0,10);box(g,0.06,0.06,0.02,0xffd34a,0.05,0.45,0.065)}
  else{cyl(g,0.012,0.012,0.6,0x8a5a2b,0.14,0,0.06,4).rotation.z=0.25;cyl(g,0.08,0.06,0.04,0xffd34a,0.2,0.0,0.06,6);cyl(g,0.09,0.09,0.05,0x1d6b2f,0,0.68,0,10)}}
 g.scale.setScalar(1.15);g.traverse(o=>{if(o.isMesh)o.castShadow=false});const icon=emojiSprite('💤',0.45,true);icon.position.y=1.1;icon.visible=false;g.add(icon);s.icon=icon;s.mesh=g;scene.add(g)}
function staffEff(s){return(0.65+0.12*s.skill)*(0.55+s.morale/220)}
function staffStep(s,dt){const eff=staffEff(s);if(s.disc>0)s.disc-=dt/DAY;
 if(s.st==='slack'){s.t-=dt;if(s.t<=0){s.st='idle';s.icon.visible=false}return}
 if(s.st!=='work'&&s.disc<=0&&rnd()<(1-s.morale/100)*s.lazy*0.012*dt){s.st='slack';s.t=R(6,14);s.icon.material.map=emojiTex('💤');s.icon.visible=true;return}
 if(s.st==='walk'){if(moveAlong(s,dt,(s.type==='janitor'?1.85:1.55)*eff)){if(s.task){s.st='work';s.t=s.task.k==='fix'?7/eff:s.task.k==='insp'?3.5/eff:s.task.k==='repair'?2.5/eff:1.0/eff;s.icon.material.map=emojiTex(s.task.k==='clean'?'🧹':'🔧');s.icon.visible=true}else{s.st='idle';s.t=R(0.1,0.6)}}return}
 if(s.st==='work'){s.t-=dt;if(s.task&&s.task.k==='fix'&&!objMap.get(s.task.o)){s.st='idle';s.task=null;s.icon.visible=false;return}if(s.t<=0){finishTask(s);s.icon.visible=false;s.task=null;s.st='idle';s.t=0.2}return}
 if(s.st==='idle'){s.t-=dt;if(s.t>0)return;const ti=tileOf(s);if(ti<0||S.path[ti]!==1){const n=nearestPath(s.x,s.z);if(n>=0){s.x=n%N+.5;s.z=(n/N|0)+.5}return}
  bfs(ti);if(findTask(s))return;
  const c=[];const roam=s.type==='ent'||s.type==='guard';const lo=roam?5:1,hi=roam?16:4;for(let i=0;i<N*N;i++)if(dist[i]>=lo&&dist[i]<=hi)c.push(i);if(c.length){s.path=pathTo(pick(c));s.st='walk'}else s.t=R(0.5,1.5)}}
function moveAlong(e,dt,spd){if(!e.path.length)return true;const n=e.path[0];if(S.path[n]!==1){e.path=[];return true}const tx=n%N+.5+(e.lane?e.lane[0]:0),tz=(n/N|0)+.5+(e.lane?e.lane[1]:0);const dx=tx-e.x,dz=tz-e.z,d=Math.hypot(dx,dz),st=spd*dt;
 if(d>0.001)e.head=Math.atan2(dx,dz);if(d<=st){e.x=tx;e.z=tz;e.path.shift();return!e.path.length}e.x+=dx/d*st;e.z+=dz/d*st;return false}
const claimed=new Set();
function findTask(s){
 if(s.type==='janitor'){let bt=-1,bd=1e9;for(let i=0;i<N*N;i++){if(dist[i]<0||dist[i]>22||claimed.has(i))continue;const dirt=litCnt[i]+vomCnt[i]*2;const full=S.padd[i]==='bin'&&S.bin[i]>=6;const brk=S.padd[i]&&S.pbroken[i];if(!dirt&&!full&&!brk)continue;const sc=dist[i]-(vomCnt[i]?3:0)-(full?2:0)-(brk?2:0);if(sc<bd){bd=sc;bt=i}}
  if(bt>=0){claimed.add(bt);s.task={k:S.pbroken[bt]&&!litCnt[bt]&&!vomCnt[bt]?'repair':'clean',t:bt};s.path=pathTo(bt);s.st='walk';return true}return false}
 if(s.type==='mech'){let best=null,bd=1e9;for(const o of lists.rides){if(!o.broken||(o.mech&&o.mech!==s.id&&S.staff.some(x=>x.id===o.mech)))continue;const t=accessTile(o);if(t<0)continue;if(dist[t]<bd){bd=dist[t];best=[o,t]}}
  if(!best)for(const o of lists.rides){if(o.broken||o.rel>72||(o.mech&&S.staff.some(x=>x.id===o.mech)))continue;const t=accessTile(o);if(t<0||dist[t]>28)continue;if(dist[t]<bd){bd=dist[t];best=[o,t]}}
  if(best){const[o,t]=best;o.mech=s.id;s.task={k:o.broken?'fix':'insp',o:o.id};s.path=pathTo(t);s.st='walk';return true}return false}
 return false}
function accessTile(o){if(o.join>=0&&dist[o.join]>=0)return o.join;for(const[x,z]of perim(o)){const t=idx(x,z);if(S.path[t]===1&&dist[t]>=0)return t}return-1}
function finishTask(s){const k=s.task;if(!k)return;if(k.k==='clean'||k.k==='repair'){claimed.delete(k.t);const x0=k.t%N,z0=k.t/N|0;const area=new Set();for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const X=x0+dx,Z=z0+dz;if(inb(X,Z)){const t=idx(X,Z);if(litCnt[t]+vomCnt[t]){area.add(t);litCnt[t]=0;vomCnt[t]=0}}}if(area.size){litter=litter.filter(l=>!area.has(l.t));litDirty=true}
  if(S.padd[k.t]==='bin')S.bin[k.t]=0;if(S.pbroken[k.t]){S.pbroken[k.t]=0;refreshPadd(k.t);markDirty()}
  for(const nb of[k.t-1,k.t+1,k.t-N,k.t+N]){if(nb>=0&&nb<N*N&&S.padd[nb]==='bin'&&S.bin[nb]>=6)S.bin[nb]=0}}
 else{const o=objMap.get(k.o);if(!o)return;o.mech=0;if(k.k==='fix'){o.broken=false;o.st='idle';o.rel=Math.min(100,55+s.skill*8);o.mk.b.visible=false;toast('✅ '+getDef(o).n+' 수리 완료 ('+s.name+')','good')}else o.rel=Math.min(100,o.rel+22+s.skill*4)}}
function fireStaff(s){scene.remove(s.mesh);S.staff=S.staff.filter(x=>x!==s);if(s.task&&s.task.t!==undefined)claimed.delete(s.task.t);if(s.task&&s.task.o){const o=objMap.get(s.task.o);if(o)o.mech=0}if(sel&&sel.s===s)closeInfo()}
function guardNear(x,z,r){for(const s of S.staff)if(s.type==='guard'&&Math.abs(s.x-x)<r&&Math.abs(s.z-z)<r)return true;return false}

// ================================================================ 쓰레기·구토
let litDirty=true;
const litMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.09,0.05,0.12),new THREE.MeshLambertMaterial(),2000);litMesh.count=0;scene.add(litMesh);
const vomMesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17,0.2,0.02,9),M(0x9acd32),800);vomMesh.count=0;scene.add(vomMesh);
const LITC=[0xffffff,0xff4f6d,0xffc21a,0x2b9bff,0xd0b090].map(c=>new THREE.Color(c));
function addLitter(x,z,type){const t=tileOf({x,z});if(t<0)return;if(litter.length>2600)return;litter.push({x,z,t,type,c:RI(0,4),r:rnd()*6});if(type==='v')vomCnt[t]++;else litCnt[t]++;litDirty=true}
function rebuildLitter(){let a=0,b=0;for(const l of litter){dummy.position.set(l.x,PATHY+0.03,l.z);dummy.rotation.set(0,l.r,0);dummy.scale.set(1,1,1);dummy.updateMatrix();if(l.type==='v'){if(b<800)vomMesh.setMatrixAt(b++,dummy.matrix)}else if(a<2000){litMesh.setMatrixAt(a,dummy.matrix);litMesh.setColorAt(a,LITC[l.c]);a++}}
 litMesh.count=a;vomMesh.count=b;litMesh.instanceMatrix.needsUpdate=true;if(litMesh.instanceColor)litMesh.instanceColor.needsUpdate=true;vomMesh.instanceMatrix.needsUpdate=true;litDirty=false}
function nearCount(arr,t){const x=t%N,z=t/N|0;let s=0;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Z=z+dz;if(inb(X,Z))s+=arr[idx(X,Z)]}return s}
function benchNear(x,z,r){for(const t of lists.bench){if(Math.abs(t%N+.5-x)<=r&&Math.abs((t/N|0)+.5-z)<=r)return true}return false}
function binNear(x,z){let b=-1,bd=1e9;for(const t of lists.bin){const dx=t%N+.5-x,dz=(t/N|0)+.5-z,d=dx*dx+dz*dz;if(d<=12&&d<bd&&S.bin[t]<10){bd=d;b=t}}return b}
// ================================================================ 손님 렌더 (인스턴스)
const pMat=new THREE.MeshLambertMaterial();
const mkI=(geo)=>{const m=new THREE.InstancedMesh(geo,pMat,MAXP);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.count=MAXP;m.frustumCulled=false;scene.add(m);return m};
const P={legs:mkI(new THREE.BoxGeometry(0.13,0.28,0.09).translate(0,0.14,0)),torso:mkI(new THREE.BoxGeometry(0.2,0.26,0.12).translate(0,0.41,0)),head:mkI(new THREE.SphereGeometry(0.088,10,8).translate(0,0.63,0)),
 hair:mkI(new THREE.SphereGeometry(0.095,10,6,0,6.283,0,1.6).translate(0,0.645,-0.004)),long:mkI(new THREE.BoxGeometry(0.17,0.2,0.05).translate(0,0.56,-0.075)),skirt:mkI(new THREE.ConeGeometry(0.16,0.24,10).translate(0,0.22,0)),
 bal:mkI(new THREE.SphereGeometry(0.11,8,6).scale(1,1.2,1).translate(0.12,1.05,0)),str:mkI(new THREE.BoxGeometry(0.008,0.38,0.008).translate(0.12,0.75,0)),cap:mkI(new THREE.CylinderGeometry(0.1,0.1,0.05,10).translate(0,0.71,0.01)),
 umb:mkI(new THREE.ConeGeometry(0.34,0.16,8,1,true).translate(0,0.98,0)),stick:mkI(new THREE.BoxGeometry(0.012,0.32,0.012).translate(0,0.78,0))};
P.umb.material=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
const ZERO=new THREE.Matrix4().makeScale(0,0,0);const _c=new THREE.Color();
function hideSlot(s){for(const k in P)P[k].setMatrixAt(s,ZERO)}
for(let i=0;i<MAXP;i++)hideSlot(i);for(const k in P){for(let i=0;i<MAXP;i++)P[k].setColorAt(i,_c.set(0xffffff))}
function setMemberColors(m){const s=m.slot;if(s<0)return;P.legs.setColorAt(s,_c.set(m.pants));P.torso.setColorAt(s,_c.set(m.shirt));P.head.setColorAt(s,_c.set(m.skin));P.hair.setColorAt(s,_c.set(m.hair));P.long.setColorAt(s,_c.set(m.hair));P.skirt.setColorAt(s,_c.set(m.pants===0x1e1e1e?0xff6fa8:m.shirt));P.bal.setColorAt(s,_c.set(m.balC||(m.balC=pick(BRIGHT))));P.str.setColorAt(s,_c.set(0xdddddd));P.cap.setColorAt(s,_c.set(m.capC||(m.capC=pick(BRIGHT))));
 P.umb.setColorAt(s,_c.set(m.umbC||(m.umbC=pick(BRIGHT))));P.stick.setColorAt(s,_c.set(0x333333));for(const k in P)P[k].instanceColor.needsUpdate=true}
const FORM=[[0,0],[0.24,0.05],[-0.24,0.05],[0.12,-0.24],[-0.12,-0.24],[0,0.26]];
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_v=new THREE.Vector3(),_s=new THREE.Vector3(),_e=new THREE.Euler();
function renderPeople(t,dt){const rainy=S.weather.k==='rain';for(const g of groups){const vis=g.st!=='ride'&&g.st!=='gone';let qx=null,qz=null;
  if(g.st==='queue'&&g.qride){const sl=qSlots(g.qride);const k=g.qride.queue.indexOf(g);const p=sl[Math.min(Math.max(k,0),sl.length-1)];qx=p[0];qz=p[1]}
  const ch=Math.cos(g.head),sh=Math.sin(g.head);const moving=g.st==='walk'||g.st==='off'||g.st==='enter'||g.st==='exit';
  g.members.forEach((m,i)=>{if(m.slot<0)return;if(!vis||m.dead){hideSlot(m.slot);return}
   let tx,tz;const f=FORM[i%FORM.length];
   if(carry&&carry.m===m){tx=carry.x;tz=carry.z}else if(m.drown!=null||m.prey){tx=m.rx;tz=m.rz}else{const bx=qx??g.x,bz=qz??g.z;const sp=g.st==='sit'?0.55:1;tx=bx+(f[0]*ch+f[1]*sh)*sp;tz=bz+(-f[0]*sh+f[1]*ch)*(g.st==='sit'?0.2:1)}
   const k=Math.min(1,dt*8);m.rx+=(tx-m.rx)*k;m.rz+=(tz-m.rz)*k;
   let y=PATHY;if(moving)y+=Math.abs(Math.sin(t*11+m.id))*0.035;if(g.st==='sit')y=PATHY+0.06;if(carry&&carry.m===m)y=1.4+Math.sin(t*6)*0.08;if(m.drown!=null)y=-m.drown*0.7;
   const sc=m.sc*(m.prey&&m.prey.eat?Math.max(0,1-m.prey.eat):1);_e.set(carry&&carry.m===m?Math.sin(t*8)*0.4:0,g.head,0);_q.setFromEuler(_e);_v.set(m.rx,y,m.rz);_s.set(sc,g.st==='sit'?sc*0.8:sc,sc);_m4.compose(_v,_q,_s);
   const s=m.slot;P.legs.setMatrixAt(s,_m4);P.torso.setMatrixAt(s,_m4);P.head.setMatrixAt(s,_m4);P.hair.setMatrixAt(s,m.hat?ZERO:_m4);P.long.setMatrixAt(s,m.longHair?_m4:ZERO);P.skirt.setMatrixAt(s,m.skirt?_m4:ZERO);
   P.bal.setMatrixAt(s,m.bal&&!(rainy&&m.umb)?_m4:ZERO);P.str.setMatrixAt(s,m.bal&&!(rainy&&m.umb)?_m4:ZERO);P.cap.setMatrixAt(s,m.hat?_m4:ZERO);const u=rainy&&m.umb?_m4:ZERO;P.umb.setMatrixAt(s,u);P.stick.setMatrixAt(s,u)})}
 for(const k in P)P[k].instanceMatrix.needsUpdate=true}
// 손님 머리 위 감정 말풍선
const bubPool=[];for(let i=0;i<60;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:emojiTex('😀'),transparent:true,depthWrite:false}));sp.scale.set(0.55,0.55,1);sp.visible=false;sp.renderOrder=5;scene.add(sp);bubPool.push(sp)}
const bubBg=canvasTex(128,(x,s)=>{x.fillStyle='rgba(255,255,255,.92)';x.beginPath();x.arc(s/2,s/2-6,s/2-10,0,7);x.fill();x.beginPath();x.moveTo(s/2-12,s-26);x.lineTo(s/2,s-4);x.lineTo(s/2+10,s-26);x.fill()});
const bubBgPool=[];for(let i=0;i<60;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:bubBg,transparent:true,depthWrite:false}));sp.scale.set(0.72,0.72,1);sp.visible=false;sp.renderOrder=4;scene.add(sp);bubBgPool.push(sp)}
function renderBubbles(dt){const list=[];for(const g of groups){if(g.bubT>0){g.bubT-=dt;if(g.st==='ride'||g.st==='gone'||!g.members.length)continue;const m=g.members[0];const d=(m.rx-cam.tx)**2+(m.rz-cam.tz)**2;if(d<cam.dist*cam.dist*1.2)list.push([d,g])}}
 list.sort((a,b)=>a[0]-b[0]);for(let i=0;i<bubPool.length;i++){const sp=bubPool[i],bg=bubBgPool[i];if(i<list.length){const g=list[i][1],m=g.members[0];const y=(carry&&carry.m===m?1.4:PATHY)+m.sc*0.95+0.35;sp.visible=bg.visible=true;
   if(sp.material.map!==emojiTex(g.bub))sp.material.map=emojiTex(g.bub);sp.position.set(m.rx,y,m.rz);bg.position.set(m.rx,y+0.02,m.rz);const a=Math.min(1,g.bubT);sp.material.opacity=bg.material.opacity=a}else{sp.visible=bg.visible=false}}}
// ================================================================ 시뮬레이션
let spawnAcc=0,tickAcc=0,rateAcc=0,adBuff=0;
function inPark(){let n=0;for(const g of groups)if(g.st!=='enter'&&g.st!=='exit')n+=g.members.length;return n}
function guestCount(){let n=0;for(const g of groups)n+=g.members.length;return n}
function species(){return new Set(lists.pens.map(o=>o.type)).size}
function openRides(){return lists.rides.filter(o=>rideOk(o)&&o.join>=0)}
function attractRate(){const rd=openRides();const rides=rd.length,sp=species(),sh=lists.shops.length;const coasters=rd.filter(o=>getDef(o).cat==='coaster').length;const bestEx=rd.reduce((m,o)=>Math.max(m,getDef(o).ex),0);
 const attract=4+rides*3+coasters*2+Math.max(0,bestEx-6)*3+sp*1.6+sh*0.5+Math.min(lists.deco.length,80)*0.05;const mood=Math.pow(S.rating/600,1.6);
 const feeF=clamp(1.25-S.fee/(12000+rides*1100+sp*500),0.05,1.25);const wf=S.weather.k==='rain'?0.55:S.weather.k==='cloud'?0.9:1;return attract*mood*feeF*(1+adBuff)*wf*3.2}
function step(dt){S.t+=dt;if(dirty)rebuildLists();
 const dayN=Math.floor(S.t/DAY);if(dayN>S.day){S.day=dayN;newDay()}
 if(guestCount()<MAXP-12){spawnAcc+=attractRate()/DAY*dt;while(spawnAcc>=2.4){spawnAcc-=2.4;spawnGroup()}}
 for(const o of lists.rides)rideStep(o,dt);
 for(let i=groups.length-1;i>=0;i--)groupStep(groups[i],dt);
 for(const s of S.staff)staffStep(s,dt);
 tickAcc+=dt;if(tickAcc>=0.5){needsTick(tickAcc);tickAcc=0}
 rateAcc+=dt;if(rateAcc>=1){rateAcc=0;updateRating();checkGoals()}
 for(const o of lists.pens)penStep(o,dt)}
function groupStep(g,dt){g.age+=dt;if(g.cool>0)g.cool-=dt;
 switch(g.st){
 case'enter':{const tx=GX+.5+g.lane[0],tz=GZ+.5+g.lane[1];if(moveStraight(g,tx,tz,dt*1.8)){const n=g.members.length,fee=S.fee*n;
   if(g.money<fee){gThink(g,'입장료가 너무 비싸서 못 들어가 😢');bub(g,'💸');g.st='exit';S.stats.turned=(S.stats.turned||0)+1;break}g.money-=fee;earn('fee',fee);S.stats.total+=n;if(fee)floatMoney(GX+.5,2.4,GZ+.5,fee);g.st='idle';g.t=0.3}break}
 case'walk':{const spd=1.6*(g.members.some(m=>m.age==='senior')?0.8:1)*(g.members.some(m=>m.en<25)?0.75:1);if(g.path.length&&S.path[g.path[0]]!==1){g.st='idle';g.t=0.1;break}if(moveAlong(g,dt,spd))arrive(g);break}
 case'off':if(moveStraight(g,g.tx,g.tz,dt*1.4)){if(g.goal&&g.goal.kind==='leave'){g.st='exit'}else{g.st='idle';g.t=0.2}}break;
 case'idle':g.t-=dt;if(g.t<=0)decide(g);break;
 case'queue':{g.wait+=dt;const o=g.qride;if(!o||!objMap.has(o.id)||!o.queue.includes(g)){g.st='idle';g.qride=null;break}const ent=S.staff.some(s=>s.type==='ent'&&Math.abs(s.x-g.x)<4&&Math.abs(s.z-g.z)<4);
  if(g.wait>g.pat*(ent?1.6:1)*(o.qchain?1.3:1)){const i=o.queue.indexOf(g);const sl=qSlots(o);const p=sl[Math.min(i,sl.length-1)]||[g.x,g.z];if(i>=0)o.queue.splice(i,1);gThink(g,'줄이 안 줄어… 그냥 가자 😤');bub(g,'😤');addHap(g,-8);g.st='idle';g.t=0.2;g.qride=null;
   const jt=o.join>=0?o.join:-1;if(jt>=0){g.x=jt%N+.5;g.z=(jt/N|0)+.5}else{g.x=p[0];g.z=p[1]}}break}
 case'ride':break;
 case'shop':g.t-=dt;if(g.t<=0){g.st='idle';g.t=R(0.2,1)}break;
 case'sit':g.t-=dt;if(g.t<=0||(gMax(g,'nau')<15&&gMin(g,'en')>75&&g.t<6)){freeBench(g);g.st='idle';g.t=0.3}break;
 case'watch':g.t-=dt;if(g.t<=0){g.st='idle';g.t=0.3}break;
 case'exit':{if(moveStraight(g,GX+.5,N+3.5,dt*1.8)){S.stats.left+=g.members.length;removeGroup(g)}break}
 case'prey':case'drown':case'carried':break}}
function freeBench(g){if(g.bench>=0){benchUse.set(g.bench,Math.max(0,(benchUse.get(g.bench)||1)-1));g.bench=-1}}
function moveStraight(e,tx,tz,st){const dx=tx-e.x,dz=tz-e.z,d=Math.hypot(dx,dz);if(d>0.001)e.head=Math.atan2(dx,dz);if(d<=st){e.x=tx;e.z=tz;return true}e.x+=dx/d*st;e.z+=dz/d*st;return false}
function needsTick(dt){const ents=S.staff.filter(s=>s.type==='ent'),guards=S.staff.filter(s=>s.type==='guard');const rainy=S.weather.k==='rain';
 for(let gi=groups.length-1;gi>=0;gi--){const g=groups[gi];if(g.st==='enter'||g.st==='exit'||g.st==='gone'||g.st==='prey'||g.st==='drown'||g.st==='carried')continue;const t=tileOf(g);
  let env=-0.05;if(t>=0&&g.st!=='ride'){const lit=nearCount(litCnt,t),vom=nearCount(vomCnt,t);env-=Math.min(0.8,lit*0.12+vom*0.35);env+=Math.min(0.35,decoNear[t]*0.07);if(penAdj[t])env+=penAdj[t]*0.03;
   for(const s of ents)if(Math.abs(s.x-g.x)<2.6&&Math.abs(s.z-g.z)<2.6){env+=0.7;break}for(const s of guards)if(Math.abs(s.x-g.x)<3&&Math.abs(s.z-g.z)<3){env+=0.15;break}
   if(g.st==='queue'&&g.wait>25)env-=0.15;if(g.st==='watch'&&g.wref)env+=getDef(g.wref).ap*0.25}
  const sit=g.st==='sit';let wet=false;
  for(const m of g.members){const k=dt;m.hun=Math.min(100,m.hun+0.5*k);m.thi=Math.min(100,m.thi+0.62*k);m.bla=Math.min(100,m.bla+0.38*k);m.en=clamp(m.en+(sit?3.2:-0.22)*k,0,100);m.nau=Math.max(0,m.nau-(sit?3.5:0.45)*k);
   let h=env;if(m.hun>75)h-=0.3;if(m.thi>75)h-=0.3;if(m.bla>85)h-=0.6;if(m.en<20)h-=0.2;if(m.nau>50)h-=0.3;if(rainy&&!m.umb&&g.st!=='ride'){h-=0.25;wet=true}m.hap=clamp(m.hap+h*k,0,100);
   if(m.eat>0){m.eat-=k;if(m.eat<=0){const b=binNear(g.x,g.z);if(b>=0){S.bin[b]+=1;if(S.bin[b]>=10)maybeBinFull(b)}else if(rnd()<0.45){addLitter(g.x+R(-0.35,0.35),g.z+R(-0.35,0.35),'l');if(rnd()<0.3)think(m,'쓰레기통이 없네… 그냥 버려야지')}}}
   if(m.nau>70&&g.st!=='sit'&&g.st!=='ride'&&!benchNear(g.x,g.z,4)&&rnd()<0.06*k*(m.nau-60)/20){addLitter(g.x+R(-0.3,0.3),g.z+R(-0.3,0.3),'v');m.nau=Math.max(0,m.nau-55);m.hap=Math.max(0,m.hap-8);think(m,'우웩… 토했어 🤮 (근처에 벤치만 있었어도…)');bub(g,'🤮');S.stats.vomit++;
    for(const o of groups){if(o!==g&&Math.abs(o.x-g.x)<2&&Math.abs(o.z-g.z)<2)addHap(o,-3)}}}
  if(gMax(g,'bla')>=95)g.bladT=(g.bladT||0)+dt;
  const avg=gAvg(g,'hap');
  // 화난 손님이 시설을 부숨
  if(t>=0&&avg<26&&g.type!=='family'&&g.type!=='seniors'&&S.padd[t]&&!S.pbroken[t]&&S.path[t]===1&&!guardNear(g.x,g.z,5)&&rnd()<0.05*dt){S.pbroken[t]=1;refreshPadd(t);markDirty();gThink(g,'에잇! 짜증나!! 😤');bub(g,'😤');S.stats.vandal++;
   if(!S.vanWarn||S.t-S.vanWarn>DAY*1.5){S.vanWarn=S.t;toast('🔨 화난 손님이 '+PADD.find(p=>p.id===S.padd[t]).n+'를 부쉈어요! 👮경비원을 고용하세요','bad')}}
  if(t>=0){g.thinkT-=dt;if(g.thinkT<=0){g.thinkT=R(10,20);const lit=nearCount(litCnt,t)+nearCount(vomCnt,t)*2;if(wet){gThink(g,'비 와… 우산 없나 ☔');bub(g,'☔')}else if(lit>4){gThink(g,'공원이 너무 더러워 🤢');bub(g,'🤢')}else if(gMax(g,'hun')>80){bub(g,'😠')}else if(gMax(g,'bla')>85){bub(g,'😣')}else if(decoNear[t]>3)gThink(g,'여기 경치 예쁘다 🌸');else if(avg>80&&rnd()<0.4)bub(g,'😊')}}}}
function maybeBinFull(b){if(!S.binWarn||S.t-S.binWarn>DAY*2){S.binWarn=S.t;toast('🗑️ 쓰레기통이 가득 찼어요. 미화원을 고용하세요!','bad')}}
function updateRating(){let hs=0,n=0;for(const g of groups){if(g.st==='enter'||g.st==='exit')continue;for(const m of g.members){hs+=m.hap;n++}}const avg=n?hs/n:60;S.avgHap=avg;
 const dirt=(litter.length+vomCnt.reduce((x,y)=>x+y,0))/(pathCount+20);const clean=clamp(150-dirt*420,0,150);const rd=openRides();const rides=rd.length;const types=new Set(rd.map(o=>getDef(o).cat)).size;
 const variety=Math.min(rides,20)*9+types*14;const zoo=Math.min(species(),12)*7;const scen=Math.min(lists.deco.length*0.6+lists.lamp.length*0.5,60);const broken=lists.rides.filter(o=>o.broken).length*25;const vandal=Math.min(60,[...S.pbroken].reduce((a,b)=>a+b,0)*6);
 const target=clamp(avg*4.6+clean+variety+zoo+scen+80-broken-S.deathHeat-vandal,0,999);S.rating+=(target-S.rating)*0.012;S.ratingT=target}
function newDay(){S.deathHeat*=0.8;S.ads.forEach(a=>a.left--);const ended=S.ads.filter(a=>a.left<=0);ended.forEach(a=>toast('📣 '+ADS.find(x=>x.id===a.id).n+' 캠페인이 끝났어요'));S.ads=S.ads.filter(a=>a.left>0);adBuff=Math.min(3,S.ads.reduce((s,a)=>s+ADS.find(x=>x.id===a.id).buff,0));
 for(const s of S.staff.slice()){const T=STAFF_T[s.type];const tgt=clamp(50+(s.wage/T.wage-1)*160+S.share*4+(s.skill-1)*3,0,100);s.morale+=(tgt-s.morale)*0.15;if(s.morale<12&&rnd()<0.35){toast('😡 '+T.n+' '+jo(s.name,'이','가')+' 불만으로 그만뒀어요!','bad');fireStaff(s)}}
 // 날씨
 S.weather.left--;if(S.weather.left<=0){const r=rnd();const k=r<0.55?'sun':r<0.8?'cloud':'rain';const was=S.weather.k;S.weather={k,left:k==='rain'?RI(1,2):RI(2,4)};applyWeather();if(k==='rain'&&was!=='rain')toast('☔ 비가 와요! 손님이 줄고 젖은 손님은 기분이 나빠요 (우산 가게!)','bad');else if(was==='rain'&&k!=='rain')toast('☀️ 비가 그쳤어요','good')}
 // 연구
 const lv=RES_LV[S.res.lv]||RES_LV[0];if(lv[0]>0){spend('research',Math.round(lv[0]/MDAYS));if(!S.res.cur)pickResearch();if(S.res.cur){S.res.pts+=lv[1];const d=DEF[S.res.cur];if(d&&S.res.pts>=resCost(d)){S.res.pts-=resCost(d);S.unl.push(S.res.cur);toast('🔬 연구 완료! 이제 '+d.e+' '+d.n+'을(를) 지을 수 있어요','good');sfx('win');S.res.cur=null;pickResearch()}}}
 if(S.day%MDAYS===0)newMonth();save()}
function pickResearch(){let best=null,bc=1e9;for(const k in DEF){const d=DEF[k];if(!(d.kind in{ride:1,shop:1,pen:1}))continue;if(S.unl.includes(k))continue;if(!S.res.cats.includes(resCat(d)))continue;const c=resCost(d);if(c<bc){bc=c;best=k}}S.res.cur=best}
function newMonth(){const f=S.fin.cur;const rev=f.fee+f.ride+f.shop;let base=0;for(const s of S.staff)base+=s.wage;const shareTot=Math.round(rev*S.share/100);
 if(S.staff.length){spend('wage',base+shareTot)}let up=0;for(const o of S.objs){const d=getDef(o);if(o.kind==='ride')up+=(d.cost+(o.tcost||0))*0.04;else if(o.kind==='shop')up+=d.cost*0.05;else if(o.kind==='pen')up+=d.cost*0.03*o.an}up=Math.round(up);spend('upkeep',up);
 if(S.loan>0)spend('interest',Math.round(S.loan*LOAN_RATE));
 const inc=INC_K.reduce((s,k)=>s+f[k],0),exp=EXP_K.reduce((s,k)=>s+f[k],0);S.fin.hist.unshift(Object.assign({label:monthLabel(S.day-1),inc,exp},f));if(S.fin.hist.length>12)S.fin.hist.pop();S.fin.cur=blankFin();
 toast('💵 월말 정산: 급여 '+wonS(base+shareTot)+' · 운영비 '+wonS(up)+(S.loan?' · 이자 '+wonS(S.loan*LOAN_RATE):'')+' · 손익 '+wonS(inc-exp),inc-exp>=0?'good':'bad');
 if(S.money<0)toast('⚠️ 자금이 마이너스예요! 대출을 받거나 지출을 줄이세요','bad')}
const LOAN_RATE=0.012;
function dayStr(d=S.day){const y=Math.floor(d/(MDAYS*12))+1,mo=Math.floor(d/MDAYS)%12+1,dd=d%MDAYS+1;return y+'년 '+mo+'월 '+dd+'일'}
function monthLabel(d){const y=Math.floor(d/(MDAYS*12))+1,mo=Math.floor(d/MDAYS)%12+1;return y+'년 '+mo+'월'}
// 동물
function penStep(o,dt){const d=getDef(o);for(const a of o.sprites){if(a.prey){const m=a.prey;const dx=m.rx-a.x,dz=m.rz-a.z,dd=Math.hypot(dx,dz);if(dd>0.3){a.x+=dx/dd*dt*3.2;a.z+=dz/dd*dt*3.2}else{m.prey.eat=(m.prey.eat||0)+dt*1.2;if(m.prey.eat>=1){killMember(m,'eat',d);a.prey=null}}}
  else{a.t-=dt;if(a.t<=0){a.t=R(2,6);a.tx=o.x+R(0.7,o.w-0.7);a.tz=o.z+R(0.7,o.h-0.7)}const dx=a.tx-a.x,dz=a.tz-a.z,dd=Math.hypot(dx,dz);if(dd>0.05){a.x+=dx/dd*dt*0.5;a.z+=dz/dd*dt*0.5;a.flip=dx>0}}}}
function killMember(m,how,d){const g=m.g;const i=g.members.indexOf(m);if(i>=0)g.members.splice(i,1);freeMember(m);S.stats.deaths++;S.deathHeat+=90;
 if(how==='eat')toast((d?d.e+' '+jo(d.n,'이','가'):'동물이')+' 손님 '+jo(m.name,'을','를')+' 잡아먹었어요! 😱','bad');else toast('🌊 손님 '+jo(m.name,'이','가')+' 물에 빠져 사망했어요…','bad');sfx('scream');
 for(const o of groups){if(Math.abs(o.x-m.rx)<5&&Math.abs(o.z-m.rz)<5){addHap(o,-15);gThink(o,'방금 사고 봤어… 끔찍해 😨')}}if(!g.members.length)removeGroup(g);else{g.st='idle';g.t=0.5}}

// ================================================================ 목표
const GOALS=[
 ['r1','첫 놀이기구 짓기','🎠',()=>openRides().length>=1,1000000],['shop1','상점 2개 열기','🍔',()=>lists.shops.length>=2,500000],['s1','직원 고용하기','🧹',()=>S.staff.length>=1,500000],
 ['g50','동시 방문객 50명','👥',()=>inPark()>=50,2000000],['z1','첫 동물 입양','🦁',()=>species()>=1,1000000],['tk1','직접 만든 롤러코스터 완성','🛠️',()=>S.objs.some(o=>o.trk&&o.cdef),4000000],
 ['ad1','광고 캠페인 진행','📣',()=>S.ads.length>0,500000],['land1','땅 넓히기','🏞️',()=>S.landBought>=1,2000000],['g150','동시 방문객 150명','🎉',()=>inPark()>=150,4000000],['rt650','공원 평점 650','⭐',()=>S.rating>=650,4000000],
 ['ex7','흥미 7 이상 코스터 만들기','🎢',()=>S.objs.some(o=>o.trk&&o.cdef&&o.cdef.ex>=7),6000000],['s6','직원 6명','👷',()=>S.staff.length>=6,2000000],['z6','동물 6종','🦒',()=>species()>=6,5000000],['r10','놀이기구 10개','🎡',()=>openRides().length>=10,8000000],
 ['g300','동시 방문객 300명','🏟️',()=>inPark()>=300,10000000],['rt800','공원 평점 800','🌟',()=>S.rating>=800,10000000],['debt0','빚 없이 자금 1억','💰',()=>S.money>=1e8&&S.loan===0,0],
 ['best','최고의 놀이공원! (평점 900·방문객 500·놀이기구 20·동물 10종)','🏆',()=>S.rating>=900&&inPark()>=500&&openRides().length>=20&&species()>=10,50000000],
].map(a=>({id:a[0],n:a[1],e:a[2],chk:a[3],rw:a[4]}));
function checkGoals(){for(const g of GOALS){if(S.goals[g.id])continue;if(g.chk()){S.goals[g.id]=S.day+1;if(g.rw)earn('etc',g.rw);toast('🏆 목표 달성: '+g.n+(g.rw?' (보상 '+wonS(g.rw)+')':''),'good');sfx('win');if(g.id==='best')showWin()}}}

// ================================================================ 효과
const floats=[];
function floatMoney(x,y,z,v){if(floats.length>24||!S.showMoney)return;const sp=textSprite('+'+wonS(v),'rgba(0,0,0,0)','#ffe14a',0.45);sp.position.set(x,y,z);sp.userData.t=0;scene.add(sp);floats.push(sp)}
let actx=null;function sfx(k){if(!S||!S.sound)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.connect(g);g.connect(actx.destination);const t=actx.currentTime;
 const f={build:[520,780,0.12],break:[300,120,0.3],scream:[900,300,0.4],win:[660,1320,0.4],click:[700,700,0.04]}[k]||[600,600,0.05];o.frequency.setValueAtTime(f[0],t);o.frequency.exponentialRampToValueAtTime(f[1],t+f[2]);g.gain.setValueAtTime(0.06,t);g.gain.exponentialRampToValueAtTime(0.001,t+f[2]);o.start(t);o.stop(t+f[2]+0.02)}catch(e){}}

// ================================================================ 카메라·입력
const cam={tx:GX,tz:N-10,yaw:0,pitch:0.95,dist:26,yawT:0,distT:26};
function updCam(dt){cam.yaw+=(cam.yawT-cam.yaw)*Math.min(1,dt*8);cam.dist+=(cam.distT-cam.dist)*Math.min(1,dt*8);if(follow){const m=follow;if(m.slot<0||!m.g.members.includes(m))follow=null;else{cam.tx+=(m.rx-cam.tx)*Math.min(1,dt*4);cam.tz+=(m.rz-cam.tz)*Math.min(1,dt*4)}}
 if(camGoal){cam.tx+=(camGoal.x-cam.tx)*Math.min(1,dt*4);cam.tz+=(camGoal.z-cam.tz)*Math.min(1,dt*4);if(Math.hypot(camGoal.x-cam.tx,camGoal.z-cam.tz)<0.05)camGoal=null}
 cam.tx=clamp(cam.tx,-4,N+4);cam.tz=clamp(cam.tz,-4,N+8);const cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);camera.position.set(cam.tx+Math.sin(cam.yaw)*cp*cam.dist,sp*cam.dist,cam.tz+Math.cos(cam.yaw)*cp*cam.dist);camera.lookAt(cam.tx,0,cam.tz);
 sun.position.set(cam.tx+22,40,cam.tz+14);sun.target.position.set(cam.tx,0,cam.tz);const ext=clamp(cam.dist*1.1,18,45);const sc=sun.shadow.camera;if(Math.abs(sc.right-ext)>2){sc.left=-ext;sc.right=ext;sc.top=ext;sc.bottom=-ext;sc.updateProjectionMatrix()}
 scene.fog.near=cam.dist*2.2;scene.fog.far=cam.dist*5+40}
let camGoal=null;
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),gplane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();
function groundAt(cx,cy){const r=cv.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);return ray.ray.intersectPlane(gplane,hit)?hit.clone():null}
let tool='select',placing=null,rot=0,carry=null,sel=null,follow=null,setMode=null,panLock=false,touchUI=matchMedia('(pointer: coarse)').matches;
const ptrs=new Map();let drag=null,gest=null,lastPaint=-1;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();cam.distT=clamp(cam.distT*(e.deltaY>0?1.12:0.89),7,90)},{passive:false});
function buildMode(){return tool!=='select'&&tool!=='set'}
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});if(e.pointerType!=='mouse'&&!touchUI){touchUI=true;syncBuildbar()}
 if(ptrs.size===2){if(drag&&drag.paint)lastPaint=-1;drag=null;const[a,b]=[...ptrs.values()];gest={d:Math.hypot(a.x-b.x,a.y-b.y),ang:Math.atan2(b.y-a.y,b.x-a.x),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};return}
 if(ptrs.size>2)return;
 const touch=e.pointerType!=='mouse';drag={x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,btn:e.button,moved:false,paint:false,touch,t0:performance.now()};
 if(e.button!==0)return;
 if(touch&&panLock&&buildMode())return; // 화면 이동 모드
 if(tool==='place'&&placing&&touch){drag.ghost=true;hover(e.clientX,e.clientY);return}
 if(isPaintTool()){if(touch){drag.pend=true}else{drag.paint=true;lastPaint=-1;paintAt(e.clientX,e.clientY)}}});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(p){p.x=e.clientX;p.y=e.clientY}if(e.pointerType==='mouse')hover(e.clientX,e.clientY);
 if(ptrs.size===2&&gest){const[a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y),ang=Math.atan2(b.y-a.y,b.x-a.x),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
  cam.distT=clamp(cam.distT*gest.d/Math.max(d,1),7,90);cam.dist=cam.distT;cam.yawT-=(ang-gest.ang);cam.yaw=cam.yawT;panBy(gest.mx,gest.my,mx,my);gest={d,ang,mx,my};return}
 if(!drag||!p)return;const dx=e.clientX-drag.x;if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>8)drag.moved=true;
 if(drag.ghost){hover(e.clientX,e.clientY)}
 else if(drag.pend){if(drag.moved||performance.now()-drag.t0>140){drag.pend=false;drag.paint=true;lastPaint=-1;paintAt(drag.x0,drag.y0);paintAt(e.clientX,e.clientY)}}
 else if(drag.paint&&drag.btn===0){paintAt(e.clientX,e.clientY)}
 else if(drag.btn===2||(drag.btn===0&&e.shiftKey)){cam.yawT-=dx*0.008;cam.yaw=cam.yawT}
 else if(drag.moved){panBy(drag.x,drag.y,e.clientX,e.clientY)}
 drag.x=e.clientX;drag.y=e.clientY});
const endPtr=e=>{const had=ptrs.has(e.pointerId);ptrs.delete(e.pointerId);if(ptrs.size<2)gest=null;if(!had||!drag){if(ptrs.size===0)drag=null;return}
 if(drag.pend&&ptrs.size===0){lastPaint=-1;paintAt(drag.x0,drag.y0)}
 else if(!drag.moved&&!drag.paint&&!drag.ghost&&drag.btn===0&&ptrs.size===0)click(e.clientX,e.clientY);
 if(ptrs.size===0)drag=null};
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);drag=null;gest=null});
function panBy(x0,y0,x1,y1){const a=groundAt(x0,y0),b=groundAt(x1,y1);if(a&&b){cam.tx-=b.x-a.x;cam.tz-=b.z-a.z;follow=null;camGoal=null}}
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')return;if(e.key==='r'||e.key==='R')doRotate();if(e.key==='Escape'){if(tb)closeTB();setTool('select')}if(e.key===' '){setSpeed(S.speed?0:1);e.preventDefault()}
 const k=1.2;if(e.key==='ArrowLeft'||e.key==='a')cam.tx-=k*Math.cos(cam.yaw),cam.tz+=k*Math.sin(cam.yaw);if(e.key==='ArrowRight'||e.key==='d')cam.tx+=k*Math.cos(cam.yaw),cam.tz-=k*Math.sin(cam.yaw);
 if(e.key==='ArrowUp'||e.key==='w')cam.tx-=k*Math.sin(cam.yaw),cam.tz-=k*Math.cos(cam.yaw);if(e.key==='ArrowDown'||e.key==='s')cam.tx+=k*Math.sin(cam.yaw),cam.tz+=k*Math.cos(cam.yaw)});
$('cRotL').onclick=()=>{cam.yawT-=Math.PI/4};$('cRotR').onclick=()=>{cam.yawT+=Math.PI/4};$('cZin').onclick=()=>{cam.distT=clamp(cam.distT*0.8,7,90)};$('cZout').onclick=()=>{cam.distT=clamp(cam.distT*1.25,7,90)};
function isPaintTool(){return tool==='path'||tool==='queue'||tool==='water'||tool==='grass'||tool==='remove'||tool==='padd'||tool==='land'}
function tileAt(cx,cy){const p=groundAt(cx,cy);if(!p)return null;const x=Math.floor(p.x),z=Math.floor(p.z);return{x,z,p,ok:inb(x,z)}}
function paintAt(cx,cy){const t=tileAt(cx,cy);if(!t||!t.ok)return;const i=idx(t.x,t.z);if(i===lastPaint)return;
 if(lastPaint>=0&&(tool==='path'||tool==='queue'||tool==='water'||tool==='grass')){const x0=lastPaint%N,z0=lastPaint/N|0;const n=Math.max(Math.abs(t.x-x0),Math.abs(t.z-z0));let px=x0,pz=z0;for(let k=1;k<=n;k++){const X=Math.round(x0+(t.x-x0)*k/n),Z=Math.round(z0+(t.z-z0)*k/n);if(X!==px&&Z!==pz)applyPaint(X,pz);applyPaint(X,Z);px=X;pz=Z}}
 else applyPaint(t.x,t.z);lastPaint=i;hover(cx,cy)}
let pathChanged=false;
function applyPaint(x,z){if(!inb(x,z))return;const i=idx(x,z);
 if(tool==='land'){buyChunk(Math.floor(x/CH),Math.floor(z/CH));return}
 if(!S.own[i]){if(tool!=='remove')toastOnce('공원 땅이 아니에요 · 지형 → 땅 구매');return}
 if(tool==='path'||tool==='queue'){const v=tool==='path'?1:2;if(occ[i]){const d=objMap.get(occ[i]);if(d&&d.kind==='deco')removeObj(d,false)}if(S.path[i]===v||occ[i]||S.terrain[i])return;if(trackBlocksPath(i)){toastOnce('트랙이 낮게 지나가는 곳이에요');return}if(!canPay(LAND.path))return;spend('build',LAND.path);if(S.path[i]&&S.padd[i]&&v===2)setPadd(i,null);S.path[i]=v;pathChanged=true}
 else if(tool==='water'){if(S.path[i]||occ[i]||S.terrain[i]||tocc.has(i)&&trackBlocksGround(i))return;if(!canPay(LAND.water))return;spend('build',LAND.water);S.terrain[i]=1;pathChanged=true}
 else if(tool==='grass'){if(!S.terrain[i])return;if(!canPay(LAND.grass))return;spend('build',LAND.grass);S.terrain[i]=0;pathChanged=true}
 else if(tool==='padd'){if(S.path[i]!==1)return;if(S.padd[i]===placing.id&&!S.pbroken[i])return;if(!canPay(placing.cost))return;spend('build',placing.cost);setPadd(i,placing.id);sfx('click')}
 else if(tool==='remove'){if(occ[i]){if(drag&&drag.moved)return;const o=objMap.get(occ[i]);removeObj(o);return}if(S.padd[i]){setPadd(i,null);earn('etc',10000);return}
  if(S.path[i]&&i!==GATE){S.path[i]=0;earn('etc',5000);pathChanged=true}}
 if(pathChanged){pathChanged=false;markDirty();rebuildGround();invalidateQ()}}
let toastT=0;function toastOnce(m){if(performance.now()-toastT>1500){toastT=performance.now();toast(m,'bad')}}
function invalidateQ(){for(const o of S.objs)o.qslots=null}
function hover(cx,cy){const t=tileAt(cx,cy);if(!t||!t.ok||tool==='select'){hiMesh.visible=false;if(ghost)ghost.visible=false;if(carry&&t){carry.x=t.p.x;carry.z=t.p.z}return}
 if(placing&&tool==='place'){const[w,h]=fp(placing,rot);const x=t.x-Math.floor((w-1)/2),z=t.z-Math.floor((h-1)/2);const bad=checkPlace(placing,x,z,rot);
  if(ghost){ghost.visible=true;ghost.position.set(x+w/2,0.02,z+h/2);ghost.children[0].rotation.y=placing.kind==='pen'?0:rot*Math.PI/2;setGhostCol(bad?0xff4040:0x40ff70)}
  hiMesh.visible=true;hiMesh.scale.set(w,h,1);hiMesh.position.set(x+w/2,0.09,z+h/2);hiMat.color.set(bad?0xff4040:0x5fd16a);ghostPos={x,z,bad};return}
 if(tool==='land'){const cx2=Math.floor(t.x/CH),cz2=Math.floor(t.z/CH);hiMesh.visible=true;hiMesh.scale.set(CH,CH,1);hiMesh.position.set(cx2*CH+CH/2,0.09,cz2*CH+CH/2);hiMat.color.set(chunkOwned(cx2,cz2)?0xff4040:0xffcf3f);return}
 if(setMode){const o=setMode.o;const ok=perim(o).some(([a,b])=>a===t.x&&b===t.z);hiMesh.visible=true;hiMesh.scale.set(1,1,1);hiMesh.position.set(t.x+.5,0.09,t.z+.5);hiMat.color.set(ok?0x5fd16a:0xff4040);return}
 hiMesh.visible=true;hiMesh.scale.set(1,1,1);hiMesh.position.set(t.x+.5,0.12,t.z+.5);const i=idx(t.x,t.z);
 hiMat.color.set(!S.own[i]?0xff4040:tool==='remove'?0xff4040:tool==='padd'?(S.path[i]===1?0x5fd16a:0xff4040):(tool==='path'||tool==='queue')?(occ[i]&&objMap.get(occ[i]).kind!=='deco'||S.terrain[i]?0xff4040:0x5fd16a):0x4fb8ff)}
let ghost=null,ghostPos=null;const ghostMat=new THREE.MeshBasicMaterial({color:0x40ff70,transparent:true,opacity:0.45,depthWrite:false});
function setGhostCol(c){ghostMat.color.set(c)}
function makeGhost(def){if(ghost){scene.remove(ghost);ghost=null}let g;const fake={x:0,z:0,w:def.w,h:def.h};
 if(def.custom){g=new THREE.Group();box(g,3,0.3,1,0,0,0,-0.5);box(g,3,0.25,1,0,0,0,0.5);const a=cone(g,0.3,0.6,0,1.9,0.2,-0.5,8);a.rotation.z=-Math.PI/2}
 else if(def.kind==='ride')g=MB[def.b](def.w,def.h,def.p);else if(def.kind==='shop')g=buildShop(def);else if(def.kind==='deco')g=buildDeco(def);else g=buildPen(fake,def);
 g.traverse(o=>{if(o.isMesh){o.material=ghostMat;o.castShadow=false}if(o.isSprite)o.visible=false});ghost=new THREE.Group();ghost.add(g);ghost.visible=false;scene.add(ghost)}
function tryPlace(){if(!placing||!ghostPos)return;if(ghostPos.bad){toast('❌ '+checkPlace(placing,ghostPos.x,ghostPos.z,rot),'bad');return}if(!canPay(costOf(placing)))return;
 const def=placing;const o=placeObj(def,ghostPos.x,ghostPos.z,rot);toast('✨ '+def.e+' '+def.n+' 건설! ('+won(costOf(def))+')','good');
 if(def.custom){setTool('select');openTB(o);return}
 if(def.kind==='ride'||def.kind==='pen'){setTool('select');showInfo({o});if(o.kind==='ride'&&o.join<0){rebuildLists();if(o.join<0)toast('💡 입구 앞에 길을 연결해야 손님이 와요!','')}}
 ghostPos=null}
function click(cx,cy){const t=tileAt(cx,cy);
 if(carry){if(t)dropGuest(carry.m,t.p.x,t.p.z);return}
 if(setMode){if(!t||!t.ok)return;const o=setMode.o;if(!perim(o).some(([a,b])=>a===t.x&&b===t.z)){toast('시설 바로 옆 칸을 골라주세요','bad');return}
  const c=[t.x,t.z];if(setMode.k==='ent'){if(o.ex&&o.ex[0]===c[0]&&o.ex[1]===c[1])o.ex=o.ent;o.ent=c}else{if(o.ent[0]===c[0]&&o.ent[1]===c[1])o.ent=o.ex;o.ex=c}
  placeMarkers(o);if(o.kind==='shop')faceShop(o);o.qslots=null;markDirty();rebuildGround();toast((setMode.k==='ent'?'입구':'출구')+' 위치를 바꿨어요','good');setMode=null;setTool('select');showInfo({o});return}
 if(tool==='place'&&placing){hover(cx,cy);tryPlace();return}
 if(tool!=='select')return;
 const pm=pickPerson(cx,cy);if(pm){if(pm.s)showInfo({s:pm.s});else showInfo({m:pm.m});return}
 if(t&&t.ok){const i=idx(t.x,t.z);if(occ[i]){showInfo({o:objMap.get(occ[i])});return}const tr=tocc.get(i);if(tr&&tr.length){const o=objMap.get(tr[0].id);if(o){showInfo({o});return}}
  if(S.padd[i]){const p=PADD.find(x=>x.id===S.padd[i]);toast(p.e+' '+p.n+(S.pbroken[i]?' — 💥 부서짐 (미화원이 고쳐요)':p.id==='bin'?' — '+Math.round(S.bin[i]*10)+'% 찼음':''));return}
  if(!S.own[i]){toast('🏷️ 판매 중인 땅이에요 · 지형 → 땅 구매 ('+wonS(landPrice())+')');return}}
 closeInfo()}
const _pv=new THREE.Vector3();
function pickPerson(cx,cy){const r=cv.getBoundingClientRect();let best=null,bd=22*22;const test=(x,y,z,o)=>{_pv.set(x,y,z).project(camera);if(_pv.z>1)return;const sx=(_pv.x+1)/2*r.width+r.left,sy=(1-_pv.y)/2*r.height+r.top;const d=(sx-cx)**2+(sy-cy)**2;if(d<bd){bd=d;best=o}};
 for(const g of groups){if(g.st==='ride'||g.st==='gone')continue;for(const m of g.members)if(m.slot>=0)test(m.rx,0.45*m.sc,m.rz,{m})}for(const s of S.staff)test(s.vx,0.5,s.vz,{s});return best}
function pickUp(m){const g=m.g;if(g.st==='ride'){toast('놀이기구 타는 중엔 못 들어요');return}if(g.qride){const i=g.qride.queue.indexOf(g);if(i>=0)g.qride.queue.splice(i,1);g.qride=null}freeBench(g);
 let ng=g;if(g.members.length>1){g.members.splice(g.members.indexOf(m),1);const share=Math.round(g.money/(g.members.length+1));g.money-=share;ng={...g,id:gid++,members:[m],money:share,path:[],goal:null,lane:[0,0],qride:null,bench:-1};m.g=ng;groups.push(ng);gThink(g,jo(m.name,'이','가')+' 하늘로 날아갔어?! 😮');bub(g,'😮');if(g.st==='queue'||g.st==='sit'){g.st='idle';g.t=0.5}}
 ng.st='carried';carry={m,x:m.rx,z:m.rz};setTool('select');toast('👋 '+jo(m.name,'을','를')+' 들었어요. 놓을 곳을 누르세요');closeInfo()}
function dropGuest(m,x,z){const g=m.g;carry=null;const tx=Math.floor(x),tz=Math.floor(z);m.rx=x;m.rz=z;g.x=x;g.z=z;m.x=x;m.z=z;
 const i=inb(tx,tz)?idx(tx,tz):-1;const o=i>=0&&occ[i]?objMap.get(occ[i]):null;
 if(o&&o.kind==='pen'){const d=getDef(o);const pool=pool4(o,d);const inPool=pool&&tx>=pool.x0&&tx<pool.x1&&tz>=pool.z0&&tz<pool.z1;
  if(d.pred){g.st='prey';m.prey={eat:0};const a=o.sprites.reduce((b,s)=>!b||Math.hypot(s.x-x,s.z-z)<Math.hypot(b.x-x,b.z-z)?s:b,null);if(a){a.prey=m;think(m,'으아악! '+d.e+' 살려줘!!');bub(g,'😱')}else killMember(m,'eat',d);return}
  if(inPool){drown(m);return}think(m,d.n+' 우리에 떨어졌어… 무섭다 😰');bub(g,'😰');m.hap=Math.max(0,m.hap-20);goOff(g);return}
 if(i>=0&&S.terrain[i]===1){drown(m);return}
 if(i>=0&&S.path[i]===1){g.st='idle';g.t=0.5;think(m,'어? 여기가 어디지? 😵');bub(g,'😵');return}
 think(m,'갑자기 이상한 데 떨어졌어 😵');bub(g,'😵');goOff(g)}
function drown(m){const g=m.g;g.st='drown';m.drown=0;think(m,'꼬르륵… 🌊');bub(g,'🌊');drowning.push({m})}
const drowning=[];
// ================================================================ UI
const toastsEl=$('toasts');
function toast(msg,kind){const d=document.createElement('div');d.className='toast '+(kind||'');d.textContent=msg;toastsEl.prepend(d);while(toastsEl.children.length>(innerWidth<=700?3:5))toastsEl.lastChild.remove();setTimeout(()=>d.remove(),innerWidth<=700?4000:5200);if(S){S.log.unshift(dayStr()+' · '+msg);if(S.log.length>60)S.log.pop()}}
document.querySelectorAll('#speed button').forEach(b=>b.onclick=()=>setSpeed(+b.dataset.s));
function setSpeed(s){S.speed=s;document.querySelectorAll('#speed button').forEach(b=>b.classList.toggle('on',+b.dataset.s===s))}
document.querySelectorAll('#tools button').forEach(b=>b.onclick=()=>{sfx('click');if(tb)closeTB();if(b.dataset.t){setTool(b.dataset.t);closeWin()}else openWin(b.dataset.w)});
const TOOL_TXT={path:'🛤️ 길 깔기 · 드래그',queue:'🚧 대기줄 깔기 · 놀이기구 입구에서 이어서',remove:'🧨 철거 · 눌러서 제거 (50% 환불)',water:'💧 물 만들기',grass:'🌱 물 메우기',land:'🏞️ 땅 구매 · 노란 구역을 누르세요',set:'📍 시설 옆 칸을 누르세요'};
function setTool(t,def){tool=t;placing=def||null;setMode=null;if(t!=='place'&&ghost){scene.remove(ghost);ghost=null}ghostPos=null;if(t==='place'&&def)makeGhost(def);
 document.querySelectorAll('#tools button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));grid.visible=t!=='select';hiMesh.visible=false;showLandSigns(t==='land');
 const bb=$('buildbar');if(t==='select'){bb.hidden=true}else{bb.hidden=false;
  $('bbText').textContent=TOOL_TXT[t]?(TOOL_TXT[t]+(t==='path'||t==='queue'?' ('+won(LAND.path)+'/칸)':t==='water'?' ('+won(LAND.water)+'/칸)':'')):t==='padd'?def.e+' '+def.n+' · 길 위에 놓기 ('+won(def.cost)+')':def?def.e+' '+def.n+' · '+wonS(costOf(def)):''}
 syncBuildbar()}
function syncBuildbar(){$('bbRot').hidden=!(tool==='place'&&placing&&placing.kind!=='pen'&&placing.kind!=='deco');$('bbOk').hidden=!(tool==='place'&&touchUI);$('bbPan').hidden=!(touchUI&&tool!=='select');$('bbPan').classList.toggle('y',panLock);$('bbPan').textContent=panLock?'✋ 이동 중':'✋ 화면 이동'}
$('bbRot').onclick=doRotate;$('bbCancel').onclick=()=>setTool('select');$('bbOk').onclick=()=>{if(!ghostPos){toast('먼저 놓을 곳을 눌러 위치를 정하세요');return}tryPlace()};$('bbPan').onclick=()=>{panLock=!panLock;syncBuildbar()};
function doRotate(){rot=(rot+1)%4;if(ghostPos&&ghost){const c={x:ghostPos.x,z:ghostPos.z};ghostPos=null;const r=cv.getBoundingClientRect();_pv.set(c.x+.5,0,c.z+.5).project(camera);hover((_pv.x+1)/2*r.width+r.left,(1-_pv.y)/2*r.height+r.top)}}

let winK=null,winTab=null;
function openWin(k,tab){if(innerWidth<=700)closeInfo();winK=k;winTab=tab||winTab;$('win').hidden=false;renderWin()}
function closeWin(){$('win').hidden=true;winK=null}
$('winX').onclick=closeWin;
function tabs(list,cur){$('winTabs').innerHTML=list.map(([k,n])=>`<button data-tab="${k}" class="${k===cur?'on':''}">${n}</button>`).join('');$('winTabs').hidden=!list.length}
$('winTabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){winTab=b.dataset.tab;renderWin()}};
function card(def,price,sub,act){const lock=def.kind&&!isUnl(def);const dis=lock||S.money<price;return`<button class="card ${dis?'dis':''}" data-act="${lock?'locked:'+dkey(def):act}"><span class="e">${lock?'🔒':def.e}</span><span class="n">${def.n}</span><span class="p">${lock?'🔬 연구 필요':won(price)}</span><span class="s">${sub}</span></button>`}
function renderWin(){const B=$('winB');const T=$('winT');let h='';
 if(winK==='rides'){T.textContent='🎢 놀이기구 건설';const cats=Object.keys(RIDE_CATS);if(!['all','custom',...cats].includes(winTab))winTab='custom';tabs([['custom','🛠 직접 만들기'],['all','전체'],...cats.map(c=>[c,RIDE_CATS[c]])],winTab);
  const list=RIDES.filter(r=>winTab==='custom'?r.custom:winTab==='all'?!r.custom:r.cat===winTab&&!r.custom);
  h=(winTab==='custom'?'<p class="muted">롤러코스터 타이쿤처럼 역을 놓고 트랙을 한 칸씩 깔아요. 출발점까지 이으면 시험 운행 후 흥미·강도·멀미가 정해져요.</p>':'')+'<div class="grid">'+list.map(r=>card(r,r.cost,r.custom?`역 3×2칸 · 조각당 ${wonS(CTRACK[r.ck].piece)}<br>${CTRACK[r.ck].loop?'루프 가능 · ':''}${CTRACK[r.ck].steep?'급경사 가능':'완만한 경사만'}`:`${r.w}×${r.h}칸 · 정원 ${r.cap}<br>흥미 ${r.ex} · 강도 ${r.in} · 멀미 ${r.na}`,'build:ride:'+r.id)).join('')+'</div>'}
 else if(winK==='shops'){T.textContent='🍔 상점·편의시설';const cats=['food','drink','gift','etc'];if(!cats.includes(winTab))winTab='food';tabs([['food','음식'],['drink','음료'],['gift','기념품'],['etc','편의']],winTab);
  h='<div class="grid">'+SHOPS.filter(s=>winTab==='etc'?SHOP_K[s.k]==='편의':s.k===winTab).map(s=>card(s,s.cost,s.k==='toilet'?'없으면 손님이 화내요!':s.k==='atm'?'손님 지갑 충전':s.k==='aid'?'멀미 손님 회복':s.k==='info'?'지도 판매·기분 UP':s.fx.umb?'비 올 때 필수':'판매가 '+won(s.price),'build:shop:'+s.id)).join('')+'</div>'}
 else if(winK==='zoo'){T.textContent='🦁 동물원';const habs=Object.keys(HAB);if(!['all','pred',...habs].includes(winTab))winTab='all';tabs([['all','전체'],['pred','⚠️맹수'],...habs.map(k=>[k,HAB[k][1]])],winTab);
  h='<p class="muted">우리째로 구매해서 배치해요. 길과 맞닿아 있으면 손님들이 구경해요. 맹수 우리에 손님을 떨어뜨리면… 조심!</p><div class="grid">'+ANIMALS.filter(a=>winTab==='all'||(winTab==='pred'?a.pred:a.hab===winTab)).map(a=>card(a,costOf(a),`${a.s}×${a.s}칸 · ${HAB[a.hab][1]} · 인기 ${a.ap}${a.pred?' · <b style="color:#ff8080">맹수</b>':''}`,'build:pen:'+a.id)).join('')+'</div>'}
 else if(winK==='deco'){T.textContent='🌳 조경·시설';tabs([],'');h='<h3>길 위 시설 (길에 놓기)</h3><div class="grid">'+PADD.map(p=>card(p,p.cost,p.id==='bench'?'쉬면 멀미·피로 회복. 근처에 있으면 덜 토해요':p.id==='bin'?'근처 손님이 쓰레기를 여기 버려요':'밤길 분위기 UP','padd:'+p.id)).join('')+'</div>'+
  '<h3>조경 (잔디 위)</h3><div class="grid">'+DECO.map(d=>card(d,d.cost,'주변 손님 기분 UP','build:deco:'+d.id)).join('')+'</div>'}
 else if(winK==='land'){T.textContent='💧 지형·땅';tabs([],'');h='<div class="grid">'+card({e:'🛤️',n:'길'},LAND.path,'손님이 다니는 길','tool:path')+card({e:'🚧',n:'대기줄'},LAND.path,'놀이기구 입구에 이어 깔면 줄이 서요','tool:queue')+card({e:'🏞️',n:'땅 구매'},landPrice(),'붙어 있는 10×10 구역을 사요','tool:land')+
  card({e:'💧',n:'물 만들기'},LAND.water,'호수·연못. 빠지면 위험!','tool:water')+card({e:'🌱',n:'물 메우기'},LAND.grass,'물을 잔디로','tool:grass')+card({e:'🧨',n:'철거'},0,'시설·길 제거','tool:remove')+'</div>'}
 else if(winK==='staff'){T.textContent='🧹 직원 관리';tabs([],'');h='<div class="grid">'+Object.entries(STAFF_T).map(([k,t])=>`<button class="card" data-act="hire:${k}"><span class="e">${t.e}</span><span class="n">${t.n} 고용</span><span class="p">기본급 ${wonS(t.wage)}/월</span><span class="s">${t.desc}<br>고용비 ₩200,000</span></button>`).join('')+'</div>'+
  `<h3>성과급 비율 — 매출의 <b id="shV">${S.share}</b>%</h3><input type="range" min="0" max="15" step="1" value="${S.share}" id="shR"><p class="muted">월급 = 기본급 + 이번 달 매출×비율(전 직원 합계). 비율을 올리면 사기가 올라 일을 더 잘해요.</p>`+
  `<h3>직원 ${S.staff.length}명</h3>`+(S.staff.length?S.staff.map(s=>staffRow(s)).join(''):'<p class="muted">아직 직원이 없어요.</p>')}
 else if(winK==='ads'){T.textContent='📣 광고';tabs([],'');h=`<p>현재 방문객 버프: <b style="color:var(--acc)">+${Math.round(adBuff*100)}%</b> · 예상 유입 약 ${Math.round(attractRate())}명/일</p><div class="grid">`+ADS.map(a=>{const on=S.ads.find(x=>x.id===a.id);return`<button class="card ${S.money<a.cost?'dis':''}" data-act="ad:${a.id}"><span class="e">${a.e}</span><span class="n">${a.n}</span><span class="p">${won(a.cost)}</span><span class="s">${a.days}일간 방문객 +${Math.round(a.buff*100)}%${on?'<br><b style="color:#7dff8a">진행 중 · '+on.left+'일 남음 (누르면 연장)</b>':''}</span></button>`}).join('')+'</div>'}
 else if(winK==='money'){T.textContent='💵 재정';tabs([],'');const f=S.fin.cur;const inc=INC_K.reduce((s,k)=>s+f[k],0),exp=EXP_K.reduce((s,k)=>s+f[k],0);const rows=Math.max(INC_K.length,EXP_K.length);
  h=`<div class="row"><span>보유 자금</span><b style="color:var(--acc)">${won(S.money)}</b></div>
  <h3>대출</h3><div class="row"><span>빌린 돈</span><b>${won(S.loan)}</b></div><div class="row"><span>한도 · 월 이자율</span><span>${wonS(S.loanMax)} · ${(LOAN_RATE*100).toFixed(1)}%</span></div><div class="row"><span>다음 정산 이자</span><b style="color:#ff9a9a">${won(S.loan*LOAN_RATE)}</b></div>
  <div class="acts"><button class="btn" data-act="loan:10000000">💳 1,000만 빌리기</button><button class="btn" data-act="loan:50000000">💳 5,000만 빌리기</button><button class="btn g" data-act="repay:10000000">💵 1,000만 갚기</button><button class="btn g" data-act="repay:all">💵 전액 갚기</button></div>
  <h3>이번 달 (${monthLabel(S.day)})</h3><table><tr><th>수입</th><th class="n">금액</th><th>지출</th><th class="n">금액</th></tr>`+
  [...Array(rows).keys()].map(i=>`<tr><td>${INC_K[i]?FIN_L[INC_K[i]]:''}</td><td class="n">${INC_K[i]?won(f[INC_K[i]]):''}</td><td>${EXP_K[i]?FIN_L[EXP_K[i]]:''}</td><td class="n">${EXP_K[i]?won(f[EXP_K[i]]):''}</td></tr>`).join('')+
  `<tr><td><b>합계</b></td><td class="n"><b>${won(inc)}</b></td><td><b>합계</b></td><td class="n"><b>${won(exp)}</b></td></tr></table><div class="row"><span>이번 달 손익</span><b style="color:${inc-exp>=0?'var(--good)':'var(--bad)'}">${won(inc-exp)}</b></div>`+
  (S.fin.hist.length?'<h3>지난 달</h3><table><tr><th>월</th><th class="n">수입</th><th class="n">지출</th><th class="n">손익</th></tr>'+S.fin.hist.map(m=>`<tr><td>${m.label}</td><td class="n">${wonS(m.inc)}</td><td class="n">${wonS(m.exp)}</td><td class="n" style="color:${m.inc-m.exp>=0?'var(--good)':'var(--bad)'}">${wonS(m.inc-m.exp)}</td></tr>`).join('')+'</table>':'')+
  `<p class="muted">급여·운영비·이자는 매월 ${MDAYS}일이 지나면 정산돼요. (하루 = ${DAY}초)</p>`}
 else if(winK==='research'){T.textContent='🔬 연구 개발';tabs([],'');if(!S.res.cur)pickResearch();const cur=S.res.cur&&DEF[S.res.cur];const need=cur?resCost(cur):0;const left=Object.keys(DEF).filter(k=>DEF[k].kind in{ride:1,shop:1,pen:1}&&!S.unl.includes(k));
  h=`<p class="muted">연구비를 내면 새 놀이기구·상점·동물이 하나씩 개발돼요.</p><h3>연구 예산</h3><div class="acts">${RES_LV.map((l,i)=>`<button class="btn ${S.res.lv===i?'y':''}" data-act="reslv:${i}">${l[2]}${l[0]?' · '+wonS(l[0])+'/월':''}</button>`).join('')}</div>
  <h3>연구 분야</h3><div class="acts">${Object.entries(RES_CAT).map(([k,n])=>`<button class="btn ${S.res.cats.includes(k)?'y':''}" data-act="rescat:${k}">${S.res.cats.includes(k)?'✔ ':''}${n}</button>`).join('')}</div>
  <h3>지금 연구 중</h3>${cur?`<div class="row"><span>${cur.e} ${cur.n}</span><b>${Math.min(need,Math.round(S.res.pts))} / ${need}</b></div><div class="row">${bar(S.res.pts/need*100,'#7dd3fc')}<span class="muted">${RES_LV[S.res.lv][1]?'약 '+Math.max(1,Math.ceil((need-S.res.pts)/RES_LV[S.res.lv][1]))+'일 남음':'연구 중단됨'}</span></div>`:'<p class="muted">'+(left.length?'선택한 분야에 남은 연구가 없어요':'모든 연구 완료! 🎉')+'</p>'}
  <h3>아직 개발 안 된 것 (${left.length}개)</h3><div class="muted">${left.slice(0,40).map(k=>DEF[k].e).join(' ')}${left.length>40?' …':''}</div>`}
 else if(winK==='park'){T.textContent='🎡 공원 관리';tabs([],'');const n=inPark();const W={sun:'☀️ 맑음',cloud:'☁️ 흐림',rain:'☔ 비'}[S.weather.k];
  const th=new Map();for(const g of groups)for(const m of g.members){const t=m.th[0];if(t)th.set(t.t,(th.get(t.t)||0)+1)}const top=[...th].sort((a,b)=>b[1]-a[1]).slice(0,8);
  h=`<h3>입장료</h3><div class="row"><span>1인당</span><div class="stepper"><button data-act="fee:-1000">−</button><b>${won(S.fee)}</b><button data-act="fee:1000">＋</button></div></div><p class="muted">너무 비싸면 손님이 줄고, 너무 싸면 수익이 줄어요.</p>
  <h3>공원 현황</h3><div class="row"><span>날씨</span><b>${W}</b></div><div class="row"><span>공원 평점</span><b>⭐ ${Math.round(S.rating)} / 999</b></div><div class="row"><span>평균 만족도</span><b>${Math.round(S.avgHap||0)}%</b></div><div class="row"><span>공원 안 손님</span><b>${n}명</b></div><div class="row"><span>누적 방문객</span><b>${S.stats.total.toLocaleString()}명</b></div>
  <div class="row"><span>놀이기구 / 상점 / 동물 종</span><b>${openRides().length} / ${lists.shops.length} / ${species()}</b></div><div class="row"><span>바닥 쓰레기 / 구토</span><b>${litter.filter(l=>l.type!=='v').length} / ${litter.filter(l=>l.type==='v').length}</b></div><div class="row"><span>부서진 시설</span><b>${[...S.pbroken].reduce((a,b)=>a+b,0)}개</b></div><div class="row"><span>사고 사망자</span><b>${S.stats.deaths}명</b></div><div class="row"><span>예상 유입</span><b>${Math.round(attractRate())}명/일</b></div>
  <h3>손님들 생각 TOP</h3>${top.map(([t,c])=>`<div class="row th"><span>${esc(t)}</span><b>${c}명</b></div>`).join('')||'<p class="muted">아직 손님이 없어요.</p>'}
  <h3>설정</h3><div class="acts"><button class="btn" data-act="toggle:showMoney">${S.showMoney?'💸 수익 표시 끄기':'💸 수익 표시 켜기'}</button><button class="btn" data-act="toggle:sound">${S.sound?'🔊 효과음 끄기':'🔈 효과음 켜기'}</button><button class="btn" data-act="save">💾 저장</button><button class="btn r" data-act="newgame">🔄 새 게임</button></div>
  <h3>최근 소식</h3>${S.log.slice(0,15).map(l=>`<div class="th">${esc(l)}</div>`).join('')||'<p class="muted">아직 소식이 없어요.</p>'}
  <p class="muted">그래픽 일부: Kenney Coaster Kit (CC0, kenney.nl)</p>`}
 else if(winK==='goals'){T.textContent='🏆 목표';tabs([],'');h=GOALS.map(g=>`<div class="goal"><span class="e">${S.goals[g.id]?'✅':g.e}</span><div style="flex:1"><b>${g.n}</b><div class="muted">${S.goals[g.id]?'달성 완료':g.rw?'보상 '+wonS(g.rw):'명예'}</div></div></div>`).join('')}
 if(B._h!==h){B._h=h;B.innerHTML=h}const sh=$('shR');if(sh)sh.oninput=()=>{S.share=+sh.value;$('shV').textContent=S.share}}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function staffRow(s){const T=STAFF_T[s.type];return`<div class="srow"><span class="e">${s.mascot||T.e}</span><div><b>${T.n} ${esc(s.name)}</b> <span class="muted">${'★'.repeat(s.skill)}${'☆'.repeat(5-s.skill)}</span><div class="row"><span class="muted">사기</span><div class="bar"><i style="width:${s.morale}%;background:${s.morale>60?'#5fd16a':s.morale>30?'#ffcf3f':'#ff5b5b'}"></i></div><span class="muted">${wonS(s.wage)}/월</span></div><div class="muted">${staffStatus(s)}</div></div><button class="btn" data-act="seestaff:${s.id}">보기</button></div>`}
function staffStatus(s){if(s.st==='slack')return'💤 땡땡이 중!';if(s.st==='work')return s.task.k==='clean'?'🧹 청소 중':s.task.k==='repair'?'🔨 시설 고치는 중':s.task.k==='fix'?'🔧 수리 중':'🔍 점검 중';if(s.st==='walk'&&s.task)return'🚶 작업하러 가는 중';return s.type==='ent'?'🎉 손님 즐겁게 하는 중':s.type==='guard'?'👮 순찰 중':'🚶 순찰 중'}
$('winB').onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;act(b.dataset.act)};
$('infB').onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;act(b.dataset.act)};
function act(a){const[k,x,y]=a.split(':');sfx('click');
 if(k==='build'){const def=DEF[x+':'+y];if(S.money<costOf(def)){toast('💸 돈이 부족해요! 재정 창에서 대출 가능','bad');return}rot=0;setTool('place',def);closeWin();if(innerWidth<=700)closeInfo();if(touchUI)toast('👆 놓을 곳을 누르거나 끌어서 위치를 정하고 ✔ 설치를 누르세요')}
 else if(k==='locked'){toast('🔒 아직 개발되지 않았어요 · 🔬연구 창에서 연구비를 늘려 보세요','bad')}
 else if(k==='padd'){const p=PADD.find(q=>q.id===x);setTool('padd',p);closeWin()}
 else if(k==='tool'){setTool(x);closeWin()}
 else if(k==='hire'){hire(x);renderWin()}
 else if(k==='ad'){const ad=ADS.find(q=>q.id===x);if(!canPay(ad.cost))return;spend('ads',ad.cost);const on=S.ads.find(q=>q.id===x);if(on)on.left+=ad.days;else S.ads.push({id:x,left:ad.days});adBuff=Math.min(3,S.ads.reduce((s,a)=>s+ADS.find(q=>q.id===a.id).buff,0));toast(ad.e+' '+ad.n+' 시작! 방문객이 늘어나요','good');renderWin()}
 else if(k==='fee'){S.fee=clamp(S.fee+(+x),0,100000);renderWin()}
 else if(k==='loan'){const v=Math.min(+x,S.loanMax-S.loan);if(v<=0){toast('대출 한도가 찼어요','bad');return}S.loan+=v;S.money+=v;toast('💳 '+wonS(v)+' 대출 (월 이자 '+(LOAN_RATE*100).toFixed(1)+'%)','good');renderWin()}
 else if(k==='repay'){const v=x==='all'?S.loan:Math.min(+x,S.loan);if(v<=0){toast('갚을 대출이 없어요');return}if(!canPay(v))return;S.loan-=v;S.money-=v;toast('💵 '+wonS(v)+' 상환','good');renderWin()}
 else if(k==='reslv'){S.res.lv=+x;renderWin()}
 else if(k==='rescat'){const i=S.res.cats.indexOf(x);if(i>=0)S.res.cats.splice(i,1);else S.res.cats.push(x);if(S.res.cur&&!S.res.cats.includes(resCat(DEF[S.res.cur]))){S.res.cur=null}if(!S.res.cur)pickResearch();renderWin()}
 else if(k==='toggle'){S[x]=!S[x];renderWin()}
 else if(k==='save'){save(true)}
 else if(k==='newgame'){showModal(`<h2>새 게임을 시작할까요?</h2><p>지금 공원은 사라져요.</p><div class="acts"><button class="btn r" data-m="new">새로 시작</button><button class="btn" data-m="close">취소</button></div>`)}
 else if(k==='seestaff'){const s=S.staff.find(q=>q.id===+x);if(s){camGoal={x:s.x,z:s.z};showInfo({s})}}
 else if(k==='price'){const o=sel&&sel.o;if(o){o.price=clamp(o.price+(+x),0,50000);renderInfo()}}
 else if(k==='open'){const o=sel.o;if(o.trk&&!o.cdef){toast('트랙을 먼저 완성하세요','bad');return}o.open=!o.open;if(!o.open){o.queue.splice(0).forEach(g=>{g.st='idle';g.t=0.3;g.qride=null})}renderInfo()}
 else if(k==='setent'||k==='setex'){const o=sel.o;setTool('set');setMode={o,k:k==='setent'?'ent':'ex'};grid.visible=true;toast('📍 '+(k==='setent'?'입구':'출구')+'로 쓸 시설 옆 칸을 누르세요')}
 else if(k==='demolish'){removeObj(sel.o)}
 else if(k==='edittrack'){openTB(sel.o)}
 else if(k==='laps'){const o=sel.o;o.trk.laps=clamp((o.trk.laps||1)+(+x),1,3);if(o.cdef&&o.stat)o.cdef.dur=Math.round(o.stat.lap*o.trk.laps+4);renderInfo()}
 else if(k==='addanimal'){const o=sel.o,d=getDef(o);if(o.an>=d.s-1){toast('이 우리는 꽉 찼어요','bad');return}if(!canPay(d.cost))return;spend('build',d.cost);o.an++;addAnimalSprite(o,d);toast(d.e+' '+d.n+' 한 마리 더!','good');renderInfo()}
 else if(k==='pick'){pickUp(sel.m)}
 else if(k==='follow'){follow=sel.m}
 else if(k==='train'){const s=sel.s;if(s.skill>=5){toast('이미 최고 숙련도예요');return}const c=300000*s.skill;if(!canPay(c))return;spend('train',c);s.skill++;s.morale=Math.min(100,s.morale+6);toast('📚 '+s.name+' 교육 완료! 숙련도 '+s.skill,'good');renderInfo()}
 else if(k==='punish'){const s=sel.s;s.morale=Math.max(0,s.morale-14);s.disc=4;s.lazy*=0.8;if(s.st==='slack'){s.st='idle';s.icon.visible=false}toast('⚠️ '+s.name+' 징계: 4일간 땡땡이 금지, 사기 하락','bad');renderInfo()}
 else if(k==='wage'){const s=sel.s;s.wage=clamp(s.wage+(+x),500000,8000000);if(+x>0)s.morale=Math.min(100,s.morale+4);else s.morale=Math.max(0,s.morale-6);renderInfo()}
 else if(k==='fire'){const s=sel.s;toast('👋 '+STAFF_T[s.type].n+' '+s.name+' 해고');fireStaff(s);closeInfo()}}

function showInfo(x){if(innerWidth<=700)closeWin();if(tb)closeTB();sel=x;$('info').hidden=false;renderInfo()}
function closeInfo(){sel=null;$('info').hidden=true;selBox.visible=false;selRing.visible=false}
$('infX').onclick=closeInfo;
let uiHold={info:false,win:false,tb:false},lastScroll=0;for(const k of['infB','winB','tbB'])$(k).addEventListener('scroll',()=>lastScroll=performance.now(),{passive:true});for(const k of['info','win','tb']){const el=$(k);el.addEventListener('pointerenter',()=>uiHold[k]=true);el.addEventListener('pointerleave',()=>uiHold[k]=false);el.addEventListener('pointerdown',()=>uiHold[k]=true);el.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')setTimeout(()=>uiHold[k]=false,400)})}
const bar=(v,c)=>`<div class="bar"><i style="width:${clamp(v,0,100)}%;background:${c}"></i></div>`;
const moodC=v=>v>65?'#5fd16a':v>35?'#ffcf3f':'#ff5b5b';
function renderInfo(){if(!sel)return;const B=$('infB'),T=$('infT');let h='';
 if(sel.o){const o=sel.o;if(!objMap.has(o.id)){closeInfo();return}const d=getDef(o);
  if(o.kind==='ride'){T.textContent=d.e+' '+(o.name||d.n);const building=o.trk&&!o.cdef;const st=building?'🛠 건설 중':o.broken?'<b style="color:var(--bad)">🔧 고장! 수리공 필요</b>':!o.open?'⛔ 운영 중지':o.st==='run'?'🎢 운행 중':o.st==='load'?'🧍 탑승 중':'🟢 대기';const ok=o.join>=0;
   h=`<div class="row"><span>상태</span><span>${st}</span></div>${o.testFail?`<p style="color:#ff9a9a;margin:4px 0">⚠️ ${esc(o.testFail)}</p>`:''}${building&&!o.testFail?'<p class="muted">트랙을 역 출발점까지 이어야 운행할 수 있어요.</p>':''}${ok||building?'':'<p style="color:#ff9a9a;margin:4px 0">⚠️ 입구가 길과 연결되지 않았어요!</p>'}`;
   if(!building){h+=`<div class="row"><span>탑승료</span><div class="stepper"><button data-act="price:-500">−</button><b>${won(o.price)}</b><button data-act="price:500">＋</button></div></div>
   <div class="row"><span>흥미 · 강도 · 멀미</span><b>${d.ex} · ${d.in}${d.in>9?' 😱':''} · ${d.na}</b></div><div class="row"><span>정원 · 운행시간</span><b>${d.cap}명 · ${d.dur}초</b></div><div class="row"><span>줄 선 손님</span><b>${o.queue.reduce((a,g)=>a+g.members.length,0)}명</b></div>
   <div class="row"><span>인기도</span>${bar(Math.min(100,o.pop*6),'#ff8fd0')}</div><div class="row"><span>신뢰도</span>${bar(o.rel,o.rel>60?'#5fd16a':o.rel>30?'#ffcf3f':'#ff5b5b')}<b>${Math.round(o.rel)}%</b></div>
   <div class="row"><span>누적 탑승 · 수입</span><b>${o.riders.toLocaleString()}명 · ${wonS(o.inc)}</b></div><div class="row"><span>적정가 참고</span><span class="muted">~${won(rideValue(d))}</span></div>`}
   if(o.stat){const s=o.stat;h+=`<h3>📊 시험 운행 결과</h3><div class="row"><span>최고 속도</span><b>${s.kmh} km/h</b></div><div class="row"><span>최대 낙차 · 최고 높이</span><b>${s.dropM}m · ${s.hM}m</b></div><div class="row"><span>트랙 길이 · 1바퀴</span><b>${s.lenM}m · ${s.lap}초</b></div>
    <div class="row"><span>수직 G (최대/최소)</span><b>${s.maxGv} / ${s.minGv}</b></div><div class="row"><span>횡 G · 무중력</span><b>${s.maxGl} · ${s.air}초</b></div><div class="row"><span>역회전(루프)</span><b>${s.inv}번</b></div>
    <div class="row"><span>바퀴 수</span><div class="stepper"><button data-act="laps:-1">−</button><b>${o.trk.laps||1}바퀴</b><button data-act="laps:1">＋</button></div></div>`}
   h+=`<div class="acts">${o.trk?'<button class="btn y" data-act="edittrack">🛠 트랙 편집</button>':''}<button class="btn g" data-act="setent">📍 입구 지정</button><button class="btn r" data-act="setex">📍 출구 지정</button>${building?'':`<button class="btn" data-act="open">${o.open?'⛔ 운영 중지':'▶ 운영 재개'}</button>`}<button class="btn r" data-act="demolish">🧨 철거</button></div><p class="muted">입구 칸에 🚧대기줄을 깔면 손님이 줄을 서요.</p>`}
  else if(o.kind==='shop'){T.textContent=d.e+' '+d.n;const ok=o.join>=0;h=`${ok?'':'<p style="color:#ff9a9a;margin:4px 0">⚠️ 가게 앞(입구)이 길과 연결되지 않았어요!</p>'}`+(d.price>0||o.price>0?`<div class="row"><span>판매가</span><div class="stepper"><button data-act="price:-500">−</button><b>${won(o.price)}</b><button data-act="price:500">＋</button></div></div>`:'<div class="row"><span>이용료</span><b>무료</b></div>')+
   `<div class="row"><span>판매량 · 매출</span><b>${o.sales.toLocaleString()}개 · ${wonS(o.inc)}</b></div><div class="acts"><button class="btn g" data-act="setent">📍 입구 방향 지정</button><button class="btn" data-act="open">${o.open?'⛔ 영업 중지':'▶ 영업 재개'}</button><button class="btn r" data-act="demolish">🧨 철거</button></div>`}
  else if(o.kind==='pen'){T.textContent=d.e+' '+d.n+' 우리';const adj=perim(o).some(([x,z])=>S.path[idx(x,z)]===1);h=`<div class="row"><span>마릿수</span><b>${o.an} / ${d.s-1}</b></div><div class="row"><span>서식지</span><b>${HAB[d.hab][1]}</b></div><div class="row"><span>인기</span><b>${'⭐'.repeat(Math.ceil(d.ap/2))}</b></div>
   <div class="row"><span>성격</span><b>${d.pred?'<span style="color:#ff8080">⚠️ 맹수 — 떨어진 사람을 잡아먹어요</span>':d.aq?'🌊 물이 있어 빠지면 위험':'🐾 온순함'}</b></div>${adj?'':'<p style="color:#ff9a9a">⚠️ 우리 옆에 길이 없어서 손님이 구경 못 해요</p>'}<p class="muted">월 사육비 ${won(d.cost*0.03*o.an)}</p>
   <div class="acts"><button class="btn g" data-act="addanimal">➕ 한 마리 더 (${wonS(d.cost)})</button><button class="btn r" data-act="demolish">🧨 철거</button></div>`}
  else{T.textContent=d.e+' '+d.n;h='<p class="muted">주변 손님들의 기분이 좋아져요.</p><div class="acts"><button class="btn r" data-act="demolish">🧨 철거</button></div>'}
  selBox.visible=!o.trk;selBox.scale.set(o.w+0.05,o.kind==='ride'?3:1.2,o.h+0.05);selBox.position.set(o.x+o.w/2,o.kind==='ride'?1.5:0.6,o.z+o.h/2);selRing.visible=false}
 else if(sel.m){const m=sel.m;if(m.slot<0){closeInfo();return}const g=m.g;T.textContent=(m.sex==='m'?'🙋‍♂️ ':'🙋‍♀️ ')+m.name;
  const stTxt={walk:'🚶 이동 중',queue:'🧍 줄 서는 중',ride:'🎢 탑승 중',shop:'🛍️ 쇼핑 중',sit:'🪑 벤치에서 쉬는 중',watch:'👀 동물 구경 중',idle:'🤔 고민 중',enter:'🎟️ 입장 중',exit:'👋 집에 가는 중',off:'🚶 길 찾는 중',carried:'🫳 들려 있음',prey:'😱 위험!',drown:'🌊 허우적…'}[g.st]||g.st;
  h=`<div class="row"><span>${AGE_L[m.age]} · ${m.yrs}살 · ${m.sex==='m'?'남':'여'}</span><span>${GTYPE[g.type]} ${g.members.length}명</span></div><div class="row"><span>상태</span><span>${stTxt}</span></div><div class="row"><span>그룹 지갑</span><b>${won(g.money)}</b></div>
  <div class="row"><span>😊 행복</span>${bar(m.hap,moodC(m.hap))}</div><div class="row"><span>🍔 배고픔</span>${bar(m.hun,'#ff9f43')}</div><div class="row"><span>🥤 목마름</span>${bar(m.thi,'#4fb8ff')}</div><div class="row"><span>🚻 화장실</span>${bar(m.bla,'#a25bff')}</div>
  <div class="row"><span>⚡ 체력</span>${bar(m.en,'#5fd16a')}</div><div class="row"><span>🤢 멀미</span>${bar(m.nau,'#9acd32')}</div><div class="row"><span>스릴 선호</span><b>강도 ${m.tol.toFixed(1)}까지</b></div><div class="row"><span>탄 놀이기구 · 소지품</span><b>${m.rides}개 ${m.umb?'☂️':''}${m.bal?'🎈':''}${m.hat?'🧢':''}</b></div>
  <h3>생각</h3>${m.th.map(t=>`<div class="th">${esc(t.t)}</div>`).join('')||'<p class="muted">아직 별 생각 없음</p>'}
  <div class="acts"><button class="btn y" data-act="pick">🫳 들어서 옮기기</button><button class="btn" data-act="follow">🎥 따라가기</button></div><p class="muted">물이나 맹수 우리에 놓으면… 사고가 나요.</p>`;selBox.visible=false;selRing.visible=true;selRing.position.set(m.rx,0.12,m.rz)}
 else if(sel.s){const s=sel.s;if(!S.staff.includes(s)){closeInfo();return}const Tt=STAFF_T[s.type];T.textContent=(s.mascot||Tt.e)+' '+Tt.n+' '+s.name;
  h=`<div class="row"><span>상태</span><span>${staffStatus(s)}</span></div><div class="row"><span>숙련도</span><b>${'★'.repeat(s.skill)}${'☆'.repeat(5-s.skill)}</b></div><div class="row"><span>사기</span>${bar(s.morale,moodC(s.morale))}<b>${Math.round(s.morale)}</b></div>
  <div class="row"><span>업무 효율</span><b>${Math.round(staffEff(s)*100)}%</b></div><div class="row"><span>월급 (기본급)</span><div class="stepper"><button data-act="wage:-100000">−</button><b>${wonS(s.wage)}</b><button data-act="wage:100000">＋</button></div></div>
  ${s.disc>0?`<p class="muted">⚠️ 징계 중 (${Math.ceil(s.disc)}일 남음)</p>`:''}<p class="muted">${Tt.desc}</p>
  <div class="acts"><button class="btn g" data-act="train">📚 교육 (${s.skill>=5?'최고':wonS(300000*s.skill)})</button><button class="btn" data-act="punish">⚠️ 징계</button><button class="btn r" data-act="fire">👋 해고</button></div>`;selBox.visible=false;selRing.visible=true;selRing.position.set(s.vx,0.12,s.vz)}
 if(B._h!==h){B._h=h;B.innerHTML=h}}

// ---------------- 트랙 만들기 창
let tb=null;
const tbArrow=new THREE.Group();{const c=new THREE.Mesh(new THREE.ConeGeometry(0.28,0.6,10),new THREE.MeshBasicMaterial({color:0x40ff70}));c.rotation.x=Math.PI/2;tbArrow.add(c);const r=new THREE.Mesh(new THREE.RingGeometry(0.35,0.5,24),new THREE.MeshBasicMaterial({color:0x40ff70,side:THREE.DoubleSide}));r.rotation.x=-Math.PI/2;tbArrow.add(r)}tbArrow.visible=false;scene.add(tbArrow);
const tbStart=new THREE.Mesh(new THREE.RingGeometry(0.35,0.55,24),new THREE.MeshBasicMaterial({color:0xffcf3f,side:THREE.DoubleSide}));tbStart.rotation.x=-Math.PI/2;tbStart.visible=false;scene.add(tbStart);
function openTB(o){closeWin();closeInfo();setTool('select');tb={o,chain:false};if(o.open){o.open=false;o.queue.splice(0).forEach(g=>{g.st='idle';g.t=0.3;g.qride=null})}$('tb').hidden=false;renderTB();const e=trackWalk(o).end;camGoal={x:e.x+.5,z:e.z+.5};cam.distT=Math.min(cam.distT,24)}
function closeTB(){if(!tb)return;const o=tb.o;tb=null;$('tb').hidden=true;tbArrow.visible=tbStart.visible=false;if(objMap.has(o.id)&&o.cdef){o.open=true}}
$('tbX').onclick=closeTB;
function tbHint(o){const e=trackWalk(o).end,s=stationStart(o);if(o.trk.done)return o.cdef?'✅ 트랙 완성!':'⚠️ 이어졌지만 시험 운행 실패';const[dx,dz]=DIRV[e.d],[lx,lz]=DIRV[(e.d+1)%4];const vx=s.x-e.x,vz=s.z-e.z;const f=vx*dx+vz*dz,l=vx*lx+vz*lz;
 const parts=[];if(f)parts.push((f>0?'앞으로 ':'뒤로 ')+Math.abs(f)+'칸');if(l)parts.push((l>0?'왼쪽 ':'오른쪽 ')+Math.abs(l)+'칸');if(e.h)parts.push('높이 '+e.h+'칸 내려가기');const dd=(s.d-e.d+4)%4;parts.push(dd===0?'같은 방향':dd===1?'왼쪽 방향으로':dd===3?'오른쪽 방향으로':'반대 방향으로');
 return'🧭 출발점(노란 고리)까지: '+parts.join(', ')}
function renderTB(){if(!tb)return;const o=tb.o;const k=CTRACK[o.trk.k];const e=trackWalk(o).end;
 $('tbT').textContent=k.e+' '+o.name;const F=o.tF;const btns=['S','L','R','LL','RR','U','D','U2','D2','LOOP','B','K'];
 let h=`<div class="row"><span>조각 ${o.trk.pcs.length-3}개 · 길이 ${Math.round((F?F.len:0)*4)}m · 지금 높이 ${e.h}칸</span><b>${wonS(o.tcost||0)}</b></div><div class="muted" style="margin-bottom:6px">${tbHint(o)}</div>`;
 if(o.testFail)h+=`<p style="color:#ff9a9a;margin:4px 0">⚠️ ${esc(o.testFail)}</p>`;
 if(o.stat&&o.cdef)h+=`<p style="margin:4px 0">📊 흥미 <b>${o.stat.ex}</b> · 강도 <b>${o.stat.in}</b> · 멀미 <b>${o.stat.na}</b> · ${o.stat.kmh}km/h · 낙차 ${o.stat.dropM}m</p>`;
 h+='<div class="tbg">'+btns.map(t=>{const why=canAddPiece(o,t);const P=PIECES[t];const ch=tb.chain&&(t==='U'||t==='U2'||t==='S');return`<button class="tbb ${why?'no':''}" data-tb="${t}" title="${why?esc(why):''}"><b>${P.e}</b>${P.n}<small>${wonS(pieceCost(o,t,ch))}</small></button>`}).join('')+'</div>';
 h+=`<div class="acts"><button class="btn ${tb.chain?'y':''}" data-tb="chain">⛓ 체인 리프트 ${tb.chain?'켜짐':'꺼짐'}</button><button class="btn" data-tb="undo">⌫ 되돌리기</button><button class="btn g" data-tb="done">✔ 닫기</button></div>
 <p class="muted">⛓ 체인을 켜고 오르막을 깔면 열차가 끌려 올라가요. 높이 올라갔다 떨어질수록 빠르고 짜릿해요. 너무 급한 회전은 강도·멀미가 올라가요.</p>`;
 $('tbB').innerHTML=h;
 const[dx,dz]=DIRV[e.d];tbArrow.visible=!o.trk.done;tbArrow.position.set(e.x+.5-dx*0.3,TY0+e.h*HU+0.25,e.z+.5-dz*0.3);tbArrow.rotation.y=Math.atan2(dx,dz);
 const s=stationStart(o);const[sx,sz]=DIRV[s.d];tbStart.visible=!o.trk.done;tbStart.position.set(s.x+.5-sx*0.5,TY0+0.05,s.z+.5-sz*0.5)}
$('tbB').onclick=e=>{const b=e.target.closest('[data-tb]');if(!b||!tb)return;const t=b.dataset.tb;const o=tb.o;sfx('click');
 if(t==='chain'){tb.chain=!tb.chain}else if(t==='undo'){tbUndo(o)}else if(t==='done'){closeTB();showInfo({o});return}
 else{if(tbAdd(o,t,tb.chain)){const en=trackWalk(o).end;camGoal={x:en.x+.5,z:en.z+.5}}}
 renderTB()};

// 모달
function showModal(html){$('modalB').innerHTML=html;$('modal').hidden=false}
$('modal').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const k=b.dataset.m;$('modal').hidden=true;if(k==='new'){try{localStorage.removeItem(SKEY)}catch(e){}startNew()}else if(k==='load'){if(!load())startNew()}};
function showWin(){S.won=true;showModal(`<div style="font-size:64px">🏆</div><h1>최고의 놀이공원!</h1><p>평점 ${Math.round(S.rating)}, 손님 ${inPark()}명이 즐기는 꿈의 공원을 완성했어요.<br>보너스 ₩5,000만 지급! 계속 키워보세요.</p><div class="acts"><button class="btn y" data-m="close">계속하기</button></div>`)}
// ================================================================ 저장
const SKEY='themepark-save-v2';
function save(manual){try{const data={S:Object.assign({},S,{terrain:Array.from(S.terrain),path:Array.from(S.path),bin:Array.from(S.bin),pbroken:Array.from(S.pbroken),own:Array.from(S.own),
 objs:S.objs.map(o=>({id:o.id,kind:o.kind,type:o.type,x:o.x,z:o.z,rot:o.rot,price:o.price,open:o.open,inc:o.inc,riders:o.riders,rel:o.rel,an:o.an,sales:o.sales,ent:o.ent,ex:o.ex,broken:!!o.broken,pop:o.pop,trk:o.trk?{k:o.trk.k,pcs:o.trk.pcs,laps:o.trk.laps,done:o.trk.done}:undefined,name:o.name,tcost:o.tcost})),
 staff:S.staff.map(s=>({id:s.id,type:s.type,name:s.name,skill:s.skill,morale:s.morale,wage:s.wage,lazy:s.lazy,disc:s.disc,x:s.x,z:s.z,mascot:s.mascot,hired:s.hired})),log:S.log.slice(0,30)}),
 litter:litter.map(l=>[+l.x.toFixed(2),+l.z.toFixed(2),l.type])};localStorage.setItem(SKEY,JSON.stringify(data));if(manual)toast('💾 저장했어요','good')}catch(e){if(manual)toast('저장할 수 없는 환경이에요','bad')}}
function hasSave(){try{return!!localStorage.getItem(SKEY)}catch(e){return false}}
function clearWorld(){if(tb)closeTB();for(const o of S?S.objs:[]){objRoot.remove(o.vis);disposeGroup(o.vis);if(o.mk)Object.values(o.mk).forEach(s=>scene.remove(s));if(o.sprites)o.sprites.forEach(a=>scene.remove(a.sp))}
 for(const[,v]of paddVis)scene.remove(v);paddVis.clear();if(S)for(const s of S.staff)scene.remove(s.mesh);for(const g of groups.slice())removeGroup(g);groups=[];litter=[];litDirty=true;claimed.clear();benchUse.clear();drowning.length=0;carry=null;follow=null;closeInfo();closeWin()}
function resetRuntime(){occ=new Int32Array(N*N);objMap=new Map();litCnt=new Uint16Array(N*N);vomCnt=new Uint16Array(N*N);tocc.clear()}
function load(){let data;try{data=JSON.parse(localStorage.getItem(SKEY))}catch(e){return false}if(!data||!data.S)return false;clearWorld();newState();resetRuntime();
 const d=data.S;Object.assign(S,d,{terrain:Uint8Array.from(d.terrain),path:Uint8Array.from(d.path),bin:Float32Array.from(d.bin),pbroken:Uint8Array.from(d.pbroken||[]),own:Uint8Array.from(d.own),padd:d.padd,objs:[],staff:[]});
 if(S.pbroken.length!==N*N)S.pbroken=new Uint8Array(N*N);
 const objs=d.objs.slice().sort((a,b)=>(a.trk?1:0)-(b.trk?1:0));for(const o of objs){const def=DEF[o.kind+':'+o.type];if(!def)continue;const oo=Object.assign({},o);S.objs.push(oo);placeObj(def,o.x,o.z,o.rot,true,oo);if(o.broken){oo.broken=true;oo.st='broken'}}
 for(let i=0;i<N*N;i++)refreshPadd(i);for(const s of d.staff){S.staff.push(s);initStaff(s)}
 for(const l of data.litter||[])addLitter(l[0],l[1],l[2]);S.nid=Math.max(S.nid,...S.objs.map(o=>o.id+1),...S.staff.map(s=>s.id+1),1);
 adBuff=Math.min(3,S.ads.reduce((s,a)=>s+(ADS.find(q=>q.id===a.id)||{buff:0}).buff,0));markDirty();rebuildGround();rebuildLand();applyWeather();setSpeed(1);toast('🎡 '+dayStr()+' 공원을 이어서 운영해요','good');return true}
function startNew(){clearWorld();newState();resetRuntime();
 for(let z=40;z<80;z++)for(let x=20;x<60;x++)S.own[idx(x,z)]=1;
 for(let z=GZ;z>=GZ-7;z--)S.path[idx(GX,z)]=1;for(let x=GX-8;x<=GX+8;x++)S.path[idx(x,GZ-7)]=1;for(let z=GZ-7;z>=GZ-14;z--){S.path[idx(GX-8,z)]=1;S.path[idx(GX+8,z)]=1}
 for(let z=44;z<52;z++)for(let x=23;x<31;x++){if(Math.hypot(x-26.5,z-47.5)<3.6)S.terrain[idx(x,z)]=1}
 setPadd(idx(GX,GZ-4),'bench');setPadd(idx(GX,GZ-6),'bin');setPadd(idx(GX,GZ-2),'lamp');setPadd(idx(GX-4,GZ-7),'lamp');setPadd(idx(GX+4,GZ-7),'lamp');setPadd(idx(GX-8,GZ-10),'bench');setPadd(idx(GX+8,GZ-10),'bin');
 placeObj(DEF['ride:carousel'],GX-6,GZ-10,0,true);
 const dr=placeObj(DEF['shop:drink'],GX+1,GZ-5,0,true);dr.ent=[GX,GZ-5];const ic=placeObj(DEF['shop:icecream'],GX-1,GZ-5,0,true);ic.ent=[GX,GZ-5];for(const o of S.objs)if(o.kind==='shop')faceShop(o);
 for(const[x,z]of[[GX-1,GZ-1],[GX+1,GZ-1],[GX-1,GZ-3],[GX+1,GZ-3]])placeObj(DEF['deco:flower'],x,z,0,true);
 const kinds=[DEF['deco:tree'],DEF['deco:tree'],DEF['deco:pine'],DEF['deco:bush']];for(let i=0;i<420;i++){const x=RI(0,N-1),z=RI(0,N-1),k=idx(x,z);if(S.path[k]||S.terrain[k]||occ[k])continue;if(Math.abs(x-GX)<11&&z>GZ-17)continue;placeObj(pick(kinds),x,z,0,true)}
 rebuildGround();rebuildLand();applyWeather();markDirty();setSpeed(1);cam.tx=GX;cam.tz=GZ-9;S.log=[];toast('🎡 꿈의 놀이공원 개장! 놀이기구를 지어 손님을 모아보세요','good')}

// ================================================================ 메인 루프
const modalEl=$('modal');let last=performance.now(),uiT=0,infT=0,winRT=0,simT=0;
function frame(now){const rdt=Math.min(0.1,(now-last)/1000);last=now;
 if(S.speed>0&&modalEl.hidden){let acc=rdt*S.speed;let n=0;while(acc>0&&n<12){const d=Math.min(0.05,acc);step(d);acc-=d;n++}simT+=rdt*S.speed}
 const t=now/1000;const sdt=modalEl.hidden?rdt*S.speed:0;
 for(const o of S.objs){if(!o.model)continue;const u=o.model.userData;if(o.kind==='ride'){const tgt=o.st==='run'?1:0;o.sp+=(tgt-o.sp)*Math.min(1,rdt*(tgt?1.2:0.8));o.ph+=sdt*o.sp;if(u.anim)u.anim(o.ph,o.sp,simT,sdt);
   o.mk.b.visible=!!o.broken;if(o.broken){const c=o.trk?trackWalk(o).list[1].c:null;o.mk.b.position.set(c?c.x+.5:o.x+o.w/2,3.2+Math.sin(t*4)*0.2,c?c.z+.5:o.z+o.h/2)}}else if(u.anim)u.anim(0,1,t,rdt);
  if(o.sprites)for(const a of o.sprites){a.sp.position.set(a.x,a.s*0.45+Math.abs(Math.sin(t*3+a.x))*0.06,a.z);if(a.flip!==a.fl0){a.fl0=a.flip;a.sp.material.map=a.flip?emojiTexF(a.e):emojiTex(a.e)}}}
 for(const s of S.staff){s.vx+=(s.x-s.vx)*Math.min(1,rdt*8);s.vz+=(s.z-s.vz)*Math.min(1,rdt*8);s.mesh.position.set(s.vx,PATHY+(s.st==='walk'?Math.abs(Math.sin(t*10+s.id))*0.035:0),s.vz);s.mesh.rotation.y=s.head||0;if(s.st==='work')s.mesh.rotation.y+=Math.sin(t*12)*0.4}
 for(let i=drowning.length-1;i>=0;i--){const d=drowning[i];d.m.drown+=sdt*0.5;if(d.m.drown>=1){drowning.splice(i,1);killMember(d.m,'drown')}}
 for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.userData.t+=rdt;f.position.y+=rdt*0.9;f.material.opacity=1-f.userData.t/1.6;if(f.userData.t>1.6){scene.remove(f);f.material.map.dispose();f.material.dispose();floats.splice(i,1)}}
 if(litDirty)rebuildLitter();
 waterMat.emissive.setHSL(0.58,0.7,0.12+Math.sin(t*1.5)*0.03);
 renderPeople(t,rdt);renderBubbles(rdt);updCam(rdt);updRain(rdt);
 if(tb){tbArrow.children[0].position.y=Math.sin(t*5)*0.08}
 if(sel&&sel.m&&sel.m.slot>=0)selRing.position.set(sel.m.rx,0.12,sel.m.rz);if(sel&&sel.s)selRing.position.set(sel.s.vx,0.12,sel.s.vz);
 renderer.render(scene,camera);
 uiT+=rdt;if(uiT>0.25){uiT=0;hud()}infT+=rdt;if(infT>0.6){infT=0;if(sel&&!uiHold.info&&performance.now()-lastScroll>1500)renderInfo()}
 winRT+=rdt;if(winRT>1.2){winRT=0;if(winK&&['staff','money','park','goals','ads','research'].includes(winK)&&!uiHold.win&&performance.now()-lastScroll>1500)renderWin()}
 requestAnimationFrame(frame)}
function hud(){$('hMoney').textContent=wonS(S.money)+(S.loan?(innerWidth>700?' (빚 '+wonS(S.loan)+')':' 💳'):'');$('hMoney').style.color=S.money<0?'#ff7b7b':'';$('hGuests').textContent='👥 '+inPark()+'명';const a=Math.round(S.avgHap||0);$('hHappy').textContent=(a>65?'😊':a>40?'😐':'😠')+' '+a+'%';
 $('hRating').innerHTML='⭐ '+Math.round(S.rating)+(S.ratingT>S.rating+5?' <small>▲</small>':S.ratingT<S.rating-5?' <small>▼</small>':'');$('hDate').textContent={sun:'☀️',cloud:'☁️',rain:'☔'}[S.weather.k]+' '+dayStr()+(adBuff>0?' · 📣+'+Math.round(adBuff*100)+'%':'')}

// 시작
newState();resetRuntime();
const HELP=`<ul>
<li>🛤️ <b>길</b>을 깔고 놀이기구·상점·동물 우리를 <b>길 옆에</b> 지어요. 입구 칸에 🚧<b>대기줄</b>을 깔면 줄을 서요.</li>
<li>🛠 <b>직접 만들기</b>: 역을 놓고 트랙을 한 칸씩 깔아 출발점까지 이으면 시험 운행 → 흥미·강도·멀미가 나와요. 오르막엔 ⛓체인!</li>
<li>🏞️ 맵이 넓어요. <b>지형 → 땅 구매</b>로 공원을 넓혀요. 돈이 모자라면 💵재정에서 <b>대출</b>(매달 이자).</li>
<li>🔬 연구비를 내면 새 놀이기구·동물이 개발돼요.</li>
<li>🤢 무서운 기구는 토하고, 화장실·음식이 없으면 화를 내요. 화난 손님은 벤치를 부숴요 → 👮경비원.</li>
<li>👆 손님을 눌러 <b>들어서 옮기기</b> (물·맹수 우리는 위험!)</li>
<li>📱 설치할 땐 한 손가락으로 위치를 정하고 <b>✔ 설치</b>. 화면 이동은 두 손가락 또는 <b>✋ 화면 이동</b> 버튼.</li></ul>`;
if(hasSave()){showModal(`<div style="font-size:56px">🎢</div><h1>놀이공원 타이쿤</h1><p>저장된 공원이 있어요!</p><div class="acts"><button class="btn y" data-m="load">▶ 이어하기</button><button class="btn" data-m="new">🔄 새 게임</button></div>`);startNew()}
else{startNew();showModal(`<div style="font-size:56px">🎢</div><h1>놀이공원 타이쿤</h1><p>최고의 놀이공원을 만들어 보세요!</p>${HELP}<div class="acts"><button class="btn y" data-m="close">시작하기!</button></div>`)}
$('loading').remove();addEventListener('beforeunload',()=>save());
requestAnimationFrame(frame);

// 테스트용
window.__T={get S(){return S},chooseRide,bfs,tileOf,getDef,groups:()=>groups,lists:()=>lists,litter:()=>litter,step,placeObj,DEF,setPadd,hire,act,checkPlace,idx,rebuildGround,markDirty,dropGuest,pickUp,save,load,startNew,inPark,attractRate,objMap:()=>objMap,occ:()=>occ,renderer,camera,cam,setTool,openWin,showInfo,killMember,drowning:()=>drowning,
 tbAdd,tbUndo,openTB,closeTB,canAddPiece,trackWalk,stationStart,CTRACK,buyChunk,removeObj,rebuildLists,applyWeather,tocc,openRides,pickResearch,get tb(){return tb}};
})();
