/* LPC 캐릭터 조립기: 몸·머리·얼굴·머리카락·옷·갑옷·투구·망토·방패·무기 조각을 겹쳐 2.5D 도트 캐릭터를 만든다.
   그림: Liberated Pixel Cup / Universal LPC Spritesheet (CC-BY-SA 3.0 · GPL 3.0 · OGA-BY, 만든 사람 CREDITS-LPC.csv)
   방향 줄: 0=위, 1=왼쪽, 2=아래(정면), 3=오른쪽. 한 칸 64px(큰 무기 휘두르기는 128/192px, 가운데 맞춤). */
(function (A) {
  'use strict';
  const D = window.LPC; if (!D) return;
  const L = A.LPCR = { ready: false, FC: D.fc };
  const imgs = {}; let pending = 0;
  // 모든 조각 그림 불러오기 (data URI라 file://에서도 색 바꾸기 됨)
  for (const k in D.L) D.L[k].layers.forEach((ly, i) => { for (const an in ly.img) { const im = new Image(); pending++; im.onload = im.onerror = () => { if (--pending === 0) { L.ready = true; A.emit && A.emit('lpcready'); } }; im.src = ly.img[an][0]; imgs[k + '|' + i + '|' + an] = im; } });
  const hex = h => { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  // 색 이름 목록 (게임 안 선택지)
  L.HAIRS = ['dark_brown', 'black', 'blonde', 'redhead', 'chestnut', 'white', 'pink', 'blue', 'green', 'purple', 'gold', 'gray'];
  L.hairCol = n => { const p = D.pal.hair[n] || D.pal.hair.dark_brown; return p[Math.min(3, p.length - 1)]; };
  // 재질 색 바꾸기: 기본 색 줄(base ramp) → 원하는 색 줄
  const recCache = {};
  function recolor(im, mat, to) {
    if (!mat || !to || !D.pal[mat] || !D.pal[mat][to] || to === D.pal[mat]._base) return im;
    const key = im.src.length + im.src.slice(-40) + mat + to; if (recCache[key]) return recCache[key];
    const from = D.pal[mat][D.pal[mat]._base].map(hex), dst = D.pal[mat][to].map(hex);
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    try {
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; for (let j = 0; j < from.length; j++) { const f = from[j]; if (p[i] === f[0] && p[i + 1] === f[1] && p[i + 2] === f[2]) { const t = dst[Math.min(j, dst.length - 1)]; p[i] = t[0]; p[i + 1] = t[1]; p[i + 2] = t[2]; break; } } }
      x.putImageData(d, 0, 0);
    } catch (e) { return im; }
    return recCache[key] = c;
  }
  // 등급 → 금속/천 색
  const METAL = ['iron', 'bronze', 'copper', 'brass', 'steel', 'silver', 'ceramic', 'gold', 'gold'];
  const CAPE = ['gray', 'brown', 'forest', 'blue', 'navy', 'purple', 'red', 'yellow', 'rose'];
  const HELMS = ['mail', 'nasal', 'kettle', 'norman', 'bascinet', 'barbuta', 'armet', 'greathelm', 'horned'];
  const WEAP = { sword: ['arming', 'saber', 'katana', 'scimitar', 'rapier'], greatsword: ['longsword', 'longsword', 'glowsword'], dagger: ['dagger'], spear: ['spear', 'longspear', 'trident', 'halberd', 'dragonspear'], axe: ['waraxe'], hammer: ['mace', 'flail'], bow: ['bow', 'recurve', 'greatbow'], crossbow: ['crossbow'], staff: ['simple', 'gnarled', 'crystal', 'diamond'], tome: ['simple'], scythe: ['scythe', 'halberd'], whip: ['flail'], gauntlet: [], gun: ['slingshot'] };
  // 무기 그림에 들어 있는 동작만 써야 무기가 사라지지 않음 (석궁·지팡이는 찌르기 그림뿐)
  L.ANIM_OF = cat => ({ bow: 'shoot', crossbow: 'thrust', gun: 'shoot', spear: 'thrust', staff: 'thrust', tome: 'spellcast', dagger: 'thrust' })[cat] || 'slash';
  const FACEMAP = { basic: 'neutral', smile: 'happy', wink: 'happy2', cat: 'blush', tongue: 'happy2', sleepy: 'closing', angry: 'angry', shock: 'shock', smug: 'eyeroll', cry: 'sad', heart: 'blush', star: 'happy', cool: 'look_r', dizzy: 'closed', rainbow: 'happy2' };
  function pushWeapon(P, look) { if (look.weapon && look.weapon.id && A.ITEM && A.ITEM[look.weapon.id]) { const it = A.ITEM[look.weapon.id], list = WEAP[it.cat] || ['arming'], v = (+look.weapon.id.split('_')[2] || 0); if (list.length) { const wk = it.grade >= 6 && list.length > 1 ? list[list.length - 1] : list[v % list.length]; P.push(['w_' + wk, 'metal', METAL[it.grade], it.grade]); } } }
  // look → 조각 목록 [[키, 재질 색]]
  L.parts = function (look) {
    const g = look.g === 'f' ? 'f' : 'm', P = [], gc = v => v != null && v >= 0;
    if (look.mon) { // 사람형 몬스터
      const mb = look.mon; if (mb.body) P.push(['mbody_' + mb.body]); else P.push(['body_m', 'body', mb.skin || 'light']);
      P.push(['mhead_' + mb.head]);
      if (mb.armor != null) { P.push(['plate_m', 'metal', METAL[mb.armor]]); P.push(['platelegs_m', 'metal', METAL[mb.armor]]); } else if (!mb.body) { P.push(['pants_m', 'cloth', 'brown']); }
      if (mb.helm) P.push(['helm_' + mb.helm, 'metal', METAL[mb.armor || 0]]);
      if (mb.weapon) P.push(['w_' + mb.weapon, 'metal', METAL[mb.armor || 0]]); else if (look.weapon) pushWeapon(P, look);
      if (mb.shield) P.push(['shield_round', 'metal', 'iron']);
      return P;
    }
    P.push(['body_' + g, 'body', look.skin || 'light']); P.push(['head_' + g]);
    const fc = 'face_' + (FACEMAP[look.face] || 'neutral') + '_' + g; if (D.L[fc]) P.push([fc]);
    const A_ = look.armor;
    // 다리·신발
    if (gc(A_) && A_ >= 4) P.push(['platelegs_' + g, 'metal', METAL[A_]]); else if (g === 'f' && !gc(A_)) P.push(['skirt_f', 'cloth', look.cloth2 || 'navy']); else P.push(['pants_' + g, 'cloth', gc(A_) ? 'charcoal' : (look.cloth2 || 'brown')]);
    if (gc(look.boots) && look.boots >= 4) P.push(['plateboots_' + g, 'metal', METAL[look.boots]]); else if (gc(look.boots)) P.push(['boots_' + g, 'cloth', ['brown', 'leather', 'walnut', 'black'][look.boots]]); else P.push(['shoes_' + g, 'cloth', 'brown']);
    // 몸통
    if (!gc(A_)) P.push(['shirt_' + g, 'cloth', look.cloth || (g === 'f' ? 'red' : 'blue')]);
    else { P.push(['shirt_' + g, 'cloth', 'white']); if (A_ <= 1) P.push(['leather_' + g]); else if (A_ <= 3) P.push(['chain_' + g, 'metal', METAL[A_]]); else { P.push(['plate_' + g, 'metal', METAL[A_]]); P.push(['platearms_' + g, 'metal', METAL[A_]]); if (A_ >= 6) P.push([(A_ === 8 ? 'legionsh_' : 'pauldron_') + g, 'metal', METAL[A_]]); } }
    if (gc(look.gloves)) P.push(['gloves_' + g, 'metal', METAL[look.gloves]]);
    if (gc(look.cape)) P.push(['cape_' + g, 'cloth', CAPE[look.cape]]);
    // 머리
    if (gc(look.helm)) { P.push(['helm_' + HELMS[look.helm], 'metal', METAL[look.helm]]); if (look.helm >= 7) P.push(['hacc_plumage', 'cloth', look.helm === 8 ? 'purple' : 'red']); }
    else { P.push(['hair_' + g + ((look.hs || 0) % 6), 'hair', look.hair || 'dark_brown']); if (look.hat && look.hat.kind === 'wizard') P.push(['wizard']); }
    if (gc(look.shield)) P.push([look.shield >= 6 ? 'shield_heater' : look.shield >= 3 ? 'shield_kite' : 'shield_round', 'metal', METAL[look.shield]]);
    pushWeapon(P, look);
    return P;
  };
  // 한 동작 전체 시트 조립 (방향 4줄 × 프레임), 칸 크기는 가장 큰 조각에 맞춤
  const sheetCache = new Map();
  L.sheet = function (look, anim) {
    const key = JSON.stringify(look) + anim; let s = sheetCache.get(key); if (s) return s;
    if (!L.ready) return null;
    const n = D.fc[anim], rows = anim === 'hurt' ? 1 : 4, parts = [];
    L.parts(look).forEach(([k, mat, col, glow]) => { const def = D.L[k]; if (!def) return; def.layers.forEach((ly, i) => { const im = imgs[k + '|' + i + '|' + anim]; if (!im || !ly.img[anim] || ![64, 128, 192].includes(ly.img[anim][1])) return; parts.push({ z: ly.z, im: recolor(im, mat || def.mat, col), fs: ly.img[anim][1], glow }); }); });
    parts.sort((a, b) => a.z - b.z);
    const F = Math.max(64, ...parts.map(p => p.fs)); const c = document.createElement('canvas'); c.width = F * n; c.height = F * rows; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    // 무기는 등급만큼 빛나게 (B 파랑 · A 보라 · S 빨강 · SS 금 · SSS 분홍+하늘 두 겹)
    const GC = [null, null, null, '#4aa8ff', '#c06bff', '#ff9a3c', '#ff3d5a', '#ffd23f', '#ff6af0'];
    for (const p of parts) { const o = (F - p.fs) / 2, gl = p.glow != null && p.glow >= 3; const pass = gl ? (p.glow === 8 ? [['#5ae0ff', 7], ['#ff6af0', 5], [null]] : [[GC[p.glow], 2 + p.glow * .8], [null]]) : [[null]];
      for (const [gcol, blur] of pass) { x.save(); if (gcol) { x.shadowColor = gcol; x.shadowBlur = blur; } for (let r = 0; r < rows; r++) for (let f = 0; f < n; f++) x.drawImage(p.im, f * p.fs, r * p.fs, p.fs, p.fs, f * F + o, r * F + o, p.fs, p.fs); x.restore(); } }
    s = { c, F, n, rows }; if (sheetCache.size > 160) sheetCache.delete(sheetCache.keys().next().value); sheetCache.set(key, s); return s;
  };
  // 그리기: (x, y) = 발밑. dir 0위 1왼 2아래 3오른. scale 배율
  L.draw = function (ctx, look, anim, dir, frame, x, y, scale = 1) {
    const s = L.sheet(look, anim) || L.sheet(look, 'walk'); if (!s) return false;
    const r = s.rows === 1 ? 0 : dir, f = Math.floor(frame) % s.n, F = s.F;
    ctx.drawImage(s.c, f * F, r * F, F, F, x - F / 2 * scale, y - (F / 2 + 30) * scale, F * scale, F * scale);
    return true;
  };
  // 초상화 (정면, 64x64) → data URL
  const pCache = {};
  L.portrait = function (look, size = 64) {
    const key = JSON.stringify(look) + size; if (pCache[key]) return pCache[key];
    const s = L.sheet(look, 'walk'); if (!s) return null;
    const c = document.createElement('canvas'); c.width = size; c.height = size; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const o = (s.F - 64) / 2; x.drawImage(s.c, o, 2 * s.F + o, 64, 64, 0, 0, size, size);
    try { return pCache[key] = c.toDataURL(); } catch (e) { return null; }
  };
  // 얼굴만 (머리 부분 확대)
  L.headshot = function (look, size = 48) {
    const key = 'h' + JSON.stringify(look) + size; if (pCache[key]) return pCache[key];
    const s = L.sheet(Object.assign({}, look, { weapon: null, shield: -1, cape: -1 }), 'walk'); if (!s) return null;
    const c = document.createElement('canvas'); c.width = size; c.height = size; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const o = (s.F - 64) / 2; x.drawImage(s.c, o + 16, 2 * s.F + o + 4, 32, 32, 0, 0, size, size);
    try { return pCache[key] = c.toDataURL(); } catch (e) { return null; }
  };
})(window.A);
