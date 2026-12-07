/* 탐험 맵 3D (쿼터뷰): three.js r149. 실시간 그림자·금속 반사·안개·조명.
   좌표: 게임 논리 좌표(x, y) → 3D (X = x, Z = y, Y = 위). 단위 그대로. 캐릭터 키 ≈ 48.
   world.js가 R3.build / R3.render / R3.toScreen / R3.pick 을 부른다. WebGL이 안 되면 2D로 그린다. */
(function (A) {
  'use strict';
  const T = window.THREE; if (!T) return;
  if (T.ColorManagement) T.ColorManagement.legacyMode = false; // 색을 sRGB로 바르게 (안 하면 다 허옇게 됨)
  const W = 360, H = 480, TOP = 70, MET = () => A.ART.MET;
  const R3 = A.R3 = { ok: false };
  let renderer, scene, camera, sun, hemi, ground, envTex, glowTex, fogCol;
  let decoG, nodeG, entG, waterMs = [], pLights = [], lightSrc = [], amb = null, ambCfg = null;
  const ents = new Map(); // key → {g, parts, look}
  const tmpV = new T.Vector3();

  /* ---------- 공용 재질 ---------- */
  const matCache = {};
  const std = (col, rough = .8, metal = 0, extra) => { const k = col + rough + metal + JSON.stringify(extra || {}); return matCache[k] || (matCache[k] = new T.MeshStandardMaterial(Object.assign({ color: col, roughness: rough, metalness: metal, envMap: envTex }, extra || {}))); };
  function metal(g) {
    const k = 'met' + g; if (matCache[k]) return matCache[k];
    let m;
    if (g === 8) m = new T.MeshPhysicalMaterial({ color: '#ffffff', metalness: 1, roughness: .18, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [200, 900], envMap: envTex, envMapIntensity: 1.6, emissive: '#3a1a40', emissiveIntensity: .35 });
    else if (g === 7) m = new T.MeshStandardMaterial({ color: '#ffc845', metalness: 1, roughness: .22, envMap: envTex, envMapIntensity: 1.5, emissive: '#3a2200', emissiveIntensity: .3 });
    else m = new T.MeshStandardMaterial({ color: MET()[g] || '#9a9ea6', metalness: .9, roughness: g >= 5 ? .25 : .38, envMap: envTex, envMapIntensity: 1.2, emissive: g >= 6 ? MET()[g] : '#000', emissiveIntensity: g >= 6 ? .18 : 0 });
    return matCache[k] = m;
  }
  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; };
  function rough(geo, amt, seed) { const p = geo.attributes.position, r = A.rng(seed || 7); const map = {}; for (let i = 0; i < p.count; i++) { const key = p.getX(i).toFixed(2) + p.getY(i).toFixed(2) + p.getZ(i).toFixed(2); const s = map[key] || (map[key] = 1 + (r() - .5) * amt); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } geo.computeVertexNormals(); return geo; }
  function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }
  // 질감용 잡음 그림 (돌·나무껍질·잎에 얼룩과 요철)
  const nzCache = {};
  function noiseTex(kind) {
    if (nzCache[kind]) return nzCache[kind];
    const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), r = A.rng(kind.length * 977);
    const oct = [4, 8, 16, 32].map(g => { const a = []; for (let i = 0; i < (g + 1) * (g + 1); i++) a.push(r()); return [g, a]; });
    const val = (u, v) => oct.reduce((s, [g, a], o) => { const X = u * g, Y = v * g, ix = Math.floor(X) % g, iy = Math.floor(Y) % g, fx = X - Math.floor(X), fy = Y - Math.floor(Y), id = (i, j) => a[(j % g) * (g + 1) + (i % g)]; const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const v0 = id(ix, iy) + (id(ix + 1, iy) - id(ix, iy)) * sx, v1 = id(ix, iy + 1) + (id(ix + 1, iy + 1) - id(ix, iy + 1)) * sx; return s + (v0 + (v1 - v0) * sy) / (1 << o); }, 0) / 1.875;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = val(i / N, j / N); if (kind === 'bark') v = .5 + .5 * Math.sin(i / N * 40 + v * 8) * .6 + (v - .5) * .6; if (kind === 'leaf') v = v * .7 + (r() < .08 ? .4 : 0); const q = Math.max(0, Math.min(255, 70 + v * 185)), k = (j * N + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = q; im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return nzCache[kind] = t;
  }
  const texMat = (col, kind, rough = .9, extra) => { const k = 'tx' + col + kind + rough + JSON.stringify(extra || {}); if (matCache[k]) return matCache[k]; const n = noiseTex(kind); return matCache[k] = new T.MeshStandardMaterial(Object.assign({ color: col, map: n, bumpMap: n, bumpScale: kind === 'rock' ? 1.2 : .6, roughness: rough, envMap: envTex, envMapIntensity: .5 }, extra || {})); };
  function glowSprite(col, size, op = .8) { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false })); s.scale.set(size, size, 1); return s; }

  /* ---------- 준비 ---------- */
  R3.init = function (canvas) {
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
      if (!renderer.getContext()) throw new Error('no gl');
    } catch (e) { R3.ok = false; return false; }
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.physicallyCorrectLights = false;
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(36, 3 / 4, 10, 3000);
    // 환경 반사용 하늘 (금속이 반짝이게)
    const es = new T.Scene(); const sg = new T.SphereGeometry(100, 32, 16), cols = [];
    for (let i = 0; i < sg.attributes.position.count; i++) { const y = sg.attributes.position.getY(i) / 100; const c = new T.Color(y > 0 ? '#ffffff' : '#3a3026').lerp(new T.Color(y > 0 ? '#7fa8d8' : '#1a1410'), Math.abs(y) ** .6); cols.push(c.r, c.g, c.b); }
    sg.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); es.add(new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    for (const [x, y, z, s] of [[60, 50, 30, 30], [-70, 40, -20, 24], [0, 80, -60, 40]]) { const p = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); es.add(p); }
    const pm = new T.PMREMGenerator(renderer); envTex = pm.fromScene(es, .04).texture; pm.dispose();
    glowTex = canvasTex(64, 64, (x) => { const G = x.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(.25, 'rgba(255,255,255,.55)'); G.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = G; x.fillRect(0, 0, 64, 64); });
    hemi = new T.HemisphereLight('#cfe6ff', '#3a3020', .7); scene.add(hemi);
    sun = new T.DirectionalLight('#fff1d6', 1.6); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
    const sc = sun.shadow.camera; sc.left = -300; sc.right = 300; sc.top = 300; sc.bottom = -300; sc.near = 10; sc.far = 1400; sun.shadow.bias = -.0006; sun.shadow.normalBias = .6; sun.shadow.radius = 3;
    scene.add(sun); scene.add(sun.target);
    for (let i = 0; i < 5; i++) { const l = new T.PointLight('#ffaa55', 0, 150, 1.6); scene.add(l); pLights.push(l); }
    decoG = new T.Group(); nodeG = new T.Group(); entG = new T.Group(); scene.add(decoG, nodeG, entG);
    R3.ok = true; return true;
  };
  R3.resize = function (cssW, cssH) {
    if (!R3.ok) return; renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(cssW, cssH, false);
    camera.aspect = cssW / cssH; fitCamera();
  };
  // 영웅을 따라가는 쿼터뷰 카메라 (맵 밖은 덜 보이게 가두기)
  const PITCH = 52 * Math.PI / 180, VIEWW = 175; let camX = W / 2, camZ = 300, camD = 460;
  function fitCamera() { camD = VIEWW / (2 * Math.tan(Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect))); placeCam(); }
  function placeCam() { camera.position.set(camX, Math.sin(PITCH) * camD, camZ + Math.cos(PITCH) * camD); camera.lookAt(camX, 0, camZ); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); if (scene && scene.fog) { scene.fog.near = camD * .95; scene.fog.far = camD * 2.1; } }
  R3.follow = function (x, z, snap) { const tx = Math.max(VIEWW / 2 - 10, Math.min(W - VIEWW / 2 + 10, x)), tz = Math.max(TOP + 95, Math.min(H - 90, z - 10)); if (snap) { camX = tx; camZ = tz; } else { const q = 1 - Math.exp(-(R3._dt || .016) * 5); camX += (tx - camX) * q; camZ += (tz - camZ) * q; } placeCam(); };

  /* ---------- 맵 만들기 ---------- */
  const SKY = { meadow: ['#bfe3ff', '#ffffff', 1.7, .75], forest: ['#9fc8a8', '#fff3d6', 1.45, .7], mine: ['#3a3440', '#ffd9a8', .6, .55], desert: ['#f3dcb0', '#fff2d0', 1.9, .8], swamp: ['#7a9480', '#e8f0d0', 1.0, .6], snow: ['#dfeaff', '#ffffff', 1.5, .9], volcano: ['#3a1810', '#ff9a5a', .65, .5], crystal: ['#2a2450', '#c0b8ff', .7, .6], sky: ['#cdeaff', '#ffffff', 1.8, .85], abyss: ['#1a1030', '#c08aff', .6, .55], mushroom: ['#a8d0b0', '#fff6e0', 1.3, .7], beach: ['#bfe8ff', '#fff8e0', 1.9, .85], castle: ['#1e1c2e', '#9aa8ff', .6, .55], candy: ['#ffe0f0', '#fff8fc', 1.6, .85], factory: ['#6a6e78', '#ffe8c8', .9, .5] };
  R3.build = function (bgCanvas, decos, nodes, waters, biome, dark, rockCol) {
    if (!R3.ok) return;
    [decoG, nodeG].forEach(g => { while (g.children.length) g.remove(g.children[0]); });
    if (ground) { scene.remove(ground); ground.geometry.dispose(); ground.material.map.dispose(); }
    waterMs.forEach(w => scene.remove(w)); waterMs = []; lightSrc = [];
    const S = SKY[biome] || SKY.meadow; fogCol = new T.Color(S[0]).multiplyScalar(dark ? .55 : .92);
    scene.background = fogCol.clone(); scene.fog = new T.Fog(fogCol, camD * .95, camD * 2.1);
    hemi.color.set(S[0]); hemi.groundColor.set(dark ? '#120c18' : '#4a3a28'); hemi.intensity = S[3];
    sun.color.set(S[1]); sun.intensity = S[2]; sun.position.set(-160, 420, 120); sun.target.position.set(W / 2, 0, 280); sun.shadow.camera.left = -260; sun.shadow.camera.right = 260; sun.shadow.camera.top = 300; sun.shadow.camera.bottom = -300; sun.shadow.camera.updateProjectionMatrix();
    // 땅: 2D로 그린 땅 그림을 질감으로, 같은 그림을 울퉁불퉁(범프)으로도
    // 만화 같은 밝은 색을 자연스럽게 (채도·밝기 낮추고 대비 올림)
    const nat = document.createElement('canvas'); nat.width = bgCanvas.width; nat.height = bgCanvas.height; const nx = nat.getContext('2d'); nx.filter = 'saturate(.72) brightness(.86) contrast(1.12)'; nx.drawImage(bgCanvas, 0, 0); bgCanvas = nat;
    const tex = new T.CanvasTexture(bgCanvas); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
    const bump = new T.CanvasTexture(bgCanvas);
    const gg = new T.PlaneGeometry(W, H, 1, 1); gg.rotateX(-Math.PI / 2); gg.translate(W / 2, 0, H / 2);
    if (R3.outer) scene.remove(R3.outer);
    const ot = new T.CanvasTexture(bgCanvas); ot.encoding = T.sRGBEncoding; ot.wrapS = ot.wrapT = T.MirroredRepeatWrapping; ot.repeat.set(4, 4);
    const og = new T.PlaneGeometry(W * 4, H * 4); og.rotateX(-Math.PI / 2); og.translate(W / 2, -.3, H / 2);
    R3.outer = new T.Mesh(og, new T.MeshStandardMaterial({ map: ot, roughness: 1 })); R3.outer.receiveShadow = true; scene.add(R3.outer);
    ground = new T.Mesh(gg, new T.MeshStandardMaterial({ map: tex, bumpMap: bump, bumpScale: 1.4, roughness: .95, metalness: 0, envMap: envTex, envMapIntensity: .25 }));
    ground.receiveShadow = true; scene.add(ground);
    // 물
    waters.forEach(w => {
      const lava = biome === 'volcano', nz = noiseTex('water'), m = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshStandardMaterial({ color: lava ? '#7a1804' : w.col, roughness: lava ? .7 : .04, metalness: lava ? 0 : .5, envMap: envTex, envMapIntensity: lava ? .2 : 1.6, transparent: !lava, opacity: .88, emissive: lava ? '#ff3a00' : biome === 'abyss' ? '#5a1aa0' : '#000', emissiveMap: lava ? nz : null, emissiveIntensity: lava ? .8 : .5, bumpMap: nz, bumpScale: lava ? 1 : .15 }));
      m.rotation.x = -Math.PI / 2; m.scale.set(w.rw, w.rh, 1); m.position.set(w.cx, .6, w.cy); m.receiveShadow = true; scene.add(m); waterMs.push(m);
      if (lava || biome === 'abyss') lightSrc.push({ x: w.cx, y: 14, z: w.cy, col: lava ? '#ff6a1c' : '#a050ff', it: 2.2, d: 170 });
    });
    // 풀잎 (풀 있는 맵)
    const B = A.ART.BIOME[biome];
    if (B && B.grass) {
      const bl = new T.ConeGeometry(.35, 4.2, 3); bl.translate(0, 2.1, 0);
      const im = new T.InstancedMesh(bl, new T.MeshStandardMaterial({ color: '#ffffff', roughness: .85 }), 2200), mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), r = A.rng(biome.length * 99), col = new T.Color();
      for (let i = 0; i < 2200; i++) { const x = r() * W, z = TOP + r() * (H - TOP); if (waters.some(w => ((x - w.cx) / (w.rw + 4)) ** 2 + ((z - w.cy) / (w.rh + 4)) ** 2 < 1)) { mt.makeScale(0, 0, 0); im.setMatrixAt(i, mt); continue; } e.set((r() - .5) * .5, r() * 6, (r() - .5) * .5); q.setFromEuler(e); const s = .7 + r() * .7; mt.compose(new T.Vector3(x, 0, z), q, new T.Vector3(s, s * (.7 + r() * .7), s)); im.setMatrixAt(i, mt); im.setColorAt(i, col.set(A.shade(B.g[0], (r() - .5) * .35 + .05))); }
      im.receiveShadow = true; decoG.add(im);
    }
    decos.forEach((d, i) => { const g = DECO3(d.k, biome, i); if (!g) return; g.position.set(d.x, 0, d.y); g.rotation.y = (i * 1.7) % 1 - .5; decoG.add(g); if (d.k === 'torch') lightSrc.push({ x: d.x, y: 34, z: d.y, col: '#ff9a40', it: 2.4, d: 130, flick: 1 }); if (d.k === 'crys') lightSrc.push({ x: d.x, y: 16, z: d.y, col: '#8ad0ff', it: 1.5, d: 90 }); });
    nodes.forEach((n, i) => { const g = NODE3(n, rockCol, i); g.position.set(n.x, 0, n.y); nodeG.add(g); n._g = g; });
    // 떠다니는 빛 알갱이
    if (amb) { scene.remove(amb); amb.geometry.dispose(); }
    const AC = { meadow: ['#fff6c0', 40, 1], forest: ['#d6ff7a', 40, 1], swamp: ['#b8ff8a', 40, 1], snow: ['#ffffff', 160, -1], volcano: ['#ff9a3c', 90, 2], crystal: ['#b6e8ff', 60, 1], abyss: ['#c58aff', 70, 2], mushroom: ['#9affd8', 60, 1], castle: ['#a8c8ff', 40, 2], candy: ['#ffffff', 50, 1], factory: ['#ffcf6a', 50, -1], beach: ['#ffffff', 30, 1], desert: ['#fff0c8', 50, 0], sky: ['#ffffff', 40, 1], mine: ['#e8d8c0', 50, 0] }[biome] || ['#ffffff', 30, 1];
    ambCfg = AC; const n = AC[1], pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = Math.random() * W; pos[i * 3 + 1] = Math.random() * 70; pos[i * 3 + 2] = TOP + Math.random() * (H - TOP); }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
    amb = new T.Points(pg, new T.PointsMaterial({ map: glowTex, color: AC[0], size: AC[2] === -1 ? 3 : 4.5, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false })); scene.add(amb);
    R3.dark = dark; R3.biome = biome; R3._snap = true;
  };

  /* ---------- 장식 3D ---------- */
  const bark = () => texMat('#7a5636', 'bark', .95), leaf = c => texMat(c, 'leaf', .8);
  function DECO3(k, biome, seed) {
    const g = new T.Group(), r = A.rng(seed * 31 + k.length);
    const add = (geo, mat, x, y, z) => mesh(geo, mat, x, y, z, g);
    switch (k) {
      case 'tree': { add(new T.CylinderGeometry(2.6, 4, 24, 8), bark(), 0, 12, 0); const c = ['#3f8a3a', '#4a9a40', '#357a32']; for (let i = 0; i < 5; i++) add(rough(new T.IcosahedronGeometry(9 + r() * 5, 1), .25, seed + i), leaf(c[i % 3]), (r() - .5) * 14, 28 + r() * 14, (r() - .5) * 12); break; }
      case 'pine': { add(new T.CylinderGeometry(2, 3, 14, 7), bark(), 0, 7, 0); for (let i = 0; i < 3; i++) { const m = add(new T.ConeGeometry(14 - i * 3.5, 16, 9), leaf('#2f6a40'), 0, 16 + i * 10, 0); if (biome === 'snow') add(new T.ConeGeometry(7 - i * 1.5, 6, 9), std('#ffffff', .6), 0, 22 + i * 10, 0); } break; }
      case 'rock': add(rough(new T.IcosahedronGeometry(9, 2), .32, seed), texMat('#7d776f', 'rock', .9, { flatShading: true }), 0, 5, 0); break;
      case 'flower': for (let i = 0; i < 4; i++) { const x = (r() - .5) * 10, z = (r() - .5) * 8; add(new T.CylinderGeometry(.3, .3, 6), leaf('#3f8f45'), x, 3, z); add(new T.SphereGeometry(1.6, 8, 6), std(['#ff7aa8', '#ffe14d', '#ffffff', '#a8c8ff'][i % 4], .6), x, 6.5, z); } break;
      case 'bush': for (let i = 0; i < 3; i++) add(rough(new T.IcosahedronGeometry(6, 1), .25, seed + i), leaf('#3f9a42'), (i - 1) * 6, 5, (r() - .5) * 4); for (let i = 0; i < 5; i++) add(new T.SphereGeometry(1, 6, 5), std('#ff3d5a', .4), (r() - .5) * 14, 6 + r() * 4, 4); break;
      case 'mush': case 'bigmush': { const s = k === 'bigmush' ? 2.2 : 1; add(new T.CylinderGeometry(2 * s, 2.6 * s, 8 * s, 10), std('#efe2c6', .8), 0, 4 * s, 0); add(new T.SphereGeometry(7 * s, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(k === 'bigmush' ? '#9a4ad8' : '#d8402c', .5), 0, 7.5 * s, 0); for (let i = 0; i < 5; i++) { const a = i * 1.3, rr = 4.5 * s; add(new T.SphereGeometry(.9 * s, 6, 5), std('#fff6e8', .6), Math.cos(a) * rr, 7.5 * s + 2.4 * s, Math.sin(a) * rr); } break; }
      case 'torch': { add(new T.CylinderGeometry(1, 1.4, 30, 6), bark(), 0, 15, 0); add(new T.CylinderGeometry(2.4, 1.6, 3, 8), std('#3a3a40', .5, .8), 0, 31, 0); const f = add(new T.ConeGeometry(2.4, 7, 8), new T.MeshBasicMaterial({ color: '#ffb040' }), 0, 36, 0); f.castShadow = false; const s = glowSprite('#ff9a40', 34, .9); s.position.set(0, 35, 0); g.add(s); g.userData.flame = f; break; }
      case 'crys': for (let i = 0; i < 3; i++) { const m = add(new T.OctahedronGeometry(4 + i * 1.5, 0), new T.MeshPhysicalMaterial({ color: i === 1 ? '#c69bff' : '#9be7ff', roughness: .05, metalness: .1, transmission: .4, transparent: true, opacity: .85, emissive: i === 1 ? '#6a3ad0' : '#2a8ac0', emissiveIntensity: .7, envMap: envTex }), (i - 1) * 7, 9 + i * 2, (r() - .5) * 4); m.scale.y = 2.4; m.rotation.z = (i - 1) * .3; } { const s = glowSprite('#9bd8ff', 40, .5); s.position.y = 14; g.add(s); } break;
      case 'cactus': add(new T.CapsuleGeometry(4, 22, 4, 10), std('#4f9a4a', .7), 0, 15, 0); add(new T.CapsuleGeometry(2.6, 8, 4, 8), std('#4f9a4a', .7), -7, 17, 0).rotation.z = .5; add(new T.CapsuleGeometry(2.6, 7, 4, 8), std('#4f9a4a', .7), 7, 20, 0).rotation.z = -.5; break;
      case 'bone': add(new T.CylinderGeometry(1.2, 1.2, 12, 8), std('#f0e8d0', .6), 0, 2, 0).rotation.z = Math.PI / 2; for (const x of [-6, 6]) for (const z of [-1.2, 1.2]) add(new T.SphereGeometry(1.8, 8, 6), std('#f0e8d0', .6), x, 2, z); break;
      case 'reed': for (let i = 0; i < 5; i++) { const x = (r() - .5) * 10, h = 16 + r() * 10; add(new T.CylinderGeometry(.4, .5, h, 5), leaf('#4f7a3a'), x, h / 2, (r() - .5) * 6); add(new T.CapsuleGeometry(1, 3, 3, 6), std('#6a4428', .8), x, h, 0); } break;
      case 'snowman': add(new T.SphereGeometry(9, 18, 14), std('#ffffff', .55), 0, 8, 0); add(new T.SphereGeometry(6, 18, 14), std('#ffffff', .55), 0, 20, 0); add(new T.ConeGeometry(1, 5, 8), std('#ff8a2a', .6), 0, 20, 6).rotation.x = Math.PI / 2; for (const x of [-2, 2]) add(new T.SphereGeometry(.8, 6, 5), std('#1a1a22', .4), x, 22, 5.2); break;
      case 'pillar': add(new T.CylinderGeometry(5, 5.5, 34, 14), std('#e6dfcc', .7), 0, 18, 0); add(new T.BoxGeometry(14, 3, 14), std('#d8d0bc', .7), 0, 1.5, 0); add(new T.BoxGeometry(14, 3, 14), std('#efe8d8', .7), 0, 36, 0); break;
      case 'cloud': for (let i = 0; i < 4; i++) add(new T.SphereGeometry(6 + r() * 3, 14, 10), new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .85, roughness: 1 }), (i - 1.5) * 7, 30 + r() * 4, 0); break;
      case 'palm': { let y = 0, x = 0; for (let i = 0; i < 5; i++) { add(new T.CylinderGeometry(2.2, 2.8, 8, 8), std('#a87442', .9), x, y + 4, 0).rotation.z = -.12 * i; y += 7.6; x += i; } for (let i = 0; i < 6; i++) { const lf = add(new T.ConeGeometry(3, 18, 4), leaf('#3f9a42'), x, y + 1, 0); lf.rotation.set(Math.PI / 2 - .5, i * 1.05, 0); lf.scale.set(1, 1, .25); lf.translateY(9); } break; }
      case 'coral': for (let i = 0; i < 5; i++) { const m = add(new T.CapsuleGeometry(1.2, 10 + r() * 6, 3, 6), std('#ff6a8a', .5), (r() - .5) * 8, 7, (r() - .5) * 6); m.rotation.z = (r() - .5) * 1.2; } break;
      case 'barrel': add(new T.CylinderGeometry(7, 7, 16, 16), std('#9a6234', .8), 0, 8, 0); for (const y of [3, 13]) add(new T.TorusGeometry(7.1, .6, 6, 20), std('#5a5f6a', .4, .9), 0, y, 0).rotation.x = Math.PI / 2; break;
      case 'grave': { const sh = new T.Shape(); sh.moveTo(-6, 0); sh.lineTo(-6, 14); sh.absarc(0, 14, 6, Math.PI, 0, true); sh.lineTo(6, 0); const m = add(new T.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: true, bevelSize: .6, bevelThickness: .6, bevelSegments: 2 }), std('#8a8e9a', .9), 0, 0, -1.5); add(new T.BoxGeometry(1.2, 7, .6), std('#5a5e6a', .9), 0, 13, 2); add(new T.BoxGeometry(5, 1.2, .6), std('#5a5e6a', .9), 0, 14.5, 2); break; }
      case 'lolli': { add(new T.CylinderGeometry(.7, .7, 22, 6), std('#ffffff', .5), 0, 11, 0); const sw = canvasTex(64, 64, (x) => { x.fillStyle = '#ff7ab8'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); for (let a = 0; a < 14; a += .2) x.lineTo(32 + Math.cos(a) * a * 2.2, 32 + Math.sin(a) * a * 2.2); x.stroke(); }); const d = add(new T.CylinderGeometry(8, 8, 2.4, 24), new T.MeshStandardMaterial({ map: sw, roughness: .25, envMap: envTex }), 0, 26, 0); d.rotation.x = Math.PI / 2; break; }
      case 'cane': { const st = canvasTex(8, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ff3d5a' : '#ffffff'; x.fillRect(0, i * 8, 8, 8); } }); st.wrapS = st.wrapT = T.RepeatWrapping; st.repeat.set(1, 3); const m2 = new T.MeshStandardMaterial({ map: st, roughness: .3, envMap: envTex }); add(new T.CylinderGeometry(1.6, 1.6, 26, 10), m2, 0, 13, 0); const t = add(new T.TorusGeometry(4, 1.6, 8, 16, Math.PI), m2, 4, 26, 0); break; }
      case 'gear': { const m = metal(0); const gr = new T.Group(); mesh(new T.CylinderGeometry(9, 9, 3, 20), m, 0, 0, 0, gr); for (let i = 0; i < 10; i++) { const b = mesh(new T.BoxGeometry(3, 3, 4), m, Math.cos(i * .628) * 10, 0, Math.sin(i * .628) * 10, gr); b.rotation.y = -i * .628; } gr.rotation.x = Math.PI / 2; gr.position.y = 12; g.add(gr); g.userData.gear = gr; break; }
      case 'pipe': { const m = std('#7a8a9a', .4, .8); add(new T.CylinderGeometry(3, 3, 30, 12), m, -6, 15, 0); add(new T.CylinderGeometry(3, 3, 16, 12), m, 2, 30, 0).rotation.z = Math.PI / 2; add(new T.TorusGeometry(3.4, .8, 6, 14), m, -6, 4, 0).rotation.x = Math.PI / 2; break; }
      default: add(rough(new T.IcosahedronGeometry(7, 2), .3, seed), texMat('#7d776f', 'rock', .9, { flatShading: true }), 0, 4, 0);
    }
    return g;
  }
  function NODE3(n, rockCol, seed) {
    const g = new T.Group(), parts = [];
    if (n.kind === 'm') {
      mesh(rough(new T.IcosahedronGeometry(10, 2), .32, seed * 13 + 1), texMat(A.shade(rockCol, -.15), 'rock', .9, { flatShading: true }), 0, 6, 0, g);
      const acc = A.MAT[A.MAPS[A.World.mi].matIds.find(id => A.MAT[id].src === 'm' && A.MAT[id].rare) || A.MAPS[A.World.mi].matIds[3]].color;
      for (const [x, y, z, s] of [[-4, 12, 4, 1], [3, 14, 2, 1.3], [5, 9, 6, .8]]) { const c = mesh(new T.OctahedronGeometry(2.2 * s, 0), new T.MeshStandardMaterial({ color: acc, emissive: acc, emissiveIntensity: .7, roughness: .15, metalness: .3, envMap: envTex }), x, y, z, g); c.scale.y = 1.8; c.rotation.z = x * .08; parts.push(c); }
      const s = glowSprite(acc, 22, .45); s.position.y = 12; g.add(s); parts.push(s);
    } else {
      for (let i = 0; i < 3; i++) mesh(rough(new T.IcosahedronGeometry(6.5, 1), .25, seed + i), leaf('#3f9a42'), (i - 1) * 6.5, 6, (i % 2) * 3, g);
      const acc = A.MAT[A.MAPS[A.World.mi].matIds.find(id => A.MAT[id].src === 'g') || A.MAPS[A.World.mi].matIds[1]].color;
      for (let i = 0; i < 6; i++) parts.push(mesh(new T.SphereGeometry(1.4, 8, 6), new T.MeshStandardMaterial({ color: acc, emissive: acc, emissiveIntensity: .35, roughness: .3, envMap: envTex }), (i - 2.5) * 3.4, 8 + (i % 3) * 2.4, 5 + (i % 2), g));
    }
    g.userData.parts = parts; return g;
  }

  /* ---------- 캐릭터 3D ---------- */
  const faceTexCache = {};
  function faceTex(kind) { return faceTexCache[kind] || (faceTexCache[kind] = (() => { const t = new T.CanvasTexture(A.ART.faceCanvas(kind)); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; })()); }
  function weapon3D(id) {
    const it = A.ITEM[id], g = new T.Group(); if (!it) return g; const gr = it.grade, M = metal(gr), wood = std('#5a3820', .8), gem = new T.MeshStandardMaterial({ color: ['#ff3d6e', '#35d0ff', '#5cff8a', '#ffd23f', '#c46bff', '#ff8a2a', '#ffffff', '#2affd0'][(+id.split('_')[2] || 0) % 8], emissive: '#ff3d6e', emissiveIntensity: .0, roughness: .1, envMap: envTex });
    gem.emissive.copy(gem.color); gem.emissiveIntensity = gr >= 5 ? .8 : .3;
    const blade = (len, wid) => { const s = new T.Shape(); s.moveTo(-wid / 2, 0); s.lineTo(-wid / 2, len * .82); s.lineTo(0, len); s.lineTo(wid / 2, len * .82); s.lineTo(wid / 2, 0); const geo = new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .35, bevelSize: .35, bevelSegments: 1 }); geo.translate(0, 0, -.25); return mesh(geo, M, 0, 0, 0, g); };
    const shaft = (len, r = .55) => mesh(new T.CylinderGeometry(r, r, len, 6), wood, 0, len / 2 - 4, 0, g);
    switch (it.cat) {
      case 'sword': blade(20, 3).position.y = 2; mesh(new T.BoxGeometry(7, 1.2, 1.6), M, 0, 1.8, 0, g); mesh(new T.CylinderGeometry(.7, .7, 5, 6), wood, 0, -1, 0, g); mesh(new T.OctahedronGeometry(.9), gem, 0, 1.8, .9, g); break;
      case 'greatsword': blade(30, 4.6).position.y = 2.4; mesh(new T.BoxGeometry(10, 1.6, 2), M, 0, 2, 0, g); mesh(new T.CylinderGeometry(.8, .8, 7, 6), wood, 0, -2, 0, g); mesh(new T.OctahedronGeometry(1.2), gem, 0, 2, 1.1, g); break;
      case 'dagger': blade(11, 2.4).position.y = 1.5; mesh(new T.BoxGeometry(4.6, 1, 1.2), M, 0, 1.4, 0, g); mesh(new T.CylinderGeometry(.6, .6, 4, 6), wood, 0, -.6, 0, g); break;
      case 'spear': shaft(36); { const c = mesh(new T.ConeGeometry(1.8, 8, 4), M, 0, 35, 0, g); } mesh(new T.OctahedronGeometry(1), gem, 0, 30.5, 0, g); break;
      case 'axe': { shaft(24); const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(9, -2, 9, -7); s.quadraticCurveTo(5, -4, 0, -5); s.closePath(); const h = mesh(new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: true, bevelSize: .3, bevelThickness: .3, bevelSegments: 1 }), M, .5, 20, -.5, g); mesh(new T.BoxGeometry(2.4, 4, 2), M, 0, 17.5, 0, g); break; }
      case 'hammer': shaft(22); mesh(new T.BoxGeometry(9, 5.4, 5.4), M, 0, 18, 0, g); mesh(new T.OctahedronGeometry(1.2), gem, 0, 18, 2.8, g); break;
      case 'bow': { const b = mesh(new T.TorusGeometry(12, .7, 6, 20, Math.PI), wood, 0, 8, 0, g); b.rotation.z = -Math.PI / 2; mesh(new T.CylinderGeometry(.12, .12, 24, 3), std('#eeeeee', .5), 0, 8, 0, g); for (const y of [-4, 20]) mesh(new T.SphereGeometry(1, 8, 6), M, 12 * (y > 0 ? 0 : 0), y, 0, g); break; }
      case 'crossbow': mesh(new T.BoxGeometry(2.2, 16, 2.2), wood, 0, 6, 0, g); { const b = mesh(new T.TorusGeometry(8, .7, 6, 16, Math.PI), M, 0, 12, 0, g); b.rotation.x = Math.PI / 2; } break;
      case 'staff': shaft(34, .7); { const o = mesh(new T.SphereGeometry(2.8, 16, 12), gem, 0, 31, 0, g); const s = glowSprite(gem.color.getStyle(), 16, .8); s.position.y = 31; g.add(s); } mesh(new T.TorusGeometry(3.4, .5, 6, 16), M, 0, 31, 0, g); break;
      case 'tome': { mesh(new T.BoxGeometry(8, 10, 2.6), std(['#8a2a3a', '#2a4a8a', '#3a6a2a'][gr % 3], .7), 0, 4, 0, g); mesh(new T.BoxGeometry(8.4, 10.4, .6), M, 0, 4, 1.4, g); mesh(new T.OctahedronGeometry(1.4), gem, 0, 4, 1.9, g); break; }
      case 'scythe': { shaft(34); const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(14, 2, 18, -8); s.quadraticCurveTo(12, -2, 0, -3); s.closePath(); mesh(new T.ExtrudeGeometry(s, { depth: .6, bevelEnabled: true, bevelSize: .3, bevelThickness: .3, bevelSegments: 1 }), M, 0, 30, -.3, g); break; }
      case 'whip': { const pts = []; for (let i = 0; i <= 10; i++) pts.push(new T.Vector3(Math.sin(i * .7) * 3, i * 2.4, Math.cos(i * .5) * 2)); mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, .5, 5), std('#6a3a20', .6), 0, 0, 0, g); mesh(new T.CylinderGeometry(.9, .9, 5, 6), M, 0, -1, 0, g); break; }
      case 'gauntlet': mesh(new T.SphereGeometry(3.2, 12, 10), M, 0, 0, 0, g); mesh(new T.OctahedronGeometry(1.1), gem, 0, .5, 3, g); break;
      case 'gun': mesh(new T.BoxGeometry(2.2, 12, 2.6), M, 0, 6, 0, g); mesh(new T.BoxGeometry(2.2, 2.4, 5), wood, 0, 0, -2, g); mesh(new T.CylinderGeometry(.6, .6, 2, 6), std('#222', .3, .9), 0, 12.5, 0, g); break;
      default: blade(18, 3).position.y = 2;
    }
    if (gr >= 6) { const s = glowSprite(gr === 8 ? '#ff9af8' : gr === 7 ? '#ffd23f' : '#ff4d6d', 26, .55); s.position.y = 12; g.add(s); g.userData.glow = s; }
    return g;
  }
  function char3D(look) {
    const gc = v => v != null && v >= 0, root = new T.Group(), body = new T.Group(); root.add(body);
    const f = look.g === 'f', skin = std('#e8b896', .65), cloth = std(look.cloth || (f ? '#9a2e50' : '#2f4f8a'), .9), pants = std('#2e2a3a', .9);
    const armor = gc(look.armor) ? metal(look.armor) : null, hair = std(look.hair || (f ? '#6a3418' : '#2e2218'), .55);
    const P = {};
    // 다리
    for (const s of [-1, 1]) {
      const leg = new T.Group(); leg.position.set(s * 2.9, 20, 0); body.add(leg);
      mesh(new T.CapsuleGeometry(2.1, 9, 4, 8), pants, 0, -6, 0, leg);
      const boot = gc(look.boots) ? metal(look.boots) : std('#5a3a22', .7);
      mesh(new T.CapsuleGeometry(2.4, 5, 4, 8), boot, 0, -15, .3, leg); mesh(new T.BoxGeometry(4.4, 2.2, 6.4), boot, 0, -19, 1.2, leg);
      if (gc(look.boots)) mesh(new T.SphereGeometry(2.2, 10, 8), boot, 0, -10.5, 1.2, leg);
      P[s < 0 ? 'legL' : 'legR'] = leg;
    }
    // 몸통 + 치마/튜닉
    const torso = mesh(new T.CapsuleGeometry(5.4, 7, 6, 12), armor || cloth, 0, 28.5, 0, body); torso.scale.set(1, 1, .72);
    if (armor) { const sk = mesh(new T.CylinderGeometry(5.3, 7.4, 7, 12, 1, true), std('#4a4a58', .5, .7), 0, 19.5, 0, body); sk.material.side = T.DoubleSide; for (let i = 0; i < 5; i++) { const pl = mesh(new T.BoxGeometry(3.6, 6, .8), armor, Math.sin(i * .7 - 1.4) * 6.6, 19, Math.cos(i * .7 - 1.4) * 5, body); pl.rotation.y = i * .7 - 1.4; pl.rotation.x = .18; } if (look.armor >= 4) mesh(new T.OctahedronGeometry(1.4), new T.MeshStandardMaterial({ color: '#ff3d6e', emissive: '#ff3d6e', emissiveIntensity: .9 }), 0, 30, 4.2, body); }
    else { const tu = mesh(new T.CylinderGeometry(5.2, 7, 8, 14, 1, true), cloth, 0, 19.5, 0, body); tu.material.side = T.DoubleSide; }
    mesh(new T.TorusGeometry(5.3, .8, 6, 18), std('#4a2c18', .7), 0, 23.6, 0, body).rotation.x = Math.PI / 2;
    mesh(new T.BoxGeometry(2.4, 2.2, 1), std('#ffd23f', .3, 1), 0, 23.6, 4, body);
    // 어깨 보호대
    if (armor) for (const s of [-1, 1]) { const p = mesh(new T.SphereGeometry(3.6, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), armor, s * 6.4, 33.5, 0, body); p.rotation.z = -s * .5; if (look.armor >= 5) { const sp = mesh(new T.ConeGeometry(1, 4, 6), armor, s * 8, 37, 0, body); sp.rotation.z = -s * .6; } }
    // 팔
    for (const s of [-1, 1]) {
      const arm = new T.Group(); arm.position.set(s * 6.6, 32.5, 0); body.add(arm);
      mesh(new T.CapsuleGeometry(1.7, 8, 4, 8), armor ? std('#4a4a58', .5, .7) : cloth, 0, -5, 0, arm);
      const hand = gc(look.gloves) ? metal(look.gloves) : skin; mesh(new T.SphereGeometry(gc(look.gloves) ? 2.3 : 1.8, 10, 8), hand, 0, -11, 0, arm);
      if (gc(look.gloves)) mesh(new T.CylinderGeometry(2.2, 1.9, 4, 10), hand, 0, -8, 0, arm);
      P[s < 0 ? 'armL' : 'armR'] = arm;
    }
    if (look.weapon && look.weapon.id) { const w = weapon3D(look.weapon.id); w.position.set(0, -11, 0); w.rotation.x = Math.PI / 2; P.armR.add(w); P.weapon = w; P.wcat = (A.ITEM[look.weapon.id] || {}).cat; }
    if (gc(look.shield)) { const sh = new T.Shape(); sh.moveTo(0, 7); sh.quadraticCurveTo(6, 7, 6, 3); sh.quadraticCurveTo(6, -4, 0, -8); sh.quadraticCurveTo(-6, -4, -6, 3); sh.quadraticCurveTo(-6, 7, 0, 7); const m = mesh(new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: true, bevelSize: .5, bevelThickness: .5, bevelSegments: 2 }), metal(look.shield), -1.5, -8, 0, P.armL); m.rotation.y = -Math.PI / 2; mesh(new T.OctahedronGeometry(1.5), new T.MeshStandardMaterial({ color: '#35d0ff', emissive: '#35d0ff', emissiveIntensity: .8 }), -3.2, -8, 0, P.armL); }
    // 망토
    if (gc(look.cape)) { const cg = new T.PlaneGeometry(12, 24, 4, 6); const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -Math.cos(x / 6 * 1.2) * 1.6 + Math.sin(x * 1.3) * .5 - (12 - y) * .12); p.setX(i, x * (1 + (12 - y) * .025)); } cg.computeVertexNormals(); const cm = metal(look.cape).clone(); cm.side = T.DoubleSide; cm.metalness = .35; cm.roughness = .55; const c = mesh(cg, cm, 0, 22, -4.4, body); P.cape = c; }
    // 머리
    const head = new T.Group(); head.position.set(0, 40, 0); body.add(head); P.head = head;
    mesh(new T.CylinderGeometry(1.6, 1.9, 3, 8), skin, 0, -4.6, 0, head);
    mesh(new T.SphereGeometry(4.6, 24, 18), skin, 0, 0, 0, head).scale.set(1, 1.08, 1);
    const fp = new T.Mesh(new T.PlaneGeometry(8.4, 8.4), new T.MeshBasicMaterial({ map: faceTex(look.face || 'basic'), transparent: true, depthWrite: false, toneMapped: false })); fp.position.set(0, -.6, 4.35); head.add(fp); fp.renderOrder = 2;
    if (gc(look.helm)) {
      const M = metal(look.helm); const h = mesh(new T.SphereGeometry(5.4, 22, 14, 0, Math.PI * 2, 0, Math.PI * .56), M, 0, .2, -.3, head); h.rotation.x = -.18;
      for (const s of [-1, 1]) mesh(new T.BoxGeometry(1.2, 5, 4.6), M, s * 4.9, -2, -.4, head);
      if (look.helm >= 4) { const cr = mesh(new T.BoxGeometry(1.4, 4, 9), std(look.helm >= 7 ? '#fff2a8' : '#c8302c', .7), 0, 5.4, -1.5, head); cr.rotation.x = -.3; }
      if (look.helm >= 6) for (const s of [-1, 1]) { const hn = mesh(new T.ConeGeometry(1.1, 7, 8), M, s * 5.6, 4.6, -.5, head); hn.rotation.z = -s * .8; }
    } else if (look.hat && look.hat.kind) {
      const hc = std(look.hat.color || '#6a3ad0', .7);
      mesh(new T.SphereGeometry(4.9, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, .4, -.5, head).rotation.x = -.25;
      if (look.hat.kind === 'wizard') { mesh(new T.CylinderGeometry(8, 8, .6, 20), hc, 0, 3, 0, head); const c = mesh(new T.ConeGeometry(4.4, 12, 16), hc, 0, 9, -.6, head); c.rotation.x = -.2; }
      else if (look.hat.kind === 'cap') { mesh(new T.SphereGeometry(5, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5), hc, 0, 1.2, 0, head); mesh(new T.BoxGeometry(6, .5, 4), hc, 0, 1.6, 5, head); }
      else mesh(new T.TorusGeometry(4.7, .7, 6, 18), hc, 0, 2, 0, head).rotation.x = Math.PI / 2;
    } else {
      const hc = mesh(new T.SphereGeometry(5, 20, 12, 0, Math.PI * 2, 0, Math.PI * .52), hair, 0, .5, -.6, head); hc.rotation.x = -.28;
      for (let i = 0; i < 5; i++) { const b = mesh(new T.ConeGeometry(1.4, 3.6, 5), hair, (i - 2) * 1.8, 3.2, 3.4, head); b.rotation.x = 2.2; }
      if (f) { mesh(new T.CapsuleGeometry(4.2, 7, 4, 10), hair, 0, -5, -2.4, head).scale.set(1.1, 1, .6); mesh(new T.TorusGeometry(1.3, .7, 6, 12), std('#c8304e', .5), 3.6, 3.6, -1, head); }
    }
    root.traverse(o => { if (o.isMesh && o !== fp) { o.castShadow = true; } });
    root.userData.P = P; return root;
  }

  /* ---------- 캐릭터: 2D 애니풍 그림을 3D 세상에 세운 판(빌보드) ---------- */
  const PS = 40 / 72; // 그림 1칸 → 3D 크기
  const lp = (x, y) => [(x - 36) * PS, (91 - y) * PS];
  function texOf(cv) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
  function bill3D(look) {
    const root = new T.Group(), flip = new T.Group(); root.add(flip);
    const look0 = Object.assign({}, look, { weapon: null });
    const texs = [0, 1, 2].map(fr => texOf(A.ART.charHi(look0, fr)));
    const geo = new T.PlaneGeometry(40, 96 * PS); geo.translate(0, 48 * PS - 5 * PS, 0);
    const mat = new T.MeshStandardMaterial({ map: texs[0], alphaTest: .45, side: T.DoubleSide, roughness: 1, metalness: 0, emissive: '#ffffff', emissiveMap: texs[0], emissiveIntensity: .32 });
    const body = new T.Mesh(geo, mat); body.castShadow = true;
    body.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: texs[0], alphaTest: .45 });
    flip.add(body);
    let wp = null, wcat = null;
    if (look.weapon && look.weapon.id && A.ITEM[look.weapon.id]) {
      wcat = A.ITEM[look.weapon.id].cat; wp = new T.Group(); const [hx, hy] = lp(50, 63); wp.position.set(hx, hy, .6); flip.add(wp);
      const wt = texOf(A.ART.itemCanvas(look.weapon.id, 128)), wg = new T.PlaneGeometry(38 * PS, 38 * PS); wg.translate(7 * PS, 11 * PS, 0);
      const wm = new T.Mesh(wg, new T.MeshStandardMaterial({ map: wt, alphaTest: .4, side: T.DoubleSide, roughness: .6, emissive: '#ffffff', emissiveMap: wt, emissiveIntensity: .35 })); wm.castShadow = true;
      wm.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: wt, alphaTest: .4 }); wp.add(wm);
    }
    root.userData = { flip, body, texs, wp, wcat, fr: 0 };
    return root;
  }
  function animBill(e, s, tm, dt) {
    const g = e.g, U = g.userData; g.position.set(s.x + (s.hit ? (Math.random() - .5) * 2 : 0), 0, s.y);
    g.quaternion.copy(camera.quaternion);
    const dir = s.face != null ? (Math.sin(s.face) >= 0 ? 1 : -1) : (s.dir || 1); U.flip.scale.x += (dir - U.flip.scale.x) * Math.min(1, dt * 18);
    const fr = s.moving ? [1, 0, 2, 0][Math.floor(tm * 8) % 4] : 0; if (fr !== U.fr) { U.fr = fr; U.body.material.map = U.body.material.emissiveMap = U.texs[fr]; U.body.customDepthMaterial.map = U.texs[fr]; }
    U.flip.position.set((s.lunge || 0) * 5 * dir, s.moving ? Math.abs(Math.sin(tm * 8)) * 1.2 : 0, 0);
    U.body.material.emissiveIntensity = s.hit ? .9 : .32;
    if (U.wp) { const ranged = ['bow', 'crossbow', 'gun', 'staff', 'tome'].includes(U.wcat); U.wp.rotation.z = s.swing > 0 ? (ranged ? -.9 : 1.7 - (1 - s.swing) * 3.2) : .5 + Math.sin(tm * 2) * .03; }
  }

  /* ---------- 몬스터 3D ---------- */
  function eyes(g, x, y, z, r, gap, col = '#ffcf3a') { const m = new T.MeshBasicMaterial({ color: col, toneMapped: false }); for (const s of gap ? [-1, 1] : [0]) { const e = mesh(new T.SphereGeometry(r, 10, 8), m, x, y, z + s * gap / 2, g); e.scale.set(.6, .7, 1); e.castShadow = false; mesh(new T.SphereGeometry(r * .45, 6, 5), new T.MeshBasicMaterial({ color: '#1a0508' }), x + r * .5, y, z + s * gap / 2, g).castShadow = false; } const s = glowSprite(col, r * 7, .5); s.position.set(x + .5, y, z); g.add(s); }
  function mon3D(shape, col, golden) {
    const g = new T.Group(), P = { legs: [], wings: [] }, M = golden ? metal(7) : std(col, .55, .05), D = golden ? metal(7) : std(A.shade(col, -.25), .7);
    const add = (geo, mat, x, y, z) => mesh(geo, mat, x, y, z, g);
    switch (shape) {
      case 'slime': { const b = add(new T.SphereGeometry(10, 24, 18), new T.MeshPhysicalMaterial({ color: golden ? '#ffc845' : col, roughness: .08, metalness: golden ? 1 : 0, clearcoat: 1, transmission: golden ? 0 : .25, transparent: true, opacity: .92, envMap: envTex }), 0, 8, 0); b.scale.set(1.1, .8, 1); P.body = b; eyes(g, 7, 10, 0, 1.6, 6); break; }
      case 'beast': { const b = add(new T.CapsuleGeometry(5.5, 10, 6, 12), M, 0, 13, 0); b.rotation.z = Math.PI / 2; P.body = b; add(new T.SphereGeometry(5, 16, 12), M, 11, 17, 0); add(new T.CapsuleGeometry(2.4, 3, 4, 8), D, 15.5, 15.5, 0).rotation.z = Math.PI / 2; for (const s of [-1, 1]) add(new T.ConeGeometry(1.8, 5, 6), D, 10, 23, s * 2.6); eyes(g, 14.4, 18.4, 0, 1.1, 4.4); for (const [x, z] of [[-6, -3], [-6, 3], [6, -3], [6, 3]]) { const l = new T.Group(); l.position.set(x, 9, z); g.add(l); mesh(new T.CapsuleGeometry(1.5, 6, 3, 6), D, 0, -4, 0, l); P.legs.push(l); } const t = add(new T.CapsuleGeometry(1.2, 9, 3, 6), D, -13, 16, 0); t.rotation.z = -1; break; }
      case 'bat': { const b = add(new T.SphereGeometry(5, 16, 12), M, 0, 24, 0); P.body = b; for (const s of [-1, 1]) add(new T.ConeGeometry(1.4, 5, 6), M, 0, 29, s * 2.4); eyes(g, 4.2, 25, 0, 1.2, 3.6, '#ff4d4d'); for (const s of [-1, 1]) { const w = new T.Group(); w.position.set(0, 24, s * 4); g.add(w); const sh = new T.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(6, 8, 0, 16); sh.lineTo(-3, 11); sh.lineTo(-6, 13); sh.lineTo(-5, 6); sh.lineTo(-8, 4); sh.closePath(); const wm = mesh(new T.ShapeGeometry(sh), D.clone(), 0, 0, 0, w); wm.material.side = T.DoubleSide; wm.rotation.x = -s * Math.PI / 2; wm.scale.z = s; P.wings.push(w); } break; }
      case 'golem': { const st = golden ? M : std(col, .9, 0, { flatShading: true }); const b = add(rough(new T.BoxGeometry(16, 15, 11, 2, 2, 2), .15, 3), st, 0, 18, 0); P.body = b; add(rough(new T.BoxGeometry(9, 8, 8, 2, 2, 2), .15, 4), st, 0, 30, 0); eyes(g, 4.2, 31, 0, 1.2, 4, '#ffd84a'); for (const s of [-1, 1]) { add(rough(new T.BoxGeometry(5, 14, 5, 1, 2, 1), .15, 5), st, 0, 16, s * 10.5); const l = new T.Group(); l.position.set(0, 10, s * 4); g.add(l); mesh(new T.BoxGeometry(5.4, 10, 5.4), st, 0, -5, 0, l); P.legs.push(l); } break; }
      case 'bug': { for (let i = 0; i < 4; i++) add(new T.SphereGeometry(4.6 - i * .4, 12, 10), M, 6 - i * 5, 6, 0).scale.set(1, .7, 1); eyes(g, 10.6, 7.6, 0, .9, 3, '#ff4d4d'); for (let i = 0; i < 6; i++) { const l = new T.Group(); l.position.set(6 - (i >> 1) * 5, 5, (i % 2 ? 1 : -1) * 3); g.add(l); const m = mesh(new T.CylinderGeometry(.5, .4, 8), D, 0, -2, (i % 2 ? 1 : -1) * 2.6, l); m.rotation.x = (i % 2 ? -1 : 1) * .9; P.legs.push(l); } let x = -12, y = 8; for (let i = 0; i < 5; i++) { add(new T.SphereGeometry(2.4 - i * .25, 10, 8), M, x, y, 0); x -= 1.6 - i * .9; y += 3.6; } add(new T.ConeGeometry(1.4, 4, 6), std('#ffe36b', .3), x + 2.6, y + 1, 0).rotation.z = -2.2; break; }
      case 'ghost': { const gm = new T.MeshStandardMaterial({ color: golden ? '#ffd23f' : col, transparent: true, opacity: .75, roughness: .4, emissive: golden ? '#ffd23f' : col, emissiveIntensity: .45, envMap: envTex }); const h = add(new T.SphereGeometry(9, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), gm, 0, 22, 0); P.body = h; const sk = add(new T.CylinderGeometry(9, 11, 14, 20, 3, true), gm, 0, 15, 0); sk.material = gm.clone(); sk.material.side = T.DoubleSide; for (const s of [-1, 1]) add(new T.SphereGeometry(1.6, 8, 6), new T.MeshBasicMaterial({ color: '#10051a' }), 7.6, 24, s * 3).scale.set(.6, 1.6, 1); const s = glowSprite(col, 50, .35); s.position.y = 20; g.add(s); break; }
      case 'dragon': { const b = add(new T.CapsuleGeometry(6, 10, 6, 12), M, 0, 14, 0); b.rotation.z = Math.PI / 2; P.body = b; add(new T.CapsuleGeometry(2.6, 8, 4, 8), M, 10, 20, 0).rotation.z = -.8; add(new T.SphereGeometry(4.4, 14, 10), M, 15, 25, 0).scale.set(1.3, 1, 1); for (const s of [-1, 1]) add(new T.ConeGeometry(.9, 5, 6), std('#f5ecd0', .4), 14, 29.6, s * 2).rotation.z = .4; eyes(g, 18.4, 26, 0, 1.1, 4, '#ff6a2a'); for (const s of [-1, 1]) { const w = new T.Group(); w.position.set(-1, 20, s * 4); g.add(w); const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(-4, 18); sh.lineTo(-8, 10); sh.lineTo(-14, 12); sh.lineTo(-10, 2); sh.closePath(); const wm = mesh(new T.ShapeGeometry(sh), std(A.shade(col, .2), .6).clone(), 0, 0, 0, w); wm.material.side = T.DoubleSide; wm.rotation.x = -s * Math.PI / 2.4; P.wings.push(w); } for (const [x, z] of [[-5, -3.6], [5, -3.6], [-5, 3.6], [5, 3.6]]) { const l = new T.Group(); l.position.set(x, 9, z); g.add(l); mesh(new T.CapsuleGeometry(1.6, 5, 3, 6), D, 0, -4, 0, l); P.legs.push(l); } const t = add(new T.ConeGeometry(2.4, 14, 8), M, -14, 12, 0); t.rotation.z = 1.9; break; }
      case 'mushroom': { add(new T.CylinderGeometry(4.6, 5.6, 12, 14), std('#f0e4ca', .8), 0, 7, 0); const c = add(new T.SphereGeometry(10, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), M, 0, 12, 0); P.body = c; for (let i = 0; i < 6; i++) add(new T.SphereGeometry(1.6, 8, 6), std('#fff6e8', .6), Math.cos(i) * 6.5, 17.5 + (i % 2), Math.sin(i) * 6.5); eyes(g, 4.6, 8, 0, 1.2, 4); break; }
      case 'crab': { const b = add(new T.SphereGeometry(9, 18, 12), M, 0, 9, 0); b.scale.set(1, .55, 1.1); P.body = b; for (const s of [-1, 1]) { add(new T.CylinderGeometry(.6, .6, 6), D, 4, 14, s * 3).rotation.z = 0; add(new T.SphereGeometry(1.4, 8, 6), new T.MeshBasicMaterial({ color: '#ffffff' }), 4, 17.4, s * 3); add(new T.SphereGeometry(.6, 6, 5), new T.MeshBasicMaterial({ color: '#111' }), 5.2, 17.6, s * 3); const cl = add(new T.SphereGeometry(3.6, 12, 10), M, 9, 12, s * 9); cl.scale.set(1.3, .8, .8); for (let i = 0; i < 3; i++) { const l = new T.Group(); l.position.set(-3 + i * 3, 7, s * 7); g.add(l); const m = mesh(new T.CylinderGeometry(.6, .4, 8), D, 0, -2, s * 2, l); m.rotation.x = s * .8; P.legs.push(l); } } break; }
      case 'skeleton': { const bn = golden ? M : std('#e8e0cc', .6); add(new T.SphereGeometry(5, 14, 12), bn, 0, 38, 0); for (const s of [-1, 1]) add(new T.SphereGeometry(1.4, 8, 6), new T.MeshBasicMaterial({ color: '#ff3030', toneMapped: false }), 4.2, 38.6, s * 1.8); add(new T.CylinderGeometry(.9, .9, 16), bn, 0, 26, 0); for (let i = 0; i < 4; i++) add(new T.TorusGeometry(4 - i * .4, .5, 5, 14, Math.PI * 1.4), bn, 0, 31 - i * 3, 0).rotation.set(Math.PI / 2, 0, Math.PI * .8); for (const s of [-1, 1]) { const l = new T.Group(); l.position.set(0, 17, s * 2.6); g.add(l); mesh(new T.CylinderGeometry(.8, .7, 16), bn, 0, -8, 0, l); P.legs.push(l); add(new T.CylinderGeometry(.7, .6, 14), bn, 2, 26, s * 6).rotation.x = s * .3; } const sw = add(new T.BoxGeometry(1, 18, 2), metal(0), 4, 30, 7.5); sw.rotation.z = -.5; P.body = g.children[0]; break; }
      case 'robot': { const mm = golden ? M : std(col, .35, .75); const b = add(new T.BoxGeometry(14, 12, 12), mm, 0, 15, 0); P.body = b; add(new T.BoxGeometry(10, 8, 9), mm, 0, 26, 0); add(new T.BoxGeometry(1, 2.6, 7), new T.MeshBasicMaterial({ color: '#ff3030', toneMapped: false }), 5.1, 26.6, 0); add(new T.CylinderGeometry(.4, .4, 6), mm, 0, 33, 0); add(new T.SphereGeometry(1.2, 8, 6), new T.MeshBasicMaterial({ color: '#ffd23f' }), 0, 36, 0); for (const s of [-1, 1]) { const w = add(new T.CylinderGeometry(3.4, 3.4, 2.4, 16), std('#2a2e36', .6, .5), 0, 4, s * 6.4); w.rotation.x = Math.PI / 2; P.legs.push(w); } const s = glowSprite('#ff3030', 14, .7); s.position.set(5.5, 26.6, 0); g.add(s); break; }
      case 'tree': { add(new T.CylinderGeometry(5, 7, 26, 10), bark(), 0, 13, 0); for (let i = 0; i < 4; i++) add(rough(new T.IcosahedronGeometry(9, 1), .25, i), golden ? M : leaf(col), (i - 1.5) * 6, 30 + (i % 2) * 5, (i % 2) * 4); eyes(g, 5.2, 16, 0, 1.6, 5, '#ffe36b'); P.body = g.children[0]; break; }
      case 'omega': { const b = add(new T.SphereGeometry(10, 24, 16), std('#1a0a28', .3, .4), 0, 20, 0); P.body = b; add(new T.SphereGeometry(5, 16, 12), new T.MeshBasicMaterial({ color: '#ffffff' }), 7, 20, 0).scale.set(.5, 1, 1); add(new T.SphereGeometry(2.6, 12, 10), new T.MeshBasicMaterial({ color: '#ff2a6a', toneMapped: false }), 9.4, 20, 0); for (let i = 0; i < 6; i++) { const t = add(new T.TorusGeometry(10, 1.2, 6, 16, Math.PI * .8), std('#7a3ad8', .4, .2, { emissive: '#3a1070', emissiveIntensity: .5 }), 0, 20, 0); t.rotation.set(i, i * 1.1, 0); } break; }
      default: { const b = add(new T.SphereGeometry(9, 16, 12), M, 0, 9, 0); P.body = b; eyes(g, 7, 11, 0, 1.4, 5); }
    }
    if (golden) { const s = glowSprite('#ffd23f', 60, .5); s.position.y = 14; g.add(s); }
    g.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = true; });
    g.userData.P = P; return g;
  }

  /* ---------- 상자 ---------- */
  function chest3D() {
    const g = new T.Group(), wood = std('#8a5228', .75), gold = metal(7);
    mesh(new T.BoxGeometry(16, 9, 11), wood, 0, 4.5, 0, g);
    for (const x of [-7, 7]) mesh(new T.BoxGeometry(1.4, 9.4, 11.4), gold, x, 4.5, 0, g);
    const lid = new T.Group(); lid.position.set(0, 9, -5.5); g.add(lid);
    const l = mesh(new T.CylinderGeometry(5.5, 5.5, 16, 14, 1, false, 0, Math.PI), wood, 0, 0, 5.5, lid); l.rotation.z = Math.PI / 2; l.rotation.y = Math.PI / 2;
    mesh(new T.BoxGeometry(3, 3.4, 1.2), gold, 0, 1, 11.2, lid);
    const s = glowSprite('#ffd23f', 46, .6); s.position.y = 10; g.add(s);
    g.userData.lid = lid; g.userData.glow = s; return g;
  }

  /* ---------- 매 프레임 ---------- */
  function ent(key, make) { let e = ents.get(key); if (!e) { e = { g: make(), seen: 0 }; entG.add(e.g); ents.set(key, e); } e.seen = frameNo; return e; }
  let frameNo = 0;
  const lerpAng = (a, b, t) => { let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * t; };
  function animChar(e, s, tm, dt) {
    const g = e.g, P = g.userData.P; g.position.set(s.x, 0, s.y);
    const want = s.face != null ? s.face : (s.dir || 1) * .75; g.rotation.y = lerpAng(g.rotation.y, want, Math.min(1, dt * 10));
    const w = s.moving ? Math.sin(tm * 11) : 0;
    P.legL.rotation.x = w * .7; P.legR.rotation.x = -w * .7; P.armL.rotation.x = -w * .5;
    const body = g.children[0]; body.position.y = s.moving ? Math.abs(Math.cos(tm * 11)) * 1.2 : Math.sin(tm * 2) * .25; body.position.z = (s.lunge || 0) * 4;
    const ranged = ['bow', 'crossbow', 'gun', 'staff', 'tome'].includes(P.wcat);
    if (s.swing > 0) P.armR.rotation.x = ranged ? -1.5 : -2.6 + (1 - s.swing) * 3.2; else P.armR.rotation.x = s.moving ? w * .5 : -.25;
    P.armR.rotation.z = s.swing > 0 && !ranged ? -.3 : 0;
    if (P.cape) P.cape.rotation.x = .12 + (s.moving ? .25 + Math.sin(tm * 8) * .08 : Math.sin(tm * 1.5) * .04);
    if (P.weapon && P.weapon.userData.glow) P.weapon.userData.glow.material.opacity = .4 + Math.sin(tm * 5) * .2;
    g.traverse(o => { if (o.isMesh && o.material.emissive && o.userData.hitMat == null) { } });
    if (s.hit) g.position.x += (Math.random() - .5) * 2;
  }
  // 느린 폰: 프레임이 오래 걸리면 화질을 낮춤 (해상도 → 그림자 부드러움)
  let slowT = 0, qual = 2;
  function adapt(dt) { if (dt > .045) slowT += dt; else slowT = Math.max(0, slowT - dt * .5); if (slowT > 2.5 && qual > 0) { slowT = 0; qual--; if (qual === 1) { renderer.setPixelRatio(1); const c = renderer.domElement; renderer.setSize(c.clientWidth, c.clientHeight, false); } else { renderer.shadowMap.type = T.PCFShadowMap; sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } } }
  R3.render = function (tm, dt, st) {
    if (!R3.ok) return; frameNo++; adapt(dt); R3._dt = dt;
    // 사람들
    const hk = 'hero:' + JSON.stringify(st.hero.look);
    for (const [k, e] of ents) if (k.startsWith('hero:') && k !== hk) { entG.remove(e.g); ents.delete(k); }
    animBill(ent(hk, () => bill3D(st.hero.look)), st.hero, tm, dt);
    st.others.forEach(p => { const k = 'p:' + p.sid + JSON.stringify(p.look || {}); animBill(ent(k, () => bill3D(p.look || { g: 'm' })), p, tm, dt); });
    // 몬스터
    st.mons.forEach(m => {
      if (!m.alive) return; if (!m._id) m._id = Math.random().toString(36).slice(2);
      const e = ent('m:' + m._id, () => mon3D(m.type[1], m.type[2], m.golden)), g = e.g, P = g.userData.P, sc = (m.golden ? 1.15 : 1) * 1.05;
      g.position.set(m.x + (m.hitT ? (Math.random() - .5) * 3 : 0), m.type[1] === 'bat' ? Math.sin(tm * 3 + m.x) * 2 : 0, m.y); g.scale.setScalar(sc);
      const want = m.face != null ? m.face : (m.dir || 1) > 0 ? -.35 : Math.PI + .35; g.rotation.y = lerpAng(g.rotation.y, want, Math.min(1, dt * 8));
      const mv = m.moving, ph = tm * 10 + m.x;
      P.legs.forEach((l, i) => { if (l.isGroup) l.rotation.z = mv ? Math.sin(ph + i * Math.PI) * .6 : 0; else l.rotation.y = mv ? ph : 0; });
      P.wings.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * (Math.PI / 2.4) + Math.sin(tm * 14 + m.x) * .7 * (i ? 1 : -1); });
      if (P.body) { const sq = m.type[1] === 'slime' ? Math.sin(tm * 5 + m.x) * .08 : Math.sin(tm * 3 + m.x) * .02; P.body.scale.y = (m.type[1] === 'slime' ? .8 : P.body.scale.y) + (m.type[1] === 'slime' ? sq : 0); }
      g.traverse(o => { if (o.isMesh && o.material && o.material.emissive && !o.material.isMeshBasicMaterial) { if (m.hitT) { if (!o.userData.hm) { o.userData.hm = o.material; o.material = o.material.clone(); o.material.emissive.set('#ffffff'); o.material.emissiveIntensity = .9; } } else if (o.userData.hm) { o.material = o.userData.hm; o.userData.hm = null; } } });
    });
    // 상자
    if (st.chest) { const e = ent('chest', chest3D); e.g.position.set(st.chest.x, st.chest.open ? 0 : Math.abs(Math.sin(tm * 3)) * 2, st.chest.y); e.g.userData.lid.rotation.x = st.chest.open ? -1.8 : 0; e.g.userData.glow.material.opacity = st.chest.open ? .9 : .4 + Math.sin(tm * 4) * .2; }
    // 안 보이는 것 치우기
    for (const [k, e] of ents) if (e.seen !== frameNo) { entG.remove(e.g); ents.delete(k); }
    // 채집 지점
    st.nodes.forEach(n => { if (!n._g) return; const P = n._g.userData.parts; P.forEach(p => { p.visible = n.ready; }); n._g.scale.y = n.ready ? 1 : .85; });
    // 장식 움직임 (횃불 불꽃, 톱니)
    decoG.children.forEach(d => { if (d.userData.flame) { const s = 1 + Math.sin(tm * 14 + d.position.x) * .15; d.userData.flame.scale.set(s, 1 + Math.sin(tm * 11 + d.position.x) * .25, s); } if (d.userData.gear) d.userData.gear.rotation.y = tm * (d.position.x % 2 ? 1 : -1); });
    waterMs.forEach((w, i) => { w.material.emissiveIntensity = (R3.biome === 'volcano' ? .8 : R3.biome === 'abyss' ? .5 : 0) + Math.sin(tm * 2 + i) * .12; if (w.material.bumpMap) { w.material.bumpMap.offset.set(tm * .02, tm * .015); } });
    // 점 조명: 영웅 + 가까운 횃불/용암/수정 + S급 오라
    const L = [{ x: st.hero.x, y: 30, z: st.hero.y + 6, col: st.hero.look.maxg >= 8 ? `hsl(${Math.floor(tm * 120) % 360},100%,70%)` : st.hero.look.maxg >= 7 ? '#ffd23f' : st.hero.look.maxg >= 6 ? '#ff5a7a' : '#ffe2b0', it: R3.dark ? 2.2 : (st.hero.look.maxg >= 6 ? .9 : 0), d: R3.dark ? 190 : 80 }];
    lightSrc.slice().sort((a, b) => Math.hypot(a.x - st.hero.x, a.z - st.hero.y) - Math.hypot(b.x - st.hero.x, b.z - st.hero.y)).slice(0, pLights.length - 1).forEach(s => L.push(s));
    pLights.forEach((l, i) => { const s = L[i]; if (!s) { l.intensity = 0; return; } l.position.set(s.x, s.y, s.z); l.color.set(s.col); l.distance = s.d; l.intensity = s.it * (s.flick ? .85 + Math.sin(tm * 17 + s.x) * .15 : 1); });
    // 빛 알갱이
    if (amb) { const p = amb.geometry.attributes.position, sp = ambCfg[2]; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (sp === -1) { y -= dt * 22; x += dt * 6; } else if (sp === 2) y += dt * 12; else if (sp === 0) x += dt * 30; else { x += Math.sin(tm + i) * dt * 6; y += Math.cos(tm * .7 + i) * dt * 4; } if (y < 0) y = 70; if (y > 72) y = 0; if (x > W) x = 0; p.setXYZ(i, x, y, z); } p.needsUpdate = true; amb.material.opacity = ambCfg[2] === 1 ? .55 + Math.sin(tm * 2) * .3 : .85; }
    // 흔들림
    R3.follow(st.hero.x, st.hero.y, R3._snap); R3._snap = false;
    if (st.shake) { camera.position.x += (Math.random() - .5) * st.shake * .5; camera.position.y += (Math.random() - .5) * st.shake * .5; }
    renderer.render(scene, camera);
  };
  // 논리 좌표(땅 x, y, 높이 h) → 화면 논리 좌표(0~360, 0~480)
  R3.toScreen = function (x, y, h = 0) { tmpV.set(x, h, y).project(camera); return [(tmpV.x + 1) / 2 * W, (1 - tmpV.y) / 2 * H]; };
  // 화면 논리 좌표 → 땅 위 논리 좌표
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
  R3.pick = function (sx, sy) { ray.setFromCamera({ x: sx / W * 2 - 1, y: 1 - sy / H * 2 }, camera); return ray.ray.intersectPlane(plane, hit) ? [hit.x, hit.z] : null; };
})(window.A);
