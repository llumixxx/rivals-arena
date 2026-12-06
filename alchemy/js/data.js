/* 연금술의 세계 — 게임 데이터 (재료, 맵, 몬스터, 보스, 아이템 1296종, 스킬) */
window.A = window.A || {};
(function (A) {
  'use strict';
  const GRADES = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
  const GNAME = ['일반', '보통', '고급', '희귀', '영웅', '전설', '신화', '초월', '절대'];
  const GCOL = ['#9aa0a6', '#e5e7eb', '#4ade80', '#60a5fa', '#c084fc', '#fb923c', '#f43f5e', '#facc15', '#ffffff'];
  const GMULT = [1, 1.6, 2.5, 4, 6.5, 10, 16, 26, 42];
  const SKILL_SLOTS = [1, 1, 2, 2, 3, 3, 4, 4, 5];

  const TAGS = ['metal', 'wood', 'leather', 'cloth', 'gem', 'herb', 'bone', 'essence', 'feather', 'scale', 'stone', 'liquid'];
  const TAGN = { metal: '금속', wood: '나무', leather: '가죽', cloth: '천', gem: '보석', herb: '약초', bone: '뼈', essence: '정수', feather: '깃털', scale: '비늘', stone: '암석', liquid: '액체' };
  const ELN = { fire: '불', ice: '얼음', thunder: '번개', dark: '어둠', light: '빛', poison: '독', earth: '대지', wind: '바람' };
  const ELCOL = { fire: '#ff6a2a', ice: '#7fdcff', thunder: '#ffe14d', dark: '#7a3cff', light: '#fff1a8', poison: '#8be04e', earth: '#b98a4a', wind: '#a8f0d8' };
  const TAGCOL = { metal: '#a9b4c2', wood: '#a0703f', leather: '#9b6a45', cloth: '#e9dcc5', gem: '#62c6ff', herb: '#5fbf5a', bone: '#efe6cf', essence: '#c69bff', feather: '#f5f1e6', scale: '#4fb39a', stone: '#8d8a86', liquid: '#6fb6ff' };

  // [이름, 성질, 속성, 얻는곳(m 채굴 / g 채집 / h 사냥)] — 7~9번은 희귀
  const MAPS = [
    { name: '햇살 초원', lv: 1, sky: ['#bfe9ff', '#e9f8ff'], ground: ['#8fd16a', '#7cc25a'], deco: 'meadow',
      mons: [['초록 슬라임', 'slime', '#5ad16a'], ['들토끼', 'beast', '#d9c2a5']],
      mats: [['돌멩이', 'stone', '', 'm'], ['들풀', 'herb', '', 'g'], ['나뭇가지', 'wood', '', 'g'], ['구리 광석', 'metal', '', 'm'], ['토끼 털', 'leather', '', 'h'], ['새 깃털', 'feather', 'wind', 'h'], ['맑은 이슬', 'liquid', '', 'g'], ['민들레 솜', 'cloth', 'wind', 'g'], ['초록 젤리', 'essence', '', 'h'], ['햇살 조각', 'gem', 'light', 'm']] },
    { name: '속삭이는 숲', lv: 5, sky: ['#a7d8b0', '#d8f0d0'], ground: ['#4f8f45', '#44803c'], deco: 'forest',
      mons: [['숲 늑대', 'beast', '#7b7f8a'], ['성난 곰', 'beast', '#7a5232']],
      mats: [['참나무 목재', 'wood', '', 'g'], ['이끼', 'herb', '', 'g'], ['철광석', 'metal', '', 'm'], ['늑대 가죽', 'leather', '', 'h'], ['송진', 'liquid', '', 'g'], ['곰 발톱', 'bone', '', 'h'], ['나무껍질 섬유', 'cloth', '', 'g'], ['독버섯', 'herb', 'poison', 'g'], ['요정 가루', 'essence', 'light', 'g'], ['숲의 정수', 'essence', 'earth', 'h']] },
    { name: '바위 광산', lv: 15, sky: ['#5c5466', '#8a8094'], ground: ['#7d7468', '#6e665c'], deco: 'mine',
      mons: [['동굴 박쥐', 'bat', '#5b4a7a'], ['바위 골렘', 'golem', '#8b8b8b']],
      mats: [['석탄', 'stone', 'fire', 'm'], ['강철 원석', 'metal', '', 'm'], ['화강암', 'stone', 'earth', 'm'], ['박쥐 날개', 'leather', 'dark', 'h'], ['석영', 'gem', '', 'm'], ['유황', 'liquid', 'fire', 'm'], ['동굴 버섯', 'herb', '', 'g'], ['은광석', 'metal', 'light', 'm'], ['골렘 파편', 'stone', 'earth', 'h'], ['자수정', 'gem', 'dark', 'm']] },
    { name: '황금 사막', lv: 35, sky: ['#ffd89a', '#fff0cf'], ground: ['#e6c27a', '#dbb46a'], deco: 'desert',
      mons: [['사막 전갈', 'bug', '#d39b3a'], ['미라 병사', 'golem', '#d8cfae']],
      mats: [['모래 유리', 'gem', '', 'm'], ['선인장 즙', 'liquid', '', 'g'], ['낙타 가죽', 'leather', '', 'h'], ['전갈 껍질', 'scale', 'poison', 'h'], ['태양초', 'herb', 'fire', 'g'], ['금광석', 'metal', 'light', 'm'], ['미라 붕대', 'cloth', 'dark', 'h'], ['고대 뼈', 'bone', '', 'h'], ['사막 장미석', 'gem', 'earth', 'm'], ['모래폭풍 정수', 'essence', 'wind', 'h']] },
    { name: '안개 늪', lv: 70, sky: ['#7e9a8a', '#b5c7b8'], ground: ['#566e4f', '#4b6145'], deco: 'swamp',
      mons: [['늪 리자드', 'beast', '#4f7a4a'], ['안개 망령', 'ghost', '#a9b8c9']],
      mats: [['늪지 진흙', 'stone', 'earth', 'g'], ['거머리 즙', 'liquid', 'poison', 'h'], ['리자드 비늘', 'scale', '', 'h'], ['늪 연꽃', 'herb', 'light', 'g'], ['흑요석', 'stone', 'dark', 'm'], ['썩은 뼈', 'bone', 'poison', 'h'], ['망령의 천', 'cloth', 'dark', 'h'], ['마녀 버섯', 'herb', 'poison', 'g'], ['독룡 송곳니', 'bone', 'poison', 'h'], ['안개 정수', 'essence', 'dark', 'g']] },
    { name: '얼음 설원', lv: 130, sky: ['#cfe8ff', '#f1f8ff'], ground: ['#eef5ff', '#dde9f7'], deco: 'snow',
      mons: [['설원 예티', 'golem', '#e8f2ff'], ['서리늑대', 'beast', '#9fd3ff']],
      mats: [['만년설', 'liquid', 'ice', 'g'], ['서리 결정', 'gem', 'ice', 'm'], ['북극곰 모피', 'leather', 'ice', 'h'], ['빙철 광석', 'metal', 'ice', 'm'], ['설화', 'herb', 'ice', 'g'], ['매머드 상아', 'bone', '', 'h'], ['빙하 석판', 'stone', 'ice', 'm'], ['푸른 사파이어', 'gem', 'ice', 'm'], ['서리늑대 송곳니', 'bone', 'ice', 'h'], ['빙결 정수', 'essence', 'ice', 'h']] },
    { name: '불꽃 화산', lv: 220, sky: ['#5a1f1a', '#a9402a'], ground: ['#4a2a24', '#3d221d'], deco: 'volcano',
      mons: [['샐러맨더', 'beast', '#ff6a2a'], ['화염 정령', 'ghost', '#ffb02a']],
      mats: [['용암석', 'stone', 'fire', 'm'], ['흑철 광석', 'metal', 'fire', 'm'], ['화산재', 'stone', 'fire', 'g'], ['불꽃꽃', 'herb', 'fire', 'g'], ['샐러맨더 가죽', 'leather', 'fire', 'h'], ['화염 결정', 'gem', 'fire', 'm'], ['불사조 깃털', 'feather', 'fire', 'h'], ['루비', 'gem', 'fire', 'm'], ['마그마 핵', 'stone', 'fire', 'm'], ['화염 정수', 'essence', 'fire', 'h']] },
    { name: '수정 동굴', lv: 350, sky: ['#2a2350', '#4b3f8a'], ground: ['#3a3366', '#332d5a'], deco: 'crystal',
      mons: [['수정 거미', 'bug', '#b9a6ff'], ['동굴룡', 'dragon', '#5fd0c8']],
      mats: [['순수 수정', 'gem', 'light', 'm'], ['빛나는 이끼', 'herb', 'light', 'g'], ['미스릴 광석', 'metal', 'light', 'm'], ['수정 거미줄', 'cloth', '', 'h'], ['에테르 이슬', 'liquid', 'light', 'g'], ['동굴룡 비늘', 'scale', '', 'h'], ['별빛 버섯', 'herb', '', 'g'], ['프리즘 조각', 'gem', 'light', 'm'], ['다이아몬드', 'gem', '', 'm'], ['수정 정수', 'essence', 'light', 'h']] },
    { name: '하늘섬', lv: 520, sky: ['#7fc8ff', '#e7f6ff'], ground: ['#bfe6a6', '#a9d98e'], deco: 'sky',
      mons: [['그리핀', 'bat', '#e8c26a'], ['폭풍 정령', 'ghost', '#9bd7ff']],
      mats: [['구름 솜', 'cloth', 'wind', 'g'], ['천공 깃털', 'feather', 'wind', 'h'], ['하늘 나무', 'wood', 'wind', 'g'], ['번개 결정', 'gem', 'thunder', 'm'], ['오리하르콘', 'metal', 'thunder', 'm'], ['그리핀 발톱', 'bone', 'wind', 'h'], ['천사의 깃', 'feather', 'light', 'h'], ['별조각', 'gem', 'light', 'm'], ['폭풍 비늘', 'scale', 'thunder', 'h'], ['천공 정수', 'essence', 'wind', 'h']] },
    { name: '심연', lv: 750, sky: ['#0b0618', '#2a1244'], ground: ['#1d1230', '#170e27'], deco: 'abyss',
      mons: [['공허의 망령', 'ghost', '#8a4ad8'], ['심연 마수', 'dragon', '#5a2a8a']],
      mats: [['공허석', 'stone', 'dark', 'm'], ['암흑 물질', 'liquid', 'dark', 'g'], ['아다만티움', 'metal', 'dark', 'm'], ['심연 비늘', 'scale', 'dark', 'h'], ['영혼 조각', 'essence', 'dark', 'h'], ['시간의 모래', 'stone', 'light', 'g'], ['고대신 뼈', 'bone', '', 'h'], ['혼돈 결정', 'gem', 'dark', 'm'], ['블랙홀 핵', 'essence', 'dark', 'm'], ['심연 정수', 'essence', 'dark', 'h']] }
  ];

  const MATS = [], MAT = {};
  MAPS.forEach((m, mi) => {
    m.idx = mi;
    m.matIds = m.mats.map(([name, tag, el, src], i) => {
      const id = 'm' + mi + '_' + i;
      const o = { id, name, tag, el, src, tier: mi + 1, rare: i >= 7, map: mi, color: el ? ELCOL[el] : TAGCOL[tag] };
      MATS.push(o); MAT[id] = o; return id;
    });
  });
  const BOSSES = [
    { name: '고대수 엘더우드', lv: 20, shape: 'tree', color: '#4a8a3a', mat: ['고대수의 심장', 'essence', 'earth'], map: 1 },
    { name: '용암 거인 이그니스', lv: 120, shape: 'giant', color: '#e2552a', mat: ['용암 거인의 핵', 'stone', 'fire'], map: 4 },
    { name: '빙룡 프로스트윙', lv: 280, shape: 'dragon', color: '#8fd3ff', mat: ['빙룡의 역린', 'scale', 'ice'], map: 6 },
    { name: '심연 군주 녹타르', lv: 500, shape: 'lord', color: '#6a2ab0', mat: ['심연 군주의 눈', 'gem', 'dark'], map: 8 },
    { name: '세계를 먹는 자 오메가', lv: 800, shape: 'omega', color: '#1a1030', mat: ['세계의 파편', 'essence', 'light'], map: 9 }
  ];
  BOSSES.forEach((b, i) => {
    b.idx = i;
    const id = 'b' + i; b.matId = id;
    const [name, tag, el] = b.mat;
    const o = { id, name, tag, el, src: 'boss', tier: Math.min(12, b.map + 3), rare: true, boss: true, map: b.map, color: ELCOL[el] };
    MATS.push(o); MAT[id] = o;
  });
  const FAIL_MAT = { id: 'x0', name: '연금 찌꺼기', tag: 'stone', el: '', src: 'fail', tier: 1, rare: false, map: 0, color: '#6b6158', junk: true };
  MATS.push(FAIL_MAT); MAT.x0 = FAIL_MAT;

  /* ---------- 아이템 1296종 ---------- */
  // [이름, 키, 공격배율, 공격속도]
  const WTYPES = [['검', 'sword', 1, 1], ['대검', 'greatsword', 1.35, .75], ['단검', 'dagger', .75, 1.45], ['창', 'spear', 1.1, .95], ['도끼', 'axe', 1.25, .8], ['망치', 'hammer', 1.4, .7], ['활', 'bow', 1.05, 1], ['석궁', 'crossbow', 1.2, .82], ['지팡이', 'staff', 1.15, .9], ['마도서', 'tome', 1.0, 1.05], ['낫', 'scythe', 1.3, .8], ['채찍', 'whip', .9, 1.2], ['건틀릿', 'gauntlet', .85, 1.35], ['총', 'gun', 1.15, .95]];
  const ATYPES = [['투구', 'helm'], ['갑옷', 'armor'], ['신발', 'boots'], ['망토', 'cape'], ['방패', 'shield'], ['장갑', 'gloves'], ['반지', 'ring'], ['목걸이', 'amulet']];
  const ADJ = [
    ['녹슨', '낡은', '부서진', '투박한', '엉성한', '금간', '무딘', '초라한'],
    ['평범한', '견습생의', '단단한', '가벼운', '수수한', '쓸만한', '손때 묻은', '소박한'],
    ['강철', '숙련된', '날렵한', '튼튼한', '푸른', '사냥꾼의', '은빛', '정교한'],
    ['기사의', '마력 깃든', '서리', '불꽃', '바람의', '룬 새긴', '달빛', '폭풍'],
    ['정령의', '비룡의', '수호자의', '성기사의', '그림자', '천둥의', '심해의', '황혼의'],
    ['영웅의', '용살자의', '대마법사의', '불멸의', '성스러운', '혼돈의', '별빛', '파멸의'],
    ['전설의', '신수의', '태양신의', '명계의', '천공의', '고룡의', '초월한', '영겁의'],
    ['신화의', '창세의', '종언의', '천지개벽', '무한의', '운명의', '절대자의', '성좌의'],
    ['세계수의', '시공을 가르는', '만물의 근원', '신을 벤', '태초의 빛', '영원불멸', '우주를 삼킨', '세계 최강의']
  ];
  const ITEMS = [], ITEM = {}, BYCAT = {};
  const CATS = WTYPES.map(w => ({ key: w[1], name: w[0], kind: 'weapon', slot: 'weapon', mul: w[2], spd: w[3] }))
    .concat(ATYPES.map(a => ({ key: a[1], name: a[0], kind: 'armor', slot: a[1], mul: 1, spd: 0 })));
  const CAT = {}; CATS.forEach(c => CAT[c.key] = c);
  CATS.forEach((c, ci) => {
    BYCAT[c.key] = [];
    for (let g = 0; g < 9; g++) {
      const arr = []; const n = c.kind === 'weapon' ? 8 : 4;
      for (let k = 0; k < n; k++) {
        const adj = ADJ[g][c.kind === 'weapon' ? k : (k * 2 + ci) % 8];
        const id = c.key + '_' + g + '_' + k;
        const it = { id, name: adj + ' ' + c.name, cat: c.key, kind: c.kind, slot: c.slot, grade: g, no: ITEMS.length + 1 };
        ITEMS.push(it); ITEM[id] = it; arr.push(id);
      }
      BYCAT[c.key].push(arr);
    }
  });
  // 재료 성질 → 만들어지는 종류 친화도
  const AFF = {
    sword: { metal: 3, gem: 1, essence: .5 }, greatsword: { metal: 3, stone: 1.5, bone: .6 }, dagger: { metal: 2, bone: 1.5, liquid: 1 },
    spear: { wood: 2, metal: 2, bone: 1 }, axe: { metal: 2, wood: 2, stone: 1 }, hammer: { stone: 2.4, metal: 1.6 },
    bow: { wood: 3, feather: 2, cloth: 1 }, crossbow: { wood: 2, metal: 1.5, feather: 1 }, staff: { wood: 2, gem: 2, essence: 1.5 },
    tome: { cloth: 2, essence: 2, herb: 1.2, liquid: 1 }, scythe: { bone: 2.5, metal: 1.5, essence: 1 }, whip: { leather: 3, scale: 1 },
    gauntlet: { metal: 1.5, leather: 1.5, scale: 1.5 }, gun: { metal: 2.5, liquid: 1, stone: 1 },
    helm: { metal: 2, bone: 1, scale: .6 }, armor: { metal: 2, scale: 2, leather: 1, cloth: 1 }, boots: { leather: 3, cloth: 1 },
    cape: { cloth: 3, feather: 1.5 }, shield: { wood: 1.5, metal: 2, scale: 1.5, stone: 1 }, gloves: { leather: 2, cloth: 2 },
    ring: { gem: 2, metal: .8 }, amulet: { gem: 1.7, essence: 1.2, liquid: .5 }
  };
  const EQUIP_SLOTS = [['weapon', '무기'], ['shield', '방패'], ['helm', '투구'], ['armor', '갑옷'], ['gloves', '장갑'], ['boots', '신발'], ['cape', '망토'], ['ring', '반지'], ['amulet', '목걸이']];

  /* ---------- 스킬 ---------- */
  // [id, 이름, 설명, 레벨당 수치]
  const SKILLS = [
    ['crit', '치명타', '치명타 확률 +{v}%', 4], ['critd', '치명 강화', '치명타 피해 +{v}%', 12], ['double', '연속 공격', '{v}% 확률로 한 번 더 공격', 4],
    ['pierce', '방어 관통', '적 방어 {v}% 무시', 6], ['power', '강타', '공격력 +{v}%', 5], ['guard', '철벽', '방어력 +{v}%', 6],
    ['vital', '생명력', '최대 체력 +{v}%', 6], ['haste', '신속', '공격 속도 +{v}%', 5], ['leech', '흡혈', '준 피해의 {v}% 회복', 2],
    ['burn', '화염 부여', '타격 시 공격력의 {v}% 화상', 6], ['freeze', '빙결', '{v}% 확률로 적의 다음 공격 봉인', 3], ['thunder', '낙뢰', '{v}% 확률로 번개 추가 피해', 5],
    ['poison', '맹독', '타격 시 공격력의 {v}% 독', 4], ['exec', '처형', '체력 30% 이하 적에게 피해 +{v}%', 10], ['reflect', '가시', '받은 피해의 {v}% 반사', 5],
    ['regen', '재생', '초당 최대 체력의 {v}% 회복', .4], ['dodge', '회피', '{v}% 확률로 공격 회피', 3], ['shield', '보호막', '전투 시작 시 체력 {v}% 보호막', 8],
    ['berserk', '광폭화', '체력 40% 이하일 때 공격력 +{v}%', 10], ['giant', '거인 사냥', '보스에게 피해 +{v}%', 8], ['luck', '행운', '재료 획득 +{v}%', 6],
    ['gold', '황금손', '골드 획득 +{v}%', 8], ['exp', '깨달음', '경험치 획득 +{v}%', 6], ['gather', '채집 달인', '채집 속도 +{v}%', 8],
    ['alch', '연금 숙련', '연성 등급 운 +{v}', .08]
  ].map(([id, name, desc, per]) => ({ id, name, desc, per }));
  const SKILL = {}; SKILLS.forEach(s => SKILL[s.id] = s);

  const NICK_A = ['별빛', '달빛', '검은', '하얀', '작은', '용감한', '졸린', '불꽃', '얼음', '번개', '초코', '딸기', '민트', '고독한', '전설의', '배고픈', '황금', '푸른', '수상한', '귀여운'];
  const NICK_B = ['연금사', '기사', '고양이', '늑대', '마법사', '토끼', '용', '여우', '곰돌', '수호자', '방랑자', '도적', '궁수', '현자', '광부', '대장장이'];

  Object.assign(A, { GRADES, GNAME, GCOL, GMULT, SKILL_SLOTS, TAGS, TAGN, ELN, ELCOL, TAGCOL, MAPS, MATS, MAT, BOSSES, ITEMS, ITEM, BYCAT, CATS, CAT, AFF, EQUIP_SLOTS, SKILLS, SKILL, NICK_A, NICK_B });
})(window.A);
