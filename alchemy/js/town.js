/* 마을: 상점, 마법부여의 탑(NPC 에르나), 거래소, 결투장, 레이드 */
(function (A) {
  'use strict';
  const $ = A.$, esc = A.esc, fmt = A.fmt, rand = Math.random;
  let sub = null, subArg = null;
  const el = () => $('#scr-town');
  A.openTown = function (s, arg) { sub = s; subArg = arg; A.show('town'); };
  A.renderTown = function () {
    if (sub) return ({ shop, enchant, trade, arena, raid })[sub]();
    el().innerHTML = `<div class="h t">마을</div>
      ${[['shop', '상인 보리의 잡화점', '재료·물약·마법부여석을 사고 팔아요'], ['enchant', '마법부여의 탑', '마법부여사 에르나가 무기에 스킬을 새겨 줘요'], ['trade', '거래소', '다른 유저와 사고팔고, 거래 코드로 선물해요'], ['arena', '결투장', '유저끼리 1:1 대결! 결투 점수를 올려요'], ['raid', '보스 레이드', '여럿이 함께 거대한 보스를 잡아요. 기여도만큼 보상!']].map(([k, n, d]) => `<button class="npc" data-k="${k}">${A.npcSVG({ shop: 'shop', enchant: 'enchant', trade: 'trade', arena: 'arena', raid: 'raid' }[k], 64)}<div><div class="t">${n}</div><div class="muted">${d}</div></div></button>`).join('')}
      <div class="card"><div class="t" style="margin-bottom:4px">월드 소식</div><div class="muted" style="font-size:12px">${A.newsList.length ? A.newsList.slice(0, 6).map(esc).join('<br>') : '아직 소식이 없어요'}</div></div>`;
    el().querySelectorAll('[data-k]').forEach(b => b.onclick = () => { A.audio('tap'); sub = b.dataset.k; subArg = null; A.renderTown(); el().scrollTop = 0; });
  };
  const backBtn = () => `<button class="back" id="tBack">← 마을</button>`;
  const bindBack = () => { $('#tBack').onclick = () => { if (raidState && raidState.live) return; sub = null; A.renderTown(); }; };
  const npcSay = (kind, name, text) => `<div class="card row" style="flex-wrap:nowrap;gap:12px">${A.npcSVG(kind, 64)}<div><div class="t">${name}</div><div>${text}</div></div></div>`;

  /* ---------- 상점 ---------- */
  let shopTab = 'mat';
  const CONS = [['pot1', '작은 물약', '체력 35% 회복', L => 30 + L * 3], ['pot2', '큰 물약', '체력 80% 회복', L => 120 + L * 10], ['rune', '마법부여석', '스킬 부여에 필요', () => 300]];
  function shop() {
    const S = A.S, L = S.lv;
    let body = '';
    if (shopTab === 'mat') body = A.shopMats().map(id => { const m = A.MAT[id], p = A.matPrice(m); return `<div class="lrow">${A.matIcon(m)}<div class="info"><div>${esc(m.name)}</div><div class="muted">${esc(A.MAPS[m.map].name)} · ${A.TAGN[m.tag]}${m.el ? ' · ' + A.ELN[m.el] : ''} · 가진 수 ${S.mats[id] || 0}</div></div><div style="text-align:right"><div class="price">${fmt(p)}G</div><div class="row" style="gap:4px;justify-content:flex-end"><button class="btn" data-b="${id}" data-n="1" style="min-height:34px;padding:0 10px">1</button><button class="btn" data-b="${id}" data-n="10" style="min-height:34px;padding:0 10px">10</button></div></div></div>`; }).join('') + `<p class="muted">희귀 재료와 보스 재료는 팔지 않아요. 새 맵에 가면 상품이 늘어요.</p>`;
    else if (shopTab === 'cons') body = CONS.map(([k, n, d, f]) => `<div class="lrow"><div class="info"><div>${n} <span class="muted">×${S.cons[k] || 0}</span></div><div class="muted">${d}</div></div><div class="price">${fmt(f(L))}G</div><button class="btn" data-c="${k}" data-n="1">1</button><button class="btn" data-c="${k}" data-n="5">5</button></div>`).join('');
    else body = Object.keys(S.mats).filter(id => S.mats[id] > 0 && A.MAT[id] && !A.MAT[id].boss).map(id => { const m = A.MAT[id], p = Math.ceil(A.matPrice(m) * .4); return `<div class="lrow">${A.matIcon(m)}<div class="info"><div>${esc(m.name)} ×${S.mats[id]}</div><div class="muted">개당 ${fmt(p)}G</div></div><button class="btn" data-s="${id}" data-n="1">1개</button><button class="btn" data-s="${id}" data-n="all">전부</button></div>`; }).join('') || '<p class="muted">팔 재료가 없어요</p>';
    el().innerHTML = backBtn() + npcSay('shop', '상인 보리', '어서 와! 오늘도 신선한 재료가 가득하다구.') +
      `<div class="chips" id="stab">${[['mat', '재료 사기'], ['cons', '물약·부여석'], ['sell', '재료 팔기']].map(([k, n]) => `<button class="chip ${k === shopTab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div><div class="card" style="margin-top:8px" id="slist">${body}</div>`;
    bindBack();
    $('#stab').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { shopTab = b.dataset.t; shop(); } };
    $('#slist').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.b) { const m = A.MAT[b.dataset.b], n = +b.dataset.n, cost = A.matPrice(m) * n; if (S.gold < cost) return A.toast('골드가 부족해요'); S.gold -= cost; A.addMat(m.id, n); }
      else if (b.dataset.c) { const c = CONS.find(x => x[0] === b.dataset.c), n = +b.dataset.n, cost = c[3](L) * n; if (S.gold < cost) return A.toast('골드가 부족해요'); S.gold -= cost; S.cons[c[0]] = (S.cons[c[0]] || 0) + n; }
      else if (b.dataset.s) { const id = b.dataset.s, n = b.dataset.n === 'all' ? S.mats[id] : 1; S.gold += Math.ceil(A.matPrice(A.MAT[id]) * .4) * n; S.mats[id] -= n; if (S.mats[id] <= 0) delete S.mats[id]; }
      A.audio('buy'); A.save(); A.refreshTop(); const y = el().scrollTop; shop(); el().scrollTop = y;
    };
  }

  /* ---------- 마법부여의 탑 ---------- */
  function enchant() {
    const S = A.S, eqU = new Set(Object.values(S.equip));
    const items = S.items.slice().sort((a, b) => (eqU.has(b.u) - eqU.has(a.u)) || A.ITEM[b.id].grade - A.ITEM[a.id].grade);
    const sel = subArg && A.findItem(subArg) ? A.findItem(subArg) : null;
    let panel = '';
    if (sel) {
      const it = A.ITEM[sel.id], n = A.SKILL_SLOTS[it.grade], cost = A.enchantCost(sel);
      panel = `<div class="card"><div class="row" style="flex-wrap:nowrap;gap:12px"><div style="width:70px">${A.icon(sel, 54)}</div><div><div class="gname g${it.grade} t" style="font-size:18px">${esc(it.name)}</div><div class="muted">${A.GRADES[it.grade]}급 · 스킬 칸 ${n}개</div></div></div>
        <div style="margin-top:8px">${Array.from({ length: n }, (_, i) => { const s = (sel.s || [])[i]; return `<div class="lrow"><div class="info"><div style="color:${s ? '#c69bff' : 'var(--muted)'}">${s ? '◆ ' + esc(A.skillText(s)) : '빈 칸'}</div></div><button class="btn ${s ? '' : 'gold'}" data-slot="${i}">${s ? '다시 새기기' : '새기기'}</button></div>`; }).join('')}</div>
        <p class="muted">비용: ${fmt(cost.gold)}G + 마법부여석 ${cost.rune}개 (가진 부여석 ${S.cons.rune || 0}) · 스킬과 레벨(1~5)은 랜덤, 높은 등급일수록 높은 레벨이 잘 나와요</p></div>`;
    }
    el().innerHTML = backBtn() + npcSay('enchant', '마법부여사 에르나', sel ? '어떤 칸에 힘을 새길까? 룬이 무엇을 속삭일지는 나도 몰라…' : '무기에 스킬을 새기고 싶니? 장비를 골라 줘.') + panel +
      `<div class="card"><div class="muted" style="margin-bottom:6px">장비 고르기</div><div class="igrid" id="elist">${items.map(i => `<button class="icell ${eqU.has(i.u) ? 'eq' : ''}" data-u="${i.u}" ${sel && sel.u === i.u ? 'style="outline:3px solid var(--gold);border-radius:12px"' : ''}>${A.icon(i, 40)}<span class="lbl">${(i.s || []).length}/${A.SKILL_SLOTS[A.ITEM[i.id].grade]}칸</span></button>`).join('') || '<p class="muted">장비가 없어요</p>'}</div></div>`;
    bindBack();
    $('#elist').onclick = e => { const b = e.target.closest('[data-u]'); if (b) { subArg = +b.dataset.u; enchant(); el().scrollTop = 0; } };
    el().querySelectorAll('[data-slot]').forEach(b => b.onclick = () => {
      const cost = A.enchantCost(sel);
      if (S.gold < cost.gold) return A.toast('골드가 부족해요');
      if ((S.cons.rune || 0) < cost.rune) return A.toast('마법부여석이 부족해요. 상점에서 사요');
      S.gold -= cost.gold; S.cons.rune -= cost.rune;
      const slot = +b.dataset.slot;
      A.modal(`<div class="result"><div class="h t">마법부여 중…</div>${A.npcSVG('enchant', 90)}<div class="t" id="roll" style="font-size:20px;color:#c69bff;min-height:30px"></div></div>`);
      let k = 0; const iv = setInterval(() => { const r = $('#roll'); if (r) r.textContent = A.SKILLS[Math.floor(rand() * A.SKILLS.length)].name; A.audio('tap'); if (++k > 12) { clearInterval(iv); const s = A.rollSkill(sel, slot); A.save(); A.refreshTop(); A.audio(s[1] >= 4 ? 'great' : 'win'); if (s[1] >= 4) A.burst(5); A.modal(`<div class="result"><div class="h t">새겨졌다!</div><div style="width:100px;margin:0 auto">${A.icon(sel, 80)}</div><p class="t" style="font-size:20px;color:#c69bff">${esc(A.skillText(s))}</p><button class="btn gold" data-close style="width:100%">좋아!</button></div>`, () => enchant()); } }, 110);
    });
  }

  /* ---------- 거래소 ---------- */
  let tradeTab = 'buy';
  function genMarket() {
    const S = A.S, out = [], bg = A.bestGrade();
    for (let i = 0; i < 10; i++) {
      if (rand() < .55) { const mi = Math.min(9, Math.floor(rand() * (S.maxMap + 2))); const ids = A.MAPS[mi].matIds; const id = rand() < .15 && S.maxMap >= 3 ? 'b' + Math.floor(rand() * Math.min(5, 1 + S.maxMap / 2)) : ids[Math.floor(rand() * 10)]; const m = A.MAT[id]; const n = m.boss ? 1 : 1 + Math.floor(rand() * 5); out.push({ seller: A.nick(), mat: id, n, price: Math.round(A.matPrice(m) * n * (m.boss ? .5 : 1.1 + rand() * .6)) }); }
      else { const g = Math.max(0, Math.min(8, bg - 1 + Math.floor(rand() * 3) - (rand() < .5 ? 1 : 0))); const inst = A.addItemRandom(g, Math.max(1, Math.min(10, S.maxMap + 1 + (rand() - .5) * 2)).toFixed(1) * 1); if (rand() < .4) { inst.s = []; A.rollSkill(inst, 0); } out.push({ seller: A.nick(), inst, price: Math.round(A.itemValue(inst) * (1.1 + rand() * .7)) }); }
    }
    S.market = out; S.marketT = Date.now(); A.save();
  }
  function trade() {
    const S = A.S;
    if (!S.market || Date.now() - S.marketT > 5 * 60e3) genMarket();
    let body = '';
    if (tradeTab === 'buy') body = `<div class="row between"><span class="muted">유저들이 올린 물건 · 5분마다 바뀌어요</span><button class="btn" id="mRef">새로고침 100G</button></div>` + S.market.map((l, i) => l.sold ? '' : `<div class="lrow">${l.mat ? A.matIcon(A.MAT[l.mat]) : A.icon(l.inst, 36)}<div class="info"><div class="${l.inst ? 'gname g' + A.ITEM[l.inst.id].grade : ''}">${l.mat ? esc(A.MAT[l.mat].name) + ' ×' + l.n : A.GRADES[A.ITEM[l.inst.id].grade] + ' ' + esc(A.ITEM[l.inst.id].name)}</div><div class="muted">판매자 ${esc(l.seller)}${l.inst && l.inst.s.length ? ' · 스킬 ' + l.inst.s.length : ''}</div></div><div class="price">${fmt(l.price)}G</div><button class="btn" data-buy="${i}">사기</button></div>`).join('');
    else if (tradeTab === 'sell') {
      const eqU = new Set(Object.values(S.equip)), listedU = new Set(S.listings.map(l => l.inst.u));
      body = `<div class="muted">장비를 골라 값을 정해 올리면, 유저가 사 가요. 싸게 올릴수록 빨리 팔려요.</div>` +
        (S.listings.length ? S.listings.map((l, i) => `<div class="lrow">${A.icon(l.inst, 36)}<div class="info"><div class="gname g${A.ITEM[l.inst.id].grade}">${esc(A.ITEM[l.inst.id].name)}</div><div class="muted">판매 중 · 적정가 ${fmt(A.itemValue(l.inst))}G</div></div><div class="price">${fmt(l.price)}G</div><button class="btn" data-cancel="${i}">내리기</button></div>`).join('') : '') +
        `<div class="igrid" id="sellPick" style="margin-top:10px">${S.items.filter(i => !eqU.has(i.u) && !listedU.has(i.u)).map(i => `<button class="icell" data-u="${i.u}">${A.icon(i, 40)}<span class="lbl">${fmt(A.itemValue(i))}G</span></button>`).join('') || '<p class="muted">올릴 수 있는 장비가 없어요 (장착 중인 건 못 팔아요)</p>'}</div>`;
    } else {
      body = `<div class="t">선물 보내기</div><p class="muted">물건을 코드로 바꿔 친구에게 보내요. 코드를 만들면 내 가방에서 빠져요.</p>
        <select id="gPick"><option value="">보낼 것 고르기</option>${S.items.filter(i => !Object.values(S.equip).includes(i.u)).map(i => `<option value="i${i.u}">[${A.GRADES[A.ITEM[i.id].grade]}] ${esc(A.ITEM[i.id].name)}</option>`).join('')}${Object.keys(S.mats).filter(id => S.mats[id] > 0 && A.MAT[id]).map(id => `<option value="m${id}">${esc(A.MAT[id].name)} (가진 수 ${S.mats[id]})</option>`).join('')}<option value="gold">골드</option></select>
        <input id="gN" type="number" min="1" value="1" style="margin-top:6px" placeholder="개수 / 골드 액수">
        <button class="btn gold" id="gMake" style="width:100%;margin-top:6px">선물 코드 만들기</button>
        <textarea id="gOut" readonly style="margin-top:6px" placeholder="여기에 코드가 나와요"></textarea><button class="btn" id="gCopy" style="margin-top:6px">복사</button>
        <div class="t" style="margin-top:14px">선물 받기</div><textarea id="gIn" placeholder="GIFT로 시작하는 코드를 붙여 넣어요"></textarea><button class="btn acc" id="gGet" style="width:100%;margin-top:6px">받기</button>`;
    }
    el().innerHTML = backBtn() + npcSay('trade', '거래소 관리인 코인', '사는 사람, 파는 사람, 선물하는 사람 모두 환영!') +
      `<div class="chips" id="ttab">${[['buy', '사기'], ['sell', '내 물건 팔기'], ['code', '코드 거래']].map(([k, n]) => `<button class="chip ${k === tradeTab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div><div class="card" style="margin-top:8px" id="tbody">${body}</div>`;
    bindBack();
    $('#ttab').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tradeTab = b.dataset.t; trade(); } };
    const tb = $('#tbody');
    tb.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'mRef') { if (S.gold < 100) return A.toast('골드가 부족해요'); S.gold -= 100; genMarket(); A.refreshTop(); return trade(); }
      if (b.dataset.buy) { const l = S.market[+b.dataset.buy]; if (S.gold < l.price) return A.toast('골드가 부족해요'); S.gold -= l.price; l.sold = true; if (l.mat) A.addMat(l.mat, l.n); else { l.inst.u = S.uid++; S.items.push(l.inst); S.found[l.inst.id] = (S.found[l.inst.id] || 0) + 1; } A.audio('buy'); A.toast(`${l.seller}님에게서 샀어요`); A.save(); A.refreshTop(); return trade(); }
      if (b.dataset.cancel) { S.listings.splice(+b.dataset.cancel, 1); A.save(); return trade(); }
      if (b.dataset.u) { const inst = A.findItem(+b.dataset.u), v = A.itemValue(inst); A.modal(`<div class="h t">판매 등록</div><div style="width:80px">${A.icon(inst, 60)}</div><p class="gname g${A.ITEM[inst.id].grade}">${esc(A.ITEM[inst.id].name)}</p><p class="muted">적정가 ${fmt(v)}G · 상점에 팔면 ${fmt(Math.round(v * .5))}G</p><input id="pIn" type="number" min="1" value="${v}"><div class="row" style="margin-top:8px"><button class="btn" data-close style="flex:1">취소</button><button class="btn gold" id="pOk" style="flex:1">올리기</button></div>`); $('#pOk').onclick = () => { const p = Math.max(1, Math.floor(+$('#pIn').value || 0)); S.listings.push({ inst, price: p, t: Date.now() }); A.save(); A.closeModal(); A.toast('거래소에 올렸어요'); trade(); }; }
    };
    if (tradeTab === 'code') {
      $('#gMake').onclick = () => {
        const v = $('#gPick').value, n = Math.max(1, Math.floor(+$('#gN').value || 1)); if (!v) return A.toast('보낼 것을 골라요');
        let code;
        if (v === 'gold') { if (S.gold < n) return A.toast('골드가 부족해요'); S.gold -= n; code = A.makeGiftCode('gold', n); }
        else if (v[0] === 'm') { const id = v.slice(1); if ((S.mats[id] || 0) < n) return A.toast('개수가 부족해요'); S.mats[id] -= n; if (!S.mats[id]) delete S.mats[id]; code = A.makeGiftCode('mat', [id, n]); }
        else { const inst = A.findItem(+v.slice(1)); if (!inst) return; S.items = S.items.filter(x => x !== inst); S.listings = S.listings.filter(l => l.inst.u !== inst.u); code = A.makeGiftCode('item', inst); }
        A.save(); A.refreshTop(); const out = code; trade(); $('#gOut').value = out; A.toast('코드를 친구에게 보내 주세요');
      };
      $('#gCopy').onclick = () => { const t = $('#gOut'); if (!t.value) return; t.select(); try { navigator.clipboard.writeText(t.value).then(() => A.toast('복사했어요'), () => A.toast('길게 눌러 복사해요')); } catch (e) { A.toast('길게 눌러 복사해요'); } };
      $('#gGet').onclick = () => {
        const o = A.readGiftCode($('#gIn').value); if (!o) return A.toast('코드가 올바르지 않아요');
        if (S.redeemed.includes(o.id)) return A.toast('이미 받은 코드예요');
        S.redeemed.push(o.id); if (S.redeemed.length > 500) S.redeemed.shift();
        let what = '';
        if (o.k === 'gold') { S.gold += o.p; what = fmt(o.p) + 'G'; }
        else if (o.k === 'mat' && A.MAT[o.p[0]]) { A.addMat(o.p[0], o.p[1]); what = A.MAT[o.p[0]].name + ' ×' + o.p[1]; }
        else if (o.k === 'item' && A.ITEM[o.p.id]) { const inst = o.p; inst.u = S.uid++; S.items.push(inst); S.found[inst.id] = (S.found[inst.id] || 0) + 1; what = A.ITEM[inst.id].name; }
        else return A.toast('코드가 올바르지 않아요');
        A.save(); A.refreshTop(); A.audio('great'); A.modal(`<div class="result"><div class="h t">선물 도착!</div><p>${esc(o.from)}님이 보낸 <b>${esc(what)}</b>을(를) 받았어요.</p><button class="btn gold" data-close style="width:100%">고마워요!</button></div>`); $('#gIn').value = '';
      };
    }
  }
  A.townTick = function () { // 거래소 판매 처리
    const S = A.S; if (!S.listings.length) return;
    for (let i = S.listings.length - 1; i >= 0; i--) {
      const l = S.listings[i], v = A.itemValue(l.inst), p = Math.max(.02, Math.min(.5, (1.6 - l.price / v) * .12));
      if (Date.now() - l.t > 8000 && rand() < p) {
        S.listings.splice(i, 1); S.items = S.items.filter(x => x.u !== l.inst.u); S.gold += l.price;
        A.toast(`${A.nick()}님이 ${A.ITEM[l.inst.id].name}을(를) ${fmt(l.price)}G에 샀어요!`); A.audio('buy'); A.save(); A.refreshTop();
        if (sub === 'trade') trade();
      }
    }
  };

  /* ---------- 결투장 ---------- */
  let opps = null;
  function arena() {
    const S = A.S;
    if (!opps) opps = Array.from({ length: 4 }, (_, i) => A.simUser([.7, .9, 1.05, 1.25][i]));
    el().innerHTML = backBtn() + npcSay('arena', '결투장 관장 레오', '진짜 강자는 결투로 증명하는 법! 상대를 골라라.') +
      `<div class="card"><div class="row between"><span class="t" style="font-size:18px">결투 점수 <span style="color:var(--gold)">${S.rating}</span></span><span class="muted">${S.pvpWin}승 ${S.pvpLose}패</span></div></div>
      <div class="card"><div class="row between"><span class="t">상대 찾기</span><button class="btn" id="oRef">다른 상대</button></div>${opps.map((o, i) => `<div class="lrow"><div style="width:44px">${A.heroSVG({ gender: o.gender }, {}, 36)}</div><div class="info"><div>${esc(o.name)} <span class="muted">Lv.${o.lv}</span></div><div class="muted">전투력 ${fmt(o.atk * o.spd * 3 + o.def * 2.5 + o.hp * .4)} · ${A.GRADES[o.gear]}급 장비</div></div><button class="btn gold" data-o="${i}">결투</button></div>`).join('')}</div>
      <div class="card"><div class="t">친구와 진짜 결투</div><p class="muted">내 결투 코드를 친구에게 주고, 친구 코드를 받아 붙여 넣으면 친구 캐릭터와 싸워요.</p>
      <textarea id="dOut" readonly placeholder="내 결투 코드"></textarea><div class="row" style="margin-top:6px"><button class="btn" id="dMake">내 코드 만들기·복사</button></div>
      <textarea id="dIn" style="margin-top:8px" placeholder="DUEL로 시작하는 친구 코드"></textarea><button class="btn acc" id="dGo" style="width:100%;margin-top:6px">친구와 결투</button></div>`;
    bindBack();
    $('#oRef').onclick = () => { opps = null; arena(); };
    el().querySelectorAll('[data-o]').forEach(b => b.onclick = () => duel(opps[+b.dataset.o], false));
    $('#dMake').onclick = () => { const t = $('#dOut'); t.value = A.makeDuelCode(); t.select(); try { navigator.clipboard.writeText(t.value).then(() => A.toast('복사했어요'), () => { }); } catch (e) { } };
    $('#dGo').onclick = () => { const o = A.readDuelCode($('#dIn').value); if (!o) return A.toast('코드가 올바르지 않아요'); const sk = {}; A.SKILLS.forEach(s => sk[s.id] = (o.sk || {})[s.id] || 0); duel({ name: o.n, gender: o.g, lv: o.lv, atk: o.atk, def: o.def, hp: o.hp, spd: o.spd, sk, gear: 0, eq: o.eq, friend: true }, true); };
  }
  function duel(o, friend) {
    const st = A.stat(), me = A.fighter({ name: A.S.name, atk: st.atk, def: st.def, hp: st.hp, spd: st.spd, sk: Object.assign({}, st.sk) }), op = A.fighter({ name: o.name, atk: o.atk, def: o.def, hp: o.hp, spd: o.spd, sk: o.sk });
    A.modal(`<div class="h t" style="text-align:center">결투!</div><div class="battle" id="bt"><div class="vs"><div>${A.heroSVG(A.S, A.equipped(), 70)}<div>${esc(A.S.name)}</div></div><div class="t" style="font-size:26px;color:var(--gold)">VS</div><div>${A.heroSVG({ gender: o.gender }, {}, 70)}<div>${esc(o.name)}</div></div></div>
      <div class="fname"><span>${esc(A.S.name)}</span><span id="mhpT"></span></div><div class="fbar me"><i id="mhp" style="width:100%"></i></div>
      <div class="fname"><span>${esc(o.name)}</span><span id="ohpT"></span></div><div class="fbar"><i id="ohp" style="width:100%"></i></div><div class="muted" id="btT" style="text-align:center"></div></div><div id="bres"></div>`);
    const bt = $('#bt'); let t = 0, done = false, lastPop = 0;
    const pop = (side, txt, c) => { const p = document.createElement('div'); p.className = 'pop'; p.textContent = txt; p.style.color = c; p.style.left = (side ? 62 + rand() * 20 : 8 + rand() * 20) + '%'; p.style.top = (15 + rand() * 25) + '%'; bt.appendChild(p); setTimeout(() => p.remove(), 900); };
    const ev = (tg, k, d) => { const now = performance.now(); if (now - lastPop < 60) return; lastPop = now; pop(tg === op, k === 'miss' ? '회피' : fmt(d), k === 'crit' ? '#ffd000' : tg === op ? '#fff' : '#ff8a8a'); };
    const iv = setInterval(() => {
      if (!$('#bt')) { clearInterval(iv); return; }
      const dt = .1; t += dt;
      for (let i = 0; i < 2; i++) { A.tickFighter(me, dt / 2, op, ev); A.tickFighter(op, dt / 2, me, ev); }
      $('#mhp').style.width = Math.max(0, me.hp / me.maxHp * 100) + '%'; $('#ohp').style.width = Math.max(0, op.hp / op.maxHp * 100) + '%';
      $('#mhpT').textContent = fmt(Math.max(0, me.hp)); $('#ohpT').textContent = fmt(Math.max(0, op.hp)); $('#btT').textContent = (30 - t).toFixed(0) + '초';
      if (!done && (me.hp <= 0 || op.hp <= 0 || t >= 30)) {
        done = true; clearInterval(iv);
        const win = op.hp <= 0 || (me.hp > 0 && t >= 30 && me.hp / me.maxHp > op.hp / op.maxHp);
        const S = A.S; let txt;
        if (friend) txt = win ? '친구를 이겼어요!' : '친구에게 졌어요…';
        else { const d = win ? 15 + Math.max(0, Math.round((o.atk / Math.max(1, st.atk) - 1) * 20)) : -10; S.rating = Math.max(0, S.rating + d); if (win) S.pvpWin++; else S.pvpLose++; const g = win ? A.gainGold(50 + S.lv * 12) : 0; const e = A.gainExp(win ? A.needExp(S.lv) * .06 : A.needExp(S.lv) * .015); txt = `${win ? '승리!' : '패배…'} 결투 점수 ${d > 0 ? '+' : ''}${d} · ${g ? '+' + fmt(g) + 'G · ' : ''}+${fmt(e)} EXP`; opps = null; }
        A.audio(win ? 'win' : 'fail'); A.save(); A.refreshTop();
        $('#bres').innerHTML = `<p class="t" style="text-align:center;font-size:20px;color:${win ? 'var(--gold)' : 'var(--red)'}">${txt}</p><button class="btn gold" data-close style="width:100%">확인</button>`;
      }
    }, 100);
    A._onClose = () => { clearInterval(iv); if (sub === 'arena') arena(); };
  }

  /* ---------- 레이드 ---------- */
  let raidState = null;
  function raid() {
    if (raidState && raidState.live) return raidView();
    const S = A.S;
    el().innerHTML = backBtn() + npcSay('raid', '파수꾼 가론', '혼자서는 절대 못 잡는다. 여럿이 함께 쳐라! 많이 때릴수록 보상이 커진다.') +
      A.BOSSES.map((b, i) => { const s = A.bossStats(b), lock = S.lv < Math.floor(b.lv * .6); return `<div class="card"><div class="row" style="flex-wrap:nowrap;gap:10px"><div style="width:80px;flex:none">${A.bossSVG(b, 80)}</div><div style="flex:1"><div class="t" style="font-size:17px">${esc(b.name)}</div><div class="muted">권장 Lv.${b.lv} · 체력 ${fmt(s.hp)} · 공격 ${fmt(s.atk)}</div><div class="muted">보상: ${esc(A.MAT[b.matId].name)} (SSS 재료) · 골드 · 경험치${S.bossKills[i] ? ' · 처치 ' + S.bossKills[i] + '회' : ''}</div></div></div><button class="btn ${lock ? '' : 'gold'}" data-r="${i}" style="width:100%;margin-top:8px" ${lock ? 'disabled' : ''}>${lock ? `Lv.${Math.floor(b.lv * .6)}부터 입장` : '파티 모집하고 입장'}</button></div>`; }).join('');
    bindBack();
    el().querySelectorAll('[data-r]').forEach(b => b.onclick = () => startRaid(+b.dataset.r));
  }
  function startRaid(i) {
    const b = A.BOSSES[i], bs = A.bossStats(b), st = A.stat();
    A.modal(`<div class="result"><div class="h t">파티 모집 중…</div>${A.bossSVG(b, 110)}<p id="rq">레이드에 함께할 유저를 찾고 있어요</p></div>`);
    const n = 4 + Math.floor(rand() * 4), party = [];
    let k = 0;
    const ref = A.refPlayer(b.lv);
    const iv = setInterval(() => { const u = A.simUser(1); const sc = .5 + rand() * .6; Object.assign(u, { atk: Math.round(ref.atk * sc), def: Math.round(ref.def * sc), hp: Math.round(ref.hp * sc), spd: +(0.8 + rand() * .5).toFixed(2), lv: Math.max(1, Math.round(b.lv * (.8 + rand() * .4))) }); party.push(u); const q = $('#rq'); if (q) q.innerHTML = party.map(p => `${esc(p.name)} <span class="muted">Lv.${p.lv}</span> 참가!`).join('<br>'); A.audio('tap');
      if (++k >= n) { clearInterval(iv); setTimeout(() => {
        A.closeModal();
        const me = A.playerFighter(); me.hp = me.maxHp;
        const boss = A.fighter({ name: b.name, atk: bs.atk, def: bs.def, hp: bs.hp, spd: bs.spd, boss: true });
        const mem = party.map(u => ({ name: u.name, f: A.fighter({ name: u.name, atk: u.atk, def: u.def, hp: u.hp * 3, spd: u.spd, sk: u.sk }), dmg: 0 }));
        raidState = { live: true, b, i, boss, me, myDmg: 0, mem, t: 60, ult: 0, aoe: 7, log: [] };
        raidView(); runRaid();
      }, 500); } }, 380);
  }
  function raidView() {
    const R = raidState;
    el().innerHTML = `<div class="battle" id="rb" style="min-height:auto">
      <div class="row between"><span class="t" style="font-size:17px">${esc(R.b.name)}</span><span class="t" id="rt" style="color:var(--gold)">60</span></div>
      <div class="fbar" style="height:16px"><i id="rbh" style="width:100%"></i></div><div class="muted" id="rbhT" style="text-align:right;font-size:12px"></div>
      <div class="bossimg" id="rimg">${A.bossSVG(R.b, 180)}</div>
      <div class="fname"><span>${esc(A.S.name)} (나)</span><span id="rmeT"></span></div><div class="fbar me"><i id="rme" style="width:100%"></i></div>
      <div class="row"><button class="btn gold big" id="rUlt" style="flex:2">필살기</button><button class="btn" id="rP1" style="flex:1">작은 물약</button><button class="btn" id="rP2" style="flex:1">큰 물약</button></div></div>
      <div class="card party" id="rparty" style="margin-top:8px"></div>`;
    $('#rUlt').onclick = () => { if (!R.live || R.ult > 0 || R.me.hp <= 0) return; R.ult = 12; const d = A.attack(Object.assign({}, R.me, { atk: R.me.atk * 6, sk: Object.assign({}, R.me.sk, { double: 0 }) }), R.boss, null); R.myDmg += d; A.audio('great'); popR('필살 ' + fmt(d), '#ffd000'); };
    const pot = k => { if (!(A.S.cons[k] > 0)) return A.toast('물약이 없어요'); if (R.me.hp <= 0) return; A.S.cons[k]--; R.me.hp = Math.min(R.me.maxHp, R.me.hp + R.me.maxHp * (k === 'pot1' ? .35 : .8)); A.save(); };
    $('#rP1').onclick = () => pot('pot1'); $('#rP2').onclick = () => pot('pot2');
  }
  function popR(txt, c) { const bt = $('#rb'); if (!bt) return; const p = document.createElement('div'); p.className = 'pop'; p.textContent = txt; p.style.color = c; p.style.left = (25 + rand() * 45) + '%'; p.style.top = (20 + rand() * 25) + '%'; bt.appendChild(p); setTimeout(() => p.remove(), 900); }
  A.raidStep = null;
  function runRaid() {
    const R = raidState; let lastPop = 0;
    const step = dt => {
      if (!R.live) return;
      R.t -= dt; R.ult = Math.max(0, R.ult - dt); R.aoe -= dt;
      const evMe = (tg, k, d) => { if (tg === R.boss) { R.myDmg += d; const now = performance.now(); if (now - lastPop > 120) { lastPop = now; popR(k === 'miss' ? '빗나감' : fmt(d), k === 'crit' ? '#ffd000' : '#fff'); const im = $('#rimg'); if (im) { im.classList.add('hit'); setTimeout(() => im.classList.remove('hit'), 90); } } } };
      if (R.me.hp > 0) A.tickFighter(R.me, dt, R.boss, evMe);
      R.mem.forEach(m => { if (m.f.hp > 0) { const before = R.boss.hp; A.tickFighter(m.f, dt, R.boss, null); m.dmg += Math.max(0, before - R.boss.hp); } });
      // 보스: 나 또는 파티원을 때림
      const alive = [R.me, ...R.mem.map(m => m.f)].filter(f => f.hp > 0);
      const enr = R.boss.hp / R.boss.maxHp < .3 ? 1.5 : 1; R.boss.buff = enr;
      const tgt = alive.length ? (rand() < .45 && R.me.hp > 0 ? R.me : alive[Math.floor(rand() * alive.length)]) : null;
      A.tickFighter(R.boss, dt, tgt, null);
      if (R.aoe <= 0) { R.aoe = 7; alive.forEach(f => { f.hp -= Math.max(R.boss.atk * .15, R.boss.atk * 1.2 * enr - f.def * .6); }); const bt = $('#rb'); if (bt) { bt.style.boxShadow = 'inset 0 0 60px #ff3d5a'; setTimeout(() => bt.style.boxShadow = '', 300); } A.audio('hit'); popR('광역 공격!', '#ff5d6c'); }
      // 화면
      const b = $('#rbh'); if (b) { b.style.width = Math.max(0, R.boss.hp / R.boss.maxHp * 100) + '%'; $('#rbhT').textContent = fmt(Math.max(0, R.boss.hp)) + ' / ' + fmt(R.boss.maxHp) + (enr > 1 ? ' · 분노!' : ''); $('#rt').textContent = Math.max(0, Math.ceil(R.t)); $('#rme').style.width = Math.max(0, R.me.hp / R.me.maxHp * 100) + '%'; $('#rmeT').textContent = R.me.hp > 0 ? fmt(R.me.hp) : '쓰러짐 (보상은 기여도대로)'; $('#rUlt').textContent = R.ult > 0 ? '필살기 ' + Math.ceil(R.ult) : '필살기'; $('#rUlt').disabled = R.ult > 0 || R.me.hp <= 0;
        const rows = [{ name: A.S.name, dmg: R.myDmg, me: true, dead: R.me.hp <= 0 }, ...R.mem.map(m => ({ name: m.name, dmg: m.dmg, dead: m.f.hp <= 0 }))].sort((a, c) => c.dmg - a.dmg); const tot = rows.reduce((s, r) => s + r.dmg, 0) || 1;
        $('#rparty').innerHTML = `<div class="muted" style="margin-bottom:4px">기여도 순위</div>` + rows.map((r, i) => `<div class="pr ${r.me ? 'me' : ''}"><span>${i + 1}. ${esc(r.name)}${r.dead ? ' ✝' : ''}</span><div class="bar"><i style="width:${r.dmg / tot * 100}%"></i></div><span style="text-align:right">${(r.dmg / tot * 100).toFixed(1)}%</span></div>`).join(''); }
      if (R.boss.hp <= 0 || R.t <= 0 || alive.length === 0) endRaid(R.boss.hp <= 0);
    };
    A.raidStep = step;
    R.iv = setInterval(() => step(.1), 100);
  }
  function endRaid(killed) {
    const R = raidState; R.live = false; clearInterval(R.iv);
    const S = A.S, b = R.b;
    const rows = [{ name: S.name, dmg: R.myDmg, me: true }, ...R.mem.map(m => ({ name: m.name, dmg: m.dmg }))].sort((a, c) => c.dmg - a.dmg);
    const tot = rows.reduce((s, r) => s + r.dmg, 0) || 1, share = R.myDmg / tot, rank = rows.findIndex(r => r.me) + 1;
    const mult = killed ? 1 : .3;
    const gold = A.gainGold(Math.round(b.lv * 60 * (0.3 + share * 3) * mult) + 100);
    const exp = A.gainExp(A.needExp(Math.min(S.lv, b.lv)) * (0.15 + share * 1.2) * mult);
    let bossMat = 0;
    if (killed) { bossMat = rank === 1 ? 3 : rank <= 3 ? 2 : share >= .08 ? 1 : (rand() < .3 ? 1 : 0); if (bossMat) A.addMat(b.matId, bossMat); S.bossKills[R.i] = (S.bossKills[R.i] || 0) + 1; }
    const mi = Math.min(9, b.map + 1), extra = {}; const nx = Math.round((killed ? 3 : 1) + share * 10);
    for (let k = 0; k < nx; k++) { const id = A.MAPS[mi].matIds[7 + Math.floor(rand() * 3)]; extra[id] = (extra[id] || 0) + 1; A.addMat(id, 1); }
    if (killed && rand() < .5 + share) { S.cons.rune = (S.cons.rune || 0) + 1 + (rank === 1 ? 1 : 0); }
    A.save(); A.refreshTop(); A.audio(killed ? 'great' : 'fail'); if (killed && rank === 1) A.burst(6);
    A.modal(`<div class="result"><div class="h t" style="color:${killed ? 'var(--gold)' : 'var(--red)'}">${killed ? '레이드 성공!' : '보스가 살아남았어요…'}</div>
      <div style="width:120px;margin:0 auto;${killed ? 'filter:grayscale(1) opacity(.6)' : ''}">${A.bossSVG(b, 120)}</div>
      <p>내 기여도 <b style="color:var(--gold)">${(share * 100).toFixed(1)}%</b> · ${rank}등 / ${rows.length}명</p>
      <div class="card" style="text-align:left">
        <div>골드 +${fmt(gold)} · 경험치 +${fmt(exp)}</div>
        ${bossMat ? `<div class="row">${A.matSVG(A.MAT[b.matId], 26)} <b style="color:var(--gold)">${esc(A.MAT[b.matId].name)} ×${bossMat}</b></div>` : killed ? '<div class="muted">보스 재료는 기여도가 낮아 못 받았어요</div>' : ''}
        ${Object.entries(extra).map(([id, n]) => `<div class="row">${A.matSVG(A.MAT[id], 22)} ${esc(A.MAT[id].name)} ×${n}</div>`).join('')}
      </div><p class="muted">${killed ? '1등 보스재료 3개, 2~3등 2개, 기여도 8% 이상 1개' : '시간 안에 못 잡으면 보상이 30%만 나와요'}</p>
      <button class="btn gold" data-close style="width:100%">확인</button></div>`, () => { raidState = null; if (sub === 'raid') raid(); });
  }
})(window.A);
