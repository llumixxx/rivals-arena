// 허리띠 가계부 — 화면과 저장
(function () {
  const KEY = 'budget-save-v1';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const won = n => (n < 0 ? '-' : '') + Math.abs(Math.round(n)).toLocaleString('ko-KR') + '원';
  const man = n => Math.abs(n) >= 10000 ? (Math.round(n / 1000) / 10).toLocaleString('ko-KR') + '만원' : won(n);
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const CAT = Object.fromEntries(BD.CATS.map(c => [c.id, c]));
  const FOOD = BD.CATS.filter(c => c.food).map(c => c.id);
  const REC = Object.fromEntries(BD.RECIPES.map(r => [r.id, r]));
  const DEFAULT_DELIVERY = 18000;

  // ---------- 저장 ----------
  function blank() {
    return {
      v: 1, tx: [], learned: {}, home: {}, onboarded: false,
      settings: { budget: 1500000, foodBudget: 450000, deliveryGoal: 2, payday: 1, lunchOut: true, goals: ['절약'] },
      plan: null, bought: {},
    };
  }
  let S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY)) || blank(); } catch (e) { S = blank(); }
    const b = blank();
    S.settings = Object.assign(b.settings, S.settings || {});
    for (const k of ['tx', 'learned', 'home', 'bought']) S[k] = S[k] || b[k];
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('저장 공간이 부족해. 백업 후 정리해줘'); } }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function hash(s) { let h = 0; for (const c of String(s).replace(/\s+/g, '')) h = (h * 31 + c.charCodeAt(0)) | 0; return 'h' + (h >>> 0).toString(36); }

  // ---------- 기간 ----------
  let monthOffset = 0;
  function period(off = monthOffset) {
    const now = new Date(), pd = Math.min(Math.max(+S.settings.payday || 1, 1), 28);
    let y = now.getFullYear(), m = now.getMonth();
    if (now.getDate() < pd) m -= 1;
    m += off;
    const start = new Date(y, m, pd), end = new Date(y, m + 1, pd);
    return { start, end, label: pd === 1 ? `${start.getFullYear()}년 ${start.getMonth() + 1}월` : `${start.getMonth() + 1}/${pd} ~ ${end.getMonth() + 1}/${pd - 1}` };
  }
  const inP = (t, p) => t.at >= p.start.getTime() && t.at < p.end.getTime();
  // 지난달 '같은 시점까지' (이번 달이 진행 중이면 지난달도 같은 날수만큼만)
  function prevSame() {
    const p = period(), prev = period(monthOffset - 1);
    if (monthOffset !== 0) return { p: prev, same: false };
    const el = Date.now() - p.start.getTime();
    return { p: { start: prev.start, end: new Date(Math.min(prev.end.getTime(), prev.start.getTime() + el)) }, same: true };
  }
  const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return w + ((c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28) ? a : b); };
  function weekStart(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }

  // ---------- 거래 ----------
  function addTx(o) {
    const t = { id: uid(), at: o.at || Date.now(), amount: +o.amount, merchant: (o.merchant || '알 수 없음').trim(), card: o.card || '', src: o.src || 'manual', hash: o.hash || '' };
    t.cat = o.cat || BD.categorize(t.merchant, S.learned);
    S.tx.push(t);
    return t;
  }
  function addFromSms(raw) {
    const parts = BD.splitSms(raw), added = [], fails = [];
    for (const p of parts) {
      const h = hash(p);
      if (S.tx.some(t => t.hash === h)) { fails.push('이미 추가된 문자'); continue; }
      const r = BD.parseSms(p);
      if (!r.ok) { fails.push(r.why); continue; }
      added.push(addTx({ ...r, src: 'sms', hash: h }));
    }
    save();
    return { added, fails };
  }
  function avgDelivery() {
    const since = Date.now() - 60 * 86400000;
    const d = S.tx.filter(t => t.cat === '배달' && t.amount > 0 && t.at >= since);
    return d.length >= 2 ? d.reduce((a, t) => a + t.amount, 0) / d.length : DEFAULT_DELIVERY;
  }
  const sum = arr => arr.reduce((a, t) => a + t.amount, 0);
  function byCat(list) { const o = {}; for (const t of list) o[t.cat] = (o[t.cat] || 0) + t.amount; return o; }

  // ---------- 식단 ----------
  function goalScore(r) { const g = S.settings.goals.length ? S.settings.goals : ['절약']; return g.filter(x => r.tags.includes(x)).length; }
  function pickBest(pool, used, ingSet, n) {
    const out = [];
    const cand = pool.slice();
    while (out.length < n && cand.length) {
      cand.forEach(r => { r._s = goalScore(r) * 3 + r.ing.filter(i => ingSet.has(i)).length * 1.2 - (used.has(r.id) ? 6 : 0) + Math.random() * 2.2; });
      cand.sort((a, b) => b._s - a._s);
      const r = cand.shift();
      out.push(r.id); used.add(r.id); r.ing.forEach(i => ingSet.add(i));
    }
    return out;
  }
  function makePlan() {
    const ws = weekStart(), used = new Set(), ing = new Set();
    const dinners = BD.RECIPES.filter(r => r.slot === '저녁');
    const preps = pickBest(dinners.filter(r => r.prep), used, ing, 2);
    const others = pickBest(dinners.filter(r => !r.prep), used, ing, 6);
    const bf = pickBest(BD.RECIPES.filter(r => r.slot === '아침'), new Set(), ing, 2);
    const dinnerOrder = [preps[0], preps[1], preps[0], preps[1] || others[4], others[0], others[1], others[2]];
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(ws); d.setDate(ws.getDate() + i);
      const weekend = i >= 5;
      days.push({ date: ymd(d), 아침: bf[i % bf.length], 점심: weekend ? others[i === 5 ? 3 : 5] : (!S.settings.lunchOut ? others[(i + 3) % others.length] : null), 저녁: dinnerOrder[i] });
    }
    S.plan = { weekStart: ymd(ws), preps, days };
    S.bought = {};
    save();
  }
  function planIngredients() {
    if (!S.plan) return [];
    const map = new Map();
    for (const d of S.plan.days) for (const slot of ['아침', '점심', '저녁']) {
      const r = REC[d[slot]]; if (!r) continue;
      for (const i of r.ing) { if (!map.has(i)) map.set(i, new Set()); map.get(i).add(r.name.replace(/ \(.+\)/, '')); }
    }
    return [...map.entries()].map(([item, set]) => ({ item, for: [...set] }));
  }
  function weekMealCost() {
    if (!S.plan) return 0;
    const counted = new Set(); let c = 0;
    for (const d of S.plan.days) for (const slot of ['아침', '점심', '저녁']) {
      const r = REC[d[slot]]; if (!r) continue;
      if (r.prep) { if (!counted.has(r.id)) { counted.add(r.id); c += r.cost * 3; } } else c += r.cost;
    }
    return c;
  }
  const coupang = q => 'https://www.coupang.com/np/search?q=' + encodeURIComponent(q);

  // ---------- 분석 & 추천 ----------
  function insights() {
    const p = period(), ps = prevSame(), now = Date.now();
    const cur = S.tx.filter(t => inP(t, p)), last = S.tx.filter(t => inP(t, ps.p));
    const out = [];
    if (!cur.length) return [{ lv: 'info', icon: '📩', t: '결제 문자를 넣으면 여기서 분석해줄게', d: '아래 + 버튼으로 카드 결제 문자를 붙여넣거나, 설정에서 아이폰 자동 입력을 켜줘.' }];
    const isNow = monthOffset === 0;
    const total = sum(cur), food = sum(cur.filter(t => FOOD.includes(t.cat)));
    const daysAll = Math.round((p.end - p.start) / 86400000);
    const daysGone = isNow ? Math.max(1, Math.ceil((now - p.start) / 86400000)) : daysAll;
    const daysLeft = Math.max(0, daysAll - daysGone);

    // 식비 페이스
    if (isNow && S.settings.foodBudget > 0) {
      const proj = food / daysGone * daysAll;
      const left = S.settings.foodBudget - food;
      if (left < 0) out.push({ lv: 'bad', icon: '🚨', t: `식비 예산 ${man(-left)} 초과`, d: `남은 ${daysLeft}일은 식단 탭의 집밥 위주로 가자. 배달 한 번 참을 때마다 약 ${man(avgDelivery() - 1800)} 아껴.` });
      else if (proj > S.settings.foodBudget * 1.05) out.push({ lv: 'warn', icon: '📈', t: `이 속도면 월말 식비 ${man(proj)}`, d: `예산보다 ${man(proj - S.settings.foodBudget)} 많아. 남은 ${daysLeft}일 동안 하루 ${won(left / Math.max(daysLeft, 1))} 안으로 쓰면 맞출 수 있어.` });
      else out.push({ lv: 'good', icon: '👍', t: '식비 페이스 좋아', d: `이대로면 월말 식비 약 ${man(proj)}. 남은 식비 ${man(left)}, 하루 ${won(left / Math.max(daysLeft, 1))}까지 괜찮아.` });
    }

    // 배달
    const dl = cur.filter(t => t.cat === '배달' && t.amount > 0);
    if (dl.length) {
      const avg = sum(dl) / dl.length;
      const night = dl.filter(t => { const h = new Date(t.at).getHours(); return h >= 21 || h < 4; });
      out.push({ lv: dl.length >= S.settings.deliveryGoal * 4 ? 'warn' : 'info', icon: '🛵', t: `배달 ${dl.length}번, ${man(sum(dl))}`, d: `한 번에 평균 ${won(avg)}. 집밥 한 끼는 1,500~3,000원이라 배달 1번 = 집밥 약 ${Math.round(avg / 2000)}끼야.` });
      if (night.length >= 2 && night.length / dl.length >= 0.4) out.push({ lv: 'warn', icon: '🌙', t: `배달의 ${Math.round(night.length / dl.length * 100)}%가 밤 9시 이후`, d: `야식이 새는 구멍이야. 식단 탭 '야식 땡길 때' 메뉴(떡볶이·만두·라면)를 미리 사두면 1/5 가격으로 막을 수 있어.` });
      const wk = weekStart().getTime();
      const thisWeek = S.tx.filter(t => t.cat === '배달' && t.amount > 0 && t.at >= wk).length;
      if (isNow && thisWeek > S.settings.deliveryGoal) out.push({ lv: 'bad', icon: '⛔', t: `이번 주 배달 ${thisWeek}번 (목표 ${S.settings.deliveryGoal}번)`, d: '이번 주는 여기서 끊자. 냉동실에 만들어둔 거 있으면 그걸로!' });
    }

    // 편의점
    const cv = cur.filter(t => t.cat === '편의점' && t.amount > 0);
    if (cv.length >= 6) out.push({ lv: 'warn', icon: '🏪', t: `편의점 ${cv.length}번, ${man(sum(cv))}`, d: `자잘하게 새는 돈이야. 음료·간식은 장볼 때 대용량으로 사두면 절반 가격 정도로 줄어.` });

    // 카페
    const cf = cur.filter(t => t.cat === '카페' && t.amount > 0);
    if (cf.length >= 6) { const a = sum(cf) / cf.length; out.push({ lv: 'info', icon: '☕', t: `카페 ${cf.length}번, ${man(sum(cf))}`, d: `주 2번만 줄여도 한 달에 약 ${man(a * 8)} 아껴. 회사에 드립백 두는 것도 방법.` }); }

    // 장보기 vs 배달·외식
    const groc = sum(cur.filter(t => t.cat === '장보기')), outEat = sum(cur.filter(t => t.cat === '배달' || t.cat === '외식'));
    if (outEat > 0 && groc < outEat * 0.4) out.push({ lv: 'info', icon: '🛒', t: '장보기보다 사 먹는 돈이 훨씬 많아', d: `배달·외식 ${man(outEat)} vs 장보기 ${man(groc)}. 주말에 식단 탭 장보기 리스트로 한 번에 사두자.` });

    // 구독
    const subs = {};
    S.tx.filter(t => t.cat === '구독' && t.amount > 0 && t.at > now - 70 * 86400000).forEach(t => { subs[t.merchant] = t.amount; });
    const sk = Object.keys(subs);
    if (sk.length >= 2) out.push({ lv: 'info', icon: '📺', t: `구독 ${sk.length}개, 월 약 ${man(Object.values(subs).reduce((a, b) => a + b, 0))}`, d: `${sk.slice(0, 5).join(', ')}. 한 달 안 쓴 건 해지해도 티 안 나.` });

    // 지난달 대비 가장 늘어난 분류
    if (last.length) {
      const a = byCat(cur), b = byCat(last);
      let best = null;
      for (const c of Object.keys(a)) { const diff = a[c] - (b[c] || 0); if (diff > 20000 && (!best || diff > best.diff)) best = { c, diff }; }
      if (best) out.push({ lv: 'warn', icon: CAT[best.c]?.icon || '📈', t: `${josa(best.c, '이', '가')} 지난달${ps.same ? ' 이맘때' : ''}보다 ${man(best.diff)} 더 나갔어`, d: '분류별에서 눌러보면 어디서 썼는지 보여.' });
    }

    // 집밥 절약
    const saved = homeSaved(p);
    if (saved > 0) out.push({ lv: 'good', icon: '🍚', t: `집밥으로 ${man(saved)} 아꼈어`, d: '배달 평균 가격과 집밥 재료비 차이로 계산했어.' });

    // 전체 예산
    if (isNow && S.settings.budget > 0 && total > S.settings.budget) out.push({ lv: 'bad', icon: '💸', t: `전체 예산 ${man(total - S.settings.budget)} 초과`, d: '분류별로 보면 어디서 넘쳤는지 바로 보여.' });
    const order = { bad: 0, warn: 1, good: 2, info: 3 };
    return out.sort((a, b) => order[a.lv] - order[b.lv]);
  }
  function homeSaved(p) {
    const avg = avgDelivery(); let s = 0;
    for (const [date, v] of Object.entries(S.home)) {
      if (!v) continue;
      const d = new Date(date + 'T19:00:00').getTime();
      if (d < p.start.getTime() || d >= p.end.getTime()) continue;
      const cost = REC[v === true ? '' : v]?.cost || 2000;
      s += Math.max(0, avg - cost);
    }
    return s;
  }

  // ---------- 화면 공통 ----------
  let tab = 'home', filter = '전체';
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 2600);
  }
  function sheet(html, onMount) {
    const bg = $('#sheet'); $('#sheetBody').innerHTML = html; bg.classList.add('on');
    document.body.style.overflow = 'hidden';
    onMount && onMount($('#sheetBody'));
  }
  function closeSheet() { $('#sheet').classList.remove('on'); document.body.style.overflow = ''; }
  function bar(v, max, color) { const p = max > 0 ? Math.min(100, v / max * 100) : 0; return `<div class="bar"><i style="width:${p}%;background:${color}"></i></div>`; }
  const catOpts = sel => BD.CATS.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${c.icon} ${c.id}</option>`).join('');

  function render() {
    $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $('#fab').style.display = tab === 'home' || tab === 'list' ? '' : 'none';
    const v = $('#view');
    v.innerHTML = tab === 'home' ? viewHome() : tab === 'list' ? viewList() : tab === 'meal' ? viewMeal() : viewSet();
    bindView(v);
  }

  // ---------- 홈 ----------
  function viewHome() {
    const p = period(), ps = prevSame();
    const cur = S.tx.filter(t => inP(t, p)), last = S.tx.filter(t => inP(t, ps.p));
    const total = sum(cur), food = sum(cur.filter(t => FOOD.includes(t.cat)));
    const bc = byCat(cur), lc = byCat(last);
    const cats = Object.entries(bc).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const maxC = cats[0]?.[1] || 1;
    const wk = weekStart().getTime();
    const weekDl = S.tx.filter(t => t.cat === '배달' && t.amount > 0 && t.at >= wk);
    const goal = S.settings.deliveryGoal;
    const shops = {};
    cur.forEach(t => { const k = t.merchant.replace(/\s+\S*점$/, ''); shops[k] = shops[k] || { n: 0, a: 0, cat: t.cat }; shops[k].n++; shops[k].a += t.amount; });
    const top = Object.entries(shops).sort((a, b) => b[1].a - a[1].a).slice(0, 5);
    const ins = insights();
    const saved = homeSaved(p);
    const overB = total > S.settings.budget, overF = food > S.settings.foodBudget;
    return `
    <div class="month"><button data-m="-1">‹</button><b>${esc(p.label)}</b><button data-m="1" ${monthOffset >= 0 ? 'disabled' : ''}>›</button></div>
    <section class="card hero">
      <div class="lbl">이번 달 쓴 돈</div>
      <div class="big ${overB ? 'red' : ''}">${won(total)}</div>
      ${bar(total, S.settings.budget, overB ? 'var(--bad)' : 'var(--acc)')}
      <div class="row sub"><span>예산 ${man(S.settings.budget)}</span><span>${overB ? '초과 ' + man(total - S.settings.budget) : '남음 ' + man(S.settings.budget - total)}</span></div>
    </section>
    <div class="grid2">
      <section class="card">
        <div class="lbl">🍽️ 식비</div>
        <div class="mid ${overF ? 'red' : ''}">${man(food)}</div>
        ${bar(food, S.settings.foodBudget, overF ? 'var(--bad)' : '#22c55e')}
        <div class="sub">예산 ${man(S.settings.foodBudget)}</div>
      </section>
      <section class="card">
        <div class="lbl">🛵 이번 주 배달</div>
        <div class="mid ${weekDl.length > goal ? 'red' : ''}">${weekDl.length}<small> / ${goal}번</small></div>
        <div class="dots">${Array.from({ length: Math.max(goal, weekDl.length) }, (_, i) => `<i class="${i < weekDl.length ? (i < goal ? 'on' : 'over') : ''}"></i>`).join('')}</div>
        <div class="sub">${weekDl.length ? man(sum(weekDl)) : '아직 0원 👏'}</div>
      </section>
    </div>
    ${saved > 0 ? `<section class="card saved">🍚 집밥으로 아낀 돈 <b>${won(saved)}</b></section>` : ''}
    <h3>분석 & 추천</h3>
    <div class="ins">${ins.map(i => `<div class="in ${i.lv}"><span>${i.icon}</span><div><b>${esc(i.t)}</b>${i.d ? `<p>${esc(i.d)}</p>` : ''}</div></div>`).join('')}</div>
    ${cats.length ? `<h3>분류별</h3><section class="card">
      ${cats.map(([c, v]) => { const d = v - (lc[c] || 0); return `<div class="catrow" data-cat="${esc(c)}"><span class="ci">${CAT[c]?.icon || '📦'}</span><div class="cm"><div class="row"><span>${esc(c)}</span><b>${won(v)}</b></div>${bar(v, maxC, CAT[c]?.color || '#94a3b8')}${last.length ? `<small class="${d > 0 ? 'up' : 'down'}">지난달${ps.same ? ' 이맘때' : ''}보다 ${d > 0 ? '+' : ''}${man(d)}</small>` : ''}</div></div>`; }).join('')}
    </section>` : ''}
    ${top.length ? `<h3>많이 쓴 곳</h3><section class="card">${top.map(([k, o], i) => `<div class="row shop"><span>${i + 1}. ${CAT[o.cat]?.icon || ''} ${esc(k)} <small>${o.n}번</small></span><b>${won(o.a)}</b></div>`).join('')}</section>` : ''}
    <div class="sp"></div>`;
  }

  // ---------- 내역 ----------
  function viewList() {
    const p = period();
    let list = S.tx.filter(t => inP(t, p));
    const cats = ['전체', '식비', ...BD.CATS.map(c => c.id).filter(c => list.some(t => t.cat === c))];
    if (filter === '식비') list = list.filter(t => FOOD.includes(t.cat));
    else if (filter !== '전체') list = list.filter(t => t.cat === filter);
    list.sort((a, b) => b.at - a.at);
    const groups = {};
    list.forEach(t => { const k = ymd(new Date(t.at)); (groups[k] = groups[k] || []).push(t); });
    return `
    <div class="month"><button data-m="-1">‹</button><b>${esc(p.label)}</b><button data-m="1" ${monthOffset >= 0 ? 'disabled' : ''}>›</button></div>
    <div class="chips">${cats.map(c => `<button class="chip ${filter === c ? 'on' : ''}" data-f="${esc(c)}">${c === '전체' ? '전체' : c === '식비' ? '🍽️ 식비' : (CAT[c].icon + ' ' + c)}</button>`).join('')}</div>
    <div class="row sub" style="padding:0 4px 8px"><span>${list.length}건</span><b>${won(sum(list))}</b></div>
    ${list.length ? Object.entries(groups).map(([d, ts]) => { const dt = new Date(d + 'T00:00:00'); return `
      <div class="day"><div class="row dh"><span>${dt.getMonth() + 1}월 ${dt.getDate()}일 (${DAYS[dt.getDay()]})</span><span>${won(sum(ts))}</span></div>
      ${ts.map(t => { const tm = new Date(t.at); return `<button class="tx" data-id="${t.id}"><span class="ci" style="background:${CAT[t.cat]?.color || '#94a3b8'}22">${CAT[t.cat]?.icon || '📦'}</span><span class="tm"><b>${esc(t.merchant)}</b><small>${pad(tm.getHours())}:${pad(tm.getMinutes())} · ${esc(t.cat)}${t.card ? ' · ' + esc(t.card) : ''}</small></span><b class="${t.amount < 0 ? 'blue' : ''}">${t.amount < 0 ? '취소 ' : ''}${won(t.amount)}</b></button>`; }).join('')}</div>`; }).join('')
      : `<div class="empty">아직 내역이 없어.<br>아래 <b>＋</b> 버튼으로 결제 문자를 붙여넣어 봐.</div>`}
    <div class="sp"></div>`;
  }

  // ---------- 식단 ----------
  function viewMeal() {
    if (!S.plan || S.plan.weekStart !== ymd(weekStart())) makePlan();
    const today = ymd(new Date());
    const ings = planIngredients();
    const cost = weekMealCost(), avg = avgDelivery();
    const dinnersAsDelivery = 7 * avg;
    const goals = ['절약', '건강', '가볍게'];
    const meal = (id, slot, date) => { const r = REC[id]; if (!r) return ''; return `<button class="meal" data-r="${r.id}" data-slot="${slot}" data-date="${date}"><span class="ms">${slot}</span><span class="mi">${r.icon}</span><span class="mn">${esc(r.name)}</span><small>${r.min}분</small></button>`; };
    return `
    <section class="card">
      <div class="lbl">식단 목표</div>
      <div class="chips nowrap">${goals.map(g => `<button class="chip ${S.settings.goals.includes(g) ? 'on' : ''}" data-goal="${g}">${g === '절약' ? '💰' : g === '건강' ? '🥦' : '🪶'} ${g}</button>`).join('')}</div>
      <label class="tog"><input type="checkbox" id="lunchOut" ${S.settings.lunchOut ? 'checked' : ''}> 평일 점심은 회사에서 먹어</label>
      <div class="row cmp"><div><small>이번 주 재료비(예상)</small><b class="green">${man(cost)}</b></div><div><small>저녁 7번 배달하면</small><b class="red">${man(dinnersAsDelivery)}</b></div></div>
      <button class="btn ghost" id="regen">🔄 식단 새로 짜기</button>
    </section>
    <h3>🥡 주말에 미리 만들어두기</h3>
    <section class="card prep">${S.plan.preps.map(id => REC[id]).filter(Boolean).map(r => `<button class="meal" data-r="${r.id}"><span class="mi">${r.icon}</span><span class="mn">${esc(r.name)}</span><small>${r.min}분</small></button>`).join('')}
      <p class="sub">일요일에 두 가지 해서 통에 나눠 두면 평일 저녁은 데우기만 하면 돼.</p></section>
    <h3>📅 이번 주 식단</h3>
    ${S.plan.days.map(d => { const dt = new Date(d.date + 'T00:00:00'); const past = d.date <= today; const done = S.home[d.date]; return `
      <section class="card dayc ${d.date === today ? 'today' : ''}">
        <div class="row dh"><b>${dt.getMonth() + 1}/${dt.getDate()} (${DAYS[dt.getDay()]})${d.date === today ? ' · 오늘' : ''}</b>
          ${past ? `<button class="homebtn ${done ? 'on' : ''}" data-home="${d.date}" data-rid="${d.저녁}">${done ? '✅ 집밥 먹음' : '집밥 먹었어?'}</button>` : ''}</div>
        ${meal(d.아침, '아침', d.date)}${d.점심 ? meal(d.점심, '점심', d.date) : ''}${meal(d.저녁, '저녁', d.date)}
      </section>`; }).join('')}
    <h3>🌙 야식 땡길 때 (배달 대신)</h3>
    <section class="card prep">${BD.RECIPES.filter(r => r.slot === '야식').map(r => `<button class="meal" data-r="${r.id}"><span class="mi">${r.icon}</span><span class="mn">${esc(r.name)}</span><small>약 ${won(r.cost)}</small></button>`).join('')}</section>
    <h3>🛒 장보기 리스트 <small class="sub">눌러서 쿠팡에서 찾기</small></h3>
    <section class="card shop-list">
      ${ings.map(o => `<div class="shopi ${S.bought[o.item] ? 'done' : ''}"><input type="checkbox" data-buy="${esc(o.item)}" ${S.bought[o.item] ? 'checked' : ''}><a href="${coupang(o.item)}" target="_blank" rel="noopener"><b>${esc(o.item)}</b><small>${esc(o.for.slice(0, 3).join(', '))}</small></a><span class="go">쿠팡 ›</span></div>`).join('')}
      <details><summary>기본 양념 (집에 없을 때만)</summary>${BD.PANTRY.map(p => `<div class="shopi"><span></span><a href="${coupang(p)}" target="_blank" rel="noopener"><b>${p}</b></a><span class="go">쿠팡 ›</span></div>`).join('')}</details>
      ${ings.length && ings.every(o => S.bought[o.item]) ? '<p class="sub center">장보기 끝! 🎉</p>' : ''}
    </section>
    <div class="sp"></div>`;
  }
  function recipeSheet(id, slot, date) {
    const r = REC[id]; if (!r) return;
    sheet(`<div class="rh"><span class="big2">${r.icon}</span><div><h2>${esc(r.name)}</h2><p class="sub">${r.min}분 · 1인분 약 ${won(r.cost)}${r.tags.length ? ' · ' + r.tags.join(' · ') : ''}</p></div></div>
      <h4>재료</h4><div class="chips">${r.ing.map(i => `<a class="chip" href="${coupang(i)}" target="_blank" rel="noopener">${esc(i)} ›</a>`).join('')}</div>
      <h4>만드는 법</h4><ol class="steps">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      ${slot && date ? `<button class="btn ghost" id="swap">🔄 다른 메뉴로 바꾸기</button>` : ''}
      <button class="btn" id="close">닫기</button>`, el => {
      $('#close', el).onclick = closeSheet;
      const sw = $('#swap', el);
      if (sw) sw.onclick = () => {
        const d = S.plan.days.find(x => x.date === date);
        const pool = BD.RECIPES.filter(x => x.slot === (slot === '점심' ? '저녁' : slot) && x.id !== d[slot]);
        pool.sort((a, b) => goalScore(b) - goalScore(a) + (Math.random() - 0.5) * 2);
        d[slot] = pool[0].id; save(); closeSheet(); render(); toast(`${pool[0].name}(으)로 바꿨어`);
      };
    });
  }

  // ---------- 설정 ----------
  function viewSet() {
    const base = location.origin + location.pathname;
    return `
    <h3>예산</h3>
    <section class="card form">
      <label>한 달 전체 예산<input type="number" inputmode="numeric" id="sBudget" value="${S.settings.budget}"></label>
      <label>한 달 식비 예산<input type="number" inputmode="numeric" id="sFood" value="${S.settings.foodBudget}"></label>
      <label>일주일 배달 목표 (번)<input type="number" inputmode="numeric" id="sGoal" value="${S.settings.deliveryGoal}"></label>
      <label>월 시작일 (월급날)<input type="number" inputmode="numeric" id="sPay" min="1" max="28" value="${S.settings.payday}"></label>
      <button class="btn" id="saveSet">저장</button>
    </section>
    <h3>📱 아이폰 결제 문자 자동 입력</h3>
    <section class="card guide">
      <p>카드 결제 문자가 오면 단축어가 이 앱을 열어서 자동으로 추가해. 한 번만 설정하면 돼.</p>
      <ol>
        <li><b>단축어</b> 앱 → 아래 <b>자동화</b> → 오른쪽 위 <b>＋</b></li>
        <li><b>메시지</b> 선택 → <b>메시지 내용에 포함</b>: <code>승인</code> 입력 → <b>즉시 실행</b> 선택 → 다음</li>
        <li><b>새로운 빈 자동화</b> → 동작 추가에서 <b>URL 인코딩</b> 검색해서 추가 (입력이 <b>단축어 입력</b>, 그러니까 메시지 내용으로 돼 있는지 확인)</li>
        <li><b>URL</b> 동작 추가 → 아래 주소를 붙여넣고, 맨 끝에 <b>URL 인코딩된 텍스트</b> 변수를 넣기<br><div class="copy"><code id="sc">${esc(base)}?sms=</code><button class="chip" id="copySc">복사</button></div></li>
        <li><b>URL 열기</b> 동작 추가 → 완료</li>
      </ol>
      <p class="sub">⚠️ 단축어는 <b>사파리</b>로 열어. 그래서 이 앱도 홈 화면 아이콘 말고 <b>사파리 즐겨찾기</b>로 쓰는 게 좋아. 홈 화면 앱은 저장 공간이 따로라 내역이 안 보여.<br>체크카드 출금 문자도 받으려면 자동화를 하나 더 만들고 포함 단어를 <code>출금</code>으로 해.</p>
    </section>
    <h3>백업</h3>
    <section class="card form">
      <p class="sub">내역은 이 폰 사파리에만 저장돼. 가끔 백업해 두면 안전해.</p>
      <div class="row gap"><button class="btn ghost" id="exp">📤 백업 복사</button><button class="btn ghost" id="imp">📥 백업 붙여넣기</button></div>
    </section>
    <h3>기타</h3>
    <section class="card form">
      <button class="btn ghost" id="demo">🧪 예시 데이터 넣어보기</button>
      <button class="btn ghost danger" id="wipe">🗑️ 전체 삭제</button>
      <p class="sub center">허리띠 가계부 · 데이터는 서버로 안 보내고 이 기기에만 저장돼</p>
    </section>
    <div class="sp"></div>`;
  }

  // ---------- 입력 시트 ----------
  function addSheet(mode = 'sms') {
    const now = new Date(); now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    sheet(`<div class="seg"><button class="${mode === 'sms' ? 'on' : ''}" data-mode="sms">📩 결제 문자</button><button class="${mode === 'manual' ? 'on' : ''}" data-mode="manual">✍️ 직접 입력</button></div>
    ${mode === 'sms' ? `
      <textarea id="smsIn" rows="6" placeholder="카드 결제 문자를 붙여넣어줘. 여러 개를 한 번에 넣어도 돼."></textarea>
      <div class="row gap"><button class="btn ghost" id="paste">📋 붙여넣기</button><button class="btn" id="smsAdd">추가</button></div>
      <div id="preview"></div>` : `
      <div class="form">
        <label>금액<input type="number" inputmode="numeric" id="mAmt" placeholder="12000"></label>
        <label>어디서<input id="mMer" placeholder="예: 배달의민족"></label>
        <label>분류<select id="mCat">${catOpts('기타')}</select></label>
        <label>언제<input type="datetime-local" id="mAt" value="${now.toISOString().slice(0, 16)}"></label>
        <button class="btn" id="mAdd">추가</button>
      </div>`}
    <button class="btn ghost" id="close">닫기</button>`, el => {
      $$('[data-mode]', el).forEach(b => b.onclick = () => addSheet(b.dataset.mode));
      $('#close', el).onclick = closeSheet;
      if (mode === 'sms') {
        const ta = $('#smsIn', el), pv = $('#preview', el);
        const prev = () => {
          const parts = BD.splitSms(ta.value);
          pv.innerHTML = parts.map(p => { const r = BD.parseSms(p); return r.ok ? `<div class="pv ok">${CAT[BD.categorize(r.merchant, S.learned)]?.icon} <b>${esc(r.merchant)}</b> ${won(r.amount)}</div>` : `<div class="pv no">⚠️ ${esc(r.why)}</div>`; }).join('');
        };
        ta.oninput = prev;
        $('#paste', el).onclick = async () => { try { ta.value = await navigator.clipboard.readText(); prev(); } catch (e) { toast('길게 눌러서 직접 붙여넣어줘'); ta.focus(); } };
        $('#smsAdd', el).onclick = () => {
          const { added, fails } = addFromSms(ta.value);
          if (!added.length) { toast(fails[0] || '인식된 결제가 없어'); return; }
          closeSheet(); tab = 'list'; filter = '전체'; monthOffset = 0; render();
          toast(`${added.length}건 추가했어${fails.length ? ` (${fails.length}건은 제외)` : ''}`);
        };
      } else {
        $('#mMer', el).oninput = e => { $('#mCat', el).value = BD.categorize(e.target.value, S.learned); };
        $('#mAdd', el).onclick = () => {
          const a = +$('#mAmt', el).value; if (!a) { toast('금액을 넣어줘'); return; }
          const at = new Date($('#mAt', el).value).getTime() || Date.now();
          addTx({ amount: a, merchant: $('#mMer', el).value || '직접 입력', cat: $('#mCat', el).value, at });
          save(); closeSheet(); render(); toast('추가했어');
        };
      }
    });
  }
  function editSheet(id) {
    const t = S.tx.find(x => x.id === id); if (!t) return;
    const d = new Date(t.at); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    sheet(`<h2>내역 수정</h2><div class="form">
      <label>금액<input type="number" inputmode="numeric" id="eAmt" value="${t.amount}"></label>
      <label>어디서<input id="eMer" value="${esc(t.merchant)}"></label>
      <label>분류<select id="eCat">${catOpts(t.cat)}</select></label>
      <label class="tog"><input type="checkbox" id="eLearn" checked> 이 가게는 앞으로도 이 분류로</label>
      <label>언제<input type="datetime-local" id="eAt" value="${d.toISOString().slice(0, 16)}"></label>
      <button class="btn" id="eSave">저장</button>
      <button class="btn ghost danger" id="eDel">삭제</button>
      <button class="btn ghost" id="close">닫기</button></div>`, el => {
      $('#close', el).onclick = closeSheet;
      $('#eSave', el).onclick = () => {
        t.amount = +$('#eAmt', el).value || t.amount;
        t.merchant = $('#eMer', el).value.trim() || t.merchant;
        const nc = $('#eCat', el).value;
        if ($('#eLearn', el).checked && nc !== t.cat) {
          S.learned[t.merchant] = nc;
          S.tx.forEach(x => { if (x.merchant === t.merchant) x.cat = nc; });
        }
        t.cat = nc;
        t.at = new Date($('#eAt', el).value).getTime() || t.at;
        save(); closeSheet(); render(); toast('저장했어');
      };
      $('#eDel', el).onclick = () => {
        if (!$('#eDel', el).dataset.sure) { $('#eDel', el).dataset.sure = 1; $('#eDel', el).textContent = '정말 삭제할까? 한 번 더 눌러줘'; return; }
        S.tx = S.tx.filter(x => x.id !== id); save(); closeSheet(); render(); toast('삭제했어');
      };
    });
  }

  // ---------- 이벤트 ----------
  function bindView(v) {
    $$('[data-m]', v).forEach(b => b.onclick = () => { monthOffset = Math.min(0, monthOffset + +b.dataset.m); render(); });
    $$('[data-f]', v).forEach(b => b.onclick = () => { filter = b.dataset.f; render(); });
    $$('.tx', v).forEach(b => b.onclick = () => editSheet(b.dataset.id));
    $$('.catrow', v).forEach(b => b.onclick = () => { filter = b.dataset.cat; tab = 'list'; render(); window.scrollTo(0, 0); });
    $$('[data-goal]', v).forEach(b => b.onclick = () => {
      const g = b.dataset.goal, gs = S.settings.goals;
      S.settings.goals = gs.includes(g) ? gs.filter(x => x !== g) : [...gs, g];
      if (!S.settings.goals.length) S.settings.goals = ['절약'];
      makePlan(); render(); toast('목표에 맞게 식단을 다시 짰어');
    });
    const lo = $('#lunchOut', v); if (lo) lo.onchange = () => { S.settings.lunchOut = lo.checked; makePlan(); render(); };
    const rg = $('#regen', v); if (rg) rg.onclick = () => { makePlan(); render(); toast('새 식단 나왔어'); };
    $$('.meal', v).forEach(b => b.onclick = () => recipeSheet(b.dataset.r, b.dataset.slot, b.dataset.date));
    $$('[data-home]', v).forEach(b => b.onclick = () => {
      const k = b.dataset.home;
      if (S.home[k]) delete S.home[k]; else S.home[k] = b.dataset.rid || true;
      save(); render();
      if (S.home[k]) toast(`잘했어! 약 ${won(Math.max(0, avgDelivery() - (REC[b.dataset.rid]?.cost || 2000)))} 아낀 거야`);
    });
    $$('[data-buy]', v).forEach(c => c.onchange = () => { S.bought[c.dataset.buy] = c.checked; save(); c.closest('.shopi').classList.toggle('done', c.checked); });
    const ss = $('#saveSet', v); if (ss) ss.onclick = () => {
      S.settings.budget = Math.max(0, +$('#sBudget').value || 0);
      S.settings.foodBudget = Math.max(0, +$('#sFood').value || 0);
      S.settings.deliveryGoal = Math.max(0, Math.round(+$('#sGoal').value || 0));
      S.settings.payday = Math.min(28, Math.max(1, Math.round(+$('#sPay').value || 1)));
      save(); toast('저장했어');
    };
    const cs = $('#copySc', v); if (cs) cs.onclick = () => copy($('#sc').textContent, '주소 복사했어');
    const ex = $('#exp', v); if (ex) ex.onclick = () => copy(JSON.stringify(S), `백업 ${S.tx.length}건 복사했어. 메모 앱에 붙여 둬`);
    const im = $('#imp', v); if (im) im.onclick = () => sheet(`<h2>백업 붙여넣기</h2><textarea id="impT" rows="8" placeholder="백업한 내용을 붙여넣어줘"></textarea><p class="sub">지금 내역은 백업 내용으로 바뀌어.</p><button class="btn" id="impGo">불러오기</button><button class="btn ghost" id="close">닫기</button>`, el => {
      $('#close', el).onclick = closeSheet;
      $('#impGo', el).onclick = () => {
        try { const o = JSON.parse($('#impT', el).value); if (!Array.isArray(o.tx)) throw 0; localStorage.setItem(KEY, JSON.stringify(o)); load(); closeSheet(); render(); toast(`${S.tx.length}건 불러왔어`); }
        catch (e) { toast('백업 형식이 아니야'); }
      };
    });
    const dm = $('#demo', v); if (dm) dm.onclick = () => { demo(); tab = 'home'; render(); toast('예시 데이터 넣었어. 설정에서 전체 삭제로 지울 수 있어'); };
    const wp = $('#wipe', v); if (wp) wp.onclick = () => {
      if (!wp.dataset.sure) { wp.dataset.sure = 1; wp.textContent = '정말 다 지울까? 한 번 더 눌러줘'; return; }
      const st = S.settings; S = blank(); S.settings = st; S.onboarded = true; save(); render(); toast('다 지웠어');
    };
  }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg); }
    catch (e) { sheet(`<h2>직접 복사해줘</h2><textarea rows="8" readonly>${esc(text)}</textarea><button class="btn" id="close">닫기</button>`, el => { $('textarea', el).select(); $('#close', el).onclick = closeSheet; }); }
  }

  function demo() {
    const shops = [['배달의민족', 21000, 21], ['쿠팡이츠', 18500, 22], ['요기요', 24000, 20], ['스타벅스 역삼점', 6300, 9], ['메가MGC커피', 2000, 13], ['GS25 역삼점', 4200, 23], ['CU 강남점', 3100, 8], ['이마트 역삼점', 52000, 15], ['김밥천국', 7000, 12], ['교촌치킨', 23000, 19], ['카카오T', 9800, 23], ['넷플릭스', 13500, 10], ['유튜브프리미엄', 14900, 10], ['올리브영', 28000, 18], ['TESLA 슈퍼차저', 38000, 11]];
    const now = new Date();
    for (let i = 0; i < 40; i++) {
      for (let k = 0; k < 2; k++) {
        if (Math.random() < 0.35) continue;
        const s = shops[Math.floor(Math.random() * shops.length)];
        if ((s[0] === '넷플릭스' || s[0] === '유튜브프리미엄') && i % 30) continue;
        const d = new Date(now); d.setDate(now.getDate() - i); d.setHours(s[2], Math.floor(Math.random() * 60));
        if (d > now) continue;
        addTx({ amount: Math.round(s[1] * (0.8 + Math.random() * 0.4) / 100) * 100, merchant: s[0], at: d.getTime(), card: '현대', src: 'demo' });
      }
    }
    S.onboarded = true; save();
  }

  function onboard() {
    sheet(`<div class="center"><div class="big2">🪢</div><h2>허리띠 가계부</h2><p class="sub">결제 문자만 넣으면 알아서 분류하고, 어디서 새는지 알려줄게.</p></div>
      <div class="form">
        <label>한 달 전체 예산<input type="number" inputmode="numeric" id="oB" value="${S.settings.budget}"></label>
        <label>한 달 식비 예산<input type="number" inputmode="numeric" id="oF" value="${S.settings.foodBudget}"></label>
        <label>일주일 배달 목표 (번)<input type="number" inputmode="numeric" id="oG" value="${S.settings.deliveryGoal}"></label>
        <button class="btn" id="oGo">시작하기</button>
        <button class="btn ghost" id="oDemo">🧪 예시 데이터로 구경하기</button>
      </div>`, el => {
      const fin = () => {
        S.settings.budget = +$('#oB', el).value || S.settings.budget;
        S.settings.foodBudget = +$('#oF', el).value || S.settings.foodBudget;
        S.settings.deliveryGoal = Math.round(+$('#oG', el).value || S.settings.deliveryGoal);
        S.onboarded = true; save();
      };
      $('#oGo', el).onclick = () => { fin(); closeSheet(); render(); };
      $('#oDemo', el).onclick = () => { fin(); demo(); closeSheet(); render(); };
    });
  }

  // ---------- 시작 ----------
  function handleUrl() {
    const q = new URLSearchParams(location.search);
    const sms = q.get('sms');
    if (sms == null) return;
    history.replaceState(null, '', location.pathname);
    if (!S.onboarded) { S.onboarded = true; }
    const { added, fails } = addFromSms(sms);
    tab = 'list'; filter = '전체'; monthOffset = 0;
    setTimeout(() => {
      if (added.length) toast(`✅ ${added.map(t => `${t.merchant} ${won(t.amount)}`).join(', ')} 추가`);
      else toast(`⚠️ ${fails[0] || '결제를 못 찾았어'}`);
    }, 50);
  }

  load();
  $$('.tabbar button').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); window.scrollTo(0, 0); });
  $('#fab').onclick = () => addSheet('sms');
  $('#sheet').onclick = e => { if (e.target.id === 'sheet') closeSheet(); };
  handleUrl();
  render();
  if (!S.onboarded) onboard();
  window.__BD = { get S() { return S; }, render, addFromSms, makePlan, insights };
})();
