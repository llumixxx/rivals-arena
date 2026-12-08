/* 마을 v2: 상점, 대장간(강화), 마법부여의 탑, 레이드(AI 용병 파티), 연습 결투 */
(function (A) {
  'use strict';
  const $ = A.$, esc = A.esc, fmt = A.fmt, rand = Math.random, PX = A.PX;
  let sub = null, subArg = null, raidState = null;
  const el = () => $('#scr-town');
  const NPC = A.NPC = {
    shop: ['상인 보리', { g: 'm', hair: 'chestnut', hs: 3, face: 'smile', cloth: 'forest' }],
    smith: ['대장장이 우르크', { g: 'm', hair: 'black', hs: 1, face: 'angry', armor: 0, gloves: 2, weapon: { id: 'hammer_2_0' } }],
    enchant: ['마법부여사 에르나', { g: 'f', hair: 'purple', hs: 3, face: 'happy2', cloth: 'purple', hat: { kind: 'wizard' }, weapon: { id: 'staff_5_1' } }],
    raid: ['파수꾼 가론', { g: 'm', hair: 'dark_brown', face: 'angry', armor: 4, helm: 4, boots: 4, shield: 3, weapon: { id: 'spear_3_0' } }],
    guild: ['길드장 미나', { g: 'f', hair: 'blonde', hs: 0, face: 'smile', cloth: 'blue' }],
    fame: ['기록관 오웬', { g: 'm', hair: 'white', hs: 5, face: 'smug', cloth: 'maroon', hat: { kind: 'wizard' } }],
    skill: ['스킬 스승 루나', { g: 'f', hair: 'white', hs: 0, face: 'smile', cloth: 'blue', hat: { kind: 'wizard' }, weapon: { id: 'staff_5_1' } }],
    arena: ['수련관 레오', { g: 'm', hair: 'redhead', hs: 0, armor: 2, boots: 1, weapon: { id: 'sword_2_0' } }]
  };
  let fromWorld = false;
  A.openTown = (s, arg, fw) => { sub = s; subArg = arg; fromWorld = !!fw; A.show('town'); };
  A.renderTown = function () {
    if (sub === 'fame') { sub = null; A.renderTown(); return A.openFame(); }
    if (sub) { cancelAnimationFrame(fishRaf); return ({ shop, smith, enchant, raid, arena, guild, skill, chief, inn, spec, wagon, event, dungeon, costume })[sub](); }
    const v = curV(); A.setVillageNPC(v);
    const vlist = v.id ? [['dungeon', '던전 · ' + A.DUNGEONS.filter(d => d.vill === v.id).map(d => d.name).join(', ')], ['chief', '마을 퀘스트'], ['spec', v.food.name + ' · 지역 희귀 재료'], ['event', v.evName], ['inn', '쉬기 · 귀환 장소'], ['wagon', '가 본 마을로 이동'], ['shop', '재료·물약·마법부여석'], ['smith', '장비 강화'], ['skill', '직업 스킬 배우기']] : null;
    el().innerHTML = `<div class="win"><div class="ttl">${esc(v.name)} <span>${A.World.vill ? '지금 있는 마을' : '귀환 장소'}</span></div><div class="muted">NPC를 눌러 말을 걸어요 · 다른 마을은 역마차로</div></div>` +
      (vlist || [['dungeon', '던전 · 고블린 동굴 · 혼돈의 탑'], ['costume', '스킨(코스튬) 사기'], ['chief', '마을 퀘스트'], ['event', v.evName + ' (하루 3번 무료)'], ['spec', v.food.name + ' · 희귀 재료'], ['inn', '쉬기 · 귀환 장소'], ['wagon', '가 본 마을로 이동'], ['skill', '직업 스킬 배우기 (힘·민첩·지식·방어·체력·운)'], ['guild', '오늘의 퀘스트를 깨고 보상 받기'], ['fame', 'S급 이상을 만든 연금술사들의 기록'], ['shop', '재료·물약·마법부여석·표정을 사고팔아요'], ['smith', '장비를 +30까지 강화해요 (재료를 써요)'], ['enchant', '장비에 스킬을 새겨요'], ['raid', '여럿이 함께 거대 보스를 잡아요. 기여도만큼 보상!'], ['arena', 'AI와 연습 결투 (진짜 유저와는 광장에서)']]).map(([k, d]) => `<button class="win npc" data-k="${k}"><img src="${PX.charURL(NPC[k][1])}" alt=""><div><div class="t">${NPC[k][0]}${k === 'guild' ? questBadge() : ''}</div><div class="muted">${d}</div></div></button>`).join('');
    el().querySelectorAll('[data-k]').forEach(b => b.onclick = () => { A.audio('tap'); sub = b.dataset.k; subArg = null; A.renderTown(); el().scrollTop = 0; });
  };
  const head = (k, text) => `<button class="btn" id="tBack" style="margin-bottom:6px">← 마을</button><div class="win row" style="flex-wrap:nowrap;align-items:flex-start"><img class="px" src="${PX.charURL(NPC[k][1])}" width="48" height="72" alt=""><div style="flex:1"><b>${NPC[k][0]}</b><div class="say">${text}</div></div></div>`;
  const bindBack = () => { const b = $('#tBack'); if (fromWorld) b.textContent = '← 맵으로'; b.onclick = () => { if (raidState && raidState.live) return A.toast('레이드 중에는 나갈 수 없어요'); sub = null; if (fromWorld) { fromWorld = false; A.renderTown(); return A.show('explore'); } A.renderTown(); }; };
  const pickGrid = (items, selU) => `<div class="igrid" id="pick">${items.map(i => `<button class="icell ${A.isEquipped(i.u) ? 'eq' : ''}" data-u="${i.u}" ${selU === i.u ? 'style="outline:3px solid var(--gold)"' : ''}>${A.icon(i)}${i.up ? `<span class="up">+${i.up}</span>` : ''}<span class="lbl">${esc(A.ITEM[i.id].name)}</span></button>`).join('') || '<p class="muted">장비가 없어요. 연금술로 만들어요!</p>'}</div>`;
  const sorted = () => A.S.items.slice().sort((a, b) => (A.isEquipped(b.u) - A.isEquipped(a.u)) || A.ITEM[b.id].grade - A.ITEM[a.id].grade);

  /* ---------- 마을마다 바뀌는 NPC (촌장·여관·특산물·역마차·이벤트) ---------- */
  const VNPC = {
    chief: v => [v.chief, [{ g: 'm', hair: 'white', hs: 5, face: 'smile', cloth: 'brown' }, { g: 'f', hair: 'black', hs: 3, face: 'smile', cloth: 'forest' }, { g: 'f', hair: 'blonde', hs: 0, face: 'wink', cloth: 'blue', hat: { kind: 'wizard' } }, { g: 'm', hair: 'black', hs: 1, face: 'smug', cloth: 'maroon' }][v.id]],
    inn: v => ['여관 주인 ' + ['마샤', '폴', '루루', '베아'][v.id], { g: 'f', hair: 'redhead', hs: 1, face: 'smile', cloth: 'red' }],
    spec: v => ['특산물 상인 ' + ['보니', '치코', '에코', '렌'][v.id], { g: 'm', hair: 'chestnut', hs: 2, face: 'smile', cloth: 'forest' }],
    wagon: () => ['마부 토비', { g: 'm', hair: 'dark_brown', hs: 4, face: 'basic', cloth: 'brown' }],
    dungeon: v => ['던전 안내인 ' + ['가렛', '보리스', '아리아', '크로우'][v.id], { g: v.id === 2 ? 'f' : 'm', hair: 'gray', hs: 1, face: 'smug', armor: 4, helm: 3, weapon: null }],
    costume: () => ['재봉사 릴리', { g: 'f', hair: 'pink', hs: 3, face: 'wink', cloth: 'rose' }],
    event: v => [v.evName + ' 관리인', { g: 'f', hair: 'purple', hs: 2, face: 'wink', cloth: 'purple' }]
  };
  const curV = () => (A.World && A.World.vill) || A.VILLAGES[A.S.home || 0];
  A.setVillageNPC = v => { for (const k in VNPC) NPC[k] = VNPC[k](v); };
  A.setVillageNPC(A.VILLAGES[0]);
  A.on('mapchange', () => { if (A.World.vill) A.setVillageNPC(A.World.vill); });
  const bar = (p, col = '#5ff28a') => `<div class="pbar"><i style="width:${Math.min(100, p * 100)}%;background:${col}"></i></div>`;

  /* ---------- 촌장: 마을 퀘스트 (차례대로) ---------- */
  function chief() {
    const v = curV(), st = A.vqState(v.id), S = A.S;
    const rows = v.q.map((q, i) => {
      const done = i < st.i, cur = i === st.i, r = A.vqReward(v, q);
      const p = q.t === 'deliver' ? Math.min(q.n, S.mats[q.mat] || 0) : cur ? st.p : done ? q.n : 0, ok = cur && p >= q.n;
      return `<div class="lrow vq ${done ? 'done' : cur ? 'cur' : 'lock'}"><div class="info"><div><b>${done ? '✔ ' : cur ? '▶ ' : '🔒 '}${esc(q.text)}</b></div>
        ${cur ? bar(p / q.n) + `<div class="muted">${p} / ${q.n}</div>` : ''}
        <div class="muted">보상 ${fmt(r.gold)}G · ${fmt(r.exp)} EXP${r.rune ? ' · 부여석 ' + r.rune : ''}${r.food ? ' · ' + v.food.name + ' ' + r.food : ''}</div></div>
        ${cur ? `<button class="btn ${ok ? 'gold' : ''}" id="vqClaim" ${ok ? '' : 'disabled'}>${q.t === 'deliver' ? '건네기' : '완료'}</button>` : ''}</div>`;
    }).join('');
    const all = st.i >= v.q.length;
    el().innerHTML = head('chief', all ? `${v.name}의 영웅이시여! 모든 부탁을 들어주셨군요. 고맙습니다.` : `${v.name}에 잘 왔어요. 마을을 위해 부탁 좀 들어주겠어요?`) +
      `<div class="win"><div class="ttl">${esc(v.name)} 퀘스트 <span>${Math.min(st.i, v.q.length)} / ${v.q.length}</span></div>${rows}</div>`;
    bindBack();
    const b = $('#vqClaim'); if (b) b.onclick = () => { const r = A.claimVQ(v.id); if (!r) return A.toast('아직 다 못 했어요'); A.audio('great'); A.burst(4); A.toast(`퀘스트 완료! +${fmt(r.gold)}G`); A.refreshTop(); chief(); };
  }
  A.on('vquestready', (v, q) => A.toast(`[${v.name}] 퀘스트 완료! 촌장에게 가요: ${q.text}`));

  /* ---------- 여관: 쉬기 + 귀환 장소 ---------- */
  function inn() {
    const v = curV(), S = A.S, st = A.stat(), cost = 20 + S.lv * 4, hp = S.hp == null ? st.hp : S.hp;
    el().innerHTML = head('inn', `따뜻한 수프와 푹신한 침대가 있어요. ${S.home === v.id ? '여기가 당신의 귀환 장소예요.' : ''}`) +
      `<div class="win"><div class="ttl">쉬어 가기</div><p>체력 ${fmt(hp)} / ${fmt(st.hp)}</p>${bar(hp / st.hp)}<button class="btn gold big" id="iRest" style="width:100%;margin-top:8px">하룻밤 묵기 · ${fmt(cost)}G (체력 모두 회복)</button></div>
      <div class="win"><div class="ttl">귀환 장소</div><p class="muted">쓰러지거나 「마을로」를 누르면 귀환 장소로 돌아와요. 지금: <b>${esc(A.VILLAGES[S.home || 0].name)}</b></p><button class="btn" id="iHome" style="width:100%" ${S.home === v.id ? 'disabled' : ''}>${S.home === v.id ? '여기가 귀환 장소' : '여기를 귀환 장소로 정하기 (무료)'}</button></div>`;
    bindBack();
    $('#iRest').onclick = () => { if (hp >= st.hp) return A.toast('이미 체력이 가득해요'); if (S.gold < cost) return A.toast('골드가 모자라요'); S.gold -= cost; S.hp = st.hp; A.World.regen = 0; A.save(); A.audio('ding'); A.toast('푹 쉬었어요! 체력 가득'); A.refreshTop(); inn(); };
    $('#iHome').onclick = () => { S.home = v.id; A.save(); A.audio('ding'); A.toast(v.name + '을(를) 귀환 장소로 정했어요'); inn(); };
  }

  /* ---------- 특산물 가게 ---------- */
  function spec() {
    const v = curV(), S = A.S, L = S.lv, f = v.food, fp = f.price(L);
    const mats = v.spec.map(id => { const m = A.MAT[id], p = Math.round(A.matPrice(m) * 1.8 + A.mapLv(m.map)[0] * 2); return `<div class="lrow">${A.matIcon(m)}<div class="info"><div>${esc(m.name)} <span class="muted">×${S.mats[id] || 0}</span></div><div class="muted">${esc(A.MAPS[m.map].name)} 특산 · 희귀 재료</div></div><span class="price">${fmt(p)}G</span><button class="btn" data-mb="${id}" data-p="${p}">사기</button></div>`; }).join('');
    const buffs = A.buffList().map(b => `<span class="chip on">${esc(b.f.name)} ${Math.ceil(b.left / 60000)}분</span>`).join('');
    el().innerHTML = head('spec', `${v.name}에서만 파는 물건이에요!`) +
      `<div class="win"><div class="ttl">특산 음식 <span>먹으면 30분 동안 버프</span></div>
        <div class="lrow"><div class="info"><div><b>${esc(f.name)}</b> ×${S.cons[f.id] || 0}</div><div class="muted">${esc(f.desc)}</div></div><span class="price">${fmt(fp)}G</span><button class="btn" data-fb="1">1</button><button class="btn" data-fb="5">5</button><button class="btn gold" id="fEat" ${S.cons[f.id] > 0 ? '' : 'disabled'}>먹기</button></div>
        ${v.ev === 'fishing' ? `<div class="lrow"><div class="info"><div><b>낚시 미끼</b> ×${S.cons.bait || 0}</div><div class="muted">낚시 한 번에 1개</div></div><span class="price">${fmt(30 + L)}G</span><button class="btn" data-bait="5">5</button><button class="btn" data-bait="20">20</button></div>` : ''}
        ${buffs ? `<div class="chips" style="margin-top:6px">${buffs}</div>` : ''}</div>
      <div class="win"><div class="ttl">이 지역 희귀 재료</div>${mats}</div>`;
    bindBack();
    el().querySelectorAll('[data-fb]').forEach(b => b.onclick = () => { const n = +b.dataset.fb; if (S.gold < fp * n) return A.toast('골드가 모자라요'); S.gold -= fp * n; S.cons[f.id] = (S.cons[f.id] || 0) + n; A.save(); A.audio('ding'); A.refreshTop(); spec(); });
    el().querySelectorAll('[data-bait]').forEach(b => b.onclick = () => { const n = +b.dataset.bait, c = (30 + L) * n; if (S.gold < c) return A.toast('골드가 모자라요'); S.gold -= c; S.cons.bait = (S.cons.bait || 0) + n; A.save(); A.audio('ding'); A.refreshTop(); spec(); });
    el().querySelectorAll('[data-mb]').forEach(b => b.onclick = () => { const p = +b.dataset.p; if (S.gold < p) return A.toast('골드가 모자라요'); S.gold -= p; A.addMat(b.dataset.mb, 1); A.save(); A.audio('ding'); A.refreshTop(); spec(); });
    $('#fEat').onclick = () => { if (A.eatFood(f.id)) { A.audio('great'); A.toast(f.name + ' 냠냠! ' + f.desc); spec(); } };
  }

  /* ---------- 역마차: 가 본 마을로 바로 이동 ---------- */
  function wagon() {
    const v = curV(), S = A.S, cost = 50 + S.lv * 5;
    const rows = A.VILLAGES.map(x => { const seen = S.visited.includes(x.id), here = x.id === v.id && A.World.vill; return `<div class="lrow"><div class="info"><div><b>${seen ? esc(x.name) : '??? (아직 못 가 봄)'}</b></div><div class="muted">${esc(A.MAPS[x.map].name)} · 몬스터 Lv ${A.mapLv(x.map).join('~')} · ${esc(x.evName)}</div></div>${here ? '<span class="muted">지금 여기</span>' : seen ? `<button class="btn" data-go="${x.id}">${fmt(cost)}G</button>` : '<span class="muted">맵 ' + (x.map + 1) + '</span>'}</div>`; }).join('');
    el().innerHTML = head('wagon', '어디로 모실까요? 한 번 가 본 마을이면 어디든 데려다 드리죠.') + `<div class="win"><div class="ttl">역마차 노선</div>${rows}<p class="muted">새 마을은 ◀ ▶ 로 그 맵에 걸어가면 발견돼요.</p></div>`;
    bindBack();
    el().querySelectorAll('[data-go]').forEach(b => b.onclick = () => { if (S.gold < cost) return A.toast('골드가 모자라요'); S.gold -= cost; const x = A.VILLAGES[+b.dataset.go]; sub = null; fromWorld = false; A.renderTown(); A.show('explore'); A.World.enter(x.map); A.audio('ding'); A.toast('덜컹덜컹… ' + x.name + ' 도착!'); A.refreshTop(); });
  }

  /* ---------- 마을 이벤트 ---------- */
  function event() { const v = curV(); return ({ roulette, fishing, contest, altar })[v.ev](); }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  // 행운의 룰렛 (하루 3번 무료, 더 돌리면 부여석 1개)
  let spinning = false, wheelRot = 0;
  function roulette() {
    const S = A.S; if (!S.roul || S.roul.day !== today()) S.roul = { day: today(), n: 0 };
    const free = Math.max(0, 3 - S.roul.n), R = A.ROULETTE, tot = R.reduce((a, r) => a + r.w, 0);
    let acc = 0; const segs = R.map(r => { const a0 = acc / tot * 360; acc += r.w; return [r, a0, acc / tot * 360]; });
    const grad = segs.map(([r, a, b]) => `${r.c} ${a}deg ${b}deg`).join(',');
    el().innerHTML = head('event', '빙글빙글~ 무엇이 나올까요? 하루 3번은 공짜!') +
      `<div class="win" style="text-align:center"><div class="ttl" style="justify-content:center">행운의 룰렛</div>
      <div class="wheelbox"><div class="wheel" id="wheel" style="background:conic-gradient(${grad});transform:rotate(${wheelRot}deg)">${segs.map(([r, a, b]) => `<span style="transform:rotate(${(a + b) / 2}deg) translateY(-62px)">${esc(r.n)}</span>`).join('')}</div><div class="wpin">▼</div></div>
      <button class="btn gold big" id="spin" style="width:100%" ${spinning ? 'disabled' : ''}>${free ? `돌리기 (무료 ${free}번 남음)` : '돌리기 (마법부여석 1개)'}</button>
      <p class="muted">${R.map(r => `${r.n} ${(r.w / tot * 100).toFixed(0)}%`).join(' · ')}</p></div>`;
    bindBack();
    $('#spin').onclick = () => {
      if (spinning) return; if (!free) { if (!(S.cons.rune > 0)) return A.toast('마법부여석이 없어요'); S.cons.rune--; }
      S.roul.n++; let r = Math.random() * tot, pick = 0; for (let i = 0; i < R.length; i++) { r -= R[i].w; if (r < 0) { pick = i; break; } }
      const [, a, b] = segs[pick], mid = (a + b) / 2; wheelRot = wheelRot - (wheelRot % 360) + 360 * 5 + (360 - mid);
      spinning = true; const w = $('#wheel'); w.style.transition = 'transform 2.6s cubic-bezier(.15,.85,.2,1)'; w.style.transform = `rotate(${wheelRot}deg)`; $('#spin').disabled = true; A.audio('craft');
      setTimeout(() => { spinning = false; const txt = R[pick].give(S); A.save(); A.refreshTop(); A.audio(pick >= 5 ? 'great' : 'win'); if (pick >= 5) A.burst(pick === 7 ? 8 : 5); A.modal(`<div class="result"><div class="ttl" style="justify-content:center">${esc(R[pick].n)}!</div><p style="font-size:18px">${esc(txt)}</p><button class="btn gold" data-close style="width:100%">좋아요</button></div>`); if (sub === 'event') roulette(); }, 2700);
    };
  }
  // 안개 낚시터: 바늘이 초록 칸에 있을 때 낚아채기
  let fishRaf = 0;
  function fishing() {
    const S = A.S; cancelAnimationFrame(fishRaf);
    el().innerHTML = head('event', '안개 속에 큰 놈이 산다던데… 미끼는 특산물 가게에서 팔아요.') +
      `<div class="win"><div class="ttl">안개 낚시터 <span>미끼 ${S.cons.bait || 0}개 · 낚은 물고기 ${S.fished || 0}마리</span></div>
      <div class="pond" id="pond"><div class="ripple"></div><div class="bob" id="bob">●</div></div>
      <div class="fbar" id="fbar" hidden><div class="fzone" id="fzone"></div><div class="fneedle" id="fneedle"></div></div>
      <button class="btn gold big" id="cast" style="width:100%;margin-top:8px">낚싯대 던지기 (미끼 1개)</button>
      <p class="muted">${A.FISH.map(f => f.name).join(' · ')} — 운 능력치가 높으면 큰 물고기가 잘 물어요.</p></div>`;
    bindBack();
    const castB = $('#cast');
    castB.onclick = () => {
      if (castB.dataset.state === 'wait' || castB.dataset.state === 'pull') return;
      if (!(S.cons.bait > 0)) return A.toast('미끼가 없어요. 특산물 가게에서 사요');
      S.cons.bait--; A.save(); castB.dataset.state = 'wait'; castB.textContent = '기다리는 중…'; castB.disabled = true; $('#bob').classList.add('wait'); A.audio('tap');
      const fish = A.rollFish();
      setTimeout(() => {
        if (sub !== 'event') return; $('#bob').classList.remove('wait'); $('#bob').classList.add('bite'); A.audio('ding');
        const fb = $('#fbar'), z = $('#fzone'), nd = $('#fneedle'); fb.hidden = false; const zw = fish.zone, zx = .1 + Math.random() * (.8 - zw); z.style.left = zx * 100 + '%'; z.style.width = zw * 100 + '%';
        castB.dataset.state = 'pull'; castB.disabled = false; castB.textContent = '지금 낚아채기!';
        const t0 = performance.now(), spd = fish.w < 10 ? 1.6 : 1; let pos = 0, over = false;
        const tick = now => { const tt = (now - t0) / 1000; pos = (Math.sin(tt * 3.2 * spd) + 1) / 2; nd.style.left = pos * 100 + '%'; if (tt > 6) return end(false); fishRaf = requestAnimationFrame(tick); };
        const end = ok => { if (over) return; over = true; cancelAnimationFrame(fishRaf); castB.dataset.state = ''; castB.onclick = null;
          if (ok) { const g = fish.gold(S.lv); S.gold += g; if (fish.rune) S.cons.rune = (S.cons.rune || 0) + fish.rune; if (fish.boss) A.addMat(A.MAPS[4].matIds[9], 1); S.fished = (S.fished || 0) + 1; A.vquest('fish', null, 1); A.save(); A.refreshTop(); A.audio(fish.rune ? 'great' : 'win'); if (fish.rune >= 3) A.burst(6);
            A.modal(`<div class="result"><div class="ttl" style="justify-content:center">${esc(fish.name)}을(를) 낚았어요!</div><p>팔아서 +${fmt(g)}G${fish.rune ? ` · 마법부여석 +${fish.rune}` : ''}${fish.boss ? ' · 안개 정수 +1' : ''}</p><button class="btn gold" data-close style="width:100%">좋아요</button></div>`); }
          else { A.toast('앗, 놓쳤어요…'); A.audio('tap'); }
          fishing(); };
        castB.onclick = () => end(pos >= zx && pos <= zx + zw);
        fishRaf = requestAnimationFrame(tick);
      }, 900 + Math.random() * 1800);
    };
  }
  // 연금술 대회: 오늘의 과제(종류 + 최소 등급) 장비를 내면 큰 보상 (하루 1번)
  function contest() {
    const S = A.S, T = A.contestToday(), done = S.contest === T.day, cat = A.CAT[T.cat];
    const ok = S.items.filter(i => A.ITEM[i.id].cat === T.cat && A.ITEM[i.id].grade >= T.g && !A.isEquipped(i.u)).sort((a, b) => A.ITEM[b.id].grade - A.ITEM[a.id].grade);
    const prize = g => Math.round((2000 + S.lv * 120) * Math.pow(1.8, g - T.g));
    el().innerHTML = head('event', done ? '오늘 대회는 끝났어요. 내일 또 도전하세요!' : '오늘의 과제를 만족하는 장비를 내 보세요. 등급이 높을수록 상금이 커요!') +
      `<div class="win"><div class="ttl">오늘의 과제</div><p style="font-size:17px"><b>${esc(cat.name)}</b> · ${A.gtag(T.g)} ${A.GRADES[T.g]}급 이상</p><p class="muted">상금: ${A.GRADES[T.g]}급 ${fmt(prize(T.g))}G부터 · 마법부여석 3개 · 우승 ${S.contestWins || 0}번</p></div>
      <div class="win"><div class="ttl">낼 수 있는 장비 <span>${ok.length}개 (장착 중인 건 빼고)</span></div>${done ? '<p class="muted">오늘은 이미 참가했어요.</p>' : ok.length ? `<div class="igrid">${ok.map(i => `<button class="icell" data-cu="${i.u}">${A.icon(i)}<span class="lbl">${esc(A.ITEM[i.id].name)}</span><span class="cnt">${fmt(prize(A.ITEM[i.id].grade))}</span></button>`).join('')}</div>` : '<p class="muted">조건에 맞는 장비가 없어요. 연금술실에서 만들어 와요!</p>'}</div>`;
    bindBack();
    el().querySelectorAll('[data-cu]').forEach(b => b.onclick = () => { const it = A.findItem(+b.dataset.cu); if (!it) return; const g = A.ITEM[it.id].grade, p = prize(g); S.items = S.items.filter(x => x.u !== it.u); S.gold += p; S.cons.rune = (S.cons.rune || 0) + 3; S.contest = T.day; S.contestWins = (S.contestWins || 0) + 1; A.vquest('contest', null, 1); A.save(); A.refreshTop(); A.audio('great'); A.burst(Math.max(4, g)); A.modal(`<div class="result"><div class="ttl" style="justify-content:center">대회 우승!</div><div class="big">${A.icon(it)}</div><p>상금 +${fmt(p)}G · 마법부여석 +3</p><button class="btn gold" data-close style="width:100%">좋아요</button></div>`); contest(); });
  }
  // 보스 소환 제단: 맵을 골라 필드 보스를 부름 + 밤 축제(19~23시) 보상 2배
  function altar() {
    const S = A.S, cost = 300 + S.lv * 150; S.bossCall = S.bossCall || {};
    el().innerHTML = head('event', `제물을 바치면 그 땅의 군주가 깨어난다… ${A.World.night() ? '<b style="color:#ff8a8a">지금은 망령 축제! 필드 보스 보상 2배</b>' : '밤 7시~11시엔 망령 축제로 필드 보스 보상이 2배야.'}`) +
      `<div class="win"><div class="ttl">보스 소환 <span>${fmt(cost)}G + 마법부여석 1 · 그 맵에 들어가면 바로 등장</span></div>${A.MAPS.map((m, i) => { const L = A.mapLv(i); return `<div class="lrow"><div class="info"><div><b>${esc(A.FBOSS_N[i])} ${esc(m.mons[0][0])}</b> <span class="muted">· ${esc(m.name)}</span></div><div class="muted">보스 Lv ${Math.min(999, L[1] + 3)}${S.bossCall[i] ? ' · <b style="color:#ffd23f">소환 대기 중</b>' : ''}</div></div><button class="btn" data-bc="${i}" ${S.bossCall[i] ? 'disabled' : ''}>소환</button></div>`; }).join('')}<p class="muted">필드 보스는 맵마다 4분쯤마다 저절로도 나와요. 잡으면 큰 경험치·골드·희귀 재료·마법부여석, 45% 확률로 좋은 장비!</p></div>`;
    bindBack();
    el().querySelectorAll('[data-bc]').forEach(b => b.onclick = () => { if (S.gold < cost) return A.toast('골드가 모자라요'); if (!(S.cons.rune > 0)) return A.toast('마법부여석이 없어요'); S.gold -= cost; S.cons.rune--; S.bossCall[+b.dataset.bc] = 1; A.save(); A.refreshTop(); A.audio('great'); A.toast(A.MAPS[+b.dataset.bc].name + '에 가면 보스가 나타나요!'); altar(); });
  }

  /* ---------- 던전 입구 ---------- */
  function dungeon() {
    const v = curV(), S = A.S, list = A.DUNGEONS.filter(d => d.vill === v.id);
    el().innerHTML = head('dungeon', '여기서부터는 진짜 강한 놈들이 나온다. 물약 넉넉히 챙겨! 층마다 몬스터를 잡으면 계단이 열리고, 마지막 층엔 보스가 있어.') + list.map(d => {
      const rec = d.floors ? d.lv[0] : 50, cl = (S.dclear || {})[d.id] || 0, us = A.uniquesFrom(d.id).map(id => A.ITEM[id]);
      return `<div class="win dgent"><div class="ttl">${esc(d.name)} <span>${d.floors ? d.floors + '층 · 몬스터 Lv ' + d.lv.join('~') : '끝없는 층 · 최고 ' + (S.towerBest || 0) + '층'}</span></div><p>${esc(d.desc)}</p>
        <p class="muted">${d.floors ? `정복 ${cl}번 · 보스: ${esc(d.bossName)}` : '층마다 강해짐 · 5층마다 수문장, 10층마다 전설의 알, 30층에 특별 스킨'}</p>
        <div class="row" style="flex-wrap:wrap;gap:4px">${us.map(u => `<span class="chip" title="${esc(u.desc)}">${A.gtag(u.grade)} ${esc(u.name)}</span>`).join('')}</div>
        ${S.lv < rec - 10 ? `<p style="color:#ff8a8a">권장 레벨 ${rec} 이상! 지금은 많이 위험해요</p>` : ''}
        <button class="btn gold big" data-dg="${d.id}" style="width:100%;margin-top:6px">들어가기</button></div>`;
    }).join('');
    bindBack();
    el().querySelectorAll('[data-dg]').forEach(b => b.onclick = () => { sub = null; fromWorld = false; A.renderTown(); A.show('explore'); if (!A.World.enterDungeon(b.dataset.dg)) A.World.enter(A.World.mi); });
  }
  /* ---------- 의상실 (스킨) ---------- */
  function costume() {
    const S = A.S; S.skins = S.skins || [];
    el().innerHTML = head('costume', '어머~ 그 옷 너무 평범하다! 여기서 골라 봐. 능력치는 그대로, 멋만 확 바뀌어!') + `<div class="win"><div class="petgrid">${A.SKINS.map(k => { const own = S.skins.includes(k.id), o = S.skin; S.skin = k.id; const lk = A.myLook(); S.skin = o;
      return `<div class="petc ${S.skin === k.id ? 'on' : ''}">${A.charImg(lk, 72)}<b>${esc(k.name)}</b><i>${esc(k.desc)}</i>${own ? `<button class="btn" data-wear="${k.id}">${S.skin === k.id ? '입는 중' : '입기'}</button>` : k.id === 'angel' || k.id === 'demon' ? '<i>던전 보상</i>' : `<button class="btn gold" data-buy="${k.id}">${fmt(k.price)}G</button>`}</div>`; }).join('')}</div>
      <button class="btn" id="cOff" style="width:100%;margin-top:6px">스킨 벗기 (장비 모양으로)</button></div>`;
    bindBack();
    el().querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const k = A.SKINMAP[b.dataset.buy]; if (S.gold < k.price) return A.toast('골드가 모자라요'); S.gold -= k.price; S.skins.push(k.id); S.skin = k.id; A.save(); A.refreshTop(); A.audio('great'); A.toast(k.name + ' 스킨을 입었어요!'); costume(); });
    el().querySelectorAll('[data-wear]').forEach(b => b.onclick = () => { S.skin = b.dataset.wear; A.save(); A.refreshTop(); A.audio('tap'); costume(); });
    $('#cOff').onclick = () => { S.skin = ''; A.save(); A.refreshTop(); costume(); };
  }

  /* ---------- 스킬 스승 (직업별) ---------- */
  let skCls = 'str';
  function skill() {
    const S = A.S, W = A.World, P = S.st;
    const tabs = A.CLASSES.map(([k, n, c]) => `<button class="chip ${k === skCls ? 'on' : ''}" data-cls="${k}" style="${k === skCls ? '' : 'color:' + c}">${n} <small>${A.STATS.find(x => x[0] === k)[1]} ${P[k] || 0}</small></button>`).join('');
    const statN = A.STATS.find(x => x[0] === skCls)[1];
    const rows = W.SKILLS.filter(sk => sk.cls === skCls).map(sk => {
      const own = S.sklearn.includes(sk.id), okI = (P[sk.cls] || 0) >= sk.req, okG = S.gold >= sk.price, slot = S.skbar.indexOf(sk.id);
      return `<div class="lrow skrow ${own ? 'own' : ''}"><img class="px" src="${A.skillIcon(sk)}" width="36" height="36" alt=""><div class="info"><div><b style="color:${sk.col}">${sk.name}</b> <span class="muted">· 쿨 ${sk.cd}초</span></div><div class="muted">${sk.desc}</div>
        <div class="muted"><span style="color:${okI || own ? '#8fffb0' : '#ff8a8a'}">${statN} ${sk.req}</span> · <span style="color:${okG || own ? '#ffe2a0' : '#ff8a8a'}">${sk.price ? fmt(sk.price) + 'G' : '무료'}</span></div></div>
        ${own ? (slot >= 0 ? `<span class="price">${slot + 1}번 칸</span>` : `<button class="btn" data-eq="${sk.id}">끼우기</button>`) : `<button class="btn ${okI && okG ? 'gold' : ''}" data-learn="${sk.id}" ${okI && okG ? '' : 'disabled'}>배우기</button>`}</div>`;
    }).join('');
    el().innerHTML = head('skill', `직업마다 필요한 능력치가 달라요. 힘은 전사, 민첩은 궁수, 지식은 마법사, 방어는 수호기사, 체력은 성직자, 운은 도박사! 스킬 위력도 그 능력치만큼 세져요.`) +
      `<div class="win"><div class="row" style="justify-content:space-between"><span>보유 골드 <b>${fmt(S.gold)}G</b> · 남은 능력치 <b>${S.sp || 0}</b></span><button class="btn" id="skStat">능력치·스킬 칸</button></div><div class="chips" id="skCls" style="margin-top:6px">${tabs}</div></div><div class="win">${rows}</div>`;
    bindBack();
    $('#skStat').onclick = () => A.openStats();
    $('#skCls').onclick = e => { const b = e.target.closest('[data-cls]'); if (b) { skCls = b.dataset.cls; A.audio('tap'); skill(); } };
    el().querySelectorAll('[data-learn]').forEach(b => b.onclick = () => { const id = b.dataset.learn, e = A.learnSkill(id); if (e) return A.toast(e); A.audio('great'); A.toast(`「${A.World.SK[id].name}」을(를) 배웠어요!`); A.refreshTop(); skill(); });
    el().querySelectorAll('[data-eq]').forEach(b => b.onclick = () => A.openStats(b.dataset.eq));
  }
  A.on('skbar', () => { if (sub === 'skill' && A.cur && A.cur() === 'town') skill(); });

  /* ---------- 상점 ---------- */
  let shopTab = 'mat', shopMap = 0;
  const CONS = [['pot1', '작은 물약', '체력 35% 회복', L => 30 + L * 3], ['pot2', '큰 물약', '체력 70% 회복', L => 120 + L * 10], ['elixir', '엘릭서', '체력 모두 회복 + 스킬 쿨타임 초기화', L => 800 + L * 60], ['egg1', '평범한 알', '부화하면 동료! (가방 → 동료)', L => 1500 + L * 60], ['egg2', '반짝이는 알', '★★~★★★★★ 동료', L => 20000 + L * 400], ['rune', '마법부여석', '스킬 새기기에 필요', () => 300]];
  function shop() {
    const S = A.S, L = S.lv; let body = '';
    if (shopTab === 'mat') body = `<div class="chips" id="smap">${A.MAPS.map((m, i) => `<button class="chip ${i === shopMap ? 'on' : ''}" data-m="${i}">${m.name}</button>`).join('')}</div>` + A.MAPS[shopMap].matIds.slice(0, 7).map(id => { const m = A.MAT[id], p = A.matPrice(m); return `<div class="lrow">${A.matIcon(m)}<div class="info"><div>${esc(m.name)}</div><div class="muted">${A.TAGN[m.tag]}${m.el ? ' · ' + A.ELN[m.el] : ''} · 가진 수 ${S.mats[id] || 0}</div></div><span class="price">${p}G</span><button class="btn" data-b="${id}" data-n="1">1</button><button class="btn" data-b="${id}" data-n="10">10</button></div>`; }).join('') + `<p class="muted">희귀 재료(★)는 맵에서만 나와요.</p>`;
    else if (shopTab === 'face') body = `<div class="fgrid">${A.FACES.filter(f => f.price >= 0).map(f => { const own = S.faces.includes(f.id); return `<div class="fcell ${S.face === f.id ? 'on' : ''}"><img src="${PX.faceURL({ g: S.gender, hair: S.hair, hs: S.hs || 0 }, f.id)}" alt=""><span>${f.name}</span>${own ? (S.face === f.id ? '<b class="muted">사용 중</b>' : `<button class="btn" data-wear="${f.id}">쓰기</button>`) : `<button class="btn gold" data-face="${f.id}">${fmt(f.price)}G</button>`}</div>`; }).join('')}</div><p class="muted">「무지개 눈」은 보물상자·퀘스트에서만 나와요.</p>`;
    else if (shopTab === 'cons') body = CONS.map(([k, n, d, f]) => `<div class="lrow"><div class="info"><div><b>${n}</b> ×${S.cons[k] || 0}</div><div class="muted">${d}</div></div><span class="price">${fmt(f(L))}G</span><button class="btn" data-c="${k}" data-n="1">1</button><button class="btn" data-c="${k}" data-n="5">5</button></div>`).join('');
    else body = Object.keys(S.mats).filter(id => S.mats[id] > 0 && A.MAT[id] && !A.MAT[id].boss).map(id => { const m = A.MAT[id], p = Math.ceil(A.matPrice(m) * .4); return `<div class="lrow">${A.matIcon(m)}<div class="info"><div>${esc(m.name)} ×${S.mats[id]}</div><div class="muted">개당 ${p}G</div></div><button class="btn" data-s="${id}" data-n="1">1개</button><button class="btn" data-s="${id}" data-n="all">전부</button></div>`; }).join('') || '<p class="muted">팔 재료가 없어요</p>';
    el().innerHTML = head('shop', shopTab === 'face' ? '새 표정 하나 장만하라구! 맵에서도 다들 볼 수 있어.' : '어서 와! 오늘도 신선한 재료가 가득하다구.') + `<div class="chips" id="stab">${[['mat', '재료 사기'], ['face', '표정'], ['cons', '물약·부여석'], ['sell', '재료 팔기']].map(([k, n]) => `<button class="chip ${k === shopTab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div><div class="win" style="margin-top:6px" id="slist">${body}</div>`;
    bindBack();
    $('#stab').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { shopTab = b.dataset.t; shop(); } };
    $('#slist').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.m) { shopMap = +b.dataset.m; return shop(); }
      if (b.dataset.face) { const f = A.FACE[b.dataset.face]; if (S.gold < f.price) return A.toast('골드가 부족해요'); S.gold -= f.price; S.faces.push(f.id); S.face = f.id; A.save(); A.refreshTop(); A.emit('equipchange'); A.audio('great'); A.toast(f.name + ' 표정을 샀어요!'); return shop(); }
      if (b.dataset.wear) { S.face = b.dataset.wear; A.save(); A.emit('equipchange'); return shop(); }
      if (b.dataset.b) { const m = A.MAT[b.dataset.b], n = +b.dataset.n, cost = A.matPrice(m) * n; if (S.gold < cost) return A.toast('골드가 부족해요'); S.gold -= cost; A.addMat(m.id, n); }
      else if (b.dataset.c) { const c = CONS.find(x => x[0] === b.dataset.c), n = +b.dataset.n, cost = c[3](L) * n; if (S.gold < cost) return A.toast('골드가 부족해요'); S.gold -= cost; S.cons[c[0]] = (S.cons[c[0]] || 0) + n; }
      else if (b.dataset.s) { const id = b.dataset.s, n = b.dataset.n === 'all' ? S.mats[id] : 1; S.gold += Math.ceil(A.matPrice(A.MAT[id]) * .4) * n; S.mats[id] -= n; if (S.mats[id] <= 0) delete S.mats[id]; }
      else return;
      A.audio('buy'); A.save(); A.refreshTop(); const y = el().scrollTop; shop(); el().scrollTop = y;
    };
  }

  /* ---------- 대장간 (강화) ---------- */
  function smith() {
    const sel = subArg && A.findItem(subArg); let panel = '';
    if (sel) {
      const info = A.enhanceInfo(sel), mats = A.matsForEnhance(info.mats);
      panel = `<div class="win"><div class="ttl">${A.iname(sel)}</div><div class="row" style="flex-wrap:nowrap"><div style="width:64px">${A.icon(sel)}</div><div>${A.statLines(sel)}</div></div>
        ${info.max ? '<p><b>최대 강화(+30)예요!</b></p>' : `<p style="margin:6px 0">+${sel.up || 0} → <b>+${(sel.up || 0) + 1}</b> · 성공 확률 <b>${Math.round(info.rate * 100)}%</b><br>비용 ${fmt(info.gold)}G + 재료 ${info.mats}개 <span class="muted">(가장 많이 가진 재료부터 써요)</span></p>
        <div class="row">${mats ? Object.entries(mats.reduce((o, id) => (o[id] = (o[id] || 0) + 1, o), {})).map(([id, n]) => `<span class="row" style="gap:2px"><img class="px" src="${PX.matURL(A.MAT[id])}" width="18" height="18" alt="">${esc(A.MAT[id].name)}×${n}</span>`).join(' ') : '<span style="color:var(--red)">재료가 모자라요</span>'}</div>
        <button class="btn blue big" id="doUp" style="width:100%;margin-top:6px" ${mats ? '' : 'disabled'}>강화하기</button>`}</div>`;
    }
    el().innerHTML = head('smith', sel ? '쾅! 쾅! 실패해도 장비는 안 깨지니 걱정 마라. 재료만 사라질 뿐!' : '어떤 장비를 두드려 줄까? 한 번 강화할 때마다 능력치가 20%씩 오르지.') + panel + `<div class="win"><div class="ttl">장비 고르기</div>${pickGrid(sorted(), sel && sel.u)}</div>`;
    bindBack();
    $('#pick').onclick = e => { const b = e.target.closest('[data-u]'); if (b) { subArg = +b.dataset.u; smith(); el().scrollTop = 0; } };
    const d = $('#doUp'); if (d) d.onclick = () => {
      const r = A.enhance(sel); if (r.err) return A.toast(r.err);
      A.audio(r.ok ? 'great' : 'fail'); if (r.ok && sel.up >= 10) A.burst(5); A.refreshTop(); A.emit('equipchange');
      A.toast(r.ok ? `강화 성공! +${sel.up}` : '강화 실패… 재료만 사라졌어요'); smith();
    };
  }

  /* ---------- 마법부여의 탑 ---------- */
  function enchant() {
    const S = A.S, sel = subArg && A.findItem(subArg); let panel = '';
    if (sel) {
      const it = A.ITEM[sel.id], n = A.SKILL_SLOTS[it.grade], cost = A.enchantCost(sel);
      panel = `<div class="win"><div class="ttl">${A.iname(sel)}<span>스킬 칸 ${n}</span></div>${Array.from({ length: n }, (_, i) => { const s = (sel.s || [])[i]; return `<div class="lrow"><div class="info"><div style="color:${s ? '#7a3ad5' : 'var(--muted)'}">${s ? '◆ ' + esc(A.skillText(s)) : '빈 칸'}</div></div><button class="btn ${s ? '' : 'gold'}" data-slot="${i}">${s ? '다시 새기기' : '새기기'}</button></div>`; }).join('')}
        <p class="muted" style="margin:4px 0 0">비용 ${fmt(cost.gold)}G + 마법부여석 ${cost.rune}개 (가진 부여석 ${S.cons.rune || 0}) · 스킬과 레벨(1~5)은 랜덤</p></div>`;
    }
    el().innerHTML = head('enchant', sel ? '어떤 칸에 힘을 새길까? 룬이 무엇을 속삭일지는 나도 몰라…' : '무기에 스킬을 새기고 싶니? 장비를 골라 줘.') + panel + `<div class="win"><div class="ttl">장비 고르기</div>${pickGrid(sorted(), sel && sel.u)}</div>`;
    bindBack();
    $('#pick').onclick = e => { const b = e.target.closest('[data-u]'); if (b) { subArg = +b.dataset.u; enchant(); el().scrollTop = 0; } };
    el().querySelectorAll('[data-slot]').forEach(b => b.onclick = () => {
      const cost = A.enchantCost(sel); if (S.gold < cost.gold) return A.toast('골드가 부족해요'); if ((S.cons.rune || 0) < cost.rune) return A.toast('마법부여석이 부족해요. 상점에서 사요');
      S.gold -= cost.gold; S.cons.rune -= cost.rune; const slot = +b.dataset.slot;
      A.modal(`<div class="result"><div class="ttl" style="justify-content:center">마법부여 중…</div><img class="px" src="${PX.charURL(NPC.enchant[1])}" width="64" height="96" alt=""><div id="roll" style="font-size:17px;color:#7a3ad5;min-height:26px;font-weight:700"></div></div>`);
      let k = 0; const iv = setInterval(() => { const r = $('#roll'); if (r) r.textContent = A.SKILLS[Math.floor(rand() * A.SKILLS.length)].name; A.audio('tap'); if (++k > 12) { clearInterval(iv); const s = A.rollSkill(sel, slot); A.save(); A.refreshTop(); A.emit('equipchange'); A.audio(s[1] >= 4 ? 'great' : 'win'); if (s[1] >= 4) A.burst(5); A.modal(`<div class="result"><div class="ttl" style="justify-content:center">새겨졌다!</div><div style="width:80px;margin:0 auto">${A.icon(sel)}</div><p style="font-size:15px;color:#7a3ad5;font-weight:700">${esc(A.skillText(s))}</p><button class="btn gold" data-close style="width:100%">좋아!</button></div>`, () => enchant()); } }, 110);
    });
  }

  /* ---------- 모험가 길드 (일일 퀘스트) ---------- */
  function questBadge() { const d = A.daily(), n = d.q.filter(q => !q.done && q.p >= q.n).length; return n ? ` <span class="badge">${n}</span>` : ''; }
  function guild() {
    const d = A.daily();
    el().innerHTML = head('guild', '오늘의 의뢰야! 다 끝내면 골드랑 마법부여석, 운 좋으면 표정도 줄게.') + `<div class="win"><div class="ttl">오늘의 퀘스트<span>매일 새로 바뀌어요</span></div>${d.q.map((q, i) => `<div class="lrow"><div class="info"><div><b>${esc(q.text)}</b></div><div class="bar" style="height:8px;margin:4px 0"><i style="width:${Math.min(100, q.p / q.n * 100)}%;background:linear-gradient(90deg,#8ff0a8,#3ba55c)"></i></div><div class="muted">${Math.min(q.p, q.n)}/${q.n} · 보상 ${fmt(q.gold)}G + 마법부여석 ${q.rune}</div></div>${q.done ? '<span class="muted">완료</span>' : `<button class="btn ${q.p >= q.n ? 'gold' : ''}" data-q="${i}" ${q.p >= q.n ? '' : 'disabled'}>받기</button>`}</div>`).join('')}</div>`;
    bindBack();
    el().querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const r = A.claimQuest(+b.dataset.q); if (!r) return; A.audio('great'); A.refreshTop(); A.toast(`+${fmt(r.gold)}G, 마법부여석 ${r.rune}개${r.face ? ', 표정 「' + r.face.name + '」!' : ''}`); guild(); });
  }

  /* ---------- 연습 결투 (AI) ---------- */
  function arena() {
    const me = A.snapshot();
    const opps = [.75, .95, 1.15].map((k, i) => ({ name: '[AI] ' + A.nick(), lv: me.lv, look: { g: i % 2 ? 'f' : 'm', hair: ['#3a2a20', '#c0392b', '#e0b04a'][i], armor: Math.min(8, i * 2 + 1), weapon: { id: A.CATS[(i * 5) % 14].key + '_' + Math.min(8, i * 2 + 1) + '_' + i }, face: ['smile', 'smug', 'angry'][i] }, atk: Math.round(me.atk * k), def: Math.round(me.def * k), hp: Math.round(me.hp * k), spd: me.spd, sk: {}, power: Math.round(me.power * k) }));
    el().innerHTML = head('arena', '진짜 유저와 겨루려면 「광장」으로 가라! 여기선 AI와 연습할 수 있지.') + `<div class="win"><div class="ttl">연습 상대</div>${opps.map((o, i) => `<div class="prow"><img class="px" src="${PX.charURL(o.look)}" alt=""><div style="flex:1"><b>${esc(o.name)}</b><div class="muted">전투력 ${fmt(o.power)} · ${['쉬움', '보통', '어려움'][i]}</div></div><button class="btn gold" data-o="${i}">결투</button></div>`).join('')}</div>`;
    bindBack();
    el().querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const o = opps[+b.dataset.o], teams = [[A.snapshot()], [o]], res = A.simBattle(teams, Math.floor(rand() * 1e9)); A.playBattle(teams, res, 0, '연습 결투', w => A.pvpReward('ai', w)); });
  }

  /* ---------- 레이드 ---------- */
  function raid() {
    if (raidState && raidState.live) return raidView();
    const S = A.S;
    el().innerHTML = head('raid', '혼자서는 절대 못 잡는다. 용병들과 함께 쳐라! 많이 때릴수록 보상이 커진다.') + A.BOSSES.map((b, i) => { const s = A.bossStats(b); return `<div class="win"><div class="row" style="flex-wrap:nowrap"><img class="px" src="${PX.bossURL(b)}" width="64" height="72" alt="" style="background:#2d1d12;flex:none"><div style="flex:1"><b>${esc(b.name)}</b><div class="muted">권장 Lv.${b.lv} · 체력 ${fmt(s.hp)} · 공격 ${fmt(s.atk)}</div><div class="muted">보상: ${esc(A.MAT[b.matId].name)}(장비 +25%) · 골드 · 경험치${S.bossKills[i] ? ' · 처치 ' + S.bossKills[i] + '회' : ''}</div></div></div><button class="btn ${S.lv >= b.lv * .6 ? 'gold' : ''}" data-r="${i}" style="width:100%;margin-top:6px">${S.lv < b.lv * .6 ? '도전 (아주 위험!)' : '용병 모집하고 입장'}</button></div>`; }).join('');
    bindBack();
    el().querySelectorAll('[data-r]').forEach(b => b.onclick = () => startRaid(+b.dataset.r));
  }
  function startRaid(i) {
    const b = A.BOSSES[i], bs = A.bossStats(b), ref = A.refPlayer(b.lv);
    A.modal(`<div class="result"><div class="ttl" style="justify-content:center">용병 모집 중…</div><img class="px" src="${PX.bossURL(b)}" width="96" height="108" alt=""><p id="rq">함께 싸울 용병을 찾고 있어요</p></div>`);
    const n = 4 + Math.floor(rand() * 4), party = []; let cnt = 0;
    const iv = setInterval(() => {
      const sc = .5 + rand() * .6; party.push({ name: '[AI] ' + A.nick(), lv: Math.max(1, Math.round(b.lv * (.8 + rand() * .4))), atk: ref.atk * sc, def: ref.def * sc, hp: ref.hp * sc, spd: .8 + rand() * .5 });
      const q = $('#rq'); if (q) q.innerHTML = party.map(p => `${esc(p.name)} Lv.${p.lv} 참가!`).join('<br>'); A.audio('tap');
      if (++cnt >= n) { clearInterval(iv); setTimeout(() => {
        A.closeModal(); const me = A.playerFighter(); me.hp = me.maxHp;
        raidState = { live: true, b, i, boss: A.fighter({ name: b.name, atk: bs.atk, def: bs.def, hp: bs.hp, spd: bs.spd, boss: true }), me, myDmg: 0, mem: party.map(u => ({ name: u.name, f: A.fighter({ name: u.name, atk: u.atk, def: u.def, hp: u.hp * 3, spd: u.spd }), dmg: 0 })), t: 60, ult: 0, aoe: 7 };
        raidView(); runRaid();
      }, 400); }
    }, 350);
  }
  function raidView() {
    const R = raidState;
    el().innerHTML = `<div class="win"><div class="ttl">${esc(R.b.name)}<span id="rt">60</span></div><div class="bar" style="height:12px"><i id="rbh" style="width:100%;background:linear-gradient(#ff9a9a,#d9434f)"></i></div><div class="muted" id="rbhT" style="text-align:right"></div>
      <div class="boss" id="rb"><img class="px" id="rimg" src="${PX.bossURL(R.b)}" alt=""></div>
      <div class="row between" style="margin-top:4px"><b>${esc(A.S.name)} (나)</b><span id="rmeT" class="muted"></span></div><div class="bar" style="height:10px"><i id="rme" style="width:100%;background:linear-gradient(#8ff0a8,#3ba55c)"></i></div>
      <div class="row" style="margin-top:6px"><button class="btn gold big" id="rUlt" style="flex:2">필살기</button><button class="btn" id="rP1" style="flex:1">작은 물약</button><button class="btn" id="rP2" style="flex:1">큰 물약</button></div></div><div class="win party" id="rparty"></div>`;
    $('#rUlt').onclick = () => { if (!R.live || R.ult > 0 || R.me.hp <= 0) return; R.ult = 12; const d = A.attack(Object.assign({}, R.me, { atk: R.me.atk * 6, sk: Object.assign({}, R.me.sk, { double: 0 }) }), R.boss, null); R.myDmg += d; A.audio('great'); popR('필살 ' + fmt(d), '#ffd23f'); };
    const pot = k => { if (!(A.S.cons[k] > 0)) return A.toast('물약이 없어요'); if (R.me.hp <= 0) return; A.S.cons[k]--; R.me.hp = Math.min(R.me.maxHp, R.me.hp + R.me.maxHp * (k === 'pot1' ? .35 : .8)); A.save(); };
    $('#rP1').onclick = () => pot('pot1'); $('#rP2').onclick = () => pot('pot2');
  }
  function popR(txt, c) { const bt = $('#rb'); if (!bt) return; const p = document.createElement('div'); p.className = 'pop'; p.textContent = txt; p.style.color = c; p.style.left = (25 + rand() * 45) + '%'; p.style.top = (20 + rand() * 30) + '%'; bt.appendChild(p); setTimeout(() => p.remove(), 900); }
  function runRaid() {
    const R = raidState; let lastPop = 0;
    const step = dt => {
      if (!R.live) return; R.t -= dt; R.ult = Math.max(0, R.ult - dt); R.aoe -= dt;
      const ev = (a, b, k, d) => { if (b !== R.boss) return; R.myDmg += d; const now = performance.now(); if (now - lastPop > 120) { lastPop = now; popR(k === 'miss' ? '빗나감' : fmt(d), k === 'crit' ? '#ffd23f' : '#fff'); const im = $('#rimg'); if (im) { im.classList.add('hit'); setTimeout(() => im.classList.remove('hit'), 80); } } };
      if (R.me.hp > 0) A.tickFighter(R.me, dt, R.boss, ev);
      R.mem.forEach(m => { if (m.f.hp > 0) { const h = R.boss.hp; A.tickFighter(m.f, dt, R.boss, null); m.dmg += Math.max(0, h - R.boss.hp); } });
      const alive = [R.me, ...R.mem.map(m => m.f)].filter(f => f.hp > 0), enr = R.boss.hp / R.boss.maxHp < .3 ? 1.5 : 1; R.boss.buff = enr;
      A.tickFighter(R.boss, dt, alive.length ? (rand() < .45 && R.me.hp > 0 ? R.me : alive[Math.floor(rand() * alive.length)]) : null, null);
      if (R.aoe <= 0) { R.aoe = 7; alive.forEach(f => f.hp -= Math.max(R.boss.atk * .15, R.boss.atk * 1.2 * enr - f.def * .6)); const bt = $('#rb'); if (bt) { bt.style.boxShadow = 'inset 0 0 50px #ff3d5a'; setTimeout(() => bt.style.boxShadow = '', 300); } popR('광역 공격!', '#ff5d6c'); }
      const bh = $('#rbh');
      if (bh) {
        bh.style.width = Math.max(0, R.boss.hp / R.boss.maxHp * 100) + '%'; $('#rbhT').textContent = fmt(Math.max(0, R.boss.hp)) + ' / ' + fmt(R.boss.maxHp) + (enr > 1 ? ' · 분노!' : ''); $('#rt').textContent = Math.max(0, Math.ceil(R.t)) + '초';
        $('#rme').style.width = Math.max(0, R.me.hp / R.me.maxHp * 100) + '%'; $('#rmeT').textContent = R.me.hp > 0 ? fmt(R.me.hp) : '쓰러짐 (보상은 기여도대로)'; $('#rUlt').textContent = R.ult > 0 ? '필살기 ' + Math.ceil(R.ult) : '필살기'; $('#rUlt').disabled = R.ult > 0 || R.me.hp <= 0;
        const rows = [{ name: A.S.name, dmg: R.myDmg, me: true, dead: R.me.hp <= 0 }, ...R.mem.map(m => ({ name: m.name, dmg: m.dmg, dead: m.f.hp <= 0 }))].sort((a, c) => c.dmg - a.dmg), tot = rows.reduce((s, r) => s + r.dmg, 0) || 1;
        $('#rparty').innerHTML = `<div class="ttl">기여도 순위</div>` + rows.map((r, i) => `<div class="pr ${r.me ? 'me' : ''}"><span>${i + 1}. ${esc(r.name)}${r.dead ? ' ✝' : ''}</span><div class="bar"><i style="width:${r.dmg / tot * 100}%"></i></div><span style="text-align:right">${(r.dmg / tot * 100).toFixed(1)}%</span></div>`).join('');
      }
      if (R.boss.hp <= 0 || R.t <= 0 || !alive.length) endRaid(R.boss.hp <= 0);
    };
    A.raidStep = step; R.iv = setInterval(() => step(.1), 100);
  }
  function endRaid(killed) {
    const R = raidState; R.live = false; clearInterval(R.iv);
    const S = A.S, b = R.b, rows = [{ name: S.name, dmg: R.myDmg, me: true }, ...R.mem.map(m => ({ name: m.name, dmg: m.dmg }))].sort((a, c) => c.dmg - a.dmg);
    const tot = rows.reduce((s, r) => s + r.dmg, 0) || 1, share = R.myDmg / tot, rank = rows.findIndex(r => r.me) + 1, mult = killed ? 1 : .3;
    const gold = A.gainGold(Math.round(b.lv * 60 * (.3 + share * 3) * mult) + 100), exp = A.gainExp(A.needExp(Math.min(S.lv, b.lv)) * (.15 + share * 1.2) * mult);
    let bm = 0; if (killed) { bm = rank === 1 ? 3 : rank <= 3 ? 2 : share >= .08 ? 1 : (rand() < .3 ? 1 : 0); if (bm) A.addMat(b.matId, bm); S.bossKills[R.i] = (S.bossKills[R.i] || 0) + 1; }
    const extra = {}; for (let k = 0; k < Math.round((killed ? 3 : 1) + share * 10); k++) { const mi = Math.floor(rand() * 10), id = A.MAPS[mi].matIds[7 + Math.floor(rand() * 3)]; extra[id] = (extra[id] || 0) + 1; A.addMat(id, 1); }
    if (killed && rand() < .5 + share) S.cons.rune = (S.cons.rune || 0) + 1 + (rank === 1 ? 1 : 0);
    A.save(); A.refreshTop(); A.audio(killed ? 'great' : 'fail'); if (killed && rank === 1) A.burst(6);
    A.modal(`<div class="result"><div class="ttl" style="justify-content:center">${killed ? '레이드 성공!' : '보스가 살아남았어요…'}</div><img class="px" src="${PX.bossURL(b)}" width="80" height="90" alt="" style="${killed ? 'filter:grayscale(1) opacity(.6)' : ''}">
      <p>내 기여도 <b>${(share * 100).toFixed(1)}%</b> · ${rank}등 / ${rows.length}명</p><div class="win" style="text-align:left"><div>골드 +${fmt(gold)} · 경험치 +${fmt(exp)}</div>
      ${bm ? `<div class="row"><img class="px" src="${PX.matURL(A.MAT[b.matId])}" width="20" height="20" alt=""><b style="color:#b88a00">${esc(A.MAT[b.matId].name)} ×${bm}</b></div>` : killed ? '<div class="muted">보스 재료는 기여도가 낮아 못 받았어요</div>' : ''}
      ${Object.entries(extra).map(([id, n]) => `<div class="row"><img class="px" src="${PX.matURL(A.MAT[id])}" width="18" height="18" alt="">${esc(A.MAT[id].name)} ×${n}</div>`).join('')}</div>
      <p class="muted">${killed ? '1등 보스 재료 3개, 2~3등 2개, 기여도 8% 이상 1개' : '시간 안에 못 잡으면 보상이 30%만 나와요'}</p><button class="btn gold" data-close style="width:100%">확인</button></div>`, () => { raidState = null; if (sub === 'raid') raid(); });
  }
})(window.A);
