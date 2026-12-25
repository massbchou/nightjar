// WHAT LIVES IN THE HEDGE MAZE: hedge spiders, nests and their young, clipped hounds, beetles, the round's lanterns.
// Spec: docs/wiki/45-hedge-maze.md; numbers: TWILIGHT_TUNING.HEDGE. twilight-maze.js calls TWL.mazeLife(z, m, OX) on
// entry and TWL.mazeFrame(z, dt) every frame; the three trials are twilight-maze-trials.js. Distances here are fine cells
// on screen: a column is 1, a row W.CELL_ASPECT.
(function () {
  const W = G.world, T = window.TWILIGHT_TUNING, H = T.HEDGE, TWL = G.twilight, BT = T.BEETLES, BUG = 'gloambeetle';
  const A = W.CELL_ASPECT, sd = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * A), rnd = (a, b) => a + Math.random() * (b - a);
  const open = (z, x, y) => z.inside(x, y) && !z.tileSolid(x, y);
  const you = () => 25.4 * Math.max(0.2, G.stats().speed || 1);   // how fast you walk, cells a second
  const cellsOf = (e) => (e.sprite && e.footprint ? W.spriteCells(e) : [{ x: e.x, y: e.y }]);
  const gap = (e, p) => Math.min(...cellsOf(e).map((c) => Math.abs(c.x - p.x) + Math.abs(c.y - p.y)));   // 1: next to you
  const beside = (z, e) => { const k = e.y * z.w + e.x, d = z.dmap[k]; return gap(e, z.player) <= 1 && (z.los[k] === 1 || (d >= 0 && d <= 6)); };   // near enough to bite: in sight or just round the corner, never through a hedge its body overlaps
  const wee = (d) => d / G.tune('seen', 1);   // small enough, and they don't notice you until you're nearly under them (realm-brews.js)
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], D8 = D4.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]), cost = ([a, b]) => (a && b ? Math.hypot(1, A) : b ? A : 1);
  const corner = (z, e, a, b) => !!(a && b) && !(open(z, e.x + a, e.y) && open(z, e.x, e.y + b));   // no cutting corners
  const byHand = (o) => !o || !o.src || o.src === 'melee';
  function hurt(raw, src, e, opts) {
    const z = W.zone, h0 = G.state.hp; W.hurtPlayer(Math.max(1, Math.round(W.afterDef(raw) * rnd(0.9, 1.1))), src, Object.assign({ hit: true, by: e }, opts || {}));
    const got = z.dying ? 1 : h0 - G.state.hp; if (opts && opts.down && got > 0) z.mz.grace = opts.down + 0.5;   // nobody strikes until you're up again (counted down in mazeFrame, on the creatures' own clock)
    return got;   // 0: a ward or a shield took all of it
  }
  const mayHit = (z) => !z.dying && !(z.mz.grace > 0);
  const pose = (e, rows, ax, ay) => { if (e.sprite === rows) return; e.sprite = rows; e.spriteAnchor = { x: ax, y: ay }; e.footprint = true; e.footprintBox = true; };
  // one step at a time along the walkers' map toward you (dir 1) or away (-1); only the middle of the body needs open ground
  // only a creature nearer to you than it is can be in its way, so two never hold each other still (review 2026-12-24); a nest is never in the way: it fills its lane, and they live in it
  function walk(e, z, dt, v) {
    e.mv = Math.min(3, (e.mv || 0) + v * dt); const p = z.player, far = (o) => z.dmap[o.y * z.w + o.x];
    if (far(e) > H.lose.steps) { e.mv = 0; return; }   // too far round: it stops there, and lost() sends it home
    const inWay = (o, x, y) => o !== e && o.solid && !o.dead && o.kind === 'enemy' && o.enemy !== 'twnest' && W.occupies(o, x, y) && !(far(o) > far(e) || (far(o) === far(e) && o.id > e.id));
    while (e.mv >= 1) {
      const here = far(e), g0 = gap(e, p); let best = null, bd = here < 0 ? 1e9 : here, bg = g0;
      const steps = D8.map(([a, b]) => ({ a, b, x: e.x + a, y: e.y + b })).filter((q) => open(z, q.x, q.y) && !corner(z, e, q.a, q.b));
      for (const q of steps) { const d = z.dmap[q.y * z.w + q.x]; if (d >= 0 && d < bd && !cellsOf(e).some((c) => c.x + q.a === p.x && c.y + q.b === p.y) && !z.entities.some((o) => inWay(o, q.x, q.y))) { bd = d; best = [q.a, q.b]; } }
      // a step or two off you, on a slant: a step that brings its body next to you without taking it farther round or into another one
      if (!best && g0 <= 3) for (const q of steps) { const g = gap(Object.assign({}, e, { x: q.x, y: q.y }), p), d = z.dmap[q.y * z.w + q.x]; if (g >= 1 && g < bg && d >= 0 && d <= here && !z.entities.some((o) => inWay(o, q.x, q.y))) { bg = g; best = [q.a, q.b]; } }
      if (!best) { e.mv = 0; return; }
      e.x += best[0]; e.y += best[1]; e.mv -= cost(best);
    }
  }
  // Nothing that is after you crosses a hedge (owner 2026-12-24: "everything being able to bum rush you through the walls is
  // a teensy excessive"): it walks the lanes, and springs back along them. crawl is for the brood mother, in her open room.
  // The way back down the lane, cell by cell: the longest straight run away from you, or round the bend if there is none
  function fallBack(z, e, len) {
    const p = z.player, off = (x, y) => Math.abs(x - p.x) + Math.abs(y - p.y); let best = [], bn = 0;
    for (const [a, b] of D4) { const o = []; let x = e.x, y = e.y, n = 0; while (n < len && open(z, x + a, y + b) && off(x + a, y + b) > off(x, y)) { x += a; y += b; n += b ? A : 1; o.push({ x, y }); } if (n > bn) { bn = n; best = o; } }
    if (bn <= 6) { const o = []; let c = e; for (let k = 0; k < len; k++) { const n = D4.map(([a, b]) => ({ x: c.x + a, y: c.y + b })).filter((q) => open(z, q.x, q.y) && z.dmap[q.y * z.w + q.x] > z.dmap[c.y * z.w + c.x]).sort((i, j) => sd(j, p) - sd(i, p))[0]; if (!n) break; c = n; o.push(c); } if (o.length > best.length) best = o; }
    return best;
  }
  function spring(e, z, dt) {   // true when it has got there
    e.bk = (e.bk || 0) + you() * 1.3 * dt; while (e.path.length) { const c = e.path[0], k = c.y !== e.y ? A : 1; if (e.bk < k) return false; e.bk -= k; e.path.shift(); e.x = c.x; e.y = c.y; } return true;
  }
  // you've got away from it: too far to walk to, or in one of the trials, for a while, and out of its sight
  function lost(e, z, dt) { const k = e.y * z.w + e.x, d = z.dmap[k]; e.awayT = (z.los[k] !== 1 && (trial(z) || d < 0 || d > H.lose.steps)) || wee(sd(e, z.player)) > H.lose.steps ? (e.awayT || 0) + dt : 0; if (e.awayT <= H.lose.after) return false; e.awayT = 0; return true; }
  // while you're in one of the trials it leaves you alone: it backs off out of reach down the lane, and goes home once out of sight
  function standOff(e, z, dt) { if (sd(e, z.player) > 26) return; if (!e.path || !e.path.length) e.path = fallBack(z, e, 10); spring(e, z, dt); }
  // straight over anything
  function crawl(e, dt, v, to) {
    if (e.fx == null || Math.round(e.fx) !== e.x || Math.round(e.fy) !== e.y) { e.fx = e.x; e.fy = e.y; }
    const d = sd(to, e); if (d < 0.8) return true; const k = Math.min(1, v * dt / d); e.fx += (to.x - e.fx) * k; e.fy += (to.y - e.fy) * k; e.x = Math.round(e.fx); e.y = Math.round(e.fy); return false;
  }
  // the nearest open cell to (x, y) where a creature can come down without being on top of you, nor of another one if there's
  // room; from open ground it never looks past a hedge, so nothing ends up in the next lane
  function ground(z, e, x, y) {
    x = Math.max(2, Math.min(z.w - 3, x)); y = Math.max(2, Math.min(z.h - 3, y));
    const seen = new Set([x + ',' + y]), q = [[x, y]], lane = open(z, x, y), p = z.player, them = z.entities.filter((o) => o !== e && o.kind === 'enemy' && !o.dead && o.sprite && open(z, o.x, o.y) && Math.abs(o.x - x) < 40 && Math.abs(o.y - y) < 20); let spare = null;
    for (const [a, b] of q) { if (q.length > 900) break; if (open(z, a, b) && !cellsOf(Object.assign({}, e, { x: a, y: b })).some((c) => c.x === p.x && c.y === p.y)) { if (!them.some((o) => Math.abs(o.x - a) < 6 && Math.abs(o.y - b) < 2)) return { x: a, y: b }; spare = spare || { x: a, y: b }; } for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (a + i) + ',' + (b + j); if (!seen.has(k) && z.inside(a + i, b + j) && (!lane || open(z, a + i, b + j))) { seen.add(k); q.push([a + i, b + j]); } } }
    return spare || { x: e.x, y: e.y };
  }
  function put(e, c) { e.x = c.x; e.y = c.y; e.fx = c.x; e.fy = c.y; }
  // where you will be in t seconds if you keep going as you are; it stops at the first hedge in the way
  function ahead(z, t) {
    const v = z.mz.v, p = z.player; let at = { x: p.x, y: p.y }; const n = Math.ceil(Math.hypot(v.x, v.y) * t);
    for (let k = 1; k <= n; k++) { const c = { x: Math.round(p.x + v.x * t * k / n), y: Math.round(p.y + v.y * t * k / n) }; if (!open(z, c.x, c.y)) break; at = c; }
    return at;
  }
  // of these cells, the ones that join up with c: a mark and its blow stop at a hedge instead of showing in the next lane
  function joined(cells, c) {
    const all = new Map(cells.map((q) => [q.x + ',' + q.y, q])), o = [], q = [c], seen = new Set([c.x + ',' + c.y]);
    for (const k of q) { const hit = all.get(k.x + ',' + k.y); if (hit) o.push(hit); for (const [a, b] of D4) { const n = (k.x + a) + ',' + (k.y + b); if (all.has(n) && !seen.has(n)) { seen.add(n); q.push(all.get(n)); } } } return o;
  }
  const patch = (z, c, rx, ry) => { const o = []; for (let y = c.y - ry; y <= c.y + ry; y++) for (let x = c.x - rx; x <= c.x + rx; x++) if (open(z, x, y)) o.push({ x, y }); return open(z, c.x, c.y) ? joined(o, c) : o; };
  const onYou = (z, cells) => cells.some((c) => c.x === z.player.x && c.y === z.player.y);
  // on the green or in the brood room nothing from the lanes comes after you: those are their own trials
  const ZM = window.TWILIGHT_MAZE, trial = (z) => { const p = z.player, x = p.x - 16; return G.tune('kin', 0) > 0 /* you smell like one of them (realm-brews.js) */ || (x >= ZM.GREEN.x && p.y >= ZM.GREEN.y) || Math.hypot((x - ZM.BROOD.x) / ZM.BROOD.rx, (p.y - ZM.BROOD.y) / ZM.BROOD.ry) < 1.05; };
  const litNear = (z, q, r) => z.entities.some((o) => o.kind === 'twround' && o.isLit && sd(o, q) <= r);
  // the first time a creature is beaten it pays in full; after that, back on a later visit, a fifth and no beetle
  const paid = (z) => (z.data.paid = z.data.paid || {});
  const drops = (z, id, ff, q) => (paid(z)[id] ? { fireflies: ff.map((n) => Math.round(n / 5)) } : { fireflies: ff, items: q ? [{ id: BUG, q }] : [] });
  const once = (e, z) => { paid(z)[e.id] = true; };
  const flash = (s) => (e) => { if (e.flashOff > 0) { e.stun = 0; return 'seen'; } e.flashOff = 4; e.stun = s; return 'dazed'; };
  // whatever was about to strike and can't any more: its mark goes with it
  function drop(z, e) { const i = z.telegraphs.indexOf(e.mark); if (i >= 0) z.telegraphs.splice(i, 1); e.mark = null; }

  // ---------------------------------------------------------------- hedge spiders
  const LEGS = [['/(")\\', '/^.^\\'], ['\\(")/', '\\^.^/']], EYES = ['\'\''], CROUCH = ['_(")_', '/ . \\'], OVER = ['\\v v/', ' (_) '];
  const DESC = 'A spider the size of a footstool, and as green as the hedge it lives in.';
  G.registerEnemy({ id: 'twspider', dayOk: true, spriteWhole: true, noSting: true, name: 'hedge spider', glyph: 'x', color: '#8fae6a', hp: H.spider.hp, atk: H.spider.bite, def: H.spider.def, speed: 1, sight: 7, drops: {},
    desc: DESC,
    onFlash: flash(0.8), onDeath: once,
    onDamage: (e, n, o) => { if (e.st === 'hide') comeDown(W.zone, e); return e.st === 'over' ? n * H.spider.open : n; },
    onBroken: (e, z) => { if (e.st === 'crouch') { drop(z, e); comeDown(z, e); } to(e, 'over'); }, ai: spiderAi });
  function to(e, st) { e.st = st; e.stT = 0; e.helpless = st === 'over' ? 'on its back' : null; }
  const comeDown = (z, e) => { const at = open(z, e.x, e.y) ? e : e.foot; put(e, ground(z, e, at.x, at.y)); to(e, 'stalk'); };   // out of the hedge into its own lane
  // It lies in the hedge and drops on you once, from beside your lane. After that it's on foot like you.
  function spiderAi(e, z, dt) {
    const p = z.player, S = H.spider, los = z.los[e.y * z.w + e.x] === 1, d = trial(z) ? 1e3 : sd(e, p); if (!e.st) to(e, 'hide'); e.stT += dt; e.cd = Math.max(0, (e.cd || 0) - dt); e.legT = (e.legT || 0) + dt;
    e.engaged = e.st !== 'hide' && !trial(z);
    pose(e, e.st === 'hide' ? EYES : e.st === 'crouch' ? CROUCH : e.st === 'over' ? OVER : LEGS[Math.floor(e.legT * 8) % 2], e.st === 'hide' ? 0 : 2, e.st === 'hide' ? 0 : 1); e.desc = e.st === 'hide' ? null : DESC;   // said when it comes out, not while it is two eyes in a hedge
    const other = (...st) => z.entities.some((o) => o.enemy === 'twspider' && o !== e && !o.dead && st.includes(o.st));
    if (e.st === 'hide' || e.st === 'stalk') {
      if (e.st === 'stalk' && lost(e, z, dt)) { put(e, e.den); to(e, 'hide'); return; }
      if (trial(z)) { if (e.st === 'stalk') standOff(e, z, dt); return; }
      if ((los || beside(z, e)) && wee(d) <= (e.st === 'hide' ? S.notice : S.leap) && e.cd <= 0 && mayHit(z) && !(z.mz.leapT > 0) && !other('bite', 'crouch') && !litNear(z, p, H.lampSafe * 3)) {
        const c = ahead(z, S.crouch), cells = patch(z, c, 3, 1); if (e.st === 'hide') z.float(e.x, e.y, 'krrr', '#c8e0a0', 0.8); z.mz.leapT = 0.9; to(e, 'crouch'); e.aim = c; e.cells = cells;
        e.mark = z.telegraph(cells, S.crouch, () => { if (!e.dead && e.st === 'crouch') e.stT = S.crouch + 1; }, '#86a858', { style: 'shadow', full: true }); return;   // it lands when the mark goes, not a frame later
      }
      if (e.st === 'stalk' && (!los || d > 8)) walk(e, z, dt, you() * S.pace); return;
    }
    const off = () => { to(e, 'back'); e.path = fallBack(z, e, S.back); };
    if (e.st === 'crouch') {
      if (trial(z)) { drop(z, e); comeDown(z, e); return; }
      if (e.stT < S.crouch + 0.5) return; put(e, ground(z, e, e.aim.x, e.aim.y)); e.cd = S.every;
      if (onYou(z, e.cells) && mayHit(z) && hurt(S.jump, 'a hedge spider\'s leap', e) > 0) { W.status.add('slowed', { s: S.slow }); W.logOnce('twspider:leap', 'The spider comes down on top of you, and its web is all over your legs.', 'c-bad'); if (other('bite')) off(); else { to(e, 'bite'); e.bites = 0; e.atk2 = S.biteEvery; } }
      else { to(e, 'over'); z.float(e.x, e.y, 'thump', '#c8d0e0', 0.7); W.logOnce('twspider:over', 'It lands on its back, and its legs go round in the air.', 'c-acc'); } return;
    }
    if (e.st === 'over') { if (e.stT > S.over) { if (other('bite', 'crouch')) off(); else { to(e, 'bite'); e.bites = 0; e.atk2 = 0.5; } } return; }   // one bites at a time: a second one keeps off
    if (e.st === 'bite') {
      e.atk2 -= dt; if (e.bites >= 2 || e.stT > 5 || trial(z)) return off();
      if (beside(z, e)) { if (e.atk2 <= 0 && mayHit(z)) { hurt(S.bite, 'a hedge spider', e); e.atk2 = S.biteEvery; e.bites++; } } else walk(e, z, dt, you() * S.run);
      return;
    }
    if (e.st === 'back' && (spring(e, z, dt) || e.stT > 1)) { put(e, ground(z, e, e.x, e.y)); to(e, 'stalk'); }
  }
  // the nearest hedge to lie in
  function perch(z, e) { let b = null, bd = 1e9; for (let y = e.y - 6; y <= e.y + 6; y++) for (let x = e.x - 11; x <= e.x + 11; x++) if (z.inside(x, y) && z.tileSolid(x, y) && x > 18) { const d = sd({ x, y }, e); if (d < bd) { bd = d; b = { x, y }; } } return b || { x: e.x, y: e.y }; }

  // ---------------------------------------------------------------- nests, and what comes out of them
  const NEST = [' .oo. ', '(o##o)', ' \'##\' '], LING = ['"x"'];
  G.registerEnemy({ id: 'twnest', dayOk: true, spriteWhole: true, noSting: true, name: 'spiders\' nest', glyph: 'O', color: '#d8dcc8', hp: H.nest.hp, atk: 0, def: 4, speed: 0, sight: 12, drops: {},
    desc: 'A bag of web as big as a barrel, slung across the corner of the hedge. It bulges, and then a different bit of it bulges.', deathText: 'The nest tears from top to bottom and hangs open, empty.',
    onFlash: (e) => { e.stun = 0; }, onDeath: once, onDamage: (e, n, o) => (byHand(o) ? n : n * H.spell),
    ai: (e, z, dt) => {
      const d = z.dmap[e.y * z.w + e.x], near = !trial(z) && wee(sd(e, z.player)) < H.nest.wake; e.engaged = near; if (!near) return;
      e.cd = (e.cd == null ? 0.8 : e.cd) - dt; if (e.cd > 0) return; e.cd = H.nest.every; const mine = z.entities.filter((o) => o.enemy === 'twling' && o.nest === e.id); if (d === 0) return;
      for (let k = 0; k < 2 && mine.length + k < H.nest.max; k++) { const x = e.x + (k ? 4 : -4), c = ground(z, { x: e.x, y: e.y }, open(z, x, e.y) ? x : e.x, e.y); z.spawn({ kind: 'enemy', enemy: 'twling', id: 'tw_ling' + (z.mz.n = (z.mz.n || 0) + 1), nest: e.id, x: c.x, y: c.y }); }
      z.float(e.x, e.y - 1, 'skitter', '#e0e8d8', 0.8);
    } });
  G.registerEnemy({ id: 'twling', dayOk: true, spriteWhole: true, noSting: true, name: 'spiderling', glyph: 'x', color: '#b8cc90', hp: H.ling.hp, atk: H.ling.bite, def: 0, speed: 1, sight: 12, drops: {}, desc: 'A hedge spider that hasn\'t grown into its legs yet.',
    onFlash: flash(1), ai: (e, z, dt) => { const L = e.nest === 'brood' ? H.brood.ling : H.ling;   // hers are as they were: the fights you have once weren't toned down
      pose(e, LING, 1, 0); if (e.nest !== 'brood') { if (lost(e, z, dt)) { z.remove(e); return; } if (trial(z)) { e.engaged = false; standOff(e, z, dt); return; } } e.engaged = true; e.cd = Math.max(0, (e.cd || 0.4) - dt); if (beside(z, e)) { if (e.cd <= 0 && mayHit(z) && (e.nest === 'brood' || !(z.mz.lingT > 0))) { hurt(L.bite, 'a spiderling', e); e.cd = H.ling.every; z.mz.lingT = H.ling.apart; } } else walk(e, z, dt, you() * H.ling.run); } });

  // ---------------------------------------------------------------- clipped hounds, in twos
  const DOG = { r: ['__,_o>', '/|  |\\'], l: ['<o_,__', '/|  |\\'] };
  G.registerEnemy({ id: 'twhound', dayOk: true, spriteWhole: true, noSting: true, name: 'clipped hound', glyph: 'd', color: '#5fae74', hp: H.hound.hp, atk: 0, def: H.hound.def, speed: 1, sight: 10, drops: {},
    desc: 'A hound clipped out of box, still with a flat back where somebody stopped for lunch. There\'s another one somewhere.',
    onFlash: flash(0.8), onBroken: (e, z) => { drop(z, e); e.st = 'skid'; e.t = 1; }, onDeath: once, onDamage: (e, n, o) => { wake(e); return (byHand(o) ? n : n * H.spell) * (e.st === 'skid' ? H.hound.open : 1); }, ai: houndAi });
  const wake = (e) => { const z = W.zone; for (const o of z.entities) if (o.enemy === 'twhound' && o.pack === e.pack && !o.up) { o.up = true; o.st = 'run'; z.float(o.x, o.y, 'rrrf', '#a8e0b0', 0.9); } };
  function houndAi(e, z, dt) {
    const p = z.player, D = H.hound, d = sd(e, p); if (!e.st) e.st = 'sit'; e.cd = Math.max(0, (e.cd == null ? 0.6 : e.cd) - dt);
    const side = p.x >= e.x ? 'r' : 'l'; e.helpless = e.st === 'skid' ? 'skidding' : null;
    pose(e, DOG[side], 4, 1);   // the anchor cell must not be a gap in the drawing: its glyph shows through
    if (e.st === 'sit') { if (wee(d) < D.notice && !trial(z) && z.los[e.y * z.w + e.x] === 1) wake(e); return; }
    if (lost(e, z, dt)) { drop(z, e); put(e, e.den); e.st = 'sit'; e.up = false; e.engaged = false; return; }
    if (trial(z)) { if (e.st === 'tell' || e.st === 'dash') { drop(z, e); put(e, ground(z, e, e.x, e.y)); } e.st = 'run'; e.engaged = false; standOff(e, z, dt); return; } e.engaged = true;
    if (e.st === 'tell') { if ((e.t -= dt) > 0) return; e.st = 'dash'; }
    if (e.st === 'dash') {   // down its marked line, whichever way the lane slants; only cells that were marked can hurt you
      e.dr = (e.dr || 0) + D.dash * dt;
      while (e.dr >= 1) {
        e.dr -= 1; const c = e.line[e.gone++]; if (!c) { e.st = 'skid'; e.t = D.skid; drop(z, e); z.float(e.x, e.y, 'skrrk', '#c8d0e0', 0.7); W.logOnce('twhound:skid', 'It overshoots and goes down on its chin.', 'c-acc'); return; }
        e.x = c.x; e.y = c.y;
        if (e.lane.has(p.x + ',' + p.y) && cellsOf(e).some((q) => Math.abs(q.x - p.x) <= 1 && Math.abs(q.y - p.y) <= 1)) { if (mayHit(z)) hurt(D.lunge, 'a clipped hound', e, { down: D.down }); drop(z, e); e.st = 'run'; e.cd = D.every; put(e, ground(z, e, e.x, e.y)); return; }
      }
      return;
    }
    if (e.st === 'skid') { if ((e.t -= dt) <= 0) { e.st = 'run'; e.cd = 0.8; put(e, ground(z, e, e.x, e.y)); } return; }
    // a clear run at you: the lunge. One at a time
    if (gap(e, p) > 3 && d <= D.reach && e.cd <= 0 && mayHit(z) && !(z.mz.houndT > 0) && z.los[e.y * z.w + e.x] === 1) {
      const ux = (p.x - e.x) / d, uy = (p.y - e.y) / d; e.line = []; e.lane = new Set(); const cells = [];
      for (let k = 1; k <= D.len; k++) { const x = Math.round(e.x + ux * k), y = Math.round(e.y + uy * k); if (!open(z, x, y)) break; e.line.push({ x, y }); for (let j = -1; j <= 1; j++) for (let i = -3; i <= 3; i++) { const key = (x + i) + ',' + (y + j); if (!e.lane.has(key) && open(z, x + i, y + j)) { e.lane.add(key); cells.push({ x: x + i, y: y + j }); } } }
      const run = joined(cells, e); e.lane = new Set(run.map((q) => q.x + ',' + q.y));
      e.st = 'tell'; e.t = D.tell; e.cd = D.every; e.gone = 0; e.dr = 0; z.mz.houndT = D.tell + 0.9; z.float(e.x, e.y - 1, 'RRRF', '#e8a060', 0.6);
      e.mark = z.telegraph(run, D.tell + (e.line.length + 2) / D.dash + 0.1, () => {}, '#e8a060', { style: 'lane' }); return;   // marked until it has gone by; drop() takes it off sooner
    }
    // beside you it snaps, then springs back down the lane to get its run-up again
    if (e.st === 'back') { if ((e.t -= dt) <= 0 || spring(e, z, dt)) { e.st = 'run'; e.cd = Math.min(e.cd, 0.25); put(e, ground(z, e, e.x, e.y)); } return; }
    if (gap(e, p) > 1) e.nip = Math.max(0.35, (e.nip || 0) - dt);
    if (beside(z, e)) {
      e.nip = (e.nip == null ? 0.35 : e.nip) - dt; if (e.nip > 0) return; e.nip = D.biteEvery; if (mayHit(z)) hurt(D.bite, 'a clipped hound', e);
      const path = fallBack(z, e, 16); if (path.length > 2) { e.path = path; e.st = 'back'; e.t = 0.7; } return;
    }
    walk(e, z, dt, you() * D.run);
  }

  // ---------------------------------------------------------------- beetles that know the way
  // How far every cell is from where the beetles are going: the cold bowls, or the chamber once all three burn.
  // steps to the nearest cold bowl, round lantern posts and the things standing about
  function goalMap(z) {
    const lit = z.data.bowls || {}, key = ['b', 'n', 's'].map((k) => (lit[k] ? 1 : 0)).join(''); if (z.mz.gkey === key) return z.mz.goal;
    const d = new Int32Array(z.w * z.h).fill(-1), q = [], posts = new Set(z.entities.filter((o) => o.solid && !o.touch && o.kind !== 'enemy').map((o) => o.y * z.w + o.x)), add = (c) => { const k = c.y * z.w + c.x; if (open(z, c.x, c.y) && d[k] < 0) { d[k] = 0; q.push(k); } }, cold = ['b', 'n', 's'].filter((k) => !lit[k]);
    if (cold.length) for (const k of cold) { const b = z.find('tw_bowl_' + k); if (b) add({ x: b.x, y: b.y }); } else add(TWL.MAZE.courtDoor);
    for (const k of q) { const x = k % z.w, y = (k - x) / z.w; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (y + b) * z.w + x + a; if (open(z, x + a, y + b) && d[n] < 0 && !posts.has(n)) { d[n] = d[k] + 1; q.push(n); } } }
    z.mz.gkey = key; z.mz.goal = d; return d;
  }
  const herding = (e, z) => e.ward === 'b' && !(z.data.bowls || {}).b;
  const free = (z, x, y, e) => open(z, x, y) && (e.slip > 0 || !(z.player.x === x && z.player.y === y)) && !z.entities.some((o) => o !== e && o.solid && !o.dead && W.occupies(o, x, y));
  G.registerEntityKind('twguide', { layer: 1, verb: (e) => (herding(e, W.zone) ? null : 'catch'), defaults: { glyph: '•', color: '#8ab0ff', solid: false, name: 'a gloaming beetle' },
    init(e, z) { const t = (z.data.beetles || {})[e.id]; if (t != null && G.state.playTime - t < BT.refill) return false; e.home = { x: e.x, y: e.y }; e.run = 0; e.restT = rnd(1, 4); e.walked = 0; e.tw = Math.random() * 3; e.light = { radius: 1.8, color: '#a88ae8', intensity: 0.95, flicker: 0.45 }; },
    onTick(e, dt, z) {
      e.tw += dt; const pink = Math.floor(e.tw * 1.6) % 3 === 0; if (pink !== e._pink) { e._pink = pink; e.color = pink ? '#e890c8' : '#8ab0ff'; e._rgb = W.rgb(e.color); }
      const p = z.player, herd = herding(e, z), goal = goalMap(z), at = (x, y) => y * z.w + x; e.mv = (e.mv || 0) - dt; if (e.mv > 0) return;
      const pd = z.dmap[at(e.x, e.y)], gd = goal[at(e.x, e.y)], scared = pd >= 0 && pd <= (herd ? 11 : 6) && sd(e, p) < 16 && (herd || (e.run < BT.scurryMoves && (G.state.equip || {}).lantern !== 'twroundlamp'));
      const near = (score, dirs) => { let o = null, v0 = 0; for (const d of dirs) { const x = e.x + d[0], y = e.y + d[1]; if (!free(z, x, y, e) || corner(z, e, d[0], d[1])) continue; const v = score(at(x, y)); if (v > v0) { v0 = v; o = [x, y]; } } return o; };
      let best = null;
      if (e.dart > 0) { e.dart--; best = near((k) => goal[k] - gd, D8); e.mv = 0.02; }
      // driven, with you behind it on the way in: it runs for the bowl and doesn't catch on the bends. From anywhere else it
      // only runs from you, so you have to get round it first
      else if (scared && herd && (e.slip > 0 || goal[at(p.x, p.y)] > gd)) { if (e.slip > 0) e.slip--; best = near((k) => (goal[k] >= 0 ? gd - goal[k] : 0), D8); e.mv = H.beetle.run; }
      else if (scared) { best = near((k) => (z.dmap[k] - pd) * 10 + Math.sign(gd - goal[k]), D8); e.run++; e.mv = H.beetle.run; if (!best && herd && pd <= 5) e.slip = 14; }   // cornered: it bolts between your feet
      // left alone it walks the way you want to go; one for the bowl stops well short of it
      else { e.run = Math.max(0, e.run - 0.2); if ((e.restT -= 0.15) > 0 || e.walked >= H.beetle.far || (herd && gd <= H.beetle.halt)) { e.mv = 0.15; return; } best = near((k) => (goal[k] >= 0 ? gd - goal[k] : 0), D4); e.walked++; e.mv = H.beetle.walk; if (e.walked % 9 === 0) e.restT = rnd(1.5, 3.5);
        if (!z.data.toldWalk && e.walked === 20 && z.los[at(e.x, e.y)] === 1 && sd(e, p) < 40) { z.data.toldWalk = true; W.log('The beetle walks a little way, stops, and walks on. It isn\'t wandering. It goes the same way every time.', 'c-ff'); } }
      if (best) { if (best[1] !== e.y) e.mv *= A; e.x = best[0]; e.y = best[1]; }
      const bowl = herd && z.find('tw_bowl_b'); if (bowl && sd(e, bowl) <= H.beetle.bowl && TWL.herdIn) TWL.herdIn(e, z);
    },
    onStep(e, z) {
      if (!herding(e, z)) return TWL.beetles.take(e, z);
      e.dart = 7; W.logOnce('twguide:dart', 'It slips between your fingers and runs back the way it came.', 'muted');
    } });

  // ---------------------------------------------------------------- things to know a place by
  const MARKS = [
    ['⊔', '#a88a60', 'a wheelbarrow', 'A wheelbarrow full of clippings. They were cut today.'],
    ['Ψ', '#b8a070', 'a signpost', 'A signpost with four arms, and HEDGE painted on all of them.'],
    ['Φ', '#a8a8b8', 'a sundial', 'A sundial. The sun never gets high enough here to use it, so somebody has scratched a guess on it: about nine.'],
    ['H', '#a08058', 'a stepladder', 'A stepladder with one foot in the hedge and a ball of string on the top step.'],
    ['Y', '#a8a8b8', 'a bird bath', 'A stone bird bath, full to the brim, with one black feather in it.'],
    ['∩', '#8a92a0', 'an iron bench', 'An iron bench, facing the hedge.'],
    ['Δ', '#7aa860', 'a heap of clippings', 'A heap of box clippings as high as your knee.'],
    ['Ω', '#b09078', 'a clay urn', 'A clay urn with nothing planted in it but a trowel.'],
    ['&', '#a8a8b8', 'a stone boy', 'A stone boy with a stone hoop. Moss has grown up one side of him.'],
    ['♪', '#c8b060', 'a bell on a post', 'A handbell on a post, with a card that says RING IF LOST. The clapper is missing.'],
  ];

  // ---------------------------------------------------------------- entry and frame
  TWL.mazeLife = (z, m, OX) => {
    z.mz = { v: { x: 0, y: 0 }, last: null, beeT: 0 }; const lit = z.data.bowls || {}, dead = z.data.dead || {}, done = (w) => !!lit[w === 'w' ? 'b' : w] || (w === 'c' && !!z.data.court);
    const S = m.put, on = (q) => ({ x: q.x + OX, y: q.y });
    S.lamps.forEach((q, k) => { const c = on(q); z.spawn({ kind: 'twround', id: 'tw_round_tw_maze_' + String.fromCharCode(97 + k), x: c.x, y: c.y - 1 }); });
    S.spiders.forEach((q, k) => { if (done(q.ward)) return; const id = 'tw_mzspider' + k, foot = on(q), den = perch(z, foot); z.spawn({ kind: 'enemy', enemy: 'twspider', id, x: den.x, y: den.y, den, foot, drops: drops(z, id, H.spider.ff, k % 3 === 0 ? 1 : 0) }); });
    S.nests.forEach((q, k) => { const id = 'tw_mznest' + k; if (!done(q.ward) && !dead[id]) { const e = z.spawn(Object.assign({ kind: 'enemy', enemy: 'twnest', id, unique: true, drops: drops(z, id, H.nest.ff, 2) }, on(q))); if (e) pose(e, NEST, 3, 1); } });
    S.hounds.forEach((q, k) => { if (!done(q.ward)) for (const i of [0, 1]) { const id = 'tw_mzhound' + k + i, c = i ? along(z, on(q)) : on(q); z.spawn({ kind: 'enemy', enemy: 'twhound', id, pack: k, den: c, x: c.x, y: c.y, drops: drops(z, id, H.hound.ff, i) }); } });
    (S.marks || []).forEach((q, k) => { const c = on(q), t = MARKS[k % MARKS.length]; z.spawn({ kind: 'thing', id: 'tw_mzmark' + k, x: c.x, y: c.y - 1, glyph: t[0], color: t[1], name: t[2], desc: t[3], solid: true, remember: true, verb: () => null }); });
    bees(z, m, OX); if (TWL.mazeTrials) TWL.mazeTrials(z, m, OX);
  };
  // a part that has gone quiet, woken for this visit (twilight-wild.js; docs/wiki/47-long-log.md 1): everything that lived in
  // it, nests that were broken too, and `more` of them at points of its own. The brood mother is dead and stays dead.
  // Returns what it put there, so it can be put back to sleep
  TWL.mazeWake = (z, m, OX, ward, more) => {
    const mine = (w) => (w === 'w' ? 'b' : w) === ward, on = (q) => ({ x: q.x + OX, y: q.y }), out = [], S = m.put, taken = new Set(Object.values(S).flat().map((q) => q.x + ',' + q.y));
    const spare = m.nodes.filter((q) => mine(q.ward) && !q.lawn && !taken.has(q.x + ',' + q.y)).sort(() => Math.random() - 0.5), add = (e, sprite) => { if (!e) return; if (sprite) pose(e, NEST, 3, 1); e.woken = true; out.push(e); };
    const spider = (id, q) => { const foot = on(q), den = perch(z, foot); add(z.spawn({ kind: 'enemy', enemy: 'twspider', id, x: den.x, y: den.y, den, foot, drops: drops(z, id, H.spider.ff, 0) })); };
    const hounds = (id, q, pack) => { for (const i of [0, 1]) { const c = i ? along(z, on(q)) : on(q); add(z.spawn({ kind: 'enemy', enemy: 'twhound', id: id + i, pack, den: c, x: c.x, y: c.y, drops: drops(z, id + i, H.hound.ff, 0) })); } };
    const nest = (id, c, n) => add(z.spawn(Object.assign({ kind: 'enemy', enemy: 'twnest', id, unique: false, silk: n, drops: drops(z, id, H.nest.ff, 0) }, c)), true);
    S.spiders.forEach((q, k) => { if (mine(q.ward)) spider('tw_mzspider' + k, q); }); S.hounds.forEach((q, k) => { if (mine(q.ward)) hounds('tw_mzhound' + k, q, k); }); S.nests.forEach((q, k) => { if (mine(q.ward)) nest('tw_mznest' + k, on(q), more.silk); });
    for (let k = 0; k < (more.spiders || 0) && spare.length; k++) spider('tw_mzwild' + k, spare.pop()); for (let k = 0; k < (more.hounds || 0) && spare.length; k++) hounds('tw_mzwildhound' + k, spare.pop(), 'w' + k);
    if (ward === 'n') { const c = { x: ZM.BROOD.x + OX + 6, y: ZM.BROOD.y }; nest('tw_mznestbrood', c, more.broodSilk); for (let k = 0; k < 3; k++) spider('tw_mzbrood' + k, { x: ZM.BROOD.x - 12 + k * 9, y: ZM.BROOD.y - 5 + k * 4 }); }
    return out;
  };
  TWL.mazeStir = (z, at, r, most) => {   // what is asleep near `at` wakes and comes
    let n = 0; for (const e of z.entities.filter((o) => o.kind === 'enemy' && !o.dead).sort((a, b) => sd(a, at) - sd(b, at))) { if (n >= most || sd(e, at) > r) break; if (e.enemy === 'twspider' && (!e.st || e.st === 'hide')) { if (!e.st) to(e, 'hide'); comeDown(z, e); z.float(e.x, e.y, 'krrr', '#c8e0a0', 0.8); n++; } else if (e.enemy === 'twhound' && !e.up) { wake(e); n++; } } return n;
  };
  // the nearest place in the same lane with room beside c for a second hound
  function along(z, c) { const seen = new Set([c.x + ',' + c.y]), q = [c]; for (const k of q) { if (Math.abs(k.x - c.x) >= 8 || Math.abs(k.y - c.y) >= 3) return k; for (const [a, b] of D4) { const n = { x: k.x + a, y: k.y + b }, key = n.x + ',' + n.y; if (!seen.has(key) && open(z, n.x, n.y)) { seen.add(key); q.push(n); } } } return c; }
  const bees = (z, m, OX) => m.put.beetles.forEach((q, k) => { const id = 'tw_beetle_tw_maze_' + k; if (!z.find(id)) z.spawn({ kind: 'twguide', id, ward: q.ward, x: q.x + OX, y: q.y }); });
  TWL.mazeFrame = (z, dt) => {
    const s = z.mz, p = z.player; if (!s || dt <= 0) return;
    if (s.last) { const k = Math.min(1, dt / 0.15), vx = (p.x - s.last.x) / dt, vy = (p.y - s.last.y) / dt; if (Math.abs(vx * dt) < 6) { s.v.x += (vx - s.v.x) * k; s.v.y += (vy - s.v.y) * k; } } s.last = { x: p.x, y: p.y };
    for (const k of ['grace', 'leapT', 'houndT', 'lingT']) if (s[k] > 0) s[k] -= dt;
    // dazed or stunned in the middle of winding up: the strike is off, and its mark goes now
    for (const e of z.entities) { if (e.kind !== 'enemy') continue; if (e.flashOff > 0) e.flashOff -= dt; if (!(e.stun > 0) || e.dead) continue; if (e.enemy === 'twspider' && e.st === 'crouch') { drop(z, e); put(e, ground(z, e, e.x, e.y)); to(e, 'over'); } else if (e.enemy === 'twhound' && (e.st === 'tell' || e.st === 'dash')) { drop(z, e); e.st = 'skid'; e.t = H.hound.skid; } }
    if ((s.beeT += dt) > 5) { s.beeT = 0; bees(z, TWL.mazeNow(), 16); }
    if (TWL.trialsFrame) TWL.trialsFrame(z, dt);
  };
  TWL.life = { MARKS, trial, goalMap, sd, open, hurt, mayHit, pose, walk, crawl, ground, put, ahead, patch, onYou, you, gap, byHand, drops, once, paid, flash };
})();
