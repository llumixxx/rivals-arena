(() => {
'use strict';
const $ = s => document.querySelector(s);
const V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const rand = Math.random;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* =================== 무기 데이터 (150종) =================== */
const ARCH = {
  ar:  { slot: 'main', kind: '돌격소총', dmg: 20, rate: .11, spread: .022, range: 220, pref: 18 },
  smg: { slot: 'main', kind: '기관단총', dmg: 13, rate: .065, spread: .04, range: 120, pref: 10 },
  sg:  { slot: 'main', kind: '산탄총', dmg: 11, pellets: 8, rate: .85, spread: .11, range: 45, pref: 5 },
  sn:  { slot: 'main', kind: '저격총', dmg: 95, rate: 1.3, spread: .07, aimSpread: .0006, range: 400, zoom: true, pref: 32 },
  lmg: { slot: 'main', kind: '기관총', dmg: 15, rate: .08, spread: .05, range: 180, pref: 16 },
  rk:  { slot: 'main', kind: '발사기', dmg: 85, rate: 1.4, proj: 'rocket', speed: 38, grav: 0, splash: 5, range: 200, pref: 18 },
  bow: { slot: 'main', kind: '활', dmg: 70, rate: .9, proj: 'arrow', speed: 62, grav: 9, range: 300, pref: 22 },
  en:  { slot: 'main', kind: '에너지', dmg: 9, rate: .05, spread: .02, range: 90, pref: 12 },
  pi:  { slot: 'sub1', kind: '권총', dmg: 22, rate: .22, spread: .025, range: 150, pref: 12 },
  me:  { slot: 'sub2', kind: '근접', dmg: 40, rate: .5, range: 3, melee: true, pref: 2 },
  gs:  { slot: 'sub3', kind: '대검', dmg: 75, rate: 1.0, range: 3.6, melee: true, pref: 2 },
  th:  { slot: 'sub3', kind: '투척', throwable: true, rate: .6, range: 30, pref: 15 }
};
const LIST = {
  ar: ['돌격소총', 'M4 카빈', 'AK 소총', '버스트 소총', '전투소총', '불펍 소총', '스카 소총', '갈릴 소총', '은빛 소총', '정찰 소총', '마크스맨 소총', '레이저 소총', '플라즈마 소총', '해적 소총', '황금 소총'],
  smg: ['기관단총', '우지 SMG', '벡터', 'P90', '미니 SMG', '톰슨', '스콜피온', '사이버 SMG', '벌떼 SMG', '번개 SMG', '꿀벌 SMG', '펑크 SMG'],
  sg: ['산탄총', '펌프 샷건', '더블배럴', '자동 샷건', '소드오프', '드럼 샷건', '용의 숨결', '바다 샷건', '천둥 샷건', '캐논 샷건', '스파클 샷건', '빗자루 샷건'],
  sn: ['저격소총', '저격총', '볼트 저격총', '대물 저격총', '사냥용 소총', '레일건', '은신 저격총', '독수리 저격총', '얼음 저격총', '별빛 저격총', '장거리 저격총'],
  lmg: ['경기관총', '미니건', '개틀링', '탄띠 기관총', '분대지원화기', '회전포', '폭풍 기관총', '거인 기관총', '황금 미니건'],
  rk: ['RPG', '로켓 런처', '유탄 발사기', '바주카', '불꽃놀이 런처', '수박 대포', '호박 런처', '미사일 포드', '버블 대포'],
  bow: ['활', '석궁', '연사 석궁', '엘프 활', '불화살 활', '얼음 활', '컴파운드 보우'],
  en: ['레이저건', '광선총', '플라즈마 캐논', '전기총', '물총', '페인트건', '화염방사기', '냉동건'],
  pi: ['권총', '리볼버', '핸드캐논', '데저트 이글', '기관권총', '쌍권총', '플레어건', '레이저 권총', '샷건 권총', '데린저', '매그넘', '장난감 권총', '물권총', '우주 권총', '카우보이 리볼버', '소음 권총', '테이저건', '다트건', '네일건', '새총'],
  me: ['주먹', '칼', '단검', '도끼', '카타나', '망치', '야구방망이', '삽', '낫', '창', '전기톱', '광선검', '프라이팬', '쇠지렛대', '삼지창', '너클', '곡괭이', '막대사탕', '뿅망치', '우산', '기타', '생선', '바게트', '쇠사슬'],
  gs: ['대검', '불꽃 대검', '얼음 대검', '번개 대검', '거인의 대검', '황금 대검'],
  th: ['수류탄', '연막탄', '섬광탄', '화염병', '점착폭탄', '얼음 수류탄', '회복 포션', '표창', '지뢰', '다이너마이트', '눈덩이', '부메랑', '투척 도끼', '충격파 수류탄', '블랙홀 폭탄', '물풍선', '벌집', '클러스터 폭탄', '독가스탄', '순간이동 진주', '방패 발생기', '점프 패드', '바나나 껍질', '파이']
};
const OVR = {
  '버스트 소총': { dmg: 24, rate: .16 }, '마크스맨 소총': { dmg: 34, rate: .3, spread: .012 }, '플라즈마 소총': { fx: 'burn' },
  '미니건': { dmg: 11, rate: .04, spread: .06 }, '개틀링': { dmg: 12, rate: .045 }, '황금 미니건': { dmg: 13, rate: .04 },
  '더블배럴': { pellets: 12, rate: 1.1 }, '자동 샷건': { rate: .35, dmg: 8 }, '용의 숨결': { fx: 'burn' }, '소드오프': { pellets: 10, spread: .15, range: 25 },
  '레일건': { dmg: 120, rate: 1.8 }, '얼음 저격총': { fx: 'slow' }, '대물 저격총': { dmg: 130, rate: 1.9 },
  '유탄 발사기': { grav: 18, speed: 30 }, '불꽃놀이 런처': { splash: 6 }, '수박 대포': { grav: 14, speed: 30, splash: 4, dmg: 70 }, '미사일 포드': { rate: .7, dmg: 45, splash: 3.5 }, '버블 대포': { dmg: 55, fx: 'slow' },
  '연사 석궁': { rate: .45, dmg: 40 }, '불화살 활': { fx: 'burn' }, '얼음 활': { fx: 'slow' },
  '화염방사기': { dmg: 6, rate: .05, spread: .1, range: 16, fx: 'burn' }, '냉동건': { dmg: 6, rate: .06, range: 30, fx: 'slow' }, '물총': { dmg: 5, rate: .04, range: 30 }, '플라즈마 캐논': { dmg: 30, rate: .4 }, '전기총': { fx: 'slow' },
  '리볼버': { dmg: 38, rate: .45 }, '핸드캐논': { dmg: 50, rate: .6 }, '데저트 이글': { dmg: 45, rate: .5 }, '매그넘': { dmg: 48, rate: .55 }, '카우보이 리볼버': { dmg: 36, rate: .35 },
  '기관권총': { dmg: 11, rate: .07, spread: .04 }, '쌍권총': { dmg: 16, rate: .11 }, '플레어건': { proj: 'flare', speed: 45, grav: 6, dmg: 30, fx: 'burn', rate: .8 },
  '샷건 권총': { pellets: 5, dmg: 9, spread: .09, range: 30, rate: .5 }, '테이저건': { fx: 'slow', dmg: 15, range: 25 }, '새총': { proj: 'arrow', speed: 45, grav: 12, dmg: 35, rate: .5 },
  '주먹': { dmg: 25, rate: .35, range: 2.8 }, '너클': { dmg: 28, rate: .3, range: 2.6 }, '전기톱': { dmg: 12, rate: .1, range: 2.8 }, '불꽃 대검': { fx: 'burn' }, '얼음 대검': { fx: 'slow' }, '번개 대검': { rate: .8, dmg: 68 }, '거인의 대검': { dmg: 95, rate: 1.25, range: 4.2 }, '황금 대검': { dmg: 85, rate: .95 },
  'RPG': { dmg: 110, rate: 1.6, speed: 46, splash: 6, breaker: 1 }, '저격소총': { dmg: 100, rate: 1.25 },
  '창': { range: 4.2 }, '삼지창': { range: 4.2, dmg: 45 }, '카타나': { dmg: 50, rate: .45 }, '광선검': { dmg: 55, rate: .45 }, '단검': { dmg: 30, rate: .25 }, '망치': { dmg: 65, rate: .9 }, '쇠사슬': { range: 4, dmg: 35 }
};
const TH = {
  '수류탄': 'frag', '연막탄': 'smoke', '섬광탄': 'flash', '화염병': 'fire', '점착폭탄': 'sticky', '얼음 수류탄': 'ice', '회복 포션': 'heal', '표창': 'blade', '지뢰': 'mine', '다이너마이트': 'bigfrag', '눈덩이': 'snow', '부메랑': 'blade', '투척 도끼': 'blade', '충격파 수류탄': 'shock', '블랙홀 폭탄': 'hole', '물풍선': 'snow', '벌집': 'fire', '클러스터 폭탄': 'cluster', '독가스탄': 'fire', '순간이동 진주': 'tele', '방패 발생기': 'shield', '점프 패드': 'jump', '바나나 껍질': 'ice', '파이': 'flash'
};
const TH_DESC = { frag: '터지는 폭탄', bigfrag: '아주 큰 폭발', sticky: '닿으면 바로 펑', cluster: '작은 폭탄 여러 개', smoke: '연기로 시야 가리기', flash: '적 눈부시게', fire: '바닥 불길', ice: '적 느려짐', snow: '맞으면 느려짐', heal: '체력 +50', blade: '날려서 맞추기', mine: '밟으면 펑', shock: '밀어내기', hole: '빨아들이고 펑', tele: '떨어진 곳으로 순간이동', shield: '5초 방어막', jump: '높이 점프 패드' };
const STARTERS = ['돌격소총', 'RPG', '저격소총', '활', '권총', '주먹', '대검', '수류탄'];
const TIERN = ['기본', '희귀', '영웅', '전설'], PRICE = [0, 30, 60, 100];
const WEAPONS = [], WMAP = {};
for (const [a, names] of Object.entries(LIST)) {
  names.forEach((n, i) => {
    const A = ARCH[a], h = hash(n), k = .9 + (h % 30) / 100;
    const w = Object.assign({}, A, { id: n, name: n, arch: a });
    if (!A.throwable) { w.dmg = Math.round(A.dmg * k); w.rate = +(A.rate * (.88 + ((h >> 7) % 25) / 100)).toFixed(3); }
    Object.assign(w, OVR[n] || {});
    if (A.throwable) w.fx = TH[n];
    const f = i / names.length;
    w.tier = STARTERS.includes(n) ? 0 : (f < .4 ? 1 : f < .75 ? 2 : 3);
    w.price = STARTERS.includes(n) ? 0 : PRICE[Math.max(1, w.tier)];
    WEAPONS.push(w); WMAP[n] = w;
  });
}
const SLOTS = ['main', 'sub1', 'sub2', 'sub3'], SLOTN = { main: '메인무기', sub1: '보조무기 1', sub2: '보조무기 2', sub3: '보조무기 3' };

/* =================== 래핑 =================== */
const WRAPS = ['기본', '하와이', '검메탈', '무지개', '거품', '화이트', '블랙', '녹슴', '얼룩', '털', '체인', '유리', '실', '금', '은', '배추무늬', '종이', '붕대', '책', '경험치'];
const CASE_POOL = WRAPS.filter(w => w !== '기본' && w !== '경험치');
const RARE = ['금', '은', '무지개', '유리', '검메탈', '하와이'];
const wrapCache = {};
function wrapCanvas(name) {
  if (wrapCache[name]) return wrapCache[name];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), R = rng(hash(name) + 7);
  const fill = col => { x.fillStyle = col; x.fillRect(0, 0, 128, 128); };
  const grad = (cols, ang) => { const g = ang ? x.createLinearGradient(0, 0, 128, 128) : x.createLinearGradient(0, 0, 0, 128); cols.forEach((cl, i) => g.addColorStop(i / (cols.length - 1), cl)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); };
  const circ = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
  switch (name) {
    case '하와이': fill('#ff8a3d'); for (let i = 0; i < 9; i++) { const cx = R() * 128, cy = R() * 128; x.fillStyle = '#2f9e44'; x.beginPath(); x.ellipse(cx + 10, cy + 6, 14, 5, R() * 3, 0, TAU); x.fill(); } for (let i = 0; i < 12; i++) { const cx = R() * 128, cy = R() * 128, col = ['#ff3d7f', '#fff3a1', '#ffffff', '#2ec4b6'][i % 4]; for (let p = 0; p < 5; p++) circ(cx + Math.cos(p * TAU / 5) * 7, cy + Math.sin(p * TAU / 5) * 7, 6, col); circ(cx, cy, 4, '#ffd000'); } break;
    case '검메탈': grad(['#16181d', '#5a606d', '#1b1d22', '#6b7280', '#16181d'], 1); x.globalAlpha = .12; for (let i = 0; i < 128; i += 3) { x.fillStyle = i % 2 ? '#fff' : '#000'; x.fillRect(0, i, 128, 1); } break;
    case '무지개': ['#ff4d4d', '#ff9f1c', '#ffe14d', '#3ddc84', '#2fa8ff', '#5b5bff', '#b44dff'].forEach((col, i) => { x.fillStyle = col; x.fillRect(0, i * 128 / 7, 128, 128 / 7 + 1); }); break;
    case '거품': fill('#8fdfff'); for (let i = 0; i < 22; i++) { const cx = R() * 128, cy = R() * 128, r = 4 + R() * 12; x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); circ(cx - r * .35, cy - r * .35, r * .2, '#fff'); } break;
    case '화이트': fill('#f4f6f8'); break;
    case '블랙': fill('#141519'); break;
    case '녹슴': fill('#8a4b22'); for (let i = 0; i < 160; i++) { x.globalAlpha = .5; circ(R() * 128, R() * 128, 2 + R() * 9, ['#b8642a', '#5e3216', '#c98a4a', '#6d3a1a'][i % 4]); } break;
    case '얼룩': fill('#ffffff'); for (let i = 0; i < 7; i++) { const cx = R() * 128, cy = R() * 128; for (let j = 0; j < 5; j++) circ(cx + (R() - .5) * 22, cy + (R() - .5) * 18, 6 + R() * 9, '#1a1a1a'); } break;
    case '털': fill('#a8743f'); x.lineWidth = 2; for (let i = 0; i < 700; i++) { const px = R() * 128, py = R() * 128, a = 1.2 + R() * .6; x.strokeStyle = R() < .5 ? '#c9925a' : '#7a5028'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 7, py + Math.sin(a) * 7); x.stroke(); } break;
    case '체인': fill('#4b5058'); x.strokeStyle = '#d3d8df'; x.lineWidth = 5; for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) { x.beginPath(); const ox = q * 32 + (r % 2) * 16, oy = r * 32; x.ellipse(ox + 16, oy + 16, 14, 8, r % 2 ? 0 : Math.PI / 2, 0, TAU); x.stroke(); } break;
    case '유리': fill('#bfe9ff'); x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = -1; i < 4; i++) { x.beginPath(); x.moveTo(i * 40, 0); x.lineTo(i * 40 + 14, 0); x.lineTo(i * 40 + 64, 128); x.lineTo(i * 40 + 50, 128); x.fill(); } break;
    case '실': fill('#e85d75'); for (let i = 0; i < 128; i += 6) { x.fillStyle = i % 12 ? '#f48da0' : '#c9435c'; x.fillRect(i, 0, 3, 128); x.fillStyle = i % 12 ? 'rgba(255,255,255,.25)' : 'rgba(120,20,40,.3)'; x.fillRect(0, i, 128, 3); } break;
    case '금': grad(['#8f6508', '#ffe27a', '#c8961e', '#fff3b0', '#a87b12'], 1); break;
    case '은': grad(['#80868e', '#f1f4f7', '#9aa1a9', '#ffffff', '#8d949c'], 1); break;
    case '배추무늬': fill('#c6ea9f'); for (let i = 0; i < 6; i++) circ(R() * 128, R() * 128, 14 + R() * 16, 'rgba(90,160,60,.45)'); x.strokeStyle = '#f5ffe8'; for (let i = 0; i < 4; i++) { const bx = 16 + i * 32; x.lineWidth = 5; x.beginPath(); x.moveTo(bx, 128); x.quadraticCurveTo(bx + 8, 60, bx - 4, 0); x.stroke(); x.lineWidth = 2; for (let j = 0; j < 6; j++) { x.beginPath(); x.moveTo(bx + 3, 120 - j * 20); x.lineTo(bx + 16, 108 - j * 20); x.moveTo(bx + 1, 120 - j * 20); x.lineTo(bx - 12, 110 - j * 20); x.stroke(); } } break;
    case '종이': fill('#f6f0dc'); x.fillStyle = '#9cc3ff'; for (let i = 12; i < 128; i += 12) x.fillRect(0, i, 128, 2); x.fillStyle = '#ff7b7b'; x.fillRect(22, 0, 2, 128); break;
    case '붕대': fill('#e7dcc4'); for (let i = -128; i < 256; i += 22) { x.fillStyle = '#f7f1e3'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 16, 0); x.lineTo(i + 144, 128); x.lineTo(i + 128, 128); x.fill(); } x.strokeStyle = 'rgba(150,130,100,.35)'; for (let i = 0; i < 128; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); } break;
    case '책': { const cols = ['#7a3f1d', '#1d5c7a', '#2f7a1d', '#7a1d4c', '#b8862b', '#3d2f7a']; let px = 0; while (px < 128) { const w = 12 + R() * 14; x.fillStyle = cols[(R() * cols.length) | 0]; x.fillRect(px, 0, w - 2, 128); x.fillStyle = '#e8c66a'; x.fillRect(px + 2, 20, w - 6, 4); x.fillRect(px + 2, 100, w - 6, 4); x.fillStyle = '#f5ecd0'; x.fillRect(px + 3, 40, w - 8, 30); px += w; } break; }
    case '경험치': grad(['#11b866', '#b6ff3d'], 1); x.fillStyle = 'rgba(255,255,255,.9)'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) x.fillText('XP', 32 + q * 64 + (r % 2) * 16, 34 + r * 42); x.fillStyle = '#fff36b'; for (let i = 0; i < 10; i++) x.fillText('★', R() * 128, R() * 128); break;
    default: fill('#525866'); x.fillStyle = '#3d424d'; for (let i = 0; i < 128; i += 16) x.fillRect(0, i, 128, 6);
  }
  x.globalAlpha = 1;
  wrapCache[name] = c; return c;
}
const wrapURL = {};
function wrapImg(n) { return wrapURL[n] || (wrapURL[n] = wrapCanvas(n).toDataURL()); }
const matCache = {};
function wrapMat(name) {
  if (matCache[name]) return matCache[name];
  const tex = new THREE.CanvasTexture(wrapCanvas(name));
  const shiny = { '금': 90, '은': 90, '검메탈': 70, '체인': 60, '유리': 100 }[name] || 20;
  const m = new THREE.MeshPhongMaterial({ map: tex, shininess: shiny, specular: shiny > 50 ? 0x999999 : 0x222222 });
  if (name === '유리') { m.transparent = true; m.opacity = .5; }
  if (name === '경험치') { m.emissive = new THREE.Color(0x1a6b2a); }
  return matCache[name] = m;
}

