// 코어 확인: 등급 확률(운), 결정적 전투 시뮬, 몬스터 균형
global.window = global; global.localStorage = { getItem: () => null, setItem() {} };
require('../js/data.js'); require('../js/core.js'); const A = window.A;
A.S = A.newSave('t', 'm');
const N = 200000, c = new Array(9).fill(0); for (let i = 0; i < N; i++) c[A.rollGrade(0)]++;
console.log('등급 확률', c.map((v, g) => A.GRADES[g] + ' ' + (v / N * 100).toFixed(2) + '%').join(' · '));
// 레벨1도 SSS 가능?
A.S.lv = 1; let k = 0, got = null; for (const id of A.MATS.map(m => m.id)) A.addMat(id, 999);
while (k < 20000) { k++; const r = A.craft(['m0_0', 'm0_1', 'm0_2']); if (!r.fail && r.grade === 8) { got = r; break; } }
console.log('레벨1 SSS 나올 때까지', k, '번', got && A.ITEM[got.inst.id].name, 'power', got && got.inst.p);
// 결정적 시뮬
const s1 = { name: 'a', atk: 300, def: 100, hp: 3000, spd: 1.1, sk: { crit: 10, double: 8 } }, s2 = { name: 'b', atk: 280, def: 120, hp: 3200, spd: 1, sk: { dodge: 6 } };
const r1 = A.simBattle([[s1], [s2]], 12345), r2 = A.simBattle([[s1], [s2]], 12345), r3 = A.simBattle([[s1, s2], [s2, s1]], 999);
console.log('같은 씨앗 같은 결과', JSON.stringify(r1) === JSON.stringify(r2), 'winner', r1.winner, 't', r1.t, 'events', r1.ev.length, '| 2:2 winner', r3.winner, 't', r3.t);
// 몬스터 균형 (표준 장비)
[1, 10, 50, 200, 500, 999].forEach(L => { const r = A.refPlayer(L), m = A.monStats(L); console.log('Lv', L, 'mon', JSON.stringify(m), 'hits', (m.hp / Math.max(r.atk * .15, r.atk - m.def * .6)).toFixed(1), 'monHits', (r.hp / Math.max(m.atk * .15, m.atk - r.def * .6)).toFixed(1)); });
// 맨손 레벨1 vs 레벨1 몬스터
const b = { atk: 12, def: 5, hp: 162 }, m = A.monStats(1); console.log('맨손 Lv1', 'hits', (m.hp / Math.max(b.atk * .15, b.atk - m.def * .6)).toFixed(1), 'monHits', (b.hp / Math.max(m.atk * .15, m.atk - b.def * .6)).toFixed(1));
