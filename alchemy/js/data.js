/* 연금술의 세계 v2 — 게임 데이터 */
window.A = window.A || {};
(function (A) {
  'use strict';
  const GRADES = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
  const GNAME = ['일반', '보통', '고급', '희귀', '영웅', '전설', '신화', '초월', '절대'];
  const GCOL = ['#a3a3a3', '#f2f2f2', '#56d364', '#4aa8ff', '#b77dff', '#ff9a3c', '#ff4d6d', '#ffd23f', '#ffffff'];
  const GMULT = [1, 1.6, 2.5, 4, 6.5, 10, 16, 26, 42];
  // 등급 확률(%) — 오직 운. 레벨·재료와 상관없음
  const GCHANCE = [34, 26, 18, 11.4, 6, 3, 1.25, .25, .1];
  const SKILL_SLOTS = [1, 1, 2, 2, 3, 3, 4, 4, 5];

  const TAGN = { metal: '금속', wood: '나무', leather: '가죽', cloth: '천', gem: '보석', herb: '약초', bone: '뼈', essence: '정수', feather: '깃털', scale: '비늘', stone: '암석', liquid: '액체' };
  const ELN = { fire: '불', ice: '얼음', thunder: '번개', dark: '어둠', light: '빛', poison: '독', earth: '대지', wind: '바람' };
  const ELCOL = { fire: '#ff6a2a', ice: '#7fdcff', thunder: '#ffe14d', dark: '#8a5cff', light: '#fff1a8', poison: '#8be04e', earth: '#c28e52', wind: '#a8f0d8' };
  const TAGCOL = { metal: '#b4bfcc', wood: '#a8743f', leather: '#a0693f', cloth: '#efe2c8', gem: '#62c6ff', herb: '#5fbf5a', bone: '#f0e8d0', essence: '#c69bff', feather: '#f8f4ea', scale: '#4fb39a', stone: '#8f8b86', liquid: '#6fb6ff' };

  // 맵: 레벨 구분 없음. 맵마다 나오는 재료가 다름. [이름, 성질, 속성, 얻는곳 m 채굴 / g 채집 / h 사냥]
  const MAPS = [
    { name: '햇살 초원', biome: 'meadow', mons: [['초록 슬라임', 'slime', '#5ad16a'], ['들토끼', 'beast', '#e2c9a6']],
      mats: [['돌멩이', 'stone', '', 'm'], ['들풀', 'herb', '', 'g'], ['나뭇가지', 'wood', '', 'g'], ['구리 광석', 'metal', '', 'm'], ['토끼 털', 'leather', '', 'h'], ['새 깃털', 'feather', 'wind', 'h'], ['맑은 이슬', 'liquid', '', 'g'], ['민들레 솜', 'cloth', 'wind', 'g'], ['초록 젤리', 'essence', '', 'h'], ['햇살 조각', 'gem', 'light', 'm']] },
    { name: '속삭이는 숲', biome: 'forest', mons: [['숲 늑대', 'beast', '#8a8f99'], ['버섯 요정', 'slime', '#e05a4a']],
      mats: [['참나무 목재', 'wood', '', 'g'], ['이끼', 'herb', '', 'g'], ['철광석', 'metal', '', 'm'], ['늑대 가죽', 'leather', '', 'h'], ['송진', 'liquid', '', 'g'], ['곰 발톱', 'bone', '', 'h'], ['나무껍질 섬유', 'cloth', '', 'g'], ['독버섯', 'herb', 'poison', 'g'], ['요정 가루', 'essence', 'light', 'h'], ['숲의 정수', 'essence', 'earth', 'm']] },
    { name: '바위 광산', biome: 'mine', mons: [['동굴 박쥐', 'bat', '#6b5a8a'], ['바위 골렘', 'golem', '#9a9a9a']],
      mats: [['석탄', 'stone', 'fire', 'm'], ['강철 원석', 'metal', '', 'm'], ['화강암', 'stone', 'earth', 'm'], ['박쥐 날개', 'leather', 'dark', 'h'], ['석영', 'gem', '', 'm'], ['유황', 'liquid', 'fire', 'm'], ['동굴 버섯', 'herb', '', 'g'], ['은광석', 'metal', 'light', 'm'], ['골렘 파편', 'stone', 'earth', 'h'], ['자수정', 'gem', 'dark', 'm']] },
    { name: '황금 사막', biome: 'desert', mons: [['사막 전갈', 'bug', '#d39b3a'], ['미라 병사', 'golem', '#e0d6b4']],
      mats: [['모래 유리', 'gem', '', 'm'], ['선인장 즙', 'liquid', '', 'g'], ['낙타 가죽', 'leather', '', 'h'], ['전갈 껍질', 'scale', 'poison', 'h'], ['태양초', 'herb', 'fire', 'g'], ['금광석', 'metal', 'light', 'm'], ['미라 붕대', 'cloth', 'dark', 'h'], ['고대 뼈', 'bone', '', 'h'], ['사막 장미석', 'gem', 'earth', 'm'], ['모래폭풍 정수', 'essence', 'wind', 'g']] },
    { name: '안개 늪', biome: 'swamp', mons: [['늪 리자드', 'beast', '#5f8a55'], ['안개 망령', 'ghost', '#b9c8d9']],
      mats: [['늪지 진흙', 'stone', 'earth', 'g'], ['거머리 즙', 'liquid', 'poison', 'h'], ['리자드 비늘', 'scale', '', 'h'], ['늪 연꽃', 'herb', 'light', 'g'], ['흑요석', 'stone', 'dark', 'm'], ['썩은 뼈', 'bone', 'poison', 'h'], ['망령의 천', 'cloth', 'dark', 'h'], ['마녀 버섯', 'herb', 'poison', 'g'], ['독룡 송곳니', 'bone', 'poison', 'h'], ['안개 정수', 'essence', 'dark', 'm']] },
    { name: '얼음 설원', biome: 'snow', mons: [['설원 예티', 'golem', '#eef5ff'], ['서리늑대', 'beast', '#9fd3ff']],
      mats: [['만년설', 'liquid', 'ice', 'g'], ['서리 결정', 'gem', 'ice', 'm'], ['북극곰 모피', 'leather', 'ice', 'h'], ['빙철 광석', 'metal', 'ice', 'm'], ['설화', 'herb', 'ice', 'g'], ['매머드 상아', 'bone', '', 'h'], ['빙하 석판', 'stone', 'ice', 'm'], ['푸른 사파이어', 'gem', 'ice', 'm'], ['서리늑대 송곳니', 'bone', 'ice', 'h'], ['빙결 정수', 'essence', 'ice', 'h']] },
    { name: '불꽃 화산', biome: 'volcano', mons: [['샐러맨더', 'beast', '#ff6a2a'], ['화염 정령', 'ghost', '#ffb02a']],
      mats: [['용암석', 'stone', 'fire', 'm'], ['흑철 광석', 'metal', 'fire', 'm'], ['화산재', 'stone', 'fire', 'g'], ['불꽃꽃', 'herb', 'fire', 'g'], ['샐러맨더 가죽', 'leather', 'fire', 'h'], ['화염 결정', 'gem', 'fire', 'm'], ['불사조 깃털', 'feather', 'fire', 'h'], ['루비', 'gem', 'fire', 'm'], ['마그마 핵', 'stone', 'fire', 'm'], ['화염 정수', 'essence', 'fire', 'h']] },
    { name: '수정 동굴', biome: 'crystal', mons: [['수정 거미', 'bug', '#b9a6ff'], ['동굴룡', 'dragon', '#5fd0c8']],
      mats: [['순수 수정', 'gem', 'light', 'm'], ['빛나는 이끼', 'herb', 'light', 'g'], ['미스릴 광석', 'metal', 'light', 'm'], ['수정 거미줄', 'cloth', '', 'h'], ['에테르 이슬', 'liquid', 'light', 'g'], ['동굴룡 비늘', 'scale', '', 'h'], ['별빛 버섯', 'herb', '', 'g'], ['프리즘 조각', 'gem', 'light', 'm'], ['다이아몬드', 'gem', '', 'm'], ['수정 정수', 'essence', 'light', 'h']] },
    { name: '하늘섬', biome: 'sky', mons: [['그리핀', 'bat', '#e8c26a'], ['폭풍 정령', 'ghost', '#9bd7ff']],
      mats: [['구름 솜', 'cloth', 'wind', 'g'], ['천공 깃털', 'feather', 'wind', 'h'], ['하늘 나무', 'wood', 'wind', 'g'], ['번개 결정', 'gem', 'thunder', 'm'], ['오리하르콘', 'metal', 'thunder', 'm'], ['그리핀 발톱', 'bone', 'wind', 'h'], ['천사의 깃', 'feather', 'light', 'h'], ['별조각', 'gem', 'light', 'm'], ['폭풍 비늘', 'scale', 'thunder', 'h'], ['천공 정수', 'essence', 'wind', 'g']] },
    { name: '심연', biome: 'abyss', mons: [['공허의 망령', 'ghost', '#9a5ae8'], ['심연 마수', 'dragon', '#6a3a9a']],
      mats: [['공허석', 'stone', 'dark', 'm'], ['암흑 물질', 'liquid', 'dark', 'g'], ['아다만티움', 'metal', 'dark', 'm'], ['심연 비늘', 'scale', 'dark', 'h'], ['영혼 조각', 'essence', 'dark', 'h'], ['시간의 모래', 'stone', 'light', 'g'], ['고대신 뼈', 'bone', '', 'h'], ['혼돈 결정', 'gem', 'dark', 'm'], ['블랙홀 핵', 'essence', 'dark', 'm'], ['심연 정수', 'essence', 'dark', 'g']] },
    { name: '버섯 왕국', biome: 'mushroom', mons: [['버섯돌이', 'mushroom', '#e0503c'], ['포자 요정', 'ghost', '#f5c6ff']],
      mats: [['빨간 버섯갓', 'herb', '', 'g'], ['포자 가루', 'essence', 'poison', 'g'], ['균사 실', 'cloth', '', 'g'], ['버섯 기둥', 'wood', '', 'm'], ['이끼 돌', 'stone', 'earth', 'm'], ['버섯 즙', 'liquid', '', 'h'], ['독포자', 'herb', 'poison', 'h'], ['황금 버섯', 'gem', 'light', 'g'], ['버섯왕 왕관 조각', 'metal', 'light', 'm'], ['포자 정수', 'essence', 'earth', 'h']] },
    { name: '해적 해변', biome: 'beach', mons: [['집게 게', 'crab', '#ff6a4a'], ['해적 해골', 'skeleton', '#efe6d0']],
      mats: [['조개껍질', 'bone', '', 'g'], ['산호', 'gem', '', 'm'], ['해초', 'herb', '', 'g'], ['바닷물', 'liquid', 'ice', 'g'], ['돛천', 'cloth', 'wind', 'h'], ['난파선 목재', 'wood', '', 'm'], ['녹슨 닻', 'metal', '', 'm'], ['진주', 'gem', 'light', 'h'], ['해적 금화', 'metal', 'light', 'h'], ['바다 정수', 'essence', 'ice', 'm']] },
    { name: '유령 성', biome: 'castle', mons: [['유령 기사', 'skeleton', '#b8c4d8'], ['흡혈 박쥐', 'bat', '#8a2a4a']],
      mats: [['낡은 성벽돌', 'stone', '', 'm'], ['촛농', 'liquid', 'fire', 'g'], ['거미줄 천', 'cloth', '', 'g'], ['녹슨 갑옷 조각', 'metal', '', 'h'], ['해골', 'bone', 'dark', 'h'], ['검은 장미', 'herb', 'dark', 'g'], ['박쥐 가죽', 'leather', 'dark', 'h'], ['저주받은 보석', 'gem', 'dark', 'm'], ['유령의 눈물', 'liquid', 'dark', 'h'], ['망령 정수', 'essence', 'dark', 'g']] },
    { name: '사탕 왕국', biome: 'candy', mons: [['젤리곰', 'slime', '#ff7ab8'], ['쿠키 병정', 'golem', '#d9a066']],
      mats: [['설탕 결정', 'gem', 'light', 'm'], ['초콜릿 덩이', 'stone', '', 'm'], ['솜사탕', 'cloth', 'wind', 'g'], ['막대사탕', 'wood', '', 'g'], ['젤리', 'essence', '', 'h'], ['시럽', 'liquid', '', 'g'], ['민트잎', 'herb', 'ice', 'g'], ['무지개 사탕', 'gem', 'light', 'm'], ['황금 쿠키', 'metal', 'light', 'h'], ['달콤 정수', 'essence', 'light', 'h']] },
    { name: '기계 공장', biome: 'factory', mons: [['고철 로봇', 'robot', '#9aa6b4'], ['전기 드론', 'bat', '#ffd23f']],
      mats: [['톱니바퀴', 'metal', '', 'm'], ['볼트', 'metal', '', 'h'], ['기름', 'liquid', 'fire', 'g'], ['전선', 'cloth', 'thunder', 'h'], ['고무', 'leather', '', 'g'], ['배터리', 'essence', 'thunder', 'm'], ['회로판', 'gem', 'thunder', 'h'], ['강화 합금', 'metal', 'thunder', 'm'], ['에너지 코어', 'essence', 'thunder', 'h'], ['플라즈마 결정', 'gem', 'thunder', 'm']] }
  ];
  const MATS = [], MAT = {};
  MAPS.forEach((m, mi) => {
    m.idx = mi;
    m.matIds = m.mats.map(([name, tag, el, src], i) => { const id = 'm' + mi + '_' + i; const o = { id, name, tag, el, src, rare: i >= 7, map: mi, color: el ? ELCOL[el] : TAGCOL[tag] }; MATS.push(o); MAT[id] = o; return id; });
  });
  // 보스 (레이드). 보스 재료를 넣으면 능력치 +25%(최대 2개)
  const BOSSES = [
    { name: '고대수 엘더우드', lv: 30, shape: 'tree', color: '#4a8a3a', mat: ['고대수의 심장', 'essence', 'earth'] },
    { name: '용암 거인 이그니스', lv: 150, shape: 'giant', color: '#e2552a', mat: ['용암 거인의 핵', 'stone', 'fire'] },
    { name: '빙룡 프로스트윙', lv: 350, shape: 'dragon', color: '#8fd3ff', mat: ['빙룡의 역린', 'scale', 'ice'] },
    { name: '심연 군주 녹타르', lv: 600, shape: 'lord', color: '#7a3ac0', mat: ['심연 군주의 눈', 'gem', 'dark'] },
    { name: '세계를 먹는 자 오메가', lv: 900, shape: 'omega', color: '#3a1a5a', mat: ['세계의 파편', 'essence', 'light'] }
  ];
  BOSSES.forEach((b, i) => { b.idx = i; b.matId = 'b' + i; const [name, tag, el] = b.mat; const o = { id: b.matId, name, tag, el, src: 'boss', rare: true, boss: true, map: -1, color: ELCOL[el] }; MATS.push(o); MAT[o.id] = o; });
  const JUNK = { id: 'x0', name: '연금 찌꺼기', tag: 'stone', el: '', src: 'fail', rare: false, map: -1, color: '#6b6158', junk: true };
  MATS.push(JUNK); MAT.x0 = JUNK;

  /* ---------- 아이템 3888종 ---------- */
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
  // 종류마다 이름 3가지 (아이템 3888종 = 무기 14종×9등급×24 + 방어구 8종×9등급×12)
  const SUBN = { sword: ['검', '장검', '세검'], greatsword: ['대검', '참마도', '클레이모어'], dagger: ['단검', '비수', '쿠크리'], spear: ['창', '장창', '삼지창'], axe: ['도끼', '전투도끼', '양날도끼'], hammer: ['망치', '철퇴', '모닝스타'], bow: ['활', '장궁', '곡궁'], crossbow: ['석궁', '연노', '중석궁'], staff: ['지팡이', '마법봉', '수정 지팡이'], tome: ['마도서', '주문서', '금서'], scythe: ['낫', '대낫', '사신의 낫'], whip: ['채찍', '가시채찍', '사슬채찍'], gauntlet: ['건틀릿', '너클', '철권'], gun: ['새총', '마도총', '투석기'],
    helm: ['투구', '철모', '왕관'], armor: ['갑옷', '판금갑옷', '비늘갑옷'], boots: ['신발', '장화', '각반'], cape: ['망토', '외투', '날개망토'], shield: ['방패', '원형방패', '대방패'], gloves: ['장갑', '손목보호대', '철장갑'], ring: ['반지', '인장', '고리'], amulet: ['목걸이', '부적', '펜던트'] };
  const ITEMS = [], ITEM = {}, BYCAT = {};
  const CATS = WTYPES.map(w => ({ key: w[1], name: w[0], kind: 'weapon', slot: 'weapon', mul: w[2], spd: w[3] })).concat(ATYPES.map(a => ({ key: a[1], name: a[0], kind: 'armor', slot: a[1], mul: 1, spd: 0 })));
  const CAT = {}; CATS.forEach(c => CAT[c.key] = c);
  CATS.forEach((c, ci) => {
    BYCAT[c.key] = [];
    for (let g = 0; g < 9; g++) {
      const arr = [], n = c.kind === 'weapon' ? 24 : 12, sub = SUBN[c.key] || [c.name];
      for (let k = 0; k < n; k++) { const adj = ADJ[g][c.kind === 'weapon' ? k % 8 : ((k % 4) * 2 + ci) % 8], nm = sub[Math.floor(k / (c.kind === 'weapon' ? 8 : 4)) % sub.length]; const id = c.key + '_' + g + '_' + k; const it = { id, name: adj + ' ' + nm, cat: c.key, kind: c.kind, slot: c.slot, grade: g, no: ITEMS.length + 1 }; ITEMS.push(it); ITEM[id] = it; arr.push(id); }
      BYCAT[c.key].push(arr);
    }
  });
  // 재료 성질 → 종류 경향 (등급과는 상관없음)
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

  const SKILLS = [
    ['crit', '치명타', '치명타 확률 +{v}%', 4], ['critd', '치명 강화', '치명타 피해 +{v}%', 12], ['double', '연속 공격', '{v}% 확률로 한 번 더 공격', 4],
    ['pierce', '방어 관통', '적 방어 {v}% 무시', 6], ['power', '강타', '공격력 +{v}%', 5], ['guard', '철벽', '방어력 +{v}%', 6],
    ['vital', '생명력', '최대 체력 +{v}%', 6], ['haste', '신속', '공격 속도 +{v}%', 5], ['leech', '흡혈', '준 피해의 {v}% 회복', 2],
    ['burn', '화염 부여', '타격 시 공격력의 {v}% 화상', 6], ['freeze', '빙결', '{v}% 확률로 적의 다음 공격 봉인', 3], ['thunder', '낙뢰', '{v}% 확률로 번개 추가 피해', 5],
    ['poison', '맹독', '타격 시 공격력의 {v}% 독', 4], ['exec', '처형', '체력 30% 이하 적에게 피해 +{v}%', 10], ['reflect', '가시', '받은 피해의 {v}% 반사', 5],
    ['regen', '재생', '초당 최대 체력의 {v}% 회복', .4], ['dodge', '회피', '{v}% 확률로 공격 회피', 3], ['shield', '보호막', '전투 시작 시 체력 {v}% 보호막', 8],
    ['berserk', '광폭화', '체력 40% 이하일 때 공격력 +{v}%', 10], ['giant', '거인 사냥', '보스에게 피해 +{v}%', 8], ['luck', '행운', '재료 획득 +{v}%', 6],
    ['gold', '황금손', '골드 획득 +{v}%', 8], ['exp', '깨달음', '경험치 획득 +{v}%', 6], ['gather', '채집 달인', '채집 속도 +{v}%', 8],
    ['alch', '연금술사의 운', '연성 시 높은 등급 확률 +{v}%', 2]
  ].map(([id, name, desc, per]) => ({ id, name, desc, per }));
  const SKILL = {}; SKILLS.forEach(s => SKILL[s.id] = s);
  const NICK_A = ['별빛', '달빛', '검은', '하얀', '작은', '용감한', '졸린', '불꽃', '얼음', '번개', '초코', '딸기', '민트', '고독한', '배고픈', '황금', '푸른', '수상한'];
  const NICK_B = ['기사', '고양이', '늑대', '마법사', '토끼', '여우', '곰돌', '수호자', '방랑자', '궁수', '현자', '광부'];


  /* ---------- 표정 (상점에서 구매) ---------- */
  const FACES = [
    ['basic', '기본', 0], ['smile', '방긋', 300], ['wink', '윙크', 500], ['cat', '고양이 입', 700], ['tongue', '메롱', 800], ['sleepy', '졸린 눈', 800],
    ['angry', '화난 얼굴', 1000], ['shock', '깜짝', 1000], ['smug', '거만', 1500], ['cry', '눈물', 1500], ['heart', '하트 눈', 3000], ['star', '반짝 눈', 3000],
    ['cool', '선글라스', 5000], ['dizzy', '어질어질', 2000], ['rainbow', '무지개 눈', -1]
  ].map(([id, name, price]) => ({ id, name, price }));
  const FACE = {}; FACES.forEach(f => FACE[f.id] = f);
  /* ---------- 칭호 ---------- */
  const GTITLES = ['견습 연금술사', '초보 연금술사', '숙련된 연금술사', '노련한 연금술사', '영웅 연금술사', '전설의 연금술사', '신화의 연금술사', '초월의 연금술사', '절대 연금술사'];
  const ATITLES = [
    ['fuse20', '합성의 달인', '무기 합성 20번', S => (S.fuses || 0) >= 20], ['lv100', '백전노장', '레벨 100 달성', S => S.lv >= 100], ['lv500', '살아있는 전설', '레벨 500 달성', S => S.lv >= 500],
    ['raid', '보스 사냥꾼', '레이드 보스 처치', S => Object.values(S.bossKills || {}).reduce((a, b) => a + b, 0) >= 1], ['raid10', '레이드 정복자', '레이드 10번 처치', S => Object.values(S.bossKills || {}).reduce((a, b) => a + b, 0) >= 10],
    ['pvp10', '결투왕', '유저 결투 10승', S => S.pvpWin >= 10], ['gold', '황금 사냥꾼', '황금 몬스터 처치', S => (S.goldKills || 0) >= 1],
    ['book100', '수집가', '도감 100종 발견', S => Object.keys(S.found).length >= 100], ['up20', '강화의 신', '+20 강화 성공', S => (S.maxUp || 0) >= 20],
    ['chest50', '보물 사냥꾼', '보물상자 50개 열기', S => (S.chests || 0) >= 50], ['quest30', '성실한 모험가', '일일 퀘스트 30개 완료', S => (S.questDone || 0) >= 30]
  ].map(([id, name, desc, test]) => ({ id, name, desc, test }));
  /* ---------- 일일 퀘스트 ---------- */
  const QUESTS = [['gather', '재료 {n}번 채집하기', [15, 25, 40]], ['kill', '몬스터 {n}마리 사냥', [10, 20, 30]], ['craft', '연금술 {n}번 하기', [5, 10, 20]], ['chest', '보물상자 {n}개 열기', [1, 2, 3]], ['map', '맵 {n}곳 다니기', [3, 5, 8]]];

  Object.assign(A, { FACES, FACE, GTITLES, ATITLES, QUESTS, GRADES, GNAME, GCOL, GMULT, GCHANCE, SKILL_SLOTS, TAGN, ELN, ELCOL, TAGCOL, MAPS, MATS, MAT, BOSSES, ITEMS, ITEM, BYCAT, CATS, CAT, AFF, EQUIP_SLOTS, SKILLS, SKILL, NICK_A, NICK_B });
})(window.A);