/* =================== 저장 =================== */
const SAVE_KEY = 'rivals-arena-save-v1';
let save;
function freshSave() { return { name: '하랑', stars: 60, owned: STARTERS.slice(), equip: { main: '돌격소총', sub1: '권총', sub2: '주먹', sub3: '대검' }, v2: 1, wraps: [], wwrap: {}, wkills: {}, xp: {}, wins: 0, losses: 0, kills: 0 }; }
try { save = Object.assign(freshSave(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { save = freshSave(); }
STARTERS.forEach(n => { if (!save.owned.includes(n)) save.owned.push(n); });
if (!save.v2) { save.v2 = 1; save.equip.sub3 = '대검'; }
SLOTS.forEach(s => { if (!WMAP[save.equip[s]] || WMAP[save.equip[s]].slot !== s) save.equip[s] = freshSave().equip[s]; });
if (!save.look) save.look = { g: 'm', skin: 0, hair: 0, hs: 0, pants: 0, hat: 0, eyes: 0 };
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } $('#starCount').textContent = save.stars; }
function hasWrap(w, wn) { return wn === '기본' || (wn === '경험치' ? !!save.xp[w] : save.wraps.includes(wn)); }

let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }

/* =================== 소리 =================== */
let AC = null, noiseBuf = null;
function audioInit() {
  try {
    if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); noiseBuf = AC.createBuffer(1, AC.sampleRate * .6, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1; }
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { AC = null; }
}
function sfx(type, vol = 1) {
  if (!AC || AC.state !== 'running' || vol < .03) return;
  try {
    const t = AC.currentTime, g = AC.createGain(); g.connect(AC.destination);
    if (type === 'shot' || type === 'boom' || type === 'swing') {
      const s = AC.createBufferSource(); s.buffer = noiseBuf; const f = AC.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = type === 'boom' ? 500 : type === 'swing' ? 2500 : 1800;
      const dur = type === 'boom' ? .55 : type === 'swing' ? .12 : .1;
      g.gain.setValueAtTime(.25 * vol * (type === 'boom' ? 1.6 : 1), t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      s.connect(f); f.connect(g); s.start(t); s.stop(t + dur);
    } else {
      const o = AC.createOscillator(); o.type = 'square';
      const fr = { hit: 900, head: 1300, kill: 660, star: 880, click: 500 }[type] || 600;
      o.frequency.setValueAtTime(fr, t); if (type === 'kill' || type === 'star') o.frequency.setValueAtTime(fr * 1.5, t + .08);
      g.gain.setValueAtTime(.06 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .16);
      o.connect(g); o.start(t); o.stop(t + .17);
    }
  } catch (e) { }
}

/* =================== 3D 기본 =================== */
const canvas = $('#c');
const MOBILE = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOBILE, powerPreference: 'high-performance' });
// 해상도 자동 조절: 느리면 내리고 빠르면 올림 (렉 줄이기)
const PR_MAX = Math.min(window.devicePixelRatio || 1, MOBILE ? 1 : 1.25), PR_MIN = .55;
let prNow = PR_MAX, fpsAvg = 60, prT = 0;
renderer.setPixelRatio(prNow);
function adaptRes(dt) {
  fpsAvg += (1 / Math.max(dt, 1e-3) - fpsAvg) * .05; prT += dt;
  if (prT < 1.5) return;
  if (fpsAvg < 42 && prNow > PR_MIN) { prNow = Math.max(PR_MIN, prNow - .1); renderer.setPixelRatio(prNow); resize(); prT = 0; }
  else if (fpsAvg > 57 && prNow < PR_MAX) { prNow = Math.min(PR_MAX, prNow + .05); renderer.setPixelRatio(prNow); resize(); prT = 0; }
  else prT = 1;
}
renderer.autoClear = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 1, .05, 400);
camera.rotation.order = 'YXZ';
const vmScene = new THREE.Scene();
const vmCam = new THREE.PerspectiveCamera(60, 1, .01, 10);
vmScene.add(new THREE.HemisphereLight(0xffffff, 0x445566, .9));
const vmSun = new THREE.DirectionalLight(0xffffff, .8); vmSun.position.set(1, 2, 1.5); vmScene.add(vmSun);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 12); CYL.rotateX(Math.PI / 2);
const SPH = new THREE.SphereGeometry(1, 12, 10);
const darkMat = new THREE.MeshPhongMaterial({ color: 0x23262d, shininess: 30 });
const glowMat = new THREE.MeshBasicMaterial({ color: 0x66f0ff });
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); vmCam.aspect = w / h; vmCam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

/* ---------- 무기 모델 ---------- */
function buildWeapon(w, wrap) {
  const g = new THREE.Group(), M = wrapMat(wrap || '기본');
  const box = (sx, sy, sz, x, y, z, m = M) => { const me = new THREE.Mesh(BOX, m); me.scale.set(sx, sy, sz); me.position.set(x, y, z); g.add(me); return me; };
  const cyl = (r, len, x, y, z, m = darkMat) => { const me = new THREE.Mesh(CYL, m); me.scale.set(r, r, len); me.position.set(x, y, z); g.add(me); return me; };
  const sph = (r, x, y, z, m = M) => { const me = new THREE.Mesh(SPH, m); me.scale.setScalar(r); me.position.set(x, y, z); g.add(me); return me; };
  const n = w.name;
  switch (w.arch) {
    case 'ar': box(.1, .13, .55, 0, 0, 0); cyl(.022, .34, 0, .02, -.43); box(.06, .18, .1, 0, -.13, -.06, darkMat); box(.06, .14, .07, 0, -.12, .15, darkMat); box(.08, .11, .22, 0, -.02, .36); box(.03, .04, .12, 0, .09, 0, darkMat); break;
    case 'smg': box(.1, .13, .4, 0, 0, 0); cyl(.024, .16, 0, .02, -.27); box(.05, .26, .07, 0, -.18, -.05, darkMat); box(.06, .14, .07, 0, -.12, .12, darkMat); box(.03, .04, .09, 0, .09, 0, darkMat); break;
    case 'sg': box(.12, .14, .5, 0, 0, .05); cyl(.04, .5, 0, .03, -.4); cyl(.035, .3, 0, -.06, -.3, M); box(.07, .15, .08, 0, -.12, .18, darkMat); box(.09, .12, .22, 0, -.03, .38); break;
    case 'sn': box(.09, .12, .7, 0, 0, 0); cyl(.018, .55, 0, .02, -.6); cyl(.045, .3, 0, .13, -.02); box(.06, .14, .07, 0, -.12, .18, darkMat); box(.08, .13, .25, 0, -.02, .45); break;
    case 'lmg': box(.15, .17, .65, 0, 0, 0); cyl(.03, .42, 0, .02, -.52); { const d = new THREE.Mesh(CYL, darkMat); d.scale.set(.13, .13, .08); d.rotation.y = Math.PI / 2; d.position.set(0, -.15, -.05); g.add(d); } box(.07, .15, .08, 0, -.13, .2, darkMat); if (/미니건|개틀링|회전포/.test(n)) for (let i = 0; i < 6; i++) cyl(.016, .5, Math.cos(i) * .05, .02 + Math.sin(i) * .05, -.55); break;
    case 'rk': cyl(.09, 1.0, 0, .02, -.1, M); cyl(.11, .12, 0, .02, -.62, darkMat); box(.06, .16, .08, 0, -.14, .05, darkMat); box(.04, .08, .1, 0, .14, -.1, darkMat); break;
    case 'bow': { const t = new THREE.Mesh(new THREE.TorusGeometry(.34, .025, 6, 18, Math.PI), M); t.rotation.z = Math.PI / 2; t.position.z = -.05; g.add(t); box(.006, .68, .006, -.0, 0, .02, glowMat).material = new THREE.MeshBasicMaterial({ color: 0xffffff }); box(.02, .02, .6, 0, 0, -.2, darkMat); if (/석궁/.test(n)) box(.07, .08, .5, 0, -.04, .05); break; }
    case 'en': box(.12, .13, .42, 0, 0, 0); sph(.08, 0, .02, -.25); box(.13, .03, .06, 0, .03, -.05, glowMat); box(.13, .03, .06, 0, .03, .08, glowMat); box(.06, .15, .07, 0, -.12, .12, darkMat); if (n === '화염방사기') cyl(.06, .3, 0, -.12, -.05, M); break;
    case 'pi': box(.07, .1, .26, 0, 0, 0); box(.06, .17, .08, 0, -.11, .08, darkMat); cyl(.018, .06, 0, .02, -.15); if (n === '쌍권총') { box(.07, .1, .26, -.35, 0, 0); box(.06, .17, .08, -.35, -.11, .08, darkMat); } if (n === '새총') { g.clear(); box(.04, .25, .04, 0, -.1, 0); box(.04, .14, .04, -.05, .08, 0); box(.04, .14, .04, .05, .08, 0); } break;
    case 'gs': case 'me': {
      if (n === '주먹' || n === '너클') { box(.15, .15, .17, 0, 0, 0); box(.15, .15, .17, -.42, 0, 0); if (n === '너클') { box(.16, .04, .04, 0, .05, -.09, darkMat); } break; }
      g.rotation.x = .9;
      if (/도끼|망치|뿅망치|프라이팬|곡괭이|삽/.test(n)) { box(.04, .04, .6, 0, 0, -.1, darkMat); const head = n === '프라이팬' ? [.3, .03, .3] : n === '뿅망치' ? [.26, .16, .16] : n === '삽' ? [.2, .03, .26] : n === '곡괭이' ? [.5, .05, .06] : n === '도끼' ? [.04, .22, .2] : [.24, .14, .14]; box(...head, 0, 0, -.42); }
      else if (/창|삼지창/.test(n)) { box(.035, .035, 1.1, 0, 0, -.3, darkMat); box(.05, .05, .2, 0, 0, -.9); if (n === '삼지창') { box(.04, .04, .16, -.07, 0, -.86); box(.04, .04, .16, .07, 0, -.86); } }
      else if (/야구방망이|우산|기타|쇠지렛대|막대사탕|쇠사슬|전기톱/.test(n)) { box(.04, .04, .2, 0, 0, .05, darkMat); const L = { '야구방망이': [.08, .08, .6], '우산': [.22, .22, .5], '기타': [.24, .08, .32], '쇠지렛대': [.03, .03, .6], '막대사탕': [.24, .24, .04], '쇠사슬': [.05, .05, .6], '전기톱': [.12, .2, .5] }[n]; box(...L, 0, 0, -.3); }
      else { box(.04, .05, .18, 0, 0, .05, darkMat); box(.1, .025, .04, 0, 0, -.04, darkMat); const gs = w.arch === 'gs'; const len = gs ? (n === '거인의 대검' ? 1.05 : .9) : ({ '단검': .26, '카타나': .7, '광선검': .75, '생선': .5, '바게트': .6, '낫': .5 }[n] || .4); const bw = gs ? .12 : n === '바게트' ? .08 : .05; if (gs) box(.22, .04, .05, 0, 0, -.07, darkMat); const fxc = { '불꽃 대검': 0xff6a1c, '얼음 대검': 0x7fdcff, '번개 대검': 0xfff06a }[n]; box(.015 + (n === '바게트' ? .07 : gs ? .02 : 0), bw, len, 0, 0, -.06 - len / 2, n === '광선검' ? glowMat : M); if (fxc) box(.045, .03, len * .9, 0, bw / 2 - .01, -.06 - len / 2, new THREE.MeshBasicMaterial({ color: fxc })); }
      break;
    }
    case 'th': if (w.fx === 'heal') { cyl(.07, .18, 0, 0, 0, M).rotation.x = Math.PI / 2; } else if (w.fx === 'blade') { box(.2, .02, .2, 0, 0, 0).rotation.y = .78; } else { sph(.09, 0, 0, 0); box(.03, .05, .03, 0, .1, 0, darkMat); } break;
  }
  return g;
}

