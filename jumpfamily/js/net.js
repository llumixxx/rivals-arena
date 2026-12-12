/* 점프 패밀리 — 실시간 연결
   기본: Firebase Realtime Database 중계 (모닥불과 같은 프로젝트, 경로 jumpfamily/)
   시험용: 주소에 ?net=local 을 붙이면 같은 브라우저 탭끼리 BroadcastChannel 로 연결 */
(()=>{'use strict';
const FB_CFG={apiKey:"AIzaSyAs3aqh2N75_c24xdjDNf271L16-VYCmls",authDomain:"lomxx-calculator.firebaseapp.com",
 databaseURL:"https://lomxx-calculator-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"lomxx-calculator"};
const ROOT='jumpfamily/rooms/';
const STALE=45000;

function fbNet(){let db=null,offset=0;
 try{db=firebase.initializeApp(FB_CFG,'jumpfamily').database();db.ref('.info/serverTimeOffset').on('value',s=>offset=s.val()||0)}catch(e){console.error(e)}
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
  setPos(p){if(!base)return;if(!api._pr){api._pr=base.child('pos/'+me.id);api._pr.onDisconnect().remove()}api._pr.set(p).catch(()=>{})},
  onPos(cb){L(base.child('pos'),'value',s=>cb(s.val()||{}))},
  pushEv(tok,e){base&&base.child('ev/'+tok).push(e).catch(()=>{})},
  onEv(tok,cb){const r=base.child('ev/'+tok);const fn=s=>{const v=s.val();if(v)cb(v)};r.on('child_added',fn);return()=>r.off('child_added',fn)},
  clearEv(){base&&base.child('ev').remove().catch(()=>{})},
  onOnline(cb){if(db)db.ref('.info/connected').on('value',s=>cb(s.val()===true))},
  leave(){clearInterval(hb);offs.forEach(([r,e,f])=>r.off(e,f));offs.length=0;if(base&&me){const r=base.child('p/'+me.id);r.onDisconnect().cancel();r.remove().catch(()=>{});if(api._pr){api._pr.onDisconnect().cancel();api._pr.remove().catch(()=>{});api._pr=null}}base=null}};
 return api}

function localNet(){let ch=null,me=null,hb=null,players={},state=null,pos={},evs={};const cbs={p:[],s:[],a:[],pos:[],ev:[]};let actFn=null;
 const emitP=()=>{const now=Date.now();for(const k in players)if(now-players[k].ts>6000)delete players[k];cbs.p.forEach(f=>f({...players}))};
 const api={ok:true,now:()=>Date.now(),
  async exists(code){return new Promise(res=>{const c=new BroadcastChannel('jf-'+code);let got=false;c.onmessage=e=>{if(e.data.k==='s'&&e.data.state){got=true;res(true);c.close()}};c.postMessage({k:'hello',id:'probe'});setTimeout(()=>{if(!got){res(false);c.close()}},500)})},
  join(code,m){me=m;ch=new BroadcastChannel('jf-'+code);players[me.id]={...me,ts:Date.now()};
   ch.onmessage=e=>{const d=e.data;
    if(d.k==='p'){if(d.data)players[d.id]=d.data;else delete players[d.id];emitP()}
    else if(d.k==='hello'){ch.postMessage({k:'p',id:me.id,data:players[me.id]});if(state)ch.postMessage({k:'s',state});for(const t in evs)evs[t].forEach(e=>ch.postMessage({k:'e',t,e}))}
    else if(d.k==='s'){state=d.state;cbs.s.forEach(f=>f(state))}
    else if(d.k==='a'){if(actFn)actFn(d.a)}
    else if(d.k==='pos'){if(d.p)pos[d.id]=d.p;else delete pos[d.id];cbs.pos.forEach(f=>f({...pos}))}
    else if(d.k==='e'){addEv(d.t,d.e)}
    else if(d.k==='ce'){evs={}}};
   ch.postMessage({k:'hello',id:me.id});ch.postMessage({k:'p',id:me.id,data:players[me.id]});
   hb=setInterval(()=>{players[me.id].ts=Date.now();ch.postMessage({k:'p',id:me.id,data:players[me.id]});emitP()},1500)},
  updateMe(p){Object.assign(me,p);players[me.id]={...players[me.id],...p};ch.postMessage({k:'p',id:me.id,data:players[me.id]});emitP()},
  onPlayers(cb){cbs.p.push(cb);setTimeout(emitP,0)},
  onState(cb){cbs.s.push(cb);setTimeout(()=>cb(state),300)},
  setState(st){state=JSON.parse(JSON.stringify(st));ch.postMessage({k:'s',state});cbs.s.forEach(f=>f(state))},
  send(a){ch.postMessage({k:'a',a});if(actFn)setTimeout(()=>actFn(a),0)},
  listenActs(cb){actFn=cb;return()=>{actFn=null}},
  setPos(p){pos[me.id]=p;ch.postMessage({k:'pos',id:me.id,p});cbs.pos.forEach(f=>f({...pos}))},
  onPos(cb){cbs.pos.push(cb)},
  pushEv(t,e){e={...e,_u:Math.random()};ch.postMessage({k:'e',t,e});addEv(t,e)},
  onEv(t,cb){const o={t,cb};cbs.ev.push(o);(evs[t]||[]).forEach(e=>cb(e));return()=>{cbs.ev=cbs.ev.filter(x=>x!==o)}},
  clearEv(){evs={};ch.postMessage({k:'ce'})},
  onOnline(cb){cb(true)},
  leave(){clearInterval(hb);if(ch){ch.postMessage({k:'p',id:me.id,data:null});ch.postMessage({k:'pos',id:me.id,p:null});ch.close()}ch=null;cbs.p=[];cbs.s=[];cbs.pos=[];cbs.ev=[];actFn=null}};
 function addEv(t,e){const a=evs[t]=evs[t]||[];if(a.some(x=>x._u===e._u))return;a.push(e);cbs.ev.forEach(o=>{if(o.t===t)o.cb(e)})}
 return api}

window.NET={create(){const local=/[?&]net=local/.test(location.search);if(local)return localNet();if(typeof firebase==='undefined')return{ok:false};return fbNet()}};
})();
