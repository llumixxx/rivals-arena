/* 그래픽 v3: 고해상도 손그림 스타일 (캔버스 도형 + 그라데이션 + 외곽선). 전부 직접 그린 그림. */
(function (A) {
  'use strict';
  const ART = A.ART = A.PX = {};
  const OUT = '#2a1a24';
  function shade(hex, k) { if (hex[0] !== '#') return hex; const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f(n >> 8 & 255) << 8) + f(n & 255)).toString(16).slice(1); }
  A.shade = shade;
  ART.make = function (w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x); return c; };
  const cache = {}, ucache = {};
  ART.cached = (k, fn) => cache[k] || (cache[k] = fn());
  ART.url = (k, fn) => ucache[k] || (ucache[k] = fn().toDataURL());

  /* ---------- 공용 도구 ---------- */
  const MET = ['#9a9ea6', '#dfe4ec', '#6fd07c', '#5ab0ff', '#b07cff', '#ff9a3c', '#ff4a6a', '#ffc93c', '#ffffff'];
  const GEM = ['#ff3d6e', '#35d0ff', '#5cff8a', '#ffd23f', '#c46bff', '#ff8a2a', '#ffffff', '#2affd0'];
  ART.MET = MET;
  function grad(c, g, x0, y0, x1, y1) {
    const G = c.createLinearGradient(x0, y0, x1, y1);
    if (g === 8) { ['#ff5f6d', '#ffc371', '#7cf29b', '#6ab8ff', '#d08bff'].forEach((col, i) => G.addColorStop(i / 4, col)); return G; }
    if (g === 7) { G.addColorStop(0, '#fff6b0'); G.addColorStop(.5, '#ffc93c'); G.addColorStop(1, '#b87800'); return G; }
    const m = MET[g]; G.addColorStop(0, shade(m, .55)); G.addColorStop(.45, m); G.addColorStop(1, shade(m, -.38)); return G;
  }
  ART.grad = grad;
  function colGrad(c, col, x0, y0, x1, y1) { const G = c.createLinearGradient(x0, y0, x1, y1); G.addColorStop(0, shade(col, .4)); G.addColorStop(.5, col); G.addColorStop(1, shade(col, -.35)); return G; }
  const fillStroke = (c, fill, lw = 1.6) => { c.fillStyle = fill; c.fill(); c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(); };
  function gem(c, x, y, r, col) { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); const G = c.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r * 1.2); G.addColorStop(0, '#ffffff'); G.addColorStop(.35, col); G.addColorStop(1, shade(col, -.45)); fillStroke(c, G, 1); }
  function star(c, x, y, r, col) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .35 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fillStyle = col; c.fill(); }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  ART.rr = rr; ART.star = star;
  const hilt = g => g >= 7 ? '#f2c94c' : g >= 5 ? '#d9a441' : g >= 3 ? '#8a8fa0' : '#7a5232';
  const wood = '#8a5a32';

  /* ---------- 무기·장비 (22종류 × 9등급 × 변형) ---------- */
  // 세로로 그리고(위=끝) 대각선으로 돌린다. s = 모양 변형(0~2), k = 보석 색 변형
  const W = {
    sword(c, g, s, k) {
      const bw = [5.5, 6.5, 8][s];
      c.beginPath(); c.moveTo(0, -28);
      if (s === 1) { c.quadraticCurveTo(bw * .9, -14, bw / 2, 7); c.lineTo(-bw / 2, 7); c.quadraticCurveTo(-bw * .2, -14, 0, -28); }
      else if (s === 2) { c.lineTo(bw / 2, -22); for (let y = -18; y < 6; y += 6) { c.lineTo(bw / 2 + 2, y); c.lineTo(bw / 2, y + 3); } c.lineTo(bw / 2, 7); c.lineTo(-bw / 2, 7); c.lineTo(-bw / 2, -22); }
      else { c.lineTo(bw / 2, -22); c.lineTo(bw / 2, 7); c.lineTo(-bw / 2, 7); c.lineTo(-bw / 2, -22); }
      c.closePath(); fillStroke(c, grad(c, g, -bw / 2, 0, bw / 2, 0));
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -24); c.lineTo(0, 5); c.stroke();
      guard(c, g, s, k, 11); grip(c, g, k);
    },
    greatsword(c, g, s, k) {
      const bw = [9, 10.5, 12][s];
      c.beginPath(); c.moveTo(0, -30); c.lineTo(bw / 2, -22); if (s === 2) { c.lineTo(bw / 2 + 3, -10); c.lineTo(bw / 2, -6); } c.lineTo(bw / 2, 6); c.lineTo(-bw / 2, 6); if (s === 2) { c.lineTo(-bw / 2, -6); c.lineTo(-bw / 2 - 3, -10); } c.lineTo(-bw / 2, -22); c.closePath(); fillStroke(c, grad(c, g, -bw / 2, 0, bw / 2, 0), 1.8);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -26); c.lineTo(0, 3); c.stroke();
      if (s === 1) { c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = -18; y < 2; y += 6) { c.beginPath(); c.arc(0, y, 1.3, 0, 7); c.fill(); } }
      guard(c, g, s, k, 15); grip(c, g, k, 13);
    },
    dagger(c, g, s, k) {
      const bw = [5, 6, 5][s]; c.beginPath(); c.moveTo(s === 2 ? 3 : 0, -16); if (s === 2) c.quadraticCurveTo(6, -6, bw / 2, 6); else c.lineTo(bw / 2, 6); c.lineTo(-bw / 2, 6); c.lineTo(-bw / 2, -8); c.closePath(); fillStroke(c, grad(c, g, -bw / 2, 0, bw / 2, 0));
      guard(c, g, s, k, 8); grip(c, g, k, 10);
    },
    spear(c, g, s, k) {
      shaft(c, -12, 28, 3); c.beginPath();
      if (s === 1) { for (const dx of [-6, 0, 6]) { c.moveTo(dx, -12); c.lineTo(dx, dx ? -24 : -29); } c.strokeStyle = OUT; c.lineWidth = 4; c.stroke(); c.strokeStyle = grad(c, g, -6, 0, 6, 0); c.lineWidth = 2.2; c.stroke(); c.beginPath(); c.moveTo(-7, -12); c.lineTo(7, -12); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke(); }
      else { c.moveTo(0, -30); c.quadraticCurveTo(7, -20, 0, -11); c.quadraticCurveTo(-7, -20, 0, -30); fillStroke(c, grad(c, g, -6, 0, 6, 0)); if (s === 2) { c.beginPath(); c.moveTo(1, -14); c.quadraticCurveTo(12, -16, 11, -6); c.quadraticCurveTo(6, -9, 1, -9); fillStroke(c, grad(c, g, 0, -14, 11, -6)); } }
      c.fillStyle = GEM[k]; c.beginPath(); c.moveTo(-2, -10); c.quadraticCurveTo(-8, -4, -4, 2); c.lineTo(-1, -9); c.fill(); if (g >= 2) gem(c, 0, -10, 2.4, GEM[k]);
    },
    axe(c, g, s, k) {
      shaft(c, -24, 28, 3.4);
      const head = (dir) => { c.beginPath(); c.moveTo(dir * 2, -24); if (s === 2) { c.lineTo(dir * 15, -28); c.lineTo(dir * 12, -18); c.lineTo(dir * 17, -12); c.lineTo(dir * 2, -10); } else { c.quadraticCurveTo(dir * 18, -30, dir * 17, -16); c.quadraticCurveTo(dir * 16, -8, dir * 2, -11); } c.closePath(); fillStroke(c, grad(c, g, dir * 2, -24, dir * 16, -12)); };
      head(1); if (s === 1) head(-1); c.fillStyle = hilt(g); rr(c, -3, -26, 6, 17, 2); fillStroke(c, hilt(g), 1.2); if (g >= 2) gem(c, 0, -17, 2.6, GEM[k]);
    },
    hammer(c, g, s, k) {
      shaft(c, -16, 28, 3.4);
      if (s === 1) { c.beginPath(); c.arc(0, -20, 9, 0, 7); fillStroke(c, grad(c, g, -9, -29, 9, -11)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(a) * 8, -20 + Math.sin(a) * 8); c.lineTo(Math.cos(a) * 13, -20 + Math.sin(a) * 13); c.strokeStyle = OUT; c.lineWidth = 2.6; c.stroke(); } }
      else { rr(c, -13, -28, 26, 14, 3); fillStroke(c, grad(c, g, 0, -28, 0, -14)); if (s === 2) { c.beginPath(); c.moveTo(13, -24); c.lineTo(20, -21); c.lineTo(13, -18); fillStroke(c, grad(c, g, 13, -24, 20, -18)); } c.fillStyle = hilt(g); c.fillRect(-2, -28, 4, 14); }
      if (g >= 2) gem(c, 0, -21, 3, GEM[k]);
    },
    bow(c, g, s, k) {
      c.rotate(Math.PI / 4);
      c.beginPath(); if (s === 1) { c.moveTo(-6, -28); c.quadraticCurveTo(-2, -24, 2, -20); c.quadraticCurveTo(14, 0, 2, 20); c.quadraticCurveTo(-2, 24, -6, 28); } else c.moveTo(-6, -28), c.quadraticCurveTo(s === 2 ? 22 : 16, 0, -6, 28);
      c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); c.strokeStyle = grad(c, g, -6, -28, 6, 28); c.lineWidth = 3.6; c.stroke();
      c.beginPath(); c.moveTo(-6, -28); c.lineTo(-6, 28); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1; c.stroke();
      c.beginPath(); c.moveTo(-16, 0); c.lineTo(16, 0); c.strokeStyle = '#7a5232'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(20, 0); c.lineTo(14, -3); c.lineTo(14, 3); c.closePath(); fillStroke(c, '#d8dde6', 1);
      c.fillStyle = GEM[k]; c.beginPath(); c.moveTo(-16, 0); c.lineTo(-20, -3); c.lineTo(-19, 0); c.lineTo(-20, 3); c.closePath(); c.fill(); if (g >= 2) gem(c, 6, 0, 2.6, GEM[k]);
    },
    crossbow(c, g, s, k) {
      rr(c, -3, -18, 6, 44, 2); fillStroke(c, colGrad(c, wood, -3, 0, 3, 0));
      c.beginPath(); c.moveTo(-20, -8); c.quadraticCurveTo(0, s === 1 ? -26 : -22, 20, -8); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); c.strokeStyle = grad(c, g, -20, 0, 20, 0); c.lineWidth = 3.4; c.stroke();
      c.beginPath(); c.moveTo(-20, -8); c.lineTo(0, -2); c.lineTo(20, -8); c.strokeStyle = '#fff'; c.lineWidth = .9; c.stroke(); rr(c, -1.2, -26, 2.4, 14, 1); fillStroke(c, '#d8dde6', .8);
      if (g >= 2) gem(c, 0, 4, 3, GEM[k]);
    },
    staff(c, g, s, k) {
      shaft(c, -16, 28, 3.2, s === 2 ? '#5a4a7a' : wood);
      if (s === 1) { c.beginPath(); c.arc(0, -22, 10, Math.PI * .2, Math.PI * 1.8); c.arc(3, -22, 7.5, Math.PI * 1.75, Math.PI * .25, true); c.closePath(); fillStroke(c, grad(c, g, -10, -30, 10, -12)); gem(c, 6, -22, 3.4, GEM[k]); }
      else if (s === 2) { for (const [dx, h] of [[-5, 10], [0, 15], [5, 10]]) { c.beginPath(); c.moveTo(dx - 3, -14); c.lineTo(dx, -14 - h); c.lineTo(dx + 3, -14); c.closePath(); fillStroke(c, colGrad(c, GEM[k], dx - 3, 0, dx + 3, 0), 1.2); } }
      else { c.beginPath(); c.moveTo(-7, -14); c.quadraticCurveTo(-9, -26, 0, -31); c.quadraticCurveTo(9, -26, 7, -14); c.strokeStyle = OUT; c.lineWidth = 4; c.stroke(); c.strokeStyle = grad(c, g, -8, 0, 8, 0); c.lineWidth = 2.2; c.stroke(); const G = c.createRadialGradient(-2, -24, 0, 0, -22, 7); G.addColorStop(0, '#fff'); G.addColorStop(.4, GEM[k]); G.addColorStop(1, shade(GEM[k], -.4)); c.beginPath(); c.arc(0, -22, 6, 0, 7); fillStroke(c, G, 1.2); }
    },
    tome(c, g, s, k) {
      c.rotate(Math.PI / 4); rr(c, -16, -20, 32, 40, 3); fillStroke(c, grad(c, g, -16, -20, 16, 20), 1.8);
      c.fillStyle = '#f4ead2'; c.fillRect(13, -18, 3, 36); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(-16, -20, 5, 40);
      c.strokeStyle = hilt(Math.max(g, 3)); c.lineWidth = 1.6; rr(c, -11, -15, 22, 30, 2); c.stroke();
      if (s === 0) gem(c, 0, 0, 6, GEM[k]); else if (s === 1) { c.beginPath(); c.arc(0, 0, 7, 0, 7); c.strokeStyle = GEM[k]; c.lineWidth = 2; c.stroke(); star(c, 0, 0, 6, GEM[k]); } else { c.beginPath(); c.arc(0, -2, 6, 0, 7); c.fillStyle = shade(GEM[k], -.2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -2, 2.6, 0, 7); c.fill(); c.fillStyle = OUT; c.beginPath(); c.arc(0, -2, 1.2, 0, 7); c.fill(); }
      for (const [x, y] of [[-16, -20], [16, -20], [-16, 20], [16, 20]]) { c.fillStyle = hilt(Math.max(g, 3)); c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
    },
    scythe(c, g, s, k) {
      shaft(c, -26, 28, 3, '#4a3424');
      c.beginPath(); c.moveTo(1, -26); if (s === 2) { c.lineTo(-22, -30); c.lineTo(-14, -24); c.lineTo(-26, -18); c.lineTo(-8, -19); } else { c.quadraticCurveTo(-24, -32, -28, s === 1 ? -6 : -12); c.quadraticCurveTo(-18, -22, 1, -19); } c.closePath(); fillStroke(c, grad(c, g, 0, -30, -26, -10));
      if (g >= 2) gem(c, 1, -22, 3, GEM[k]);
    },
    whip(c, g, s, k) {
      c.rotate(Math.PI / 4); rr(c, -3, 10, 6, 18, 2); fillStroke(c, colGrad(c, '#6b3f1f', -3, 0, 3, 0)); c.fillStyle = hilt(g); c.fillRect(-4, 8, 8, 4);
      c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-22, 0, 24, -10, -4, -22); if (s) c.bezierCurveTo(-14, -28, 6, -30, 10, -26);
      c.strokeStyle = OUT; c.lineWidth = 4.6; c.stroke(); c.strokeStyle = grad(c, g, -10, -20, 10, 10); c.lineWidth = 2.6; c.stroke(); if (g >= 2) gem(c, 0, 18, 2.6, GEM[k]);
    },
    gauntlet(c, g, s, k) {
      c.rotate(Math.PI / 4); rr(c, -14, -10, 28, 22, 8); fillStroke(c, grad(c, g, -14, -10, 14, 12), 1.8);
      for (let i = 0; i < 4; i++) { rr(c, -13 + i * 6.8, -20, 6, 13, 3); fillStroke(c, grad(c, g, 0, -20, 0, -8), 1.2); }
      rr(c, -12, 12, 24, 12, 3); fillStroke(c, s === 1 ? colGrad(c, '#6b3f1f', -12, 0, 12, 0) : grad(c, g, -12, 12, 12, 24), 1.4);
      if (s === 2) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-8 + i * 8, -20); c.lineTo(-6 + i * 8, -27); c.lineTo(-4 + i * 8, -20); fillStroke(c, '#d8dde6', 1); }
      gem(c, 0, 1, 4, GEM[k]);
    },
    gun(c, g, s, k) {
      c.rotate(Math.PI / 4);
      const len = [26, 34, 28][s];
      rr(c, -14, -6, len, 9, 2.5); fillStroke(c, grad(c, g, 0, -6, 0, 3), 1.6);
      rr(c, -14 + len - 2, -4.5, 8, 4, 1); fillStroke(c, shade(MET[Math.min(g, 6)], -.5), 1);
      c.beginPath(); c.moveTo(-10, 3); c.lineTo(-2, 3); c.lineTo(-5, 18); c.lineTo(-14, 18); c.closePath(); fillStroke(c, colGrad(c, wood, -14, 0, -2, 0));
      if (s === 0) { c.beginPath(); c.arc(-1, -1, 4.5, 0, 7); fillStroke(c, grad(c, g, -5, -5, 4, 4), 1.2); }
      if (s === 2) { c.fillStyle = GEM[k]; c.fillRect(-6, -4, 14, 2); c.shadowColor = GEM[k]; c.shadowBlur = 6; c.fillRect(-6, -4, 14, 2); c.shadowBlur = 0; }
      if (g >= 2) gem(c, -10, -1.5, 2.6, GEM[k]);
    },
    helm(c, g, s, k) {
      c.rotate(Math.PI / 4);
      c.beginPath(); c.moveTo(-18, 10); c.quadraticCurveTo(-20, -20, 0, -22); c.quadraticCurveTo(20, -20, 18, 10); c.lineTo(18, 18); c.lineTo(-18, 18); c.closePath(); fillStroke(c, grad(c, g, -18, -22, 18, 18), 1.8);
      c.fillStyle = OUT; rr(c, -13, 2, 26, 5, 2); c.fill();
      if (s === 1) for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 16, -8); c.quadraticCurveTo(d * 30, -14, d * 26, -30); c.quadraticCurveTo(d * 24, -16, d * 14, -14); fillStroke(c, '#efe6d0', 1.4); }
      else if (s === 2) { c.beginPath(); c.moveTo(0, -22); c.quadraticCurveTo(14, -34, 10, -14); c.quadraticCurveTo(4, -26, 0, -22); fillStroke(c, GEM[k], 1.2); }
      else { c.strokeStyle = hilt(Math.max(3, g)); c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -22); c.lineTo(0, 1); c.stroke(); }
      if (g >= 2) gem(c, 0, -10, 3, GEM[k]);
    },
    armor(c, g, s, k) {
      c.rotate(Math.PI / 4);
      c.beginPath(); c.moveTo(-10, -20); c.quadraticCurveTo(0, -14, 10, -20); c.lineTo(22, -14); c.lineTo(18, -2); c.lineTo(13, -4); c.lineTo(13, 22); c.lineTo(-13, 22); c.lineTo(-13, -4); c.lineTo(-18, -2); c.lineTo(-22, -14); c.closePath();
      fillStroke(c, s === 1 ? colGrad(c, MET[Math.min(g, 6)] === '#ffffff' ? '#e8e0ff' : MET[Math.min(g, 6)], -13, 0, 13, 0) : grad(c, g, -22, -20, 22, 22), 1.8);
      if (s === 2) { c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; for (let y = -8; y < 20; y += 5) for (let x = -10; x < 12; x += 5) { c.beginPath(); c.arc(x + (y % 10 ? 2.5 : 0), y, 2.5, 0, Math.PI); c.stroke(); } }
      c.strokeStyle = hilt(Math.max(g, 3)); c.lineWidth = 2; c.beginPath(); c.moveTo(-13, 10); c.lineTo(13, 10); c.stroke();
      if (g >= 2) gem(c, 0, -4, 4, GEM[k]);
    },
    boots(c, g, s, k) {
      c.rotate(Math.PI / 4);
      c.beginPath(); c.moveTo(-12, -22); c.lineTo(4, -22); c.lineTo(4, 6); c.quadraticCurveTo(20, 6, 20, 16); c.lineTo(20, 20); c.lineTo(-12, 20); c.closePath(); fillStroke(c, grad(c, g, -12, -22, 20, 20), 1.8);
      c.fillStyle = OUT; c.fillRect(-12, 17, 32, 3); c.fillStyle = hilt(Math.max(g, 2)); c.fillRect(-12, -18, 16, 3);
      if (s === 1 || g >= 7) { c.beginPath(); c.moveTo(-12, -14); c.quadraticCurveTo(-26, -20, -24, -30); c.quadraticCurveTo(-18, -20, -12, -20); fillStroke(c, '#ffffff', 1.2); }
      if (g >= 2) gem(c, -4, -6, 3, GEM[k]);
    },
    cape(c, g, s, k) {
      c.rotate(Math.PI / 4);
      c.beginPath(); c.moveTo(-10, -22); c.lineTo(10, -22); c.quadraticCurveTo(18, 0, 22, 24); for (let i = 0; i < 4; i++) c.quadraticCurveTo(16 - i * 11, s === 2 ? 30 : 20, 11 - i * 11, 24); c.quadraticCurveTo(-18, 0, -10, -22); c.closePath();
      fillStroke(c, grad(c, g, -20, -22, 20, 24), 1.8); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2; for (const x of [-6, 6]) { c.beginPath(); c.moveTo(x, -16); c.quadraticCurveTo(x * 1.5, 4, x * 2, 20); c.stroke(); }
      if (s === 1) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -21, 13, 4, 0, 0, 7); fillStroke(c, '#fff', 1.2); }
      gem(c, 0, -20, 4, GEM[k]);
    },
    shield(c, g, s, k) {
      c.rotate(Math.PI / 4);
      c.beginPath(); if (s === 1) c.arc(0, 0, 21, 0, 7); else if (s === 2) rr(c, -17, -23, 34, 46, 5); else { c.moveTo(0, -23); c.lineTo(20, -16); c.quadraticCurveTo(20, 10, 0, 25); c.quadraticCurveTo(-20, 10, -20, -16); c.closePath(); }
      fillStroke(c, grad(c, g, -20, -23, 20, 25), 2);
      c.strokeStyle = hilt(Math.max(g, 3)); c.lineWidth = 2.4; c.beginPath(); if (s === 1) c.arc(0, 0, 16, 0, 7); else { c.moveTo(0, -18); c.lineTo(0, 19); c.moveTo(-15, -6); c.lineTo(15, -6); } c.stroke();
      gem(c, 0, s === 1 ? 0 : -6, 5, GEM[k]);
    },
    gloves(c, g, s, k) { c.rotate(Math.PI / 4); W.gauntlet.call(null, c, g, 1, k); c.rotate(-Math.PI / 4); },
    ring(c, g, s, k) {
      c.rotate(Math.PI / 4); c.beginPath(); c.ellipse(0, 6, 15, 13, 0, 0, 7); c.strokeStyle = OUT; c.lineWidth = 8; c.stroke(); c.strokeStyle = grad(c, g, -15, 0, 15, 0); c.lineWidth = 5; c.stroke();
      if (s === 1) { star(c, 0, -10, 10, GEM[k]); } gem(c, 0, -10, s === 2 ? 9 : 7, GEM[k]);
    },
    amulet(c, g, s, k) {
      c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(-18, -28); c.quadraticCurveTo(0, 4, 18, -28); c.setLineDash([3, 2]); c.strokeStyle = hilt(Math.max(g, 3)); c.lineWidth = 2.4; c.stroke(); c.setLineDash([]);
      c.beginPath(); if (s === 1) c.arc(0, 8, 11, 0, 7); else { c.moveTo(0, -4); c.lineTo(12, 8); c.lineTo(0, 24); c.lineTo(-12, 8); c.closePath(); } fillStroke(c, grad(c, g, -12, -4, 12, 24), 1.6);
      gem(c, 0, 9, 6, GEM[k]);
    }
  };
  function shaft(c, y0, y1, w, col = wood) { rr(c, -w / 2, y0, w, y1 - y0, w / 2); fillStroke(c, colGrad(c, col, -w / 2, 0, w / 2, 0), 1.3); }
  function guard(c, g, s, k, w) {
    c.beginPath(); if (s === 1) { c.moveTo(-w, 9); c.quadraticCurveTo(0, 4, w, 9); c.quadraticCurveTo(0, 13, -w, 9); }
    else if (s === 2) { c.moveTo(-w - 3, 3); c.lineTo(-3, 8); c.lineTo(3, 8); c.lineTo(w + 3, 3); c.lineTo(w - 1, 12); c.lineTo(-w + 1, 12); }
    else rr(c, -w, 7, w * 2, 4.5, 2);
    c.closePath(); fillStroke(c, colGrad(c, hilt(g), 0, 6, 0, 12), 1.4); if (g >= 2) gem(c, 0, 9.5, 2.8, GEM[k]);
  }
  function grip(c, g, k, len = 11) { rr(c, -2.3, 12, 4.6, len, 2); fillStroke(c, '#5a3420', 1.2); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = .8; for (let y = 14; y < 12 + len; y += 3) { c.beginPath(); c.moveTo(-2, y); c.lineTo(2, y + 1.5); c.stroke(); } c.beginPath(); c.arc(0, 13.5 + len, 3.4, 0, 7); fillStroke(c, colGrad(c, hilt(g), -3, 0, 3, 0), 1.2); }
  const DIAG = new Set(['sword', 'greatsword', 'dagger', 'spear', 'axe', 'hammer', 'staff', 'scythe']);
  const parseId = id => { const [cat, g, k] = id.split('_'); return { cat, g: +g, k: +k }; };
  ART.drawItem = function (c, id, size) {
    const { cat, g, k } = parseId(id), s = k % 3;
    c.save(); c.scale(size / 64, size / 64); c.translate(32, 32);
    if (g >= 6) { const G = c.createRadialGradient(0, 0, 4, 0, 0, 32); G.addColorStop(0, g === 8 ? 'rgba(255,170,255,.55)' : g === 7 ? 'rgba(255,214,80,.5)' : 'rgba(255,80,110,.4)'); G.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = G; c.fillRect(-32, -32, 64, 64); }
    c.scale(1.14, 1.14);
    if (DIAG.has(cat)) c.rotate(Math.PI / 4); else c.rotate(-Math.PI / 4);
    if (g >= 5) { c.shadowColor = g === 8 ? '#ff8af0' : g === 7 ? '#ffd23f' : MET[g]; c.shadowBlur = g >= 7 ? 9 : 5; }
    if (g >= 7 && DIAG.has(cat)) { c.save(); c.shadowBlur = 0; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 4, 10); c.quadraticCurveTo(d * 22, 0, d * 20, 22); c.quadraticCurveTo(d * 14, 14, d * 4, 14); c.closePath(); c.fillStyle = g === 8 ? 'rgba(255,255,255,.9)' : 'rgba(255,246,190,.9)'; c.fill(); c.strokeStyle = 'rgba(42,26,36,.6)'; c.lineWidth = 1; c.stroke(); } c.restore(); }
    W[cat](c, g, s, k);
    c.restore();
    if (g >= 7) { c.save(); c.scale(size / 64, size / 64); star(c, 14, 14, 5, '#ffffff'); star(c, 52, 46, 4, '#ffffff'); if (g === 8) { star(c, 50, 12, 3.4, '#fff6a8'); star(c, 12, 50, 3.4, '#b8f0ff'); } c.restore(); }
  };
  function sheen(c, w, h, a) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; const G = c.createLinearGradient(0, 0, w, h); G.addColorStop(.3, 'rgba(255,255,255,0)'); G.addColorStop(.42, `rgba(255,255,255,${a})`); G.addColorStop(.47, 'rgba(255,255,255,0)'); G.addColorStop(.62, 'rgba(255,255,255,0)'); G.addColorStop(.66, `rgba(255,255,255,${a * .5})`); G.addColorStop(.7, 'rgba(255,255,255,0)'); c.fillStyle = G; c.fillRect(0, 0, w, h); c.restore(); }
  ART.itemCanvas = (id, size = 128) => ART.cached('it' + id + size, () => ART.make(size, size, c => { ART.drawItem(c, id, size); volumize(c, size, size, .9); sheen(c, size, size, .32); }));
  ART.itemURL = id => ART.url('itu' + id, () => ART.itemCanvas(id, 128));

  /* ---------- 재료 ---------- */
  const MATD = {
    stone(c, m, l, d) { c.beginPath(); c.moveTo(-18, 10); c.quadraticCurveTo(-22, -8, -6, -14); c.quadraticCurveTo(12, -20, 19, -4); c.quadraticCurveTo(24, 12, 6, 15); c.quadraticCurveTo(-12, 18, -18, 10); fillStroke(c, colGrad(c, m, -16, -16, 16, 16), 1.8); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-6, -6, 5, 3, -.5, 0, 7); c.fill(); },
    metal(c, m) { c.beginPath(); c.moveTo(-16, 12); c.lineTo(-18, -4); c.lineTo(-6, -16); c.lineTo(10, -14); c.lineTo(18, 0); c.lineTo(12, 14); c.closePath(); fillStroke(c, colGrad(c, '#7d7a76', -16, -16, 16, 16), 1.8); for (const [x, y, r] of [[-6, -4, 5], [6, 4, 6], [4, -8, 3.5]]) { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); fillStroke(c, colGrad(c, m, x - r, y - r, x + r, y + r), 1); } },
    gem(c, m) { gem(c, 0, 0, 0, m); c.beginPath(); c.moveTo(-14, -6); c.lineTo(-7, -15); c.lineTo(7, -15); c.lineTo(14, -6); c.lineTo(0, 17); c.closePath(); const G = c.createLinearGradient(-14, -15, 14, 17); G.addColorStop(0, shade(m, .6)); G.addColorStop(.5, m); G.addColorStop(1, shade(m, -.4)); fillStroke(c, G, 1.8); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-14, -6); c.lineTo(14, -6); c.moveTo(-7, -15); c.lineTo(-3, -6); c.lineTo(0, 17); c.moveTo(7, -15); c.lineTo(3, -6); c.stroke(); },
    wood(c, m) { for (const y of [-7, 6]) { rr(c, -18, y - 6, 34, 12, 6); fillStroke(c, colGrad(c, m, 0, y - 6, 0, y + 6), 1.6); c.beginPath(); c.ellipse(16, y, 4, 6, 0, 0, 7); fillStroke(c, shade(m, .35), 1.2); c.beginPath(); c.ellipse(16, y, 1.6, 2.8, 0, 0, 7); c.strokeStyle = shade(m, -.4); c.lineWidth = 1; c.stroke(); } },
    herb(c, m) { c.strokeStyle = shade(m, -.4); c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 18); c.quadraticCurveTo(2, 4, 0, -6); c.stroke(); for (const [a, s] of [[-.7, 1], [.6, -1], [-.2, 1]]) { c.save(); c.translate(0, 4 + s * 3); c.rotate(a); c.beginPath(); c.ellipse(0, -10, 6, 12, 0, 0, 7); fillStroke(c, colGrad(c, m, -6, -20, 6, 0), 1.4); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -2); c.lineTo(0, -18); c.stroke(); c.restore(); } },
    leather(c, m) { c.beginPath(); c.moveTo(-14, -16); c.quadraticCurveTo(0, -10, 14, -16); c.quadraticCurveTo(10, -4, 18, 4); c.quadraticCurveTo(10, 8, 14, 18); c.quadraticCurveTo(0, 12, -14, 18); c.quadraticCurveTo(-10, 8, -18, 4); c.quadraticCurveTo(-10, -4, -14, -16); fillStroke(c, colGrad(c, m, -16, -16, 16, 18), 1.8); c.setLineDash([2, 2]); c.strokeStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 1, 9, 9, 0, 0, 7); c.stroke(); c.setLineDash([]); },
    cloth(c, m) { for (const y of [-6, 6]) { c.beginPath(); c.moveTo(-18, y - 7); c.quadraticCurveTo(0, y - 11, 18, y - 7); c.lineTo(16, y + 6); c.quadraticCurveTo(0, y + 2, -16, y + 6); c.closePath(); fillStroke(c, colGrad(c, m, 0, y - 10, 0, y + 6), 1.6); } },
    bone(c, m) { c.rotate(-.7); rr(c, -14, -3.5, 28, 7, 3); fillStroke(c, m, 1.6); for (const x of [-15, 15]) for (const y of [-4, 4]) { c.beginPath(); c.arc(x, y, 5, 0, 7); fillStroke(c, colGrad(c, m, x - 5, y - 5, x + 5, y + 5), 1.4); } c.fillStyle = m; c.fillRect(-14, -2.5, 28, 5); },
    essence(c, m) { const G = c.createRadialGradient(-4, -4, 1, 0, 0, 20); G.addColorStop(0, '#ffffff'); G.addColorStop(.35, m); G.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = G; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill(); c.beginPath(); c.arc(0, 2, 10, 0, 7); const H = c.createRadialGradient(-3, -1, 0, 0, 2, 11); H.addColorStop(0, '#fff'); H.addColorStop(.5, m); H.addColorStop(1, shade(m, -.4)); fillStroke(c, H, 1.4); c.beginPath(); c.moveTo(0, -8); c.quadraticCurveTo(6, -16, 2, -20); c.strokeStyle = m; c.lineWidth = 2.4; c.stroke(); },
    feather(c, m) { c.rotate(.6); c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(12, -4, 2, 16); c.lineTo(-2, 16); c.quadraticCurveTo(-12, -4, 0, -20); fillStroke(c, colGrad(c, m, -10, 0, 10, 0), 1.6); c.strokeStyle = shade(m, -.45); c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -18); c.lineTo(0, 22); c.stroke(); },
    scale(c, m) { for (const [x, y] of [[-6, -4], [6, -4], [0, 6]]) { c.beginPath(); c.moveTo(x, y - 10); c.quadraticCurveTo(x + 10, y - 6, x + 8, y + 4); c.quadraticCurveTo(x, y + 12, x - 8, y + 4); c.quadraticCurveTo(x - 10, y - 6, x, y - 10); fillStroke(c, colGrad(c, m, x - 8, y - 10, x + 8, y + 8), 1.4); } },
    liquid(c, m) { c.beginPath(); c.moveTo(-5, -18); c.lineTo(5, -18); c.lineTo(5, -8); c.quadraticCurveTo(18, -2, 16, 8); c.quadraticCurveTo(14, 18, 0, 18); c.quadraticCurveTo(-14, 18, -16, 8); c.quadraticCurveTo(-18, -2, -5, -8); c.closePath(); c.fillStyle = 'rgba(220,240,255,.35)'; c.fill(); c.save(); c.clip(); c.fillStyle = colGrad(c, m, 0, 0, 0, 18); c.fillRect(-20, 0, 40, 20); c.restore(); c.strokeStyle = OUT; c.lineWidth = 1.8; c.stroke(); rr(c, -6, -22, 12, 5, 2); fillStroke(c, '#a8743f', 1.2); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-8, 4, 2, 5, .3, 0, 7); c.fill(); }
  };
  ART.matCanvas = m => ART.cached('mt' + m.id, () => ART.make(96, 96, c => { c.scale(2, 2); c.translate(24, 24); MATD[m.tag](c, m.color); if (m.rare || m.boss) { c.shadowColor = m.boss ? '#ff4d6d' : '#ffd23f'; c.shadowBlur = 6; star(c, 16, -16, 6, m.boss ? '#ff4d6d' : '#ffd23f'); } }));
  ART.matURL = m => ART.url('mtu' + m.id, () => ART.matCanvas(m));

  /* ---------- 캐릭터 (72x96 기준, 2배로 그림) ---------- */
  const SKIN = '#ffdcc0', SKIN2 = '#f0b48e';
  function face(c, kind) {
    const ex = [29, 43], ey = 38, blush = () => { c.fillStyle = 'rgba(255,120,140,.45)'; c.beginPath(); c.ellipse(24, 45, 3.4, 2, 0, 0, 7); c.ellipse(48, 45, 3.4, 2, 0, 0, 7); c.fill(); };
    const dot = (x, big) => animeEye(c, x, ey, big);
    const arcEye = x => { c.strokeStyle = OUT; c.lineWidth = 1.8; c.beginPath(); c.arc(x, ey + 1.5, 3, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); };
    const mouth = (t) => { c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); if (t === 'smile') c.arc(36, 45, 3.4, .2, Math.PI - .2); else if (t === 'open') { c.moveTo(32, 45); c.quadraticCurveTo(36, 52, 40, 45); c.closePath(); c.fillStyle = '#c0394b'; c.fill(); } else if (t === 'frown') c.arc(36, 50, 3.4, Math.PI + .3, -.3); else if (t === 'o') { c.ellipse(36, 47, 2.4, 3, 0, 0, 7); c.fillStyle = '#7a2030'; c.fill(); } else if (t === 'cat') { c.arc(34, 45, 2, 0, Math.PI); c.moveTo(40, 45); c.arc(38, 45, 2, 0, Math.PI); } else if (t === 'smirk') { c.moveTo(32, 46); c.quadraticCurveTo(37, 47, 40, 43); } else if (t === 'wave') { c.moveTo(31, 46); c.quadraticCurveTo(33, 43, 35, 46); c.quadraticCurveTo(37, 49, 39, 46); c.quadraticCurveTo(40, 44, 41, 46); } else c.arc(36, 44, 2.4, .4, Math.PI - .4); c.stroke(); };
    switch (kind) {
      case 'smile': arcEye(ex[0]); arcEye(ex[1]); blush(); mouth('open'); break;
      case 'wink': dot(ex[0]); arcEye(ex[1]); blush(); mouth('smile'); break;
      case 'cat': dot(ex[0]); dot(ex[1]); blush(); mouth('cat'); c.strokeStyle = 'rgba(42,26,36,.5)'; c.lineWidth = 1; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(36 + s * 9, 45); c.lineTo(36 + s * 16, 44); c.moveTo(36 + s * 9, 47); c.lineTo(36 + s * 16, 48); c.stroke(); } break;
      case 'tongue': c.strokeStyle = OUT; c.lineWidth = 1.8; for (const [x, s] of [[ex[0], 1], [ex[1], -1]]) { c.beginPath(); c.moveTo(x - 3 * s, ey - 3); c.lineTo(x + 2 * s, ey); c.lineTo(x - 3 * s, ey + 3); c.stroke(); } blush(); mouth('open'); c.fillStyle = '#ff7a9a'; c.beginPath(); c.ellipse(37, 49.5, 2.6, 3, 0, 0, 7); c.fill(); break;
      case 'sleepy': c.strokeStyle = OUT; c.lineWidth = 1.8; for (const x of ex) { c.beginPath(); c.moveTo(x - 3, ey + 1); c.lineTo(x + 3, ey + 1); c.stroke(); } mouth(''); c.fillStyle = '#6a8aff'; c.font = 'bold 9px sans-serif'; c.fillText('z', 52, 26); c.font = 'bold 6px sans-serif'; c.fillText('z', 58, 20); break;
      case 'angry': dot(ex[0]); dot(ex[1]); c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(25, 31); c.lineTo(32, 34); c.moveTo(47, 31); c.lineTo(40, 34); c.stroke(); mouth('frown'); c.fillStyle = '#ff4d4d'; c.font = 'bold 10px sans-serif'; c.fillText('#', 50, 26); break;
      case 'shock': for (const x of ex) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, ey, 4, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke(); c.fillStyle = OUT; c.beginPath(); c.arc(x, ey, 1.4, 0, 7); c.fill(); } mouth('o'); break;
      case 'smug': for (const x of ex) { dot(x); c.fillStyle = SKIN; c.fillRect(x - 4, ey - 5, 8, 4); c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 4, ey - 1); c.lineTo(x + 4, ey - 1); c.stroke(); } blush(); mouth('smirk'); break;
      case 'cry': dot(ex[0]); dot(ex[1]); c.fillStyle = 'rgba(90,180,255,.85)'; for (const x of ex) { c.beginPath(); c.moveTo(x, ey + 3); c.quadraticCurveTo(x + 3, ey + 9, x, ey + 11); c.quadraticCurveTo(x - 3, ey + 9, x, ey + 3); c.fill(); } mouth('frown'); break;
      case 'heart': for (const x of ex) { c.fillStyle = '#ff3d6e'; c.beginPath(); c.moveTo(x, ey + 3.5); c.bezierCurveTo(x - 6, ey - 1, x - 2, ey - 5, x, ey - 2); c.bezierCurveTo(x + 2, ey - 5, x + 6, ey - 1, x, ey + 3.5); c.fill(); } blush(); mouth('open'); break;
      case 'star': for (const x of ex) { c.shadowColor = '#ffd23f'; c.shadowBlur = 4; star(c, x, ey, 4.4, '#ffd23f'); c.shadowBlur = 0; } blush(); mouth('open'); break;
      case 'cool': rr(c, 23, 34, 26, 7, 3); c.fillStyle = '#1a1a22'; c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(26, 35.5, 5, 1.6); c.fillRect(40, 35.5, 5, 1.6); mouth('smirk'); break;
      case 'dizzy': c.strokeStyle = OUT; c.lineWidth = 1.3; for (const x of ex) { c.beginPath(); for (let a = 0; a < 12; a += .4) c.lineTo(x + Math.cos(a) * a * .32, ey + Math.sin(a) * a * .32); c.stroke(); } mouth('wave'); break;
      case 'rainbow': for (const x of ex) { const G = c.createLinearGradient(x - 3, ey - 4, x + 3, ey + 4); ['#ff5f6d', '#ffc371', '#7cf29b', '#6ab8ff', '#d08bff'].forEach((col, i) => G.addColorStop(i / 4, col)); c.fillStyle = G; c.beginPath(); c.ellipse(x, ey, 3.4, 4.2, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 1, ey - 1.6, 1.3, 0, 7); c.fill(); } blush(); mouth('open'); break;
      default: dot(ex[0]); dot(ex[1]); blush(); mouth('');
    }
  }
  // 금속 띠 그라데이션 (갑옷용: 밝은 띠-어두운 띠가 번갈아 금속 느낌)
  function metal(c, g, x0, y0, x1, y1) {
    const G = c.createLinearGradient(x0, y0, x1, y1);
    if (g === 8) { ['#ffd1dc', '#ff5f6d', '#ffc371', '#fffbe0', '#7cf29b', '#6ab8ff', '#d08bff'].forEach((col, i) => G.addColorStop(i / 6, col)); return G; }
    const m = g === 7 ? '#e8a820' : MET[g];
    [[0, .35], [.22, .7], [.4, 0], [.55, -.35], [.72, .1], [.88, -.45], [1, -.2]].forEach(([s, k]) => G.addColorStop(s, shade(m, k)));
    return G;
  }
  ART.metal = metal;
  // 입체감: 왼쪽 위 빛, 오른쪽 아래 그림자, 가장자리 림라이트 (그린 것 위에만)
  function volumize(c, w, h, k = 1) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
    const G = c.createLinearGradient(0, 0, w, h); G.addColorStop(0, `rgba(255,248,230,${.22 * k})`); G.addColorStop(.45, 'rgba(255,255,255,0)'); G.addColorStop(.6, 'rgba(0,0,0,0)'); G.addColorStop(1, `rgba(10,0,30,${.38 * k})`);
    c.fillStyle = G; c.fillRect(0, 0, w, h);
    const V = c.createLinearGradient(0, 0, 0, h); V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(.8, 'rgba(0,0,0,0)'); V.addColorStop(1, `rgba(20,0,20,${.25 * k})`); c.fillStyle = V; c.fillRect(0, 0, w, h);
    c.restore();
  }
  ART.volumize = volumize;
  /* ===== 캐릭터 v6: 클래식 RPG 애니풍 (큰 눈·생기있는 머리·귀여운 옷, 셀 음영 + 진한 외곽선) =====
     72x96 좌표, 발끝 y≈92, 머리 중심 (36,30). 머리:몸 ≈ 1:2.6 */
  const EYES = ['#3a7ad8', '#2a9a6a', '#c04a7a', '#8a5ad8', '#d08a2a', '#2ab0c8'];
  let EYE = '#3a7ad8';
  ART.HAIRS = ['#3a2a20', '#7a3f1f', '#e0b04a', '#d8453a', '#3a5ad0', '#e8e8f0', '#ff8ac0', '#2a2a30', '#6ac07a'];
  // 셀 음영: 모양 안에 오른쪽 아래 그림자 + 왼쪽 위 하이라이트 → 외곽선
  function cel(c, path, base, lw = 1.6, sh = .2) {
    c.save(); path(); c.fillStyle = base; c.fill(); c.clip();
    const b = (c.__bb || [0, 0, 72, 96]);
    c.fillStyle = typeof base === 'string' ? shade(base, -sh) : 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(b[0] + b[2] * 1.05, b[1] + b[3] * .95, b[2] * .62, b[3] * .8, 0, 0, 7); c.fill();
    c.fillStyle = typeof base === 'string' ? shade(base, .22) : 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(b[0] + b[2] * .22, b[1] + b[3] * .18, b[2] * .22, b[3] * .16, -.3, 0, 7); c.fill();
    c.restore(); path(); c.strokeStyle = OUT; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke();
  }
  const bb = (c, x, y, w, h) => { c.__bb = [x, y, w, h]; };
  // 애니 눈 (표정 함수에서 쓰는 기본 눈을 이걸로)
  function animeEye(c, x, y, big) {
    const w = big ? 3.6 : 3.2, h = big ? 5 : 4.6;
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill();
    const G = c.createLinearGradient(0, y - h, 0, y + h); G.addColorStop(0, shade(EYE, -.45)); G.addColorStop(.6, EYE); G.addColorStop(1, shade(EYE, .45));
    c.fillStyle = G; c.beginPath(); c.ellipse(x + .3, y + .4, w * .78, h * .86, 0, 0, 7); c.fill();
    c.fillStyle = '#140a14'; c.beginPath(); c.ellipse(x + .3, y + .6, w * .36, h * .44, 0, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x - w * .3, y - h * .38, w * .32, h * .24, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + w * .4, y + h * .4, .7, 0, 7); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.9; c.beginPath(); c.ellipse(x, y, w + .2, h + .2, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    c.lineWidth = .9; c.beginPath(); c.moveTo(x + w * .9, y - h * .6); c.lineTo(x + w * 1.35, y - h * .95); c.stroke();
  }
  ART.animeEye = animeEye;
  function hairBack(c, look, hs, H) {
    const f = look.g === 'f', P = () => { };
    if (!f && hs === 2) { bb(c, 22, 8, 28, 30); cel(c, () => { c.beginPath(); c.moveTo(40, 14); c.quadraticCurveTo(58, 8, 56, 24); c.quadraticCurveTo(52, 20, 46, 22); c.closePath(); }, H); }
    if (f && hs === 0) { bb(c, 16, 20, 40, 46); cel(c, () => { c.beginPath(); c.moveTo(19, 26); c.quadraticCurveTo(14, 50, 19, 64); c.quadraticCurveTo(28, 60, 36, 64); c.quadraticCurveTo(44, 60, 53, 64); c.quadraticCurveTo(58, 50, 53, 26); c.closePath(); }, H); }
    if (f && hs === 1) for (const s of [-1, 1]) { bb(c, 36 + s * 22 - 8, 18, 16, 42); cel(c, () => { c.beginPath(); c.moveTo(36 + s * 15, 20); c.quadraticCurveTo(36 + s * 30, 26, 36 + s * 27, 44); c.quadraticCurveTo(36 + s * 25, 56, 36 + s * 29, 60); c.quadraticCurveTo(36 + s * 18, 56, 36 + s * 19, 40); c.quadraticCurveTo(36 + s * 18, 30, 36 + s * 13, 26); c.closePath(); }, H); }
    if (f && hs === 2) { bb(c, 18, 22, 36, 24); cel(c, () => { c.beginPath(); c.moveTo(19, 28); c.quadraticCurveTo(16, 44, 22, 46); c.lineTo(50, 46); c.quadraticCurveTo(56, 44, 53, 28); c.closePath(); }, H); }
  }
  function hairFront(c, look, hs, H) {
    const f = look.g === 'f';
    bb(c, 18, 10, 36, 26);
    if (!f && hs === 0) cel(c, () => { c.beginPath(); c.moveTo(19, 34); c.lineTo(14, 26); c.lineTo(20, 24); c.lineTo(15, 14); c.lineTo(24, 16); c.lineTo(24, 6); c.lineTo(32, 12); c.lineTo(37, 3); c.lineTo(42, 11); c.lineTo(51, 6); c.lineTo(50, 16); c.lineTo(58, 15); c.lineTo(53, 24); c.lineTo(58, 27); c.lineTo(53, 34); c.lineTo(49, 26); c.lineTo(44, 31); c.lineTo(41, 24); c.lineTo(36, 30); c.lineTo(32, 23); c.lineTo(27, 30); c.lineTo(24, 25); c.closePath(); }, H);
    else if (!f && hs === 1) cel(c, () => { c.beginPath(); c.moveTo(19, 34); c.quadraticCurveTo(16, 12, 36, 11); c.quadraticCurveTo(56, 12, 53, 34); c.quadraticCurveTo(50, 24, 44, 24); c.lineTo(40, 28); c.quadraticCurveTo(30, 22, 24, 26); c.quadraticCurveTo(21, 28, 19, 34); c.closePath(); }, H);
    else if (!f) cel(c, () => { c.beginPath(); c.moveTo(19, 33); c.quadraticCurveTo(17, 13, 36, 13); c.quadraticCurveTo(55, 13, 53, 33); c.lineTo(49, 25); c.lineTo(45, 29); c.lineTo(41, 23); c.lineTo(36, 28); c.lineTo(31, 22); c.lineTo(26, 28); c.lineTo(23, 24); c.closePath(); }, H);
    else if (hs === 0) cel(c, () => { c.beginPath(); c.moveTo(18, 40); c.quadraticCurveTo(14, 12, 36, 11); c.quadraticCurveTo(58, 12, 54, 40); c.lineTo(50, 28); c.lineTo(50, 24); c.lineTo(44, 25); c.lineTo(40, 21); c.lineTo(34, 25); c.lineTo(28, 21); c.lineTo(24, 26); c.lineTo(22, 28); c.closePath(); }, H);
    else if (hs === 1) cel(c, () => { c.beginPath(); c.moveTo(19, 34); c.quadraticCurveTo(16, 11, 36, 11); c.quadraticCurveTo(56, 11, 53, 34); c.quadraticCurveTo(48, 22, 40, 24); c.quadraticCurveTo(36, 20, 30, 25); c.quadraticCurveTo(22, 24, 19, 34); c.closePath(); }, H);
    else cel(c, () => { c.beginPath(); c.moveTo(18, 38); c.quadraticCurveTo(15, 11, 36, 11); c.quadraticCurveTo(57, 11, 54, 38); c.lineTo(50, 26); c.lineTo(46, 28); c.lineTo(42, 22); c.lineTo(37, 27); c.lineTo(32, 22); c.lineTo(27, 27); c.lineTo(23, 25); c.closePath(); }, H);
    // 천사 고리 반짝임
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(36, 26, 13, Math.PI * 1.2, Math.PI * 1.55); c.stroke();
    // 장식: 여자 0=양쪽 리본, 1=방울, 2=고양이귀 머리띠
    if (f && hs === 0) for (const s of [-1, 1]) { const x = 36 + s * 16; bb(c, x - 6, 14, 12, 10); cel(c, () => { c.beginPath(); c.moveTo(x, 19); c.lineTo(x - 6, 14); c.lineTo(x - 6, 24); c.closePath(); c.moveTo(x, 19); c.lineTo(x + 6, 14); c.lineTo(x + 6, 24); c.closePath(); }, '#e8405a', 1.2); }
    if (f && hs === 1) for (const s of [-1, 1]) { c.beginPath(); c.arc(36 + s * 15, 22, 2.6, 0, 7); fillStroke(c, '#ffd23f', 1.2); }
    if (f && hs === 2) { c.strokeStyle = OUT; c.lineWidth = 3.4; c.beginPath(); c.arc(36, 30, 17, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.strokeStyle = '#2a2a34'; c.lineWidth = 2; c.stroke(); for (const s of [-1, 1]) { bb(c, 36 + s * 12 - 6, 4, 12, 12); cel(c, () => { c.beginPath(); c.moveTo(36 + s * 7, 16); c.lineTo(36 + s * 13, 3); c.lineTo(36 + s * 17, 17); c.closePath(); }, '#2a2a34', 1.3); c.fillStyle = '#ff9ab8'; c.beginPath(); c.moveTo(36 + s * 9.5, 14.5); c.lineTo(36 + s * 13, 7); c.lineTo(36 + s * 15, 15); c.fill(); } }
    if (!f && hs === 1) { c.strokeStyle = '#3a6ad0'; c.lineWidth = 3; c.beginPath(); c.moveTo(18, 24); c.quadraticCurveTo(36, 18, 54, 24); c.stroke(); }
  }
  ART.drawChar = function (c, look, frame, withWeapon) {
    const gc = v => v != null && v >= 0, f = look.g === 'f', bob = frame ? -1 : 0, A_ = look.armor;
    const H = look.hair || (f ? '#7a3f1f' : '#3a2a20'), hs = look.hs != null ? look.hs % 3 : 0;
    const cloth = look.cloth || (f ? '#e0587a' : '#3f78c8'), pants = f ? '#fff4ea' : '#4a3a5a';
    let hh = 0; for (const ch of H) hh = (hh * 31 + ch.charCodeAt(0)) | 0; EYE = look.eye || EYES[Math.abs(hh) % EYES.length];
    // 그림자
    const S = c.createRadialGradient(36, 91, 1, 36, 91, 16); S.addColorStop(0, 'rgba(0,0,0,.42)'); S.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = S; c.beginPath(); c.ellipse(36, 91, 16, 4.5, 0, 0, 7); c.fill();
    // 망토
    if (gc(look.cape)) { const sw = frame === 1 ? 3 : frame === 2 ? -3 : 0; bb(c, 18, 44, 36, 42); cel(c, () => { c.beginPath(); c.moveTo(26, 46 + bob); c.lineTo(46, 46 + bob); c.quadraticCurveTo(54, 66, 55 + sw, 86); c.quadraticCurveTo(36, 90, 17 + sw, 86); c.quadraticCurveTo(18, 66, 26, 46 + bob); c.closePath(); }, look.cape >= 6 ? (look.cape === 8 ? '#b04ad8' : look.cape === 7 ? '#d8a020' : '#c02a40') : ['#6a6a7a', '#8a5a3a', '#3a8a4a', '#3a6ac0', '#7a3ab0', '#c06a20'][look.cape]); }
    hairBack(c, look, hs, H);
    // 다리 + 신발
    const lg = [[0, 0], [-3, 2], [2, -3]][frame % 3];
    for (const [x, dy] of [[29, lg[0]], [37.5, lg[1]]]) {
      bb(c, x, 70, 6, 14); cel(c, () => { rr(c, x, 70 + dy, 6, 14, 2.5); }, f ? '#ffe2cc' : pants, 1.4);
      const bootC = gc(look.boots) ? (look.boots >= 7 ? '#e8b020' : MET[look.boots]) : '#7a4a2a';
      bb(c, x - 1, 80, 8.5, 11); cel(c, () => { c.beginPath(); c.moveTo(x - 1, 80 + dy); c.lineTo(x + 7, 80 + dy); c.lineTo(x + 7, 88 + dy); c.quadraticCurveTo(x + 9, 91 + dy, x + 4, 91 + dy); c.lineTo(x - 1.5, 91 + dy); c.closePath(); }, bootC, 1.4);
      c.fillStyle = shade(bootC, .35); c.fillRect(x - .5, 80.5 + dy, 7, 1.4);
    }
    // 옷: 남자 튜닉+반바지, 여자 원피스
    if (f) { bb(c, 22, 46, 28, 30); cel(c, () => { c.beginPath(); c.moveTo(27, 46 + bob); c.lineTo(45, 46 + bob); c.lineTo(46, 58 + bob); c.quadraticCurveTo(53, 70, 53, 74 + bob); c.quadraticCurveTo(36, 79 + bob, 19, 74 + bob); c.quadraticCurveTo(19, 70, 26, 58 + bob); c.closePath(); }, cloth); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(20, 73 + bob); c.quadraticCurveTo(36, 78 + bob, 52, 73 + bob); c.stroke(); }
    else { bb(c, 24, 46, 24, 26); cel(c, () => { c.beginPath(); c.moveTo(26, 46 + bob); c.lineTo(46, 46 + bob); c.lineTo(48, 70 + bob); c.lineTo(24, 70 + bob); c.closePath(); }, cloth); }
    // 갑옷 (귀여운 흉갑)
    if (gc(A_)) { bb(c, 25, 46, 22, 16); cel(c, () => { c.beginPath(); c.moveTo(26, 47 + bob); c.lineTo(46, 47 + bob); c.lineTo(45, 58 + bob); c.quadraticCurveTo(36, 63 + bob, 27, 58 + bob); c.closePath(); }, A_ === 8 ? metal(c, 8, 26, 46, 46, 62) : A_ === 7 ? '#e8b020' : MET[A_], 1.5); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(29, 50 + bob); c.lineTo(30, 56 + bob); c.stroke(); if (A_ >= 4) { c.save(); c.shadowColor = '#fff'; c.shadowBlur = 4; gem(c, 36, 53 + bob, 2.4, A_ >= 7 ? '#35d0ff' : '#ff3d6e'); c.restore(); } }
    // 허리띠
    rr(c, 26, 61 + bob, 20, 3.2, 1); fillStroke(c, '#5a3420', 1); rr(c, 34.2, 60.6 + bob, 3.8, 4, 1); fillStroke(c, '#ffd23f', .9);
    // 팔
    const hand = gc(look.gloves) ? (look.gloves >= 7 ? '#e8b020' : MET[look.gloves]) : SKIN;
    for (const [x, s] of [[24, -1], [48, 1]]) {
      bb(c, x - 4, 47, 8, 16); cel(c, () => { c.beginPath(); c.moveTo(x - s * 1, 47 + bob); c.quadraticCurveTo(x + s * 5, 50 + bob, x + s * 4, 60 + bob); c.lineTo(x - s * 1, 60 + bob); c.closePath(); }, gc(A_) ? (A_ === 7 ? '#d8a020' : MET[A_]) : cloth, 1.4);
      c.beginPath(); c.arc(x + s * 1.8, 62 + bob, 3, 0, 7); fillStroke(c, hand, 1.3);
    }
    if (gc(A_)) for (const s of [-1, 1]) { const x = 36 + s * 11; bb(c, x - 6, 44, 12, 8); cel(c, () => { c.beginPath(); c.ellipse(x, 48.5 + bob, 6, 4.6, 0, 0, 7); }, A_ === 8 ? '#e0a0ff' : A_ === 7 ? '#e8b020' : MET[A_], 1.4); }
    // 방패
    if (gc(look.shield)) { const g = look.shield; c.save(); c.translate(19, 63 + bob); bb(c, -8, -9, 16, 20); cel(c, () => { c.beginPath(); c.moveTo(0, -9); c.quadraticCurveTo(8, -9, 8, -6); c.quadraticCurveTo(8, 4, 0, 11); c.quadraticCurveTo(-8, 4, -8, -6); c.quadraticCurveTo(-8, -9, 0, -9); c.closePath(); }, g === 8 ? '#d8a0ff' : g === 7 ? '#e8b020' : MET[g], 1.5); c.fillStyle = g >= 6 ? '#c02a40' : '#3a5ab0'; c.beginPath(); c.moveTo(0, -5); c.lineTo(4.5, -2); c.lineTo(0, 6); c.lineTo(-4.5, -2); c.closePath(); c.fill(); gem(c, 0, -1, 1.8, '#ffd23f'); c.restore(); }
    // 목 + 머리
    rr(c, 33, 42, 6, 6, 2); fillStroke(c, SKIN2, 1.2);
    bb(c, 19, 14, 34, 34); cel(c, () => { c.beginPath(); c.moveTo(20, 28); c.quadraticCurveTo(19, 14, 36, 14); c.quadraticCurveTo(53, 14, 52, 28); c.quadraticCurveTo(52, 40, 44, 45); c.quadraticCurveTo(36, 49, 28, 45); c.quadraticCurveTo(20, 40, 20, 28); c.closePath(); }, SKIN, 1.8, .08);
    // 얼굴 (기존 표정 15종을 새 머리 크기에 맞춰)
    c.save(); c.translate(36, 33.5); c.scale(.86, .86); c.translate(-36, -36); c.lineWidth = 2; face(c, look.face || 'basic'); c.restore();
    // 머리카락 / 투구 / 모자
    if (gc(look.helm)) {
      const g = look.helm, col = g === 8 ? '#d8a0ff' : g === 7 ? '#e8b020' : MET[g];
      // 옆머리 조금
      c.fillStyle = H; c.beginPath(); c.ellipse(21, 33, 3, 6, 0, 0, 7); c.ellipse(51, 33, 3, 6, 0, 0, 7); c.fill();
      bb(c, 16, 8, 40, 22); cel(c, () => { c.beginPath(); c.moveTo(17, 30); c.quadraticCurveTo(15, 8, 36, 8); c.quadraticCurveTo(57, 8, 55, 30); c.quadraticCurveTo(36, 24, 17, 30); c.closePath(); }, col, 1.8);
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.beginPath(); c.arc(36, 24, 15, Math.PI * 1.18, Math.PI * 1.45); c.stroke();
      if (g >= 4) { bb(c, 30, -2, 16, 14); cel(c, () => { c.beginPath(); c.moveTo(34, 9); c.quadraticCurveTo(38, -4, 50, 0); c.quadraticCurveTo(44, 3, 42, 9); c.closePath(); }, g >= 7 ? '#fff2a8' : '#e8405a', 1.3); }
      if (g >= 6) for (const s of [-1, 1]) { bb(c, 36 + s * 20 - 5, 4, 10, 14); cel(c, () => { c.beginPath(); c.moveTo(36 + s * 15, 16); c.quadraticCurveTo(36 + s * 25, 10, 36 + s * 24, 2); c.quadraticCurveTo(36 + s * 20, 10, 36 + s * 14, 12); c.closePath(); }, '#f5ecd0', 1.2); }
      c.save(); c.shadowColor = '#35d0ff'; c.shadowBlur = 4; gem(c, 36, 19, 2.4, g >= 7 ? '#ff3d6e' : '#35d0ff'); c.restore();
    } else {
      hairFront(c, look, hs, H);
      if (look.hat) { const h = look.hat; bb(c, 10, -6, 52, 30);
        if (h.kind === 'wizard') cel(c, () => { c.beginPath(); c.moveTo(10, 22); c.quadraticCurveTo(36, 16, 62, 22); c.quadraticCurveTo(52, 24, 46, 19); c.quadraticCurveTo(48, 0, 60, -4); c.quadraticCurveTo(36, -6, 28, 19); c.quadraticCurveTo(20, 24, 10, 22); c.closePath(); }, h.color);
        else if (h.kind === 'cap') cel(c, () => { c.beginPath(); c.moveTo(17, 23); c.quadraticCurveTo(18, 8, 36, 8); c.quadraticCurveTo(54, 8, 55, 23); c.lineTo(63, 25); c.lineTo(17, 25); c.closePath(); }, h.color);
        else { rr(c, 17, 19, 38, 5, 2); fillStroke(c, h.color, 1.4); }
        if (h.kind === 'wizard') star(c, 41, 8, 3.4, '#ffd23f');
      }
    }
    if (withWeapon && look.weapon && look.weapon.id) { c.save(); c.translate(50, 63 + bob); c.rotate(-.5); c.drawImage(ART.itemCanvas(look.weapon.id, 128), -12, -30, 38, 38); c.restore(); }
  };
  // 머리만 (표정 미리보기·3D 얼굴용)
  ART._head = function (c, look, hair) { c.save(); c.translate(0, 4); const l = Object.assign({}, look, { weapon: null, cape: -1, shield: -1, armor: -1, gloves: -1, boots: -1 }); ART.drawChar(c, l, 0, false); c.restore(); };
  ART.charCanvas = (look, frame = 0, withWeapon = true) => ART.cached('ch' + JSON.stringify(look) + frame + withWeapon, () => ART.make(144, 192, c => { c.scale(2, 2); ART.drawChar(c, look, frame, withWeapon); volumize(c, 144, 192, .35); }));
  ART.charHi = (look, frame = 0) => ART.cached('chh' + JSON.stringify(look) + frame, () => ART.make(216, 288, c => { c.scale(3, 3); ART.drawChar(c, look, frame, false); volumize(c, 216, 288, .3); }));
  ART.charURL = (look, frame = 0) => ART.url('chu' + JSON.stringify(look) + frame, () => ART.charCanvas(look, frame, true));

  /* ---------- 몬스터 (64x64, 2배) ---------- */
  // 사나운 눈: 어두운 눈두덩 + 빛나는 눈동자 + 세로 동공
  const eyes = (c, x, y, r = 3, gap = 8, col = '#ffcf3a') => { for (const dx of gap ? [-gap / 2, gap / 2] : [0]) { const s = dx < 0 ? -1 : 1; c.fillStyle = 'rgba(20,0,10,.55)'; c.beginPath(); c.ellipse(x + dx, y - .3, r * 1.25, r * .95, 0, 0, 7); c.fill(); c.save(); c.shadowColor = col; c.shadowBlur = 4; c.fillStyle = col; c.beginPath(); c.moveTo(x + dx - r, y + r * .1 * s); c.quadraticCurveTo(x + dx, y - r * .9, x + dx + r, y - r * .1 * s); c.quadraticCurveTo(x + dx, y + r * .7, x + dx - r, y + r * .1 * s); c.fill(); c.restore(); c.fillStyle = '#1a0508'; c.beginPath(); c.ellipse(x + dx, y, r * .2, r * .5, 0, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + dx - r * 1.2, y - r * (s > 0 ? .5 : 1.1)); c.lineTo(x + dx + r * 1.2, y - r * (s > 0 ? 1.1 : .5)); c.stroke(); } };
  const MON = {
    slime(c, m, f) { const sq = f ? 2 : 0; c.beginPath(); c.moveTo(10, 54); c.quadraticCurveTo(8 - sq, 24 + sq * 2, 32, 22 + sq * 2); c.quadraticCurveTo(56 + sq, 24 + sq * 2, 54, 54); c.closePath(); const G = c.createRadialGradient(24, 30, 3, 32, 40, 30); G.addColorStop(0, shade(m, .6)); G.addColorStop(.5, m); G.addColorStop(1, shade(m, -.35)); fillStroke(c, G, 2); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(22, 32 + sq, 5, 3, -.5, 0, 7); c.fill(); eyes(c, 32, 40 + sq, 3.4, 12); c.strokeStyle = OUT; c.lineWidth = 1.5; c.beginPath(); c.arc(32, 46 + sq, 3, .3, Math.PI - .3); c.stroke(); },
    beast(c, m, f) { const l = f ? 3 : -3; for (const [x, d] of [[18, l], [26, -l], [40, l], [48, -l]]) { rr(c, x, 42, 6, 14 + d * .3, 3); fillStroke(c, shade(m, -.2), 1.4); } c.beginPath(); c.moveTo(12, 38); c.quadraticCurveTo(2, 30, 6, 22); c.quadraticCurveTo(10, 32, 16, 34); fillStroke(c, m, 1.6); c.beginPath(); c.ellipse(32, 40, 20, 11, 0, 0, 7); fillStroke(c, colGrad(c, m, 0, 28, 0, 52), 1.8); c.beginPath(); c.ellipse(50, 30, 10, 9, 0, 0, 7); fillStroke(c, colGrad(c, m, 0, 20, 0, 40), 1.8); for (const x of [45, 53]) { c.beginPath(); c.moveTo(x - 3, 24); c.lineTo(x, 14); c.lineTo(x + 3, 23); fillStroke(c, m, 1.4); } c.beginPath(); c.ellipse(59, 33, 4, 3, 0, 0, 7); fillStroke(c, shade(m, .3), 1.2); c.fillStyle = OUT; c.beginPath(); c.arc(62, 32, 1.4, 0, 7); c.fill(); eyes(c, 52, 28, 2.2, 0); },
    bat(c, m, f) { const fl = f ? -8 : 4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(32 + s * 6, 32); c.quadraticCurveTo(32 + s * 22, 14 + fl, 32 + s * 30, 22 + fl); c.lineTo(32 + s * 24, 34); c.lineTo(32 + s * 18, 30); c.lineTo(32 + s * 12, 38); c.closePath(); fillStroke(c, colGrad(c, shade(m, -.15), 0, 14, 0, 40), 1.6); } c.beginPath(); c.ellipse(32, 34, 11, 12, 0, 0, 7); fillStroke(c, colGrad(c, m, 0, 22, 0, 46), 1.8); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(32 + s * 4, 24); c.lineTo(32 + s * 8, 14); c.lineTo(32 + s * 9, 25); fillStroke(c, m, 1.2); } eyes(c, 32, 32, 2.6, 9); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(29, 39); c.lineTo(30, 43); c.lineTo(31, 39); c.moveTo(33, 39); c.lineTo(34, 43); c.lineTo(35, 39); c.fill(); },
    golem(c, m, f) { const b = f ? 1 : 0; for (const x of [17, 39]) { rr(c, x, 46, 9, 12, 3); fillStroke(c, colGrad(c, shade(m, -.15), x, 0, x + 9, 0), 1.6); } rr(c, 16, 24 + b, 32, 26, 6); fillStroke(c, colGrad(c, m, 16, 24, 48, 50), 2); for (const x of [6, 48]) { rr(c, x, 27 + b, 10, 20, 4); fillStroke(c, colGrad(c, m, x, 0, x + 10, 0), 1.6); } rr(c, 22, 8 + b, 20, 18, 5); fillStroke(c, colGrad(c, m, 22, 8, 42, 26), 1.8); c.fillStyle = '#ffd84a'; c.shadowColor = '#ffd84a'; c.shadowBlur = 5; c.fillRect(26, 15 + b, 4, 3); c.fillRect(34, 15 + b, 4, 3); c.shadowBlur = 0; c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(24, 32); c.lineTo(30, 38); c.lineTo(28, 44); c.moveTo(40, 30); c.lineTo(36, 36); c.stroke(); },
    bug(c, m, f) { const l = f ? 2 : -2; c.strokeStyle = OUT; c.lineWidth = 2; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(28 + i * 6, 44); c.lineTo(28 + i * 6 + s * 4 + l, 54); c.stroke(); } c.beginPath(); c.moveTo(14, 42); c.quadraticCurveTo(2, 28, 10, 14); c.quadraticCurveTo(16, 10, 18, 16); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); c.strokeStyle = m; c.lineWidth = 3.6; c.stroke(); c.beginPath(); c.moveTo(18, 16); c.lineTo(22, 11); c.lineTo(20, 19); fillStroke(c, '#ffe36b', 1); c.beginPath(); c.ellipse(32, 42, 16, 9, 0, 0, 7); fillStroke(c, colGrad(c, m, 0, 33, 0, 51), 1.8); c.beginPath(); c.ellipse(48, 40, 7, 6, 0, 0, 7); fillStroke(c, m, 1.6); for (const y of [34, 46]) { c.beginPath(); c.ellipse(57, y, 5, 3, 0, 0, 7); fillStroke(c, shade(m, -.1), 1.3); } eyes(c, 50, 38, 1.8, 5); },
    ghost(c, m, f) { const b = f ? -2 : 0; c.beginPath(); c.moveTo(14, 52 + b); c.lineTo(14, 28 + b); c.quadraticCurveTo(14, 8 + b, 32, 8 + b); c.quadraticCurveTo(50, 8 + b, 50, 28 + b); c.lineTo(50, 52 + b); for (let i = 0; i < 4; i++) c.quadraticCurveTo(46 - i * 9, 58 + b, 41 - i * 9, 52 + b); c.closePath(); c.globalAlpha = .9; const G = c.createLinearGradient(0, 8, 0, 56); G.addColorStop(0, shade(m, .5)); G.addColorStop(1, shade(m, -.2)); fillStroke(c, G, 1.8); c.globalAlpha = 1; c.fillStyle = OUT; for (const x of [25, 39]) { c.beginPath(); c.ellipse(x, 28 + b, 3, 5, 0, 0, 7); c.fill(); } c.beginPath(); c.ellipse(32, 40 + b, 3, 4, 0, 0, 7); c.fill(); },
    dragon(c, m, f) { const w = f ? -6 : 2; c.beginPath(); c.moveTo(26, 28); c.quadraticCurveTo(14, 4 + w, 2, 10 + w); c.lineTo(10, 22); c.lineTo(4, 26); c.lineTo(20, 34); fillStroke(c, colGrad(c, shade(m, .2), 0, 4, 0, 34), 1.6); c.beginPath(); c.moveTo(14, 46); c.quadraticCurveTo(0, 48, 4, 38); fillStroke(c, m, 1.6); c.beginPath(); c.ellipse(30, 42, 17, 11, 0, 0, 7); fillStroke(c, colGrad(c, m, 0, 30, 0, 54), 1.8); c.beginPath(); c.ellipse(30, 46, 10, 6, 0, 0, 7); c.fillStyle = shade(m, .45); c.fill(); for (const x of [22, 36]) { rr(c, x, 48, 6, 9, 3); fillStroke(c, shade(m, -.2), 1.3); } c.beginPath(); c.ellipse(48, 28, 11, 9, 0, 0, 7); fillStroke(c, colGrad(c, m, 0, 18, 0, 38), 1.8); for (const x of [44, 50]) { c.beginPath(); c.moveTo(x, 20); c.lineTo(x - 2, 10); c.lineTo(x + 3, 19); fillStroke(c, '#f5ecd0', 1.2); } eyes(c, 51, 26, 2.2, 0); c.fillStyle = '#ff6a2a'; c.beginPath(); c.arc(58, 32, 1.4, 0, 7); c.fill(); },
    mushroom(c, m, f) { const b = f ? 1 : 0; for (const x of [24, 36]) { rr(c, x, 50, 6, 6, 3); fillStroke(c, '#c9a27a', 1.3); } rr(c, 22, 32 + b, 20, 22, 8); fillStroke(c, colGrad(c, '#f5ead2', 22, 0, 42, 0), 1.8); eyes(c, 32, 40 + b, 2.4, 8); c.strokeStyle = OUT; c.lineWidth = 1.4; c.beginPath(); c.arc(32, 45 + b, 2.6, .3, Math.PI - .3); c.stroke(); c.beginPath(); c.moveTo(8, 34 + b); c.quadraticCurveTo(10, 8 + b, 32, 8 + b); c.quadraticCurveTo(54, 8 + b, 56, 34 + b); c.quadraticCurveTo(32, 28, 8, 34 + b); fillStroke(c, colGrad(c, m, 0, 8, 0, 34), 1.8); c.fillStyle = '#fff6e8'; for (const [x, y, r] of [[22, 18, 4], [38, 14, 3.2], [46, 24, 3], [16, 28, 2.6]]) { c.beginPath(); c.arc(x, y + b, r, 0, 7); c.fill(); } },
    crab(c, m, f) { const cl = f ? -3 : 0; c.strokeStyle = OUT; c.lineWidth = 2.2; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(32 + s * (8 + i * 4), 44); c.lineTo(32 + s * (16 + i * 5), 54); c.stroke(); } c.beginPath(); c.ellipse(32, 40, 20, 12, 0, 0, 7); fillStroke(c, colGrad(c, m, 0, 28, 0, 52), 2); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(32 + s * 16, 34); c.lineTo(32 + s * 22, 22 + cl); c.strokeStyle = OUT; c.lineWidth = 4; c.stroke(); c.beginPath(); c.arc(32 + s * 24, 18 + cl, 6, s > 0 ? Math.PI * .7 : -Math.PI * .3, s > 0 ? Math.PI * 2.3 : Math.PI * 1.3); c.lineTo(32 + s * 24, 18 + cl); fillStroke(c, colGrad(c, m, 0, 10, 0, 26), 1.6); } for (const x of [26, 38]) { c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 30); c.lineTo(x, 22); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, 21, 3, 0, 7); c.fill(); c.stroke(); c.fillStyle = OUT; c.beginPath(); c.arc(x, 21, 1.3, 0, 7); c.fill(); } },
    skeleton(c, m, f) { const l = f ? 2 : -2; c.strokeStyle = OUT; c.lineWidth = 4.2; for (const [x0, x1] of [[28, 24 + l], [36, 40 - l]]) { c.beginPath(); c.moveTo(x0, 44); c.lineTo(x1, 58); c.stroke(); } c.strokeStyle = m; c.lineWidth = 2.4; for (const [x0, x1] of [[28, 24 + l], [36, 40 - l]]) { c.beginPath(); c.moveTo(x0, 44); c.lineTo(x1, 58); c.stroke(); } rr(c, 24, 28, 16, 17, 5); fillStroke(c, 'rgba(0,0,0,.15)', 1.4); c.strokeStyle = m; c.lineWidth = 2.2; for (let y = 31; y < 43; y += 4) { c.beginPath(); c.moveTo(25, y); c.quadraticCurveTo(32, y + 2, 39, y); c.stroke(); } c.beginPath(); c.moveTo(32, 28); c.lineTo(32, 45); c.stroke(); c.beginPath(); c.moveTo(40, 31); c.lineTo(50, 22); c.strokeStyle = OUT; c.lineWidth = 3.6; c.stroke(); c.save(); c.translate(52, 18); c.rotate(.8); rr(c, -1.6, -14, 3.2, 16, 1); fillStroke(c, '#b8c0cc', 1); c.restore(); c.beginPath(); c.arc(32, 18, 11, 0, 7); fillStroke(c, colGrad(c, m, 21, 7, 43, 29), 1.8); c.fillStyle = OUT; for (const x of [27, 37]) { c.beginPath(); c.arc(x, 18, 3, 0, 7); c.fill(); } c.fillStyle = '#ff4d4d'; for (const x of [27, 37]) { c.beginPath(); c.arc(x, 18, 1, 0, 7); c.fill(); } c.fillStyle = OUT; c.fillRect(29, 25, 6, 2); },
    robot(c, m, f) { const b = f ? 1 : 0; for (const x of [20, 44]) { c.beginPath(); c.arc(x, 54, 5, 0, 7); fillStroke(c, '#3a3f4a', 1.6); } rr(c, 14, 30 + b, 36, 22, 5); fillStroke(c, colGrad(c, m, 14, 30, 50, 52), 2); rr(c, 22, 36 + b, 20, 10, 2); c.fillStyle = '#1a2030'; c.fill(); c.fillStyle = '#5affd0'; for (let i = 0; i < 4; i++) c.fillRect(24 + i * 5, 41 + b - (i % 2) * 2, 3, 2 + (i % 2) * 2); rr(c, 20, 10 + b, 24, 18, 4); fillStroke(c, colGrad(c, m, 20, 10, 44, 28), 1.8); rr(c, 23, 15 + b, 18, 7, 3); c.fillStyle = '#1a2030'; c.fill(); c.fillStyle = '#ff4d4d'; c.shadowColor = '#ff4d4d'; c.shadowBlur = 5; c.fillRect(26 + (f ? 6 : 0), 17 + b, 6, 3); c.shadowBlur = 0; c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); c.moveTo(32, 10 + b); c.lineTo(32, 3 + b); c.stroke(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(32, 3 + b, 2.4, 0, 7); c.fill(); c.stroke(); },
    tree(c, m, f) { rr(c, 22, 30, 20, 28, 5); fillStroke(c, colGrad(c, '#7a5232', 22, 0, 42, 0), 1.8); for (const [x, y, r] of [[20, 22, 13], [44, 22, 13], [32, 12, 15]]) { c.beginPath(); c.arc(x, y + (f ? 1 : 0), r, 0, 7); fillStroke(c, colGrad(c, m, x - r, y - r, x + r, y + r), 1.8); } c.fillStyle = '#ffe36b'; c.shadowColor = '#ffe36b'; c.shadowBlur = 6; for (const x of [27, 37]) { c.beginPath(); c.arc(x, 40, 2.6, 0, 7); c.fill(); } c.shadowBlur = 0; c.strokeStyle = OUT; c.lineWidth = 1.8; c.beginPath(); c.arc(32, 50, 4, Math.PI + .3, -.3); c.stroke(); },
    omega(c, m, f) { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + (f ? .2 : 0); c.beginPath(); c.moveTo(32 + Math.cos(a) * 14, 32 + Math.sin(a) * 14); c.quadraticCurveTo(32 + Math.cos(a + .4) * 28, 32 + Math.sin(a + .4) * 28, 32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30); c.strokeStyle = OUT; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#8a4ad8'; c.lineWidth = 3; c.stroke(); } c.beginPath(); c.arc(32, 32, 18, 0, 7); const G = c.createRadialGradient(28, 28, 2, 32, 32, 18); G.addColorStop(0, '#5a2a8a'); G.addColorStop(1, '#0a0418'); fillStroke(c, G, 2); c.beginPath(); c.ellipse(32, 32, 11, 8, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); const H = c.createRadialGradient(32, 32, 0, 32, 32, 6); H.addColorStop(0, '#000'); H.addColorStop(.6, '#ff2a6a'); H.addColorStop(1, '#8a0030'); c.fillStyle = H; c.beginPath(); c.arc(32, 32, 6, 0, 7); c.fill(); }
  };
  ART.monCanvas = (shape, col, frame = 0, golden = false) => ART.cached('mo' + shape + col + frame + golden, () => ART.make(128, 128, c => { c.scale(2, 2); if (golden) { c.shadowColor = '#ffd23f'; c.shadowBlur = 10; } MON[shape](c, golden ? '#ffd23f' : col, frame); c.shadowBlur = 0; volumize(c, 128, 128, 1); if (golden) { star(c, 10, 10, 5, '#fff'); star(c, 56, 18, 4, '#fff6a8'); } }));
  ART.bossCanvas = (b, frame = 0) => ART.cached('boss' + b.idx + frame, () => ART.make(320, 320, c => {
    c.scale(5, 5); const shape = { tree: 'tree', giant: 'golem', dragon: 'dragon', lord: 'ghost', omega: 'omega' }[b.shape];
    const G = c.createRadialGradient(32, 34, 2, 32, 34, 32); G.addColorStop(0, shade(b.color, .2) + '66'); G.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = G; c.fillRect(0, 0, 64, 64);
    MON[shape](c, b.color, frame); volumize(c, 320, 320, 1);
    if (b.shape === 'lord' || b.shape === 'giant') { c.beginPath(); c.moveTo(22, 10); c.lineTo(24, 2); c.lineTo(28, 7); c.lineTo(32, 0); c.lineTo(36, 7); c.lineTo(40, 2); c.lineTo(42, 10); c.closePath(); fillStroke(c, colGrad(c, '#ffd23f', 0, 0, 0, 10), 1.2); gem(c, 32, 6, 1.8, '#ff3d6e'); }
    if (b.shape === 'giant') { c.strokeStyle = '#ffb02a'; c.lineWidth = 1.4; c.shadowColor = '#ff6a1c'; c.shadowBlur = 4; c.beginPath(); c.moveTo(20, 30); c.lineTo(26, 36); c.lineTo(24, 44); c.moveTo(42, 28); c.lineTo(38, 36); c.stroke(); c.shadowBlur = 0; }
  }));
  ART.bossURL = b => ART.url('bossu' + b.idx, () => ART.bossCanvas(b, 0));

  /* ---------- 맵: 바닥·장식·채집 지점·보물상자 ---------- */
  ART.BIOME = {
    meadow: { g: ['#7fcf5e', '#6fc052', '#8ed96c'], path: '#e3c48a', grass: true, deco: ['tree', 'flower', 'flower', 'bush'] },
    forest: { g: ['#4f9a45', '#458c3c', '#5aa84e'], path: '#b48d5e', grass: true, deco: ['tree', 'pine', 'tree', 'mush'] },
    mine: { g: ['#8a7f72', '#7d7366', '#958a7c'], path: '#6b6156', deco: ['rock', 'rock', 'torch', 'crys'] },
    desert: { g: ['#ecd08e', '#e3c47e', '#f2da9c'], path: '#d8b56e', deco: ['cactus', 'rock', 'bone', 'cactus'] },
    swamp: { g: ['#5f7a4f', '#556e47', '#6a8758'], path: '#4a5a3a', water: '#3f6a5a', grass: true, deco: ['reed', 'mush', 'tree', 'reed'] },
    snow: { g: ['#eef5ff', '#e2ecf8', '#f8fbff'], path: '#cfdcec', deco: ['pine', 'pine', 'rock', 'snowman'] },
    volcano: { g: ['#4a2e28', '#3f2621', '#55362f'], path: '#2e1c18', water: '#ff6a1c', deco: ['rock', 'rock', 'torch', 'crys'] },
    crystal: { g: ['#3d3570', '#363063', '#463d80'], path: '#2c2652', deco: ['crys', 'crys', 'rock', 'mush'] },
    sky: { g: ['#bfe6a6', '#aedb92', '#cdeeb6'], path: '#f0ead6', grass: true, deco: ['pillar', 'flower', 'tree', 'cloud'] },
    abyss: { g: ['#2a1a40', '#231636', '#32204a'], path: '#1a1028', water: '#5a2a9a', deco: ['crys', 'rock', 'pillar', 'crys'] },
    mushroom: { g: ['#6aa86a', '#5e9a5e', '#78b878'], path: '#c9a27a', grass: true, deco: ['bigmush', 'mush', 'bigmush', 'flower'] },
    beach: { g: ['#f3dfa6', '#ead396', '#f8e8b8'], path: '#e0c27a', water: '#4ab8e8', deco: ['palm', 'coral', 'palm', 'barrel'] },
    castle: { g: ['#5a566a', '#4e4a5e', '#646076'], path: '#3e3a4e', deco: ['grave', 'torch', 'pillar', 'grave'] },
    candy: { g: ['#ffd1e8', '#ffc4e0', '#ffe0ef'], path: '#fff2f8', water: '#ff8ac8', deco: ['lolli', 'cane', 'lolli', 'cane'] },
    factory: { g: ['#7a7f8a', '#6e737e', '#868b96'], path: '#4a4f5a', water: '#3a3f4a', deco: ['gear', 'barrel', 'pipe', 'gear'] }
  };
  const DECO = {
    tree(c) { rr(c, 21, 40, 7, 18, 3); fillStroke(c, colGrad(c, '#8a5a32', 21, 0, 28, 0), 1.4); for (const [x, y, r, col] of [[14, 34, 10, '#3f9a45'], [34, 34, 10, '#3a8f40'], [24, 22, 13, '#4fae4a'], [24, 34, 11, '#45a346']]) { c.beginPath(); c.arc(x, y, r, 0, 7); fillStroke(c, colGrad(c, col, x - r, y - r, x + r, y + r), 1.5); } c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(20, 18, 5, 0, 7); c.fill(); },
    pine(c, snow) { rr(c, 21, 46, 6, 12, 2); fillStroke(c, '#7a5232', 1.3); for (const [y, w] of [[48, 20], [36, 16], [24, 11]]) { c.beginPath(); c.moveTo(24 - w, y); c.lineTo(24, y - 18); c.lineTo(24 + w, y); c.closePath(); fillStroke(c, colGrad(c, '#2f7a4a', 0, y - 18, 0, y), 1.5); } },
    rock(c) { MATD.stone(c.save() || c, '#8d8780'); },
    flower(c) { for (const [x, y, col] of [[14, 52, '#ff7aa8'], [26, 55, '#ffe14d'], [36, 50, '#ffffff']]) { c.strokeStyle = '#3f8f45'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 6); c.stroke(); for (let i = 0; i < 5; i++) { const a = i * 1.26; c.beginPath(); c.arc(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 2.2, 0, 7); c.fillStyle = col; c.fill(); } c.fillStyle = '#ffb02a'; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); } },
    bush(c) { for (const [x, y, r] of [[16, 50, 9], [32, 50, 9], [24, 44, 10]]) { c.beginPath(); c.arc(x, y, r, 0, 7); fillStroke(c, colGrad(c, '#4fae4a', x - r, y - r, x + r, y + r), 1.4); } c.fillStyle = '#ff4d6d'; for (const [x, y] of [[18, 46], [28, 42], [32, 52]]) { c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); } },
    mush(c) { rr(c, 20, 46, 8, 10, 3); fillStroke(c, '#f5ead2', 1.3); c.beginPath(); c.moveTo(12, 48); c.quadraticCurveTo(14, 34, 24, 34); c.quadraticCurveTo(34, 34, 36, 48); c.closePath(); fillStroke(c, colGrad(c, '#e0503c', 0, 34, 0, 48), 1.4); c.fillStyle = '#fff'; c.beginPath(); c.arc(20, 40, 2, 0, 7); c.arc(29, 42, 1.6, 0, 7); c.fill(); },
    bigmush(c) { rr(c, 18, 34, 12, 24, 4); fillStroke(c, colGrad(c, '#f5ead2', 18, 0, 30, 0), 1.5); c.beginPath(); c.moveTo(2, 38); c.quadraticCurveTo(4, 12, 24, 12); c.quadraticCurveTo(44, 12, 46, 38); c.quadraticCurveTo(24, 32, 2, 38); fillStroke(c, colGrad(c, '#b04ad0', 0, 12, 0, 38), 1.6); c.fillStyle = '#fff'; for (const [x, y, r] of [[14, 24, 3], [28, 18, 3.6], [36, 28, 2.6]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } },
    torch(c) { rr(c, 22, 30, 4, 28, 1); fillStroke(c, '#5a3a22', 1.2); const G = c.createRadialGradient(24, 26, 0, 24, 26, 16); G.addColorStop(0, 'rgba(255,200,80,.7)'); G.addColorStop(1, 'rgba(255,120,0,0)'); c.fillStyle = G; c.beginPath(); c.arc(24, 26, 16, 0, 7); c.fill(); c.beginPath(); c.moveTo(24, 16); c.quadraticCurveTo(31, 26, 24, 31); c.quadraticCurveTo(17, 26, 24, 16); c.fillStyle = '#ffb02a'; c.fill(); c.beginPath(); c.moveTo(24, 21); c.quadraticCurveTo(27, 27, 24, 30); c.quadraticCurveTo(21, 27, 24, 21); c.fillStyle = '#fff6a8'; c.fill(); },
    crys(c) { c.shadowColor = '#9be7ff'; c.shadowBlur = 8; for (const [x, h, col] of [[14, 18, '#9be7ff'], [24, 28, '#c69bff'], [34, 20, '#9be7ff']]) { c.beginPath(); c.moveTo(x - 5, 58); c.lineTo(x - 3, 58 - h); c.lineTo(x, 54 - h - 6); c.lineTo(x + 3, 58 - h); c.lineTo(x + 5, 58); c.closePath(); fillStroke(c, colGrad(c, col, x - 5, 0, x + 5, 0), 1.3); } c.shadowBlur = 0; },
    cactus(c) { for (const [x, y, w, h] of [[19, 22, 10, 36], [8, 32, 7, 14], [33, 26, 7, 16]]) { rr(c, x, y, w, h, w / 2); fillStroke(c, colGrad(c, '#4f9a4a', x, 0, x + w, 0), 1.4); } c.fillStyle = '#4f9a4a'; c.fillRect(12, 42, 8, 5); c.fillRect(28, 38, 6, 5); c.fillStyle = '#ff7aa8'; c.beginPath(); c.arc(24, 21, 3, 0, 7); c.fill(); },
    bone(c) { c.translate(24, 50); MATD.bone(c, '#f0e8d0'); },
    reed(c) { c.strokeStyle = '#4f7a3a'; c.lineWidth = 2; for (const x of [16, 22, 28, 33]) { c.beginPath(); c.moveTo(x, 58); c.quadraticCurveTo(x + 2, 44, x - 1, 30 + (x % 3) * 4); c.stroke(); } c.fillStyle = '#7a5232'; for (const x of [16, 28]) { rr(c, x - 2, 30, 4, 10, 2); c.fill(); } },
    snowman(c) { for (const [y, r] of [[48, 11], [30, 8]]) { c.beginPath(); c.arc(24, y, r, 0, 7); fillStroke(c, colGrad(c, '#ffffff', 0, y - r, 0, y + r), 1.4); } c.fillStyle = OUT; c.beginPath(); c.arc(21, 28, 1.3, 0, 7); c.arc(27, 28, 1.3, 0, 7); c.fill(); c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(24, 31); c.lineTo(31, 32); c.lineTo(24, 33); c.fill(); c.fillStyle = '#c0392b'; c.fillRect(16, 37, 16, 3); },
    pillar(c) { rr(c, 16, 20, 16, 38, 2); fillStroke(c, colGrad(c, '#e9e2cf', 16, 0, 32, 0), 1.4); rr(c, 12, 16, 24, 6, 2); fillStroke(c, '#f5efe0', 1.3); rr(c, 12, 54, 24, 5, 2); fillStroke(c, '#d8d0bc', 1.3); c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1; for (const x of [20, 24, 28]) { c.beginPath(); c.moveTo(x, 22); c.lineTo(x, 54); c.stroke(); } },
    cloud(c) { c.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y, r] of [[14, 50, 8], [24, 46, 10], [34, 50, 8]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } },
    palm(c) { c.beginPath(); c.moveTo(22, 58); c.quadraticCurveTo(18, 40, 26, 20); c.lineTo(30, 20); c.quadraticCurveTo(24, 40, 28, 58); c.closePath(); fillStroke(c, colGrad(c, '#b07a45', 18, 0, 30, 0), 1.4); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .7; c.beginPath(); c.moveTo(28, 20); c.quadraticCurveTo(28 + Math.cos(a) * 14, 14 + Math.sin(a) * 10, 28 + Math.cos(a) * 22, 22 + Math.sin(a) * 6 + 6); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#3fae5a'; c.lineWidth = 4; c.stroke(); } c.fillStyle = '#6b4a2b'; c.beginPath(); c.arc(26, 22, 3, 0, 7); c.arc(31, 23, 3, 0, 7); c.fill(); },
    coral(c) { c.strokeStyle = '#ff6a8a'; c.lineWidth = 4; c.lineCap = 'round'; for (const [x, a] of [[24, 0], [24, -.6], [24, .6], [18, -.3], [30, .3]]) { c.beginPath(); c.moveTo(x, 58); c.lineTo(x + Math.sin(a) * 16, 58 - Math.cos(a) * 20); c.stroke(); } },
    barrel(c) { rr(c, 12, 34, 24, 24, 6); fillStroke(c, colGrad(c, '#9a6234', 12, 0, 36, 0), 1.5); c.fillStyle = '#5a5f6a'; c.fillRect(12, 39, 24, 3); c.fillRect(12, 50, 24, 3); },
    grave(c) { c.beginPath(); c.moveTo(14, 58); c.lineTo(14, 34); c.quadraticCurveTo(24, 22, 34, 34); c.lineTo(34, 58); c.closePath(); fillStroke(c, colGrad(c, '#9a9eaa', 14, 0, 34, 0), 1.5); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(24, 34); c.lineTo(24, 48); c.moveTo(19, 39); c.lineTo(29, 39); c.stroke(); },
    lolli(c) { rr(c, 22, 32, 3, 26, 1); fillStroke(c, '#fff', 1.2); c.beginPath(); c.arc(23.5, 26, 11, 0, 7); fillStroke(c, '#ff7ab8', 1.5); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.beginPath(); for (let a = 0; a < 14; a += .3) c.lineTo(23.5 + Math.cos(a) * a * .7, 26 + Math.sin(a) * a * .7); c.stroke(); },
    cane(c) { c.beginPath(); c.moveTo(24, 58); c.lineTo(24, 26); c.arc(30, 26, 6, Math.PI, 0); c.strokeStyle = OUT; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); c.setLineDash([4, 4]); c.strokeStyle = '#ff3d5a'; c.stroke(); c.setLineDash([]); },
    gear(c) { c.save(); c.translate(24, 44); c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 11 : 14; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); fillStroke(c, colGrad(c, '#9aa6b4', -14, -14, 14, 14), 1.5); c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fillStyle = '#3a3f4a'; c.fill(); c.restore(); },
    pipe(c) { rr(c, 10, 22, 8, 36, 2); fillStroke(c, colGrad(c, '#8a9aaa', 10, 0, 18, 0), 1.4); rr(c, 10, 22, 28, 8, 2); fillStroke(c, colGrad(c, '#8a9aaa', 0, 22, 0, 30), 1.4); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(40, 20, 3, 0, 7); c.arc(44, 15, 2, 0, 7); c.fill(); }
  };
  DECO.rock = c => { c.translate(24, 46); MATD.stone(c, '#8d8780'); };
  DECO.bone = c => { c.translate(24, 50); MATD.bone(c, '#f0e8d0'); };
  ART.decoCanvas = (kind, biome) => ART.cached('de' + kind + biome, () => ART.make(96, 120, c => { c.scale(2, 2); c.translate(0, 2); (kind === 'pine' && biome === 'snow') ? (DECO.pine(c), c.fillStyle = '#fff', c.beginPath(), c.moveTo(20, 10), c.lineTo(24, 6), c.lineTo(28, 10), c.fill()) : DECO[kind](c); }));
  ART.nodeCanvas = (kind, rockCol, accent, ready) => ART.cached('nd' + kind + rockCol + accent + ready, () => ART.make(96, 96, c => {
    c.scale(2, 2); c.globalAlpha = ready ? 1 : .4;
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(24, 42, 16, 4, 0, 0, 7); c.fill();
    if (kind === 'm') { c.save(); c.translate(24, 32); MATD.stone(c, rockCol); c.restore(); if (ready) { c.shadowColor = accent; c.shadowBlur = 6; for (const [x, y, s] of [[16, 26, 5], [30, 22, 6], [26, 32, 4]]) { c.beginPath(); c.moveTo(x, y - s * 1.4); c.lineTo(x + s * .6, y); c.lineTo(x, y + s * .4); c.lineTo(x - s * .6, y); c.closePath(); fillStroke(c, colGrad(c, accent, x - s, y - s, x + s, y + s), 1); } c.shadowBlur = 0; } }
    else { for (const [x, y, r] of [[16, 34, 8], [32, 34, 8], [24, 28, 9]]) { c.beginPath(); c.arc(x, y, r, 0, 7); fillStroke(c, colGrad(c, '#4fae4a', x - r, y - r, x + r, y + r), 1.4); } if (ready) { c.shadowColor = accent; c.shadowBlur = 5; for (const [x, y] of [[18, 28], [28, 24], [30, 34], [20, 36]]) { c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fillStyle = accent; c.fill(); c.strokeStyle = OUT; c.lineWidth = .8; c.stroke(); } c.shadowBlur = 0; } }
  }));
  ART.chestCanvas = open => ART.cached('chest' + open, () => ART.make(96, 96, c => {
    c.scale(2, 2); c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(24, 42, 15, 4, 0, 0, 7); c.fill();
    if (open) { const G = c.createRadialGradient(24, 22, 0, 24, 22, 20); G.addColorStop(0, 'rgba(255,240,150,.9)'); G.addColorStop(1, 'rgba(255,200,0,0)'); c.fillStyle = G; c.fillRect(0, 0, 48, 40); }
    rr(c, 10, 24, 28, 17, 3); fillStroke(c, colGrad(c, '#a8693a', 10, 0, 38, 0), 1.6);
    if (open) { c.beginPath(); c.moveTo(10, 24); c.lineTo(14, 12); c.lineTo(42, 12); c.lineTo(38, 24); c.closePath(); fillStroke(c, colGrad(c, '#8a5a32', 0, 12, 0, 24), 1.5); }
    else { c.beginPath(); c.moveTo(10, 25); c.quadraticCurveTo(10, 14, 24, 14); c.quadraticCurveTo(38, 14, 38, 25); c.closePath(); fillStroke(c, colGrad(c, '#b8794a', 0, 14, 0, 25), 1.5); }
    c.fillStyle = '#ffd23f'; c.fillRect(10, 24, 28, 3); c.fillRect(22, open ? 24 : 14, 4, open ? 17 : 27); c.strokeStyle = OUT; c.lineWidth = .8; c.strokeRect(22, open ? 24 : 14, 4, open ? 17 : 27); rr(c, 21, 26, 6, 6, 1); fillStroke(c, '#ffe36b', 1);
  }));
  // 하단 메뉴 아이콘 (48x48)
  const NAV = {
    explore(c, col) { c.beginPath(); c.arc(24, 24, 15, 0, 7); fillStroke(c, colGrad(c, '#f4e4c1', 0, 9, 0, 39), 2); c.beginPath(); c.moveTo(24, 12); c.lineTo(29, 24); c.lineTo(24, 36); c.lineTo(19, 24); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke(); c.beginPath(); c.moveTo(24, 24); c.lineTo(29, 24); c.lineTo(24, 36); c.fillStyle = '#c0394b'; c.fill(); },
    alch(c, col) { c.beginPath(); c.moveTo(19, 8); c.lineTo(29, 8); c.lineTo(29, 18); c.lineTo(38, 36); c.quadraticCurveTo(39, 41, 34, 41); c.lineTo(14, 41); c.quadraticCurveTo(9, 41, 10, 36); c.lineTo(19, 18); c.closePath(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill(); c.save(); c.clip(); c.fillStyle = col; c.fillRect(0, 26, 48, 20); c.restore(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke(); },
    bag(c, col) { rr(c, 10, 16, 28, 25, 6); fillStroke(c, colGrad(c, '#a8693a', 10, 0, 38, 0), 2); c.beginPath(); c.arc(24, 16, 7, Math.PI, 0); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke(); rr(c, 19, 24, 10, 7, 2); fillStroke(c, col, 1.4); },
    town(c, col) { rr(c, 12, 22, 24, 19, 2); fillStroke(c, colGrad(c, '#f4e4c1', 0, 22, 0, 41), 2); c.beginPath(); c.moveTo(8, 24); c.lineTo(24, 9); c.lineTo(40, 24); c.closePath(); fillStroke(c, col, 2); rr(c, 20, 30, 8, 11, 1); fillStroke(c, '#8a5a32', 1.4); },
    online(c, col) { for (const [x, cc] of [[17, '#4f7fd6'], [31, '#e7739a']]) { c.beginPath(); c.arc(x, 18, 6, 0, 7); fillStroke(c, '#ffdcc0', 1.6); rr(c, x - 8, 26, 16, 14, 6); fillStroke(c, cc, 1.6); } star(c, 24, 9, 5, col); },
    book(c, col) { rr(c, 10, 9, 28, 32, 3); fillStroke(c, colGrad(c, col, 10, 9, 38, 41), 2); c.fillStyle = '#f4ead2'; c.fillRect(34, 11, 3, 28); gem(c, 24, 24, 6, '#35d0ff'); }
  };
  ART.navURL = (k, col) => ART.url('nav' + k + col, () => ART.make(48, 48, c => NAV[k](c, col)));
  ART.cauldronURL = col => ART.url('caul' + col, () => ART.make(240, 200, c => { c.scale(2, 2);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(60, 94, 44, 6, 0, 0, 7); c.fill();
    for (const x of [34, 86]) { c.beginPath(); c.moveTo(x, 80); c.lineTo(x + (x < 60 ? -6 : 6), 96); c.strokeStyle = OUT; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#4a3d56'; c.lineWidth = 4; c.stroke(); }
    c.beginPath(); c.moveTo(14, 40); c.quadraticCurveTo(12, 92, 60, 92); c.quadraticCurveTo(108, 92, 106, 40); c.closePath(); fillStroke(c, colGrad(c, '#4a3d56', 14, 40, 106, 92), 2.4);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(34, 60, 6, 16, -.3, 0, 7); c.fill();
    c.beginPath(); c.ellipse(60, 40, 48, 12, 0, 0, 7); fillStroke(c, '#5a4b66', 2.2);
    const G = c.createRadialGradient(56, 38, 2, 60, 40, 42); G.addColorStop(0, shade(col, .6)); G.addColorStop(.6, col); G.addColorStop(1, shade(col, -.3)); c.beginPath(); c.ellipse(60, 40, 41, 8.5, 0, 0, 7); c.fillStyle = G; c.fill();
    c.fillStyle = shade(col, .5); for (const [x, y, r] of [[44, 38, 4], [70, 40, 3], [58, 36, 2.4]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  }));
  ART.faceURL = (look, face) => ART.url('fc' + look.g + (look.hair || '') + (look.hs || 0) + face, () => ART.make(96, 96, c => { c.scale(2, 2); c.translate(24, 27); c.scale(1.25, 1.25); c.translate(-36, -34); ART._head(c, Object.assign({}, look, { face })); }));
})(window.A);