/* =================== 맵 =================== */
const THEMES = [
  { name: '사막 기지', sky: 0xf6c48a, fog: 0xf3d3a6, g1: '#d9b47a', g2: '#c99e62', wall: 0xb9895a, build: [0xe0b27a, 0xc98d55, 0xd8a06a], crate: '#9a6b3c', deco: 'cactus' },
  { name: '눈 마을', sky: 0xbfe3ff, fog: 0xe6f3ff, g1: '#f4f8ff', g2: '#dfe9f5', wall: 0x9fb3c8, build: [0x8fb1d6, 0xd65a5a, 0xf2f2f2], crate: '#7c5a3c', deco: 'pine' },
  { name: '정글 유적', sky: 0x9ed9a0, fog: 0xb9e5b6, g1: '#5e9e48', g2: '#4f8a3c', wall: 0x7d8a6a, build: [0x9b9a83, 0x7e7c66, 0xa7a48a], crate: '#6b4a2b', deco: 'tree' },
  { name: '네온 시티', sky: 0x1b1540, fog: 0x2a1f5c, g1: '#2b2e44', g2: '#363a55', wall: 0x444a6b, build: [0x5b3fd1, 0x1fb5c9, 0xe0409a], crate: '#3d415e', deco: 'lamp', night: true },
  { name: '해변 리조트', sky: 0x8fd8ff, fog: 0xc8ecff, g1: '#f2dc9b', g2: '#e8cd83', wall: 0xf0f0f0, build: [0xffffff, 0x4fc3d9, 0xffb6a1], crate: '#b07a45', deco: 'palm' }
];
const HALF = 70, SPAWN_R = 58, FH = 3.6, WT = .4;
let world = null, boxes = [], worldMeshes = [], hitMeshes = [], rayTargets = [], minimapBase = null, buildings = [], ladders = [], curTheme = null;
/* 충돌 격자: 상자 수가 많아도 주변 칸만 검사 */
const GCELL = 4; let grid = new Map();
const gidx = v => Math.floor(v / GCELL), gkey = (i, j) => (i + 500) * 1000 + (j + 500);
function addSolid(min, max) {
  const b = { min, max, dead: false }; boxes.push(b);
  for (let i = gidx(min.x); i <= gidx(max.x); i++) for (let j = gidx(min.z); j <= gidx(max.z); j++) { const k = gkey(i, j); let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(b); }
  return b;
}
function killSolid(b) { if (!b || b.dead) return; b.dead = true; const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); }
function texFrom(draw, w = 128, h = 128) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); return t; }
/* 상자 여러 개를 한 덩어리 메쉬로 (그리기 횟수 줄이기 = 렉 감소) */
const BOXG = new THREE.BoxGeometry(1, 1, 1);
function mergedBoxes(list) {
  const BP = BOXG.attributes.position.array, BN = BOXG.attributes.normal.array, BU = BOXG.attributes.uv.array, BI = BOXG.index.array;
  const n = list.length, pos = new Float32Array(n * 72), nor = new Float32Array(n * 72), col = new Float32Array(n * 72), uv = new Float32Array(n * 48), idx = new Uint32Array(n * 36);
  list.forEach((p, q) => {
    const sx = p.max.x - p.min.x, sy = p.max.y - p.min.y, sz = p.max.z - p.min.z, cx = (p.max.x + p.min.x) / 2, cy = (p.max.y + p.min.y) / 2, cz = (p.max.z + p.min.z) / 2;
    const c = p.col, sh = p.shade || 1;
    for (let v = 0; v < 24; v++) {
      const o = q * 72 + v * 3;
      pos[o] = BP[v * 3] * sx + cx; pos[o + 1] = BP[v * 3 + 1] * sy + cy; pos[o + 2] = BP[v * 3 + 2] * sz + cz;
      nor[o] = BN[v * 3]; nor[o + 1] = BN[v * 3 + 1]; nor[o + 2] = BN[v * 3 + 2];
      col[o] = c.r * sh; col[o + 1] = c.g * sh; col[o + 2] = c.b * sh;
      uv[q * 48 + v * 2] = BU[v * 2]; uv[q * 48 + v * 2 + 1] = BU[v * 2 + 1];
    }
    for (let i = 0; i < 36; i++) idx[q * 36 + i] = BI[i] + q * 24;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
  return g;
}
let bldMat = null;
function removeWorldMesh(m) { world.remove(m); let i = worldMeshes.indexOf(m); if (i >= 0) worldMeshes.splice(i, 1); i = rayTargets.indexOf(m); if (i >= 0) rayTargets.splice(i, 1); }
/* 건물: 층마다 벽 조각 + 바닥판 + 구석 사다리 구멍. 조각 단위로 부서짐 */
function makeBuilding(cx, cz, w, d, floors, colHex, doorSide, R) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, top = floors * FH;
  const B = { x0, x1, z0, z1, top, floors, pieces: [], alive: 0, total: 0, dead: false, mesh: null };
  const wallC = new THREE.Color(colHex), slabC = new THREE.Color(0x8d8f99), trimC = new THREE.Color(colHex).multiplyScalar(.72), ladC = new THREE.Color(0x9a6b3c);
  const piece = (ax, ay, az, bx, by, bz, col, kind) => { const p = { min: new V3(ax, ay, az), max: new V3(bx, by, bz), col, kind, shade: .9 + R() * .14 }; if (kind !== 'ladder') { p.box = addSolid(p.min, p.max); B.total++; } B.pieces.push(p); return p; };
  const nx = Math.max(2, Math.round(w / 2.6)), nz = Math.max(2, Math.round(d / 2.6));
  const seg = (side, k, ya, yb, col) => {
    if (side < 2) { const n = nx, a = x0 + k * w / n, b = x0 + (k + 1) * w / n, za = side === 0 ? z0 : z1 - WT; piece(a, ya, za, b, yb, za + WT, col, 'wall'); }
    else { const n = nz, a = z0 + k * d / n, b = z0 + (k + 1) * d / n, xa = side === 2 ? x0 : x1 - WT; piece(xa, ya, a, xa + WT, yb, b, col, 'wall'); }
  };
  for (let f = 0; f < floors; f++) {
    const y0 = f * FH, y1 = y0 + FH;
    for (let side = 0; side < 4; side++) {
      const n = side < 2 ? nx : nz;
      for (let k = 0; k < n; k++) {
        const door = f === 0 && side === doorSide && k === Math.floor(n / 2);
        const win = !door && (k % 2 === 1) && !(k === 0 || k === n - 1);
        if (door) seg(side, k, y0 + 2.6, y1, trimC);
        else if (win) { seg(side, k, y0, y0 + 1.05, wallC); seg(side, k, y0 + 2.35, y1, trimC); }
        else seg(side, k, y0, y1, wallC);
      }
    }
  }
  // 바닥판(2층~옥상) — 구석 칸은 사다리 구멍
  const iw = (w - WT * 2) / nx, id = (d - WT * 2) / nz;
  for (let f = 1; f <= floors; f++) {
    const y = f * FH;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (i === 0 && j === 0) continue;
      piece(x0 + WT + i * iw, y - .3, z0 + WT + j * id, x0 + WT + (i + 1) * iw, y, z0 + WT + (j + 1) * id, slabC, 'slab');
    }
  }
  // 옥상 난간
  for (let side = 0; side < 4; side++) { const n = side < 2 ? nx : nz; for (let k = 0; k < n; k++) seg(side, k, top, top + .9, trimC); }
  // 사다리 (서쪽 벽, 북서 구석)
  const lz0 = z0 + WT, lz1 = z0 + WT + id, lzc = (lz0 + lz1) / 2, lx = x0 + WT;
  piece(lx, 0, lzc - .45, lx + .12, top + 1.1, lzc - .38, ladC, 'ladder'); piece(lx, 0, lzc + .38, lx + .12, top + 1.1, lzc + .45, ladC, 'ladder');
  for (let y = .35; y < top + 1; y += .45) piece(lx + .02, y, lzc - .4, lx + .1, y + .07, lzc + .4, ladC, 'ladder');
  B.ladder = { x0: lx, x1: x0 + WT + iw, z0: lz0, z1: lz1, y1: top + 1.2, B };
  ladders.push(B.ladder);
  B.alive = B.total;
  B.mesh = new THREE.Mesh(mergedBoxes(B.pieces), bldMat); world.add(B.mesh); worldMeshes.push(B.mesh);
  buildings.push(B);
  return B;
}
function rebuildBuilding(B) {
  const live = B.pieces.filter(p => !p.gone && (!B.dead || p.kind !== 'ladder'));
  if (!live.length) { removeWorldMesh(B.mesh); B.mesh.geometry.dispose(); return; }
  B.mesh.geometry.dispose(); B.mesh.geometry = mergedBoxes(live);
}
function debris(at, col, n, sz) {
  if (fx.length > 220) return;
  for (let k = 0; k < n; k++) {
    const m = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: col, transparent: true }));
    m.position.copy(at); m.scale.set(sz * (.5 + rand()), sz * (.5 + rand()), sz * (.5 + rand())); m.rotation.set(rand() * 3, rand() * 3, 0); scene.add(m);
    fx.push({ mesh: m, t: 1.4, max: 1.4, vel: new V3((rand() - .5) * 9, 3 + rand() * 6, (rand() - .5) * 9), heavy: true });
  }
}
function blastBuildings(at, r) {
  let hit = false;
  for (const B of buildings) {
    if (B.dead || at.x < B.x0 - r || at.x > B.x1 + r || at.z < B.z0 - r || at.z > B.z1 + r || at.y > B.top + 1 + r) continue;
    let n = 0;
    for (const p of B.pieces) {
      if (p.gone || p.kind === 'ladder') continue;
      const dx = Math.max(p.min.x - at.x, 0, at.x - p.max.x), dy = Math.max(p.min.y - at.y, 0, at.y - p.max.y), dz = Math.max(p.min.z - at.z, 0, at.z - p.max.z);
      if (dx * dx + dy * dy + dz * dz < r * r) { p.gone = true; killSolid(p.box); B.alive--; n++; if (n < 7) debris(new V3((p.min.x + p.max.x) / 2, (p.min.y + p.max.y) / 2, (p.min.z + p.max.z) / 2), p.col, 2, .45); }
    }
    if (!n) continue;
    hit = true;
    if (B.alive < B.total * .74) collapseBuilding(B); else rebuildBuilding(B);
  }
  if (hit) drawMinimapBase();
}
function collapseBuilding(B) {
  B.dead = true;
  const li = ladders.indexOf(B.ladder); if (li >= 0) ladders.splice(li, 1);
  for (const p of B.pieces) { if (p.gone) continue; p.gone = true; if (p.box) killSolid(p.box); }
  rebuildBuilding(B);
  const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, w = B.x1 - B.x0, d = B.z1 - B.z0;
  for (let k = 0; k < 14; k++) debris(new V3(cx + (rand() - .5) * w, rand() * B.top, cz + (rand() - .5) * d), B.pieces[0].col, 1, .9);
  for (let k = 0; k < 10; k++) puff(new V3(cx + (rand() - .5) * w, 1 + rand() * 3, cz + (rand() - .5) * d), 0xb7ada0, 1.6, 2.2);
  // 잔해 더미 (낮아서 걸어 올라갈 수 있음)
  const rub = [], R = rng((cx * 31 + cz * 7) | 0), rc = B.pieces[0].col;
  for (let k = 0; k < 9; k++) { const sx = 1.2 + R() * 2.2, sz = 1.2 + R() * 2.2, x = cx + (R() - .5) * (w - 2), z = cz + (R() - .5) * (d - 2), h = .3 + R() * .2; const p = { min: new V3(x - sx / 2, 0, z - sz / 2), max: new V3(x + sx / 2, h, z + sz / 2), col: rc, shade: .7 + R() * .2 }; addSolid(p.min, p.max); rub.push(p); }
  const rm = new THREE.Mesh(mergedBoxes(rub), bldMat); world.add(rm); worldMeshes.push(rm); rayTargets.push(rm);
  shake = Math.max(shake, camera.position.distanceTo(new V3(cx, 2, cz)) < 40 ? .5 : .15);
  sfx('boom', soundVol(new V3(cx, 2, cz)) * 1.2);
  if (player && player.isPlayer) toast('건물이 무너졌어요!');
}
function drawMinimapBase() {
  const mc = minimapBase || document.createElement('canvas'); mc.width = mc.height = 110; const mx = mc.getContext('2d');
  mx.clearRect(0, 0, 110, 110); mx.fillStyle = 'rgba(255,255,255,.08)'; mx.fillRect(0, 0, 110, 110);
  const S = v => (v + HALF) / (HALF * 2) * 110;
  mx.fillStyle = 'rgba(255,255,255,.5)';
  for (const b of boxes) { if (b.max.y > 4.5 && b.min.y > .5) continue; const x0 = S(b.min.x), z0 = S(b.min.z); mx.fillRect(x0, z0, Math.max(1, S(b.max.x) - x0), Math.max(1, S(b.max.z) - z0)); }
  mx.fillStyle = 'rgba(255,214,80,.9)';
  for (const L of ladders) mx.fillRect(S(L.x0) - 1, S(L.z0) - 1, 3, 3);
  minimapBase = mc;
}
function buildMap(theme, seed) {
  if (world) { scene.remove(world); }
  world = new THREE.Group(); scene.add(world);
  boxes = []; worldMeshes = []; buildings = []; ladders = []; grid = new Map(); curTheme = theme;
  const R = rng(seed), T = theme;
  scene.background = new THREE.Color(T.sky);
  scene.fog = new THREE.Fog(T.fog, 55, 175);
  const hemi = new THREE.HemisphereLight(0xffffff, T.night ? 0x221144 : 0x8a7a66, T.night ? .6 : .95); world.add(hemi);
  const sun = new THREE.DirectionalLight(T.night ? 0x9fb0ff : 0xffffff, T.night ? .5 : .75); sun.position.set(30, 60, 20); world.add(sun);
  // 바닥
  const gt = texFrom((x, w, h) => { x.fillStyle = T.g1; x.fillRect(0, 0, w, h); x.fillStyle = T.g2; x.fillRect(0, 0, w / 2, h / 2); x.fillRect(w / 2, h / 2, w / 2, h / 2); x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(0, 0, w, 2); x.fillRect(0, 0, 2, h); });
  gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set((HALF * 2 + 40) / 4, (HALF * 2 + 40) / 4); gt.magFilter = THREE.NearestFilter;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 40, HALF * 2 + 40), new THREE.MeshLambertMaterial({ map: gt }));
  ground.rotation.x = -Math.PI / 2; ground.userData.ground = true; world.add(ground); worldMeshes.push(ground);
  const panelTex = texFrom((x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.10)'; for (let i = 0; i < 6; i++) x.fillRect(0, i * h / 6, w, 2); x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 6; x.strokeRect(0, 0, w, h); }, 64, 64);
  bldMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: panelTex });
  if (T.night) bldMat.emissive = new THREE.Color(0x1c1c2c);
  const mats = {};
  const lam = (col) => mats[col] || (mats[col] = new THREE.MeshLambertMaterial({ color: col }));
  const crateTex = texFrom((x, w, h) => { x.fillStyle = T.crate; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); x.beginPath(); x.moveTo(10, 10); x.lineTo(w - 10, h - 10); x.moveTo(w - 10, 10); x.lineTo(10, h - 10); x.stroke(); });
  const crateMat = new THREE.MeshLambertMaterial({ map: crateTex });
  const addBox = (x, z, w, d, h, y0, mat, solid = true) => {
    const m = new THREE.Mesh(BOX, mat); m.scale.set(w, h, d); m.position.set(x, y0 + h / 2, z); world.add(m);
    if (solid) { addSolid(new V3(x - w / 2, y0, z - d / 2), new V3(x + w / 2, y0 + h, z + d / 2)); worldMeshes.push(m); }
    return m;
  };
  // 외벽 (높게)
  const wm = lam(T.wall);
  addBox(0, -HALF - 1, HALF * 2 + 4, 2, 10, 0, wm); addBox(0, HALF + 1, HALF * 2 + 4, 2, 10, 0, wm);
  addBox(-HALF - 1, 0, 2, HALF * 2 + 4, 10, 0, wm); addBox(HALF + 1, 0, 2, HALF * 2 + 4, 10, 0, wm);
  // 중앙 단상 + 계단 + 2층 전망대
  const pm = lam(T.wall);
  addBox(0, 0, 12, 12, 1.35, 0, pm);
  for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, cx = Math.cos(a), cz = Math.sin(a); const vert = Math.abs(cz) > .5; addBox(cx * 6.5, cz * 6.5, vert ? 3 : 1, vert ? 1 : 3, .9, 0, pm); addBox(cx * 7.5, cz * 7.5, vert ? 3 : 1, vert ? 1 : 3, .45, 0, pm); }
  addBox(-3, 0, .7, 3, 1.1, 1.35, crateMat); addBox(3, 0, .7, 3, 1.1, 1.35, crateMat);
  // 대칭 구역 (6방향)
  const spawnPts = []; for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k * TAU / 6; spawnPts.push([Math.cos(a) * SPAWN_R, Math.sin(a) * SPAWN_R]); }
  const items = [];
  const tryPlace = (r, ang, w, d, h, type, extra) => {
    const copies = [];
    for (let k = 0; k < 6; k++) { const a = ang + k * TAU / 6, x = Math.cos(a) * r, z = Math.sin(a) * r; const ext = Math.max(w, d) / 2;
      if (Math.abs(x) + ext > HALF - 2 || Math.abs(z) + ext > HALF - 2) return false;
      if (Math.hypot(x, z) - ext < 12) return false;
      for (const s of spawnPts) if (Math.hypot(s[0] - x, s[1] - z) < 6.5 + ext) return false;
      for (const it of items) if (Math.abs(it.x - x) < (it.w + w) / 2 + 2.2 && Math.abs(it.z - z) < (it.d + d) / 2 + 2.2) return false;
      copies.push({ x, z, w, d, h, type, extra }); }
    items.push(...copies); return true;
  };
  const deg = Math.PI / 180;
  for (let i = 0, n = 0; i < 60 && n < 1; i++) if (tryPlace(30 + R() * 14, R() * 60 * deg, 10 + R() * 3, 9 + R() * 3, 0, 'build', 3)) n++;
  for (let i = 0, n = 0; i < 60 && n < 1; i++) if (tryPlace(22 + R() * 30, R() * 60 * deg, 7 + R() * 2, 7 + R() * 2, 0, 'build', 2)) n++;
  for (let i = 0, n = 0; i < 60 && n < 1; i++) if (tryPlace(18 + R() * 36, R() * 60 * deg, 5.6, 5.6, 0, 'build', 4)) n++;
  for (let i = 0, n = 0; i < 80 && n < 5; i++) { const s = 1.3 + R() * 1; if (tryPlace(14 + R() * 42, R() * 60 * deg, s, s, 1 + R() * .9, 'crate')) n++; }
  for (let i = 0, n = 0; i < 60 && n < 2; i++) { const v = R() < .5; if (tryPlace(16 + R() * 36, R() * 60 * deg, v ? .6 : 5, v ? 5 : .6, 1.3, 'wall')) n++; }
  for (let i = 0, n = 0; i < 80 && n < 3; i++) if (tryPlace(14 + R() * 44, R() * 60 * deg, .7, .7, 3, 'deco')) n++;
  let bi = 0;
  for (const it of items) {
    if (it.type === 'build') {
      const door = Math.abs(it.x) > Math.abs(it.z) ? (it.x > 0 ? 2 : 3) : (it.z > 0 ? 0 : 1);
      makeBuilding(it.x, it.z, it.w, it.d, it.extra, T.build[(bi++) % T.build.length], door, R);
    }
    else if (it.type === 'crate') { addBox(it.x, it.z, it.w, it.d, it.h, 0, crateMat); if (R() < .4) addBox(it.x + .2, it.z - .1, it.w * .7, it.d * .7, it.w * .7, it.h, crateMat); }
    else if (it.type === 'wall') addBox(it.x, it.z, it.w, it.d, it.h, 0, lam(T.wall));
    else decoAt(it.x, it.z, T, addBox, lam);
  }
  minimapBase = null; drawMinimapBase();
}
function decoAt(x, z, T, addBox, lam) {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  const add = (geo, col, sx, sy, sz, px, py, pz) => { const m = new THREE.Mesh(geo, typeof col === 'number' ? lam(col) : col); m.scale.set(sx, sy, sz); m.position.set(px, py, pz); g.add(m); return m; };
  const cone = new THREE.ConeGeometry(1, 1, 8);
  if (T.deco === 'cactus') { add(new THREE.CylinderGeometry(1, 1, 1, 8), 0x3f9e4a, .35, 2.8, .35, 0, 1.4, 0); add(new THREE.CylinderGeometry(1, 1, 1, 8), 0x3f9e4a, .22, 1, .22, .5, 1.8, 0); add(BOX, 0x3f9e4a, .5, .2, .2, .25, 1.35, 0); }
  else if (T.deco === 'pine') { add(BOX, 0x6b4a2b, .4, 1.2, .4, 0, .6, 0); add(cone, 0x2f6b4a, 1.6, 1.8, 1.6, 0, 2, 0); add(cone, 0x3c7d58, 1.2, 1.5, 1.2, 0, 3, 0); add(cone, 0xf4f8ff, .6, .6, .6, 0, 3.8, 0); }
  else if (T.deco === 'tree') { add(BOX, 0x6b4a2b, .5, 2.2, .5, 0, 1.1, 0); add(SPH, 0x2f8a3c, 1.6, 1.4, 1.6, 0, 3, 0); add(SPH, 0x3fa34d, 1, 1, 1, .7, 3.6, .3); }
  else if (T.deco === 'lamp') { add(BOX, 0x22243a, .25, 4, .25, 0, 2, 0); add(SPH, new THREE.MeshBasicMaterial({ color: [0xff4fd8, 0x4ff3ff, 0xffe14f][(Math.abs(x * 7 + z) | 0) % 3] }), .45, .45, .45, 0, 4.1, 0); }
  else if (T.deco === 'palm') { const tr = add(BOX, 0xa0763f, .35, 4, .35, 0, 2, 0); tr.rotation.z = .12; for (let i = 0; i < 5; i++) { const l = add(BOX, 0x3fae5a, 2.2, .08, .5, Math.cos(i * 1.25) * 1, 3.9, Math.sin(i * 1.25) * 1); l.rotation.y = -i * 1.25; l.rotation.z = -.3; } }
  addBox(x, z, .7, .7, 3, 0, lam(0x000000), true).visible = false;
}
function groundAt(x, z, y, r = .4) {
  let gy = 0;
  for (let i = gidx(x - r), i1 = gidx(x + r); i <= i1; i++) for (let j = gidx(z - r), j1 = gidx(z + r); j <= j1; j++) {
    const c = grid.get(gkey(i, j)); if (!c) continue;
    for (const b of c) if (!b.dead && x + r > b.min.x && x - r < b.max.x && z + r > b.min.z && z - r < b.max.z && b.max.y <= y + .55 && b.max.y > gy) gy = b.max.y;
  }
  return gy;
}
function collides(x, y, z, h, r = .4) {
  for (let i = gidx(x - r), i1 = gidx(x + r); i <= i1; i++) for (let j = gidx(z - r), j1 = gidx(z + r); j <= j1; j++) {
    const c = grid.get(gkey(i, j)); if (!c) continue;
    for (const b of c) if (!b.dead && x + r > b.min.x && x - r < b.max.x && z + r > b.min.z && z - r < b.max.z && y + h > b.min.y && y + .5 < b.max.y) return true;
  }
  return false;
}
function ladderAt(x, y, z, r = .35) { for (const L of ladders) if (x + r > L.x0 && x - r < L.x1 && z + r > L.z0 && z - r < L.z1 && y < L.y1) return L; return null; }

