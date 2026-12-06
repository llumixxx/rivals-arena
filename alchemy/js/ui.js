/* 화면: 시작, 상단바, 탐험, 연금술실, 가방, 도감, 모달, 효과 */
(function (A) {
  'use strict';
  const $ = s => document.querySelector(s), esc = A.esc, fmt = A.fmt, rand = Math.random;
  A.$ = $;

  /* ---------- 공용 ---------- */
  A.icon = function (inst, size = 46) {
    const it = A.ITEM[inst.id || inst], g = it.grade;
    let spk = '';
    if (g >= 7) for (let i = 0; i < (g === 8 ? 4 : 2); i++) spk += `<i class="spk" style="left:${10 + i * 22}%;top:${(i * 37) % 80 + 6}%;animation-delay:${i * .4}s"></i>`;
    return `<div class="ic g${g}">${g === 8 ? '<span class="in"></span>' : ''}${A.itemSVG(it, size)}${spk}</div>`;
  };
  A.matIcon = (m, size = 38) => `<div class="ic" style="--gc:${m.boss ? '#ffd000' : m.rare ? '#c9a63a' : '#43386a'}">${A.matSVG(m, size)}</div>`;
  A.gtag = g => `<span class="gtag g${g}">${A.GRADES[g]}</span>`;
  let toastT;
  A.toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); };
  A.on('toast', A.toast);
  A.modal = function (html, onClose) {
    const m = $('#modal'); $('#mbox').innerHTML = html; m.hidden = false; A._onClose = onClose;
    $('#mbox').scrollTop = 0;
  };
  A.closeModal = () => { $('#modal').hidden = true; $('#mbox').innerHTML = ''; const f = A._onClose; A._onClose = null; f && f(); };
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') A.closeModal(); const c = e.target.closest('[data-close]'); if (c) A.closeModal(); });
  A.confirmBox = (title, text, yes, onYes, danger) => { A.modal(`<div class="h t">${esc(title)}</div><p>${text}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-close>취소</button><button class="btn ${danger ? 'red' : 'gold'}" id="cfYes">${esc(yes)}</button></div>`); $('#cfYes').onclick = () => { A.closeModal(); onYes(); }; };

  /* ---------- 소리 ---------- */
  let AC = null, soundOn = true;
  try { soundOn = localStorage.getItem('alch-sound') !== '0'; } catch (e) { }
  A.audio = function (k) {
    if (!soundOn) return;
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.connect(g); g.connect(AC.destination);
      const seq = { tap: [[520, .04]], gather: [[660, .06], [880, .08]], win: [[523, .07], [659, .07], [784, .1]], craft: [[392, .08], [523, .08], [659, .12]], great: [[523, .08], [659, .08], [784, .08], [1047, .2]], fail: [[220, .15], [165, .2]], hit: [[180, .04]], buy: [[880, .05], [1175, .08]] }[k] || [[440, .05]];
      o.type = k === 'hit' ? 'square' : 'triangle'; let tt = t;
      seq.forEach(([f, d]) => { o.frequency.setValueAtTime(f, tt); tt += d; });
      g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, tt + .05); o.start(t); o.stop(tt + .06);
    } catch (e) { }
  };

  /* ---------- 시작 화면 ---------- */
  let gpick = 'm';
  function showStart() {
    $('#start').hidden = false;
    $('#pvM').innerHTML = A.heroSVG({ gender: 'm' }, {}, 70); $('#pvF').innerHTML = A.heroSVG({ gender: 'f' }, {}, 70);
    $('#gsel').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; gpick = b.dataset.g; document.querySelectorAll('#gsel button').forEach(x => x.classList.toggle('on', x === b)); };
    $('#startBtn').onclick = () => {
      const n = $('#nameIn').value.trim();
      if (n.length < 2) return A.toast('아이디를 2글자 이상 써 주세요');
      A.S = A.newSave(n.slice(0, 10), gpick); A.save(true); $('#start').hidden = true; boot();
      setTimeout(() => A.modal(`<div class="h t">환영해요, ${esc(A.S.name)}!</div><p>이곳은 연금술의 세계예요.</p><ol style="padding-left:20px;margin:0 0 10px"><li>탐험에서 광석·풀을 눌러 재료를 모아요</li><li>연금술실에서 재료 2~15개를 넣고 연성해요</li><li>어떤 재료가 어떤 무기가 될지는 아무도 몰라요!</li><li>만든 장비로 몬스터와 보스를 잡고, 레벨 999에 도전해요</li></ol><p class="muted">처음 선물: 골드 500, 물약 3개, 재료 조금</p><button class="btn gold big" data-close style="width:100%">시작!</button>`), 200);
    };
  }

  /* ---------- 부팅 ---------- */
  let cur = 'explore';
  function boot() {
    ['#top', '#view', '#nav'].forEach(s => $(s).hidden = false);
    A.invalidate(); if (A.S.hp == null) A.S.hp = A.stat().hp;
    A.World.init($('#mapCv'));
    A.World.enter(A.S.map || 0);
    show('explore'); refreshTop();
    setInterval(tick1s, 1000);
  }
  A.show = show;
  function show(s) {
    cur = s;
    document.querySelectorAll('.scr').forEach(x => x.hidden = x.id !== 'scr-' + s);
    document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.s === s));
    if (s === 'explore') { A.World.start(); renderMapHead(); renderFeed(); } else A.World.stop();
    if (s === 'alch') renderAlch();
    if (s === 'bag') renderBag();
    if (s === 'town') A.renderTown();
    if (s === 'book') renderBook();
  }
  $('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { A.audio('tap'); show(b.dataset.s); } });
  function refreshTop() {
    const S = A.S; if (!S) return;
    $('#topLv').textContent = 'Lv.' + S.lv; $('#topName').textContent = S.name;
    $('#topExp').style.width = (S.lv >= A.MAXLV ? 100 : S.exp / A.needExp(S.lv) * 100) + '%';
    $('#topGold').textContent = fmt(S.gold) + ' G';
    $('#topAva').innerHTML = A.heroSVG(S, A.equipped(), 34);
  }
  A.refreshTop = refreshTop;
  A.on('levelup', lv => { A.toast(`레벨 업! Lv.${lv}`); A.audio('great'); const st = A.stat(); A.S.hp = st.hp; refreshTop(); });
  function tick1s() {
    if (!A.S) return;
    refreshTop();
    if (cur === 'explore') { const st = A.stat(), hp = A.S.hp == null ? st.hp : A.S.hp; $('#hpBar').style.width = (hp / st.hp * 100) + '%'; $('#hpTxt').textContent = fmt(hp) + '/' + fmt(st.hp); $('#pot1n').textContent = A.S.cons.pot1 || 0; $('#pot2n').textContent = A.S.cons.pot2 || 0; }
    A.townTick && A.townTick();
    if (rand() < 1 / 18) news();
  }
  // 월드 소식 (다른 유저 소식)
  const newsList = [];
  function news() {
    const g = Math.min(8, Math.floor(Math.pow(rand(), 2.2) * 9));
    const it = A.ITEMS.filter(i => i.grade === g)[Math.floor(rand() * 144)];
    const s = rand() < .8 ? `${A.nick()} 님이 ${A.GRADES[g]}급 「${it.name}」 연성 성공!` : `${A.nick()} 님 파티가 ${A.BOSSES[Math.floor(rand() * 5)].name} 레이드 클리어!`;
    newsList.unshift(s); newsList.length = Math.min(newsList.length, 20);
    const n = $('#news'); if (n) n.textContent = '소식 · ' + s;
  }
  A.newsList = newsList;

  /* ---------- 탐험 ---------- */
  function renderMapHead() {
    const mi = A.World.mi, M = A.MAPS[mi];
    $('#mapName').textContent = M.name; $('#mapInfo').textContent = `${mi + 1}/10 · 추천 Lv.${M.lv}+`;
    $('#mapPrev').disabled = mi === 0; $('#mapNext').disabled = mi === 9;
    $('#mapDots').innerHTML = A.MAPS.map((m, i) => `<i class="${i === mi ? 'on' : A.S.lv < m.lv ? 'lock' : ''}"></i>`).join('');
  }
  A.on('mapchange', () => { if (cur === 'explore') renderMapHead(); });
  function moveMap(d) {
    const ni = A.World.mi + d; if (ni < 0 || ni > 9) return;
    const M = A.MAPS[ni];
    if (A.S.lv < M.lv) return A.toast(`${M.name}은(는) Lv.${M.lv}부터 들어갈 수 있어요`);
    A.World.enter(ni, d > 0 ? 'left' : 'right'); A.audio('tap'); A.toast(M.name);
  }
  $('#mapPrev').onclick = () => moveMap(-1); $('#mapNext').onclick = () => moveMap(1);
  $('#pot1').onclick = () => { if (!A.World.potion('pot1')) A.toast('작은 물약이 없어요. 상점에서 사요'); else tick1s(); };
  $('#pot2').onclick = () => { if (!A.World.potion('pot2')) A.toast('큰 물약이 없어요. 상점에서 사요'); else tick1s(); };
  const feed = [];
  A.on('gain', (m, n) => { feed.unshift([m, n]); feed.length = Math.min(feed.length, 6); if (cur === 'explore') renderFeed(); });
  function renderFeed() { if (!feed.length) return; $('#feed').innerHTML = feed.map(([m, n]) => `<div><span style="width:24px;display:inline-block">${A.matSVG(m, 22)}</span>${esc(m.name)} <b style="color:${m.rare ? 'var(--gold)' : 'var(--acc)'}">+${n}</b>${m.rare ? ' <span class="muted">희귀</span>' : ''}</div>`).join(''); }

  /* ---------- 연금술실 ---------- */
  let pot = [], alchFilter = 'all', busy = false;
  function have(id) { return (A.S.mats[id] || 0) - pot.filter(x => x === id).length; }
  function renderAlch() {
    const S = A.S;
    const ids = Object.keys(S.mats).filter(id => S.mats[id] > 0 && A.MAT[id]).sort((a, b) => { const x = A.MAT[a], y = A.MAT[b]; return (x.boss - y.boss) || x.tier - y.tier || (x.rare - y.rare) || a.localeCompare(b); });
    const tags = ['all', ...new Set(ids.map(id => A.MAT[id].tag))];
    const shown = ids.filter(id => alchFilter === 'all' || A.MAT[id].tag === alchFilter);
    const known = A.S.recipes[A.recipeKey(pot)];
    const col = pot.length ? brewColor() : '#7cf2c4';
    $('#scr-alch').innerHTML = `
      <div class="row between"><div class="h t">개인 연금술실</div><button class="btn" id="rbook">레시피 북 (${Object.keys(S.recipes).length})</button></div>
      <div class="card" style="padding:8px 10px">
        <div class="cauld ${busy ? 'boil' : ''}" id="cauld" style="--brew:${col}"><div class="glow"></div>${A.cauldronSVG(col)}</div>
        <div class="row between" style="margin:4px 0 6px"><span class="muted">재료 <b style="color:var(--ink)">${pot.length}</b>/15 · 최소 2개</span><span class="muted">${pot.length >= 2 ? (known ? (known.fail ? '실패했던 조합' : '알고 있는 조합: ' + esc(A.ITEM[known.id].name)) : '처음 보는 조합!') : ''}</span></div>
        <div class="slots" id="slots">${Array.from({ length: 15 }, (_, i) => pot[i] ? `<button class="slot full" data-i="${i}" aria-label="${esc(A.MAT[pot[i]].name)} 빼기">${A.matSVG(A.MAT[pot[i]], 34)}</button>` : `<div class="slot"></div>`).join('')}</div>
        <div class="row" style="margin-top:10px"><button class="btn" id="clearPot">비우기</button><button class="btn" id="randPot">아무거나</button><button class="btn acc big" id="brew" style="flex:1" ${pot.length < 2 || busy ? 'disabled' : ''}>연성하기</button></div>
      </div>
      <p class="muted" style="margin:0 0 8px">재료의 성질(금속·나무·가죽·보석…)이 무엇이 만들어질지 바꾸고, 재료가 높은 단계일수록·많을수록·희귀할수록 등급이 올라가요. 보스 재료는 SSS급의 열쇠!</p>
      <div class="chips" id="atags">${tags.map(t => `<button class="chip ${t === alchFilter ? 'on' : ''}" data-t="${t}">${t === 'all' ? '전체' : A.TAGN[t]}</button>`).join('')}</div>
      <div class="igrid" id="minv" style="margin-top:6px">${shown.length ? shown.map(id => { const m = A.MAT[id], h = have(id); return `<button class="icell" data-id="${id}" ${h <= 0 ? 'style="opacity:.35"' : ''}>${A.matIcon(m)}<span class="cnt">${h}</span><span class="lbl">${esc(m.name)}</span></button>`; }).join('') : '<p class="muted">재료가 없어요. 탐험에서 모으거나 상점에서 사요.</p>'}</div>`;
    $('#slots').onclick = e => { const b = e.target.closest('[data-i]'); if (b && !busy) { pot.splice(+b.dataset.i, 1); renderAlch(); } };
    $('#minv').onclick = e => { const b = e.target.closest('[data-id]'); if (!b || busy) return; const id = b.dataset.id; if (pot.length >= 15) return A.toast('최대 15개까지 넣을 수 있어요'); if (have(id) <= 0) return A.toast('재료가 부족해요'); pot.push(id); A.audio('tap'); renderAlch(); };
    $('#atags').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { alchFilter = b.dataset.t; renderAlch(); } };
    $('#clearPot').onclick = () => { if (!busy) { pot = []; renderAlch(); } };
    $('#randPot').onclick = () => { if (busy) return; pot = []; const pool = []; ids.forEach(id => { for (let i = 0; i < Math.min(S.mats[id], 5); i++) pool.push(id); }); const n = Math.min(pool.length, 2 + Math.floor(rand() * 6)); for (let i = 0; i < n; i++) pot.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]); renderAlch(); };
    $('#brew').onclick = doBrew;
    $('#rbook').onclick = recipeBook;
  }
  function brewColor() { const c = {}; pot.forEach(id => { const m = A.MAT[id]; c[m.color] = (c[m.color] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; }
  function doBrew() {
    if (pot.length < 2 || busy) return;
    for (const id of new Set(pot)) if ((A.S.mats[id] || 0) < pot.filter(x => x === id).length) return A.toast('재료가 부족해요');
    busy = true; renderAlch(); A.audio('craft');
    setTimeout(() => {
      const list = pot.slice(); pot = [];
      const r = A.craft(list); busy = false; renderAlch(); refreshTop();
      if (r.fail) { A.audio('fail'); A.modal(`<div class="result"><div class="h t">펑! 연성 실패</div>${A.matIcon(A.MAT.x0, 80)}<p>재료가 「연금 찌꺼기」가 되었어요.<br><span class="muted">이 조합은 실패 조합으로 기록돼요. +${r.exp} EXP</span></p><button class="btn gold" data-close style="width:100%">다시 도전</button></div>`); return; }
      showResult(r);
    }, 1400);
  }
  A.burst = function (g) {
    const fx = $('#fx'); fx.innerHTML = '';
    if (g >= 6) fx.insertAdjacentHTML('beforeend', '<div class="flashw"></div>');
    if (g >= 8) fx.insertAdjacentHTML('beforeend', '<div class="burst"></div>');
    if (g >= 5) { const cols = g >= 8 ? ['#ff5f6d', '#ffc371', '#7cf29b', '#6ab8ff', '#d08bff'] : [A.GCOL[g], '#fff', '#ffe14d']; for (let i = 0; i < (g >= 8 ? 90 : g * 6); i++) fx.insertAdjacentHTML('beforeend', `<i class="conf" style="left:${rand() * 100}%;background:${cols[i % cols.length]};animation-delay:${rand() * .8}s;animation-duration:${1.8 + rand() * 1.4}s"></i>`); }
    setTimeout(() => { fx.innerHTML = ''; }, 3600);
  };
  function showResult(r) {
    const it = A.ITEM[r.inst.id], g = it.grade, st = A.itemStats(r.inst);
    A.audio(g >= 6 ? 'great' : 'win'); A.burst(g);
    A.modal(`<div class="result">
      ${r.isNew ? '<div class="ribbon">새로운 발견! 도감 등록</div>' : ''}${r.great ? '<div class="ribbon" style="background:var(--gold);color:#3a2400">대성공! 등급 상승</div>' : ''}
      <div class="big">${A.icon(r.inst, 110)}</div>
      <div>${A.gtag(g)} <span class="muted">${A.GNAME[g]} · ${A.CAT[it.cat].name}</span></div>
      <div class="h t gname g${g}" style="font-size:24px;margin:6px 0">${esc(it.name)}</div>
      ${statLines(r.inst)}
      <p class="muted">+${fmt(r.exp)} EXP · 도감 No.${it.no}</p>
      <div class="row"><button class="btn" data-close style="flex:1">확인</button><button class="btn gold" id="eqNow" style="flex:1">바로 장착</button></div></div>`);
    $('#eqNow').onclick = () => { equip(r.inst.u); A.closeModal(); };
  }
  function statLines(inst) {
    const it = A.ITEM[inst.id], s = A.itemStats(inst), parts = [];
    if (s.atk) parts.push(`공격 <b>${fmt(s.atk)}</b>`); if (s.def) parts.push(`방어 <b>${fmt(s.def)}</b>`); if (s.hp) parts.push(`체력 <b>${fmt(s.hp)}</b>`); if (s.spd) parts.push(`속도 <b>${s.spd}</b>`);
    return `<div class="row" style="justify-content:center;gap:12px;font-size:14px">${parts.join('')}</div>${inst.el ? `<div class="muted" style="margin-top:4px">${A.ELN[inst.el]} 속성 · 재료 단계 ${inst.t}${inst.up ? ' · 강화 +' + inst.up : ''}</div>` : `<div class="muted" style="margin-top:4px">재료 단계 ${inst.t}${inst.up ? ' · 강화 +' + inst.up : ''}</div>`}${(inst.s || []).length ? `<div style="margin-top:6px;font-size:13px;text-align:left">${inst.s.map(s => `<div style="color:#c69bff">◆ ${esc(A.skillText(s))}</div>`).join('')}</div>` : ''}<div class="muted" style="font-size:12px">스킬 칸 ${(inst.s || []).length}/${A.SKILL_SLOTS[it.grade]}</div>`;
  }
  A.statLines = statLines;
  function recipeBook() {
    const R = Object.entries(A.S.recipes).sort((a, b) => ((b[1].id ? A.ITEM[b[1].id].grade : -1) - (a[1].id ? A.ITEM[a[1].id].grade : -1)));
    A.modal(`<div class="row between"><div class="h t">레시피 북</div><button class="btn" data-close>닫기</button></div>
      <p class="muted">발견한 조합이에요. 재료가 있으면 바로 다시 넣을 수 있어요.</p>
      ${R.length ? R.map(([k, v], i) => { const ids = []; k.split('|').forEach(p => { const [id, n] = p.split('*'); for (let j = 0; j < +n; j++) ids.push(id); }); const ok = [...new Set(ids)].every(id => (A.S.mats[id] || 0) >= ids.filter(x => x === id).length);
        return `<div class="lrow">${v.fail ? A.matIcon(A.MAT.x0) : A.icon(v.id, 36)}<div class="info"><div class="${v.fail ? '' : 'gname g' + A.ITEM[v.id].grade}">${v.fail ? '실패 조합' : A.GRADES[A.ITEM[v.id].grade] + ' ' + esc(A.ITEM[v.id].name)}</div><div class="muted">${k.split('|').map(p => { const [id, n] = p.split('*'); return esc(A.MAT[id].name) + '×' + n; }).join(', ')}</div></div>${v.fail ? '' : `<button class="btn" data-r="${i}" ${ok ? '' : 'disabled'}>넣기</button>`}</div>`; }).join('') : '<p>아직 발견한 조합이 없어요.</p>'}`);
    document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const k = R[+b.dataset.r][0]; pot = []; k.split('|').forEach(p => { const [id, n] = p.split('*'); for (let j = 0; j < +n; j++) pot.push(id); }); A.closeModal(); renderAlch(); });
  }

  /* ---------- 가방 ---------- */
  let bagTab = 'gear';
  function equip(u) {
    const inst = A.findItem(u); if (!inst) return; const it = A.ITEM[inst.id];
    A.S.equip[it.slot] = u; A.invalidate(); const st = A.stat(); A.S.hp = Math.min(st.hp, A.S.hp == null ? st.hp : A.S.hp + 0); A.save(); refreshTop(); A.toast(it.name + ' 장착!'); if (cur === 'bag') renderBag();
  }
  A.equip = equip;
  function renderBag() {
    const S = A.S, eq = A.equipped(), st = A.stat();
    const eqU = new Set(Object.values(S.equip));
    const items = S.items.slice().sort((a, b) => A.ITEM[b.id].grade - A.ITEM[a.id].grade || A.itemScore(b) - A.itemScore(a));
    const mats = Object.keys(S.mats).filter(id => S.mats[id] > 0 && A.MAT[id]).sort((a, b) => A.MAT[a].tier - A.MAT[b].tier);
    $('#scr-bag').innerHTML = `
      <div class="card hero"><div class="heroimg">${A.heroSVG(S, eq, 110)}</div>
        <div><div class="eqgrid">${A.EQUIP_SLOTS.map(([s, n]) => `<button class="eqs" data-slot="${s}">${eq[s] ? A.icon(eq[s], 36) : n}</button>`).join('')}</div></div></div>
      <div class="card" style="padding:10px"><div class="row between"><span class="t" style="font-size:17px">전투력 <span style="color:var(--gold)">${fmt(st.power)}</span></span><span class="muted">Lv.${S.lv} · 결투 ${S.rating}점</span></div>
        <div class="stats"><span>공격력 <b>${fmt(st.atk)}</b></span><span>방어력 <b>${fmt(st.def)}</b></span><span>체력 <b>${fmt(st.hp)}</b></span><span>공격 속도 <b>${st.spd}</b></span></div>
        ${Object.entries(st.sk).filter(([, v]) => v).length ? `<div class="muted" style="margin-top:6px">스킬: ${Object.entries(st.sk).filter(([, v]) => v).map(([k, v]) => A.SKILL[k].name + ' ' + (+v.toFixed(2))).join(' · ')}</div>` : ''}</div>
      <div class="chips" id="btabs">${[['gear', `장비 ${items.length}`], ['mat', `재료 ${mats.length}종`], ['cons', '소모품']].map(([k, n]) => `<button class="chip ${k === bagTab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div>
      <div style="margin-top:8px">${bagTab === 'gear' ? (items.length ? `<div class="igrid" id="blist">${items.map(i => `<button class="icell ${eqU.has(i.u) ? 'eq' : ''}" data-u="${i.u}">${A.icon(i, 42)}<span class="lbl gname g${A.ITEM[i.id].grade}">${esc(A.ITEM[i.id].name)}</span></button>`).join('')}</div>` : '<p class="muted">장비가 없어요. 연금술실에서 만들어요!</p>')
        : bagTab === 'mat' ? `<div class="igrid" id="bmats">${mats.map(id => `<button class="icell" data-m="${id}">${A.matIcon(A.MAT[id])}<span class="cnt">${S.mats[id]}</span><span class="lbl">${esc(A.MAT[id].name)}</span></button>`).join('') || '<p class="muted">재료가 없어요.</p>'}</div>`
        : `<div class="card">${[['pot1', '작은 물약', '체력 35% 회복'], ['pot2', '큰 물약', '체력 80% 회복'], ['rune', '마법부여석', '마법부여의 탑에서 스킬을 새길 때 써요']].map(([k, n, d]) => `<div class="lrow"><div class="info"><div>${n} <b style="color:var(--gold)">×${S.cons[k] || 0}</b></div><div class="muted">${d}</div></div></div>`).join('')}</div>`}</div>`;
    $('#btabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { bagTab = b.dataset.t; renderBag(); } };
    document.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { const s = b.dataset.slot; if (eq[s]) itemModal(eq[s].u); else { bagTab = 'gear'; A.toast(A.EQUIP_SLOTS.find(x => x[0] === s)[1] + '을(를) 연성해서 장착해요'); } });
    const bl = $('#blist'); if (bl) bl.onclick = e => { const b = e.target.closest('[data-u]'); if (b) itemModal(+b.dataset.u); };
    const bm = $('#bmats'); if (bm) bm.onclick = e => { const b = e.target.closest('[data-m]'); if (b) matModal(b.dataset.m); };
  }
  A.renderBag = renderBag;
  function matModal(id) {
    const m = A.MAT[id], M = A.MAPS[m.map];
    A.modal(`<div class="row" style="gap:12px"><div style="width:70px">${A.matIcon(m, 60)}</div><div><div class="h t" style="margin:0">${esc(m.name)}</div><div class="muted">${A.TAGN[m.tag]}${m.el ? ' · ' + A.ELN[m.el] : ''} · ${m.boss ? '보스 재료' : m.junk ? '찌꺼기' : m.tier + '단계'}${m.rare ? ' · 희귀' : ''}</div></div></div>
    <p>${m.boss ? `${esc(A.BOSSES.find(b => b.matId === id).name)} 레이드 보상` : m.junk ? '연성 실패로 생긴 찌꺼기. 팔면 조금 받아요.' : `${esc(M.name)}에서 ${{ m: '채굴', g: '채집', h: '사냥' }[m.src]}`} · 가진 수 ${A.S.mats[id]}</p>
    <div class="row"><button class="btn" data-close style="flex:1">닫기</button><button class="btn" id="mSell" style="flex:1">1개 팔기 (${fmt(Math.ceil(A.matPrice(m) * .4))}G)</button></div>`);
    $('#mSell').onclick = () => { if (!(A.S.mats[id] > 0)) return; A.S.mats[id]--; if (!A.S.mats[id]) delete A.S.mats[id]; A.S.gold += Math.ceil(A.matPrice(m) * .4); A.save(); A.audio('buy'); refreshTop(); A.closeModal(); renderBag(); };
  }
  function itemModal(u) {
    const inst = A.findItem(u); if (!inst) return; const it = A.ITEM[inst.id], g = it.grade, isEq = A.S.equip[it.slot] === u;
    const cur = A.equipped()[it.slot];
    const diff = cur && cur.u !== u ? A.itemScore(inst) - A.itemScore(cur) : null;
    const listed = A.S.listings.some(l => l.inst && l.inst.u === u);
    A.modal(`<div class="result"><div class="big" style="width:120px">${A.icon(inst, 90)}</div>
      <div>${A.gtag(g)} <span class="muted">${A.GNAME[g]} · ${A.CAT[it.cat].name} · No.${it.no}</span></div>
      <div class="h t gname g${g}" style="font-size:22px;margin:6px 0">${esc(it.name)}</div>${statLines(inst)}
      ${diff != null ? `<p style="color:${diff >= 0 ? 'var(--acc)' : 'var(--red)'}">지금 장비보다 ${diff >= 0 ? '좋아요 ▲' : '약해요 ▼'}</p>` : ''}
      <p class="muted">가치 약 ${fmt(A.itemValue(inst))}G</p>
      <div class="row" style="justify-content:center">
        ${isEq ? '<button class="btn" id="iUn">해제</button>' : `<button class="btn gold" id="iEq" ${listed ? 'disabled' : ''}>장착</button>`}
        <button class="btn" id="iEn">마법부여</button>
        <button class="btn" id="iSell" ${isEq || listed ? 'disabled' : ''}>상점에 팔기 ${fmt(Math.round(A.itemValue(inst) * .5))}G</button>
        <button class="btn" data-close>닫기</button></div></div>`);
    const e1 = $('#iEq'); if (e1) e1.onclick = () => { equip(u); A.closeModal(); };
    const e2 = $('#iUn'); if (e2) e2.onclick = () => { delete A.S.equip[it.slot]; A.invalidate(); const st = A.stat(); A.S.hp = Math.min(A.S.hp, st.hp); A.save(); A.closeModal(); renderBag(); refreshTop(); };
    $('#iEn').onclick = () => { A.closeModal(); A.openTown('enchant', u); };
    $('#iSell').onclick = () => A.confirmBox('정말 팔까요?', `${esc(it.name)}을(를) ${fmt(Math.round(A.itemValue(inst) * .5))}G에 팔아요.`, '팔기', () => { A.S.items = A.S.items.filter(x => x.u !== u); A.S.gold += Math.round(A.itemValue(inst) * .5); A.save(); A.audio('buy'); refreshTop(); renderBag(); });
  }
  A.itemModal = itemModal;

  /* ---------- 도감 ---------- */
  let bookG = 0, bookC = 'all';
  function renderBook() {
    const S = A.S, total = A.ITEMS.length, found = Object.keys(S.found).length;
    const list = A.ITEMS.filter(i => i.grade === bookG && (bookC === 'all' || (bookC === 'weapon' ? i.kind === 'weapon' : i.kind === 'armor')));
    const per = A.GRADES.map((_, g) => A.ITEMS.filter(i => i.grade === g && S.found[i.id]).length);
    $('#scr-book').innerHTML = `
      <div class="h t">무기·장비 도감</div>
      <div class="card"><div class="row between"><span>발견 <b style="color:var(--gold)">${found}</b> / ${total}</span><span class="muted">무기 ${A.ITEMS.filter(i => i.kind === 'weapon').length}종 · 장비 ${A.ITEMS.filter(i => i.kind === 'armor').length}종</span></div><div class="bar" style="margin-top:6px;height:10px"><i style="width:${found / total * 100}%"></i></div></div>
      <div class="chips" id="bkg">${A.GRADES.map((G, g) => `<button class="chip ${g === bookG ? 'on' : ''}" data-g="${g}">${G} <small>${per[g]}/144</small></button>`).join('')}</div>
      <div class="chips" id="bkc" style="margin-top:4px">${[['all', '전체'], ['weapon', '무기'], ['armor', '방어구·장신구']].map(([k, n]) => `<button class="chip ${k === bookC ? 'on' : ''}" data-c="${k}">${n}</button>`).join('')}</div>
      <div class="igrid" id="bkl" style="margin-top:8px">${list.map(i => S.found[i.id] ? `<button class="icell" data-id="${i.id}">${A.icon(i, 40)}<span class="lbl">${esc(i.name)}</span></button>` : `<button class="icell" data-id="?"><div class="ic" style="--gc:#2a2244;opacity:.6"><svg viewBox="0 0 64 64" width="40" height="40"><text x="32" y="44" font-size="34" text-anchor="middle" fill="#43386a" font-family="sans-serif">?</text></svg></div><span class="lbl muted">No.${i.no}</span></button>`).join('')}</div>`;
    $('#bkg').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { bookG = +b.dataset.g; renderBook(); } };
    $('#bkc').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { bookC = b.dataset.c; renderBook(); } };
    $('#bkl').onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; if (b.dataset.id === '?') return A.toast('아직 아무도 모르는 무기… 연성해서 찾아봐요!'); const i = A.ITEM[b.dataset.id]; A.modal(`<div class="result"><div class="big" style="width:110px">${A.icon(i, 84)}</div>${A.gtag(i.grade)}<div class="h t gname g${i.grade}">${esc(i.name)}</div><p class="muted">No.${i.no} · ${A.CAT[i.cat].name} · 만든 횟수 ${S.found[i.id]}</p><button class="btn" data-close style="width:100%">닫기</button></div>`); };
  }

  /* ---------- 설정 ---------- */
  $('#gearBtn').onclick = () => {
    A.modal(`<div class="row between"><div class="h t">설정</div><button class="btn" data-close>닫기</button></div>
      <div class="card"><div class="row between"><span>효과음</span><button class="btn" id="sTog">${soundOn ? '켜짐' : '꺼짐'}</button></div></div>
      <div class="card"><div>저장 코드</div><p class="muted">다른 기기로 옮길 때 이 코드를 복사해서 거기서 불러와요.</p><textarea id="sOut" readonly></textarea><div class="row" style="margin-top:6px"><button class="btn" id="sMake">코드 만들기</button><button class="btn" id="sCopy">복사</button></div>
      <p class="muted" style="margin-top:10px">불러오기</p><textarea id="sIn" placeholder="SAVE로 시작하는 코드를 붙여 넣어요"></textarea><button class="btn" id="sLoad" style="margin-top:6px">불러오기</button></div>
      <div class="card"><button class="btn red" id="sWipe" style="width:100%">처음부터 다시 하기</button></div>
      <p class="muted">기록은 이 브라우저에 자동 저장돼요.</p>`);
    $('#sTog').onclick = () => { soundOn = !soundOn; try { localStorage.setItem('alch-sound', soundOn ? '1' : '0'); } catch (e) { } $('#sTog').textContent = soundOn ? '켜짐' : '꺼짐'; };
    $('#sMake').onclick = () => { $('#sOut').value = A.exportSave(); };
    $('#sCopy').onclick = () => { const t = $('#sOut'); if (!t.value) t.value = A.exportSave(); t.select(); try { navigator.clipboard.writeText(t.value).then(() => A.toast('복사했어요'), () => A.toast('길게 눌러 복사해요')); } catch (e) { A.toast('길게 눌러 복사해요'); } };
    $('#sLoad').onclick = () => { if (A.importSave($('#sIn').value)) { A.closeModal(); A.toast('불러왔어요'); A.World.enter(A.S.map || 0); show('explore'); refreshTop(); } else A.toast('코드가 올바르지 않아요'); };
    $('#sWipe').onclick = () => A.confirmBox('처음부터 다시?', '모든 기록이 지워져요. 되돌릴 수 없어요.', '지우기', () => { A.wipe(); location.reload(); }, true);
  };

  /* ---------- 시작 ---------- */
  window.addEventListener('DOMContentLoaded', () => { if (A.load()) boot(); else showStart(); });
  A._boot = boot;
})(window.A);
