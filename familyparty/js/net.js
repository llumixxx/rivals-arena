/* 가족 파티 — 실시간 연결
   기본: Firebase Realtime Database 중계 (모닥불과 같은 프로젝트, 경로 familyparty/)
   시험용: 주소에 ?net=local 을 붙이면 같은 브라우저 탭끼리 BroadcastChannel 로 연결 */
(()=>{'use strict';
const FB_CFG={apiKey:"AIzaSyAs3aqh2N75_c24xdjDNf271L16-VYCmls",authDomain:"lomxx-calculator.firebaseapp.com",
 databaseURL:"https://lomxx-calculator-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"lomxx-calculator"};
const ROOT='familyparty/rooms/';
const STALE=45000;

function fbNet(){let db=null,offset=0;
 try{db=firebase.initializeApp(FB_CFG,'familyparty').database();db.ref('.info/serverTimeOffset').on('value',s=>offset=s.val()||0)}catch(e){console.error(e)}
 let base=null,me=null,hb=null;const offs=[];const L=(ref,ev,fn)=>{ref.on(ev,fn);offs.push([ref,ev,fn])};
 const api={ok:!!db,now:()=>Date.now()+offset,
  async exists(code){if(!db)return false;const s=await db.ref(ROOT+code+'/state').get();const v=s.val();return!!(v&&Date.now()+offset-(v.ts||0)<3*3600e3)},
  join(code,m){base=db.ref(ROOT+code);me=m;const r=base.child('p/'+me.id);r.onDisconnect().remove();r.set({...me,ts:api.now()});
   hb=setInterval(()=>r.update({ts:api.now()}).catch(()=>{}),15000)},
  updateMe(p){Object.assign(me,p);base&&base.child('p/'+me.id).update(p).catch(()=>{})},
  onPlayers(cb){L(base.child('p'),'value',s=>{const v=s.val()||{};const now=api.now();const o={};for(const k in v)if(v[k]&&now-(v[k].ts||0)<STALE)o[k]=v[k];cb(o)})},
  onState(cb){L(base.child('state'),'value',s=>{const v=s.val();let o=null;try{o=v&&v.j?JSON.parse(v.j):null}catch(e){}cb(o)})},
  setState(st){base.child('state').set({j:JSON.stringify(st),ts:api.now()}).catch(e=>console.error(e))},
  send(a){base.child('a').push(a).catch(()=>{})},
  listenActs(cb){const r=base.child('a');const fn=s=>{const v=s.val();s.ref.remove().catch(()=>{});if(v)cb(v)};r.on('child_added',fn);return()=>r.off('child_added',fn)},
  setLive(v){if(!base)return;if(!api._lr){api._lr=base.child('live/'+me.id);api._lr.onDisconnect().remove()}api._lr.set(v).catch(()=>{})},
  onLive(cb){L(base.child('live'),'value',s=>cb(s.val()||{}))},
  onOnline(cb){if(db)db.ref('.info/connected').on('value',s=>cb(s.val()===true))},
  leave(){clearInterval(hb);offs.forEach(([r,e,f])=>r.off(e,f));offs.length=0;if(base&&me){const r=base.child('p/'+me.id);r.onDisconnect().cancel();r.remove().catch(()=>{});if(api._lr){api._lr.onDisconnect().cancel();api._lr.remove().catch(()=>{});api._lr=null}}base=null}};
 return api}

function localNet(){let ch=null,me=null,hb=null,players={},state=null,live={};const cbs={p:[],s:[],a:[],lv:[]};let actFn=null;
 const emitP=()=>{const now=Date.now();for(const k in players)if(now-players[k].ts>6000)delete players[k];cbs.p.forEach(f=>f({...players}))};
 const api={ok:true,now:()=>Date.now(),
  async exists(code){return new Promise(res=>{const c=new BroadcastChannel('fp-'+code);let got=false;c.onmessage=e=>{if(e.data.k==='s'&&e.data.state){got=true;res(true);c.close()}};c.postMessage({k:'hello',id:'probe'});setTimeout(()=>{if(!got){res(false);c.close()}},500)})},
  join(code,m){me=m;ch=new BroadcastChannel('fp-'+code);players[me.id]={...me,ts:Date.now()};
   ch.onmessage=e=>{const d=e.data;
    if(d.k==='p'){if(d.data)players[d.id]=d.data;else delete players[d.id];emitP()}
    else if(d.k==='hello'){ch.postMessage({k:'p',id:me.id,data:players[me.id]});if(state)ch.postMessage({k:'s',state})}
    else if(d.k==='s'){state=d.state;cbs.s.forEach(f=>f(state))}
    else if(d.k==='a'){if(actFn)actFn(d.a)}
    else if(d.k==='lv'){if(d.v!=null)live[d.id]=d.v;else delete live[d.id];cbs.lv.forEach(f=>f({...live}))}};
   ch.postMessage({k:'hello',id:me.id});ch.postMessage({k:'p',id:me.id,data:players[me.id]});
   hb=setInterval(()=>{players[me.id].ts=Date.now();ch.postMessage({k:'p',id:me.id,data:players[me.id]});emitP()},1500)},
  updateMe(p){Object.assign(me,p);players[me.id]={...players[me.id],...p};ch.postMessage({k:'p',id:me.id,data:players[me.id]});emitP()},
  onPlayers(cb){cbs.p.push(cb);setTimeout(emitP,0)},
  onState(cb){cbs.s.push(cb);setTimeout(()=>cb(state),300)},
  setState(st){state=JSON.parse(JSON.stringify(st));ch.postMessage({k:'s',state});cbs.s.forEach(f=>f(state))},
  send(a){ch.postMessage({k:'a',a});if(actFn)setTimeout(()=>actFn(a),0)},
  listenActs(cb){actFn=cb;return()=>{actFn=null}},
  setLive(v){live[me.id]=v;ch.postMessage({k:'lv',id:me.id,v});cbs.lv.forEach(f=>f({...live}))},
  onLive(cb){cbs.lv.push(cb)},
  onOnline(cb){cb(true)},
  leave(){clearInterval(hb);if(ch){ch.postMessage({k:'p',id:me.id,data:null});ch.postMessage({k:'lv',id:me.id,v:null});ch.close()}ch=null;cbs.p=[];cbs.s=[];cbs.lv=[];actFn=null}};
 return api}

window.NET={create(){const local=/[?&]net=local/.test(location.search);if(local)return localNet();if(typeof firebase==='undefined')return{ok:false};return fbNet()}};
})();
