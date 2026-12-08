/* v11 밸런스: 같은 레벨 「보통으로 키운」 플레이어(A.typStat)를 기준으로 몬스터 세기(A.bMon)를 정함
   보통 몬스터 = 내 공격 4~5대, 몬스터 한 방 = 내 체력 약 7%. 정예·황금·필드 보스·던전 몬스터는 배수 */
(function (A) {
  'use strict';
  const $ = s => document.querySelector(s), rand = Math.random, fmt = n => A.fmt(n), esc = A.esc;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 밸런스 기준 ---------- */
  const typCache = {};
  // 레벨 L에서 「보통으로 키운」 플레이어: 레벨대에 맞는 등급 장비 한 벌 + 강화 + 능력치 고르게
  A.typStat = function (L) {
    L = clamp(Math.round(L), 1, 999); const key = L < 40 ? L : Math.round(L / 5) * 5; if (typCache[key]) return typCache[key];
    L = key; const g = L < 10 ? 0 : L < 30 ? 2 : L < 80 ? 3 : L < 180 ? 4 : L < 350 ? 5 : L < 600 ? 6 : 7, up = Math.min(A.MAXUP, Math.floor(L / 20));
    const real = A.S, pts = (L - 1) * 5, fake = A.newSave('기준', 'm');
    fake.lv = L; fake.st = { str: pts * .35, agi: pts * .1, int: pts * .1, vit: pts * .15, con: pts * .2, luk: pts * .1 }; fake.items = []; fake.equip = {}; fake.buffs = {};
    const ramp = clamp((L - 1) / 14, 0, 1); // 처음엔 맨손, 15레벨쯤이면 한 벌
    if (ramp > 0) A.EQUIP_SLOTS.forEach(([slot], i) => { if (i / 9 > ramp + .05) return; const cat = A.CATS.find(c => c.slot === slot); const id = A.BYCAT[cat.key][g][0]; const it = { u: fake.uid++, id, p: 30 * A.GMULT[g] * Math.max(.4, ramp), up, el: '', s: [] }; fake.items.push(it); fake.equip[slot] = it.u; });
    A.S = fake; A.invalidate(); const s = A.stat(); A.S = real; A.invalidate();
    return typCache[key] = { atk: s.atk, def: s.def, hp: s.hp, spd: s.spd };
  };
  // 몬스터 세기. kind: n 보통 · e 정예 · g 황금 · b 필드 보스 · d 던전 · db 던전 층 보스 · dx 던전 마지막 보스
  const KIND = { n: [1, 1, 1], e: [2.8, 1.35, 1.2], g: [2.2, .55, 3], b: [12, 1.55, 1.3], d: [1.4, 1.15, 1.15], db: [9, 1.5, 1.3], dx: [18, 1.75, 1.4] };
  A.bMon = function (lv, kind = 'n') {
    const T = A.typStat(lv), K = KIND[kind] || KIND.n, def0 = T.atk * .45, hit = T.atk * T.atk / (T.atk + def0);
    const x = T.hp * .075, atk = (x + Math.sqrt(x * x + 4 * x * T.def)) / 2; // 보통 몬스터 한 방 = 체력 7.5%
    const soft = lv < 12 ? .5 + lv * .042 : 1; // 처음 몇 레벨은 맨손으로도 이길 만하게
    return { hp: Math.round(hit * 4.4 * K[0] * soft), atk: Math.round(atk * K[1] * soft), def: Math.round(def0 * K[2]), spd: .8 };
  };
  // 너무 낮은 몬스터는 경험치가 줄고, 높은 몬스터는 더 줌
  A.lvMul = ml => { const d = A.S.lv - ml; return d < -3 ? Math.min(1.6, 1 + (-d - 3) * .06) : d <= 6 ? 1 : Math.max(.08, 1 - (d - 6) * .09); };
  A.skillMp = sk => Math.round((4 + sk.cd * 1.1 + (sk.mul || 1.5) * 1.2) * (1 + (sk.req || 0) / 500));
  A.maxMp = () => { const S = A.S, P = S.st || {}; return Math.round(30 + S.lv * 2 + (P.int || 0) * 1.5 + (P.con || 0) * .5); };

})(window.A);
