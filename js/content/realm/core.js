// WHAT ALL THE PLACES SHARE, for your hands: steps, a marked blow, being carried, ground that wears you down, the candle,
// a beetle let go, what is in your hand, something tall falling, a shot turned. `const RL = G.realm;`
// The table of calls is docs/wiki/71-realm-build.md section 4 "Your hands"; the design is 60-realm-spec.md ("Hands", "The
// undying candle", "A beetle let go"). rails.js puts its own calls on the same object. Each part below starts with how to use it.
// Logs: '[realm] ...'. Test: node tools/realm/run.js core. Nothing in here is a place: no zone, no creature.
(function () {
  const W = G.world, T = window.REALM_ANCHORS, fx = W.fx, AS = W.CELL_ASPECT, rgb = W.rgb, RL = G.realm = G.realm || {};
  RL.T = T;
  const BEETLE = 'gloambeetle', near2 = (a, b) => W.screenDist(a.x - b.x, a.y - b.y);
  const spot = (c) => (Array.isArray(c) ? { x: c[0], y: c[1] } : { x: c.x, y: c.y });
  // a whole width in columns, as the design gives rounds, to the engine's radius (screen distance)
  const radiusOf = RL.radiusOf = (cols) => cols / 2 / Math.sqrt(AS);
  // cells for blows: a box, and a round given by its whole width in columns
  RL.rect = (x, y, w, h) => { const out = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push({ x: x + i, y: y + j }); return out; };
  RL.disc = (x, y, cols) => { const R = cols / 2, out = []; for (let j = -Math.ceil(R / AS); j <= R / AS; j++) for (let i = -Math.ceil(R); i <= R; i++) if (Math.hypot(i, j * AS) <= R) out.push({ x: x + i, y: y + j }); return out; };
  const free = (z, x, y) => z.inside(x, y) && !z.tileSolid(x, y) && !z.entityAt(x, y, (e) => e.solid);
  const isExit = (z, x, y) => !!z.entityAt(x, y, (e) => e.kind === 'exit');
  // may you do something with your hands now
  const handsFree = (z) => !!z && !z.dying && !z.rlCarry && !W.status.has('down') && !W.status.has('held') && !W._eat;

  // ================================================================ steps
  // RL.step(key): how many OTHER branches' inner bosses are dead (0, 1, 2). RL.scale(key): { hp, atk } to multiply by.
  // Every ordinary creature that comes into a zone whose def has `realm: '<key>'`, at the start or later (z.spawn), gets its
  // hp and atk multiplied, and keeps the multiplier in e.mul (RL.blow and RL.hurt use it when the creature is their `by`).
  // Bosses (e.boss) are left alone: ask RL.scale yourself.
  const INNER = { dark: 'twUrghastDead', wet: 'twHydraDead', cold: 'twQueenDead' };
  RL.step = (key) => { const own = T.BRANCH[key]; return own ? Object.keys(INNER).filter((b) => b !== own && G.flag(INNER[b])).length : 0; };
  RL.scale = (key) => { const m = Math.pow(1 + T.STEP, RL.step(key)); return { hp: m, atk: m }; };
  const spawn = W.Zone.prototype.spawn;
  W.Zone.prototype.spawn = function (spec, fromDef) {
    const e = spawn.call(this, spec, fromDef), key = this.def.realm;
    if (e && key && e.kind === 'enemy' && !e.boss && e.mul == null) {
      const s = RL.scale(key); e.mul = s.atk; if (s.hp !== 1) { e.hp = Math.round(e.hp * s.hp); e.maxHp = e.hp; } if (s.atk !== 1) e.atk = Math.round((e.atk || 0) * s.atk);
    }
    return e;
  };
  // the burning rain stops when the last of the three goes. Listen with G.on('flag', (name) => ...) to show it
  const rain = () => { if (!G.flag('twRainStopped') && Object.values(INNER).every((f) => G.flag(f))) { console.log('[realm] the rain stops'); G.setFlag('twRainStopped'); } };
  G.on('flag', (name) => { if (Object.values(INNER).includes(name)) rain(); }); G.on('boot', rain); G.on('load', rain);

  // ================================================================ a blow on you
  // RL.hurt(z, { raw, name, by?, heavy?, knock?, down?, dark?, hazard?, burns?, falls?, from? }) -> 'hit' | 'warded' | 'none'
  // For something that hits you without a mark of its own (a shot's onHit, a run that reaches you). RL.blow uses it.
  //   raw: before armour. by: the creature; without it, the creature here whose name is in `name`. x by.mul (its step).
  //   knock: n, or { dx, dy, n } (scale-1 cells); n alone pushes away from `from` or `by`. hazard: true can't be warded or blocked.
  //   heavy: for MERCY (0.6 s, or till you're up) after it nothing else of RL's hurts you.
  let wards = 0; G.on('wardCaught', () => wards++);
  const whose = (z, name) => { const s = String(name).toLowerCase(); return z.entities.find((e) => e.kind === 'enemy' && !e.dead && e.name && s.includes(String(e.name).toLowerCase().replace(/^(a|an|the) /, ''))) || null; };
  // a boss's raw already has its step in it, so the measure is stepped as well; a rematch's growth isn't known here: say heavy
  const isHeavy = (z, o, by) => (o.heavy != null ? !!o.heavy : !!z.def.realm && !!T.PLACE[z.def.realm] && o.raw >= T.raw(z.def.realm, 'heavy') * (by && by.boss ? RL.scale(z.def.realm).atk : 1) * 0.97);
  RL.hurt = (z, o) => {
    if (!(o.raw >= 0) || !o.name) throw new Error('[realm] RL.hurt needs raw and name: ' + JSON.stringify({ raw: o.raw, name: o.name }));
    if (z !== W.zone || z.dying || (z.rlCarry && !z.rlCarry.o.hurts) || z.t < (z.rlMercy || 0)) return 'none';
    const p = z.player, by = o.by || whose(z, o.name), from = o.from ? spot(o.from) : by || p, heavy = isHeavy(z, o, by), hp = G.state.hp, w0 = wards;
    let knock = o.knock; if (typeof knock === 'number') { const dx = p.x - from.x, dy = (p.y - from.y) * AS, m = Math.max(Math.abs(dx), Math.abs(dy)) || 1; knock = { dx: Math.abs(dx) > m * 0.4 ? Math.sign(dx) : 0, dy: Math.abs(dy) > m * 0.4 ? Math.sign(dy) : 0, n: knock }; if (!knock.dx && !knock.dy) knock.dy = 1; }
    const raw = o.raw * (by && by.mul && (!by.boss || by.far) ? by.mul : 1) * G.rand(0.93, 1.07);   // mul: a creature's own step, in a random area with the pan and the modifiers in it (FAR.harden); once, here, for blows and hits alike
    W.hostileHit({ damage: raw, name: o.name, by, knock, down: o.down, dark: o.dark, hazard: !!o.hazard, burns: o.burns, falls: o.falls }, z);
    const got = W.zone !== z || z.dying || G.state.hp < hp, how = got ? 'hit' : wards > w0 ? 'warded' : 'none';
    if (heavy && how !== 'none' && W.zone === z) { const d = got && W.status.has('down') ? W.status.get('down').left + 0.3 : 0; z.rlMercy = z.t + Math.max(T.MERCY, d); }
    return how;
  };

  // RL.blow(z, { cells, tell, raw, name, by?, heavy?, knock?, down?, dark?, hazard?, color?, style?, glyphs?, group?, keep?, until?, onLand?, miss? })
  // One marked blow. Marks the ground, waits `tell` seconds, hits whoever stands there once.
  //   cells: [{x, y}] or [[x, y]] (RL.rect, RL.disc make them). Cells in walls are left out.
  //   heavy: guessed from raw (T.raw(key, 'heavy') or more, times the step for a boss; in a rematch that has grown, say it). A heavy one is marked at least MARK, and lands at least MERCY
  //     from every other heavy one near you: the later one waits, and its mark stays. Ones with the same `group` land
  //     together and count as one blow (a rank that strikes at once): they hit you once between them.
  //   by dies: the mark goes with it, unless keep: true (something already in the air). until(): true calls it off.
  //   onLand(z, how, cells): always, how is 'hit' | 'warded' | 'none' | 'miss'. miss(z, cells): nobody was there.
  //   style: 'shadow' (default, whole from the first moment), 'lane', 'ground' (+ glyphs), 'squares'. The pictures are yours.
  // Returns { left(), cells, move(cells), cancel() }.
  const SHADE = { heavy: '#8a2a22', light: '#7a4a2c' };
  const cellsOf = (z, cells) => cells.map(spot).filter((c) => z.inside(c.x, c.y) && !(z.tileSolid(c.x, c.y) && z.opaqueAt(c.x, c.y)));
  const closeBy = (z, cells) => cells.some((c) => near2(c, z.player) < 52);
  RL.blow = (z, o) => {
    if (!Array.isArray(o.cells) || !(o.raw >= 0) || !o.name) throw new Error('[realm] RL.blow needs cells, raw and name: ' + JSON.stringify({ cells: o.cells && o.cells.length, raw: o.raw, name: o.name }));
    if (z !== W.zone || z.dying) return { o, done: true, cells: [], left: () => 0, move() {}, cancel() {} };   // you're dead or gone: it never lands
    const by = o.by || (o.hazard ? null : whose(z, o.name));
    const heavy = isHeavy(z, o, by), L = z.rlBlows = z.rlBlows || [], B = { o, heavy, by, done: false, waited: 0 };
    B.cells = cellsOf(z, o.cells);
    let at = Math.max(o.tell == null ? (heavy ? T.MARK : 0.6) : o.tell, heavy ? T.MARK : 0.05);
    if (heavy && closeBy(z, B.cells)) {
      at = Math.max(at, (z.rlMercy || 0) - z.t);
      // it joins its group if that still leaves it a whole mark; too late for that, it is a blow of its own
      const mate = o.group && L.find((b) => !b.done && b.o.group === o.group && b.left() >= T.MARK - 1e-6 && Math.abs(b.left() - at) < T.MERCY), others = L.filter((b) => b.heavy && !b.done && closeBy(z, b.cells)).map((b) => b.left()).sort((a, b) => a - b);
      if (mate) at = mate.left(); else for (const t of others) if (Math.abs(at - t) < T.MERCY - 1e-6) at = t + T.MERCY;
    }
    B.left = () => (B.done ? 0 : Math.max(0, B.tg.delay - B.tg.t));
    B.move = (cells) => { B.cells = cellsOf(z, cells); B.tg.cells = B.cells; };
    B.cancel = () => { if (B.done) return; B.done = true; const i = z.telegraphs.indexOf(B.tg); if (i >= 0) z.telegraphs.splice(i, 1); };
    B.tg = z.telegraph(B.cells, at, () => land(z, B), o.color || (heavy ? SHADE.heavy : SHADE.light), { style: o.style || 'shadow', full: true, glyphs: o.glyphs, tag: o.tag });
    L.push(B); return B;
  };
  const struck = (z, o) => !!o.group && !!z.rlHitBy && z.rlHitBy.group === o.group && z.t - z.rlHitBy.t < 0.15;   // its group has just had you
  function land(z, B) {
    if (B.done || z !== W.zone) return;
    const o = B.o, p = z.player, air = z.rlCarry && !z.rlCarry.o.hurts, on = !air && B.cells.some((c) => c.x === p.x && c.y === p.y);
    // still inside the moment after a big one, or on your back: it waits, with its mark, and you see it waiting
    const wait = B.heavy && on ? Math.max((z.rlMercy || 0) - z.t, W.status.has('down') ? W.status.get('down').left + 0.3 : 0) : 0;
    if (wait > 0.01 && B.waited < 2 && !struck(z, o)) { B.waited += wait; B.tg.delay = B.tg.t + wait; z.telegraphs.push(B.tg); return; }
    B.done = true; let how = 'miss';
    if (on) { how = struck(z, o) ? 'none' : RL.hurt(z, Object.assign({}, o, { by: B.by, heavy: B.heavy, from: o.from || middle(B.cells) })); if (o.group && how !== 'none') z.rlHitBy = { group: o.group, t: z.t }; }
    if (W.zone !== z) return;
    for (const d of W.decoys(z)) if (B.cells.some((c) => c.x === d.x && c.y === d.y)) W.hurtDecoy(d, W.afterDef(o.raw, 0), B.by, z);
    if (o.onLand) o.onLand(z, how, B.cells);
    if (!on && o.miss) o.miss(z, B.cells);
  }
  const middle = (cells) => { const s = cells.reduce((a, c) => ({ x: a.x + c.x, y: a.y + c.y }), { x: 0, y: 0 }), n = cells.length || 1; return { x: s.x / n, y: s.y / n }; };
  function blowsFrame(z) {
    if (!z.rlBlows || !z.rlBlows.length) return;
    for (const B of z.rlBlows) if (!B.done && ((B.by && B.by.dead && !B.o.keep) || (B.o.until && B.o.until()))) B.cancel();
    z.rlBlows = z.rlBlows.filter((B) => !B.done);
  }

  // ================================================================ being carried
  // RL.carry(z, { path: [[x, y], ...], secs, height?, over?, hurts?, by?, onStep?(x, y), onEnd?(z, short), onBlow?(z, dir), view?(pen, x, y, k, z), ease?, thud? })
  // A script has your cell: throws, lifts, being borne off. You go along the path at an even pace (ease: k -> k changes that).
  //   path: from you (your own cell may be left out) to where you come down. Corners are gone round, so give an arc its points.
  //   height: rows you are drawn above the ground at the top of an arc, or k -> rows. A shadow stays on the ground under you.
  //   over: false stops at the first wall (dragged along a floor); otherwise you pass over everything.
  //   thud: false draws no dust or jolt where you come down: you draw your own (snow, water, a hand that still has you).
  //   hurts: true lets things hurt you on the way. view draws what is carrying you, over the map; k runs 0 to 1.
  //   onBlow: `by` has hold of you and you can hit it. A fresh press of a direction (not a key you were holding already) is a
  //     real blow at `by`, whichever way it is, and then onBlow(z, [dx, dy]) runs: RL.endCarry(z) in it makes them drop you.
  //     `by` dying or being dazed drops you as well. onEnd's `short` is true when you were dropped: don't go on to the throw.
  // You come down on the free cell nearest the end that you can walk away from, and what is on it happens (its onStep). A
  // save made on the way is a save on that cell. onEnd isn't called if you die or leave the zone on the way.
  // RL.carried(z) -> the running one or null. RL.endCarry(z) drops you where you are: you fall from the height you had. RL.drawnAt(z) -> { x, y } the cell your
  // letter is drawn in now, up in the air or not: for anything drawn on you (js/content/realm-gear.js).
  function roomy(z, x, y) {   // is there somewhere to go from here: 40 cells of open floor joined to it
    const seen = new Set([y * z.w + x]), q = [[x, y]];
    for (const [a, b] of q) { if (q.length >= 40) return true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = a + dx, Y = b + dy, k = Y * z.w + X; if (!seen.has(k) && z.inside(X, Y) && !z.tileSolid(X, Y)) { seen.add(k); q.push([X, Y]); } } }
    return false;
  }
  RL.freeNear = (z, x, y, range = 40) => {
    x = Math.round(x); y = Math.round(y); const c = []; for (let j = -Math.ceil(range / AS); j <= range / AS; j++) for (let i = -range; i <= range; i++) c.push([x + i, y + j, W.screenDist(i, j)]);
    c.sort((a, b) => a[2] - b[2]); let any = null;
    for (const [X, Y] of c) if (free(z, X, Y) && !isExit(z, X, Y)) { if (roomy(z, X, Y)) return { x: X, y: Y }; any = any || { x: X, y: Y }; }
    return any;
  };
  // where a throw comes down: the cell asked for, or by it. If that is inside a wall, on the side you could have walked to
  // (z.dmap, the way-finding map from where you stood), so that no throw lets you through a gate
  function landing(z, x, y) {
    const near = RL.freeNear(z, x, y); if (!near || !z.tileSolid(G.clamp(x, 0, z.w - 1), G.clamp(y, 0, z.h - 1)) || z.dmap[near.y * z.w + near.x] >= 0) return near;
    const far = near2(near, { x, y }) + 14; let best = null, d = far;
    for (let j = Math.floor(y - far * 1.4); j <= y + far * 1.4; j++) for (let i = Math.floor(x - far * 1.4); i <= x + far * 1.4; i++) { const q = W.screenDist(i - x, j - y); if (q < d && z.inside(i, j) && z.dmap[j * z.w + i] >= 0 && free(z, i, j) && !isExit(z, i, j)) { d = q; best = { x: i, y: j }; } }
    return best || near;
  }
  RL.carried = (z) => (z || W.zone || {}).rlCarry || null;
  RL.carry = (z, o) => {
    if (!o.path || !o.path.length || !(o.secs > 0)) throw new Error('[realm] RL.carry needs a path and secs');
    if (z !== W.zone || z.dying) return false;
    const p = z.player; let pts = o.path.map(spot); if (pts[0].x !== p.x || pts[0].y !== p.y) pts.unshift({ x: p.x, y: p.y });
    if (o.over === false) { const out = [pts[0]]; walk: for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)); for (let s = 1; s <= n; s++) { const x = Math.round(a.x + (b.x - a.x) * s / n), y = Math.round(a.y + (b.y - a.y) * s / n); if (z.tileSolid(x, y)) break walk; out.push({ x, y }); } } pts = out; }
    const end = pts[pts.length - 1], to = landing(z, end.x, end.y) || { x: p.x, y: p.y };
    if (to.x !== end.x || to.y !== end.y) { pts[pts.length > 1 ? pts.length - 1 : 1] = to; }
    const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + W.screenDist(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    if (W.status.has('held')) W.endGrab('replaced'); W.status.clear('down');
    W.queued = null; W._glide = null; W._eat = null; W.slideStop(z);
    z.rlCarry = { o, pts, at, to, t: 0, k: 0, x: p.x, y: p.y, lift: 0, press0: Math.max(0, typeof W._press === 'number' ? W._press : 0, ...W.held.values()) }; G.state.pos = { x: to.x, y: to.y };
    console.log('[realm] carried', p.x + ',' + p.y, 'to', to.x + ',' + to.y, 'in', o.secs + ' s', z.id); return true;
  };
  RL.drawnAt = (z) => { const c = z.rlCarry; return c ? { x: Math.round(c.x), y: Math.round(c.y - c.lift) } : z.player; };
  // where along it you are at k: ground cell and height
  const alongAt = (c, k) => {
    const d = (c.o.ease ? c.o.ease(k) : k) * c.at[c.at.length - 1]; let i = 1; while (i < c.at.length - 1 && c.at[i] < d) i++;
    const a = c.pts[i - 1], b = c.pts[i] || a, u = c.at[i] > c.at[i - 1] ? Math.min(1, (d - c.at[i - 1]) / (c.at[i] - c.at[i - 1])) : 1, h = c.o.height;
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, lift: typeof h === 'function' ? h(k) : (h || 0) * 4 * k * (1 - k) };
  };
  RL.endCarry = (z) => {
    const c = z && z.rlCarry; if (!c || c.short) return; const at = landing(z, Math.round(c.x), Math.round(c.y)) || c.to, h = c.lift, secs = Math.max(0.06, Math.sqrt(Math.max(0, h)) * 0.085), from = { x: c.x, y: c.y };
    G.state.pos = { x: at.x, y: at.y }; console.log('[realm] dropped short at', at.x + ',' + at.y, z.id);
    Object.assign(c, { short: true, to: at, t: 0, k: 0, pts: [from, at], at: [0, W.screenDist(at.x - from.x, at.y - from.y)], o: Object.assign({}, c.o, { secs, ease: null, view: null, onBlow: null, height: (k) => h * (1 - k * k) }) });
  };
  // a press while something holds you. W._press is which key press this is; one held since before you were taken is not a blow
  function strikeHolder(dx, dy) {
    const z = W.zone, c = z.rlCarry, f = c.o.onBlow, press = W._press; if (!f || W.cd.attack > 0 || press == null || press === c.press || (typeof press === 'number' && press <= c.press0)) return 0;
    c.press = press; const p = z.player, by = c.o.by; p.dx = dx; p.dy = dy; W.cd.attack = W.attackTime(); W.cd.move = W.cd.attack * 0.6;
    if (by && !by.dead) { const m = RL.drawnAt(z); W.attack(by, { x: by.x, y: by.y }, { reach: true }); fx.bits(z, m.x + dx * 2, m.y + dy, { n: 6, glyphs: '\'*·', colors: ['#fff0c0', '#ffd070'], speed: 20, life: 0.22 }); }
    if (W.zone === z && z.rlCarry === c && !c.short) f(z, [dx, dy]); return W.cd.attack;
  }
  function setDown(z, c) {
    const p = z.player; let to = c.to; if (!free(z, to.x, to.y)) to = RL.freeNear(z, to.x, to.y) || to;
    z.rlCarry = null; const from = { x: c.x, y: c.y }; p.x = to.x; p.y = to.y; G.state.pos = { x: to.x, y: to.y }; W._stillT = 0; W.cd.move = Math.max(W.cd.move, 0.08);
    if (near2(from, to) > 0.8) { p.x = Math.round(from.x); p.y = Math.round(from.y); W._glide = null; W.glideTo(z, to.x, to.y, 0.12); p.x = to.x; p.y = to.y; }
    thud(z, c, to); if (c.o.onEnd) c.o.onEnd(z, !!c.short); if (c.eat && W.zone === z && !z.dying) W.healBest();   // thrown again at once, it goes on waiting
    if (W.zone !== z || z.dying || z.rlCarry || p.x !== to.x || p.y !== to.y) return;
    const t = z.tileAt(p.x, p.y); if (t.onStep) t.onStep(z, p.x, p.y);
    for (const e of z.entitiesAt(p.x, p.y)) { if (W.zone !== z) return; const f = !e.solid && (e.onStep || W.kinds[e.kind].onStep); if (f) f(e, z); }
    if (W.zone === z) G.emit('step', z, p.x, p.y);
  }
  // you come down with a weight that goes by how high you were: dust out to both sides, a ring on the ground, a jolt
  function thud(z, c, at) {
    const w = Math.min(1, (c.top || 0) / 9); if (w < 0.2 || c.o.thud === false) return;
    fx.bits(z, at.x, at.y, { n: Math.round(10 + 22 * w), glyphs: '.,°\'', colors: ['#b8a888', '#8a8070', '#6a6258'], speed: 16 + 26 * w, life: 0.35 + 0.35 * w, up: 1 + 3 * w, w: 3 });
    fx.wave(z, at.x, at.y, { from: 1, r: 4 + 9 * w, t: 0.2 + 0.14 * w, glyphs: w > 0.6 ? '░·' : '·', color: '#a89878', thick: 1 + w }); fx.shake(z, 2 + 6 * w, 0.14 + 0.16 * w);
  }
  function carryFrame(z, dt) {
    const c = z.rlCarry; if (!c) return; const p = z.player, by = c.o.by; if (c.o.onBlow && by && (by.dead || by.stun > 0)) RL.endCarry(z); c.t += dt; c.k = Math.min(1, c.t / c.o.secs); Object.assign(c, alongAt(c, c.k)); c.top = Math.max(c.top || 0, c.lift);
    const x = G.clamp(Math.round(c.x), 0, z.w - 1), y = G.clamp(Math.round(c.y), 0, z.h - 1);
    if (x !== p.x || y !== p.y) { p.x = x; p.y = y; z.losKey = ''; if (c.o.onStep) c.o.onStep(x, y); if (W.zone !== z || z.rlCarry !== c) return; }
    if (c.k >= 1) setDown(z, c);
  }
  // you can't act on the way, and nothing hits you
  const walk = W.move; W.move = (dx, dy) => (W.zone && W.zone.rlCarry ? strikeHolder(dx, dy) : walk(dx, dy));
  for (const k of ['flash', 'castSlot', 'useVerb', 'healBest', 'grab']) { const f = W[k]; W[k] = function () { const c = W.zone && W.zone.rlCarry; if (c && k === 'healBest') c.eat = true; return c ? 0 : f.apply(W, arguments); }; }   // eating is kept for when you land: pressed the moment something throws you, it used to do nothing, without a word
  const knock = W.knock, hurtPlayer = W.hurtPlayer, visualPos = W.visualPos, render = W.render;
  W.knock = (dx, dy, n) => (W.zone && W.zone.rlCarry ? { moved: 0, stop: null } : knock(dx, dy, n));
  W.hurtPlayer = (amount, src, opts) => { const c = W.zone && W.zone.rlCarry; return c && !c.o.hurts ? 0 : hurtPlayer(amount, src, opts); };
  W.visualPos = (z) => (z.rlCarry ? { x: z.rlCarry.x, y: z.rlCarry.y } : visualPos(z));
  // your letter is drawn `lift` rows up; the map goes on following the ground under you
  W.render = (force) => {
    const me = W.view && W.view.me, z = W.zone, up = z && z.rlCarry ? z.rlCarry.lift : 0; if (me && me._up) { me.style.transform = me.style.transform.replace(me._up, ''); me._up = ''; }
    render(force); if (me && up > 0.02 && W.cellPx) { me.style.transform += ' translate(0px, ' + (-up * W.cellPx.h).toFixed(1) + 'px)'; me._up = me.style.transform.slice(me.style.transform.lastIndexOf(' translate(')); }
  };

  // ================================================================ ground that wears you down
  // RL.wear(z, dt, on, { name, first = 0.06, more = 0.03, safe = 1 }) every frame, from the zone's onFrame. While `on` it takes
  // a share of your WHOLE health each second: first, first + more, first + 2 more... (about seven seconds, whatever you eat).
  // Only `safe` seconds in a row off it start it over. It can't be warded. Returns { s: seconds taken so far, k: 0..1 how bad
  // it is, on } for your picture of it: show it getting worse.
  RL.wear = (z, dt, on, o) => {
    if (!o || !o.name) throw new Error('[realm] RL.wear needs a name: what the log says hurt you');
    const all = z.rlWear = z.rlWear || {}, w = all[o.name] = all[o.name] || { n: 0, acc: 0, off: 0, on: false }, first = o.first == null ? T.WEAR.first : o.first, more = o.more == null ? T.WEAR.more : o.more;
    w.on = !!on && !z.rlCarry && !z.dying;
    if (w.on) { w.off = 0; w.acc += dt; while (w.acc >= 1 && W.zone === z && !z.dying) { w.acc -= 1; const share = first + more * w.n++; W.hurtPlayer(Math.ceil(G.stats().maxHp * share), o.name); } }
    else if (w.n || w.acc) { w.off += dt; if (w.off >= (o.safe == null ? 1 : o.safe)) { w.n = 0; w.acc = 0; } }
    return { s: w.n + w.acc, k: Math.min(1, (w.n + w.acc) / 7), on: w.on };
  };

  // ================================================================ the undying candle
  // Zone def: candle: { kind: 'light' | 'smoke' | 'warmth', hand: 18, down: 84, after: 3, width?(w, c, z) -> w, can?(z) -> line,
  //   onDown?(c, z), onTick?(c, dt, z), onUp?(c, z) }. hand, down: whole widths in columns; after: seconds standing till it is full.
  //   width: change how wide its round is now (a gust, thick dark). can: a line of text refuses `c` here.
  //   onTick runs in your hand too (c.held). Without `candle` it is an ordinary lantern you can stand on the ground.
  // c = { x, y, held, t: seconds it has stood there, w: its round's whole width now, e: the entity, by: who has it or null }
  // RL.candle.have()  .where(z) -> c  .lit(z, x, y): inside its round  .down(z, x, y, by?)  .up(z)
  // RL.candle.ride(z, e, { carried, dx, dy }): it goes where entity e goes. carried: true is a thief: it stays as small as in
  //   a hand, `c` can't take it, and when e dies or is dazed it falls and stands there. Without it (a raft) it stands and grows.
  // It is never lost: a new zone, or waking up, has it in your hand.
  const GOLD = '#ffd68a', C = RL.candle = {}, HAND = { light: 18, smoke: 12, warmth: 14 }, DOWN = { light: 84, smoke: 30, warmth: 14 }, REACH = 1.25;
  const hasC = C.have = () => G.has('undyingcandle'), cdef = (z) => z.def.candle || null;
  RL.takesC = (z) => !!z && hasC() && !!(z.def.realm || z.def.candle);   // works-bag.js asks: then `c` is the candle's, not a works candle's
  const cat = (z) => { let c = z.rlC; if (!c) c = z.rlC = { x: z.player.x, y: z.player.y, held: true, t: 0, w: 0, e: null, by: null, ride: null }; if (c.held) { c.x = z.player.x; c.y = z.player.y; } return c; };
  C.where = (z) => (hasC() ? cat(z || W.zone) : null);
  function widthNow(z, c) {
    const d = cdef(z); if (!d) return c.held ? 0 : 40; const h = d.hand == null ? HAND[d.kind] : d.hand, full = d.down == null ? DOWN[d.kind] : d.down, a = d.after == null ? 3 : d.after;
    const k = c.held || (c.ride && c.ride.carried) ? 0 : a > 0 ? Math.min(1, c.t / a) : 1, w = h + (full - h) * k * k * (3 - 2 * k); return d.width ? Math.max(0, d.width(w, c, z)) : w;
  }
  C.lit = (z, x, y) => { if (!hasC()) return false; const c = cat(z), d = cdef(z), w = widthNow(z, c); return W.screenDist(x - c.x, y - c.y) <= radiusOf(w) && (!!d && d.kind === 'smoke' || W.lineClear(z, c.x, c.y, x, y)); };
  C.down = (z, x, y, by) => {
    if (!hasC()) return null; const c = cat(z), d = cdef(z); if (c.e) z.remove(c.e);
    const at = free(z, x, y) || (z.player.x === x && z.player.y === y) ? { x, y } : RL.freeNear(z, x, y, 12) || { x: z.player.x, y: z.player.y };
    Object.assign(c, { x: at.x, y: at.y, held: false, t: 0, by: by || null, ride: null, full: false }); c.w = widthNow(z, c);
    c.e = z.spawn({ kind: 'rlcandle', id: 'rl-candle', x: at.x, y: at.y }); bright(z, c); W._mapDirty = true;
    fx.bits(z, at.x, at.y - 2, { n: 6, glyphs: '·\'', colors: ['#ffe9b0', '#ffb84a'], speed: 13, life: 0.3, up: 7, dir: -Math.PI / 2, spread: 1.1 });
    console.log('[realm] candle down', at.x + ',' + at.y, z.id, by ? 'by ' + (by.enemy || by.id || by) : ''); if (d && d.onDown) d.onDown(c, z); return c;
  };
  C.up = (z) => {
    if (!hasC()) return null; const c = cat(z), d = cdef(z), was = !c.held, from = { x: c.x, y: c.y }; if (c.e) z.remove(c.e);
    Object.assign(c, { held: true, t: 0, e: null, by: null, ride: null, full: false }); cat(z); c.w = widthNow(z, c); W._mapDirty = true;
    if (was) { fx.bits(z, from.x, from.y, { n: 5, glyphs: '·,', colors: ['#ffe9b0'], speed: 8, life: 0.25 }); console.log('[realm] candle up', z.id); if (d && d.onUp) d.onUp(c, z); } return c;
  };
  C.ride = (z, e, o) => { o = o || {}; const c = cat(z); if (c.held || !c.e) C.down(z, e.x, e.y, e); c.by = e; c.ride = { e, carried: !!o.carried, dx: o.dx || 0, dy: o.dy || 0 }; if (o.carried) c.t = 0; return c; };
  G.registerEntityKind('rlcandle', { layer: 2, verb: () => null, defaults: { glyph: 'î', color: '#fff0c8', solid: false, candle: true, name: 'the undying candle', desc: 'Your black candle, standing by itself. The flame doesn\'t flicker at all.' },
    init(e) { e.light = { radius: 9, color: GOLD, intensity: 1.9, flicker: 0.05, scaled: false }; } });
  // its light: the round itself where it is there to see by, a good lantern's where it gives smoke or warmth
  function bright(z, c) { if (!c.e || !c.e.light) return; const d = cdef(z), r = d && d.kind === 'light' ? radiusOf(c.w) : 15; c.e.light.radius = Math.max(0.5, Math.round(r * 2) / 2); }
  const CAP = { radius: 6.5, color: GOLD, intensity: 1.7, flicker: 0.08, name: 'the undying candle' };
  W.capLight = (z) => { if (!hasC()) return null; const c = cat(z); if (!c.held) return null; const d = cdef(z); CAP.radius = Math.max(0.5, Math.round(radiusOf(d ? widthNow(z, c) : HAND.light) * 2) / 2); return CAP; };
  function candleFrame(z, dt) {
    if (!hasC()) return; const c = cat(z), d = cdef(z);
    if (!c.held) {
      const r = c.ride;
      // the room was torn down round it: it stands on the nearest floor there is, and it is there to see
      if (!r && z.tileSolid(c.x, c.y)) { const at = RL.freeNear(z, c.x, c.y, 60); console.log('[realm] candle: its floor has gone, now', at ? at.x + ',' + at.y : 'in your hand'); if (!at) { C.up(z); return; } c.x = at.x; c.y = at.y; if (c.e) { c.e.x = at.x; c.e.y = at.y; } }
      if (!c.e || c.e.dead) c.e = z.spawn({ kind: 'rlcandle', id: 'rl-candle', x: c.x, y: c.y });
      if (r && (r.e.dead || (r.carried && r.e.stun > 0))) { console.log('[realm] candle dropped by', r.e.enemy || r.e.id); C.down(z, r.e.x, r.e.y); }
      else if (r) { c.x = c.e.x = r.e.x + r.dx; c.y = c.e.y = r.e.y + r.dy; if (!r.carried) c.t += dt; } else c.t += dt;
      c.w = widthNow(z, c); bright(z, c);
      if (d && !c.full && !(c.ride && c.ride.carried) && c.t >= (d.after == null ? 3 : d.after)) { c.full = true; if (d.kind === 'light') fx.wave(z, c.x, c.y, { from: 3, r: 26, t: 0.55, glyphs: '·\'', color: '#ffdc98', thick: 1.4 }); }
    } else c.w = widthNow(z, c);
    if (d && d.onTick) d.onTick(c, dt, z);
  }
  // `c`: down in front of you, or up again if it's in reach
  const inReach = (z, c) => near2(c, z.player) <= W.S(REACH);
  function keyC() {
    const z = W.zone; if (!RL.takesC(z) || !handsFree(z)) return 0; const c = cat(z), p = z.player, d = cdef(z), no = d && d.can && d.can(z);
    if (no) { W.logOnce('rl:candle:' + z.id, no, 'muted'); return 0; }
    if (!c.held) {
      if (c.ride && c.ride.carried) { W.logOnce('rl:candle:thief', 'The thief isn\'t going to hand the candle back.', 'muted'); return 0; }
      if (!inReach(z, c)) { const n = Math.ceil((near2(c, z.player) - W.S(REACH)) / W.S(1)); W.logOnce('rl:candle:far', n <= 6 ? 'You can\'t reach the candle from here. ' + (n < 2 ? 'You need to be one step nearer.' : n + ' steps nearer would do it.') : 'You\'ve left the candle behind, so you\'ll have to go back for it.', 'muted'); return 0; }
      C.up(z); return 0.1;
    }
    const [a, b] = W.facing(), at = [[a * 2, b], [a, b], [a, 0], [0, b]].map(([i, j]) => ({ x: p.x + i, y: p.y + j })).find((q) => (q.x !== p.x || q.y !== p.y) && free(z, q.x, q.y) && !isExit(z, q.x, q.y) && W.lineClear(z, p.x, p.y, q.x, q.y)) || { x: p.x, y: p.y };
    C.down(z, at.x, at.y); return 0.1;
  }

  // ================================================================ a beetle let go
  // `b` lets one of your gloaming beetles go, the way you face, in any zone with `realm` or `beetleOut` on its def. It runs
  // that way until something stops it or it has gone 60 columns, and then sits (b.sat). Zone def: beetleOut(b, z, dt) runs it
  // instead, every frame: return true if you moved it or want it kept as it is (RL.beetle.go(b, dx, dy) turns it,
  // RL.beetle.sit(b) stops it, RL.beetle.step(b, z, dx, dy) moves it a cell if it can). beetleMax: 12.
  // beetleKeep: true: ones still out when you leave are sitting there next time (otherwise they are gone).
  // Entity kind twbeetleout: dir [dx, dy], t (seconds out), sat. Walk on to one: you have exactly that one back, whatever you wear.
  const BT = RL.beetle = { SPEED: 13, DASH: 34, FAR: 60, GRACE: 0.6 }, BLUE = '#8ab0ff', PINK = '#e890c8';
  // straight into the bag and out of it: G.give would set off everything that makes one beetle count for two
  const pocket = (n) => { const v = G.state.inv; v[BEETLE] = (v[BEETLE] || 0) + n; if (v[BEETLE] <= 0) delete v[BEETLE]; };
  BT.back = pocket;   // one that finds its own way home: into the bag, and nothing doubles it
  BT.out = (z) => z.entities.filter((e) => e.kind === 'twbeetleout' && !e.dead);
  BT.may = (z) => !!z && !!(z.def.realm || z.def.beetleOut) && !z.def.noBeetles;
  BT.sit = (b) => { b.sat = true; keep(W.zone); }; BT.go = (b, dx, dy) => { b.dir = [Math.sign(dx), Math.sign(dy)]; b.sat = false; b.gone = 0; };
  BT.step = (b, z, dx, dy) => { const x = b.x + dx, y = b.y + dy; if (!z.inside(x, y) || z.tileSolid(x, y) || z.entityAt(x, y, (e) => e !== b && (e.solid || e.kind === 'twbeetleout' || e.kind === 'exit'))) return false; b.x = x; b.y = y; b.legs = (b.legs || 0) + 1; return true; };
  // where they are now, every frame: one that is eaten, used or moved by the zone's own rule mustn't be waiting next time
  const keep = (z) => { if (z && z.def.beetleKeep) z.data.rlBeetles = BT.out(z).map((b) => [b.x, b.y]); };
  BT.release = (z, x, y, dx, dy) => { const b = z.spawn({ kind: 'twbeetleout', id: 'rl-beetle' + (z.rlB = (z.rlB || 0) + 1), x, y, dir: [dx, dy] }); keep(z); return b; };
  G.registerEntityKind('twbeetleout', { layer: 1, verb: (e) => (e.sat ? 'pick it up' : null), defaults: { glyph: '●', color: BLUE, solid: false, name: 'your gloaming beetle', desc: 'One of your own gloaming beetles. It more or less knows who you are.' },
    init(e) { e.dir = e.dir || [0, 0]; e.t = 0; e.sat = !!e.sat; e.gone = 0; e.acc = 0; e.tw = Math.random() * 3; e.light = { radius: 1.8, color: '#a88ae8', intensity: 1.05, flicker: 0.35 }; },
    onTick(e, dt, z) {
      e.t += dt; e.tw += dt; const pink = Math.floor(e.tw * 1.6) % 3 === 0; if (pink !== e._pink) { e._pink = pink; e.color = pink ? PINK : BLUE; e._rgb = rgb(e.color); }
      if (z.def.beetleOut && z.def.beetleOut(e, z, dt)) return; if (e.sat || e.dead) return;
      const [a, b] = e.dir; if (!a && !b) return BT.sit(e);
      // off like a shot, so that you don't tread on it as you run, and then at its own pace
      e.acc += dt * (e.t < 0.35 ? BT.DASH : BT.SPEED) / (b ? (a ? Math.hypot(1, AS) : AS) : 1);
      while (e.acc >= 1 && !e.sat) { e.acc -= 1; if (!BT.step(e, z, a, b)) { BT.sit(e); break; } e.gone += b ? AS : 1; if (e.gone >= BT.FAR) BT.sit(e); }
    },
    onStep(e, z) { if (e.t < BT.GRACE && !e.sat) return; z.remove(e); pocket(1); keep(z); z.float(e.x, e.y, '+1', BLUE, 0.8); console.log('[realm] beetle back; carrying', G.qty(BEETLE)); if (z.def.onBeetleBack) z.def.onBeetleBack(e, z); } });
  function keyB() {
    const z = W.zone; if (!BT.may(z) || !handsFree(z)) return 0;
    if (!G.qty(BEETLE)) { W.logOnce('rl:beetle:none', 'You don\'t have a beetle to let go.', 'muted'); return 0; }
    if (BT.out(z).length >= (z.def.beetleMax || 12)) { W.logOnce('rl:beetle:max', 'You\'ve got so many beetles out already that you\'d never find any more.', 'muted'); return 0; }
    const p = z.player, [a, b] = W.facing(), open = (x, y) => free(z, x, y) && !isExit(z, x, y) && !z.entityAt(x, y, (e) => e.kind === 'twbeetleout'), at = open(p.x + a, p.y + b) ? { x: p.x + a, y: p.y + b } : { x: p.x, y: p.y };
    if (at.x === p.x && z.entityAt(p.x, p.y, (e) => e.kind === 'twbeetleout') && at.y === p.y) return 0;
    pocket(-1); BT.release(z, at.x, at.y, a, b); console.log('[realm] beetle out; carrying', G.qty(BEETLE)); return 0.1;
  }

  // ================================================================ what's in your hand
  // RL.hand({ id, name, glyph?, color?, verb?, n?(), auto?, use(z, dx, dy) -> true if something happened, can?(z) -> bool })
  //   verb: what `e` does, for the key list ('throw a bun'); n: how many are left. can: false hides it (not here, none left).
  //   anywhere: true also works outside the realm's own places (the random areas, js/content/far)
  //   auto: true is in your hand's list whenever can() says so (things counted in the bag); others after RL.hold(id).
  // RL.hold(id) gives it and takes it in hand; RL.held() -> id or null; RL.drop(id) takes it away. Kept in the save.
  // `e` uses it (every USE seconds at most), `r` changes to the next. Things only good in one zone: can: (z) => z.def.realm === ...
  const HANDS = {}, USE = 0.25, hs = () => { const h = G.state.hand = G.state.hand || { list: [], cur: null }; return h; };
  RL.hand = (d) => { if (!d.id || !d.name || typeof d.use !== 'function') throw new Error('[realm] RL.hand needs id, name and use: ' + d.id); HANDS[d.id] = d; return d; };
  const offered = (z) => (z ? Object.keys(HANDS).filter((id) => (z.def.realm || HANDS[id].anywhere) && (HANDS[id].auto || hs().list.includes(id)) && (!HANDS[id].can || HANDS[id].can(z))) : []);
  RL.held = () => { const L = offered(W.zone); return L.includes(hs().cur) ? hs().cur : L[0] || null; };
  RL.hold = (id) => { if (!HANDS[id]) throw new Error('[realm] RL.hold: nothing called ' + id + ' (RL.hand registers it)'); const h = hs(); if (!h.list.includes(id)) h.list.push(id); h.cur = id; };
  RL.drop = (id) => { const h = hs(); h.list = h.list.filter((q) => q !== id); if (h.cur === id) h.cur = null; };
  let useT = 0;
  function keyE() { const z = W.zone, id = RL.held(); if (!id || !handsFree(z) || useT > 0) return 0; const [a, b] = W.facing(); hs().cur = id; if (!HANDS[id].use(z, a, b)) return 0; useT = USE; z.rlUseT = z.t; return 0.1; }
  function keyR() { const z = W.zone, L = offered(z); if (L.length < 2) return 0; const id = hs().cur = L[(L.indexOf(RL.held()) + 1) % L.length]; z.float(z.player.x, z.player.y, HANDS[id].name, HANDS[id].color || '#e8d8a8', 0.8); return 0; }

  // ================================================================ the four keys, in the side panel and on the touch pad
  W.KEYS.c = keyC; W.KEYS.b = keyB; W.KEYS.e = keyE; W.KEYS.r = keyR;
  // [[key, words]] for the ones that would do something now (js/core/touch.js draws a button for each)
  RL.keys = (z) => {
    if (!z || z.dying) return []; const out = [], id = RL.held(), h = id && HANDS[id];
    if (RL.takesC(z)) { const c = cat(z), no = z.def.candle && z.def.candle.can && z.def.candle.can(z); if (!no && c.held) out.push(['c', 'candle down']); else if (!no && !(c.ride && c.ride.carried) && inReach(z, c)) out.push(['c', 'candle up']); }
    if (BT.may(z) && G.qty(BEETLE) && BT.out(z).length < (z.def.beetleMax || 12)) out.push(['b', 'beetle out']);
    if (h) out.push(['e', (h.verb || 'use ' + h.name) + (h.n ? ' (' + h.n() + ')' : '')]);
    if (offered(z).length > 1) out.push(['r', 'change hands']);
    return out;
  };
  for (let i = 0; i < 4; i++) W.SIDE_KEYS.push((z) => RL.keys(z)[i] || null);

  // ================================================================ something tall falls
  // RL.topple(z, { x, y, w, h, dx, dy, long, tell, onLand?(z, strip, how), raw?, name?, by?, knock?, down?, glyphs?, color?, back?, leave?(i, j, x, y) -> map character or null })
  // x, y, w, h: its foot. It falls the way dx, dy (one of them) for `long` cells: the ground is marked for `tell` seconds, it
  // comes down across it, and hits you if it has raw and name. glyphs: what it is made of, three characters: along, joint, edge.
  // leave: what lies there afterwards, as map characters (drums with gaps); never on you or round you. Without it, shards that fade.
  // onLand gets the strip { x, y, w, h } and how it went for you: hurting creatures under it is yours. Take the thing itself away first.
  RL.topple = (z, o) => {
    const dx = Math.sign(o.dx || 0), dy = dx ? 0 : Math.sign(o.dy || 0) || 1, w = o.w || 1, h = o.h || 1, tell = o.tell || T.MARK, g = Array.from(o.glyphs || '═║▒'), c = rgb(o.color || '#c8c0d8'), bg = rgb(o.back || '#3a3546');
    const q = dx ? { x: dx > 0 ? o.x + w : o.x - o.long, y: o.y, w: o.long, h } : { x: o.x, y: dy > 0 ? o.y + h : o.y - o.long, w, h: o.long }, cells = RL.rect(q.x, q.y, q.w, q.h), along = dx ? g[0] : g[1], joint = dx ? g[1] : g[0], n = dx ? q.w : q.h, wide = dx ? q.h : q.w;
    const lay = (pen, l, up) => { for (let i = 0; i < l; i++) for (let j = 0; j < wide; j++) { const s = dx + dy > 0 ? i : n - 1 - i, lift = up * i / n, x = dx ? q.x + s : q.x + j, y = (dx ? q.y + j : q.y + s) - lift; pen.put(x, y, i === l - 1 ? g[2] || along : i % 6 === 5 ? joint : along, fx.fade(c, j ? 0.85 : 1), bg); } };
    let down = false, B = null, seen = 0; const falling = () => fx.add(z, { life: 1e9, layer: 'air', until: () => down || B.done, draw(pen) { const k = seen = Math.max(seen, Math.min(1, B.tg.t / B.tg.delay)), u = k * k; lay(pen, Math.max(1, Math.round(n * (0.12 + 0.88 * u))), (1 - u) * n * 0.5 / (dx ? AS : 1)); } });
    fx.bits(z, o.x + w / 2, o.y + h, { n: 10, glyphs: '.,', colors: [c], speed: 16, life: 0.4, up: 3 });
    const fell = (how) => {
      down = true; const mx = q.x + q.w / 2, my = q.y + q.h / 2; for (let i = 0; i < 3; i++) fx.bits(z, q.x + q.w * (i + 0.5) / 3, q.y + q.h * (i + 0.5) / 3, { n: 14, glyphs: '.:▪,°', colors: [c, fx.fade(c, 0.6)], speed: 30, life: 0.8, up: 6, w: q.w / 3, h: q.h / 2 });
      const far = near2({ x: mx, y: my }, z.player); if (far < 60) fx.shake(z, 8 * (1 - far / 60), 0.4);
      if (o.leave) { const p = z.player; for (const s of cells) { if (!z.inside(s.x, s.y) || z.tileSolid(s.x, s.y) || (Math.abs(s.x - p.x) <= 3 && Math.abs(s.y - p.y) <= 2) || z.entityAt(s.x, s.y, () => true)) continue; const ch = o.leave(s.x - q.x, s.y - q.y, s.x, s.y); if (ch) z.cells[z.idx(s.x, s.y)] = z.resolveTile(ch); } z.invalidate(); }
      else fx.add(z, { life: 6, clearOf: true, draw(pen, t, k) { for (const s of cells) { const r = fx.hash(s.x, s.y, 3); if (r < 0.34 * (1 - k)) pen.put(s.x, s.y, '▪.,'[Math.floor(r * 97) % 3], fx.fade(c, 0.75 - 0.5 * k)); } } });
      console.log('[realm] toppled', o.name || '', q.x + ',' + q.y, z.id); if (o.onLand) o.onLand(z, q, how);
    };
    // the picture follows the mark, which may have to wait its turn
    B = RL.blow(z, { cells, tell, raw: o.raw || 0, name: o.name || 'something falling', by: o.by, hazard: true, keep: true, heavy: o.raw > 0 ? undefined : false, knock: o.knock, down: o.down, color: '#6a5838', onLand: (zz, how) => fell(how) });
    if (!B.done) falling(); return B;
  };

  // ================================================================ a shot turned
  // RL.turnShot(z, shot, dx, dy, { yours = true, damage?, speed? }): a projectile (z.projectile's) goes off from where it is in a
  // straight line towards (dx, dy), any angle, in columns and rows. yours: it hits creatures now, and not you. speed: x its own.
  // Shots that are entities with a flight of their own (the lich's flame) turn themselves.
  RL.turnShot = (z, shot, dx, dy, o) => {
    if (!dx && !dy) throw new Error('[realm] RL.turnShot needs a direction'); o = o || {};
    const m = Math.max(Math.abs(dx), Math.abs(dy)), ux = dx / m, uy = dy / m, x0 = shot.x, y0 = shot.y; let n = 0, lx = x0, ly = y0;
    // the engine turns a homing shot towards its mark before each cell: the mark is the line's next cell
    const next = () => { if (shot.x !== lx || shot.y !== ly) { lx = shot.x; ly = shot.y; n++; } return n + 1; };
    shot.homing = { dead: false, get x() { return Math.round(x0 + ux * next()); }, get y() { return Math.round(y0 + uy * next()); } };
    shot.dx = Math.round(ux); shot.dy = Math.round(uy); shot.dist = 0; shot.acc = 0; shot.turned = true; shot.sent = [dx, dy]; if (o.speed) shot.speed *= o.speed; if (o.damage != null) shot.damage = o.damage;
    shot.sentOn = true;   // from its own onHit: the engine lets it fly on
    if (o.yours !== false) shot.fromPlayer = true; if (!z.projectiles.includes(shot)) z.projectiles.push(shot); return shot;
  };

  // ================================================================ pictures of all of it
  const flame = (pen, x, y, t, tall) => {   // a small flame standing on (x, y - 1): one to three cells high
    const n = fx.beat(t, 9), s = Math.sin(t * 3.1) * 0.5 + fx.hash(n, x, 3) - 0.5; pen.put(x, y - 1, s > 0.35 ? ')' : s < -0.35 ? '(' : '0', [255, 226, 140], [92, 48, 14]);
    if (tall > 0.35) pen.put(x, y - 2, s > 0.3 ? '/' : s < -0.3 ? '\\' : '^', [255, 178, 72]); if (tall > 0.85) pen.put(x, y - 3, n % 3 ? '\'' : '.', [255, 214, 130]);
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) pen.glow(x + i, y - 1 + j, [255, 176, 70], 0.3 / (1 + Math.abs(i) + Math.abs(j) * 1.5));
  };
  function drawGround(pen, t, z) {
    if (!hasC()) return; const c = cat(z), d = cdef(z); if (!d || d.kind === 'light' || d.paints) return;   // `paints: true`: the place draws its own round (the swamp's is dragged along by the raft)
    const R = c.w / 2, ry = R / AS, T0 = fx.calm() ? z.t * 0.4 : z.t; if (R < 1) return;
    const vx = c.held ? W.visualPos(z).x : c.x, vy = c.held ? W.visualPos(z).y : c.y;
    for (let y = Math.floor(vy - ry - 1); y <= vy + ry + 1; y++) for (let x = Math.floor(vx - R - 2); x <= vx + R + 2; x++) {
      const q = Math.hypot(x - vx, (y - vy) * AS) / R, a = Math.atan2((y - vy) * AS, x - vx); if (q > 1.08) continue;
      if (d.kind === 'smoke') {   // rolls slowly round and is thick at the edge, like a wall you can see over
        const s = fx.soft(x * 0.22 - T0 * 0.9 * Math.sin(a) + 40, y * 0.45 + T0 * 0.9 * Math.cos(a) + 40), edge = Math.max(0, Math.min(1, (q - 0.5) / 0.35)), k = s * 0.8 + edge * 0.42 - (q > 1 ? (q - 1) * 6 : 0), lum = 0.55 + 0.55 * Math.max(0, Math.min(1, (k - 0.5) / 0.6));
        if (k > 0.56) pen.put(x, y, k > 0.98 ? '▒' : k > 0.74 ? '░' : fx.hash(x, y, 9) < 0.5 ? '~' : '·', fx.fade([158, 152, 172], lum)); pen.glow(x, y, [120, 116, 140], 0.06 + 0.2 * edge * Math.max(0, k));
      } else {   // warm: the ground glows, the air over it shakes, and what's frozen at the edge drips
        pen.glow(x, y, [255, 112, 36], 0.12 + 0.24 * Math.max(0, 1 - q * q)); const s = fx.soft(x * 0.5, y * 0.6 + T0 * 2.6);
        if (q > 1.03) continue; if (q > 0.86) { if (fx.hash(x, y, fx.beat(z.t, 2)) < 0.45) pen.put(x, y, fx.hash(x, y, 5) < 0.5 ? '\'' : '.', [170, 214, 240]); } else if (s > 0.72) pen.put(x, y, '≈', [255, 178, 110]);
      }
    }
  }
  const dark = [22, 20, 30];
  function drawAir(pen, t, z) {
    const p = z.player, k = z.rlCarry;
    if (k) { // the shadow: flat on the ground, black and wide when you are low, thin and faint when you are high
      const x = Math.round(k.x), y = Math.round(k.y), w = k.lift < 3 ? 2 : 1, c = fx.mix(dark, [58, 54, 62], Math.min(1, k.lift / 12)); if (k.lift > 0.3 && k.o.shadow !== false) for (let i = -w; i <= w; i++) { if (i === -w) pen.put(x + i, y, '▐', c); else if (i === w) pen.put(x + i, y, '▌', c); else pen.put(x + i, y, i ? ' ' : null, c, c); }
      // and where you were a moment ago, along the arc
      if (!fx.calm() && !k.o.view) for (let i = 1; i <= 5; i++) { const q = k.k - i * 0.035 / k.o.secs; if (q <= 0) break; const g = alongAt(k, q), X = g.x, Y = g.y - g.lift; if (Math.abs(X - k.x) > 0.8 || Math.abs(Y - k.y + k.lift) > 0.8) pen.put(X, Y, i < 3 ? '∙' : '·', fx.fade([236, 226, 200], 0.75 - i * 0.12)); }
      if (k.o.view) k.o.view(pen, k.x, k.y - k.lift, k.k, z); }
    if (hasC() && !z.dying) {
      const c = cat(z), d = cdef(z), [a] = W.facing();
      if (c.held) { if (d && !k) { const s0 = a < 0 ? -1 : 1, hid = (q) => z.blocked(p.x + q, p.y) || z.blocked(p.x + q, p.y - 1), s = hid(s0) && !hid(-s0) ? -s0 : s0, x = p.x + s, still = W._stillT > 0.25, n = fx.beat(z.t, 10); pen.put(x, p.y, '¡', [206, 190, 170]); pen.put(still ? x : x - s, p.y - 1, still ? (n % 4 ? '\'' : ',') : '~', n % 3 ? [255, 206, 110] : [255, 170, 70]); pen.glow(x, p.y - 1, [255, 176, 70], 0.3); pen.glow(x, p.y, [255, 176, 70], 0.18); } }
      else {
        const after = d && d.after != null ? d.after : 3, tall = c.ride && c.ride.carried ? 0.2 : after ? Math.min(1, c.t / after) : 1, view = W._org || [0, 0];
        // seen from anywhere: at the edge of what you see, the glow of it, on the side it lies
        const ex = G.clamp(c.x, view[0] + 1, view[0] + W.VIEW_W - 2), ey = G.clamp(c.y, view[1] + 1, view[1] + W.VIEW_H - 2);
        if (ex !== c.x || ey !== c.y || !z.los[c.y * z.w + c.x]) { const u = 0.65 + 0.35 * Math.sin(z.t * 3); pen.put(ex, ey, '*', fx.fade([255, 214, 130], u)); for (let i = -2; i <= 2; i++) pen.glow(ex + i, ey, [255, 176, 70], 0.3 * u / (1 + Math.abs(i))); }
        else { pen.put(c.x - 1, c.y, '\\', [214, 168, 88]); pen.put(c.x, c.y, '▓', [96, 82, 104], [34, 26, 36]); pen.put(c.x + 1, c.y, '/', [214, 168, 88]); flame(pen, c.x, c.y, z.t, tall); if (d && d.kind === 'light') for (let i = 0; i < 5; i++) { const q = (z.t * 0.35 + i / 5) % 1; pen.put(c.x + Math.sin(i * 4 + z.t) * (3 + i), c.y - 2 - q * 7, '·', fx.fade([255, 206, 120], (1 - q) * 0.8)); } }
      }
    }
    // a beetle on its legs: they go as it goes, and sitting it moves its feelers now and then
    for (const b of z.entities) if (b.kind === 'twbeetleout' && !b.dead) {
      const go = !b.sat, l = go ? (b.legs || 0) % 2 : Math.sin(b.tw * 1.7) > 0.93 ? 1 : 0, s = fx.fade(rgb(b.color), 0.62), up = b.dir[1] && !b.dir[0];
      if (up && go) { pen.put(b.x - 1, b.y, l ? '\'' : ',', s); pen.put(b.x + 1, b.y, l ? ',' : '\'', s); } else { pen.put(b.x - 1, b.y, go ? (l ? '‹' : '-') : l ? '\'' : ',', s); pen.put(b.x + 1, b.y, go ? (l ? '-' : '›') : l ? '\'' : ',', s); }
      if (go && b.t < 0.35 && b.dir[0]) pen.put(b.x - b.dir[0] * 2, b.y, '·', fx.fade(s, 0.6));
    }
    const id = RL.held(), h = id && HANDS[id]; if (h && h.glyph && !z.dying && !k) { const s = W.facing()[0] < 0 ? 1 : -1, out = z.t - (z.rlUseT == null ? -9 : z.rlUseT) < 0.15; pen.put(p.x + (out ? -s : s), p.y, h.glyph, rgb(h.color || '#d8c8a0')); }
  }
  function pictures(z) { for (const [k, layer, draw] of [['rlUnder', 'ground', drawGround], ['rlOver', 'air', drawAir]]) if (!z[k] || !z.fxs || !z.fxs.includes(z[k])) z[k] = fx.add(z, { life: 1e9, layer, still: () => !z.rlCarry, anywhere: layer === 'air', draw: (pen, t) => draw(pen, t, z) }); }

  // ================================================================ every frame, and coming and going
  let last = null;
  G.on('worldframe', (z, dt) => { useT -= dt; pictures(z); keep(z); if (z.dying) return; carryFrame(z, dt); if (W.zone !== z || z.dying) return; blowsFrame(z); candleFrame(z, dt); });
  G.on('zone', (id, z) => {
    if (last && last !== z && last.rlC && !last.rlC.held && hasC()) W.log('The candle is back in your hand, and it\'s still burning.', 'muted');
    last = z; if (z.def.beetleKeep) for (const [x, y] of z.data.rlBeetles || []) if (z.inside(x, y) && !z.tileSolid(x, y)) { const b = z.spawn({ kind: 'twbeetleout', id: 'rl-beetle' + (z.rlB = (z.rlB || 0) + 1), x, y, dir: [0, 0], sat: true }); b.t = 9; }
    pictures(z);
  });

  G.registerItem({ id: 'undyingcandle', name: 'the undying candle', carried: true, color: '#ffd68a',
    desc: 'The lich\'s flame has turned gold, and it\'s burning on a stub of his black candle. It never goes out, and you\'ll always get it back wherever you leave it. (c: stand it on the ground in front of you, or take it up)',
    meta: { cat: 'carried', art: ['       .', '      ( )', '      )#(', '       |', '     .-"-.', '     |###|', '    _|###|_', '   (_______)'].join('\n') } });
})();
