// 노드로 연금술 등급 분포·보스 체력 확인
global.window = global; global.localStorage = { getItem: () => null, setItem() {} };
require('../js/data.js'); require('../js/core.js');
const A = window.A;
A.S = A.newSave('t', 'm');
for (let mi = 0; mi < 10; mi++) {
  const ids = A.MAPS[mi].matIds; const dist = new Array(9).fill(0); let fail = 0; const cats = {};
  for (let k = 0; k < 4000; k++) {
    const N = 2 + Math.floor(Math.random() * 14); const list = [];
    for (let i = 0; i < N; i++) list.push(ids[Math.floor(Math.random() * 10)]);
    const p = A.predict(list); if (p.fail) { fail++; continue; } dist[p.grade]++; cats[A.CAT[p.cat].kind] = (cats[A.CAT[p.cat].kind] || 0) + 1;
  }
  console.log(A.MAPS[mi].name.padEnd(8), dist.map((v, i) => A.GRADES[i] + ':' + (v / 40).toFixed(1)).join(' '), 'fail', (fail / 40).toFixed(1), JSON.stringify(cats));
}
// 보스 재료 섞은 심연
{ const ids = A.MAPS[9].matIds; const dist = new Array(9).fill(0);
  for (let k = 0; k < 4000; k++) { const N = 8 + Math.floor(Math.random() * 8); const list = ['b4', 'b3']; for (let i = 2; i < N; i++) list.push(ids[7 + Math.floor(Math.random() * 3)]); const p = A.predict(list); if (!p.fail) dist[p.grade]++; }
  console.log('심연+보스재료', dist.map((v, i) => A.GRADES[i] + ':' + (v / 40).toFixed(1)).join(' ')); }
A.BOSSES.forEach(b => { const s = A.bossStats(b), r = A.refPlayer(b.lv); console.log(b.name, 'hp', A.fmt(s.hp), 'atk', s.atk, '| ref atk', Math.round(r.atk), 'def', Math.round(r.def), 'hp', Math.round(r.hp)); });
[1, 5, 15, 35, 70, 130, 220, 350, 520, 750].forEach(m => { const s = A.monStats(m), r = A.refPlayer(m); const hits = s.hp / Math.max(r.atk * .15, r.atk - s.def * .6); const mhits = r.hp / Math.max(s.atk * .15, s.atk - r.def * .6); console.log('mon', m, JSON.stringify(s), 'player hits to kill', hits.toFixed(1), 'mon hits to kill player', mhits.toFixed(1), 'exp', A.monExp(m), 'need', A.needExp(m)); });
console.log('items', A.ITEMS.length, 'weapons', A.ITEMS.filter(i => i.kind === 'weapon').length, 'mats', A.MATS.length);
