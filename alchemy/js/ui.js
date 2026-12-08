/* 화면 v2: 시작, 상단바, 탐험, 연금술실, 가방, 도감, 설정, 공용 도구 */
(function (A) {
  'use strict';
  const $ = s => document.querySelector(s), esc = A.esc, fmt = A.fmt, rand = Math.random, PX = A.PX;
  A.$ = $;

  /* ---------- 공용 ---------- */
  A.icon = function (inst) {
    const it = A.ITEM[inst.id || inst], g = it.grade;
    let spk = ''; if (g >= 7) for (let i = 0; i < (g === 8 ? 4 : 2); i++) spk += `<i class="spk" style="left:${12 + i * 22}%;top:${(i * 37) % 78 + 8}%;animation-delay:${i * .35}s"></i>`;
    return `<div class="ic g${g}${it.unique ? ' uq' : ''}">${g === 8 ? '<span class="in"></span>' : ''}<img src="${PX.itemURL(it.id)}" alt="">${spk}</div>`;
  };
  A.matIcon = m => `<div class="ic" style="--gc:${m.boss ? '#ff4d6d' : m.rare ? '#ffd23f' : '#5a3a22'}"><img class="px" src="${PX.matURL(m)}" alt=""></div>`;
  A.gtag = g => `<span class="gtag g${g}">${A.GRADES[g]}</span>`;
  A.iname = inst => `<span class="gn g${A.ITEM[inst.id].grade}">${esc(A.ITEM[inst.id].name)}${inst.up ? ' +' + inst.up : ''}</span>`;
  A.charImg = (look, w = 48, frame = 0) => `<img class="px" src="${PX.charURL(look, frame)}" width="${w}" height="${w}" alt="">`;
  let toastT;
  A.toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); };
  A.on('toast', A.toast);
  A.modal = function (html, onClose) { $('#mbox').innerHTML = html; $('#modal').hidden = false; A._onClose = onClose; $('#mbox').scrollTop = 0; };
  A.closeModal = () => { $('#modal').hidden = true; $('#mbox').innerHTML = ''; const f = A._onClose; A._onClose = null; f && f(); };
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && !A._lockModal) A.closeModal(); if (e.target.closest('[data-close]')) A.closeModal(); });
  A.confirmBox = (title, text, yes, onYes, danger) => { A.modal(`<div class="ttl">${esc(title)}</div><p>${text}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-close>취소</button><button class="btn ${danger ? 'red' : 'gold'}" id="cfYes">${esc(yes)}</button></div>`); $('#cfYes').onclick = () => { A.closeModal(); onYes(); }; };
  A.copyText = el => { el.select(); try { navigator.clipboard.writeText(el.value).then(() => A.toast('복사했어요'), () => A.toast('길게 눌러 복사해요')); } catch (e) { A.toast('길게 눌러 복사해요'); } };

  /* ---------- 소리 ---------- */
  let AC = null, soundOn = true; try { soundOn = localStorage.getItem('alch-sound') !== '0'; } catch (e) { }
  A.audio = function (k) {
    if (!soundOn) return;
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
      const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.connect(g); g.connect(AC.destination);
      const seq = { tap: [[520, .04]], gather: [[660, .06], [880, .08]], win: [[523, .07], [659, .07], [784, .1]], craft: [[392, .08], [523, .08], [659, .12]], great: [[523, .08], [659, .08], [784, .08], [1047, .2]], fail: [[220, .15], [165, .2]], hit: [[180, .04]], buy: [[880, .05], [1175, .08]], ding: [[1047, .06], [1319, .1]] }[k] || [[440, .05]];
      o.type = 'square'; let tt = t; seq.forEach(([f, d]) => { o.frequency.setValueAtTime(f, tt); tt += d; });
      g.gain.setValueAtTime(.04, t); g.gain.exponentialRampToValueAtTime(.001, tt + .05); o.start(t); o.stop(tt + .06);
    } catch (e) { }
  };
  A.burst = function (g) {
    const fx = $('#fx'); fx.innerHTML = '';
    if (g >= 6) fx.insertAdjacentHTML('beforeend', '<div class="flashw"></div>');
    if (g >= 8) fx.insertAdjacentHTML('beforeend', '<div class="burst"></div>');
    if (g >= 5) { const cols = g >= 8 ? ['#ff5f6d', '#ffc371', '#7cf29b', '#6ab8ff', '#d08bff'] : [A.GCOL[g], '#fff', '#ffe14d']; for (let i = 0; i < (g >= 8 ? 100 : g * 6); i++) fx.insertAdjacentHTML('beforeend', `<i class="conf" style="left:${rand() * 100}%;background:${cols[i % cols.length]};animation-delay:${rand() * .8}s;animation-duration:${1.8 + rand() * 1.4}s"></i>`); }
    setTimeout(() => { fx.innerHTML = ''; }, 3600);
  };

  /* ---------- 시작 ---------- */
  let gpick = 'm';
  function showStart() {
    $('#start').hidden = false; $('#pvM').src = PX.charURL({ g: 'm' }); $('#pvF').src = PX.charURL({ g: 'f' });
    $('#gsel').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; gpick = b.dataset.g; document.querySelectorAll('#gsel button').forEach(x => x.classList.toggle('on', x === b)); };
    $('#startBtn').onclick = () => {
      const n = $('#nameIn').value.trim(); if (n.length < 2) return A.toast('아이디를 2글자 이상 써 주세요');
      A.S = A.newSave(n.slice(0, 10), gpick); A.save(true); $('#start').hidden = true; boot();
      setTimeout(() => A.modal(`<div class="ttl">환영해요, ${esc(A.S.name)}!</div><ol style="padding-left:18px;margin:0 0 8px"><li>탐험: 돌·풀을 누르면 재료 채집, 몬스터를 누르면 전투</li><li>맵 10곳은 ◀ ▶로 자유롭게 이동. 맵마다 재료가 달라요</li><li>연금술: 재료 2~15개를 넣고 연성! 등급은 오직 운이에요</li><li>SSS급은 1000번에 1번꼴. 레벨 1도 뽑을 수 있어요</li><li>광장: 진짜 유저와 1:1·2:2 대결, 장비 거래</li></ol><button class="btn gold big" data-close style="width:100%">시작!</button>`), 200);
    };
  }

  /* ---------- 부팅 ---------- */
  let cur = 'explore';
  const NAVS = [['explore', '탐험'], ['alch', '연금술'], ['bag', '가방'], ['town', '마을'], ['online', '광장'], ['book', '도감']];
  function boot() {
    ['#top', '#view', '#nav'].forEach(s => $(s).hidden = false);
    A.invalidate(); if (A.S.hp == null) A.S.hp = A.stat().hp;
    renderNav();
    if (A.S.autoEq !== false) A.autoEquipAll();
    A.World.init($('#mapCv')); A.World.enter(A.S.map || 0); buildHud();
    show('explore'); refreshTop(); setInterval(tick1s, 1000);
    if (A.Net.available()) A.Net.connect(); else A.emit('net');
  }
  function renderNav() { $('#nav').innerHTML = NAVS.map(([k, n]) => `<button data-s="${k}" class="${k === cur ? 'on' : ''}"><img class="px" src="${PX.navURL(k, k === cur ? '#ffd23f' : '#d9bf8c')}" alt="">${n}</button>`).join(''); }
  A.show = show;
  function show(s) {
    cur = s; renderNav();
    document.querySelectorAll('.scr').forEach(x => x.hidden = x.id !== 'scr-' + s);
    if (s === 'explore') { A.World.start(); renderMapHead(); renderFeed(); } else A.World.stop();
    ({ alch: renderAlch, bag: renderBag, town: () => A.renderTown(), online: () => A.renderOnline(), book: renderBook })[s] && ({ alch: renderAlch, bag: renderBag, town: () => A.renderTown(), online: () => A.renderOnline(), book: renderBook })[s]();
  }
  A.cur = () => cur;
  $('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { A.audio('tap'); show(b.dataset.s); } });
  function refreshTop() {
    const S = A.S; if (!S) return;
    $('#topLv').textContent = 'Lv.' + S.lv; $('#topName').textContent = S.name; const tt = $('#topTitle'); tt.textContent = A.titleOf(); tt.style.color = A.titleColor ? A.titleColor(A.titleGrade()) : '';
    $('#topExp').style.width = (S.lv >= A.MAXLV ? 100 : S.exp / A.needExp(S.lv) * 100) + '%';
    $('#topGold').textContent = fmt(S.gold) + ' G'; $('#topAva').src = PX.charURL(A.myLook());
  }
  A.refreshTop = refreshTop;
  A.on('levelup', lv => { A.toast(`레벨 업! Lv.${lv} · 능력치 ${A.S.sp}점 나눠 주세요`); A.audio('great'); A.S.hp = A.stat().hp; refreshTop(); A.Net.prof(); });
  let eqT = 0; A.on('equipchange', () => { clearTimeout(eqT); eqT = setTimeout(() => { refreshTop(); A.Net.prof(); }, 120); });
  A.on('bigcraft', inst => { const e = A.makeFame(inst); A.mergeFame([e]); A.Net.fame(e); A.notice(e); });
  A.on('fame', (list, live) => { if (live) list.forEach(e => { if (!String(e.id).startsWith(A.S.pid)) A.notice(e); }); });
  A.on('questready', q => A.toast('퀘스트 완료! 마을 모험가 길드에서 보상 받기'));
  // S급 이상 공지 배너
  const nq = []; let nBusy = false;
  A.notice = function (e) { if (nq.length >= 4) nq.shift(); nq.push(e); if (!nBusy) nextNotice(); };
  function nextNotice() {
    const e = nq.shift(); if (!e) { nBusy = false; return; } nBusy = true;
    const n = $('#notice'), it = A.ITEM[e.item]; if (!it) return nextNotice();
    n.className = 'show g' + e.g; n.innerHTML = `<div class="nin"><div class="nic">${A.icon(e.item)}</div><div><div class="ntag">${A.GRADES[e.g]}급 ${e.fz ? '무기 합성' : '연금술'} 성공!</div><b>${esc(e.name)}님</b> ${A.GRADES[e.g]}급 <span class="gn g${e.g}">${esc(it.name)}</span> ${e.fz ? '무기 합성' : '연금술'} 성공</div></div>`;
    A.audio(e.g >= 8 ? 'great' : 'ding'); if (e.g >= 7) A.burst(e.g === 8 ? 8 : 6);
    setTimeout(() => { n.className = ''; setTimeout(nextNotice, 400); }, e.g === 8 ? 6000 : 4500);
  }
  // 명예의 전당
  A.openFame = function (tab) {
    const L = A.fameList(); if (tab == null) tab = [8, 7, 6].find(g => L.some(e => e.g === g)) || 8; const list = L.filter(e => tab === 'all' ? true : e.g === tab).slice(0, 100);
    const cnt = g => L.filter(e => e.g === g).length;
    A.modal(`<div class="ttl">명예의 전당<button class="btn" data-close style="min-height:28px">닫기</button></div>
      <p class="muted" style="margin:0 0 6px">S급 이상을 연성한 연금술사들이에요. 온라인에 접속하면 다른 유저 기록도 모여요.</p>
      <div class="chips" id="fmT">${[[8, 'SSS'], [7, 'SS'], [6, 'S'], ['all', '전체']].map(([k, n]) => `<button class="chip ${k === tab ? 'on' : ''}" data-t="${k}">${n} ${k === 'all' ? L.length : cnt(k)}</button>`).join('')}</div>
      <div style="margin-top:6px">${list.length ? list.map((e, i) => `<div class="lrow"><b class="rank r${i < 3 ? i + 1 : 0}">${i + 1}</b>${A.icon(e.item)}<div class="info"><div class="fmT tpill" style="color:${A.titleColor(e.g)}">${esc(e.title || '')}</div><div><b>${esc(e.name)}</b></div><div class="gn g${e.g}">${A.GRADES[e.g]} ${esc(A.ITEM[e.item].name)}</div></div><span class="muted">${new Date(e.t).toLocaleDateString('ko-KR')}</span></div>`).join('') : '<p class="muted">아직 아무도 없어요. 첫 주인공이 되어 보세요!</p>'}</div>`);
    $('#fmT').onclick = ev => { const b = ev.target.closest('[data-t]'); if (b) A.openFame(b.dataset.t === 'all' ? 'all' : +b.dataset.t); };
  };
  A.on('news', s => { const n = $('#news'); if (n) n.textContent = '소식 · ' + s; });
  A.on('net', () => { const b = $('#onl'), N = A.Net; b.className = N.state === 'on' ? 'on' : N.state === 'connecting' ? 'wait' : ''; b.querySelector('span').textContent = N.state === 'on' ? `온라인 ${N.count()}명` : N.state === 'connecting' ? '접속 중…' : '오프라인'; });
  A.on('roster', () => A.emit('net'));
  $('#onl').onclick = () => { if (A.Net.state === 'off') A.Net.connect(); show('online'); };
  function tick1s() {
    if (!A.S) return; refreshTop();
    if (cur === 'explore') { const st = A.stat(), hp = A.S.hp == null ? st.hp : A.S.hp; $('#hpBar').style.width = (hp / st.hp * 100) + '%'; $('#hpTxt').textContent = fmt(hp) + '/' + fmt(st.hp); renderSide(); }
  }

  /* ---------- 탐험 ---------- */
  function renderMapHead() {
    const mi = A.World.mi, M = A.MAPS[mi];
    const dg = A.World.dg; $('#mapName').textContent = dg ? `${A.DMAP[dg.id].name} ${dg.floor}층` : M.name + (A.World.vill ? ' · ' + A.World.vill.name : ''); const LV = A.mapLv(mi); if (dg) { const L = A.World.dgLv(), dd = A.DMAP[dg.id]; $('#mapInfo').innerHTML = `${dd.floors ? dg.floor + ' / ' + dd.floors + '층' : '혼돈의 탑'} · <span style="color:${L > A.S.lv + 5 ? '#ff8a8a' : '#8fffb0'}">몬스터 Lv ${L}</span>`; } else $('#mapInfo').innerHTML = `${mi + 1} / ${A.MAPS.length} · <span style="color:${LV[0] > A.S.lv + 10 ? '#ff8a8a' : '#a8ffb0'}">몬스터 Lv ${LV[0]}~${LV[1]}</span>`; $('#goTown').style.display = A.World.vill ? 'none' : ''; $('#goTown').textContent = A.World.dg ? '🚪 던전 나가기' : '🏠 마을로';
    $('#mapDots').innerHTML = A.MAPS.map((m, i) => `<i class="${i === mi ? 'on' : ''}"></i>`).join('');
  }
  A.on('mapchange', () => { if (cur === 'explore') renderMapHead(); });
  const moveMap = d => { if (A.World.dg) return A.toast('던전에서는 계단으로만 움직여요. 나가려면 「던전 나가기」'); const ni = (A.World.mi + d + A.MAPS.length) % A.MAPS.length; A.World.enter(ni, d > 0 ? 'left' : 'right'); A.audio('tap'); A.toast(A.MAPS[ni].name); };
  $('#mapPrev').onclick = () => moveMap(-1); $('#mapNext').onclick = () => moveMap(1);
  // 맵 위 버튼: 물약·자동 물약·스킬
  const iconIdx = rx => { const n = window.TILES.iconNames, i = n.findIndex(x => rx.test(x)); return i < 0 ? 0 : i; };
  const iconImg = rx => { const c = document.createElement('canvas'); c.width = c.height = 32; A.SPR.drawIcon(c.getContext('2d'), iconIdx(rx), 0, 0, 32); return c.toDataURL(); };
  function buildHud() {
    $('#hPot1 i').style.backgroundImage = `url(${iconImg(/^PotionRed|^Potion/)})`; $('#hPot2 i').style.backgroundImage = `url(${iconImg(/^PotionPurple|^PotionBlue|^Potion/)})`; $('#hPot3 i').style.backgroundImage = `url(${iconImg(/^PotionTallGold|^PotionGold|^LightChalice/)})`;
    buildSkBar();
    $('#hSk').onclick = e => { const b = e.target.closest('[data-sk]'); if (b) { A.World.useSkill(+b.dataset.sk); A.emit('hud'); } };
    $('#hPot1').onclick = () => { if (!A.World.potion('pot1')) A.toast('작은 물약이 없어요. 상점에서 사요'); else { A.audio('ding'); tick1s(); } };
    $('#hPot3').onclick = () => { if (!A.World.potion('elixir')) A.toast('엘릭서가 없어요. 상점·던전 상자에서'); else { A.audio('great'); tick1s(); } };
    $('#hPot2').onclick = () => { if (!A.World.potion('pot2')) A.toast('큰 물약이 없어요. 상점에서 사요'); else { A.audio('ding'); tick1s(); } };
    $('#hStat').onclick = () => { A.audio('tap'); A.openStats(); };
    $('#hAuto').onclick = () => { A.S.autoPot = !A.S.autoPot; A.save(); A.toast(A.S.autoPot ? '체력이 35% 아래로 떨어지면 물약을 자동으로 마셔요' : '자동 물약을 껐어요'); A.emit('hud'); };
    $('#goTown').onclick = () => { if (A.World.task && A.World.task.type === 'fight') return A.toast('싸우는 중에는 못 가요'); if (A.World.dg) { A.World.exitDungeon(); return A.toast('던전에서 나왔어요'); } const v = A.VILLAGES[A.S.home || 0]; A.World.enter(v.map); A.toast(v.name + '(으)로 돌아왔어요'); };
  }
  const skIc = {};
  A.skillIcon = sk => skIc[sk.id] || (skIc[sk.id] = iconImg(sk.ic));
  function buildSkBar() {
    if (!A.S) return;
    $('#hSk').innerHTML = A.S.skbar.map((id, i) => { const k2 = A.World.SK[id]; return k2 ? `<button class="hb sk" data-sk="${i}" aria-label="${k2.name}"><i style="background-image:url(${A.skillIcon(k2)})"></i><span class="cdv"></span><em>${k2.name}</em></button>` : `<button class="hb sk empty" data-sk="${i}" aria-label="빈 스킬 칸"><span class="cdv">+</span><em>빈 칸</em></button>`; }).join('');
  }
  A.on('skbar', buildSkBar);
  A.on('stats', () => { refreshTop(); A.emit('hud'); });
  /* ---------- 능력치·스킬 칸 창 ---------- */
  let statPick = null;
  A.openStats = function (pickId) {
    if (pickId !== undefined) statPick = pickId;
    const S = A.S, st = A.stat(), P = S.st;
    const val = { str: `공격력 ${fmt(st.atk)}`, agi: `공격 속도 ${st.spd} · 회피 ${(st.sk.dodge || 0).toFixed(1)}%`, int: `마법 위력 ×${st.skp.toFixed(2)}`, vit: `방어력 ${fmt(st.def)}`, con: `최대 체력 ${fmt(st.hp)}`, luk: `치명타 ${(5 + st.sk.crit).toFixed(1)}% · 골드 +${st.sk.gold.toFixed(1)}%` };
    const learned = S.sklearn.map(id => A.World.SK[id]).filter(Boolean);
    A.modal(`<div class="ttl">능력치 <span class="muted">Lv.${S.lv}</span></div>
      <div class="win sp-box">남은 포인트 <b id="spN" style="font-size:22px;color:${S.sp ? '#ffd23f' : '#c8b890'}">${S.sp || 0}</b> <span class="muted">(레벨 업마다 +${A.SP_PER_LV})</span></div>
      ${A.STATS.map(([k, n, d]) => `<div class="lrow statrow"><div class="info"><div><b>${n}</b> <b style="color:#ffd23f">${P[k] || 0}</b> <span class="muted">· ${val[k]}</span></div><div class="muted">${d}</div></div><button class="btn" data-st="${k}" data-n="1" ${S.sp ? '' : 'disabled'}>+1</button><button class="btn" data-st="${k}" data-n="5" ${S.sp >= 5 ? '' : 'disabled'}>+5</button></div>`).join('')}
      <div class="row" style="justify-content:space-between;margin:6px 0 12px"><span class="muted">전투력 ${fmt(st.power)}</span><button class="btn" id="stReset">초기화 (${fmt(A.resetCost())}G)</button></div>
      <div class="ttl">스킬 칸 <span class="muted">${statPick ? '— 넣을 칸을 고르세요' : '— 스킬을 누르고 칸을 골라요'}</span></div>
      <div class="row" id="skSlots" style="gap:8px;justify-content:center;margin-bottom:8px">${S.skbar.map((id, i) => { const k2 = A.World.SK[id]; return `<button class="hb sk ${statPick ? 'pick' : ''}" data-slot="${i}">${k2 ? `<i style="background-image:url(${A.skillIcon(k2)})"></i><em>${k2.name}</em>` : `<span class="cdv">${i + 1}</span><em>빈 칸</em>`}</button>`; }).join('')}</div>
      <div class="chips" id="skList">${learned.map(k2 => `<button class="chip ${statPick === k2.id ? 'on' : ''}" data-pk="${k2.id}">${k2.name}</button>`).join('')}</div>
      <p class="muted">새 스킬은 시작의 마을 「스킬 스승」에게 지식과 골드로 배워요.</p>
      <button class="btn" id="stClose" style="width:100%;margin-top:6px">닫기</button>`, () => { statPick = null; });
    const box = $('#mbox');
    box.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { if (A.addStat(b.dataset.st, +b.dataset.n)) { A.audio('tap'); A.openStats(); } });
    box.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { statPick = statPick === b.dataset.pk ? null : b.dataset.pk; A.audio('tap'); A.openStats(); });
    box.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { const i = +b.dataset.slot; if (statPick) { A.setSkillSlot(i, statPick); statPick = null; A.audio('ding'); } else if (S.skbar[i]) { S.skbar[i] = null; A.save(); A.emit('skbar'); } A.openStats(); });
    $('#stReset').onclick = () => { if (!Object.values(P).some(v => v)) return A.toast('나눠 준 포인트가 없어요'); if (!A.resetStats()) return A.toast('골드가 모자라요'); A.toast('능력치를 초기화했어요'); A.openStats(); };
    $('#stClose').onclick = () => A.closeModal();
  };
  A.on('hud', () => {
    if (cur !== 'explore') return; const S = A.S;
    $('#hPot1 b').textContent = S.cons.pot1 || 0; $('#hPot2 b').textContent = S.cons.pot2 || 0; $('#hPot3 b').textContent = S.cons.elixir || 0; $('#hPot3').style.display = S.cons.elixir ? '' : 'none'; $('#hAuto').classList.toggle('on', !!S.autoPot);
    document.querySelectorAll('#hSk [data-sk]').forEach(b => { const k2 = A.World.SK[S.skbar[+b.dataset.sk]]; if (!k2) return; const cd = A.World.cd[k2.id] || 0; b.style.setProperty('--p', (cd / k2.cd * 100) + '%'); b.querySelector('.cdv').textContent = cd > 0 ? Math.ceil(cd) : ''; });
    const sb = $('#hStat'); sb.classList.toggle('on', !!S.sp); sb.querySelector('b').textContent = S.sp ? S.sp : '';
    const t = A.World.task, bb = $('#bossBar'), fb = t && t.type === 'fight' && t.mon.boss ? t.mon : null; bb.hidden = !fb; if (fb) { $('#bossName').textContent = (fb.dgBoss ? '던전 보스 ' : '필드 보스 ') + fb.name + ' Lv' + fb.lv; $('#bossHp').style.width = Math.max(0, t.mf.hp / t.mf.maxHp * 100) + '%'; }
    const st = A.stat(), hp = S.hp == null ? st.hp : S.hp; $('#hpBar').style.width = (hp / st.hp * 100) + '%'; $('#hpTxt').textContent = fmt(hp) + '/' + fmt(st.hp);
  });
  A.on('autopot', () => A.toast('자동 물약을 마셨어요'));
  // 오른쪽(가로)/아래(세로) 정보: 버프, 진행 중 퀘스트, 필드 보스
  let sideKey = '';
  function renderSide() {
    const S = A.S, W = A.World, bl = A.buffList(), v = W.vill || A.VILLAGES[S.home || 0];
    const vq = A.VILLAGES.map(x => ({ x, q: (S.visited || []).includes(x.id) ? A.vqCur(x.id) : null })).filter(o => o.q);
    const boss = W.mons.find(m => m.boss && m.alive), d = A.daily(), dn = d.q.filter(q => q.done).length;
    const html = (bl.length ? bl.map(b => `<span class="bchip">${esc(b.f.name)} ${Math.ceil(b.left / 60000)}분</span>`).join('') : '') + '|' +
      `<div class="qt"><b>📜 마을 퀘스트</b>${vq.length ? vq.slice(0, 2).map(({ x, q }) => { const st = A.vqState(x.id), p = q.t === 'deliver' ? Math.min(q.n, S.mats[q.mat] || 0) : st.p; return `<div class="${p >= q.n ? 'ok' : ''}">${esc(x.name)} · ${esc(q.text)} <b>${p}/${q.n}</b></div>`; }).join('') : '<div class="muted">모든 마을 퀘스트 완료!</div>'}</div>` +
      (W.dg ? `<div class="qt"><b>🏰 ${esc(A.DMAP[W.dg.id].name)} ${W.dg.floor}층</b><div class="${boss || W.portal ? 'warn' : ''}">${W.portal ? (W.portal.kind === 'exit' ? '출구가 열렸어요!' : '계단이 열렸어요! 빛나는 곳으로') : boss ? `보스 「${esc(boss.name)}」 등장!` : `처치 ${W.dg.kills}/${W.dg.need} · 몬스터 Lv ${W.dgLv()}`}</div></div>` :
      `<div class="qt"><b>⚔ 필드 보스</b><div class="${boss ? 'warn' : ''}">${boss ? `「${esc(boss.name)}」 등장! 작은 지도의 깜빡이는 점` : `${Math.max(0, Math.ceil(W.bossT))}초 뒤 등장${W.night() ? ' · 밤 축제 2배' : ''}`}</div></div>`) +
      `<div class="qt"><b>☀ 오늘의 퀘스트</b><div>${dn}/${d.q.length} 완료 · 모험가 길드</div></div>`;
    if (html === sideKey) return; sideKey = html; const [b1, b2] = html.split('|');
    $('#buffs').innerHTML = b1; $('#qtrack').innerHTML = b2;
  }
  A.on('buffs', () => { sideKey = ''; if (cur === 'explore') renderSide(); });
  const feed = [];
  A.on('gain', (m, n) => { feed.unshift([m, n]); feed.length = Math.min(feed.length, 5); if (cur === 'explore') renderFeed(); });
  function renderFeed() { if (feed.length) $('#feed').innerHTML = feed.map(([m, n]) => `<div><img class="px" src="${PX.matURL(m)}" alt="">${esc(m.name)} <b style="color:${m.rare ? '#b88a00' : 'var(--grn)'}">+${n}</b>${m.rare ? ' <span class="muted">희귀</span>' : ''}</div>`).join(''); }

  /* ---------- 연금술실 ---------- */
  let pot = [], aFilter = 'all', busy = false;
  const caulURL = col => PX.cauldronURL(col);
  const have = id => (A.S.mats[id] || 0) - pot.filter(x => x === id).length;
  let alchMode = 'brew', fz = [], fzSlot = 'weapon';
  const amTabs = () => `<div class="chips" id="amode" style="margin-bottom:8px"><button class="chip ${alchMode === 'brew' ? 'on' : ''}" data-m="brew">재료 연성</button><button class="chip ${alchMode === 'fuse' ? 'on' : ''}" data-m="fuse">장비 합성</button></div>`;
  function bindAm() { $('#amode').onclick = e => { const b = e.target.closest('[data-m]'); if (b && !busy) { alchMode = b.dataset.m; renderAlch(); } }; }
  function renderFuse() {
    const S = A.S; fz = fz.filter(u => A.findItem(u));
    if (fz.length) fzSlot = A.ITEM[A.findItem(fz[0]).id].slot;
    const eqd = new Set(Object.values(S.equip));
    const ws = S.items.filter(i => A.ITEM[i.id].slot === fzSlot && !fz.includes(i.u)).sort((a, b) => A.ITEM[b.id].grade - A.ITEM[a.id].grade || b.p - a.p);
    const a = fz[0] && A.findItem(fz[0]), b = fz[1] && A.findItem(fz[1]);
    const ch = a && b ? A.fuseChance(a, b) : 0, cost = a && b ? A.fuseCost(a, b) : 0, gHi = a && b ? Math.max(A.ITEM[a.id].grade, A.ITEM[b.id].grade) : -1;
    const slot = (it, i) => it ? `<button class="fslot full" data-x="${i}">${A.icon(it)}<div class="fsn">${A.iname(it)}</div>${eqd.has(it.u) ? '<span class="fseq">장착 중</span>' : ''}</button>` : `<div class="fslot"><span class="muted">장비 ${i + 1}</span></div>`;
    $('#scr-alch').innerHTML = amTabs() + `<div class="win"><div class="ttl">장비 합성 <span>같은 부위 두 개 → 새 장비 하나 · 최고 SS급까지</span></div>
      <div class="fuse ${busy ? 'boil' : ''}">${slot(a, 0)}<div class="fplus">+</div>${slot(b, 1)}<div class="fplus">→</div><div class="fslot res">${a && b ? `<div style="text-align:center">${A.gtag(gHi)}${ch ? `<div class="muted" style="font-size:12px">${(ch * 100).toFixed(0)}% 확률로<br>${A.gtag(gHi + 1)}</div>` : `<div class="muted" style="font-size:11px">${gHi >= A.FUSE_MAX ? '합성으로는<br>더 못 올라요' : ''}</div>`}</div>` : '<span class="muted">?</span>'}</div></div>
      ${a && b ? `<p class="muted" style="margin:6px 0">높은 등급 ${A.GRADES[gHi]}급 이상 확정 · 같은 등급끼리 합치면 한 단계 오를 확률이 커요 · 능력치는 두 장비 힘을 합쳐요 · 강화 수치와 스킬도 이어받아요</p>` : `<p class="muted" style="margin:6px 0">부위를 고르고 장비 두 개를 골라요. 같은 등급끼리 합치면 오를 확률이 커요!<br>오를 확률: ${A.FUSE_UP.slice(0, A.FUSE_MAX).map((v, g) => A.GRADES[g] + '→' + A.GRADES[g + 1] + ' ' + Math.round(v * 100) + '%').join(' · ')}</p>`}
      <button class="btn gold big" id="doFuse" style="width:100%" ${a && b && !busy ? '' : 'disabled'}>합성하기 ${cost ? '· ' + fmt(cost) + 'G' : ''}</button></div>
      <div class="win"><div class="ttl">내 장비 <span>${ws.length}개</span></div><div class="chips" id="fzslot">${A.EQUIP_SLOTS.map(([k, n]) => `<button class="chip ${k === fzSlot ? 'on' : ''}" data-sl="${k}">${n} ${S.items.filter(i => A.ITEM[i.id].slot === k).length}</button>`).join('')}</div><div class="igrid" id="fzinv" style="margin-top:6px">${ws.length ? ws.map(i => `<button class="icell" data-u="${i.u}">${A.icon(i)}<span class="lbl">${esc(A.ITEM[i.id].name)}${i.up ? ' +' + i.up : ''}</span>${eqd.has(i.u) ? '<span class="cnt">E</span>' : ''}</button>`).join('') : '<p class="muted">이 부위 장비가 없어요. 재료 연성으로 만들어요.</p>'}</div></div>`;
    $('#fzslot').onclick = e => { const b = e.target.closest('[data-sl]'); if (!b || busy) return; fzSlot = b.dataset.sl; fz = []; renderFuse(); };
    bindAm();
    $('#fzinv').onclick = e => { const btn = e.target.closest('[data-u]'); if (!btn || busy) return; if (fz.length >= 2) fz.shift(); fz.push(+btn.dataset.u); A.audio('tap'); renderFuse(); };
    document.querySelectorAll('[data-x]').forEach(x => x.onclick = () => { if (busy) return; fz.splice(+x.dataset.x, 1); renderFuse(); });
    $('#doFuse').onclick = () => {
      if (!(a && b) || busy) return; if (S.gold < cost) return A.toast('골드가 부족해요');
      busy = true; renderFuse(); A.audio('craft');
      setTimeout(() => { const r = A.fuse(fz[0], fz[1]); busy = false; fz = []; if (r.err) { renderFuse(); return A.toast(r.err); } refreshTop(); renderFuse();
        const it = A.ITEM[r.inst.id], g = it.grade; A.audio(r.up ? 'great' : 'win'); A.burst(r.up ? Math.max(g, 6) : g);
        A.modal(`<div class="result"><div class="ttl" style="justify-content:center">${r.up ? '등급 상승!! ' + A.GRADES[g - 1] + ' → ' + A.GRADES[g] : '합성 성공'}</div>${r.isNew ? '<div class="ribbon">새로운 발견! 도감 등록</div>' : ''}<div class="big">${A.icon(r.inst)}</div><div>${A.gtag(g)} <span class="muted">${A.GNAME[g]} · ${A.CAT[it.cat].name}</span></div><div style="font-size:17px;margin:6px 0">${A.iname(r.inst)}</div>${statLines(r.inst)}<p class="muted">-${fmt(r.cost)}G · +${fmt(r.exp)} EXP</p><button class="btn gold" data-close style="width:100%">확인</button></div>`);
      }, 1400);
    };
  }
  function renderAlch() {
    const S = A.S;
    if (alchMode === 'fuse') return renderFuse();
    const ids = Object.keys(S.mats).filter(id => S.mats[id] > 0 && A.MAT[id]).sort((a, b) => (A.MAT[a].map - A.MAT[b].map) || a.localeCompare(b));
    const tags = ['all', ...new Set(ids.map(id => A.MAT[id].tag))], shown = ids.filter(id => aFilter === 'all' || A.MAT[id].tag === aFilter);
    const col = pot.length ? brewColor() : '#7cf2c4';
    $('#scr-alch').innerHTML = amTabs() + `<div class="win"><div class="ttl">개인 연금술실 <button class="btn" id="rbook" style="min-height:26px;font-size:11px">연성 기록 ${Object.keys(S.recipes).length}</button></div>
      <div class="cauld ${busy ? 'boil' : ''}" style="--brew:${col}"><img class="px" src="${caulURL(col)}" alt=""></div>
      <div class="row between" style="margin:4px 0"><span class="muted">재료 <b style="color:var(--ink)">${pot.length}</b>/15 · 최소 2개</span><button class="btn" id="odds" style="min-height:26px;font-size:11px">등급 확률</button></div>
      <div class="slots" id="slots">${Array.from({ length: 15 }, (_, i) => pot[i] ? `<button class="slot full" data-i="${i}" aria-label="${esc(A.MAT[pot[i]].name)} 빼기"><img class="px" src="${PX.matURL(A.MAT[pot[i]])}" alt=""></button>` : `<div class="slot"></div>`).join('')}</div>
      ${oddsBox()}
      <div class="row" style="margin-top:8px"><button class="btn" id="clearPot">비우기</button><button class="btn" id="randPot">아무거나</button><button class="btn grn big" id="brew" style="flex:1" ${pot.length < 2 || busy ? 'disabled' : ''}>연성하기</button></div>
      <p class="muted" style="margin:6px 0 0">좋은 재료(깊은 맵·희귀·보스)를 많이 넣을수록 높은 등급 확률이 올라요. 재료 성질(금속·가죽·보석…)은 나올 종류를 정해요.</p></div>
      <div class="win"><div class="ttl">내 재료</div><div class="chips" id="atags">${tags.map(t => `<button class="chip ${t === aFilter ? 'on' : ''}" data-t="${t}">${t === 'all' ? '전체' : A.TAGN[t]}</button>`).join('')}</div>
      <div class="igrid" id="minv" style="margin-top:6px">${shown.length ? shown.map(id => { const m = A.MAT[id], h = have(id); return `<button class="icell" data-id="${id}" ${h <= 0 ? 'style="opacity:.35"' : ''}>${A.matIcon(m)}<span class="cnt">${h}</span><span class="lbl">${esc(m.name)}</span></button>`; }).join('') : '<p class="muted">재료가 없어요. 탐험에서 모으거나 상점에서 사요.</p>'}</div></div>`;
    bindAm();
    $('#slots').onclick = e => { const b = e.target.closest('[data-i]'); if (b && !busy) { pot.splice(+b.dataset.i, 1); renderAlch(); } };
    $('#minv').onclick = e => { const b = e.target.closest('[data-id]'); if (!b || busy) return; const id = b.dataset.id; if (pot.length >= 15) return A.toast('최대 15개까지 넣을 수 있어요'); if (have(id) <= 0) return A.toast('재료가 부족해요'); pot.push(id); A.audio('tap'); renderAlch(); };
    $('#atags').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { aFilter = b.dataset.t; renderAlch(); } };
    $('#clearPot').onclick = () => { if (!busy) { pot = []; renderAlch(); } };
    $('#randPot').onclick = () => { if (busy) return; pot = []; const pool = []; ids.forEach(id => { if (A.MAT[id].boss) return; for (let i = 0; i < Math.min(S.mats[id], 4); i++) pool.push(id); }); const n = Math.min(pool.length, 2 + Math.floor(rand() * 5)); for (let i = 0; i < n; i++) pot.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]); renderAlch(); };
    $('#brew').onclick = doBrew; $('#rbook').onclick = recipeBook;
    $('#odds').onclick = () => A.modal(`<div class="ttl">등급 확률 정리</div>${A.GCHANCE.map((v, g) => `<div class="row between"><span>${A.gtag(g)} ${A.GNAME[g]}</span><b>기본 ${v}%</b></div>`).join('')}<p class="muted">재료 품질: 보통 재료 1점(깊은 맵일수록 +), 희귀 재료 4점+, 보스 재료 14점. 점수가 높을수록 B급 이상 확률이 몇 배로 올라요. 운 능력치와 「연금술사의 운」도 B급 이상을 올려요. 실패 5%.</p><button class="btn" data-close style="width:100%">닫기</button>`);
  }
  function oddsBox() {
    const o = A.brewOdds(pot, A.stat().sk.alch), q = A.brewQuality(pot), kinds = {};
    pot.forEach(id => { const t = A.MAT[id].tag; kinds[t] = (kinds[t] || 0) + 1; });
    const fmtP = v => v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2);
    return `<div class="odds"><div class="row between"><b>등급 확률</b><span class="muted">재료 품질 <b style="color:${q > .8 ? '#ffd23f' : q > .3 ? '#9be7ff' : 'var(--ink)'}">${'★'.repeat(Math.min(5, Math.ceil(q * 3.2)))}${'☆'.repeat(5 - Math.min(5, Math.ceil(q * 3.2)))}</b></span></div>
      <div class="ogrid">${o.map((v, g) => `<div class="oc g${g}"><span>${A.GRADES[g]}</span><b>${fmtP(v)}%</b><i style="width:${Math.min(100, Math.sqrt(v / 34) * 100)}%"></i></div>`).join('')}<div class="oc fail"><span>실패</span><b>${A.FAIL}%</b></div></div></div>`;
  }
  function brewColor() { const c = {}; pot.forEach(id => { const m = A.MAT[id]; c[m.color] = (c[m.color] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; }
  function doBrew() {
    if (pot.length < 2 || busy) return;
    for (const id of new Set(pot)) if ((A.S.mats[id] || 0) < pot.filter(x => x === id).length) return A.toast('재료가 부족해요');
    busy = true; renderAlch(); A.audio('craft');
    setTimeout(() => {
      const list = pot.slice(); pot = []; const r = A.craft(list); busy = false; renderAlch(); refreshTop();
      if (r.fail) { A.audio('fail'); A.modal(`<div class="result"><div class="ttl">펑! 연성 실패</div><div style="width:70px;margin:0 auto">${A.matIcon(A.MAT.x0)}</div><p>재료가 「연금 찌꺼기」가 되었어요. +${r.exp} EXP</p><button class="btn gold" data-close style="width:100%">다시 도전</button></div>`); return; }
      showResult(r);
    }, 1300);
  }
  function showResult(r) {
    const it = A.ITEM[r.inst.id], g = it.grade; A.audio(g >= 6 ? 'great' : 'win'); A.burst(g);
    A.modal(`<div class="result"><div class="ttl" style="justify-content:center">${g === 8 ? '★ 절대 등급 SSS ★' : g >= 6 ? '대박!' : '연성 성공'}</div>
      ${r.isNew ? '<div class="ribbon">새로운 발견! 도감 등록</div>' : ''}
      <div class="big">${A.icon(r.inst)}</div><div>${A.gtag(g)} <span class="muted">${A.GNAME[g]} · ${A.CAT[it.cat].name}</span></div>
      <div style="font-size:17px;margin:6px 0">${A.iname(r.inst)}</div>${statLines(r.inst)}<p class="muted">+${fmt(r.exp)} EXP · 도감 No.${it.no}</p>
      <div class="row"><button class="btn" data-close style="flex:1">확인</button>${A.isEquipped(r.inst.u) ? '<span class="btn gold" style="flex:1;display:grid;place-items:center">더 세서 자동 장착!</span>' : '<button class="btn gold" id="eqNow" style="flex:1">바로 장착</button>'}</div></div>`);
    const eqb = $('#eqNow'); if (eqb) eqb.onclick = () => { equip(r.inst.u); A.closeModal(); };
  }
  function statLines(inst) {
    const it = A.ITEM[inst.id], s = A.itemStats(inst), parts = [];
    if (s.atk) parts.push(`공격 <b>${fmt(s.atk)}</b>`); if (s.def) parts.push(`방어 <b>${fmt(s.def)}</b>`); if (s.hp) parts.push(`체력 <b>${fmt(s.hp)}</b>`); if (s.spd) parts.push(`속도 <b>${s.spd}</b>`);
    return `<div class="row" style="justify-content:center;gap:10px">${parts.join('')}</div><div class="muted">${inst.el ? A.ELN[inst.el] + ' 속성 · ' : ''}강화 +${inst.up || 0}/${A.MAXUP}${inst.boss ? ' · 보스의 기운 ×' + inst.boss : ''}${inst.by && inst.by !== A.S.name ? ' · 제작 ' + esc(inst.by) : ''}</div>${(inst.s || []).length ? `<div style="margin-top:4px;font-size:12px;text-align:left">${inst.s.map(s => `<div style="color:#7a3ad5">◆ ${esc(A.skillText(s))}</div>`).join('')}</div>` : ''}<div class="muted">스킬 칸 ${(inst.s || []).length}/${A.SKILL_SLOTS[it.grade]}</div>`;
  }
  A.statLines = statLines;
  function recipeBook() {
    const R = Object.entries(A.S.recipes).sort((a, b) => (b[1].best ? A.ITEM[b[1].best].grade : -1) - (a[1].best ? A.ITEM[a[1].best].grade : -1));
    A.modal(`<div class="ttl">연성 기록 <button class="btn" data-close style="min-height:26px">닫기</button></div><p class="muted">같은 조합도 결과는 매번 운이에요. 지금까지 넣어 본 조합과 가장 좋은 결과예요.</p>
      ${R.length ? R.slice(0, 60).map(([k, v], i) => { const ids = []; k.split('|').forEach(p => { const [id, n] = p.split('*'); for (let j = 0; j < +n; j++) ids.push(id); }); const ok = [...new Set(ids)].every(id => (A.S.mats[id] || 0) >= ids.filter(x => x === id).length);
        return `<div class="lrow">${v.best ? A.icon(v.best) : A.matIcon(A.MAT.x0)}<div class="info"><div>${v.best ? `<span class="gn g${A.ITEM[v.best].grade}">최고 ${A.GRADES[A.ITEM[v.best].grade]} ${esc(A.ITEM[v.best].name)}</span>` : '실패만 했어요'}</div><div class="muted">${k.split('|').map(p => { const [id, n] = p.split('*'); return esc(A.MAT[id].name) + '×' + n; }).join(', ')} · ${v.n}번</div></div><button class="btn" data-r="${i}" ${ok ? '' : 'disabled'}>넣기</button></div>`; }).join('') : '<p>아직 기록이 없어요.</p>'}`);
    document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const k = R[+b.dataset.r][0]; pot = []; k.split('|').forEach(p => { const [id, n] = p.split('*'); for (let j = 0; j < +n; j++) pot.push(id); }); A.closeModal(); renderAlch(); });
  }

  /* ---------- 가방 ---------- */
  let bagTab = 'gear';
  function equip(u) { const inst = A.findItem(u); if (!inst) return; const it = A.ITEM[inst.id]; A.S.equip[it.slot] = u; A.invalidate(); A.S.hp = Math.min(A.stat().hp, A.S.hp == null ? A.stat().hp : A.S.hp); A.save(); A.emit('equipchange'); A.toast(it.name + ' 장착!'); if (cur === 'bag') renderBag(); }
  A.equip = equip;
  /* ---------- 가방: 장비 / 동료(펫) / 스킨 ---------- */
  const tap = () => A.audio('tap');
  let bagMode = 'eq';
  const bagTabs = () => `<div class="chips wide" id="bagTabs">${[['eq', '장비·재료'], ['pet', '동료 ' + ((A.S.pets || []).length)], ['skin', '스킨 ' + ((A.S.skins || []).length)]].map(([k, n]) => `<button class="chip ${bagMode === k ? 'on' : ''}" data-bm="${k}">${n}</button>`).join('')}</div>`;
  function renderBag() {
    if (bagMode === 'pet') renderPets(); else if (bagMode === 'skin') renderSkins(); else renderBagEq();
    $('#scr-bag').insertAdjacentHTML('afterbegin', bagTabs());
    $('#bagTabs').onclick = e => { const b = e.target.closest('[data-bm]'); if (!b) return; bagMode = b.dataset.bm; tap(); renderBag(); };
  }
  A.openBag = m => { bagMode = m || 'eq'; A.show('bag'); };
  const monImg = (t, sz = 64) => `<img class="px" src="${A.SPR.monURL(t[0], t[1], t[2], sz) || ''}" width="${sz}" height="${sz}" alt="">`;
  function renderPets() {
    const S = A.S, P = S.pets || [], act = A.activePet();
    const eggs = Object.entries(A.EGGS).map(([k, e]) => `<div class="lrow"><div class="info"><b>${e.name}</b> ×${S.cons[k] || 0}<div class="muted">${e.w.map((w, i) => w ? A.PET_STAR[i] + ' ' + w + '%' : '').filter(Boolean).join(' · ')}</div></div><button class="btn ${S.cons[k] > 0 ? 'gold' : ''}" data-hatch="${k}" ${S.cons[k] > 0 ? '' : 'disabled'}>부화</button></div>`).join('');
    $('#scr-bag').innerHTML = `<div class="win"><div class="ttl">함께 싸우는 동료 <span>${act ? esc(act.name) : '없음'}</span></div>
      ${act ? (() => { const st = A.petStat(act); return `<div class="petbig">${monImg(A.petType(act), 96)}<div><b>${esc(act.name)}</b> <span class="pstar">${A.PET_STAR[act.star]}</span><div>Lv.${act.lv} · 경험치 ${fmt(act.exp)}/${fmt(A.petNeed(act.lv))}</div><div class="muted">공격 ${fmt(st.atk)} · 방어 ${fmt(st.def)} · 체력 ${fmt(st.hp)}</div><div class="muted">기술: ${A.PET_SKILLS.filter(k => k.st <= act.star).map(k => k.name).join(', ')}</div></div></div>`; })() : '<p class="muted">동료가 없어요. 알을 부화하거나, 싸워 이긴 몬스터가 가끔 동료가 되고 싶어 해요!</p>'}</div>
      <div class="win"><div class="ttl">알 부화 <span>알은 상점·필드·던전에서</span></div>${eggs}</div>
      <div class="win"><div class="ttl">내 동료 <span>${P.length}마리</span></div><div class="petgrid">${P.slice().sort((a, b) => b.star - a.star || b.lv - a.lv).map(p => `<button class="petc ${p.u === S.pet ? 'on' : ''}" data-pu="${p.u}">${monImg(A.petType(p), 56)}<b>${esc(p.name)}</b><span class="pstar">${A.PET_STAR[p.star]}</span><i>Lv.${p.lv}</i></button>`).join('') || '<p class="muted">아직 없어요</p>'}</div>
      ${P.length ? '<p class="muted">누르면 데리고 다닐 동료로 정해요 (길게 생각 말고 별이 많은 동료가 세요). 맵에서 나를 따라다니고 전투에서 같이 싸워요.</p>' : ''}${P.length > 1 ? '<button class="btn" id="petRel" style="width:100%">데리고 있는 동료 말고 가장 약한 동료 보내 주기 (경험치 나눠 주기)</button>' : ''}</div>`;
    $('#scr-bag').querySelectorAll('[data-hatch]').forEach(b => b.onclick = () => { const p = A.hatch(b.dataset.hatch); if (!p) return; A.audio('great'); A.burst(p.star + 2); A.modal(`<div class="result"><div class="ttl" style="justify-content:center">알이 깨어났어요!</div>${monImg(A.petType(p), 112)}<p><b>${esc(p.name)}</b> <span class="pstar">${A.PET_STAR[p.star]}</span></p><button class="btn gold" data-close style="width:100%">반가워!</button></div>`); renderBag(); });
    $('#scr-bag').querySelectorAll('[data-pu]').forEach(b => b.onclick = () => { S.pet = +b.dataset.pu; A.save(); tap(); A.toast(A.activePet().name + '와(과) 함께해요!'); renderBag(); });
    const rel = $('#petRel'); if (rel) rel.onclick = () => { const w = P.filter(p => p.u !== S.pet).sort((a, b) => a.star - b.star || a.lv - b.lv)[0]; if (!w || !act) return; S.pets = P.filter(p => p !== w); A.petGainExp(act, A.petNeed(w.lv) * w.star * .5); A.save(); A.toast(w.name + '을(를) 보내 주고 경험치를 나눠 받았어요'); renderBag(); };
  }
  function renderSkins() {
    const S = A.S; S.skins = S.skins || [];
    $('#scr-bag').innerHTML = `<div class="win"><div class="ttl">스킨 <span>모양만 바뀌고 능력치는 그대로</span></div><div class="petgrid">${[{ id: '', name: '스킨 없음 (장비 모양)', desc: '' }, ...A.SKINS.filter(k => S.skins.includes(k.id))].map(k => { const lk = k.id ? (() => { const o = S.skin; S.skin = k.id; const l = A.myLook(); S.skin = o; return l; })() : (() => { const o = S.skin; S.skin = ''; const l = A.myLook(); S.skin = o; return l; })(); return `<button class="petc ${(S.skin || '') === k.id ? 'on' : ''}" data-sk="${k.id}">${A.charImg(lk, 64)}<b>${esc(k.name)}</b><i>${esc(k.desc || '')}</i></button>`; }).join('')}</div>
      <p class="muted">새 스킨은 시작의 마을 「의상실」에서 사요. 「천사의 빛」은 망령의 지하묘지 첫 정복, 「마왕의 그림자」는 혼돈의 탑 30층 보상!</p></div>`;
    $('#scr-bag').querySelectorAll('[data-sk]').forEach(b => b.onclick = () => { S.skin = b.dataset.sk; A.save(); tap(); A.emit('look'); refreshTop(); renderBag(); });
  }
  function renderBagEq() {
    const S = A.S, eq = A.equipped(), st = A.stat(), eqU = new Set(Object.values(S.equip));
    const items = S.items.slice().sort((a, b) => A.ITEM[b.id].grade - A.ITEM[a.id].grade || A.itemScore(b) - A.itemScore(a));
    const mats = Object.keys(S.mats).filter(id => S.mats[id] > 0 && A.MAT[id]).sort((a, b) => A.MAT[a].map - A.MAT[b].map);
    $('#scr-bag').innerHTML = `<div class="win"><div class="ttl">${esc(S.name)} · Lv.${S.lv}<span>전투력 ${fmt(st.power)}</span></div>
      <div class="row" style="margin-bottom:6px"><button class="btn" id="pickTitle" style="flex:1">칭호: <span style="color:${A.titleColor(A.titleGrade())}" class="tshadow tpill">${esc(A.titleOf())}</span></button><button class="btn" id="pickFace">외모·표정</button></div>
      <div class="hero"><div class="heroimg ${A.myLook().maxg >= 6 ? 'sp g' + A.myLook().maxg : ''}">${A.charImg(A.myLook(), 80)}</div><div class="eqgrid">${A.EQUIP_SLOTS.map(([s, n]) => `<button class="eqs" data-slot="${s}">${eq[s] ? A.icon(eq[s]) : n}</button>`).join('')}</div></div>
      <div class="stats"><span>공격력 <b>${fmt(st.atk)}</b></span><span>방어력 <b>${fmt(st.def)}</b></span><span>체력 <b>${fmt(st.hp)}</b></span><span>공격 속도 <b>${st.spd}</b></span><span>결투 점수 <b>${S.rating}</b></span><span>전적 <b>${S.pvpWin}승 ${S.pvpLose}패</b></span></div>
      ${Object.entries(st.sk).filter(([, v]) => v).length ? `<div class="muted" style="margin-top:4px">스킬: ${Object.entries(st.sk).filter(([, v]) => v).map(([k, v]) => A.SKILL[k].name + ' ' + (+v.toFixed(2))).join(' · ')}</div>` : ''}</div>
      <div class="chips" id="btabs">${[['gear', `장비 ${items.length}`], ['mat', `재료 ${mats.length}종`], ['cons', '소모품']].map(([k, n]) => `<button class="chip ${k === bagTab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div>
      <div class="win" style="margin-top:6px">${bagTab === 'gear' && items.length ? `<div class="row" style="margin-bottom:6px"><button class="btn gold" id="autoEq" style="flex:1">최강 장비 자동 착용</button><button class="btn" id="autoTg" style="flex:none">새 장비 자동: ${S.autoEq === false ? '끔' : '켬'}</button></div><button class="btn" id="bulkSell" style="width:100%;margin-bottom:6px">F·E급 한번에 팔기</button>` : ''}${bagTab === 'gear' ? (items.length ? `<div class="igrid" id="blist">${items.map(i => `<button class="icell ${eqU.has(i.u) ? 'eq' : ''}" data-u="${i.u}">${A.icon(i)}${i.up ? `<span class="up">+${i.up}</span>` : ''}<span class="lbl gn g${A.ITEM[i.id].grade}">${esc(A.ITEM[i.id].name)}</span></button>`).join('')}</div>` : '<p class="muted">장비가 없어요. 연금술실에서 만들어요!</p>')
        : bagTab === 'mat' ? `<div class="igrid" id="bmats">${mats.map(id => `<button class="icell" data-m="${id}">${A.matIcon(A.MAT[id])}<span class="cnt">${S.mats[id]}</span><span class="lbl">${esc(A.MAT[id].name)}</span></button>`).join('') || '<p class="muted">재료가 없어요.</p>'}</div>`
        : [['pot1', '작은 물약', '체력 35% 회복'], ['pot2', '큰 물약', '체력 80% 회복'], ['rune', '마법부여석', '마법부여의 탑에서 스킬을 새길 때 써요']].map(([k, n, d]) => `<div class="lrow"><div class="info"><div><b>${n}</b> ×${S.cons[k] || 0}</div><div class="muted">${d}</div></div></div>`).join('')}</div>`;
    $('#btabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { bagTab = b.dataset.t; renderBag(); } };
    $('#pickTitle').onclick = () => { const T = A.titles(); A.modal(`<div class="ttl">칭호 고르기<button class="btn" data-close style="min-height:28px">닫기</button></div><p class="muted" style="margin:0 0 6px">아이디 위에 보여요. 등급 칭호는 그 등급 이상을 연성하면 열려요.</p>${T.map(t => `<button class="lrow tpick" data-id="${t.id}" ${t.ok ? '' : 'disabled'} style="width:100%;background:none;text-align:left"><div class="info"><div style="color:${t.ok ? A.titleColor(t.g) : '#999'};font-size:15px" class="tshadow tpill">${esc(t.name)}${(S.title || 'auto') === t.id ? ' ✔' : ''}</div><div class="muted">${esc(t.desc)}${t.ok ? '' : ' · 잠김'}</div></div></button>`).join('')}`); document.querySelectorAll('.tpick').forEach(b => b.onclick = () => { S.title = b.dataset.id === 'auto' ? '' : b.dataset.id; A.save(); A.emit('equipchange'); A.closeModal(); renderBag(); }); };
    $('#pickFace').onclick = () => A.openFaces();
    const ae = $('#autoEq'); if (ae) ae.onclick = () => { const n = A.autoEquipAll(); A.audio(n ? 'great' : 'tap'); A.toast(n ? `더 센 장비 ${n}개로 바꿔 꼈어요!` : '이미 제일 센 장비를 끼고 있어요'); renderBag(); };
    const at = $('#autoTg'); if (at) at.onclick = () => { S.autoEq = S.autoEq === false; A.save(); A.toast(S.autoEq ? '새 장비가 더 세면 자동으로 껴요' : '자동 착용을 껐어요'); renderBag(); };
    const bs = $('#bulkSell'); if (bs) bs.onclick = () => { const list = S.items.filter(i => A.ITEM[i.id].grade <= 1 && !eqU.has(i.u) && !(i.up > 0) && !(i.s && i.s.length)); if (!list.length) return A.toast('팔 F·E급 장비가 없어요'); const g = list.reduce((a, i) => a + Math.round(A.itemValue(i) * .5), 0); A.confirmBox('F·E급 한번에 팔기', `장착하지 않은 F·E급 ${list.length}개를 ${fmt(g)}G에 팔아요. (강화·스킬 있는 건 빼고)`, '팔기', () => { const set = new Set(list.map(i => i.u)); S.items = S.items.filter(i => !set.has(i.u)); S.gold += g; A.save(); A.audio('buy'); refreshTop(); renderBag(); }); };
    document.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { const s = b.dataset.slot; if (eq[s]) itemModal(eq[s].u); else A.toast(A.EQUIP_SLOTS.find(x => x[0] === s)[1] + '을(를) 연성해서 장착해요'); });
    const bl = $('#blist'); if (bl) bl.onclick = e => { const b = e.target.closest('[data-u]'); if (b) itemModal(+b.dataset.u); };
    const bm = $('#bmats'); if (bm) bm.onclick = e => { const b = e.target.closest('[data-m]'); if (b) matModal(b.dataset.m); };
  }
  A.renderBag = renderBag;
  function matModal(id) {
    const m = A.MAT[id];
    A.modal(`<div class="ttl">${esc(m.name)}</div><div class="row" style="flex-wrap:nowrap"><div style="width:60px">${A.matIcon(m)}</div><div>${A.TAGN[m.tag]}${m.el ? ' · ' + A.ELN[m.el] : ''}${m.rare ? ' · 희귀' : ''}<br><span class="muted">${m.boss ? '레이드 보상 · 넣으면 능력치 +25%' : m.junk ? '연성 실패로 생긴 찌꺼기' : esc(A.MAPS[m.map].name) + '에서 ' + { m: '채굴', g: '채집', h: '사냥' }[m.src]} · 가진 수 ${A.S.mats[id]}</span></div></div>
      <div class="row" style="margin-top:8px"><button class="btn" data-close style="flex:1">닫기</button><button class="btn" id="mSell" style="flex:1">1개 팔기 ${fmt(Math.ceil(A.matPrice(m) * .4))}G</button></div>`);
    $('#mSell').onclick = () => { if (!(A.S.mats[id] > 0)) return; A.S.mats[id]--; if (!A.S.mats[id]) delete A.S.mats[id]; A.S.gold += Math.ceil(A.matPrice(m) * .4); A.save(); A.audio('buy'); refreshTop(); A.closeModal(); renderBag(); };
  }
  function itemModal(u) {
    const inst = A.findItem(u); if (!inst) return; const it = A.ITEM[inst.id], g = it.grade, isEq = A.S.equip[it.slot] === u, cur2 = A.equipped()[it.slot];
    const diff = cur2 && cur2.u !== u ? A.itemScore(inst) - A.itemScore(cur2) : null;
    A.modal(`<div class="result"><div class="ttl">${A.CAT[it.cat].name} · No.${it.no}<button class="btn" data-close style="min-height:26px">닫기</button></div><div class="big" style="width:96px">${A.icon(inst)}</div>
      <div>${A.gtag(g)} <span class="muted">${A.GNAME[g]}</span></div><div style="font-size:16px;margin:4px 0">${A.iname(inst)}</div>${statLines(inst)}
      ${diff != null ? `<p style="color:${diff >= 0 ? 'var(--grn)' : 'var(--red)'};margin:4px 0">지금 장비보다 ${diff >= 0 ? '좋아요 ▲' : '약해요 ▼'}</p>` : ''}
      <p class="muted" style="margin:4px 0">가치 약 ${fmt(A.itemValue(inst))}G</p>
      <div class="row" style="justify-content:center">${isEq ? '<button class="btn" id="iUn">해제</button>' : '<button class="btn gold" id="iEq">장착</button>'}<button class="btn blue" id="iUp">강화</button><button class="btn" id="iEn">마법부여</button><button class="btn red" id="iSell" ${isEq ? 'disabled' : ''}>팔기 ${fmt(Math.round(A.itemValue(inst) * .5))}G</button></div></div>`);
    const e1 = $('#iEq'); if (e1) e1.onclick = () => { equip(u); A.closeModal(); };
    const e2 = $('#iUn'); if (e2) e2.onclick = () => { delete A.S.equip[it.slot]; A.invalidate(); A.S.hp = Math.min(A.S.hp, A.stat().hp); A.save(); A.emit('equipchange'); A.closeModal(); renderBag(); };
    $('#iUp').onclick = () => { A.closeModal(); A.openTown('smith', u); };
    $('#iEn').onclick = () => { A.closeModal(); A.openTown('enchant', u); };
    $('#iSell').onclick = () => A.confirmBox('정말 팔까요?', `${esc(it.name)}을(를) ${fmt(Math.round(A.itemValue(inst) * .5))}G에 팔아요.`, '팔기', () => { A.S.items = A.S.items.filter(x => x.u !== u); A.S.gold += Math.round(A.itemValue(inst) * .5); A.save(); A.audio('buy'); refreshTop(); renderBag(); });
  }
  A.itemModal = itemModal;
  A.openFaces = function () {
    const S = A.S;
    A.modal(`<div class="ttl">내 모습<button class="btn" data-close style="min-height:28px">닫기</button></div>
      <div class="row" style="gap:6px;margin-bottom:6px;flex-wrap:wrap">${[0, 1, 2, 3, 4, 5].map(h => `<button class="fcell ${(S.hs || 0) === h ? 'on' : ''}" data-hs="${h}" style="flex:1 0 30%"><img class="px" src="${PX.faceURL({ g: S.gender, hair: S.hair, hs: h }, S.face || 'basic')}" alt=""><span>머리 ${h + 1}</span></button>`).join('')}</div>
      <div class="row" style="gap:5px;flex-wrap:wrap;margin-bottom:8px">${A.LPCR.HAIRS.map(c => `<button data-hc="${c}" aria-label="머리색" style="width:30px;height:30px;min-height:0;border-radius:50%;background:${A.LPCR.hairCol(c)};border:2px solid ${A.myLook().hair === c ? '#f2c75a' : '#000'}"></button>`).join('')}</div>
      <div class="muted" style="margin-bottom:4px">표정</div><p class="muted" style="margin:0 0 6px">상인 보리의 상점에서 새 표정을 살 수 있어요.</p><div class="fgrid">${A.FACES.filter(f => S.faces.includes(f.id)).map(f => `<button class="fcell ${S.face === f.id ? 'on' : ''}" data-f="${f.id}"><img src="${PX.faceURL({ g: S.gender, hair: S.hair, hs: S.hs || 0 }, f.id)}" alt=""><span>${f.name}</span></button>`).join('')}</div>`);
    document.querySelectorAll('[data-hs]').forEach(b => b.onclick = () => { S.hs = +b.dataset.hs; A.save(); A.emit('equipchange'); A.openFaces(); });
    document.querySelectorAll('[data-hc]').forEach(b => b.onclick = () => { S.hair = b.dataset.hc; A.save(); A.emit('equipchange'); A.openFaces(); });
    document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.face = b.dataset.f; A.save(); A.emit('equipchange'); A.closeModal(); if (cur === 'bag') renderBag(); A.toast('표정을 바꿨어요'); });
  };

  /* ---------- 도감 ---------- */
  let bookG = 0, bookC = 'all';
  function renderBook() {
    const S = A.S, total = A.ITEMS.length, found = Object.keys(S.found).length;
    const list = A.ITEMS.filter(i => i.grade === bookG && (bookC === 'all' || (bookC === 'weapon' ? i.kind === 'weapon' : i.kind === 'armor')));
    const per = A.GRADES.map((_, g) => A.ITEMS.filter(i => i.grade === g && S.found[i.id]).length);
    $('#scr-book').innerHTML = `<div class="win"><div class="ttl">무기·장비 도감<span>${found} / ${total}</span></div><div class="bar" style="height:10px"><i style="width:${found / total * 100}%"></i></div><div class="muted" style="margin-top:4px">무기 1008종 · 방어구·장신구 288종 · 가장 높은 등급 ${S.best >= 0 ? A.GRADES[S.best] : '-'}</div></div>
      <div class="chips" id="bkg">${A.GRADES.map((G, g) => `<button class="chip ${g === bookG ? 'on' : ''}" data-g="${g}">${G} ${per[g]}/144</button>`).join('')}</div>
      <div class="chips" id="bkc">${[['all', '전체'], ['weapon', '무기'], ['armor', '방어구·장신구']].map(([k, n]) => `<button class="chip ${k === bookC ? 'on' : ''}" data-c="${k}">${n}</button>`).join('')}</div>
      <div class="win" style="margin-top:6px"><div class="igrid" id="bkl">${list.map(i => S.found[i.id] ? `<button class="icell" data-id="${i.id}">${A.icon(i)}<span class="lbl">${esc(i.name)}</span></button>` : `<button class="icell" data-id="?"><div class="ic" style="opacity:.5"><b style="color:#8a6a48;font-size:20px">?</b></div><span class="lbl muted">No.${i.no}</span></button>`).join('')}</div></div>`;
    $('#bkg').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { bookG = +b.dataset.g; renderBook(); } };
    $('#bkc').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { bookC = b.dataset.c; renderBook(); } };
    $('#bkl').onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; if (b.dataset.id === '?') return A.toast('아직 아무도 모르는 장비… 연성해서 찾아봐요!'); const i = A.ITEM[b.dataset.id]; A.modal(`<div class="result"><div class="ttl">No.${i.no}</div><div class="big" style="width:90px">${A.icon(i)}</div>${A.gtag(i.grade)}<div class="gn g${i.grade}" style="font-size:16px">${esc(i.name)}</div><p class="muted">${A.CAT[i.cat].name} · 만든 횟수 ${S.found[i.id]}</p><button class="btn" data-close style="width:100%">닫기</button></div>`); };
  }

  /* ---------- 설정 ---------- */
  $('#gearBtn').onclick = () => {
    A.modal(`<div class="ttl">설정<button class="btn" data-close style="min-height:26px">닫기</button></div>
      <div class="row between"><span>효과음</span><button class="btn" id="sTog">${soundOn ? '켜짐' : '꺼짐'}</button></div>
      <div class="row between" style="margin-top:6px"><span>온라인</span><button class="btn" id="sNet">${A.Net.state === 'off' ? '접속하기' : '접속 끊기'}</button></div>
      <p style="margin:10px 0 4px">저장 코드 (다른 기기로 옮기기)</p><textarea id="sOut" readonly></textarea><div class="row" style="margin-top:4px"><button class="btn" id="sMake">코드 만들기</button><button class="btn" id="sCopy">복사</button></div>
      <textarea id="sIn" style="margin-top:8px" placeholder="SAVE로 시작하는 코드를 붙여 넣어요"></textarea><button class="btn" id="sLoad" style="margin-top:4px">불러오기</button>
      <button class="btn red" id="sWipe" style="width:100%;margin-top:12px">처음부터 다시 하기</button><p class="muted" style="font-size:11px;margin-top:10px">그림: Liberated Pixel Cup(LPC) 아티스트들, Source of Tales 팀 — CC-BY-SA 3.0 / GPL 3.0. 만든 사람 목록은 게임 폴더의 CREDITS 파일에 있어요.</p>`);
    $('#sTog').onclick = () => { soundOn = !soundOn; try { localStorage.setItem('alch-sound', soundOn ? '1' : '0'); } catch (e) { } $('#sTog').textContent = soundOn ? '켜짐' : '꺼짐'; };
    $('#sNet').onclick = () => { if (A.Net.state === 'off') A.Net.connect(); else A.Net.disconnect(); A.closeModal(); };
    $('#sMake').onclick = () => { $('#sOut').value = A.exportSave(); };
    $('#sCopy').onclick = () => { const t = $('#sOut'); if (!t.value) t.value = A.exportSave(); A.copyText(t); };
    $('#sLoad').onclick = () => { if (A.importSave($('#sIn').value)) { A.closeModal(); A.toast('불러왔어요'); A.World.enter(A.S.map || 0); show('explore'); refreshTop(); A.Net.prof(); } else A.toast('코드가 올바르지 않아요'); };
    $('#sWipe').onclick = () => A.confirmBox('처음부터 다시?', '모든 기록이 지워져요. 되돌릴 수 없어요.', '지우기', () => { A.Net.disconnect(); A.wipe(); location.reload(); }, true);
  };

  window.addEventListener('DOMContentLoaded', () => { A.whenArt(() => { if (A.load()) boot(); else showStart(); }); });
})(window.A);
