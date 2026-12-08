/* v10 세계 데이터: 마을 4곳(특산물·퀘스트·이벤트), 버프 음식, 낚시, 룰렛, 직업 스킬 35종
   world.js(맵·전투)와 town.js(마을 화면)가 이 데이터를 씀 */
(function (A) {
  'use strict';
  const M = n => A.MAPS[n].matIds; // 맵 재료 id 목록

  /* ---------- 마을 ---------- */
  // map: 마을이 있는 맵(맵 아래쪽), spec: 특산물(음식 버프 + 지역 재료), ev: 마을 이벤트, q: 촌장 퀘스트(차례대로)
  A.VILLAGES = [
    { id: 0, map: 0, name: '시작의 마을', chief: '촌장 한스', ev: 'roulette', evName: '행운의 룰렛', look: 0,
      food: { id: 'honeybread', name: '초원 꿀빵', desc: '30분 동안 경험치 +25%', buff: 'exp', v: 25, price: L => 80 + L * 6 },
      spec: [M(0)[7], M(0)[8], M(0)[9], M(1)[7]],
      q: [
        { t: 'kill', map: 0, n: 8, text: '햇살 초원 몬스터 8마리 잡기', gold: 300, exp: 1 },
        { t: 'gather', map: 0, n: 10, text: '햇살 초원에서 10번 채집하기', gold: 400, exp: 1, rune: 1 },
        { t: 'craft', n: 3, text: '연금술 3번 하기', gold: 600, exp: 2 },
        { t: 'deliver', mat: M(0)[4], n: 3, text: '토끼 털 3개 가져오기', gold: 800, exp: 2, food: 2 },
        { t: 'kill', map: 1, n: 15, text: '속삭이는 숲 몬스터 15마리 잡기', gold: 1500, exp: 3, rune: 2 },
        { t: 'boss', map: 0, n: 1, text: '햇살 초원 필드 보스 잡기', gold: 3000, exp: 5, rune: 3 },
        { t: 'grade', g: 4, n: 1, text: 'B급 이상 장비 만들기 (연성·합성)', gold: 5000, exp: 5, rune: 5 }
      ] },
    { id: 1, map: 4, name: '안개늪 마을 미르', chief: '촌장 모라', ev: 'fishing', evName: '안개 낚시터', look: 1,
      food: { id: 'lotustea', name: '늪 연꽃차', desc: '30분 동안 방어력 +20%', buff: 'def', v: 20, price: L => 150 + L * 8 },
      spec: [M(4)[7], M(4)[8], M(4)[9], M(3)[8], M(5)[7]],
      q: [
        { t: 'kill', map: 4, n: 20, text: '안개 늪 몬스터 20마리 잡기', gold: 3000, exp: 2 },
        { t: 'fish', n: 5, text: '안개 낚시터에서 물고기 5마리 낚기', gold: 2500, exp: 2, rune: 2 },
        { t: 'deliver', mat: M(4)[2], n: 5, text: '리자드 비늘 5개 가져오기', gold: 4000, exp: 3 },
        { t: 'gather', map: 5, n: 20, text: '얼음 설원에서 20번 채집하기', gold: 6000, exp: 3, rune: 2 },
        { t: 'boss', map: 4, n: 1, text: '안개 늪 필드 보스 잡기', gold: 12000, exp: 6, rune: 4 },
        { t: 'grade', g: 5, n: 1, text: 'A급 이상 장비 만들기', gold: 20000, exp: 6, rune: 6, food: 3 }
      ] },
    { id: 2, map: 8, name: '구름 도시 에어리아', chief: '대사제 셀레네', ev: 'contest', evName: '연금술 대회', look: 2,
      food: { id: 'skybread', name: '천공 빵', desc: '30분 동안 공격력 +20%', buff: 'atk', v: 20, price: L => 300 + L * 10 },
      spec: [M(8)[7], M(8)[8], M(8)[9], M(7)[7], M(7)[8]],
      q: [
        { t: 'kill', map: 8, n: 30, text: '하늘섬 몬스터 30마리 잡기', gold: 20000, exp: 3 },
        { t: 'contest', n: 1, text: '연금술 대회에 1번 참가하기', gold: 15000, exp: 3, rune: 3 },
        { t: 'gather', map: 7, n: 25, text: '수정 동굴에서 25번 채집하기', gold: 25000, exp: 3 },
        { t: 'boss', map: 8, n: 1, text: '하늘섬 필드 보스 잡기', gold: 50000, exp: 6, rune: 5 },
        { t: 'grade', g: 6, n: 1, text: 'S급 이상 장비 만들기', gold: 100000, exp: 8, rune: 10, food: 3 }
      ] },
    { id: 3, map: 12, name: '망령의 마을 노스', chief: '묘지기 그림', ev: 'altar', evName: '보스 소환 제단', look: 3,
      food: { id: 'bloodwine', name: '흡혈 포도주', desc: '30분 동안 치명타 +8%, 골드 +30%', buff: 'crit', v: 8, price: L => 500 + L * 12 },
      spec: [M(12)[7], M(12)[8], M(12)[9], M(9)[7], M(9)[8]],
      q: [
        { t: 'kill', map: 12, n: 40, text: '유령 성 몬스터 40마리 잡기', gold: 80000, exp: 3 },
        { t: 'boss', map: 9, n: 1, text: '심연 필드 보스 잡기', gold: 150000, exp: 6, rune: 6 },
        { t: 'deliver', mat: M(12)[7], n: 3, text: '저주받은 보석 3개 가져오기', gold: 120000, exp: 4 },
        { t: 'boss', map: 12, n: 2, text: '유령 성 필드 보스 2번 잡기', gold: 300000, exp: 8, rune: 10 },
        { t: 'grade', g: 7, n: 1, text: 'SS급 이상 장비 만들기', gold: 800000, exp: 10, rune: 20, food: 5 }
      ] }
  ];
  A.VMAP = {}; A.VILLAGES.forEach(v => A.VMAP[v.map] = v);
  A.villageAt = mi => A.VMAP[mi] || null;
  // 버프 음식: S.buffs[종류] = 끝나는 시각(ms)
  A.FOODS = {}; A.VILLAGES.forEach(v => A.FOODS[v.food.id] = v.food);
  A.buffOn = k => A.S && A.S.buffs && A.S.buffs[k] > Date.now();
  A.eatFood = function (id) {
    const f = A.FOODS[id], S = A.S; if (!f || !(S.cons[id] > 0)) return false;
    S.cons[id]--; S.buffs = S.buffs || {}; S.buffs[f.buff] = Math.max(Date.now(), S.buffs[f.buff] || 0) + 30 * 60000;
    A.invalidate(); A.save(); A.emit('buffs'); return true;
  };
  A.buffList = () => { const S = A.S, out = []; if (!S || !S.buffs) return out; for (const v of A.VILLAGES) { const f = v.food; if (S.buffs[f.buff] > Date.now()) out.push({ f, left: S.buffs[f.buff] - Date.now() }); } return out; };

  /* ---------- 낚시 (안개늪 마을) ---------- */
  A.FISH = [
    { id: 'f0', name: '피라미', w: 40, gold: L => 20 + L * 2, zone: .3 },
    { id: 'f1', name: '붕어', w: 28, gold: L => 50 + L * 4, zone: .24 },
    { id: 'f2', name: '늪 메기', w: 18, gold: L => 120 + L * 8, zone: .18 },
    { id: 'f3', name: '무지개 송어', w: 9, gold: L => 300 + L * 15, zone: .14, rune: 1 },
    { id: 'f4', name: '황금 잉어', w: 4, gold: L => 1500 + L * 50, zone: .1, rune: 3 },
    { id: 'f5', name: '전설의 고대어', w: 1, gold: L => 8000 + L * 200, zone: .07, rune: 6, boss: 1 }
  ];
  A.rollFish = () => { const tot = A.FISH.reduce((a, f) => a + f.w * (f.id === 'f0' ? 1 : 1 + (A.stat().sk.luck || 0) / 100), 0); let r = Math.random() * tot; for (const f of A.FISH) { r -= f.w; if (r < 0) return f; } return A.FISH[0]; };

  /* ---------- 행운의 룰렛 (시작의 마을) ---------- */
  A.ROULETTE = [
    { n: '골드 조금', w: 30, c: '#c8a050', give: S => { const g = 200 + S.lv * 30; S.gold += g; return g + 'G'; } },
    { n: '작은 물약 3', w: 20, c: '#ff6b6b', give: S => { S.cons.pot1 = (S.cons.pot1 || 0) + 3; return '작은 물약 3개'; } },
    { n: '큰 물약 2', w: 12, c: '#c07bff', give: S => { S.cons.pot2 = (S.cons.pot2 || 0) + 2; return '큰 물약 2개'; } },
    { n: '마법부여석', w: 12, c: '#7fd6ff', give: S => { S.cons.rune = (S.cons.rune || 0) + 2; return '마법부여석 2개'; } },
    { n: '꿀빵', w: 10, c: '#ffd27a', give: S => { S.cons.honeybread = (S.cons.honeybread || 0) + 1; return '초원 꿀빵 1개'; } },
    { n: '골드 대박', w: 8, c: '#ffd23f', give: S => { const g = 2000 + S.lv * 300; S.gold += g; return g + 'G 대박!'; } },
    { n: '희귀 재료', w: 6, c: '#8fe08f', give: S => { const m = A.MAPS[Math.min(14, Math.floor(S.lv / 70))].matIds[7 + Math.floor(Math.random() * 3)]; A.addMat(m, 2); return A.MAT[m].name + ' 2개'; } },
    { n: '잭팟!!', w: 2, c: '#ff8ad8', give: S => { S.cons.rune = (S.cons.rune || 0) + 10; const g = 10000 + S.lv * 1500; S.gold += g; return '잭팟! ' + g + 'G + 부여석 10개'; } }
  ];

  /* ---------- 연금술 대회 (구름 도시) : 오늘의 과제 ---------- */
  A.contestToday = function () {
    const d = new Date(), seed = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(), R = A.rng(seed);
    const cat = A.CATS[Math.floor(R() * A.CATS.length)], g = 3 + Math.floor(R() * 3);
    return { day: seed, cat: cat.key, g };
  };

  /* ---------- 직업 스킬 35종 ----------
     cls: 필요한 능력치(직업), req: 그 능력치 몇 이상, price: 골드
     k: hit(한 마리) / aoe(주변) / heal / shield / buff / time / treasure
     fx: 이펙트 그림(js/fx_data.js) [그림, 어디(mon/hero/each/fall/proj), 색 입히기, 크기] */
  A.CLASSES = [
    ['str', '전사', '#ff8a5a'], ['agi', '궁수', '#8fe08f'], ['int', '마법사', '#9be7ff'],
    ['vit', '수호기사', '#ffe28a'], ['con', '성직자', '#fff3b0'], ['luk', '도박사', '#ffb8f0']
  ];
  A.SKILLDEFS = [
    // 전사 (힘)
    { id: 'smash', cls: 'str', req: 0, price: 0, name: '강타', cd: 6, k: 'hit', mul: 3, col: '#ffd23f', ic: /^sword-gold|^SwordFlaming/, fx: ['slash', 'mon', null, 1], desc: '싸우는 적에게 3배 일격' },
    { id: 'whirl', cls: 'str', req: 15, price: 1200, name: '회오리 베기', cd: 10, k: 'aoe', mul: 1.8, r: 120, col: '#ffcf8a', ic: /^axe-gold|^AxeGolden/, fx: ['scissor', 'hero', null, 1.3], desc: '빙글 돌며 주변 모두에게 1.8배' },
    { id: 'rage', cls: 'str', req: 35, price: 5000, name: '광폭화', cd: 30, k: 'buff', buff: 'rage', dur: 6, col: '#ff4d4d', ic: /^SkeletonSkull/, fx: ['burst', 'hero', '#ff3030', 1.2], desc: '6초 동안 공격 속도 1.8배, 공격력 +30%' },
    { id: 'w_quake', cls: 'str', req: 70, price: 18000, name: '대지 가르기', cd: 14, k: 'aoe', mul: 3.5, r: 140, stun: 2, col: '#d9a46a', ic: /^HammerGolden|^hammer/, fx: ['eater', 'each', '#d9a46a', 1], desc: '땅을 내리쳐 주변 모두 3.5배 + 2초 기절' },
    { id: 'w_execute', cls: 'str', req: 140, price: 70000, name: '처형', cd: 16, k: 'hit', mul: 6, exec: 1, col: '#ff3b3b', ic: /^ShovelGolden|^sword-gold/, fx: ['slash', 'mon', '#ff3030', 1.6], desc: '6배 일격. 체력 30% 아래 적에겐 2배 더' },
    { id: 'w_god', cls: 'str', req: 400, price: 1500000, name: '천지 붕괴', cd: 40, k: 'aoe', mul: 12, r: 220, stun: 3, col: '#ff7a2a', ic: /^TridenGolden|^spear-gold/, fx: ['eater', 'each', '#ff7a2a', 1.6], desc: '하늘과 땅을 가른다! 모두 12배 + 3초 기절' },
    // 궁수 (민첩)
    { id: 'a_double', cls: 'agi', req: 10, price: 800, name: '연속 사격', cd: 7, k: 'hit', mul: 2, hits: 2, col: '#b8ffde', ic: /^ArrowGolden/, fx: ['wind', 'proj', '#b8ffde', 1.2], desc: '화살 두 발! 2배씩 두 번' },
    { id: 'haste', cls: 'agi', req: 25, price: 3000, name: '바람걸음', cd: 20, k: 'buff', buff: 'haste', dur: 8, col: '#b8ffde', ic: /^WandTeal|^ArrowGolden/, fx: ['wind', 'hero', '#b8ffde', 1.6], desc: '8초 동안 이동 2배, 공격 속도 1.3배' },
    { id: 'poison', cls: 'agi', req: 50, price: 12000, name: '독화살 비', cd: 16, k: 'aoe', mul: 1.4, r: 140, poison: 1, col: '#9cff5a', ic: /^BoltPoisoned$/, fx: ['rain', 'each', '#9cff5a', 1.2], desc: '주변 모두 1.4배 + 독' },
    { id: 'a_snipe', cls: 'agi', req: 90, price: 30000, name: '저격', cd: 14, k: 'hit', mul: 7, col: '#e8ffb0', ic: /^CrossbowLight|^Bolt/, fx: ['light', 'proj', '#ffffaa', 1.6], desc: '멀리서 7배 치명타 한 발' },
    { id: 'a_rain', cls: 'agi', req: 160, price: 110000, name: '화살비', cd: 22, k: 'aoe', mul: 5, r: 190, col: '#d8ffcf', ic: /^BoltSilver|^BoltSteel/, fx: ['rain', 'each', '#ffffff', 1.5], desc: '하늘에서 쏟아지는 화살! 모두 5배' },
    { id: 'a_storm', cls: 'agi', req: 380, price: 1300000, name: '폭풍 화살', cd: 38, k: 'aoe', mul: 11, r: 230, col: '#7fffd0', ic: /^BoltMagicGreen|^BoltGolden/, fx: ['thunder', 'each', '#7fffd0', 1.5], desc: '폭풍을 두른 화살 폭격! 모두 11배' },
    // 마법사 (지식)
    { id: 'fire', cls: 'int', req: 10, price: 800, name: '화염구', cd: 8, k: 'hit', mul: 3.5, burn: 1, col: '#ff7a2a', ic: /^BoltFlaming$/, fx: ['flame', 'proj', null, 1.3], hitFx: ['burst', '#ff7a2a', 1.2], desc: '3.5배 + 4초 동안 불타요' },
    { id: 'ice', cls: 'int', req: 30, price: 4000, name: '얼음 창', cd: 12, k: 'hit', mul: 2.5, freeze: 3, col: '#7fdcff', ic: /^KeyIce|^CrystalsBlue/, fx: ['ice', 'proj', null, 1.3], hitFx: ['splash', '#bfefff', 1.6], desc: '2.5배 + 3초 동안 얼려요' },
    { id: 'thunder', cls: 'int', req: 80, price: 30000, name: '천둥 벼락', cd: 14, k: 'aoe', mul: 2.8, r: 160, col: '#fff06a', ic: /^BoltGolden/, fx: ['pillar', 'each', null, 1], desc: '번개가 내리쳐요! 모두 2.8배' },
    { id: 'meteor', cls: 'int', req: 160, price: 90000, name: '메테오', cd: 28, k: 'aoe', mul: 4.8, r: 180, burn: 1, col: '#ff5a2a', ic: /^StaffRedStriped|^Staff13/, fx: ['fireball', 'fall', '#ff6a2a', 1.3], hitFx: ['eater', '#ff6a2a', 1.1], desc: '하늘에서 불덩이! 모두 4.8배 + 화상' },
    { id: 'time', cls: 'int', req: 300, price: 600000, name: '시간 정지', cd: 90, k: 'time', col: '#c69bff', ic: /^CrystalsPurple/, fx: ['energy', 'hero', '#c69bff', 2.4], desc: '다른 스킬 쿨타임 모두 없애기 + 적 4초 멈춤' },
    { id: 'star', cls: 'int', req: 450, price: 1200000, name: '별빛 폭풍', cd: 40, k: 'aoe', mul: 9, r: 220, col: '#ffb8f0', ic: /^ThrowingStar/, fx: ['spark', 'each', '#ffb8f0', 2.4], hitFx: ['burst', '#ffb8f0', 1.3], desc: '화면 가득 별빛! 모두 9배' },
    { id: 'dragon', cls: 'int', req: 700, price: 3000000, name: '용의 숨결', cd: 45, k: 'aoe', mul: 15, r: 240, burn: 1, col: '#ff3b3b', ic: /^ArmorScalemailDragonHellfire|^KeyFire/, fx: ['eater', 'each', '#ff4020', 1.8], desc: '전설의 마법. 모두 15배 + 화상' },
    // 수호기사 (방어)
    { id: 'shield', cls: 'vit', req: 20, price: 2500, name: '철벽 방패', cd: 25, k: 'shield', pct: .35, col: '#ffe28a', ic: /^ShieldCrestedGolden/, fx: ['shield', 'hero', '#ffe28a', 1.4], desc: '최대 체력 35%만큼 보호막' },
    { id: 'k_bash', cls: 'vit', req: 40, price: 8000, name: '방패 강타', cd: 10, k: 'hit', mul: 2.2, defScale: 1, stun: 2, col: '#ffe28a', ic: /^ShieldCrestedLion|^shield-iron/, fx: ['burst', 'mon', '#ffe28a', 1.3], desc: '공격력+방어력×2 로 2.2배 + 2초 기절' },
    { id: 'k_iron', cls: 'vit', req: 90, price: 35000, name: '강철 피부', cd: 30, k: 'buff', buff: 'iron', dur: 10, col: '#c8d0e0', ic: /^ArmorPlatemailStuddedGolden|^helment-gold/, fx: ['shield', 'hero', '#c8d0e0', 1.8], desc: '10초 동안 받는 피해 절반' },
    { id: 'k_wall', cls: 'vit', req: 220, price: 250000, name: '수호의 성벽', cd: 40, k: 'shield', pct: 1, col: '#fff3b0', ic: /^ShieldCrestedUnicorn|^shield-gold/, fx: ['pillar', 'hero', '#fff3b0', 1.2], desc: '최대 체력만큼 보호막' },
    { id: 'k_reflect', cls: 'vit', req: 400, price: 1200000, name: '반격의 방패', cd: 35, k: 'buff', buff: 'reflect', dur: 8, col: '#ffd23f', ic: /^ShieldCrestedCrown/, fx: ['shield', 'hero', '#ffd23f', 2], desc: '8초 동안 받은 피해 2배를 돌려줘요' },
    // 성직자 (체력)
    { id: 'heal', cls: 'con', req: 15, price: 1500, name: '치유', cd: 20, k: 'heal', pct: .4, col: '#7cff9a', ic: /^LightOrb/, fx: ['pillar', 'hero', '#7cff9a', 1], desc: '체력 40% 회복' },
    { id: 'drain', cls: 'con', req: 60, price: 18000, name: '생명 흡수', cd: 12, k: 'hit', mul: 3, drain: .6, col: '#ff5a8a', ic: /^PotionTallRuby/, fx: ['dark', 'mon', '#ff5a8a', 1.6], desc: '3배 피해, 준 피해의 60% 회복' },
    { id: 'bless', cls: 'con', req: 150, price: 140000, name: '여신의 축복', cd: 45, k: 'heal', pct: 1, regen: 8, col: '#fff3b0', ic: /^LightStar/, fx: ['pillar', 'hero', '#fff3b0', 1.3], desc: '체력 모두 회복 + 8초 동안 재생' },
    { id: 'holy', cls: 'con', req: 250, price: 300000, name: '성스러운 빛', cd: 22, k: 'hit', mul: 8, heal: .2, col: '#fffbe0', ic: /^LightChalice/, fx: ['pillar', 'mon', '#fffbe0', 1.4], desc: '8배 일격 + 체력 20% 회복' },
    { id: 'p_undying', cls: 'con', req: 400, price: 1000000, name: '불사의 기도', cd: 60, k: 'buff', buff: 'undying', dur: 8, col: '#ffe9a8', ic: /^NecklaceGoldJewelSilver|^RingGoldMagic/, fx: ['energy', 'hero', '#ffe9a8', 2], desc: '8초 동안 절대 쓰러지지 않아요' },
    // 도박사 (운)
    { id: 'l_dice', cls: 'luk', req: 10, price: 700, name: '운명의 주사위', cd: 9, k: 'hit', mul: 1, dice: 1, col: '#ffb8f0', ic: /^Scroll0050|^Scroll00/, fx: ['spark', 'mon', '#ffb8f0', 2], desc: '주사위 1~12 × 공격력! 운이 좋으면 12배' },
    { id: 'gold', cls: 'luk', req: 20, price: 5000, name: '황금 손', cd: 60, k: 'buff', buff: 'goldB', dur: 20, col: '#ffd23f', ic: /^CoinsGoldLarge/, fx: ['spark', 'hero', '#ffd23f', 2.2], desc: '20초 동안 몬스터 골드 3배' },
    { id: 'l_treasure', cls: 'luk', req: 50, price: 15000, name: '보물 감지', cd: 120, k: 'treasure', col: '#ffd23f', ic: /^KeySkull|^Key/, fx: ['light', 'hero', '#ffd23f', 2], desc: '근처에 보물상자를 불러내요' },
    { id: 'l_jackpot', cls: 'luk', req: 120, price: 60000, name: '잭팟 일격', cd: 15, k: 'hit', mul: 2.5, jackpot: 1, col: '#ffd23f', ic: /^CoinsGoldMedium|^Coins/, fx: ['burst', 'mon', '#ffd23f', 1.6], desc: '15% 확률로 30배 대박! 아니면 2.5배 + 골드' },
    { id: 'l_fortune', cls: 'luk', req: 250, price: 280000, name: '행운의 여신', cd: 90, k: 'buff', buff: 'fortune', dur: 30, col: '#ffb8f0', ic: /^RingGoldJeweledYellowMagic|^RingGold/, fx: ['energy', 'hero', '#ffb8f0', 2], desc: '30초 동안 재료·골드·경험치 2배' },
    { id: 'l_star', cls: 'luk', req: 450, price: 1100000, name: '별똥별 소나기', cd: 40, k: 'aoe', mul: 8, r: 220, critAll: 1, col: '#fff0a0', ic: /^LightStar|^ThrowingStar/, fx: ['flame', 'fall', '#fff0a0', 1.4], hitFx: ['burst', '#fff0a0', 1.2], desc: '별똥별이 쏟아져요! 모두 8배, 운 좋으면 치명타' }
  ];
})(window.A);
