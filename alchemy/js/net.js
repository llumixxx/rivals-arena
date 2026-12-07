/* 온라인: PeerJS로 서버 없이 접속. 먼저 들어온 사람이 '광장 호스트'가 되어 메시지를 중계한다.
   호스트가 나가면 남은 사람 중 한 명이 새 호스트가 된다. */
(function (A) {
  'use strict';
  const CFG = Object.assign({ debug: 0 }, window.NET_CFG || {});
  const PREFIX = (window.NET_PREFIX || 'alchworld-v2-');
  const MAXP = 24;
  const N = A.Net = { state: 'off', isHost: false, sid: null, players: new Map(), plaza: 1, err: '' };
  let lastHb = 0, peer = null, hostPeer = null, hostConn = null, conns = new Map(), posT = 0, lastPos = '', retryT = null, joinT = null, pendingJoin = false;
  const queue22 = []; // 호스트만 사용
  const plazaId = n => PREFIX + 'plaza-' + n;
  const emit = (...a) => A.emit(...a);
  const profile = () => { const s = A.snapshot(); return { sid: N.sid, name: s.name, lv: s.lv, look: s.look, power: s.power, rating: s.rating, title: s.title, tg: s.tg }; };

  N.available = () => typeof window.Peer === 'function';
  N.connect = function () {
    if (!N.available()) { N.state = 'off'; N.err = '온라인 모듈을 불러오지 못했어요'; emit('net'); return; }
    N.disconnect(true);
    N.state = 'connecting'; N.err = ''; emit('net');
    N.sid = A.S.pid + Math.random().toString(36).slice(2, 6);
    try { peer = new window.Peer(PREFIX + 'u-' + N.sid, CFG); } catch (e) { fail('접속 실패'); return; }
    peer.on('open', () => tryJoin(N.plaza));
    peer.on('error', err => {
      if (err.type === 'peer-unavailable' && pendingJoin) { pendingJoin = false; clearTimeout(joinT); becomeHost(N.plaza); }
      else if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error' || err.type === 'unavailable-id') { if (N.state !== 'on') fail('온라인 서버에 연결할 수 없어요'); }
    });
  };
  function fail(msg) { N.state = 'off'; N.err = msg; emit('net'); }
  function tryJoin(n) {
    pendingJoin = true;
    const c = peer.connect(plazaId(n), { reliable: true, serialization: 'json' });
    clearTimeout(joinT);
    joinT = setTimeout(() => { if (pendingJoin) { pendingJoin = false; try { c.close(); } catch (e) { } becomeHost(n); } }, 6000);
    c.on('open', () => { pendingJoin = false; clearTimeout(joinT); hostConn = c; N.isHost = false; lastHb = performance.now(); c.send({ t: 'hello', p: profile() }); });
    c.on('data', d => { lastHb = performance.now(); if (d && d.t === 'full') { try { c.close(); } catch (e) { } hostConn = null; N.plaza++; tryJoin(N.plaza); return; } clientHandle(d); });
    c.on('close', () => { if (hostConn === c) lostHost(); });
    c.on('error', () => { });
  }
  function becomeHost(n) {
    try { hostPeer = new window.Peer(plazaId(n), CFG); } catch (e) { fail('접속 실패'); return; }
    hostPeer.on('open', () => {
      N.isHost = true; N.state = 'on'; N.players.clear(); conns.clear();
      N.players.set(N.sid, Object.assign(profile(), { map: A.S.map, x: 0, y: 0 }));
      emit('net'); emit('roster');
    });
    hostPeer.on('connection', c => {
      c._last = performance.now();
      c.on('data', d => { c._last = performance.now(); if (!d || !d.t) return; if (d.t === 'hello') { if (conns.size + 1 >= MAXP) { c.send({ t: 'full' }); return; } c._sid = d.p.sid; conns.set(d.p.sid, c); N.players.set(d.p.sid, Object.assign(d.p, { map: 0, x: 0, y: 0 })); c.send({ t: 'welcome', roster: [...N.players.values()] }); hostBroadcast({ t: 'roster', list: [...N.players.values()] }); hostBroadcast({ t: 'sys', s: d.p.name + '님이 접속했어요' }); return; } if (c._sid) hostHandle(c._sid, d); });
      c.on('close', () => dropClient(c._sid));
      c.on('error', () => dropClient(c._sid));
    });
    hostPeer.on('error', err => {
      if (err.type === 'unavailable-id') { try { hostPeer.destroy(); } catch (e) { } hostPeer = null; setTimeout(() => peer && !peer.destroyed && tryJoin(n), 400 + Math.random() * 800); }
      else if (err.type === 'peer-unavailable') { /* 상대가 나감 */ }
      else if (N.state !== 'on') fail('온라인 서버에 연결할 수 없어요');
    });
  }
  function dropClient(sid) {
    if (!sid || !conns.has(sid)) return; conns.delete(sid); const p = N.players.get(sid); N.players.delete(sid);
    for (let i = queue22.length - 1; i >= 0; i--) if (queue22[i].members.some(m => m.sid === sid)) queue22.splice(i, 1);
    hostBroadcast({ t: 'roster', list: [...N.players.values()] }); if (p) hostBroadcast({ t: 'sys', s: p.name + '님이 나갔어요' });
  }
  function lostHost() {
    if (N.state === 'connecting' && !hostConn) return;
    hostConn = null; N.state = 'connecting'; N.players.clear(); emit('net'); emit('roster');
    clearTimeout(retryT); retryT = setTimeout(() => { if (peer && !peer.destroyed) tryJoin(N.plaza = 1); }, 600 + Math.random() * 2200);
  }
  N.disconnect = function (quiet) {
    clearTimeout(retryT); clearTimeout(joinT); pendingJoin = false;
    try { hostConn && hostConn.close(); } catch (e) { } hostConn = null;
    conns.forEach(c => { try { c.close(); } catch (e) { } }); conns.clear();
    try { hostPeer && hostPeer.destroy(); } catch (e) { } hostPeer = null;
    try { peer && peer.destroy(); } catch (e) { } peer = null;
    N.isHost = false; N.players.clear(); N.state = 'off'; queue22.length = 0;
    if (!quiet) { emit('net'); emit('roster'); }
  };

  /* ---------- 보내기 ---------- */
  function send(msg) { if (N.state !== 'on') return false; if (N.isHost) hostHandle(N.sid, msg); else if (hostConn && hostConn.open) hostConn.send(msg); else return false; return true; }
  N.send = send;
  N.dm = (to, d) => send({ t: 'dm', to, d });
  N.chat = s => send({ t: 'chat', s: String(s).slice(0, 60) });
  N.news = s => send({ t: 'news', s });
  N.prof = () => send({ t: 'prof', p: profile() });
  N.pos = function (map, x, y, dir, mv) {
    const k = [map, x | 0, y | 0, dir, mv ? 1 : 0].join(',');
    const now = performance.now(); if (k === lastPos || now - posT < 220) return; lastPos = k; posT = now;
    send({ t: 'pos', map, x: x | 0, y: y | 0, dir, mv: mv ? 1 : 0 });
  };
  N.fame = e => send({ t: 'fame', list: [e] });
  N.queue22 = (on, members, fill) => send({ t: 'q22', on, members, fill });

  /* ---------- 호스트 ---------- */
  function hostBroadcast(msg) { conns.forEach(c => { try { c.open && c.send(msg); } catch (e) { } }); clientHandle(msg); }
  function hostTo(sid, msg) { if (sid === N.sid) clientHandle(msg); else { const c = conns.get(sid); if (c && c.open) c.send(msg); } }
  let posDirty = false;
  function hostHandle(from, d) {
    const p = N.players.get(from);
    switch (d.t) {
      case 'pos': if (p) { Object.assign(p, { map: d.map, x: d.x, y: d.y, dir: d.dir, mv: d.mv }); posDirty = true; } break;
      case 'prof': if (p) { Object.assign(p, d.p); hostBroadcast({ t: 'roster', list: [...N.players.values()] }); } break;
      case 'chat': if (p) hostBroadcast({ t: 'chat', from, name: p.name, s: d.s }); break;
      case 'news': hostBroadcast({ t: 'news', s: d.s }); break;
      case 'dm': hostTo(d.to, { t: 'dm', from, name: p ? p.name : '?', d: d.d }); break;
      case 'q22': host22(from, d); break;
      case 'fame': { const added = A.mergeFame(d.list), out = d.sync ? added : d.list; if (out.length) hostBroadcast({ t: 'fame', list: out, live: !d.sync }); if (d.sync) hostTo(from, { t: 'fame', list: A.fameList().slice(0, 150) }); break; }
    }
  }
  setInterval(() => { if (N.isHost && N.state === 'on' && posDirty) { posDirty = false; hostBroadcast({ t: 'pos', list: [...N.players.values()].map(p => [p.sid, p.map, p.x, p.y, p.dir, p.mv]) }); } }, 250);
  // 2:2 매칭: 팀(2명) 또는 혼자 대기. 4명이 모이면 호스트가 전투를 계산해 결과를 보냄
  function host22(from, d) {
    for (let i = queue22.length - 1; i >= 0; i--) if (queue22[i].members.some(m => d.members ? d.members.some(x => x.sid === m.sid) : m.sid === from)) queue22.splice(i, 1);
    if (d.on) queue22.push({ members: d.members, fill: !!d.fill, t: Date.now() });
    tryMatch22();
    const n = queue22.reduce((s, e) => s + e.members.length, 0);
    queue22.forEach(e => e.members.forEach(m => hostTo(m.sid, { t: 'q22', n })));
  }
  function tryMatch22() {
    const teams = [], singles = [];
    queue22.forEach(e => e.members.length === 2 ? teams.push(e) : singles.push(e));
    while (singles.length >= 2) { const a = singles.shift(), b = singles.shift(); teams.push({ members: a.members.concat(b.members), parts: [a, b] }); }
    const anyFill = queue22.some(e => e.fill);
    if (teams.length < 2 && anyFill && queue22.length) {
      // 모자란 자리를 AI 용병으로 채움
      while (singles.length) { const a = singles.shift(); teams.push({ members: a.members.concat([aiSnap(a.members[0].snap)]), parts: [a] }); }
      while (teams.length < 2) { const base = teams[0].members[0].snap; teams.push({ members: [aiSnap(base), aiSnap(base)], parts: [] }); }
    }
    if (teams.length < 2) return;
    const [ta, tb] = teams;
    const used = new Set([...(ta.parts || [ta]), ...(tb.parts || [tb])]);
    for (let i = queue22.length - 1; i >= 0; i--) if (used.has(queue22[i])) queue22.splice(i, 1);
    const seed = Math.floor(Math.random() * 1e9);
    const snaps = [ta.members.map(m => m.snap), tb.members.map(m => m.snap)];
    const res = A.simBattle(snaps, seed);
    const sids = [ta.members.map(m => m.sid), tb.members.map(m => m.sid)];
    sids.flat().forEach(sid => sid && sid[0] !== '#' && hostTo(sid, { t: 'dm', from: N.sid, name: '결투장', d: { k: 'match22', teams: snaps, sids, res } }));
  }
  function aiSnap(base) {
    const k = .8 + Math.random() * .35, name = '[AI] ' + A.nick();
    return { sid: '#ai' + Math.random().toString(36).slice(2, 6), snap: { id: 'ai', name, lv: base.lv, look: { g: Math.random() < .5 ? 'm' : 'f', hair: '#5a3a20', armor: Math.floor(Math.random() * 5), weapon: { id: A.CATS[Math.floor(Math.random() * 14)].key + '_' + Math.floor(Math.random() * 5) + '_' + Math.floor(Math.random() * 8) }, face: 'cool' }, atk: Math.round(base.atk * k), def: Math.round(base.def * k), hp: Math.round(base.hp * k), spd: base.spd, sk: {}, power: Math.round(base.power * k), ai: true } };
  }


  // 심장 박동: 끊김을 빨리 알아채서 새 호스트를 뽑는다
  setInterval(() => {
    const now = performance.now();
    if (N.state !== 'on') return;
    if (N.isHost) { conns.forEach((c, sid) => { if (now - c._last > 8000) { try { c.close(); } catch (e) { } dropClient(sid); } else { try { c.open && c.send({ t: 'hb' }); } catch (e) { } } }); }
    else if (hostConn) { try { hostConn.open && hostConn.send({ t: 'hb' }); } catch (e) { } if (now - lastHb > 7000) { const c = hostConn; try { c.close(); } catch (e) { } if (hostConn === c) lostHost(); } }
  }, 2000);

  /* ---------- 받기 ---------- */
  function clientHandle(d) {
    switch (d.t) {
      case 'welcome': N.state = 'on'; N.players.clear(); d.roster.forEach(p => N.players.set(p.sid, p)); emit('net'); emit('roster'); N.prof(); send({ t: 'fame', list: A.fameList().slice(0, 100), sync: true }); break;
      case 'roster': { const old = N.players; N.players = new Map(); d.list.forEach(p => { const o = old.get(p.sid); N.players.set(p.sid, Object.assign(o || {}, p)); }); emit('roster'); break; }
      case 'pos': d.list.forEach(([sid, map, x, y, dir, mv]) => { const p = N.players.get(sid); if (p) Object.assign(p, { map, x, y, dir, mv, posT: performance.now() }); }); break;
      case 'chat': { const p = N.players.get(d.from); if (p) { p.say = d.s; p.sayT = performance.now(); } emit('chat', d); break; }
      case 'sys': emit('chat', { name: '알림', s: d.s, sys: true }); break;
      case 'news': emit('news', d.s); break;
      case 'dm': emit('dm', d.from, d.name, d.d); break;
      case 'q22': emit('q22', d.n); break;
      case 'fame': { const added = A.mergeFame(d.list); if (added.length) emit('fame', added, !!d.live); break; }
    }
  }
  N.others = () => [...N.players.values()].filter(p => p.sid !== N.sid);
  N.count = () => N.players.size;
  N._test = { queue22, conns: () => conns.size };
})(window.A);
