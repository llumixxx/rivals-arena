/* 도트 그래픽 엔진 — 모든 그림을 글자 지도(템플릿)로 그려서 캔버스로 만든다 */
(function (A) {
  'use strict';
  const PX = A.PX = {};
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f(n >> 8 & 255) << 8) + f(n & 255)).toString(16).slice(1); }
  A.shade = shade;
  const OUT = '#24182c';
  const pad = (rows, w = 16) => rows.map(r => (r + '.'.repeat(w)).slice(0, w));
  // 템플릿 → 캔버스. pal: 글자→색, 함수면 (x,y)→색
  PX.draw = function (ctx, rows, pal, ox = 0, oy = 0, flip = false, w = 16) {
    rows = pad(rows, w);
    for (let y = 0; y < rows.length; y++) for (let x = 0; x < w; x++) {
      const ch = rows[y][x]; if (ch === '.' || ch === ' ') continue;
      let c = pal[ch]; if (typeof c === 'function') c = c(x, y); if (!c) continue;
      ctx.fillStyle = c; ctx.fillRect(ox + (flip ? w - 1 - x : x), oy + y, 1, 1);
    }
  };
  PX.make = function (w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x); return c; };
  const urlCache = {};
  PX.url = (key, fn) => urlCache[key] || (urlCache[key] = fn().toDataURL());
  const canCache = {};
  PX.cached = (key, fn) => canCache[key] || (canCache[key] = fn());

  // 등급 색 팔레트 (SSS = 무지개, SS = 금)
  PX.gpal = function (g) {
    if (g === 8) { const hue = (x, y, l) => `hsl(${(x * 22 + y * 16) % 360},95%,${l}%)`; return { m: (x, y) => hue(x, y, 62), l: (x, y) => hue(x, y, 82), d: (x, y) => hue(x, y, 42), a: '#ffffff', o: OUT }; }
    if (g === 7) return { m: '#ffc93c', l: '#fff3a8', d: '#c68a00', a: '#ff4d8d', o: OUT };
    const c = A.GCOL[g];
    return { m: c, l: shade(c, .5), d: shade(c, -.4), a: g >= 5 ? '#ff3d7f' : g >= 3 ? '#fff36b' : '#4aa8ff', o: OUT };
  };
  const BASEPAL = { o: OUT, w: '#a8693a', W: '#6b3f1f', s: '#f4f1ea', e: '#ffffff', p: '#1a1020', y: '#ffd23f', k: '#ffd9b8', K: '#e8ad8a', b: '#ff9aa8' };

  /* ---------- 아이템 16x16 ---------- */
  const IT = {
    sword: ['..............oo', '.............olo', '............olmo', '...........olmo.', '..........olmo..', '.........olmo...', '........olmo....', '.......olmo.....', '..oo..olmo......', '..oaoolmo.......', '...oaomo........', '....oaoo........', '...owooao.......', '..owo..oo.......', '.owo............', '.oo.............'],
    greatsword: ['.............ooo', '............olmo', '...........olmdo', '..........olmdo.', '.........olmdo..', '........olmdo...', '.......olmdo....', '..ooo.olmdo.....', '..oaaolmdo......', '...oaamdo.......', '....oaao........', '...oooaao.......', '..owo.oao.......', '.owo...oo.......', 'owo.............', 'oo..............'],
    dagger: ['', '', '', '', '...........oo...', '..........olo...', '.........olmo...', '........olmo....', '..oo...olmo.....', '..oaoolmo.......', '...oaomo........', '....oaoo........', '...owooao.......', '..owo..oo.......', '.owo............', '.oo.............'],
    spear: ['............ooo.', '...........olmo.', '..........olmmo.', '..........ommdo.', '.........oaoo...', '........owo.....', '.......owo......', '......owo.......', '.....owo........', '....owo.........', '...owo..........', '..owo...........', '.owo............', 'owo.............', 'oo..............'],
    axe: ['......oo........', '.....oWWo.oooo..', '.....oWWoolmmmo.', '.....oWWolmmmmdo', '.....oWWolmamddo', '.....oWWoommmddo', '.....oWWo.oooo..', '.....owwo.......', '.....owwo.......', '.....owwo.......', '.....owwo.......', '.....owwo.......', '.....owwo.......', '.....oWWo.......', '......oo........'],
    hammer: ['..oooooooooooo..', '.olmmmmmmmmmmdo.', '.olmmmmaammmmdo.', '.olmmmmmmmmmmdo.', '..ooooowwooooo..', '......owwo......', '......owwo......', '......owwo......', '......owwo......', '......owwo......', '......owwo......', '......oWWo......', '......oWWo......', '......oWWo......', '.......oo.......'],
    bow: ['.....oo.........', '....olmo........', '...olmos........', '...omo.s........', '..omo..s........', '..omo..s........', '..omo..s.....o..', '.oaoowwwwwwwwoo.', '..omo..s.....o..', '..omo..s........', '..omo..s........', '...omo.s........', '...olmos........', '....olmo........', '.....oo.........'],
    crossbow: ['', '', '.oo..........oo.', '.omo........omo.', '..omo......omo..', '...ommoooommo...', '....osssssso....', '......owwo......', '......owwo......', '......owao......', '......owwo......', '......owwo......', '.....oWWWWo.....', '.....oWWWWo.....', '......oooo......'],
    staff: ['......ooo.......', '.....olaao......', '....olaaaao.....', '....oaaaaao.....', '.....oaaao......', '....omo.omo.....', '.....ommmo......', '......owo.......', '......owo.......', '......owo.......', '......owo.......', '......owo.......', '......oWo.......', '......oWo.......', '......omo.......', '.......o........'],
    tome: ['', '..oooooooooooo..', '..oWmmmmmmmmlo..', '..oWmmmmmmmmlo..', '..oWmmmaammmlo..', '..oWmmaaaammlo..', '..oWmmmaammmlo..', '..oWmmmmmmmmlo..', '..oWmmmmmmmmlo..', '..oWmlllllllmo..', '..oWssssssssso..', '..oooooooooooo..'],
    scythe: ['...oooooooo.....', '..olllmmmmmo....', '.olmmmddoowwo...', '.omdooo..owo....', '.oo.....owo.....', '.......owo......', '......owo.......', '......owo.......', '.....owo........', '.....owo........', '....owo.........', '....owo.........', '...oWo..........', '...oWo..........', '..oao...........', '...o............'],
    whip: ['', '......ooooo.....', '.....ommmmmo....', '....om.....mo...', '....om......o...', '.....omm........', '.......ommm.....', '..........mo....', '..........mo....', '...oo....om.....', '..oaaoommo......', '..oWWo..........', '..oWWo..........', '..oWWo..........', '...oo...........'],
    gauntlet: ['', '....oooooooo....', '...olmolmolmo...', '...olmolmolmo...', '...ommommommoo..', '...olmmmmmmmdmo.', '...olmmmaammdmo.', '...olmmmaammdo..', '...olmmmmmmmdo..', '....odddddddo...', '....oWWWWWWWo...', '....oWWWWWWWo...', '....oooooooo....'],
    gun: ['', '', '...ooooooooooooo', '..olmmmmmmmmmmdo', '..ommaammddddddo', '..oddddddooooooo', '..owwwoddo......', '.owwwo.ooo......', '.owwwo..........', 'owwwo...........', 'owwo............', 'ooo.............'],
    helm: ['', '......oooo......', '....oolmmmoo....', '...olmmmmmmdo...', '..olmmmaammmdo..', '..olmmmaammmdo..', '..olmmmmmmmmdo..', '..oddddddddddo..', '..omoooooooomo..', '..omo......omo..', '..omo......omo..', '..ooo......ooo..'],
    armor: ['', '..oooo....oooo..', '.olmmmoooommmdo.', '.olmmmmmmmmmmdo.', '.olmmmmaammmmdo.', '..oolmmaammmoo..', '....olmmmmmdo...', '....olmmmmmdo...', '....olmmmmmdo...', '....odddddddo...', '....olmmmmmdo...', '....olmmmmmdo...', '....ooooooooo...'],
    boots: ['', '....oooooo......', '....olmmdo......', '....olmmdo......', '....olmmdo......', '....oaaaao......', '....olmmdoo.....', '....olmmmmdoo...', '....olmmmmmmdo..', '....olmmmmmmmdo.', '....odddddddddo.', '....ooooooooooo.'],
    cape: ['......oooo......', '.....omaamo.....', '....olmmmmdo....', '....olmmmmdo....', '...olmmmmmmdo...', '...olmmmmmmdo...', '..olmmmmmmmmdo..', '..olmmmmmmmmdo..', '.olmmmmmmmmmmdo.', '.olmmmmmmmmmmdo.', '.odmddmddmddmdo.', '.oooooooooooooo.'],
    shield: ['..oooooooooooo..', '..olllllmmmmdo..', '..olmmmmmmmmdo..', '..olmmmaammmdo..', '..olmmaaaammdo..', '..olmmmaammmdo..', '..olmmmmmmmmdo..', '...olmmmmmmdo...', '...olmmmmmmdo...', '....olmmmmdo....', '.....olmmdo.....', '......oddo......', '.......oo.......'],
    gloves: ['', '....o.o.o.......', '...omomomo......', '...omomomo.o....', '...omomomoomo...', '...olmmmmmomo...', '...olmmmmmmmo...', '...olmmmmmmdo...', '...olmmmmmmdo...', '...oaaaaaaaao...', '...oddddddddo...', '...oooooooooo...'],
    ring: ['', '......oo........', '.....oaao.......', '....oaasao......', '.....oaao.......', '....oommoo......', '...om....mo.....', '..om......mo....', '..om......mo....', '..om......mo....', '...om....mo.....', '....ommmmo......', '.....oooo.......'],
    amulet: ['.o..........o...', '.om........mo...', '..om......mo....', '...om....mo.....', '....om..mo......', '.....oooo.......', '....oaaaao......', '...oaasaaao.....', '...oaaaaaao.....', '....oaaaao......', '.....oaao.......', '......oo........']
  };
  // 세로 가운데 맞추기
  const vcenter = rows => { const r = rows.slice(); while (r.length < 16) { r.length % 2 ? r.push('') : r.unshift(''); } return r; };
  for (const k in IT) IT[k] = vcenter(IT[k]);
  PX.itemCanvas = (cat, g) => PX.cached('it' + cat + g, () => PX.make(16, 16, x => PX.draw(x, IT[cat], Object.assign({}, BASEPAL, PX.gpal(g)))));
  PX.itemURL = (cat, g) => PX.url('it' + cat + g, () => PX.itemCanvas(cat, g));

  /* ---------- 재료 16x16 ---------- */
  const MT = {
    stone: ['', '', '', '', '.....ooooo......', '....olllmmoo....', '...olmmmmmmdo...', '..olmmmmmmmmdo..', '..ommmmmmmmmdo..', '..odmmmmmmmddo..', '...odddddddoo...', '....ooooooo.....'],
    metal: ['', '', '......ooo.......', '.....olmoo......', '....olmmmdoo....', '...olllmmmddo...', '..olmmlmmmmddo..', '..ommmmlmmmmdo..', '..odmmmmlmmddo..', '...oddmmmmddo...', '....ooddddoo....', '......oooo......'],
    gem: ['', '....oooooooo....', '...ollllmmmdo...', '..olllmmmmmmdo..', '..oooooooooooo..', '...olmmmmmmdo...', '....olmmmmdo....', '.....olmmdo.....', '......oldo......', '.......oo.......'],
    wood: ['', '..oooooooooooo..', '..olllllllllmo..', '..ommdmmmmdmmo..', '..oddddddddddo..', '..oooooooooooo..', '..olllllllllmo..', '..ommmmdmmmmmo..', '..oddddddddddo..', '..oooooooooooo..'],
    herb: ['', '......oo........', '.....olmo..oo...', '....olmmo.olmo..', '....olmmooommo..', '.....olmoodmo...', '......odomoo....', '.......omo......', '......oodoo.....', '.....olmomdo....', '.....olmomdo....', '......oo.oo.....'],
    leather: ['', '..oo........oo..', '..oloooooooomo..', '...olllmmmmmo...', '...olmmmmmmdo...', '..olmmmmmmmmdo..', '..olmmmmmmmmdo..', '...olmmmmmmdo...', '...olmmmmmmdo...', '..oodmmmmmmdoo..', '..oo.oooooo.oo..'],
    cloth: ['', '..oooooooooooo..', '..olllllllllmo..', '..olmmmmmmmmdo..', '..oddddddddddo..', '..olllllllllmo..', '..olmmmmmmmmdo..', '..oddddddddddo..', '..oooooooooooo..'],
    bone: ['', '..oo............', '.olmo...........', '.ommoo..........', '..oomlo.........', '....olmo........', '.....olmo.......', '......olmo......', '.......olmo.....', '........olmoo...', '.........oommo..', '...........omlo.', '............oo..'],
    essence: ['', '.......oo.......', '......olo.......', '.....oo.........', '....oooooo......', '...ollllmmo.....', '..ollssllmmo....', '..olsllmmmdo....', '..olllmmmmdo....', '..olmmmmmddo....', '...ommmmddo.....', '....oooooo......'],
    feather: ['............oo..', '..........oolo..', '.........olmmo..', '........olmmdo..', '.......olmmdo...', '......olmmdo....', '.....olmmdo.....', '....olmmdo......', '...olmmdo.......', '...ommdo........', '..oddoo.........', '.od.............', 'od..............'],
    scale: ['', '.....oooooo.....', '....olllmmmo....', '...ollmmmmmdo...', '...olmmmmmmdo...', '...odmmmmmddo...', '....odmmmddo....', '.....oddddo.....', '......oooo......'],
    liquid: ['......oooo......', '......owwo......', '......oooo......', '.......oso......', '.......oso......', '......os.so.....', '.....os...so....', '....ommmmmmmo...', '....olmmmmmdo...', '....olmmmmmdo...', '.....odddddo....', '......ooooo.....']
  };
  for (const k in MT) MT[k] = vcenter(MT[k]);
  const STAR = ['', '', '', '', '', '', '', '', '', '', '', '', '.............y..', '............yyy.', '.............y..'];
  PX.matURL = m => PX.url('mt' + m.id, () => PX.make(16, 16, x => { const c = m.color; PX.draw(x, MT[m.tag], Object.assign({}, BASEPAL, { m: c, l: shade(c, .45), d: shade(c, -.4), s: '#ffffff' })); if (m.rare || m.boss) PX.draw(x, STAR, { y: m.boss ? '#ff4d6d' : '#ffd23f' }); }));

  /* ---------- 몬스터 16x16, 보스 ---------- */
  const MO = {
    slime: ['', '', '', '', '', '......oooo......', '....oolllmoo....', '...olllmmmmmo...', '..olmmmmmmmmmo..', '..olmepmmepmmo..', '.olmmeemmeemmmo.', '.ommmmmmmmmmmmo.', '.odmmmmmmmmmmdo.', '.oddmmmmmmmmddo.', '..oddddddddddo..', '...oooooooooo...'],
    beast: ['', '', '', '...........o.o..', '..........omomo.', '..........ommmo.', '.........olmepo.', '..oooooooommmmmo', '.olmmmmmmmmmmoo.', 'olmmmmmmmmmmdo..', 'omdmmmmmmmmmdo..', '.odmmmmmmmmddo..', '..odoodooodoo...', '..omo.omo.omo...', '..oo..oo..oo....'],
    bat: ['', '', '', '.o....o..o....o.', '.oo...oooo...oo.', '.omo.olmmdo.omo.', '.ommoomeemoommo.', '.ommmompmpommmo.', '.omdmmmmmmmmdmo.', '..oddommmmoddo..', '...oo.odddo.oo..', '......oooo......'],
    golem: ['', '.....oooooo.....', '....olllmmdo....', '....olepepdo....', '....odmmmmdo....', '..oooooooooooo..', '.ollolmmmmmolmo.', '.olmolmmmmmolmo.', '.olmolmmmmdodmo.', '.oddolmmmmdoddo.', '..ooolmmmmdooo..', '....odmmmmdo....', '....odo..odo....', '....odo..odo....', '...oddo..oddo...', '...oooo..oooo...'],
    bug: ['', '', '', '', '.....oooooo.....', 'o...olllmmdo...o', 'oo.olmmmmmmdo.oo', '.oolmepmmepmdoo.', '..olmeemmeemdo..', '.oodmmmmmmmmdoo.', 'oo.oddmmmmddo.oo', 'o...oddddddo...o', '...o.oooooo.o...', '..o..........o..'],
    ghost: ['', '.....oooooo.....', '....olllmmmo....', '...ollmmmmmmo...', '...olmmmmmmmo...', '...olpmmmmpmo...', '...olmmmmmmmo...', '...olmmoommdo...', '...olmmmmmmdo...', '...olmmmmmmdo...', '...odmmmmmmdo...', '...odmdmmdmdo...', '...oo.oo.oo.o...'],
    dragon: ['', '...oo......ooo..', '..olmo....olmmo.', '..olmmo..olmepmo', '...olmmo.olmmmmo', '....olmmolmmoooo', '..oooolmmmmmo...', '.olllllmmmmmdo..', 'olmmmmmmmmmmdo..', 'ommmmmmmmmmddo..', 'oddmmmmmmmddo...', '.odddoodddoo....', '..odo..odo......', '..oo...oo.......'],
    tree: ['....oooooooo....', '..oollllmmmmoo..', '.olllmmmmmmmmdo.', 'olmmmmmmmmmmmmdo', 'olmmmmmmmmmmmddo', 'odmmmmmmmmmmmddo', '.oddmmmmmmmmddo.', '..ooodwwwwdooo..', '....owpwwpwo....', '....owwwwwwo....', '....owwoowwo....', '...owwwwwwwwo...', '..owwowwwwowwo..', '..oooooooooooo..'],
    omega: ['....oooooooo....', '..oommmmmmmmoo..', '.ommmmmmmmmmmmo.', 'ommmmeeeeeemmmmo', 'ommmeeeeeeeemmmo', 'ommmeeeppeeemmmo', 'ommmeeeppeeemmmo', 'ommmeeeeeeeemmmo', 'ommmmeeeeeemmmmo', 'odmmmmmmmmmmmmdo', '.odmmmmmmmmmmdo.', '..oodmmmmmmdoo..', '....oooooooo....']
  };
  for (const k in MO) MO[k] = vcenter(MO[k]);
  const CROWN = ['.....y..y..y....', '.....yyyyyyy....', '.....yyyyyyy....'];
  PX.monCanvas = (shape, col, frame = 0) => PX.cached('mo' + shape + col + frame, () => PX.make(16, 17, x => PX.draw(x, MO[shape], Object.assign({}, BASEPAL, { m: col, l: shade(col, .4), d: shade(col, -.4), w: shade(col, -.25) }), 0, frame ? 1 : 0)));
  PX.bossCanvas = b => PX.cached('boss' + b.idx, () => PX.make(16, 18, x => { const shape = { tree: 'tree', giant: 'golem', dragon: 'dragon', lord: 'ghost', omega: 'omega' }[b.shape]; PX.draw(x, MO[shape], Object.assign({}, BASEPAL, { m: b.color, l: shade(b.color, .4), d: shade(b.color, -.45), w: '#6b4a2b' }), 0, 2); if (b.shape === 'lord' || b.shape === 'giant') PX.draw(x, CROWN, { y: '#ffd23f' }, 0, 0); }));
  PX.bossURL = b => PX.url('bossu' + b.idx, () => PX.bossCanvas(b));

  /* ---------- 캐릭터 16x24 ---------- */
  const BODY = ['', '', '.....oooooo.....', '....okkkkkko....', '...okkkkkkkko...', '...okkkkkkkko...', '...okkkkkkkko...', '...okkekkekko...', '...okkekkekko...', '...obkkkkkkbo...', '....okkKKkko....', '.....oooooo.....', '....occcccco....', '...okccccccko...', '...okccccccko...', '...okCccccCko...', '....oCCCCCCo....'];
  const LEGS = [
    ['....oppppppo....', '....opo..opo....', '....opo..opo....', '....ofo..ofo....', '...offo..offo...'],
    ['....oppppppo....', '....opo..opo....', '....ofo..opo....', '...offo..ofo....', '.........offo...'],
    ['....oppppppo....', '....opo..opo....', '....opo..ofo....', '....ofo.offo....', '...offo.........']
  ];
  const HAIR_M = ['', '.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '...ohhhhhhhho...', '...ohHhhhhHho...', '...oh......ho...'];
  const HAIR_F = ['', '.....oooooo.....', '....ohhhhhho..r.', '...ohhhhhhhhorr.', '..ohhhhhhhhhho..', '..ohhHhhhhhHho..', '..ohh......hho..', '..oh........ho..', '..oh........ho..', '..oh........ho..', '..ohh......hho..', '..ohh......hho..', '...oh......ho...', '...oo......oo...'];
  const HELM = ['', '.....oooooo.....', '....ommmmmmo....', '...omlmmmmmmo...', '...omlmmammmo...', '...oddddddddo...', '...om......mo...'];
  const CAPE = ['', '', '', '', '', '', '', '', '', '', '', '', '...oooooooooo...', '..ommmmmmmmmmo..', '..ommmmmmmmmmo..', '..ommmmmmmmmmo..', '..odmmmmmmmmdo..', '..odmmmmmmmmdo..', '..odddddddddddo.', '..ooooooooooooo.'];
  const SHIELD = ['', '', '', '', '', '', '', '', '', '', '', '', '', 'ooooo...........', 'olmmo...........', 'omamo...........', 'olmdo...........', '.odo............', '..o.............'];
  const HATS = {
    wizard: ['.......oo.......', '......ommo......', '.....ommmmo.....', '....ommmmmmo....', '..oooommmmoooo..', '.ommmmmmmmmmmmo.', '..oooooooooooo..'],
    cap: ['', '', '....oooooooo....', '...ommmmmmmmo...', '...ommmmmmmmmoo.', '...oooooooooooo.'],
    band: ['', '', '', '', '...oooooooooo...', '...ommmmmmmmmoo.', '...oooooooooooom']
  };
  // look: {g:'m'|'f', hair, armor, helm, cape, boots, shield, weapon:{cat,grade}, hat:{kind,color}, cloth}
  PX.charCanvas = function (look, frame = 0) {
    const key = 'ch' + JSON.stringify(look) + frame;
    return PX.cached(key, () => PX.make(16, 24, x => {
      const gp = g => g == null || g < 0 ? null : PX.gpal(g);
      const cape = gp(look.cape); if (cape) PX.draw(x, CAPE, cape);
      const arm = gp(look.armor), cl = look.cloth || (look.g === 'f' ? '#e7739a' : '#4f7fd6');
      const pal = Object.assign({}, BASEPAL, { c: arm ? arm.m : cl, C: arm ? arm.d : shade(cl, -.3) });
      PX.draw(x, BODY, pal);
      const bo = gp(look.boots);
      PX.draw(x, LEGS[frame % 3], { o: OUT, p: '#3b3550', f: bo ? bo.m : '#6b4226' }, 0, 16);
      if (look.gloves != null && look.gloves >= 0) { const gl = gp(look.gloves); x.fillStyle = typeof gl.m === 'function' ? gl.m(4, 14) : gl.m; x.fillRect(4, 14, 1, 2); x.fillRect(11, 14, 1, 2); }
      const hm = gp(look.helm);
      if (hm) PX.draw(x, HELM, Object.assign({}, BASEPAL, hm));
      else { const h = look.hair || '#3a2a20'; PX.draw(x, look.g === 'f' ? HAIR_F : HAIR_M, { o: OUT, h, H: shade(h, -.35), r: '#ff6fa5', k: '#ffd9b8' }); }
      if (look.hat) PX.draw(x, HATS[look.hat.kind], { o: OUT, m: look.hat.color });
      const sh = gp(look.shield); if (sh) PX.draw(x, SHIELD, Object.assign({}, BASEPAL, sh), 1, 0);
      if (look.weapon) x.drawImage(PX.itemCanvas(look.weapon.cat, look.weapon.grade), 9, 8, 11, 11);
    }));
  };
  PX.charURL = (look, frame = 0) => PX.url('chu' + JSON.stringify(look) + frame, () => PX.charCanvas(look, frame));

  /* ---------- 맵 타일·장식 ---------- */
  PX.BIOME = {
    meadow: { g: ['#7ecb5a', '#72bf4f', '#89d466'], path: '#d9b77a', deco: ['tree', 'flower', 'flower', 'bush'] },
    forest: { g: ['#4f9a45', '#45893c', '#58a64d'], path: '#a9845a', deco: ['tree', 'pine', 'tree', 'mush'] },
    mine: { g: ['#8a7f72', '#7d7366', '#958a7c'], path: '#6b6156', deco: ['rock', 'rock', 'torch', 'crys'] },
    desert: { g: ['#ecd08e', '#e3c47e', '#f2da9c'], path: '#d1ad66', deco: ['cactus', 'rock', 'bone', 'cactus'] },
    swamp: { g: ['#5f7a4f', '#556e47', '#6a8758'], path: '#4a5a3a', water: '#3f6a5a', deco: ['reed', 'mush', 'tree', 'reed'] },
    snow: { g: ['#eef5ff', '#e2ecf8', '#f8fbff'], path: '#cfdcec', deco: ['pine', 'pine', 'rock', 'snowman'] },
    volcano: { g: ['#4a2e28', '#3f2621', '#55362f'], path: '#2e1c18', water: '#ff6a1c', deco: ['rock', 'rock', 'torch', 'crys'] },
    crystal: { g: ['#3d3570', '#363063', '#463d80'], path: '#2c2652', deco: ['crys', 'crys', 'rock', 'mush'] },
    sky: { g: ['#bfe6a6', '#aedb92', '#cdeeb6'], path: '#f0ead6', deco: ['pillar', 'flower', 'tree', 'cloud'] },
    abyss: { g: ['#2a1a40', '#231636', '#32204a'], path: '#1a1028', water: '#5a2a9a', deco: ['crys', 'rock', 'pillar', 'crys'] }
  };
  const DECO = {
    tree: [['....oooooooo....', '..oollllmmmmoo..', '.ollmmmmmmmmmdo.', 'olmmmmlmmmmmmmdo', 'olmmmmmmmmmlmmdo', 'olmlmmmmmmmmmddo', 'odmmmmmmmlmmmddo', '.odmmmmmmmmmddo.', '..oddmmmmmmddo..', '...oooowwoooo...', '......owwo......', '......owwo......', '.....oowwoo.....', '....oooooooo....'], '#3f9a45'],
    pine: [['.......oo.......', '......olmo......', '.....olmmdo.....', '....olmmmmdo....', '...oooolmdooo...', '.....olmmdo.....', '....olmmmmdo....', '...olmmmmmmdo...', '..oooolmmdoooo..', '....olmmmmdo....', '...olmmmmmmdo...', '..olmmmmmmmmdo..', '.oooooowwoooooo.', '......owwo......', '......oooo......'], '#2f6b4a'],
    rock: [MT.stone.slice(2), '#8f8b86'],
    flower: [['', '', '', '', '', '', '', '', '', '', '', '...o......o.....', '..oyo....oao....', '...o......o.....', '...d..o...d.....', '...d.oao..d.....', '......d.........'], '#ffffff'],
    bush: [['', '', '', '', '', '', '', '', '....oooooo......', '..oolllmmmoo....', '.olmmmmmmmmdo...', '.olmmamammmdo...', '.odmmmmmmmddo...', '..oooooooooo....'], '#4fae4a'],
    mush: [['', '', '', '', '', '', '', '', '', '...oooooo.......', '..olmmammo......', '.olmamammdo.....', '.oooooooooo.....', '....oeeo........', '....oeeo........', '....oooo........'], '#e05a4a'],
    torch: [['', '', '', '', '.......y........', '......yay.......', '.......y........', '......owo.......', '......owo.......', '......owo.......', '......owo.......', '......owo.......', '.....ooooo......'], '#ff8a2a'],
    crys: [['', '', '', '', '', '', '........o.......', '.......olo......', '...o...olmo.....', '..olo.olmmo..o..', '..olmoolmmo.olo.', '..olmmolmmdoolmo', '.oolmmolmmdolmdo', '.olllmolmmdolmdo', 'oooooooooooooooo'], '#9be7ff'],
    cactus: [['', '', '', '', '......oo........', '.....olmo.......', '.....olmo..oo...', '..oo.olmo.olmo..', '.olmooolmoolmo..', '.olmmmlmmmmdo...', '..oommlmmdoo....', '.....olmo.......', '.....olmo.......', '.....olmo.......', '....ooooooo.....'], '#4f9a4a'],
    bone: [MT.bone.slice(3), '#f0e8d0'],
    reed: [['', '', '', '', '', '', '', '', '.o..o...........', '.m..m..o........', '.d..d..m........', '.d.od..d........', '.dod..od........', '.dd..od.........', '..dddd..........'], '#6fa85a'],
    snowman: [['', '', '', '', '', '', '.....oooo.......', '....oeeeeo......', '....oeppeo......', '....oeaeeo......', '...oooooooo.....', '..oeeeeeeeeo....', '..oeeepeeeeo....', '..oeeeeeeeeo....', '...oooooooo.....'], '#ffffff'],
    pillar: [['', '', '', '....oooooo......', '....olllmo......', '.....olmo.......', '.....olmo.......', '.....olmo.......', '.....olmo.......', '.....olmo.......', '.....olmo.......', '....olllmo......', '....oooooo......'], '#e9e2cf'],
    cloud: [['', '', '', '', '', '', '', '', '', '', '....oooo........', '..ooeeeeoo......', '.oeeeeeeeeo.....', '.oeeeeeeeeeoo...', '..oooooooooo....'], '#ffffff']
  };
  PX.decoCanvas = (kind, col) => PX.cached('de' + kind + col, () => PX.make(16, 18, x => { const [rows, dc] = DECO[kind]; const c = col || dc; PX.draw(x, rows, Object.assign({}, BASEPAL, { m: c, l: shade(c, .4), d: shade(c, -.35), a: '#ff5a7a', y: '#ffe14d', e: '#ffffff' }), 0, 18 - rows.length); }));
  // 채집 지점
  const ORE = ['', '', '', '', '', '', '.....ooooo......', '....olllmmoo....', '...olmamomadoo..', '..olmmmmmamddo..', '..omamommmmmdo..', '..odmmmmammddo..', '...odddddddoo...', '....ooooooo.....'];
  const BUSH = ['', '', '', '', '', '', '....oooooo......', '..oolllmmmoo....', '.olmmamammmdo...', '.olmammmamdo....', '.odmmmamammdo...', '..oooooooooo....', '......owo.......', '......ooo.......'];
  PX.nodeCanvas = (kind, rockCol, accent, ready) => PX.cached('nd' + kind + rockCol + accent + ready, () => PX.make(16, 16, x => { const c = kind === 'm' ? rockCol : '#4fae4a'; PX.draw(x, vcenter(kind === 'm' ? ORE : BUSH), Object.assign({}, BASEPAL, { m: c, l: shade(c, .35), d: shade(c, -.35), a: ready ? accent : shade(c, -.1) })); }));

  /* ---------- 아이콘 12x12 (하단 메뉴) ---------- */
  const NAV = {
    explore: ['....oooo....', '...ommmmo...', '..omllmmmo..', '..omlmmmmo..', '..ommmmmmo..', '...ommmmo...', '....ommo....', '.....oo.....'],
    alch: ['....oooo....', '....omlo....', '....omlo....', '...ommmmo...', '..ommmmmmo..', '.oaaaaaaaao.', '.oaalaaaaao.', '.oaaaaaaaao.', '..oooooooo..'],
    bag: ['....oooo....', '...om..mo...', '..oooooooo..', '.olmmmmmmdo.', '.olmmaammdo.', '.olmmmmmmdo.', '.olmmmmmmdo.', '..oooooooo..'],
    town: ['.....oo.....', '....omdo....', '...ommmdo...', '..ommmmmdo..', '.oooooooooo.', '..olmmmmdo..', '..olmoomdo..', '..olmoomdo..', '..oooooooo..'],
    online: ['...oo..oo...', '..omo..omo..', '..ooo..ooo..', '.olmmooommd.', '.olmmmommmdo', '.oooooooooo.'],
    book: ['.oooooooooo.', '.oWmmmmmmlo.', '.oWmmaammlo.', '.oWmmmmmmlo.', '.oWmmmmmmlo.', '.oWsssssssso', '.oooooooooo.']
  };
  PX.navURL = (k, col) => PX.url('nav' + k + col, () => PX.make(12, 12, x => PX.draw(x, NAV[k], Object.assign({}, BASEPAL, { m: col, l: shade(col, .5), d: shade(col, -.4), a: col === '#ffd23f' ? '#7cf2c4' : '#c8b896' }), 0, 2, false, 12)));
})(window.A);