/* =================== 캐릭터 =================== */
const TEAMC = [0x3b82f6, 0xef4444, 0x22c55e], TEAMCSS = ['#3b82f6', '#ef4444', '#22c55e'], TEAMN = ['파랑팀', '빨강팀', '초록팀'];
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
const LOOK = {
  skin: ['#ffd9b3', '#f6c99a', '#e0ac69', '#c68642', '#8d5524', '#ffe9d6'],
  hair: ['#2b1d14', '#5a3825', '#b5651d', '#e8c36a', '#d9d9d9', '#ff6fa8', '#4fa8ff', '#8b5cf6', '#e5484d', '#3bd16f'],
  hsM: ['짧은 머리', '스포츠', '뾰족 머리', '삭발'], hsF: ['긴 생머리', '포니테일', '단발', '양갈래'],
  pants: ['#2d3a5a', '#3b3b3b', '#6b4a2b', '#2f6b3a', '#7a2f5a', '#e6e6e6'],
  hat: ['없음', '야구모자', '비니', '헬멧', '왕관', '고양이 귀'],
  eyes: ['기본', '선글라스', '안경', '반짝 눈']
};
const lmc = {}; const LM = c => lmc[c] || (lmc[c] = new THREE.MeshLambertMaterial({ color: c }));
function randomLook(R = rand) { return { g: R() < .5 ? 'm' : 'f', skin: (R() * 5) | 0, hair: (R() * LOOK.hair.length) | 0, hs: (R() * 4) | 0, pants: (R() * LOOK.pants.length) | 0, hat: R() < .5 ? 0 : (R() * LOOK.hat.length) | 0, eyes: R() < .6 ? 0 : (R() * LOOK.eyes.length) | 0 }; }
// 남/여 + 피부/머리/모자/안경. reg(mesh, head) 는 맞는 부위 등록용
function buildAvatar(look, teamCol, reg) {
  const L = look || {}, fem = L.g === 'f';
  const g = new THREE.Group();
  const skin = LM(LOOK.skin[L.skin | 0] || LOOK.skin[0]), hairM = LM(LOOK.hair[L.hair | 0] || LOOK.hair[0]), pantsM = LM(LOOK.pants[L.pants | 0] || LOOK.pants[0]), tm = LM(teamCol);
  const box = (mat, sx, sy, sz, x, y, z, parent = g, hit = 0) => { const m = new THREE.Mesh(BOX, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); parent.add(m); if (hit && reg) reg(m, hit === 2); return m; };
  // 몸통
  box(tm, fem ? .78 : .9, .9, .5, 0, 1.2, 0, g, 1);
  if (fem) box(LM(new THREE.Color(teamCol).multiplyScalar(.75).getHex()), .86, .3, .56, 0, .8, 0);
  const head = box(skin, .55, .55, .55, 0, 1.93, 0, g, 2);
  // 눈
  const ex = [-.12, .12];
  ex.forEach(x => box(eyeMat, .08, fem ? .12 : .1, .02, x, 1.97, -.28));
  if (fem) ex.forEach(x => box(eyeMat, .1, .02, .02, x + (x < 0 ? -.03 : .03), 2.04, -.285));
  box(LM('#d9776b'), .14, .03, .02, 0, 1.81, -.28);
  const ey = L.eyes | 0;
  if (ey === 1) box(LM('#111111'), .5, .1, .04, 0, 1.97, -.3);
  if (ey === 2) { ex.forEach(x => { box(LM('#222222'), .16, .02, .03, x, 2.03, -.3); box(LM('#222222'), .16, .02, .03, x, 1.91, -.3); }); box(LM('#222222'), .1, .02, .03, 0, 1.98, -.3); }
  if (ey === 3) ex.forEach(x => box(new THREE.MeshBasicMaterial({ color: 0xffffff }), .04, .04, .02, x + .02, 1.99, -.292));
  // 머리카락
  const hs = L.hs | 0;
  if (!fem) {
    if (hs === 0) { box(hairM, .6, .16, .6, 0, 2.24, 0); box(hairM, .6, .32, .1, 0, 2.05, .26); box(hairM, .06, .2, .5, -.29, 2.12, 0); box(hairM, .06, .2, .5, .29, 2.12, 0); box(hairM, .6, .08, .14, 0, 2.15, -.24); }
    else if (hs === 1) { box(hairM, .58, .07, .58, 0, 2.22, 0); box(hairM, .58, .2, .06, 0, 2.1, .27); }
    else if (hs === 2) { box(hairM, .6, .1, .6, 0, 2.22, 0); for (let i = 0; i < 5; i++) { const s = box(hairM, .14, .26, .14, -.22 + i * .11, 2.33, -.1 + (i % 2) * .15); s.rotation.z = (i - 2) * .25; } box(hairM, .6, .3, .08, 0, 2.06, .27); }
  } else {
    box(hairM, .62, .16, .62, 0, 2.24, 0); box(hairM, .62, .1, .16, 0, 2.15, -.25);
    if (hs === 0) { box(hairM, .62, .8, .12, 0, 1.85, .29); box(hairM, .07, .6, .5, -.31, 1.95, .02); box(hairM, .07, .6, .5, .31, 1.95, .02); }
    else if (hs === 1) { box(hairM, .6, .35, .1, 0, 2.05, .28); box(hairM, .18, .5, .18, 0, 1.9, .42); box(LM('#ff6fa8'), .2, .08, .2, 0, 2.17, .38); }
    else if (hs === 2) { box(hairM, .62, .45, .12, 0, 2.0, .29); box(hairM, .08, .42, .5, -.31, 2.02, .02); box(hairM, .08, .42, .5, .31, 2.02, .02); }
    else { box(hairM, .6, .3, .1, 0, 2.06, .28); [-.38, .38].forEach(x => { box(hairM, .16, .55, .16, x, 1.85, .12); box(LM('#ffd000'), .18, .07, .18, x, 2.12, .12); }); }
  }
  // 모자
  const hat = L.hat | 0;
  if (hat === 1) { box(tm, .64, .18, .64, 0, 2.3, 0); box(tm, .5, .05, .34, 0, 2.22, -.42); }
  else if (hat === 2) { box(LM('#f0a91c'), .66, .3, .66, 0, 2.28, 0); box(LM('#ffffff'), .2, .16, .2, 0, 2.5, 0); }
  else if (hat === 3) { box(LM('#5b6b3a'), .7, .34, .7, 0, 2.26, .02); box(LM('#4a5830'), .72, .06, .72, 0, 2.1, .02); }
  else if (hat === 4) { box(LM('#ffc928'), .6, .14, .6, 0, 2.3, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; box(LM('#ffc928'), .12, .18, .12, Math.cos(a) * .24, 2.44, Math.sin(a) * .24); } box(LM('#e5484d'), .1, .1, .04, 0, 2.31, -.31); }
  else if (hat === 5) { [-.2, .2].forEach(x => { const e = box(hairM, .16, .2, .08, x, 2.34, 0); e.rotation.z = x < 0 ? .4 : -.4; box(LM('#ffb6c8'), .08, .1, .09, x, 2.33, -.005).rotation.z = x < 0 ? .4 : -.4; }); }
  // 팔다리 (얼굴은 -z 방향)
  const limb = (mat, x, y, w, len) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); box(mat, w, len, .42, 0, -len / 2, 0, p, 1); return p; };
  const legL = limb(pantsM, -.22, .78, fem ? .36 : .4, .75), legR = limb(pantsM, .22, .78, fem ? .36 : .4, .75);
  [legL, legR].forEach(l => box(LM('#2a2a2a'), fem ? .38 : .42, .12, .5, 0, -.72, -.04, l));
  const sw = fem ? .62 : .68;
  const armL = limb(tm, -sw, 1.62, .36, .72), armR = limb(tm, sw, 1.62, .36, .72);
  [armL, armR].forEach(a => box(skin, .3, .16, .3, 0, -.78, 0, a));
  armR.rotation.x = 1.45; armL.rotation.x = 1.25; armL.rotation.z = .5;
  const hand = new THREE.Group(); hand.position.set(0, -.8, 0); hand.rotation.x = -1.45; armR.add(hand);
  return { g, head, legL, legR, armL, armR, hand };
}
function nameSprite(text, col) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.font = '36px Jua, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(text, 128, 44); x.fillStyle = col; x.fillText(text, 128, 44);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); s.scale.set(2, .5, 1); s.renderOrder = 10; return s;
}
function setHeld(ent, w) {
  if (!ent.hand) return;
  ent.hand.clear();
  const m = buildWeapon(w, ent.isPlayer ? (save.wwrap[w.name] || '기본') : '기본'); m.scale.setScalar(1.25);
  if (w.melee && !/주먹|너클/.test(w.name)) m.rotation.x = 0;
  ent.hand.add(m);
}
function makeChar(ent) {
  const A = buildAvatar(ent.look, TEAMC[ent.team], (m, head) => { m.userData = { ent, head }; hitMeshes.push(m); });
  Object.assign(ent, { legL: A.legL, legR: A.legR, armL: A.armL, armR: A.armR, hand: A.hand, head: A.head });
  setHeld(ent, ent.w || ent.loadout[0]);
  if (!ent.isPlayer) { const tag = nameSprite(ent.name, TEAMCSS[ent.team]); tag.position.y = 2.75; A.g.add(tag); }
  ent.mesh = A.g; scene.add(A.g);
}

/* =================== 매치 상태 =================== */
const MODES = [
  { id: '1v1', label: '1:1', teams: 2, size: 1 }, { id: '2v2', label: '2:2', teams: 2, size: 2 }, { id: '3v3', label: '3:3', teams: 2, size: 3 },
  { id: '1v1v1', label: '1:1:1', teams: 3, size: 1 }, { id: '2v2v2', label: '2:2:2', teams: 3, size: 2 }, { id: '3v3v3', label: '3:3:3', teams: 3, size: 3 }
];
const DIFF = { easy: { label: '쉬움', acc: .3, dmg: .55, react: .9, rateMul: 1.8 }, normal: { label: '보통', acc: .45, dmg: .7, react: .55, rateMul: 1.5 }, hard: { label: '어려움', acc: .62, dmg: .9, react: .3, rateMul: 1.2 } };
const BOTNAMES = ['번개봇', '강철봇', '바람봇', '불꽃봇', '얼음봇', '그림자봇', '로켓봇', '닌자봇', '곰돌봇', '상어봇', '태풍봇', '별빛봇', '용감봇', '탱크봇'];
const FRIENDS = ['민준', '서연', '도윤', '하은', '지호', '수아', '이안', '유나', '시우', '채원'];
const BOT_GUNS = ['돌격소총', 'M4 카빈', 'AK 소총', '기관단총', '우지 SMG', '산탄총', '펌프 샷건', '경기관총', '벡터'];
let hintT = null;
let sel = { mode: '2v2', diff: 'normal', map: -1 }, party = [];
let M = null; // 현재 매치
let ents = [], player = null, projs = [], zones = [], fx = [], dmgNums = [];
let vm = null; // 뷰모델

function newEnt(name, team, isPlayer) {
  return { name, team, isPlayer, hp: 100, alive: true, pos: new V3(), prev: new V3(), vel: new V3(), vy: 0, onGround: true, yaw: 0, pitch: 0, slideT: 0, slideCd: 0, slideDir: new V3(), slowT: 0, blindT: 0, shieldT: 0, burnT: 0, burnOwner: null, knock: new V3(), throws: 3, fireCd: 0, kills: 0, eye: 1.6 };
}

function startMatch() {
  const mode = MODES.find(m => m.id === sel.mode);
  const themeIdx = sel.map < 0 ? (rand() * THEMES.length) | 0 : sel.map;
  hitMeshes = []; ents.forEach(e => e.mesh && scene.remove(e.mesh)); ents = [];
  buildMap(THEMES[themeIdx], (rand() * 1e9) | 0);
  M = { mode, theme: THEMES[themeIdx], diff: DIFF[sel.diff], wins: new Array(mode.teams).fill(0), round: 0, phase: 'count', t: 3, timer: 100, startStars: save.stars, kills: 0, roundsWon: 0, newXP: [], over: false };
  player = newEnt(save.name || '나', 0, true);
  player.loadout = SLOTS.map(s => WMAP[save.equip[s]]);
  player.slot = 0; player.look = save.look; ents.push(player); makeChar(player);
  const names = BOTNAMES.slice().sort(() => rand() - .5);
  let ni = 0;
  for (let t = 0; t < mode.teams; t++) for (let i = 0; i < mode.size; i++) {
    if (t === 0 && i === 0) continue;
    let nm, friend = false;
    if (t === 0 && i - 1 < party.length) { nm = party[i - 1]; friend = true; } else nm = names[ni++ % names.length];
    const b = newEnt(nm, t, false); b.friend = friend;
    const pool = sel.diff === 'hard' ? BOT_GUNS.concat(['저격총', '볼트 저격총']) : BOT_GUNS;
    b.w = WMAP[pool[(rand() * pool.length) | 0]];
    b.look = randomLook();
    b.strafe = rand() < .5 ? 1 : -1; b.thinkT = rand() * .3; b.stuckT = 0; b.unstuckT = 0; b.reactT = 0;
    makeChar(b); ents.push(b);
  }
  rayTargets = worldMeshes.concat(hitMeshes);
  $('#lobby').hidden = true; $('#game').hidden = false; $('#overlay').hidden = true;
  $('#touch').hidden = !isTouch; $('#minimap').hidden = false;
  resize(); setSlot(0); startRound();
  if (!isTouch) { $('#lockhint').hidden = false; clearTimeout(hintT); hintT = setTimeout(() => $('#lockhint').hidden = true, 8000); }
}
function spawnPos(team, idx) {
  const T = M.mode.teams, a = Math.PI / 2 + team * TAU / T, off = (idx - (M.mode.size - 1) / 2) * 2.6;
  return new V3(Math.cos(a) * SPAWN_R - Math.sin(a) * off, 0, Math.sin(a) * SPAWN_R + Math.cos(a) * off);
}
function startRound() {
  M.round++; M.phase = 'count'; M.t = 3; M.timer = 100;
  projs.forEach(p => p.mesh && scene.remove(p.mesh)); projs = [];
  zones.forEach(z => z.mesh && scene.remove(z.mesh)); zones = [];
  fx.forEach(f => scene.remove(f.mesh)); fx = [];
  const counters = new Array(M.mode.teams).fill(0);
  for (const e of ents) {
    const p = spawnPos(e.team, counters[e.team]++);
    e.pos.copy(p); e.pos.y = groundAt(p.x, p.z, 5); e.prev.copy(e.pos); e.vel.set(0, 0, 0); e.vy = 0;
    e.yaw = Math.atan2(e.pos.x, e.pos.z); e.pitch = 0;
    Object.assign(e, { hp: 100, alive: true, slideT: 0, slowT: 0, blindT: 0, shieldT: 0, burnT: 0, throws: 3, fireCd: .3 });
    e.knock.set(0, 0, 0);
    if (e.mesh) { e.mesh.visible = true; e.mesh.rotation.set(0, e.yaw, 0); e.mesh.position.copy(e.pos); e.dieT = 0; }
  }
  slotSig = ''; if (curW().throwable && player.throws <= 0) setSlot(0); else setSlot(player.slot);
  $('#dead').hidden = true; updateSlotsHUD(); renderTopbar();
}

/* =================== 입력 =================== */
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const keys = {}; const look = { dx: 0, dy: 0 }; const joy = { x: 0, y: 0 };
let firing = false, aiming = false, jumpReq = false, slideReq = false, locked = false, mouseDown = false;
const SENS = .0024, TSENS = .0055;
addEventListener('keydown', e => {
  if (!M || $('#game').hidden) return;
  keys[e.code] = true;
  if (e.code === 'Space') { jumpReq = true; e.preventDefault(); }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') slideReq = true;
  if (/^Digit[1-4]$/.test(e.code)) setSlot(+e.code[5] - 1);
  if (e.code === 'KeyQ') setSlot((player.slot + 3) % 4);
  if (e.code === 'KeyE') setSlot((player.slot + 1) % 4);
  if (e.code === 'KeyV') toggleView();
});
addEventListener('keyup', e => { keys[e.code] = false; });
canvas.addEventListener('mousedown', e => {
  audioInit();
  if (!locked && !isTouch && canvas.requestPointerLock) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (err) { } }
  mouseDown = true;
  if (e.button === 0) firing = true; if (e.button === 2) aiming = true;
});
addEventListener('mouseup', e => { mouseDown = false; if (e.button === 0) firing = false; if (e.button === 2) aiming = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (M && !$('#game').hidden) setSlot((player.slot + (e.deltaY > 0 ? 1 : 3)) % 4); }, { passive: true });
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; $('#lockhint').hidden = locked || isTouch || !M || M.over; });
addEventListener('mousemove', e => { if (!M || isTouch) return; if (locked || mouseDown) { look.dx += e.movementX || 0; look.dy += e.movementY || 0; } });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; firing = false; aiming = false; });

