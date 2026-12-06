// 종류별로 얼마나 고르게 나오는지
global.window=global;global.localStorage={getItem:()=>null,setItem(){}};require('../js/data.js');require('../js/core.js');const A=window.A;A.S=A.newSave('t','m');
const c={};let arm=0,tot=0;for(let k=0;k<20000;k++){const ids=A.MAPS[Math.floor(Math.random()*10)].matIds;const N=2+Math.floor(Math.random()*14);const l=[];for(let i=0;i<N;i++)l.push(ids[Math.floor(Math.random()*10)]);const p=A.predict(l);if(p.fail)continue;tot++;if(A.CAT[p.cat].kind==='armor')arm++;c[A.CAT[p.cat].name]=(c[A.CAT[p.cat].name]||0)+1}
console.log('방어구·장신구', (arm/tot*100).toFixed(1)+'%');console.log(Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+(v/tot*100).toFixed(1)).join(', '));
