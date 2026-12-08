/* 코어 v2: 저장, 능력치, 연금술(운 등급), 강화, 전투 엔진·시뮬레이션, 코드 */
(function (A) {
  'use strict';
  const SAVE_KEY = 'alchemy-world-save-v2';
  A.rnd = Math.random; // 전투 중 결정적 시뮬레이션 때만 바뀜
  const rand = () => Math.random();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const fmt = n => { n = Math.floor(n); if (n >= 1e12) return (n / 1e12).toFixed(1) + '조'; if (n >= 1e8) return (n / 1e8).toFixed(1) + '억'; if (n >= 1e4) return (n / 1e4).toFixed(1) + '만'; return n.toLocaleString('ko-KR'); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  Object.assign(A, { hash, rng, clamp, fmt, esc });

  /* ---------- 저장 ---------- */
  A.newSave = (name, gender) => ({
    v: 2, name, gender, hair: gender === 'f' ? 'chestnut' : 'dark_brown', hs: Math.floor(Math.random() * 6), lv: 1, exp: 0, gold: 500,
    mats: { m0_0: 4, m0_1: 4, m0_2: 4, m0_3: 3, m0_6: 2 }, items: [], equip: {}, cons: { pot1: 3, pot2: 0, rune: 1 },
    found: {}, recipes: {}, map: 0, rating: 1000, pvpWin: 0, pvpLose: 0, crafts: 0, bossKills: {}, best: -1,
    redeemed: [], uid: 1, hp: null, face: 'basic', faces: ['basic'], title: '', goldKills: 0, chests: 0, maxUp: 0, questDone: 0, daily: null, st: { str: 0, agi: 0, int: 0, vit: 0, con: 0, luk: 0 }, sp: 0, buffs: {}, vq: {}, visited: [0], home: 0, roul: null, contest: null, fished: 0, fbKills: 0, contestWins: 0, sklearn: ['smash'], skbar: ['smash', null, null, null], created: Date.now(), pid: Math.random().toString(36).slice(2, 10)
  });
  A.S = null;
  A.load = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 2 && s.name) { const fresh = !s.st; A.S = Object.assign(A.newSave(s.name, s.gender), s); if (fresh) { A.S.sp = (A.S.lv - 1) * 5; const old = [['whirl', 5], ['heal', 10], ['rage', 20]].filter(([, l]) => A.S.lv >= l).map(([k]) => k); A.S.sklearn = ['smash', ...old]; A.S.skbar = ['smash', ...old, null, null, null].slice(0, 4); } } } catch (e) { } return A.S; };
  let saveT = null;
  A.save = now => { if (!A.S) return; const w = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(A.S)); } catch (e) { } }; if (now) w(); else { clearTimeout(saveT); saveT = setTimeout(w, 300); } };
  A.wipe = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } A.S = null; };

  /* ---------- 레벨 ---------- */
  A.MAXLV = 999;
  A.needExp = L => Math.floor(30 + 6 * L + 0.6 * L * L);
  A.gainExp = function (n) {
    const S = A.S; if (S.lv >= A.MAXLV) return 0;
    n = Math.max(1, Math.floor(n * (1 + A.stat().sk.exp / 100) * (A.buffOn && A.buffOn('exp') ? 1.25 : 1) * (A.World && A.World.fortune > 0 ? 2 : 1))); S.exp += n; let ups = 0;
    while (S.lv < A.MAXLV && S.exp >= A.needExp(S.lv)) { S.exp -= A.needExp(S.lv); S.lv++; ups++; }
    if (S.lv >= A.MAXLV) S.exp = 0;
    if (ups) { S.sp = (S.sp || 0) + ups * A.SP_PER_LV; A.invalidate(); A.emit('levelup', S.lv); }
    return n;
  };
  A.gainGold = n => { n = Math.floor(n * (1 + A.stat().sk.gold / 100) * (A.buffOn && A.buffOn('crit') ? 1.3 : 1) * (A.World && A.World.fortune > 0 ? 2 : 1)); A.S.gold += n; return n; };

  /* ---------- 아이템 ---------- */
  A.MAXUP = 30;
  A.itemPower = inst => inst.p * (1 + (inst.up || 0) * .2);
  A.itemStats = function (inst) {
    const it = A.ITEM[inst.id], c = A.CAT[it.cat], P = A.itemPower(inst), o = { atk: 0, def: 0, hp: 0, spd: 0 };
    if (c.kind === 'weapon') { o.atk = P * c.mul; o.spd = c.spd; }
    else if (it.slot === 'shield') { o.def = P * .6; o.hp = P * 1.2; }
    else if (it.slot === 'ring') { o.atk = P * .35; o.hp = P * .6; }
    else if (it.slot === 'amulet') { o.atk = P * .25; o.hp = P * 1.2; }
    else { const m = { helm: .8, armor: 1.3, boots: .7, cape: .8, gloves: .7 }[it.slot] || 1; o.def = P * .35 * m; o.hp = P * 2 * m; }
    if (inst.el && o.atk) o.atk *= 1.05;
    for (const k in o) if (k !== 'spd') o[k] = Math.round(o[k]);
    return o;
  };
  A.itemValue = inst => Math.round(A.itemPower(inst) * (A.ITEM[inst.id].grade + 1) * 1.5 + (inst.s ? inst.s.length * 60 : 0));
  // 자동 착용: 새 장비가 지금 낀 것보다 세면 바로 낀다 (S.autoEq === false면 끔)
  A.autoEquipNew = function (inst) {
    const S = A.S; if (S.autoEq === false || !inst) return false; const slot = A.ITEM[inst.id].slot, cu = S.equip[slot], cur = cu && A.findItem(cu);
    if (cur && A.itemScore(cur) >= A.itemScore(inst)) return false;
    S.equip[slot] = inst.u; A.invalidate(); A.emit('equipchange'); A.emit('autoequip', inst); return true;
  };
  A.autoEquipAll = function () {
    const S = A.S, best = {}; S.items.forEach(i => { const sl = A.ITEM[i.id].slot, sc = A.itemScore(i); if (!best[sl] || sc > best[sl].sc) best[sl] = { i, sc }; });
    let n = 0; for (const sl in best) if (S.equip[sl] !== best[sl].i.u) { const cur = S.equip[sl] && A.findItem(S.equip[sl]); if (!cur || A.itemScore(cur) < best[sl].sc) { S.equip[sl] = best[sl].i.u; n++; } }
    if (n) { A.invalidate(); A.save(); A.emit('equipchange'); } return n;
  };
  A.itemScore = inst => { const s = A.itemStats(inst); return Math.round(s.atk * 3 + s.def * 2.5 + s.hp * .4); };
  A.findItem = uid => A.S.items.find(i => i.u === uid);
  A.equipped = function () { const o = {}; for (const [slot] of A.EQUIP_SLOTS) { const u = A.S.equip[slot]; if (u) { const it = A.findItem(u); if (it) o[slot] = it; else delete A.S.equip[slot]; } } return o; };
  A.isEquipped = u => Object.values(A.S.equip).includes(u);

  /* ---------- 능력치 분배 (레벨당 5) ---------- */
  A.SP_PER_LV = 5;
  A.STATS = [
    ['str', '힘', '공격력 +1·+0.1% · 전사 스킬'],
    ['agi', '민첩', '공격 속도 +0.12%·회피 · 궁수 스킬'],
    ['int', '지식', '마법사 스킬 (위력 +0.3%)'],
    ['vit', '방어', '방어력 +0.8·+0.1% · 수호기사 스킬'],
    ['con', '체력', '최대 체력 +6·+0.1% · 성직자 스킬'],
    ['luk', '운', '치명타·골드·연성 운 · 도박사 스킬']
  ];
  A.addStat = function (k, n) { const S = A.S; n = Math.min(n, S.sp || 0); if (n <= 0) return 0; S.st[k] = (S.st[k] || 0) + n; S.sp -= n; A.invalidate(); A.save(); A.emit('stats'); return n; };
  A.resetCost = () => 200 * A.S.lv;
  A.resetStats = function () { const S = A.S, c = A.resetCost(); if (S.gold < c) return false; S.gold -= c; let t = 0; for (const k in S.st) { t += S.st[k]; S.st[k] = 0; } S.sp += t; A.invalidate(); S.hp = Math.min(S.hp == null ? A.stat().hp : S.hp, A.stat().hp); A.save(); A.emit('stats'); return true; };
  /* ---------- 능력치 ---------- */
  let statCache = null;
  A.invalidate = () => { statCache = null; };
  A.stat = function () {
    if (statCache) return statCache;
    const S = A.S, L = S.lv, eq = A.equipped(), sk = {}; A.SKILLS.forEach(s => sk[s.id] = 0);
    let atk = 10 + 2 * L, def = 4 + L, hp = 150 + 12 * L, spd = 1;
    for (const slot in eq) { const inst = eq[slot], st = A.itemStats(inst); atk += st.atk; def += st.def; hp += st.hp; if (slot === 'weapon') spd = st.spd; (inst.s || []).forEach(([id, lv]) => sk[id] += A.SKILL[id].per * lv); }
    const P = S.st || {}, pv = k => P[k] || 0;
    atk += pv('str'); def += pv('vit') * .8; hp += pv('con') * 6;
    atk *= (1 + sk.power / 100) * (1 + pv('str') * .001); def *= (1 + sk.guard / 100) * (1 + pv('vit') * .001); hp *= (1 + sk.vital / 100) * (1 + pv('con') * .001); spd *= (1 + sk.haste / 100) * (1 + pv('agi') * .0012);
    const bf = k => A.buffOn && A.buffOn(k);
    if (bf('atk')) atk *= 1.2; if (bf('def')) def *= 1.2; if (bf('crit')) sk.crit += 8;
    sk.dodge += pv('agi') * .015; sk.crit += pv('luk') * .02; sk.luck += pv('luk') * .02; sk.gold += pv('luk') * .05; sk.alch += pv('luk') * .01;
    const o = { atk: Math.round(atk), def: Math.round(def), hp: Math.round(hp), spd: +spd.toFixed(2), sk, skp: 1 + pv('int') * .003 };
    o.power = Math.round(o.atk * o.spd * 3 + o.def * 2.5 + o.hp * .4 + (sk.crit + sk.double + sk.pierce) * o.atk * .05);
    return statCache = o;
  };
  // 겉모습(도트 캐릭터)
  A.lookOf = function (S, eq) {
    const g = s => eq[s] ? A.ITEM[eq[s].id].grade : -1;
    const w = eq.weapon ? A.ITEM[eq.weapon.id] : null;
    let maxg = -1; for (const k in eq) maxg = Math.max(maxg, A.ITEM[eq[k].id].grade);
    return { g: S.gender, hair: S.hair && S.hair[0] === '#' ? (A.SPR ? A.SPR.hairName(S.hair) : 'dark_brown') : (S.hair || 'dark_brown'), hs: S.hs || 0, face: S.face || 'basic', armor: g('armor'), helm: g('helm'), cape: g('cape'), boots: g('boots'), gloves: g('gloves'), shield: g('shield'), weapon: w ? { id: w.id } : null, maxg };
  };
  // 스킨: 장비 모양 위에 덮어씀 (능력치는 그대로)
  A.myLook = () => { const lk = A.lookOf(A.S, A.equipped()), sk = A.skinOf && A.skinOf(A.S); if (!sk) return lk; if (sk.mon) return { mon: Object.assign({}, sk.mon), weapon: lk.weapon, g: lk.g, skinId: sk.id }; const o = Object.assign({}, lk, sk.over); if (sk.over.helm === -1) delete o.helm; if (sk.over.armor === -1) delete o.armor; o.skinId = sk.id; return o; };
  A.snapshot = function () { const s = A.stat(); return { id: A.S.pid, name: A.S.name, lv: A.S.lv, look: A.myLook(), atk: s.atk, def: s.def, hp: s.hp, spd: s.spd, sk: Object.fromEntries(Object.entries(s.sk).filter(([, v]) => v)), power: s.power, rating: A.S.rating, title: A.titleOf(), tg: A.titleGrade() }; };

  /* ---------- 연금술: 등급은 오직 운 ---------- */
  A.recipeKey = list => { const c = {}; list.forEach(id => c[id] = (c[id] || 0) + 1); return Object.keys(c).sort().map(k => k + '*' + c[k]).join('|'); };
  /* 재료 품질: 깊은 맵 재료·희귀 재료·보스 재료일수록, 많이 넣을수록 높은 등급 확률이 오름 (그래도 운이 가장 큼) */
  A.matValue = id => { const m = A.MAT[id]; if (!m) return 0; return m.boss ? 14 : m.rare ? 4 + m.map * .35 : 1 + m.map * .18; };
  A.brewQuality = list => Math.min(1.6, list.reduce((a, id) => a + A.matValue(id), 0) / 38);
  A.FAIL = 5;
  // 등급별 확률(%) — 실패 5%를 뺀 나머지 95%를 나눔
  A.brewOdds = function (list, luckPct = 0) {
    const q = list && list.length ? A.brewQuality(list) : 0;
    const w = A.GCHANCE.map((v, g) => v * Math.pow(1 + q, g * .6) * (g >= 4 ? 1 + luckPct / 100 : 1)), tot = w.reduce((a, b) => a + b, 0);
    return w.map(v => v / tot * (100 - A.FAIL));
  };
  // 보스 보상 등: 재료 없이 품질 q로 장비 하나 만들기
  A.dropItem = function (q) {
    const S = A.S, G = A.GCHANCE.map((v, g) => v * Math.pow(1 + q, g * .6)), tot = G.reduce((a, b) => a + b, 0); let r = rand() * tot, grade = 0; for (let g = 0; g < 9; g++) { r -= G[g]; if (r < 0) { grade = g; break; } }
    const cat = A.CATS[Math.floor(rand() * A.CATS.length)].key, pool = A.BYCAT[cat][grade], id = pool[Math.floor(rand() * pool.length)];
    const inst = { u: S.uid++, id, p: +(30 * A.GMULT[grade] * (1 + rand() * .2)).toFixed(1), up: 0, el: '', s: [], boss: 1, by: '필드 보스' };
    S.items.push(inst); A.autoEquipNew(inst); S.found[id] = (S.found[id] || 0) + 1; if (grade > S.best) S.best = grade; A.vquest('grade', null, 1, grade); A.save(); if (grade >= 6) A.emit('bigcraft', inst); return inst;
  };
  A.rollGrade = function (luckPct = 0, list) {
    const w = A.brewOdds(list, luckPct), tot = w.reduce((a, b) => a + b, 0);
    let r = rand() * tot; for (let g = 0; g < 9; g++) { r -= w[g]; if (r < 0) return g; } return 0;
  };
  A.pickCat = function (list) {
    const tags = {}, N = list.length; list.forEach(id => { const m = A.MAT[id]; tags[m.tag] = (tags[m.tag] || 0) + 1; });
    let best = null, bs = -1e9;
    for (const c of A.CATS) { const af = A.AFF[c.key]; let s = 0; for (const t in tags) s += (tags[t] / N) * (af[t] || 0); s += rand() * 2.4; if (c.kind === 'armor') s += .25; if (s > bs) { bs = s; best = c; } }
    return best.key;
  };
  A.craft = function (list) {
    const S = A.S, st = A.stat(), key = A.recipeKey(list);
    for (const id of list) { S.mats[id]--; if (S.mats[id] <= 0) delete S.mats[id]; }
    S.crafts++;
    const rec = S.recipes[key] || (S.recipes[key] = { n: 0, best: null, fail: 0 }); rec.n++;
    if (rand() < A.FAIL / 100) { A.addMat('x0', 1); rec.fail++; A.quest('craft'); const exp = A.gainExp(5 + list.length * 2); A.save(); return { fail: true, exp }; }
    const grade = A.rollGrade(st.sk.alch, list), cat = A.pickCat(list);
    const id = A.BYCAT[cat][grade][Math.floor(rand() * A.BYCAT[cat][grade].length)];
    const boss = Math.min(2, list.filter(x => A.MAT[x].boss).length);
    let el = '', em = 0; const els = {}; list.forEach(x => { const e = A.MAT[x].el; if (e) els[e] = (els[e] || 0) + 1; }); for (const e in els) if (els[e] > em) { em = els[e]; el = e; }
    const p = +(30 * A.GMULT[grade] * (.9 + rand() * .2) * (1 + (list.length - 2) * .03) * (1 + .25 * boss)).toFixed(1);
    const inst = { u: S.uid++, id, p, up: 0, el, s: [], boss, by: S.name };
    S.items.push(inst); A.autoEquipNew(inst);
    const isNew = !S.found[id]; S.found[id] = (S.found[id] || 0) + 1;
    if (!rec.best || A.ITEM[rec.best].grade < grade) rec.best = id;
    if (grade > S.best) S.best = grade;
    A.quest('craft');
    const exp = A.gainExp((grade + 1) * (grade + 1) * 6 + list.length * 3 + A.needExp(S.lv) * .012);
    A.save();
    A.vquest('craft', null, 1); A.vquest('grade', null, 1, grade);
    if (grade >= 6) A.emit('bigcraft', inst);
    return { inst, isNew, exp, grade };
  };

  /* ---------- 무기 합성: 무기 두 개 → 새 무기 하나 ----------
     등급: 높은 쪽 등급. 같은 등급끼리면 한 단계 오를 확률이 큼 (FUSE_UP), 다른 등급이면 낮게.
     능력치: 높은 쪽 × 1.05 + 낮은 쪽 × 0.25 (등급이 오르면 새 등급 기준으로 다시 계산). 강화는 높은 쪽, 스킬은 둘 다 모아 칸 수만큼. */
  // 합성은 SS급(한 단계 아래)까지만 오름. SSS는 연성 운으로만.
  A.FUSE_MAX = 7;
  A.FUSE_UP = [.7, .65, .6, .52, .45, .36, .24, 0, 0];
  A.fuseCost = (a, b) => Math.round(120 * Math.pow(Math.max(A.ITEM[a.id].grade, A.ITEM[b.id].grade) + 1, 2.2));
  A.fuseChance = (a, b) => { const ga = A.ITEM[a.id].grade, gb = A.ITEM[b.id].grade, g = Math.max(ga, gb); if (g >= A.FUSE_MAX) return 0; return ga === gb ? A.FUSE_UP[g] : A.FUSE_UP[g] * .45; };
  A.fuse = function (ua, ub) {
    const S = A.S, a = A.findItem(ua), b = A.findItem(ub);
    if (!a || !b || ua === ub) return { err: '장비 두 개를 골라요' };
    const slot = A.ITEM[a.id].slot; if (A.ITEM[b.id].slot !== slot) return { err: '같은 부위끼리만 합성할 수 있어요' };
    const cost = A.fuseCost(a, b); if (S.gold < cost) return { err: '골드가 부족해요' };
    S.gold -= cost;
    const [hi, lo] = A.ITEM[a.id].grade > A.ITEM[b.id].grade || (A.ITEM[a.id].grade === A.ITEM[b.id].grade && a.p >= b.p) ? [a, b] : [b, a];
    let g = A.ITEM[hi.id].grade; const up = rand() < A.fuseChance(a, b); if (up) g = Math.min(A.FUSE_MAX, g + 1);
    const cat = rand() < .5 ? A.ITEM[hi.id].cat : A.ITEM[lo.id].cat;
    const pool = A.BYCAT[cat][g], id = pool[Math.floor(rand() * pool.length)];
    const base = up ? 30 * A.GMULT[g] * (.95 + rand() * .15) : hi.p;
    const p = +(base * 1.05 + lo.p * .25).toFixed(1);
    const skm = {}; [...(hi.s || []), ...(lo.s || [])].forEach(([sid, lv]) => { skm[sid] = Math.max(skm[sid] || 0, lv); }); const sk = Object.entries(skm).sort((x, y) => y[1] - x[1]).slice(0, A.SKILL_SLOTS[g]);
    const inst = { u: S.uid++, id, p, up: Math.max(hi.up || 0, lo.up || 0), el: hi.el || lo.el || '', s: sk, boss: Math.max(hi.boss || 0, lo.boss || 0), by: S.name, fused: (Math.max(hi.fused || 0, lo.fused || 0)) + 1 };
    const wasEq = S.equip[slot] === ua || S.equip[slot] === ub;
    S.items = S.items.filter(i => i.u !== ua && i.u !== ub); if (wasEq) S.equip[slot] = null;
    S.items.push(inst); if (wasEq) S.equip[slot] = inst.u; A.invalidate(); A.autoEquipNew(inst);
    const isNew = !S.found[id]; S.found[id] = (S.found[id] || 0) + 1; if (g > S.best) S.best = g;
    S.fuses = (S.fuses || 0) + 1; A.quest('craft'); A.vquest('grade', null, 1, g);
    const exp = A.gainExp((g + 1) * (g + 1) * 8);
    A.save(); A.emit('equipchange');
    if (up && g >= 6) A.emit('bigcraft', inst);
    return { inst, up, isNew, exp, grade: g, cost };
  };

  /* ---------- 칭호 ---------- */
  A.gradeTitle = g => g >= 0 ? A.GTITLES[g] : '새내기 연금술사';
  A.titles = function () {
    const S = A.S, out = [{ id: 'auto', name: A.gradeTitle(S.best), desc: '가장 높은 연성 등급에 따라 바뀌어요', ok: true, g: S.best }];
    A.GTITLES.forEach((n, g) => out.push({ id: 'g' + g, name: n, desc: A.GRADES[g] + '급 이상 연성 성공', ok: S.best >= g, g }));
    A.ATITLES.forEach(t => out.push({ id: t.id, name: t.name, desc: t.desc, ok: !!t.test(S), g: -2 }));
    return out;
  };
  A.titleOf = function () { const S = A.S; if (!S) return ''; const t = S.title && A.titles().find(x => x.id === S.title && x.ok); return t ? t.name : A.gradeTitle(S.best); };
  A.titleGrade = function () { const S = A.S; if (!S) return -1; const t = S.title && A.titles().find(x => x.id === S.title && x.ok); return t ? t.g : S.best; };

  /* ---------- 일일 퀘스트 ---------- */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  A.daily = function () {
    const S = A.S, t = today();
    if (!S.daily || S.daily.day !== t) {
      const pool = A.QUESTS.slice().sort(() => rand() - .5).slice(0, 3);
      S.daily = { day: t, maps: [], q: pool.map(([type, text, ns]) => { const lv = Math.floor(rand() * 3), n = ns[lv]; return { type, text: text.replace('{n}', n), n, p: 0, done: false, gold: Math.round((200 + S.lv * 25) * (lv + 1)), rune: lv + 1 }; }) };
      A.save();
    }
    return S.daily;
  };
  A.quest = function (type, mapIdx) {
    if (!A.S) return; const d = A.daily();
    if (type === 'map') { if (d.maps.includes(mapIdx)) return; d.maps.push(mapIdx); }
    d.q.forEach(q => { if (q.type === type && !q.done && q.p < q.n) { q.p++; if (q.p >= q.n) A.emit('questready', q); } });
  };
  /* ---------- 마을 퀘스트 (촌장) ---------- */
  A.vqState = vid => { const S = A.S; S.vq = S.vq || {}; return S.vq[vid] || (S.vq[vid] = { i: 0, p: 0 }); };
  A.vqCur = vid => { const v = A.VILLAGES[vid], st = A.vqState(vid); return v.q[st.i] || null; };
  // 진행: type, map(없으면 아무 맵), n(기본 1), extra(등급 등)
  A.vquest = function (type, map, n = 1, g) {
    if (!A.S || !A.VILLAGES) return;
    for (const v of A.VILLAGES) {
      if (!(A.S.visited || []).includes(v.id)) continue;
      const q = A.vqCur(v.id), st = A.vqState(v.id); if (!q || st.p >= q.n || q.t !== type) continue;
      if (q.map != null && q.map !== map) continue; if (q.g != null && !(g >= q.g)) continue;
      st.p = Math.min(q.n, st.p + n); if (st.p >= q.n) A.emit('vquestready', v, q);
    }
  };
  A.vqReward = (v, q) => ({ gold: q.gold, exp: Math.round(A.needExp(A.S.lv) * .15 * (q.exp || 1)), rune: q.rune || 0, food: q.food || 0 });
  A.claimVQ = function (vid) {
    const v = A.VILLAGES[vid], q = A.vqCur(vid), st = A.vqState(vid), S = A.S; if (!q) return null;
    if (q.t === 'deliver') { if ((S.mats[q.mat] || 0) < q.n) return null; S.mats[q.mat] -= q.n; if (S.mats[q.mat] <= 0) delete S.mats[q.mat]; }
    else if (st.p < q.n) return null;
    const r = A.vqReward(v, q); S.gold += r.gold; A.gainExp(r.exp); S.cons.rune = (S.cons.rune || 0) + r.rune; if (r.food) S.cons[v.food.id] = (S.cons[v.food.id] || 0) + r.food;
    st.i++; st.p = 0; S.questDone = (S.questDone || 0) + 1; A.save(); return r;
  };
  A.claimQuest = function (i) {
    const d = A.daily(), q = d.q[i]; if (!q || q.done || q.p < q.n) return null;
    q.done = true; A.S.gold += q.gold; A.S.cons.rune = (A.S.cons.rune || 0) + q.rune; A.S.questDone = (A.S.questDone || 0) + 1;
    let face = null; if (rand() < .25) { const pool = A.FACES.filter(f => !A.S.faces.includes(f.id) && f.id !== 'basic'); if (pool.length) { face = pool[Math.floor(rand() * pool.length)]; A.S.faces.push(face.id); } }
    A.save(); return { gold: q.gold, rune: q.rune, face };
  };

  /* ---------- 명예의 전당 (S급 이상) ---------- */
  const FAME_KEY = 'alchemy-fame-v1';
  let fame = []; try { fame = JSON.parse(localStorage.getItem(FAME_KEY) || '[]'); } catch (e) { fame = []; }
  A.fameList = () => fame;
  A.mergeFame = function (list) {
    const have = new Set(fame.map(e => e.id)), added = [];
    (list || []).forEach(e => { if (e && e.id && !have.has(e.id) && A.ITEM[e.item] && e.g >= 6 && e.g <= 8) { have.add(e.id); fame.push(e); added.push(e); } });
    if (added.length) { fame.sort((a, b) => b.g - a.g || a.t - b.t); if (fame.length > 300) fame.length = 300; try { localStorage.setItem(FAME_KEY, JSON.stringify(fame)); } catch (e) { } }
    return added;
  };
  A.makeFame = inst => ({ id: A.S.pid + '-' + inst.u + '-' + Date.now().toString(36), name: A.S.name, title: A.titleOf(), g: A.ITEM[inst.id].grade, item: inst.id, t: Date.now(), fz: inst.fused ? 1 : 0 });

  /* ---------- 강화 (+1 ~ +30) ---------- */
  A.enhanceInfo = function (inst) {
    const up = inst.up || 0, g = A.ITEM[inst.id].grade;
    return { gold: Math.round(40 * (up + 1) * (up + 1) * (1 + g * .5)), mats: up + 2, rate: Math.max(.25, .95 - up * .025), max: up >= A.MAXUP };
  };
  A.matsForEnhance = function (n) { // 가장 많이 가진 흔한 재료부터
    const ids = Object.keys(A.S.mats).filter(id => A.MAT[id] && !A.MAT[id].boss && !A.MAT[id].junk && A.S.mats[id] > 0).sort((a, b) => A.S.mats[b] - A.S.mats[a]);
    const out = []; for (const id of ids) { for (let i = 0; i < A.S.mats[id] && out.length < n; i++) out.push(id); if (out.length >= n) break; }
    return out.length >= n ? out : null;
  };
  A.enhance = function (inst) {
    const S = A.S, info = A.enhanceInfo(inst); if (info.max) return { err: '최대 강화예요' };
    if (S.gold < info.gold) return { err: '골드가 부족해요' };
    const mats = A.matsForEnhance(info.mats); if (!mats) return { err: `재료가 ${info.mats}개 필요해요` };
    S.gold -= info.gold; mats.forEach(id => { S.mats[id]--; if (!S.mats[id]) delete S.mats[id]; });
    const ok = rand() < info.rate; if (ok) { inst.up = (inst.up || 0) + 1; S.maxUp = Math.max(S.maxUp || 0, inst.up); }
    A.invalidate(); A.save(); return { ok, mats };
  };

  /* ---------- 스킬 부여 ---------- */
  A.enchantCost = inst => { const g = A.ITEM[inst.id].grade; return { gold: 120 * (g + 1) * (g + 1), rune: 1 + Math.floor(g / 3) }; };
  A.rollSkill = function (inst, slot) {
    const g = A.ITEM[inst.id].grade, pool = A.SKILLS.filter(s => !(inst.s || []).some((x, i) => x[0] === s.id && i !== slot)), s = pool[Math.floor(rand() * pool.length)];
    const w = [40, 28, 18, 10, 4].map((v, i) => v * (1 + g * .12 * i)); let r = rand() * w.reduce((a, b) => a + b, 0), lv = 1; for (let i = 0; i < 5; i++) { r -= w[i]; if (r < 0) { lv = i + 1; break; } }
    inst.s = inst.s || []; inst.s[slot] = [s.id, lv]; A.invalidate(); return [s.id, lv];
  };
  A.skillText = ([id, lv]) => { const s = A.SKILL[id]; return s.name + ' Lv' + lv + ' — ' + s.desc.replace('{v}', +(s.per * lv).toFixed(2)); };

  /* ---------- 재료·가격 ---------- */
  A.addMat = (id, n) => { A.S.mats[id] = (A.S.mats[id] || 0) + n; };
  A.matPrice = m => m.boss ? 20000 : m.junk ? 2 : m.rare ? 60 : 15;

  /* ---------- 몬스터: 맵 상관없이 내 레벨에 맞춤 ---------- */
  A.refPlayer = function (L) { const P = 30 * A.GMULT[2] * 1.15 * (1 + .2 * Math.min(A.MAXUP, L / 30)) * clamp((L - 2) / 30, 0, 1); return { atk: 10 + 2 * L + P * 1.6, def: 4 + L + P * 1.3, hp: 150 + 12 * L + P * 6 }; };
  A.monStats = function (m) { const r = A.refPlayer(m); return { hp: Math.round(r.atk * 4), atk: Math.round(r.hp / 15 + r.def * .6), def: Math.round(r.atk * .1), spd: .8 }; };
  A.monExp = m => Math.ceil(A.needExp(m) / 15);
  A.monGold = m => Math.round(5 + m * 2 + Math.pow(m, 1.4) * .3);
  A.bossStats = function (b) { const r = A.refPlayer(b.lv), m = A.monStats(b.lv), def = m.def * 1.5, dps = Math.max(r.atk * .15, r.atk - def * .6); return { hp: Math.round(dps * 5 * 38), atk: Math.round(r.hp / 22 + r.def * .6), def: Math.round(def), spd: .5 }; };

  /* ---------- 전투 엔진 ---------- */
  const SK0 = () => { const o = {}; A.SKILLS.forEach(s => o[s.id] = 0); return o; };
  A.fighter = function (o) {
    const f = Object.assign({ name: '?', atk: 10, def: 0, hp: 100, spd: 1, boss: false }, o);
    f.sk = Object.assign(SK0(), o.sk || {}); f.maxHp = o.maxHp || o.hp; f.hp = o.curHp != null ? o.curHp : f.maxHp;
    f.cd = .3 + A.rnd() * .3; f.dots = []; f.frozen = 0; f.shield = f.maxHp * (f.sk.shield || 0) / 100; return f;
  };
  A.playerFighter = function () { const s = A.stat(); return A.fighter({ name: A.S.name, atk: s.atk, def: s.def, hp: s.hp, spd: s.spd, sk: s.sk, curHp: A.S.hp != null ? Math.min(A.S.hp, s.hp) : s.hp, me: true }); };
  function deal(b, d) { if (b.shield > 0) { const ab = Math.min(b.shield, d); b.shield -= ab; d -= ab; } b.hp -= d; return d; }
  A.attack = function (a, b, ev, noChain) {
    const R = A.rnd;
    if (b.sk.dodge && R() < Math.min(.6, b.sk.dodge / 100)) { ev && ev(a, b, 'miss', 0); return 0; }
    const atk = a.atk * (a.hp / a.maxHp < .4 ? 1 + a.sk.berserk / 100 : 1) * (a.buff || 1);
    let dmg = atk * (.9 + R() * .2); if (b.boss) dmg *= 1 + a.sk.giant / 100;
    const df = b.def * (1 - Math.min(.8, a.sk.pierce / 100)); dmg = Math.max(dmg * .15, dmg - df * .6);
    if (b.hp / b.maxHp < .3) dmg *= 1 + a.sk.exec / 100;
    const crit = R() < (5 + a.sk.crit) / 100; if (crit) dmg *= 1.6 + a.sk.critd / 100;
    dmg = deal(b, dmg); ev && ev(a, b, crit ? 'crit' : 'hit', dmg);
    if (a.sk.thunder && R() < a.sk.thunder / 100) { const t = deal(b, atk * .8); ev && ev(a, b, 'thunder', t); }
    if (a.sk.leech) a.hp = Math.min(a.maxHp, a.hp + dmg * a.sk.leech / 100);
    if (a.sk.burn) b.dots.push({ dps: atk * a.sk.burn / 300, t: 3 });
    if (a.sk.poison) b.dots.push({ dps: atk * a.sk.poison / 500, t: 5 });
    if (a.sk.freeze && R() < a.sk.freeze / 100 / (b.boss ? 3 : 1)) { b.frozen = 1; ev && ev(a, b, 'freeze', 0); }
    if (b.sk.reflect) deal(a, dmg * b.sk.reflect / 100);
    if (!noChain && a.sk.double && R() < a.sk.double / 100) A.attack(a, b, ev, true);
    return dmg;
  };
  A.tickFighter = function (f, dt, target, ev) {
    if (f.hp <= 0) return;
    if (f.sk.regen) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * f.sk.regen / 100 * dt);
    for (let i = f.dots.length - 1; i >= 0; i--) { const d = f.dots[i]; f.hp -= d.dps * dt; d.t -= dt; if (d.t <= 0) f.dots.splice(i, 1); }
    if (f.dots.length > 30) f.dots.splice(0, f.dots.length - 30);
    if (!target || target.hp <= 0) return;
    f.cd -= dt; if (f.cd <= 0) { f.cd += 1 / f.spd; if (f.frozen) { f.frozen = 0; return; } A.attack(f, target, ev); }
  };
  // 팀 대결 시뮬레이션 (온라인 1:1, 2:2). 한 사람이 계산해서 결과(사건 목록)를 모두에게 보낸다.
  A.simBattle = function (teams, seed, maxT = 40) {
    const prev = A.rnd; A.rnd = rng(seed);
    try {
      const F = teams.map((t, ti) => t.map((s, i) => Object.assign(A.fighter({ name: s.name, atk: s.atk, def: s.def, hp: s.hp, spd: s.spd, sk: s.sk }), { team: ti, idx: i, key: ti + ':' + i })));
      const all = F.flat(), ev = []; let t = 0;
      const log = (a, b, k, d) => ev.push([+t.toFixed(1), a.key, b.key, k, Math.round(d), Math.max(0, Math.round(b.hp))]);
      const tgt = new Map();
      while (t < maxT) {
        t += .1;
        for (const f of all) {
          if (f.hp <= 0) continue;
          let tg = tgt.get(f); const foes = F[1 - f.team].filter(x => x.hp > 0); if (!foes.length) break;
          if (!tg || tg.hp <= 0) { tg = foes[Math.floor(A.rnd() * foes.length)]; tgt.set(f, tg); }
          A.tickFighter(f, .1, tg, log);
        }
        const alive = F.map(tm => tm.some(x => x.hp > 0));
        if (!alive[0] || !alive[1]) break;
      }
      const pct = F.map(tm => tm.reduce((s, x) => s + Math.max(0, x.hp) / x.maxHp, 0) / tm.length);
      const winner = pct[0] === pct[1] ? (seed % 2) : pct[0] > pct[1] ? 0 : 1;
      return { ev, winner, t: +t.toFixed(1), maxHp: all.map(f => [f.key, Math.round(f.maxHp)]) };
    } finally { A.rnd = prev; }
  };

  /* ---------- 코드 ---------- */
  const enc = o => { const s = btoa(unescape(encodeURIComponent(JSON.stringify(o)))); return s + '.' + (hash(s + 'alch') % 46656).toString(36); };
  const dec = str => { str = String(str).trim().replace(/\s+/g, ''); const i = str.lastIndexOf('.'); if (i < 0) return null; const s = str.slice(0, i); if ((hash(s + 'alch') % 46656).toString(36) !== str.slice(i + 1)) return null; try { return JSON.parse(decodeURIComponent(escape(atob(s)))); } catch (e) { return null; } };
  A.exportSave = () => 'SAVE' + enc(A.S);
  A.importSave = str => { str = String(str).trim(); if (!str.startsWith('SAVE')) return false; const o = dec(str.slice(4)); if (!o || o.v !== 2 || !o.name) return false; A.S = o; A.invalidate(); A.save(true); return true; };
  A.nick = (r = rand) => A.NICK_A[Math.floor(r() * A.NICK_A.length)] + A.NICK_B[Math.floor(r() * A.NICK_B.length)] + (r() < .4 ? Math.floor(r() * 99) : '');

  /* ---------- 이벤트 ---------- */
  const L = {}; A.on = (n, f) => (L[n] = L[n] || []).push(f); A.emit = (n, ...a) => (L[n] || []).forEach(f => { try { f(...a); } catch (e) { console.error(e); } });
})(window.A);
