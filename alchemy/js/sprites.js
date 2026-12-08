/* 도트 그림 연결: LPC 캐릭터 / Source of Tales 땅·물체·몬스터·아이템 아이콘 (CC-BY-SA 3.0 · GPL 3.0, CREDITS 참고)
   art.js 의 옛 그림 함수(itemURL, matURL, charURL, faceURL, bossURL…)를 도트 그림으로 바꿔 끼운다. 준비 전이면 옛 그림으로. */
(function (A) {
  'use strict';
  const TD = window.TILES, ART = A.ART, L = A.LPCR; if (!TD || !ART) return;
  const SP = A.SPR = { ready: false, img: {} };
  let pend = 0; const done = () => { if (--pend === 0) { SP.ready = true; A.emit && A.emit('sprready'); } };
  const load = (k, src) => { const im = new Image(); pend++; im.onload = im.onerror = done; im.src = src; SP.img[k] = im; };
  for (const k in TD.ter) load('ter_' + k, TD.ter[k]);
  for (const k in TD.obj) load('obj_' + k, TD.obj[k]);
  for (const k in TD.mon) load('mon_' + k, TD.mon[k][0]);
  load('icons', TD.icons);
  A.whenArt = cb => { const ok = () => SP.ready && (!L || L.ready); if (ok()) return cb(); const t = setInterval(() => { if (ok()) { clearInterval(t); cb(); } }, 50); };

  /* ---------- 아이템 아이콘 (746개 중에서 종류·등급별로 고름) ---------- */
  const NAMES = TD.iconNames, IDX = {}; NAMES.forEach((n, i) => IDX[n] = i);
  const RX = {
    sword: /^(Sword\d|SwordBroad|SwordCutlass|SwordFalchion|SwordMedieval$|SwordSabre|SwordScimitar|SwordShort|SwordTulwar|SwordRapier|SwordKatana|Saber|SabreSteel|sword-|BrokenSword|BrokenShortSword)/,
    greatsword: /^(SwordLong|SwordTwoHanded|SwordMagical|SwordMedievalMagical|SwordFlaming|SwordAssasin|SwordBrokenJeweled|Sword2\d)/,
    dagger: /^(Dagger|KeyDagger|ThrowingStar|BrokenDagger|DaggerGauche)/, spear: /^(Spear|spear-|Pike|Lance|Trident|TridenGolden|SpikeSteel)/,
    axe: /^(Axe\d|AxeBattle|AxeBeaked|AxeBroad|AxeGolden|AxeGreat|axe-)/, hammer: /^(Hammer|Ahammer|Mace|Club|club-|BallAndChain)/,
    bow: /^(Bow)/, crossbow: /^(Xbow|xbow|Crossbow)/, staff: /^(Staff|Quarterstaff|Rod|Scepter|stick-)/, tome: /^(Wand|Scroll00[0-3])/,
    scythe: /^(Scythe|AxeGlaive|AxeHalberd|AxeLochaber)/, whip: /^(Whip|Flail|Nunchaku)/, gauntlet: /^(Gloves|gloves_|bracer)/, gun: /^(Sling|IronShot|Dart)/,
    helm: /^(Cap|Crown|HelmHorned|HatGreen|helmet|helment|chain_armor_helmet|leather_armor_hat|robehead)/, armor: /^(Armor|armor_|Robe|robeshirt)/,
    boots: /^(Boots|shoes)/, cape: /^(Cloak)/, shield: /^(Shield|shield-)/, gloves: /^(Gloves|gloves_|bracer)/, ring: /^(Ring)/, amulet: /^(Necklace|necklace)/
  };
  const RANK = n => (/Broken|Rusty|Wood|wood|stone|Torn|Soft|Leather|leather|Plain|Small|Light|Short|Bronze|Club/.test(n) ? -2 : 0) + (/Iron|iron|Steel|Metal|Hard|Studded/.test(n) ? 0 : 0) + (/Silver|Mithril|Enhanced|Jeweled|Magic|Magical|Crested|Large|Great|War|Heavy|Long/.test(n) ? 2 : 0) + (/Gold|gold|Golden|Dragon|Adamantite|Flaming|Hellfire|Crown|Rainbow|Giant|OfTheMagi/.test(n) ? 4 : 0) + (/Rainbow|Hellfire|OfTheMagi|Adamantite/.test(n) ? 3 : 0);
  const POOL = {}; for (const c in RX) { POOL[c] = NAMES.filter(n => RX[c].test(n)).sort((a, b) => RANK(a) - RANK(b) || a.localeCompare(b)); }
  SP.iconOf = function (id) {
    const it = A.ITEM[id]; if (!it) return 0; if (it.icon) { const n = NAMES.find(x => it.icon.test(x)); if (n) return IDX[n]; } const p = POOL[it.cat] && POOL[it.cat].length ? POOL[it.cat] : POOL.sword;
    const v = +id.split('_')[2] || 0, span = Math.max(1, Math.ceil(p.length / 9 * 1.6)), lo = Math.min(p.length - span, Math.floor(it.grade / 8 * (p.length - span)));
    return IDX[p[Math.max(0, lo) + (v * 7 + it.grade) % span]];
  };
  const MATRX = { metal: /^(CoinsBronze|CoinsSilver|CoinsGold|IronShot|Key(Iron|Brass|Copper|Metal))/, wood: /^(BrokenStick|stick-tree|Torch|ShovelWooden)/, leather: /^(Belt)/, cloth: /^(shirt_white|pants_greenish|robeskirt|HatGreen)/, gem: /^(Jewels|Crystals|Glyph)/, herb: /^(FoodMushroom|apple|banana|broccoli|carrot|cherries|clementine|corn|eggplant|fruit|kiwi|lemon|melon|onion|paprika|pea$|pear|plum|potato|pumpkin|radish|strawberry|tomato|zucchini|cauliflower|mushroom)/, bone: /^(Skeleton)/, essence: /^(Light|Glyph|KeySun|KeyMoon)/, feather: /^(Arrow)/, scale: /^(beetle_corpus|ArmorScalemailDragon)/, stone: /^(Pebbles|PotteryBroken|DiscoloredSpot)/, liquid: /^(Potion|Vial|FoodAle|FoodMead)/ };
  const MPOOL = {}; for (const t in MATRX) MPOOL[t] = NAMES.filter(n => MATRX[t].test(n));
  SP.matIconOf = m => { const p = MPOOL[m.tag] || MPOOL.stone; let h = 0; for (const ch of m.id) h = (h * 31 + ch.charCodeAt(0)) | 0; return IDX[p[Math.abs(h) % p.length]]; };
  SP.drawIcon = function (c, idx, x, y, s) { const im = SP.img.icons, col = TD.iconCols; c.imageSmoothingEnabled = false; c.drawImage(im, (idx % col) * 32, Math.floor(idx / col) * 32, 32, 32, x, y, s, s); };
  const iconCanvas = (idx, glow, g = 0) => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    if (g >= 5) { const G = x.createRadialGradient(48, 48, 4, 48, 48, 48); G.addColorStop(0, (glow || '#fff') + '66'); G.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = G; x.fillRect(0, 0, 96, 96); }
    if (glow) { x.shadowColor = glow; x.shadowBlur = 6 + g * 1.6; SP.drawIcon(x, idx, 8, 8, 80); if (g >= 8) { x.shadowColor = '#5ae0ff'; SP.drawIcon(x, idx, 8, 8, 80); } x.shadowBlur = 0; }
    SP.drawIcon(x, idx, 8, 8, 80);
    if (g >= 6) { const st = (sx, sy, r, col) => ART.star(x, sx, sy, r, col); st(20, 18, 6, '#fff'); st(78, 30, 4, glow); if (g >= 7) st(70, 80, 5, '#fff6c0'); if (g >= 8) { st(22, 74, 5, '#9af0ff'); st(50, 10, 4, '#ff9af8'); } }
    return c; };
  const GLOW = g => [null, null, null, '#4aa8ff', '#c06bff', '#ff9a3c', '#ff4d6d', '#ffd23f', '#ff8af0'][g] || null;
  const old = { itemURL: ART.itemURL, matURL: ART.matURL, charURL: ART.charURL, faceURL: ART.faceURL, bossURL: ART.bossURL, itemCanvas: ART.itemCanvas };
  const uCache = {};
  ART.itemURL = id => { if (!SP.ready) return old.itemURL(id); const k = 'i' + id; if (uCache[k]) return uCache[k]; return uCache[k] = iconCanvas(SP.iconOf(id), GLOW((A.ITEM[id] || {}).grade), (A.ITEM[id] || {}).grade).toDataURL(); };
  ART.itemCanvas = (id, size) => SP.ready ? iconCanvas(SP.iconOf(id), GLOW((A.ITEM[id] || {}).grade), (A.ITEM[id] || {}).grade) : old.itemCanvas(id, size);
  ART.matURL = m => { if (!SP.ready || m.boss) return old.matURL(m); const k = 'm' + m.id; if (uCache[k]) return uCache[k]; return uCache[k] = iconCanvas(SP.matIconOf(m), m.rare ? '#ffd23f' : null).toDataURL(); };
  // 캐릭터: LPC 정면 그림
  const fixLook = look => { const l = Object.assign({}, look); if (l.hair && l.hair[0] === '#') l.hair = SP.hairName(l.hair); return l; };
  ART.charURL = (look, frame) => (L && L.ready && L.portrait(fixLook(look), 96)) || old.charURL(look, frame);
  ART.faceURL = (look, face) => (L && L.ready && L.headshot(fixLook(Object.assign({}, look, { face })), 64)) || old.faceURL(look, face);
  // 옛 머리색(#hex) → LPC 색 이름
  const OLDH = { '#3a2a20': 'dark_brown', '#7a3f1f': 'chestnut', '#e0b04a': 'blonde', '#d8453a': 'redhead', '#3a5ad0': 'blue', '#e8e8f0': 'white', '#ff8ac0': 'pink', '#2a2a30': 'black', '#6ac07a': 'green' };
  SP.hairName = h => OLDH[h] || 'dark_brown';

  /* ---------- 몬스터 ---------- */
  const SHEET = { slime: { fw: 32, fh: 32, cols: 3, dir: [0, 1, 2, 3], walk: [0, 1, 2, 1] }, bat: { fw: 32, fh: 32, cols: 3, dir: [0, 1, 2, 3], walk: [0, 1, 2, 1] }, bee: { fw: 32, fh: 32, cols: 3, dir: [0, 1, 2, 3], walk: [0, 1, 2, 1] }, snake: { fw: 32, fh: 32, cols: 3, dir: [0, 1, 2, 3], walk: [0, 1, 2, 1] }, small_worm: { fw: 32, fh: 32, cols: 3, dir: [0, 1, 2, 3], walk: [0, 1, 2, 1] }, eyeball: { fw: 32, fh: 38, cols: 3, dir: [0, 1, 2, 3], walk: [0, 1, 2, 1] }, beetle: { fw: 48, fh: 48, cols: 5, dir: [1, 3, 0, 2], walk: [0, 1, 2, 3] } };
  // 몬스터 이름 → 생김새. sheet: 도트 몬스터(색 입힘), lpc: 사람형 몬스터
  const BYNAME = {
    '들토끼': { sheet: 'small_worm', s: 1.4 }, '숲 늑대': { lpc: { head: 'wolf_male', skin: 'fur_grey' } }, '버섯 요정': { sheet: 'slime' }, '동굴 박쥐': { sheet: 'bat' }, '바위 골렘': { lpc: { head: 'troll', armor: 2, helm: 'kettle', weapon: 'mace' } },
    '사막 전갈': { sheet: 'beetle' }, '미라 병사': { lpc: { body: 'zombie', head: 'zombie' } }, '늪 리자드': { sheet: 'snake', s: 1.5 }, '안개 망령': { sheet: 'eyeball', ghost: 1 }, '설원 예티': { lpc: { head: 'troll', skin: 'fur_white' } }, '서리늑대': { lpc: { head: 'wolf_male', skin: 'fur_white' } },
    '샐러맨더': { sheet: 'snake', s: 1.6 }, '화염 정령': { sheet: 'eyeball', ghost: 1 }, '수정 거미': { sheet: 'beetle' }, '동굴룡': { sheet: 'snake', s: 2 }, '그리핀': { sheet: 'bat', s: 1.5 }, '폭풍 정령': { sheet: 'eyeball', ghost: 1 },
    '공허의 망령': { sheet: 'eyeball', ghost: 1, s: 1.3 }, '심연 마수': { lpc: { head: 'minotaur', armor: 6, weapon: 'halberd' } }, '버섯돌이': { sheet: 'slime', s: 1.3 }, '포자 요정': { sheet: 'bee' }, '집게 게': { sheet: 'beetle' }, '해적 해골': { lpc: { body: 'skeleton', head: 'skeleton', weapon: 'saber' } },
    '유령 기사': { lpc: { body: 'skeleton', head: 'skeleton', armor: 4, helm: 'barbuta', weapon: 'longsword', shield: 1 } }, '흡혈 박쥐': { sheet: 'bat', s: 1.2 }, '젤리곰': { sheet: 'slime', s: 1.4 }, '쿠키 병정': { lpc: { head: 'goblin', armor: 3, weapon: 'spear' } }, '고철 로봇': { lpc: { head: 'orc_male', armor: 4, helm: 'greathelm', weapon: 'mace' } }, '전기 드론': { sheet: 'bee', s: 1.2 }
  };
  const BYSHAPE = { slime: { sheet: 'slime' }, beast: { lpc: { head: 'wolf_male' } }, bat: { sheet: 'bat' }, golem: { lpc: { head: 'troll', armor: 1 } }, bug: { sheet: 'beetle' }, ghost: { sheet: 'eyeball', ghost: 1 }, dragon: { sheet: 'snake', s: 2 }, mushroom: { sheet: 'slime' }, crab: { sheet: 'beetle' }, skeleton: { lpc: { body: 'skeleton', head: 'skeleton', weapon: 'arming' } }, robot: { lpc: { head: 'orc_male', armor: 4, helm: 'greathelm' } }, tree: { lpc: { head: 'orc_male', weapon: 'waraxe' } }, omega: { sheet: 'eyeball', s: 3, ghost: 1 } };
  SP.monKind = (name, shape) => BYNAME[name] || BYSHAPE[shape] || { sheet: 'slime' };
  // 색 입히기 (밝기 유지 + 색조)
  const tintCache = {};
  SP.tinted = function (sheet, col, gold) {
    const k = sheet + col + (gold ? 'g' : ''); if (tintCache[k]) return tintCache[k];
    const im = SP.img['mon_' + sheet], c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    try { const d = x.getImageData(0, 0, c.width, c.height), p = d.data, t = parseInt((gold ? '#ffd23f' : col).slice(1), 16), tr = t >> 16 & 255, tg = t >> 8 & 255, tb = t & 255;
      for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const l = (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255, s = Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]); if (s < 18 && (l > .85 || l < .12)) continue; const m = l * 1.35; p[i] = Math.min(255, tr * m); p[i + 1] = Math.min(255, tg * m); p[i + 2] = Math.min(255, tb * m); }
      x.putImageData(d, 0, 0); } catch (e) { }
    return tintCache[k] = c;
  };
  // 몬스터 그리기. dir: 0위 1왼 2아래 3오른, (x,y)=발밑
  SP.drawMon = function (c, m, x, y, t, hit) {
    const K = SP.monKind(m.type[0], m.type[1]);
    if (K.lpc) { const look = { mon: Object.assign({}, K.lpc) }; if (m.golden) look.mon.armor = 7; c.save(); if (hit) c.filter = 'brightness(2)'; L.draw(c, look, m.atk > 0 ? 'slash' : 'walk', m.d4, m.moving || m.atk > 0 ? m.frame : 0, x, y, 1); c.restore(); return 52; }
    const S = SHEET[K.sheet] || SHEET.slime, sc = (K.s || 1.25) * (m.golden ? 1.25 : 1), im = SP.tinted(K.sheet, m.type[2], m.golden);
    const fr = S.walk[Math.floor(t * 7 + m.x) % S.walk.length], row = S.dir[m.d4];
    c.save(); c.imageSmoothingEnabled = false; if (K.ghost) c.globalAlpha = .82; if (hit) c.filter = 'brightness(2.2)';
    const w = S.fw * sc * 1.25, h = S.fh * sc * 1.25, fly = K.sheet === 'bat' || K.sheet === 'bee' || K.ghost ? 10 + Math.sin(t * 4 + m.x) * 3 : 0;
    c.drawImage(im, fr * S.fw, row * S.fh, S.fw, S.fh, x - w / 2, y - h + 4 - fly, w, h); c.restore();
    return h + fly;
  };
  // 몬스터 초상화 (도감·레이드)
  SP.monURL = function (name, shape, col, size = 96, golden) {
    if (!SP.ready) return null; const k = 'mon' + name + col + size + golden; if (uCache[k]) return uCache[k];
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const K = SP.monKind(name, shape);
    if (K.lpc) L.draw(x, { mon: K.lpc }, 'walk', 2, 0, size / 2, size * .86, size / 64);
    else { const S = SHEET[K.sheet] || SHEET.slime, im = SP.tinted(K.sheet, col, golden), sc = size / Math.max(S.fw, S.fh) * .8; x.drawImage(im, 0, S.dir[2] * S.fh, S.fw, S.fh, size / 2 - S.fw * sc / 2, size * .9 - S.fh * sc, S.fw * sc, S.fh * sc); }
    return uCache[k] = c.toDataURL();
  };
  // 레이드 보스: 큰 사람형/몬스터
  const BOSSK = [{ lpc: { head: 'troll', armor: 3, helm: 'horned', weapon: 'mace', shield: 1 } }, { lpc: { head: 'minotaur', armor: 5, weapon: 'halberd' } }, { sheet: 'snake', col: '#8fd3ff' }, { lpc: { body: 'skeleton', head: 'skeleton', armor: 7, helm: 'greathelm', weapon: 'glowsword' } }, { sheet: 'eyeball', col: '#7a3ac0' }];
  ART.bossURL = b => { if (!SP.ready) return old.bossURL(b); const k = 'boss' + b.idx; if (uCache[k]) return uCache[k]; const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; const K = BOSSK[b.idx] || BOSSK[0];
    if (K.lpc) L.draw(x, { mon: K.lpc }, 'walk', 2, 0, 80, 150, 2.3); else { const S = SHEET[K.sheet], im = SP.tinted(K.sheet, K.col || b.color); x.drawImage(im, 0, S.dir[2] * S.fh, S.fw, S.fh, 8, 8, 144, 144 * S.fh / S.fw); }
    return uCache[k] = c.toDataURL(); };
})(window.A);
