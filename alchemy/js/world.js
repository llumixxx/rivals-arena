/* 탐험 맵 v7: 2.5D 도트 (위에서 비스듬히 내려다보는 클래식 RPG 시점)
   맵 크기 44x56칸(1칸 32px) = 1408x1792, 화면은 360x480만큼 영웅을 따라 움직임.
   땅·물체: Source of Tales(LPC) 타일, 캐릭터: LPC 조립(js/lpc.js), 몬스터: js/sprites.js */
(function (A) {
  'use strict';
  const TS = 32, MW = 64, MH = 80, W = MW * TS, H = MH * TS, rand = Math.random;
  let VW = 360, VH = 480; // 화면 비율에 맞춰 바뀜 (세로 360x480, 가로는 더 넓게)
  const World = A.World = { mi: 0, vill: null, bossT: 60, freeze: 0, iron: 0, reflect: 0, undying: 0, fortune: 0, later: [], nodes: [], mons: [], fx: [], floats: [], parts: [], task: null, running: false, chest: null, chestT: 25, W, H, VW, VH, shake: 0, cam: { x: 0, y: 0 } };
  const hero = World.hero = { x: W / 2, y: H - 120, tx: W / 2, ty: H - 120, dir: 1, d4: 2, walk: 0, swing: 0, lunge: 0, aim: 0, atkT: 0 };
  let cv, ctx, raf = 0, last = 0, k = 1, sparkT = 0, ground = null, objs = [], mini = null, grid = null, biome = 'meadow', dark = 0, lights = [], amb = [];
  const SP = () => A.SPR, LP = () => A.LPCR, MS = 1.15;

  World.init = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    const c3 = document.getElementById('map3d'); if (c3) c3.style.display = 'none';
    const fit = () => { const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return; const dpr = Math.min(3, window.devicePixelRatio || 1); cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr)); const asp = r.width / r.height; VH = Math.round(Math.max(420, Math.min(560, 360 / Math.min(asp, .9) ))); VW = Math.round(Math.max(300, Math.min(1000, VH * asp))); World.VW = VW; World.VH = VH; k = cv.width / VW; clampCam(); };
    fit(); new ResizeObserver(fit).observe(cv);
    cv.addEventListener('pointerdown', onTap);
  };

  /* ---------- 맵마다 땅·물체 설정 ---------- */
  // 물체: [시트, x, y, w, h] (px), 'outside'는 Source of Tales의 outside.png
  const O = {
    pine: ['outside', 448, 0, 64, 160], bigtree: ['outside', 512, 64, 96, 128], smalltree: ['outside', 480, 192, 64, 96], roundtree: ['outside', 544, 192, 96, 128], palm: ['outside', 448, 288, 96, 128], autumn: ['outside', 544, 320, 96, 128],
    cactus: ['outside', 448, 416, 64, 96], cactus2: ['outside', 512, 416, 32, 96], cactusbush: ['outside', 544, 448, 64, 64], shroom: ['outside', 608, 448, 32, 32], shroom2: ['outside', 608, 480, 32, 32], stump: ['outside', 576, 512, 64, 64],
    rock1: ['outside', 288, 64, 64, 64], rock2: ['outside', 352, 64, 64, 64], rock3: ['outside', 416, 64, 32, 64], srock1: ['outside', 288, 128, 64, 64], srock2: ['outside', 352, 128, 64, 64], srock3: ['outside', 416, 128, 32, 64],
    pebble: ['outside', 288, 0, 32, 32], pebbles: ['outside', 384, 0, 64, 32], moai: ['outside', 288, 256, 64, 96], boulder: ['outside', 352, 256, 64, 64], obelisk: ['outside', 416, 256, 32, 64],
    pillar: ['outside', 320, 352, 32, 96], pillar2: ['outside', 352, 352, 32, 96], vines: ['outside', 384, 352, 64, 96], reed: ['outside', 96, 0, 32, 64], lily: ['outside', 0, 0, 32, 32], lily2: ['outside', 32, 0, 32, 32],
    star: ['outside', 448, 160, 32, 32], shell: ['outside', 480, 160, 32, 32], sprout: ['outside', 448, 192, 32, 64], cross: ['outside', 320, 576, 32, 64], tomb: ['outside', 384, 576, 32, 64], rockpile: ['outside', 256, 576, 32, 64],
    cherry: ['cherry_blossom_trees', 0, 0, 112, 128], cherry2: ['cherry_blossom_trees', 112, 0, 112, 128], dead: ['whitheredtree1', 0, 0, 76, 92], grave1: ['gravestones', 0, 0, 32, 48], grave2: ['gravestones', 32, 0, 64, 48], grave3: ['gravestones', 96, 0, 64, 96],
    flower1: ['flowers', 0, 0, 32, 32], flower2: ['flowers', 32, 0, 32, 32], flower3: ['flowers', 64, 0, 32, 32], flower4: ['flowers', 0, 32, 32, 32], flower5: ['flowers', 0, 96, 32, 32], flower6: ['flowers', 32, 128, 32, 32], bush: ['flowers', 224, 32, 96, 64],
    torch: ['castle_lightsources', 32, 0, 32, 64], mush: ['mushrooms', 0, 0, 32, 32], tstump: ['tree_stump', 0, 0, 32, 32], tree2: ['treetop', 0, 0, 96, 96], fire: ['outside', 320, 192, 32, 64]
  };
  // base: 바탕 땅, over: [땅, 모양, 개수], objs: [[물체, 개수]], edge: 가장자리 나무, sheet: 물체 시트 색 바꾼 판
  const BIO = {
    meadow: { base: 'grass', path: 'dirt', pools: [['water', 3]], patches: [['tallgrass', 4]], edge: ['bigtree', 'roundtree'], objs: [['bigtree', 10], ['roundtree', 8], ['smalltree', 8], ['rock1', 6], ['flower1', 14], ['flower2', 12], ['flower4', 10], ['shroom', 5], ['stump', 4], ['bush', 6]] },
    forest: { base: 'grassalt', path: 'dirt', pools: [['water', 2]], patches: [['tallgrass', 6]], edge: ['pine', 'bigtree'], objs: [['pine', 18], ['bigtree', 12], ['roundtree', 10], ['smalltree', 8], ['shroom', 8], ['shroom2', 6], ['stump', 6], ['flower5', 8], ['bush', 8]] },
    mine: { base: 'dirt2', path: 'dirt', pools: [['holemid', 4]], patches: [], edge: ['rock1', 'rock2', 'boulder'], objs: [['rock1', 14], ['rock2', 12], ['rock3', 10], ['pebbles', 14], ['pebble', 12], ['boulder', 6], ['torch', 10], ['rockpile', 6]], dark: .45 },
    desert: { base: 'sand', path: 'dirt', pools: [['water', 1]], patches: [], edge: ['cactus', 'srock1'], objs: [['cactus', 12], ['cactus2', 12], ['cactusbush', 10], ['srock1', 10], ['srock2', 8], ['srock3', 8], ['palm', 4], ['dead', 5]] },
    swamp: { base: 'grassalt', path: 'brackish', pools: [['brackish', 5], ['watergrass', 3]], patches: [['tallgrass', 4]], edge: ['dead', 'bigtree'], objs: [['dead', 12], ['reed', 18], ['lily', 10], ['lily2', 8], ['shroom', 8], ['stump', 6], ['smalltree', 6]] },
    snow: { base: 'snow', path: 'stone', pools: [['ice', 4]], patches: [], edge: ['pine', 'pine'], sheet: 'outside_snow', objs: [['pine', 22], ['rock1', 10], ['rock2', 8], ['boulder', 4], ['dead', 4], ['pebbles', 8]] },
    volcano: { base: 'lavarock', path: 'dirt2', pools: [['lava', 5]], patches: [], edge: ['rock2', 'boulder'], sheet: 'outside_dark', objs: [['rock1', 12], ['rock2', 12], ['boulder', 8], ['obelisk', 6], ['fire', 12], ['dead', 6], ['pebbles', 10]], dark: .5 },
    crystal: { base: 'cave', path: 'dirt2', pools: [['ice', 3], ['water', 2]], patches: [], edge: ['boulder', 'rock1'], objs: [['obelisk', 14], ['boulder', 8], ['rock3', 10], ['torch', 8], ['moai', 3], ['pebbles', 10]], dark: .55 },
    sky: { base: 'pale', path: 'cloud', pools: [['cloud', 5]], patches: [], edge: ['roundtree', 'pillar'], objs: [['pillar', 10], ['pillar2', 8], ['roundtree', 8], ['flower2', 12], ['flower1', 10], ['vines', 6], ['smalltree', 6]] },
    abyss: { base: 'holemid', path: 'dirt2', pools: [['voidlava', 5]], patches: [], edge: ['moai', 'obelisk'], sheet: 'outside_dark', objs: [['moai', 6], ['obelisk', 12], ['dead', 10], ['grave1', 6], ['grave3', 3], ['torch', 8], ['boulder', 8]], dark: .62 },
    mushroom: { base: 'grassalt', path: 'dirt', pools: [['water', 2]], patches: [['tallgrass', 3]], edge: ['bigtree', 'smalltree'], objs: [['shroom', 26], ['shroom2', 20], ['mush', 16], ['smalltree', 8], ['stump', 8], ['flower5', 8], ['bigtree', 6]] },
    beach: { base: 'sand', path: 'dirt', pools: [['water', 6]], patches: [], edge: ['palm', 'palm'], objs: [['palm', 16], ['star', 12], ['shell', 12], ['srock1', 8], ['srock2', 6], ['pebbles', 8], ['cactusbush', 4]] },
    castle: { base: 'stone', path: 'dirt2', pools: [['holemid', 3]], patches: [['grassalt', 3]], edge: ['dead', 'pillar'], objs: [['grave1', 12], ['grave2', 8], ['grave3', 4], ['cross', 10], ['tomb', 8], ['dead', 10], ['torch', 12], ['pillar', 6], ['vines', 4]], dark: .6 },
    candy: { base: 'pink', path: 'sand', pools: [['water', 3]], patches: [], edge: ['cherry', 'cherry2'], objs: [['cherry', 12], ['cherry2', 12], ['flower2', 16], ['flower3', 14], ['flower1', 12], ['shroom', 8], ['bush', 6]] },
    factory: { base: 'metal', path: 'dirt2', pools: [['holemid', 3], ['water', 2]], patches: [], edge: ['pillar', 'boulder'], objs: [['pillar', 12], ['pillar2', 10], ['boulder', 8], ['torch', 10], ['fire', 8], ['pebbles', 12], ['rockpile', 8]], dark: .3 }
  };
  World.BIO = BIO;
  // 맵마다 몬스터 레벨 (낮은 맵 → 높은 맵)
  const MAPLV = [[1, 4], [3, 12], [10, 30], [25, 60], [55, 95], [90, 140], [130, 190], [180, 250], [240, 320], [300, 400], [380, 480], [460, 570], [550, 680], [660, 820], [800, 999]];
  A.mapLv = mi => MAPLV[mi] || [1, 999];

  /* ---------- 마을 (마을이 있는 맵 아래쪽) : 건물 앞에 NPC ----------
     좌표는 옛 44x56 맵 기준으로 적고 (OX, OY)만큼 옮김 */
  const VY = H - 642, OX = (W - 1408) / 2, OY = VY - 1150;
  // 건물: [시트, sx, sy, w, h, 왼쪽 x, 바닥 y, 막는 높이]
  const BLD0 = [
    ['town_buildings', 0, 0, 415, 128, 80, 1376, 64], ['housey', 0, 0, 384, 192, 560, 1376, 96], ['building11', 0, 0, 325, 177, 1000, 1376, 96],
    ['tent', 0, 0, 128, 160, 112, 1670, 70], ['wood_and_bronze_house', 0, 0, 96, 96, 420, 1670, 50], ['windmill', 0, 0, 224, 320, 1100, 1700, 90]
  ];
  const BLDN = [
    ['housey', 0, 0, 384, 192, 80, 1376, 96], ['town_buildings', 0, 0, 415, 128, 560, 1376, 64], ['building11', 0, 0, 325, 177, 1000, 1376, 96],
    ['wood_and_bronze_house', 0, 0, 96, 96, 140, 1670, 50], ['tent', 0, 0, 128, 160, 1060, 1670, 70]
  ];
  const DECO0 = [['lpc-well', 0, 0, 64, 64, 870, 1540], ['barrel', 0, 0, 32, 64, 108, 1400], ['barrel', 64, 0, 64, 64, 515, 1400], ['crossed_swords', 0, 0, 96, 64, 170, 1316], ['campfire', 0, 0, 32, 32, 330, 1520], ['barrel', 0, 0, 32, 64, 540, 1690], ['chests', 0, 0, 32, 32, 402, 1404], ['signs', 32, 0, 32, 32, 300, 1330], ['signs', 64, 0, 32, 32, 436, 1330]];
  const DECON = [['lpc-well', 0, 0, 64, 64, 880, 1560], ['barrel', 0, 0, 32, 64, 990, 1400], ['barrel', 64, 0, 64, 64, 520, 1400], ['campfire', 0, 0, 32, 32, 330, 1560], ['chests', 0, 0, 32, 32, 600, 1404], ['signs', 32, 0, 32, 32, 300, 1330], ['barrel', 0, 0, 32, 64, 1240, 1690]];
  // NPC: [키, x, y, 간판]
  const NPC0 = [['skill', 960, 1694, '스킬 스승'], ['smith', 230, 1404, '대장간'], ['shop', 440, 1404, '상점'], ['guild', 676, 1404, '모험가 길드'], ['fame', 1162, 1404, '기록관 · 명예의 전당'], ['raid', 176, 1694, '레이드 본부'], ['enchant', 468, 1694, '마법부여의 집'], ['arena', 760, 1694, '수련장'],
    ['chief', 760, 1500, '촌장의 집'], ['inn', 1010, 1500, '여관'], ['event', 400, 1580, '행운의 룰렛'], ['wagon', 1300, 1520, '역마차'], ['spec', 560, 1520, '특산물'], ['dungeon', 1240, 1440, '던전 입구'], ['costume', 250, 1480, '의상실']];
  const NPCN = ev => [['spec', 300, 1404, '특산물 가게'], ['shop', 470, 1404, '상점'], ['chief', 760, 1404, '촌장의 집'], ['inn', 1162, 1404, '여관'], ['smith', 330, 1694, '대장간'], ['event', 600, 1694, ev], ['wagon', 900, 1694, '역마차'], ['skill', 1300, 1520, '스킬 스승'], ['dungeon', 1100, 1470, '던전 입구']];
  World.npcs = [];
  World.VY = VY;

  /* ---------- 지형 자동 맞춤 (LPC 지형 그림 96x192: 16px 조각으로 이어 붙임) ---------- */
  function drawTerrain(c, sheet, g, R) {
    const im = SP().img['ter_' + sheet], q = 16; if (!im) return;
    const at = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH ? true : !!g[y * MW + x];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      if (!g[y * MW + x]) continue;
      const fill = (R() * 6) | 0;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const sx = dx ? 1 : -1, sy = dy ? 1 : -1, h = at(x + sx, y), v = at(x, y + sy), d = at(x + sx, y + sy);
        let qc, qr;
        if (h && v && d) { qc = 2 + dx; qr = 6 + dy; }
        else if (h && v) { qc = 4 - dx; qr = 2 - dy; }
        else if (h) { qc = 2 + dx; qr = dy ? 9 : 4; }
        else if (v) { qc = dx ? 5 : 0; qr = 6 + dy; }
        else { qc = dx ? 5 : 0; qr = dy ? 9 : 4; }
        c.drawImage(im, qc * q, qr * q, q, q, x * TS + dx * q, y * TS + dy * q, q, q);
      }
    }
  }
  function blob(g, R, cx, cy, rx, ry) { for (let y = Math.max(1, cy - ry - 1); y < Math.min(MH - 1, cy + ry + 2); y++) for (let x = Math.max(1, cx - rx - 1); x < Math.min(MW - 1, cx + rx + 2); x++) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d < .9 + R() * .25) g[y * MW + x] = 1; } }
  // 1칸짜리 튀어나온 곳 정리 (모서리가 깨지지 않게)
  function smooth(g) { for (let it = 0; it < 2; it++) for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { const i = y * MW + x; if (!g[i]) continue; const l = g[i - 1], r = g[i + 1], u = g[i - MW], d = g[i + MW]; if ((!l && !r) || (!u && !d)) g[i] = 0; } }

  World.enter = function (mi, side) {
    if (World.dg && World.dg.leaving) World.dg = null; if (!World.dg) A.S.map = mi; World.mi = mi; const vill = World.vill = World.dg ? null : A.villageAt(mi); World.portal = null; if (vill && A.setVillageNPC) A.setVillageNPC(vill); if (vill && !A.S.visited.includes(vill.id)) { A.S.visited.push(vill.id); A.emit('toast', `새 마을 발견! ${vill.name}`); } A.save(); A.quest('map', mi);
    const R = A.rng(mi * 7919 + 77), M = A.MAPS[mi]; biome = M.biome; const B = BIO[biome] || BIO.meadow; dark = B.dark || 0;
    // 땅 격자: 길, 웅덩이, 풀숲
    const path = new Uint8Array(MW * MH), pools = B.pools.map(() => new Uint8Array(MW * MH)), patch = B.patches.map(() => new Uint8Array(MW * MH));
    const hub = [[MW / 2 | 0, MH - 4], [MW / 2 | 0, MH / 2 | 0], [6 + (R() * 8 | 0), 10 + (R() * 10 | 0)], [MW - 8 - (R() * 6 | 0), 12 + (R() * 14 | 0)], [4, MH / 2 + 6 | 0], [MW - 4, MH / 2 - 4 | 0], [MW / 2 | 0, 4]];
    const road = (a, b) => { let [x, y] = a; while (x !== b[0] || y !== b[1]) { for (let oy = 0; oy < 3; oy++) for (let ox = 0; ox < 3; ox++) if (x + ox < MW && y + oy < MH) path[(y + oy) * MW + x + ox] = 1; if (R() < .5 && x !== b[0]) x += Math.sign(b[0] - x); else if (y !== b[1]) y += Math.sign(b[1] - y); else x += Math.sign(b[0] - x); } };
    for (let i = 1; i < hub.length; i++) road(hub[i === 1 ? 0 : 1], hub[i]);
    const PY = Math.round((VY + 194) / TS); if (vill) for (let y = PY; y < MH - 1; y++) for (let x = 2; x < MW - 2; x++) if (y > PY + 1 || (x > 3 && x < MW - 4)) path[y * MW + x] = 1;
    smooth(path);
    pools.forEach((g, pi) => { for (let n = 0; n < B.pools[pi][1]; n++) { const cx = 6 + (R() * (MW - 12) | 0), cy = 6 + (R() * (MH - 14) | 0); blob(g, R, cx, cy, 3 + (R() * 4 | 0), 2 + (R() * 3 | 0)); } for (let i = 0; i < g.length; i++) if (path[i]) g[i] = 0; smooth(g); });
    patch.forEach((g, pi) => { for (let n = 0; n < B.patches[pi][1]; n++) blob(g, R, 4 + (R() * (MW - 8) | 0), 4 + (R() * (MH - 8) | 0), 2 + (R() * 3 | 0), 2 + (R() * 2 | 0)); for (let i = 0; i < g.length; i++) if (path[i] || pools.some(p => p[i])) g[i] = 0; smooth(g); });
    grid = { path, water: pools.reduce((a, g) => { for (let i = 0; i < g.length; i++) a[i] |= g[i]; return a; }, new Uint8Array(MW * MH)) };
    // 땅 그리기
    ground = document.createElement('canvas'); ground.width = W; ground.height = H; const g = ground.getContext('2d'); g.imageSmoothingEnabled = false;
    const all = new Uint8Array(MW * MH).fill(1); drawTerrain(g, B.base, all, R);
    patch.forEach((p, i) => drawTerrain(g, B.patches[i][0], p, R));
    drawTerrain(g, B.path, path, R);
    pools.forEach((p, i) => drawTerrain(g, B.pools[i][0], p, R));
    // 물체 놓기 (길·물 피해서, 가장자리는 나무 벽)
    objs = []; lights = [];
    const occ = new Uint8Array(MW * MH); for (let i = 0; i < occ.length; i++) if (path[i] || grid.water[i] || (vill && i / MW >= VY / TS - 1)) occ[i] = 1;
    World.npcs = []; World.blocks = []; World.vsign = null;
    if (vill) {
      const BLD = (vill.id ? BLDN : BLD0).map(b => [b[0], b[1], b[2], b[3], b[4], b[5] + OX, b[6] + OY, b[7]]), DECO = (vill.id ? DECON : DECO0).map(d => [d[0], d[1], d[2], d[3], d[4], d[5] + OX, d[6] + OY]);
      BLD.forEach(b => { objs.push({ name: 'bld', o: [b[0], b[1], b[2], b[3], b[4]], sh: b[0], x: b[5] + b[3] / 2, y: b[6], bld: 1, anim: b[0] === 'windmill' }); World.blocks.push([b[5] + 4, b[6] - b[7], b[5] + b[3] - 4, b[6] - 2]); });
      DECO.forEach(d => { objs.push({ name: d[0] === 'campfire' ? 'campfire' : 'deco', o: [d[0], d[1], d[2], d[3], d[4]], sh: d[0], x: d[5], y: d[6] }); if (d[0] === 'lpc-well') World.blocks.push([d[5] - 30, d[6] - 30, d[5] + 30, d[6]]); if (d[0] === 'campfire') lights.push({ x: d[5], y: d[6] - 10, r: 70, c: 'rgba(255,170,70,' }); });
      if (!vill.id) for (let x = 620; x <= 900; x += 32) { objs.push({ name: 'deco', o: ['fence', 0, 0, 32, 32], sh: 'fence', x: x + OX, y: 1610 + OY }); }
      (vill.id ? NPCN(vill.evName) : NPC0).forEach(([key, x, y, sign]) => World.npcs.push({ key, x: x + OX, y: y + OY, sign: key === 'event' ? vill.evName : sign }));
      // 마을 이름 간판 (입구)
      World.vsign = { x: W / 2, y: VY - 40, name: vill.name };
    }
    const sheetOf = o => (o[0] === 'outside' && B.sheet) ? B.sheet : o[0];
    const place = (name, tx, ty, force) => { const o = O[name]; if (!o) return false; const cw = Math.max(1, Math.round(o[3] / TS * .6)); for (let x = tx; x < tx + cw; x++) if (x >= MW || (!force && occ[ty * MW + x])) return false; for (let x = tx; x < tx + cw; x++) occ[ty * MW + x] = 1; const ob = { name, o, sh: sheetOf(o), x: tx * TS + cw * TS / 2 + (R() - .5) * 8, y: ty * TS + 28, flip: R() < .5 && !/torch|fire|grave|cross|tomb|moai|pillar/.test(name) }; objs.push(ob); if (name === 'torch' || name === 'fire') lights.push({ x: ob.x, y: ob.y - 34, r: 90, c: 'rgba(255,170,70,' }); return true; };
    for (let x = 0; x < MW; x += 2) { place(B.edge[(x / 2) % 2], x, 1 + (R() * 2 | 0), true); if (x % 4 === 0 && !vill) place(B.edge[1], x, MH - 1, true); }
    for (let y = 4; y < (vill ? VY / TS - 1 : MH - 2); y += 3) { place(B.edge[0], 0, y, true); place(B.edge[1], MW - 2, y, true); }
    B.objs.forEach(([n, c]) => { c = Math.round(c * 2); for (let i = 0, t = 0; i < c && t < 300; t++) if (place(n, 2 + (R() * (MW - 5) | 0), 3 + (R() * (MH - 6) | 0))) i++; });
    if (B.pools.some(p => p[0] === 'lava' || p[0] === 'voidlava')) for (let i = 0; i < grid.water.length; i += 37) if (grid.water[i]) lights.push({ x: (i % MW) * TS + 16, y: (i / MW | 0) * TS + 16, r: 110, c: biome === 'abyss' ? 'rgba(170,80,255,' : 'rgba(255,110,30,' });
    // 채집 지점 (돌 14 + 풀 14)
    World.nodes = [];
    const freeSpot = () => { for (let t = 0; t < 300; t++) { const tx = 3 + (R() * (MW - 6) | 0), ty = 5 + (R() * ((vill ? VY / TS - 2 : MH) - 9) | 0); if (!occ[ty * MW + tx] && !occ[ty * MW + tx + 1]) { occ[ty * MW + tx] = occ[ty * MW + tx + 1] = 1; return [tx * TS + TS, ty * TS + 26]; } } return [W / 2, H / 2]; };
    for (let i = 0; i < 44; i++) { const [x, y] = freeSpot(); World.nodes.push({ x, y, kind: i < 22 ? 'm' : 'g', ready: true, t: 0, v: i % 3 }); }
    World.mons = []; for (let i = 0; i < 24; i++) World.mons.push(spawnMon());
    World.bossT = A.S.bossCall && A.S.bossCall[mi] ? 2 : 40 + rand() * 40;
    if (World.dg) { World.bossT = 1e9; World.nodes.length = 14; World.mons = []; for (let i = 0; i < 18 + Math.min(8, World.dg.floor); i++) World.mons.push(spawnMon()); }
    World.task = null; World.floats = []; World.parts = []; World.fx = []; World.chest = null; World.chestT = 15 + rand() * 20;
    // 미니맵
    mini = document.createElement('canvas'); mini.width = MW * 2; mini.height = MH * 2; const mc = mini.getContext('2d'); mc.imageSmoothingEnabled = true; mc.drawImage(ground, 0, 0, W, H, 0, 0, MW * 2, MH * 2);
    objs.forEach(o => { mc.fillStyle = 'rgba(20,40,20,.8)'; mc.fillRect(o.x / TS * 2 - 1, o.y / TS * 2 - 2, 2, 2); });
    objs.sort((a, b) => a.y - b.y);
    // 떠다니는 입자
    amb = []; for (let i = 0; i < 40; i++) amb.push({ x: rand() * VW, y: rand() * VH, ph: rand() * 6.28, sp: .6 + rand() * .8 });
    hero.x = side === 'left' ? 60 : side === 'right' ? W - 60 : vill ? 700 + OX : W / 2 + 32; hero.y = side ? (vill ? VY - 200 : H / 2 + 40) : vill ? 1580 + OY : H - 110; hero.tx = hero.x; hero.ty = hero.y;
    World.cam.x = hero.x - VW / 2; World.cam.y = hero.y - VH / 2; clampCam();
    A.emit('mapchange', mi);
  };
  const blocked = (x, y) => { const tx = x / TS | 0, ty = y / TS | 0; if (tx < 1 || ty < 2 || tx >= MW - 1 || ty >= MH - 1) return true; if (World.blocks) for (const b of World.blocks) if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return true; const B = BIO[biome]; return !!(grid && grid.water[ty * MW + tx] && B.pools.some(p => ['water', 'lava', 'voidlava', 'holemid', 'brackish', 'ice', 'cloud', 'watergrass'].includes(p[0]))); };
  function freePos() { for (let t = 0; t < 200; t++) { const x = 80 + rand() * (W - 160), y = 140 + rand() * ((World.vill ? VY - 60 : H) - 260); if (!blocked(x, y)) return [x, y]; } return [W / 2, H / 2]; }
  function spawnMon() {
    if (World.dg) { // 던전 몬스터: 그 층 레벨, 1.4배 체력, 정예 많음
      const d = A.DMAP[World.dg.id], pool = d.mons || [Math.min(14, Math.floor(World.dg.floor / 4)), Math.min(14, Math.floor(World.dg.floor / 4) + 1)], mi = pool[Math.floor(rand() * pool.length)], ty = A.MAPS[mi].mons[Math.floor(rand() * A.MAPS[mi].mons.length)];
      const lv = Math.min(999, dgLv() + Math.floor(rand() * 4)), elite = rand() < .16, st = Object.assign({}, A.bMon(lv, elite ? 'e' : 'd')); const [x, y] = freePos();
      return { x, y, tx: x, ty: y, wait: rand() * 3, type: ty, lv, st, hp: st.hp, alive: true, walk: 0, dir: 1, d4: 2, golden: false, elite, frame: 0, atk: 0, dgm: 1 };
    }
    const M = A.MAPS[World.mi], ty = M.mons[Math.floor(rand() * 2)], LV = A.mapLv(World.mi), lv = Math.round(LV[0] + rand() * (LV[1] - LV[0])), golden = rand() < .04;
    const elite = !golden && rand() < .07, st = Object.assign({}, A.bMon(lv, golden ? 'g' : elite ? 'e' : 'n')); const [x, y] = freePos();
    return { x, y, tx: x, ty: y, wait: rand() * 3, type: ty, lv, st, hp: st.hp, alive: true, walk: 0, dir: 1, d4: 2, golden, elite, frame: 0, atk: 0 };
  }
  const clampCam = () => { const c = World.cam; c.x = Math.max(0, Math.min(W - VW, c.x)); c.y = Math.max(0, Math.min(H - VH, c.y)); };
  const dir4 = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : (dy > 0 ? 2 : 0);

  /* ---------- 입력 ---------- */
  function onTap(e) {
    const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * VW, sy = (e.clientY - r.top) / r.height * VH;
    A.audio && A.audio('tap');
    // 미니맵 누르면 그쪽으로
    if (World.miniOn !== false && sx > VW - MW * MS - 6 && sy < MH * MS + 6) { hero.tx = (sx - (VW - MW * MS - 6)) / MS * TS; hero.ty = (sy - 6) / MS * TS; World.task = null; return; }
    const x = sx + World.cam.x, y = sy + World.cam.y;
    if (A.Net && A.Net.state === 'on') for (const p of A.Net.others()) if (p.map === World.mi && p.rx != null && Math.abs(p.rx - x) < 18 && y > p.ry - 50 && y < p.ry + 6) { A.emit('playerTap', p.sid); return; }
    for (const n of World.npcs) if (Math.abs(n.x - x) < 20 && y > n.y - 54 && y < n.y + 8) { World.task = { type: 'goNPC', npc: n }; hero.tx = n.x; hero.ty = n.y + 26; return; }
    const P = World.portal; if (P && Math.abs(P.x - x) < 34 && Math.abs(P.y - 10 - y) < 40) { World.task = { type: 'goPortal' }; hero.tx = P.x; hero.ty = P.y; return; }
    const ch = World.chest; if (ch && !ch.open && Math.abs(ch.x - x) < 24 && y > ch.y - 36 && y < ch.y + 8) { World.task = { type: 'goChest' }; hero.tx = ch.x + (hero.x < ch.x ? -24 : 24); hero.ty = ch.y; return; }
    for (const m of World.mons) if (m.alive && Math.abs(m.x - x) < 24 && y > m.y - 50 && y < m.y + 8) { World.task = { type: 'goFight', mon: m }; return; }
    for (const n of World.nodes) if (n.ready && Math.abs(n.x - x) < 24 && y > n.y - 40 && y < n.y + 8) { World.task = { type: 'goGather', node: n }; hero.tx = n.x + (hero.x < n.x ? -26 : 26); hero.ty = n.y + 2; return; }
    if (World.task && World.task.type === 'fight') A.emit('toast', '전투에서 도망쳤어요');
    World.task = null; hero.tx = Math.max(40, Math.min(W - 40, x)); hero.ty = Math.max(90, Math.min(H - 40, y));
  }

  /* ---------- 갱신 ---------- */
  World.start = function () { if (World.running) return; World.running = true; last = performance.now(); raf = requestAnimationFrame(loop); };
  World.stop = function () { World.running = false; cancelAnimationFrame(raf); };
  let hudT = 0;
  function loop(now) { if (!World.running) return; const dt = Math.min(.1, (now - last) / 1000); last = now; try { update(dt); draw(now / 1000); hudT -= dt; if (hudT <= 0) { hudT = .1; A.emit('hud'); } } catch (e) { console.error(e); } raf = requestAnimationFrame(loop); }
  World.step = dt => update(dt);
  function update(dt) {
    const S = A.S, st = A.stat();
    let t = World.task;
    if (t && t.type === 'goFight') { if (!t.mon.alive) World.task = null; else { hero.tx = t.mon.x - 34 * (Math.sign(t.mon.x - hero.x) || 1); hero.ty = t.mon.y; if (Math.hypot(t.mon.x - hero.x, t.mon.y - hero.y) < 42) startFight(t.mon); } }
    if (t && t.type === 'goPortal') { const P = World.portal; if (!P) World.task = null; else if (Math.hypot(P.x - hero.x, P.y - hero.y) < 30) { World.task = null; usePortal(); } }
    const dx = hero.tx - hero.x, dy = hero.ty - hero.y, d = Math.hypot(dx, dy);
    const moving = d > 1.5 && (!World.task || World.task.type.startsWith('go'));
    hero.moving = moving;
    if (moving) { const sp = 150 * (World.haste > 0 ? 2 : 1) * dt; let nx = hero.x + dx / d * Math.min(sp, d), ny = hero.y + dy / d * Math.min(sp, d); if (blocked(nx, ny)) { if (!blocked(nx, hero.y)) ny = hero.y; else if (!blocked(hero.x, ny)) nx = hero.x; else { nx = hero.x; ny = hero.y; hero.tx = hero.x; hero.ty = hero.y; } } hero.x = nx; hero.y = ny; hero.walk += dt; if (Math.abs(dx) > 1) hero.dir = Math.sign(dx); hero.d4 = dir4(dx, dy); }
    t = World.task;
    if (t && t.type === 'goGather' && d <= 2) World.task = t.node.ready ? { type: 'gather', node: t.node, t: 0, dur: 1.5 / (1 + st.sk.gather / 100) } : null;
    if (t && t.type === 'goChest' && d <= 2) openChest();
    if (t && t.type === 'goNPC' && d <= 2) { World.task = null; hero.d4 = 0; A.openTown(t.npc.key, null, true); }
    if (t && t.type === 'gather') { t.t += dt; hero.dir = Math.sign(t.node.x - hero.x) || 1; hero.d4 = dir4(t.node.x - hero.x, t.node.y - hero.y); hero.atkT += dt; if (rand() < dt * 14) spark(t.node.x + (rand() - .5) * 20, t.node.y - 16, '#fff6a8'); if (t.t >= t.dur) finishGather(t.node); }
    if (t && t.type === 'fight') {
      const ev = (a, b, kind, dmg) => {
        const toMon = b === t.mf, who = toMon ? t.mon : hero, mon = t.mon;
        // 내 공격: 무기 동작을 먼저 시작하고, 동작이 닿는 순간 숫자·효과를 보여줌
        let dl = 0;
        if (a === t.pf && (kind === 'hit' || kind === 'crit' || kind === 'miss')) { dl = startSwing(); }
        else if (a === t.pf) dl = hero.hitAt || 0;
        later(dl, () => {
          floatText(who.x + (rand() - .5) * 10, who.y - 52, kind === 'miss' ? '빗나감' : kind === 'freeze' ? '빙결!' : A.fmt(dmg), toMon ? (kind === 'crit' ? '#ffd23f' : kind === 'thunder' ? '#9be7ff' : '#ffffff') : '#ff6b6b', kind === 'crit');
          if (a === t.pf && (kind === 'hit' || kind === 'crit')) weaponFx(mon, kind === 'crit');
          if (toMon && kind !== 'miss') mon.hitT = .15; else if (!toMon && kind !== 'miss') { hero.hitT = .15; World.fx.push({ type: 'claw', t: .2, T: .2, mx: hero.x, my: hero.y - 26, col: '#ff6b6b' }); }
        });
        if (a === t.mf) mon.atk = .45;
      };
      t.pf.buff = World.rage > 0 ? 1.3 : 1; A.tickFighter(t.pf, dt * (World.rage > 0 ? 1.8 : 1) * (World.haste > 0 ? 1.3 : 1), t.mf, ev); World.shieldHp = t.pf.shield || 0;
      const hp0 = t.pf.hp; if (World.freeze <= 0) A.tickFighter(t.mf, dt, t.pf, ev);
      const lost = hp0 - t.pf.hp; if (lost > 0) { if (World.iron > 0) t.pf.hp += lost * .5; if (World.reflect > 0) { t.mf.hp -= lost * 2; if (rand() < .3) floatText(t.mon.x, t.mon.y - 70, '반격 ' + A.fmt(lost * 2), '#ffd23f'); } }
      if (World.undying > 0 && t.pf.hp < 1) t.pf.hp = 1;
      // 동료(펫)도 같이 싸움
      { const pet = A.activePet(); if (pet && t.mf.hp > 0) { t.petCd = (t.petCd || 1) - dt; if (t.petCd <= 0) { const ps = A.petStat(pet), pt = World.petPos; t.petCd = 1.4 - pet.star * .08;
        if (pet.star >= 3 && t.pf.hp < t.pf.maxHp * .4 && rand() < .35) { const h = t.pf.maxHp * .1; t.pf.hp = Math.min(t.pf.maxHp, t.pf.hp + h); floatText(hero.x, hero.y - 74, '+' + A.fmt(h), '#5ff28a'); if (pt) sprFx('pillar', hero.x, hero.y - 24, '#7cff9a', .6); }
        else { const d = Math.max(ps.atk * .15, ps.atk * (.9 + rand() * .2) - t.mf.def * .6); t.mf.hp -= d; t.mon.hp = Math.max(0, t.mf.hp); t.mon.hitT = .12; floatText(t.mon.x + 10, t.mon.y - 46, A.fmt(d), '#ffe9a8'); sprFx('scissor', t.mon.x, t.mon.y - 22, '#ffe9a8', .45); if (pt) { pt.x += (t.mon.x - pt.x) * .4; pt.y += (t.mon.y - pt.y) * .4; } } } } }
      S.hp = Math.max(0, t.pf.hp); t.mon.hp = Math.max(0, t.mf.hp);
      hero.dir = Math.sign(t.mon.x - hero.x) || 1; hero.d4 = dir4(t.mon.x - hero.x, t.mon.y - hero.y); t.mon.dir = -hero.dir; t.mon.d4 = dir4(hero.x - t.mon.x, hero.y - t.mon.y);
      if (t.mf.hp <= 0) winFight(t); else if (t.pf.hp <= 0) loseFight(t);
    } else if (S.hp != null && S.hp < st.hp) S.hp = Math.min(st.hp, S.hp + st.hp * .04 * dt);
    for (const k2 in World.cd) World.cd[k2] = Math.max(0, World.cd[k2] - dt);
    for (const k2 of ['haste', 'goldB', 'freeze', 'iron', 'reflect', 'undying', 'fortune']) if (World[k2] > 0) World[k2] -= dt;
    // 동료가 뒤따라옴
    { const pt = World.petPos || (World.petPos = { x: hero.x, y: hero.y, d4: 2, walk: 0 }), want = Math.hypot(hero.x - pt.x, hero.y - pt.y); if (want > 300) { pt.x = hero.x; pt.y = hero.y; } if (want > 38) { const sp = Math.min(want - 38, 200 * dt * (World.haste > 0 ? 2 : 1)); pt.x += (hero.x - pt.x) / want * sp; pt.y += (hero.y - pt.y) / want * sp; pt.d4 = dir4(hero.x - pt.x, hero.y - pt.y); pt.moving = true; pt.walk += dt; } else pt.moving = false; }
    for (let i = World.later.length - 1; i >= 0; i--) { const L = World.later[i]; L.t -= dt; if (L.t <= 0) { World.later.splice(i, 1); try { L.fn(); } catch (e) { console.error(e); } } }
    // 필드 보스
    if (!World.mons.some(m => m.boss && m.alive)) { World.bossT -= dt; if (World.bossT <= 0) { World.bossT = 240; spawnBoss(); } }
    if (World.regen > 0) { World.regen -= dt; const amt = st.hp * .06 * dt; S.hp = Math.min(st.hp, (S.hp == null ? st.hp : S.hp) + amt); if (t && t.type === 'fight') t.pf.hp = Math.min(t.pf.maxHp, t.pf.hp + amt); }
    if (World.rage > 0) { World.rage -= dt; if (rand() < dt * 20) World.parts.push({ x: hero.x + (rand() - .5) * 26, y: hero.y - rand() * 44, vx: 0, vy: -50, t: .5, max: .5, c: '#ff5a4a', g: 0 }); }
    World.autoT = Math.max(0, (World.autoT || 0) - dt);
    if (S.autoPot && World.task && World.task.type === 'fight' && World.autoT <= 0) { const r = World.task.pf.hp / World.task.pf.maxHp; if (r < .35 && (World.potion(r < .2 && S.cons.pot2 > 0 ? 'pot2' : 'pot1') || World.potion('pot2'))) { World.autoT = 1.5; A.emit('autopot'); } }
    hero.swing = Math.max(0, hero.swing - dt / (hero.swDur || .45)); hero.lunge = Math.max(0, hero.lunge - dt * 6); if (hero.hitT) hero.hitT = Math.max(0, hero.hitT - dt);
    for (const n of World.nodes) if (!n.ready) { n.t -= dt; if (n.t <= 0) n.ready = true; }
    for (let i = 0; i < World.mons.length; i++) {
      const m = World.mons[i]; if (m.hitT) m.hitT = Math.max(0, m.hitT - dt); if (m.atk) m.atk = Math.max(0, m.atk - dt);
      if (!m.alive) { if (m.boss) { World.mons.splice(i, 1); i--; continue; } m.respawn -= dt * (World.dg ? .35 : 1); if (m.respawn <= 0) World.mons[i] = spawnMon(); continue; }
      m.frame += dt * (m.atk > 0 ? 14 : 9);
      if ((World.task && World.task.mon === m && World.task.type === 'fight') || World.freeze > 0) { m.moving = false; continue; }
      m.wait -= dt; if (m.wait <= 0) { let nx, ny, n = 0; do { nx = Math.max(60, Math.min(W - 60, m.x + (rand() - .5) * 200)); ny = Math.max(120, Math.min(H - 60, m.y + (rand() - .5) * 160)); } while (blocked(nx, ny) && ++n < 10); m.tx = nx; m.ty = ny; m.wait = 2 + rand() * 4; }
      const mx = m.tx - m.x, my = m.ty - m.y, md = Math.hypot(mx, my); m.moving = md > 2; if (m.moving) { m.x += mx / md * 30 * dt; m.y += my / md * 30 * dt; m.walk += dt; m.dir = Math.sign(mx) || 1; m.d4 = dir4(mx, my); }
      if (m.golden && rand() < dt * 6) spark(m.x + (rand() - .5) * 30, m.y - 20 - rand() * 20, '#ffe36b');
    }
    if (!World.chest) { World.chestT -= dt; if (World.chestT <= 0) { const [x, y] = freePos(); World.chest = { x, y, life: 45, open: 0 }; A.emit('toast', '어딘가에 보물상자가 나타났어요! (작은 지도에 ★)'); } }
    else { const c = World.chest; if (c.open) { c.open -= dt; if (c.open <= 0) { World.chest = null; World.chestT = 40 + rand() * 40; } } else { c.life -= dt; if (rand() < dt * 3) spark(c.x + (rand() - .5) * 24, c.y - 20, '#fff6a8'); if (c.life <= 0) { World.chest = null; World.chestT = 30 + rand() * 30; } } }
    const look = A.myLook(); if (look.maxg >= 6) { sparkT -= dt; if (sparkT <= 0) { sparkT = look.maxg >= 8 ? .05 : look.maxg >= 7 ? .09 : .14; World.parts.push({ x: hero.x + (rand() - .5) * 34, y: hero.y - 10 - rand() * 44, vx: 0, vy: -14, t: .9, max: .9, c: look.maxg === 8 ? `hsl(${Math.floor(rand() * 360)},100%,70%)` : look.maxg === 7 ? '#ffe36b' : '#ff9aac', star: true, g: 0 }); } }
    if (A.Net && A.Net.state === 'on') {
      A.Net.pos(World.mi, hero.x, hero.y, hero.dir, moving);
      for (const p of A.Net.others()) { if (p.rx == null || Math.abs(p.rx - p.x) > 200 || Math.abs(p.ry - p.y) > 200) { p.rx = p.x; p.ry = p.y; } const q = Math.min(1, dt * 8), ox = p.rx, oy = p.ry; p.rx += (p.x - p.rx) * q; p.ry += (p.y - p.ry) * q; const mv = Math.hypot(p.rx - ox, p.ry - oy) > .1; p.walkT = (p.walkT || 0) + (mv ? dt : 0); if (mv) p.d4 = dir4(p.rx - ox, p.ry - oy); p.mvNow = mv; if (p.map === World.mi && p.look && p.look.maxg >= 6 && rand() < dt * 6) World.parts.push({ x: p.rx + (rand() - .5) * 30, y: p.ry - 10 - rand() * 40, vx: 0, vy: -14, t: .8, max: .8, c: p.look.maxg === 8 ? `hsl(${Math.floor(rand() * 360)},100%,70%)` : '#ffe36b', star: true, g: 0 }); }
    }
    for (let i = World.floats.length - 1; i >= 0; i--) { const f = World.floats[i]; f.t -= dt; f.y -= 26 * dt; if (f.t <= 0) World.floats.splice(i, 1); }
    for (let i = World.parts.length - 1; i >= 0; i--) { const p = World.parts[i]; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g == null ? 80 : p.g) * dt; if (p.t <= 0) World.parts.splice(i, 1); }
    for (let i = World.fx.length - 1; i >= 0; i--) { const f = World.fx[i]; f.t -= dt; if (f.t <= 0) World.fx.splice(i, 1); }
    World.shake = Math.max(0, World.shake - dt * 20);
    // 카메라
    const c = World.cam, q = 1 - Math.exp(-dt * 6); c.x += (hero.x - VW / 2 - c.x) * q; c.y += (hero.y - VH / 2 - 10 - c.y) * q; clampCam();
  }

  /* ---------- 무기별 공격 연출 ---------- */
  World.fxTypes = {};
  // 무기 동작 시작: 동작마다 길이·닿는 순간이 다름 (휘두르기/찌르기/활 쏘기/주문)
  const SWING = { slash: [.42, .5], thrust: [.5, .55], shoot: [.66, .66], spellcast: [.56, .7] };
  function startSwing() {
    const an = ATK_ANIM(A.myLook()), [D, h] = SWING[an] || [.45, .5];
    hero.swing = 1; hero.swDur = D; hero.cast = null; hero.atkT = 0; hero.hitAt = D * h; hero.lunge = an === 'slash' || an === 'thrust' ? 1 : 0;
    if (an === 'shoot') A.audio && later(D * h * .9, () => A.audio('shoot'));
    return D * h;
  }
  World.startSwing = startSwing;
  function weaponFx(mon, crit) {
    const look = A.myLook(), id = look.weapon && look.weapon.id, it = id ? A.ITEM[id] : null, cat = it ? it.cat : 'fist', g = it ? it.grade : 0;
    const col = g === 8 ? `hsl(${Math.floor(performance.now() / 6) % 360},100%,70%)` : g === 7 ? '#ffe36b' : A.ART.MET[g] || '#ffffff';
    const hx = hero.x + hero.dir * 12, hy = hero.y - 26, mx = mon.x, my = mon.y - 20;
    hero.aim = Math.atan2(my - hy, mx - hx);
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
    // 등급이 높을수록 화려하게
    if (g >= 3) add('glint', .3);
    if (g >= 5) { burst(10, col); add('ring', .35, { big: 1.2 }); }
    if (g >= 6) add('bolt', .3, { col: g === 8 ? '#ff9af8' : g === 7 ? '#ffe36b' : '#ff6b8a' });
    if (g >= 7) for (let i = 0; i < 10; i++) World.parts.push({ x: mx, y: my, vx: (rand() - .5) * 200, vy: (rand() - .5) * 200 - 40, t: .7, max: .7, c: g === 8 ? `hsl(${Math.floor(rand() * 360)},100%,70%)` : '#ffe36b', star: true });
    if (g >= 8) add('prism', .5);
  }
  function drawFx(c, f) {
    const p = 1 - f.t / f.T, a = Math.max(0, 1 - p);
    if (f.type === 'spr') {
      const F = FXI[f.key], im = F && fxImg(f.key, f.tint); if (!im) return;
      const fr = f.loop ? Math.floor(p * F.n * 2) % F.n : Math.min(F.n - 1, Math.floor(p * F.n));
      const x = f.move ? f.fx0 + (f.x - f.fx0) * p : f.x, y = f.move ? f.fy0 + (f.y - f.fy0) * p : f.y, w = F.w * f.sc, h = F.h * f.sc;
      c.save(); c.globalAlpha = f.move ? 1 : Math.min(1, a * 2.2); c.translate(x, y);
      if (f.rot != null) c.rotate(f.rot); else if (f.flip) c.scale(-1, 1);
      c.drawImage(im, fr * F.w, 0, F.w, F.h, -w / 2, -h / 2, w, h); c.restore(); return;
    }
    c.save(); c.globalAlpha = a; c.lineCap = 'round'; c.shadowColor = f.col; c.shadowBlur = 8;
    switch (f.type) {
      case 'slash': { const r = 22 * (f.big || 1), s0 = -2.2 + p * 1.2; c.strokeStyle = '#fff'; c.lineWidth = 6 * (f.big || 1) * a; c.beginPath(); c.arc(f.mx - f.dir * 4, f.my, r, s0, s0 + 2.2); c.stroke(); c.strokeStyle = f.col; c.lineWidth = 3 * a; c.stroke(); break; }
      case 'stab': { const o = f.off || 0, l = 24 * p; c.strokeStyle = f.col; c.lineWidth = 3; c.beginPath(); c.moveTo(f.mx - f.dir * (14 - l * .3), f.my - 4 + o); c.lineTo(f.mx + f.dir * (l - 8), f.my - 4 + o); c.stroke(); break; }
      case 'thrust': { c.strokeStyle = '#fff'; c.lineWidth = 7 * a; c.beginPath(); c.moveTo(f.hx, f.hy); c.lineTo(f.mx + f.dir * 26 * p, f.my); c.stroke(); c.strokeStyle = f.col; c.lineWidth = 3 * a; c.stroke(); break; }
      case 'spin': { c.strokeStyle = f.col; c.lineWidth = 5 * a; c.beginPath(); c.arc(hero.x, hero.y - 22, 28, p * 8, p * 8 + 4.5); c.stroke(); break; }
      case 'ring': { const r = 8 + 34 * p * (f.big || 1); c.strokeStyle = f.col; c.lineWidth = 4 * a; c.beginPath(); c.ellipse(f.mx, f.my + 18, r, r * .35, 0, 0, 7); c.stroke(); break; }
      case 'arrow': { const x = f.hx + (f.mx - f.hx) * p, y = f.hy + (f.my - f.hy) * p, ang = Math.atan2(f.my - f.hy, f.mx - f.hx); c.globalAlpha = 1; c.translate(x, y); c.rotate(ang); c.strokeStyle = f.bolt ? '#cfd6de' : '#8a5a32'; c.lineWidth = f.bolt ? 3 : 2; c.beginPath(); c.moveTo(-14, 0); c.lineTo(6, 0); c.stroke(); c.fillStyle = f.col; c.beginPath(); c.moveTo(10, 0); c.lineTo(4, -4); c.lineTo(4, 4); c.fill(); break; }
      case 'orb': { const x = f.hx + (f.mx - f.hx) * p, y = f.hy + (f.my - f.hy) * p - Math.sin(p * Math.PI) * 14; c.globalAlpha = 1; const G = c.createRadialGradient(x, y, 0, x, y, 10); G.addColorStop(0, '#fff'); G.addColorStop(.4, f.col); G.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = G; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill(); if (rand() < .6) World.parts.push({ x, y, vx: (rand() - .5) * 30, vy: (rand() - .5) * 30, t: .3, max: .3, c: f.col, g: 0 }); break; }
      case 'runes': { c.strokeStyle = f.col; c.lineWidth = 2; c.save(); c.translate(f.mx, f.my + 20); c.scale(1, .4); c.rotate(p * 4); c.beginPath(); c.arc(0, 0, 24, 0, 7); c.stroke(); c.beginPath(); for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3; c.lineTo(Math.cos(q) * 24, Math.sin(q) * 24); } c.closePath(); c.stroke(); c.restore(); if (p > .4) { c.strokeStyle = '#fff'; c.lineWidth = 3; for (const o of [-10, 0, 10]) { c.beginPath(); c.moveTo(f.mx + o, f.my - 50); c.lineTo(f.mx + o * .3, f.my + (p - .4) * 60 - 20); c.stroke(); } } break; }
      case 'crescent': { c.fillStyle = f.col; c.translate(f.mx, f.my); c.rotate(-1 + p * 2.4); c.beginPath(); c.arc(0, 0, 30, -1.2, 1.2); c.arc(-10, 0, 26, 1.1, -1.1, true); c.closePath(); c.fill(); break; }
      case 'lash': { c.strokeStyle = f.col; c.lineWidth = 3 * a + 1; c.beginPath(); c.moveTo(f.hx, f.hy); const q = Math.min(1, p * 1.6), ex = f.hx + (f.mx - f.hx) * q, ey = f.hy + (f.my - f.hy) * q; c.bezierCurveTo((f.hx + ex) / 2, f.hy - 30, (f.hx + ex) / 2, ey + 30, ex, ey); c.stroke(); break; }
      case 'punch': { const r = 6 + 14 * p, o = f.off || 0; c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5, rr = i % 2 ? r * .45 : r; c.lineTo(f.mx + Math.cos(q) * rr, f.my - 6 + o + Math.sin(q) * rr); } c.closePath(); c.fill(); c.strokeStyle = f.col; c.lineWidth = 2; c.stroke(); break; }
      case 'shot': { c.strokeStyle = '#ffe36b'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(f.hx + f.dir * 10, f.hy); c.lineTo(f.mx, f.my); c.stroke(); c.fillStyle = '#fff6a8'; c.beginPath(); c.arc(f.hx + f.dir * 12, f.hy, 7 * a, 0, 7); c.fill(); break; }
      case 'glint': { const r = 26 * p; c.strokeStyle = f.col; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + p * 2; c.beginPath(); c.moveTo(f.mx + Math.cos(q) * r * .3, f.my + Math.sin(q) * r * .3); c.lineTo(f.mx + Math.cos(q) * r, f.my + Math.sin(q) * r); c.stroke(); } break; }
      case 'bolt': { c.strokeStyle = '#fff'; c.lineWidth = 3; c.shadowBlur = 14; c.beginPath(); let x = f.mx + (rand() - .5) * 10, y = f.my - 120; c.moveTo(x, y); while (y < f.my) { y += 12; x += (rand() - .5) * 16; c.lineTo(x, y); } c.stroke(); c.strokeStyle = f.col; c.lineWidth = 1.5; c.stroke(); break; }
      case 'prism': { for (let i = 0; i < 3; i++) { c.strokeStyle = `hsl(${(performance.now() / 4 + i * 120) % 360},100%,65%)`; c.lineWidth = 3 * a; c.beginPath(); c.ellipse(f.mx, f.my + 10, 14 + p * 50 + i * 8, (14 + p * 50 + i * 8) * .4, 0, 0, 7); c.stroke(); } break; }
      case 'whirl': { for (let i = 0; i < 3; i++) { c.strokeStyle = i === 1 ? '#fff' : f.col; c.lineWidth = (6 - i * 1.5) * a; c.beginPath(); c.ellipse(f.mx, f.my - 18, 50 + i * 16, (50 + i * 16) * .45, 0, p * 12 + i, p * 12 + i + 4); c.stroke(); } break; }
      case 'heal': { c.strokeStyle = f.col; c.lineWidth = 3 * a; for (let i = 0; i < 2; i++) { const r = 10 + p * 40 + i * 12; c.beginPath(); c.ellipse(f.mx, f.my, r, r * .4, 0, 0, 7); c.stroke(); } c.fillStyle = 'rgba(124,255,154,' + .25 * a + ')'; c.fillRect(f.mx - 14, f.my - 70 * p - 10, 28, 70 * p + 10); break; }
      case 'claw': { c.strokeStyle = '#ff6b6b'; c.lineWidth = 3; for (const o of [-6, 0, 6]) { c.beginPath(); c.moveTo(f.mx - 10 + o, f.my - 12 + p * 6); c.lineTo(f.mx + 6 + o, f.my + 10 + p * 6); c.stroke(); } break; }
    }
    c.restore();
  }

  /* ---------- 이펙트 그림 (CC0, js/fx_data.js) ---------- */
  const FXI = {}, FXT = {};
  if (window.FXDATA) for (const k in window.FXDATA) { const d = window.FXDATA[k], im = new Image(); im.src = d.src; FXI[k] = { im, w: d.w, h: d.h, n: d.n }; }
  // 색 입힌 판 (밝은 부분은 살리고 색만 덮음)
  function fxImg(key, tint) {
    const f = FXI[key]; if (!f || !f.im.complete || !f.im.naturalWidth) return null; if (!tint) return f.im;
    const ck = key + tint; if (FXT[ck]) return FXT[ck];
    const c = document.createElement('canvas'); c.width = f.im.naturalWidth; c.height = f.im.naturalHeight; const x = c.getContext('2d');
    x.drawImage(f.im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .62; x.fillStyle = tint; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = .35; x.drawImage(f.im, 0, 0);
    return FXT[ck] = c;
  }
  // 그림 이펙트 하나: 위치(x,y), 이동(fx0,fy0 → x,y), 시간 T
  function sprFx(key, x, y, tint, sc = 1, T, extra) { const f = FXI[key]; if (!f) return; World.fx.push(Object.assign({ type: 'spr', key, x, y, tint, sc, t: T || f.n * .055, T: T || f.n * .055, flip: x < hero.x }, extra || {})); }
  World.sprFx = sprFx; World.fxImg = fxImg; World.FXI = FXI;
  const later = (t, fn) => World.later.push({ t, fn });

  /* ---------- 스킬 (직업별: 능력치 조건 + 골드) ---------- */
  World.SKILLS = A.SKILLDEFS;
  World.SK = Object.fromEntries(World.SKILLS.map(s => [s.id, s]));
  World.cd = {}; World.rage = 0; World.haste = 0; World.goldB = 0; World.regen = 0; World.shieldHp = 0;
  A.clsOf = id => A.CLASSES.find(c => c[0] === id);
  A.learnSkill = function (id) {
    const S = A.S, sk = World.SK[id]; if (!sk || S.sklearn.includes(id)) return '이미 배웠어요';
    const have = S.st[sk.cls] || 0, cn = A.clsOf(sk.cls);
    if (have < sk.req) return `${A.STATS.find(x => x[0] === sk.cls)[1]}이(가) ${sk.req} 필요해요 (지금 ${have}) · ${cn[1]} 스킬`;
    if (S.gold < sk.price) return '골드가 모자라요';
    S.gold -= sk.price; S.sklearn.push(id); const e = S.skbar.indexOf(null); if (e >= 0) S.skbar[e] = id;
    A.save(); A.emit('skbar'); return null;
  };
  A.setSkillSlot = function (slot, id) { const S = A.S, j = S.skbar.indexOf(id); if (j >= 0) S.skbar[j] = S.skbar[slot]; S.skbar[slot] = id; A.save(); A.emit('skbar'); };
  // 스킬 위력: 그 직업 능력치 1점당 +0.3%
  A.skillPow = sk => 1 + (A.S.st[sk.cls] || 0) * .003;
  function skillVisual(sk, targets) {
    const fx = sk.fx; if (!fx) return 0; const [key, where, tint, sc] = fx, hit = sk.hitFx;
    const hy = hero.y - 26;
    if (where === 'hero') { sprFx(key, hero.x, hero.y - 24, tint, sc); return .1; }
    if (where === 'mon' || where === 'each') { (where === 'mon' ? targets.slice(0, 1) : targets).forEach((m, i) => later(i * .05, () => sprFx(key, m.x, m.y - 22, tint, sc))); return .12; }
    if (where === 'proj') { const m = targets[0]; if (!m) return 0; const d = Math.hypot(m.x - hero.x, m.y - hero.y), T = Math.min(.35, .12 + d / 900); sprFx(key, m.x, m.y - 22, tint, sc, T, { fx0: hero.x + hero.dir * 10, fy0: hy, move: 1, loop: 1, rot: Math.atan2(m.y - 22 - hy, m.x - hero.x - hero.dir * 10) }); if (hit) later(T, () => sprFx(hit[0], m.x, m.y - 22, hit[1], hit[2])); return T; }
    if (where === 'fall') { targets.forEach((m, i) => { const dl = i * .07; later(dl, () => sprFx(key, m.x, m.y - 22, tint, sc, .38, { fx0: m.x - 90, fy0: m.y - 260, move: 1, loop: 1, rot: Math.atan2(238, 90) })); if (hit) later(dl + .38, () => { sprFx(hit[0], m.x, m.y - 22, hit[1], hit[2]); World.shake = Math.max(World.shake, 5); }); }); return .4; }
    return 0;
  }
  World.useSkill = function (i) {
    const S = A.S, id = typeof i === 'number' ? S.skbar[i] : i, sk = World.SK[id], st = A.stat();
    if (!sk) return A.emit('toast', '빈 칸이에요. 마을의 스킬 스승에게 배우고 「능력치」에서 끼워요');
    if ((World.cd[sk.id] || 0) > 0) return A.emit('toast', `${sk.name}: ${Math.ceil(World.cd[sk.id])}초 뒤에 쓸 수 있어요`);
    let t = World.task;
    const pw = (st.atk + (sk.defScale ? st.def * 2 : 0)) * A.skillPow(sk);
    const hpNow = () => (S.hp == null ? st.hp : S.hp);
    const healMe = amt => { S.hp = Math.min(st.hp, hpNow() + amt); if (t && t.type === 'fight') t.pf.hp = Math.min(t.pf.maxHp, t.pf.hp + amt); floatText(hero.x, hero.y - 70, '+' + A.fmt(amt), '#5ff28a', true); };
    const hitMon = (m, mul, delay) => {
      const inFight = t && t.type === 'fight' && t.mon === m, def = inFight ? t.mf.def : m.st.def;
      let mm = mul;
      if (sk.dice) { const d = 1 + Math.floor(rand() * 12); mm = d; later(delay, () => floatText(m.x, m.y - 90, '주사위 ' + d + '!', d >= 10 ? '#ffd23f' : '#ffb8f0', true)); }
      if (sk.jackpot && rand() < .15) { mm = 30; later(delay, () => { floatText(m.x, m.y - 92, '잭팟!!', '#ffd23f', true); World.shake = 9; }); }
      if (sk.exec && m.hp / m.st.hp < .3) mm *= 2;
      const crit = sk.critAll ? rand() < .3 + (S.st.luk || 0) * .0005 : sk.id === 'a_snipe';
      let dmg = Math.max(1, pw * Math.pow(mm, sk.k === 'aoe' ? .78 : .85) * (.92 + rand() * .16) - def * .6) * (crit ? 1.8 : 1) * (m.boss ? 1 + st.sk.giant / 100 : 1);
      if (inFight) { t.mf.hp -= dmg; m.hp = Math.max(0, t.mf.hp); if (sk.burn) t.mf.dots.push({ dps: pw * .35, t: 4 }); if (sk.poison) t.mf.dots.push({ dps: pw * .25, t: 6 }); if (sk.freeze) t.mf.cd += sk.freeze / (m.boss ? 2 : 1); if (sk.stun) t.mf.cd += sk.stun / (m.boss ? 2 : 1); }
      else { m.hp -= dmg * (sk.burn || sk.poison ? 1.4 : 1); if (m.hp <= 0 && m.alive) later(delay + .05, () => { if (m.alive) winFight({ mon: m }, true); }); }
      if (sk.stun || sk.freeze) m.wait = Math.max(m.wait, sk.stun || sk.freeze);
      if (sk.jackpot && mm < 30) S.gold += Math.round(A.monGold(m.lv) * 2);
      later(delay, () => { m.hitT = .3; floatText(m.x, m.y - 62, (crit ? '치명! ' : '') + A.fmt(dmg), sk.col, true); for (let k2 = 0; k2 < 8; k2++) spark(m.x, m.y - 18, sk.col); });
      return dmg;
    };
    hero.swing = 1; hero.swDur = .5; { const lk = A.myLook(), wc = lk.weapon && A.ITEM[lk.weapon.id] ? A.ITEM[lk.weapon.id].cat : null; hero.cast = (!wc || wc === 'tome') && (sk.cls === 'int' || sk.cls === 'con' || sk.k !== 'hit' && sk.k !== 'aoe') ? 'spellcast' : null; hero.lunge = sk.k === 'hit' || sk.k === 'aoe' ? 1 : 0; }
    if (sk.k === 'hit') {
      if (!t || t.type !== 'fight') { // 싸우는 중이 아니면 가까운 몬스터를 찾아 바로 붙음
        let best = null, bd = 240; for (const m of World.mons) if (m.alive) { const d = Math.hypot(m.x - hero.x, m.y - hero.y); if (d < bd) { bd = d; best = m; } }
        if (!best) return A.emit('toast', '가까이에 몬스터가 없어요');
        startFight(best); t = World.task;
      }
      const m = t.mon; hero.dir = Math.sign(m.x - hero.x) || 1; hero.d4 = dir4(m.x - hero.x, m.y - hero.y);
      const dl = skillVisual(sk, [m]); let dmg = 0;
      for (let h = 0; h < (sk.hits || 1); h++) { dmg += hitMon(m, sk.mul, dl + h * .18); if (h) later(dl + h * .18, () => skillVisual(Object.assign({}, sk, { hitFx: null }), [m])); }
      if (sk.drain) later(dl, () => healMe(dmg * sk.drain)); if (sk.heal) later(dl, () => healMe(st.hp * sk.heal));
      if (sk.freeze) later(dl, () => floatText(m.x, m.y - 86, '얼음!', '#7fdcff', true)); if (sk.stun) later(dl, () => floatText(m.x, m.y - 86, '기절!', '#ffe28a', true));
      later(dl, () => { World.shake = Math.max(World.shake, 6); }); A.audio && A.audio('great');
    } else if (sk.k === 'aoe') {
      const near = World.mons.filter(m => m.alive && Math.hypot(m.x - hero.x, m.y - hero.y) < sk.r); if (!near.length) return A.emit('toast', '주변에 몬스터가 없어요');
      const dl = skillVisual(sk, near);
      near.forEach((m, i) => hitMon(m, sk.mul, dl + i * .05));
      World.fx.push({ type: 'ring', t: .7, T: .7, col: sk.col, mx: hero.x, my: hero.y - 10, big: sk.r / 40 });
      later(dl, () => { World.shake = sk.mul >= 4 ? 9 : 4; }); A.audio && A.audio(sk.mul >= 4 ? 'great' : 'hit');
    } else if (sk.k === 'heal') {
      skillVisual(sk, []); healMe(st.hp * sk.pct * A.skillPow(sk) ** .3); if (sk.regen) World.regen = sk.regen;
      for (let k2 = 0; k2 < 18; k2++) World.parts.push({ x: hero.x + (rand() - .5) * 30, y: hero.y - rand() * 40, vx: 0, vy: -40, t: .9, max: .9, c: sk.col, star: true, g: 0 }); A.audio && A.audio('ding');
    } else if (sk.k === 'shield') {
      skillVisual(sk, []); const amt = st.hp * sk.pct * A.skillPow(sk); World.shieldHp = amt; if (t && t.type === 'fight') t.pf.shield = (t.pf.shield || 0) + amt;
      floatText(hero.x, hero.y - 70, '보호막 ' + A.fmt(amt), sk.col, true); A.audio && A.audio('ding');
    } else if (sk.k === 'buff') {
      skillVisual(sk, []); World[sk.buff] = sk.dur;
      floatText(hero.x, hero.y - 70, sk.name + '!', sk.col, true); A.audio && A.audio('great');
    } else if (sk.k === 'time') {
      skillVisual(sk, []); for (const k2 in World.cd) World.cd[k2] = 0; World.freeze = 4; if (t && t.type === 'fight') t.mf.cd += 4;
      floatText(hero.x, hero.y - 70, '시간 정지!', sk.col, true); World.fx.push({ type: 'ring', t: 1, T: 1, col: sk.col, mx: hero.x, my: hero.y - 20, big: 4 }); A.audio && A.audio('great');
    } else if (sk.k === 'treasure') {
      skillVisual(sk, []); World.chestT = 0; World.chest = null; floatText(hero.x, hero.y - 70, '보물 냄새가 나요!', sk.col, true); A.audio && A.audio('ding');
    }
    World.cd[sk.id] = sk.cd; A.emit('skill', sk.id);
  };

  /* ---------- 던전 (실시간 사냥 맵) ----------
     층마다 몬스터를 정해진 수만큼 잡으면 계단이 열림 → 마지막 층(탑은 5층마다)엔 보스 → 보상 + 출구 */
  const DVIS = { d0: 2, d1: 2, d2: 8, d3: 12, d4: 9 };
  function dgLv() { const g = World.dg, d = A.DMAP[g.id]; return d.floors ? Math.round(d.lv[0] + (d.lv[1] - d.lv[0]) * (g.floor - 1) / Math.max(1, d.floors - 1)) : A.towerLv(g.floor); }
  World.dgLv = () => World.dg ? dgLv() : 0;
  const dgBossFloor = () => { const g = World.dg, d = A.DMAP[g.id]; return d.floors ? g.floor >= d.floors : g.floor % 5 === 0; };
  World.enterDungeon = function (id, floor = 1) {
    const S = A.S, st = A.stat(); if (floor === 1 && (S.hp == null ? st.hp : S.hp) < st.hp * .3) { A.emit('toast', '체력이 너무 적어요. 여관에서 쉬고 와요'); return false; }
    const prev = World.dg; World.dg = { id, floor, kills: 0, need: 10 + Math.min(10, floor), boss: false, done: false, gold0: prev ? prev.gold0 : S.gold, lv0: prev ? prev.lv0 : S.lv };
    World.enter(DVIS[id] != null ? DVIS[id] : 2); World.task = null;
    hero.x = W / 2; hero.y = H - 140; hero.tx = hero.x; hero.ty = hero.y; World.cam.x = hero.x - VW / 2; World.cam.y = hero.y - VH / 2; clampCam();
    const d = A.DMAP[id]; A.emit('toast', `${d.name} ${floor}층 · 몬스터 Lv ${dgLv()} · ${World.dg.need}마리 잡으면 ${dgBossFloor() ? '보스 등장' : '계단 열림'}`); A.emit('mapchange', World.mi); A.audio && A.audio('great');
    return true;
  };
  World.exitDungeon = function () { const d = World.dg && A.DMAP[World.dg.id]; World.dg = null; const v = A.VILLAGES[d ? d.vill : (A.S.home || 0)]; World.enter(v.map); A.emit('mapchange', World.mi); };
  function dgKill(m) {
    const g = World.dg; if (!g) return;
    if (m.dgBoss) return dgBossDown(m);
    g.kills++;
    if (g.kills >= g.need && !g.boss && !World.portal) {
      if (dgBossFloor()) { g.boss = true; const d = A.DMAP[g.id], lv = Math.min(999, dgLv() + 5), last = !!d.floors, st = A.bMon(lv, last ? 'dx' : 'db'), bt = d.boss ? A.MAPS[d.boss[0]].mons[d.boss[1]] : m.type;
        let [x, y] = freePos(); for (let k2 = 0; k2 < 20 && Math.hypot(x - hero.x, y - hero.y) < 260; k2++) [x, y] = freePos();
        World.mons.push({ x, y, tx: x, ty: y, wait: 2, type: bt, lv, st, hp: st.hp, alive: true, walk: 0, dir: 1, d4: 2, boss: true, dgBoss: true, frame: 0, atk: 0, name: last ? d.bossName : `${g.floor}층 수문장 ${bt[0]}` });
        A.emit('toast', `보스 「${last ? d.bossName : g.floor + '층 수문장'}」 등장! 작은 지도의 깜빡이는 점`); World.shake = 8; A.audio && A.audio('great'); }
      else openPortal('down');
    }
  }
  function openPortal(kind) { let [x, y] = freePos(); for (let k2 = 0; k2 < 30 && Math.hypot(x - hero.x, y - hero.y) > 400; k2++) [x, y] = freePos(); World.portal = { x, y, kind }; A.emit('toast', kind === 'down' ? '아래층 계단이 열렸어요! (빛나는 곳)' : '출구가 열렸어요'); A.audio && A.audio('ding'); }
  function dgBossDown(m) {
    const S = A.S, g = World.dg, d = A.DMAP[g.id]; S.dclear = S.dclear || {}; let msg = [];
    for (let i = 0; i < 8; i++) later(i * .08, () => sprFx('burst', m.x + (rand() - .5) * 60, m.y - 30 - rand() * 40, '#ffd23f', 1.5)); World.shake = 12;
    if (d.floors) {
      const first = !S.dclear[g.id]; S.dclear[g.id] = (S.dclear[g.id] || 0) + 1;
      const pool = A.uniquesFrom(g.id); if (pool.length && (first || rand() < .35)) { const u = A.makeUnique(pool[Math.floor(rand() * pool.length)]); msg.push('유니크 「' + A.ITEM[u.id].name + '」'); }
      if (rand() < .3) { S.cons.egg2 = (S.cons.egg2 || 0) + 1; msg.push('반짝이는 알'); }
      if (g.id === 'd3' && first) { S.skins = S.skins || []; if (!S.skins.includes('angel')) { S.skins.push('angel'); msg.push('스킨 「천사의 빛」'); } }
      S.cons.rune = (S.cons.rune || 0) + 3 + g.floor; msg.push('마법부여석 ' + (3 + g.floor));
      A.emit('toast', `${d.name} 정복!${first ? ' (첫 정복)' : ''} ` + msg.join(' · ')); openPortal('exit');
    } else {
      S.towerBest = Math.max(S.towerBest || 0, g.floor);
      if (rand() < .25 + g.floor / 200) { const pool = A.uniquesFrom('d4'), u = A.makeUnique(pool[Math.floor(rand() * pool.length)]); msg.push('유니크 「' + A.ITEM[u.id].name + '」'); }
      if (g.floor % 10 === 0) { S.cons.egg3 = (S.cons.egg3 || 0) + 1; msg.push('전설의 알'); }
      if (g.floor >= 30) { S.skins = S.skins || []; if (!S.skins.includes('demon')) { S.skins.push('demon'); msg.push('스킨 「마왕의 그림자」'); } }
      S.cons.rune = (S.cons.rune || 0) + 2; A.emit('toast', `${g.floor}층 수문장 격파! 최고 ${S.towerBest}층 ` + msg.join(' · ')); openPortal('down');
    }
    A.save(); A.burst && A.burst(7);
  }
  function usePortal() {
    const P = World.portal, g = World.dg; if (!P || !g) return;
    if (P.kind === 'exit') { A.emit('toast', '던전을 나왔어요. 수고했어요!'); return World.exitDungeon(); }
    if (!A.DMAP[g.id].floors) A.S.towerBest = Math.max(A.S.towerBest || 0, g.floor);
    World.enterDungeon(g.id, g.floor + 1);
  }
  function drawPortal(tm) {
    const P = World.portal; if (!P) return; const col = P.kind === 'exit' ? '#7cff9a' : '#9b8bff';
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { ctx.globalAlpha = .5 - i * .12; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(P.x, P.y, 26 + i * 6 + Math.sin(tm * 3 + i) * 3, 10 + i * 2, 0, 0, 7); ctx.stroke(); }
    const G = ctx.createRadialGradient(P.x, P.y - 30, 0, P.x, P.y - 30, 60); G.addColorStop(0, col + 'aa'); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = .7; ctx.fillStyle = G; ctx.fillRect(P.x - 60, P.y - 90, 120, 120); ctx.restore();
    label(P.kind === 'exit' ? '출구 (누르기)' : '아래층으로 ▼', P.x, P.y - 52, col, 10);
  }

  /* ---------- 필드 보스 ---------- */
  const night = () => { const h = new Date().getHours(); return h >= 19 && h < 23; };
  World.night = night;
  function spawnBoss() {
    const M = A.MAPS[World.mi], LV = A.mapLv(World.mi), lv = Math.min(999, LV[1] + 3), st = A.bMon(lv, 'b');
    let [x, y] = freePos(); for (let k2 = 0; k2 < 20 && Math.hypot(x - hero.x, y - hero.y) < 300; k2++) [x, y] = freePos();
    const m = { x, y, tx: x, ty: y, wait: 2, type: M.mons[0], lv, st, hp: st.hp, alive: true, walk: 0, dir: 1, d4: 2, golden: false, boss: true, frame: 0, atk: 0, name: (A.FBOSS_N[World.mi] || '대왕') + ' ' + M.mons[0][0] };
    World.mons.push(m); if (A.S.bossCall) delete A.S.bossCall[World.mi];
    A.emit('toast', `필드 보스 「${m.name}」 등장!${night() ? ' (밤 축제: 보상 2배)' : ''}`); A.audio && A.audio('great'); World.shake = 6;
    return m;
  }
  A.FBOSS_N = ['대왕', '거대한', '광산 군주', '파라오', '늪의 군주', '설원 거인', '화염 군주', '수정 여왕', '폭풍 군주', '심연 공작', '버섯 대왕', '해적 선장', '망령 기사단장', '사탕 여왕', '기계 황제'];
  World.spawnBoss = spawnBoss;


  /* ---------- 결과 처리 ---------- */
  function finishGather(n) {
    const M = A.MAPS[World.mi], st = A.stat(), pool = M.matIds.filter(id => A.MAT[id].src === n.kind);
    const pick = () => { const ws = pool.map(id => A.MAT[id].rare ? 1.5 : 10); let r = rand() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r < 0) return pool[i]; } return pool[0]; };
    const got = {}, lucky = rand() < .06, times = lucky ? 4 : 1 + (rand() < .35 + st.sk.luck / 100 ? 1 : 0);
    for (let i = 0; i < times; i++) { const id = pick(); got[id] = (got[id] || 0) + 1; }
    if (lucky) floatText(n.x, n.y - 70, '대박 채집!', '#ffd23f', true);
    Object.keys(got).forEach((id, i) => { A.addMat(id, got[id]); floatText(n.x, n.y - 48 - i * 16, A.MAT[id].name + ' +' + got[id], A.MAT[id].rare ? '#ffd23f' : '#ffffff'); A.emit('gain', A.MAT[id], got[id]); });
    A.gainExp(3 + A.needExp(A.S.lv) * .006); A.quest('gather'); A.vquest('gather', World.mi);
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
    lines.forEach((s, i) => floatText(c.x, c.y - 48 - i * 15, s, i === 0 ? '#ffd23f' : '#ffffff'));
    for (let i = 0; i < 24; i++) spark(c.x, c.y - 16, i % 2 ? '#ffd23f' : '#ffffff');
    A.audio && A.audio('great'); A.emit('chest', lines); A.save();
  }
  World.openChest = openChest;
  function startFight(m) { const s = m.st, pf = A.playerFighter(); if (World.shieldHp > 0) pf.shield = (pf.shield || 0) + World.shieldHp; World.task = { type: 'fight', mon: m, pf, mf: A.fighter({ name: m.name || m.type[0], atk: s.atk, def: s.def, hp: s.hp, curHp: m.hp, spd: s.spd, boss: !!m.boss }) }; }
  World.startFight = startFight; World.winFight = winFight; World.loseFight = loseFight;
  function winFight(t, keep, fb) { // fb: 턴제 전투에서 이미 경험치·골드를 받음
    const m = t.mon, M = A.MAPS[World.mi], st = A.stat(), nb = m.boss && night() ? 2 : 1, mul = m.boss ? 20 * nb : m.golden ? 3 : 1;
    if (!m.alive) return; m.alive = false; m.respawn = 5 + rand() * 4; if (!keep) { World.task = null; World.shieldHp = 0; }
    const exp = fb ? 0 : A.gainExp(A.monExp(m.lv) * mul * A.lvMul(m.lv) * (m.dgm ? 1.6 : m.elite ? 3 : 1) * (m.dgBoss ? 2 : 1)), gold = fb ? 0 : A.gainGold(A.monGold(m.lv) * (m.boss ? 25 * nb : m.golden ? 8 : 1) * (World.goldB > 0 ? 3 : 1));
    const pool = M.matIds.filter(id => A.MAT[id].src === 'h'), n = ((m.boss ? 4 * nb : m.golden ? 3 : 1) + (rand() < .4 + st.sk.luck / 100 ? 1 : 0)) * (World.fortune > 0 ? 2 : 1);
    for (let i = 0; i < n; i++) { const id = m.golden || m.boss ? M.matIds[7 + Math.floor(rand() * 3)] : pool[Math.floor(rand() * pool.length)]; if (!m.golden && A.MAT[id].rare && rand() < .55) continue; A.addMat(id, 1); floatText(m.x, m.y - 62 - i * 15, A.MAT[id].name + ' +1', A.MAT[id].rare ? '#ffd23f' : '#ffffff'); A.emit('gain', A.MAT[id], 1); }
    if (rand() < (m.golden ? .6 : .05)) { A.S.cons.rune = (A.S.cons.rune || 0) + 1; floatText(m.x, m.y - 104, '마법부여석 +1', '#c69bff'); }
    if (m.golden) { A.S.goldKills = (A.S.goldKills || 0) + 1; A.emit('toast', '황금 ' + m.type[0] + ' 처치! 보상 대박!'); }
    if (m.boss && !m.dgBoss) {
      A.S.fbKills = (A.S.fbKills || 0) + 1; A.S.cons.rune = (A.S.cons.rune || 0) + 2 * nb; A.vquest('boss', World.mi);
      let drop = null; if (rand() < .45 * nb) { drop = A.dropItem(1.1); floatText(m.x, m.y - 120, '장비 획득! ' + A.GRADES[A.ITEM[drop.id].grade] + '급', '#ffd23f', true); }
      A.emit('bossdown', m, drop); World.shake = 10; for (let i = 0; i < 6; i++) later(i * .08, () => sprFx('burst', m.x + (rand() - .5) * 50, m.y - 30 - rand() * 30, '#ffd23f', 1.4));
    }
    A.vquest('kill', World.mi);
    if (World.dg) dgKill(m);
    if (!fb) floatText(m.x, m.y - 34, '+' + A.fmt(exp) + ' EXP  +' + A.fmt(gold) + 'G', '#8fffb0');
    if (m.boss && !m.dgBoss && rand() < .12) { const pool = A.uniquesFrom('fb'), u = A.makeUnique(pool[Math.floor(rand() * pool.length)]); A.emit('toast', '유니크 장비! ' + A.ITEM[u.id].name); }
    if (!m.dgBoss && rand() < (m.boss ? .3 : m.elite ? .03 : .004)) { A.S.cons.egg1 = (A.S.cons.egg1 || 0) + 1; floatText(m.x, m.y - 120, '알을 주웠다!', '#ffe9a8', true); }
    for (let i = 0; i < 20; i++) spark(m.x, m.y - 14, m.golden ? '#ffd23f' : m.type[2]);
    A.quest('kill'); A.audio && A.audio('win'); A.save();
  }
  function loseFight(t) {
    const S = A.S, lost = Math.floor(S.gold * .03); World.task = null; World.shieldHp = 0; S.gold -= lost; S.hp = A.stat().hp * .3; S.mp = A.maxMp();
    t.mon.hp = t.mon.st.hp; if (World.dg) { World.dg = null; A.emit('toast', '던전에서 쓰러졌어요…'); } World.enter(A.VILLAGES[A.S.home || 0].map); A.emit('toast', `쓰러졌어요… 마을에서 깨어났어요 (골드 ${A.fmt(lost)} 잃음)`); A.save();
  }
  function floatText(x, y, s, c, big) { World.floats.push({ x, y, s: String(s), c, t: 1.2, big }); }
  function spark(x, y, c) { World.parts.push({ x, y, vx: (rand() - .5) * 90, vy: -40 - rand() * 60, t: .7, max: .7, c }); }
  World.potion = function (kind) {
    const S = A.S, st = A.stat(); if (!(S.cons[kind] > 0)) return false;
    S.cons[kind]--; const heal = st.hp * (kind === 'pot1' ? .35 : kind === 'elixir' ? 1 : .8); if (kind === 'elixir') { for (const k2 in World.cd) World.cd[k2] = 0; sprFx('pillar', hero.x, hero.y - 24, '#ffd23f', 1); }
    S.hp = Math.min(st.hp, (S.hp == null ? st.hp : S.hp) + heal);
    if (World.task && World.task.type === 'fight') World.task.pf.hp = Math.min(World.task.pf.maxHp, World.task.pf.hp + heal);
    floatText(hero.x, hero.y - 64, '+' + A.fmt(heal), '#5ff28a'); A.save(); return true;
  };

  /* ---------- 그리기 ---------- */
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function label(s, x, y, col, size = 10, bgc = 'rgba(10,6,14,.6)') { ctx.font = `${size}px 'Gowun Dodum', sans-serif`; ctx.textAlign = 'center'; const w = ctx.measureText(s).width + 8; ctx.fillStyle = bgc; rrect(x - w / 2, y - size, w, size + 4, 4); ctx.fill(); ctx.fillStyle = col; ctx.fillText(s, x, y); }
  const TCOL = g => g === 8 ? `hsl(${Math.floor(performance.now() / 8) % 360},100%,75%)` : g >= 0 ? (g === 1 ? '#ffffff' : A.ART.MET[g]) : '#9fe8ff';
  A.titleColor = TCOL;
  function bar(x, y, p, c) { ctx.fillStyle = '#2a0a0a'; rrect(x - 16, y, 32, 4, 2); ctx.fill(); ctx.fillStyle = c; rrect(x - 16, y, Math.max(.1, 32 * Math.max(0, Math.min(1, p))), 4, 2); ctx.fill(); }
  function shadow(x, y, r) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * .38, 0, 0, 7); ctx.fill(); }
  function drawObj(o, tm) {
    const im = SP().img['obj_' + o.sh] || SP().img['obj_' + o.o[0]]; if (!im) return; const [, sx, sy, w, h] = o.o;
    let fx = sx; if (o.name === 'fire') fx = sx + 32 * (Math.floor(tm * 8 + o.x) % 4); if (o.name === 'campfire') fx = 32 * (Math.floor(tm * 8) % 3); if (o.anim) fx = 224 * (Math.floor(tm * 5) % 4);
    ctx.save(); ctx.translate(Math.round(o.x), Math.round(o.y)); if (o.flip) ctx.scale(-1, 1);
    if (o.name === 'torch') { const s = 1 + Math.sin(tm * 12 + o.x) * .08; ctx.drawImage(im, fx, sy, w, h, -w / 2, -h + 4, w, h); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(0, -h + 18, 0, 0, -h + 18, 22 * s); G.addColorStop(0, 'rgba(255,200,90,.6)'); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(-26, -h - 8, 52, 52); }
    else ctx.drawImage(im, fx, sy, w, h, -w / 2, -h + 4, w, h);
    ctx.restore();
  }
  // 채집 지점: 준비되면 바닥 빛 고리 + 둥실 떠 있는 곡괭이/약초 표시, 다 캔 곳은 흐리게 + 다시 나오는 시간 원
  const nodeIcon = {}; const NI = kind => { if (nodeIcon[kind] != null) return nodeIcon[kind]; const n = window.TILES ? window.TILES.iconNames : [], rx = kind === 'm' ? /^PickGolden$|^Pick$/ : /^FoodMushroomGreen$|^cauliflower$/, i = n.findIndex(x => rx.test(x)); return nodeIcon[kind] = i < 0 ? 0 : i; };
  function drawNode(n, tm) {
    const B = BIO[biome], sh = B.sheet || 'outside', im = SP().img['obj_' + sh] || SP().img.obj_outside;
    const o = n.kind === 'm' ? (biome === 'desert' || biome === 'beach' ? O.srock1 : [O.rock1, O.rock2, O.boulder][n.v]) : (biome === 'mushroom' ? O.shroom : biome === 'candy' ? O.flower3 : biome === 'desert' ? O.cactusbush : O.bush);
    const [, sx, sy, w, h] = o; const sc = n.kind === 'm' ? .75 : (o === O.bush ? .55 : 1), col = n.kind === 'm' ? '#bfe4ff' : '#8dff9a';
    if (n.ready) { const pr = .5 + Math.sin(tm * 3 + n.x) * .5; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col; ctx.globalAlpha = .35 + pr * .35; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(n.x, n.y + 2, 18 + pr * 3, 7 + pr, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    ctx.save(); if (!n.ready) { ctx.globalAlpha = .3; ctx.filter = 'grayscale(1)'; }
    ctx.drawImage(n.kind === 'g' && o[0] === 'flowers' ? SP().img.obj_flowers : im, sx, sy, w, h, n.x - w * sc / 2, n.y - h * sc + 4, w * sc, h * sc);
    ctx.restore();
    const top = n.y - h * sc;
    if (n.ready) {
      const by = top - 14 + Math.sin(tm * 3 + n.x) * 3;
      ctx.save(); ctx.fillStyle = 'rgba(12,8,18,.72)'; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(n.x, by, 10, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(n.x - 4, by + 9); ctx.lineTo(n.x, by + 15); ctx.lineTo(n.x + 4, by + 9); ctx.fill(); ctx.restore();
      SP().drawIcon(ctx, NI(n.kind), n.x - 8, by - 8, 16);
      if (Math.hypot(hero.x - n.x, hero.y - n.y) < 80) label(n.kind === 'm' ? '눌러서 캐기' : '눌러서 뜯기', n.x, by - 14, col, 8);
    } else {
      const p = 1 - Math.max(0, n.t) / 15; ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(n.x, top - 8, 6, 0, 7); ctx.stroke(); ctx.strokeStyle = '#c8b890'; ctx.beginPath(); ctx.arc(n.x, top - 8, 6, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }
  function drawChest(c, tm) {
    const x = c.x, y = c.y - (c.open ? 0 : Math.abs(Math.sin(tm * 3)) * 2);
    shadow(c.x, c.y, 14);
    ctx.fillStyle = '#6a3a18'; ctx.fillRect(x - 13, y - 16, 26, 16); ctx.fillStyle = '#8a5228'; ctx.fillRect(x - 12, y - 15, 24, 6); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 13, y - 10, 26, 2); ctx.fillRect(x - 2, y - 12, 4, 6);
    if (c.open) { ctx.fillStyle = '#4a2810'; ctx.fillRect(x - 13, y - 26, 26, 8); } else { ctx.fillStyle = '#7a4420'; ctx.beginPath(); ctx.moveTo(x - 13, y - 16); ctx.quadraticCurveTo(x, y - 28, x + 13, y - 16); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(x, y - 12, 0, x, y - 12, 34); G.addColorStop(0, `rgba(255,220,100,${c.open ? .7 : .3 + Math.sin(tm * 4) * .15})`); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(x - 34, y - 46, 68, 68); ctx.restore();
  }
  const ATK_ANIM = look => { const it = look.weapon && A.ITEM[look.weapon.id]; return it ? LP().ANIM_OF(it.cat) : 'slash'; };
  function drawPerson(look, x, y, d4, moving, walkT, atkT, swing, hit, gather, stance, cast) {
    shadow(x, y, 13);
    let anim = 'walk', fr = 0;
    if (swing > 0) { anim = cast || ATK_ANIM(look); fr = Math.min(LP().FC[anim] - 1, (1 - swing) * LP().FC[anim]); }
    else if (stance) { anim = ATK_ANIM(look); fr = anim === 'shoot' ? 4 : 0; }
    else if (gather) { anim = gather === 'm' ? 'slash' : 'thrust'; fr = gather === 'm' ? (atkT * 9) % 6 : (atkT * 10) % 8; }
    else if (moving) fr = 1 + (walkT * 11) % 8;
    ctx.save(); if (hit) ctx.filter = 'brightness(1.8) saturate(.5)';
    if (!LP().draw(ctx, look, anim, d4, fr, x, y)) { ctx.fillStyle = '#c8a050'; ctx.fillRect(x - 8, y - 40, 16, 40); }
    ctx.restore();
  }
  // 어두운 맵: 어둠을 깔고 빛나는 곳만 뚫기
  let darkCv = null;
  function drawDark(tm) {
    if (!dark) return; const c = World.cam;
    if (!darkCv) darkCv = document.createElement('canvas'); const dw = VW, dh = VH; if (darkCv.width !== dw) { darkCv.width = dw; darkCv.height = dh; }
    const d = darkCv.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, dw, dh); d.fillStyle = `rgba(6,4,20,${dark})`; d.fillRect(0, 0, dw, dh); d.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => { const G = d.createRadialGradient(x - c.x, y - c.y, 0, x - c.x, y - c.y, r); G.addColorStop(0, 'rgba(0,0,0,1)'); G.addColorStop(.55, 'rgba(0,0,0,.6)'); G.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = G; d.beginPath(); d.arc(x - c.x, y - c.y, r, 0, 7); d.fill(); };
    hole(hero.x, hero.y - 20, 130); lights.forEach(l => { if (Math.abs(l.x - hero.x) < 500 && Math.abs(l.y - hero.y) < 600) hole(l.x, l.y, l.r + Math.sin(tm * 9 + l.x) * 6); });
    if (World.chest && !World.chest.open) hole(World.chest.x, World.chest.y - 12, 60);
    ctx.drawImage(darkCv, c.x, c.y);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; lights.forEach(l => { if (Math.abs(l.x - hero.x) > 400 || Math.abs(l.y - hero.y) > 500) return; const G = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * .7); G.addColorStop(0, l.c + '.22)'); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.arc(l.x, l.y, l.r * .7, 0, 7); ctx.fill(); }); ctx.restore();
  }
  const AMBC = { meadow: ['#fff6c0', 1, 0], forest: ['#d6ff7a', 1, 1], swamp: ['#b8ff8a', 1, 1], snow: ['#ffffff', -1, 0], volcano: ['#ff9a3c', 2, 1], crystal: ['#b6e8ff', 1, 1], abyss: ['#c58aff', 2, 1], mushroom: ['#9affd8', 1, 1], castle: ['#a8c8ff', 2, 1], candy: ['#ffd8ee', -1, 0], factory: ['#ffcf6a', -1, 1], beach: ['#ffffff', 1, 1], desert: ['#fff0c8', 0, 0], sky: ['#ffffff', 1, 0], mine: ['#e8d8c0', 0, 0] };
  function drawAmb(tm, dt) {
    const P = AMBC[biome] || AMBC.meadow; ctx.save(); if (P[2]) ctx.globalCompositeOperation = 'lighter';
    amb.forEach(p => { if (P[1] === -1) { p.y += 26 * dt * p.sp; p.x += Math.sin(tm + p.ph) * 12 * dt; } else if (P[1] === 2) p.y -= 18 * dt * p.sp; else if (P[1] === 0) { p.x += 30 * dt * p.sp; } else { p.x += Math.sin(tm * 1.3 + p.ph) * 10 * dt; p.y += Math.cos(tm + p.ph) * 6 * dt; } if (p.y > VH) p.y = 0; if (p.y < 0) p.y = VH; if (p.x > VW) p.x = 0; if (p.x < 0) p.x = VW;
      const a = P[2] ? Math.max(0, Math.sin(tm * 2 * p.sp + p.ph)) : .7; if (!a) return; ctx.globalAlpha = a; ctx.fillStyle = P[0]; ctx.beginPath(); ctx.arc(p.x, p.y, P[1] === -1 ? 1.6 : 1.4, 0, 7); ctx.fill(); if (P[2]) { ctx.globalAlpha = a * .3; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 7); ctx.fill(); } });
    ctx.restore();
  }
  let lastTm = 0;
  function draw(tm) {
    const dt = Math.min(.1, Math.max(0, tm - lastTm)); lastTm = tm;
    if (!ground || !SP() || !SP().ready) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#14111a'; ctx.fillRect(0, 0, cv.width, cv.height); return; }
    const c = World.cam, sh = World.shake ? (rand() - .5) * World.shake : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0c0a10'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.translate(-Math.round(c.x) + sh, -Math.round(c.y) + sh * .6);
    ctx.drawImage(ground, Math.round(c.x), Math.round(c.y), VW, VH, Math.round(c.x), Math.round(c.y), VW, VH);
    const vis = (x, y, m = 120) => x > c.x - m && x < c.x + VW + m && y > c.y - 40 && y < c.y + VH + m * 1.6;
    // 목표 표시
    const t = World.task;
    if (t && t.type.startsWith('go') || (!t && Math.hypot(hero.tx - hero.x, hero.ty - hero.y) > 4)) { ctx.strokeStyle = 'rgba(255,230,160,.9)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.ellipse(hero.tx, hero.ty, 9 + Math.sin(tm * 6) * 2, 4 + Math.sin(tm * 6), 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    // y 순서대로: 물체, 채집 지점, 상자, 몬스터, 사람
    const list = [];
    objs.forEach(o => { if (vis(o.x, o.y)) list.push([o.y, () => drawObj(o, tm)]); });
    World.nodes.forEach(n => { if (vis(n.x, n.y)) list.push([n.y, () => drawNode(n, tm)]); });
    if (World.chest && vis(World.chest.x, World.chest.y)) list.push([World.chest.y, () => drawChest(World.chest, tm)]);
    World.mons.forEach(m => { if (!m.alive || !vis(m.x, m.y, m.boss ? 200 : 120)) return; list.push([m.y, () => {
      if (m.boss) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(m.x, m.y - 30, 0, m.x, m.y - 30, 70); G.addColorStop(0, `rgba(255,60,60,${.25 + Math.sin(tm * 4) * .1})`); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(m.x - 70, m.y - 100, 140, 140); ctx.restore();
        shadow(m.x, m.y, 26); ctx.save(); ctx.translate(m.x, m.y); ctx.scale(1.9, 1.9); m.drawH = SP().drawMon(ctx, m, 0, 0, tm, m.hitT > 0) * 1.9; ctx.restore(); return; }
      shadow(m.x, m.y, 12); m.drawH = SP().drawMon(ctx, m, m.x, m.y, tm, m.hitT > 0); }]); });
    World.npcs.forEach(n => { if (vis(n.x, n.y) && A.NPC && A.NPC[n.key]) list.push([n.y, () => drawPerson(fix(A.NPC[n.key][1]), n.x, n.y, 2, false, 0, 0, 0, false, false)]); });
    const others = A.Net && A.Net.state === 'on' ? A.Net.others().filter(p => p.map === World.mi && p.rx != null) : [];
    others.forEach(p => { if (vis(p.rx, p.ry)) list.push([p.ry, () => drawPerson(fix(p.look || { g: 'm' }), p.rx, p.ry, p.d4 == null ? 2 : p.d4, p.mvNow, p.walkT || 0, 0, 0, false, false)]); });
    const look = fix(A.myLook());
    { const pet = A.activePet(), pt = World.petPos; if (pet && pt) list.push([pt.y, () => { shadow(pt.x, pt.y, 9); ctx.save(); ctx.translate(pt.x, pt.y); ctx.scale(.8, .8); SP().drawMon(ctx, { type: A.petType(pet), d4: pt.d4, moving: pt.moving, frame: Math.floor(pt.walk * 8) % 6, x: pt.x, atk: 0 }, 0, 0, tm, false); ctx.restore(); label(A.PET_STAR[pet.star] + ' ' + pet.name, pt.x, pt.y - 40, '#ffe9a8', 8); }]); }
    list.push([hero.y, () => {
      { const sk = A.skinOf(A.S); if (sk && sk.aura) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(hero.x, hero.y - 24, 0, hero.x, hero.y - 24, 40); G.addColorStop(0, sk.aura + '55'); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(hero.x - 40, hero.y - 64, 80, 80); ctx.restore(); } }
      if (look.maxg >= 6) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(hero.x, hero.y - 22, 0, hero.x, hero.y - 22, 38); G.addColorStop(0, look.maxg === 8 ? `hsla(${Math.floor(tm * 120) % 360},100%,70%,.35)` : look.maxg === 7 ? 'rgba(255,214,80,.3)' : 'rgba(255,90,120,.25)'); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(hero.x - 40, hero.y - 62, 80, 80); ctx.restore(); }
      drawPerson(look, hero.x + hero.lunge * 5 * (hero.d4 === 1 ? -1 : hero.d4 === 3 ? 1 : 0), hero.y + hero.lunge * 4 * (hero.d4 === 0 ? -1 : hero.d4 === 2 ? 1 : 0), hero.d4, hero.moving, hero.walk, hero.atkT, hero.swing, hero.hitT > 0, t && t.type === 'gather' && t.node.kind, t && t.type === 'fight', hero.cast);
    }]);
    drawPortal(tm);
    list.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
    // 효과
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; World.fx.forEach(f => drawFx(ctx, f)); ctx.restore();
    World.parts.forEach(p => { ctx.globalAlpha = Math.max(0, p.t / (p.max || .7)); ctx.fillStyle = p.c; if (p.star) A.ART.star(ctx, p.x, p.y, 3.4, p.c); else ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }); ctx.globalAlpha = 1;
    drawDark(tm);
    // 이름·칭호·체력
    World.mons.forEach(m => { if (!m.alive || !vis(m.x, m.y)) return; const top = m.y - (m.drawH || 40) - 4;
      if (m.boss) { label(m.dgBoss ? '던전 보스' : '필드 보스', m.x, top - 14, '#ffd23f', 9, 'rgba(120,0,0,.8)'); label('Lv' + m.lv + ' ' + m.name, m.x, top, '#ff9a9a', 11); ctx.fillStyle = '#2a0a0a'; rrect(m.x - 34, top + 4, 68, 6, 3); ctx.fill(); ctx.fillStyle = '#ff3b3b'; rrect(m.x - 34, top + 4, 68 * Math.max(0, m.hp / m.st.hp), 6, 3); ctx.fill(); return; }
      label((m.golden ? '황금 ' : m.elite ? '정예 ' : '') + 'Lv' + m.lv + ' ' + m.type[0], m.x, top, m.golden ? '#ffd23f' : m.elite ? '#d8a8ff' : m.lv > A.S.lv + 3 ? '#ff9a9a' : '#ffffff', 9); if ((t && t.mon === m) || m.hp < m.st.hp) bar(m.x, top + 4, m.hp / m.st.hp, '#ff4d4d'); });
    if (World.vsign && vis(World.vsign.x, World.vsign.y)) board(World.vsign.name, World.vsign.x, World.vsign.y);
    others.forEach(p => { if (!vis(p.rx, p.ry)) return; label(p.name, p.rx, p.ry - 54, '#9fe8ff', 10); if (p.title) label(p.title, p.rx, p.ry - 67, TCOL(p.tg), 8); if (p.say && performance.now() - p.sayT < 4000) bubble(p.say, p.rx, p.ry - (p.title ? 82 : 69)); });
    World.npcs.forEach(n => { if (!vis(n.x, n.y) || !A.NPC || !A.NPC[n.key]) return; board(n.sign, n.x, n.y - 74); label(A.NPC[n.key][0], n.x, n.y - 52, '#a8ffb0', 9); if (Math.floor(tm * 2) % 2 === 0 && Math.hypot(hero.x - n.x, hero.y - n.y) < 90) { ctx.fillStyle = '#ffd23f'; ctx.font = "12px 'Gowun Batang', serif"; ctx.textAlign = 'center'; ctx.fillText('▼', n.x, n.y - 92); } });
    label(A.S.name, hero.x, hero.y - 54, '#ffe14d', 10); label(A.titleOf(), hero.x, hero.y - 67, TCOL(A.titleGrade()), 8);
    const st = A.stat(), hp = A.S.hp == null ? st.hp : A.S.hp; if (hp < st.hp) bar(hero.x, hero.y + 6, hp / st.hp, '#5ff28a');
    if (t && t.type === 'gather') { ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(hero.x, hero.y - 84, 8, 0, 7); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(hero.x, hero.y - 84, 8, -Math.PI / 2, -Math.PI / 2 + t.t / t.dur * Math.PI * 2); ctx.stroke(); }
    World.floats.forEach(f => { ctx.globalAlpha = Math.min(1, f.t * 2); ctx.font = `${f.big ? 17 : 12}px 'Gowun Dodum', sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(20,10,20,.85)'; ctx.strokeText(f.s, f.x, f.y); ctx.fillStyle = f.c; ctx.fillText(f.s, f.x, f.y); }); ctx.globalAlpha = 1;
    // 화면 고정: 입자, 미니맵
    ctx.setTransform(k, 0, 0, k, 0, 0); drawAmb(tm, dt);
    const V = ctx.createRadialGradient(VW / 2, VH / 2, VH * .4, VW / 2, VH / 2, VH * .75); V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(1, 'rgba(0,0,0,.35)'); ctx.fillStyle = V; ctx.fillRect(0, 0, VW, VH);
    if (mini && World.miniOn !== false) { const ms = MS, mw = MW * ms, mh = MH * ms, mx = VW - mw - 6, my = 6; ctx.globalAlpha = .88; ctx.fillStyle = '#000'; ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4); ctx.drawImage(mini, mx, my, mw, mh); ctx.globalAlpha = 1; ctx.strokeStyle = '#c8a050'; ctx.lineWidth = 1; ctx.strokeRect(mx - 1.5, my - 1.5, mw + 3, mh + 3);
      const P = (x, y) => [mx + x / TS * ms, my + y / TS * ms];
      World.nodes.forEach(n => { if (!n.ready) return; const [a, b] = P(n.x, n.y); ctx.fillStyle = n.kind === 'm' ? '#e0e8f0' : '#7cf28a'; ctx.fillRect(a - 1.5, b - 1.5, 3, 3); });
      World.mons.forEach(m => { if (!m.alive) return; const [a, b] = P(m.x, m.y); if (m.boss) { ctx.fillStyle = Math.floor(tm * 4) % 2 ? '#ff2020' : '#ffd23f'; ctx.beginPath(); ctx.arc(a, b, 4, 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.stroke(); return; } ctx.fillStyle = m.golden ? '#ffd23f' : '#ff5a5a'; ctx.fillRect(a - 1, b - 1, 2.4, 2.4); });
      others.forEach(p => { const [a, b] = P(p.rx, p.ry); ctx.fillStyle = '#6ad8ff'; ctx.fillRect(a - 1.5, b - 1.5, 3, 3); });
      if (World.chest && !World.chest.open) { const [a, b] = P(World.chest.x, World.chest.y); A.ART.star(ctx, a, b, 4, '#ffd23f'); }
      const [hx, hy] = P(hero.x, hero.y); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, 2.4, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.strokeRect(mx + c.x / TS * ms, my + c.y / TS * ms, VW / TS * ms, VH / TS * ms);
    }
  }
  const fix = l => { if (l && l.hair && l.hair[0] === '#' && A.SPR) return Object.assign({}, l, { hair: A.SPR.hairName(l.hair) }); return l; };
  // 나무 간판
  function board(s, x, y) { ctx.font = "bold 10px 'Gowun Batang', serif"; const w = ctx.measureText(s).width + 14; ctx.fillStyle = '#3a2412'; rrect(x - w / 2 - 1, y - 12, w + 2, 18, 3); ctx.fill(); ctx.fillStyle = '#8a5a2e'; rrect(x - w / 2, y - 11, w, 16, 3); ctx.fill(); ctx.strokeStyle = '#c8954a'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#fff2c8'; ctx.textAlign = 'center'; ctx.fillText(s, x, y + 1); }
  function bubble(s, x, y) { ctx.font = "10px 'Gowun Dodum', sans-serif"; const w = ctx.measureText(s).width + 12; ctx.fillStyle = '#fffbe9'; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.2; rrect(x - w / 2, y - 12, w, 17, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3a2a1a'; ctx.textAlign = 'center'; ctx.fillText(s, x, y); }
  // 시험용: 논리 좌표 → 화면 좌표
  World.toClient = function (x, y, h = 0) { const r = cv.getBoundingClientRect(); return [r.left + (x - World.cam.x) / VW * r.width, r.top + (y - h - World.cam.y) / VH * r.height]; };
})(window.A);
