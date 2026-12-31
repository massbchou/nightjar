// THE LABYRINTH (docs/wiki/64-swamp-labyrinth.md part 2): the thread, being heard, digging, camps, and who lives there.
// z.lb is this visit's state; z.data.thr (the thread) and z.data.holes (walls that are down) are kept in the save.
// The plan of a floor (which walls are open) is LABY.plan in laby.js; a hole adds an edge to this visit's copy, z.lb.open.
(function () {
  const W = G.world, L = window.LABY, RL = G.realm, LB = RL.laby, T = RL.T, { N, PX, PY, WX, WY, I, at, key, mid } = L, A = W.CELL_ASPECT;
  const PAY = { get fireflies() { const f = G.realm.ff('laby', 'creature'); return [Math.round(f * 0.8), Math.round(f * 1.2)]; } };   // what anything in here leaves: 71's anchors, a share of what a main piece costs today
  const N_ = LB.NUM = {
    wool: 100,                                              // lanes one ball reaches
    homeAfter: 0.9,                                         // seconds one key is held before the thread takes you round corners: a tap back along it only ever goes the way you press
    home: 1.5,                                              // your pace along your own thread, going back
    dig: { hold: 0.7, blows: 7, his: 5, each: 0.9, loud: 10, wide: 7, tall: 5 },   // seconds pushed against a wall before you mean it; lanes it's heard over
    mend: { after: 150, away: 4 },                          // a hole older than this, this many lanes off, out of sight, with no wool through it, is mended
    cage: { blows: 10, loud: 12 },
    pinch: { every: 300, first: 55, walk: 21, run: 60, carry: 56, tell: 0.9, min: 25, hp: 'elite', drop: 5, tries: 3, sore: 6 },
    bull: { walk: 9, run: 62, tell: 1.1, blown: 3.4, see: 5, past: 14 },
    under: { near: 85, away: 45, stay: 40, foot: 0.62, walk: 20, back: 3 },   // him, under the way down: seconds there, seconds off somewhere, seconds over a noise; blows on the cage that call him back
    vault: 12, brick: { far: 3, loud: 9, most: 3 },
    tough: 2.4,                                             // what lives here, in ordinary creatures' health: none of it goes down to one held key
    sight: 9.5,                                             // units of light you get in here, whatever lantern you own
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sd = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * A), rnd = (a, b) => a + Math.random() * (b - a);
  const blowsIn = LB.blows = (z) => (z.lb.m.floor === 1 ? N_.dig.blows : N_.dig.his);   // a wall upstairs, and one of his, which have all been down before
  const thr = (z) => z.data.thr, laneOf = (p) => L.laneAt(p.x, p.y), near = (z, i) => L.near(z.lb.open, i);

  // ================================================================ coming in
  // a wall has closed on the wool: that step is gone, off the map too, and what was behind it lies where it is
  function unstring(t, k) {
    delete t.known[k]; delete t.laid[k]; for (const f of ['cur', 'tied']) { const c = t[f]; if (!c) continue; for (let i = c.length - 1; i > 0; i--) if (key(c[i - 1], c[i]) === k) { for (let j = 1; j < i; j++) { const e = key(c[j - 1], c[j]); if (e !== k) t.laid[e] = 1; } t[f] = c.slice(i); break; } }
  }
  LB.enter = (z, built) => {
    const d = z.data, m = built.m, s = z.lb = { b: built, m, open: new Set(m.open), noises: [], dig: {}, lane: null, next: N_.pinch.first, t: 0, map: null };
    if (d.seed !== built.seed) { d.seed = built.seed; d.thr = null; d.holes = {}; }
    d.holes = d.holes || {}; if (m.floor === 2 && RL.standing('minotaur')) for (const k in d.holes) { const [a, b] = k.split(':').map(Number); if (m.isHis(a) || m.isHis(b)) { delete d.holes[k]; if (d.thr) unstring(d.thr, k); } }   // the slimes have been: his ground is whole again
    for (const k in d.holes) cutHole(z, k, d.holes[k]);
    if (!d.thr) {
      d.thr = { ball: null, cur: null, laid: {}, known: {}, cut: null, tied: null };
      const way = m.way.slice(0, 13), t = d.thr; if (m.floor === 1) { for (let i = 1; i < way.length; i++) t.laid[key(way[i - 1], way[i])] = 1; t.ball = way[way.length - 1]; } else t.cur = [m.first];
    }
    const t = d.thr; if (d.hadBall && !t.cur && t.ball == null && !t.tied) { t.cur = [laneOf(z.player)]; console.log('[laby] left in the beetle\'s jaws: a new end here'); }   // saved, or left, while you were being carried
    if (t.cur) { const here = laneOf(z.player), k = t.cur.lastIndexOf(here); if (k >= 0) t.cur.length = k + 1; else cutHere(z, here); }   // you came in somewhere else than you left: the end is where it was
    s.lane = laneOf(z.player); if (t.ball != null) putBall(z, t.ball);
    if (m.floor === 1) nestIn(z, built); furnish(z, built); LB.paintThread(z); LB.drawMap && LB.drawMap(z); if (LB.people) LB.people(z); if (m.floor === 2) vaultThings(z); forgetRest(z); crackWall(z);
    if (m.floor === 2 && ((G.zoneData('tw_realm').wake || {}).laby || {}).zone !== z.id) RL.wakeAt(z, mid(m.first).x, mid(m.first).y);   // the landing is a camp: you wake down here from now on. (From the record, not from def.respawn: on a fresh page that isn't wired yet)
    if (m.floor === 1 && !d.told) { d.told = true; W.log('You land on your feet in a heap of leaves. The hole you fell through is a long way up, and there\'s no ladder. There\'s some blue wool tied to one of the bars down here, and it goes off along the floor.', 'c-ff'); }
  };
  LB.leave = () => { if (LB.hideMap) LB.hideMap(); };

  // ================================================================ the thread
  // cur: the lanes your thread lies in, from where it's tied to you (null: no ball in your hand). laid: bits lying about that you aren't on
  // the end of. known: every step between two lanes it has ever lain in: that's the map. A lane is known if a known step touches it.
  const parts = (z) => {   // the pieces of map that hang together: lane -> number. 0 is the piece you came in by
    const t = thr(z), nb = new Map(), add = (a, b) => { if (!nb.has(a)) nb.set(a, []); nb.get(a).push(b); }; for (const k in t.known) { const [a, b] = k.split(':').map(Number); add(a, b); add(b, a); } for (const k in t.laid) { const [a, b] = k.split(':').map(Number); add(a, b); add(b, a); }
    if (t.cur) add(t.cur[0], t.cur[0]); add(z.lb.m.first, z.lb.m.first);
    const of = new Map(); let n = 0; for (const a of [z.lb.m.first, ...nb.keys()]) { if (of.has(a)) continue; const q = [a]; of.set(a, n); for (const i of q) for (const j of nb.get(i) || []) if (!of.has(j)) { of.set(j, n); q.push(j); } n++; } return of;
  };
  LB.parts = parts;
  const out = (t) => (t.cur ? t.cur.length - 1 : 0);   // only the strand in your hand: what the jaws cut off and left lying isn't out of this ball any more, or it would run out just when you're lost
  LB.woolOut = out; const wool = (z) => N_.wool * (1 + (z.data.more || 0));
  // thick steps, as a graph to walk home along
  const thickRoute = (t, a, b) => { const e = new Set(Object.keys(t.laid)); if (t.cur) for (let i = 1; i < t.cur.length; i++) e.add(key(t.cur[i - 1], t.cur[i])); return L.route(e, a, b); };
  const lay = (t, path) => { for (let i = 1; i < path.length; i++) t.laid[key(path[i - 1], path[i])] = 1; };
  function cutHere(z, lane) { const t = thr(z); if (t.cur) { lay(t, t.cur); t.cur = null; } t.cur = [lane]; }
  // you've walked from one lane into another
  function intoLane(z, b) {
    const s = z.lb, t = thr(z), a = s.lane; if (a === b) return; s.lane = b; s.lanes = (s.lanes || 0) + 1;
    if (t.cur) {
      const c = t.cur, k = c.lastIndexOf(b), from = c[c.length - 1];
      if (k === c.length - 2 && k >= 0) { c.pop(); s.home = { press: W._press, dx: z.player.dx, dy: z.player.dy }; }                       // back along it: wound up
      else if (k >= 0) { c.length = k + 1; s.home = null; W.logOnce('laby:loop', 'You cross your own thread, and the whole loop winds itself back into the ball.', 'c-ff'); }
      else if (Math.abs(a - b) !== 1 && Math.abs(a - b) !== N || from !== a) cutHere(z, b);
      else {
        const e = key(a, b), was = parts(z), pa = was.get(a), pb = was.get(b); s.home = null;
        if (t.laid[e]) delete t.laid[e]; else if (out(t) >= wool(z)) { t.tied = c.slice(); t.cur = null; W.log('That\'s the end of the ball of wool, so you tie it to a crack in the wall. If you go on from here, you\'ll be going without it.', 'c-bad'); LB.paintThread(z); forgetRest(z); LB.drawMap(z); return; }
        c.push(b); t.known[e] = 1;
        if (pb != null && pa !== pb) joined(z, a, b, was, pa, pb);
        else if (t.burnt) { const laid = Object.assign({}, t.laid), all = t.cur, r = (lay(t, all), thickRoute(Object.assign({}, t, { cur: null }), z.lb.m.first, b)); if (r && all.length > 0 && Object.keys(laid).some((q) => q.split(':').includes('' + b))) { for (let i = 1; i < r.length; i++) delete t.laid[key(r[i - 1], r[i])]; t.cur = r; t.burnt = false; W.log('You find the burnt end of the wool and tie it back on.', 'c-good'); } else t.laid = laid; }
      }
    } else if (t.tied && t.tied[t.tied.length - 1] === b) { t.cur = t.tied; t.tied = null; W.log('You pick up the end of the wool where you tied it.', 'c-ff'); }
    if (t.ball === b) takeBall(z);
    LB.paintThread(z); forgetRest(z); LB.drawMap(z);
  }
  // two pieces of map have met: they slide together, and you're on the thread that goes back to where you came in
  function joined(z, a, b, was, pa, pb) {
    const t = thr(z), s = z.lb, home = z.lb.m.first; s.slide = { t: z.t, moved: pa === 0 ? pb : pa, was };
    const all = t.cur; lay(t, all); let r = thickRoute(Object.assign({}, t, { cur: null }), home, b); if (!r) { for (let i = 1; i < all.length; i++) delete t.laid[key(all[i - 1], all[i])]; } else { for (let i = 1; i < r.length; i++) delete t.laid[key(r[i - 1], r[i])]; t.cur = r; }
    if (t.cut != null && (pa === 0 || pb === 0)) t.cut = null;
    W.log('You find some of your own wool on the floor. You tie the two ends together, and now you know where you are again.', 'c-good'); console.log('[laby] two pieces of map joined at', b, 'after', (z.t - (s.cutAt || 0)).toFixed(0), 's'); if (LB.fx) LB.fx.knot(z);
  }
  // the jaws, or fire, have been through it: what's behind stays where it lies, and you have the rest of the ball
  function cutThread(z) { const t = thr(z); if (!t.cur) return false; lay(t, t.cur); t.cut = t.cur[t.cur.length - 1]; t.cur = null; z.lb.cutAt = z.t; return true; }
  function putBall(z, lane) { const c = mid(lane); z.spawn({ kind: 'thing', id: 'laby_ball', x: c.x, y: c.y, solid: false, remember: true, layer: 2, glyph: '@', color: '#7aa4f0', sprite: [' .-. ', '(@@@)', ' \'-\' '], light: { radius: 2, color: '#7aa4f0', intensity: 0.5, flicker: 0.05 }, name: 'a ball of blue wool', desc: 'A ball of blue wool, wound up tight and sitting on a cushion with a monogram.', verb: () => 'take it', onStep: () => {} }); }
  function takeBall(z) {
    const t = thr(z), b = z.find('laby_ball'), lane = t.ball; if (b) z.remove(b); t.ball = null; const r = thickRoute(t, z.lb.m.first, lane) || [lane]; for (let i = 1; i < r.length; i++) { delete t.laid[key(r[i - 1], r[i])]; t.known[key(r[i - 1], r[i])] = 1; } t.cur = r;
    W.log(z.data.hadBall ? 'You pick up the ball of wool again. The thread is still on it.' : 'The wool stops at a cushion, where the rest of it has been wound into a very neat ball. You take the ball, and it starts to unroll behind you.', 'c-ff'); z.data.hadBall = true; if (G.data.items.lordwool && !G.qty('lordwool')) G.give('lordwool'); console.log('[laby] has the ball');
  }
  LB.intoLane = intoLane; LB.cutThread = cutThread;

  // ================================================================ what you remember: the lanes on your map, and what you can see now
  const LANE = new Uint16Array(L.W * L.H), LANE2 = new Uint16Array(L.W * L.H);   // each cell's lane; a wall cell belongs to the one on its other side too
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) { const a = clamp(Math.floor((x - WX) / PX), 0, N - 1), b = clamp(Math.floor((y - WY) / PY), 0, N - 1), c = clamp(Math.floor(x / PX), 0, N - 1), d = clamp(Math.floor(y / PY), 0, N - 1); LANE[y * L.W + x] = I(a, b); LANE2[y * L.W + x] = I(c, d); }
  function forgetRest(z) {
    const ok = new Uint8Array(N * N), t = thr(z); for (const k in t.known) { const [a, b] = k.split(':'); ok[a] = ok[b] = 1; } if (t.ball != null || !z.data.hadBall) for (const k in t.laid) { const [a, b] = k.split(':'); ok[a] = ok[b] = 1; } ok[z.lb.lane] = 1;
    // a piece that hangs loose isn't anywhere yet: only the piece you're on is drawn on the ground
    const of = parts(z), here = of.get(z.lb.lane); if (here != null) for (const [i, n] of of) if (n !== here) ok[i] = 0;
    const S = z.seen, V = z.los; let n = 0; for (let i = 0; i < S.length; i++) if (S[i] && V[i] !== 1 && !ok[LANE[i]] && !ok[LANE2[i]]) { S[i] = 0; n++; } if (n) z.seenDirty = true;
  }

  // ================================================================ walking home along it, and being on somebody's jaws: both sit on W.move
  const move0 = W.move, EIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // steps to the middle of lane b from anywhere in lanes a and b, round whatever stands there: cell -> steps
  function homeField(z, a, b) {
    const s = z.lb, k = a + ':' + b + ':' + Object.keys(z.data.holes).length; if (s.field && s.field.k === k) return s.field.m;
    const c = mid(a), d = mid(b), x0 = Math.min(c.x, d.x) - 10, x1 = Math.max(c.x, d.x) + 9, y0 = Math.min(c.y, d.y) - 6, y1 = Math.max(c.y, d.y) + 5, m = new Map(), q = []; for (let r = 0; r < 6 && !q.length; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (!q.length && !z.tileSolid(d.x + i, d.y + j)) { m.set((d.y + j) * z.w + d.x + i, 0); q.push([d.x + i, d.y + j]); }
    for (const [x, y] of q) for (const [u, v] of EIGHT) { const X = x + u, Y = y + v, i = Y * z.w + X; if (X < x0 || X > x1 || Y < y0 || Y > y1 || m.has(i) || z.tileSolid(X, Y) || (u && v && (z.tileSolid(X, y) || z.tileSolid(x, Y)))) continue; m.set(i, m.get(y * z.w + x) + 1); q.push([X, Y]); }
    s.field = { k, m }; return m;
  }
  W.move = (dx, dy) => {
    const z = W.zone, s = z && z.lb; if (!s || z.dying) return move0(dx, dy);
    if (s.by) return strikeCarrier(z);
    const t = thr(z), h = s.home, c = t.cur, pr = (/^agent/.test(W._press || '') ? 'agent' : W._press) + '|' + dx + ',' + dy; if (s.pr !== pr || z.t - s.prAt > 0.35) s.prT = z.t; s.pr = pr; s.prAt = z.t;
    if (h && c && c.length > 1 && !s.fight && z.t - s.prT > N_.homeAfter && (h.press === W._press || (/^agent/.test(W._press || '') && h.dx === dx && h.dy === dy))) {
      W.logOnce('laby:reel', 'You keep going, and the wool winds itself in and pulls you round the corner after it.', 'c-ff'); const F = homeField(z, c[c.length - 1], c[c.length - 2]), p = z.player, o = []; for (const [a, b] of EIGHT) { const v = F.get((p.y + b) * z.w + p.x + a); if (v != null) o.push([v + (a && b ? 0.4 : 0), a, b]); } o.sort((u, v) => u[0] - v[0]);
      for (const [, a, b] of o) if (W.canWalk(a, b)) { const r = move0(a, b); if (W.cd.move > 0) W.cd.move /= N_.home; if (W._glide) W._glide.dur /= N_.home; h.dx = dx; h.dy = dy; return r / N_.home; }
    }
    const r = move0(dx, dy); if (z.tileAt(z.player.x, z.player.y).slime && W.cd.move > 0) { W.cd.move *= 2.8; if (W._glide) W._glide.dur *= 2.8; } return r;
  };
  G.on('step', (z, x, y) => { if (z.lb && !s_carried(z)) { intoLane(z, L.laneAt(x, y)); tread(z, x, y); } });
  const s_carried = (z) => !!z.lb.by;

  // ================================================================ being heard
  // LB.noise(z, x, y, lanes, what): square rings go out through the stone, over the walls, and whatever is within that many lanes comes to see
  LB.noise = (z, x, y, lanes, what, by) => {
    const s = z.lb; if (!s) return; if (!by && z.t < (s.drown || 0) && what !== 'cage') { if (LB.fx) LB.fx.rings(z, x, y, 1); return void W.logOnce('laby:drown', 'Nothing could hear you over the noise of those hooves.', 'c-good'); } s.noises.push({ x, y, t: z.t, what }); if (s.noises.length > 20) s.noises.shift(); if (LB.fx) LB.fx.rings(z, x, y, lanes, by);
    if (s.m.floor === 1 && what !== 'under') underHears(z, x, y, lanes, what);
    for (const e of z.entities) if (e.hears && !e.dead && e !== by && Math.max(Math.abs(e.x - x) / PX, Math.abs(e.y - y) / PY) <= lanes * (e.keen || 1)) e.hears(e, z, x, y, what);
  };

  // ================================================================ through the wall
  const pick = () => G.qty('keypick') > 0, breaks = () => pick() || G.hasAbility('stonebreak') || G.has('pickaxe') || G.qty('mattock') > 0;
  // open a wall: h = { c: the middle of the hole along the wall, w: how wide, t: play time }
  function cutHole(z, k, h) {
    const [a, b] = k.split(':').map(Number), flat = b - a !== 1, s = z.lb; for (const [x, y] of LB.wallCells(a, b)) if (Math.abs((flat ? x : y) - h.c) <= (h.w - 1) / 2) z.setTile(x, y, s.b.ch(h.nest ? WOOLLY(x, y, false) : LB.RUBBLE(x, y))); s.open.add(k);
  }
  LB.breakWall = (z, a, b, c, w) => { const k = key(a, b); if (z.lb.open.has(k)) return; const h = z.data.holes[k] = { c, w, t: G.state.playTime }; cutHole(z, k, h); console.log('[laby] hole', k, 'in', z.id); const V = (i) => !!z.lb.m.roomOf[i] && z.lb.m.roomOf[i].id === 'vault'; if (V(a) !== V(b)) openVault(z); };
  function mend(z, k) { const [a, b] = k.split(':').map(Number), rows = z.def.map; for (const [x, y] of LB.wallCells(a, b)) z.setTile(x, y, rows[y][x]); delete z.data.holes[k]; z.lb.open.delete(k); console.log('[laby] mended', k); }
  const s_his = (z, k) => k.split(':').some((i) => z.lb.m.isHis(+i));
  // wool through a hole keeps it open: nothing in here will cross that thread
  const strung = (t, k) => !!t.laid[k] || !!(t.cur && t.cur.some((q, i) => i && key(t.cur[i - 1], q) === k));
  function mending(z) { const p = laneOf(z.player), [px, py] = at(p), t = thr(z); for (const k in z.data.holes) { const h = z.data.holes[k], [x, y] = at(+k.split(':')[0]); if (h.nest || G.state.playTime - h.t < N_.mend.after || Math.max(Math.abs(x - px), Math.abs(y - py)) < N_.mend.away || strung(t, k) || (s_his(z, k) && RL.standing('minotaur'))) continue; mend(z, k); delete t.known[k]; return; } }
  // ================================================================ the pinch beetle's nest: a lane nobody finds by going straight on. Its way in is hung with stolen
  // wool, and looks like wall; nothing on the map says it's there. What gives it away is the beetle, seen crossing a lane a long way down with
  // somebody's lantern in its jaws: always going home, so each crossing is nearer than the last, and in the end it walks into a wall
  const WOOLLY = (x, y, hung) => { const h = hash2(x, y); return { tile: hung ? '#' : '.', glyph: hung ? '≈~{§}∽'[(h * 97 | 0) % 6] : h < 0.3 ? '~' : h < 0.45 ? ',' : '\u00a0', color: ['#5f82c8', '#7a8a78', '#4e6cb0'][(h * 31 | 0) % 3], bg: hung ? '#232a3a' : '#171b28', name: hung ? 'wool and leaves' : 'loose wool', desc: hung ? 'Wool and leaves, hung over the wall like a rug. It\'s moving a little, and you can feel a draught.' : 'Loose blue, brown and grey wool, trodden flat.', hush: hung ? 0 : 1, ...(hung ? { onBump: (z) => openNest(z) } : {}) }; };
  const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function nestIn(z, built) {
    const s = z.lb, m = s.m, d = z.data, D = L.flood(m.open, m.first), way = new Set(m.way); let best = null;
    for (const q of built.f.ends) { if (q.what !== 'chest' && q.what !== 'nest') continue; const n = L.near(m.open, q.i)[0], far = D.get(q.i); if (n == null || m.roomOf[n] || way.has(n)) continue; const sees = [[1, 0], [-1, 0], [0, 1], [0, -1]].reduce((k, [a, b]) => Math.max(k, runOut(z, n, a, b, 5).length), 0), v = (q.what === 'nest' ? 1000 : 0) - Math.abs(far - 26) + sees * 4; if (!best || v > best.v) best = { v, q, n }; }
    if (!best) return; const { q, n } = best, k = key(q.i, n); q.what = 'nest'; s.nest = { i: q.i, n, k }; if (d.holes[k] || (d.thr.known || {})[k]) return;
    s.open.delete(k); for (const [x, y] of LB.wallCells(q.i, n)) if (!z.tileSolid(x, y)) z.setTile(x, y, s.b.ch(WOOLLY(x, y, true)));
  }
  function openNest(z) {
    const s = z.lb, { i, n, k } = s.nest; if (s.open.has(k)) return; z.data.holes[k] = { nest: 1, c: 0, w: 999, t: G.state.playTime }; cutHole(z, k, z.data.holes[k]); const c = LB.wallCells(i, n), o = c[c.length >> 1]; W.fx.bits(z, o[0], o[1], { n: 30, glyphs: '~≈,', colors: ['#7aa4f0', '#8a8a70'], speed: 14, life: 1, up: 1 });
    W.log('Your arm goes straight through the wool, so you push the rest of yourself through as well.', 'c-ff'); console.log('[laby] the nest is open', k); LB.paintThread(z); LB.drawMap(z);
  }
  // the beetle on its way home with something. It keeps out of your way: it only turns on you if you go for it
  function passer(z) {
    const s = z.lb, b = laneOf(z.player), q = s.nest, dn = L.flood(s.open, q.n), o = []; if (z.data.robbed || b === q.n || !dn.has(b)) return false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = runOut(z, b, dx, dy, dx ? 3 : 2);   /* no further off than the screen shows */ r.forEach((c, k) => { if (k < 1 || s.m.roomOf[c]) return; if (c === q.n) { for (const j of near(z, c)) if (!r.includes(j) || j !== r[k - 1]) o.push({ j, c, k, v: 50 }); return; } for (const j of near(z, c)) { if (r.includes(j) || furnished(z, j) || !(dn.get(j) > dn.get(c))) continue; const on = L.route(s.open, c, q.n); if (on && !on.includes(b) && on[1] !== r[k - 1]) o.push({ j, c, k, v: k === 1 || k === 2 ? 2 : 1 }); } }); }
    // the first time, before you have the ball, it only has to be seen: out of one side of a lane ahead of you and off down another, not towards you
    if (!o.length && !z.data.passed && !z.data.hadBall) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = runOut(z, b, dx, dy, dx ? 3 : 2); r.forEach((c, k) => { if (k < 1 || s.m.roomOf[c]) return; const nb = near(z, c).filter((j) => j !== r[k - 1] && !furnished(z, j) && !barred(z, c, j)); for (const j of nb) for (const g of nb) if (g !== j) o.push({ j, c, k, v: 1, to: g }); }); }
    if (!o.length) return false; const top = Math.max(...o.map((c) => c.v)), c = o.filter((x) => x.v === top)[Math.floor(Math.random() * o.filter((x) => x.v === top).length)], p = mid(c.j), hp = Math.round(T.hp('laby', N_.pinch.hp) * 1.7);
    const e = z.spawn({ kind: 'enemy', enemy: 'labypinch', id: 'laby_pass', x: p.x, y: p.y, hp, maxHp: hp, light: { radius: 6, color: '#ffd27a', intensity: 1.1, flicker: 0.15 } }); if (!e) return false;
    Object.assign(e, { maxHp: hp, hp, hp0: hp, over: true, st: 'pass', tries: 0, face: 1, last: -1, path: c.to != null ? [c.c, c.to] : [...L.route(s.open, c.c, q.n), q.i], out: c.to != null }); z.data.passed = (z.data.passed || 0) + 1;
    W.log(['A long way down the lane, something that isn\'t a person goes across with a lantern.', 'The lantern goes across the lane again, low down and in no hurry.', 'There goes the lantern again. It\'s carrying a saucepan as well this time.', 'The thing with the lantern goes by again, and now it\'s got an umbrella.'][(z.data.passed - 1) % 4], 'c-ff'); console.log('[laby] the beetle goes by,', dn.get(c.c), 'lanes from its nest'); return true;
  }
  // ================================================================ the herd: you hear it through the walls, and see it come (the rings), and it goes through the lane you're in.
  // There's room for you along the wall, or round a corner. For ten seconds behind it nobody hears a thing you do
  const HERD = { first: 75, every: 150, v: 36, n: 5, gap: 13, lanes: 7 };
  function herdPath(z) {
    const s = z.lb, b = laneOf(z.player), nb = near(z, b).filter((q) => !furnished(z, q) && !barred(z, b, q)); if (s.m.roomOf[b] || nb.length < 2) return null;
    const out1 = (from) => { let best = [from], seen = new Set([b, from]), go1 = (r) => { if (r.length > best.length) best = r.slice(); if (r.length >= HERD.lanes) return true; const a = r[r.length - 1]; for (const q of near(z, a)) { if (seen.has(q) || furnished(z, q) || barred(z, a, q) || s.m.roomOf[q]) continue; seen.add(q); r.push(q); if (go1(r)) return true; r.pop(); } return false; }; go1([from]); return best; };
    let top = null; for (const i of nb) for (const j of nb) { if (i === j) continue; const a = out1(i), c = out1(j).filter((q) => !a.includes(q)); if (a.length < 4 || !c.length || c[0] !== j) continue; const v = a.length * 2 + c.length; if (!top || v > top.v) top = { v, r: a.slice().reverse().concat([b], c), k: a.length }; } return top;
  }
  function herd(z) {
    const s = z.lb, h = herdPath(z); if (!h) return false; const id = 'laby_herd', c0 = mid(h.r[0]); s.herd = { r: h.r, k: h.k, all: [], t: 0, ring: 0, hit: false }; const cells = [], seen = new Set(), from = Math.max(0, h.k - 1), to = Math.min(h.r.length - 1, h.k + 1);
    for (let i = from; i < to; i++) { const a = mid(h.r[i]), b = mid(h.r[i + 1]), flat = a.y === b.y; for (let u = 0, n = Math.abs(a.x - b.x) + Math.abs(a.y - b.y); u <= n; u++) { const x = a.x + Math.sign(b.x - a.x) * u, y = a.y + Math.sign(b.y - a.y) * u; for (let q = flat ? 0 : -4; q <= (flat ? 0 : 4); q++) for (let j = flat ? -2 : 0; j <= (flat ? 2 : 0); j++) { const X = x + q, Y = y + j, K = Y * z.w + X; if (!seen.has(K) && z.inside(X, Y) && !z.tileSolid(X, Y)) { seen.add(K); cells.push({ x: X, y: Y }); } } } }
    s.herd.strip = seen; s.herd.mark = z.telegraph(cells, 60, () => {}, '#6a3a20', { style: 'shadow', full: true });
    for (let k = 0; k < HERD.n; k++) { const e = z.spawn({ kind: 'thing', id: id + k, x: c0.x, y: c0.y, solid: false, layer: 3, sprite: BULL[1], spriteAnchor: { x: 4, y: 2 }, spriteWhole: true, spriteBg: (c) => (c === '●' ? '#6e4429' : null), spriteColor: (c, i, j, e) => { const m = bullAt(i, j, e); return c === '●' ? '#ffe27a' : BC[m] ? BC[m][0] : '#a8744c'; }, name: 'a bull', desc: 'A bull on its way somewhere else. It isn\'t interested in you.' }); if (e) { e.over = true; e.face = 1; e.path = h.r.slice(1); e.wait = k * HERD.gap / HERD.v; e.hidden = k > 0; s.herd.all.push(e); } }
    W.log(z.data.herds ? 'You can hear the hooves again.' : 'You can hear a lot of hooves on the other side of the wall, and they\'re coming round to your side.', 'c-bad'); z.data.herds = (z.data.herds || 0) + 1; console.log('[laby] a herd, through', h.r.length, 'lanes'); return true;
  }
  function herdFrame(z, dt) {
    const s = z.lb, h = s.herd; if (!h) return; const p = z.player; h.t += dt; h.ring -= dt; const lead = h.all.find((e) => !e.done); if (lead && h.ring <= 0) { h.ring = 0.45; if (LB.fx) LB.fx.rings(z, lead.x, lead.y, 4); if (sd(lead, p) < 70) W.fx.shake(z, 2 + 40 / (10 + sd(lead, p)), 0.4); }
    for (const e of h.all) { if (e.done || h.t < e.wait) continue; e.hidden = false; const was = e.x; if (go(e, dt, HERD.v)) { e.done = true; z.remove(e); continue; } e.sprite = BULL[e.face < 0 ? 0 : 1]; if (LB.fx && Math.random() < dt * 8) LB.fx.dust(z, e); void was;
      if (!h.hit && !s.by && !z.dying && h.strip.has(p.y * z.w + p.x) && touch(e, p, 0)) { h.hit = true; RL.hurt(z, { raw: T.raw('laby', 'heavy'), name: 'a lot of bulls', by: e, knock: 6 }); } }
    if (h.all.every((e) => e.done || (e.path && !e.path.some((q) => q === h.r[h.k]) && laneOf(e) !== h.r[h.k])) && h.mark) { const i = z.telegraphs.indexOf(h.mark); if (i >= 0) z.telegraphs.splice(i, 1); h.mark = null; s.drown = z.t + 10; W.logOnce('laby:gone', h.hit ? 'The bulls ran right over you, and they didn\'t even notice.' : 'The bulls go by without looking at you, and the noise goes on round the corners for a long time.', 'muted'); }
    if (h.all.every((e) => e.done)) s.herd = null;
  }
  // which way down is: he bellows under it, soon after you have the ball and then every so often, and that side of the picture goes red for a moment
  function bellow(z) {
    const s = z.lb, c = mid(s.m.end), p = z.player, dx = c.x - p.x, dy = (c.y - p.y) * A, l = Math.hypot(dx, dy) || 1, u = dx / l, v = dy / l; if (l < 45) return;
    const way = (Math.abs(v) > 0.38 ? (v < 0 ? 'north' : 'south') : '') + (Math.abs(u) > 0.38 ? (Math.abs(v) > 0.38 ? '-' : '') + (u < 0 ? 'west' : 'east') : '');
    if (z.data.bellow !== way) { W.log(z.data.bellow ? 'There\'s that bellow again, under the floor. It\'s to the ' + way + ' of you now.' : 'Something bellows under the floor, a long way off to the ' + way + '. If he\'s over there, the way down must be over there too.', 'c-bad'); z.data.bellow = way; }
    if (LB.fx) LB.fx.bellow(z, u, v); console.log('[laby] a bellow from the', way);
  }
  LB.bellow = bellow;
  const happens = (z, dt) => {
    const s = z.lb; herdFrame(z, dt); if (s.m.floor !== 1 || s.by || z.dying || s.herd || G.ui.dialogOpen()) return; const about = z.find('laby_pinch'), pass = z.find('laby_pass'), bulls = z.entities.some((e) => e.enemy === 'labybull' && ['paw', 'run'].includes(e.st));
    s.passT = (s.passT == null ? 5 : s.passT) - dt; if (z.data.hadBall) s.herdT = (s.herdT == null ? HERD.first : s.herdT) - dt;
    if (s.robbedT && z.t > s.robbedT) { s.robbedT = 0; if (sendPinch(z)) s.next = z.t + N_.pinch.every; }
    if (z.data.hadBall && (s.bellT = (s.bellT == null ? 8 : s.bellT) - dt) <= 0) { s.bellT = 40; bellow(z); }
    if (about || pass || bulls) return;
    if (s.herdT <= 0) { if (herd(z)) s.herdT = HERD.every; else s.herdT = 2; return; }
    if (s.nest && s.passT <= 0) s.passT = passer(z) ? 45 : 1;
  };
  Object.assign(LB, { herd, passer, openNest });

  // near the ball there's a wall that has nearly gone: a short way across to a lane that's a long way round. One good push. It teaches the rest
  function crackWall(z) {
    const s = z.lb, d = z.data; if (s.m.floor !== 1) return; const way = s.m.way.slice(8, 24); let best = null;
    for (const a of way) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const [x, y] = at(a); if (!L.inN(x + dx, y + dy)) continue; const b = I(x + dx, y + dy), k = key(a, b); if (s.m.open.has(k) || s.m.roomOf[a] || s.m.roomOf[b] || furnished(z, a)) continue; const n = L.flood(s.m.open, a).get(b) || 0, late = way.indexOf(a); if (n >= 8 && (!best || late < best.late)) best = { k, a, b, late }; }
    if (!best || d.holes[best.k]) return; s.crack = best.k; s.dig[best.k] = blowsIn(z) - 1;
    for (const [x, y] of LB.wallCells(best.a, best.b)) { const t = z.tileAt(x, y); if (!t.solid) continue; z.setTile(x, y, s.b.ch({ tile: '#', wall: 1, bg: t.bg, glyph: '╲╱╳┼'[(x * 5 + y * 3) & 3], color: '#e8c890', name: 'a cracked wall', desc: 'A cracked wall. The mortar\'s gone and there\'s a draught coming through, so one good push would do it.', onBump: (zz, X, Y) => LB.bumpWall(zz, X, Y) })); }
  }
  // something that isn't you, soon after you have the ball: a wall goes, four lanes off or so, and you see where
  function crash(z) {
    const s = z.lb, p = laneOf(z.player), d = L.flood(s.open, p, 9), [px, py] = at(p), o = [];
    for (let i = 0; i < N * N; i++) { const [x, y] = at(i), far = Math.max(Math.abs(x - px), Math.abs(y - py)); if (far < 3 || far > 5) continue; for (const j of [x < N - 1 ? i + 1 : -1, y < N - 1 ? i + N : -1]) if (j >= 0 && !s.open.has(key(i, j)) && !s.m.roomOf[i] && !s.m.roomOf[j] && !furnished(z, i) && !furnished(z, j) && key(i, j) !== s.crack && !strung(thr(z), key(i, j))) o.push([i, j]); }
    if (!o.length) return; const [a, b] = o[Math.floor(Math.random() * o.length)], c = mid(a); LB.breakWall(z, a, b, c0Of(a, b), Math.abs(a - b) === 1 ? N_.dig.tall : N_.dig.wide); LB.noise(z, c.x, c.y, 11, 'crash'); W.fx.shake(z, 6, 0.8); z.data.crash = true; console.log('[laby] a crash', a, b, 'from', p, d.size);
    W.log('A wall falls down not far away, all by itself.', 'c-bad');
  }
  const c0Of = (a, b) => (Math.abs(a - b) === 1 ? mid(a).y : mid(a).x);
  LB.bumpEdge = () => W.logOnce('laby:edge', 'The wall is thicker here, with only the hill behind it.', 'muted');
  LB.bumpWall = (z, x, y) => {
    const s = z.lb, p = z.player, a = laneOf(p), dx = Math.sign(x - p.x), dy = Math.sign(y - p.y), [lx, ly] = at(a), id = x + ',' + y; if (!L.inN(lx + dx, ly + dy)) return; const b = I(lx + dx, ly + dy), k = key(a, b);
    if (!s.saidWall) { s.saidWall = true; W.log('The wall is made of square blocks, fitted so close that you couldn\'t get a knife between them, and there\'s a band of keys carved along the middle.', 'muted'); }
    if (s.push && s.push.id === id && z.t - s.push.last < 0.3) s.push.last = z.t; else s.push = { id, from: z.t, last: z.t };
    if (s.home && s.home.press === W._press && s.crack !== k) return;   // you're holding a key to follow the wool, not to dig
    if (z.t - s.push.from < (s.crack === k ? 0.12 : N_.dig.hold) || W.cd.attack > 0 || s.open.has(k)) return;
    if (!breaks() && s.crack !== k) return void W.logOnce('laby:nopick', 'You\'d need something that breaks stone.', 'muted');
    W.cd.attack = Math.max(N_.dig.each, W.attackTime() * 1.6); const n = s.dig[k] = (s.dig[k] || 0) + (pick() ? blowsIn(z) : 1), wd = dx ? N_.dig.tall : N_.dig.wide, c0 = mid(a), c = dx ? clamp(p.y, c0.y - 4 + (wd >> 1), c0.y + 3 - (wd >> 1)) : clamp(p.x, c0.x - 7 + (wd >> 1), c0.x + 6 - (wd >> 1));
    if (LB.fx) LB.fx.chip(z, x, y, dx, dy, n / blowsIn(z)); LB.noise(z, x, y, N_.dig.loud, s.m.roomOf[b] && s.m.roomOf[b].id === 'vault' ? 'vault' : 'dig');
    if (n >= blowsIn(z) && LB.atWall && LB.atWall(z, a, b)) { s.dig[k] = 0; return void z.float(x, y, 'brick', '#c8bca4', 0.7); }   // he's at it from the other side: until he's through, it's brick
    if (n >= blowsIn(z)) { delete s.dig[k]; LB.breakWall(z, a, b, c, wd); if (LB.fx) LB.fx.fallIn(z, a, b, c, wd); W.log('The last block falls in, and there\'s a lane on the other side.', 'c-good'); if (LB.throughHim) LB.throughHim(z, a, b); }
  };
  LB.bumpCage = (z, x, y) => {
    const s = z.lb; if (W.cd.attack > 0) return; W.cd.attack = W.attackTime() * 1.4; if (LB.under(z)) return axeUp(z);
    const n = z.data.cage = (z.data.cage || 0) + 1;
    LB.noise(z, x, y, N_.cage.loud, 'cage'); if (LB.fx) LB.fx.clang(z, x, y, n);
    if (n === 3) { W.log('A long way under the floor, something bellows back at you.', 'c-bad'); if (LB.fx) LB.fx.under(z); } if (n >= N_.under.back && s.un && s.un.at !== 'home') { s.un.at = 'back'; s.un.to = mid(s.m.end); }
    if (n >= N_.cage.blows) { console.log('[laby] the cage is down'); W.log('The last bar breaks, and the whole cage falls down the hole and takes you with it.', 'c-ff'); W.goto('tw_laby2'); }
  };

  // ================================================================ him, under the way down
  // He walks up and down under the cage, because that's where the light comes in. While he's under it nobody gets through: the axe comes up between the
  // bars. He goes off by himself now and then, and a loud noise somewhere else on the floor takes him there at once. On your map the cage is red while
  // he's under it. So the first time you find it you usually can't have it, and the thread is what brings you back. s.un: where he is, in cells
  LB.under = (z) => { const u = z.lb.un; return !!u && u.at === 'home'; };
  function underStart(z) { const c = mid(z.lb.m.end); z.lb.un = { x: c.x, y: c.y, at: 'home', t: N_.under.near, foot: 0, side: 1 }; }
  function underHears(z, x, y, lanes, what) { const u = z.lb.un; if (!u || lanes < 4 || what === 'cage') return; const c = mid(z.lb.m.end); if (Math.max(Math.abs(x - c.x) / PX, Math.abs(y - c.y) / PY) < 5) return; if (u.at === 'home') console.log('[laby] under the floor, he goes to', what); u.at = 'gone'; u.to = { x, y }; u.t = N_.under.stay; }
  function underFrame(z, dt) {
    const s = z.lb, u = s.un, U = N_.under, p = z.player, c = mid(s.m.end); if (!u) return; const was = u.at;
    if (u.at === 'home') { u.t -= dt; u.x += u.side * U.walk * 0.5 * dt; if (Math.abs(u.x - c.x) > 16) u.side = -Math.sign(u.x - c.x); if (u.t <= 0) { const [ex, ey] = at(s.m.end), far = [...L.flood(s.m.open, s.m.end).keys()].filter((i) => Math.max(Math.abs(at(i)[0] - ex), Math.abs(at(i)[1] - ey)) >= 8); u.at = 'gone'; u.to = mid(far[Math.floor(Math.random() * far.length)]); u.t = U.away; } }
    else { const l = Math.hypot(u.to.x - u.x, (u.to.y - u.y) * A), k = l < 0.1 ? 1 : Math.min(1, U.walk * dt / l); u.x += (u.to.x - u.x) * k; u.y += (u.to.y - u.y) * k; if (k >= 1) { if (u.at === 'back') { u.at = 'home'; u.t = U.near; u.y = c.y; } else { u.still = true; u.t -= dt; if (u.t <= 0) { u.at = 'back'; u.to = c; u.still = false; } } } else u.still = false; }
    if (was !== u.at && (was === 'home' || u.at === 'home')) { console.log('[laby] under the way down:', u.at === 'home' ? 'he is back' : 'he has gone off'); LB.drawMap(z); }
    if (!z.data.sawUnder && u.at === 'home' && z.los[c.y * z.w + c.x] === 1) { z.data.sawUnder = 1; W.log('He\'s under the bars. A red square goes out from his foot every time he puts it down, so you\'ll know when it\'s him.', 'c-bad'); }
    u.foot -= dt; if (z.data.sawUnder && u.foot <= 0 && !u.still) { u.foot = U.foot; if (Math.abs(u.x - p.x) < 62 && Math.abs(u.y - p.y) < 26) LB.fx.rings(z, u.x, u.y, 1.6, { boss: true }); }
  }
  function axeUp(z) { const s = z.lb, p = z.player; if (z.t - (s.axeT || -9) < 1.6) return; s.axeT = z.t; W.logOnce('laby:axeup', 'There\'s something under the bars. You can hear it breathing, and it has an axe.', 'c-bad'); const x = p.x, y = p.y; LB.fx.under(z); RL.blow(z, { cells: RL.disc(x, y, 14), tell: 0.9, raw: T.raw('laby', 'heavy'), name: 'an axe, up through the bars', hazard: true, knock: 7, onLand: () => { LB.fx.gash(z, x, y, 7); LB.fx.clang(z, x, y, 6); } }); }

  // ================================================================ bricks: from any hole. Thrown (e), they're a noise somewhere else
  const bricks = (z) => (z && z.lb && z.lb.bricks) || 0;
  RL.hand({ id: 'labybrick', name: 'a brick', color: '#c89070', verb: 'throw a brick', auto: true, n: () => bricks(W.zone), can: (z) => bricks(z) > 0, use(z, dx, dy) {
    const p = z.player; let x = p.x, y = p.y; for (let i = 0; i < N_.brick.far * (dx ? PX : PY); i++) { if (z.tileSolid(x + dx, y + dy)) break; x += dx; y += dy; } if (x === p.x && y === p.y) { W.log('There\'s a wall in the way.', 'muted'); return false; } z.lb.bricks--; const n = Math.max(Math.abs(x - p.x), Math.abs(y - p.y) * A), life = Math.max(0.15, n / 70), x0 = p.x, y0 = p.y, t0 = z.t;
    LB.far(z, { life, draw(pen, t, k) { pen.put(x0 + (x - x0) * k, y0 + (y - y0) * k - Math.sin(k * 3.1) * 2, '▪', [230, 160, 120]); } }); (z.lb.later = z.lb.later || []).push({ t: t0 + life, run: () => { LB.fx.thud(z, { x, y }); LB.noise(z, x, y, N_.brick.loud, 'brick'); W.log('The brick lands with a clatter, and everything looks over there.', 'muted'); } }); return true; } });
  // the ground you walk on: rubble rings, and gives you a brick; the black water rings; the soft beds and the spores take every sound
  function tread(z, x, y) { const s = z.lb, t = z.tileAt(x, y); if (!t || t.hush) return; if (t.rubble && (s.bricks || 0) < N_.brick.most && z.t - (s.brickT || -9) > 1.5) { s.brickT = z.t; s.bricks = (s.bricks || 0) + 1; W.logOnce('laby:brick', 'You pick up half a brick, which is a good weight for throwing.', 'c-ff'); } if (s.m.floor === 2 && (t.rubble || t.rings) && z.t - (s.treadT || -9) > 0.7) { s.treadT = z.t; LB.noise(z, x, y, t.rubble ? 6 : 3, t.rubble ? 'rubble' : 'water'); } }

  // ================================================================ the vault: nobody made a door in it. He will, if it's between him and a noise
  function vaultThings(z) {
    const s = z.lb, d = z.data, b = LB.box(s.m.F.rooms.find((q) => q.id === 'vault')); s.sand = d.vault === 'open' ? { t: N_.vault } : null; if (d.vault === 'shut' && RL.standing('minotaur')) return;
    if (d.vault !== 'late') [[-14, -3], [13, -3], [-14, 3], [13, 3]].forEach(([x, y], k) => z.spawn({ kind: 'chest', id: 'laby_v' + k, x: b.cx + x, y: b.cy + y, sprite: ['.---.', '[=▣=]'], spriteAnchor: { x: 2, y: 0 }, footprint: true, spriteWhole: true, remember: true, layer: 2, glyph: '▣', color: '#e0b860', name: 'a chest', text: 'You push the lid up against the sand.', emptyText: 'There\'s only sand in here now.', fireflies: 16000, onOpen: (e) => { e.sprite = ['\\___/', '[___]']; LB.noise(z, e.x, e.y, 4, 'chest'); } }));
    if (!G.qty('keypick')) z.spawn({ kind: 'thing', id: 'laby_key', x: b.cx, y: b.y0 + 3, solid: true, footprint: true, spriteWhole: true, remember: true, layer: 2, sprite: ['╒═════════╕', '│ ¬    ┌┬┐│', '╘══════╡╞╧╛', '       ││  '], spriteAnchor: { x: 5, y: 1 }, color: '#e8d48a', light: { radius: 4, color: '#f0d890', intensity: 0.7, flicker: 0.1 }, name: 'two pegs', desc: 'Two pegs. One\'s empty, and the other has a pick on it with a head like a key.', verb: () => 'take the pick', onBump(e) {
      if (d.vault === 'late' && (e.dug = (e.dug || 0) + 1) < 3) { LB.noise(z, e.x, e.y, 9, 'vault'); return void W.log('You dig at the sand round the handle.', 'muted'); } z.remove(e); G.give('keypick'); W.log('You take the pick off its peg. Its head is cut like a key, in the same square pattern as the walls.', 'c-good'); console.log('[laby] has the key pick'); } });
  }
  function openVault(z) { const s = z.lb, d = z.data; if (s.sand || d.vault === 'late' || !RL.standing('minotaur')) return; s.sand = { t: N_.vault }; d.vault = 'open'; W.log('Something gives way inside the wall, and sand starts running down.', 'c-bad'); console.log('[laby] the vault is open'); }
  function sandFrame(z, dt) {
    const s = z.lb, q = s.sand; if (!q || q.done) return; q.t -= dt; const b = LB.box(s.m.F.rooms.find((r) => r.id === 'vault')), k = 1 - q.t / N_.vault; if (Math.random() < dt * 30) W.fx.bits(z, b.x0 + Math.random() * (b.x1 - b.x0), b.y0 + 1, { n: Math.round(3 + 6 * k), glyphs: '.:·', colors: ['#c8a860', '#e8d08a'], speed: 5, life: 0.9, up: -3, w: 4 });
    if (Math.floor(k * 12) !== q.n) { q.n = Math.floor(k * 12); for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (((x * 31 + y * 57) % 100) / 100 < k * 0.8 && !z.tileSolid(x, y)) z.setTile(x, y, s.b.ch({ tile: '.', glyph: '▒░'[(x + y) & 1], color: '#c8a860', bg: '#5a4824', name: 'sand', desc: 'The sand is still coming down.' })); }
    if (q.t <= 0) { q.done = true; z.data.vault = 'late'; for (let i = 0; i < 4; i++) { const c = z.find('laby_v' + i); if (c && !c.opened) z.remove(c); } W.log('All the rest of the sand comes down at once. Anything you didn\'t get to is buried under it now.', 'muted'); W.fx.shake(z, 6, 0.6); }
  }

  // ================================================================ what stands at the end of a lane
  const art = (z, i, o) => { const c = mid(i), n = L.near(z.lb.m.open, i)[0], [x, y] = at(i), [u, v] = at(n == null ? i : n), bx = x - u, by = y - v, s = o.sprite || [' '], w = s[0].length, h = s.length; const X = bx ? c.x + bx * (5 - (w >> 1)) : c.x, Y = by ? c.y + by * (3 - (h >> 1)) - (by > 0 ? 1 : 0) : c.y - (bx ? 0 : 0); return Object.assign({ x: X, y: Y, bx, by, footprint: true, spriteWhole: true, remember: true, layer: 2 }, o); };
  const CHEST = ['.---.', '[=▣=]'], OPEN = ['\\___/', '[___]'];
  // what's in the chests: each one is somebody's, and no two say the same. [what you read, fireflies, something else]
  const IN = [[
    ['The chest is full of cowbells, and each one has a sock stuffed in it to keep it quiet.', 3500],
    ['There\'s a map of the lanes scratched inside the lid. It gets as far as the ninth corner, and the rest is a drawing of a cow.', 4200],
    ['A hairbrush full of red hair, with some savings hidden under it.', 5200],
    ['Three dry wafers, wrapped in a napkin with a coat of arms on it.', 0, 'labywafer', 3],
    ['A ladder that\'s been sawn down to two rungs to fit in the chest, and the saw.', 3800],
    ['The chest is packed with hay, and something is glowing in the middle of it.', 4600],
    ['A list of all the bulls\' birthdays, which are all in May.', 3000],
    ['Forty blue ribbons for first prize, all won by the same calf.', 4400],
    ['A mason\'s box. It still has his square, his string and most of a week\'s pay in it.', 6000],
    ['One blue slipper with an L on the toe.', 4000],
    ['A jar of fireflies. There\'s a hole in the lid, but most of them have stayed in.', 5600],
    ['Some salt licks for the bulls, each with a dip worn in it.', 3200],
    ['The chest has been made into a bed. There\'s a pillow nailed inside the lid, and two wafers under the blanket.', 0, 'labywafer', 2],
    ['A letter asking for a job somewhere with fewer corners, and the money for the journey.', 5000],
    ['A half-used tin of horn polish and a cloth.', 3600],
    ['The bottom of the chest has been kicked out, so there\'s only a little left in one corner.', 1800],
    ['A bag of breadcrumbs for leaving a trail. Mice have eaten most of it.', 2600],
    ['Spare bricks for the walls, all numbered. The one marked six is hollow, and it rattles.', 6400],
    ['A pile of squashed hats.', 4100],
    ['The chest is locked, but the whole lid comes off in your hands.', 3900],
    ['An egg timer and a note: "If I am not back in three turns of this, have mine."', 4800],
    ['A ball of string, all in one big knot.', 3400],
    ['Some turnips carved to look like people. One of them is wearing a crown.', 3700],
    ['A rug with a day\'s takings rolled up inside it.', 5400],
    ['A pair of blue shorts that have been darned four times, in four different blues.', 4300],
    ['The chest has a false bottom with another false bottom under it, and the savings are under that.', 7000],
    ['A stack of horseshoes, all for the same foot.', 3300],
    ['A mirror with a purse hidden behind it.', 4500],
    ['This tin whistle has a cork in it. The note says SERIOUSLY, NO MORE.', 3900],
    ['A bunch of dried flowers with the heads eaten off.', 2900],
  ], [
    ['Mushrooms have grown up through the bottom of the chest and lifted a jar of fireflies to the top.', 6500],
    ['Six bent ladles, and a seventh that\'s only slightly bent.', 5200],
    ['A cook\'s box, with bay leaves, peppercorns and a jar of light in it.', 7200],
    ['Three wafers wrapped in oilcloth. There\'s water all round them, and they\'re still dry.', 0, 'labywafer', 3],
    ['There\'s a purse in here, and an axe handle that something has been chewing.', 6800],
    ['There\'s a tally of the minotaur\'s footsteps scratched inside the lid. It gets as far as nine.', 6000],
    ['A whole row of felt slippers, one pair in every size, and hardly worn.', 5600],
    ['A cookery book, open at the soups. The page before that has been eaten.', 6200],
    ['The chest is full of water right up to the brim, and there are fireflies sitting along the edge.', 7600],
    ['A bell and its clapper, put in opposite corners so that it can\'t ring.', 5400],
    ['A trowel, a bag of plaster and an empty lunch box.', 6600],
    ['Four left gloves, and a lantern that still has some light in it.', 7000],
    ['A doorknob, but no door.', 5800],
    ['A child\'s drawing of a cow with an axe. It has "me" written on it.', 6400],
    ['Onion skins, and some odds and ends out of the minotaur\'s apron.', 7400],
    ['A box of horn shavings.', 5000],
  ]];
  const inside = (z, q) => { const L0 = IN[z.lb.m.floor - 1], n = z.lb.b.f.ends.filter((o) => ['chest', 'gate', 'wire', 'roots', 'nest'].includes(o.what)).findIndex((o) => o.i === q.i); return L0[n % L0.length]; };
  LB.INSIDE = IN;
  const ring = (z) => z.lb.m.floor === 1 && !z.data.ring && !!G.data.items.labyring;   // the first chest you open on the first floor has the ring under what's in it
  const KIND = {
    chest: (z, q) => z.spawn(art(z, q.i, { kind: 'chest', id: 'laby_c' + q.i, sprite: CHEST, glyph: '▣', color: '#c89a5a', name: 'a chest', text: inside(z, q)[0], emptyText: 'You\'ve already emptied this chest.', fireflies: Math.round(inside(z, q)[1] / 4000 * 3 * RL.ffBase('laby', 'creature')), items: inside(z, q)[2] ? [{ id: inside(z, q)[2], q: inside(z, q)[3] }] : [], onOpen: Object.assign((e) => { e.sprite = OPEN; if (ring(z)) { z.data.ring = 1; RL.loose('labyring'); W.log('Under that, on a bit of string, there\'s a ring made for a very small nose.', 'c-ff'); } LB.noise(z, e.x, e.y, 4, 'chest'); }, { has: () => (ring(z) ? { items: ['labyring'] } : {}) }) })),
    gate(z, q) { KIND.chest(z, q); const c = mid(q.i), n = near(z, q.i)[0], [x, y] = at(q.i), [u, v] = at(n), flat = y !== v; z.spawn({ kind: 'thing', id: 'laby_g' + q.i, x: c.x - (x - u) * 5, y: c.y - (y - v) * 3, sprite: flat ? ['╪═╪═╪═╪═╪═╪═╪═'] : Array(8).fill('╫'), footprint: true, solid: true, remember: true, color: '#a07a5a', name: 'a gate', desc: 'A stall gate that\'s been wired shut.', verb: () => 'open it', onBump(e) { LB.noise(z, e.x, e.y, 5, 'gate'); z.remove(e); W.log('The gate opens with a horrible screech.', 'muted'); } }); },
    wire(z, q) { KIND.chest(z, q); if (z.data['w' + q.i]) return; const c = mid(q.i), n = near(z, q.i)[0], [x, y] = at(q.i), [u, v] = at(n), flat = y !== v; z.spawn({ kind: 'thing', id: 'laby_w' + q.i, x: c.x, y: c.y, sprite: flat ? ['─'.repeat(14)] : Array(8).fill('│'), footprint: true, solid: true, remember: true, color: '#8a8478', name: 'a wire', desc: 'A wire stretched across the lane at about shin height. There\'s a bell on one end.', verb: () => 'unhook it',
      // hold still for a moment and it comes off quietly; push on and the whole floor hears about it
      onBump(e) { if (e.held == null) { e.held = z.t; return void W.log('You take hold of the wire. If you wait a moment, the bell will stop swinging.', 'muted'); } const quiet = z.t - e.held > 1.2; z.data['w' + q.i] = 1; z.remove(e); if (quiet) return void W.log('You unhook the wire and lay the bell down on its side.', 'c-good'); LB.noise(z, e.x, e.y, 10, 'bell'); W.log('The bell rings, and it takes a long time to stop.', 'c-bad'); }, light: { radius: 4, color: '#ffd9a0', intensity: 0.8, flicker: 0.2 } }); },
    spout: (z, q) => z.spawn(art(z, q.i, { kind: 'labyspout', id: 'laby_s' + q.i, i: q.i })), firespout: (z, q) => z.spawn(art(z, q.i, { kind: 'labyspout', id: 'laby_s' + q.i, i: q.i, fire: true, color: '#c86a3a' })),
    painting(z, q) { const P = [['a cow in a meadow', ['╔═════════╗', '║ ,  (__) ║', '║,\'~/(oo)\'║', '╚═════════╝']], ['the same cow', ['╔═════════╗', '║ (__)  , ║', '║\'(oo)\\~\',║', '╚═════════╝']], ['a small bull in a collar', ['╔═════════╗', '║  \\__/   ║', '║  (oo)=o ║', '╚═════════╝']], ['a calf', ['╔═════════╗', '║   ,_,   ║', '║ ~(o o)  ║', '╚═════════╝']]][q.k]; z.spawn(art(z, q.i, { kind: 'thing', id: 'laby_p' + q.i, sprite: P[1], solid: true, color: '#c8a868', name: 'a painting', desc: 'A painting of ' + P[0] + '. There\'s a new candle burning under it.', light: { radius: 4, color: '#ffd9a0', intensity: 0.9, flicker: 0.2 } })); },
    lantern(z, q) { const c = mid(q.i); z.spawn({ kind: 'twround', id: 'tw_round_' + z.id + q.i, x: c.x, y: c.y }); },
    camp: (z, q) => z.spawn(art(z, q.i, { kind: 'thing', id: 'laby_t' + q.i, sprite: ['  _____   ', ' /::::/|  ', '(,;%;,)¦¦ ', ' \'-:-\' [o]'], solid: true, color: '#a89078', name: 'somebody else\'s camp', desc: 'An old camp, with a cold fire, a rolled-up blanket and a tin.', verb: () => (z.data['t' + q.i] ? 'look in the tin again' : 'open the tin'), onBump() { if (z.data['t' + q.i]) return void W.log('There are only crumbs left in the tin.', 'muted'); z.data['t' + q.i] = 1; G.give('labywafer', 3); W.log('There are three dry wafers in the tin. The note under them has a number of lanes on it, crossed out, and then a bigger number.', 'c-good'); } })),
    ball: (z, q) => !z.data['b' + q.i] && z.spawn(art(z, q.i, { kind: 'thing', id: 'laby_b' + q.i, sprite: ['(@@)'], solid: false, color: '#7aa4f0', name: 'more blue wool', desc: 'Another ball of blue wool.', verb: () => 'take it', onStep(e) { z.remove(e); z.data['b' + q.i] = 1; z.data.more = (z.data.more || 0) + 1; const t = thr(z); if (t.tied) { for (let i = 1; i < t.tied.length; i++) t.laid[key(t.tied[i - 1], t.tied[i])] = 1; t.tied = null; t.cur = [laneOf(z.player)]; W.log('You pick up another ball of the same wool. Yours ran out, so you start again from here with this one.', 'c-good'); LB.paintThread(z); LB.drawMap(z); } else W.log('You pick up another ball of the same wool and tie it on to yours. That\'s enough for a hundred lanes more.', 'c-good'); } })),
    nest: (z, q) => z.spawn(art(z, q.i, { kind: 'thing', id: 'laby_nest', sprite: ['   _▄ .¡_   ', ' .(○)=▀═/)_ ', '(▪_/°\\_%_▬_)'], solid: true, color: '#c8a868', name: 'other people\'s things', desc: 'Boots, spectacles, a door, eleven spoons and half a kite, all arranged by size.', verb: () => (z.data.robbed ? 'look through it' : 'take what\'s good'), onBump() {
      if (z.data.robbed) return void W.log('You\'ve already taken everything except the spoons.', 'muted'); z.data.robbed = 1; G.gain(RL.ff('laby', 'creature', 8)); if (!z.data.ring && G.data.items.labyring) { z.data.ring = 1; RL.loose('labyring'); } else { z.data.more = (z.data.more || 0) + 1; W.log('There\'s a ball of your wool in with it all. You tie it on, and that\'s enough for a hundred lanes more.', 'c-good'); } z.lb.robbedT = z.t + 5; W.log('Under the kite there\'s a jar full of light. A good way off outside, you hear something stop walking.', 'c-ff'); console.log('[laby] the nest is robbed'); } })),
    roots: (z, q) => { KIND.chest(z, q); }, straw: (z, q) => z.spawn(art(z, q.i, { kind: 'thing', id: 'laby_n' + q.i, sprite: ['.,~-~-~,.', '( `,\' ,` )', '`~-,_,-~\''], solid: false, color: '#a89050', name: 'a bed of straw', desc: q.bull ? 'A bed of straw with something asleep in it.' : 'A bed of straw, still warm.' })),
  };
  function furnish(z, built) { for (const q of built.f.ends) if (KIND[q.what]) KIND[q.what](z, q); }
  LB.ICON = { nest: ['♦', '#7aa4f0'], chest: ['▣', '#e0b060'], gate: ['▣', '#e0b060'], wire: ['▣', '#e0b060'], spout: ['≈', '#7ac0d0'], firespout: ['≈', '#f08040'], lantern: ['i', '#ffd27a'], painting: ['□', '#c8a868'], camp: ['▲', '#b8a088'], ball: ['o', '#7aa4f0'], roots: ['}', '#a08050'], straw: ['"', '#a89050'] };
  // a spout: turn it on, and the water runs in the gutter a dozen lanes or so the way all water goes in here, and shows you round the corners
  G.registerEntityKind('labyspout', { layer: 2, remember: true, verb: (e) => (e.on ? 'shut it off' : 'turn it on'), defaults: { solid: true, glyph: 'O', color: '#8fb0ae', sprite: [' (\\_/) ', ' (o_o) ', ' _)=(_ ', '\\_____/'], name: 'a spout', desc: 'A stone bull\'s head with a pipe in its mouth.' },
    onBump(e, z) { const held = z.t - (e.felt || -9) < 0.6; e.felt = z.t; if (held) return; e.on = !e.on; const s = z.lb; if (!e.on) { s.water = (s.water || []).filter((w) => w.e !== e); return W.log('The spout coughs and stops.', 'muted'); } const r = L.route(s.m.open, e.i, s.m.end); if (!r) return; (s.water = s.water || []).push({ e, path: r.slice(0, 14), t: z.t }); W.log(e.fire ? 'The spout coughs, and burning oil comes out and runs away along the gutter.' : 'The spout coughs twice, and then water comes out and runs away along a gutter in the floor.', 'c-ff'); LB.noise(z, e.x, e.y, 2, 'water'); console.log('[laby] spout on at', e.i); } });

  // ================================================================ bodies in lanes
  // walk an entity along a list of lanes, middle to middle, at v columns a second (a row counts for A). true when it's there
  function go(e, dt, v) {
    if (e.fx == null) { e.fx = e.x; e.fy = e.y; } let left = v * dt;
    while (left > 0 && e.path && e.path.length) { const q = e.path[0], c = q.x == null ? mid(q) : q, tx = c.x + (q.x == null ? e.ox || 0 : 0), ty = c.y + (q.x == null ? e.oy || 0 : 0), d = Math.hypot(tx - e.fx, (ty - e.fy) * A); if (d < 0.01) { e.path.shift(); continue; } const k = Math.min(1, left / d); if (Math.abs(tx - e.fx) > 0.3) e.face = Math.sign(tx - e.fx); e.fx += (tx - e.fx) * k; e.fy += (ty - e.fy) * k; left -= d; if (k >= 1) e.path.shift(); }
    e.x = Math.round(e.fx); e.y = Math.round(e.fy); return !(e.path && e.path.length);
  }
  const lineTo = (z, a, b, max) => { const [x, y] = at(a), [u, v] = at(b); if (a === b || (x !== u && y !== v)) return null; const dx = Math.sign(u - x), dy = Math.sign(v - y), o = []; let i = a; while (i !== b) { const j = i + dx + dy * N; if (!z.lb.open.has(key(i, j)) || o.length >= max) return null; o.push(j); i = j; } return o; };
  const runOut = (z, a, dx, dy, max) => { const o = []; let i = a; for (let k = 0; k < max; k++) { const [x, y] = at(i); if (!L.inN(x + dx, y + dy)) break; const j = i + dx + dy * N; if (!z.lb.open.has(key(i, j))) break; o.push(j); i = j; } return o; };
  const cellsOf = (e) => W.spriteCells(e), touch = (e, p, m = 1) => cellsOf(e).some((c) => Math.abs(c.x - p.x) <= m && Math.abs(c.y - p.y) <= m);
  const laneCells = (z, a, list) => { const o = [], s = new Set([a, ...list]); for (const i of s) { const c = mid(i); for (let y = c.y - 4; y < c.y + 4; y++) for (let x = c.x - 7; x < c.x + 7; x++) if (!z.tileSolid(x, y)) o.push({ x, y }); } const l = [a, ...list]; for (let k = 1; k < l.length; k++) for (const [x, y] of LB.wallCells(l[k - 1], l[k])) if (!z.tileSolid(x, y)) o.push({ x, y }); return o; };
  // a dead end has something standing in it: nothing goes there to stand on top of it (it could be neither reached nor reach you)
  const furnished = (z, i) => (z.lb.endSet = z.lb.endSet || new Set(z.lb.b.f.ends.map((q) => q.i))).has(i);
  // a run in a straight line down lanes r from lane a: it stops at the wall, not in the middle of the last lane and
  // not at what stands in it. (It did, and behind a chest in a dead end neither a bull nor the beetle could touch you.) half: its body, in cells
  function runPath(z, e, a, r, dx, dy, half) {
    const last = r.length ? r[r.length - 1] : a, m = mid(last), from = r.length > 1 ? mid(r[r.length - 2]) : r.length ? mid(a) : { x: e.x, y: e.y }, side = r.length ? { x: m.x + (e.ox || 0), y: m.y + (e.oy || 0) } : { x: e.x, y: e.y };
    const hits = (x, y) => z.tileSolid(x, y);
    let x = dx ? from.x : side.x, y = dx ? side.y : from.y; for (let n = 0; n < 60; n++) { const X = x + dx, Y = y + dy, fx = X + dx * half[0], fy = Y + dy * half[1]; if ([-1, 0, 1].some((k) => (dx ? hits(fx, Y + k) : hits(X + k * 3, fy)))) break; if (dx ? (X - m.x) * dx > 7 : (Y - m.y) * dy > 5) break; x = X; y = Y; }
    return r.slice(0, -1).concat([{ x, y }]);
  }
  // a run's mark stays lit until the run has gone over it: lit ahead of it, dark behind. It goes when the runner is done, or dead
  function runMark(z, e, cells, tell, col) { e.mark = z.telegraph(cells, tell + 9, () => {}, col, { style: 'shadow', full: true }); (z.lb.marks = z.lb.marks || []).push(e); }
  function unmark(z, e) { if (!e.mark) return; const i = z.telegraphs.indexOf(e.mark); if (i >= 0) z.telegraphs.splice(i, 1); e.mark = null; }
  const passed = (e) => { if (e.mark) e.mark.cells = e.mark.cells.filter((c) => (c.x - e.x) * e.dir[0] + (c.y - e.y) * e.dir[1] > -3); };
  Object.assign(LB, { cells: cellsOf, go, runPath, lineTo, runOut, laneOf, thr, touch, laneCells, near });

  // ================================================================ the pinch beetle: it comes for you, and takes you home with it
  const PIN = { shut: [['  .--------.__  ', ' / *     *  \\_> ', '|=====|=====|=> ', ' \\__________/‾> ', '  /| /|  |\\ |\\  ']], open: [['  .--------.__,-', ' / .     .  \\   ', '|=====|=====|<  ', ' \\__________/   ', '  /| /|  |\\ |\\‾-']] };
  const flip = (r) => r.map((l) => Array.from(l).reverse().map((c) => ({ '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<' }[c] || c)).join('')); PIN.shut.push(flip(PIN.shut[0])); PIN.open.push(flip(PIN.open[0]));
  const LADEN = PIN.shut.map((r, k) => r.map((l, j) => (j !== 2 ? l : k ? l.replace(' <', ' ¤') : l.replace('> ', '¤ '))));
  const look = (e, open) => { e.sprite = PIN[open ? 'open' : 'shut'][e.face < 0 ? 1 : 0]; e.spriteAnchor = { x: 8, y: 2 }; };
  G.registerEnemy({ id: 'labypinch', name: 'a pinch beetle', glyph: 'P', color: '#d8a838', desc: 'A black and gold beetle as big as a pony, with jaws like a gate. There are two small blue lights riding on its shoulders.', hp: 100, atk: 1, def: 0, speed: 1, sight: 30, dayOk: true, unique: false, drops: {}, footprint: true, sprite: PIN.shut[0], spriteWhole: true, spriteColor: (c) => (c === '¤' ? '#fff0a0' : c === '*' ? '#8ac0ff' : c === '=' || c === '|' ? '#d8a838' : c === '>' || c === '<' || c === '_' || c === '‾' ? '#e8d0a0' : '#8a7430'), ai: (e, z, dt) => pinch(e, z, dt),
    onDeath(e, z) { if (z.lb.by === e) letGo(z, 'dead'); const n = RL.ff('laby', 'creature', 4); G.gain(n); z.float(e.x, e.y - 3, '+' + G.fmt(n), '#ffd84a', 1.2); W.log('The pinch beetle\'s jaws come open, and a good hat and a purse fall out. You keep the purse.', 'c-good'); } });
  // it starts seven to ten lanes off by the way you'd walk, and you see its two lights before anything else
  function sendPinch(z) {
    const s = z.lb, me = laneOf(z.player), d = L.flood(s.open, me, 12), c = [...d].filter(([i, n]) => n >= 7 && n <= 10 && !s.m.roomOf[i] && !(s.m.isHis(i))).map((q) => q[0]); if (!c.length) return false;
    const i = c[Math.floor(Math.random() * c.length)], p = mid(i), hp = Math.round(T.hp('laby', N_.pinch.hp) * 1.7), e = z.spawn({ kind: 'enemy', enemy: 'labypinch', id: 'laby_pinch', x: p.x, y: p.y, hp, maxHp: hp, light: { radius: 2.2, color: '#8ac0ff', intensity: 0.8, flicker: 0.1 } }); if (!e) return false;
    e.maxHp = e.hp = hp; e.over = true; e.st = 'come'; e.tries = 0; e.face = 1; e.last = -1; console.log('[laby] a pinch beetle sets out from', d.get(i), 'lanes away'); return true;
  }
  // where it lives: another part of the floor, twenty-five lanes or more round every corner, and never on your map or near it: as far off it as there is
  function nestFor(z, from) {
    const s = z.lb, d = L.flood(s.open, from), t = thr(z), off = new Map(), q = []; for (const k of Object.keys(t.known).concat(Object.keys(t.laid))) for (const i of k.split(':').map(Number)) if (!off.has(i)) { off.set(i, 0); q.push(i); } for (const i of q) for (const j of near(z, i)) if (!off.has(j)) { off.set(j, off.get(i) + 1); q.push(j); }
    // never behind bars: you must be able to walk out of where you're put
    const barsAt = new Set((s.b.f.bars || []).map((q) => q.i)), free = new Set([s.m.first]), fq = [s.m.first]; for (const i of fq) for (const j of near(z, i)) if (!free.has(j) && !barsAt.has(j)) { free.add(j); fq.push(j); }
    const fit = (min, far) => [...d].filter(([i, n]) => free.has(i) && n >= min && n <= min + 18 && s.m.part(i) !== s.m.part(from) && !furnished(z, i) && !s.m.roomOf[i] && !s.m.isHis(i) && (off.has(i) ? off.get(i) : 99) >= far).map((c) => c[0]);
    const thing = new Set(s.b.f.ends.flatMap((q) => [...L.flood(s.open, q.i, 3).keys()])), byThing = (c) => { const o = c.filter((i) => thing.has(i)); return o.length ? o : c; };
    // the first time, it lives over by the way down: being carried off is the likeliest way to see the cage at all
    if (s.m.floor === 1 && !z.data.rode) { const e = L.flood(s.open, s.m.end, 14), c = fit(14, 4).filter((i) => e.get(i) >= 4 && e.get(i) <= 14), g = byThing(c); if (g.length) return g[Math.floor(Math.random() * g.length)]; }
    for (const [min, far] of [[N_.pinch.min, 9], [N_.pinch.min, 6], [N_.pinch.min, 3], [12, 3], [6, 1], [1, 0]]) { const c = byThing(fit(min, far)); if (c.length) return c[Math.floor(Math.random() * c.length)]; } return from;
  }
  function pinch(e, z, dt) {
    const s = z.lb, p = z.player, K = N_.pinch, a = laneOf(e), b = laneOf(p); e.stT = (e.stT || 0) + dt;
    if (s.fight && (e.st === 'come' || e.st === 'open')) { unmark(z, e); return void home(e, z); }   // it leaves you to him
    if (e.st === 'pass') {
      look(e, false); e.sprite = LADEN[e.face < 0 ? 1 : 0]; if (e.hp < e.hp0) { e.st = 'come'; e.last = -1; e.light.intensity = 0.8; return void W.log('The pinch beetle puts down what it was carrying and turns round.', 'c-bad'); } const done = go(e, dt, 14); if (done && e.out) return void home(e, z); if (z.t > (e.ringT || 0)) { e.ringT = z.t + 1.6; if (LB.fx) LB.fx.rings(z, e.x, e.y, 1, e); }
      if (done || sd(e, p) > 200) { if (done && s.nest && !s.open.has(s.nest.k)) { const c = LB.wallCells(s.nest.i, s.nest.n), o = c[c.length >> 1]; if (z.los[mid(s.nest.n).y * z.w + mid(s.nest.n).x] === 1) W.log('The pinch beetle walks straight into the wall, and the wall closes behind it.', 'c-ff'); W.fx.bits(z, o[0], o[1], { n: 26, glyphs: '~≈,', colors: ['#7aa4f0', '#8a8a70'], speed: 12, life: 1.2, up: 1 }); } z.remove(e); } return;
    }
    if (e.st === 'come') {
      if (e.last !== b || !e.path || !e.path.length) { e.last = b; const r = L.route(s.open, a, b); if (!r || r.length > 26) return void home(e, z); e.path = r.slice(1); } if ((a !== b || sd(e, p) > 18) && !(e.path.length && furnished(z, e.path[0]))) go(e, dt, K.walk); look(e, false);
      const line = lineTo(z, a, b, 3); if ((line || a === b) && z.los[e.y * z.w + e.x] === 1 && sd(e, p) < 48) { const dx = line ? Math.sign(at(b)[0] - at(a)[0]) : Math.abs(p.x - e.x) > Math.abs(p.y - e.y) * A ? Math.sign(p.x - e.x) : 0, dy = line ? Math.sign(at(b)[1] - at(a)[1]) : dx ? 0 : Math.sign(p.y - e.y) || 1; e.st = 'open'; e.stT = 0; e.dir = [dx, dy]; if (dx) e.face = dx; e.lane = [a, ...runOut(z, a, dx, dy, 5)]; e.light.intensity = 0; look(e, true); e.ground = laneCells(z, a, e.lane.slice(1)); runMark(z, e, e.ground, K.tell, '#5a4a20'); if (LB.fx) LB.fx.jaws(z, e); }
      return;
    }
    if (e.st === 'open') { if (e.stT < K.tell) return; e.st = 'run'; e.path = runPath(z, e, e.lane[0], e.lane.slice(1), e.dir[0], e.dir[1], [6, 2]); return; }
    if (e.st === 'run') {
      const done = go(e, dt, K.run); look(e, true); passed(e); if (LB.fx) LB.fx.dust(z, e);
      if (touch(e, p, 1) && !z.dying && !RL.carried(z) && e.ground.some((c) => c.x === p.x && c.y === p.y)) return void (unmark(z, e), take(e, z));   // only on the ground it marked: round the corner is safe
      if (done) { unmark(z, e); e.st = 'sore'; e.stT = 0; e.tries++; e.light.intensity = 0.8; if (LB.fx) LB.fx.thud(z, e); LB.noise(z, e.x, e.y, 4, 'run', e); }
      return;
    }
    if (e.st === 'sore') { look(e, false); if (e.stT > 1.8) { if (e.tries >= K.tries) home(e, z); else { e.st = 'come'; e.last = -1; } } return; }
    if (e.st === 'home') { if (go(e, dt, K.walk * 1.4) && z.los[e.y * z.w + e.x] !== 1) z.remove(e); look(e, false); if (sd(e, p) > 150) z.remove(e); return; }
    if (e.st === 'have') { const c = RL.carried(z); if (!c) return; const x = Math.round(c.x), y = Math.round(c.y); if (x !== e.x) e.face = Math.sign(x - e.x); e.x = x - e.face * 9; e.y = y; look(e, true); if (z.tileSolid(e.x, e.y)) e.x = x; e.fx = e.x; e.fy = e.y; }
  }
  function home(e, z) { const s = z.lb, a = laneOf(e); e.st = 'home'; e.path = (L.route(s.open, a, nestFor(z, a)) || [a]).slice(1); s.next = Math.max(s.next, z.t + N_.pinch.every * 0.4); }
  function take(e, z) {
    const s = z.lb, p = z.player, from = laneOf(p), to = nestFor(z, from), r = L.route(s.open, from, to), had = cutThread(z), K = N_.pinch; z.data.rode = (z.data.rode || 0) + 1; e.st = 'have'; e.solid = false; e.struck = 0; s.by = e; s.home = null;
    let len = 0; const path = r.map((i) => mid(i)); for (let i = 1; i < path.length; i++) len += sd(path[i - 1], path[i]); s.ride = { from, to, lanes: r.length - 1 };
    W.log(had ? 'The pinch beetle picks you up in its jaws, quite gently, and snips through your wool. Then it turns round and runs.' : 'The pinch beetle picks you up in its jaws, quite gently, and then turns round and runs.', 'c-bad'); console.log('[laby] carried off,', r.length - 1, 'lanes'); if (LB.fx) LB.fx.snip(z); LB.drawMap(z);
    RL.carry(z, { path: path.map((c) => [c.x, c.y]), secs: Math.max(1, len / K.carry), over: true, onEnd: () => putDown(z, 'home') });
  }
  // a press while you're in its jaws is a blow at it. Five and it lets go: a second and a half at a run, so the wool is cut and you're six lanes off or so whatever you do, and nearer home than its nest
  function strikeCarrier(z) { const s = z.lb, e = s.by; if (W.cd.attack > 0 || !e || e.dead) return 0; e.solid = true; W.attack(e, { x: e.x, y: e.y }); if (s.by === e) e.solid = false; W.cd.attack = W.attackTime(); if (!e.dead && s.by === e && (e.struck = (e.struck || 0) + 1) >= N_.pinch.drop) letGo(z, 'hurt'); return W.cd.attack; }
  function letGo(z, why) { const s = z.lb; if (!s.by) return; s.why = why; RL.endCarry(z); if (s.by) putDown(z, why); }
  function putDown(z, why) {
    const s = z.lb, e = s.by; if (!e) return; why = s.why || why; s.why = null; s.by = null; e.solid = true; s.next = z.t + (RL.step('laby') >= 2 && !s.second ? 9 : N_.pinch.every); s.second = !s.second; const lane = laneOf(z.player), t = thr(z); s.lane = lane; t.cur = z.data.hadBall && t.ball == null && !t.tied ? [lane] : null; s.adrift = z.t;
    if (!e.dead) { if (why === 'hurt') { e.st = 'sore'; e.tries = N_.pinch.tries - 1; e.stT = -1; } else home(e, z); }
    W.log(why === 'home' ? 'The pinch beetle puts you down, pats you twice with a feeler, and goes away. You\'ve still got the ball of wool, but you don\'t know where you are.' : 'The pinch beetle drops you. You\'ve still got the ball of wool, but it isn\'t tied to anything.', 'c-ff'); console.log('[laby] put down (' + why + ') at', lane, 'part', s.m.part(lane)); LB.paintThread(z); forgetRest(z); LB.drawMap(z);
  }
  LB.sendPinch = sendPinch;

  // ================================================================ the bulls: a band at a time. One sees you down a lane, paws, and runs it; the others wait for you to step aside
  const BULLM = ['h....h..', 'hHHHHhR.', '.eHHeRRR', '.nnnnRRR', '..bb.bb.'], BC = { h: ['#efe2bd', '#a89468'], H: ['#8a5a38', '#5a3822'], e: ['#8a5a38', '#5a3822'], n: ['#c8a084', '#96705a'], R: ['#a8744c', '#5e3c26'], b: ['#4a6ab0', '#2c4078'] }, FLIP = (r) => Array.from(r).reverse().join('');
  const bullAt = (i, j, e) => { const r = BULLM[j], k = e && e.face > 0 ? 7 - i : i; return r ? r[k] : '.'; }, BULLART = BULLM.map((r) => r.replace(/[hHRnb]/g, '█').replace(/e/g, '●').replace(/\./g, ' ')), RIDE = BULLART.map((r, j) => (j === 1 ? r.slice(0, 6) + '•' + r.slice(7) : j === 2 ? r.slice(0, 7) + '•' : r)), BULL = [BULLART, BULLART.map(FLIP), RIDE, RIDE.map(FLIP)];
  G.registerEnemy({ id: 'labybull', name: 'a bull', heeds: (e, z, d, sees) => sees && (laneOf(e) === laneOf(z.player) || !!lineTo(z, laneOf(e), laneOf(z.player), N_.bull.see)), glyph: 'B', color: '#a8744c', desc: 'A bull with a man\'s legs, in ragged blue shorts. It has a hatchet in its belt and seems to have forgotten about it.', hp: 100, atk: 1, def: 0, speed: 1, sight: 30, dayOk: true, unique: false, drops: { get fireflies() { return PAY.fireflies; }, items: [{ id: 'labyhorn', chance: 1 / 3 }] }, footprint: true, footprintBox: true, sprite: BULL[1], spriteAnchor: { x: 4, y: 2 }, spriteWhole: true, spriteBg: (c, i, j, e) => (c === '•' ? '#2f86c8' : c === '●' ? '#6e4429' : null), spriteColor: (c, i, j, e) => { const m = bullAt(i, j, e); return c === '•' ? '#f4fcff' : c === '●' ? '#ffe27a' : BC[m] ? W.hex(...W.rgb(BC[m][0]).map((v, q) => v + (W.rgb(BC[m][1])[q] - v) * Math.min(1, (i + j * 1.5) / 11))) : '#a8744c'; }, ai: (e, z, dt) => bull(e, z, dt) });
  const RIDERS = LB.riders = () => ({ radius: 5, color: '#8ad4ff', intensity: 1.25, flicker: 0.05 });
  function band(z, i, n) { const hp = Math.round(T.hp('laby', 'medium') * N_.tough), id = 'laby_band' + i; const spot = [i, ...near(z, i).filter((q) => !furnished(z, q))]; for (let k = 0; k < n; k++) { const at0 = spot[k % spot.length], c = mid(at0), ox = [0, -2, 2][k], oy = [0, 1, -1][k], e = z.spawn({ kind: 'enemy', enemy: 'labybull', id: id + '_' + k, x: c.x + ox, y: c.y + oy, hp, maxHp: hp, light: RIDERS() }); if (e) { e.maxHp = e.hp = hp; e.over = true; e.band = id; e.ox = ox; e.oy = oy; e.st = 'idle'; e.stT = -Math.random() * 6; e.home = at0; e.face = 1; e.hears = (o, zz, x, y, what) => { if (o.st !== 'idle' && o.st !== 'walk' || (what === 'run' && RL.step('laby') < 1) || zz.lb.fight) return; o.st = 'walk'; o.path = (L.route(zz.lb.open, laneOf(o), L.laneAt(x, y)) || []).slice(1).filter((q) => !furnished(zz, q)); o.brisk = true; }; } } }
  const barred = (z, a, b) => { const c = mid(b), d = mid(a); const n = Math.max(Math.abs(c.x - d.x), Math.abs(c.y - d.y)); for (let k = 0; k <= n; k++) { const t = z.tileAt(Math.round(d.x + (c.x - d.x) * k / n), Math.round(d.y + (c.y - d.y) * k / n)); if (t.bars) return true; } return false; };
  function bull(e, z, dt) {
    const s = z.lb, p = z.player, K = N_.bull, a = laneOf(e), b = laneOf(p), los = z.los[e.y * z.w + e.x] === 1; e.stT += dt;
    // two gloaming beetles sit on its shoulders, and you see their lights before you see it. They shut them a moment before it runs
    const shut = e.st === 'run' || (e.st === 'paw' && e.stT > K.tell - 0.4); e.light.intensity = shut ? 0 : 1.25; e.sprite = BULL[(e.face < 0 ? 0 : 1) + (shut ? 0 : 2)];
    // one you've let go, sitting down the lane from it: it runs at that before it runs at you, and whatever's behind it goes
    const lure = s.fight || e.st === 'run' ? null : RL.beetle.out(z).find((q) => q.sat && laneOf(q) !== a && lineTo(z, a, laneOf(q), K.see));
    if ((e.st === 'idle' || e.st === 'walk') && (los || lure) && !furnished(z, a) && !s.by && !s.fight && !(s.busy && s.busy !== e && !s.busy.dead && ['paw', 'run'].includes(s.busy.st)) && z.t > (s.bullRest || 0)) {
      const g = lure || p, h = laneOf(g), l = a === h ? [] : lineTo(z, a, h, K.see); if (l) { const dx = Math.abs(g.x - e.x) >= Math.abs(g.y - e.y) * A ? Math.sign(g.x - e.x) : 0, dy = dx ? 0 : Math.sign(g.y - e.y) || 1; let r = runOut(z, a, dx, dy, 7); const stop = r.findIndex((q, k) => barred(z, k ? r[k - 1] : a, q)); if (stop >= 0) r = r.slice(0, stop); if (dx) e.face = dx; e.st = 'paw'; e.stT = 0; e.lane = r; e.dir = [dx, dy]; s.busy = e; e.hit = false; runMark(z, e, rowsOf(z, e, r, dx, dy), K.tell, '#6a3a20'); e.strip = new Set(e.mark.cells.map((c) => c.y * z.w + c.x)); if (LB.fx) LB.fx.paw(z, e); return; }
    }
    if (e.st === 'idle') { if (e.stT > 5) { e.stT = 0; const c = near(z, a); if (c.length && Math.random() < 0.6) { const d = L.flood(s.open, e.home, 6), n = c.filter((q) => d.has(q) && !furnished(z, q) && !barred(z, a, q)); if (n.length) { e.path = [n[Math.floor(Math.random() * n.length)]]; e.st = 'walk'; } } } return; }
    if (e.st === 'walk') { if (e.path && e.path.length && barred(z, a, e.path[0])) e.path = []; if (go(e, dt, K.walk * (e.brisk ? 2 : 1))) { e.st = 'idle'; e.stT = e.brisk ? 0 : -Math.random() * 4; e.brisk = false; } return; }
    if (e.st === 'paw') { if (LB.fx && Math.random() < dt * 14) LB.fx.sparks(z, e); if (e.stT < K.tell) return; e.st = 'run'; e.path = runPath(z, e, a, e.lane, e.dir[0], e.dir[1], [4, 2]); return; }
    if (e.st === 'run') {
      const stuck = z.tileAt(e.x, e.y).slime, done = go(e, dt, K.run) || stuck; passed(e); if (LB.fx) LB.fx.dust(z, e); if (stuck) W.logOnce('laby:stuckbull', 'The bull runs into the slime and gets its feet stuck.', 'c-good');
      for (const q of RL.beetle.out(z)) if (sd(q, e) < 9) { z.remove(q); W.logOnce('laby:rider', 'Your beetle steps on to the bull as it goes by and puts its light out.', 'c-good'); }
      if (!e.hit && touch(e, p, 1) && (!e.strip || e.strip.has(p.y * z.w + p.x))) { e.hit = true; RL.hurt(z, { raw: T.raw('laby', 'heavy'), name: 'a bull', by: e, knock: 5 }); }
      if (done) { unmark(z, e); e.st = 'blown'; e.stT = 0; s.bullRest = z.t + 1.5; if (stuck) e.stT = -2; else if (ram(z, e)) e.stT = -1.2; LB.noise(z, e.x, e.y, 5, 'run', e); if (LB.fx) LB.fx.thud(z, e); }
      return;
    }
    if (e.st === 'blown' && e.stT > K.blown) { e.st = 'idle'; e.stT = 0; if (furnished(z, a)) { e.st = 'walk'; e.path = near(z, a).slice(0, 1); e.brisk = true; } }   // out of a dead end again before it looks for you
  }
  // what a charge comes up against gives way: a wall between two lanes, or bars. So where you stand when it paws is where you'd like a door
  function ram(z, e) {
    const s = z.lb, a = laneOf(e), [dx, dy] = e.dir, [x, y] = at(a); if (!L.inN(x + dx, y + dy)) return false; const b = I(x + dx, y + dy), k = key(a, b); if (s.m.isHis(a) || s.m.isHis(b) || (s.m.roomOf[b] && !s.m.roomOf[b].doors)) return false;
    if (s.open.has(k)) { let n = 0; for (const i of [a, b]) { const c = mid(i); for (let j = -4; j < 4; j++) for (let q = -7; q < 7; q++) if (z.tileAt(c.x + q, c.y + j).bars) { z.setTile(c.x + q, c.y + j, s.b.ch({ tile: '.', glyph: (q + j) % 3 ? '\u00a0' : '╱', color: '#7a5a44', bg: '#1e1814', name: 'bent bars', desc: 'Iron bars, bent flat by a bull\'s horns.' })); n++; } } if (n) { LB.fx.clang(z, e.x + dx * 6, e.y + dy * 3, 10); console.log('[laby] a bull flattens the bars at', b); } return n > 0; }
    const c = mid(a); LB.breakWall(z, a, b, dx ? clamp(e.y, c.y - 2, c.y + 1) : clamp(e.x, c.x - 4, c.x + 3), dx ? 5 : 7); LB.fx.fallIn(z, a, b, dx ? c.y : c.x, 7, true); W.logOnce('laby:ram', 'The bull hits the wall with a CRUNCH, and most of the wall ends up in the next lane.', 'c-ff'); return true;
  }
  const rowsOf = (z, e, r, dx, dy) => laneCells(z, laneOf(e), r).filter((c) => (dx ? Math.abs(c.y - mid(laneOf(e)).y - (e.oy || 0)) <= 3 : Math.abs(c.x - mid(laneOf(e)).x - (e.ox || 0)) <= 5) && (dx ? (c.x - e.x) * dx > 3 : (c.y - e.y) * dy > 2));
  LB.people = (z) => { const s = z.lb, r = L.rng(s.m.seed * 97 + s.m.floor), d = L.flood(s.m.open, s.m.first), want = s.m.floor === 1 ? { stalls: [2, 2], mid: [1], fallen: [1], wet: [1] } : { broken: [1], flood: [2], old: [1] }; const used = [];
    // one bull is always a few lanes past the ball on the way down: the first thing in here that costs you something
    if (s.m.floor === 1) { const i = s.m.way.slice(15, 24).find((q) => !s.m.roomOf[q] && !furnished(z, q) && L.degree(s.m.open, q) === 2); if (i != null) { used.push(i); band(z, i, 1); } }
    for (const p in want) for (const n of want[p]) { const c = [...d].filter(([i, q]) => q > 7 && s.m.part(i) === p && !s.m.roomOf[i] && L.degree(s.m.open, i) === 2 && !used.some((u) => Math.max(Math.abs(at(u)[0] - at(i)[0]), Math.abs(at(u)[1] - at(i)[1])) < 4)); if (!c.length) continue; const i = c[Math.floor(r() * c.length)][0]; used.push(i); band(z, i, n); } if (LB.beetles) LB.beetles(z, r, d, used); if (s.m.floor === 1 && RL.standing('minotaur')) underStart(z); if (LB.boss) LB.boss(z); if (s.m.floor === 1 || !RL.standing('minotaur')) LB.overMarks(z); };

  // ================================================================ the beetles and the bricks (70). Each asks for something of its own:
  // green: mind where you stand, and don't follow it. It backs off down lanes it knows and lobs; what lands sticks, to bulls as well.
  // orange: mind what's behind you. It plants its feet and breathes down a lane, and your wool burns through where it lay in it.
  // brick: doubt the wall. A length of it leans on you, or creeps to a hole and shuts it. Cut through, it's two.
  const mirror = (rows) => rows.map((r) => Array.from(r).reverse().map((c) => ({ '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<', '{': '}', '}': '{' }[c] || c)).join(''));
  const GREEN = ['  .---. ', ' ( ° ° )', '<OO▄▄▄▄)', ' /| /|\\ '], TIPPED = [' .---.  ', '( °°° ) ', '<OO▄▄▄▄)', ' /| /|\\ '], ORANGE = ['  ▄▄█▄█▄▄ ', '<O██▀█▀██)', '<O█▄█▄█▄█)', ' /|\\ /|\\ '], ORANGE2 = ['  ▄▄█▄█▄▄ ', '{O██▀█▀██)', '{O█▄█▄█▄█)', '_/|\\_/|\\_'], BLOCK = ['▄▄▄▄▄▄▄', '█└┐█┌┘█', '█┌┘█└┐█', '▀▀▀▀▀▀▀'], HALF = ['▄▄▄▄', '█└┐█', '▀▀▀▀'];
  const face = (e, rows) => { if (e.face0 !== e.face || e.rows0 !== rows) { e.face0 = e.face; e.rows0 = rows; e.sprite = e.face > 0 ? mirror(rows) : rows; } };
  const lit = (a, b, k) => W.hex(...W.rgb(a).map((v, i) => v + (W.rgb(b)[i] - v) * k));
  const beast = (id, name, color, desc, sprite, bgOf, fgOf, more) => G.registerEnemy(Object.assign({ id, name, glyph: name[0], color, desc, hp: 100, atk: 1, def: 0, speed: 1, sight: 30, dayOk: true, unique: false, drops: PAY, footprint: true, footprintBox: true, sprite, spriteWhole: true, spriteAnchor: { x: 4, y: 2 }, spriteBg: bgOf, spriteColor: fgOf }, more));
  beast('labyslime', 'a slime beetle', '#7ae05a', 'A bright green beetle with a clear, wobbly dome on its back. It\'s backing away from you, but it doesn\'t look worried.', GREEN, (c, i, j) => (c === ' ' ? null : j < 2 ? lit('#5aa86a', '#2a6a44', i / 8) : j === 2 ? lit('#3f9a34', '#1c5a20', i / 8) : null), (c) => (c === 'O' || c === '<' ? '#f4ffd8' : c === '°' ? '#d8ffe0' : '#9af07a'), { ai: slimer, heeds: (e, z) => inSight(e, z) && Math.abs(z.player.x - e.x) <= 60, onDeath: (e, z) => slime(z, e.x, e.y, 60) });
  beast('labyfire', 'a fire beetle', '#ff8a3a', 'An orange beetle, lit from inside at the joints. The floor\'s warm where it stands.', ORANGE, (c, i, j, e) => (c === ' ' || j === 3 ? null : c === '{' ? '#ffe89a' : lit('#d8702a', '#6a2414', (i + j) / 13)), (c, i, j, e) => (c === 'O' || c === '{' ? '#fff4b0' : c === '<' ? '#ffd070' : j === 3 ? '#e88a4a' : '#ffb050'), { ai: burner, heeds: (e, z, d) => inSight(e, z) && d < 34 });
  beast('labyblock', 'a brick slime', '#c8866a', 'A slime that looks like a damp bit of wall, but it\'s got the pattern on upside down.', BLOCK, (c, i, j) => lit('#7a4436', '#4a261f', (i + j) / 9), (c, i, j) => (c === '█' || c === '▄' || c === '▀' ? '#8a5040' : '#e0a888'), { ai: bricky, heeds: (e, z, d) => inSight(e, z) && (d < 14 || laneOf(e) === laneOf(z.player) || near(z, laneOf(e)).includes(laneOf(z.player))), onDeath: (e, z) => { if (e.small) return; for (const d of [-3, 3]) { const h = put(z, 'labyblock', e.x + d, e.y, e.maxHp * 0.4, { small: true, home: e.home }); if (h) h.solid = true; } W.logOnce('laby:two', 'You cut the brick slime in half, and now there are two of them.', 'c-bad'); } });
  function put(z, enemy, x, y, hp, more) { const e = z.spawn(Object.assign({ kind: 'enemy', enemy, x, y, hp, maxHp: hp }, enemy === 'labyblock' && more.small ? { sprite: HALF, spriteAnchor: { x: 2, y: 1 } } : null)); if (e) Object.assign(e, { maxHp: hp, hp, over: true, st: 'idle', stT: 0, face: 1 }, more); return e; }
  // what's slimed holds whatever is in it: you at a third of your pace, a bull altogether
  const charOf = (z, t) => Object.keys(z._legendTiles).find((k) => z._legendTiles[k] === t);
  function slime(z, x, y, n) { const old = [], cells = RL.disc(x, y, n / 7); for (const c of cells) { const q = Array.isArray(c) ? { x: c[0], y: c[1] } : c; if (z.tileSolid(q.x, q.y)) continue; const t = z.tileAt(q.x, q.y); if (t.slime) continue; old.push([q.x, q.y, charOf(z, t)]); z.setTile(q.x, q.y, z.lb.b.ch({ tile: '.', glyph: '~°,\u00a0'[(q.x * 3 + q.y * 5) & 3], color: '#a8ff8a', bg: (q.x + q.y) & 1 ? '#23521f' : '#1c451b', name: 'slime', desc: 'Green slime. It has hold of your boot.', slime: 1 })); }
    (z.lb.later = z.lb.later || []).push({ t: z.t + 10, run: () => { for (const [X, Y, ch] of old) if (z.tileAt(X, Y).slime) z.setTile(X, Y, ch); } }); W.fx.bits(z, x, y, { n: 24, glyphs: '°●.', colors: ['#a8ff8a', '#5ac04a'], speed: 26, life: 0.6, up: 4 }); }
  const inSight = (e, z) => { for (let y = -2; y <= 1; y++) for (let x = -4; x <= 4; x += 2) if (z.inside(e.x + x, e.y + y) && z.los[(e.y + y) * z.w + e.x + x] === 1) return true; return false; };   // if you can see any of it, it can see you
  function slimer(e, z, dt) {
    const s = z.lb, p = z.player, a = laneOf(e), b = laneOf(p), los = inSight(e, z); e.stT += dt; face(e, e.st === 'tip' ? TIPPED : GREEN);
    if (e.st === 'idle') { if (!los || Math.abs(p.x - e.x) > 60) return; e.face = Math.sign(p.x - e.x) || e.face; if (e.stT > (e.spat ? 1.5 : 0.5) && !s.by && !s.fight) { e.st = 'tip'; e.stT = 0; e.spat = true; const x = p.x, y = p.y; W.lob(z, { x: e.x, y: e.y - 1 }, { x, y }, 1.1, { cells: RL.disc(x, y, 7), glyph: '●', color: '#a8ff8a', name: 'a slime beetle', by: e, onLand: () => {} }); RL.blow(z, { cells: RL.disc(x, y, 7), tell: 1.1, raw: T.raw('laby', 'light'), name: 'a slime beetle', by: e, keep: true, color: '#3a6a2a', onLand: () => slime(z, x, y, 50) }); } else if (e.spat && Math.hypot(p.x - e.x, (p.y - e.y) * A) < 24 && !s.by) back(); return; }
    if (e.st === 'tip') { if (e.stT > 0.7) { e.st = 'idle'; e.stT = 0; } return; }
    if (e.st === 'off') { if (go(e, dt, 14)) { e.st = 'idle'; e.stT = 0.4; } return; }
    function back() { const d = L.flood(s.open, b, 9), c = near(z, a).filter((q) => q !== b && !barred(z, a, q) && (d.get(q) || 0) > (d.get(a) || 0)); if (!c.length) return; e.st = 'off'; e.path = [c[Math.floor(Math.random() * c.length)]]; }
  }
  function burner(e, z, dt) {
    const s = z.lb, p = z.player, a = laneOf(e), los = inSight(e, z); e.stT += dt; face(e, e.st === 'plant' || e.st === 'breathe' ? ORANGE2 : ORANGE);
    if (e.st === 'idle') {
      const d = Math.hypot(p.x - e.x, (p.y - e.y) * A); if (los && !s.by && !s.fight && e.stT > 1.2 && d < 34) { const dx = Math.abs(p.x - e.x) >= Math.abs(p.y - e.y) * A ? Math.sign(p.x - e.x) || 1 : 0, dy = dx ? 0 : Math.sign(p.y - e.y) || 1; if (dx) e.face = dx; e.dir = [dx, dy]; e.st = 'plant'; e.stT = 0; const c = []; for (let k = dx ? 5 : 3; k < (dx ? 21 : 13); k++) for (let j = dx ? -2 : -4; j <= (dx ? 2 : 4); j++) { const x = e.x + dx * k + (dx ? 0 : j), y = e.y + dy * k + (dx ? j : 0); if (z.inside(x, y) && z.tileSolid(x, y) && !(z.tileAt(x, y).roots)) { if (j === 0) k = 99; continue; } if (Math.abs(j) <= 1 + k / 5) c.push({ x, y }); } e.fireAt = c; if (c.length) runMark(z, e, c, 2.4, '#7a3010'); return; }
      if (e.stT > 6 && !los) { e.stT = 0; const c = near(z, a).filter((q) => !furnished(z, q) && !barred(z, a, q)); if (c.length) { e.path = [c[Math.floor(Math.random() * c.length)]]; e.st = 'walk'; } } return; }
    if (e.st === 'walk') { if (go(e, dt, 8)) { e.st = 'idle'; e.stT = 0; } return; }
    if (e.st === 'plant') { if (Math.random() < dt * 20) W.fx.bits(z, e.x + e.face * 5, e.y - 1, { n: 2, glyphs: '*·', colors: ['#ffe07a', '#ff8a3a'], speed: 5, life: 0.4, up: 3 }); if (e.stT >= 0.9) { e.st = 'breathe'; e.stT = 0; e.hitT = 0; e.bite = 0; burn(z, e.fireAt); } return; }
    if (e.st === 'breathe') { if (Math.random() < 0.8) LB.fx.flame(z, e, e.fireAt); if (z.t > e.bite && e.fireAt.some((c) => c.x === p.x && c.y === p.y)) { e.bite = z.t + 0.6; RL.hurt(z, { raw: T.raw('laby', 'medium'), name: 'a fire beetle\'s breath', by: e }); } if (e.stT > 1.5) { unmark(z, e); e.st = 'idle'; e.stT = -1.8; } }
  }
  // fire takes root curtains, and it takes wool: the strand is burnt through at the last lane of it the breath reached
  function burn(z, cells) {
    const s = z.lb, t = thr(z), lanes = new Set(cells.map((c) => L.laneAt(c.x, c.y))); let roots = 0; for (const c of cells) if (z.tileAt(c.x, c.y).roots) { roots++; z.setTile(c.x, c.y, s.b.ch({ tile: '.', glyph: c.x & 1 ? '.' : ',', color: '#6a5a50', bg: '#17100d', name: 'burnt root', desc: 'A line of ash from the burnt roots.' })); }
    if (t.cur && t.cur.length > 1) { let k = -1; for (let i = 0; i < t.cur.length - 1; i++) if (lanes.has(t.cur[i])) k = i; if (k >= 0) { lay(t, t.cur.slice(0, k + 1)); t.cur = t.cur.slice(k + 1); t.burnt = true; s.home = null; W.log('Your wool has caught fire! It burns through behind you, and you\'re left holding the smoking end.', 'c-bad'); console.log('[laby] wool burnt through,', t.cur.length, 'lanes left in hand'); LB.paintThread(z); LB.drawMap(z); } } if (roots) console.log('[laby] roots burnt:', roots); }
  function bricky(e, z, dt) {
    const s = z.lb, p = z.player, a = laneOf(e), b = laneOf(p); e.stT += dt;
    if (e.st === 'lean') { if (e.stT > 1.5) { e.st = 'idle'; e.stT = 0; } return; }
    const d = Math.hypot(p.x - e.x, (p.y - e.y) * A); if (d < 14 && !s.by && !s.fight && e.stT > 0.5) { e.st = 'lean'; e.stT = 0; const dx = Math.sign(p.x - e.x); RL.blow(z, { cells: RL.disc(e.x + dx * 6, p.y, 8), tell: 0.8, raw: T.raw('laby', 'light'), name: 'a brick slime, leaning', by: e, knock: 3 }); return; }
    if (e.st === 'walk') { if (go(e, dt, a === b ? 9 : 6)) { e.st = 'idle'; e.stT = 0; if (e.hole && z.data.holes[e.hole] && !strung(thr(z), e.hole) && e.hole.split(':').some((i) => +i === laneOf(e)) && !e.hole.split(':').some((i) => +i === b)) { console.log('[laby] a brick slime shuts', e.hole); mend(z, e.hole); delete thr(z).known[e.hole]; e.hole = null; } } return; }
    if (e.stT < 1.5) return; e.stT = 0; let to = null; if (a === b || near(z, a).includes(b)) { if (z.los[e.y * z.w + e.x] === 1) { e.path = [b]; e.st = 'walk'; } return; }
    const D = L.flood(s.open, a, 7); for (const k in z.data.holes) for (const i of k.split(':').map(Number)) if (D.has(i) && (!to || D.get(i) < to.d)) to = { d: D.get(i), i, k }; if (!to) return; e.hole = to.k; e.path = (L.route(s.open, a, to.i) || [a]).slice(1); if (!e.path.length) e.path = [a]; e.st = 'walk';
  }
  LB.beetles = (z, r, d, used) => {
    const s = z.lb, want = s.m.floor === 1 ? [['labyslime', 'fallen', 2], ['labyfire', 'soot', 3], ['labyblock', 'wet', 2], ['labyblock', 'mid', 1]] : [['labyslime', 'broken', 1], ['labyfire', 'old', 1], ['labyfire', 'mush', 1], ['labyblock', 'flood', 2]];
    for (const [what, part, n] of want) for (let k = 0; k < n; k++) { const c = [...d].filter(([i, q]) => q > 7 && s.m.part(i) === part && !s.m.roomOf[i] && !furnished(z, i) && !s.m.isHis(i) && !used.some((u) => Math.max(Math.abs(at(u)[0] - at(i)[0]), Math.abs(at(u)[1] - at(i)[1])) < 3)); if (!c.length) continue; const i = c[Math.floor(r() * c.length)][0], m = mid(i); used.push(i); put(z, what, m.x, m.y, Math.round(T.hp('laby', 'medium') * N_.tough), { home: i }); }
  };

  // ================================================================ each moment
  LB.frame = (z, dt) => {
    const s = z.lb; if (!s) return; s.t += dt; const r = W.playerLightRadius() / z.scale - (z.lightMod && z.lightMod.laby ? z.lightMod.add : 0); z.lightMod = { add: Math.min(0, N_.sight - r), t: 9, laby: true };
    if (s.by && !RL.carried(z)) putDown(z, 'home');
    if (s.later && s.later.length) { const now = s.later.filter((q) => z.t >= q.t); if (now.length) { s.later = s.later.filter((q) => z.t < q.t); now.forEach((q) => q.run()); } }
    if (s.marks) s.marks = s.marks.filter((e) => { if (e.dead || !z.entities.includes(e) || !['paw', 'run', 'open', 'plant', 'breathe'].includes(e.st)) { unmark(z, e); return false; } return true; });
    if (s.axe) s.axe(dt); underFrame(z, dt); sandFrame(z, dt);
    if (s.m.floor === 1 && z.data.hadBall && !z.data.crash && !s.by && (s.crashT = (s.crashT || 0) + dt) > 35) crash(z);
    happens(z, dt); s.mendT = (s.mendT || 0) + dt; if (s.mendT > 4) { s.mendT = 0; mending(z); }
    const t = thr(z); if (!s.by && !s.fight && z.t > s.next && t.cur && t.cur.length > 8 && !z.find('laby_pinch') && !z.find('laby_pass') && !s.herd && !G.inCombat) { s.next = z.t + 20; if (sendPinch(z)) s.next = z.t + N_.pinch.every; }
    if (LB.fx) LB.fx.frame(z, dt); if (LB.mapFrame) LB.mapFrame(z, dt);
  };
})();