// 터치
const touchState = { joyId: null, joyX: 0, joyY: 0, lookId: null, lx: 0, ly: 0, fireIds: new Set() };
const gameEl = $('#game');
function btnAct(el) { const b = el && el.closest && el.closest('.tbtn'); return b ? b.dataset.act : null; }
gameEl.addEventListener('touchstart', e => {
  audioInit();
  // 손을 뗀 기록이 사라진 손가락(끝 이벤트 누락)은 정리 → 시점 조작이 멈추지 않게
  const live = new Set([...e.touches].map(t => t.identifier));
  if (touchState.lookId !== null && !live.has(touchState.lookId)) touchState.lookId = null;
  if (touchState.joyId !== null && !live.has(touchState.joyId)) { touchState.joyId = null; joy.x = joy.y = 0; $('#joy').style.display = 'none'; }
  for (const id of [...touchState.fireIds]) if (!live.has(id)) touchState.fireIds.delete(id);
  if (!touchState.fireIds.size) firing = false;
  if (e.target.closest('#exitBtn')) return;
  e.preventDefault();
  for (const t of e.changedTouches) {
    const sb = e.target.closest && document.elementFromPoint(t.clientX, t.clientY);
    const slotBtn = sb && sb.closest && sb.closest('#slots button');
    if (slotBtn) { setSlot(+slotBtn.dataset.s); continue; }
    const act = btnAct(document.elementFromPoint(t.clientX, t.clientY));
    if (act === 'fire') { touchState.fireIds.add(t.identifier); firing = true; if (touchState.lookId === null) { touchState.lookId = t.identifier; touchState.lx = t.clientX; touchState.ly = t.clientY; } continue; }
    if (act === 'aim') { aiming = !aiming; $('#bAim').classList.toggle('on', aiming); continue; }
    if (act === 'view') { toggleView(); continue; }
    if (act === 'jump') { jumpReq = true; continue; }
    if (act === 'slide') { slideReq = true; continue; }
    if (t.clientX < innerWidth * .42 && touchState.joyId === null) {
      touchState.joyId = t.identifier; touchState.joyX = t.clientX; touchState.joyY = t.clientY;
      const j = $('#joy'); j.style.display = 'block'; j.style.left = (t.clientX - 60) + 'px'; j.style.top = (t.clientY - 60) + 'px'; j.firstElementChild.style.transform = '';
    } else if (touchState.lookId === null) { touchState.lookId = t.identifier; touchState.lx = t.clientX; touchState.ly = t.clientY; }
  }
}, { passive: false });
gameEl.addEventListener('touchmove', e => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === touchState.joyId) {
      let dx = t.clientX - touchState.joyX, dy = t.clientY - touchState.joyY; const l = Math.hypot(dx, dy), mx = 50;
      if (l > mx) { dx *= mx / l; dy *= mx / l; }
      joy.x = dx / mx; joy.y = dy / mx; $('#joy').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (t.identifier === touchState.lookId) {
      look.dx += (t.clientX - touchState.lx) * (TSENS / SENS); look.dy += (t.clientY - touchState.ly) * (TSENS / SENS);
      touchState.lx = t.clientX; touchState.ly = t.clientY;
    }
  }
}, { passive: false });
function touchEnd(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === touchState.joyId) { touchState.joyId = null; joy.x = joy.y = 0; $('#joy').style.display = 'none'; }
    if (t.identifier === touchState.lookId) touchState.lookId = null;
    if (touchState.fireIds.delete(t.identifier) && touchState.fireIds.size === 0) firing = false;
  }
}
addEventListener('touchend', touchEnd, true); addEventListener('touchcancel', touchEnd, true);

$('#exitBtn').addEventListener('click', () => {
  if (!M || M.over) return;
  if (document.exitPointerLock) document.exitPointerLock();
  showOverlay(`<div class="card"><h2>나갈까요?</h2><p>지금 나가면 이번 판 별은 못 받아요.</p><div class="row" style="justify-content:center"><button class="btn gray" id="ovNo">계속하기</button><button class="btn" id="ovYes" style="background:#e5484d">나가기</button></div></div>`);
  $('#ovNo').onclick = () => { $('#overlay').hidden = true; };
  $('#ovYes').onclick = () => { $('#overlay').hidden = true; leaveMatch(); };
});
function showOverlay(html) { const o = $('#overlay'); o.innerHTML = html; o.hidden = false; }

/* =================== 무기 사용 =================== */
function curW() { return player.loadout[player.slot]; }
function setSlot(i) {
  if (!player) return;
  if (player.loadout[i].throwable && player.throws <= 0) { toast('보조무기 3은 이번 라운드에 다 썼어요'); return; }
  player.slot = i; aiming = false; $('#bAim') && $('#bAim').classList.remove('on');
  const w = curW();
  if (vm) camera.remove(vm.g);
  const g = buildWeapon(w, save.wwrap[w.name] || '기본'); setHeld(player, w);
  vm = { g, w, recoil: 0, swing: 0, bob: 0, draw: .25 };
  vmScene.children.filter(c => c.userData.vm).forEach(c => vmScene.remove(c));
  g.userData.vm = true; vmScene.add(g);
  player.fireCd = Math.max(player.fireCd, .2);
  crossBase = 'hud' + (w.melee || w.throwable ? ' melee' : w.arch === 'rk' ? ' rk' : ''); crossEl.className = crossBase;
  updateSlotsHUD(); sfx('click', .6);
}
let slotSig = '';
function updateSlotsHUD() {
  if (!player) return;
  const el = $('#slots'), sig = player.loadout.map(w => w.name).join('|');
  // 버튼을 다시 만들지 않고 글자/색만 바꿈 → 터치 중인 손가락 정보가 사라지지 않음 (보조무기 바꾼 뒤 화면 안 돌아가던 버그)
  if (sig !== slotSig || el.children.length !== 4) { slotSig = sig; el.innerHTML = player.loadout.map((w, i) => `<button data-s="${i}">${esc(w.name)}<small></small></button>`).join(''); }
  player.loadout.forEach((w, i) => { const b = el.children[i]; b.classList.toggle('on', i === player.slot); const t = `${i + 1} · ${w.throwable ? '남은 ' + player.throws + '번' : SLOTN[SLOTS[i]]}`; if (b.lastChild.textContent !== t) b.lastChild.textContent = t; });
}
$('#slots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setSlot(+b.dataset.s); });

const ray = new THREE.Raycaster();
const tmpV = new V3(), tmpV2 = new V3();
function camDir(out = new V3()) { return out.set(0, 0, -1).applyEuler(camera.rotation); }
function muzzlePos() { const d = camDir(); const r = new V3(1, 0, 0).applyEuler(camera.rotation); const u = new V3(0, 1, 0).applyEuler(camera.rotation); return camera.position.clone().addScaledVector(d, .9).addScaledVector(r, aiming ? 0 : .22).addScaledVector(u, -.18); }
function entCenter(e) { return tmpV2.set(e.pos.x, e.pos.y + 1.1, e.pos.z); }

function playerFire() {
  const p = player, w = curW();
  if (p.fireCd > 0) return;
  if (w.throwable) {
    if (p.throws <= 0) return;
    p.throws--; p.fireCd = w.rate; vm.swing = .3;
    useThrowable(p, w, camera.position.clone(), camDir());
    updateSlotsHUD();
    if (p.throws <= 0) setTimeout(() => { if (player && curW().throwable) setSlot(0); }, 400);
    return;
  }
  if (w.melee) { p.fireCd = w.rate; vm.swing = .25; meleeHit(p, w, camera.position, camDir()); sfx('swing'); return; }
  p.fireCd = w.rate; vm.recoil = Math.min(.12, vm.recoil + .06);
  p.pitch += (w.arch === 'sn' || w.arch === 'rk' ? .03 : .008) * (aiming ? .5 : 1);
  sfx('shot', w.arch === 'en' ? .5 : 1);
  const mz = muzzlePos();
  muzzleFlash(mz);
  if (w.proj) { const d = camDir(); spawnProj(p, w, mz, d.multiplyScalar(w.speed)); return; }
  const moving = Math.hypot(p.vel.x, p.vel.z) > 2;
  let sp = aiming ? (w.aimSpread != null ? w.aimSpread : w.spread * .35) : w.spread;
  if (moving) sp += .012; if (!p.onGround) sp += .02;
  const pel = w.pellets || 1;
  for (let i = 0; i < pel; i++) {
    const d = camDir(); d.x += (rand() - .5) * 2 * sp; d.y += (rand() - .5) * 2 * sp; d.z += (rand() - .5) * 2 * sp; d.normalize();
    hitscan(p, w, camera.position, d, mz, i === 0 || pel < 4);
  }
}
function hitscan(shooter, w, origin, dir, muzzle, drawTracer) {
  ray.set(origin, dir); ray.far = w.range;
  const hits = ray.intersectObjects(rayTargets, false);
  let end = null;
  for (const h of hits) {
    const e = h.object.userData.ent;
    if (!e) { end = h.point; impact(h.point, 0xdddddd); break; }
    if (!e.alive || e.team === shooter.team) continue;
    end = h.point;
    const fall = h.distance > w.range * .5 ? .75 : 1;
    const head = !!h.object.userData.head;
    damage(e, w.dmg * (head ? 1.5 : 1) * fall, shooter, w, head);
    applyFx(e, w, shooter);
    impact(h.point, 0xff5555);
    break;
  }
  if (!end) end = origin.clone().addScaledVector(dir, Math.min(w.range, 120));
  if (drawTracer) tracer(muzzle, end, w.fx === 'burn' ? 0xff8a1c : w.fx === 'slow' ? 0x7fdcff : w.arch === 'en' ? 0x66f0ff : 0xffe9a0);
}
function applyFx(e, w, src) { if (w.fx === 'burn') { e.burnT = 2.5; e.burnOwner = src; e.burnW = w; } if (w.fx === 'slow') e.slowT = 1.8; }
function meleeHit(att, w, origin, dir) {
  let best = null, bd = 1e9;
  for (const e of ents) {
    if (!e.alive || e.team === att.team) continue;
    const c = entCenter(e), d = c.distanceTo(origin);
    if (d > w.range + .5) continue;
    const to = c.clone().sub(origin).normalize();
    if (to.dot(dir) < .55) continue;
    if (d < bd) { bd = d; best = e; }
  }
  if (best) { damage(best, w.dmg, att, w, false); impact(entCenter(best).clone(), 0xff5555); const push = best.pos.clone().sub(att.pos).setY(0).normalize().multiplyScalar(4); best.knock.add(push); }
}

/* ---------- 투척/발사체 ---------- */
function useThrowable(owner, w, from, dir) {
  const f = w.fx;
  if (f === 'heal') { owner.hp = Math.min(100, owner.hp + 50); popText(owner, '+50', '#5ff28a'); sfx('star'); if (owner.isPlayer) toast('체력 +50'); return; }
  if (f === 'shield') { owner.shieldT = 5; sfx('star'); if (owner.isPlayer) toast('방어막 5초!'); return; }
  const v = dir.clone().multiplyScalar(f === 'blade' ? 40 : 19); if (f !== 'blade') v.y += 4.5;
  spawnProj(owner, w, from.clone().addScaledVector(dir, .6), v);
}
const projMats = {};
function spawnProj(owner, w, pos, vel) {
  const kind = w.throwable ? 'throw' : w.proj;
  let col = kind === 'rocket' ? 0x555b66 : kind === 'arrow' ? 0x8a5a2b : kind === 'flare' ? 0xff7a1c : 0x2f6b3a;
  if (w.throwable) col = { smoke: 0x9aa3ad, flash: 0xfff3a1, fire: 0xff7a1c, ice: 0x8fe3ff, snow: 0xffffff, hole: 0x5a2b9e, tele: 0x2fd3c9, jump: 0x3bd16f, mine: 0x333333, blade: 0xc8ccd4, sticky: 0xd24ad2, shock: 0x4f8cff }[w.fx] || col;
  const m = new THREE.Mesh(kind === 'arrow' ? BOX : SPH, projMats[col] || (projMats[col] = new THREE.MeshLambertMaterial({ color: col, emissive: kind === 'flare' || kind === 'rocket' ? 0x552200 : 0 })));
  if (kind === 'arrow') m.scale.set(.05, .05, .7); else m.scale.setScalar(kind === 'rocket' ? .18 : .14);
  m.position.copy(pos); scene.add(m);
  const grav = w.throwable ? 20 : (w.grav || 0);
  projs.push({ owner, w, kind, pos: pos.clone(), vel, grav, mesh: m, life: 6, fuse: (w.fx === 'frag' || w.fx === 'bigfrag' || w.fx === 'cluster') ? 1.6 : null, bounces: 0, rest: false });
}
function updateProjs(dt) {
  for (let i = projs.length - 1; i >= 0; i--) {
    const p = projs[i];
    p.life -= dt;
    if (p.fuse != null) { p.fuse -= dt; if (p.fuse <= 0) { detonate(p, p.pos); kill(i); continue; } }
    if (p.life <= 0) { if (p.kind === 'throw') detonate(p, p.pos); kill(i); continue; }
    if (p.rest) continue;
    p.vel.y -= p.grav * dt;
    const step = p.vel.clone().multiplyScalar(dt), len = step.length();
    if (len < 1e-5) continue;
    // 캐릭터 충돌
    let hitEnt = null;
    const next = p.pos.clone().add(step);
    for (const e of ents) { if (!e.alive || e.team === p.owner.team) continue; if (segDist(p.pos, next, entCenter(e)) < .75) { hitEnt = e; break; } }
    ray.set(p.pos, step.clone().divideScalar(len)); ray.far = len + .05;
    const wh = ray.intersectObjects(worldMeshes, false)[0];
    if (hitEnt && (!wh || wh.distance > p.pos.distanceTo(entCenter(hitEnt)) - 1)) {
      const at = entCenter(hitEnt).clone();
      if (p.kind === 'arrow' || p.kind === 'flare' || (p.kind === 'throw' && p.w.fx === 'blade')) { damage(hitEnt, p.kind === 'throw' ? 45 : p.w.dmg, p.owner, p.w, false); applyFx(hitEnt, p.w, p.owner); impact(at, 0xff5555); }
      else detonate(p, at);
      kill(i); continue;
    }
    if (wh) {
      const nrm = wh.object.userData.ground ? new V3(0, 1, 0) : wh.face.normal.clone();
      const at = wh.point.clone().addScaledVector(nrm, .15);
      if (p.fuse != null) { // 튕기는 폭탄
        p.pos.copy(at); const vn = nrm.clone().multiplyScalar(p.vel.dot(nrm)); p.vel.sub(vn.multiplyScalar(1.6)).multiplyScalar(.45);
        if (p.vel.length() < 2 && nrm.y > .7) { p.rest = true; p.vel.set(0, 0, 0); }
        p.mesh.position.copy(p.pos); continue;
      }
      if (p.kind === 'arrow') { impact(at, 0xdddddd); fadeMesh(p.mesh, 2); projs.splice(i, 1); continue; }
      if (p.kind === 'throw' && p.w.fx === 'blade') { impact(at, 0xdddddd); kill(i); continue; }
      detonate(p, at); kill(i); continue;
    }
    p.pos.copy(next); p.mesh.position.copy(p.pos);
    if (p.kind === 'arrow') p.mesh.lookAt(p.pos.clone().add(p.vel));
    if (p.kind === 'rocket' && rand() < .6) puff(p.pos, 0xbbbbbb, .25, .5);
  }
  function kill(i) { scene.remove(projs[i].mesh); projs.splice(i, 1); }
}
function segDist(a, b, c) { const ab = b.clone().sub(a), t = clamp(c.clone().sub(a).dot(ab) / Math.max(ab.lengthSq(), 1e-6), 0, 1); return a.clone().addScaledVector(ab, t).distanceTo(c); }
function detonate(p, at) {
  const o = p.owner, w = p.w;
  if (!w.throwable) { explode(at, w.splash || 4, w.dmg, o, w); if (w.arch === 'rk') blastBuildings(at, w.breaker ? 3.6 : 2.5); if (w.fx) for (const e of ents) if (e.alive && e.team !== o.team && e.pos.distanceTo(at) < (w.splash || 4)) applyFx(e, w, o); return; }
  const f = w.fx;
  const gy = groundAt(at.x, at.z, at.y + .3, .1);
  const floor = new V3(at.x, Math.max(gy, Math.min(at.y, gy + .1)), at.z);
  if (f === 'frag' || f === 'sticky') explode(at, 5.5, 75, o, w);
  else if (f === 'bigfrag') explode(at, 7.5, 100, o, w);
  else if (f === 'cluster') { explode(at, 4, 45, o, w); for (let k = 0; k < 4; k++) { const a = k * TAU / 4; setTimeout(() => M && M.phase === 'fight' && explode(at.clone().add(new V3(Math.cos(a) * 3, 0, Math.sin(a) * 3)), 3, 35, o, w), 350 + k * 120); } }
  else if (f === 'shock') { explode(at, 6, 40, o, w, 0x4f8cff); for (const e of ents) if (e.alive && e.team !== o.team) { const d = e.pos.distanceTo(at); if (d < 6) { e.knock.add(e.pos.clone().sub(at).setY(0).normalize().multiplyScalar(14)); e.vy = 7; e.onGround = false; } } }
  else if (f === 'ice' || f === 'snow') { const r = f === 'ice' ? 5 : 3; ring(at, r, 0x8fe3ff); for (const e of ents) if (e.alive && e.team !== o.team && e.pos.distanceTo(at) < r) { damage(e, f === 'ice' ? 20 : 15, o, w, false); e.slowT = f === 'ice' ? 3 : 1.8; } sfx('boom', .5); }
  else if (f === 'flash') { ring(at, 12, 0xffffff); for (const e of ents) if (e.alive && e.team !== o.team && e.pos.distanceTo(at) < 13) { if (e.isPlayer) { const to = at.clone().sub(camera.position).normalize(); if (to.dot(camDir()) > .2) flashScreen(1); } else e.blindT = 2.6; } sfx('boom', .4); }
  else if (f === 'smoke') { const g = new THREE.Group(); for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(SPH, new THREE.MeshLambertMaterial({ color: 0xd9dde2, transparent: true, opacity: .85 })); m.scale.setScalar(2 + rand() * 1.4); m.position.set((rand() - .5) * 4, 1.5 + rand() * 1.5, (rand() - .5) * 4); g.add(m); } g.position.copy(floor); scene.add(g); zones.push({ type: 'smoke', pos: floor.clone().setY(floor.y + 2), r: 4.2, t: 9, mesh: g, owner: o }); }
  else if (f === 'fire') { const col = w.name === '독가스탄' ? 0x7bd84a : w.name === '벌집' ? 0xffc21c : 0xff6a1c; const m = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, .15, 20), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .55 })); m.position.copy(floor).setY(floor.y + .08); scene.add(m); zones.push({ type: 'fire', pos: floor.clone(), r: 4, t: 5, mesh: m, owner: o, w, col }); }
  else if (f === 'hole') { const m = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0x1a0633 })); m.scale.setScalar(.8); m.position.copy(floor).setY(floor.y + 1.2); scene.add(m); zones.push({ type: 'hole', pos: m.position.clone(), r: 9, t: 2.2, mesh: m, owner: o, w }); }
  else if (f === 'mine') { const m = new THREE.Mesh(new THREE.CylinderGeometry(.4, .45, .15, 12), new THREE.MeshLambertMaterial({ color: 0x333333, emissive: 0x440000 })); m.position.copy(floor).setY(floor.y + .08); scene.add(m); zones.push({ type: 'mine', pos: floor.clone(), r: 2.3, t: 30, arm: 1, mesh: m, owner: o, w }); }
  else if (f === 'jump') { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .2, 16), new THREE.MeshLambertMaterial({ color: 0x3bd16f, emissive: 0x0a4a1a })); m.position.copy(floor).setY(floor.y + .1); scene.add(m); zones.push({ type: 'jump', pos: floor.clone(), r: 1.3, t: 20, mesh: m, owner: o }); }
  else if (f === 'tele') { if (o.alive) { const back = p.vel.clone().setY(0); if (back.lengthSq() > 0) back.normalize(); let tx = at.x - back.x * .8, tz = at.z - back.z * .8; tx = clamp(tx, -HALF + 1, HALF - 1); tz = clamp(tz, -HALF + 1, HALF - 1); let ty = groundAt(tx, tz, at.y + 1); if (!collides(tx, ty, tz, 1.8)) { o.pos.set(tx, ty, tz); o.vy = 0; ring(o.pos.clone(), 2, 0x2fd3c9); } } }
}
function explode(at, r, dmg, owner, w, col = 0xffa21c) {
  sfx('boom', soundVol(at));
  const m = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .8 }));
  m.position.copy(at); m.scale.setScalar(.5); scene.add(m);
  fx.push({ mesh: m, t: .45, max: .45, grow: r });
  for (let k = 0; k < 8; k++) puff(at, 0x666666, .6, 1.2);
  for (const e of ents) {
    if (!e.alive || e.team === owner.team) continue;
    const d = entCenter(e).distanceTo(at);
    if (d < r) { damage(e, dmg * (1 - d / r * .6), owner, w, false); e.knock.add(e.pos.clone().sub(at).setY(0).normalize().multiplyScalar(6)); }
  }
  if (player.alive && camera.position.distanceTo(at) < r * 2.5) shake = Math.max(shake, .25);
}
function updateZones(dt) {
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i]; z.t -= dt;
    if (z.type === 'fire') { z.mesh.material.opacity = .35 + Math.sin(performance.now() / 90) * .15; if (rand() < .5) puff(z.pos.clone().add(new V3((rand() - .5) * 6, .2, (rand() - .5) * 6)), z.col, .3, .8); for (const e of ents) if (e.alive && e.team !== z.owner.team && Math.hypot(e.pos.x - z.pos.x, e.pos.z - z.pos.z) < z.r && Math.abs(e.pos.y - z.pos.y) < 2) damage(e, 14 * dt, z.owner, z.w, false, true); }
    else if (z.type === 'hole') { z.mesh.rotation.y += dt * 5; z.mesh.scale.setScalar(.8 + (2.2 - z.t) * .5); for (const e of ents) if (e.alive && e.team !== z.owner.team) { const d = e.pos.distanceTo(z.pos); if (d < z.r && d > .5) e.knock.add(z.pos.clone().sub(e.pos).setY(0).normalize().multiplyScalar(30 * dt)); } if (z.t <= 0) explode(z.pos, 5, 60, z.owner, z.w, 0x9b4dff); }
    else if (z.type === 'mine') { z.arm -= dt; if (z.arm <= 0) { z.mesh.material.emissive.setHex(Math.sin(performance.now() / 120) > 0 ? 0xaa0000 : 0x220000); for (const e of ents) if (e.alive && e.team !== z.owner.team && e.pos.distanceTo(z.pos) < z.r) { explode(z.pos.clone().setY(z.pos.y + .5), 5, 80, z.owner, z.w); z.t = 0; break; } } }
    else if (z.type === 'jump') { for (const e of ents) if (e.alive && e.onGround && Math.hypot(e.pos.x - z.pos.x, e.pos.z - z.pos.z) < z.r && Math.abs(e.pos.y - z.pos.y) < .6) { e.vy = 16; e.onGround = false; if (e.isPlayer) sfx('star', .6); } }
    else if (z.type === 'smoke' && z.t < 1.5) z.mesh.children.forEach(m => m.material.opacity = Math.max(0, z.t / 1.5) * .85);
    if (z.t <= 0) { scene.remove(z.mesh); zones.splice(i, 1); }
  }
}

