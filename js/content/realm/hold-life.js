// THE STRONGHOLD: what moves in it. So far THE WATCH (62, "How you get through"): six ghosts abreast and an empty place, on a
// timetable, through walls and once down through the floor. Stand in the empty place when they set off and it takes you along.
//
// A LINE is a list of stops: points { zone, x, y, gap } with `gap` the empty place (0 to 6) on the way TO that point. HD.lay turns
// it into legs with times: 'go' (from one stop to the next), 'halt' (the empty place moves, the rank wheels), 'sink' and 'rise'
// (through the floor, where the next stop is in another zone at the same x, y), 'ease' (they stand down and fade). Everything
// anybody sees or is hit by comes from HD.at(line, t), a function of the time alone. The clock runs on in either zone and isn't saved.
(function () {
  const W = G.world, AS = W.CELL_ASPECT, HD = G.hold;
  const SPEED = 11;                             // columns a second (you walk 25 or so)
  const HALT = 2.6, STOPPED = 0.25, LIT = 0.9, WHEELED = 1.8;   // a halt: they stop, the lights fly to the new empty place, they wheel, they stand
  const SINK = 1.6, RISE = 1.1, EASE = 3.5, REST = 22;          // REST: from the end of one round to the next
  const PW = 6, PH = 4;                         // a place, in cells
  const N = 7;
  HD.PLACE = { w: PW, h: PH, n: N };
  const along = (axis, i) => (axis === 'x' ? [(i - 3) * PW, 0] : [0, (i - 3) * PH]);   // place i from the middle of a line lying along x or y

  // ---------------------------------------------------------------- the lines
  const C1 = 'tw_hold1', C2 = 'tw_hold2';
  const UPPER = [
    { zone: C1, x: -7, y: 20 }, { zone: C1, x: 32, y: 20, gap: 3, stop: 'gate hall' }, { zone: C1, x: 95, y: 20, gap: 3, stop: 'crossing' }, { zone: C1, x: 95, y: 60, gap: 2, stop: 'treasure room' },
    { zone: C1, x: 95, y: 110, gap: 4, stop: 'raked yard' }, { zone: C1, x: 42, y: 110, gap: 2, stop: 'atrium' }, { zone: C2, x: 42, y: 110, gap: 3, stop: 'roots' }, { zone: C2, x: 42, y: 20, gap: 4, stop: 'old armoury' },
  ];
  const HOME = [{ zone: C2, x: 1, y: 56 }, { zone: C2, x: 131, y: 56, gap: 3, stop: 'cells' }, { zone: C2, x: 131, y: 108, gap: 4, stop: 'hall of tombs' }];
  HD.LINES = { upper: UPPER, home: HOME };
  HD.lay = (stops, name) => {
    const legs = []; let t = 0; const put = (o, d) => { legs.push(Object.assign(o, { t0: t, t1: (t += d) })); };
    const axisTo = (a, b) => (a.zone !== b.zone ? null : a.x !== b.x ? 'y' : 'x');   // walking along x, the line lies along y
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i], axis = axisTo(a, b) || axisTo(b, stops[i + 1]), was = legs[legs.length - 1];
      if (was) put({ kind: 'halt', zone: a.zone, x: a.x, y: a.y, stop: a.stop, axis0: was.axis, axis, gap0: was.gap, gap: b.gap }, HALT);
      if (a.zone !== b.zone) { put({ kind: 'sink', zone: a.zone, x: a.x, y: a.y, axis, gap: b.gap }, SINK); put({ kind: 'rise', zone: b.zone, x: b.x, y: b.y, axis, gap: b.gap }, RISE); continue; }
      const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y); if (dx && dy) throw new Error('[hold] a leg must run straight: to ' + b.stop);
      put({ kind: 'go', zone: a.zone, x: a.x, y: a.y, dx, dy, axis, gap: b.gap, to: b.stop }, (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) * AS) / SPEED);
    }
    const e = stops[stops.length - 1], was = legs[legs.length - 1]; put({ kind: 'ease', zone: e.zone, x: e.x, y: e.y, stop: e.stop, axis: was.axis, gap: was.gap }, EASE);
    return { name, stops, legs, T: t };
  };
  const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

  // The rank at time t of a laid line, or null before and after: { zone, kind, x, y, dx, dy, axis, gap, hole: {x, y}, ghosts: [{x, y}
  // six], lights: {x, y}, k (0..1 through the leg), seen (0..1), low (rows sunk) }. Everything in cells, not rounded.
  HD.at = (L, t) => {
    const g = L.legs.find((q) => t >= q.t0 && t < q.t1); if (!g) return null;
    const s = t - g.t0, k = s / (g.t1 - g.t0), go = g.kind === 'go', x = g.x + (go ? g.dx * SPEED * s : 0), y = g.y + (go ? g.dy * SPEED / AS * s : 0);
    const o = { zone: g.zone, kind: g.kind, leg: g, x, y, dx: g.dx || 0, dy: g.dy || 0, axis: g.axis, gap: g.gap, k, s, seen: 1, low: 0, stop: g.stop };
    const at = (axis, i) => { const [a, b] = along(axis, i); return { x: x + a, y: y + b }; };
    o.hole = at(g.axis, g.gap); o.lights = Object.assign({}, o.hole); o.ghosts = [];
    if (g.kind === 'halt') {
      // the lights go first, then everybody finds his new place: round the middle if the line turns, along it if it doesn't
      const f = smooth((s - STOPPED) / (LIT - STOPPED)), w = smooth((s - LIT) / (WHEELED - LIT)), from = at(g.axis0, g.gap0); o.wheel = w; o.old = from;
      o.lights = { x: from.x + (o.hole.x - from.x) * f, y: from.y + (o.hole.y - from.y) * f - Math.sin(f * Math.PI) * 2.5 };
      for (let j = 0; j < N - 1; j++) {
        const p0 = j < g.gap0 ? j : j + 1, p1 = j < g.gap ? j : j + 1; if (g.axis0 === g.axis) { const a = at(g.axis, p0), b = at(g.axis, p1); o.ghosts.push({ x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w }); continue; }
        const rad = (axis, i) => (i - 3) * (axis === 'x' ? PW / AS : PH), ang = (axis) => (axis === 'x' ? 0 : Math.PI / 2), r = rad(g.axis0, p0) * (1 - w) + rad(g.axis, p1) * w, a = ang(g.axis0) * (1 - w) + ang(g.axis) * w;
        o.ghosts.push({ x: x + Math.cos(a) * r * AS, y: y + Math.sin(a) * r });
      }
    } else for (let i = 0; i < N; i++) if (i !== g.gap) o.ghosts.push(at(g.axis, i));
    if (g.kind === 'sink') o.low = smooth(k) * PH; if (g.kind === 'rise') { o.low = -(1 - smooth(k)) * PH; o.seen = Math.min(1, k * 1.6); } if (g.kind === 'ease') o.seen = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
    return o;
  };

  // ---------------------------------------------------------------- the clock
  HD.watch = null;   // { line, t }: the round now running, or null
  let rest = 3, ride = null, inside = new Set(), mercy = 0;
  HD.riding = () => ride;
  HD.reset = () => { HD.watch = null; rest = 3; ride = null; inside = new Set(); mercy = 0; };
  HD.send = (line, t = 0) => { HD.watch = { line, t }; inside = new Set(); console.log('[hold] the watch sets out:', line.name, 'at', t.toFixed(1)); };
  HD.now = () => (HD.watch ? HD.at(HD.watch.line, HD.watch.t) : null);
  // Step 1 (another branch is finished): a second rank follows this many seconds behind the first, without a gap. Get in, or get off the road
  const BEHIND = 3.8; HD.second = () => (HD.watch && HD.watch.t > BEHIND && G.realm.step('hold') >= 1 ? HD.at(HD.watch.line, HD.watch.t - BEHIND) : null);
  // Step 2: they turn about on the sand in the middle of the round, lights first
  const theRound = () => { const L = UPPER.slice(); if (G.realm.step('hold') >= 2) L.splice(5, 0, { zone: C1, x: 72, y: 110, gap: 4, stop: 'about turn' }); return HD.lay(L, 'the round'); };

  // Strike a statue's shield: they come out of the brick across the passage in front of it, halt there, and go on along their line.
  const brick = (z, x, y) => !z.inside(x, y) || !!z.tileAt(x, y).opaque || z.tileAt(x, y).tile === '#';
  const roomFor = (z, x, y) => { let n = 0; for (let j = -1; j <= 2; j++) for (let i = -2; i <= 2; i++) if (z.inside(x + i, y + j - 1) && !z.tileSolid(x + i, y + j - 1)) n++; return n >= 10; };   // most of a place is floor
  HD.callLine = (z, s) => {
    const base = z.id === C1 ? UPPER : HOME, n = HD[z.id].niches.find((q) => s.x >= q.x0 && s.x <= q.x1 && s.y >= q.y0 && s.y <= q.y1);
    let q = null, axis = 'y';   // where they halt for you, and which way they come across to it
    if (n) {   // the middle of the passage in front of the niche
      const [dx, dy] = { n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0] }[n.side]; let m = 1; while (!z.tileSolid(n.x + dx * m, n.y + dy * m)) m++; q = { x: n.x + dx * (m >> 1), y: n.y + dy * (m >> 1) }; axis = dx ? 'x' : 'y';
    }
    else { const st = base.filter((p) => p.zone === z.id && p.stop).reduce((a, b) => (Math.hypot(a.x - s.x, (a.y - s.y) * AS) <= Math.hypot(b.x - s.x, (b.y - s.y) * AS) ? a : b)); q = { x: st.x, y: st.y }; }
    // out of the brick on whichever side has the longer way through it, three and a half seconds off at most
    let from = null; const most = axis === 'y' ? Math.floor(3.4 * SPEED / AS) : Math.floor(3.4 * SPEED);
    for (const d of [-1, 1]) for (let m = most; m > 3; m--) { const x = axis === 'x' ? q.x + d * m : q.x, y = axis === 'y' ? q.y + d * m : q.y; if (brick(z, x, y)) { if (!from || m > from.m) from = { x, y, m }; break; } }
    if (!from) throw new Error('[hold] no brick to come out of near ' + q.x + ',' + q.y);
    // on to the nearest stop of the line that can be reached with every corner in a room
    let best = null;
    base.forEach((p, i) => {
      if (p.zone !== z.id || !p.stop) return; const L = Math.abs(p.x - q.x) + Math.abs(p.y - q.y) * AS, ways = p.x === q.x && p.y === q.y ? [[]] : p.x === q.x || p.y === q.y ? [[p]] : [[{ x: p.x, y: q.y }, p], [{ x: q.x, y: p.y }, p]];
      for (const w of ways) if (w.every((c) => c === p || roomFor(z, c.x, c.y)) && (!best || L < best.L)) best = { L, i, w };
    });
    const at = (x, y, o) => Object.assign({ zone: z.id, x, y, gap: 3 }, o), pts = [at(from.x, from.y), at(q.x, q.y, { stop: 'here' })];
    for (const c of best.w) pts.push(c.zone ? Object.assign({}, c, { gap: 3 }) : at(c.x, c.y, { stop: 'corner' }));
    return HD.lay(pts.concat(base.slice(best.i + 1)), 'called to ' + s.x + ',' + s.y);
  };
  HD.call = (z, s) => {
    const o = HD.now(); if (o && o.zone === z.id && Math.hypot(o.x - s.x, (o.y - s.y) * AS) < 45 && o.kind !== 'ease') { W.logOnce('hold:near', 'The watch has already heard you.', 'muted'); return false; }
    if (HD.fxRing) HD.fxRing(z, s); if (!G.realm.standing('knights')) { W.log('The shield rings for a long time, but nobody comes.', 'muted'); return false; }
    HD.send(HD.callLine(z, s)); W.logOnce('hold:rung', 'The shield rings, and a long way off you hear six pairs of boots turn round.', 'muted'); return true;
  };

  // ---------------------------------------------------------------- riding, and being walked over
  const inBox = (c, x, y, grow = 0) => Math.abs(x - c.x) <= PW / 2 + grow && Math.abs(y - c.y) <= PH / 2 + grow;
  const moving = (o) => o.kind === 'go' || o.kind === 'sink' || o.kind === 'rise';
  const put = (z, x, y, secs) => { const p = z.player; if (p.x === x && p.y === y) return; W.glideTo(z, x, y, secs); p.x = x; p.y = y; };
  // Riding doesn't fill in your map: you were inside a wall. What was on it when you got in is put back when you get out.
  const keepMap = (z) => { ride.map = z.seen.slice(); }, putMap = (z) => { if (ride && ride.map && ride.map.length === z.seen.length) { z.seen.set(ride.map); z.seenDirty = true; } };
  // A small floor with no way out of it (the shut cells: the ride goes through them) is brick to a rider: no stepping off there, never put down there
  const shut = (z, x, y) => {
    if (!z.inside(x, y) || z.tileSolid(x, y)) return false; const been = new Set([y * z.w + x]), q = [[x, y]];
    while (q.length) { const [a, b] = q.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = a + i, Y = b + j, k = Y * z.w + X; if (!z.inside(X, Y) || been.has(k) || z.tileSolid(X, Y)) continue; been.add(k); if (been.size > 150) return false; q.push([X, Y]); } } return true;
  };
  HD.shut = shut;
  const openNear = (z, x, y) => { const q = G.realm.freeNear(z, x, y); if (q && !shut(z, q.x, q.y)) return q; let best = null; for (let j = -30; j <= 30; j++) for (let i = -50; i <= 50; i++) { const X = x + i, Y = y + j, d = Math.hypot(i, j * AS); if ((!best || d < best.d) && z.inside(X, Y) && !z.blocked(X, Y) && !shut(z, X, Y)) best = { x: X, y: Y, d }; } return best; };
  const setDown = (z, why) => {   // off the ride, on floor
    putMap(z); const p = z.player, r = ride; ride = null; let hurt = false;
    if (z.blocked(p.x, p.y) || shut(z, p.x, p.y)) { const q = why === 'out' && r.safe && r.safe.zone === z.id && r.safe; const to = q || openNear(z, p.x, p.y) || z.def.spawn; put(z, to.x, to.y, 0.25); hurt = why === 'out'; }
    G.state.pos = { x: p.x, y: p.y }; console.log('[hold] off the ride', why, p.x + ',' + p.y);
    if (hurt) { W.log('You step out of place, and the wall spits you back.', 'c-bad'); W.hurtPlayer(W.afterDef(G.realm.T.raw('hold', 'light')), 'the brick', { hit: true }); if (W.fx) W.fx.shake(z, 4, 0.25); }
  };
  HD.setDown = setDown;
  // a step while you are carried is a step inside the place: over whatever they happen to be walking through
  const walk = W.move, can = W.canWalk;
  const stays = (dx, dy) => { const o = HD.now(), x = ride.rx + dx, y = ride.ry + dy; return !!o && Math.abs(x) <= PW / 2 - 0.4 && Math.abs(y) <= PH / 2 - 0.4; };
  W.canWalk = (dx, dy) => (ride ? stays(dx, dy) || can(dx, dy) : can(dx, dy));
  W.move = (dx, dy) => {
    const z = W.zone; if (!ride || !z || z.dying) return walk(dx, dy);
    const p = z.player, secs = W.STEP_TIME / Math.max(0.2, G.stats().speed || 1) / W.scale() * W.stepMul(dx, dy); p.dx = dx; p.dy = dy; W.cd.move = secs;
    if (stays(dx, dy)) { ride.rx += dx; ride.ry += dy; return secs; }
    const x = p.x + dx, y = p.y + dy; if (z.inside(x, y) && !z.blocked(x, y) && !shut(z, x, y)) { put(z, x, y, secs); setDown(z, 'stepped off'); return secs; }
    ride.push = (ride.push || 0) + secs; if (ride.push > 0.22) setDown(z, 'out'); return secs;   // a touch on the edge isn't a step out: keep pushing and it is
  };
  function rideFrame(z, o) {
    const p = z.player, x = Math.round(o.hole.x + ride.rx), y = Math.round(o.hole.y + ride.ry); if (ride.last !== W.held.size && !W.held.size) ride.push = 0; ride.last = W.held.size;
    put(z, x, y, 0.1); if (z.inside(x, y) && !z.blocked(x, y) && !shut(z, x, y)) { ride.safe = { zone: z.id, x, y }; G.state.pos = { x, y }; }
  }
  function strike(z, o, dt) {
    const p = z.player; mercy -= dt; const now = new Set();
    o.ghosts.forEach((g, i) => { if (inBox(g, p.x, p.y, -0.5)) now.add(i); });
    if (o.kind === 'go' && !ride && mercy <= 0 && !HD.inNiche(z, p.x, p.y)) for (const i of now) {
      if (inside.has(i)) continue; const g = o.ghosts[i], ahead = (p.x - g.x) * o.dx + (p.y - g.y) * AS * o.dy; if (ahead < 0) continue;   // only their front walks over you
      // the first round of all, before the goblin with the broom has shown what it does: you are lifted out of the way, once
      if (z.find('hold_broom')) { mercy = 2.5; const q = openNear(z, Math.round(g.x - o.dx * 9), Math.round(g.y - o.dy * 6)); if (q) put(z, q.x, q.y, 0.35); if (HD.fxCold) HD.fxCold(z, p.x, p.y, o); W.log('One of the watch picks you up by the collar, puts you down behind him and walks on. His glove is so cold that it burns.', 'c-magic'); console.log('[hold] lifted out of the way to', p.x + ',' + p.y); break; }
      mercy = 1.4; if (HD.fxCold) HD.fxCold(z, p.x, p.y, o); W.log('The watch walks through you.', 'c-bad'); console.log('[hold] walked over by', i, 'at', p.x + ',' + p.y);
      W.hurtPlayer(W.afterDef(G.realm.T.raw('hold', 'heavy') * G.realm.scale('hold').atk), 'the watch', { hit: true, knock: { dx: o.dx, dy: o.dy, n: 4 } }); break;
    }
    inside = now;
  }

  function strike2(z) {
    const o = HD.second(), p = z.player; if (!o || o.zone !== z.id || o.kind !== 'go' || ride || mercy > 0 || HD.inNiche(z, p.x, p.y)) return; const g = o.ghosts.concat([o.hole]).find((q) => inBox(q, p.x, p.y, -0.5) && (p.x - q.x) * o.dx + (p.y - q.y) * AS * o.dy >= 0); if (!g) return;
    mercy = 1.4; if (HD.fxCold) HD.fxCold(z, p.x, p.y, o); W.log('A second rank of the watch walks through you. There\'s no empty place in this one.', 'c-bad'); W.hurtPlayer(W.afterDef(G.realm.T.raw('hold', 'heavy') * G.realm.scale('hold').atk), 'the watch', { hit: true, knock: { dx: o.dx, dy: o.dy, n: 4 } });
  }

  // ---------------------------------------------------------------- the four tables of the crossing go over
  // Lean on a long side (0.35 s of walking into it) and it tips away from you: whoever is behind it goes down with it, and what's left is a
  // table on its edge, two rows of wood that still stop an axe. The other three stay up until you want them. They're back after a visit
  const TABLES = [94, 126].flatMap((x) => [8, 29].map((y) => ({ x, y, w: 17 })));
  function lean(z, dx, dy) {
    const p = z.player; if (z.id !== C1 || dx || !dy) return false; const q = TABLES.find((t) => p.x >= t.x && p.x < t.x + t.w && p.y + dy >= t.y && p.y + dy < t.y + 4 && z.tileSolid(p.x, p.y + dy)); if (!q || (z.tipped && z.tipped.has(q))) return false;
    const L = z.lean && z.lean.q === q && z.t - z.lean.last < 0.25 ? z.lean : z.lean = { q, t0: z.t }; L.last = z.t; W._lastBump = null; if (z.t - L.t0 < 0.3) return false; (z.tipped = z.tipped || new Set()).add(q); z.lean = null;
    for (let y = q.y; y < q.y + 4; y++) for (let x = q.x; x < q.x + q.w; x++) z.setTile(x, y, HD.BARE); const y0 = dy < 0 ? q.y : q.y + 2; for (let j = 0; j < 2; j++) for (let x = q.x; x < q.x + q.w; x++) z.setTile(x, y0 + j, HD.TIPPED[(x - q.x) % 4 === 0 ? 1 : 0]);
    const box = (e) => e.x > q.x - 3 && e.x < q.x + q.w + 3 && (dy < 0 ? e.y < q.y + 2 && e.y > q.y - 8 : e.y > q.y + 1 && e.y < q.y + 12);
    W.fx.shake(z, 7, 0.25); W.fx.bits(z, q.x + 8, y0 + (dy < 0 ? 0 : 2), { n: 34, glyphs: 'ou-_=', colors: ['#e0dccf', '#a37a4c', '#c8a070'], speed: 30, life: 0.7, dir: dy < 0 ? -Math.PI / 2 : Math.PI / 2, spread: 2.4, w: 16, h: 2 });
    for (const e of z.entities.slice()) if (e.kind === 'enemy' && !e.dead && !e.hidden && !e.boss && box(e)) { e.stun = Math.max(e.stun || 0, 1.6); W.damageEnemy(e, Math.round(G.stats().atk), { src: 'table', at: { x: e.x, y: e.y } }); }
    W.logOnce('hold:table', 'The table goes over, ironing and all.', 'c-ff'); console.log('[hold] a table goes over at', q.x + ',' + q.y, dy < 0 ? 'northward' : 'southward'); return true;
  }
  const move3 = W.move; W.move = (dx, dy) => { const z = W.zone; if (z && !z.dying && lean(z, dx, dy)) return false; return move3(dx, dy); };

  // ---------------------------------------------------------------- your own beetles
  // One let go knows where the seventh stands. While the watch is on this floor it flies to where the empty place will be at the next halt
  // and waits in it; in the fight, to the empty place of the figure (the last knight: the place he'll go to next). Step on it and it's back.
  const whereTo = (z) => {
    const K = z.kn; if (K) { if (K.phase === 'end' || K.phase === 'intro' || !K.slots.length) return null; const men = K.men.filter((m) => !m.dead), s = K.slots[men.length === 1 && K.has ? (((men[0].slot + 2 * K.dir) % 7) + 7) % 7 : K.mid]; return s || null; }
    const o = HD.now(); if (!o || o.zone !== z.id || o.kind === 'ease') return null; if (o.kind !== 'go') return o.hole;
    const L = HD.watch.line, n = L.legs[L.legs.indexOf(o.leg) + 1]; if (!n || n.zone !== z.id) return o.hole; const h = HD.at(L, n.t1 - 0.01); return n.kind === 'halt' && h ? h.hole : { x: n.x + (o.hole.x - o.x), y: n.y + (o.hole.y - o.y) };
  };
  HD.beetleOut = (b, z, dt) => {
    const q = whereTo(z); if (!q) { if (b.led) { b.led = false; b.light.radius = 1.8; if (z.tileSolid(b.x, b.y)) { const f = G.realm.freeNear(z, b.x, b.y); if (f) { b.x = f.x; b.y = f.y; } } G.realm.beetle.sit(b); } return false; }
    if (!b.led) { b.led = true; b.sat = false; b.light.radius = 4; b.fx = b.x; b.fy = b.y; W.logOnce('hold:beetle', 'The beetle flies to a spot where nobody is going to be standing, and waits there.', 'c-ff'); console.log('[hold] a beetle goes to the empty place', Math.round(q.x) + ',' + Math.round(q.y)); }
    const same = z.entities.filter((e) => e.kind === 'twbeetleout' && e.led), i = same.indexOf(b), tx = q.x + ((i % 3) - 1) * (same.length > 1 ? 2 : 0), ty = q.y, dx = tx - b.fx, dy = (ty - b.fy) * AS, d = Math.hypot(dx, dy), s = 44 * dt; b.sat = d < 1.5;
    if (d <= s) { b.fx = tx; b.fy = ty; } else { b.fx += dx / d * s; b.fy += dy / d * s / AS; } b.x = Math.round(b.fx); b.y = Math.round(b.fy); return true;
  };

  // ---------------------------------------------------------------- the goblin with the broom
  // The first time round, somebody else finds out for you: it is sweeping the gate hall with its back to them, in the line of the fifth of them
  const BROOM = { x: 47, y: 20 + PH };
  const broomIn = (z) => { if (z.id === C1 && !G.zoneData('tw_hold_mem').broom && G.realm.standing('knights') && !z.find('hold_broom')) z.spawn({ kind: 'thing', id: 'hold_broom', x: BROOM.x, y: BROOM.y, solid: true, glyph: 'g', color: '#d8e0a0', name: 'a goblin with a broom', sprite: [' .^^.  ', ' (o.o) ', ' /##\\-|', '  /\\  #'], spriteAnchor: { x: 3, y: 2 }, footprint: true, spriteColor: (ch, i, j) => ['#ffd8d0', '#f4ffd8', '#e8c890', '#c8a070'][j], spriteBg: (ch, i, j) => (ch === ' ' ? null : ['#a83428', '#5c7c30', '#6a4a24', null][j]), verb: () => null, desc: 'A goblin with a broom, humming while it sweeps and never looking round.', onBump: () => W.logOnce('hold:broom', '"Mind my heap," says the goblin, without looking round.', 'muted') }); };
  function broomFrame(z, o) {
    const e = z.find('hold_broom'); if (!e || !o || o.zone !== z.id || !moving(o)) return; if (!o.ghosts.some((g) => inBox(g, e.x, e.y, 0))) return; const p = z.player; if (Math.abs(p.x - e.x) > 62 || !z.los || z.los[e.y * z.w + e.x] !== 1) return;   // only while you can see it
    z.remove(e); G.zoneData('tw_hold_mem').broom = true; if (HD.fxCold) HD.fxCold(z, e.x, e.y, o); if (HD.fxFrozen) HD.fxFrozen(z, e.x, e.y); W.log('The watch walks straight through the goblin with the broom. The goblin turns blue and falls over, still holding it.', 'c-bad'); console.log('[hold] the goblin with the broom is walked over');
  }

  // ---------------------------------------------------------------- hooks from the zones (hold.js)
  HD.enter = (z) => {
    broomIn(z);
    z.fxs = z.fxs || []; if (HD.fxWatch) HD.fxWatch(z);
    const o = HD.now(); if (ride) { if (o && o.zone === z.id) { z.player.x = Math.round(o.hole.x + ride.rx); z.player.y = Math.round(o.hole.y + ride.ry); ride.going = false; keepMap(z); } else ride = null; }
    if (!ride && shut(z, z.player.x, z.player.y)) { const q = openNear(z, z.player.x, z.player.y) || z.def.spawn; z.player.x = q.x; z.player.y = q.y; G.state.pos = { x: q.x, y: q.y }; console.log('[hold] out of a shut cell to', q.x + ',' + q.y); }   // a save from before
    if (!HD.watch && z.id === C1) rest = Math.min(rest, 3);
  };
  G.on('playerHurt', (info) => { if (ride && info.hit) info.amount = 0; });   // you aren't there to be hit
  HD.leave = (z) => { if (ride && !ride.going) { putMap(z); ride = null; } inside = new Set(); };
  HD.frame = (z, dt) => {
    if (z.dying) { ride = null; return; }
    if (HD.watch) { HD.watch.t += dt; if (HD.watch.t >= HD.watch.line.T) { HD.watch = null; rest = REST; } }
    else if (!G.realm.standing('knights')) rest = REST;   // nobody left to walk it
    else if ((rest -= dt) <= 0) HD.send(theRound());
    const o = HD.now(), p = z.player;
    if (ride && (!o || !moving(o))) setDown(z, 'halt');
    if (o && o.zone === z.id) {
      if (!ride && moving(o) && inBox(o.hole, p.x, p.y, -0.1) && !(G.realm.carried && G.realm.carried(z))) {
        ride = { rx: p.x - o.hole.x, ry: p.y - o.hole.y, safe: { zone: z.id, x: p.x, y: p.y } }; ride.rx = Math.max(-2, Math.min(2, Math.round(ride.rx))); ride.ry = Math.max(-1, Math.min(1, Math.round(ride.ry))); keepMap(z); console.log('[hold] in the empty place at', p.x + ',' + p.y);
      }
      if (ride) rideFrame(z, o); strike(z, o, dt);
    } else if (ride && o && !ride.going) { putMap(z); ride.going = true; const q = G.data.zones[o.zone].spawn; W.goto(o.zone, q.x, q.y); }   // through the floor: HD.enter puts you in the empty place, which may be inside something
    broomFrame(z, o); if (o || HD.watch) strike2(z); lights(z, o); if (HD.sight) HD.sight(z, o);
  };
  // what they carry lights the rooms: one light in the empty place (the beetles), a weak one either side of it
  function lights(z, o) {
    let e = z.find('hold-lights'); const here = o && o.zone === z.id;
    if (!here) { if (e) z.remove(e); return; }
    const x = Math.round(o.lights.x), y = Math.round(o.lights.y); if (!z.inside(x, y)) { if (e) z.remove(e); return; }
    if (!e) e = z.spawn({ kind: 'thing', id: 'hold-lights', x, y, hidden: true, solid: false, verb: null, name: 'blue lights', light: { radius: 5.5, color: '#9cc0ff', intensity: 0.75, flicker: 0.05 } });
    e.x = x; e.y = y;
  }

  // ---------------------------------------------------------------- THE WAY IN AND OUT
  // Saved, in zoneData('tw_hold_mem'): open (the shield has melted), trophy (what stands on the pedestal), seal (the stairs' seal is
  // open), hall (you have been in the hall of tombs, so the seal beside it is open).
  const RL = G.realm, mem = HD.mem = () => G.zoneData('tw_hold_mem'), TROPHIES = ['lichcrown', 'nagatrophy'], RM = HD.RUIN.mid;
  const nameOf = (id) => (G.data.items[id] ? G.data.items[id].name : id);
  HD.trophies = () => TROPHIES.concat(RL.dead('knights') ? ['holdhelm'] : []).filter((id) => G.data.items[id] && G.has(id));
  const melt = (z, upTo) => { for (const c of HD.SHIELD) if (c.d <= upTo && !c.done) { c.done = true; const s = Math.abs(c.x - RM.x) <= 6 && c.y >= RM.y + 3 && c.y <= RM.y + 7; z.setTile(c.x, c.y, s ? HD.STEPS[c.y - RM.y - 3] : HD.MELT[Math.min(3, Math.floor((1 - c.d) * 4))]); } };
  HD.enterRuin = (z) => {
    for (const c of HD.SHIELD) c.done = false; z.melting = null; if (mem().open) melt(z, 2); if (HD.fxRuin) HD.fxRuin(z);
    if (RL.dead('knights')) for (let y = RM.y - 2; y <= RM.y + 2; y++) for (let x = 1; x < 34; x++) z.setTile(x, y, HD.ROAD);
  };
  HD.ruinFrame = (z, dt) => {
    const p = z.player; if (z.dying) return;
    if (z.melting != null) { z.melting += dt; melt(z, Math.max(0, z.melting - 0.9) / 2.2); if (z.melting > 3.3) { z.melting = null; W.log('There are stairs where the shield was, with lamplight at the bottom and a smell of porridge.', 'c-ff'); } }
    if (mem().open && z.melting == null && Math.abs(p.x - RM.x) <= 6 && p.y >= RM.y + 6 && p.y <= RM.y + 7) { console.log('[hold] down the stairs'); return W.goto('tw_hold1', 32, 6); }
    if (p.x > 5) z.left = false; if (RL.dead('knights') && p.x <= 3 && !z.left) { z.left = true; const P = RL.PLACES.forest, on = P && P.inside.some((id) => ((G.data.zones[id] || {}).entries || {}).road); console.log('[hold] out by the road'); RL.go('forest', on ? 'road' : 'ruin'); }   // on the ground, west of the opened trunks
  };
  HD.climbOut = () => { console.log('[hold] up the roots'); RL.go('forest', 'ruin'); };
  HD.pedestal = (z) => {
    const m = mem(); if (z.melting != null) return;
    if (m.trophy) return G.ui.dialog([{ who: 'the pedestal', text: 'The pedestal is looking after ' + nameOf(m.trophy) + ' for you.' }], [{ label: 'take it back', fn: () => { const id = m.trophy; m.trophy = null; G.give(id); console.log('[hold] the pedestal gives back', id); } }, { label: 'leave it there', esc: true, fn: () => {} }]);
    const have = HD.trophies(); if (!have.length) return W.log(m.open ? 'The pedestal is empty, and the way down is open.' : 'Something about the size of a head used to stand on the pedestal. Six helmets are carved round it, all looking the other way.', 'muted');
    if (m.open && !RL.dead('knights')) return W.log('You\'ve already shown the pedestal what you\'ve got, and the way down is open.', 'muted');
    if (m.open) return;
    const others = Object.keys(G.state.inv).filter((id) => G.has(id) && G.data.items[id] && !have.includes(id) && ['keepsakes', 'food', 'tools'].includes((G.data.items[id].meta || {}).cat)).slice(0, 4), pick = [...others.slice(0, 2), ...have, ...others.slice(2)];
    const wrong = (id) => ({ label: nameOf(id), fn: () => { W.log('You stand ' + nameOf(id) + ' in the hollow, but it leans over to one side, and the six helmets go on looking the other way. You take it back.', 'muted'); } });
    const list = () => G.ui.dialog([{ who: 'the pedestal', text: 'The hollow is deep, with two notches at the front where something would look out.' }], pick.map((id) => (!have.includes(id) ? wrong(id) : { label: nameOf(id), fn: () => { G.take(id); m.trophy = id; m.open = true; z.melting = 0; console.log('[hold] on the pedestal:', id); W.log('The stone grates, and all round you the six carved helmets turn to look.', 'c-ff'); if (W.fx) W.fx.shake(z, 3, 0.9); } })).concat([{ label: 'nothing', esc: true, fn: () => {} }]));
    G.ui.dialog([{ who: 'the pedestal', text: 'The top is worn into a hollow, the size and shape of a helmet, with no dust in it. Six helmets are carved round the edge, all looking the other way.' }], [{ label: 'stand something in it', fn: list }, { label: 'leave it', esc: true, fn: () => {} }]);
  };

  // seals: green opens by hand, for good; red doesn't open to you
  const SEALS = { stairs: { tw_hold1: [215, 133, 243, 135], tw_hold2: [217, 135, 241, 136] }, hall: { tw_hold2: [58, 105, 60, 111] } };
  const wipe = (z, b) => { for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) z.setTile(x, y, HD.BREACH); };
  const openSeal = (z, id, seen) => { mem()[id === 'stairs' ? 'seal' : 'hall'] = true; const b = SEALS[id][z.id]; if (!b) return; wipe(z, b); if (seen && W.fx) { W.fx.bits(z, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, { n: 40, glyphs: '#%=', colors: ['#58b070', '#e04a40'], speed: 26, life: 0.8, w: b[2] - b[0], h: 2 }); W.fx.shake(z, 5, 0.3); } };
  HD.openSeal = openSeal;
  HD.seal = (z, x, y) => {
    if (z.id === 'tw_hold1') return W.logOnce('hold:red', 'The red seal has no handle on this side. It would take something a lot heavier than you to open it.', 'muted');
    const id = x > 150 ? 'stairs' : 'hall'; if (id === 'hall' && !mem().hall && !RL.dead('knights')) return W.logOnce('hold:sealh', 'The seal opens a little, and then it\'s pushed shut again from the other side. It sounds as if there\'s a very big room behind it.', 'muted');
    openSeal(z, id, true); W.log('The seal turns like a millstone and rolls out of the way.', 'c-ff'); console.log('[hold] seal open:', id);
  };
  // after the six are dead the walls stay open all along both rounds: 9 columns or 5 rows wide, ragged
  // seen: while you watch, so they open a few cells a frame, nearest first (all at once is a fifth of a second standing still)
  HD.breaches = (z, seen) => {
    let n = 0; const L0 = []; for (const L of [UPPER, HOME]) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if (a.zone !== b.zone || a.zone !== z.id) continue; const wx = a.x === b.x ? 4 : 0, wy = a.y === b.y ? 2 : 0; for (let y = Math.min(a.y, b.y) - wy; y <= Math.max(a.y, b.y) + wy; y++) for (let x = Math.min(a.x, b.x) - wx; x <= Math.max(a.x, b.x) + wx; x++) { if (x < 3 || y < 1 || !z.inside(x, y) || !z.opaqueAt(x, y)) continue; const edge = wx ? Math.abs(x - a.x) === 4 : Math.abs(y - a.y) === 2; if (edge && W.fx.hash(x >> (wx ? 0 : 2), y >> 1, 3) < 0.45) continue; if (seen) L0.push([x, y]); else z.setTile(x, y, HD.BREACH); n++; } }
    if (seen) { const p = z.player; z.opening = L0.sort((a, b) => Math.hypot(b[0] - p.x, (b[1] - p.y) * AS) - Math.hypot(a[0] - p.x, (a[1] - p.y) * AS)); console.log('[hold] the walls stay open:', n, 'cells'); }
  };
  const enter0 = HD.enter, frame0 = HD.frame; let stairs = false;
  HD.enter = (z) => {
    enter0(z); const m = mem(); if (m.seal && SEALS.stairs[z.id]) wipe(z, SEALS.stairs[z.id]); if (m.hall && SEALS.hall[z.id]) wipe(z, SEALS.hall[z.id]); if (RL.dead('knights')) HD.breaches(z);
  };
  HD.frame = (z, dt) => {
    const p = z.player; if (!ride && !z.dying && !(RL.carried && RL.carried(z))) {
      if (z.id === C1 && p.y <= 3 && p.x >= 27 && p.x <= 37) { console.log('[hold] up the stairs'); return RL.go('hold', 'shield') || W.goto('tw_hold', RM.x - 10, RM.y + 5); }
      // you come off the stairs with the key still down: they take you again once you have let go of it
      if (stairs && p.y < 134 && !W.held.has('s') && !W.held.has('arrowdown')) stairs = false; if (stairs) return frame0(z, dt);
      if (z.id === C1 && mem().seal && p.y >= 134 && p.x >= 215 && p.x <= 243) { stairs = true; return W.goto(C2, 229, 131); }
      if (z.id === C2 && mem().seal && p.y >= 135 && p.x >= 217 && p.x <= 241) { stairs = true; return W.goto(C1, 229, 130); }
    }
    frame0(z, dt);
  };

  // ---------------------------------------------------------------- WHO LIVES THERE
  // Each room has a squad (SQUADS). They stay in their room, take notice when you come into it, and no more than four strike at
  // once (claim). Pictures for what they do are in hold-fx.js (HD.fxMob). A room cleared stays empty for ten minutes of play.
  const T = RL.T, fxm = () => HD.fxMob || {}, raw = (how) => T.raw('hold', how), loose1 = (how) => raw(how) * RL.scale('hold').atk;   // a creature's own blows get its step by themselves (core.js, e.mul); loose1: for blows that are nobody's
  const d2 = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS);
  const claim = (z, secs) => { z.strikes = (z.strikes || []).filter((t) => t > z.t); if (z.strikes.length >= 4) return false; z.strikes.push(z.t + secs); return true; };
  const slow = (z, e) => (z.slime || []).some((q) => Math.abs(q.x - e.x) <= q.w / 2 && Math.abs(q.y - e.y) <= q.h / 2);
  // A step needs room for the feet only (five cells): a head may stand in front of a table behind it.
  const feet = (e, z, dx, dy) => { for (let i = -2; i <= 2; i++) if (z.tileSolid(e.x + dx + i, e.y + dy)) return false; e.footprint = false; const ok = W.ai.step(e, z, dx, dy); e.footprint = true; if (ok) e.walked = z.t; return ok; };
  const ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // one step toward (sign 1) or away from (-1) a point, at so many columns a second. Straight if it can; toward you, else round by the distance map
  const go = (e, z, to, v, sign = 1) => {
    e.speed = v * (slow(z, e) && e.enemy !== 'holdslime' ? 0.3 : 1); if (e.moveCd > 0) return true; const dx = (to.x - e.x) * sign, dy = (to.y - e.y) * AS * sign, sx = Math.sign(dx), sy = Math.sign(dy), far = Math.abs(dx) > Math.abs(dy);
    const you = sign > 0 && to === z.player, clear = !you || z.los[e.y * z.w + e.x] === 1; if (clear && (sx || sy) && z.t > (e.about || 0) && feet(e, z, sx, sy)) return true;
    if (you) { e.about = z.t + 0.8; const at = (x, y) => { const n = z.dmap[y * z.w + x]; return n >= 0 ? n : 1e9; }; const n = at(e.x, e.y); for (const [a, b] of ROUND.slice().sort((q, r) => at(e.x + q[0], e.y + q[1]) - at(e.x + r[0], e.y + r[1]))) if (at(e.x + a, e.y + b) <= n && feet(e, z, a, b)) return true; }
    for (const [a, b] of far ? [[sx, 0], [0, sy]] : [[0, sy], [sx, 0]]) if ((a || b) && feet(e, z, a, b)) return true;
    const side = e.side || (e.side = Math.random() < 0.5 ? 1 : -1); if (feet(e, z, far ? 0 : side, far ? side : 0)) return true; e.side = -side; return false;
  };
  const face = (e, z) => { e.face = z.player.x >= e.x ? 1 : -1; };
  const mob = (d) => G.registerEnemy(Object.assign({ glyph: 'g', atk: 0, def: 0, speed: 10, sight: 40, dayOk: true, footprint: true, spriteWhole: true, drops: { fireflies: 0 }, unique: false, heeds: (e) => !!e.woke }, d, { hp: T.hp('hold', d.role), spriteColor: (ch, i, j, e) => HD.draw.mobColor(ch, i, j, e), spriteBg: (ch, i, j, e) => HD.draw.mobBg(ch, i, j, e), ai(e, z, dt) { if (z !== W.zone || z.dying) return; e.st = e.st || 'idle'; e.stT = (e.stT || 0) + dt; if (awake(e, z, dt)) d.think(e, z, dt); HD.draw.pose(e, z); } }));
  const set = (e, st) => { e.st = st; e.stT = 0; };
  // busy until you are in its room (or have hit it), and back to its place when you have gone
  const roomOf = (id) => SQUADS.find((q) => q.id === id), inRoom = (q, p, g = 0) => p.x >= q.box[0] - g && p.x <= q.box[2] + g && p.y >= q.box[1] - g && p.y <= q.box[3] + g;
  // in the empty place while they stand at a halt you are still being escorted, and nobody down here touches what the watch is guarding
  const escorted = (z) => { const o = HD.now(), p = z.player; return !!o && o.zone === z.id && o.kind === 'halt' && [o.hole, o.old || o.hole].some((h) => Math.abs(p.x - h.x) <= PW / 2 + 1 && Math.abs(p.y - h.y) <= PH / 2 + 1); };
  function awake(e, z, dt) {
    if (z.crab === e) return true;   // it is on your head, wherever you go
    if (e.hidden && e.to && e.st !== 'jump' && e.st !== 'leap' && !e.hid) { e.hidden = false; e.x = e.to.x; e.y = e.to.y; }   // its jump was cut short: it came down all the same
    const p = z.player, q = e.seat ? roomOf('mess') : roomOf(e.squad); if (!q) return true; if (!e.woke && e.dine && toTable(e, z)) return false; const here = inRoom(q, p, e.woke ? 6 : 0) && !HD.riding() && !escorted(z);
    if (!here || e.hid || !e.woke) { e.engaged = false; e.noticed = false; }   // not a fight yet (the side panel, the lantern)
    if (!here) { if (e.woke) { e.woke = false; set(e, 'idle'); } const at = e.seat || e.home; if (at && d2(e, at) > 3) go(e, z, at, 9); return false; }
    if (!e.woke) { const near = d2(e, p) < (q.near || 60); if (!near && e.hp >= e.maxHp) return false; e.woke = true; e.wait = (q.slowly ? 1.1 : 0.35) + Math.random() * 0.7; set(e, 'idle'); if (q.word && !(z.told = mem().told = mem().told || {})[q.id] && (z.told[q.id] = true)) W.logOnce('hold:' + q.id, q.word, 'muted'); }
    if ((e.wait -= dt) > 0) { face(e, z); return false; } return !comeOut(e, z, dt);
  }
  // Ten seconds of doing nothing with you in the room (cornered, or something in the way), and nothing has hit it: out it comes, over whatever it is
  const OUT = 10;
  function comeOut(e, z, dt) {
    const p = z.player; if (e.st === 'leap') { if (e.stT > 0.7) { e.hidden = false; e.x = e.to.x; e.y = e.to.y; if (fxm().thud) fxm().thud(z, e.x, e.y); set(e, 'idle'); } return true; }
    const lobs = ['holdslime', 'holdcook', 'holdthrow'].includes(e.enemy);   // one that throws from where you can't get at it gives up its corner too, after a while
    if (e.hid || (z.up && z.up(e.x, e.y)) || (e.st !== 'idle' && !lobs) || e.hp < (e.lastHp == null ? e.hp : e.lastHp)) { e.lastHp = e.hp; e.lost = 0; return false; }
    e.lost = (e.lost || 0) + dt; if (e.lost < OUT + (lobs ? 5 : 0) || e.st !== 'idle') return false; e.lost = 0; const a = Math.atan2(e.y - p.y, (e.x - p.x) / AS); let to = null; for (const q of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) { const x = Math.round(p.x + Math.cos(a + q) * 14), y = Math.round(p.y + Math.sin(a + q) * 14 / AS); if (z.inside(x, y) && !z.tileSolid(x, y) && z.los[y * z.w + x] === 1 && z.dmap[y * z.w + x] >= 0 && feetRoom(z, x, y)) { to = { x, y }; break; } }
    if (!to) return false; e.to = to; e.hidden = true; if (fxm().jump) fxm().jump(z, e, to, 0.7); set(e, 'leap'); W.logOnce('hold:out', 'One of them gets tired of waiting and jumps over to you.', 'c-bad'); console.log('[hold]', e.enemy, 'comes out to', to.x + ',' + to.y); return true;
  }
  const feetRoom = (z, x, y) => { for (let i = -2; i <= 2; i++) if (z.tileSolid(x + i, y)) return false; return true; };

  // REDCAP: runs in, chops, hops back. Several of them and you are never let stand
  mob({ id: 'holdred', name: 'a redcap', color: '#d05a40', role: 'light', desc: 'A goblin in a red cap and most of a uniform, with a cleaver in its hand and a napkin still tucked into its collar.', think(e, z) {
    const p = z.player, d = d2(e, p); face(e, z); if (keg(e, z)) return;
    if (e.st === 'chop') { if (e.stT > 0.62) set(e, 'back'); return; } if (e.st === 'back') { go(e, z, p, 17, -1); if (e.stT > 0.75 + (e.lag || 0)) set(e, 'idle'); return; }
    if (d > 7.5) return void go(e, z, p, 17); if (e.stT < 0.25 || !claim(z, 0.7)) return void (d < 12 && go(e, z, p, 8, -1));
    set(e, 'chop'); e.lag = Math.random() * 0.8; const a = Math.atan2((p.y - e.y) * AS, p.x - e.x), cx = Math.round(e.x + Math.cos(a) * 6), cy = Math.round(e.y + Math.sin(a) * 6 / AS); RL.blow(z, { cells: RL.disc(cx, cy, 10), tell: 0.6, raw: raw('light'), name: 'a redcap\'s cleaver', by: e, heavy: false, onLand: (zz) => fxm().chop && fxm().chop(zz, e, cx, cy) });
  } });
  // SPEAR THROWER: stands behind a rail or a table and throws at where you are
  mob({ id: 'holdthrow', name: 'a spear goblin', color: '#b8a060', role: 'light', desc: 'A goblin hugging eleven spears. It hasn\'t got anywhere to put them down.', think(e, z) {
    const p = z.player, d = d2(e, p); face(e, z); if (e.st === 'jump') { if (e.stT > 0.7) { e.hidden = false; e.x = e.to.x; e.y = e.to.y; if (fxm().thud) fxm().thud(z, e.x, e.y); set(e, 'idle'); } return; }
    // up on the gallery nobody can get at it: when its spears are gone, or everybody below is, down it comes
    if (z.up && z.up(e.x, e.y) && !z.up(p.x, p.y) && e.st === 'idle' && ((e.threw || 0) >= 6 || !z.entities.some((m) => m.squad === e.squad && !m.dead && !z.up(m.x, m.y)))) { e.to = RL.freeNear(z, Math.max(222, Math.min(238, e.x)), Math.max(94, Math.min(106, e.y))); if (fxm().jump) fxm().jump(z, e, e.to, 0.7); e.hidden = true; W.logOnce('hold:jump', 'The spear goblin climbs over the rail and jumps down to you.', 'c-bad'); set(e, 'jump'); return; }
    if (keg(e, z)) return; if (e.st === 'throw') { if (e.stT > 0.95) set(e, 'idle'); return; } if (d < 14) go(e, z, p, 12, -1);
    if (e.stT < 1.3 + (e.lag || 0) || d > 80 || z.los[e.y * z.w + e.x] !== 1 || !claim(z, 0.9)) return; set(e, 'throw'); e.threw = (e.threw || 0) + 1; e.lag = Math.random(); const at = { x: p.x, y: p.y };
    if (fxm().spear) fxm().spear(z, e, at, 0.85); RL.blow(z, { cells: RL.disc(at.x, at.y, 7), tell: 0.85, raw: raw('light'), name: 'a thrown spear', by: e, heavy: false, keep: true });
  } });
  // GOBLIN KNIGHT: one on the other's shoulders. Its shield takes everything from in front; its legs turn slowly. Get behind it
  mob({ id: 'holdknight', name: 'a goblin knight', color: '#cdbb86', role: 'heavy', desc: 'Two goblins sharing one coat of mail, with one standing on the other\'s shoulders. They\'ve got a very long spear, and their shield is a door.',
    onDamage(e, n, o, z) { const p = z.player, front = (p.x - e.x) * e.face > 0 && !e.bare; if (!o.at || !front) { if (fxm().plate) fxm().plate(z, e); e.turn = (e.turn || 0) + 0.45; return n * (front ? 1 : 1.15); } if (fxm().clang) fxm().clang(z, e); W.logOnce('hold:shield', 'Your blow bounces off the goblin knight\'s shield. You can\'t get through it.', 'muted'); return 0; },
    offShield(e) { if (e.bare) return false; return e.bare = true; },   // the ball and chain (hold-set.js)
    onDeath(e, z) { const s = z.spawn({ kind: 'enemy', enemy: 'holdred', id: e.id + 'top', x: e.x, y: e.y }); Object.assign(s, { squad: e.squad, home: e.home, woke: true, wait: 0.8, mad: true }); W.log('The goblin on the bottom lies down, but the one on top jumps off and keeps fighting.', 'muted'); }, think(e, z, dt) {
      const p = z.player, want = p.x >= e.x ? 1 : -1; e.face = e.face || 1;
      if (e.st === 'aim') { if (e.stT > 1.5) set(e, 'spent'); return; } if (e.st === 'spent') { if (e.stT > 1.3) set(e, 'idle'); return; } if (keg(e, z)) return;
      if (want !== e.face) { e.turn = (e.turn || 0) + dt; if (e.turn > 1.25) { e.face = want; e.turn = 0; } return; } e.turn = 0;   // the legs take a second and a quarter
      const reach = Math.abs(p.x - e.x), off = Math.abs(p.y - e.y); if (reach < 17 && off <= 2 && e.stT > 0.5 && claim(z, 1.5)) { set(e, 'aim'); const x0 = e.x + e.face * 3, cells = RL.rect(e.face > 0 ? x0 : x0 - 29, e.y - 2, 30, 5); RL.blow(z, { cells, tell: 1.5, raw: raw('worst'), name: 'a goblin knight\'s spear', by: e, heavy: true, knock: { dx: e.face, dy: 0, n: 4 }, down: 0.5, onLand: (zz) => fxm().thrust && fxm().thrust(zz, e) }); return; }
      if (reach < 14 && off > 2) go(e, z, { x: e.x, y: p.y }, 12); else go(e, z, p, 15);   // straight at you behind the door
    } });
  // CHAIN GOBLIN: the ball goes round, wider, and then goes. It breaks seals from the red side, and other goblins
  mob({ id: 'holdchain', name: 'a chain goblin', color: '#a8b0b8', role: 'medium', desc: 'A goblin with enormous arms, swinging an iron ball on a chain. It says sorry to the ball whenever it drops it.', think(e, z, dt) {
    const p = z.player, d = d2(e, p); face(e, z); e.ball = e.ball || { x: e.x + 4, y: e.y, a: Math.random() * 6 }; const b = e.ball;
    if (e.st === 'swirl') { b.a += dt * (6 + e.stT * 6); const r = 5 + e.stT * 5; b.x = e.x + Math.cos(b.a) * r; b.y = e.y + Math.sin(b.a) * r / AS; if (e.stT > 1.3) { set(e, 'out'); b.x = e.x; b.y = e.y; b.hit = new Set(); } return; }
    if (e.st === 'out') { b.x += Math.cos(e.aim) * 95 * dt; b.y += Math.sin(e.aim) * 95 * dt / AS; if (smash(z, e, b) || e.stT > 0.38) set(e, 'drag'); return; }
    if (e.st === 'drag') { if (e.stT > 0.7) { const k = Math.min(1, dt * 3.2); b.x += (e.x - b.x) * k; b.y += (e.y - b.y) * k; } if (e.stT > 1.9) set(e, 'idle'); return; }
    b.a += dt * 3; b.x = e.x + Math.cos(b.a) * 5; b.y = e.y + Math.sin(b.a) * 5 / AS; if (d > 30 || z.los[e.y * z.w + e.x] !== 1) return void go(e, z, p, 11); if (d < 10) go(e, z, p, 9, -1);
    if (e.stT < 0.8 || !claim(z, 1.3)) return; set(e, 'swirl'); const a = e.aim = Math.atan2((p.y - e.y) * AS, p.x - e.x), cells = []; for (let y = -22; y <= 22; y++) for (let x = -40; x <= 40; x++) { const u = x * Math.cos(a) + y * AS * Math.sin(a), v = Math.abs(-x * Math.sin(a) + y * AS * Math.cos(a)); if (u > 5 && u < 38 && v < 3.4) cells.push({ x: e.x + x, y: e.y + y }); }
    RL.blow(z, { cells, tell: 1.3, raw: raw('heavy'), name: 'a ball on a chain', by: e, heavy: true, knock: 3 });
  } });
  // true: it has hit something that stops it
  function smash(z, e, b) {
    const x = Math.round(b.x), y = Math.round(b.y); if (!z.inside(x, y)) return true;
    for (const m of z.entities.slice()) if (m.kind === 'enemy' && m !== e && !m.dead && !m.boss && !b.hit.has(m) && Math.abs(m.x - x) < 4 && Math.abs(m.y - y) < 3) { b.hit.add(m); W.damageEnemy(m, T.hp('hold', 2), { src: 'ball' }); }
    if (z.id === C1 && y >= 131 && x >= 213 && x <= 245 && !mem().seal) { openSeal(z, 'stairs', true); W.log('The ball smashes straight through the red seal.', 'c-ff'); console.log('[hold] the ball broke the seal'); return true; }
    if (!z.tileSolid(x, y)) return false; if (fxm().thud) fxm().thud(z, x, y); return true;
  }
  // HELMET CRAB: a helmet on a shelf, or on a statue with no head. It drops on yours: you see a strip, the way you face, until you walk into a wall
  mob({ id: 'holdcrab', name: 'a helmet crab', color: '#c8d4dc', role: 'light', desc: 'A crab that lives in a helmet.', onDeath(e, z) { if (z.crab === e) z.crab = null; }, think(e, z) {
    const p = z.player, d = d2(e, p); if (e.st === 'on') { e.x = p.x; e.y = p.y; if (z.crab !== e) { e.hidden = false; e.solid = true; set(e, 'idle'); } return; }
    if (e.st === 'dazed') { if (e.stT > 2.2) set(e, 'idle'); return; } if (e.st === 'lift') { if (e.stT > 0.95) set(e, 'idle'); return; }
    if (e.hid && d > 15) return; e.hid = false; if (d > 13) return void go(e, z, p, 14); if (e.stT < 0.5 || z.crab || !claim(z, 0.8)) return void go(e, z, p, 10, -1);
    set(e, 'lift'); const at = { x: p.x, y: p.y }; if (fxm().leap) fxm().leap(z, e, at, 0.75);
    RL.blow(z, { cells: RL.disc(at.x, at.y, 8), tell: 0.75, raw: raw('chip'), name: 'a helmet crab', by: e, heavy: false, onLand: (zz, how) => { const f = beside(zz, at.x, at.y); e.x = f.x; e.y = f.y; if (how === 'hit' && !zz.crab && !e.dead && !zz.dying) { zz.crab = e; e.solid = false; set(e, 'on'); W.logOnce('hold:crab', 'The crab lands on your head and its visor snaps shut. It smells of old soup in there, and you can only see what\'s straight ahead.', 'c-bad'); console.log('[hold] a crab on your head'); } } });
  } });
  // a free cell beside (x, y) with nothing solid between: never the other side of a wall or of bars
  const beside = (z, x, y) => { for (const [a, b] of [[4, 0], [-4, 0], [3, 1], [-3, 1], [0, 2], [0, -2], [2, 0], [-2, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { let ok = true; for (let i = 1; i <= 4 && ok; i++) { const X = Math.round(x + a * i / 4), Y = Math.round(y + b * i / 4); ok = z.inside(X, Y) && !z.tileSolid(X, Y); } if (ok && !z.blocked(x + a, y + b)) return { x: x + a, y: y + b }; } return G.realm.freeNear(z, x, y) || { x, y }; };
  const bump = (z) => { const e = z.crab; if (!e) return; z.crab = null; e.hidden = false; const f = beside(z, z.player.x, z.player.y); e.x = f.x; e.y = f.y; e.solid = true; set(e, 'dazed'); if (fxm().thud) fxm().thud(z, e.x, e.y); W.logOnce('hold:crab2', 'You walk into the wall, and the crab lets go of your head and lies there rocking.', 'c-ff'); console.log('[hold] the crab is off'); };
  const move1 = W.move; W.move = (dx, dy) => { const z = W.zone, p = z && z.player; if (!z || !z.crab || z.dying) return move1(dx, dy); const x = p.x, y = p.y, r = move1(dx, dy); if (W.zone === z && p.x === x && p.y === y && z.tileSolid(x + dx, y + dy)) bump(z); return r; };
  // SLIME BEETLE: keeps ten paces off and lobs. What lands sticks, you or anybody. Cut off its way out
  mob({ id: 'holdslime', name: 'a slime beetle', color: '#7ae04a', role: 'medium', desc: 'A bright green beetle as big as a sheep, with a dome of jelly on its back. There\'s a boot floating in the jelly.', onDeath(e, z) { patch(z, e.x, e.y, 11, 6); if (fxm().burst) fxm().burst(z, e.x, e.y); }, think(e, z) {
    const p = z.player, d = d2(e, p); face(e, z);
    if (e.st === 'lob') {
      if (e.stT > 0.6 && !e.gone) { e.gone = true; const at = { x: p.x + Math.round(G.rand(-2, 2)), y: p.y + Math.round(G.rand(-1, 1)) }; if (fxm().lob) fxm().lob(z, e, at, 0.8); RL.blow(z, { cells: RL.rect(at.x - 5, at.y - 2, 11, 5), tell: 0.8, raw: raw('light'), name: e.enemy === 'holdcook' ? 'a ladle of hot porridge' : 'a gob of slime', by: e, heavy: false, keep: true, onLand: (zz) => { patch(zz, at.x, at.y, 11, 5); if (e.enemy === 'holdcook') zz.slime[zz.slime.length - 1].c = [214, 190, 140]; if (fxm().burst) fxm().burst(zz, at.x, at.y, true); } }); }
      if (e.stT > 1.5) { e.gone = false; e.lobs = (e.lobs || 0) + 1; set(e, e.lobs % 3 && d >= 14 ? 'lob' : 'idle'); } return;
    }
    if (d < 24) { go(e, z, p, 20, -1); if (d < 14) return; } else if (d > 44) go(e, z, p, 12); if (e.stT > 1.8 && d < 60 && z.los[e.y * z.w + e.x] === 1 && claim(z, 1.4)) set(e, 'lob');
  } });
  const patch = (z, x, y, w, h) => { (z.slime = z.slime || []).push({ x, y, w, h, t: z.t }); };
  // THE COOK (step 2): has had enough, and brings the pot. It sticks like slime
  mob({ id: 'holdcook', name: 'the cook', color: '#f0e8d8', role: 'heavy', desc: 'The goblin cook, who makes forty bowls of porridge three times a day and has never been thanked for it.', think: (e, z, dt) => G.data.enemies.holdslime.think(e, z, dt) });
  // DRUMMER (step 1): comes with a squad and keeps away from you. Leave him standing for nine seconds and he has called the watch
  mob({ id: 'holddrum', name: 'a drummer', color: '#d8b070', role: 'light', desc: 'A goblin who isn\'t allowed a cleaver. It\'s been given a drum instead, and told exactly when to hit it.', think(e, z, dt) {
    const p = z.player, d = d2(e, p); face(e, z); if (d < 26) go(e, z, p, 15, -1); e.beat = (e.beat || 0) + dt; const k = Math.floor(e.beat * 2.5); if (k !== e.last) { e.last = k; set(e, k % 2 ? 'drum' : 'idle'); if (k % 2 && HD.fxRing && e.beat > 6) HD.fxRing(z, e); } if (e.beat > 2) W.logOnce('hold:drum', 'The goblin starts to drum, and a long way off you hear boots marching in time with it.', 'c-bad');
    if (e.beat < 9) return; e.beat = -14; const L = HD[z.id].statues.filter((s) => s.arms).sort((a, b) => d2(a, p) - d2(b, p))[0]; console.log('[hold] the drummer calls the watch'); const o = HD.now(); if (L && !HD.riding() && !(o && o.zone === z.id && d2(o, p) < 60)) HD.send(HD.callLine(z, L));
  } });
  // SAPPER: all the goblins in the room look at it, and then it runs, and they run too
  mob({ id: 'holdsapper', name: 'a sapper', color: '#e0a040', role: 'light', desc: 'A goblin carrying a keg nearly as big as itself, and trying not to breathe on it.', onDeath(e, z) { if (!e.used) plant(z, e, 1.6); }, think(e, z) {
    const p = z.player, d = d2(e, p); face(e, z); if (e.used) { go(e, z, p, e.stT < 3.5 ? 21 : 12, -1); if (e.stT > 9) { e.used = false; set(e, 'idle'); } return; }
    if (d > 9) return void go(e, z, p, 13); if (e.stT < 0.3) return; e.used = true; plant(z, e, 3); set(e, 'run');
  } });
  function plant(z, e, secs) {
    const k = { x: e.x, y: e.y, t: z.t, secs }; z.kegs = (z.kegs || []).filter((q) => q.t + q.secs > z.t); z.kegs.push(k); if (fxm().keg) fxm().keg(z, k); W.logOnce('hold:keg', 'All the goblins in the room look at the keg, and then they run away from it.', 'c-bad');
    RL.blow(z, { cells: RL.disc(k.x, k.y, 31), tell: secs, raw: loose1('heavy'), name: 'a keg of powder', heavy: true, hazard: true, keep: true, knock: 4, onLand: (zz) => { if (fxm().boom) fxm().boom(zz, k); for (const m of zz.entities.slice()) if (m.kind === 'enemy' && !m.dead && !m.boss && d2(m, k) < 15.5) W.damageEnemy(m, T.hp('hold', 5), { src: 'keg' }); } });
  }
  const keg = (e, z) => { const k = (z.kegs || []).find((q) => q.t + q.secs > z.t && d2(q, e) < 21); if (!k || e.st === 'chop') return false; go(e, z, k, 21, -1); return true; };
  // KOBOLD: goes through your pockets and makes for the way out
  mob({ id: 'holdkobold', name: 'a kobold', color: '#c88a54', role: 1, desc: 'A kobold with big ears and a stolen spoon.', think(e, z) {
    const p = z.player, d = d2(e, p), out = z.id === C1 ? { x: 118, y: 5 } : { x: 146, y: 56 }; face(e, z);
    if (e.carrying) { go(e, z, out, 21); if (d2(e, out) < 4) { W.log('The kobold gets away with what it stole from you.', 'c-bad'); z.remove(e); } return; } if (d > 5) return void go(e, z, p, 20); if (e.stT < 0.5) return; set(e, 'idle'); if (!W.steal(e, { food: true })) W.steal(e, { fireflies: Math.round(G.state.fireflies * 0.002) });
  } });

  // who is where. near: how close before they notice (they are busy). slowly: they have to find their helmets
  const SQUADS = HD.SQUADS = [
    { id: 'crossing', zone: C1, box: [80, 3, 156, 37], word: 'Three red caps come up from behind the ironing, and then the point of a spear.', who: [['holdred', 100, 14], ['holdred', 136, 14], ['holdred', 136, 26], ['holdthrow', 134, 6], ['holdthrow', 102, 34]] },
    { id: 'mess', zone: C1, box: [168, 4, 216, 36], slowly: true, near: 34, word: 'The tables are laid for forty, but only four goblins are eating. They all start looking for their helmets.', who: [['holdred', 194, 16], ['holdred', 200, 24], ['holdred', 188, 24], ['holdsapper', 208, 28]] },
    { id: 'stalls', zone: C1, box: [228, 4, 256, 36], word: 'Something wet shifts in the straw.', who: [['holdslime', 246, 8], ['holdslime', 246, 20], ['holdred', 236, 30]] },
    { id: 'bunks', zone: C1, box: [10, 48, 52, 76], slowly: true, near: 13, who: [['holdred', 24, 54], ['holdred', 38, 58], ['holdred', 24, 72], ['holdthrow', 38, 70]] },
    { id: 'yard', zone: C1, box: [60, 86, 132, 134], near: 46, word: 'A goblin squad is drilling on the sand, and it stops when it sees you.', who: [['holdknight', 76, 112], ['holdred', 82, 104], ['holdred', 82, 120], ['holdthrow', 68, 112]] },
    { id: 'chain', zone: C1, box: [146, 88, 188, 134], word: 'The goblins in the yard are all practising at once, with their iron balls going round and round.', who: [['holdchain', 156, 105], ['holdchain', 178, 93], ['holdchain', 178, 116], ['holdchain', 156, 128]] },
    { id: 'balcony', zone: C1, box: [204, 88, 254, 136], word: 'There are spears along the gallery, and something heavy at the head of the stairs.', who: [['holdchain', 229, 106], ['holdthrow', 207, 98], ['holdthrow', 251, 98], ['holdthrow', 210, 120], ['holdred', 236, 104]] },
    { id: 'foundry', zone: C1, box: [156, 42, 256, 82], who: [['holdknight', 176, 62], ['holdsapper', 224, 48]] },
    { id: 'treasure', zone: C1, box: [82, 48, 107, 72], hid: true, who: [['holdcrab', 90, 66], ['holdcrab', 92, 70], ['holdcrab', 98, 58]] },
    { id: 'armoury', zone: C2, box: [4, 2, 60, 38], hid: true, word: 'The shelves are full of helmets, right up to the ceiling, and one of them is scratching itself.', who: [['holdcrab', 14, 10], ['holdcrab', 46, 10], ['holdcrab', 22, 31], ['holdcrab', 52, 31], ['holdcrab', 40, 24]] },
    { id: 'north', zone: C2, box: [62, 16, 212, 25], near: 58, hid: true, word: 'This is a long passage, and something at the far end of it is wobbling.', who: [['holdcrab', 74, 22], ['holdslime', 112, 20], ['holdcrab', 122, 18], ['holdcrab', 150, 22], ['holdslime', 172, 20], ['holdcrab', 180, 18]] },
    { id: 'pit', zone: C2, box: [156, 42, 256, 82], hid: true, who: [['holdslime', 238, 62], ['holdcrab', 190, 78], ['holdcrab', 218, 46]] },
    { id: 'heap', zone: C2, box: [204, 88, 254, 136], word: 'The gallery has fallen in, and something green is living on top of the heap.', who: [['holdslime', 232, 110], ['holdslime', 226, 115], ['holdslime', 238, 114]] },
    { id: 'cells', zone: C2, box: [114, 43, 148, 69], who: [['holdkobold', 136, 58], ['holdkobold', 142, 54]] },
  ];
  const clock = () => G.state.playTime || 0, AWAY = 600;
  HD.fill = (z) => {
    const m = mem(); m.clear = m.clear || {}; z.slime = []; z.kegs = []; z.crab = null; z.squads = {};
    for (const q of SQUADS) if (q.zone === z.id && !(m.clear[q.id] && clock() - m.clear[q.id] < AWAY)) { z.squads[q.id] = true; const S9 = RL.step('hold'); q.who.concat(S9 >= 1 && (q.id === 'crossing' || q.id === 'yard') ? [['holddrum', q.box[0] + 8, q.box[1] + 12]] : [], S9 >= 2 && q.id === 'mess' ? [['holdcook', 204, 15]] : []).forEach(([enemy, x, y], i) => { const at = RL.freeNear(z, x, y) || { x, y }, e = z.spawn({ kind: 'enemy', enemy, id: 'hold_' + q.id + i, x: at.x, y: at.y }); e.squad = q.id; e.home = { x: at.x, y: at.y }; e.hid = !!q.hid && enemy === 'holdcrab'; e.face = 1; HD.draw.pose(e, z); }); }
    if (HD.fxLife) HD.fxLife(z);
  };
  const enter1 = HD.enter, frame1 = HD.frame;
  HD.enter = (z) => { enter1(z); HD.fill(z); };
  HD.frame = (z, dt) => {
    if (z.dying) z.crab = null; z.slime = (z.slime || []).filter((q) => z.t - q.t < 10); const p = z.player;
    if (!ride && !z.dying && z.slime.some((q) => Math.abs(q.x - p.x) <= q.w / 2 && Math.abs(q.y - p.y) <= q.h / 2) && !G.stats().sure) W.status.add('slowed', { s: 0.4 });
    for (const id in z.squads) if (z.squads[id] && !z.entities.some((e) => e.squad === id && !e.dead)) { z.squads[id] = false; mem().clear[id] = clock() || 1; console.log('[hold] cleared:', id); }
    if (z.crab && z.visor && z.fxs && z.fxs[z.fxs.length - 1] !== z.visor) { z.fxs = z.fxs.filter((f) => f !== z.visor); z.fxs.push(z.visor); }   // the visor over everything else
    frame1(z, dt);
  };

  // ---------------------------------------------------------------- THE BELL
  // Every four minutes a bell goes in the mess, and for fifty seconds every goblin upstairs who isn't busy with you is at table. They trot
  // off while you can see them, and are there as soon as you can't; and back the same way.
  const BELL = { first: 95, every: 240, lasts: 50 }, SEATS = []; for (const y of [16, 24]) for (let x = 183; x <= 206; x += 6) SEATS.push({ x, y }); for (const x of [180, 176]) for (const y of [9, 13, 17, 21, 25, 29]) SEATS.push({ x, y }); for (const y of [32, 7]) for (let x = 185; x <= 203; x += 6) SEATS.push({ x, y });
  const GOBLINS = ['holdred', 'holdthrow', 'holdknight', 'holdchain', 'holdsapper'], seen = (z, e) => [-3, 0, 3].some((i) => z.los[e.y * z.w + e.x + i] === 1);
  function toTable(e, z) {   // e.dine: 'go' or 'back'. true while it is on its way
    const to = e.dine === 'go' ? e.seatTo : e.home; if (!seen(z, e) && z.los[to.y * z.w + to.x] !== 1) { e.x = to.x; e.y = to.y; e.seat = e.dine === 'go' ? e.seatTo : null; e.dine = null; return true; }
    go(e, z, { x: e.dine === 'go' ? 192 : to.x, y: 20 }, 15); return true;
  }
  const ring = (z, on) => {
    const chairs = SEATS.filter((s) => !z.tileSolid(s.x, s.y)); z.bellOn = on; let i = 0; for (const e of z.entities) if (e.kind === 'enemy' && GOBLINS.includes(e.enemy) && !e.dead && e.squad && !(z.up && z.up(e.x, e.y))) { if (on && !e.woke && e.squad !== 'mess' && chairs[i]) { e.seatTo = chairs[i++]; e.dine = 'go'; } else if (!on && (e.seat || e.dine)) e.dine = 'back'; }
    const p = z.player, side = Math.abs(p.x - 192) < 26 && p.y < 38 ? 'right over your head' : (p.y > 45 ? 'up' : 'over') + ' in the mess'; W.log(on ? 'A bell rings ' + side + '. It\'s time for the goblins\' porridge.' : 'You hear benches scraping ' + side.replace('right over your head', 'all round you') + ' as the goblins finish their porridge.', 'c-ff'); console.log('[hold] the bell', on ? 'goes:' : 'stops', on ? i + ' to table' : '');
  };

  // ---------------------------------------------------------------- THE LUMP
  // The iron lump over the fire. It hangs with its west face at the lowest ledge. Push it as it turns and it goes further each time, so the
  // next push is from the next ledge out; the fifth pulls the brackets out of the wall and it goes through everything down to the red seal.
  // REACH: how far west it swings after so many good pushes. One swing there and back is always 4.2 seconds: that is the thing to feel.
  const LUMP = HD.LUMP = { x: 186, y: 62, w: 15, h: 6, REACH: [0, 4, 6, 14, 24], T: 4.2, WINDOW: 0.8, lose: 0.05 }, OM = Math.PI * 2 / LUMP.T;
  const ROAD = [[194, 62], [224, 68], [224, 90], [229, 108], [229, 133]], WAY = ROAD.slice(1).map((q, i) => Math.hypot(q[0] - ROAD[i][0], (q[1] - ROAD[i][1]) * AS)), LONG = WAY.reduce((a, b) => a + b, 0);
  const lumpIn = (z) => { z.lump = z.id === C1 && !mem().lump ? { n: 0, A: 0, ph: 0, x: LUMP.x, y: LUMP.y, dir: 0 } : null; if (z.lump && HD.fxLump) HD.fxLump(z); };
  const band = (y) => Math.abs(y - LUMP.y) <= 2;
  // you walk into it: west of its face, going east. true: it is in your way
  const shove = (z) => {
    const L = z.lump; if (L.loose != null) return true; const say = (k, t, c) => W.logOnce('hold:lump' + k, t, c);
    if (!L.n) { L.n = 1; L.ph = 0; L.A = 0.01; L.pushed = true; L.next = LUMP.REACH[1]; fxm().shove && fxm().shove(z, L); say(1, 'You put your shoulder to the lump and push, and after a while it moves a little.', 'c-ff'); console.log('[hold] lump: push 1'); return true; }
    if (!L.pushed && (L.dir <= 0 || L.since > LUMP.WINDOW) && L.A > 1) { if (L.dull !== Math.floor(L.ph / Math.PI)) { L.dull = Math.floor(L.ph / Math.PI); z.float(z.player.x, z.player.y - 1, 'tunk', '#8a8f94', 0.7); W.logOnce('hold:tunk', L.dir <= 0 ? 'The lump is still coming your way, so your push does nothing at all.' : 'The lump has gone without you, and your push slides off the back of it.', 'muted'); console.log('[hold] lump: a push that does not count,', L.dir <= 0 ? 'too soon' : 'too late'); } return true; }
    if (L.pushed || L.dir <= 0 || L.since > LUMP.WINDOW) return true; z.float(z.player.x, z.player.y - 1, 'BOOM', '#ffd070', 0.9); L.pushed = true; L.n++; fxm().shove && fxm().shove(z, L); console.log('[hold] lump: push', L.n);
    if (L.n >= 5) { L.loose = -0.9; W.log('Up in the dark, three brackets come off the wall, one after another.', 'c-bad'); return true; }
    L.next = LUMP.REACH[L.n]; say(L.n, ['', '', 'The lump goes further out this time, and it\'ll come further back too.', 'The chains groan. The lump will come right over this ledge.', 'Soot falls off the ceiling in sheets.'][L.n], 'c-ff'); return true;
  };
  function lumpFrame(z, dt) {
    const L = z.lump, p = z.player; if (!L || z.dying) return;
    if (L.loose != null) return loose(z, L, dt); if (!L.n) return;
    const c0 = Math.cos(L.ph); L.ph += dt * OM; const c1 = Math.cos(L.ph); if (L.next && c0 > 0 && c1 <= 0) { L.A = L.next; L.next = 0; }   // the push shows from the bottom of the swing on
    L.A = Math.max(0, L.A - L.A * LUMP.lose * dt / LUMP.T); if (L.A < 1.5 && L.n > 1 && !L.next) L.n = 1; L.x = LUMP.x - L.A * c1; L.dir = Math.sin(L.ph) >= 0 ? 1 : -1; L.since = (L.ph % (Math.PI * 2)) / OM; if (L.dir < 0) L.pushed = false; if (L.dir > 0 && L.was < 0 && L.A > 1) { L.turnT = z.t; if (fxm().turn) fxm().turn(z, L); } L.was = L.dir;
    if (L.A > 1 && band(p.y) && p.x >= L.x + (L.dir > 0 ? 3 : -0.5) && p.x < L.x + LUMP.w && !ride) under(z, L);
    if (L.A > 5) for (const m of z.entities.slice()) if (m.kind === 'enemy' && !m.dead && !m.boss && band(m.y) && m.x >= L.x && m.x < L.x + LUMP.w && !(z.t - (m.lumpT || -9) < 2)) { m.lumpT = z.t; W.damageEnemy(m, T.hp('hold', 6), { src: 'lump' }); }
  }
  const under = (z, L) => RL.hurt(z, { raw: loose1('heavy'), name: 'an iron lump', hazard: true, heavy: true, knock: { dx: L.dir || 1, dy: 0, n: 3 }, down: 0.6 });
  function loose(z, L, dt) {
    const p = z.player; L.loose += dt; if (L.loose < 0) { L.x -= dt * 2; return; } let d = L.loose * 46, i = 0; if (d >= LONG) {
      z.lump = null; mem().lump = true; console.log('[hold] the lump is through the seal'); if (!mem().seal) openSeal(z, 'stairs', true); if (W.fx) W.fx.shake(z, 12, 0.7); W.log('The lump goes down the stairs a step at a time, straight through the red seal and on down, until you can\'t hear it any more.', 'c-ff'); return;
    }
    while (d > WAY[i]) d -= WAY[i++]; const a = ROAD[i], b = ROAD[i + 1], k = d / WAY[i]; L.x = a[0] + (b[0] - a[0]) * k - 7; L.y = a[1] + (b[1] - a[1]) * k; L.roll = L.loose; if (W.fx && Math.floor(L.loose * 8) !== L.beat) { L.beat = Math.floor(L.loose * 8); W.fx.shake(z, 5, 0.15); }
    const hit = (q) => q.x >= L.x && q.x < L.x + LUMP.w && Math.abs(q.y - L.y) <= 3; if (hit(p) && !ride) RL.hurt(z, { raw: loose1('worst'), name: 'an iron lump', hazard: true, heavy: true, knock: 3, from: { x: L.x + 7, y: L.y }, down: 0.8 }); for (const m of z.entities.slice()) if (m.kind === 'enemy' && !m.dead && !m.boss && hit(m)) W.damageEnemy(m, m.hp, { src: 'lump' });
  }
  const move2 = W.move; W.move = (dx, dy) => { const z = W.zone, L = z && z.id === C1 && z.lump; if (L && dx > 0 && L.loose == null && !z.dying) { const p = z.player; if (band(p.y) && p.x < L.x + 1 && p.x + dx >= Math.floor(L.x) - (L.n ? 1 : 0)) { shove(z); if (!L.n || L.dir <= 0 || p.x + dx >= L.x) return; } } return move2(dx, dy); };

  const enter2 = HD.enter, frame2 = HD.frame;
  HD.enter = (z) => { enter2(z); lumpIn(z); z.bellAt = BELL.first; z.bellOn = false; };
  HD.frame = (z, dt) => {
    lumpFrame(z, dt); if (z.id === C1 && !z.dying && (z.bellAt -= dt) <= 0) { z.bellAt = z.bellOn ? BELL.every - BELL.lasts : BELL.lasts; ring(z, !z.bellOn); }
    frame2(z, dt);
  };
  HD.ring = ring;

  // ---------------------------------------------------------------- THE SLIPPER
  // The lost lord's: toe out of the brick under the cells, where the ride home goes through the wall in the empty place. You get it by going
  // through that wall with them, or on foot when the walls stand open.
  const homeHole = () => { const L = HD.lay(HOME, 'look'), g = L.legs.find((q) => q.kind === 'go' && q.to === 'hall of tombs'); for (let t = g.t0; t < g.t1; t += 0.05) { const o = HD.at(L, t); if (o && o.hole.y >= 71) return Math.round(o.hole.x); } return 131; };
  const enter3 = HD.enter, frame3 = HD.frame;
  HD.enter = (z) => { enter3(z); z.slipper = z.id === C2 && !mem().slipper && !G.state.everHad.lordslipper ? { x: homeHole(), y: 71 } : null; if (z.slipper && HD.fxSlipper) HD.fxSlipper(z); };
  HD.frame = (z, dt) => {
    const q = z.slipper, p = z.player; if (q && !z.dying && Math.abs(p.x - q.x) <= 4 && Math.abs(p.y - q.y) <= 1) { z.slipper = null; mem().slipper = true; if (G.data.items.lordslipper) G.give('lordslipper'); W.log(ride ? 'As you go by, a slipper that was stuck in the brick at ankle height comes away in your hand.' : 'You pull the slipper out, and a bit of the wall comes with it.', 'c-ff'); console.log('[hold] the slipper'); }
    frame3(z, dt);
  };
})();
