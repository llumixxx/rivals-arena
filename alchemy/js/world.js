/* 탐험 맵 v3: 부드러운 그래픽(논리 360x480), 무기별 공격 동작, 황금 몬스터, 보물상자, S급 반짝임 */
(function (A) {
  'use strict';
  const W = 360, H = 480, rand = Math.random, TOP = 70;
  const World = A.World = { mi: 0, nodes: [], mons: [], fx: [], floats: [], parts: [], task: null, running: false, chest: null, chestT: 25, W, H, shake: 0 };
  const hero = World.hero = { x: 180, y: 400, tx: 180, ty: 400, dir: 1, walk: 0, swing: 0, lunge: 0, aim: 0 };
  let cv, ctx, raf = 0, last = 0, bg = null, decos = [], k = 1, sparkT = 0;

  World.init = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    const c3 = document.getElementById('map3d'); World.is3D = !!(c3 && A.R3 && !window.NO3D && A.R3.init(c3)); if (c3 && !World.is3D) c3.style.display = 'none';
    const fit = () => { const r = cv.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr)); k = cv.width / W; if (World.is3D) A.R3.resize(Math.max(1, r.width), Math.max(1, r.height)); };
    fit(); new ResizeObserver(fit).observe(cv);
    cv.addEventListener('pointerdown', onTap);
  };
  World.enter = function (mi, side) {
    A.S.map = mi; World.mi = mi; A.save(); A.quest('map', mi);
    const R = A.rng(mi * 7919 + 77), M = A.MAPS[mi], B = A.ART.BIOME[M.biome];
    bg = buildBG(R, B, M.biome);
    World.nodes = []; const spots = decos.map(d => [d.x, d.y]);
    const free = (x, y, d) => spots.every(p => Math.hypot(p[0] - x, p[1] - y) > d);
    for (let i = 0; i < 8; i++) { let x, y, n = 0; do { x = 36 + R() * (W - 72); y = TOP + 60 + R() * (H - TOP - 100); n++; } while (!free(x, y, 52) && n < 120); spots.push([x, y]); World.nodes.push({ x: Math.round(x), y: Math.round(y), kind: i < 4 ? 'm' : 'g', ready: true, t: 0 }); }
    World.mons = []; for (let i = 0; i < 3; i++) World.mons.push(spawnMon());
    World.task = null; World.floats = []; World.parts = []; World.fx = []; World.chest = null; World.chestT = 15 + rand() * 20;
    if (World.is3D) { const rc = { volcano: '#5a4440', abyss: '#4a3a66', crystal: '#5a5090', snow: '#9aa6b4', candy: '#c9a27a', factory: '#6a707a', castle: '#6a6878' }[M.biome] || '#8d8780'; A.R3.build(bg, decos, World.nodes, waters, M.biome, dark, rc); }
    hero.x = side === 'left' ? 20 : side === 'right' ? W - 20 : W / 2; hero.y = H - 60; hero.tx = hero.x; hero.ty = hero.y;
    A.emit('mapchange', mi);
  };
  /* ---------- 배경: 노이즈 질감 땅 + 자갈길 + 물 + 풀 (맵 들어갈 때 한 번) ---------- */
  const DARK = { castle: .62, abyss: .66, volcano: .5, crystal: .55, mine: .45 };
  const AMB = {
    meadow: { n: 26, col: '#fff6c0', vy: -4, vx: 8, sz: 1.2, glow: 0, wob: 1 },
    forest: { n: 22, col: '#d6ff7a', vy: -3, vx: 3, sz: 1.6, glow: 1, blink: 1, wob: 1 },
    mine: { n: 30, col: '#e8d8c0', vy: 2, vx: 2, sz: .9, glow: 0, wob: 1 },
    desert: { n: 40, col: '#fff0c8', vy: 2, vx: 46, sz: .9, glow: 0 },
    swamp: { n: 24, col: '#b8ff8a', vy: -3, vx: 2, sz: 1.6, glow: 1, blink: 1, wob: 1 },
    snow: { n: 60, col: '#ffffff', vy: 22, vx: 6, sz: 1.6, glow: 0, wob: 1 },
    volcano: { n: 36, col: '#ff9a3c', vy: -26, vx: 4, sz: 1.4, glow: 1, wob: 1 },
    crystal: { n: 30, col: '#b6e8ff', vy: -5, vx: 0, sz: 1.5, glow: 1, blink: 1, star: 1 },
    sky: { n: 24, col: '#ffffff', vy: -2, vx: 12, sz: 1.3, glow: 0, wob: 1 },
    abyss: { n: 30, col: '#c58aff', vy: -10, vx: 0, sz: 1.7, glow: 1, wob: 1 },
    mushroom: { n: 28, col: '#9affd8', vy: -6, vx: 2, sz: 1.5, glow: 1, blink: 1, wob: 1 },
    beach: { n: 22, col: '#ffffff', vy: -1, vx: 6, sz: 1.1, glow: 1, blink: 1, star: 1 },
    castle: { n: 18, col: '#a8c8ff', vy: -8, vx: 1, sz: 2.2, glow: 1, wob: 1 },
    candy: { n: 30, col: '#ffffff', vy: -4, vx: 2, sz: 1.4, glow: 1, blink: 1, star: 1 },
    factory: { n: 26, col: '#ffcf6a', vy: 30, vx: 10, sz: 1, glow: 1 }
  };
  let waters = [], amb = [], dayFx = null, envBiome = 'meadow', dark = 0, darkCv = null;
  function noise2(R, gw, gh) { const g = new Float32Array((gw + 1) * (gh + 1)); for (let i = 0; i < g.length; i++) g[i] = R(); return (x, y) => { x *= gw; y *= gh; const ix = Math.min(gw - 1, x | 0), iy = Math.min(gh - 1, y | 0), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = g[iy * (gw + 1) + ix], b = g[iy * (gw + 1) + ix + 1], c = g[(iy + 1) * (gw + 1) + ix], d = g[(iy + 1) * (gw + 1) + ix + 1]; return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }; }
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  function buildBG(R, B, biome) {
    envBiome = biome; dark = DARK[biome] || 0; waters = [];
    const TW = W, TH = H, tex = document.createElement('canvas'); tex.width = TW; tex.height = TH;
    const tc = tex.getContext('2d'), img = tc.createImageData(TW, TH), d = img.data;
    const n1 = noise2(R, 5, 7), n2 = noise2(R, 14, 18), n3 = noise2(R, 40, 52), pn = noise2(R, 4, 5);
    const c0 = hex(A.shade(B.g[1], -.42)), c1 = hex(A.shade(B.g[2], .05)), cd = hex(A.shade(B.path, -.12));
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const u = x / TW, v = y / TH, n = n1(u, v) * .5 + n2(u, v) * .32 + n3(u, v) * .18, p = pn(u, v), m = Math.max(0, Math.min(1, (p - .7) * 5)) * .45, sp = (R() - .5) * 14, i = (y * TW + x) * 4;
      for (let k = 0; k < 3; k++) d[i + k] = (c0[k] + (c1[k] - c0[k]) * n) * (1 - m) + cd[k] * m + sp;
      d[i + 3] = 255;
    }
    tc.putImageData(img, 0, 0);
    const c = A.ART.make(W * 2, H * 2, x => {
      x.scale(2, 2); x.imageSmoothingEnabled = true; x.drawImage(tex, 0, 0, W, H);
      // 길: 가장자리 그늘 → 흙 → 자갈
      const pts = []; let px = 40 + R() * (W - 80); for (let y = TOP - 10; y <= H + 20; y += 60) { pts.push([px, y]); px = Math.max(30, Math.min(W - 30, px + (R() - .5) * 140)); }
      const trace = () => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; x.quadraticCurveTo(ax, (ay + by) / 2, (ax + bx) / 2, (ay + by) / 2); } x.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); };
      x.lineCap = 'round'; x.lineJoin = 'round';
      trace(); x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 34; x.stroke();
      trace(); x.strokeStyle = A.shade(B.path, -.22); x.lineWidth = 28; x.stroke();
      trace(); x.strokeStyle = B.path; x.lineWidth = 23; x.stroke();
      trace(); x.strokeStyle = A.shade(B.path, .1); x.lineWidth = 10; x.stroke();
      // 자갈 (길 위 한 점씩 따라가며)
      x.save(); trace(); x.lineWidth = 22; const sampler = []; for (let y = TOP; y < H + 10; y += 3) for (let xx = 0; xx < W; xx += 3) if (R() < .14 && x.isPointInStroke(xx * 2, y * 2)) sampler.push([xx, y]); x.restore();
      sampler.forEach(([sx, sy]) => { const r = 1.4 + R() * 2.4; x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(sx + .6, sy + .8, r, r * .7, 0, 0, 7); x.fill(); x.fillStyle = A.shade(B.path, (R() - .5) * .4); x.beginPath(); x.ellipse(sx, sy, r, r * .7, R(), 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse(sx - r * .3, sy - r * .3, r * .4, r * .25, 0, 0, 7); x.fill(); });
      // 물 웅덩이: 물가 → 깊은 물 → 반사
      if (B.water) for (let i = 0; i < 2; i++) {
        const cx = 50 + R() * (W - 100), cy = TOP + 80 + R() * (H - TOP - 160), rw = 34 + R() * 20, rh = 18 + R() * 8; waters.push({ cx, cy, rw, rh, col: B.water });
        x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(cx, cy + 3, rw + 6, rh + 5, 0, 0, 7); x.fill();
        x.fillStyle = A.shade(B.path, .05); x.beginPath(); x.ellipse(cx, cy, rw + 5, rh + 4, 0, 0, 7); x.fill();
        const W2 = x.createRadialGradient(cx - rw * .3, cy - rh * .4, 2, cx, cy, rw); W2.addColorStop(0, A.shade(B.water, .35)); W2.addColorStop(.55, B.water); W2.addColorStop(1, A.shade(B.water, -.45)); x.fillStyle = W2; x.beginPath(); x.ellipse(cx, cy, rw, rh, 0, 0, 7); x.fill();
        x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, cy + 1, rw - 1, rh - 1, 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
        for (let s = 0; s < 6; s++) { const a = R() * 6.28; x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(cx + Math.cos(a) * (rw + 3), cy + Math.sin(a) * (rh + 2), 3 + R() * 2, 2, 0, 0, 7); x.fill(); x.fillStyle = A.shade('#8d8780', (R() - .5) * .4); x.beginPath(); x.ellipse(cx + Math.cos(a) * (rw + 3), cy + Math.sin(a) * (rh + 2) - 1, 3 + R() * 2, 2, 0, 0, 7); x.fill(); }
      }
      // 풀 덤불 / 잔돌
      for (let i = 0; i < 230; i++) {
        const gx = R() * W, gy = TOP - 20 + R() * (H - TOP + 20); if (waters.some(w => ((gx - w.cx) / (w.rw + 6)) ** 2 + ((gy - w.cy) / (w.rh + 5)) ** 2 < 1)) continue;
        if (B.grass) { const nb = 3 + (R() * 4 | 0), base = A.shade(B.g[0], -.25 + R() * .2); for (let b = 0; b < nb; b++) { const lx = gx + (b - nb / 2) * 1.4, h = 4 + R() * 5, lean = (R() - .5) * 4; const G = x.createLinearGradient(0, gy, 0, gy - h); G.addColorStop(0, A.shade(base, -.35)); G.addColorStop(1, A.shade(base, .35)); x.strokeStyle = G; x.lineWidth = 1.2; x.beginPath(); x.moveTo(lx, gy); x.quadraticCurveTo(lx + lean * .3, gy - h * .6, lx + lean, gy - h); x.stroke(); } if (R() < .05) { x.fillStyle = ['#ffffff', '#ffe14d', '#ff8ab0', '#a8d0ff'][R() * 4 | 0]; for (let p = 0; p < 5; p++) { const a = p * 1.256; x.beginPath(); x.arc(gx + Math.cos(a) * 1.6, gy - 7 + Math.sin(a) * 1.6, 1.1, 0, 7); x.fill(); } x.fillStyle = '#ffcf3a'; x.beginPath(); x.arc(gx, gy - 7, .9, 0, 7); x.fill(); } }
        else if (R() < .6) { const r = .8 + R() * 2.2; x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(gx + .5, gy + .7, r, r * .6, 0, 0, 7); x.fill(); x.fillStyle = A.shade(B.g[0], (R() - .3) * .5); x.beginPath(); x.ellipse(gx, gy, r, r * .65, 0, 0, 7); x.fill(); }
      }
      // 위쪽 숲 그늘(깊이감)
      const T = x.createLinearGradient(0, 0, 0, TOP + 40); T.addColorStop(0, 'rgba(0,0,10,.45)'); T.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = T; x.fillRect(0, 0, W, TOP + 40);
    });
    // 낮 조명: 왼쪽 위 햇빛 + 가장자리 어둡게 (한 번 그려둠)
    dayFx = A.ART.make(W, H, x => {
      if (!dark) { const S = x.createRadialGradient(40, 40, 10, 60, 60, 420); S.addColorStop(0, 'rgba(255,240,190,.28)'); S.addColorStop(.5, 'rgba(255,230,170,.06)'); S.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = S; x.fillRect(0, 0, W, H); }
      const V = x.createRadialGradient(W / 2, H * .55, H * .32, W / 2, H * .55, H * .78); V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(1, `rgba(5,0,15,${dark ? .5 : .38})`); x.fillStyle = V; x.fillRect(0, 0, W, H);
    });
    decos = [];
    for (let i = 0; i < 9; i++) decos.push({ x: 20 + i * 40 + (R() - .5) * 10, y: TOP - 2 + R() * 14, k: B.deco[Math.floor(R() * 2)] });
    for (let i = 0; i < 6; i++) decos.push({ x: 30 + R() * (W - 60), y: TOP + 70 + R() * (H - TOP - 110), k: B.deco[Math.floor(R() * 4)] });
    decos.forEach(d => d.biome = biome);
    const P = AMB[biome] || AMB.meadow; amb = []; for (let i = 0; i < P.n; i++) amb.push({ x: rand() * W, y: rand() * H, ph: rand() * 6.28, sp: .6 + rand() * .8 });
    return c;
  }
  // 빛: 어두운 맵은 어둠을 깔고 빛나는 것들만 구멍을 뚫는다
  function lights(tm) {
    const L = [], look = A.myLook();
    L.push([hero.x, hero.y - 20, 78, 'rgba(255,230,180,.25)']);
    decos.forEach(d => { if (d.k === 'torch') L.push([d.x, d.y - 32, 58 + Math.sin(tm * 9 + d.x) * 4, 'rgba(255,150,40,.45)']); else if (d.k === 'crys') L.push([d.x, d.y - 20, 46, 'rgba(140,200,255,.35)']); else if (d.k === 'grave' || d.k === 'pillar') L.push([d.x, d.y - 20, 26, 'rgba(150,170,255,.12)']); });
    waters.forEach(w => { if (envBiome === 'volcano' || envBiome === 'abyss') L.push([w.cx, w.cy, w.rw * 1.9, envBiome === 'volcano' ? 'rgba(255,110,20,.5)' : 'rgba(170,80,255,.45)']); });
    if (World.chest && !World.chest.open) L.push([World.chest.x, World.chest.y - 16, 40, 'rgba(255,210,80,.4)']);
    World.mons.forEach(m => { if (m.alive && m.golden) L.push([m.x, m.y - 16, 44, 'rgba(255,210,60,.45)']); });
    World.nodes.forEach(n => { if (n.ready && dark) L.push([n.x, n.y - 16, 22, 'rgba(255,240,200,.18)']); });
    World.fx.forEach(f => L.push([f.mx || f.hx || hero.x, (f.my || f.hy || hero.y) , 50 * (f.t / f.T), 'rgba(255,255,255,.35)']));
    if (look.maxg >= 6) L.push([hero.x, hero.y - 16, 52, look.maxg === 8 ? `hsla(${Math.floor(tm * 120) % 360},100%,70%,.4)` : look.maxg === 7 ? 'rgba(255,214,80,.4)' : 'rgba(255,90,120,.32)']);
    return L;
  }
  function drawLighting(tm) {
    const L = lights(tm);
    if (dark) {
      if (!darkCv) darkCv = document.createElement('canvas');
      const dw = Math.round(W * k * .5), dh = Math.round(H * k * .5); if (darkCv.width !== dw || darkCv.height !== dh) { darkCv.width = dw; darkCv.height = dh; }
      const dc = darkCv.getContext('2d'), s = dw / W; dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, dw, dh);
      dc.fillStyle = `rgba(8,4,24,${dark})`; dc.fillRect(0, 0, dw, dh); dc.globalCompositeOperation = 'destination-out'; dc.setTransform(s, 0, 0, s, 0, 0);
      L.forEach(([x, y, r]) => { const G = dc.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, 'rgba(0,0,0,1)'); G.addColorStop(.5, 'rgba(0,0,0,.6)'); G.addColorStop(1, 'rgba(0,0,0,0)'); dc.fillStyle = G; dc.beginPath(); dc.arc(x, y, r, 0, 7); dc.fill(); });
      ctx.drawImage(darkCv, 0, 0, W, H);
    }
    ctx.globalCompositeOperation = 'lighter';
    L.forEach(([x, y, r, col]) => { if (!dark && col.includes('255,230,180')) return; const G = ctx.createRadialGradient(x, y, 0, x, y, r * .8); G.addColorStop(0, col); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.arc(x, y, r * .8, 0, 7); ctx.fill(); });
    // 물 반짝임
    waters.forEach(w => { for (let i = 0; i < 4; i++) { const a = tm * .6 + i * 1.7 + w.cx, ox = Math.sin(a) * w.rw * .5, oy = Math.cos(a * 1.3) * w.rh * .4; ctx.strokeStyle = `rgba(255,255,255,${.18 + .14 * Math.sin(tm * 3 + i)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(w.cx + ox - 6, w.cy + oy); ctx.lineTo(w.cx + ox + 6, w.cy + oy); ctx.stroke(); } });
    // 햇살 줄기 (낮 맵)
    if (!dark) for (let i = 0; i < 3; i++) { const x0 = 30 + i * 110 + Math.sin(tm * .2 + i) * 14, a = .05 + .03 * Math.sin(tm * .5 + i * 2); const G = ctx.createLinearGradient(x0, 0, x0 + 120, H); G.addColorStop(0, `rgba(255,245,200,${a})`); G.addColorStop(1, 'rgba(255,245,200,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 34, 0); ctx.lineTo(x0 + 170, H); ctx.lineTo(x0 + 90, H); ctx.closePath(); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(dayFx, 0, 0, W, H);
  }
  function updAmb(dt, tm) { const P = AMB[envBiome] || AMB.meadow; amb.forEach(p => { p.x += (P.vx * p.sp + (P.wob ? Math.sin(tm * 1.3 + p.ph) * 6 : 0)) * dt; p.y += (P.vy * p.sp + (P.wob ? Math.cos(tm + p.ph) * 3 : 0)) * dt; if (p.y > H + 4) { p.y = -4; p.x = rand() * W; } if (p.y < -4) { p.y = H + 4; p.x = rand() * W; } if (p.x > W + 4) p.x = -4; if (p.x < -4) p.x = W + 4; }); }
  function drawAmb(tm) {
    const P = AMB[envBiome] || AMB.meadow; if (P.glow) ctx.globalCompositeOperation = 'lighter';
    amb.forEach(p => { let a = P.blink ? Math.max(0, Math.sin(tm * 2 * p.sp + p.ph)) : .8; if (!a) return; const r = P.sz * (P.glow ? 1 : 1);
      if (P.glow) { const G = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4); G.addColorStop(0, P.col); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a * .6; ctx.fillStyle = G; ctx.beginPath(); ctx.arc(p.x, p.y, r * 4, 0, 7); ctx.fill(); }
      ctx.globalAlpha = a; if (P.star) A.ART.star(ctx, p.x, p.y, r * 1.8, P.col); else { ctx.fillStyle = P.col; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); } });
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  function spawnMon() {
    const M = A.MAPS[World.mi], ty = M.mons[Math.floor(rand() * 2)], lv = Math.max(1, A.S.lv + Math.floor(rand() * 3) - 2), golden = rand() < .04;
    const st = Object.assign({}, A.monStats(lv)); if (golden) st.hp *= 3;
    return { x: 40 + rand() * (W - 80), y: TOP + 70 + rand() * (H - TOP - 120), tx: 0, ty: 0, wait: rand() * 3, type: ty, lv, st, hp: st.hp, alive: true, walk: 0, dir: 1, golden };
  }

  /* ---------- 입력 ---------- */
  function onTap(e) {
    const r = cv.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    A.audio && A.audio('tap');
    if (World.is3D) { // 3D: 화면에서 가까운 것부터 고르고, 아니면 땅 위 지점으로 이동
      const sx = x, sy = y, near = (ex, ey, h, rad) => { const p = A.R3.toScreen(ex, ey, h), q = A.R3.toScreen(ex + 1, ey, h); return Math.hypot(p[0] - sx, p[1] - sy) < rad * Math.hypot(q[0] - p[0], q[1] - p[1]); };
      if (A.Net && A.Net.state === 'on') for (const p of A.Net.others()) if (p.map === World.mi && p.rx != null && near(p.rx, p.ry, 24, 18)) { A.emit('playerTap', p.sid); return; }
      const ch = World.chest; if (ch && !ch.open && near(ch.x, ch.y, 8, 20)) { World.task = { type: 'goChest' }; hero.tx = ch.x + (hero.x < ch.x ? -22 : 22); hero.ty = ch.y; return; }
      for (const m of World.mons) if (m.alive && near(m.x, m.y, 14, 22)) { World.task = { type: 'goFight', mon: m }; return; }
      for (const n of World.nodes) if (n.ready && near(n.x, n.y, 8, 18)) { World.task = { type: 'goGather', node: n }; hero.tx = n.x + (hero.x < n.x ? -24 : 24); hero.ty = n.y + 2; return; }
      const g = A.R3.pick(sx, sy); if (!g) return; x = g[0]; y = g[1];
      if (World.task && World.task.type === 'fight') A.emit('toast', '전투에서 도망쳤어요');
      World.task = null; hero.tx = Math.max(12, Math.min(W - 12, x)); hero.ty = Math.max(TOP + 20, Math.min(H - 8, y)); return;
    }
    if (A.Net && A.Net.state === 'on') for (const p of A.Net.others()) if (p.map === World.mi && p.rx != null && Math.abs(p.rx - x) < 18 && y > p.ry - 50 && y < p.ry + 4) { A.emit('playerTap', p.sid); return; }
    const ch = World.chest; if (ch && !ch.open && Math.abs(ch.x - x) < 22 && y > ch.y - 34 && y < ch.y + 6) { World.task = { type: 'goChest' }; hero.tx = ch.x + (hero.x < ch.x ? -22 : 22); hero.ty = ch.y; return; }
    for (const m of World.mons) if (m.alive && Math.abs(m.x - x) < 22 && y > m.y - 40 && y < m.y + 6) { World.task = { type: 'goFight', mon: m }; return; }
    for (const n of World.nodes) if (n.ready && Math.abs(n.x - x) < 22 && y > n.y - 34 && y < n.y + 6) { World.task = { type: 'goGather', node: n }; hero.tx = n.x + (hero.x < n.x ? -24 : 24); hero.ty = n.y + 2; return; }
    if (World.task && World.task.type === 'fight') A.emit('toast', '전투에서 도망쳤어요');
    World.task = null; hero.tx = Math.max(12, Math.min(W - 12, x)); hero.ty = Math.max(TOP + 20, Math.min(H - 8, y));
  }

  /* ---------- 갱신 ---------- */
  World.start = function () { if (World.running) return; World.running = true; last = performance.now(); raf = requestAnimationFrame(loop); };
  World.stop = function () { World.running = false; cancelAnimationFrame(raf); };
  function loop(now) { if (!World.running) return; const dt = Math.min(.1, (now - last) / 1000); last = now; try { update(dt); draw(now / 1000); } catch (e) { console.error(e); } raf = requestAnimationFrame(loop); }
  World.step = dt => update(dt);
  function update(dt) {
    const S = A.S, st = A.stat();
    let t = World.task;
    if (t && t.type === 'goFight') { if (!t.mon.alive) World.task = null; else { hero.tx = t.mon.x - 30 * (Math.sign(t.mon.x - hero.x) || 1); hero.ty = t.mon.y; if (Math.hypot(t.mon.x - hero.x, t.mon.y - hero.y) < 36) startFight(t.mon); } }
    const dx = hero.tx - hero.x, dy = hero.ty - hero.y, d = Math.hypot(dx, dy);
    const moving = d > 1.5 && (!World.task || World.task.type.startsWith('go'));
    if (moving) { const sp = 110 * dt; hero.x += dx / d * Math.min(sp, d); hero.y += dy / d * Math.min(sp, d); hero.walk += dt; if (Math.abs(dx) > 1) hero.dir = Math.sign(dx); }
    t = World.task;
    if (t && t.type === 'goGather' && d <= 2) World.task = t.node.ready ? { type: 'gather', node: t.node, t: 0, dur: 1.5 / (1 + st.sk.gather / 100) } : null;
    if (t && t.type === 'goChest' && d <= 2) openChest();
    if (t && t.type === 'gather') { t.t += dt; hero.dir = Math.sign(t.node.x - hero.x) || 1; hero.swing = (Math.sin(t.t * 14) + 1) / 2; if (rand() < dt * 14) spark(t.node.x + (rand() - .5) * 20, t.node.y - 16, '#fff6a8'); if (t.t >= t.dur) finishGather(t.node); }
    if (t && t.type === 'fight') {
      const ev = (a, b, kind, dmg) => {
        const toMon = b === t.mf, who = toMon ? t.mon : hero;
        floatText(who.x + (rand() - .5) * 10, who.y - 46, kind === 'miss' ? '빗나감' : kind === 'freeze' ? '빙결!' : A.fmt(dmg), toMon ? (kind === 'crit' ? '#ffd23f' : kind === 'thunder' ? '#9be7ff' : '#ffffff') : '#ff6b6b', kind === 'crit');
        if (a === t.pf && kind !== 'freeze') weaponFx(t.mon, kind === 'crit');
        if (toMon && kind !== 'miss') t.mon.hitT = .15; else if (!toMon && kind !== 'miss') { hero.hitT = .15; World.fx.push({ type: 'claw', t: .2, T: .2, mx: hero.x, my: hero.y - 26, col: '#ff6b6b' }); }
      };
      A.tickFighter(t.pf, dt, t.mf, ev); A.tickFighter(t.mf, dt, t.pf, ev);
      S.hp = Math.max(0, t.pf.hp); t.mon.hp = Math.max(0, t.mf.hp);
      hero.dir = Math.sign(t.mon.x - hero.x) || 1; t.mon.dir = -hero.dir;
      if (t.mf.hp <= 0) winFight(t); else if (t.pf.hp <= 0) loseFight(t);
    } else if (S.hp != null && S.hp < st.hp) S.hp = Math.min(st.hp, S.hp + st.hp * .04 * dt);
    hero.swing = Math.max(0, hero.swing - dt * 4); hero.lunge = Math.max(0, hero.lunge - dt * 6); if (hero.hitT) hero.hitT = Math.max(0, hero.hitT - dt);
    for (const n of World.nodes) if (!n.ready) { n.t -= dt; if (n.t <= 0) n.ready = true; }
    for (let i = 0; i < World.mons.length; i++) {
      const m = World.mons[i]; if (m.hitT) m.hitT = Math.max(0, m.hitT - dt);
      if (!m.alive) { m.respawn -= dt; if (m.respawn <= 0) World.mons[i] = spawnMon(); continue; }
      if (World.task && World.task.mon === m && World.task.type === 'fight') continue;
      m.wait -= dt; if (m.wait <= 0) { m.tx = Math.max(30, Math.min(W - 30, m.x + (rand() - .5) * 120)); m.ty = Math.max(TOP + 50, Math.min(H - 20, m.y + (rand() - .5) * 80)); m.wait = 2 + rand() * 4; }
      const mx = m.tx - m.x, my = m.ty - m.y, md = Math.hypot(mx, my); if (md > 2) { m.x += mx / md * 26 * dt; m.y += my / md * 26 * dt; m.walk += dt; m.dir = Math.sign(mx) || 1; }
      if (m.golden && rand() < dt * 6) spark(m.x + (rand() - .5) * 30, m.y - 20 - rand() * 20, '#ffe36b');
    }
    if (!World.chest) { World.chestT -= dt; if (World.chestT <= 0) { World.chest = { x: 40 + rand() * (W - 80), y: TOP + 80 + rand() * (H - TOP - 140), life: 35, open: 0 }; A.emit('toast', '어딘가에 보물상자가 나타났어요!'); } }
    else { const c = World.chest; if (c.open) { c.open -= dt; if (c.open <= 0) { World.chest = null; World.chestT = 40 + rand() * 40; } } else { c.life -= dt; if (rand() < dt * 3) spark(c.x + (rand() - .5) * 24, c.y - 20, '#fff6a8'); if (c.life <= 0) { World.chest = null; World.chestT = 30 + rand() * 30; } } }
    const look = A.myLook(); if (look.maxg >= 6) { sparkT -= dt; if (sparkT <= 0) { sparkT = look.maxg >= 8 ? .05 : look.maxg >= 7 ? .09 : .14; World.parts.push({ x: hero.x + (rand() - .5) * 34, y: hero.y - 10 - rand() * 44, vx: 0, vy: -14, t: .9, max: .9, c: look.maxg === 8 ? `hsl(${Math.floor(rand() * 360)},100%,70%)` : look.maxg === 7 ? '#ffe36b' : '#ff9aac', star: true, g: 0 }); } }
    if (A.Net && A.Net.state === 'on') {
      A.Net.pos(World.mi, hero.x, hero.y, hero.dir, moving);
      for (const p of A.Net.others()) { if (p.rx == null || Math.abs(p.rx - p.x) > 120 || Math.abs(p.ry - p.y) > 120) { p.rx = p.x; p.ry = p.y; } const q = Math.min(1, dt * 8), ox = p.rx, oy = p.ry; p.rx += (p.x - p.rx) * q; p.ry += (p.y - p.ry) * q; p.walkT = (p.walkT || 0) + (Math.hypot(p.rx - ox, p.ry - oy) > .1 ? dt : 0); if (p.map === World.mi && p.look && p.look.maxg >= 6 && rand() < dt * 6) World.parts.push({ x: p.rx + (rand() - .5) * 30, y: p.ry - 10 - rand() * 40, vx: 0, vy: -14, t: .8, max: .8, c: p.look.maxg === 8 ? `hsl(${Math.floor(rand() * 360)},100%,70%)` : '#ffe36b', star: true, g: 0 }); }
    }
    for (let i = World.floats.length - 1; i >= 0; i--) { const f = World.floats[i]; f.t -= dt; f.y -= 26 * dt; if (f.t <= 0) World.floats.splice(i, 1); }
    for (let i = World.parts.length - 1; i >= 0; i--) { const p = World.parts[i]; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g == null ? 80 : p.g) * dt; if (p.t <= 0) World.parts.splice(i, 1); }
    for (let i = World.fx.length - 1; i >= 0; i--) { const f = World.fx[i]; f.t -= dt; if (f.t <= 0) World.fx.splice(i, 1); }
    World.shake = Math.max(0, World.shake - dt * 20); updAmb(dt, performance.now() / 1000);
  }

  /* ---------- 무기별 공격 연출 ---------- */
  World.fxTypes = {};
  function weaponFx(mon, crit) {
    const look = A.myLook(), id = look.weapon && look.weapon.id, it = id ? A.ITEM[id] : null, cat = it ? it.cat : 'fist', g = it ? it.grade : 0;
    const col = g === 8 ? `hsl(${Math.floor(performance.now() / 6) % 360},100%,70%)` : g === 7 ? '#ffe36b' : A.ART.MET[g] || '#ffffff';
    const hx = hero.x + hero.dir * 12, hy = hero.y - 26, mx = mon.x, my = mon.y - 20;
    hero.swing = 1; hero.lunge = 1; hero.aim = Math.atan2(my - hy, mx - hx);
    const add = (type, T, extra) => { World.fxTypes[type] = (World.fxTypes[type] || 0) + 1; World.fx.push(Object.assign({ type, t: T, T, col, hx, hy, mx, my, dir: hero.dir, crit }, extra || {})); };
    const burst = (n, c) => { for (let i = 0; i < n; i++) World.parts.push({ x: mx, y: my, vx: (rand() - .5) * 160, vy: (rand() - .5) * 160 - 30, t: .4, max: .4, c: c || col }); };
    A.audio && A.audio(['bow', 'crossbow', 'gun'].includes(cat) ? 'shoot' : ['staff', 'tome'].includes(cat) ? 'magic' : 'hit');
    switch (cat) {
      case 'sword': add('slash', .22); burst(5); break;
      case 'greatsword': add('slash', .3, { big: 1.5 }); add('ring', .35); World.shake = 3; burst(8); break;
      case 'dagger': add('stab', .16); add('stab', .2, { off: 6 }); burst(3); break;
      case 'spear': add('thrust', .22); burst(4); break;
      case 'axe': add('spin', .3); burst(6); break;
      case 'hammer': add('ring', .4, { big: 1.4 }); World.shake = 5; burst(10, '#c9a27a'); break;
      case 'bow': add('arrow', .16); break;
      case 'crossbow': add('arrow', .12, { bolt: 1 }); break;
      case 'staff': add('orb', .24); break;
      case 'tome': add('runes', .45); break;
      case 'scythe': add('crescent', .3); burst(6, '#b77dff'); break;
      case 'whip': add('lash', .22); break;
      case 'gauntlet': add('punch', .18); add('punch', .22, { off: 8 }); World.shake = 2; break;
      case 'gun': add('shot', .12); burst(4, '#ffe36b'); break;
      default: add('punch', .16);
    }
    if (crit) { add('ring', .3, { col: '#ffd23f' }); World.shake = Math.max(World.shake, 3); }
  }
  function drawFx(c, f) {
    const p = 1 - f.t / f.T, a = Math.max(0, 1 - p);
    c.save(); c.globalAlpha = a; c.lineCap = 'round'; c.shadowColor = f.col; c.shadowBlur = 8;
    switch (f.type) {
      case 'slash': { const r = 22 * (f.big || 1), s0 = -2.2 + p * 1.2; c.strokeStyle = '#fff'; c.lineWidth = 6 * (f.big || 1) * a; c.beginPath(); c.arc(f.mx - f.dir * 4, f.my, r, s0, s0 + 2.2); c.stroke(); c.strokeStyle = f.col; c.lineWidth = 3 * a; c.stroke(); break; }
      case 'stab': { const o = f.off || 0, l = 24 * p; c.strokeStyle = f.col; c.lineWidth = 3; c.beginPath(); c.moveTo(f.mx - f.dir * (14 - l * .3), f.my - 4 + o); c.lineTo(f.mx + f.dir * (l - 8), f.my - 4 + o); c.stroke(); break; }
      case 'thrust': { c.strokeStyle = '#fff'; c.lineWidth = 7 * a; c.beginPath(); c.moveTo(f.hx, f.hy); c.lineTo(f.mx + f.dir * 26 * p, f.my); c.stroke(); c.strokeStyle = f.col; c.lineWidth = 3 * a; c.stroke(); break; }
      case 'spin': { c.strokeStyle = f.col; c.lineWidth = 5 * a; c.beginPath(); c.arc(hero.x, hero.y - 22, 28, p * 8, p * 8 + 4.5); c.stroke(); break; }
      case 'ring': { const r = 8 + 34 * p * (f.big || 1); c.strokeStyle = f.col; c.lineWidth = 4 * a; c.beginPath(); c.ellipse(f.mx, f.my + 18, r, r * .35, 0, 0, 7); c.stroke(); break; }
      case 'arrow': { const x = f.hx + (f.mx - f.hx) * p, y = f.hy + (f.my - f.hy) * p, ang = Math.atan2(f.my - f.hy, f.mx - f.hx); c.globalAlpha = 1; c.translate(x, y); c.rotate(ang); c.strokeStyle = f.bolt ? '#cfd6de' : '#8a5a32'; c.lineWidth = f.bolt ? 3 : 2; c.beginPath(); c.moveTo(-14, 0); c.lineTo(6, 0); c.stroke(); c.fillStyle = f.col; c.beginPath(); c.moveTo(10, 0); c.lineTo(4, -4); c.lineTo(4, 4); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-14, 0); c.lineTo(-34, 0); c.stroke(); break; }
      case 'orb': { const x = f.hx + (f.mx - f.hx) * p, y = f.hy + (f.my - f.hy) * p - Math.sin(p * Math.PI) * 14; c.globalAlpha = 1; const G = c.createRadialGradient(x, y, 0, x, y, 10); G.addColorStop(0, '#fff'); G.addColorStop(.4, f.col); G.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = G; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill(); if (rand() < .6) World.parts.push({ x, y, vx: (rand() - .5) * 30, vy: (rand() - .5) * 30, t: .3, max: .3, c: f.col, g: 0 }); break; }
      case 'runes': { c.strokeStyle = f.col; c.lineWidth = 2; c.save(); c.translate(f.mx, f.my + 20); c.scale(1, .4); c.rotate(p * 4); c.beginPath(); c.arc(0, 0, 24, 0, 7); c.stroke(); c.beginPath(); for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3; c.lineTo(Math.cos(q) * 24, Math.sin(q) * 24); } c.closePath(); c.stroke(); c.restore(); if (p > .4) { c.strokeStyle = '#fff'; c.lineWidth = 3; for (const o of [-10, 0, 10]) { c.beginPath(); c.moveTo(f.mx + o, f.my - 50); c.lineTo(f.mx + o * .3, f.my + (p - .4) * 60 - 20); c.stroke(); } } break; }
      case 'crescent': { c.fillStyle = f.col; c.translate(f.mx, f.my); c.rotate(-1 + p * 2.4); c.beginPath(); c.arc(0, 0, 30, -1.2, 1.2); c.arc(-10, 0, 26, 1.1, -1.1, true); c.closePath(); c.fill(); break; }
      case 'lash': { c.strokeStyle = f.col; c.lineWidth = 3 * a + 1; c.beginPath(); c.moveTo(f.hx, f.hy); const q = Math.min(1, p * 1.6), ex = f.hx + (f.mx - f.hx) * q, ey = f.hy + (f.my - f.hy) * q; c.bezierCurveTo((f.hx + ex) / 2, f.hy - 30, (f.hx + ex) / 2, ey + 30, ex, ey); c.stroke(); break; }
      case 'punch': { const r = 6 + 14 * p, o = f.off || 0; c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5, rr = i % 2 ? r * .45 : r; c.lineTo(f.mx + Math.cos(q) * rr, f.my - 6 + o + Math.sin(q) * rr); } c.closePath(); c.fill(); c.strokeStyle = f.col; c.lineWidth = 2; c.stroke(); break; }
      case 'shot': { c.strokeStyle = '#ffe36b'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(f.hx + f.dir * 10, f.hy); c.lineTo(f.mx, f.my); c.stroke(); c.fillStyle = '#fff6a8'; c.beginPath(); c.arc(f.hx + f.dir * 12, f.hy, 7 * a, 0, 7); c.fill(); break; }
      case 'claw': { c.strokeStyle = '#ff6b6b'; c.lineWidth = 3; for (const o of [-6, 0, 6]) { c.beginPath(); c.moveTo(f.mx - 10 + o, f.my - 12 + p * 6); c.lineTo(f.mx + 6 + o, f.my + 10 + p * 6); c.stroke(); } break; }
    }
    c.restore();
  }

  /* ---------- 결과 처리 ---------- */
  function finishGather(n) {
    const M = A.MAPS[World.mi], st = A.stat(), pool = M.matIds.filter(id => A.MAT[id].src === n.kind);
    const pick = () => { const ws = pool.map(id => A.MAT[id].rare ? 1.5 : 10); let r = rand() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r < 0) return pool[i]; } return pool[0]; };
    const got = {}, lucky = rand() < .06, times = lucky ? 4 : 1 + (rand() < .35 + st.sk.luck / 100 ? 1 : 0);
    for (let i = 0; i < times; i++) { const id = pick(); got[id] = (got[id] || 0) + 1; }
    if (lucky) floatText(n.x, n.y - 66, '대박 채집!', '#ffd23f', true);
    Object.keys(got).forEach((id, i) => { A.addMat(id, got[id]); floatText(n.x, n.y - 44 - i * 16, A.MAT[id].name + ' +' + got[id], A.MAT[id].rare ? '#ffd23f' : '#ffffff'); A.emit('gain', A.MAT[id], got[id]); });
    A.gainExp(3 + A.needExp(A.S.lv) * .006); A.quest('gather');
    n.ready = false; n.t = 15; World.task = null; A.audio && A.audio('gather');
    for (let i = 0; i < 14; i++) spark(n.x, n.y - 14, lucky ? '#ffd23f' : '#fff6a8');
    A.save();
  }
  function openChest() {
    const c = World.chest; World.task = null; if (!c || c.open) return;
    c.open = 2.5; const S = A.S, M = A.MAPS[World.mi]; S.chests = (S.chests || 0) + 1; A.quest('chest');
    const lines = [];
    const gold = A.gainGold(50 + S.lv * 20 + Math.floor(rand() * S.lv * 20)); lines.push('+' + A.fmt(gold) + 'G');
    for (let i = 0, n = 2 + Math.floor(rand() * 3); i < n; i++) { const id = M.matIds[Math.floor(rand() * 10)]; A.addMat(id, 1); lines.push(A.MAT[id].name); A.emit('gain', A.MAT[id], 1); }
    if (rand() < .35) { S.cons.pot2 = (S.cons.pot2 || 0) + 1; lines.push('큰 물약'); }
    if (rand() < .3) { S.cons.rune = (S.cons.rune || 0) + 1; lines.push('마법부여석'); }
    if (rand() < .08) { const pool = A.FACES.filter(f => !S.faces.includes(f.id)); if (pool.length) { const f = pool[Math.floor(rand() * pool.length)]; S.faces.push(f.id); lines.push('표정 「' + f.name + '」!'); } }
    lines.forEach((s, i) => floatText(c.x, c.y - 44 - i * 15, s, i === 0 ? '#ffd23f' : '#ffffff'));
    for (let i = 0; i < 24; i++) spark(c.x, c.y - 16, i % 2 ? '#ffd23f' : '#ffffff');
    A.audio && A.audio('great'); A.emit('chest', lines); A.save();
  }
  World.openChest = openChest;
  function startFight(m) { const s = m.st; World.task = { type: 'fight', mon: m, pf: A.playerFighter(), mf: A.fighter({ name: m.type[0], atk: s.atk, def: s.def, hp: s.hp, curHp: m.hp, spd: s.spd }) }; }
  World.startFight = startFight;
  function winFight(t) {
    const m = t.mon, M = A.MAPS[World.mi], st = A.stat(), mul = m.golden ? 3 : 1;
    m.alive = false; m.respawn = 5 + rand() * 4; World.task = null;
    const exp = A.gainExp(A.monExp(m.lv) * mul), gold = A.gainGold(A.monGold(m.lv) * (m.golden ? 8 : 1));
    const pool = M.matIds.filter(id => A.MAT[id].src === 'h'), n = (m.golden ? 3 : 1) + (rand() < .4 + st.sk.luck / 100 ? 1 : 0);
    for (let i = 0; i < n; i++) { const id = m.golden ? M.matIds[7 + Math.floor(rand() * 3)] : pool[Math.floor(rand() * pool.length)]; if (!m.golden && A.MAT[id].rare && rand() < .55) continue; A.addMat(id, 1); floatText(m.x, m.y - 58 - i * 15, A.MAT[id].name + ' +1', A.MAT[id].rare ? '#ffd23f' : '#ffffff'); A.emit('gain', A.MAT[id], 1); }
    if (rand() < (m.golden ? .6 : .05)) { A.S.cons.rune = (A.S.cons.rune || 0) + 1; floatText(m.x, m.y - 100, '마법부여석 +1', '#c69bff'); }
    if (m.golden) { A.S.goldKills = (A.S.goldKills || 0) + 1; A.emit('toast', '황금 ' + m.type[0] + ' 처치! 보상 대박!'); }
    floatText(m.x, m.y - 30, '+' + A.fmt(exp) + ' EXP  +' + A.fmt(gold) + 'G', '#8fffb0');
    for (let i = 0; i < 20; i++) spark(m.x, m.y - 14, m.golden ? '#ffd23f' : m.type[2]);
    A.quest('kill'); A.audio && A.audio('win'); A.save();
  }
  function loseFight(t) {
    const S = A.S, lost = Math.floor(S.gold * .03); World.task = null; S.gold -= lost; S.hp = A.stat().hp * .3;
    hero.x = W / 2; hero.y = H - 50; hero.tx = hero.x; hero.ty = hero.y; t.mon.hp = t.mon.st.hp;
    A.emit('toast', `쓰러졌어요… 골드 ${A.fmt(lost)} 잃음`); A.save();
  }
  function floatText(x, y, s, c, big) { World.floats.push({ x, y, s: String(s), c, t: 1.2, big }); }
  function spark(x, y, c) { World.parts.push({ x, y, vx: (rand() - .5) * 90, vy: -40 - rand() * 60, t: .7, max: .7, c }); }
  World.potion = function (kind) {
    const S = A.S, st = A.stat(); if (!(S.cons[kind] > 0)) return false;
    S.cons[kind]--; const heal = st.hp * (kind === 'pot1' ? .35 : .8);
    S.hp = Math.min(st.hp, (S.hp == null ? st.hp : S.hp) + heal);
    if (World.task && World.task.type === 'fight') World.task.pf.hp = Math.min(World.task.pf.maxHp, World.task.pf.hp + heal);
    floatText(hero.x, hero.y - 60, '+' + A.fmt(heal), '#5ff28a'); A.save(); return true;
  };

  /* ---------- 그리기 ---------- */
  function drawChar(look, x, y, dir, frame, swing, aim, hit, lunge) {
    const ART = A.ART, noW = Object.assign({}, look, { weapon: null }), c = ART.charCanvas(noW, frame, false);
    x += dir * lunge * 6 + (hit ? (rand() - .5) * 3 : 0);
    ctx.save(); ctx.translate(x, y); if (dir < 0) ctx.scale(-1, 1);
    ctx.drawImage(c, -21, -54, 42, 56);
    if (look.weapon && look.weapon.id && A.ITEM[look.weapon.id]) {
      const it = A.ITEM[look.weapon.id], ranged = ['bow', 'crossbow', 'gun', 'staff', 'tome'].includes(it.cat);
      ctx.save(); ctx.translate(10.5, -20);
      let ang = -.4; if (swing > 0) ang = ranged ? (dir < 0 ? Math.PI - aim : aim) * .6 - .2 : -1.9 + (1 - swing) * 2.6;
      ctx.rotate(ang); ctx.drawImage(ART.itemCanvas(look.weapon.id, 128), -12, -26, 33, 33); ctx.restore();
    }
    ctx.restore();
  }
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function label(s, x, y, col, size = 10, bgc = 'rgba(20,12,24,.55)') { ctx.font = `${size}px 'Gowun Dodum', sans-serif`; ctx.textAlign = 'center'; const w = ctx.measureText(s).width + 8; ctx.fillStyle = bgc; rrect(x - w / 2, y - size, w, size + 4, 4); ctx.fill(); ctx.fillStyle = col; ctx.fillText(s, x, y); }
  const TCOL = g => g === 8 ? `hsl(${Math.floor(performance.now() / 8) % 360},100%,75%)` : g >= 0 ? (g === 1 ? '#ffffff' : A.ART.MET[g]) : '#9fe8ff';
  A.titleColor = TCOL;
  function bar(x, y, p, c) { ctx.fillStyle = '#2a0a0a'; rrect(x - 16, y, 32, 4, 2); ctx.fill(); ctx.fillStyle = c; rrect(x - 16, y, Math.max(.1, 32 * Math.max(0, Math.min(1, p))), 4, 2); ctx.fill(); }
  function shadow(x, y, r) { const G = ctx.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, 'rgba(0,0,0,.38)'); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.save(); ctx.translate(x, y); ctx.scale(1, .32); ctx.translate(-x, -y); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); }
  // 3D 모드: 논리 좌표의 한 점을 기준으로 2D 덧그림(글자·효과)을 화면에 맞춰 붙이는 변환
  function anchor(x, y) { const P0 = A.R3.toScreen(x, y, 0), Px = A.R3.toScreen(x + 1, y, 0), Ph = A.R3.toScreen(x, y, 1); ctx.setTransform(k * (Px[0] - P0[0]), k * (Px[1] - P0[1]), -k * (Ph[0] - P0[0]), -k * (Ph[1] - P0[1]), k * P0[0], k * P0[1]); ctx.translate(-x, -y); }
  function groundAnchor(x, y) { const P0 = A.R3.toScreen(x, y, 0), Px = A.R3.toScreen(x + 1, y, 0), Pz = A.R3.toScreen(x, y + 1, 0); ctx.setTransform(k * (Px[0] - P0[0]), k * (Px[1] - P0[1]), k * (Pz[0] - P0[0]), k * (Pz[1] - P0[1]), k * P0[0], k * P0[1]); ctx.translate(-x, -y); }
  function at(x, y, h) { const p = A.R3.toScreen(x, y, h); ctx.setTransform(k, 0, 0, k, k * p[0], k * p[1]); }
  let lastTm = 0;
  function draw3D(tm) {
    const dt = Math.min(.05, Math.max(0, tm - lastTm)); lastTm = tm;
    const look = A.myLook(), t = World.task, moving = Math.hypot(hero.tx - hero.x, hero.ty - hero.y) > 1.5 && (!t || t.type.startsWith('go'));
    const fightMon = t && t.type === 'fight' ? t.mon : null;
    const heroFace = fightMon ? Math.atan2(fightMon.x - hero.x, fightMon.y - hero.y) : moving ? Math.atan2(hero.tx - hero.x, hero.ty - hero.y) : null;
    const others = A.Net && A.Net.state === 'on' ? A.Net.others().filter(p => p.map === World.mi && p.rx != null) : [];
    World.mons.forEach(m => { m.moving = m.alive && !(fightMon === m) && Math.hypot(m.tx - m.x, m.ty - m.y) > 2 && m.wait > 0; m.face = fightMon === m ? Math.atan2(hero.x - m.x, hero.y - m.y) - Math.PI / 2 : null; });
    A.R3.render(tm, dt, { hero: { look, x: hero.x, y: hero.y, dir: hero.dir, moving, swing: hero.swing, lunge: hero.lunge, hit: hero.hitT, face: heroFace }, others: others.map(p => ({ sid: p.sid, look: p.look || { g: 'm' }, x: p.rx, y: p.ry, dir: p.dir || 1, moving: !!p.mv })), mons: World.mons, chest: World.chest, nodes: World.nodes, shake: World.shake });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    // 공격 효과·불꽃 (영웅 기준)
    anchor(hero.x, hero.y);
    ctx.globalCompositeOperation = 'lighter'; World.fx.forEach(f => drawFx(ctx, f)); ctx.globalCompositeOperation = 'source-over';
    World.parts.forEach(p => { if (p.ax == null) { p.ax = p.x; p.ay = p.y + 24; } anchor(p.ax, p.ay); ctx.globalAlpha = Math.max(0, p.t / (p.max || .7)); ctx.fillStyle = p.c; if (p.star) A.ART.star(ctx, p.x, p.y, 3.4, p.c); else { ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 7); ctx.fill(); } }); ctx.globalAlpha = 1;
    // 이동 목표 표시 (땅 위 원)
    if (t && t.type.startsWith('go')) { groundAnchor(hero.tx, hero.ty); ctx.strokeStyle = 'rgba(255,230,160,.85)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(hero.tx, hero.ty, 10 + Math.sin(tm * 6) * 2, 10 + Math.sin(tm * 6) * 2, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    // 이름·칭호·체력
    const mh = m => ({ bat: 34, ghost: 34, skeleton: 46, robot: 40, golem: 38, tree: 50, dragon: 34, omega: 34 })[m.type[1]] || 26;
    World.mons.forEach(m => { if (!m.alive) return; at(m.x, m.y, mh(m) * (m.golden ? 1.2 : 1.05) + 4); label((m.golden ? '황금 ' : '') + 'Lv' + m.lv + ' ' + m.type[0], 0, 0, m.golden ? '#ffd23f' : m.lv > A.S.lv + 3 ? '#ff9a9a' : '#ffffff', 9); const f = fightMon === m; if (f || m.hp < m.st.hp) bar(0, -16, m.hp / m.st.hp, '#ff4d4d'); });
    others.forEach(p => { at(p.rx, p.ry, 66); label(p.name, 0, 0, '#9fe8ff', 10); if (p.title) label(p.title, 0, -13, TCOL(p.tg), 8, 'rgba(20,12,24,.4)'); if (p.say && performance.now() - p.sayT < 4000) bubble3(p.say, 0, p.title ? -28 : -15); });
    at(hero.x, hero.y, 66); label(A.S.name, 0, 0, '#ffe14d', 10); label(A.titleOf(), 0, -13, TCOL(A.titleGrade()), 8, 'rgba(20,12,24,.4)');
    const st = A.stat(), hp = A.S.hp == null ? st.hp : A.S.hp; if (hp < st.hp) bar(0, 5, hp / st.hp, '#5ff28a');
    if (t && t.type === 'gather') { ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -36, 8, 0, 7); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, -36, 8, -Math.PI / 2, -Math.PI / 2 + t.t / t.dur * Math.PI * 2); ctx.stroke(); }
    World.floats.forEach(f => { if (f.ax == null) { f.ax = f.x; f.ay = f.y + 50; f.y0 = f.y; } at(f.ax, f.ay, 36); ctx.translate(-f.x, -f.y0); ctx.globalAlpha = Math.min(1, f.t * 2); ctx.font = `${f.big ? 17 : 12}px 'Gowun Dodum', sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(20,10,20,.85)'; ctx.strokeText(f.s, f.x, f.y); ctx.fillStyle = f.c; ctx.fillText(f.s, f.x, f.y); }); ctx.globalAlpha = 1;
    function bubble3(s, x, y) { ctx.font = "10px 'Gowun Dodum', sans-serif"; const w = ctx.measureText(s).width + 12; ctx.fillStyle = '#fffbe9'; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.2; rrect(x - w / 2, y - 12, w, 17, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3a2a1a'; ctx.textAlign = 'center'; ctx.fillText(s, x, y); }
  }
  World.toClient = function (x, y, h = 0) { const r = cv.getBoundingClientRect(); const p = World.is3D ? A.R3.toScreen(x, y, h) : [x, y - h]; return [r.left + p[0] / W * r.width, r.top + p[1] / H * r.height]; };
  function draw(tm) {
    if (World.is3D) return draw3D(tm);
    const ART = A.ART, M = A.MAPS[World.mi];
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = true;
    if (World.shake) ctx.translate((rand() - .5) * World.shake, (rand() - .5) * World.shake);
    ctx.drawImage(bg, 0, 0, W, H);
    const objs = [];
    decos.forEach(d => objs.push([d.y, () => { shadow(d.x, d.y, 16); ctx.drawImage(ART.decoCanvas(d.k, d.biome), d.x - 24, d.y - 58, 48, 60); }]));
    const rockCol = { volcano: '#5a4440', abyss: '#4a3a66', crystal: '#5a5090', snow: '#9aa6b4', candy: '#c9a27a', factory: '#6a707a', castle: '#6a6878' }[M.biome] || '#8d8780';
    const ore = A.MAT[M.matIds.find(id => A.MAT[id].src === 'm' && A.MAT[id].rare) || M.matIds[3]].color, berry = A.MAT[M.matIds.find(id => A.MAT[id].src === 'g') || M.matIds[1]].color;
    World.nodes.forEach(n => objs.push([n.y, () => ctx.drawImage(ART.nodeCanvas(n.kind, rockCol, n.kind === 'm' ? ore : berry, n.ready), n.x - 24, n.y - 42, 48, 48)]));
    if (World.chest) { const ch = World.chest; objs.push([ch.y, () => { const b = ch.open ? 0 : Math.abs(Math.sin(tm * 3)) * 3; ctx.drawImage(ART.chestCanvas(!!ch.open), ch.x - 24, ch.y - 42 - b, 48, 48); }]); }
    World.mons.forEach(m => m.alive && objs.push([m.y, () => { const c = ART.monCanvas(m.type[1], m.type[2], Math.floor(tm * 3 + m.x) % 2, m.golden); ctx.save(); ctx.translate(m.x + (m.hitT ? (rand() - .5) * 4 : 0), m.y); if (m.dir < 0 && ['beast', 'bug', 'dragon'].includes(m.type[1])) ctx.scale(-1, 1); const sz = m.golden ? 52 : 46; ctx.restore(); shadow(m.x, m.y + 2, sz * .36); ctx.save(); ctx.translate(m.x + (m.hitT ? (rand() - .5) * 4 : 0), m.y); if (m.dir < 0 && ['beast', 'bug', 'dragon'].includes(m.type[1])) ctx.scale(-1, 1); if (m.hitT) ctx.filter = 'brightness(2.2)'; ctx.drawImage(c, -sz / 2, -sz + 4, sz, sz); ctx.filter = 'none'; ctx.restore(); }]));
    const others = A.Net && A.Net.state === 'on' ? A.Net.others().filter(p => p.map === World.mi && p.rx != null) : [];
    others.forEach(p => objs.push([p.ry, () => drawChar(p.look || { g: 'm' }, p.rx, p.ry, p.dir || 1, p.mv ? 1 + Math.floor((p.walkT || 0) * 7) % 2 : 0, 0, 0, false, 0)]));
    const look = A.myLook(), t = World.task, moving = Math.hypot(hero.tx - hero.x, hero.ty - hero.y) > 1.5 && (!t || t.type.startsWith('go'));
    objs.push([hero.y, () => {
      if (look.maxg >= 6) { const G = ctx.createRadialGradient(hero.x, hero.y - 2, 2, hero.x, hero.y - 2, 26); G.addColorStop(0, look.maxg === 8 ? `hsla(${Math.floor(tm * 120) % 360},100%,70%,.55)` : look.maxg === 7 ? 'rgba(255,214,80,.5)' : 'rgba(255,90,120,.4)'); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.ellipse(hero.x, hero.y - 2, 26, 9, 0, 0, 7); ctx.fill(); }
      drawChar(look, hero.x, hero.y, hero.dir, moving ? 1 + Math.floor(hero.walk * 7) % 2 : 0, hero.swing, hero.aim, hero.hitT, hero.lunge);
    }]);
    objs.sort((a, b) => a[0] - b[0]).forEach(o => o[1]());
    ctx.globalCompositeOperation = 'lighter'; World.fx.forEach(f => drawFx(ctx, f)); ctx.globalCompositeOperation = 'source-over'; World.fx.forEach(f => { ctx.globalAlpha = .55; drawFx(ctx, f); }); ctx.globalAlpha = 1;
    World.parts.forEach(p => { ctx.globalAlpha = Math.max(0, p.t / (p.max || .7)); ctx.fillStyle = p.c; if (p.star) ART.star(ctx, p.x, p.y, 3.4, p.c); else { ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 7); ctx.fill(); } }); ctx.globalAlpha = 1;
    drawLighting(tm); drawAmb(tm);
    World.mons.forEach(m => { if (!m.alive) return; label((m.golden ? '황금 ' : '') + 'Lv' + m.lv + ' ' + m.type[0], m.x, m.y - 46, m.golden ? '#ffd23f' : m.lv > A.S.lv + 3 ? '#ff9a9a' : '#ffffff', 9); const f = t && t.mon === m && t.type === 'fight'; if (f || m.hp < m.st.hp) bar(m.x, m.y - 58, m.hp / m.st.hp, '#ff4d4d'); });
    others.forEach(p => { label(p.name, p.rx, p.ry - 58, '#9fe8ff', 10); if (p.title) label(p.title, p.rx, p.ry - 72, TCOL(p.tg), 8, 'rgba(20,12,24,.4)'); if (p.say && performance.now() - p.sayT < 4000) bubble(p.say, p.rx, p.ry - (p.title ? 88 : 74)); });
    label(A.S.name, hero.x, hero.y - 58, '#ffe14d', 10); label(A.titleOf(), hero.x, hero.y - 72, TCOL(A.titleGrade()), 8, 'rgba(20,12,24,.4)');
    const st = A.stat(), hp = A.S.hp == null ? st.hp : A.S.hp; if (hp < st.hp) bar(hero.x, hero.y - 88, hp / st.hp, '#5ff28a');
    if (t && t.type === 'gather') { ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(hero.x, hero.y - 96, 8, 0, 7); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(hero.x, hero.y - 96, 8, -Math.PI / 2, -Math.PI / 2 + t.t / t.dur * Math.PI * 2); ctx.stroke(); }
    if (t && t.type.startsWith('go')) { ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(hero.tx, hero.ty, 10 + Math.sin(tm * 6) * 2, 4, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    World.floats.forEach(f => { ctx.globalAlpha = Math.min(1, f.t * 2); ctx.font = `${f.big ? 17 : 12}px 'Gowun Dodum', sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(20,10,20,.85)'; ctx.strokeText(f.s, f.x, f.y); ctx.fillStyle = f.c; ctx.fillText(f.s, f.x, f.y); }); ctx.globalAlpha = 1;
    function bubble(s, x, y) { ctx.font = "10px 'Gowun Dodum', sans-serif"; const w = ctx.measureText(s).width + 12; ctx.fillStyle = '#fffbe9'; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.2; rrect(x - w / 2, y - 12, w, 17, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3a2a1a'; ctx.textAlign = 'center'; ctx.fillText(s, x, y); }
  }
})(window.A);
