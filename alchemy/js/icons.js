/* SVG 아이콘: 아이템 22종, 재료 12성질, 인물 초상, 보스 */
(function (A) {
  'use strict';
  function shade(hex, k) { // k<0 어둡게, k>0 밝게
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
    const f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
    return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }
  A.shade = shade;
  let gid = 0;
  const SHAPES = {
    sword: (m, d, a) => `<g transform="rotate(45 32 32)"><path d="M32 4 L36.5 40 L27.5 40 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><path d="M32 6 L32 39" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/><rect x="20" y="40" width="24" height="5" rx="2" fill="${a}" stroke="${d}"/><rect x="29.5" y="45" width="5" height="12" fill="#6b4a2b"/><circle cx="32" cy="59" r="3.5" fill="${a}"/></g>`,
    greatsword: (m, d, a) => `<g transform="rotate(45 32 32)"><path d="M32 2 L39 40 L25 40 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><path d="M32 6 L32 38" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><rect x="15" y="40" width="34" height="6" rx="2" fill="${a}" stroke="${d}"/><rect x="29" y="46" width="6" height="12" fill="#5a3a20"/><circle cx="32" cy="60" r="3.5" fill="${a}"/></g>`,
    dagger: (m, d, a) => `<g transform="rotate(45 32 32)"><path d="M32 14 L35.5 40 L28.5 40 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><rect x="23" y="40" width="18" height="4" rx="2" fill="${a}"/><rect x="29.5" y="44" width="5" height="11" fill="#6b4a2b"/><circle cx="32" cy="57" r="3" fill="${a}"/></g>`,
    spear: (m, d, a) => `<g transform="rotate(40 32 32)"><rect x="30.5" y="14" width="3" height="48" fill="#8a5a2b"/><path d="M32 1 L38 16 L32 20 L26 16 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><rect x="28" y="19" width="8" height="3" fill="${a}"/></g>`,
    axe: (m, d, a) => `<g transform="rotate(25 32 32)"><rect x="30" y="8" width="4" height="52" rx="1.5" fill="#8a5a2b"/><path d="M34 10 Q55 8 54 28 Q46 32 34 28 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><path d="M30 12 Q18 14 18 22 Q24 24 30 24 Z" fill="${m}" stroke="${d}" stroke-width="1.2"/><circle cx="32" cy="18" r="2.5" fill="${a}"/></g>`,
    hammer: (m, d, a) => `<g transform="rotate(25 32 32)"><rect x="30" y="18" width="4" height="42" rx="1.5" fill="#7a4a22"/><rect x="16" y="6" width="32" height="15" rx="3" fill="${m}" stroke="${d}" stroke-width="1.5"/><rect x="28" y="6" width="8" height="15" fill="${a}" opacity=".8"/></g>`,
    bow: (m, d, a) => `<g transform="rotate(30 32 32)"><path d="M22 4 Q52 32 22 60" fill="none" stroke="${m}" stroke-width="5" stroke-linecap="round"/><path d="M22 4 Q52 32 22 60" fill="none" stroke="${d}" stroke-width="1"/><line x1="22" y1="4" x2="22" y2="60" stroke="#fff" stroke-width="1"/><line x1="10" y1="32" x2="44" y2="32" stroke="#6b4a2b" stroke-width="2"/><path d="M44 28 L50 32 L44 36 Z" fill="${a}"/></g>`,
    crossbow: (m, d, a) => `<g><rect x="29" y="18" width="6" height="40" rx="2" fill="#7a4a22"/><path d="M8 24 Q32 6 56 24" fill="none" stroke="${m}" stroke-width="5" stroke-linecap="round"/><path d="M8 24 L32 30 L56 24" fill="none" stroke="#fff" stroke-width="1"/><rect x="30.5" y="8" width="3" height="24" fill="${a}"/></g>`,
    staff: (m, d, a) => `<g transform="rotate(20 32 32)"><rect x="30" y="16" width="4" height="46" rx="2" fill="#8a5a2b"/><path d="M24 18 Q32 2 40 18" fill="none" stroke="${m}" stroke-width="3"/><circle cx="32" cy="12" r="7" fill="${a}" stroke="${m}" stroke-width="2"/><circle cx="30" cy="10" r="2" fill="#fff" opacity=".8"/></g>`,
    tome: (m, d, a) => `<g><rect x="13" y="10" width="38" height="46" rx="3" fill="${m}" stroke="${d}" stroke-width="1.5"/><rect x="13" y="10" width="6" height="46" fill="${d}" opacity=".5"/><rect x="45" y="12" width="4" height="42" fill="#f5ecd0"/><path d="M32 22 L39 33 L32 44 L25 33 Z" fill="${a}"/><circle cx="32" cy="33" r="3" fill="#fff" opacity=".7"/></g>`,
    scythe: (m, d, a) => `<g transform="rotate(10 32 32)"><rect x="34" y="6" width="4" height="56" rx="2" fill="#4a3424"/><path d="M36 8 Q8 4 4 30 Q18 16 36 18 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><circle cx="36" cy="10" r="3" fill="${a}"/></g>`,
    whip: (m, d, a) => `<g><path d="M30 46 C6 34 58 22 26 6" fill="none" stroke="${m}" stroke-width="3.5" stroke-linecap="round"/><path d="M30 46 C6 34 58 22 26 6" fill="none" stroke="${d}" stroke-width="1" stroke-dasharray="2 3"/><rect x="26" y="44" width="9" height="16" rx="3" fill="#6b4a2b"/><rect x="25" y="42" width="11" height="4" rx="2" fill="${a}"/></g>`,
    gauntlet: (m, d, a) => `<g><rect x="17" y="18" width="30" height="26" rx="7" fill="${m}" stroke="${d}" stroke-width="1.5"/><rect x="18" y="12" width="7" height="12" rx="3" fill="${m}" stroke="${d}"/><rect x="25.5" y="10" width="7" height="12" rx="3" fill="${m}" stroke="${d}"/><rect x="33" y="10" width="7" height="12" rx="3" fill="${m}" stroke="${d}"/><rect x="40.5" y="13" width="7" height="12" rx="3" fill="${m}" stroke="${d}"/><rect x="19" y="44" width="26" height="14" rx="3" fill="${d}"/><circle cx="32" cy="31" r="4" fill="${a}"/></g>`,
    gun: (m, d, a) => `<g><rect x="8" y="22" width="38" height="11" rx="3" fill="${m}" stroke="${d}" stroke-width="1.5"/><rect x="40" y="24.5" width="18" height="5" rx="1" fill="${d}"/><path d="M14 33 L26 33 L22 52 L10 52 Z" fill="#6b4a2b"/><rect x="18" y="18" width="10" height="5" fill="${a}"/><circle cx="34" cy="27.5" r="2.5" fill="${a}"/></g>`,
    helm: (m, d, a) => `<g><path d="M12 40 Q12 10 32 10 Q52 10 52 40 L52 48 L12 48 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><rect x="18" y="30" width="28" height="5" rx="2" fill="${d}"/><path d="M32 10 L32 48" stroke="${a}" stroke-width="3"/><path d="M28 4 Q32 0 36 4 L34 12 L30 12 Z" fill="${a}"/></g>`,
    armor: (m, d, a) => `<g><path d="M18 12 L26 9 Q32 16 38 9 L46 12 L54 24 L46 29 L46 56 L18 56 L18 29 L10 24 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><path d="M32 18 L32 56" stroke="${d}" stroke-opacity=".5"/><path d="M24 28 L40 28 L32 40 Z" fill="${a}"/></g>`,
    boots: (m, d, a) => `<g><path d="M18 8 L34 8 L34 38 L54 43 Q56 50 52 56 L18 56 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><rect x="17" y="50" width="38" height="6" rx="2" fill="${d}"/><rect x="18" y="14" width="16" height="4" fill="${a}"/></g>`,
    cape: (m, d, a) => `<g><path d="M20 10 L44 10 L56 58 Q32 50 8 58 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><path d="M26 12 L22 54 M38 12 L42 54" stroke="${d}" stroke-opacity=".35" stroke-width="2"/><circle cx="32" cy="12" r="4" fill="${a}"/></g>`,
    shield: (m, d, a) => `<g><path d="M32 5 L54 13 Q54 42 32 59 Q10 42 10 13 Z" fill="${m}" stroke="${d}" stroke-width="2"/><path d="M32 12 L47 18 Q46 38 32 51 Q18 38 17 18 Z" fill="${d}" opacity=".35"/><path d="M32 20 L38 30 L32 42 L26 30 Z" fill="${a}"/></g>`,
    gloves: (m, d, a) => `<g><rect x="18" y="24" width="26" height="22" rx="5" fill="${m}" stroke="${d}" stroke-width="1.5"/><rect x="18" y="12" width="5.5" height="16" rx="2.7" fill="${m}" stroke="${d}"/><rect x="24.5" y="9" width="5.5" height="18" rx="2.7" fill="${m}" stroke="${d}"/><rect x="31" y="9" width="5.5" height="18" rx="2.7" fill="${m}" stroke="${d}"/><rect x="37.5" y="12" width="5.5" height="16" rx="2.7" fill="${m}" stroke="${d}"/><rect x="42" y="28" width="12" height="6" rx="3" fill="${m}" stroke="${d}" transform="rotate(-30 42 28)"/><rect x="18" y="46" width="26" height="10" rx="2" fill="${a}"/></g>`,
    ring: (m, d, a) => `<g><circle cx="32" cy="38" r="15" fill="none" stroke="${m}" stroke-width="6"/><circle cx="32" cy="38" r="15" fill="none" stroke="${d}" stroke-width="1"/><path d="M32 12 L41 22 L32 30 L23 22 Z" fill="${a}" stroke="${d}"/><path d="M32 14 L36 21 L32 21 Z" fill="#fff" opacity=".7"/></g>`,
    amulet: (m, d, a) => `<g><path d="M14 6 Q32 40 50 6" fill="none" stroke="${m}" stroke-width="3" stroke-dasharray="3 2"/><path d="M32 30 L44 42 L32 58 L20 42 Z" fill="${a}" stroke="${m}" stroke-width="3"/><path d="M32 34 L37 42 L32 42 Z" fill="#fff" opacity=".7"/></g>`
  };
  const MATSHAPES = {
    metal: (c, d) => `<path d="M14 40 L22 20 L40 14 L52 28 L48 48 L26 52 Z" fill="${c}" stroke="${d}" stroke-width="2"/><path d="M22 22 L32 30 L40 16 M32 30 L48 46" stroke="#fff" stroke-opacity=".5" stroke-width="1.5" fill="none"/>`,
    stone: (c, d) => `<path d="M12 44 Q10 26 26 20 Q44 12 52 30 Q56 46 40 50 Q20 54 12 44 Z" fill="${c}" stroke="${d}" stroke-width="2"/><circle cx="26" cy="30" r="3" fill="#fff" opacity=".3"/>`,
    gem: (c, d) => `<path d="M32 10 L50 26 L32 54 L14 26 Z" fill="${c}" stroke="${d}" stroke-width="2"/><path d="M14 26 L50 26 M24 26 L32 10 L40 26 L32 54 L24 26" stroke="#fff" stroke-opacity=".6" fill="none"/>`,
    wood: (c, d) => `<rect x="10" y="22" width="44" height="20" rx="10" fill="${c}" stroke="${d}" stroke-width="2"/><ellipse cx="46" cy="32" rx="6" ry="10" fill="${shade(c, .35)}" stroke="${d}"/><ellipse cx="46" cy="32" rx="2.5" ry="5" fill="none" stroke="${d}"/>`,
    herb: (c, d) => `<path d="M32 56 L32 30" stroke="${d}" stroke-width="2.5"/><path d="M32 34 Q12 30 14 12 Q30 14 32 34 Z" fill="${c}" stroke="${d}" stroke-width="1.5"/><path d="M32 40 Q52 36 50 18 Q34 20 32 40 Z" fill="${shade(c, .2)}" stroke="${d}" stroke-width="1.5"/>`,
    leather: (c, d) => `<path d="M16 14 Q32 20 48 14 Q44 26 52 34 Q44 40 48 52 Q32 46 16 52 Q20 40 12 34 Q20 26 16 14 Z" fill="${c}" stroke="${d}" stroke-width="2"/>`,
    cloth: (c, d) => `<path d="M10 20 Q32 10 54 20 L50 50 Q32 42 14 50 Z" fill="${c}" stroke="${d}" stroke-width="2"/><path d="M18 26 Q32 20 46 26 M18 36 Q32 30 46 36" stroke="${d}" stroke-opacity=".4" fill="none"/>`,
    bone: (c, d) => `<g transform="rotate(-35 32 32)"><rect x="18" y="28" width="28" height="8" fill="${c}" stroke="${d}"/><circle cx="16" cy="27" r="6" fill="${c}" stroke="${d}"/><circle cx="16" cy="37" r="6" fill="${c}" stroke="${d}"/><circle cx="48" cy="27" r="6" fill="${c}" stroke="${d}"/><circle cx="48" cy="37" r="6" fill="${c}" stroke="${d}"/><rect x="16" y="29" width="32" height="6" fill="${c}"/></g>`,
    essence: (c, d) => `<circle cx="32" cy="34" r="16" fill="${c}" opacity=".35"/><circle cx="32" cy="34" r="10" fill="${c}" stroke="${d}" stroke-width="1.5"/><path d="M32 18 Q40 8 34 4" stroke="${c}" stroke-width="3" fill="none"/><circle cx="28" cy="30" r="3" fill="#fff" opacity=".8"/>`,
    feather: (c, d) => `<path d="M48 8 Q18 14 16 50 Q34 46 48 8 Z" fill="${c}" stroke="${d}" stroke-width="1.5"/><path d="M48 8 L12 58" stroke="${d}" stroke-width="2"/>`,
    scale: (c, d) => `<path d="M32 8 Q54 20 50 42 Q42 56 32 58 Q22 56 14 42 Q10 20 32 8 Z" fill="${c}" stroke="${d}" stroke-width="2"/><path d="M20 30 Q32 22 44 30 M22 42 Q32 34 42 42" stroke="${d}" stroke-opacity=".5" fill="none" stroke-width="1.5"/>`,
    liquid: (c, d) => `<path d="M26 8 L38 8 L38 20 Q52 28 50 42 Q48 56 32 56 Q16 56 14 42 Q12 28 26 20 Z" fill="#ffffff" fill-opacity=".25" stroke="${d}" stroke-width="2"/><path d="M15 40 Q32 34 49 40 Q48 54 32 54 Q16 54 15 40 Z" fill="${c}"/><rect x="24" y="4" width="16" height="5" rx="2" fill="#8a5a2b"/>`
  };
  A.itemSVG = function (it, size = 56) {
    const g = it.grade, col = A.GCOL[g];
    const main = g === 8 ? `url(#rb${++gid})` : g === 7 ? `url(#rb${++gid})` : col;
    const d = g >= 7 ? '#5a3a00' : shade(col, -.45), acc = g >= 6 ? '#fff6a8' : shade(col, .45);
    let defs = '';
    if (g === 8) defs = `<defs><linearGradient id="rb${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5f6d"/><stop offset=".25" stop-color="#ffc371"/><stop offset=".5" stop-color="#7cf29b"/><stop offset=".75" stop-color="#6ab8ff"/><stop offset="1" stop-color="#d08bff"/></linearGradient></defs>`;
    if (g === 7) defs = `<defs><linearGradient id="rb${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a1"/><stop offset=".5" stop-color="#ffb800"/><stop offset="1" stop-color="#ff7ad9"/></linearGradient></defs>`;
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">${defs}${SHAPES[it.cat](main, d, acc)}</svg>`;
  };
  A.matSVG = function (m, size = 40) {
    const c = m.color, d = shade(c, -.5);
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">${MATSHAPES[m.tag](c, d)}${m.boss ? '<circle cx="50" cy="12" r="6" fill="#ffd000" stroke="#7a5a00"/>' : m.rare ? '<path d="M50 6 L53 12 L59 13 L54 17 L56 23 L50 20 L44 23 L46 17 L41 13 L47 12 Z" fill="#ffe14d" stroke="#9a7a00"/>' : ''}</svg>`;
  };
  // 캐릭터 초상 (가방 화면)
  A.heroSVG = function (look, eq, size = 150) {
    const female = look.gender === 'f';
    const gc = s => eq[s] ? A.GCOL[A.ITEM[eq[s].id].grade] : null;
    const armor = gc('armor') || (female ? '#e7739a' : '#4f7fd6'), cape = gc('cape'), helm = gc('helm'), boots = gc('boots') || '#5a3a26', gloves = gc('gloves'), shield = gc('shield'), weapon = eq.weapon ? A.ITEM[eq.weapon.id] : null;
    const hair = look.hair || (female ? '#6b3a1f' : '#2b2b33');
    const fix = c => c === '#ffffff' ? '#e9e3ff' : c;
    return `<svg viewBox="0 0 120 150" width="${size}" height="${size * 1.25}" aria-hidden="true">
    ${cape ? `<path d="M38 52 L82 52 L96 132 Q60 124 24 132 Z" fill="${fix(cape)}" stroke="${shade(fix(cape), -.4)}" stroke-width="2"/>` : ''}
    ${female ? `<path d="M36 34 Q30 80 42 92 L78 92 Q90 80 84 34 Z" fill="${hair}"/>` : ''}
    <rect x="44" y="104" width="13" height="26" rx="4" fill="#3b3550"/><rect x="63" y="104" width="13" height="26" rx="4" fill="#3b3550"/>
    <rect x="41" y="124" width="18" height="10" rx="4" fill="${fix(boots)}"/><rect x="61" y="124" width="18" height="10" rx="4" fill="${fix(boots)}"/>
    <path d="M40 58 Q60 50 80 58 L84 106 L36 106 Z" fill="${fix(armor)}" stroke="${shade(fix(armor), -.4)}" stroke-width="2"/>
    <rect x="28" y="60" width="12" height="34" rx="6" fill="${fix(armor)}"/><rect x="80" y="60" width="12" height="34" rx="6" fill="${fix(armor)}"/>
    <circle cx="34" cy="96" r="7" fill="${gloves ? fix(gloves) : '#ffd9b8'}"/><circle cx="86" cy="96" r="7" fill="${gloves ? fix(gloves) : '#ffd9b8'}"/>
    ${weapon ? `<g transform="translate(70 52) scale(.62)">${SHAPES[weapon.cat](fix(A.GCOL[weapon.grade]), shade(fix(A.GCOL[weapon.grade]), -.45), '#fff6a8')}</g>` : ''}
    ${shield ? `<path d="M14 82 L34 76 L36 100 Q26 116 16 106 Z" fill="${fix(shield)}" stroke="${shade(fix(shield), -.4)}" stroke-width="2"/>` : ''}
    <circle cx="60" cy="38" r="24" fill="#ffd9b8"/>
    ${helm ? `<path d="M34 38 Q34 10 60 10 Q86 10 86 38 L80 32 Q60 26 40 32 Z" fill="${fix(helm)}" stroke="${shade(fix(helm), -.4)}" stroke-width="2"/>` : female ? `<path d="M35 36 Q38 10 60 12 Q84 10 86 38 Q74 22 52 26 Q42 28 35 36 Z" fill="${hair}"/>` : `<path d="M36 34 Q38 12 60 13 Q84 12 85 34 Q78 22 62 24 Q46 22 36 34 Z" fill="${hair}"/>`}
    <circle cx="51" cy="40" r="3.2" fill="#2b2233"/><circle cx="69" cy="40" r="3.2" fill="#2b2233"/>
    <circle cx="46" cy="47" r="3.5" fill="#ff9aa8" opacity=".5"/><circle cx="74" cy="47" r="3.5" fill="#ff9aa8" opacity=".5"/>
    <path d="M55 50 Q60 54 65 50" stroke="#a0524a" stroke-width="2" fill="none"/>
    ${female && !helm ? `<circle cx="84" cy="22" r="6" fill="#ff7aa8"/>` : ''}
    </svg>`;
  };
  // NPC 초상
  A.npcSVG = function (kind, size = 72) {
    const P = {
      shop: ['#f4b860', '#7a4a22', '<rect x="20" y="70" width="80" height="10" fill="#7a4a22"/><circle cx="92" cy="58" r="8" fill="#ffd000"/>', '#4f8a3c'],
      enchant: ['#b48cff', '#3d2a7a', '<path d="M60 4 L68 22 L52 22 Z" fill="#6a3ad0"/><circle cx="92" cy="40" r="7" fill="#9be7ff"/><circle cx="92" cy="40" r="11" fill="#9be7ff" opacity=".3"/>', '#6a3ad0'],
      trade: ['#ffd26b', '#6b4a00', '<rect x="82" y="50" width="22" height="16" rx="3" fill="#c98a2a"/><text x="93" y="62" font-size="11" text-anchor="middle" fill="#fff">G</text>', '#c98a2a'],
      arena: ['#ff8a7a', '#7a1a1a', '<path d="M86 28 L104 46 L100 50 L82 32 Z" fill="#cfd6de"/>', '#b8322a'],
      raid: ['#8aa0b8', '#22303f', '<path d="M30 20 Q60 0 90 20 L86 30 Q60 18 34 30 Z" fill="#596b7d"/>', '#3d4f62']
    }[kind];
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true"><circle cx="60" cy="60" r="58" fill="${P[0]}" opacity=".35"/>
    <path d="M24 118 Q24 78 60 78 Q96 78 96 118 Z" fill="${P[3]}"/>
    <circle cx="60" cy="50" r="24" fill="#ffd9b8"/><path d="M36 46 Q38 22 60 24 Q84 22 84 46 Q74 34 60 36 Q46 34 36 46 Z" fill="${P[1]}"/>
    <circle cx="51" cy="52" r="3" fill="#2b2233"/><circle cx="69" cy="52" r="3" fill="#2b2233"/><path d="M54 62 Q60 66 66 62" stroke="#a0524a" stroke-width="2" fill="none"/>${P[2]}</svg>`;
  };
  // 보스 SVG
  A.bossSVG = function (b, size = 220) {
    const c = b.color, d = shade(c, -.5), l = shade(c, .35);
    const body = {
      tree: `<rect x="80" y="90" width="60" height="110" rx="10" fill="#6b4a2b"/><circle cx="110" cy="70" r="62" fill="${c}"/><circle cx="70" cy="90" r="36" fill="${l}"/><circle cx="150" cy="88" r="38" fill="${d}"/><circle cx="96" cy="130" r="7" fill="#ffe14d"/><circle cx="124" cy="130" r="7" fill="#ffe14d"/><path d="M96 160 Q110 150 124 160" stroke="#2b1a0a" stroke-width="5" fill="none"/>`,
      giant: `<rect x="60" y="70" width="100" height="110" rx="22" fill="${d}"/><path d="M70 90 L100 120 M150 100 L120 140" stroke="#ffb02a" stroke-width="5"/><circle cx="110" cy="50" r="34" fill="${c}"/><rect x="20" y="80" width="40" height="80" rx="18" fill="${c}"/><rect x="160" y="80" width="40" height="80" rx="18" fill="${c}"/><circle cx="98" cy="48" r="7" fill="#fff36b"/><circle cx="122" cy="48" r="7" fill="#fff36b"/><rect x="70" y="180" width="30" height="30" rx="8" fill="${d}"/><rect x="120" y="180" width="30" height="30" rx="8" fill="${d}"/>`,
      dragon: `<path d="M20 60 L90 100 L30 140 Z" fill="${l}" opacity=".85"/><path d="M200 60 L130 100 L190 140 Z" fill="${l}" opacity=".85"/><ellipse cx="110" cy="130" rx="54" ry="60" fill="${c}"/><ellipse cx="110" cy="140" rx="30" ry="40" fill="${l}"/><circle cx="110" cy="60" r="32" fill="${c}"/><path d="M88 34 L80 10 L96 30 M132 34 L140 10 L124 30" stroke="${d}" stroke-width="6"/><circle cx="98" cy="58" r="6" fill="#ff3d5a"/><circle cx="122" cy="58" r="6" fill="#ff3d5a"/><path d="M96 78 L104 86 L110 78 L116 86 L124 78" stroke="#fff" stroke-width="3" fill="none"/>`,
      lord: `<path d="M50 200 Q60 90 110 80 Q160 90 170 200 Z" fill="${d}"/><circle cx="110" cy="70" r="36" fill="${c}"/><path d="M76 50 L70 14 L92 40 L110 8 L128 40 L150 14 L144 50 Z" fill="#ffd000"/><circle cx="110" cy="72" r="14" fill="#fff"/><circle cx="110" cy="72" r="8" fill="#ff2a6a"/><circle cx="110" cy="72" r="3" fill="#000"/><circle cx="50" cy="120" r="10" fill="${l}" opacity=".7"/><circle cx="170" cy="120" r="10" fill="${l}" opacity=".7"/>`,
      omega: `<circle cx="110" cy="110" r="90" fill="#2a1244"/><circle cx="110" cy="110" r="70" fill="#000"/><circle cx="110" cy="110" r="90" fill="none" stroke="#c07aff" stroke-width="4" stroke-dasharray="12 8"/><circle cx="85" cy="95" r="10" fill="#fff"/><circle cx="135" cy="95" r="10" fill="#fff"/><circle cx="85" cy="95" r="5" fill="#ff2a6a"/><circle cx="135" cy="95" r="5" fill="#ff2a6a"/><path d="M70 140 Q110 170 150 140 L140 150 L130 140 L120 152 L110 140 L100 152 L90 140 L80 150 Z" fill="#fff"/>`
    }[b.shape];
    return `<svg viewBox="0 0 220 220" width="${size}" height="${size}" aria-hidden="true">${body}</svg>`;
  };
  // 가마솥
  A.cauldronSVG = function (col) {
    return `<svg viewBox="0 0 200 170" width="100%" height="100%" aria-hidden="true">
    <ellipse cx="100" cy="158" rx="70" ry="8" fill="#000" opacity=".25"/>
    <path d="M60 150 L52 166 M140 150 L148 166" stroke="#3a2f44" stroke-width="8" stroke-linecap="round"/>
    <path d="M30 70 Q30 160 100 160 Q170 160 170 70 Z" fill="#3a2f44"/><path d="M38 76 Q40 148 100 150" stroke="#5a4b66" stroke-width="6" fill="none"/>
    <ellipse cx="100" cy="70" rx="74" ry="18" fill="#4a3d56"/><ellipse cx="100" cy="70" rx="64" ry="13" fill="${col}" class="brew"/>
    <circle class="bub b1" cx="80" cy="66" r="6" fill="${col}"/><circle class="bub b2" cx="112" cy="68" r="4" fill="${col}"/><circle class="bub b3" cx="128" cy="64" r="5" fill="${col}"/>
    </svg>`;
  };
})(window.A);