/* ---------- 이펙트 ---------- */
let shake = 0;
const tracerMats = {};
function tracer(a, b, col) {
  const geo = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]);
  const m = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .9 }));
  scene.add(m); fx.push({ mesh: m, t: .08, max: .08, line: true });
}
const puffMats = {};
function puff(at, col, size, life) {
  if (fx.length > 200) return;
  const m = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .8 }));
  m.position.copy(at); m.scale.setScalar(size); scene.add(m);
  fx.push({ mesh: m, t: life, max: life, vel: new V3((rand() - .5) * 2, 1 + rand() * 1.5, (rand() - .5) * 2) });
}
function impact(at, col) { if (fx.length > 200) return; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: col, transparent: true })); m.position.copy(at); m.scale.setScalar(.07); scene.add(m); fx.push({ mesh: m, t: .3, max: .3, vel: new V3((rand() - .5) * 5, rand() * 4, (rand() - .5) * 5) }); } }
function muzzleFlash(at) { const m = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true })); m.position.copy(at); m.scale.setScalar(.1); scene.add(m); fx.push({ mesh: m, t: .05, max: .05 }); }
function ring(at, r, col) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .08, 6, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true })); m.rotation.x = Math.PI / 2; m.position.copy(at).setY(at.y + .3); scene.add(m); fx.push({ mesh: m, t: .5, max: .5, grow: r }); }
function fadeMesh(m, t) { fx.push({ mesh: m, t, max: t, keep: true }); }
function updateFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t -= dt; const k = Math.max(0, f.t / f.max);
    if (f.vel) { f.mesh.position.addScaledVector(f.vel, dt); f.vel.y -= (f.heavy ? 22 : 6) * dt; if (f.heavy) { f.mesh.rotation.x += dt * 4; if (f.mesh.position.y < .2) { f.mesh.position.y = .2; f.vel.multiplyScalar(.4); f.vel.y = Math.abs(f.vel.y) * .3; } } }
    if (f.grow) f.mesh.scale.setScalar(f.grow * (1 - k * .8));
    if (f.mesh.material && f.mesh.material.transparent) f.mesh.material.opacity = k * .9;
    if (f.t <= 0) { scene.remove(f.mesh); if (f.mesh.geometry && f.line) f.mesh.geometry.dispose(); if (f.mesh.material && !f.keep) f.mesh.material.dispose(); fx.splice(i, 1); }
  }
}
function flashScreen(a) { const f = $('#flash'); f.style.transition = 'none'; f.style.opacity = a; requestAnimationFrame(() => { f.style.transition = 'opacity 2.2s'; f.style.opacity = 0; }); }
function soundVol(at) { return clamp(1 - camera.position.distanceTo(at) / 70, 0, 1); }
function popText(e, txt, col) {
  const d = document.createElement('div'); d.textContent = txt; d.style.color = col; $('#dmg').appendChild(d);
  dmgNums.push({ el: d, pos: new V3(e.pos.x + (rand() - .5) * .6, e.pos.y + 2.4, e.pos.z + (rand() - .5) * .6), t: .8 });
}
function updateDmgNums(dt) {
  for (let i = dmgNums.length - 1; i >= 0; i--) {
    const n = dmgNums[i]; n.t -= dt; n.pos.y += dt * 1.2;
    const p = n.pos.clone().project(camera);
    if (p.z > 1 || n.t <= 0) { if (n.t <= 0) { n.el.remove(); dmgNums.splice(i, 1); } else n.el.style.display = 'none'; continue; }
    n.el.style.display = ''; n.el.style.left = ((p.x + 1) / 2 * innerWidth) + 'px'; n.el.style.top = ((1 - p.y) / 2 * innerHeight) + 'px'; n.el.style.opacity = Math.min(1, n.t * 2);
  }
}

/* ---------- 데미지/킬 ---------- */
let hitmT = null;
function damage(e, amt, src, w, head, quiet) {
  if (!e.alive || !M || M.phase !== 'fight') return;
  if (e.shieldT > 0) amt *= .3;
  e.hp -= amt;
  if (src && src.isPlayer && !quiet) {
    popText(e, Math.round(amt), head ? '#ffd000' : '#ffffff');
    const h = $('#hitm'); h.className = 'hud' + (head ? ' head' : ''); h.style.opacity = 1; clearTimeout(hitmT); hitmT = setTimeout(() => h.style.opacity = 0, 120);
    sfx(head ? 'head' : 'hit');
  }
  if (e.isPlayer) { const h = $('#hurt'); h.style.opacity = .8; setTimeout(() => h.style.opacity = 0, 160); }
  if (!e.isPlayer && src && e.team !== src.team && !e.target) e.target = src;
  if (e.hp <= 0) die(e, src, w);
}
function die(e, src, w) {
  e.alive = false; e.hp = 0;
  if (src && src !== e) { src.kills++; }
  feed(src, e, w);
  if (e.mesh) e.dieT = .01;
  if (src && src.isPlayer) {
    M.kills++; save.kills++; sfx('kill');
    save.wkills[w.name] = (save.wkills[w.name] || 0) + 1;
    if (save.wkills[w.name] >= 5 && !save.xp[w.name]) { save.xp[w.name] = true; M.newXP.push(w.name); toast(`${w.name} 경험치 래핑 획득!`); }
    persist();
  }
  if (e.isPlayer) { $('#dead').hidden = false; aiming = false; }
  checkRound();
}
function feed(a, b, w) {
  const d = document.createElement('div');
  const nm = e => `<span style="color:${TEAMCSS[e.team]}">${esc(e.name)}</span>`;
  d.innerHTML = a && a !== b ? `${nm(a)} <small>[${esc(w ? w.name : '')}]</small> ${nm(b)}` : `${nm(b)} 쓰러짐`;
  const k = $('#killfeed'); k.prepend(d); while (k.children.length > 5) k.lastChild.remove();
  setTimeout(() => d.remove(), 4500);
}
function aliveTeams() { const s = new Set(); for (const e of ents) if (e.alive) s.add(e.team); return s; }
function checkRound() {
  if (M.phase !== 'fight') return;
  const s = aliveTeams();
  if (s.size <= 1) endRound(s.size ? [...s][0] : -1);
}
function endRound(winner) {
  M.phase = 'roundEnd'; M.t = 3;
  if (winner >= 0) M.wins[winner]++;
  if (winner === 0) { M.roundsWon++; sfx('star'); }
  const champ = M.wins.findIndex(v => v >= 3);
  $('#banner').innerHTML = winner < 0 ? '무승부!' : winner === 0 ? `라운드 승리!<small>${M.wins.join(' : ')}</small>` : `${TEAMN[winner]} 라운드 승리<small>${M.wins.join(' : ')}</small>`;
  if (champ >= 0) M.champ = champ;
  renderTopbar();
}
function endMatch() {
  M.phase = 'over'; M.over = true;
  if (document.exitPointerLock) document.exitPointerLock();
  firing = aiming = false;
  const win = M.champ === 0;
  const base = win ? 30 : 10, kill = M.kills * 3, rounds = M.roundsWon * 2, total = base + kill + rounds;
  save.stars += total; if (win) save.wins++; else save.losses++; persist();
  $('#lockhint').hidden = true; $('#banner').textContent = '';
  showOverlay(`<div class="card"><h2 class="${win ? '' : 'lose'}">${win ? '승리!' : '패배'}</h2>
  <p style="margin:0 0 10px;color:#5a6a95">${esc(M.mode.label)} · ${esc(M.theme.name)} · 라운드 ${M.wins.join(' : ')}</p>
  <div style="text-align:left;background:#f3f6ff;border-radius:14px;padding:10px 14px;margin-bottom:12px">
   <div class="row" style="justify-content:space-between"><span>${win ? '승리 보너스' : '참가 보너스'}</span><b>★ ${base}</b></div>
   <div class="row" style="justify-content:space-between"><span>내 킬 ${M.kills}번</span><b>★ ${kill}</b></div>
   <div class="row" style="justify-content:space-between"><span>이긴 라운드 ${M.roundsWon}</span><b>★ ${rounds}</b></div>
   <div class="row" style="justify-content:space-between;font-size:20px;color:var(--blue)"><span>받은 별</span><b>★ ${total}</b></div>
  </div>
  ${M.newXP.length ? `<p>새 경험치 래핑: ${M.newXP.map(esc).join(', ')}</p>` : ''}
  <div class="row" style="justify-content:center"><button class="btn gray" id="ovLobby">로비로</button><button class="btn" id="ovAgain">한 판 더!</button></div></div>`);
  $('#ovLobby').onclick = () => { $('#overlay').hidden = true; leaveMatch(); };
  $('#ovAgain').onclick = () => { $('#overlay').hidden = true; findMatch(); };
}
function leaveMatch() {
  if (document.exitPointerLock) document.exitPointerLock();
  M = null; firing = aiming = false;
  ents.forEach(e => e.mesh && scene.remove(e.mesh));
  [...projs, ...zones, ...fx].forEach(o => o.mesh && scene.remove(o.mesh)); projs = []; zones = []; fx = [];
  dmgNums.forEach(n => n.el.remove()); dmgNums = [];
  $('#killfeed').innerHTML = ''; $('#banner').textContent = '';
  $('#game').hidden = true; $('#lobby').hidden = false; $('#lockhint').hidden = true;
  persist(); showTab(curTab);
}

/* =================== 이동 =================== */
const GRAV = 25;
function moveEnt(e, dx, dz, dt) {
  const h = e.slideT > 0 ? 1.0 : 1.8;
  const kx = e.knock.x * dt, kz = e.knock.z * dt;
  e.knock.multiplyScalar(Math.max(0, 1 - 6 * dt));
  dx += kx; dz += kz;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .3));
  let blocked = false;
  for (let s = 0; s < steps; s++) {
    const sx = dx / steps, sz = dz / steps;
    if (!collides(e.pos.x + sx, e.pos.y, e.pos.z, h)) e.pos.x += sx; else blocked = true;
    if (!collides(e.pos.x, e.pos.y, e.pos.z + sz, h)) e.pos.z += sz; else blocked = true;
  }
  e.pos.x = clamp(e.pos.x, -HALF + .5, HALF - .5); e.pos.z = clamp(e.pos.z, -HALF + .5, HALF - .5);
  const L = ladderAt(e.pos.x, e.pos.y, e.pos.z, .41);
  e.onLadder = !!L;
  if (L) e.vy = (e.climbIn || 0) > .3 ? 5.2 : (e.onGround ? 0 : -2.5);
  else e.vy -= GRAV * dt;
  const ny = e.pos.y + e.vy * dt;
  const gy = groundAt(e.pos.x, e.pos.z, e.pos.y);
  if (ny <= gy) { e.pos.y = gy; if (e.vy < -2 && e.isPlayer) shake = Math.max(shake, .05); e.vy = 0; e.onGround = true; }
  else {
    if (e.vy > 0 && collides(e.pos.x, ny, e.pos.z, h)) e.vy = 0; else e.pos.y = ny;
    e.onGround = e.pos.y - gy < .05;
  }
  return blocked;
}

/* =================== 플레이어 갱신 =================== */
function updatePlayer(dt, canMove) {
  const p = player;
  p.yaw -= look.dx * SENS * (aiming ? .55 : 1); p.pitch -= look.dy * SENS * (aiming ? .55 : 1); look.dx = look.dy = 0;
  p.pitch = clamp(p.pitch, -1.45, 1.45);
  if (!p.alive) return;
  let ix = joy.x, iz = joy.y;
  if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  const fwx = -Math.sin(p.yaw), fwz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
  let wx = fwx * -iz + rx * ix, wz = fwz * -iz + rz * ix;
  if (!canMove) { wx = wz = 0; jumpReq = slideReq = false; }
  const w = curW();
  let speed = 8 * (aiming ? .6 : 1) * (p.slowT > 0 ? .55 : 1) * (w.arch === 'lmg' || w.arch === 'rk' ? .9 : 1) * (w.melee ? 1.12 : 1);
  p.slideCd -= dt;
  if (slideReq) { slideReq = false; const wl = Math.hypot(wx, wz); if (p.onGround && p.slideT <= 0 && p.slideCd <= 0 && wl > .2) { p.slideT = .7; p.slideCd = 1; p.slideDir.set(wx / wl, 0, wz / wl); sfx('swing', .5); } }
  let vx, vz;
  if (p.slideT > 0) { p.slideT -= dt; const s = 6 + 11 * (p.slideT / .7); vx = p.slideDir.x * s; vz = p.slideDir.z * s; }
  else { vx = wx * speed; vz = wz * speed; }
  p.climbIn = canMove && (iz < -.3 || keys.Space) ? 1 : 0;
  if (jumpReq) { jumpReq = false; if (p.onGround && !p.onLadder) { p.vy = 9; p.onGround = false; if (p.slideT > 0) { p.slideT = 0; p.knock.add(p.slideDir.clone().multiplyScalar(6)); } } }
  moveEnt(p, vx * dt, vz * dt, dt);
  p.eye += ((p.slideT > 0 ? .95 : 1.6) - p.eye) * Math.min(1, dt * 14);
  p.fireCd -= dt;
  if (firing && canMove) playerFire();
  if (vm) vm.bob += Math.hypot(vx, vz) * dt * (p.onGround ? 1 : 0);
}
function updateCamera(dt) {
  const p = player;
  let target = p;
  if (!p.alive) { // 관전
    target = ents.find(e => e.alive && e.team === 0) || ents.find(e => e.alive);
  }
  const w = curW();
  const wantFov = aiming && p.alive ? (w.zoom ? 22 : w.melee || w.throwable ? 75 : 55) : 75;
  camera.fov += (wantFov - camera.fov) * Math.min(1, dt * 14); camera.updateProjectionMatrix();
  const scoped = aiming && w.zoom && p.alive;
  const tp = view3 && p.alive && !scoped;
  if (p.alive || !target) {
    camera.position.set(p.pos.x, p.pos.y + p.eye, p.pos.z);
    camera.rotation.set(p.pitch, p.yaw, 0);
    if (tp) { // 3인칭: 어깨 뒤에서
      const eye = camera.position.clone(), d = camDir(tmpV), rgt = new V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
      const want = eye.clone().addScaledVector(d, aiming ? -2 : -3.4).addScaledVector(rgt, .8).add(new V3(0, .35, 0));
      const off = want.clone().sub(eye), len = off.length(); off.divideScalar(len);
      ray.set(eye, off); ray.far = len + .3; const h = ray.intersectObjects(worldMeshes, false)[0];
      camera.position.copy(h ? eye.addScaledVector(off, Math.max(.2, h.distance - .35)) : want);
    }
  } else {
    const back = new V3(Math.sin(target.yaw), 0, Math.cos(target.yaw)).multiplyScalar(5);
    const want = target.pos.clone().add(back).setY(target.pos.y + 3.2);
    camera.position.lerp(want, Math.min(1, dt * 5));
    camera.lookAt(target.pos.x, target.pos.y + 1.5, target.pos.z);
  }
  if (shake > 0) { camera.position.x += (rand() - .5) * shake; camera.position.y += (rand() - .5) * shake; shake = Math.max(0, shake - dt); }
  if (p.mesh) {
    p.mesh.visible = tp;
    if (p.alive) { p.mesh.position.copy(p.pos); p.mesh.rotation.set(0, p.yaw, 0); const sp = Math.hypot(p.vel.x, p.vel.z); p.walk = (p.walk || 0) + sp * dt * 2.2; const sw = Math.sin(p.walk) * Math.min(1, sp / 4) * .8; p.legL.rotation.x = sw; p.legR.rotation.x = -sw; p.armR.rotation.x = 1.45 + p.pitch * .8; }
  }
  const sd = scoped ? 'block' : 'none'; if (HUDC.scope.style.display !== sd) HUDC.scope.style.display = sd;
  const cd = scoped || !p.alive ? 'none' : ''; if (crossEl.style.display !== cd) crossEl.style.display = cd;
  const fd = p.shieldT > 0 ? 'block' : 'none'; if (HUDC.shield.style.display !== fd) HUDC.shield.style.display = fd;
  // 조준선 벌어짐: 무기 퍼짐 + 이동 + 공중 + 반동
  if (p.alive && !scoped) {
    const mv = Math.hypot(p.vel.x, p.vel.z) > 2, sp = w.melee || w.throwable ? 0 : (aiming ? (w.aimSpread != null ? w.aimSpread : w.spread * .35) : w.spread) || 0;
    const want = 3 + sp * 230 + (mv ? 5 : 0) + (p.onGround ? 0 : 7) + (vm ? vm.recoil * 90 : 0);
    crossGap += (want - crossGap) * Math.min(1, dt * 12);
    crossEl.style.setProperty('--g', crossGap.toFixed(1) + 'px');
  }
  if (vm) {
    vm.g.visible = p.alive && !scoped && !tp;
    const ads = aiming && !w.melee && !w.throwable && w.arch !== 'rk' && w.arch !== 'lmg';
    const base = w.melee ? (w.name === '주먹' || w.name === '너클' ? [.24, -.3, -.5] : [.3, -.35, -.6]) : ads ? [0, -.14, -.42] : [.26, -.26, -.55];
    vm.recoil = Math.max(0, vm.recoil - dt * .6); vm.swing = Math.max(0, vm.swing - dt); vm.draw = Math.max(0, vm.draw - dt);
    const bob = Math.sin(vm.bob * 1.4) * (ads ? .003 : .015);
    vm.g.position.set(base[0] + bob, base[1] + Math.abs(Math.cos(vm.bob * 1.4)) * (ads ? .002 : .012) - vm.draw * .8, base[2] + vm.recoil);
    vm.g.rotation.set((w.melee && w.name !== '주먹' && w.name !== '너클' ? .9 : 0) + vm.recoil * 2 - Math.sin(vm.swing * 12) * (w.melee ? .9 : .5), 0, w.melee ? Math.sin(vm.swing * 12) * .4 : 0);
    if (w.melee && (w.name === '주먹' || w.name === '너클')) { const k = Math.sin(vm.swing * 12.5); vm.g.children.forEach((c, i) => c.position.z = (i === 0 || i === 2) ? -k * .25 : 0); }
  }
}

