// THE CLOCK: who is beside you there, and the last minute (69, part 3). The dragon itself: dragon-boss.js.
//   The pale ones. Each stone you win keeps your last six seconds (where you stood, your pushes and your blows, and what the
//   dragon did in them). When the hand is dragged back over that stone, there you are, doing them again and again, and they
//   count. Win the stone back and that one is gone. Anything that would have hit you puts one out.
//   Beetles. The dragging back doesn't touch them. One let go (`b`) near a stone with a hollow in it that you have won goes and
//   sits there, and the hand can't be dragged back past it until it is shaken off. Each hollow does it once.
//   The last minute: the castle's lawn (RL.lawn, castle-life.js) run the other way, with the men, at the dragon.
(function () {
  const W = G.world, RL = G.realm, D = RL.dragon, A = window.REALM_ANCHORS, fx = W.fx, AS = W.CELL_ASPECT, { at, near } = D;
  const N = { keep: 6, whole: 4, gap: 0.5, reach: 11, sit: 10, near: 40 };
  const L = D.life = {};

  // ================================================================ the pale ones
  // what each stone keeps is kept if you die, too: come back at 6:57 and the ones you left are still in those minutes
  let mem = {}; G.on('load', () => { mem = {}; });
  L.setUp = (z) => { if (z.hand.k <= 50) mem = {}; for (const k in mem) if (+k > z.hand.k) delete mem[k]; z.crowd = 0; z.paleRec = null; z.pales = []; z.kept = mem; z.did = []; z.first = null; z.hot = {}; z.seats = {}; L.tick = RL.pale.record(z, N.keep * RL.pale.HZ + 4); };
  const mine = () => { const z = W.zone; return z && z.id === 'tw_clock' && z.paleRec ? z : null; };
  G.on('meleeHit', () => { const z = mine(); if (z) RL.pale.note(z, 'hit'); });
  G.on('verb', (id) => { const z = mine(); if (z && id === 'vault') RL.pale.note(z, 'leap'); });
  // what the dragon lands goes into the six seconds too
  const blow0 = RL.blow; RL.blow = (z, o) => { if (z.id !== 'tw_clock' || !z.did || o.pale) return blow0(z, o); const f = o.onLand; return blow0(z, Object.assign({}, o, { onLand: (zz, how, cells) => { z.did.push({ t: z.t, cells: cells.map((c) => ({ x: c.x, y: c.y })), group: o.group }); if (z.did.length > 40) z.did.shift(); if (f) f(zz, how, cells); } })); };
  L.win = (z, k) => {
    const i = z.pales.findIndex((p) => p.k === k && !p.hero); if (i >= 0) { const p = z.pales[i], s = p.S[Math.floor(p.i)]; z.pales.splice(i, 1); if (s && !p.out) { fx.wave(z, s.x, s.y, { r: 9, t: 0.35, glyphs: '·°', color: '#b0c4e0' }); fx.bits(z, s.x, s.y, { n: 12, glyphs: '°.\'', colors: ['#b0c4e0', '#e0ecff'], speed: 16, life: 0.6, up: 8 }); } console.log('[dragon] caught up with yourself at', k); }
    if (z.first && z.first.hero && z.kept[k]) return;   // the first pale one won it, not you: what you did there before is still what there is to see
    const S = RL.pale.last(z, N.keep), t0 = z.t - S.length / RL.pale.HZ; z.kept[k] = { S, did: z.did.filter((d) => d.t > t0).map((d) => Object.assign({}, d, { at: d.t - t0 })) };
  };
  L.lose = (z, k) => {
    const q = z.kept[k]; if (!q || q.S.length < 20 || z.pales.some((p) => p.k === k)) return; const p = { k, S: q.S, did: q.did, i: 0, wait: 0.7, a: 0 }; z.pales.push(p); if (!z.first && z.brain && z.brain.st === 'fight') comes(z, p); const n = { push: 0, hit: 0 }; for (const s of q.S) if (n[s.act] != null) n[s.act]++;
    W.logOnce('dragon:pale', 'There\'s a pale you over there, still doing what you were doing a minute ago.', 'c-ff'); console.log('[dragon] a pale one at', k, JSON.stringify(n));
  };
  // The first one of a fight is the one that shows you what they are: it comes from where you won that stone, along a road of
  // light, sets its hands to the hand beside yours, and the hand goes. The foot that was on it goes too. Nothing puts it out
  // before it has done that. Then it does its six seconds like the others
  function comes(z, p) {
    const s = p.S[p.S.length - 1], st = D.STONES[p.k % 60]; z.first = p; p.hero = { t: 0, st: 'come', from: { x: s.x, y: s.y }, road: [], l: 30, setT: 0 };
    fx.wave(z, st.x, st.y, { r: 20, t: 0.5, glyphs: '░·', color: '#b0c4e0' }); fx.wave(z, s.x, s.y, { r: 12, t: 0.5, glyphs: '░·°', color: '#e0ecff' }); fx.bits(z, s.x, s.y, { n: 26, glyphs: '°.\'', colors: ['#b0c4e0', '#ffffff'], speed: 24, life: 0.8, up: 12 }); console.log('[dragon] the first pale one comes');
  }
  // where its hands go: beside you if you're at the hand, else two thirds of the way out along it, on the side you push from
  const beside = (z) => { const h = z.hand, p = z.player, me = D.pol(p.x, p.y), by = D.pushing(z) || Math.abs(near(me.m, h.m) * Math.PI / 30 * me.r) < 8; return spotAt(z, Math.max(16, Math.min(50, by ? me.r + (me.r > 33 ? -8 : 8) : 36))); };
  const spotAt = (z, r) => { const h = z.hand, a = h.m * Math.PI / 30, q = at(h.m, r), o = 7, flat = Math.abs(Math.cos(a)) > 0.5; return { x: q.x - Math.cos(a) * o, y: q.y - Math.sin(a) * o / AS, l: r, dx: flat ? Math.sign(Math.cos(a)) : 0, dy: flat ? 0 : Math.sign(Math.sin(a)) }; };
  function hero(z, p, dt) {
    const h = p.hero, to = beside(z), B = z.brain; h.t += dt; h.l = to.l; if (h.st === 'come') { const k = Math.min(1, h.t / 0.95), e = k * k * (3 - 2 * k); h.road.push({ x: Math.round(h.from.x + (to.x - h.from.x) * e), y: Math.round(h.from.y + (to.y - h.from.y) * e), dx: to.dx, dy: to.dy, act: k < 1 ? 'walk' : 'push' }); if (k < 1) return;
      h.st = 'set'; const s = h.road[h.road.length - 1]; fx.wave(z, s.x, s.y, { r: 26, t: 0.45, glyphs: '▒░·', color: '#e0ecff', thick: 3 }); fx.bits(z, s.x + to.dx * 4, s.y + to.dy * 2, { n: 30, glyphs: '*°.\'', colors: ['#ffffff', '#b0c4e0'], speed: 34, life: 0.7, up: 10 }); D.fx.jolt(z, s.x, s.y, 7, 0.3); }
    h.setT += dt; const l = h.road[h.road.length - 1]; Object.assign(l, { x: Math.round(to.x), y: Math.round(to.y), dx: to.dx, dy: to.dy, act: 'push' });
    if (!h.goneT && h.setT > 0.22 && z.hand.st === 'rest' && !z.hand.swing && !z.hand.lifted && B.st === 'fight') { h.goneT = h.setT; for (const F of B.feet) if (F.st === 'on') D.shoo(z, F, 'you'); if (z.hand.k < 57) { D.dropOn(z, 1); D.fx.jolt(z, l.x, l.y, 9, 0.35); } console.log('[dragon] it sets its hands to it beside you, and the hand goes'); }
    if (h.goneT && h.setT > h.goneT + 1.4 || h.setT > 7 || B.st !== 'fight') { h.end = (h.end || 0) + dt; if (h.end > 0.7) { p.hero = null; if (z.hand.k >= p.k || B.st !== 'fight') z.pales.splice(z.pales.indexOf(p), 1); else { p.i = 0; p.a = 0; p.wait = 0; } } }
  }
  // put out, by whatever covers it: gone until that minute is lost again. share: how likely each is to be caught
  L.blowOut = (z, covers, by, share) => { for (const p of z.pales) { const s = p.hero && p.crowd ? p.hero.road[p.hero.road.length - 1] : p.S[Math.floor(p.i)]; if (p.out || p.hero && !p.crowd || p.later > 0 || p.wait > 0 || !s || !covers(s.x, s.y) || share && Math.random() > share) continue; p.out = 0.01; fx.bits(z, s.x, s.y, { n: 14, glyphs: '~\'.', colors: ['#b0c4e0', '#6a7c98'], speed: 20, life: 0.8, up: 6 }); console.log('[dragon] the pale one at', p.k, 'put out by', by); } };
  L.small = (z) => z.pales.some((p) => !p.out) || Object.keys(z.seats).length;
  // 6:59: every you there still is comes to the hand, one after another, and sets its hands to it along with yours
  L.crowd = (z) => { const ks = Object.keys(z.kept).map(Number).filter((k) => z.kept[k].S.length >= 20).sort((a, b) => b - a).slice(0, 5); z.palePush = 0; z.crowd = 0; z.pales = ks.map((k, n) => ({ k, S: z.kept[k].S, did: [], i: 0, wait: 0, a: 1, crowd: true, l: [44, 22, 51, 30, 37][n], later: 1.6 + n * 0.9 })); if (ks.length) W.logOnce('dragon:crowd', 'Here come more pale yous, from a minute ago and the minute before that.', 'c-ff'); console.log('[dragon] to the last push:', ks.join(' ')); };
  function crowded(z, p, dt) {
    if (z.brain.st !== 'last') { p.out = (p.out || 0) + dt; if (p.hero) p.hero.end = p.out; return 0; } if (p.out) { p.out += dt; if (p.hero) p.hero.end = p.out; if (p.out > 1.8) { p.out = 0; p.hero = null; p.later = 0.05; } return 0; }
    if (p.later > 0) { if ((p.later -= dt) > 0) return 0; const s = p.S[p.S.length - 1]; p.hero = { t: 0, st: 'come', from: { x: s.x, y: s.y }, road: [], l: p.l, setT: 0 }; fx.wave(z, s.x, s.y, { r: 12, t: 0.5, glyphs: '░·°', color: '#e0ecff' }); }
    const h = p.hero, me = D.pol(z.player.x, z.player.y).r; if (h.st === 'come' && Math.abs(me - p.l) < 6) h.l = p.l + (me > p.l ? -5 : 5); const to = spotAt(z, h.l); h.t += dt; if (h.st === 'come') { const k = Math.min(1, h.t / 0.8), e = k * k * (3 - 2 * k); h.road.push({ x: Math.round(h.from.x + (to.x - h.from.x) * e), y: Math.round(h.from.y + (to.y - h.from.y) * e), dx: to.dx, dy: to.dy, act: k < 1 ? 'walk' : 'push' }); if (k < 1) return 0; h.st = 'set'; D.fx.jolt(z, to.x, to.y, 6, 0.25); fx.wave(z, Math.round(to.x), Math.round(to.y), { r: 16, t: 0.35, glyphs: '▒░·', color: '#e0ecff' }); }
    h.setT += dt; Object.assign(h.road[h.road.length - 1], { x: Math.round(to.x), y: Math.round(to.y), dx: to.dx, dy: to.dy, act: 'push' }); return 1;
  }
  L.quiet = (z) => { for (const p of z.pales) p.out = p.out || 0.01; z.palePush = 0; };
  function pales(z, dt) {
    let push = 0, crowd = 0; z.pales = z.pales.filter((p) => !(p.out > 0.8) || p.crowd && z.brain.st === 'last');
    for (const p of z.pales.slice()) {
      if (p.crowd) { crowd += crowded(z, p, dt); continue; } if (p.hero) { hero(z, p, dt); continue; } if (p.out) { p.out += dt; continue; } p.a = Math.min(1, p.a + dt * 2.5); if (p.wait > 0) { p.wait -= dt; continue; }
      const from = Math.floor(p.i); p.i += dt * RL.pale.HZ; for (const d of p.did) if (d.at * RL.pale.HZ > from + 0 && d.at * RL.pale.HZ <= p.i) again(z, d);
      for (let j = from + 1; j <= Math.min(p.S.length - 1, Math.floor(p.i)); j++) if (p.S[j].act === 'hit') strike(z, p.S[j]);
      if (p.i >= p.S.length) { p.i = 0; p.wait = N.gap; continue; } const s = p.S[Math.floor(p.i)]; p.pushing = s.act === 'push' && touching(z, s); if (p.pushing) push++;
    }
    z.crowd = crowd; z.palePush = push + (z.sparePush || 0);
  }
  // is it at the hand as the hand is now
  const touching = (z, s) => { const q = D.pol(s.x, s.y), d = near(q.m, z.hand.m) * Math.PI / 30 * q.r; return q.r < 56 && d < 0 && d > -9; };
  function strike(z, s) {
    const B = z.brain, F = B && B.feet.find((q) => q.e && !q.e.dead && Math.abs(q.e.x - s.x - s.dx * 4) < 6 + 5 && Math.abs(q.e.y - s.y - s.dy * 2) < 5); const a = G.stats().atk; if (!F) return;
    const n = Math.round(a * G.rand(0.85, 1.15) * (F.st === 'on' && touching(z, s) ? D.N.claws : 1)); z.float(F.e.x + 3, F.e.y - 2, n, '#b0c4e0', 0.5); B.n.pale = (B.n.pale || 0) + 1; D.hurtFoot(z, F, n, { x: s.x + s.dx * 4, y: s.y + s.dy * 2 });
  }
  L.strike = strike; L.touching = touching; L.past = (z, s) => { const q = D.pol(s.x, s.y), d = near(q.m, z.hand.m) * Math.PI / 30 * q.r; return q.r < 56 && d > -1.5 && d < 40; };   // the spare minute's pale you (dragon-set.js) is one of these
  // the dragon's blow of six seconds ago, in the same place: a mark a step quieter than a new one, and lighter
  function again(z, d) { if (d.cells.length) RL.blow(z, { pale: true, cells: d.cells, tell: 0.7, raw: A.raw('dragon', 'light'), name: 'a blow from a minute ago', heavy: false, color: '#3a4460', group: 'pale' + (d.group || '') }); }

  // ================================================================ beetles
  const stoneOf = (m) => D.STONES[m % 60];
  L.beetleFloor = (z) => Object.keys(z.seats || {}).reduce((v, m) => Math.max(v, +m), 50);
  D.beetle = (b, z, dt) => {
    if (b.seat) { const s = stoneOf(b.seat); b.x = s.x; b.y = s.y; b.held -= dt * (z.brain && z.brain.act && z.brain.act.name === 'lean' ? 1.6 : 1); b.color = b.held < 3 && Math.floor(b.held * 6) % 2 ? '#ffffff' : '#8ab0ff'; b._rgb = W.rgb(b.color); if (b.held <= 0) unseat(z, b, 'shaken off'); return true; }
    if (!z.fight || b.sat && b.shaken || b.t < 0.15) return false; if (!b.to) { const q = D.STONES.filter((s) => s.hollow && !z.hot[s.m] && !z.seats[s.m] && s.m <= z.hand.k).map((s) => ({ m: s.m, d: Math.hypot(s.x - b.x, (s.y - b.y) * AS) })).sort((x, y) => x.d - y.d)[0]; if (!q || q.d > N.near) { const dark = D.STONES.some((s) => s.hollow && s.m > z.hand.k && Math.hypot(s.x - b.x, (s.y - b.y) * AS) < 9); if (dark && !b.told) { b.told = true; W.logOnce('dragon:dark', 'The beetle looks into the hollow and walks off, because that minute isn\'t lit yet.'); } return false; } b.to = q.m; }
    const s = stoneOf(b.to), dx = s.x - b.x, dy = (s.y - b.y) * AS, l = Math.hypot(dx, dy); b.fx = (b.fx == null ? b.x : b.fx) + dx / (l || 1) * Math.min(l, 34 * dt); b.fy = (b.fy == null ? b.y : b.fy) + dy / (l || 1) * Math.min(l, 34 * dt) / AS; b.x = Math.round(b.fx); b.y = Math.round(b.fy);
    if (l < 1.5) { if (z.seats[b.to] || z.hot[b.to]) { b.to = null; b.shaken = true; RL.beetle.sit(b); return true; } b.seat = b.to; b.held = N.sit; z.seats[b.seat] = b; z.float(s.x, s.y - 1, 'tk', '#8ab0ff', 0.6); fx.wave(z, s.x, s.y, { r: 9, t: 0.3, glyphs: '·°', color: '#8ab0ff' }); console.log('[dragon] a beetle sits on', b.seat); } return true;
  };
  function unseat(z, b, why) { console.log('[dragon] beetle off', b.seat, why); z.hot[b.seat] = true; delete z.seats[b.seat]; const s = stoneOf(b.seat); b.seat = null; b.to = null; b.shaken = true; fx.bits(z, s.x, s.y, { n: 10, glyphs: '\'.*', colors: ['#ffb050', '#ff7040'], speed: 16, life: 0.6, up: 6 }); const q = RL.freeNear(z, at(s.m - 4, 40).x, at(s.m - 4, 40).y, 20); if (q) { b.x = q.x; b.y = q.y; } RL.beetle.sit(b); }
  L.shake = (z) => { for (const b of Object.values(z.seats)) unseat(z, b, 'blown off'); };
  G.on('zone', (id, z) => { if (id === 'tw_clock' && z) z.seats = z.seats || {}; });

  L.frame = (z, dt) => {
    if (D.pushing(z)) RL.pale.note(z, 'push'); L.tick(dt); pales(z, dt);
    for (const m of Object.keys(z.seats)) if (z.seats[m].dead) { delete z.seats[m]; z.hot[m] = true; }   // you picked it up again: that hollow has done its once
  };

  // ================================================================ the last minute: the lawn, the other way
  // It comes over your head with the hand in its throat and lands at the far end. You run at it, into the wind of its wings
  // (that's why it is slow going). Its breath rolls along the lawn, one roll, then one, then two, two, three: jump each, or be
  // behind a hill of armour. Its leg is the last hill (in S.H, a copy of the heap, so that it climbs like one). On top of it is
  // the hand, and the men who got there lean on it with you.
  const R = D.lawn = { leg: [78, 106], top: 13, fly: [0.9, 4.2], first: 5.6, every: 3.1, gap: 1.1, rolls: [1, 1, 2, 2, 3], tell: 1.0, speed: 66, lead: 14, tall: 4.6, wind: 0.42, lean: 13, stick: 0.7, man: 0.2, men: 6, set: 0.06, burn: 1.35, stroke: 1.15 };
  D.lastRun = (z) => {
    if (!RL.lawn || !RL.lawn.start) { console.log('[dragon] no lawn yet: seven strikes here'); return D.won(z); }
    G.zoneData('tw_clock').fell = true; const kept = G.zoneData('tw_castle').heap, H = kept && kept.length ? kept.slice() : new Array(420).fill(0);
    for (let x = 0; x < H.length; x++) { if (x <= R.leg[1] + 14) H[x] = x < R.leg[0] ? R.top : Math.max(0, Math.round(R.top * (R.leg[1] - x) / (R.leg[1] - R.leg[0]))); else H[x] = Math.min(H[x], 9); }
    const M = D.M = { t: 0, st: 'run', next: R.first, n: 0, left: 0, waves: [], tell: 0, men: [], pull: 0, st0: 0, hits: 0, bell: 0, want: null, hurtT: -9 };
    for (let i = 0; i < R.men; i++) M.men.push({ k: [0, 5, 2, 1, 7, 3][i], off: [-15, 9, 24, -30, 38, 52][i], st: 'run', t: i * 0.13, e: 0, at: [6, 11, 16, 21, 26, 31][i] });
    // a jump asked for in the air (most of all just after a roll has thrown you) is made the moment you're down
    if (!D.jump0) { D.jump0 = RL.lawn.jump; RL.lawn.jump = (z) => { const S = z.S, m = D.M; if (S && S.script && m && S.air && S.mode === 'walk') { m.want = m.t; return true; } return D.jump0(z); }; }
    RL.lawn.start({ white: true, heap: H, onFrame: (S, dt, zz) => run(M, S, dt, zz), draw: (pen, S, zz) => D.fx.lawn(pen, S, zz, M), onEnd: (zz) => { console.log('[dragon] the last minute took', M.t.toFixed(1), 's, hit', M.hits); if (RL.seven) RL.seven(zz); else G.enterZone('tw_clock'); } });
  };
  function run(M, S, dt, z) {
    M.t += dt; M.st0 += dt; const go = (st) => { M.st = st; M.st0 = 0; console.log('[dragon] last minute:', st, M.t.toFixed(1)); }, top = (x) => RL.lawn.top(z, x), foot = R.leg[1] + 10;
    if (M.want != null) { if (M.t - M.want > (M.want - M.hurtT < 1.6 ? 1.8 : 0.5)) M.want = null; else if (!S.air && D.jump0(z)) M.want = null; }
    if (S.white) S.wait = 9;   // nobody comes at you off the page this time
    if (S.white && M.t > 1.6) RL.lawn.light(z);
    M.fly = Math.max(0, Math.min(1, (M.t - R.fly[0]) / (R.fly[1] - R.fly[0]))); if (M.fly >= 1 && !M.landed) { M.landed = M.t; fx.shake(z, 14, 1); for (const m of M.men) { m.e = 0.1; m.hop = 9; } if (!S.air && S.mode === 'walk') { S.air = true; S.vy = 9; S.e += 0.2; } W.log('The dragon flies over your head and lands on the left, at the far end of the lawn.', 'c-bad'); }
    if (M.st === 'run' && !S.white && S.x > foot) S.x -= S.vx * dt * R.wind;   // into the wind
    for (const m of M.men) {
      m.t += dt; if (m.hop != null) { m.hop -= 34 * dt; m.up = Math.max(0, (m.up || 0) + m.hop * dt); if (!m.up) m.hop = null; }
      const x = m.x == null ? S.x + m.off : m.x; if (m.st === 'down') { if (m.t > 2.2) { m.st = 'run'; m.x = Math.min(346, S.x + 70 + 7 * m.k); m.t = 0; } continue; }
      if (M.st === 'run') { m.x = Math.max(foot + 4 + Math.abs(m.off) * 0.6, x + (S.x + m.off - x) * Math.min(1, dt * 1.6)); }
      else { const to = R.leg[0] + 4 + m.at * 0.9, v = Math.max(-24 * dt, Math.min(24 * dt, to - x)); m.x = x + v; if (Math.abs(to - m.x) < 0.5 && m.st === 'run') { m.st = 'lean'; M.jumpT = m.setT = M.t; M.pull = Math.min(0.97, M.pull + R.set); fx.shake(z, 8, 0.3); console.log('[dragon] one more shoulder to it', M.men.filter((q) => q.st === 'lean').length); } }
      m.e = top(m.x);
    }
    if (M.st === 'run') {
      M.next -= dt; M.tell = M.next < R.tell && !M.left ? 1 - Math.max(0, M.next) / R.tell : Math.max(0, M.tell - dt * 2);
      if (M.next <= 0) { if (S.x < R.leg[1] + 16) M.next = 0.4; else { if (!M.left) M.left = R.rolls[Math.min(R.rolls.length - 1, M.n++)]; M.left--; M.next = M.left ? R.gap : R.every; M.waves.push({ x: R.leg[1] + 2, hit: false }); fx.shake(z, 5, 0.4); } }
      if (S.x <= R.leg[0] + 5 && !S.air) { go('lean'); S.mode = 'carried'; S.vx = 0; S.dir = -1; M.waves = []; M.tell = 0; W.log('The hand is sticking out of the dragon\'s throat.', 'c-ff'); }
    }
    for (const w of M.waves) {
      const x0 = w.x; w.x += R.speed * dt; for (const m of M.men) if (m.st === 'run' && m.x > x0 + R.lead && m.x <= w.x + R.lead) { if (M.n < 2 || (m.k + M.n) % 3) { m.hop = 26; m.up = 0.1; } else { m.st = 'down'; m.t = 0; m.up = 0; if (RL.lawn.settle && m.x > foot + 6) for (let i = 0; i < 5; i++) RL.lawn.settle(S.H, m.x + G.rand(-4, 4)); } }
      if (!w.hit && S.x > x0 - 1 && S.x <= w.x + 1) { w.hit = true; const g = top(S.x); let hill = 0; for (let i = 3; i < 22; i++) hill = Math.max(hill, top(S.x - i)); const over = S.e - g > R.tall - 1.6, lee = hill - S.e >= 2.5; console.log('[dragon] breath', over ? 'jumped' : lee ? 'went over the hill' : 'hits you', Math.round(S.x)); if (!over && !lee && S.mode === 'walk') { M.hits++; M.hurtT = M.t; RL.hurt(z, { raw: A.raw('dragon', 'heavy') * R.burn, name: 'the dragon\'s breath' }); S.air = true; S.vy = 16; S.vx = 34; S.e += 0.4; fx.shake(z, 8, 0.4); } }
    }
    M.waves = M.waves.filter((w) => w.x < 360);
    if (M.st === 'lean') {
      S.x += (R.leg[0] + 4 - S.x) * Math.min(1, dt * 6); S.e = R.top; if (S.keys && S.keys.l) M.leftT = M.t; const on = M.t - (M.leftT == null ? -9 : M.leftT) < R.stick, men = M.men.filter((m) => m.st === 'lean').length; M.on = on; M.pull = Math.max(0, Math.min(1, M.pull + (on ? dt / R.lean * (1 + R.man * men) : -dt * 0.12)));
      if (on && (M.sh = (M.sh || 0) - dt) <= 0) { M.sh = 0.25; fx.shake(z, 2 + 10 * M.pull, 0.25); }
      if (M.pull >= 1) { go('seven'); fx.shake(z, 16, 0.8); M.clackT = M.t; }
    }
    if (M.st === 'seven') {
      const n = Math.min(7, Math.floor((M.st0 - 1.1) / R.stroke) + 1); if (n > M.bell && n > 0) { M.bell = n; M.bellT = M.t; fx.shake(z, 5 + n, 0.5); G.emit('dragonstroke', n, z); if (n === 1) W.log('Seven o\'clock strikes inside the dragon.', 'c-ff'); }
      M.sink = Math.max(0, Math.min(1, (M.st0 - 1.1 - 6 * R.stroke) / 3)); if (M.st0 > 1.1 + 7 * R.stroke + 3) { go('end'); D.won(z); RL.lawn.end(z); }
    }
  }
  // dying in it, or coming back to a game left in the middle of it, begins the last minute again: the clock is already won
  G.on('zone', (id, z) => { if ((id === 'tw_clock' || /^tw_castle/.test(id) && !(z && z.S && z.S.script)) && G.zoneData('tw_clock').fell) setTimeout(() => { if (W.zone === z) D.lastRun(z); }, 0); });
})();
