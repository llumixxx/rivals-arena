/* 코어: 저장, 능력치, 연금술 공식, 전투 엔진, 경제, 코드 */
(function (A) {
  'use strict';
  const SAVE_KEY = 'alchemy-world-save-v1';
  const rand = Math.random;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const fmt = n => { n = Math.floor(n); if (n >= 1e12) return (n / 1e12).toFixed(1) + '조'; if (n >= 1e8) return (n / 1e8).toFixed(1) + '억'; if (n >= 1e4) return (n / 1e4).toFixed(1) + '만'; return n.toLocaleString('ko-KR'); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  Object.assign(A, { hash, rng, clamp, fmt, esc, rand });

  /* ---------- 저장 ---------- */
  A.newSave = (name, gender) => ({
    v: 1, name, gender, hair: gender === 'f' ? '#6b3a1f' : '#2b2b33', lv: 1, exp: 0, gold: 500,
    mats: { m0_0: 3, m0_1: 3, m0_2: 3, m0_3: 2 }, items: [], equip: {}, cons: { pot1: 3, pot2: 0, rune: 1 },
    found: {}, recipes: {}, map: 0, maxMap: 0, rating: 1000, pvpWin: 0, pvpLose: 0, crafts: 0, bossKills: {},
    listings: [], redeemed: [], uid: 1, hp: null, created: Date.now(), market: null, marketT: 0, codeSeed: Math.floor(rand() * 1e9)
  });
  A.S = null;
  A.load = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 1 && s.name) A.S = s; } catch (e) { } return A.S; };
  let saveT = null;
  A.save = (now) => { if (!A.S) return; const w = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(A.S)); } catch (e) { } }; if (now) w(); else { clearTimeout(saveT); saveT = setTimeout(w, 300); } };
  A.wipe = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } A.S = null; };

  /* ---------- 레벨 ---------- */
  A.MAXLV = 999;
  A.needExp = L => Math.floor(30 + 6 * L + 0.6 * L * L);
  A.gainExp = function (n) {
    const S = A.S; if (S.lv >= A.MAXLV) return 0;
    n = Math.floor(n * (1 + A.stat().sk.exp / 100)); S.exp += n; let ups = 0;
    while (S.lv < A.MAXLV && S.exp >= A.needExp(S.lv)) { S.exp -= A.needExp(S.lv); S.lv++; ups++; }
    if (S.lv >= A.MAXLV) S.exp = 0;
    if (ups) { A.invalidate(); A.emit('levelup', S.lv); }
    return n;
  };
  A.gainGold = function (n) { n = Math.floor(n * (1 + A.stat().sk.gold / 100)); A.S.gold += n; return n; };

  /* ---------- 아이템 능력치 ---------- */
  A.itemPower = inst => (6 + Math.pow(inst.t, 1.8) * 7) * A.GMULT[A.ITEM[inst.id].grade] * inst.r * (1 + (inst.up || 0) * .05);
  A.itemStats = function (inst) {
    const it = A.ITEM[inst.id], c = A.CAT[it.cat], P = A.itemPower(inst);
    const o = { atk: 0, def: 0, hp: 0, spd: 0 };
    if (c.kind === 'weapon') { o.atk = P * c.mul; o.spd = c.spd; }
    else if (it.slot === 'shield') { o.def = P * .6; o.hp = P * 1.2; }
    else if (it.slot === 'ring') { o.atk = P * .35; o.hp = P * .6; }
    else if (it.slot === 'amulet') { o.atk = P * .25; o.hp = P * 1.2; }
    else { const m = { helm: .8, armor: 1.3, boots: .7, cape: .8, gloves: .7 }[it.slot] || 1; o.def = P * .35 * m; o.hp = P * 2 * m; }
    if (inst.el && o.atk) o.atk *= 1.05;
    for (const k in o) o[k] = k === 'spd' ? o[k] : Math.round(o[k]);
    return o;
  };
  A.itemValue = inst => Math.round(A.itemPower(inst) * (A.ITEM[inst.id].grade + 1) * 2.2 + (inst.s ? inst.s.length * 40 : 0));
  A.itemScore = inst => { const s = A.itemStats(inst); return Math.round(s.atk * 3 + s.def * 2.5 + s.hp * .4); };
  A.findItem = uid => A.S.items.find(i => i.u === uid);
  A.equipped = function () { const o = {}; for (const [slot] of A.EQUIP_SLOTS) { const u = A.S.equip[slot]; if (u) { const it = A.findItem(u); if (it) o[slot] = it; else delete A.S.equip[slot]; } } return o; };

  /* ---------- 캐릭터 능력치 ---------- */
  let statCache = null;
  A.invalidate = () => { statCache = null; };
  A.stat = function () {
    if (statCache) return statCache;
    const S = A.S, L = S.lv, eq = A.equipped();
    const sk = {}; A.SKILLS.forEach(s => sk[s.id] = 0);
    let atk = 8 + 3 * L, def = 3 + 1.2 * L, hp = 120 + 18 * L, spd = 1;
    for (const slot in eq) {
      const inst = eq[slot], st = A.itemStats(inst);
      atk += st.atk; def += st.def; hp += st.hp; if (slot === 'weapon') spd = st.spd;
      (inst.s || []).forEach(([id, lv]) => { sk[id] += A.SKILL[id].per * lv; });
    }
    atk *= 1 + sk.power / 100; def *= 1 + sk.guard / 100; hp *= 1 + sk.vital / 100; spd *= 1 + sk.haste / 100;
    const o = { atk: Math.round(atk), def: Math.round(def), hp: Math.round(hp), spd: +spd.toFixed(2), sk };
    o.power = Math.round(o.atk * o.spd * 3 + o.def * 2.5 + o.hp * .4 + (sk.crit + sk.double + sk.pierce) * o.atk * .05);
    return statCache = o;
  };

  /* ---------- 연금술 ---------- */
  // 같은 재료 조합은 늘 같은 결과(발견하는 재미). 연성 순간에만 대성공·수치 흔들림.
  A.GTH = [1.9, 2.9, 3.9, 4.9, 6.0, 7.2, 8.5, 10.2];
  A.recipeKey = list => { const c = {}; list.forEach(id => c[id] = (c[id] || 0) + 1); return Object.keys(c).sort().map(k => k + '*' + c[k]).join('|'); };
  A.predict = function (list) {
    const key = A.recipeKey(list), h = hash(key), R = rng(h);
    const N = list.length;
    if (list.includes('x0') && list.every(id => id === 'x0')) return { key, fail: true, h };
    if (h % 100 < 7) return { key, fail: true, h };
    const tags = {}, els = {}; let tierSum = 0, rare = 0, boss = 0;
    list.forEach(id => { const m = A.MAT[id]; tags[m.tag] = (tags[m.tag] || 0) + 1; if (m.el) els[m.el] = (els[m.el] || 0) + 1; tierSum += m.boss ? 12 : m.tier; if (m.rare) rare++; if (m.boss) boss++; });
    // 종류
    let best = null, bs = -1e9;
    for (const c of A.CATS) { const af = A.AFF[c.key]; let s = 0; for (const t in tags) s += (tags[t] / N) * (af[t] || 0); s += R() * 1.1; if (c.kind === 'weapon') s += .15; if (s > bs) { bs = s; best = c; } }
    // 등급
    const avgT = tierSum / N, luck = R() * 2;
    let score = avgT * .55 + Math.log2(N) * .55 + (rare / N) * 1.5 + Math.min(1.8, boss * .9) + luck;
    const TH = A.GTH;
    let grade = 0; TH.forEach((t, i) => { if (score >= t) grade = i + 1; });
    const variant = Math.floor(R() * 8);
    let el = ''; let em = 0; for (const e in els) if (els[e] > em) { em = els[e]; el = e; }
    return { key, h, cat: best.key, grade, score, variant, t: +avgT.toFixed(2), el, N };
  };
  A.itemFor = (cat, grade, variant) => { const arr = A.BYCAT[cat][grade]; return arr[variant % arr.length]; };
  A.craft = function (list) {
    const S = A.S, st = A.stat();
    const p = A.predict(list);
    list.forEach(id => { S.mats[id]--; if (S.mats[id] <= 0) delete S.mats[id]; });
    S.crafts++;
    if (p.fail) {
      S.mats.x0 = (S.mats.x0 || 0) + 1; S.recipes[p.key] = { fail: true, n: (S.recipes[p.key] || {}).n + 1 || 1 };
      const exp = A.gainExp(5 + list.length * 2);
      A.save(); return { fail: true, exp };
    }
    let grade = p.grade, great = false;
    const bonus = st.sk.alch; // 연금 숙련
    if (bonus > 0 && grade < 8) { const extra = (p.score + bonus) ; const TH = A.GTH; let g2 = 0; TH.forEach((t, i) => { if (extra >= t) g2 = i + 1; }); grade = Math.max(grade, g2); }
    if (grade < 8 && rand() < .05) { grade++; great = true; }
    const id = A.itemFor(p.cat, grade, p.variant);
    const isNew = !S.found[id];
    S.found[id] = (S.found[id] || 0) + 1;
    S.recipes[p.key] = { id: A.itemFor(p.cat, p.grade, p.variant), n: ((S.recipes[p.key] || {}).n || 0) + 1 };
    const inst = { u: S.uid++, id, t: p.t, r: +(0.9 + rand() * .2).toFixed(3), el: p.el, s: [], up: 0 };
    S.items.push(inst);
    const exp = A.gainExp((grade + 1) * (grade + 1) * 6 + list.length * p.t * 2 + A.needExp(A.S.lv) * .02 * (grade + 1));
    A.save();
    return { inst, isNew, great, exp, grade };
  };
  A.addItemRandom = function (grade, tier, catKey) { // 보상/시장용
    const c = catKey ? A.CAT[catKey] : A.CATS[Math.floor(rand() * A.CATS.length)];
    const id = A.itemFor(c.key, grade, Math.floor(rand() * 8));
    return { u: 0, id, t: tier, r: +(0.9 + rand() * .2).toFixed(3), el: '', s: [], up: 0 };
  };

  /* ---------- 재료 ---------- */
  A.addMat = (id, n) => { A.S.mats[id] = (A.S.mats[id] || 0) + n; };
  A.matPrice = m => m.boss ? 50000 * (m.tier - 2) : m.junk ? 2 : Math.round((4 * Math.pow(m.tier, 2.3) + 4) * (m.rare ? 4 : 1));
  A.shopMats = () => { const out = []; A.MAPS.forEach((m, i) => { if (i <= A.S.maxMap) m.matIds.slice(0, 7).forEach(id => out.push(id)); }); return out; };

  /* ---------- 스킬 부여 ---------- */
  A.enchantCost = inst => { const g = A.ITEM[inst.id].grade; return { gold: 120 * (g + 1) * (g + 1), rune: 1 + Math.floor(g / 3) }; };
  A.rollSkill = function (inst, slot) {
    const g = A.ITEM[inst.id].grade;
    const pool = A.SKILLS.filter(s => !(inst.s || []).some((x, i) => x[0] === s.id && i !== slot));
    const s = pool[Math.floor(rand() * pool.length)];
    const w = [40, 28, 18, 10, 4].map((v, i) => v * (1 + g * .12 * i));
    let r = rand() * w.reduce((a, b) => a + b, 0), lv = 1; for (let i = 0; i < 5; i++) { r -= w[i]; if (r < 0) { lv = i + 1; break; } }
    inst.s = inst.s || []; inst.s[slot] = [s.id, lv]; A.invalidate();
    return [s.id, lv];
  };
  A.skillText = ([id, lv]) => { const s = A.SKILL[id]; return s.name + ' Lv' + lv + ' — ' + s.desc.replace('{v}', +(s.per * lv).toFixed(2)); };

  /* ---------- 몬스터 ---------- */
  A.TYPG = [1, 3, 3, 4, 4, 5, 5, 6, 6, 7]; // 맵별 보통 등급
  A.mapForLv = L => { let mi = 0; A.MAPS.forEach((m, i) => { if (L >= m.lv) mi = i; }); return mi; };
  // 레벨 L에 알맞은 장비를 낀 표준 캐릭터 — 몬스터·보스 세기의 기준
  A.refPlayer = function (L) {
    const mi = A.mapForLv(L), t = mi + 1.3, P = (6 + Math.pow(t, 1.8) * 7) * A.GMULT[A.TYPG[mi]] * clamp(L / 10, .3, 1);
    return { atk: 8 + 3 * L + P * 1.6, def: 3 + 1.2 * L + P * 1.3, hp: 120 + 18 * L + P * 6 };
  };
  A.monStats = function (m) {
    const r = A.refPlayer(m);
    return { hp: Math.round(r.atk * 4.2), atk: Math.round(r.hp / 14 + r.def * .6), def: Math.round(r.atk * .12), spd: .8 };
  };
  A.monExp = m => Math.ceil(A.needExp(m) / 16);
  A.monGold = m => Math.round(3 + m * 2 + Math.pow(m, 1.4) * .3);
  A.bossStats = function (b) {
    const r = A.refPlayer(b.lv), m = A.monStats(b.lv);
    const def = m.def * 1.5, refDps = Math.max(r.atk * .15, r.atk - def * .6);
    return { hp: Math.round(refDps * 5 * 38), atk: Math.round(r.hp / 22 + r.def * .6), def: Math.round(def), spd: .5 };
  };

  /* ---------- 전투 엔진 ---------- */
  const SK0 = () => { const o = {}; A.SKILLS.forEach(s => o[s.id] = 0); return o; };
  A.fighter = function (o) {
    const f = Object.assign({ name: '?', atk: 10, def: 0, hp: 100, spd: 1, sk: SK0(), boss: false }, o);
    f.maxHp = f.maxHp || f.hp; f.hp = o.curHp != null ? o.curHp : f.maxHp; f.cd = .3 + rand() * .3; f.dots = []; f.frozen = 0; f.shield = f.maxHp * (f.sk.shield || 0) / 100;
    return f;
  };
  A.playerFighter = function () { const s = A.stat(); return A.fighter({ name: A.S.name, atk: s.atk, def: s.def, hp: s.hp, spd: s.spd, sk: Object.assign({}, s.sk), curHp: A.S.hp != null ? Math.min(A.S.hp, s.hp) : s.hp, me: true }); };
  function deal(b, dmg) { if (b.shield > 0) { const ab = Math.min(b.shield, dmg); b.shield -= ab; dmg -= ab; } b.hp -= dmg; return dmg; }
  A.attack = function (a, b, ev, noChain) {
    if (b.sk.dodge && rand() < Math.min(.6, b.sk.dodge / 100)) { ev && ev(b, 'miss', 0); return 0; }
    let atk = a.atk * (a.hp / a.maxHp < .4 ? 1 + a.sk.berserk / 100 : 1) * (a.buff || 1);
    let dmg = atk * (.9 + rand() * .2);
    if (b.boss) dmg *= 1 + a.sk.giant / 100;
    const df = b.def * (1 - Math.min(.8, a.sk.pierce / 100));
    dmg = Math.max(dmg * .15, dmg - df * .6);
    if (b.hp / b.maxHp < .3) dmg *= 1 + a.sk.exec / 100;
    const crit = rand() < (5 + a.sk.crit) / 100; if (crit) dmg *= 1.6 + a.sk.critd / 100;
    dmg = deal(b, dmg); ev && ev(b, crit ? 'crit' : 'hit', dmg);
    if (a.sk.thunder && rand() < a.sk.thunder / 100) { const t = deal(b, atk * .8); ev && ev(b, 'thunder', t); }
    if (a.sk.leech) a.hp = Math.min(a.maxHp, a.hp + dmg * a.sk.leech / 100);
    if (a.sk.burn) b.dots.push({ dps: atk * a.sk.burn / 100 / 3, t: 3, k: 'burn' });
    if (a.sk.poison) b.dots.push({ dps: atk * a.sk.poison / 100 / 5, t: 5, k: 'poison' });
    if (a.sk.freeze && rand() < a.sk.freeze / 100 / (b.boss ? 3 : 1)) { b.frozen = 1; ev && ev(b, 'freeze', 0); }
    if (b.sk.reflect) { deal(a, dmg * b.sk.reflect / 100); }
    if (!noChain && a.sk.double && rand() < a.sk.double / 100) A.attack(a, b, ev, true);
    return dmg;
  };
  A.tickFighter = function (f, dt, target, ev) {
    if (f.hp <= 0) return;
    if (f.sk.regen) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * f.sk.regen / 100 * dt);
    for (let i = f.dots.length - 1; i >= 0; i--) { const d = f.dots[i]; f.hp -= d.dps * dt; d.t -= dt; if (d.t <= 0) f.dots.splice(i, 1); }
    if (f.dots.length > 30) f.dots.splice(0, f.dots.length - 30);
    if (!target || target.hp <= 0) return;
    f.cd -= dt;
    if (f.cd <= 0) { f.cd += 1 / f.spd; if (f.frozen) { f.frozen = 0; return; } A.attack(f, target, ev); }
  };

  /* ---------- 가상 유저 (광장·레이드·결투) ---------- */
  A.nick = (r = rand) => A.NICK_A[Math.floor(r() * A.NICK_A.length)] + A.NICK_B[Math.floor(r() * A.NICK_B.length)] + (r() < .4 ? Math.floor(r() * 99) : '');
  A.simUser = function (scale, seed) {
    const r = seed != null ? rng(seed) : rand;
    const s = A.stat(), k = scale * (.75 + r() * .5);
    const sk = SK0(); const n = 1 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { const x = A.SKILLS[Math.floor(r() * 20)]; sk[x.id] += x.per * (1 + Math.floor(r() * 3)); }
    const lv = clamp(Math.round(A.S.lv * (.85 + r() * .35)), 1, 999);
    return { name: A.nick(r), gender: r() < .5 ? 'f' : 'm', lv, atk: Math.round(s.atk * k), def: Math.round(s.def * k), hp: Math.round(s.hp * k), spd: +(s.spd * (.85 + r() * .3)).toFixed(2), sk, gear: Math.min(8, Math.max(0, Math.round(r() * 2 + (A.bestGrade() - 1)))) };
  };
  A.bestGrade = () => { let g = 0; A.S.items.forEach(i => { g = Math.max(g, A.ITEM[i.id].grade); }); return g; };

  /* ---------- 코드 (유저 간 거래·결투) ---------- */
  const enc = o => { const s = btoa(unescape(encodeURIComponent(JSON.stringify(o)))); return s + '.' + (hash(s + 'alch') % 46656).toString(36); };
  const dec = str => { str = String(str).trim().replace(/\s+/g, ''); const i = str.lastIndexOf('.'); if (i < 0) return null; const s = str.slice(0, i), c = str.slice(i + 1); if ((hash(s + 'alch') % 46656).toString(36) !== c) return null; try { return JSON.parse(decodeURIComponent(escape(atob(s)))); } catch (e) { return null; } };
  A.makeGiftCode = function (kind, payload) { const id = A.S.codeSeed.toString(36) + '-' + Date.now().toString(36) + '-' + Math.floor(rand() * 1e6).toString(36); return 'GIFT' + enc({ k: kind, p: payload, id, from: A.S.name }); };
  A.readGiftCode = str => { if (!String(str).trim().startsWith('GIFT')) return null; return dec(String(str).trim().slice(4)); };
  A.makeDuelCode = function () { const s = A.stat(), eq = A.equipped(); return 'DUEL' + enc({ n: A.S.name, g: A.S.gender, lv: A.S.lv, atk: s.atk, def: s.def, hp: s.hp, spd: s.spd, sk: Object.fromEntries(Object.entries(s.sk).filter(([, v]) => v)), eq: Object.values(eq).map(i => i.id) }); };
  A.readDuelCode = str => { if (!String(str).trim().startsWith('DUEL')) return null; return dec(String(str).trim().slice(4)); };
  A.exportSave = () => 'SAVE' + enc(A.S);
  A.importSave = str => { if (!String(str).trim().startsWith('SAVE')) return false; const o = dec(String(str).trim().slice(4)); if (!o || o.v !== 1 || !o.name) return false; A.S = o; A.invalidate(); A.save(true); return true; };

  /* ---------- 이벤트 ---------- */
  const L = {}; A.on = (n, f) => (L[n] = L[n] || []).push(f); A.emit = (n, ...a) => (L[n] || []).forEach(f => f(...a));
})(window.A);