let view3 = !!save.view3, crossGap = 6, crossBase = 'hud';
const crossEl = $('#cross'), HUDC = { scope: $('#scope'), shield: $('#shieldfx') };
function toggleView() { view3 = !view3; save.view3 = view3; persist(); const b = $('#bView'); if (b) b.classList.toggle('on', view3); toast(view3 ? '3인칭 시점' : '1인칭 시점'); }
/* =================== 봇 =================== */
function los(a, b, maxD) {
  const d = b.clone().sub(a), len = d.length();
  if (len > (maxD || 200)) return false;
  for (const z of zones) if (z.type === 'smoke' && segDist(a, b, z.pos) < z.r) return false;
  ray.set(a, d.divideScalar(len)); ray.far = len;
  const h = ray.intersectObjects(worldMeshes, false);
  return h.length === 0;
}
function updateBot(b, dt, canMove) {
  const D = M.diff;
  b.fireCd -= dt; b.thinkT -= dt; b.blindT -= dt; b.reactT -= dt;
  if (b.thinkT <= 0) {
    b.thinkT = .22 + rand() * .12;
    let best = null, bs = 1e9, bv = false;
    const eye = b.pos.clone().setY(b.pos.y + 1.6);
    for (const e of ents) {
      if (!e.alive || e.team === b.team) continue;
      const d = e.pos.distanceTo(b.pos);
      const vis = b.blindT <= 0 && los(eye, e.pos.clone().setY(e.pos.y + 1.4), 120);
      const sc = d - (vis ? 40 : 0) - (e === b.target ? 5 : 0);
      if (sc < bs) { bs = sc; best = e; bv = vis; }
    }
    if (best !== b.target || (bv && !b.vis)) b.reactT = D.react * (.7 + rand() * .6);
    b.target = best; b.vis = bv;
    if (rand() < .12) b.strafe *= -1;
  }
  const t = b.target && b.target.alive ? b.target : null;
  let mx = 0, mz = 0;
  if (t) {
    const dx = t.pos.x - b.pos.x, dz = t.pos.z - b.pos.z, d = Math.hypot(dx, dz) || 1;
    const want = Math.atan2(-dx, -dz);
    let diff = want - b.yaw; while (diff > Math.PI) diff -= TAU; while (diff < -Math.PI) diff += TAU;
    b.yaw += clamp(diff, -6 * dt, 6 * dt);
    const pref = b.w.pref || 15, ux = dx / d, uz = dz / d;
    if (!b.vis || d > pref) { mx = ux; mz = uz; if (b.vis) { mx += -uz * b.strafe * .5; mz += ux * b.strafe * .5; } }
    else if (d < pref * .45) { mx = -ux * .6 - uz * b.strafe; mz = -uz * .6 + ux * b.strafe; }
    else { mx = -uz * b.strafe; mz = ux * b.strafe; }
    if (b.vis && b.reactT <= 0 && b.fireCd <= 0 && canMove) {
      if (d < 2.4) { b.fireCd = .7; damage(t, 20 * D.dmg, b, WMAP['주먹'], false); }
      else if (d < b.w.range) botShoot(b, t, d);
    }
    if (b.vis && canMove && b.throws > 0 && d > 9 && d < 24 && rand() < dt * .05) {
      b.throws--; const g = WMAP['수류탄'], T = .9, ty = t.pos.y + .5 - (b.pos.y + 1.6);
      const v = new V3(dx / T, (ty + .5 * 20 * T * T) / T, dz / T);
      spawnProj(b, g, b.pos.clone().setY(b.pos.y + 1.6), v);
    }
  } else { mx = -b.pos.x; mz = -b.pos.z; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l; }
  if (b.unstuckT > 0) { b.unstuckT -= dt; mx = b.ux; mz = b.uz; }
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  if (!canMove) mx = mz = 0;
  b.climbIn = (t && t.pos.y > b.pos.y + 1.2) || b.unstuckT > 0 ? 1 : 0;
  const sp = 6.2 * (b.slowT > 0 ? .5 : 1);
  const before = b.pos.clone();
  moveEnt(b, mx * sp * dt, mz * sp * dt, dt);
  const moved = Math.hypot(b.pos.x - before.x, b.pos.z - before.z);
  if (canMove && l > .3 && moved < sp * dt * .25) { b.stuckT += dt; } else b.stuckT = Math.max(0, b.stuckT - dt);
  if (b.stuckT > .35) {
    b.stuckT = 0; b.unstuckT = .7 + rand() * .5;
    const s = rand() < .5 ? 1 : -1; b.ux = -mz * s; b.uz = mx * s;
    if (b.onGround && rand() < .6) b.vy = 9;
  }
  if (b.slowT > 0) b.slowT -= dt;
  // 애니메이션
  const spd = moved / Math.max(dt, 1e-4);
  b.walk = (b.walk || 0) + spd * dt * 2.2;
  const sw = Math.sin(b.walk) * Math.min(1, spd / 4) * .8;
  b.legL.rotation.x = sw; b.legR.rotation.x = -sw;
  b.mesh.position.copy(b.pos); b.mesh.rotation.y = b.yaw;
}
function botShoot(b, t, d) {
  const D = M.diff, w = b.w;
  b.fireCd = w.rate * D.rateMul * (w.arch === 'sn' ? 1.5 : 1);
  const pel = w.pellets || 1;
  let p = D.acc * (1 - Math.min(d / w.range, 1) * .5);
  if (pel > 1) p *= d < 9 ? .9 : .35;
  const tsp = Math.hypot(t.vel.x, t.vel.z);
  if (tsp > 4) p *= .75; if (t.slideT > 0) p *= .55; if (!t.onGround) p *= .8;
  if (t.isPlayer && t.shieldT > 0) p *= 1;
  const gunPos = b.pos.clone().add(new V3(-Math.sin(b.yaw) * .9 + Math.cos(b.yaw) * .68, 1.55, -Math.cos(b.yaw) * .9 - Math.sin(b.yaw) * .68));
  let hits = 0;
  for (let i = 0; i < pel; i++) if (rand() < p) hits++;
  const to = entCenter(t).clone();
  if (hits) { damage(t, w.dmg * D.dmg * hits * (w.arch === 'sn' ? .8 : 1), b, w, false); applyFx(t, w, b); }
  else to.add(new V3((rand() - .5) * 3, (rand() - .2) * 2, (rand() - .5) * 3));
  tracer(gunPos, to, 0xffe9a0);
  sfx('shot', soundVol(b.pos) * .55);
}

/* =================== HUD =================== */
function renderTopbar() {
  if (!M) return;
  const parts = [];
  for (let t = 0; t < M.mode.teams; t++) {
    const dots = ents.filter(e => e.team === t).map(e => `<i class="${e.alive ? '' : 'dead'}"></i>`).join('');
    parts.push(`<div class="tpill" style="color:${TEAMCSS[t]}"><b style="color:#fff">${M.wins[t]}</b>${dots}</div>`);
    if (t === 0) parts.push(`<div id="timer">${fmtT(M.timer)}</div>`);
  }
  $('#topbar').innerHTML = parts.join('');
}
function fmtT(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
let hudT = 0, lastHp = -1;
function updateHUD(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = .1;
  const hp = Math.max(0, Math.round(player.hp));
  if (hp !== lastHp) { lastHp = hp; $('#hpbar').style.width = hp + '%'; $('#hptxt').textContent = hp; $('#hpbar').style.background = hp > 50 ? 'linear-gradient(#5ff28a,#1fbf55)' : hp > 25 ? 'linear-gradient(#ffd75f,#f0a91c)' : 'linear-gradient(#ff7b7b,#e5484d)'; }
  renderTopbar();
  // 조준선이 적 위에 있으면 빨갛게
  if (player.alive) { ray.set(camera.position, camDir(tmpV)); ray.far = curW().melee ? 4 : curW().range || 200; const h = ray.intersectObjects(rayTargets, false); let en = false; for (const x of h) { const e = x.object.userData.ent; if (e === player) continue; en = !!(e && e.alive && e.team !== player.team); break; } const c = crossBase + (en ? ' enemy' : ''); if (crossEl.className !== c) crossEl.className = c; }
  // 미니맵
  const mc = $('#minimap'), x = mc.getContext('2d');
  x.clearRect(0, 0, 110, 110); if (minimapBase) x.drawImage(minimapBase, 0, 0);
  const toM = v => (v + HALF) / (HALF * 2) * 110;
  for (const e of ents) { if (!e.alive || e.isPlayer) continue; x.fillStyle = TEAMCSS[e.team]; x.beginPath(); x.arc(toM(e.pos.x), toM(e.pos.z), 3.2, 0, TAU); x.fill(); }
  if (player.alive) { x.save(); x.translate(toM(player.pos.x), toM(player.pos.z)); x.rotate(-player.yaw); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -6); x.lineTo(4, 4); x.lineTo(-4, 4); x.closePath(); x.fill(); x.restore(); }
}

/* =================== 메인 루프 =================== */
let last = performance.now(); const lobbyEl = $('#lobby');
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(.05, (now - last) / 1000); last = now;
  if (M && !gameEl.hidden) {
    try { stepGame(dt); } catch (err) { console.error(err); }
    adaptRes(dt);
    renderer.clear(); renderer.render(scene, camera); renderer.clearDepth(); if (vm && vm.g.visible) renderer.render(vmScene, vmCam);
  } else if (!lobbyEl.hidden) renderPreview(dt);
}
function stepGame(dt) {
  if (M.phase === 'count') {
    M.t -= dt; $('#banner').innerHTML = `${Math.ceil(M.t)}<small>라운드 ${M.round} · ${esc(M.theme.name)}</small>`;
    if (M.t <= 0) { M.phase = 'fight'; $('#banner').innerHTML = '시작!'; setTimeout(() => { if (M && M.phase === 'fight') $('#banner').textContent = ''; }, 700); }
  } else if (M.phase === 'fight') {
    M.timer -= dt;
    if (M.timer <= 0) { // 시간 초과: 남은 체력 합이 큰 팀 승리
      const sum = new Array(M.mode.teams).fill(0); for (const e of ents) if (e.alive) sum[e.team] += e.hp;
      const mx = Math.max(...sum), win = sum.filter(v => v === mx).length > 1 ? -1 : sum.indexOf(mx);
      endRound(win);
    }
  } else if (M.phase === 'roundEnd') {
    M.t -= dt;
    if (M.t <= 0) { if (M.champ != null) { endMatch(); return; } startRound(); }
  }
  const canMove = M.phase === 'fight';
  for (const e of ents) { e.prev.copy(e.pos); }
  updatePlayer(dt, canMove);
  for (const e of ents) {
    if (e.isPlayer) { if (e.slowT > 0) e.slowT -= dt; }
    else if (e.alive) updateBot(e, dt, canMove);
    else if (e.mesh && e.dieT > 0 && e.dieT < 1) { e.dieT += dt * 2.5; e.mesh.rotation.x = -Math.min(1, e.dieT) * Math.PI / 2; e.mesh.position.y = e.pos.y + .25 * Math.min(1, e.dieT); if (e.dieT >= 1) { e.dieT = 1; setTimeout(() => { if (!e.alive && e.mesh) e.mesh.visible = false; }, 1500); } }
    if (e.alive) {
      e.shieldT -= dt;
      if (e.burnT > 0) { e.burnT -= dt; damage(e, 9 * dt, e.burnOwner, e.burnW || WMAP['화염방사기'], false, true); if (rand() < .3) puff(e.pos.clone().setY(e.pos.y + 1), 0xff7a1c, .2, .5); }
    }
    e.vel.copy(e.pos).sub(e.prev).divideScalar(Math.max(dt, 1e-4));
  }
  if (canMove || M.phase === 'roundEnd') { updateProjs(dt); updateZones(dt); }
  updateFx(dt); updateCamera(dt); updateDmgNums(dt); updateHUD(dt);
}
requestAnimationFrame(frame);

