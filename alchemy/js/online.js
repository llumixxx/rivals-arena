/* 광장(온라인): 접속자 목록, 채팅, 1:1 결투, 2:2 팀전, 유저 간 거래, 전투 재생 화면 */
(function (A) {
  'use strict';
  const $ = A.$, esc = A.esc, fmt = A.fmt, N = A.Net, PX = A.PX;
  const chatLog = [];
  let q22 = { on: false, n: 0, mate: null, fill: false }, busy = false, trade = null;

  /* ---------- 전투 재생 (1:1, 2:2, 연습, 공용) ---------- */
  // teams: [[snap..],[snap..]], res: simBattle 결과, my: 내 팀 번호
  A.playBattle = function (teams, res, my, title, onEnd) {
    busy = true; A._lockModal = true;
    const hp = {}, max = Object.fromEntries(res.maxHp);
    teams.forEach((t, ti) => t.forEach((s, i) => hp[ti + ':' + i] = max[ti + ':' + i]));
    const pos = (ti, i, n) => ti === 0 ? { left: (n === 1 ? 18 : 6 + i * 22) + '%' } : { right: (n === 1 ? 18 : 6 + i * 22) + '%' };
    A.modal(`<div class="ttl">${esc(title)}<span id="bT">0.0초</span></div><div class="arena" id="ar">${teams.map((t, ti) => t.map((s, i) => { const p = pos(ti, i, t.length); return `<div class="f t${ti}" id="f${ti}_${i}" style="${Object.entries(p).map(([k, v]) => k + ':' + v).join(';')}"><div class="nm">${esc(s.name)}</div><div class="hb"><i style="width:100%"></i></div><img class="px" src="${PX.charURL(s.look || { g: 'm' })}" style="${ti === 1 ? 'transform:scaleX(-1)' : ''}" alt=""></div>`; }).join('')).join('')}</div><div id="bRes" style="min-height:40px"></div>`);
    const ar = $('#ar'); let t = 0, i = 0;
    const pop = (key, txt, c) => { const el = document.getElementById('f' + key.replace(':', '_')); if (!el) return; const p = document.createElement('div'); p.className = 'pop'; p.textContent = txt; p.style.color = c; p.style.left = (el.offsetLeft + 10 + Math.random() * 20) + 'px'; p.style.top = (el.offsetTop - 10) + 'px'; ar.appendChild(p); setTimeout(() => p.remove(), 900); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 90); };
    const iv = setInterval(() => {
      if (!$('#ar')) { clearInterval(iv); return; }
      t += .1 * 1.5;
      while (i < res.ev.length && res.ev[i][0] <= t) {
        const [, a, b, k, d, h] = res.ev[i++]; if (h != null) hp[b] = h;
        pop(b, k === 'miss' ? '회피' : k === 'freeze' ? '빙결' : fmt(d), k === 'crit' ? '#ffd23f' : k === 'thunder' ? '#9be7ff' : '#ffffff');
      }
      for (const key in hp) { const el = document.getElementById('f' + key.replace(':', '_')); if (!el) continue; el.querySelector('.hb i').style.width = Math.max(0, hp[key] / max[key] * 100) + '%'; el.classList.toggle('dead', hp[key] <= 0); }
      $('#bT').textContent = Math.min(t, res.t).toFixed(1) + '초';
      if (t >= res.t + .3) {
        clearInterval(iv); A._lockModal = false;
        const win = res.winner === my, out = onEnd ? onEnd(win) : '';
        A.audio(win ? 'great' : 'fail');
        $('#bRes').innerHTML = `<p style="text-align:center;font-size:18px;font-weight:700;color:${win ? 'var(--grn)' : 'var(--red)'};margin:6px 0">${win ? '승리!' : '패배…'}</p><p class="muted" style="text-align:center;margin:0 0 6px">${out || ''}</p><button class="btn gold" data-close style="width:100%">확인</button>`;
        busy = false;
      }
    }, 100);
  };
  function reward(kind, win) {
    const S = A.S; const d = kind === '1v1' ? (win ? 20 : -12) : kind === '2v2' ? (win ? 15 : -8) : 0;
    S.rating = Math.max(0, S.rating + d); if (kind !== 'ai') { if (win) S.pvpWin++; else S.pvpLose++; }
    const g = win ? A.gainGold((kind === 'ai' ? 40 : 120) + S.lv * (kind === 'ai' ? 4 : 10)) : 0;
    const e = A.gainExp(A.needExp(S.lv) * (win ? (kind === 'ai' ? .04 : .08) : .02));
    A.save(); A.refreshTop(); A.Net.prof();
    return `${d ? '결투 점수 ' + (d > 0 ? '+' : '') + d + ' · ' : ''}${g ? '+' + fmt(g) + 'G · ' : ''}+${fmt(e)} EXP`;
  }
  A.pvpReward = reward;

  /* ---------- 광장 화면 ---------- */
  A.renderOnline = function () {
    const el = $('#scr-online'); if (!el || A.cur() !== 'online') return;
    const on = N.state === 'on', others = on ? N.others() : [];
    el.innerHTML = `<button class="btn gold" id="oFame" style="width:100%;margin-bottom:8px">명예의 전당 보기</button><div class="win"><div class="ttl">유저 광장<span>${on ? `광장 ${N.plaza} · ${N.count()}명 접속` : N.state === 'connecting' ? '접속 중…' : '오프라인'}</span></div>
      ${on ? `<div class="muted">같은 맵에 있으면 탐험 화면에서도 서로 보여요. 이름을 누르면 결투·거래를 신청해요.</div>` : `<p style="margin:0 0 6px">온라인에 접속하면 진짜 다른 유저와 1:1·2:2 대결을 하고 장비를 거래할 수 있어요.${N.err ? `<br><span style="color:var(--red)">${esc(N.err)}</span>` : ''}</p><button class="btn gold" id="oConn" style="width:100%" ${N.state === 'connecting' ? 'disabled' : ''}>${N.state === 'connecting' ? '접속 중…' : '온라인 접속'}</button>`}</div>
      ${on ? `<div class="win"><div class="ttl">2:2 팀전</div>
        ${q22.on ? `<p style="margin:0 0 6px">대기 중… 대기열 ${q22.n}명${q22.mate ? ' · 팀원 ' + esc(q22.mate.name) : ''}</p><button class="btn red" id="q22off" style="width:100%">대기 취소</button>`
        : `<p class="muted" style="margin:0 0 6px">4명이 모이면 자동으로 시작해요. 친구를 팀원으로 부르려면 아래 목록에서 「팀 초대」.${q22.mate ? `<br>팀원: <b>${esc(q22.mate.name)}</b>` : ''}</p>
          <label class="row" style="margin-bottom:6px"><input type="checkbox" id="q22fill" style="width:auto;min-height:0" ${q22.fill ? 'checked' : ''}> 사람이 모자라면 AI 용병으로 채우기</label>
          <button class="btn blue" id="q22on" style="width:100%">2:2 대기열 참가</button>`}</div>
      <div class="win"><div class="ttl">접속 중인 유저 ${others.length}명</div>${others.length ? others.map(p => `<div class="prow"><img class="px" src="${PX.charURL(p.look || { g: 'm' })}" alt=""><div style="flex:1;min-width:0">${p.title ? `<div class="tshadow tpill" style="font-size:11px;color:${A.titleColor(p.tg)}">${esc(p.title)}</div>` : ''}<b>${esc(p.name)}</b> <span class="muted">Lv.${p.lv}</span><div class="muted">전투력 ${fmt(p.power || 0)} · 결투 ${p.rating || 1000} · ${A.MAPS[p.map || 0] ? esc(A.MAPS[p.map || 0].name) : ''}</div></div><div class="row" style="flex-direction:column;gap:3px"><button class="btn" data-duel="${p.sid}" style="min-height:28px;font-size:11px">1:1 결투</button><button class="btn" data-trade="${p.sid}" style="min-height:28px;font-size:11px">거래</button><button class="btn" data-team="${p.sid}" style="min-height:28px;font-size:11px">팀 초대</button></div></div>`).join('') : '<p class="muted">아직 다른 유저가 없어요. 친구에게 이 게임 주소를 보내 주세요!</p>'}</div>
      <div class="win"><div class="ttl">채팅</div><div class="chat" id="chat">${chatLog.map(c => `<div class="${c.sys ? 'sys' : ''}">${c.sys ? '' : `<b>${esc(c.name)}</b>: `}${esc(c.s)}</div>`).join('')}</div><form class="row" id="chatF" style="margin-top:4px;flex-wrap:nowrap"><input id="chatIn" maxlength="60" placeholder="할 말 (맵 위 말풍선에도 나와요)"><button class="btn">보내기</button></form></div>` : ''}`;
    const c = $('#chat'); if (c) c.scrollTop = c.scrollHeight;
    $('#oFame').onclick = () => A.openFame();
    const b1 = $('#oConn'); if (b1) b1.onclick = () => N.connect();
    const qOn = $('#q22on'); if (qOn) qOn.onclick = () => { q22.fill = $('#q22fill').checked; const mem = [{ sid: N.sid, snap: A.snapshot() }]; if (q22.mate) mem.push({ sid: q22.mate.sid, snap: q22.mate.snap }); q22.on = true; N.queue22(true, mem, q22.fill); if (q22.mate) N.dm(q22.mate.sid, { k: 'teamQueued' }); A.renderOnline(); };
    const qOff = $('#q22off'); if (qOff) qOff.onclick = () => { q22.on = false; N.queue22(false); if (q22.mate) N.dm(q22.mate.sid, { k: 'teamQueueOff' }); A.renderOnline(); };
    el.querySelectorAll('[data-duel]').forEach(b => b.onclick = () => reqDuel(b.dataset.duel));
    el.querySelectorAll('[data-trade]').forEach(b => b.onclick = () => reqTrade(b.dataset.trade));
    el.querySelectorAll('[data-team]').forEach(b => b.onclick = () => { N.dm(b.dataset.team, { k: 'teamReq', snap: A.snapshot() }); A.toast('팀 초대를 보냈어요'); });
    const f = $('#chatF'); if (f) f.onsubmit = e => { e.preventDefault(); const v = $('#chatIn').value.trim(); if (v) { N.chat(v); $('#chatIn').value = ''; } };
  };
  A.on('roster', () => A.renderOnline());
  A.on('net', () => { if (N.state !== 'on') { q22.on = false; if (trade) { trade = null; if (!$('#modal').hidden && $('#tradeBox')) A.closeModal(); } } A.renderOnline(); });
  A.on('chat', d => { chatLog.push(d); if (chatLog.length > 60) chatLog.shift(); const c = $('#chat'); if (c && A.cur() === 'online') { c.insertAdjacentHTML('beforeend', `<div class="${d.sys ? 'sys' : ''}">${d.sys ? '' : `<b>${esc(d.name)}</b>: `}${esc(d.s)}</div>`); c.scrollTop = c.scrollHeight; } });
  A.on('q22', n => { q22.n = n; if (A.cur() === 'online') A.renderOnline(); });
  A.on('playerTap', sid => { const p = N.players.get(sid); if (!p) return; A.modal(`<div class="ttl">${esc(p.name)} <span class="muted" style="color:#ffe9b8">Lv.${p.lv}</span></div><div class="row" style="flex-wrap:nowrap"><img class="px" src="${PX.charURL(p.look || { g: 'm' })}" width="48" height="72" alt=""><div>전투력 ${fmt(p.power || 0)}<br>결투 점수 ${p.rating || 1000}</div></div><div class="row" style="margin-top:8px"><button class="btn gold" id="pDuel" style="flex:1">1:1 결투</button><button class="btn" id="pTrade" style="flex:1">거래</button><button class="btn" id="pTeam" style="flex:1">팀 초대</button></div>`); $('#pDuel').onclick = () => { A.closeModal(); reqDuel(sid); }; $('#pTrade').onclick = () => { A.closeModal(); reqTrade(sid); }; $('#pTeam').onclick = () => { A.closeModal(); N.dm(sid, { k: 'teamReq', snap: A.snapshot() }); A.toast('팀 초대를 보냈어요'); }; });

  /* ---------- 1:1 결투 ---------- */
  function reqDuel(sid) { if (busy || trade) return A.toast('지금은 신청할 수 없어요'); N.dm(sid, { k: 'duelReq', snap: A.snapshot() }); A.toast('결투를 신청했어요. 상대가 수락하면 시작해요'); }
  /* ---------- 받은 메시지 ---------- */
  A.on('dm', (from, name, d) => {
    switch (d.k) {
      case 'duelReq':
        if (busy || trade || !$('#modal').hidden) { N.dm(from, { k: 'duelNo', why: '다른 일을 하는 중이에요' }); return; }
        A.audio('ding');
        A.modal(`<div class="ttl">결투 신청!</div><div class="row" style="flex-wrap:nowrap"><img class="px" src="${PX.charURL(d.snap.look)}" width="48" height="72" alt=""><div><b>${esc(d.snap.name)}</b> Lv.${d.snap.lv}<br>전투력 ${fmt(d.snap.power)}<br>결투 점수 ${d.snap.rating}</div></div><div class="row" style="margin-top:8px"><button class="btn" id="dNo" style="flex:1">거절</button><button class="btn gold" id="dYes" style="flex:1">수락</button></div>`);
        $('#dNo').onclick = () => { A.closeModal(); N.dm(from, { k: 'duelNo', why: '거절했어요' }); };
        $('#dYes').onclick = () => { A.closeModal(); const me = A.snapshot(), teams = [[d.snap], [me]], res = A.simBattle(teams, Math.floor(Math.random() * 1e9)); N.dm(from, { k: 'duelRes', teams, res }); A.playBattle(teams, res, 1, '1:1 결투', w => reward('1v1', w)); };
        break;
      case 'duelNo': A.toast(`${name}: ${d.why || '거절했어요'}`); break;
      case 'duelRes': if (!$('#modal').hidden && !trade) A.closeModal(); A.playBattle(d.teams, d.res, 0, '1:1 결투', w => reward('1v1', w)); break;
      case 'teamReq':
        if (busy || q22.on) { N.dm(from, { k: 'teamNo' }); return; } A.audio('ding');
        A.modal(`<div class="ttl">2:2 팀 초대</div><p><b>${esc(d.snap.name)}</b>(Lv.${d.snap.lv})님이 같은 팀을 하자고 해요.</p><div class="row"><button class="btn" id="tNo" style="flex:1">거절</button><button class="btn gold" id="tYes" style="flex:1">좋아요</button></div>`);
        $('#tNo').onclick = () => { A.closeModal(); N.dm(from, { k: 'teamNo' }); };
        $('#tYes').onclick = () => { A.closeModal(); q22.mate = { sid: from, name: d.snap.name, snap: d.snap }; N.dm(from, { k: 'teamAcc', snap: A.snapshot() }); A.toast('팀이 됐어요! 상대가 대기열에 넣으면 같이 들어가요'); A.renderOnline(); };
        break;
      case 'teamAcc': q22.mate = { sid: from, name: d.snap.name, snap: d.snap }; A.toast(`${d.snap.name}님과 팀이 됐어요! 2:2 대기열에 참가해요`); A.show('online'); break;
      case 'teamNo': A.toast(`${name}님이 팀 초대를 거절했어요`); break;
      case 'teamQueued': q22.on = true; A.toast('팀원이 2:2 대기열에 넣었어요'); A.renderOnline(); break;
      case 'teamQueueOff': q22.on = false; A.renderOnline(); break;
      case 'match22': {
        q22.on = false; q22.mate = null;
        const my = d.sids[0].includes(N.sid) ? 0 : 1;
        if (!$('#modal').hidden && !trade) A.closeModal();
        A.playBattle(d.teams, d.res, my, '2:2 팀전', w => reward('2v2', w)); break;
      }
      case 'tradeReq':
        if (busy || trade || !$('#modal').hidden) { N.dm(from, { k: 'tradeNo', why: '다른 일을 하는 중이에요' }); return; } A.audio('ding');
        A.modal(`<div class="ttl">거래 신청</div><p><b>${esc(name)}</b>님이 거래를 하자고 해요.</p><div class="row"><button class="btn" id="trNo" style="flex:1">거절</button><button class="btn gold" id="trYes" style="flex:1">거래하기</button></div>`);
        $('#trNo').onclick = () => { A.closeModal(); N.dm(from, { k: 'tradeNo', why: '거절했어요' }); };
        $('#trYes').onclick = () => { A.closeModal(); N.dm(from, { k: 'tradeAcc' }); openTrade(from, name); };
        break;
      case 'tradeNo': A.toast(`${name}: ${d.why || '거절했어요'}`); break;
      case 'tradeAcc': openTrade(from, name); break;
      case 'tradeOffer': if (trade && trade.sid === from) { trade.theirs = d.offer; trade.myLock = trade.theirLock = trade.myOk = trade.theirOk = false; drawTrade(); } break;
      case 'tradeLock': if (trade && trade.sid === from) { trade.theirLock = d.on; if (!d.on) trade.myOk = trade.theirOk = false; drawTrade(); } break;
      case 'tradeOk': if (trade && trade.sid === from) { trade.theirOk = true; finishTrade(); drawTrade(); } break;
      case 'tradeCancel': if (trade && trade.sid === from) { trade = null; A.closeModal(); A.toast(`${name}님이 거래를 취소했어요`); } break;
    }
  });

  /* ---------- 거래 ---------- */
  function reqTrade(sid) { if (busy || trade) return A.toast('지금은 신청할 수 없어요'); N.dm(sid, { k: 'tradeReq' }); A.toast('거래를 신청했어요'); }
  const emptyOffer = () => ({ items: [], mats: {}, gold: 0 });
  function openTrade(sid, name) { trade = { sid, name, mine: emptyOffer(), theirs: emptyOffer(), myLock: false, theirLock: false, myOk: false, theirOk: false, done: false }; drawTrade(); }
  function sendOffer() { trade.myLock = trade.theirLock = trade.myOk = trade.theirOk = false; const items = trade.mine.items.map(u => A.findItem(u)).filter(Boolean); N.dm(trade.sid, { k: 'tradeOffer', offer: { items, mats: trade.mine.mats, gold: trade.mine.gold } }); drawTrade(); }
  function offerHtml(o, mine) {
    const items = mine ? o.items.map(u => A.findItem(u)).filter(Boolean) : o.items;
    return `<div class="igrid">${items.map(i => `<button class="icell" ${mine ? `data-rm="${i.u}"` : `data-see="${o.items.indexOf(i)}"`}>${A.icon(i)}${i.up ? `<span class="up">+${i.up}</span>` : ''}</button>`).join('')}${Object.entries(o.mats).map(([id, n]) => `<button class="icell" ${mine ? `data-rmm="${id}"` : ''}>${A.matIcon(A.MAT[id])}<span class="cnt">${n}</span></button>`).join('')}</div>${o.gold ? `<div class="price" style="margin-top:4px">${fmt(o.gold)} G</div>` : ''}${!items.length && !Object.keys(o.mats).length && !o.gold ? '<div class="muted">아직 없음</div>' : ''}`;
  }
  function drawTrade() {
    if (!trade) return; const T = trade;
    A._lockModal = true;
    A.modal(`<div id="tradeBox"><div class="ttl">${esc(T.name)}님과 거래</div>
      <div class="trade"><div class="tside ${T.myLock ? 'lock' : ''}"><b>내가 줄 것</b>${offerHtml(T.mine, true)}</div><div class="tside ${T.theirLock ? 'lock' : ''}"><b>받을 것</b>${offerHtml(T.theirs, false)}</div></div>
      <div class="row" style="margin-top:6px"><button class="btn" id="tAddI" ${T.myLock ? 'disabled' : ''}>장비 넣기</button><button class="btn" id="tAddM" ${T.myLock ? 'disabled' : ''}>재료 넣기</button><input id="tGold" type="number" min="0" placeholder="골드" value="${T.mine.gold || ''}" style="width:90px;flex:1" ${T.myLock ? 'disabled' : ''}></div>
      <p class="muted" style="margin:6px 0">양쪽 다 「확정」을 누른 뒤 「교환」을 누르면 바뀌어요. 내용이 바뀌면 확정이 풀려요.</p>
      <div class="row"><button class="btn red" id="tCancel">취소</button><button class="btn ${T.myLock ? '' : 'blue'}" id="tLock" style="flex:1">${T.myLock ? '확정 풀기' : '확정'}</button><button class="btn gold" id="tOk" style="flex:1" ${T.myLock && T.theirLock && !T.myOk ? '' : 'disabled'}>${T.myOk ? '상대 기다리는 중' : '교환'}</button></div>
      <div id="tPick"></div></div>`);
    $('#tCancel').onclick = () => { N.dm(T.sid, { k: 'tradeCancel' }); trade = null; A._lockModal = false; A.closeModal(); };
    $('#tLock').onclick = () => { T.myLock = !T.myLock; if (!T.myLock) T.myOk = T.theirOk = false; N.dm(T.sid, { k: 'tradeLock', on: T.myLock }); drawTrade(); };
    $('#tOk').onclick = () => { T.myOk = true; N.dm(T.sid, { k: 'tradeOk' }); finishTrade(); if (trade) drawTrade(); };
    $('#tGold').onchange = e => { const g = Math.max(0, Math.min(A.S.gold, Math.floor(+e.target.value || 0))); T.mine.gold = g; sendOffer(); };
    const box = $('#tradeBox');
    box.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { if (T.myLock) return; T.mine.items = T.mine.items.filter(u => u !== +b.dataset.rm); sendOffer(); });
    box.querySelectorAll('[data-rmm]').forEach(b => b.onclick = () => { if (T.myLock) return; delete T.mine.mats[b.dataset.rmm]; sendOffer(); });
    box.querySelectorAll('[data-see]').forEach(b => b.onclick = () => { const i = T.theirs.items[+b.dataset.see]; $('#tPick').innerHTML = `<div class="win" style="margin-top:6px">${A.iname(i)} ${A.gtag(A.ITEM[i.id].grade)}${A.statLines(i)}</div>`; });
    $('#tAddI').onclick = () => { const list = A.S.items.filter(i => !A.isEquipped(i.u) && !T.mine.items.includes(i.u)).sort((a, b) => A.ITEM[b.id].grade - A.ITEM[a.id].grade); $('#tPick').innerHTML = `<div class="win" style="margin-top:6px"><div class="muted">넣을 장비를 눌러요 (장착 중인 건 안 돼요)</div><div class="igrid">${list.map(i => `<button class="icell" data-pu="${i.u}">${A.icon(i)}${i.up ? `<span class="up">+${i.up}</span>` : ''}</button>`).join('') || '<span class="muted">없어요</span>'}</div></div>`; $('#tPick').querySelectorAll('[data-pu]').forEach(b => b.onclick = () => { if (T.mine.items.length >= 8) return A.toast('최대 8개까지'); T.mine.items.push(+b.dataset.pu); sendOffer(); }); };
    $('#tAddM').onclick = () => { const ids = Object.keys(A.S.mats).filter(id => A.MAT[id] && A.S.mats[id] - (T.mine.mats[id] || 0) > 0); $('#tPick').innerHTML = `<div class="win" style="margin-top:6px"><div class="muted">누를 때마다 1개씩 넣어요</div><div class="igrid">${ids.map(id => `<button class="icell" data-pm="${id}">${A.matIcon(A.MAT[id])}<span class="cnt">${A.S.mats[id] - (T.mine.mats[id] || 0)}</span></button>`).join('') || '<span class="muted">없어요</span>'}</div></div>`; $('#tPick').querySelectorAll('[data-pm]').forEach(b => b.onclick = () => { const id = b.dataset.pm; if ((A.S.mats[id] || 0) - (T.mine.mats[id] || 0) <= 0) return; T.mine.mats[id] = (T.mine.mats[id] || 0) + 1; sendOffer(); $('#tAddM').click(); }); };
  }
  function finishTrade() {
    const T = trade; if (!T || !T.myOk || !T.theirOk || T.done) return; T.done = true;
    const S = A.S;
    // 내 것 확인 후 빼기
    const mine = T.mine.items.map(u => A.findItem(u)).filter(Boolean);
    if (mine.length !== T.mine.items.length || Object.entries(T.mine.mats).some(([id, n]) => (S.mats[id] || 0) < n) || S.gold < T.mine.gold) { A.toast('물건이 바뀌어서 거래가 취소됐어요'); N.dm(T.sid, { k: 'tradeCancel' }); trade = null; A._lockModal = false; A.closeModal(); return; }
    S.items = S.items.filter(i => !T.mine.items.includes(i.u)); for (const [id, n] of Object.entries(T.mine.mats)) { S.mats[id] -= n; if (S.mats[id] <= 0) delete S.mats[id]; } S.gold -= T.mine.gold;
    // 받기
    const got = [];
    T.theirs.items.forEach(i => { if (!A.ITEM[i.id]) return; const inst = Object.assign({}, i, { u: S.uid++ }); S.items.push(inst); A.autoEquipNew(inst); S.found[i.id] = (S.found[i.id] || 0) + 1; got.push(A.ITEM[i.id].name); });
    for (const [id, n] of Object.entries(T.theirs.mats)) if (A.MAT[id]) { A.addMat(id, n); got.push(A.MAT[id].name + '×' + n); }
    if (T.theirs.gold > 0) { S.gold += T.theirs.gold; got.push(fmt(T.theirs.gold) + 'G'); }
    A.invalidate(); A.save(true); A.refreshTop(); A.audio('great');
    trade = null; A._lockModal = false;
    A.modal(`<div class="result"><div class="ttl" style="justify-content:center">거래 완료!</div><p>${got.length ? esc(got.join(', ')) + '을(를) 받았어요' : '선물을 보냈어요'}</p><button class="btn gold" data-close style="width:100%">확인</button></div>`);
  }
  A._tradeState = () => trade;
})(window.A);
