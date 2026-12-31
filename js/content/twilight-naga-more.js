// WHAT THE NAGA LEARNS, a rematch at a time: the moves (docs/wiki/49-naga-again.md section 3). The fight itself is
// twilight-naga.js; this file hangs on its HOOK lists and adds to its MOVES and STATES. `e.can` is the Set of what this
// round has (twilight-court.js ROUNDS). The young nagas are twilight-naga-young.js, the arenas twilight-naga-arenas.js.
// Rules it keeps: every blow is marked and there is time to walk out of it; it never hurts or stuns itself by being tricked;
// only what weighs as much as a bite starts `mercy` (hurt() in twilight-naga.js).
(function () {
  const W = G.world, fx = W.fx, TWL = G.twilight, NG = TWL.naga, FX = TWL.nagaFx, { HOOK, MOVES, STATES, AS, len, clamp, rnd, disc, setOf, has, meets, inRect, cellsOf, go, pose, say, follow, hurt, ahead, aimAt, mayStrike, gone, CLW, CLH } = NG;
  const { hash, beat, fade, mix } = fx, rgb = W.rgb, TAU = Math.PI * 2, STONE = ['#c8c0d8', '#a098b0', '#807890'], N = () => NG.N;
  const can = (e, k) => !!e.can && e.can.has(k), columns = (z) => z.entities.filter((c) => c.kind === 'twcolumn' && !c.dead), standing = (z) => columns(z).filter((c) => !c.falling), MOST = 32;
  const crect = (c) => ({ x: c.x, y: c.y, w: CLW, h: CLH }), cmid = (c) => ({ x: c.x + 2, y: c.y + 1 });
  const parts = (e) => [e].concat(e.segs);

  // ---------------------------------------------------------------- what it has never done to you comes first
  // A fight is some twenty moves long, so what a round is about might not turn up in it at all (bots, 2026-12-24). What this
  // save hasn't met yet is chosen as soon as it can be done. Saved: G.state.rematch.naga.met = [names]
  const book = () => { const b = G.state.rematch.naga || (G.state.rematch.naga = {}); return b.met || (b.met = []); }, unmet = (e, k) => can(e, k) && !book().includes(k), met = (k) => { if (W.zone && W.zone.def.courtRound) return;   /* a fight that is no rematch leaves the record alone */ if (!book().includes(k)) { book().push(k); console.log('[naga] first time:', k); } };

  // ---------------------------------------------------------------- putting you somewhere
  // the nearest free cell to (x, y): you are set down there and the picture glides (jets, rising columns, whatever lifts you)
  function setDown(z, x, y, secs, off) {
    if (gone(z)) return false;
    const p = z.player, e = z.find('tw_naga'), ok = (a, b) => NG.inside(a, b) && !z.blocked(a, b) && !(off && inRect(off, a, b)) && !(e && parts(e).some((s) => W.occupies(s, a, b)));
    for (let r = 0; r < 24; r++) { let best = null; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) { const a = Math.round(x) + i, b = Math.round(y) + j; if (ok(a, b) && (!best || len(i, j) < best.d)) best = { a, b, d: len(i, j) }; }
      if (best) { if (secs) W.glideTo(z, best.a, best.b, secs); p.x = best.a; p.y = best.b; G.state.pos = { x: p.x, y: p.y }; z.losKey = ''; z.thrown = z.t; return true; } }
    return false;
  }
  NG.setDown = setDown;

  // ---------------------------------------------------------------- columns: thrown, and raised out of the ground
  // rematches have eight more of them, on the same plan as the rest (a pair beside each arm of the north and south avenue, a pair at each corner garden)
  const EXTRA = [[92, 22], [9, 31]].flatMap(([x, y]) => NG.four(x, y, CLW, CLH).map((q) => ({ x: q.x, y: q.y })));
  let made = 0; const column = (z, x, y, o) => z.spawn(Object.assign({ kind: 'twcolumn', id: 'tw_morecol' + ++made, x, y }, o));
  NG.moreColumns = (z) => { for (const c of EXTRA) if (!columns(z).some((o) => meets(crect(o), { x: c.x - 1, y: c.y - 1, w: CLW + 2, h: CLH + 2 }))) { column(z, c.x, c.y); const q = { x: c.x, y: c.y, w: CLW, h: CLH }; if (z.player && inRect(q, z.player.x, z.player.y)) setDown(z, z.player.x, z.player.y, 0, q); } };   // never on top of you: you'd be shut in it
  const doorBox = (d) => ({ x: d.x - 4, y: d.y - 2, w: 9, h: 5 }), onDoor = (z, q) => z.entities.some((d) => d.kind === 'twcourtdoor' && !d.dead && meets(doorBox(d), q));   // a column in a doorway would shut in whoever comes through it
  const clearFor = (z, e, q) => !onDoor(z, q) && q.x > 1 && q.y > 1 && q.x + q.w < NG.CW - 1 && q.y + q.h < NG.CH - 1 && !columns(z).some((c) => meets(crect(c), { x: q.x - 2, y: q.y - 1, w: q.w + 4, h: q.h + 2 })) && !meets(q, NG.BASIN) && !parts(e).some((s) => meets(q, s === e ? NG.box(e) : NG.rbox(s)));
  function plant(z, x, y, o) {   // it stands there from now on; you and the hedges make room
    const q = { x, y, w: CLW, h: CLH }; for (const h of z.low.slice()) if (meets(h, q)) NG.flatten(z, h); if (inRect(q, z.player.x, z.player.y)) setDown(z, z.player.x, z.player.y, 0.12, q); return column(z, x, y, o);
  }
  HOOK.options.push((e, z, out, o) => {
    if (can(e, 'throw') && o.d > 9 && columns(z).length < MOST && digAt(e, z.player) && watched(e, z.player) && z.t > (e.throwT || 0) && e.arena !== 'maze') out.push(['throw', 3]);
    if (can(e, 'sweep') && o.n >= 5 && z.t > (e.sweepT || 0) && sweepAt(e, z)) out.push(['sweep', 4]);
    if (can(e, 'gas') && !e.soft && !(z.gas || []).length && o.d < 60) out.push(['gas', 2.5]);
    if (unmet(e, 'fork') && forkFrom(e, z)) { const c = out.find((q) => q[0] === 'current'); if (c) c[1] = 40; else out.push(['current', 40]); }   // (weighed again below)
    if (can(e, 'potato') && o.d > 24 && o.d < 70 && !z.find('tw_potato') && z.t > (e.potatoT || 0)) out.push(['potato', 2.5]);
    // A fight has only some nine moves in it, from a list of up to fourteen, so by weight alone everything new turned up once
    // (the owner, 2026-12-25: "it only use the column throw one time at the start and never again"). So every other move is
    // one it has learnt: the one it hasn't done for longest, this rematch's own counting for more. If there's no room for one, it stays due. The rest are drawn, and what it hasn't done lately comes up sooner.
    const now = z.t, from = e.usedFrom || (e.usedFrom = now - 12), ago = (k) => now - ((e.used || {})[k] || from), newest = NEWEST[e.round] || [], mine = Object.keys(NEWEST).filter((n) => n <= e.round).flatMap((n) => NEWEST[n]);
    for (const q of out) q[1] *= clamp(ago(q[0]) / 16, 0.15, 2.5);
    if (!mine.includes(e.last)) { const L = out.filter((q) => mine.includes(q[0]) && q[0] !== e.last && ago(q[0]) > 6).sort((p, q) => ago(q[0]) * (newest.includes(q[0]) ? 2.5 : 1) - ago(p[0]) * (newest.includes(p[0]) ? 2.5 : 1)); if (L.length) L[0][1] = 1e4; }
    for (const q of out) if (['throw', 'sweep', 'gas', 'potato'].includes(q[0]) && unmet(e, q[0])) q[1] = 1e6;
  });
  const NEWEST = { 1: ['throw', 'charge'], 2: ['sweep'], 3: ['current'], 4: ['gas', 'potato'], 5: ['breath'] };   // the moves a rematch's additions are made of (the fake is a charge, the fork a current)
  // It digs in beside itself on the side away from you, heaves a column up out of the paving by one end, swings it back and hurls it.
  // HUCK: when each part of that ends (seconds). FX.huck draws the column in its jaws, FX.huckHead says where its head is
  const HUCK = NG.HUCK = { dig: 0.4, pull: 0.9, back: 1.32, let: 1.46 };
  const digAt = (e, p) => { const clear = (s) => { const x = e.x + s * 8; return x > 8 && x < NG.CW - 9 && !meets({ x: x - 3, y: e.y, w: 7, h: 6 }, NG.BASIN); }, away = p.x > e.x ? -1 : 1; return clear(away) ? away : clear(-away) ? -away : 0; };   // never out of the fountain
  const watched = (e, p) => Math.abs(p.x - e.x) <= 44 && p.y - e.y <= 9 && e.y - p.y <= 10;   // the whole of it on your screen (113 x 27): a column out of nowhere is what the owner called "magick it at me"
  MOVES.throw = (e, z) => {
    const p = z.player; e.throwT = z.t + 5; if (standing(z).length < 12 && !unmet(e, 'throw') && !e.raised) { e.raised = true; return MOVES.raise(e, z); } e.raised = false;
const side = digAt(e, p); if (!side) return MOVES.charge(e, z);
    met('throw'); e.huck = { side, to: p.x >= e.x ? 1 : -1, a: Math.atan2((p.y - e.y) * AS, p.x - e.x), t0: z.t, x: e.x + side * 8, y: clamp(e.y + 3, 2, NG.CH - 3) }; go(e, 'grab', HUCK.let); pose(e, 'low'); say(z, e, 'HNNNG', '#e0c890'); FX.huck(z, e, e.huck);
  };
  STATES.grab = (e, z, dt, p) => {
    const h = e.huck; if (!h) return follow(e, z); const t = z.t - h.t0;
    if (!h.up && t > HUCK.dig) { h.up = true; pose(e, 'shut'); FX.chips(z, h.x, h.y, 34); FX.jolt(z, h.x, h.y, 5, 0.3); NG.put(z, { x: h.x - 3, y: h.y - 1, w: 7, h: 3 }, 'g', (x, y) => NG.inside(x, y) && !z.tileSolid(x, y) && !NG.waterAt(z, x, y) && (x * 3 + y * 5) % 4 > 0); z.invalidate(); }
    if (!h.gone && t > HUCK.back) { h.gone = true; pose(e, 'open'); say(z, e, 'HRAAH', '#ffd27a'); }
    if (e.t > 0) return; const from = FX.huckEnd(e, z); e.huck = null; pose(e, 'up');
    const T = 0.9, a = aimAt(e, p, T), q = { x: Math.round(a.x) - 2, y: Math.round(a.y) - 1, w: CLW, h: CLH }; q.x = clamp(q.x, 2, NG.CW - 3 - CLW); q.y = clamp(q.y, 2, NG.CH - 3 - CLH);
    const m = { x: q.x + 2, y: q.y + 1 }, cells = disc(m.x, m.y, CR.hit, CR.hitY), set = setOf(cells);
    NG.markOwn(e, z, cells, T, NG.SHADE); FX.throwColumn(z, from, m, T); FX.jolt(z, e.x, e.y, 6, 0.25);
    z.telegraph([], T, () => {
      if (e.dead) return; const d = len(z.player.x - m.x, z.player.y - m.y), wet = NG.waterAt(z, m.x, m.y); FX.land(z, { x: q.x - 2, y: q.y - 1, w: CLW + 4, h: CLH + 2 });
      if (has(set, z.player) && mayStrike(z)) hurt(e, N().column.hit * (d < 6 ? 1.15 : 0.7), 'a column the naga threw', { knock: { dx: Math.sign(z.player.x - m.x) || 1, dy: 0, n: d < 6 ? 4 : 2 } }); if (gone(z)) return;
      if (wet && z.lake) NG.lake.wave(z, e, { x: m.x, y: m.y, r0: 19, r1: 44 }); else crater(z, m.x, m.y);
      if (parts(e).some((s) => meets(q, s === e ? NG.box(e) : NG.rbox(s))) || columns(z).some((o) => meets(crect(o), q)) || onDoor(z, q)) { NG.put(z, q, 'g', (x, y) => !z.tileSolid(x, y) && !NG.waterAt(z, x, y)); z.invalidate(); return; }   // on top of something: it goes to pieces
      const n = plant(z, q.x, q.y, { brittle: true }); NG.lean(z, n, true); n.name = 'a cracked column'; n.desc = 'A column that the naga threw. It\'s cracked from top to bottom, and it wouldn\'t take much to push it over.'; W.logOnce('naga:thrown', 'The column lands on its foot and stays up, but it\'s cracked from top to bottom.', 'c-acc'); console.log('[naga] threw a column');
    }).naga = true; go(e, 'rest', T + 0.2); pose(e, 'up'); NG.did(e, z, 'throw');
  };
  // The hole it makes: the paving round it is broken up, and you're slower on that until it has settled (`slowed`; wayOut counts
  // it, and the charge, the bite and the young ones' blows, whose warnings are of fixed length, give you `footing` more). Three at once at most.
  const CR = NG.CR = { hit: 10, hitY: 4.5, rx: 13, ry: 6, life: 16, most: 3 };
  function crater(z, x, y) {
    const C = z.craters = (z.craters || []).slice(-(CR.most - 1)), c = { x, y, rx: CR.rx, ry: CR.ry, until: z.t + CR.life }; C.push(c); for (const o of z.low.slice()) if (!o.drum && meets(o, { x: x - 8, y: y - 3, w: 17, h: 7 })) NG.flatten(z, o); FX.crater(z, c); FX.jolt(z, x, y, 9, 0.4); console.log('[naga] a crater');
  }
  HOOK.tick.push((e, z) => { if (!z.craters) return; z.craters = z.craters.filter((c) => z.t < c.until); const p = z.player; if (NG.rough(z, p.x, p.y) && !NG.waterAt(z, p.x, p.y)) { W.status.add('slowed', { s: 0.15 }); W.logOnce('naga:crater', 'The paving is in pieces here, and they wobble when you step on them.', 'c-bad'); } if (!z.craters.length) z.craters = null; });
  HOOK.end.push((z) => { z.craters = null; });
  // up out of the paving: one where you are making for, the rest round it with room between
  MOVES.raise = (e, z) => {
    const T = 0.9, p = z.player, a = ahead(e, p, 0.5), n = Math.min(N().raise ? N().raise.n : 1, MOST - columns(z).length), at = [], a0 = Math.random() * TAU; if (n < 1) return MOVES.charge(e, z);
    for (let k = 0; k < 17 && at.length < n; k++) { const r = k > 8 ? 25 : 17, x = Math.round(a.x + (k ? Math.cos(a0 + k * TAU / 4.24) * r : 0)) - 2, y = Math.round(a.y + (k ? Math.sin(a0 + k * TAU / 4.24) * r / AS : 0)) - 1, q = { x: clamp(x, 3, NG.CW - 4 - CLW), y: clamp(y, 3, NG.CH - 4 - CLH), w: CLW, h: CLH }; if (clearFor(z, e, q) && !at.some((o) => meets(o, { x: q.x - 6, y: q.y - 4, w: CLW + 12, h: CLH + 8 }))) at.push(q); }
    if (!at.length) return MOVES.charge(e, z);
    go(e, 'rest', T + 0.2); pose(e, 'cast'); say(z, e, 'HRRRM', '#e0c890'); console.log('[naga] raises', at.length, 'columns');
    for (const q of at) {
      const cells = cellsOf({ x: q.x - 1, y: q.y - 1, w: CLW + 2, h: CLH + 2 }), set = setOf(cells); NG.markOwn(e, z, cells, T, NG.STONE); FX.bulge(z, q, T);
      z.telegraph([], T, () => {
        if (e.dead || !clearFor(z, e, q)) return; const on = has(set, z.player); plant(z, q.x, q.y); FX.risen(z, q);
        if (on && mayStrike(z)) hurt(e, 60, 'a column coming up under you', { knock: { dx: Math.sign(z.player.x - q.x - 2) || 1, dy: 0, n: 1 } });
      }).naga = true;
    }
    NG.did(e, z, 'raise');
  };
  // what its lightning has been through doesn't stand long
  HOOK.tick.push((e, z) => { for (const c of columns(z)) if (c.tipAt && z.t > c.tipAt && !c.falling) { c.tipAt = 0; const m = cmid(c), to = [z.player].concat(parts(e)).sort((a, b) => len(a.x - m.x, a.y - m.y) - len(b.x - m.x, b.y - m.y))[0], dx = to.x - m.x, dy = (to.y - m.y) * AS; NG.topple(z, c, Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) || 1 : 0, Math.abs(dx) >= Math.abs(dy) ? 0 : Math.sign(dy)); } });

  // whatever breaks a move off (a column on its head, a daze) must not leave half of it behind: a column held for good can't be brought down by anyone
  HOOK.tick.push((e) => {
    if (e.huck && e.st !== 'grab') { const z = W.zone, q = FX.huckEnd(e, z); e.huck = null; FX.chips(z, q.x, q.y, 40); }   /* it drops what it was going to throw */
    if (e.skidT && e.st !== 'feint') e.skidT = 0;
    if (e.sweep && e.st !== 'sweep' && !e.sweep.done) e.sweep = null;
  });

  // ---------------------------------------------------------------- the fake charge
  // Leave its lane before it starts and it may dig in, and come again from there with the whole warning. Stay in it and the run is real.
  HOOK.launch.push((e, z) => {
    if (!can(e, 'fake') || e.faked || e.doored || e.path.length < 40 || Math.random() > (unmet(e, 'fake') ? 1 : e.red ? 0.45 : 0.65)) return false;
    const p = z.player, L = setOf(e.path.filter((_, i) => i % 3 === 0).flatMap((c) => cellsOf({ x: Math.round(c.x) - 6, y: Math.round(c.y) - 2, w: 13, h: 5 }))); if (has(L, p)) return false;
    // as far as the place where it would go by you, however far off you are (cut short, it was a hop: the owner, 2026-12-25: "it just moves a little, then changes direction")
    let near = 0, by = 1e9; e.path.forEach((c, i) => { const d = len(c.x - p.x, c.y - p.y); if (d < by) { by = d; near = i; } }); if (near < 24 || by > 46) return false;
    met('fake'); e.faked = true; e.path = e.path.slice(0, Math.max(16, near - 14)); go(e, 'feint', 9); FX.launch(z, e, e.red); console.log('[naga] fake charge'); return true;
  });
  // flat out, faster than a real run, with the whole lane still marked; then its head goes round and it comes at you from there
  STATES.feint = (e, z, dt) => {
    let left = e.skidT ? 0 : N().charge.speed * 1.4 * dt; while (left > 0 && e.path.length) { left -= 0.5; const c = e.path.shift(), o = { x: e.fx, y: e.fy }; NG.moveTo(e, c.x, c.y); e.ang = Math.atan2((c.y - o.y) * AS, c.x - o.x); }
    if (e.path.length) { if (z.t > (e.wakeT || 0)) { e.wakeT = z.t + 0.05; FX.wake(z, e, e.red); } return; }
    if (!e.skidT) { e.skidT = z.t + 0.08; FX.skid(z, e); z.float(e.x, e.y - NG.HY, 'SKRRRR', '#ffd27a', 1); W.logOnce('naga:feint', 'The naga was watching which way you went. It digs in its chin and swings round.', 'c-bad'); }
    if (z.t < e.skidT) return; e.skidT = 0; NG.clearTells(e, z); if (!mayStrike(z)) return follow(e, z); e.hook = true; MOVES.charge(e, z);
  };
  HOOK.did.push((e, z, what) => { if (what === 'charge') e.faked = false; });
  NG.did = (e, z, what, at) => { for (const f of HOOK.did) f(e, z, what, at); };

  // ---------------------------------------------------------------- the tail sweep
  // The last rings swing round the ring in front of them (HOOK.place puts them there), and whatever columns they meet go over, outward
  const SW = { rings: 5, r0: 7, r: 38, arc: 2.5, tell: 1.15, swing: 0.5, back: 0.5 };
  function sweepAt(e, z) { const k = e.segs.length - SW.rings, s = k > 0 ? e.segs[k - 1] : e, p = z.player, d = len(p.x - s.x, p.y - s.y); return d > SW.r0 + 2 && d < SW.r - 3 ? { k, s } : null; }
  MOVES.sweep = (e, z) => {
    const at = sweepAt(e, z), p = z.player; if (!at) return MOVES.charge(e, z); const s = at.s, q = ahead(e, p, 0.5), mid = Math.atan2((q.y - s.y) * AS, q.x - s.x), tail = e.segs[e.segs.length - 1], from = Math.atan2((tail.y - s.y) * AS, tail.x - s.x), dir = NG.turnTo(mid - from) >= 0 ? 1 : -1;
    const a0 = mid - dir * SW.arc / 2, cells = disc(s.x, s.y, SW.r, SW.r / AS).filter((c) => { const d = len(c.x - s.x, c.y - s.y); return d >= SW.r0 && Math.abs(NG.turnTo(Math.atan2((c.y - s.y) * AS, c.x - s.x) - mid)) <= SW.arc / 2 + 0.06; });
    for (const c of cells) c.i = (NG.turnTo(Math.atan2((c.y - s.y) * AS, c.x - s.x) - a0) * dir + 0.25) / (SW.arc + 0.35);   // when the tail gets to it: the mark goes out behind it, not before
    const set = setOf(cells), out = has(set, p) ? NG.wayOut(z, set, 2) : 0; if (out >= 2) return MOVES.charge(e, z); const T = Math.max(SW.tell, out * 1.15 + 0.5);
    met('sweep'); e.sweepT = z.t + 9; e.sweep = { k: at.k, x: s.x, y: s.y, a0, dir, T, t0: z.t, set, from, hit: false, near: new Set() }; go(e, 'sweep', T + SW.swing); pose(e, 'low'); say(z, e, 'SSSHHH', '#f0dca8'); e.ran = -1; NG.mark(e, z, cells, T + SW.swing, '#6e5c2a'); FX.sweepMark(z, e, e.sweep, SW);
  };
  const sweepAng = (S, t) => { if (t < S.T) { const k = Math.min(1, (t / S.T) * 1.4); return S.from + NG.turnTo(S.a0 - S.dir * 0.25 - S.from) * k * (2 - k); } const u = Math.min(1, (t - S.T) / SW.swing); return S.a0 - S.dir * 0.25 + S.dir * (SW.arc + 0.35) * u; };
  HOOK.place.push((e, s, k, x, y) => { const S = e.sweep; if (!S || k < S.k) return null; const t = z_t() - S.t0, d = (k - S.k + 1) * 7.2, a = sweepAng(S, t), back = clamp((t - S.T - SW.swing) / SW.back, 0, 1), X = clamp(S.x + Math.cos(a) * d, 4, NG.CW - 5), Y = clamp(S.y + Math.sin(a) * d / AS, 2, NG.CH - 5); return { x: Math.round(X + (x - X) * back), y: Math.round(Y + (y - Y) * back) }; });
  const z_t = () => W.zone.t;
  STATES.sweep = (e, z, dt, p) => {
    const S = e.sweep, t = z.t - S.t0; if (t < S.T) return; const a = sweepAng(S, t), was = S.was == null ? S.a0 - S.dir * 0.3 : S.was; S.was = a; e.ran = Math.min(1, (t - S.T) / SW.swing) - 0.04;
    const met = (x, y) => { const d = len(x - S.x, y - S.y); if (d < SW.r0 || d > SW.r + 2) return false; const b = NG.turnTo(Math.atan2((y - S.y) * AS, x - S.x) - was) * S.dir; return b >= -0.05 && b <= Math.abs(a - was) + 0.05; };
    if (!S.hit && met(p.x, p.y) && has(S.set, p)) { S.hit = true; if (mayStrike(z)) { hurt(e, N().tail.hit, 'the naga\'s tail', { knock: { dx: Math.sign(Math.round(-Math.sin(a) * S.dir * 1.4)), dy: Math.sign(Math.round(Math.cos(a) * S.dir * 1.4)), n: N().knock } }); if (gone(z)) return; } }
    for (const c of standing(z)) { const m = cmid(c); if (S.near.has(c) || S.near.size > 3 || !met(m.x, m.y)) continue; S.near.add(c); const ox = m.x - S.x, oy = (m.y - S.y) * AS; NG.topple(z, c, Math.abs(ox) >= Math.abs(oy) ? Math.sign(ox) : 0, Math.abs(ox) >= Math.abs(oy) ? 0 : Math.sign(oy)); }
    if (e.t <= 0) { NG.clearTells(e, z); if (S.near.size) W.logOnce('naga:skittles', 'The naga\'s tail knocks down the columns, one after another.', 'c-bad'); NG.did(e, z, 'sweep'); S.done = true; go(e, 'rest', SW.back + 0.4); pose(e, 'up'); }
  };
  HOOK.tick.push((e, z) => { const S = e.sweep; if (S && (z.t - S.t0 > S.T + SW.swing + SW.back || !['sweep', 'rest'].includes(e.st))) { if (e.st !== 'sweep') e.sweep = null; } });

  // ---------------------------------------------------------------- rings that come off and roll
  const ROLL = [[' /-\\ ', '( o )', ' \\-/ '], [' /|\\ ', '( o )', ' \\|/ ']], LOOSE = 3;
  G.registerEnemy({ id: 'twloosering', dayOk: true, spriteWhole: true, noSting: true, noReel: true, name: 'a ring of the naga', glyph: 'O', color: '#c8d890', hp: 48, atk: 0, def: 2, speed: 0, sight: 0, drops: {}, deathText: 'The ring breaks into pieces.', desc: 'A ring off the naga, as big as a cartwheel, rolling along by itself.',
    onFlash: (s) => { s.stun = 0; }, onDeath: (s, z) => { FX.shed(z, s); console.log('[naga] loose ring broken up'); },
    onDamage: (s, n, o, z) => { if (!o || !['melee', 'projectile', 'spell'].includes(o.src)) return n;   /* venom doesn't push */ const p = z.player; s.a = Math.atan2((s.y - p.y) * AS, s.x - p.x) + rnd(-0.35, 0.35); s.kick = 1; return n; }, ai: roll });   // a blow bowls it away from you: where you stand when you hit it says which way it goes
  function roll(s, z, dt) {
    s.atkCd = 99; s.engaged = true; const e = z.find('tw_naga'), p = z.player; s.age += dt; if (!e || e.dead) { z.remove(s); FX.shed(z, s); return; }
    const t = e.segs[e.segs.length - 1], home = s.age > 4.5 && !s.kick && t && !e.soft && !(can(e, 'fetch') && !s.pushed), v = s.kick ? 34 * s.kick : home ? 16 : 24 * Math.max(0.15, 1 - s.age / 4.5); if (s.kick) s.kick = Math.max(0, s.kick - dt / 0.7);
    if (home) { const a = Math.atan2((t.y - s.fy) * AS, t.x - s.fx), d = NG.turnTo(a - s.a); s.a += clamp(d, -dt * 4, dt * 4); if (!s.said) { s.said = true; W.logOnce('naga:home', 'The ring that came off is rolling back to the naga\'s tail.', 'c-bad'); } }
    const nx = s.fx + Math.cos(s.a) * v * dt, ny = s.fy + Math.sin(s.a) * v * dt / AS, bad = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) if (!NG.inside(Math.round(x) + i, Math.round(y) + j)) return true; return standing(z).some((c) => meets(crect(c), { x: Math.round(x) - 2, y: Math.round(y) - 1, w: 5, h: 3 })); };
    if (Math.abs(Math.round(nx) - p.x) <= 2 && Math.abs(Math.round(ny) - p.y) <= 1) { s.a += dt * 3; } else if (bad(nx, ny)) { if (bad(nx, s.fy)) s.a = Math.PI - s.a; if (bad(s.fx, ny)) s.a = -s.a; if (bad(nx, s.fy) === bad(s.fx, ny)) s.a += 0.7; } else { s.fx = nx; s.fy = ny; s.x = Math.round(nx); s.y = Math.round(ny); s.run += v * dt; s.sprite = ROLL[Math.floor(s.run / 4) & 1]; }
    if (home && len(t.x - s.fx, t.y - s.fy) < 7 && e.segs.length < N().rings) {
      const r = NG.ringEnt(e, z); r.rhp = Math.max(1, Math.round(NG.ringHp(e) / 2)); r.been = true; r.x = s.x; r.y = s.y; e.segs.push(r); e.hp = Math.min(e.maxHp, e.hp + r.rhp); z.remove(s); NG.dress(e); fx.wave(z, s.x, s.y, { r: 9, t: 0.35, glyphs: '°·', color: '#a8e0b0' }); W.log('The loose ring fits itself back on the end of the naga\'s tail.', 'c-bad'); console.log('[naga] a ring is back on,', e.segs.length);
    }
  }
  HOOK.shed.push((e, z, s) => {
    if (!can(e, 'loose') || s.been || e.segs.length < 3 || z.entities.filter((o) => o.enemy === 'twloosering').length >= LOOSE) return false;
    const p = z.player, a = Math.atan2((s.y - p.y) * AS, s.x - p.x) + rnd(-0.7, 0.7), x = clamp(s.x, 5, NG.CW - 6), y = clamp(s.y, 4, NG.CH - 5);
    const r = z.spawn({ kind: 'enemy', enemy: 'twloosering', id: 'tw_loosering' + (z.looseN = (z.looseN || 0) + 1), unique: false, x, y, fx: x, fy: y, a, age: 0, run: 0, sprite: ROLL[0], spriteAnchor: { x: 2, y: 1 }, spriteBg: '#2c3a20', footprint: true, footprintBox: true }); r.hp = r.maxHp = Math.round(r.maxHp * e.mul); r._met = true;
    fx.bits(z, s.x, s.y + 1, { n: 10, glyphs: '°,', colors: ['#8ae0a0', '#c8b060'], speed: 26, life: 0.6, up: 6 }); W.logOnce('naga:rolls', 'A ring comes off the naga in one piece and rolls away across the court.', 'c-acc'); console.log('[naga] ring rolls off'); return true;
  });

  // ---------------------------------------------------------------- lightning that jumps to the columns
  // From its body to a column, and on from column to column. The columns hold it: the threads between them stay up and go off
  // twice more by themselves while the naga does something else. Only after that do the columns lean, and they take a good while to
  // come down (the owner, 2026-12-25: "Pillears break real fast and the chain isn't super far either")
  const FK = { from: 30, leg: 64, again: 2, every: 1.5, tell: 1.0, fall: 9 };
  function forkFrom(e, z) { let from = null, best = FK.from; const cols = standing(z); e.segs.forEach((s, k) => { for (const c of cols) { const m = cmid(c), d = len(m.x - s.x, m.y - s.y); if (d < best) { best = d; from = { s, c, k }; } } }); return from; }
  function legCells(legs) { const cells = [], seen = new Set(); for (const [a, b] of legs) { const L = Math.max(1, len(b.x - a.x, b.y - a.y)); for (let s = 0; s <= L; s += 0.5) for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) { const x = Math.round(a.x + (b.x - a.x) * s / L) + i, y = Math.round(a.y + (b.y - a.y) * s / L) + j, k = y * NG.CW + x; if (!seen.has(k) && NG.inside(x, y)) { seen.add(k); cells.push({ x, y }); } } } return cells; }
  const up = (c) => !c.dead && !c.falling;
  // one discharge along `legs`; `left` more after it, along whichever of them still have both their columns
  function discharge(e, z, legs, T, live, left) {
    // a column that goes over takes its threads with it, also when they are marked already
    let now = legs, cells = legCells(legs); const whole = (l) => (!l[2] || up(l[2])) && up(l[3]), look = () => { const w = now.filter(whole); if (w.length !== now.length) { now = w; cells = legCells(w); } return cells; };
    const tg = NG.markOwn(e, z, cells, T, NG.BLUE), under = tg.follow; tg.follow = () => { const k = setOf(look()); return under().filter((c) => k.has(c.y * NG.CW + c.x)); }; FX.threads(z, legs, T, live, whole);
    z.telegraph([], T, () => {
      if (!live()) return; look(); const set = setOf(cells); legs = now; if (!legs.length) return; NG.flashCells(z, cells, 0.25, '#cfe4ff', 1.5); for (const [a, b] of legs) FX.arc(z, a, b);
      if (has(set, z.player) && mayStrike(z)) hurt(e, N().current.hit, 'the lightning between the columns'); if (gone(z)) return;
      const on = [...new Set(legs.flatMap((l) => [l[2], l[3]]))].filter((c) => c && up(c)), next = legs.filter((l) => l[2] && up(l[2]) && up(l[3]));
      if (left > 0 && next.length) { for (const c of on) FX.charged(z, c, FK.every, up); TWL.rfx.later(z, FK.every - FK.tell, () => { const still = next.filter((l) => up(l[2]) && up(l[3])); if (!e.dead && still.length && e.segs.length) discharge(e, z, still, FK.tell, () => !e.dead, left - 1); }); return; }
      for (const c of on) { NG.lean(z, c, true); c.tipAt = z.t + FK.fall + Math.random() * 3; } W.logOnce('naga:fork', 'The lightning lets go of the columns, and they start to lean.', 'c-bad');
    }).naga = true;
  }
  HOOK.wind.push((e, z) => {
    if (!can(e, 'fork') || (z.forkT || 0) > z.t) return; const n = (N().fork || { n: 4 }).n, from = forkFrom(e, z), cols = standing(z); if (!from) return; met('fork');
    // long legs, and the ones that pass near you: a chain that runs off the other way is only something to look at
    const p = z.player, legs = [[{ x: from.s.x, y: from.s.y }, cmid(from.c), null, from.c]], used = [from.c]; while (legs.length < n) { const a = used[used.length - 1], m = cmid(a), c = cols.filter((o) => !used.includes(o)).map((o) => { const q = cmid(o); return { o, d: len(q.x - m.x, q.y - m.y), v: Math.max(0, 36 - len(q.x - m.x, q.y - m.y)) * 1.5 + len((q.x + m.x) / 2 - p.x, (q.y + m.y) / 2 - p.y) }; }).filter((o) => o.d < FK.leg).sort((u, v) => u.v - v.v)[0]; if (!c) break; used.push(c.o); legs.push([m, cmid(c.o), a, c.o]); }
    const T = Math.max(0.85, e.t + N().current.step * (from.k + 1)); e.legs = legs; z.forkT = z.t + T + FK.every * FK.again + 0.5; discharge(e, z, legs, T, () => !e.dead && ['wind', 'spark', 'rest', 'poise'].includes(e.st), FK.again); console.log('[naga] current forks to', used.length, 'columns');
  });

  // ---------------------------------------------------------------- gas
  // A cloud that stays where it was breathed and goes on spreading until it's gone (it used to come after you and stop at one size; the
  // owner, 2026-12-25: "The gas cloud follows you which is weird. Plus it has a max size"). In it you choke at once, and worse each time. Fire sets it off: yours cracks a ring of the naga
  // that is in it (one, and nothing comes away behind that one); its own only hurts you.
  const GAS = { from: 8, grow: 5, flat: 0.54, life: 15, hold: 0.35, every: 0.7, fuse: 1.0, hit: 92 };
  const gasR = (c, z) => c.r || GAS.from + Math.sqrt(Math.max(0, z.t - c.t0)) * GAS.grow, inGas = (c, z, x, y) => { const r = gasR(c, z); return ((x - c.x) / r) ** 2 + ((y - c.y) / (r * GAS.flat)) ** 2 <= 1; };   // quick at first and slower the bigger it is, without an end till it's gone. c.r: lit, it stops
  MOVES.gas = (e, z) => { met('gas'); go(e, 'belch', 0.7); pose(e, 'open'); say(z, e, 'BLRRP', '#e0d060'); FX.swell(z, e); };
  STATES.belch = (e, z, dt, p) => { if (e.t > 0) return; const a = Math.atan2((p.y - e.y) * AS, p.x - e.x); const far = clamp(len(p.x - e.x, p.y - e.y) - 5, 13, 30); (z.gas = z.gas || []).push({ x: clamp(e.x + Math.cos(a) * far, 8, NG.CW - 9), y: clamp(e.y + Math.sin(a) * far / AS, 5, NG.CH - 6), t0: z.t }); FX.gas(z, z.gas[z.gas.length - 1], inGas); FX.wisps(z, z.gas[z.gas.length - 1], inGas); W.logOnce('naga:gas', 'The naga breathes out a yellow cloud. It smells of struck matches, like the gas down the mine.', 'c-bad'); console.log('[naga] gas'); NG.did(e, z, 'gas'); follow(e, z); };
  function light(z, c, yours) {
    if (c.lit) return; c.lit = true; c.yours = yours; c.r = gasR(c, z); const e = z.find('tw_naga'), cells = disc(Math.round(c.x), Math.round(c.y), c.r + 1, c.r * GAS.flat + 1).filter((q) => inGas(c, z, q.x, q.y)), set = setOf(cells), T = NG.fairTell(z, set, GAS.fuse); c.off = z.t + T;
    z.telegraph(cells, T, () => {
      z.gas = (z.gas || []).filter((o) => o !== c); if (!e || e.dead) return; NG.flashCells(z, cells, 0.3, '#ffd060', 1.4); FX.blast(z, cells, c); let n = 0;
      if (yours) { const s = e.segs.filter((o) => !o.crack && !o.lump && inGas(c, z, o.x, o.y)).sort((a, b) => len(a.x - c.x, a.y - c.y) - len(b.x - c.x, b.y - c.y))[0]; if (s) { s.alone = true; NG.crack(e, z, s); n = 1; W.log('The cloud blows up with the naga in it, and one of its rings cracks.', 'c-good'); } }
      console.log('[naga] gas goes up,', yours ? 'yours,' : 'its own fire,', n, 'cracked'); if (has(set, z.player) && mayStrike(z)) hurt(e, GAS.hit, 'the gas going up', { hit: false });
    }, NG.FIRE, { style: 'shadow', full: true }).naga = true; FX.fuse(z, cells, T); console.log('[naga] gas lit by', yours ? 'you' : 'the naga');
  }
  G.on('projectile', (p, z) => { if (!z.def.court || !p.fromPlayer || !z.gas) return; const c = z.gas.find((o) => !o.lit && inGas(o, z, p.x, p.y)); if (c) { light(z, c, true); p.stop = true; } });
  G.on('flash', (z) => { if (z && z.def.court) for (const c of z.gas || []) if (!c.lit && len(c.x - z.player.x, c.y - z.player.y) < gasR(c, z) + 6) light(z, c, true); });
  HOOK.burn.push((z, cells) => { for (const c of z.gas || []) if (!c.lit && z.t - c.t0 > 1.2 && cells.some((q) => inGas(c, z, q.x, q.y))) light(z, c, false); });   // fire that is new; patches already burning when it drifts over them don't count
  HOOK.tick.push((e, z, dt) => {
    const p = z.player; let on = false; for (const c of (z.gas || []).slice()) {
      if (c.lit) continue; if (z.t - c.t0 > GAS.life) { z.gas = z.gas.filter((o) => o !== c); continue; } if (inGas(c, z, p.x, p.y)) on = true;
    }
    z.choke = on ? (z.choke || 0) + dt : Math.max(0, (z.choke || 0) - dt * 2); if (!on) { z.chokeK = z.choke > 0 ? z.chokeK : 0; return; }
    if (z.choke > GAS.hold && z.t > (z.chokeT || 0) && z.t >= (z.mercyT || 0)) {   // named so that a ward against the naga isn't spent on it
      z.chokeT = z.t + GAS.every; z.chokeK = Math.min(4, (z.chokeK || 0) + 1);   // worse each time, up to a twelfth of all you have
      W.hurtPlayer(Math.ceil(G.stats().maxHp * (0.025 + 0.015 * z.chokeK)), 'bad air'); z.float(p.x, p.y - 2, ['koff', 'KOFF', 'hhhk'][z.chokeK % 3], '#e2d668', 0.7); FX.koff(z, p); }
  });

  // ---------------------------------------------------------------- the ball you can hit back
  // It has to be plain that you can hit it (the owner, 2026-12-25: "how do I hit it back? its not super clear and even when it did touch me
  // nothing seemed to happen"): the naga keeps it up on its nose first (TOK, TOK); in front of you it stops and flashes; struck,
  // it turns green and goes for the naga, not merely off the way you were facing. And it always gets to you: it glances off columns.
  const HOT = { out: 24, back: 58, more: 6, most: 2, life: 9, wait: 0.55, first: 1.0, bat: 0.4, glance: 7, juggle: 1.1 };   // wait: how long it stays in front of you; bat: how long it hangs at its mouth before it comes back
  MOVES.potato = (e, z) => { e.ballNew = unmet(e, 'potato'); met('potato'); e.potatoT = z.t + 14; go(e, 'juggle', HOT.juggle); pose(e, 'up'); say(z, e, 'HRRK', '#ffffff'); FX.juggle(z, e, HOT.juggle); };
  STATES.juggle = (e, z, dt, p) => {
    if (e.t > 0) return; pose(e, 'open'); const a = Math.atan2((p.y - e.y) * AS, p.x - e.x), x = clamp(e.x + Math.cos(a) * 11, 4, NG.CW - 5), y = clamp(e.y + Math.sin(a) * 11 / AS, 3, NG.CH - 4);
    z.spawn({ kind: 'enemy', enemy: 'twpotato', id: 'tw_potato', unique: false, x: Math.round(x), y: Math.round(y), fx: x, fy: y, a, v: HOT.out, age: 0, bats: 0, glanced: 0, hop: e.ballNew ? HOT.first : HOT.wait, sprite: BALL.hot, spriteAnchor: { x: 2, y: 1 }, spriteBg: '#7a5620', footprint: true, footprintBox: true })._met = true; FX.ball(z, z.find('tw_potato')); console.log('[naga] rolls a ball at you'); if (!e.ballNew && Math.random() < 0.3) { e.then = 'charge'; return follow(e, z); } go(e, 'rest', 0.9); pose(e, 'up');   /* now and then it comes along behind the ball */
  };
  const BALL = { hot: ['.-~-.', '(@#@)', '\'-~-\''], back: ['.-~-.', '(*%*)', '\'-~-\''] }, brect = (b) => ({ x: b.x - 2, y: b.y - 1, w: 5, h: 3 });
  G.registerEnemy({ id: 'twpotato', dayOk: true, spriteWhole: true, noSting: true, noReel: true, name: 'a white-hot ball', glyph: 'o', color: '#fff2c8', hp: 9999, atk: 0, def: 0, speed: 0, sight: 0, drops: {}, desc: 'A white-hot ball that hisses as it rolls along the ground. The naga is playing with it, and you could join in.', light: { radius: 5, color: '#ffe8a0', intensity: 1.1, flicker: 0.3 },
    onFlash: (b) => { b.stun = 0; }, onDamage: (b, n, opts, z) => { if (opts && (opts.src === 'melee' || opts.src === 'projectile' || opts.src === 'spell') && !b.back) send(b, z); return 0; }, ai: ballAi });
  // back it goes: at whatever of the naga is most nearly the way you're facing, near things first, its head as good as any
  function send(b, z) {
    const [dx, dy] = W.facing(), e = z.find('tw_naga'), f = Math.atan2(dy, dx), v = (s) => Math.abs(NG.turnTo(Math.atan2((s.y - b.fy) * AS, s.x - b.fx) - f)) * 30 + len(s.x - b.fx, s.y - b.fy) * 0.5 + (s.crack || s.lump ? 60 : 0), to = e && !e.dead && parts(e).sort((p, q) => v(p) - v(q))[0];
    b.back = true; b.to = to; b.v = HOT.back; b.hold = z.t + 0.07; b.a = to ? Math.atan2((to.y - b.fy) * AS, to.x - b.fx) : f; b.wait = 0; b.age = 0; b.sprite = BALL.back; b.color = '#b8ffb0'; b.spriteBg = '#1e5a34'; z.float(b.x, b.y - 2, 'TOK', '#c8ffb8', 0.9); FX.sent(z, b); W.logOnce('naga:ball', 'You hit the ball back at the naga, much faster than it came.', 'c-good'); console.log('[naga] ball sent back');
  }
  function pop(b, z, on) {
    z.remove(b); const e = z.find('tw_naga'), cells = disc(b.x, b.y, 7, 3.5); FX.burst(z, b.x, b.y); if (!e || e.dead) return; NG.burn(e, z, cells, N().spit.burn); if (on) hurt(e, N().spit.hit * 1.2, 'the naga\'s ball of fire', { hit: true, knock: { dx: Math.sign(z.player.x - b.x), dy: 0, n: 3 } });
  }
  function ballAi(b, z, dt) {
    b.atkCd = 99; b.engaged = true; const e = z.find('tw_naga'), p = z.player; if (!e || e.dead) { z.remove(b); return; } b.age += dt; if (b.age > HOT.life && !(b.wait > 0)) return pop(b, z);
    if (!b.back) {   // after you, turning a little; beside you it stops and flashes, which is when to hit it. While nothing may strike you it goes on waiting
      const d = NG.turnTo(Math.atan2((p.y - b.fy) * AS, p.x - b.fx) - b.a); if (!b.round) b.a += clamp(d, -dt * 1.8, dt * 1.8);
      if (Math.max(Math.abs(p.x - b.x) - 2, Math.abs(p.y - b.y) - 1) <= 1) { b.wait = (b.wait || 0) + dt; if (b.wait < b.hop || !mayStrike(z) || z.t < (z.mercyT || 0)) return; if (G.turnsBack && G.turnsBack({ x: b.x, y: b.y }, z, 'the white-hot ball')) return send(b, z); return pop(b, z, true); } b.wait = Math.max(0, (b.wait || 0) - dt);
    } else if (b.to && !b.to.dead && (b.to === e || e.segs.includes(b.to))) b.a = Math.atan2((b.to.y - b.fy) * AS, b.to.x - b.fx);
    if (z.t < (b.hold || 0)) return; let left = b.v * dt; while (left > 0) {
      left -= 0.5; const ox = b.fx, oy = b.fy; b.fx += Math.cos(b.a) * 0.5; b.fy += Math.sin(b.a) * 0.5 / AS; b.x = Math.round(b.fx); b.y = Math.round(b.fy); if (!NG.inside(b.x - 2, b.y - 1) || !NG.inside(b.x + 2, b.y + 1)) return pop(b, z);
      const c = !b.back && standing(z).find((o) => meets(crect(o), brect(b)));   // yours goes over them
      if (c) {   // it glances off and rolls round it, the short way to you
        if (b.glanced++ >= HOT.glance) { NG.lean(z, c); return pop(b, z); } const m = cmid(c), side = Math.abs(ox - m.x) / (CLW + 5) >= Math.abs(oy - m.y) / (CLH + 3); b.fx = ox; b.fy = oy; b.x = Math.round(ox); b.y = Math.round(oy);
        const s = side ? Math.sign(p.y - m.y) || 1 : Math.sign(p.x - m.x) || 1; b.a = side ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI; b.round = { c, side }; fx.bits(z, m.x, m.y, { n: 14, glyphs: '*\'.', colors: ['#fff2c8', '#ffb040', '#c8c0d8'], speed: 30, life: 0.4, up: 4 }); FX.jolt(z, m.x, m.y, 3, 0.15); break;
      }
      if (b.round) { const q = crect(b.round.c), r = brect(b); if (b.round.side ? r.y + r.h <= q.y || r.y >= q.y + q.h : r.x + r.w <= q.x || r.x >= q.x + q.w) { b.round = null; b.a = Math.atan2((p.y - b.fy) * AS, p.x - b.fx); } }
      if (!b.back) { if (Math.abs(p.x - b.x) <= 3 && Math.abs(p.y - b.y) <= 2) break; continue; }
      const q = brect(b), s = e.segs.find((o) => meets(NG.rbox(o), q));
      if (s) { if (!s.crack && !s.lump) { NG.crack(e, z, s); W.log('The ball bursts against the naga\'s side and cracks a ring.', 'c-good'); } console.log('[naga] ball meets a ring'); return pop(b, z); }
      if (meets(NG.box(e), q)) {   // its head: it bats it back to you, twice at most
        if (b.bats >= HOT.most || !['circle', 'rest', 'poise'].includes(e.st)) { const n = e.segs[0]; if (n && !n.crack) NG.crack(e, z, n); W.log('The ball hits the naga in the face, and the ring behind its head cracks.', 'c-good'); console.log('[naga] ball in the face'); return pop(b, z); }
        b.bats++; b.back = false; b.age = 0; b.glanced = 0; b.round = null; b.hop = HOT.wait * 0.8; b.sprite = BALL.hot; b.color = null; b.spriteBg = '#7a5620'; b.hold = z.t + HOT.bat; b.v = HOT.out + HOT.more * b.bats; b.a = Math.atan2((p.y - b.fy) * AS, p.x - b.fx); b.fx += Math.cos(b.a) * 10; b.fy += Math.sin(b.a) * 10 / AS; z.float(e.x, e.y - 2, 'TOK', '#fff2c8', 0.7); FX.jolt(z, e.x, e.y, 4, 0.2); console.log('[naga] bats the ball back'); return;
      }
    }
  }
  HOOK.end.push((z) => { z.gas = []; for (const o of z.entities.slice()) if (['twpotato', 'twloosering'].includes(o.enemy)) { z.remove(o); if (o.enemy === 'twloosering') FX.shed(z, o); } });

  // ---------------------------------------------------------------- what they look like
  const put3 = (pen, x, y, light, bg) => NG.COLUMN.up.forEach((r, j) => Array.from(r).forEach((ch, i) => pen.put(x + i, y + j, ch, light, bg)));
  // a column seen from the side, middle at (x, y), lying along angle `a` (as the eye sees it: rows count AS times). len: half its length. cut: draw nothing below this row
  function stone(pen, x, y, a, len, lit, cut) {
    const c = Math.cos(a), s = Math.sin(a), w = 2.7, k = ((Math.round(a / (Math.PI / 4)) % 4) + 4) % 4, flute = '═╲║╱'[k], R = len + 3, l = lit == null ? 1 : lit;
    for (let j = -Math.ceil(R / AS); j <= Math.ceil(R / AS); j++) for (let i = -Math.ceil(R); i <= Math.ceil(R); i++) {
      const X = Math.round(x) + i, Y = Math.round(y) + j; if (cut != null && Y > cut) continue; const dx = X - x, dy = (Y - y) * AS, u = dx * c + dy * s, v = -dx * s + dy * c, end = Math.abs(u) > len - 2.4; if (Math.abs(u) > len || Math.abs(v) > w + (end ? 1.3 : 0)) continue;
      const side = v / (w + 1.3), q = l * (0.86 - 0.24 * side); pen.put(X, Y, end ? '▓' : flute, [235 * q, 228 * q, 246 * q], end ? [112 * q, 104 * q, 130 * q] : [70 * q, 64 * q, 86 * q]);
    }
  }
  const LONG = 8, ease = (k) => k * k * (3 - 2 * k), part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  // its head: down into the paving, up with the column, back and away from you, and over. Rows, columns from where it stands
  FX.huckHead = (e, z) => {
    const h = e.huck, t = z.t - h.t0, a = h.a, ux = Math.cos(a), uy = Math.sin(a) / AS, d = ease(part(t, 0, HUCK.dig * 0.7)), u = ease(part(t, HUCK.dig, HUCK.pull)), b = ease(part(t, HUCK.pull, HUCK.back)), o = part(t, HUCK.back, HUCK.let);
    const sx = h.x - e.x, top = [sx * 0.7, -5], bk = [-ux * 7, -4 - uy * 3], fw = [ux * 5, uy * 5], mix2 = (A, B, k) => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k], shake = t > HUCK.dig && t < HUCK.pull && !fx.calm() ? Math.sin(z.t * 50) * 0.8 : 0;
    const q = mix2(mix2(mix2([sx * d, 1.5 * d], top, u), bk, b), fw, o); return [q[0] + shake, Math.max(3 - e.y, q[1])];
  };
  // which way the column hangs out of its jaws (it has it by one end), and where the middle of it is
  function hold(e, z) {
    const h = e.huck, t = z.t - h.t0, off = e.off || [0, 0], to = h.to, b = ease(part(t, HUCK.pull, HUCK.back)), o = part(t, HUCK.back, HUCK.let);
    const a = Math.PI / 2 + to * (Math.PI * 0.62 * b + Math.PI * 0.95 * o), x = e.x + off[0], y = e.y + off[1] + 1.5; return { a, x: x + Math.cos(a) * (LONG - 1), y: y + Math.sin(a) * (LONG - 1) / AS, to };   // straight down, round behind it, over the top
  }
  FX.huckEnd = (e, z) => hold(e, z);
  FX.huck = (z, e, h) => fx.add(z, { life: HUCK.let + 0.1, layer: 'air', until: () => e.dead || e.huck !== h, draw(pen) {
    const t = z.t - h.t0, n = beat(t, 16);
    if (t < HUCK.pull) { const k = part(t, 0, HUCK.dig); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, L = 3 + (6 + 5 * hash(i, 3, 3)) * k; for (let r = 3; r < L; r++) pen.put(h.x + Math.cos(a + Math.sin(r + i) * 0.16) * r, h.y + Math.sin(a) * r / AS, '─╲│╱'[((Math.round(a / (Math.PI / 4)) % 4) + 4) % 4], [250, 220, 160], [30, 22, 20]); }
      for (let i = 0; i < 12; i++) if (hash(i, n, 7) < 0.55) pen.put(h.x + (hash(i, n, 1) - 0.5) * 14, h.y - hash(i, n, 2) * 5 * k, '.:▪°'[i & 3], [215, 205, 225]); }
    if (t < HUCK.dig) return; const c = hold(e, z); stone(pen, c.x, c.y, c.a, LONG, 1, t < HUCK.pull ? h.y : null);
    if (t < HUCK.back) for (let i = 0; i < 6; i++) if (hash(i, n, 9) < 0.6) pen.put(c.x + (hash(i, n, 4) - 0.5) * 12, c.y + 2 + hash(i, n, 5) * 5, '.,°'[i % 3], [190, 180, 205]);   // earth falling off it
  } });
  // through the air: end over end, its shadow running along the ground under it, and down on its foot
  FX.throwColumn = (z, a, b, T) => {
    const to = b.x >= a.x ? 1 : -1, high = 5 + Math.min(9, len(b.x - a.x, b.y - a.y) * 0.13), turns = Math.PI * 2 * to + (Math.PI / 2 - a.a) - (to < 0 ? 0 : 0), at = (k) => ({ x: a.x + (b.x - a.x) * k, g: a.y + (b.y - a.y) * k, y: a.y + (b.y - 2.5 - a.y) * k - Math.sin(k * Math.PI) * high, a: a.a + turns * Math.min(1, k * 1.08) });
    fx.add(z, { life: T, draw(pen, t, k) { const c = at(k); for (let j = -3; j <= 3; j++) for (let i = -8; i <= 8; i++) if ((i / (4 + 2 * k)) ** 2 + (j / (1.4 + 1.2 * k)) ** 2 <= 1) pen.put(c.x + i, (k < 0.12 ? c.g + 3 : c.g + 1) + j, '▓', [26, 22, 38], [12, 10, 20]); } });
    fx.add(z, { life: T, layer: 'air', draw(pen, t, k) {
      for (let i = 4; i >= 1; i--) { const q = k - i * 0.035; if (q <= 0) continue; const c = at(q); for (const s of [-1, 1]) pen.put(c.x + Math.cos(c.a) * LONG * s, c.y + Math.sin(c.a) * LONG * s / AS, '·:▪*'[4 - i], fade([240, 230, 250], 1 - i * 0.18)); }
      const c = at(k); stone(pen, c.x, c.y, c.a, LONG, 1.05); } });
  };
  FX.bulge = (z, q, T) => fx.add(z, { life: T, draw(pen, t, k) { const n = beat(t, 14); for (let y = q.y - 1; y <= q.y + CLH; y++) for (let x = q.x - 1; x <= q.x + CLW; x++) { const ed = x < q.x || y < q.y || x >= q.x + CLW || y >= q.y + CLH; if (hash(x, y, n) < 0.2 + 0.6 * k) pen.put(x, y, ed ? '▴^'[n & 1] : '▒░'[(x + y + n) & 1], mix([110, 100, 130], [240, 220, 180], k), [40 * k + 20, 34 * k + 18, 50]); } } });
  FX.risen = (z, q) => { const m = { x: q.x + 2, y: q.y + 1 }; fx.wave(z, m.x, m.y + 1, { r: 11, t: 0.4, glyphs: '▒░', color: '#c8b8a0' }); fx.bits(z, m.x, m.y + 1, { n: 26, glyphs: '.:▪,°', colors: STONE, speed: 30, life: 0.8, up: 9, w: 7, h: 2 }); FX.jolt(z, m.x, m.y, 6, 0.3); };
  FX.skid = (z, e) => {
    const ux0 = Math.cos(e.ang), uy0 = Math.sin(e.ang) / AS, hx = e.x, hy = e.y; fx.add(z, { life: 1.1, draw(pen, t, k) { const n = beat(t, 12); for (let j = -5; j <= 5; j += 0.5) for (let r = 0; r < 5; r++) { const d = 8.5 + r + 3 * Math.min(1, t * 5) - Math.abs(j) * 0.7; if (hash(Math.round(j * 2), r, 3) > 0.85 - k * 0.5 && r > 1) continue; pen.put(hx + ux0 * d - uy0 * AS * j, hy + uy0 * d + ux0 * j / AS, '▓▒░:.'[r], fade([235, 215, 180], 1 - k * 0.8), [Math.round(70 * (1 - k)) + 14, Math.round(58 * (1 - k)) + 12, 44]); } } });   // a bank of broken paving pushed up in front of its chin
    fx.bits(z, e.x + Math.cos(e.ang) * 7, e.y + Math.sin(e.ang) * 4 + 1, { n: 40, glyphs: '*\'.,', colors: ['#ffe08a', '#ff9a3a', '#c8c0d8'], speed: 46, life: 0.55, dir: e.ang, spread: 0.7, up: 4, w: 8, h: 2 }); FX.jolt(z, e.x, e.y, 6, 0.3); const x = e.x, y = e.y, ux = Math.cos(e.ang), uy = Math.sin(e.ang); fx.add(z, { life: 4, draw(pen, t, k) { for (const j of [-4, -2, 2, 4]) for (let s = 0; s < 13; s++) pen.put(x - ux * s - uy * j, y + (-uy * s + ux * j) / AS, fx.strokeOf(ux, uy / AS), fade([150, 130, 110], (1 - k) * (1 - s / 14))); } }); };
  FX.sweepMark = (z, e, S, C) => fx.add(z, { life: S.T, until: () => e.dead || e.st !== 'sweep', draw(pen, t, k) { const run = (t * 1.3) % 1; for (let r = 12; r < C.r - 2; r += 8) for (let i = 0; i < 4; i++) { const b = S.a0 + S.dir * ((run + i / 4) % 1) * C.arc; for (let w = -2; w <= 2; w++) { const a = b - S.dir * Math.abs(w) * 0.05, d = r + w * 1.4; pen.put(S.x + Math.cos(a) * d, S.y + Math.sin(a) * d / AS, fx.strokeOf(-Math.sin(a), Math.cos(a) / AS), mix([140, 120, 70], [255, 240, 200], k)); } } } });
  FX.threads = (z, legs, T, live, whole) => fx.add(z, { life: T, until: () => !live(), draw(pen, t, k) { const n = beat(t, 14); for (const l of legs) { if (!whole(l)) continue; const [a, b] = l, L = Math.max(1, len(b.x - a.x, b.y - a.y)), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L; for (let s = 0; s < L; s++) { const run = (((s - t * 70) % 14) + 14) % 14, w = Math.sin(s * 0.55 + t * 9) * (1.4 - k); for (const side of [-1, 1]) if (hash(s, n, side + 3) < 0.4 + 0.6 * k || run < 3) pen.put(a.x + ux * s - uy * AS * w * side, a.y + uy * s + ux * w * side / AS, run < 3 ? '*' : k > 0.7 ? '≈' : '~', mix([80, 120, 220], [235, 245, 255], Math.max(k, run < 3 ? 0.9 : 0))); } for (let q = 0; q < 12; q++) { const an = q / 12 * TAU + t * 6, r = 7 - 2 * k; pen.put(b.x + Math.cos(an) * r, b.y + Math.sin(an) * r / AS, '+*'[q & 1], mix([80, 120, 220], [235, 245, 255], k)); } } } });
  FX.arc = (z, a, b) => { const L = len(b.x - a.x, b.y - a.y), pts = []; for (let s = 0; s <= L; s += 2) pts.push([a.x + (b.x - a.x) * s / L, a.y + (b.y - a.y) * s / L]); for (let i = 0; i < 3; i++) fx.jag(z, pts, { t: 0.4 + i * 0.15, jit: 1.2 + i * 1.3, wide: 3 - i, fork: 0.3 }); for (const [x, y] of pts.filter((_, i) => i % 5 === 2)) fx.bits(z, x, y, { n: 4, glyphs: '*+\'', colors: ['#ffffff', '#a8d0ff'], speed: 26, life: 0.35, up: 3 }); fx.bits(z, b.x, b.y, { n: 24, glyphs: '*+\'', colors: ['#ffffff', '#a8d0ff'], speed: 40, life: 0.5, up: 6 }); fx.wave(z, b.x, b.y, { r: 12, t: 0.3, glyphs: '+·', color: '#a8d0ff' }); FX.jolt(z, b.x, b.y, 7, 0.3); };
  // a column with the lightning still in it
  FX.charged = (z, c, T, up) => fx.add(z, { life: T, layer: 'air', until: () => !up(c), draw(pen, t) { const n = beat(t, 16), m = cmid(c); for (let q = 0; q < 14; q++) if (hash(q, n, 1) < 0.7) pen.put(m.x + (hash(q, n, 2) - 0.5) * (CLW + 3), m.y - 2 + (hash(q, n, 3) - 0.5) * 8, '*+\'⌁'[q % 3], q & 1 ? [235, 245, 255] : [120, 170, 255]); pen.glow(m.x, m.y, [120, 170, 255], 0.5); } });
  // the hole a thrown column makes: slabs thrown up in a ring round it, cracks running out, and dust while it settles
  FX.crater = (z, c) => {
    fx.wave(z, c.x, c.y, { r: 22, t: 0.45, glyphs: '▓▒░', color: '#c8b8a0', thick: 3 }); fx.bits(z, c.x, c.y, { n: 60, glyphs: '▪▴°.,\'', colors: STONE, speed: 46, life: 0.9, up: 11, w: 12, h: 4 });
    const cells = disc(c.x, c.y, c.rx, c.ry); fx.add(z, { life: CR.life, until: () => !(z.craters || []).includes(c), draw(pen, t, k) { const f = k > 0.85 ? (1 - k) / 0.15 : 1; for (const q of cells) { if (NG.waterAt(z, q.x, q.y) || z.tileSolid(q.x, q.y)) continue; const d = Math.hypot((q.x - c.x) / c.rx, (q.y - c.y) / c.ry), h = hash(q.x, q.y, 7); if (d > 0.94 && h > 0.5) continue; if (h > f) continue; const an = Math.atan2((q.y - c.y) * AS, q.x - c.x), rim = d > 0.42 && d < 0.62, crack = Math.abs(Math.sin(an * 3.5 + Math.sin(d * 7) * 0.5)) < 0.16;
      if (d <= 0.42) pen.put(q.x, q.y, h < 0.3 ? '.' : h < 0.45 ? ',' : ' ', [84, 74, 92], [20, 17, 27]); else if (rim) pen.put(q.x, q.y, '▟▙▛▜'[Math.floor(h * 4)], [176 - 40 * h, 166 - 40 * h, 190 - 40 * h], [46, 40, 56]); else if (crack) pen.put(q.x, q.y, fx.strokeOf(Math.cos(an), Math.sin(an) / AS), [30, 26, 38], [58, 52, 70]); else if (h < 0.55) pen.put(q.x, q.y, '▖▗▘▝▪'[Math.floor(h * 9) % 5], [150, 140, 164], [52, 46, 62]); } } });
  };
  // the ball kept up on its nose, twice, before it lets it go
  FX.juggle = (z, e, T) => { for (const k of [0.06, 0.5]) TWL.rfx.later(z, T * k, () => { if (!e.dead && e.st === 'juggle') { z.float(e.x + 5, e.y - 3, 'TOK', '#fff2c8', 0.5); FX.jolt(z, e.x, e.y, 2, 0.08); } }); fx.add(z, { life: T, layer: 'air', until: () => e.dead || e.st !== 'juggle', draw(pen, t, k) { const u = (Math.max(0, k - 0.06) / 0.44) % 1, h = 4 * u * (1 - u) * 6, y = Math.max(2, e.y - 4 - h); BALL.hot.forEach((r, j) => Array.from(r).forEach((c, i) => pen.put(e.x - 2 + i, y - 1 + j, c, [255, 242, 200], [122, 86, 32]))); pen.glow(e.x, Math.round(y), [255, 230, 150], 0.6); } }); };
  FX.sent = (z, b) => { const a = b.a; fx.wave(z, b.x, b.y, { r: 14, t: 0.3, glyphs: '*+·', color: '#c8ffb8', thick: 2 }); fx.bits(z, b.x, b.y, { n: 34, glyphs: '*\'·', colors: ['#ffffff', '#c8ffb8', '#60e080'], speed: 60, life: 0.4, dir: a, spread: 0.5, up: 3 }); FX.jolt(z, b.x, b.y, 8, 0.25); };
  FX.koff = (z, p) => fx.bits(z, p.x, p.y - 1, { n: 10, glyphs: '~°·', colors: ['#e2d668', '#968c28'], speed: 14, life: 0.6, up: 4 });
  const SMOG = [[150, 140, 40], [196, 184, 62], [226, 214, 104]];
  FX.swell = (z, e) => fx.add(z, { life: 0.7, layer: 'air', until: () => e.dead || e.st !== 'belch', draw(pen, t, k) { for (let i = 0; i < 22; i++) { const a = hash(i, 1, 1) * TAU + t * 3, r = 4 + 9 * k * hash(i, 2, 2); pen.put(e.x + Math.cos(a) * r, e.y + 1 + Math.sin(a) * r / AS, '~·°'[i % 3], SMOG[i % 3]); } } });
  FX.gas = (z, c, inside) => fx.add(z, { life: 60, clearOf: true, until: () => !(z.gas || []).includes(c), draw(pen, t) {   // thick in the middle, thin at an edge that keeps moving out; only what is on the screen
    const n = beat(t, 5), r = gasR(c, z), left = GAS.life - (z.t - c.t0), thin = c.lit ? 1 : clamp(left / 2.5, 0.2, 1), p = z.player, X0 = Math.max(Math.round(c.x - r) - 1, p.x - 60), X1 = Math.min(Math.round(c.x + r) + 1, p.x + 60), Y0 = Math.max(Math.round(c.y - r * GAS.flat) - 1, p.y - 16), Y1 = Math.min(Math.round(c.y + r * GAS.flat) + 1, p.y + 16);
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const w = Math.sin(x * 0.5 + t * 1.5 + y) * 1.2; if (!inside(c, z, x + w, y)) continue; const d = Math.hypot((x - c.x) / r, (y - c.y) / (r * GAS.flat)), h = hash(x + n, y, 3), swirl = Math.sin(Math.atan2((y - c.y) * AS, x - c.x) * 3 + d * 6 - t * 1.6) > 0.3, m = (d > 0.86 ? 0.75 : swirl ? 0.55 : 0.32) * thin; pen.put(x, y, h < m ? '~≈·~˙'[(x + y + n) % 5] : null, h < m ? SMOG[d > 0.86 ? 2 : Math.floor(h * 6) % 3] : null, d > 0.86 ? [70, 66, 20] : swirl ? [56, 53, 17] : [42, 40, 14]); } } });
  // under a mark the cloud itself isn't drawn (clearOf), but it still chokes you there: a few wisps go over everything
  FX.wisps = (z, c, inside) => fx.add(z, { life: 60, layer: 'air', until: () => !(z.gas || []).includes(c), draw(pen, t) { const n = beat(t, 5), r = gasR(c, z), p = z.player; for (let y = Math.max(p.y - 16, Math.ceil(c.y - r * GAS.flat)); y <= Math.min(p.y + 16, c.y + r * GAS.flat); y++) for (let x = Math.max(p.x - 60, Math.ceil(c.x - r)); x <= Math.min(p.x + 60, c.x + r); x++) { const h = hash(x + n, y, 9); if (h < 0.1 && inside(c, z, x, y)) pen.put(x, y, h < 0.05 ? '~' : '°', SMOG[2]); } } });
  FX.fuse = (z, cells, T) => fx.add(z, { life: T, draw(pen, t, k) { const n = beat(t, 16); for (const c of cells) if (hash(c.x, c.y, n) < 0.04 + 0.3 * k * k) pen.put(c.x, c.y, '*^"'[n % 3], [255, 200, 90]); } });
  FX.blast = (z, cells, c) => { fx.wave(z, c.x, c.y, { r: 24, t: 0.45, glyphs: '▓▒░', color: '#ffc050', thick: 4 }); fx.add(z, { life: 0.8, layer: 'air', clearOf: true, draw(pen, t, k) { for (const q of cells) { const h = 1.25 - k * 1.3 - 0.3 * hash(q.x, q.y, 2); if (h > 0.12) fx.fire(pen, q.x, q.y, t, h); else if (hash(q.x, q.y, beat(t, 8)) < 0.3 * (1 - k)) pen.put(q.x, q.y, '░', [120, 112, 100]); } } }); fx.bits(z, c.x, c.y, { n: 50, glyphs: '*·\'°', colors: ['#ffe08a', '#ff9a3a', '#c84a1a'], speed: 44, life: 0.9, up: 10, w: 20, h: 6 }); FX.jolt(z, c.x, c.y, 10, 0.5); z.float(c.x, c.y - 2, 'WHUMP', '#ffb040', 1); };
  FX.ball = (z, b) => fx.add(z, { life: 60, layer: 'air', until: () => b.dead, draw(pen, t) {
    const n = beat(t, 14); for (let i = 0; i < 12; i++) { const s = 3 + i * 1.2, h = 1 - i / 13, X = b.fx - Math.cos(b.a) * s + (hash(i, n, 1) - 0.5) * 2, Y = b.fy - Math.sin(b.a) * s / AS + (hash(i, n, 2) - 0.5); if (b.back) for (const j of [-0.6, 0, 0.6]) pen.put(X, Y + j, '*≈·'[i % 3], fade([190, 255, 180], h)); else if (!(b.wait > 0)) fx.fire(pen, X, Y, t, h); }
    if (b.wait > 0 && !b.back) {   // waiting to be hit: it flashes, and a ring closes on it as its time runs out
      const k = clamp(b.wait / b.hop, 0, 1), r = 11 - 7 * k; for (let q = 0; q < 26; q++) { const a = q / 26 * TAU + t * 5; pen.put(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r / AS, '*+'[q & 1], k > 0.75 ? [255, 120, 80] : [255, 255, 255]); } const on = Math.sin(t * 22) > 0; BALL.hot.forEach((s, j) => Array.from(s).forEach((c, i) => pen.put(b.x - 2 + i, b.y - 1 + j, c, on ? [90, 40, 10] : [255, 255, 255], on ? [255, 244, 210] : [200, 120, 40])));
    } pen.glow(b.x, b.y, b.back ? [150, 255, 160] : [255, 230, 150], 0.7); } });
  NG.more = { light, crater, legCells, FK, gasR, setDown, columns, standing, sweepAt, GAS, HOT, SW, inGas, send };
})();