/* =================== 로비 =================== */
let curTab = 'play', arsenalSlot = 'main', shopFilter = 'all', wrapWeapon = null, pvModel = null, pvSpin = 0;
let pvRenderer = null, pvScene = null, pvCam = null, pvCanvas = null;
function ensurePreview() {
  if (pvRenderer) return;
  pvCanvas = document.createElement('canvas'); pvCanvas.className = 'pv';
  pvRenderer = new THREE.WebGLRenderer({ canvas: pvCanvas, antialias: true, alpha: true });
  pvRenderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  pvScene = new THREE.Scene(); pvScene.add(new THREE.HemisphereLight(0xffffff, 0x8899bb, 1)); const l = new THREE.DirectionalLight(0xffffff, .8); l.position.set(2, 3, 2); pvScene.add(l);
  pvCam = new THREE.PerspectiveCamera(35, 2, .01, 20); pvCam.position.set(0, .35, 2.4); pvCam.lookAt(0, 0, 0);
}
function setPreview(w) {
  const inner = buildWeapon(w, save.wwrap[w.name] || '기본');
  inner.rotation.x = w.melee && !/주먹|너클/.test(w.name) ? -.2 : 0;
  setPreviewObj(inner);
}
function setPreviewObj(inner, sc = 1.3) {
  ensurePreview();
  if (pvModel) pvScene.remove(pvModel);
  pvModel = new THREE.Group(); pvModel.add(inner);
  const bb = new THREE.Box3().setFromObject(inner), size = bb.getSize(new V3()), c = bb.getCenter(new V3());
  inner.position.sub(c); pvModel.scale.setScalar(sc / Math.max(size.x, size.y, size.z, .2));
  pvScene.add(pvModel);
}
function mountPreview(host) { ensurePreview(); pvCanvas.classList.remove('tall'); host.appendChild(pvCanvas); }
function renderPreview(dt) {
  if (!pvModel || !pvCanvas || !pvCanvas.isConnected) return;
  const w = pvCanvas.clientWidth, h = pvCanvas.clientHeight; if (!w || !h) return;
  if (pvCanvas.width !== Math.round(w * pvRenderer.getPixelRatio()) || pvCanvas.height !== Math.round(h * pvRenderer.getPixelRatio())) { pvRenderer.setSize(w, h, false); pvCam.aspect = w / h; pvCam.updateProjectionMatrix(); }
  pvSpin += dt * .8; pvModel.rotation.y = pvSpin;
  pvRenderer.render(pvScene, pvCam);
}
function renderLook() {
  const L = save.look, fem = L.g === 'f';
  const chips = (key, names) => `<div class="lookrow" data-k="${key}">${names.map((n, i) => `<button class="chip ${(L[key] | 0) === i ? 'on' : ''}" data-v="${i}">${esc(n)}</button>`).join('')}</div>`;
  const sws = (key, cols) => `<div class="lookrow" data-k="${key}">${cols.map((c, i) => `<button class="sw2 ${(L[key] | 0) === i ? 'on' : ''}" data-v="${i}" style="background:${c}" aria-label="색 ${i + 1}"></button>`).join('')}</div>`;
  P().innerHTML = `<div class="cols"><div class="card">
    <div class="sec">성별</div><div class="lookrow" data-k="g"><button class="chip ${!fem ? 'on' : ''}" data-v="m" style="min-width:90px;font-size:20px">남자</button><button class="chip ${fem ? 'on' : ''}" data-v="f" style="min-width:90px;font-size:20px">여자</button></div>
    <div class="sec">머리 모양</div>${chips('hs', fem ? LOOK.hsF : LOOK.hsM)}
    <div class="sec">머리 색</div>${sws('hair', LOOK.hair)}
    <div class="sec">피부 색</div>${sws('skin', LOOK.skin)}
    <div class="sec">바지 색</div>${sws('pants', LOOK.pants)}
    <div class="sec">모자</div>${chips('hat', LOOK.hat)}
    <div class="sec">눈/안경</div>${chips('eyes', LOOK.eyes)}
    <div class="row"><button class="btn gray" id="lookRand">랜덤으로!</button></div>
  </div><div class="card"><div id="pvHost"></div><h2 style="margin:8px 0 0;font-size:26px">${esc(save.name)}</h2><p class="sec">옷 색은 팀 색깔로 바뀌어요 · 게임 중 V키(폰은 '시점' 버튼)로 3인칭으로 볼 수 있어요</p></div></div>`;
  P().querySelectorAll('[data-k]').forEach(row => row.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const k = row.dataset.k; L[k] = k === 'g' ? b.dataset.v : +b.dataset.v; persist(); sfx('click', .5); renderLook(); });
  $('#lookRand').onclick = () => { save.look = randomLook(); persist(); sfx('star', .5); renderLook(); };
  mountPreview($('#pvHost')); pvCanvas.classList.add('tall');
  const A = buildAvatar(save.look, TEAMC[0]); A.g.rotation.y = Math.PI; setPreviewObj(A.g, 1.25);
}
const tabs = { play: renderPlay, look: renderLook, arsenal: renderArsenal, shop: renderShop, wrap: renderWrap, case: renderCase };
function showTab(t) { curTab = t; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); tabs[t](); $('#starCount').textContent = save.stars; }
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { audioInit(); sfx('click', .5); showTab(b.dataset.t); } });
const P = () => $('#panel');
function statBars(w) {
  if (w.throwable) return `<div class="meta"><span>${TH_DESC[w.fx] || ''}</span><span>한 판 3번</span></div>`;
  const dps = (w.dmg * (w.pellets || 1)) / w.rate;
  const row = (l, v) => `<div class="stat"><span>${l}</span><div class="bar"><i style="width:${clamp(v, 4, 100)}%"></i></div></div>`;
  return row('데미지', w.dmg * (w.pellets || 1) / 1.3) + row('연사', 100 - w.rate * 70) + row('사거리', w.range / 4 + 8) + `<div class="meta"><span>초당 ${Math.round(dps)}</span><span>${w.fx === 'burn' ? '불붙임' : w.fx === 'slow' ? '느려짐' : w.proj ? '발사체' : w.pellets ? '산탄' : ''}</span></div>`;
}
function renderPlay() {
  const mode = MODES.find(m => m.id === sel.mode), maxParty = mode.size - 1;
  if (party.length > maxParty) party = party.slice(0, maxParty);
  P().innerHTML = `<div class="cols">
  <div class="card">
    <div class="sec">매치 종류</div>
    <div class="row" id="modes">${MODES.map(m => `<button class="chip ${m.id === sel.mode ? 'on' : ''}" data-m="${m.id}" style="min-width:76px;font-size:20px">${m.label}</button>`).join('')}</div>
    <div class="sec" style="margin-top:12px">봇 난이도</div>
    <div class="row" id="diffs">${Object.entries(DIFF).map(([k, d]) => `<button class="chip ${k === sel.diff ? 'on' : ''}" data-d="${k}">${d.label}</button>`).join('')}</div>
    <div class="sec" style="margin-top:12px">맵</div>
    <div class="row" id="maps"><button class="chip ${sel.map < 0 ? 'on' : ''}" data-p="-1">랜덤</button>${THEMES.map((t, i) => `<button class="chip ${sel.map === i ? 'on' : ''}" data-p="${i}">${t.name}</button>`).join('')}</div>
    <div style="margin-top:16px"><button class="go" id="goBtn">매치 찾기</button></div>
    <p class="sec" style="margin-top:10px">3라운드 먼저 이기면 승리! 이기면 ★30, 지면 ★10, 킬마다 ★3</p>
  </div>
  <div class="card">
    <div class="sec">내 이름</div>
    <div class="row"><input type="text" id="myName" maxlength="8" value="${esc(save.name)}"></div>
    <div class="sec" style="margin-top:12px">파티 (${party.length}/${maxParty})</div>
    <div class="party">${party.length ? party.map((p, i) => `<span class="pm"><span class="dot"></span>${esc(p)}<button class="btn gray" data-kick="${i}" style="min-height:30px;padding:0 8px;font-size:13px">빼기</button></span>`).join('') : `<span class="sec">${maxParty ? '아직 혼자예요' : '1:1 모드는 혼자 싸워요'}</span>`}</div>
    ${maxParty ? `<div class="row" style="margin-top:10px"><button class="btn" id="findParty">파티 구하기</button></div>
    <div class="sec" style="margin-top:12px">친구 초대</div>
    <div class="row">${FRIENDS.filter(f => !party.includes(f)).slice(0, 6).map(f => `<button class="chip" data-inv="${esc(f)}"><span class="dot"></span> ${esc(f)}</button>`).join('')}</div>` : ''}
    <div class="sec" style="margin-top:12px">장착 무기</div>
    <div>${SLOTS.map(s => `<div class="row" style="justify-content:space-between"><span class="sec" style="margin:0">${SLOTN[s]}</span><b>${esc(save.equip[s])}</b></div>`).join('')}</div>
    <p class="sec" style="margin-top:8px">전적 ${save.wins}승 ${save.losses}패 · 킬 ${save.kills}</p>
  </div></div>`;
  $('#modes').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { sel.mode = b.dataset.m; renderPlay(); } };
  $('#diffs').onclick = e => { const b = e.target.closest('[data-d]'); if (b) { sel.diff = b.dataset.d; renderPlay(); } };
  $('#maps').onclick = e => { const b = e.target.closest('[data-p]'); if (b) { sel.map = +b.dataset.p; renderPlay(); } };
  $('#myName').onchange = e => { save.name = e.target.value.trim().slice(0, 8) || '하랑'; persist(); };
  P().querySelectorAll('[data-inv]').forEach(b => b.onclick = () => { if (party.length >= maxParty) return toast('파티가 꽉 찼어요'); party.push(b.dataset.inv); toast(`${b.dataset.inv}님이 파티에 들어왔어요!`); renderPlay(); });
  P().querySelectorAll('[data-kick]').forEach(b => b.onclick = () => { party.splice(+b.dataset.kick, 1); renderPlay(); });
  const fp = $('#findParty'); if (fp) fp.onclick = () => {
    if (party.length >= maxParty) return toast('파티가 꽉 찼어요');
    fp.disabled = true; fp.textContent = '찾는 중...';
    setTimeout(() => { const nm = '유저' + (1000 + ((rand() * 9000) | 0)); party.push(nm); toast(`${nm}님이 파티에 들어왔어요!`); if (curTab === 'play' && !$('#lobby').hidden) renderPlay(); }, 1400);
  };
  $('#goBtn').onclick = () => { audioInit(); findMatch(); };
}
function findMatch() {
  showOverlay(`<div class="card"><h2>매치 찾는 중</h2><div class="spin"></div><p id="mmTxt">같이 싸울 유저를 찾고 있어요...</p><button class="btn gray" id="mmCancel">취소</button></div>`);
  let cancelled = false;
  $('#mmCancel').onclick = () => { cancelled = true; $('#overlay').hidden = true; if (!$('#game').hidden) leaveMatch(); };
  setTimeout(() => { if (cancelled) return; const t = $('#mmTxt'); if (t) t.textContent = '유저를 못 찾았어요. 봇이랑 싸워요!'; }, 1600);
  setTimeout(() => { if (cancelled) return; if (M) leaveMatch(); startMatch(); }, 2600);
}
function renderArsenal() {
  const owned = WEAPONS.filter(w => w.slot === arsenalSlot && save.owned.includes(w.name));
  P().innerHTML = `<div class="cols"><div class="card">
    <div class="sec">슬롯을 누르고 무기를 골라요 · 한 판에 4개까지</div>
    <div class="slots4" id="aslots">${SLOTS.map(s => `<button class="slotc ${s === arsenalSlot ? 'on' : ''}" data-s="${s}"><b>${SLOTN[s]}</b><span>${esc(save.equip[s])}</span></button>`).join('')}</div>
    <div class="sec" style="margin-top:12px">${SLOTN[arsenalSlot]} · 가진 무기 ${owned.length}개</div>
    <div class="grid" id="alist">${owned.map(w => `<button class="wcard ${save.equip[arsenalSlot] === w.name ? 'sel' : ''}" data-w="${esc(w.name)}"><span class="nm">${esc(w.name)}</span><span class="meta"><span class="tier${w.tier}">${TIERN[w.tier]}</span><span>${w.kind}</span></span>${statBars(w)}</button>`).join('')}</div>
    <p class="sec">상점에서 더 많은 무기를 살 수 있어요</p>
  </div><div class="card"><div id="pvHost"></div><h2 style="margin:8px 0 0;font-size:26px">${esc(save.equip[arsenalSlot])}</h2><p class="sec">래핑: ${esc(save.wwrap[save.equip[arsenalSlot]] || '기본')}</p></div></div>`;
  $('#aslots').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { arsenalSlot = b.dataset.s; renderArsenal(); } };
  $('#alist').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { save.equip[arsenalSlot] = b.dataset.w; persist(); sfx('click'); renderArsenal(); } };
  mountPreview($('#pvHost')); setPreview(WMAP[save.equip[arsenalSlot]]);
}
function renderShop() {
  const list = WEAPONS.filter(w => shopFilter === 'all' || w.slot === shopFilter);
  P().innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><div class="row" id="sf">${[['all', '전체'], ...SLOTS.map(s => [s, SLOTN[s]])].map(([k, l]) => `<button class="chip ${k === shopFilter ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div><span class="sec" style="margin:0">모은 무기 ${save.owned.length}/${WEAPONS.length}</span></div>
  <div class="grid" id="slist" style="margin-top:12px">${list.map(w => { const own = save.owned.includes(w.name); return `<div class="wcard"><span class="nm">${esc(w.name)}</span><span class="meta"><span class="tier${w.tier}">${TIERN[w.tier]}</span><span>${SLOTN[w.slot]}</span></span>${statBars(w)}${own ? '<button class="btn gray" disabled>가지고 있음</button>' : `<button class="btn" data-buy="${esc(w.name)}" ${save.stars < w.price ? 'style="opacity:.55"' : ''}>★ ${w.price} 사기</button>`}</div>`; }).join('')}</div></div>`;
  $('#sf').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { shopFilter = b.dataset.f; renderShop(); } };
  $('#slist').onclick = e => {
    const b = e.target.closest('[data-buy]'); if (!b) return;
    const w = WMAP[b.dataset.buy];
    if (save.stars < w.price) return toast(`별이 ${w.price - save.stars}개 더 필요해요`);
    save.stars -= w.price; save.owned.push(w.name); persist(); sfx('star'); toast(`${w.name} 구매 완료! 무기고에서 장착해요`);
    const y = P().scrollTop; renderShop(); P().scrollTop = y;
  };
}
function renderWrap() {
  if (!wrapWeapon || !save.owned.includes(wrapWeapon)) wrapWeapon = save.equip.main;
  const w = WMAP[wrapWeapon], cur = save.wwrap[w.name] || '기본', k = save.wkills[w.name] || 0;
  P().innerHTML = `<div class="cols"><div class="card">
    <div class="sec">래핑할 무기</div>
    <div class="row" id="wsel">${SLOTS.map(s => save.equip[s]).map(n => `<button class="chip ${n === wrapWeapon ? 'on' : ''}" data-w="${esc(n)}">${esc(n)}</button>`).join('')}</div>
    <div class="row" style="margin-top:8px"><select id="wall" style="font:inherit;font-size:16px;min-height:44px;border-radius:12px;border:2px solid var(--line);padding:0 10px;max-width:100%">${save.owned.map(n => `<option ${n === wrapWeapon ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
    <div class="sec" style="margin-top:12px">래핑 고르기 · 케이스에서 얻고, 경험치 래핑은 그 무기로 5킬!</div>
    <div class="wgrid" id="wgrid">${WRAPS.map(n => { const ok = hasWrap(w.name, n); return `<button class="wrapbtn ${ok ? '' : 'lock'} ${n === cur ? 'sel' : ''}" data-r="${n}"><div class="sw" style="background-image:url(${wrapImg(n)})"></div>${n}${n === '경험치' && !ok ? ` ${Math.min(k, 5)}/5킬` : ''}</button>`; }).join('')}</div>
  </div><div class="card"><div id="pvHost"></div><h2 style="margin:8px 0 0;font-size:26px">${esc(w.name)}</h2><p class="sec">지금 래핑: ${esc(cur)} · 이 무기로 ${k}킬</p></div></div>`;
  $('#wsel').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { wrapWeapon = b.dataset.w; renderWrap(); } };
  $('#wall').onchange = e => { wrapWeapon = e.target.value; renderWrap(); };
  $('#wgrid').onclick = e => {
    const b = e.target.closest('[data-r]'); if (!b) return; const n = b.dataset.r;
    if (!hasWrap(w.name, n)) return toast(n === '경험치' ? `${w.name}(으)로 ${5 - Math.min(k, 5)}킬 더 하면 열려요` : '스킨케이스에서 얻을 수 있어요');
    save.wwrap[w.name] = n; persist(); sfx('click'); renderWrap();
  };
  mountPreview($('#pvHost')); setPreview(w);
}
function renderCase() {
  const have = CASE_POOL.filter(n => save.wraps.includes(n)).length;
  P().innerHTML = `<div class="cols"><div class="card">
    <div class="reel" id="reel"><div class="strip" id="strip"></div></div>
    <div class="row" style="margin-top:12px">
      <button class="go" style="flex:1;font-size:20px" data-case="0">일반 케이스 ★40</button>
      <button class="go" style="flex:1;font-size:20px;background:#b98cff;box-shadow:0 6px 0 #7a4fd1;color:#fff" data-case="1">레전드 케이스 ★100</button>
    </div>
    <p class="sec" style="margin-top:10px">레전드 케이스는 금·은·무지개·유리·검메탈·하와이만 나와요. 이미 있는 래핑이 나오면 ★15 돌려받아요.</p>
    <div id="caseRes" style="text-align:center;font-size:22px;min-height:34px"></div>
  </div><div class="card"><div class="sec">내 래핑 ${have}/${CASE_POOL.length}</div>
    <div class="wgrid">${CASE_POOL.map(n => `<div class="wrapbtn ${save.wraps.includes(n) ? '' : 'lock'}"><div class="sw" style="background-image:url(${wrapImg(n)})"></div>${n}${RARE.includes(n) ? ' ★' : ''}</div>`).join('')}</div></div></div>`;
  let busy = false;
  P().querySelectorAll('[data-case]').forEach(b => b.onclick = () => {
    if (busy) return; const legend = b.dataset.case === '1', cost = legend ? 100 : 40;
    if (save.stars < cost) return toast(`별이 ${cost - save.stars}개 더 필요해요`);
    busy = true; save.stars -= cost; persist(); audioInit();
    const pool = legend ? RARE : CASE_POOL;
    const pick = () => { if (legend) return pool[(rand() * pool.length) | 0]; const wts = pool.map(n => RARE.includes(n) ? 1 : 3); let r = rand() * wts.reduce((a, b) => a + b, 0); for (let i = 0; i < pool.length; i++) { r -= wts[i]; if (r < 0) return pool[i]; } return pool[0]; };
    const items = Array.from({ length: 40 }, pick), win = items[34];
    const strip = $('#strip'); strip.style.transition = 'none'; strip.style.transform = 'translateX(0)';
    strip.innerHTML = items.map(n => `<div style="background-image:url(${wrapImg(n)})"></div>`).join('');
    const reelW = $('#reel').clientWidth, target = 10 + 34 * 98 + 45 - reelW / 2;
    requestAnimationFrame(() => requestAnimationFrame(() => { strip.style.transition = 'transform 3s cubic-bezier(.1,.7,.15,1)'; strip.style.transform = `translateX(${-target}px)`; }));
    let tick = 0; const ti = setInterval(() => { if (++tick > 14) clearInterval(ti); sfx('click', .4); }, 180);
    setTimeout(() => {
      const dup = save.wraps.includes(win);
      if (dup) save.stars += 15; else save.wraps.push(win);
      persist(); sfx('star');
      const r = $('#caseRes'); if (r) r.innerHTML = dup ? `${esc(win)} 래핑 (이미 있어서 ★15 돌려받았어요)` : `<b style="color:var(--blue)">${esc(win)}</b> 래핑 획득!`;
      busy = false; setTimeout(() => { if (curTab === 'case' && !$('#lobby').hidden) { const keep = r ? r.innerHTML : ''; renderCase(); $('#caseRes').innerHTML = keep; } }, 1200);
    }, 3100);
  });
}


// 모바일 가로 모드: 전체화면 + 가로 고정 (안드로이드), 아이폰은 돌리라는 안내
function goLandscape() {
  try {
    const el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen;
    const lock = () => { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => { }); } catch (e) { } };
    if (fs && !document.fullscreenElement) { const r = fs.call(el); if (r && r.then) r.then(lock, lock); else lock(); } else lock();
  } catch (e) { }
}
$('#rotBtn').addEventListener('click', () => { audioInit(); goLandscape(); });
document.addEventListener('click', e => { if (isTouch && e.target.closest('#goBtn,#ovAgain')) goLandscape(); }, true);

persist(); showTab('play');

// 테스트용 핸들
window.__G = { get M() { return M; }, get buildings() { return buildings; }, get ladders() { return ladders; }, blastBuildings, toggleView, collides, groundAt, get boxes() { return boxes; }, get player() { return player; }, get ents() { return ents; }, sel, startMatch, setSlot, playerFire, WEAPONS, save: () => save, endRound, leaveMatch, findMatch, get projs() { return projs; }, get zones() { return zones; }, keys, look, set firing(v) { firing = v; }, set aiming(v) { aiming = v; }, jump() { jumpReq = true; }, slide() { slideReq = true; }, camera, renderer };
})();
