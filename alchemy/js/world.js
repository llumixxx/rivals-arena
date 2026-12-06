/* 탐험 맵: 캔버스에 캐릭터·채집 지점·몬스터·다른 유저 */
(function (A) {
  'use strict';
  const W = 360, H = 440, HORIZON = 92;
  const rand = Math.random;
  const World = A.World = { mi: 0, nodes: [], mons: [], ghosts: [], floats: [], parts: [], task: null, running: false, bg: null };
  const hero = World.hero = { x: 180, y: 300, tx: 180, ty: 300, dir: 1, walk: 0 };
  let canvas, ctx, raf = 0, last = 0;

  World.init = function (cv) {
    canvas = cv; ctx = cv.getContext('2d');
    const r = window.devicePixelRatio || 1, k = Math.min(2, r);
    cv.width = W * k; cv.height = H * k; ctx.setTransform(k, 0, 0, k, 0, 0);
    cv.addEventListener('pointerdown', onTap);
  };
  World.enter = function (mi, side) {
    const S = A.S; S.map = mi; S.maxMap = Math.max(S.maxMap, mi); World.mi = mi; A.save();
    const R = A.rng(mi * 7919 + 13);
    World.bg = drawBG(mi, R);
    World.nodes = [];
    const spots = [];
    const free = (x, y, d) => spots.every(p => Math.hypot(p[0] - x, p[1] - y) > d);
    for (let i = 0; i < 8; i++) { let x, y, k = 0; do { x = 30 + R() * (W - 60); y = HORIZON + 40 + R() * (H - HORIZON - 70); k++; } while (!free(x, y, 52) && k < 60); spots.push([x, y]); World.nodes.push({ x, y, kind: i < 4 ? 'm' : 'g', ready: true, t: 0, seed: R() }); }
    World.mons = []; for (let i = 0; i < 3; i++) World.mons.push(spawnMon());
    World.ghosts = []; for (let i = 0; i < 2; i++) World.ghosts.push(spawnGhost());
    World.task = null; World.floats = []; World.parts = [];
    hero.x = side === 'left' ? 20 : side === 'right' ? W - 20 : W / 2; hero.y = H - 60; hero.tx = hero.x; hero.ty = hero.y;
    A.emit('mapchange', mi);
  };
  function monLevel(mi) { const a = A.MAPS[mi].lv, b = mi < 9 ? A.MAPS[mi + 1].lv : 999; return Math.max(1, Math.floor(a + rand() * (b - a) * .85)); }
  function spawnMon() {
    const mi = World.mi, M = A.MAPS[mi], ti = Math.floor(rand() * 2), lv = monLevel(mi);
    const st = A.monStats(lv);
    return { x: 40 + rand() * (W - 80), y: HORIZON + 50 + rand() * (H - HORIZON - 90), tx: 0, ty: 0, wait: rand() * 3, type: M.mons[ti], lv, st, hp: st.hp, alive: true, walk: rand() * 6, dir: 1 };
  }
  function spawnGhost() {
    const g = { name: A.nick(), gender: rand() < .5 ? 'f' : 'm', x: rand() * W, y: HORIZON + 60 + rand() * (H - HORIZON - 100), tx: 0, ty: 0, wait: 0, walk: 0, dir: 1, say: '', sayT: 0, col: A.GCOL[Math.min(8, Math.floor(rand() * 4) + Math.max(0, A.bestGrade() - 2))], hair: ['#2b2b33', '#6b3a1f', '#e0b04a', '#c0392b', '#8e44ad'][Math.floor(rand() * 5)] };
    g.tx = g.x; g.ty = g.y; return g;
  }
  const SAYS = ['재료 구해요~', 'SS급 떴다!!', '레이드 가실 분?', '이거 무슨 조합이지', '안녕하세요!', '연금술 너무 재밌다', '보스 재료 팝니다', 'ㅋㅋㅋ 또 실패', '결투 신청 받아요', '광석 어디서 캐요?'];

  /* ---------- 입력 ---------- */
  function onTap(e) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    A.audio && A.audio('tap');
    for (const m of World.mons) if (m.alive && Math.hypot(m.x - x, m.y - 8 - y) < 26) { World.task = { type: 'goFight', mon: m }; hero.tx = m.x - 26 * Math.sign(m.x - hero.x || 1); hero.ty = m.y; return; }
    for (const n of World.nodes) if (n.ready && Math.hypot(n.x - x, n.y - 10 - y) < 28) { World.task = { type: 'goGather', node: n }; hero.tx = n.x + (hero.x < n.x ? -22 : 22); hero.ty = n.y + 4; return; }
    if (World.task && World.task.type === 'fight') { A.emit('toast', '전투에서 도망쳤어요'); }
    World.task = null; hero.tx = clampX(x); hero.ty = Math.max(HORIZON + 30, Math.min(H - 14, y));
  }
  const clampX = x => Math.max(12, Math.min(W - 12, x));

  /* ---------- 갱신 ---------- */
  World.start = function () { if (World.running) return; World.running = true; last = performance.now(); raf = requestAnimationFrame(loop); };
  World.stop = function () { World.running = false; cancelAnimationFrame(raf); };
  function loop(now) { if (!World.running) return; const dt = Math.min(.05, (now - last) / 1000); last = now; try { update(dt); draw(now / 1000); } catch (e) { console.error(e); } raf = requestAnimationFrame(loop); }
  World.step = update; // 테스트용
  function update(dt) {
    const S = A.S, st = A.stat();
    // 이동
    const dx = hero.tx - hero.x, dy = hero.ty - hero.y, d = Math.hypot(dx, dy);
    const moving = d > 2 && (!World.task || World.task.type.startsWith('go'));
    if (moving) { const sp = 120 * dt; hero.x += dx / d * Math.min(sp, d); hero.y += dy / d * Math.min(sp, d); hero.walk += dt * 10; if (Math.abs(dx) > 1) hero.dir = Math.sign(dx); }
    const t = World.task;
    if (t && t.type === 'goGather' && d <= 3) { if (!t.node.ready) World.task = null; else World.task = { type: 'gather', node: t.node, t: 0, dur: 1.8 / (1 + st.sk.gather / 100) }; }
    if (t && t.type === 'goFight') { if (!t.mon.alive) World.task = null; else { hero.tx = t.mon.x - 26 * (Math.sign(t.mon.x - hero.x) || 1); hero.ty = t.mon.y; if (Math.hypot(t.mon.x - hero.x, t.mon.y - hero.y) < 34) startFight(t.mon); } }
    if (t && t.type === 'gather') { t.t += dt; hero.dir = Math.sign(t.node.x - hero.x) || 1; if (rand() < dt * 8) spark(t.node.x + (rand() - .5) * 20, t.node.y - 10, '#fff6a8'); if (t.t >= t.dur) finishGather(t.node); }
    if (t && t.type === 'fight') {
      const ev = (tg, kind, dmg) => { const who = tg === t.mf ? t.mon : hero; floatText(who.x, who.y - 40, kind === 'miss' ? '빗나감' : kind === 'freeze' ? '빙결!' : Math.round(dmg), tg === t.mf ? (kind === 'crit' ? '#ffd000' : kind === 'thunder' ? '#9be7ff' : '#fff') : '#ff6b6b', kind === 'crit'); if (tg === t.mf && kind !== 'miss') for (let i = 0; i < 3; i++) spark(t.mon.x, t.mon.y - 14, '#fff'); };
      A.tickFighter(t.pf, dt, t.mf, ev); A.tickFighter(t.mf, dt, t.pf, ev);
      S.hp = Math.max(0, t.pf.hp); t.mon.hp = Math.max(0, t.mf.hp);
      hero.dir = Math.sign(t.mon.x - hero.x) || 1; t.mon.dir = -hero.dir;
      if (t.mf.hp <= 0) winFight(t);
      else if (t.pf.hp <= 0) loseFight(t);
    } else if (S.hp != null && S.hp < st.hp) { S.hp = Math.min(st.hp, S.hp + st.hp * .04 * dt); }
    // 노드 재생
    for (const n of World.nodes) if (!n.ready) { n.t -= dt; if (n.t <= 0) n.ready = true; }
    // 몬스터
    for (let i = 0; i < World.mons.length; i++) {
      const m = World.mons[i];
      if (!m.alive) { m.respawn -= dt; if (m.respawn <= 0) World.mons[i] = spawnMon(); continue; }
      if (World.task && World.task.mon === m && World.task.type === 'fight') continue;
      m.wait -= dt;
      if (m.wait <= 0) { m.tx = Math.max(30, Math.min(W - 30, m.x + (rand() - .5) * 120)); m.ty = Math.max(HORIZON + 40, Math.min(H - 20, m.y + (rand() - .5) * 80)); m.wait = 2 + rand() * 4; }
      const mx = m.tx - m.x, my = m.ty - m.y, md = Math.hypot(mx, my);
      if (md > 2) { m.x += mx / md * 30 * dt; m.y += my / md * 30 * dt; m.walk += dt * 8; m.dir = Math.sign(mx) || 1; }
    }
    // 다른 유저
    for (const g of World.ghosts) {
      g.wait -= dt; g.sayT -= dt;
      if (g.wait <= 0) { const n = World.nodes[Math.floor(rand() * World.nodes.length)]; g.tx = n.x + (rand() - .5) * 50; g.ty = n.y + 10; g.wait = 3 + rand() * 5; if (rand() < .25) { g.say = SAYS[Math.floor(rand() * SAYS.length)]; g.sayT = 3; } }
      const gx = g.tx - g.x, gy = g.ty - g.y, gd = Math.hypot(gx, gy);
      if (gd > 2) { g.x += gx / gd * 70 * dt; g.y += gy / gd * 70 * dt; g.walk += dt * 9; g.dir = Math.sign(gx) || 1; }
    }
    for (let i = World.floats.length - 1; i >= 0; i--) { const f = World.floats[i]; f.t -= dt; f.y -= 28 * dt; if (f.t <= 0) World.floats.splice(i, 1); }
    for (let i = World.parts.length - 1; i >= 0; i--) { const p = World.parts[i]; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; if (p.t <= 0) World.parts.splice(i, 1); }
  }
  function finishGather(n) {
    const S = A.S, M = A.MAPS[World.mi], st = A.stat();
    const pool = M.matIds.filter(id => A.MAT[id].src === n.kind);
    const pick = () => { const ws = pool.map(id => A.MAT[id].rare ? 1.4 : 10); let r = rand() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r < 0) return pool[i]; } return pool[0]; };
    const got = {}; const times = 1 + (rand() < .35 + st.sk.luck / 100 ? 1 : 0);
    for (let i = 0; i < times; i++) { const id = pick(); got[id] = (got[id] || 0) + 1; }
    for (const id in got) { A.addMat(id, got[id]); floatText(n.x, n.y - 30 - Object.keys(got).indexOf(id) * 16, A.MAT[id].name + ' +' + got[id], A.MAT[id].rare ? '#ffe14d' : '#fff'); A.emit('gain', A.MAT[id], got[id]); }
    const e = A.gainExp(2 + M.idx * 2 + (A.needExp(S.lv) * .004));
    n.ready = false; n.t = 18; World.task = null; A.audio && A.audio('gather');
    for (let i = 0; i < 10; i++) spark(n.x, n.y - 10, '#fff6a8');
    A.save();
  }
  function startFight(m) {
    const pf = A.playerFighter(), s = m.st;
    const mf = A.fighter({ name: m.type[0], atk: s.atk, def: s.def, hp: s.hp, curHp: m.hp, spd: s.spd });
    World.task = { type: 'fight', mon: m, pf, mf };
  }
  function winFight(t) {
    const m = t.mon, M = A.MAPS[World.mi], st = A.stat();
    m.alive = false; m.respawn = 6 + rand() * 4; World.task = null;
    const exp = A.gainExp(A.monExp(m.lv)), gold = A.gainGold(A.monGold(m.lv));
    const pool = M.matIds.filter(id => A.MAT[id].src === 'h');
    const n = 1 + (rand() < .4 + st.sk.luck / 100 ? 1 : 0);
    for (let i = 0; i < n; i++) { const id = pool[Math.floor(rand() * pool.length)]; if (A.MAT[id].rare && rand() < .6) continue; A.addMat(id, 1); floatText(m.x, m.y - 46 - i * 16, A.MAT[id].name + ' +1', A.MAT[id].rare ? '#ffe14d' : '#fff'); A.emit('gain', A.MAT[id], 1); }
    if (rand() < .05) { A.S.cons.rune = (A.S.cons.rune || 0) + 1; floatText(m.x, m.y - 80, '마법부여석 +1', '#c69bff'); }
    floatText(m.x, m.y - 20, '+' + exp + ' EXP  +' + gold + 'G', '#8fffb0');
    for (let i = 0; i < 16; i++) spark(m.x, m.y - 10, m.type[2]);
    A.audio && A.audio('win');
    A.emit('kill', m); A.save();
  }
  function loseFight(t) {
    const S = A.S; World.task = null; const lost = Math.floor(S.gold * .03); S.gold -= lost;
    S.hp = A.stat().hp * .3; hero.x = W / 2; hero.y = H - 50; hero.tx = hero.x; hero.ty = hero.y;
    t.mon.hp = t.mon.st.hp;
    A.emit('toast', `쓰러졌어요… 골드 ${A.fmt(lost)} 잃음. 장비를 더 만들어 와요!`); A.save();
  }
  function floatText(x, y, s, c, big) { World.floats.push({ x, y, s: String(s), c, t: 1.1, big }); }
  function spark(x, y, c) { World.parts.push({ x, y, vx: (rand() - .5) * 90, vy: -40 - rand() * 60, t: .6, c }); }
  World.potion = function (kind) {
    const S = A.S, st = A.stat(); if (!(S.cons[kind] > 0)) return false;
    S.cons[kind]--; const heal = st.hp * (kind === 'pot1' ? .35 : .8);
    S.hp = Math.min(st.hp, (S.hp == null ? st.hp : S.hp) + heal);
    if (World.task && World.task.type === 'fight') World.task.pf.hp = Math.min(World.task.pf.maxHp, World.task.pf.hp + heal);
    floatText(hero.x, hero.y - 50, '+' + A.fmt(heal), '#5ff28a'); A.save(); return true;
  };

  /* ---------- 그리기 ---------- */
  function drawBG(mi, R) {
    const M = A.MAPS[mi], c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const x = c.getContext('2d'); x.scale(2, 2);
    let g = x.createLinearGradient(0, 0, 0, HORIZON); g.addColorStop(0, M.sky[0]); g.addColorStop(1, M.sky[1]); x.fillStyle = g; x.fillRect(0, 0, W, HORIZON);
    g = x.createLinearGradient(0, HORIZON, 0, H); g.addColorStop(0, M.ground[0]); g.addColorStop(1, M.ground[1]); x.fillStyle = g; x.fillRect(0, HORIZON, W, H - HORIZON);
    // 지평선 실루엣
    x.fillStyle = A.shade(M.ground[0], -.25); x.beginPath(); x.moveTo(0, HORIZON); for (let i = 0; i <= 12; i++) x.lineTo(i * 30, HORIZON - 8 - R() * 26); x.lineTo(W, HORIZON); x.fill();
    // 바닥 무늬
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},.06)`; const px = R() * W, py = HORIZON + R() * (H - HORIZON); x.beginPath(); x.ellipse(px, py, 4 + R() * 10, 2 + R() * 3, 0, 0, Math.PI * 2); x.fill(); }
    const D = M.deco;
    const tree = (px, py, s, col, snow) => { x.fillStyle = '#6b4a2b'; x.fillRect(px - 3 * s, py - 14 * s, 6 * s, 14 * s); x.fillStyle = col; x.beginPath(); x.moveTo(px, py - 46 * s); x.lineTo(px + 16 * s, py - 12 * s); x.lineTo(px - 16 * s, py - 12 * s); x.fill(); x.beginPath(); x.moveTo(px, py - 56 * s); x.lineTo(px + 12 * s, py - 30 * s); x.lineTo(px - 12 * s, py - 30 * s); x.fill(); if (snow) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px, py - 56 * s); x.lineTo(px + 6 * s, py - 44 * s); x.lineTo(px - 6 * s, py - 44 * s); x.fill(); } };
    const round = (px, py, s, col) => { x.fillStyle = '#6b4a2b'; x.fillRect(px - 3 * s, py - 16 * s, 6 * s, 16 * s); x.fillStyle = col; x.beginPath(); x.arc(px, py - 28 * s, 16 * s, 0, 7); x.arc(px - 10 * s, py - 20 * s, 10 * s, 0, 7); x.arc(px + 10 * s, py - 20 * s, 10 * s, 0, 7); x.fill(); };
    for (let i = 0; i < 14; i++) {
      const px = R() * W, py = HORIZON + 6 + R() * (H - HORIZON - 10), s = .6 + R() * .5;
      if (i > 9 && py > HORIZON + 40 && px > 40 && px < W - 40) continue;
      if (D === 'meadow') { if (i < 4) round(px, py, s, '#4fae4a'); else { x.fillStyle = ['#fff', '#ffd84f', '#ff8fb0'][i % 3]; x.beginPath(); x.arc(px, py, 3, 0, 7); x.fill(); } }
      else if (D === 'forest') { if (i < 9) tree(px, py, s, i % 2 ? '#2f6b3a' : '#3a7d45'); else { x.fillStyle = '#e74c3c'; x.beginPath(); x.arc(px, py - 4, 5, Math.PI, 0); x.fill(); x.fillStyle = '#fff'; x.fillRect(px - 1.5, py - 4, 3, 5); } }
      else if (D === 'mine') { x.fillStyle = '#5c544a'; x.beginPath(); x.ellipse(px, py, 18 * s, 10 * s, 0, 0, 7); x.fill(); if (i < 3) { x.fillStyle = '#ffcc55'; x.beginPath(); x.arc(px, py - 22, 4, 0, 7); x.fill(); x.fillStyle = 'rgba(255,204,85,.25)'; x.beginPath(); x.arc(px, py - 22, 12, 0, 7); x.fill(); } }
      else if (D === 'desert') { if (i < 5) { x.fillStyle = '#4f9a4a'; x.fillRect(px - 4, py - 30 * s, 8, 30 * s); x.fillRect(px + 4, py - 22 * s, 8, 4); x.fillRect(px + 9, py - 30 * s, 4, 10); } else { x.fillStyle = 'rgba(160,110,40,.25)'; x.beginPath(); x.ellipse(px, py, 30 * s, 6 * s, 0, 0, 7); x.fill(); } }
      else if (D === 'swamp') { x.fillStyle = 'rgba(40,80,70,.7)'; x.beginPath(); x.ellipse(px, py, 26 * s, 9 * s, 0, 0, 7); x.fill(); x.fillStyle = '#6fa85a'; x.beginPath(); x.ellipse(px + 6, py - 1, 5, 2.5, 0, 0, 7); x.fill(); }
      else if (D === 'snow') { if (i < 7) tree(px, py, s, '#2f5a4a', true); else { x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(px, py, 20 * s, 7 * s, 0, 0, 7); x.fill(); } }
      else if (D === 'volcano') { x.strokeStyle = '#ff7a1c'; x.lineWidth = 3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 14, py + 6); x.lineTo(px + 26, py + 2); x.stroke(); x.fillStyle = '#2a1714'; x.beginPath(); x.ellipse(px - 10, py - 4, 10 * s, 7 * s, 0, 0, 7); x.fill(); }
      else if (D === 'crystal') { const cc = ['#9be7ff', '#c69bff', '#ff9bd6'][i % 3]; x.fillStyle = cc; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(px + k * 7 - 7, py); x.lineTo(px + k * 7 - 3, py - (16 + k * 5) * s); x.lineTo(px + k * 7 + 1, py); x.fill(); } x.fillStyle = cc + '33'; x.beginPath(); x.arc(px, py - 10, 18 * s, 0, 7); x.fill(); }
      else if (D === 'sky') { if (i < 6) { x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(px, py, 10 * s, 0, 7); x.arc(px + 12 * s, py + 2, 8 * s, 0, 7); x.arc(px - 12 * s, py + 2, 8 * s, 0, 7); x.fill(); } else { x.fillStyle = '#e9e2cf'; x.fillRect(px - 5, py - 30 * s, 10, 30 * s); x.fillRect(px - 8, py - 33 * s, 16, 5); } }
      else if (D === 'abyss') { x.fillStyle = 'rgba(160,80,255,.18)'; x.beginPath(); x.arc(px, py, 18 * s, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(px + 8, py - 30, 1.5, 1.5); }
    }
    if (D === 'abyss' || D === 'crystal') for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,' + (.3 + R() * .6) + ')'; x.fillRect(R() * W, R() * HORIZON, 1.5, 1.5); }
    return c;
  }
  function drawNode(n, tm) {
    const M = A.MAPS[World.mi];
    const hi = A.MAT[M.matIds[n.kind === 'm' ? (M.mats[9][3] === 'm' ? 9 : 3) : 1]].color;
    ctx.save(); ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 2, 18, 6, 0, 0, 7); ctx.fill();
    if (!n.ready) ctx.globalAlpha = .35;
    if (n.kind === 'm') {
      ctx.fillStyle = A.shade(M.ground[0], -.35); ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-14, -18); ctx.lineTo(0, -26); ctx.lineTo(15, -17); ctx.lineTo(18, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = A.shade(M.ground[0], -.15); ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(0, -26); ctx.lineTo(2, -10); ctx.closePath(); ctx.fill();
      if (n.ready) { ctx.fillStyle = hi; [[-6, -12], [6, -16], [9, -6]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(a, b - 4); ctx.lineTo(a + 3, b); ctx.lineTo(a, b + 4); ctx.lineTo(a - 3, b); ctx.fill(); }); }
    } else {
      ctx.fillStyle = '#3f8f45'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(i * 6, -8 - Math.abs(i) * -2, 4, 12, i * .3, 0, 7); ctx.fill(); }
      if (n.ready) { ctx.fillStyle = hi; ctx.beginPath(); ctx.arc(-5, -20, 4, 0, 7); ctx.arc(6, -17, 4, 0, 7); ctx.fill(); }
    }
    if (n.ready && Math.sin(tm * 3 + n.seed * 9) > .7) { ctx.fillStyle = '#fff'; ctx.globalAlpha = .9; ctx.beginPath(); ctx.arc(10, -24, 2, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  function drawMon(m, tm) {
    const [name, shape, col] = m.type, b = Math.sin(m.walk) * 2, dk = A.shade(col, -.4);
    ctx.save(); ctx.translate(m.x, m.y); ctx.scale(m.dir, 1);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, 2, 16, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = col; ctx.strokeStyle = dk; ctx.lineWidth = 2;
    if (shape === 'slime') { ctx.beginPath(); ctx.ellipse(0, -10 + b * .5, 16 - b, 12 + b, 0, Math.PI, 0); ctx.lineTo(16, 0); ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (shape === 'beast') { ctx.beginPath(); ctx.ellipse(0, -12, 16, 9, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(13, -20, 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillRect(-12, -6, 4, 7 + b); ctx.fillRect(8, -6, 4, 7 - b); ctx.beginPath(); ctx.moveTo(10, -27); ctx.lineTo(13, -33); ctx.lineTo(16, -26); ctx.fill(); }
    else if (shape === 'bat') { const f = Math.sin(tm * 12) * 6; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-20, -30 + f); ctx.lineTo(-10, -18); ctx.lineTo(0, -22); ctx.lineTo(20, -30 + f); ctx.lineTo(10, -18); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, -20, 8, 0, 7); ctx.fill(); ctx.stroke(); }
    else if (shape === 'golem') { ctx.fillRect(-13, -30, 26, 26); ctx.strokeRect(-13, -30, 26, 26); ctx.fillRect(-20, -26, 7, 16); ctx.fillRect(13, -26, 7, 16); ctx.fillRect(-10, -4, 7, 4); ctx.fillRect(3, -4, 7, 4); }
    else if (shape === 'bug') { ctx.beginPath(); ctx.ellipse(0, -10, 14, 8, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(14, -12, 6, 0, 7); ctx.fill(); for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 6, -6); ctx.lineTo(i * 8 - 4, 1 + (i ? b : -b)); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-12, -12); ctx.quadraticCurveTo(-22, -30, -8, -30); ctx.stroke(); }
    else if (shape === 'ghost') { ctx.globalAlpha = .85; ctx.beginPath(); ctx.arc(0, -22 + b, 13, Math.PI, 0); ctx.lineTo(13, -4 + b); for (let i = 0; i < 4; i++) ctx.lineTo(13 - (i + .5) * 6.5, (i % 2 ? -4 : 0) + b); ctx.lineTo(-13, -4 + b); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
    else if (shape === 'dragon') { ctx.beginPath(); ctx.moveTo(-10, -18); ctx.lineTo(-24, -36 + b * 2); ctx.lineTo(-2, -22); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -12, 18, 10, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(17, -22, 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-17, -10); ctx.lineTo(-28, -4); ctx.lineTo(-16, -6); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(shape === 'beast' ? 16 : shape === 'dragon' ? 20 : shape === 'bug' ? 16 : 5, shape === 'beast' || shape === 'dragon' ? -22 : shape === 'bat' ? -21 : shape === 'golem' ? -22 : shape === 'bug' ? -13 : shape === 'ghost' ? -24 + b : -12, 2.6, 0, 7); ctx.fill();
    ctx.restore();
    const fight = World.task && World.task.mon === m && World.task.type === 'fight';
    ctx.font = '10px Jua, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,.45)'; const label = 'Lv' + m.lv + ' ' + name; const tw = ctx.measureText(label).width + 8; ctx.fillRect(m.x - tw / 2, m.y - 52, tw, 13);
    ctx.fillStyle = m.lv > A.S.lv + 10 ? '#ff8a8a' : '#fff'; ctx.fillText(label, m.x, m.y - 42);
    if (fight || m.hp < m.st.hp) { ctx.fillStyle = '#300'; ctx.fillRect(m.x - 18, m.y - 37, 36, 4); ctx.fillStyle = '#ff4d4d'; ctx.fillRect(m.x - 18, m.y - 37, 36 * m.hp / m.st.hp, 4); }
  }
  World.drawChar = drawChar;
  function drawChar(c, x, y, look, walk, dir, tm) {
    const b = Math.sin(walk) * 2.2, f = look.gender === 'f';
    c.save(); c.translate(x, y); c.scale(dir, 1);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, 2, 12, 4, 0, 0, 7); c.fill();
    if (look.aura) { c.fillStyle = look.aura; c.globalAlpha = .25 + Math.sin(tm * 4) * .1; c.beginPath(); c.arc(0, -20, 24, 0, 7); c.fill(); c.globalAlpha = 1; }
    if (look.cape) { c.fillStyle = look.cape; c.beginPath(); c.moveTo(-7, -26); c.lineTo(7, -26); c.lineTo(10 - b * .5, -2); c.lineTo(-12 - b, -4); c.closePath(); c.fill(); }
    c.fillStyle = look.boots || '#5a3a26'; c.fillRect(-6, -8 + (b > 0 ? -b : 0), 5, 8); c.fillRect(1, -8 + (b < 0 ? b : 0), 5, 8);
    c.fillStyle = look.body || (f ? '#e7739a' : '#4f7fd6'); c.beginPath(); c.roundRect ? c.roundRect(-8, -26, 16, 19, 4) : c.rect(-8, -26, 16, 19); c.fill();
    if (look.weapon) { c.strokeStyle = look.weapon; c.lineWidth = 3; c.beginPath(); c.moveTo(7, -14); c.lineTo(15, -32); c.stroke(); c.fillStyle = '#ffd9b8'; c.beginPath(); c.arc(7, -14, 3, 0, 7); c.fill(); }
    if (f && !look.helm) { c.fillStyle = look.hair; c.beginPath(); c.ellipse(-3, -30, 10, 11, 0, 0, 7); c.fill(); }
    c.fillStyle = '#ffd9b8'; c.beginPath(); c.arc(0, -36, 10, 0, 7); c.fill();
    if (look.helm) { c.fillStyle = look.helm; c.beginPath(); c.arc(0, -38, 10.5, Math.PI, 0); c.fill(); c.fillRect(-10.5, -39, 21, 3); }
    else { c.fillStyle = look.hair; c.beginPath(); c.arc(0, -39, 10, Math.PI * 1.05, Math.PI * 1.95); c.fill(); c.beginPath(); c.arc(-4, -42, 7, 0, 7); c.fill(); }
    c.fillStyle = '#2b2233'; c.fillRect(3, -37, 2, 3); c.fillRect(-2, -37, 2, 3);
    c.restore();
  }
  function heroLook() {
    const eq = A.equipped(), S = A.S, col = s => eq[s] ? A.GCOL[A.ITEM[eq[s].id].grade] : null;
    const fix = c => c === '#ffffff' ? '#e8e4ff' : c;
    const wg = eq.weapon ? A.ITEM[eq.weapon.id].grade : -1;
    return { gender: S.gender, hair: S.hair, body: col('armor') && fix(col('armor')), cape: col('cape') && fix(col('cape')), helm: col('helm') && fix(col('helm')), boots: col('boots') && fix(col('boots')), weapon: eq.weapon ? fix(A.GCOL[wg]) : null, aura: wg >= 6 ? (wg === 8 ? `hsl(${(performance.now() / 8) % 360},100%,65%)` : A.GCOL[wg]) : null };
  }
  function draw(tm) {
    ctx.clearRect(0, 0, W, H);
    if (World.bg) ctx.drawImage(World.bg, 0, 0, W, H);
    const objs = [];
    World.nodes.forEach(n => objs.push([n.y, () => drawNode(n, tm)]));
    World.mons.forEach(m => m.alive && objs.push([m.y, () => drawMon(m, tm)]));
    World.ghosts.forEach(g => objs.push([g.y, () => { drawChar(ctx, g.x, g.y, { gender: g.gender, hair: g.hair, body: g.col, weapon: g.col }, g.walk, g.dir, tm); tag(g.x, g.y - 50, g.name, '#cfe3ff'); if (g.sayT > 0) bubble(g.x, g.y - 64, g.say); }]));
    objs.push([hero.y, () => { drawChar(ctx, hero.x, hero.y, heroLook(), hero.walk, hero.dir, tm); tag(hero.x, hero.y - 50, A.S.name, '#ffe14d'); }]);
    objs.sort((a, b) => a[0] - b[0]).forEach(o => o[1]());
    // 채집 진행
    const t = World.task;
    if (t && t.type === 'gather') { const p = t.t / t.dur; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(hero.x, hero.y - 64, 9, 0, 7); ctx.stroke(); ctx.strokeStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(hero.x, hero.y - 64, 9, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke(); }
    if (t && (t.type === 'goGather' || t.type === 'goFight')) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(hero.tx, hero.ty, 6 + Math.sin(tm * 6) * 2, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    // 내 체력
    const S = A.S, st = A.stat(), hp = S.hp == null ? st.hp : S.hp;
    if (hp < st.hp) { ctx.fillStyle = '#300'; ctx.fillRect(hero.x - 16, hero.y - 47, 32, 4); ctx.fillStyle = '#5ff28a'; ctx.fillRect(hero.x - 16, hero.y - 47, 32 * hp / st.hp, 4); }
    World.parts.forEach(p => { ctx.globalAlpha = Math.max(0, p.t / .6); ctx.fillStyle = p.c; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }); ctx.globalAlpha = 1;
    World.floats.forEach(f => { ctx.globalAlpha = Math.min(1, f.t * 2); ctx.font = (f.big ? '17px' : '12px') + ' "Black Han Sans", Jua, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(f.s, f.x, f.y); ctx.fillStyle = f.c; ctx.fillText(f.s, f.x, f.y); }); ctx.globalAlpha = 1;
  }
  function tag(x, y, s, c) { ctx.font = '10px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y); }
  function bubble(x, y, s) { ctx.font = '11px Jua, sans-serif'; const w = ctx.measureText(s).width + 12; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 16, w, 18, 8) : ctx.rect(x - w / 2, y - 16, w, 18); ctx.fill(); ctx.fillStyle = '#222'; ctx.textAlign = 'center'; ctx.fillText(s, x, y - 3); }
})(window.A);
