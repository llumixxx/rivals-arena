/* v11 콘텐츠: 유니크 장비, 펫(동료), 스킨(코스튬), 던전, 전투 밸런스 기준
   data.js → core.js → regions.js 다음에 불러옴 */
(function (A) {
  'use strict';

  /* ---------- 유니크 장비 (던전·필드 보스에서만) ----------
     정해진 이름·스킬(높은 레벨)·추가 효과. 능력치는 같은 등급 일반 장비의 1.35배 */
  const U = (id, name, cat, grade, s, desc, icon, src) => ({ id: 'uq_' + cat + '_' + id, name, cat, grade, s, desc, icon, src, unique: true });
  A.UNIQUES = [
    U(0, '고블린 왕의 몽둥이', 'hammer', 4, [['power', 4], ['giant', 4]], '고블린 동굴의 왕이 휘두르던 몽둥이', /^HammerGolden|^hammer/, 'd0'),
    U(1, '동굴 박쥐 망토', 'cape', 4, [['dodge', 4], ['haste', 3]], '어둠 속에서 날렵해져요', /^Cloak/, 'd0'),
    U(2, '광부의 행운 반지', 'ring', 5, [['luck', 6], ['gather', 5], ['gold', 4]], '채집할 때 행운이 따라요', /^RingGoldJewel/, 'd1'),
    U(3, '무너진 갱도의 곡괭이검', 'greatsword', 5, [['pierce', 6], ['power', 4], ['exec', 3]], '바위도 쪼개는 육중한 칼날', /^SwordFlaming|^Sword/, 'd1'),
    U(4, '천공의 활 「제피로스」', 'bow', 6, [['double', 6], ['crit', 5], ['haste', 4]], '바람이 화살을 실어 날라요', /^BowGolden|^Bow/, 'd2'),
    U(5, '구름 신전의 관', 'helm', 6, [['vital', 5], ['regen', 5], ['exp', 4]], '신전 사제들의 축복', /^HelmetGolden|^helment-gold/, 'd2'),
    U(6, '천둥의 성창', 'spear', 6, [['thunder', 7], ['pierce', 5]], '찌를 때마다 번개가 떨어져요', /^TridenGolden|^spear-gold/, 'd2'),
    U(7, '망령 기사의 대검', 'greatsword', 7, [['leech', 6], ['berserk', 6], ['power', 5]], '피를 마실수록 강해지는 저주받은 검', /^SwordMagical|^Sword/, 'd3'),
    U(8, '묘지기의 등불', 'amulet', 7, [['regen', 6], ['shield', 6], ['vital', 5]], '죽음의 문턱에서 지켜 줘요', /^NecklaceGold|^Necklace/, 'd3'),
    U(9, '해골 황제의 왕관', 'helm', 7, [['crit', 6], ['critd', 7], ['giant', 5]], '왕의 위엄이 치명타를 부른다', /^HelmetCrown|^Crown|^helment-gold/, 'd3'),
    U(10, '혼돈의 지팡이', 'staff', 8, [['burn', 7], ['freeze', 6], ['thunder', 6]], '불·얼음·번개를 한 번에', /^StaffRedStriped|^Staff/, 'd4'),
    U(11, '탑의 수호 방패 「아이기스」', 'shield', 8, [['guard', 8], ['reflect', 7], ['shield', 6]], '모든 공격을 되돌려 보내요', /^ShieldCrestedCrown|^Shield/, 'd4'),
    U(12, '시간을 베는 검 「크로노스」', 'sword', 8, [['double', 8], ['crit', 7], ['haste', 6]], '혼돈의 탑 꼭대기의 전설', /^SwordMagical|^SwordFlaming/, 'd4'),
    U(13, '용사의 검', 'sword', 6, [['power', 5], ['crit', 4], ['giant', 4]], '필드 보스를 쓰러뜨린 자에게', /^SwordGolden|^sword-gold/, 'fb'),
    U(14, '용사의 갑옷', 'armor', 6, [['guard', 5], ['vital', 5]], '필드 보스를 쓰러뜨린 자에게', /^ArmorPlatemailStuddedGolden|^Armor/, 'fb'),
    U(15, '용사의 장화', 'boots', 6, [['haste', 5], ['dodge', 4]], '필드 보스를 쓰러뜨린 자에게', /^BootsGold|^Boots/, 'fb'),
    U(16, '황금 잉어 낚싯대검', 'sword', 5, [['luck', 6], ['gold', 6], ['crit', 3]], '낚시터의 전설이 된 검', /^Sword/, 'fish'),
    U(17, '룰렛 여왕의 목걸이', 'amulet', 6, [['luck', 7], ['gold', 7], ['alch', 5]], '행운의 여신이 미소 지어요', /^NecklaceGoldJewel|^Necklace/, 'roul'),
    U(18, '대회 우승 망토', 'cape', 6, [['alch', 7], ['exp', 5], ['vital', 3]], '연금술 대회 챔피언의 증표', /^Cloak/, 'contest'),
    U(19, '드래곤 슬레이어', 'greatsword', 8, [['giant', 9], ['power', 7], ['exec', 6]], '세상에 단 하나뿐인 용 잡는 검', /^SwordFlaming|^Sword/, 'd4'),
    U(20, '그림자 단검', 'dagger', 7, [['double', 7], ['poison', 7], ['dodge', 5]], '보이지 않는 칼날', /^Dagger|^dagger/, 'd3'),
    U(21, '세계수의 지팡이', 'staff', 7, [['regen', 7], ['vital', 6], ['exp', 6]], '생명이 흘러넘쳐요', /^Staff|^Wand/, 'd2'),
    U(22, '불사조 장갑', 'gloves', 7, [['burn', 7], ['regen', 5], ['power', 4]], '불꽃은 꺼지지 않아요', /^Gloves|^gloves/, 'd3'),
    U(23, '별의 반지', 'ring', 8, [['crit', 8], ['critd', 8], ['luck', 6]], '밤하늘의 별이 깃든 반지', /^RingGoldMagic|^Ring/, 'd4')
  ];
  A.UMAP = {};
  A.UNIQUES.forEach(u => {
    const c = A.CAT[u.cat]; const it = { id: u.id, name: u.name, cat: u.cat, kind: c.kind, slot: c.slot, grade: u.grade, no: 900, unique: true, icon: u.icon, desc: u.desc, src: u.src, us: u.s };
    A.ITEM[u.id] = it; A.UMAP[u.id] = it;
  });
  A.makeUnique = function (id) {
    const it = A.ITEM[id], S = A.S; if (!it) return null;
    const inst = { u: S.uid++, id, p: +(30 * A.GMULT[it.grade] * 1.35 * (1 + Math.random() * .1)).toFixed(1), up: 0, el: '', s: it.us.map(x => x.slice()), by: '유니크' };
    S.items.push(inst); S.found[id] = (S.found[id] || 0) + 1; if (it.grade > S.best) S.best = it.grade; A.autoEquipNew && A.autoEquipNew(inst); A.save();
    A.emit('unique', inst); return inst;
  };
  A.uniquesFrom = src => A.UNIQUES.filter(u => u.src === src).map(u => u.id);

  /* ---------- 펫 (동료) ----------
     몬스터가 동료가 됨: 알을 부화하거나, 싸워 이긴 몬스터가 가끔 동료가 되고 싶어 함
     별(1~5)이 높을수록 강하고 스킬이 많음. 레벨은 주인 레벨까지 */
  A.PET_STAR = ['', '★', '★★', '★★★', '★★★★', '★★★★★'];
  A.PET_SKILLS = [
    { st: 1, id: 'tackle', name: '몸통 박치기', mul: 1.0 },
    { st: 2, id: 'cheer', name: '응원', buff: 'atk', v: .25, turns: 3 },
    { st: 3, id: 'pheal', name: '치유의 숨결', heal: .22 },
    { st: 4, id: 'psweep', name: '휩쓸기', aoe: 1, mul: .9 },
    { st: 5, id: 'pguard', name: '수호의 날개', shield: .3 }
  ];
  A.EGGS = {
    egg1: { name: '평범한 알', w: [0, 60, 30, 9, 1, 0], price: L => 1500 + L * 60 },
    egg2: { name: '반짝이는 알', w: [0, 0, 40, 40, 17, 3], price: L => 20000 + L * 400 },
    egg3: { name: '전설의 알', w: [0, 0, 0, 30, 50, 20], price: null }
  };
  A.allMonTypes = () => { const out = []; A.MAPS.forEach((m, mi) => m.mons.forEach((t, ti) => out.push({ mi, ti, t }))); return out; };
  A.petType = p => A.MAPS[p.mi].mons[p.ti];
  A.addPet = function (mi, ti, star, how) {
    const S = A.S; S.pets = S.pets || []; const t = A.MAPS[mi].mons[ti];
    const p = { u: S.uid++, mi, ti, star, lv: Math.max(1, Math.min(S.lv, 1 + Math.floor(A.mapLv(mi)[0] * .5))), exp: 0, name: t[0], how: how || '' };
    S.pets.push(p); if (!S.pet) S.pet = p.u; A.save(); A.emit('pets'); return p;
  };
  A.hatch = function (egg) {
    const S = A.S, E = A.EGGS[egg]; if (!E || !(S.cons[egg] > 0)) return null; S.cons[egg]--;
    let r = Math.random() * 100, star = 1; for (let s = 1; s <= 5; s++) { r -= E.w[s]; if (r < 0) { star = s; break; } }
    const all = A.allMonTypes(), pick = all[Math.floor(Math.random() * all.length)];
    return A.addPet(pick.mi, pick.ti, star, E.name);
  };
  A.petStat = function (p) {
    const T = A.typStat(p.lv), k = .32 + p.star * .11;
    return { atk: Math.round(T.atk * k), def: Math.round(T.def * k), hp: Math.round(T.hp * (k + .1)), spd: 95 + p.star * 3 };
  };
  A.petNeed = lv => Math.round(A.needExp(lv) * .8);
  A.petGainExp = function (p, n) { const S = A.S; p.exp += n; let up = 0; while (p.lv < S.lv && p.exp >= A.petNeed(p.lv)) { p.exp -= A.petNeed(p.lv); p.lv++; up++; } if (p.lv >= S.lv) p.exp = Math.min(p.exp, A.petNeed(p.lv) - 1); return up; };
  A.activePet = () => { const S = A.S; return S && S.pets ? S.pets.find(p => p.u === S.pet) || null : null; };

  /* ---------- 스킨 (코스튬) : 장비 모양 위에 덮어씀, 능력치는 그대로 ---------- */
  A.SKINS = [
    { id: 'knight', name: '왕국 기사단', price: 30000, over: { armor: 5, helm: 6, cape: 3 }, aura: null, desc: '은빛 갑옷과 푸른 망토' },
    { id: 'mage', name: '대마법사 로브', price: 30000, over: { armor: -1, cloth: 'purple', cloth2: 'navy', hat: { kind: 'wizard' }, cape: 5 }, aura: '#9b6bff', desc: '보라빛 기운이 감돌아요' },
    { id: 'royal', name: '황금 왕족', price: 250000, over: { armor: 7, helm: 7, cape: 6, boots: 7, gloves: 7 }, aura: '#ffd23f', desc: '번쩍이는 황금 갑옷' },
    { id: 'ranger', name: '숲의 순찰자', price: 20000, over: { armor: 0, cloth: 'forest', cloth2: 'brown', cape: 2, helm: -1 }, aura: null, desc: '초록 망토의 사냥꾼' },
    { id: 'pirate', name: '해적 선장', price: 60000, over: { armor: -1, cloth: 'red', cloth2: 'black', cape: 1, helm: 2 }, aura: null, desc: '바다를 누비는 선장' },
    { id: 'santa', name: '산타 클로스', price: 50000, over: { armor: -1, cloth: 'red', cloth2: 'red', cape: 6, helm: -1, hat: { kind: 'wizard' } }, aura: '#ffffff', desc: '12월 한정! 메리 크리스마스' },
    { id: 'viking', name: '바이킹 전사', price: 80000, over: { armor: 3, helm: 8, cape: 1 }, aura: null, desc: '뿔 투구의 용맹한 전사' },
    { id: 'skeleton', name: '해골 병사', price: 120000, mon: { body: 'skeleton', head: 'skeleton' }, aura: '#7fdcff', desc: '달그락달그락' },
    { id: 'orc', name: '오크 대장', price: 120000, mon: { head: 'orc_male', skin: 'green', armor: 2 }, aura: null, desc: '무시무시한 오크' },
    { id: 'wolf', name: '늑대 인간', price: 150000, mon: { head: 'wolf_male', skin: 'fur_grey', armor: 0 }, aura: '#c8d0e0', desc: '보름달이 뜨면…' },
    { id: 'minotaur', name: '미노타우로스', price: 300000, mon: { head: 'minotaur', skin: 'fur_brown', armor: 6 }, aura: '#ff6b3c', desc: '미궁의 지배자' },
    { id: 'angel', name: '천사의 빛', price: 500000, over: { armor: 6, helm: -1, cape: 8, cloth: 'white' }, aura: '#fff6c0', desc: '눈부신 날개 빛 (던전 보상으로도)' },
    { id: 'demon', name: '마왕의 그림자', price: 800000, over: { armor: 8, helm: 8, cape: 5 }, aura: '#ff2a6d', desc: '혼돈의 탑 30층 돌파자의 증표' }
  ];
  A.SKINMAP = {}; A.SKINS.forEach(s => A.SKINMAP[s.id] = s);
  A.skinOf = S => S && S.skin && A.SKINMAP[S.skin] || null;

  /* ---------- 던전 ----------
     층마다: 갈림길 고르기(전투/정예/보물/샘/상인/함정) → 마지막 층 보스. 체력·마나는 층 사이에 이어짐
     lv: [첫 층 레벨, 마지막 층 레벨], floors: 층 수, mons: 나오는 몬스터 맵(그 맵 몬스터 종류) */
  A.DUNGEONS = [
    { id: 'd0', name: '고블린 동굴', vill: 0, lv: [12, 30], floors: 5, mons: [1, 2], bg: ['#2a2016', '#5a4630'], boss: [2, 0], bossName: '고블린 왕 그롬', key: null, desc: '초보 모험가의 첫 시련. 고블린 왕이 산대요.' },
    { id: 'd1', name: '무너진 광산', vill: 1, lv: [70, 120], floors: 7, mons: [2, 3, 4], bg: ['#1c1a22', '#4a4050'], boss: [2, 1], bossName: '광산의 골렘 왕', key: null, desc: '어둠 속 광부들의 원혼과 골렘.' },
    { id: 'd2', name: '하늘 신전', vill: 2, lv: [200, 300], floors: 8, mons: [7, 8], bg: ['#1a2a4a', '#7ab0e0'], boss: [8, 1], bossName: '폭풍의 신수 템페스트', key: null, desc: '구름 위 잊힌 신전. 번개가 지켜요.' },
    { id: 'd3', name: '망령의 지하묘지', vill: 3, lv: [480, 640], floors: 10, mons: [9, 12], bg: ['#120a18', '#3a2048'], boss: [12, 1], bossName: '해골 황제 네크로스', key: null, desc: '망자의 왕이 잠든 곳. 각오하고 들어가요.' },
    { id: 'd4', name: '혼돈의 탑', vill: 0, lv: [50, 999], floors: 0, mons: null, bg: ['#0e0a14', '#4a1a3a'], boss: null, bossName: '탑의 수문장', key: null, desc: '끝없는 탑. 층마다 강해져요. 최고 기록에 도전!' }
  ];
  A.DMAP = {}; A.DUNGEONS.forEach(d => A.DMAP[d.id] = d);
  A.towerLv = f => Math.min(999, 40 + f * 12);

  /* ---------- 속성 (약점 1.6배 · 내성 0.6배) ---------- */
  A.ELEM = { fire: ['불', '#ff7a2a'], ice: ['얼음', '#7fdcff'], thunder: ['번개', '#fff06a'], holy: ['빛', '#fff3b0'], dark: ['어둠', '#c69bff'], nature: ['자연', '#9cff5a'] };
  // 맵 바이옴 → [약점, 내성]
  A.BIOME_EL = { meadow: ['fire', 'nature'], forest: ['fire', 'nature'], mine: ['thunder', 'fire'], desert: ['ice', 'fire'], swamp: ['fire', 'nature'], snow: ['fire', 'ice'], volcano: ['ice', 'fire'], crystal: ['dark', 'holy'], sky: ['dark', 'thunder'], abyss: ['holy', 'dark'], mushroom: ['fire', 'nature'], beach: ['thunder', 'ice'], ghost: ['holy', 'dark'], candy: ['fire', 'ice'], machine: ['thunder', 'fire'] };
  A.SKILL_EL = { fire: 'fire', meteor: 'fire', dragon: 'fire', w_god: 'fire', ice: 'ice', thunder: 'thunder', a_storm: 'thunder', holy: 'holy', bless: 'holy', k_wall: 'holy', drain: 'dark', p_undying: 'dark', time: 'dark', poison: 'nature', a_rain: 'nature', star: 'holy', l_star: 'holy' };
})(window.A);
