// 권장 레벨의 표준 캐릭터가 레이드를 깰 수 있는지 시뮬레이션
global.window = global; global.localStorage = { getItem: () => null, setItem() {} };
require('../js/data.js'); require('../js/core.js'); const A = window.A;
A.S = A.newSave('t', 'm');
A.BOSSES.forEach(b => {
  let wins = 0, share = 0, dead = 0;
  for (let run = 0; run < 40; run++) {
    const r = A.refPlayer(b.lv), bs = A.bossStats(b);
    const me = A.fighter({ atk: r.atk, def: r.def, hp: r.hp, spd: 1 }), boss = A.fighter({ atk: bs.atk, def: bs.def, hp: bs.hp, spd: bs.spd, boss: true });
    const mem = Array.from({ length: 4 + Math.floor(Math.random() * 4) }, () => { const k = .5 + Math.random() * .6; return { f: A.fighter({ atk: r.atk * k, def: r.def * k, hp: r.hp * k * 3, spd: .8 + Math.random() * .5 }), d: 0 }; });
    let my = 0, t = 60, aoe = 7;
    while (t > 0 && boss.hp > 0) { const dt = .1; t -= dt; aoe -= dt;
      if (me.hp > 0) { const h = boss.hp; A.tickFighter(me, dt, boss); my += h - boss.hp; }
      mem.forEach(m => { if (m.f.hp > 0) { const h = boss.hp; A.tickFighter(m.f, dt, boss); m.d += h - boss.hp; } });
      const alive = [me, ...mem.map(m => m.f)].filter(f => f.hp > 0); if (!alive.length) break;
      const enr = boss.hp / boss.maxHp < .3 ? 1.5 : 1; boss.buff = enr;
      A.tickFighter(boss, dt, Math.random() < .45 && me.hp > 0 ? me : alive[Math.floor(Math.random() * alive.length)]);
      if (aoe <= 0) { aoe = 7; alive.forEach(f => f.hp -= Math.max(boss.atk * .15, boss.atk * 1.2 * enr - f.def * .6)); } }
    if (boss.hp <= 0) wins++; if (me.hp <= 0) dead++; share += my / (my + mem.reduce((s, m) => s + m.d, 0));
  }
  console.log(b.name, 'clear', wins + '/40', 'I died', dead + '/40', 'avg share', (share / 40 * 100).toFixed(1) + '%');
});
