// WHERE THE NAGA IS FOUGHT AGAIN: the turns a fight takes, and the arenas (docs/wiki/49-naga-again.md sections 2 and 5).
// One arena a fight. Each is shown first at its own rematch; after that one already seen, or the plain court, at random.
// Saved with the call, so dying doesn't pick another: G.state.rematch.naga.arena, and .seen (a list, added to on the win).
(function () {
  const W = G.world, fx = W.fx, TWL = G.twilight, NG = TWL.naga, FX = TWL.nagaFx, { HOOK, MOVES, STATES, AS, MID, BASIN, len, clamp, rnd, disc, setOf, has, meets, inRect, go, pose, say, follow, hurt, ahead, mayStrike, gone, put } = NG;
  const { hash, beat, mix } = fx, TAU = Math.PI * 2;

  // ---------------------------------------------------------------- turns: the big changes in a fight, one at a time
  // { at: share of its hp left, ready(e, z), run(e, z) }: once each, in this order, and GAP seconds between any two
  const GAP = 8, TURNS = NG.TURNS = [];
  NG.addTurn = (t) => { TURNS.push(t); TURNS.sort((a, b) => b.at - a.at); };
  HOOK.tick.push((e, z) => {
    if (z.t < (e.turnT || 0) || !['circle', 'rest'].includes(e.st) || e.snap || e.snapBack || e.whip || !mayStrike(z)) return; const done = e.turns || (e.turns = new Set());
    const t = TURNS.find((q) => !done.has(q) && e.hp <= e.maxHp * q.at && q.ready(e, z)); if (!t) return; done.add(t); e.turnT = z.t + GAP; console.log('[naga] turn:', t.name, 'at', Math.round(e.hp / e.maxHp * 100) + '%'); t.run(e, z); if (t.name === 'arena') z.arenaRan = true;
  });

  // ---------------------------------------------------------------- which arena
  // ARENAS[id] = { at: the rematch it is first shown in, setup(e, z), turn(e, z)  when 85% of its hp is left }
  const ARENAS = NG.ARENAS = {};
  NG.pickArena = (n, b, random) => {
    const ids = Object.keys(ARENAS).sort((p, q) => ARENAS[p].at - ARENAS[q].at), seen = b.seen || [], due = ids.find((id) => ARENAS[id].at <= n && !seen.includes(id)); if (due) return due;
    const all = ids.length > 0 && ids.every((id) => seen.includes(id)) && n >= 20, from = ids.filter((id) => seen.includes(id)).concat(all ? [] : ['plain']), other = from.filter((id) => id !== b.last), pool = other.length ? other : from; return pool[Math.floor((random || Math.random)() * pool.length)] || 'plain';
  };
  NG.setArena = (z, e) => { const b = z.def.courtRound ? { arena: z.def.courtArena() } : G.state.rematch.naga; if (!b.arena || (b.arena !== 'plain' && !ARENAS[b.arena])) b.arena = NG.pickArena(e.round, b); e.arena = z.arena = b.arena; const A = ARENAS[e.arena]; if (A && A.setup) A.setup(e, z); console.log('[naga] arena:', e.arena); };
  NG.anySeen = () => { const l = ['plain'].concat((G.state.rematch.naga || {}).seen || []).filter((id) => id === 'plain' || ARENAS[id]); return l[Math.floor(Math.random() * l.length)]; };   // a fight that is no rematch: one you know, and the call's own is left alone
  NG.arenaWon = (z) => { const b = G.state.rematch.naga; if (!b.arena) return; if (b.arena !== 'plain' && (z.arenaRan || !ARENAS[b.arena] || !ARENAS[b.arena].turn)) { b.seen = b.seen || []; if (!b.seen.includes(b.arena)) b.seen.push(b.arena); } b.last = b.arena; delete b.arena; };
  NG.addTurn({ name: 'arena', at: 0.85, ready: (e) => !!(ARENAS[e.arena] && ARENAS[e.arena].turn), run: (e, z) => ARENAS[e.arena].turn(e, z) });

  // ================================================================ THE FOUNTAIN FLOODS THE GARDEN
  // It dives into the basin; the statue goes up on a jet and comes down; water spreads from the middle until the eight hedge
  // gardens are islands. The lightning in its body is in all of the water. Fire doesn't burn on it, and it draws no ring of
  // fire. Its head coming down on an island, or running over the edge of one, breaks that piece off into the lake.
  // Jets come up through the paving: they don't hurt, and they throw you the way you are walking, over its body too.
  // the eight lawns with a strip of the avenue round each, and a landing in the middle of each long side avenue (the owner, 2026-12-25: "a teensy bit more safe area")
  const ISLES = NG.ROOMS.flatMap((r) => NG.four(r.x - 2, r.y - 1, NG.RW + 4, NG.RH + 2)).concat([{ x: 28, y: 37 }, { x: 65, y: 37 }, { x: 131, y: 37 }, { x: 168, y: 37 }].map((q) => ({ x: q.x, y: q.y, w: 13, h: 5 }))), isle = (x, y) => ISLES.find((q) => inRect(q, x, y));
  const LAKE = { spread: 4.2, steps: 21, jets: 3, jetEvery: 2.2, jetTell: 1.1, jetLife: 7, jetR: 3, throw: 26, least: 0.6, statue: 1.4, statueHit: 45 };
  ARENAS.flood = { at: 3, setup(e, z) { z.noBurst = true; }, turn(e, z) { go(e, 'dive', 7); pose(e, 'low'); say(z, e, 'SSSSS', '#8ab8e8'); } };
  NG.FIRM.add('dive').add('spout');
  STATES.dive = (e, z, dt) => { NG.steer(e, dt, MID.x, MID.y, 34, 7); if (len(e.fx - MID.x, e.fy - MID.y) > 4 && e.t > 0) return; spout(e, z); };
  function spout(e, z) {
    const st = z.find('tw_courtstatue'), p = z.player; go(e, 'spout', 2.2); pose(e, 'up'); z.lake = { t0: z.t, step: 0, jets: [], nextT: z.t + LAKE.spread + 1, sunk: new Map() }; z.wet = new Set();
    put(z, BASIN, (x, y) => ((x * 3 + y * 5) % 11 === 0 ? 'g' : 'L')); z.invalidate(); for (let y = BASIN.y; y < BASIN.y + BASIN.h; y++) for (let x = BASIN.x; x < BASIN.x + BASIN.w; x++) { put(z, { x, y, w: 1, h: 1 }, 'L'); z.wet.add(y * NG.CW + x); }
    order(z); FX.splash(z, BASIN); FX.spout(z); W.log('The naga smashes its head through the bottom of the basin, and the fountain shoots up as high as a tree.', 'c-water'); console.log('[naga] the fountain floods the garden');
    if (st) { z.remove(st); const a = ahead(e, p, 1), d = len(a.x - MID.x, a.y - MID.y), k = d > 46 ? 46 / d : 1, X = Math.round(MID.x + (a.x - MID.x) * k), Y = Math.round(MID.y + (a.y - MID.y) * k), c = disc(X, Y, 6, 3), set = setOf(c);   // the stone lady goes up with it
      z.telegraph(c, LAKE.statue, () => { FX.land(z, { x: X - 4, y: Y - 2, w: 9, h: 4 }); put(z, { x: X - 3, y: Y - 1, w: 7, h: 3 }, (x, y) => ((x + y) % 2 ? 'g' : null), (x, y) => !z.tileSolid(x, y) && !NG.waterAt(z, x, y)); z.invalidate(); if (has(set, z.player) && mayStrike(z)) hurt(e, LAKE.statueHit, 'a stone lady', { hit: false }); }, NG.SHADE, { style: 'shadow', full: true }).naga = true; FX.lady(z, X, Y, LAKE.statue); }
  }
  // the lake's cells, in the order they go under: outward from the middle along the avenues, a little ragged
  function order(z) { const o = []; for (let y = 1; y < NG.CH - 1; y++) for (let x = 1; x < NG.CW - 1; x++) if (!isle(x, y) && !z.wet.has(y * NG.CW + x)) o.push({ x, y, d: len(x - MID.x, y - MID.y) + hash(x >> 1, y, 5) * 6 }); o.sort((a, b) => a.d - b.d); z.lake.order = o; }
  function sink(z, cells) { for (const o of z.low.slice()) if (o.drum && cells.some((c) => inRect(o, c.x, c.y))) NG.flatten(z, o); for (const c of cells) { const i = c.y * NG.CW + c.x; if (z.cells[i].solid || z.wet.has(i)) continue; z.wet.add(i); z.cells[i] = z.resolveTile('L'); } z.invalidate(); }
  STATES.spout = (e, z) => { if (e.t <= 0) follow(e, z); };
  function breakOff(z, cells) {   // a piece of an island goes into the lake; most of each island always stays
    const by = new Map(); for (const c of cells) { const q = isle(c.x, c.y); if (q && !z.wet.has(c.y * NG.CW + c.x)) by.set(q, (by.get(q) || []).concat(c)); }
    for (const [q, cs] of by) { const gone_ = z.lake.sunk.get(q) || 0; if ((gone_ + cs.length) / (q.w * q.h) > 1 - LAKE.least) continue; z.lake.sunk.set(q, gone_ + cs.length); for (const h of z.low.slice()) if (!h.drum && cs.some((c) => inRect(h, c.x, c.y))) NG.flatten(z, h); sink(z, cs); const m = cs[cs.length >> 1]; fx.bits(z, m.x, m.y, { n: 24, glyphs: '~\'°,', colors: ['#a8d0ff', '#4a7250', '#e0f0ff'], speed: 30, life: 0.7, up: 7, w: 14, h: 5 }); if (!z.lake.said) { z.lake.said = true; W.log('The naga takes the edge of the lawn into the water with it.', 'c-bad'); } }
  }
  HOOK.did.push((e, z, what) => { if (z.lake && what === 'slam') breakOff(z, disc(e.at.x, e.at.y, 7, 2.5)); });
  HOOK.options.push((e, z, out) => { if (!z.lake) return; for (let k = out.length - 1; k >= 0; k--) if (out[k][0] === 'loop') out.splice(k, 1); });
  HOOK.tick.push((e, z, dt) => {
    const L = z.lake; if (!L) return; const p = z.player;
    if (L.order) { const to = Math.floor(L.order.length * Math.min(1, (z.t - L.t0) / LAKE.spread)); if (to - L.step >= L.order.length / LAKE.steps || to === L.order.length) { sink(z, L.order.slice(L.step, to)); L.step = to; } if (to === L.order.length) { L.order = null; FX.lake(z, L); W.logOnce('naga:lake', 'The avenues are under water, but the lawns and a few bits of paving are still dry.', 'c-water'); } return; }
    if (e.st === 'charge') { const b = NG.box(e), c = []; for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { const q = isle(x, y); if (q && !z.wet.has(y * NG.CW + x) && (x < q.x + 5 || x >= q.x + q.w - 5 || y < q.y + 2 || y >= q.y + q.h - 2)) c.push({ x, y }); } if (c.length) breakOff(z, c); }
    // jets
    L.jets = L.jets.filter((j) => z.t < j.until);
    if (z.t > L.nextT && !e.soft && L.jets.length < LAKE.jets) {   // the sky's lightning is enough to look at
      L.nextT = z.t + LAKE.jetEvery; const j = jetSpot(z, L); if (j) { j.on = z.t + LAKE.jetTell; j.until = j.on + LAKE.jetLife; L.jets.push(j); FX.jet(z, j, LAKE); } }
    const j = z.t > (L.thrownT || 0) && L.jets.find((q) => z.t >= q.on && len(p.x - q.x, p.y - q.y) <= LAKE.jetR); if (j) ride(e, z, L, j);
  });
  function jetSpot(z, L) { const p = z.player; for (let k = 0; k < 30; k++) { const a = Math.random() * TAU, r = rnd(11, 30), x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r / AS); if (x > 5 && y > 3 && x < NG.CW - 6 && y < NG.CH - 4 && z.wet.has(y * NG.CW + x) && !z.blocked(x, y) && !L.jets.some((q) => len(q.x - x, q.y - y) < 18)) return { x, y }; } return null; }
  function ride(e, z, L, j) {
    const p = z.player, w = e.went || [], a = w[0], b = w[w.length - 1]; let dx = a && b ? b.x - a.x : 0, dy = a && b ? (b.y - a.y) * AS : 0; if (Math.hypot(dx, dy) < 1) { const f = W.facing(); dx = f[0]; dy = f[1]; } const d = Math.hypot(dx, dy) || 1; L.thrownT = z.t + 1;
    if (NG.setDown(z, clamp(p.x + dx / d * LAKE.throw, 3, NG.CW - 4), clamp(p.y + dy / d * LAKE.throw / AS, 2, NG.CH - 3), 0.4)) { fx.bits(z, j.x, j.y, { n: 26, glyphs: '~\'°,', colors: ['#a8d0ff', '#e0f0ff'], speed: 34, life: 0.6, up: 9 }); W.logOnce('naga:jet', 'The jet of water throws you across the garden.', 'c-good'); console.log('[naga] a jet throws you'); }
  }
  // What its other moves do to the lake (the owner, 2026-12-25: "give more things that interact with the water. Right now its just its big zap").
  // Fire on it: steam, which hangs there and scalds. Lightning into it: that patch is live for a while. Its tail or its head, or a
  // column, coming down in it: a wave, which breaks on dry ground. All three only ever on water, and none of them starts `mercy`.
  const WET = { steam: { rx: 8, ry: 3.5, rise: 0.5, life: 4.2, every: 0.7, hit: 24, most: 7 }, pool: { rx: 8, ry: 3.5, tell: 0.4, life: 2.8, every: 0.8, hit: 32, most: 8 }, wave: { v: 21, thick: 2, build: 0.45, hit: 40, throw: 9 } };
  const wetAt = (z, x, y) => NG.waterAt(z, Math.round(x), Math.round(y)), wetDisc = (z, x, y, C) => disc(Math.round(x), Math.round(y), C.rx, C.ry).filter((c) => wetAt(z, c.x, c.y)), lake = (z) => z.lake && !z.lake.over;
  const patch = (z, list, x, y, C, far) => { const L = z.lake[list] = (z.lake[list] || []).filter((q) => z.t < q.until); if (L.length >= C.most || L.some((q) => len(q.x - x, q.y - y) < far)) return null; const cells = wetDisc(z, x, y, C); if (cells.length < 12) return null; const q = { x, y, cells, set: setOf(cells), on: z.t + (C.tell || C.rise), until: z.t + (C.tell || C.rise) + C.life }; L.push(q); return q; };
  HOOK.burn.push((z, cells) => { if (!lake(z) || z.t < (z.lake.steamT || 0)) return; const w = cells.filter((c) => wetAt(z, c.x, c.y)); if (w.length < 10) return; z.lake.steamT = z.t + 0.12; const m = w[Math.floor(Math.random() * w.length)], q = patch(z, 'steam', m.x, m.y, WET.steam, 8); if (q) { FX.steam(z, q); W.logOnce('naga:steam', 'The fire goes out on the water and makes a cloud of steam.', 'c-water'); console.log('[naga] steam'); } });
  function live(z, x, y) { if (!lake(z)) return; const q = patch(z, 'pools', x, y, WET.pool, 7); if (!q) return; z.telegraph(q.cells, WET.pool.tell + WET.pool.life, () => {}, NG.BLUE, { style: 'shadow', full: true }).naga = true; FX.livePool(z, q); W.logOnce('naga:pool', 'The lightning goes into the water and stays there, spitting.', 'c-bad'); console.log('[naga] a live patch of water'); }
  HOOK.sky.push((e, z, at) => { for (const q of at) live(z, q.x, q.y); });
  HOOK.did.push((e, z, what) => { if (what === 'bolt' && lake(z) && e.bolt) { const L = e.bolt.line, p = z.player, end = L[L.length - 1]; let near = null, d = 26; for (const q of L) { const k = len(q[0] - p.x, q[1] - p.y); if (k < d && k > 9) { d = k; near = q; } } for (const q of e.bolt.turns.concat([end, near])) if (q) live(z, clamp(q[0], 4, NG.CW - 5), clamp(q[1], 3, NG.CH - 4)); } });
  // a front that runs outward over the water from (x, y), between two angles or all the way round. o: { x, y, r0, r1, a0, arc }. It stands up for `build` seconds where it
  // starts before it goes and can hurt, and it starts well outside the blow that made it: whoever has just stepped out of that is inside it, and safe if they stay
  function wave(z, e, o) {
    if (!lake(z)) return; const n = 72, C = WET.wave, open = new Array(n).fill(true), arc = o.arc || TAU, a0 = o.arc ? o.a0 : 0, w = Object.assign({ r: o.r0, on: z.t + C.build, open, n, hit: false, angle: (i) => a0 + (i + 0.5) / n * arc }, o); (z.lake.waves = z.lake.waves || []).push(w); w.arc = arc; w.from = a0; FX.lakeWave(z, w, C); console.log('[naga] a wave');
  }
  HOOK.did.push((e, z, what) => { if (!lake(z)) return; if (what === 'sweep' && e.sweep) { const S = e.sweep, a = S.dir > 0 ? S.a0 : S.a0 - NG.more.SW.arc; wave(z, e, { x: S.x, y: S.y, r0: 26, r1: 78, a0: a, arc: NG.more.SW.arc }); } if (what === 'slam' && wetAt(z, e.at.x, e.at.y)) wave(z, e, { x: e.at.x, y: e.at.y, r0: 21, r1: 46 }); });
  HOOK.tick.push((e, z, dt) => {
    const L = z.lake; if (!L || L.over) return; const p = z.player, wet = wetAt(z, p.x, p.y);
    for (const w of (L.waves || []).slice()) {
      const C = WET.wave; if (z.t < w.on) continue; w.r += C.v * dt; if (w.r > w.r1) { L.waves = L.waves.filter((q) => q !== w); continue; }
      for (let i = 0; i < w.n; i++) if (w.open[i]) { const a = w.angle(i), x = w.x + Math.cos(a) * w.r, y = w.y + Math.sin(a) * w.r / AS; if (!NG.inside(Math.round(x), Math.round(y)) || isle(Math.round(x), Math.round(y)) && !wetAt(z, x, y)) { w.open[i] = false; if (i % 3 === 0) fx.bits(z, Math.round(x), Math.round(y), { n: 5, glyphs: '\'°,', colors: ['#a8d0ff', '#e0f0ff'], speed: 18, life: 0.4, up: 6 }); } }
      if (w.hit || !wet || Math.abs(len(p.x - w.x, p.y - w.y) - w.r) > C.thick || !mayStrike(z)) continue; let u = Math.atan2((p.y - w.y) * AS, p.x - w.x) - w.from; u = ((u % TAU) + TAU) % TAU; const i = Math.floor(u / w.arc * w.n); if (i >= w.n || !w.open[i]) continue;
      w.hit = true; const a = Math.atan2((p.y - w.y) * AS, p.x - w.x); if (hurt(e, C.hit, 'a wave', { hit: false }) !== 'none' && !gone(z)) NG.setDown(z, clamp(p.x + Math.cos(a) * C.throw, 3, NG.CW - 4), clamp(p.y + Math.sin(a) * C.throw / AS, 2, NG.CH - 3), 0.25); if (gone(z)) return;
    }
    if (!wet || !mayStrike(z)) return; const inn = (list) => (L[list] || []).some((q) => z.t >= q.on && z.t < q.until && has(q.set, p));
    if (z.t > (L.scaldT || 0) && inn('steam')) { L.scaldT = z.t + WET.steam.every; hurt(e, WET.steam.hit, 'steam', { hit: false }); if (gone(z)) return; }
    if (z.t > (L.zapT || 0) && inn('pools')) { L.zapT = z.t + WET.pool.every; if (hurt(e, WET.pool.hit, 'the live water', { hit: false }) === 'hit' && !gone(z)) W.status.add('slowed', { s: 0.5 }); }
  });
  // beaten: the water goes back down the hole, from the walls inward, and leaves the garden as Clement had it
  HOOK.end.push((z) => {
    const L = z.lake; if (!L) return; L.jets = []; L.steam = []; L.pools = []; L.waves = []; L.over = true; L.order = null; const wet = Array.from(z.wet).map((i) => ({ x: i % z.w, y: (i / z.w) | 0, i })).sort((a, b) => len(b.x - MID.x, b.y - MID.y) - len(a.x - MID.x, a.y - MID.y)), n = 24;
    for (let k = 0; k < n; k++) TWL.rfx.later(z, 2 + k * 0.16, () => { for (const c of wet.slice(Math.floor(k * wet.length / n), Math.floor((k + 1) * wet.length / n))) { z.wet.delete(c.i); put(z, { x: c.x, y: c.y, w: 1, h: 1 }, z.resolveTile(NG.map[c.y][c.x]).solid ? (isle(c.x, c.y) ? 'l' : 'g') : NG.map[c.y][c.x]); } z.invalidate(); });
    TWL.rfx.later(z, 2 + n * 0.16, () => { z.wet = null; z.lake = null; NG.relay(z, BASIN); if (!z.find('tw_courtstatue')) z.spawn(Object.assign({}, NG.LADY)); TWL.rfx.stepAside(z); FX.splash(z, BASIN); W.log('The water drains away, and the stone lady comes up out of it with weed on her jug.', 'c-water'); });
  });

  // what it looks like
  const BL = [[90, 150, 220], [130, 185, 245], [210, 235, 255]];
  FX.spout = (z) => { FX.jolt(z, MID.x, MID.y, 10, 0.8); fx.add(z, { life: 4.2, layer: 'air', draw(pen, t, k) { const n = beat(t, 14), H = 15 * Math.min(1, t * 3) * (1 - Math.max(0, k - 0.75) * 4); for (let h = 0; h < H; h += 0.5) for (let i = -4; i <= 4; i++) { const w = 1.5 + 3 * (h / 15) ** 3 * 1.5; if (Math.abs(i) <= w && hash(i, Math.round(h * 2) + n, 3) < 0.8) pen.put(MID.x + i, MID.y - h, '|!:\''[(i + n + 8) & 3], BL[(i + n + 8) % 3], [30, 60, 100]); } for (let q = 0; q < 40; q++) { const f = (t * 1.1 + hash(q, 1, 1)) % 1, x = (hash(q, 2, 2) - 0.5) * 60 * f; pen.put(MID.x + x, MID.y - H + 18 * f * f, '\'°,.'[q & 3], BL[q % 3]); } } }); for (let i = 0; i < 4; i++) fx.wave(z, MID.x, MID.y, { r: 40 + i * 16, t: 1.2 + i * 0.7, glyphs: '≈~~', color: '#8ab8e8', thick: 3, from: 10 }); };
  FX.lady = (z, X, Y, T) => fx.add(z, { life: T, layer: 'air', draw(pen, t, k) { const x = MID.x + (X - MID.x) * k, y = MID.y + (Y - MID.y) * k - Math.sin(k * Math.PI) * 16, s = NG.LADY.sprite, up = Math.floor(t * 5) & 1; (up ? s.slice().reverse() : s).forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(x - 3 + i, y - 2 + j, c, [216, 210, 232], [50, 46, 62]); })); } });
  // the lake moves: bright crests running outward, over water that is a flat blue
  FX.lake = (z, L) => fx.add(z, { life: 1e6, still: true, until: () => z.lake !== L, draw(pen, t) { const p = z.player, T = fx.calm() ? t * 0.4 : t; for (let y = Math.max(1, p.y - 16); y <= Math.min(NG.CH - 2, p.y + 16); y++) for (let x = Math.max(1, p.x - 62); x <= Math.min(NG.CW - 2, p.x + 62); x++) { if (!z.wet.has(y * NG.CW + x)) continue; const w = Math.sin(x * 0.21 + y * 0.6 - T * 1.7) + Math.sin(x * 0.09 - y * 0.35 + T * 1.1); if (w > 1.25) pen.put(x, y, w > 1.7 ? '≈' : '~', w > 1.7 ? BL[2] : BL[1]); } } });
  FX.jet = (z, j, C) => { fx.add(z, { life: C.jetTell + C.jetLife, until: () => !z.lake || !z.lake.jets.includes(j), draw(pen, t) { const n = beat(t, 12), on = z.t >= j.on; for (let q = 0; q < (on ? 26 : 14); q++) { const a = q / 26 * TAU * 2 + t * 2, r = on ? 3.4 + 1.6 * hash(q, n, 1) : 3.4 * hash(q, n, 1); pen.put(j.x + Math.cos(a) * r, j.y + Math.sin(a) * r / AS, on ? '~°\'o'[q & 3] : 'o°'[q & 1], BL[q % 3]); } } }); fx.add(z, { life: C.jetTell + C.jetLife, layer: 'air', until: () => !z.lake || !z.lake.jets.includes(j), draw(pen, t) { if (z.t < j.on) return; const n = beat(t, 16), H = 6 * Math.min(1, (z.t - j.on) * 5); for (let h = 0; h < H; h += 0.5) for (let i = -1; i <= 1; i++) if (hash(i, Math.round(h * 2) + n, 3) < 0.85) pen.put(j.x + i, j.y - h, '|!:'[(i + n + 3) % 3], BL[(i + n + 3) % 3], [36, 74, 124]); for (let q = 0; q < 8; q++) { const f = (t * 1.6 + q / 8) % 1; pen.put(j.x + (q % 2 ? 1 : -1) * f * 5, j.y - H + f * f * 6, '\'°'[q & 1], BL[q % 3]); } pen.glow(j.x, j.y, [120, 180, 255], 0.4); } }); };
  FX.steam = (z, q) => fx.add(z, { life: WET.steam.rise + WET.steam.life, layer: 'air', until: () => !z.lake || !(z.lake.steam || []).includes(q), draw(pen, t, k) { const n = beat(t, 6), f = Math.min(1, t / WET.steam.rise) * (k > 0.8 ? (1 - k) * 5 : 1); for (const c of q.cells) { const h = hash(c.x + n, c.y, 3), roll = Math.sin(c.x * 0.4 + t * 2 - c.y) > 0.2; if (h < (roll ? 0.6 : 0.3) * f) pen.put(c.x, c.y - (h < 0.1 ? 1 : 0), '░~°˙'[Math.floor(h * 40) & 3], roll ? [236, 240, 246] : [180, 192, 206], null); } } });   /* over the marks, and without a ground of its own: a mark must show through it, and it must show on a lake that is all mark */
  FX.livePool = (z, q) => { const C = WET.pool; fx.wave(z, q.x, q.y, { r: 12, t: 0.3, glyphs: '+·', color: '#cfe4ff' }); fx.add(z, { life: C.tell + C.life, until: () => !z.lake || !(z.lake.pools || []).includes(q), draw(pen, t, k) { const n = beat(t, 15), on = z.t >= q.on, f = k > 0.85 ? (1 - k) / 0.15 : 1; for (const c of q.cells) { const h = hash(c.x, c.y, n); if (h < (on ? 0.26 : 0.1) * f) pen.put(c.x, c.y, '*+⌁\''[Math.floor(h * 97) & 3], h < 0.08 ? [255, 255, 255] : [130, 180, 255], on ? [36, 62, 128] : null); } if (on) for (let i = 0; i < 3; i++) { const a = hash(i, n, 5) * TAU, r = 0.9; let x = q.x, y = q.y; for (let s = 0; s < 8; s++) { x += Math.cos(a) * C.rx * r / 8; y += Math.sin(a) * C.ry * r / 8 + (hash(s, n, i) - 0.5); pen.put(x, y, fx.strokeOf(Math.cos(a), Math.sin(a) + hash(s, n, i) - 0.5), [225, 240, 255]); } } pen.glow(q.x, q.y, [110, 160, 255], on ? 0.5 * f : 0.2); } }); };
  FX.lakeWave = (z, w, C) => fx.add(z, { life: (w.r1 - w.r0) / C.v + C.build + 0.1, until: () => !z.lake || !(z.lake.waves || []).includes(w), draw(pen, t) { const steps = Math.ceil(w.arc * w.r); for (let s = 0; s < steps; s++) { const a = w.from + s / steps * w.arc; if (!w.open[Math.min(w.n - 1, Math.floor(s / steps * w.n))]) continue; const up = z.t >= w.on; if (!up && hash(s, beat(t, 12), 2) > 0.25 + 0.75 * t / C.build) continue; for (let b = up ? -3 : -1; b <= (up ? 1 : 0); b++) { const x = Math.round(w.x + Math.cos(a) * (w.r + b)), y = Math.round(w.y + Math.sin(a) * (w.r + b) / AS); if (!z.wet || !z.wet.has(y * NG.CW + x)) continue; pen.put(x, y, b === 1 ? '▄' : b === 0 ? '█' : b === -1 ? '▓' : '≈', b >= 0 ? [240, 250, 255] : BL[1], b >= -1 ? [90, 150, 215] : [44, 84, 140]); } } } });
  NG.lake = { WET, wave, live, LAKE, ISLES, isle, sink, breakOff, jetSpot, ride };
})();
