/* 탐험 맵 v2: 도트 타일 맵(192x256 픽셀을 확대) + 글자용 고해상도 캔버스 */
(function (A) {
  'use strict';
  const W = 192, H = 256, T = 16, rand = Math.random;
  const World = A.World = { mi: 0, nodes: [], mons: [], floats: [], parts: [], task: null, running: false };
  const hero = World.hero = { x: 96, y: 200, tx: 96, ty: 200, dir: 1, walk: 0 };
  let cv, ctx, ov, octx, raf = 0, last = 0, bg = null, decos = [], scale = 2;
  World.W = W; World.H = H;

  World.init = function (pixelCanvas, overlay) {
    cv = pixelCanvas; ctx = cv.getContext('2d'); cv.width = W; cv.height = H; ctx.imageSmoothingEnabled = false;
    ov = overlay; octx = ov.getContext('2d');
    const fit = () => { const r = ov.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1); ov.width = Math.round(r.width * dpr); ov.height = Math.round(r.height * dpr); scale = ov.width / W; };
    fit(); new ResizeObserver(fit).observe(ov);
    ov.addEventListener('pointerdown', onTap);
  };
  World.enter = function (mi, side) {
    A.S.map = mi; World.mi = mi; A.save();
    const R = A.rng(mi * 7919 + 77), B = A.PX.BIOME[A.MAPS[mi].biome];
    bg = buildBG(mi, R, B);
    // 채집 지점
    World.nodes = []; const spots = [];
    const free = (x, y, d) => spots.every(p => Math.hypot(p[0] - x, p[1] - y) > d);
    for (let i = 0; i < 8; i++) { let x, y, k = 0; do { x = 20 + R() * (W - 40); y = 60 + R() * (H - 90); k++; } while (!free(x, y, 34) && k < 80); spots.push([x, y]); World.nodes.push({ x: Math.round(x), y: Math.round(y), kind: i < 4 ? 'm' : 'g', ready: true, t: 0 }); }
    decos.forEach(d => spots.push([d.x, d.y]));
    World.mons = []; for (let i = 0; i < 3; i++) World.mons.push(spawnMon());
    World.task = null; World.floats = []; World.parts = [];
    hero.x = side === 'left' ? 10 : side === 'right' ? W - 10 : W / 2; hero.y = H - 34; hero.tx = hero.x; hero.ty = hero.y;
    A.emit('mapchange', mi);
  };
  function buildBG(mi, R, B) {
    const c = A.PX.make(W, H, x => {
      x.imageSmoothingEnabled = false;
      for (let ty = 0; ty < H / T; ty++) for (let tx = 0; tx < W / T; tx++) {
        const base = B.g[Math.floor(R() * 3)]; x.fillStyle = base; x.fillRect(tx * T, ty * T, T, T);
        for (let k = 0; k < 6; k++) { x.fillStyle = B.g[(k + tx + ty) % 3]; x.fillRect(tx * T + Math.floor(R() * 15), ty * T + Math.floor(R() * 15), 1 + (R() < .3 ? 1 : 0), 1); }
      }
      // 길
      let px = Math.floor(R() * 10) + 1;
      for (let ty = 2; ty < H / T; ty++) { x.fillStyle = B.path; x.fillRect(px * T + 3, ty * T, 10, T); if (R() < .35) { const nx = Math.max(1, Math.min(10, px + (R() < .5 ? -1 : 1))); x.fillRect(Math.min(px, nx) * T + 3, ty * T + 3, Math.abs(nx - px) * T + 10, 10); px = nx; } }
      x.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 40; i++) x.fillRect(Math.floor(R() * W), Math.floor(R() * H), 1, 1);
      // 물·용암 웅덩이
      if (B.water) for (let i = 0; i < 2; i++) { const cx = 20 + R() * (W - 40), cy = 60 + R() * (H - 100); x.fillStyle = B.water; for (let yy = -10; yy <= 10; yy++) { const w = Math.round(Math.sqrt(100 - yy * yy) * 1.8); x.fillRect(Math.round(cx - w), Math.round(cy + yy), w * 2, 1); } x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(Math.round(cx - 8), Math.round(cy - 4), 6, 1); }
    });
    // 장식: 위쪽 테두리 + 흩어진 것
    decos = [];
    for (let i = 0; i < 12; i++) decos.push({ x: i * 16 + 8, y: 30 + Math.floor(R() * 8), k: B.deco[Math.floor(R() * 2)] });
    for (let i = 0; i < 7; i++) decos.push({ x: Math.round(16 + R() * (W - 32)), y: Math.round(70 + R() * (H - 100)), k: B.deco[Math.floor(R() * 4)] });
    return c;
  }
  function spawnMon() {
    const M = A.MAPS[World.mi], ty = M.mons[Math.floor(rand() * 2)], lv = Math.max(1, A.S.lv + Math.floor(rand() * 3) - 2), st = A.monStats(lv);
    return { x: 24 + rand() * (W - 48), y: 70 + rand() * (H - 110), tx: 0, ty: 0, wait: rand() * 3, type: ty, lv, st, hp: st.hp, alive: true, walk: 0, dir: 1 };
  }

  /* ---------- 입력 ---------- */
  function onTap(e) {
    const r = ov.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    A.audio && A.audio('tap');
    // 다른 유저
    if (A.Net && A.Net.state === 'on') for (const p of A.Net.others()) if (p.map === World.mi && Math.abs(p.rx - x) < 9 && y > p.ry - 26 && y < p.ry + 2) { A.emit('playerTap', p.sid); return; }
    for (const m of World.mons) if (m.alive && Math.abs(m.x - x) < 11 && y > m.y - 18 && y < m.y + 3) { World.task = { type: 'goFight', mon: m }; return; }
    for (const n of World.nodes) if (n.ready && Math.abs(n.x - x) < 11 && y > n.y - 16 && y < n.y + 3) { World.task = { type: 'goGather', node: n }; hero.tx = n.x + (hero.x < n.x ? -12 : 12); hero.ty = n.y + 1; return; }
    if (World.task && World.task.type === 'fight') A.emit('toast', '전투에서 도망쳤어요');
    World.task = null; hero.tx = Math.max(6, Math.min(W - 6, x)); hero.ty = Math.max(46, Math.min(H - 4, y));
  }

  /* ---------- 갱신 ---------- */
  World.start = function () { if (World.running) return; World.running = true; last = performance.now(); raf = requestAnimationFrame(loop); };
  World.stop = function () { World.running = false; cancelAnimationFrame(raf); };
  function loop(now) { if (!World.running) return; const dt = Math.min(.05, (now - last) / 1000); last = now; try { update(dt); draw(now / 1000); } catch (e) { console.error(e); } raf = requestAnimationFrame(loop); }
  World.step = dt => update(dt);
  function update(dt) {
    const S = A.S, st = A.stat(), t = World.task;
    if (t && t.type === 'goFight') { if (!t.mon.alive) World.task = null; else { hero.tx = t.mon.x - 14 * (Math.sign(t.mon.x - hero.x) || 1); hero.ty = t.mon.y; if (Math.hypot(t.mon.x - hero.x, t.mon.y - hero.y) < 17) startFight(t.mon); } }
    const dx = hero.tx - hero.x, dy = hero.ty - hero.y, d = Math.hypot(dx, dy);
    const moving = d > 1 && (!World.task || World.task.type.startsWith('go'));
    if (moving) { const sp = 55 * dt; hero.x += dx / d * Math.min(sp, d); hero.y += dy / d * Math.min(sp, d); hero.walk += dt; if (Math.abs(dx) > .5) hero.dir = Math.sign(dx); }
    const tk = World.task;
    if (tk && tk.type === 'goGather' && d <= 1.5) World.task = tk.node.ready ? { type: 'gather', node: tk.node, t: 0, dur: 1.6 / (1 + st.sk.gather / 100) } : null;
    if (tk && tk.type === 'gather') { tk.t += dt; hero.dir = Math.sign(tk.node.x - hero.x) || 1; if (rand() < dt * 10) spark(tk.node.x + (rand() - .5) * 10, tk.node.y - 8, '#fff6a8'); if (tk.t >= tk.dur) finishGather(tk.node); }
    if (tk && tk.type === 'fight') {
      const ev = (a, b, kind, dmg) => { const who = b === tk.mf ? tk.mon : hero; floatText(who.x, who.y - 22, kind === 'miss' ? '빗나감' : kind === 'freeze' ? '빙결!' : Math.round(dmg), b === tk.mf ? (kind === 'crit' ? '#ffd23f' : kind === 'thunder' ? '#9be7ff' : '#ffffff') : '#ff6b6b', kind === 'crit'); if (b === tk.mf && kind !== 'miss') { for (let i = 0; i < 3; i++) spark(tk.mon.x, tk.mon.y - 8, '#ffffff'); tk.mon.hitT = .12; } else if (kind !== 'miss') hero.hitT = .12; };
      A.tickFighter(tk.pf, dt, tk.mf, ev); A.tickFighter(tk.mf, dt, tk.pf, ev);
      S.hp = Math.max(0, tk.pf.hp); tk.mon.hp = Math.max(0, tk.mf.hp);
      hero.dir = Math.sign(tk.mon.x - hero.x) || 1; tk.mon.dir = -hero.dir;
      if (tk.mf.hp <= 0) winFight(tk); else if (tk.pf.hp <= 0) loseFight(tk);
    } else if (S.hp != null && S.hp < st.hp) S.hp = Math.min(st.hp, S.hp + st.hp * .04 * dt);
    for (const n of World.nodes) if (!n.ready) { n.t -= dt; if (n.t <= 0) n.ready = true; }
    for (let i = 0; i < World.mons.length; i++) {
      const m = World.mons[i]; if (m.hitT) m.hitT = Math.max(0, m.hitT - dt);
      if (!m.alive) { m.respawn -= dt; if (m.respawn <= 0) World.mons[i] = spawnMon(); continue; }
      if (World.task && World.task.mon === m && World.task.type === 'fight') continue;
      m.wait -= dt; if (m.wait <= 0) { m.tx = Math.max(16, Math.min(W - 16, m.x + (rand() - .5) * 60)); m.ty = Math.max(60, Math.min(H - 10, m.y + (rand() - .5) * 40)); m.wait = 2 + rand() * 4; }
      const mx = m.tx - m.x, my = m.ty - m.y, md = Math.hypot(mx, my); if (md > 1) { m.x += mx / md * 14 * dt; m.y += my / md * 14 * dt; m.walk += dt; m.dir = Math.sign(mx) || 1; }
    }
    if (hero.hitT) hero.hitT = Math.max(0, hero.hitT - dt);
    // 온라인 위치
    if (A.Net && A.Net.state === 'on') {
      A.Net.pos(World.mi, hero.x, hero.y, hero.dir, moving);
      for (const p of A.Net.others()) { if (p.rx == null || Math.abs(p.rx - p.x) > 60 || Math.abs(p.ry - p.y) > 60) { p.rx = p.x; p.ry = p.y; } const k = Math.min(1, dt * 8); const ox = p.rx, oy = p.ry; p.rx += (p.x - p.rx) * k; p.ry += (p.y - p.ry) * k; p.walkT = (p.walkT || 0) + (Math.hypot(p.rx - ox, p.ry - oy) > .05 ? dt : 0); }
    }
    for (let i = World.floats.length - 1; i >= 0; i--) { const f = World.floats[i]; f.t -= dt; f.y -= 14 * dt; if (f.t <= 0) World.floats.splice(i, 1); }
    for (let i = World.parts.length - 1; i >= 0; i--) { const p = World.parts[i]; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; if (p.t <= 0) World.parts.splice(i, 1); }
  }
  function finishGather(n) {
    const M = A.MAPS[World.mi], st = A.stat(), pool = M.matIds.filter(id => A.MAT[id].src === n.kind);
    const pick = () => { const ws = pool.map(id => A.MAT[id].rare ? 1.5 : 10); let r = rand() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r < 0) return pool[i]; } return pool[0]; };
    const got = {}, times = 1 + (rand() < .35 + st.sk.luck / 100 ? 1 : 0);
    for (let i = 0; i < times; i++) { const id = pick(); got[id] = (got[id] || 0) + 1; }
    Object.keys(got).forEach((id, i) => { A.addMat(id, got[id]); floatText(n.x, n.y - 18 - i * 9, A.MAT[id].name + ' +' + got[id], A.MAT[id].rare ? '#ffd23f' : '#ffffff'); A.emit('gain', A.MAT[id], got[id]); });
    A.gainExp(3 + A.needExp(A.S.lv) * .006);
    n.ready = false; n.t = 15; World.task = null; A.audio && A.audio('gather');
    for (let i = 0; i < 10; i++) spark(n.x, n.y - 6, '#fff6a8');
    A.save();
  }
  function startFight(m) { const s = m.st; World.task = { type: 'fight', mon: m, pf: A.playerFighter(), mf: A.fighter({ name: m.type[0], atk: s.atk, def: s.def, hp: s.hp, curHp: m.hp, spd: s.spd }) }; }
  function winFight(t) {
    const m = t.mon, M = A.MAPS[World.mi], st = A.stat();
    m.alive = false; m.respawn = 5 + rand() * 4; World.task = null;
    const exp = A.gainExp(A.monExp(m.lv)), gold = A.gainGold(A.monGold(m.lv));
    const pool = M.matIds.filter(id => A.MAT[id].src === 'h'), n = 1 + (rand() < .4 + st.sk.luck / 100 ? 1 : 0);
    for (let i = 0; i < n; i++) { const id = pool[Math.floor(rand() * pool.length)]; if (A.MAT[id].rare && rand() < .55) continue; A.addMat(id, 1); floatText(m.x, m.y - 30 - i * 9, A.MAT[id].name + ' +1', A.MAT[id].rare ? '#ffd23f' : '#ffffff'); A.emit('gain', A.MAT[id], 1); }
    if (rand() < .05) { A.S.cons.rune = (A.S.cons.rune || 0) + 1; floatText(m.x, m.y - 48, '마법부여석 +1', '#c69bff'); }
    floatText(m.x, m.y - 14, '+' + exp + ' EXP +' + gold + 'G', '#8fffb0');
    for (let i = 0; i < 14; i++) spark(m.x, m.y - 6, m.type[2]);
    A.audio && A.audio('win'); A.save();
  }
  function loseFight(t) {
    const S = A.S, lost = Math.floor(S.gold * .03); World.task = null; S.gold -= lost; S.hp = A.stat().hp * .3;
    hero.x = W / 2; hero.y = H - 30; hero.tx = hero.x; hero.ty = hero.y; t.mon.hp = t.mon.st.hp;
    A.emit('toast', `쓰러졌어요… 골드 ${A.fmt(lost)} 잃음`); A.save();
  }
  function floatText(x, y, s, c, big) { World.floats.push({ x, y, s: String(s), c, t: 1.1, big }); }
  function spark(x, y, c) { World.parts.push({ x, y, vx: (rand() - .5) * 50, vy: -25 - rand() * 35, t: .6, c }); }
  World.potion = function (kind) {
    const S = A.S, st = A.stat(); if (!(S.cons[kind] > 0)) return false;
    S.cons[kind]--; const heal = st.hp * (kind === 'pot1' ? .35 : .8);
    S.hp = Math.min(st.hp, (S.hp == null ? st.hp : S.hp) + heal);
    if (World.task && World.task.type === 'fight') World.task.pf.hp = Math.min(World.task.pf.maxHp, World.task.pf.hp + heal);
    floatText(hero.x, hero.y - 30, '+' + A.fmt(heal), '#5ff28a'); A.save(); return true;
  };

  /* ---------- 그리기 ---------- */
  function draw(tm) {
    const PX = A.PX, M = A.MAPS[World.mi], B = PX.BIOME[M.biome];
    ctx.drawImage(bg, 0, 0);
    const objs = [];
    decos.forEach(d => objs.push([d.y, () => ctx.drawImage(PX.decoCanvas(d.k), Math.round(d.x - 8), Math.round(d.y - 18))]));
    const rockCol = { volcano: '#5a4440', abyss: '#4a3a66', crystal: '#5a5090', snow: '#9aa6b4' }[M.biome] || '#8d8780', ore = A.MAT[M.matIds[3]].color, berry = A.MAT[M.matIds[1]].color;
    World.nodes.forEach(n => objs.push([n.y, () => { ctx.globalAlpha = n.ready ? 1 : .35; ctx.drawImage(PX.nodeCanvas(n.kind, rockCol, n.kind === 'm' ? ore : berry, n.ready), n.x - 8, n.y - 16); ctx.globalAlpha = 1; }]));
    World.mons.forEach(m => m.alive && objs.push([m.y, () => { const c = PX.monCanvas(m.type[1], m.type[2], Math.floor(tm * 3) % 2); drawSprite(c, m.x, m.y - 17, m.dir < 0, m.hitT); }]));
    const others = A.Net && A.Net.state === 'on' ? A.Net.others().filter(p => p.map === World.mi && p.rx != null) : [];
    others.forEach(p => objs.push([p.ry, () => drawSprite(PX.charCanvas(p.look || { g: 'm' }, p.mv ? 1 + Math.floor((p.walkT || 0) * 7) % 2 : 0), p.rx, p.ry - 24, p.dir < 0)]));
    const look = A.myLook(), moving = Math.hypot(hero.tx - hero.x, hero.ty - hero.y) > 1 && (!World.task || World.task.type.startsWith('go'));
    objs.push([hero.y, () => { const wg = look.weapon ? look.weapon.grade : -1; if (wg >= 6) { ctx.fillStyle = wg === 8 ? `hsla(${(tm * 120) % 360},100%,65%,.35)` : wg === 7 ? 'rgba(255,210,63,.3)' : 'rgba(255,77,109,.25)'; ctx.beginPath(); ctx.ellipse(hero.x, hero.y - 1, 10 + Math.sin(tm * 5), 4, 0, 0, 7); ctx.fill(); } drawSprite(PX.charCanvas(look, moving ? 1 + Math.floor(hero.walk * 7) % 2 : 0), hero.x, hero.y - 24, hero.dir < 0, hero.hitT); }]);
    objs.sort((a, b) => a[0] - b[0]).forEach(o => o[1]());
    World.parts.forEach(p => { ctx.globalAlpha = Math.max(0, p.t / .6); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }); ctx.globalAlpha = 1;
    // 글자 층
    const o = octx, k = scale; o.clearRect(0, 0, ov.width, ov.height);
    const fs = Math.max(10, Math.round(5.5 * k));
    o.font = `${fs}px Galmuri11, sans-serif`; o.textAlign = 'center'; o.lineJoin = 'round';
    const label = (s, x, y, c, bgc) => { const w = o.measureText(s).width + fs * .6; o.fillStyle = bgc || 'rgba(20,12,24,.55)'; o.fillRect(x * k - w / 2, y * k - fs, w, fs * 1.25); o.fillStyle = c; o.fillText(s, x * k, y * k); };
    World.mons.forEach(m => { if (!m.alive) return; label('Lv' + m.lv + ' ' + m.type[0], m.x, m.y - 20, m.lv > A.S.lv + 5 ? '#ff9a9a' : '#ffffff'); const f = World.task && World.task.mon === m && World.task.type === 'fight'; if (f || m.hp < m.st.hp) bar(m.x, m.y - 26, m.hp / m.st.hp, '#ff4d4d'); });
    others.forEach(p => { label(p.name, p.rx, p.ry - 26, '#9fe8ff'); if (p.say && performance.now() - p.sayT < 4000) bubble(p.say, p.rx, p.ry - 34); });
    label(A.S.name, hero.x, hero.y - 26, '#ffe14d');
    const st = A.stat(), hp = A.S.hp == null ? st.hp : A.S.hp; if (hp < st.hp) bar(hero.x, hero.y - 32, hp / st.hp, '#5ff28a');
    const tk = World.task;
    if (tk && tk.type === 'gather') { o.strokeStyle = 'rgba(0,0,0,.5)'; o.lineWidth = k * 1.6; o.beginPath(); o.arc(hero.x * k, (hero.y - 38) * k, 4 * k, 0, 7); o.stroke(); o.strokeStyle = '#ffd23f'; o.beginPath(); o.arc(hero.x * k, (hero.y - 38) * k, 4 * k, -Math.PI / 2, -Math.PI / 2 + tk.t / tk.dur * Math.PI * 2); o.stroke(); }
    World.floats.forEach(f => { o.globalAlpha = Math.min(1, f.t * 2); o.font = `${f.big ? fs * 1.5 : fs}px Galmuri11, sans-serif`; o.lineWidth = fs * .3; o.strokeStyle = 'rgba(20,10,20,.85)'; o.strokeText(f.s, f.x * k, f.y * k); o.fillStyle = f.c; o.fillText(f.s, f.x * k, f.y * k); }); o.globalAlpha = 1;
    function bar(x, y, p, c) { o.fillStyle = '#2a0a0a'; o.fillRect((x - 9) * k, y * k, 18 * k, 2 * k); o.fillStyle = c; o.fillRect((x - 9) * k, y * k, 18 * k * Math.max(0, p), 2 * k); }
    function bubble(s, x, y) { const w = o.measureText(s).width + fs; o.fillStyle = '#fffbe9'; o.strokeStyle = '#3a2a1a'; o.lineWidth = 2; o.fillRect(x * k - w / 2, y * k - fs * 1.2, w, fs * 1.5); o.strokeRect(x * k - w / 2, y * k - fs * 1.2, w, fs * 1.5); o.fillStyle = '#3a2a1a'; o.fillText(s, x * k, y * k); }
  }
  function drawSprite(c, x, y, flip, hit) {
    x = Math.round(x - c.width / 2 + (hit ? (Math.random() < .5 ? -1 : 1) : 0)); y = Math.round(y);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 3, y + c.height - 2, c.width - 6, 2);
    if (flip) { ctx.save(); ctx.translate(x + c.width, y); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0); ctx.restore(); } else ctx.drawImage(c, x, y);
  }
})(window.A);
