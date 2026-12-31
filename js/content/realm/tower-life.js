// The dark tower (63): its machines and who lives in it. The maps are tower.js, the ur-ghast tower-boss.js.
// Design: docs/wiki/63-dark-tower.md, "Its rule, turned three ways" and "Who lives there"; 70, "The dark tower".
//
// HOW A THING ON THE MAP COMES TO DO SOMETHING. Furniture is entity kind `twdt` with a `what`; DT.USE[what] here gives it
// bump and tick. A red mark is touched by walking into it, by a beetle let go (DT.beetle) or by a ball knocked into it: all
// three end in DT.poke(z, x, y).
// THE THREE RULES. Trunk one: DT.touch (tower.js) takes a marked wall away; DT.builtIn shuts a golem in it. Trunk two:
// z.build, planks laid the way you face (buildFrame). Trunk three: z.changes, everything broken since you came in, and the
// chequered boxes put it back (undoFrame), oldest first, taking you along.
// KEPT IN THE SAVE: G.state.dtower = { locks: undone at the door of 5, core: the four levers are done with, tame: a weeper sits on 6 }
(function () {
  const W = G.world, RL = G.realm, DT = G.dtower, fx = W.fx, AS = W.CELL_ASPECT, hash = (a, b, c = 0) => fx.hash(a, b, c), NB = '\u00a0', log = (...a) => console.log('[tower]', ...a);
  const raw = (how) => RL.T.raw('tower', how), hp = (role) => RL.T.hp('tower', role), D2 = (ax, ay, bx, by) => W.screenDist(ax - bx, ay - by);
  const st = DT.st = () => G.state.dtower || (G.state.dtower = { locks: 0 });
  const USE = DT.USE, ZID = (n) => 'tw_dtower' + (n > 1 ? n : ''), clear = (z, a, b) => W.lineClear(z, a.x, a.y, b.x, b.y), chAt = (z, x, y) => (z.inside(x, y) ? z.tileAt(x, y).ch : '');
  const set = (z, x, y, ch) => { z.cells[y * z.w + x] = z.resolveTile(ch); }, isHole = (ch) => ch === 'o' || ch === 'D';
  const dust = (z, x, y, n, colors, glyphs) => fx.bits(z, x, y, { n: n || 12, glyphs: glyphs || '=-\'.', colors: colors || ['#b08a62', '#7a5c44'], speed: 16, life: 0.5 });
  // short ways to say the effects used all over the tower: k is how big a jolt; life is in seconds
  const wave = (z, x, y, o) => fx.wave(z, Math.round(x), Math.round(y), { r: o.r, t: o.life, color: o.color, anywhere: true }), shake = (z, k) => fx.shake(z, 1 + k * 3, 0.2 + k * 0.4);
  const jag = (z, ax, ay, bx, by, o) => { const n = Math.max(6, Math.round(W.screenDist(bx - ax, by - ay) / 3)); return fx.jag(z, Array.from({ length: n + 1 }, (q, i) => [ax + (bx - ax) * i / n, ay + (by - ay) * i / n]), { t: o.life, color: o.color }); };
  const flames = (z, cells, secs) => fx.add(z, { life: secs, draw(pen, t, k) { for (const c of cells) fx.fire(pen, c.x, c.y, t, 1.15 - k); } });
  Object.assign(DT, { wave, shake, jag });
  G.registerItem({ id: 'twdkey', name: 'a tower key', plural: 'tower keys', color: '#ff8a60', desc: 'An iron key with a square red bow. The teeth are worn nearly flat, and all the keys in here are cut the same.', meta: { cat: 'keepsakes', art: '.----.\n|[  ]|________\n|[  ]|--.-.--\'\n\'----\'  |_|' } });

  // ================================================================ balls of fire
  // DT.ball(z, { from: [x, y], to: [x, y], speed, raw, name, by, w?, h?, burn?, size?, onTurned?(ball, z) }): slow, in a straight line, and
  // where it will land is marked from the start (RL.blow). Walk into it, or press towards it when it's beside you, and it goes
  // off the way you're facing: into a creature (e.onBall), a red mark, or the planks.
  const BALL = { small: ['(@)'], mid: ['.@@.', '\'@@\''], big: ['.@@@@.', '@@@@@@', '\'@@@@\''] };
  G.registerEntityKind('twball', { layer: 4, verb: () => 'knock it aside', defaults: { solid: true, glyph: '@', color: '#ffb060', name: 'a ball of fire', desc: 'A ball of fire, coming along at about walking pace.' },
    init(e) { const s = BALL[e.size || 'mid']; e.sprite = s; e.spriteAnchor = { x: s[0].length >> 1, y: s.length >> 1 }; e.footprint = true; e.spriteColor = (c, i, j) => (hash(i, j, Math.floor(e.t * 9)) < 0.5 ? '#ffd890' : '#ff7a3c'); e.spriteBg = '#6a2210'; e.light = W.light({ radius: 3, color: '#ff8a4a', intensity: 1, flicker: 0.3 }); e.t = 0; e.fx = e.x; e.fy = e.y; },
    onBump(e, z) { DT.bat(e, z, W.facing()); },
    onTick(e, dt, z) {
      e.t += dt; e.fx += e.vx * dt; e.fy += e.vy * dt; const x = Math.round(e.fx), y = Math.round(e.fy); if (!z.inside(x, y)) { z.remove(e); return; }
      if (x !== e.x || y !== e.y) { fx.bits(z, e.x, e.y, { n: 1, glyphs: '.\'*', colors: ['#ff8a4a', '#a04a30'], speed: 3, life: 0.4 }); e.x = x; e.y = y; }
      if (!e.turned) { if (e.t >= e.life) z.remove(e); return; }
      for (const o of z.entities) if (o.kind === 'enemy' && !o.dead && Math.abs(o.x - x) < 9 && Math.abs(o.y - y) < 8 && [-1, 0, 1].some((i) => W.occupies(o, x + i, y))) { z.remove(e); DT.burst(z, x, y); if (o.onBall) o.onBall(o, z, e); else W.damageEnemy(o, hp('light') * 0.6, { src: 'ball', at: { x, y } }); return; }
      if (DT.isMark(z.tileAt(x, y)) || z.entityAt(x, y, (q) => q.kind === 'twdt' && DT.MARKED.has(q.what))) { z.remove(e); DT.burst(z, x, y); DT.poke(z, x, y); return; }
      if (z.opaqueAt(x, y) || e.t > e.life) { z.remove(e); DT.burst(z, x, y); if (e.burn) DT.burnt(z, x, y); if (e.onSpent) e.onSpent(z, x, y); }
    } });
  DT.burst = (z, x, y) => { fx.bits(z, x, y, { n: 22, glyphs: '*\'.^', colors: ['#ffd890', '#ff8a4a', '#a03a24'], speed: 26, life: 0.45 }); wave(z, x, y, { r: 9, life: 0.3, color: '#ff9a5a' }); };
  DT.bat = (e, z, dir) => { if (e.turned && e.t < 0.2) return; if (e.blow) e.blow.cancel(); e.turned = true; e.t = 0; e.life = 1.7; e.fx = e.x + dir[0] * 2; e.fy = e.y + dir[1]; e.vx = dir[0] * 44; e.vy = dir[1] * 44 / AS; z.float(e.x, e.y - 1, '!', '#ffe0a0', 0.5); fx.bits(z, e.x, e.y, { n: 8, glyphs: '\'*', colors: ['#fff0c0'], speed: 24, life: 0.2 }); log('ball turned', dir.join(',')); if (e.onTurned) e.onTurned(e, z); };
  DT.ball = (z, o) => {
    const [ax, ay] = o.from, [bx, by] = o.to, d = Math.max(1, W.screenDist(bx - ax, by - ay)), life = Math.max(0.6, d / (o.speed || 20)), w = o.w || 5, hh = o.h || 3;
    const blow = RL.blow(z, { cells: w > 7 ? RL.disc(bx, by, w / 2 + 0.6) : RL.rect(bx - (w >> 1), by - (hh >> 1), w, hh), tell: life, raw: o.raw, name: o.name, by: o.by, keep: true, knock: o.knock, color: '#a04020', onLand: (q) => { DT.burst(q, bx, by); if (o.burn) DT.burnt(q, bx, by); if (o.onLand) o.onLand(q, bx, by); } });
    return z.spawn({ kind: 'twball', id: 'tw_ball' + (DT.nb = (DT.nb || 0) + 1), x: Math.round(ax), y: Math.round(ay), vx: (bx - ax) / life, vy: (by - ay) / life, life, size: o.size, blow, burn: o.burn, by: o.by, onTurned: o.onTurned, onSpent: o.onSpent });
  };
  // planks burnt through: nine by five, back in half a minute. Only where there's a drop under them
  const BURNS = new Set(['g', 'r', 't', 'b', 'P', 'p', 'q', 'e', '=', 'R', 'n', 'h', 'i', 'B', 'a']);
  DT.burnt = (z, x, y) => {
    if (!(z.def.below || z.def.drops)) return; const cells = [], up = z.id === 'tw_dtowerx', rx = up ? 3.4 : 4.6, ry = up ? 1.7 : 2.6;   // smaller on the roof, where there are many, and mended sooner
    for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) { const a = x + i, b = y + j, ch = chAt(z, a, b); if ((i / rx) ** 2 + (j / ry) ** 2 > 1 || !BURNS.has(ch) || z.entityAt(a, b, (e) => e.solid && e.kind !== 'twball')) continue; cells.push({ x: a, y: b, ch }); }
    if (!cells.length) return;
    // a laid plank is simply gone; anything else grows back
    for (const c of cells) { set(z, c.x, c.y, c.ch === 'P' ? 'o' : 'D'); if (c.ch === 'P' && z.build) for (const k of z.build.planks) k.cells = k.cells.filter((q) => q.x !== c.x || q.y !== c.y); }
    const own = cells.filter((c) => c.ch !== 'P'); if (own.length) (z.burns = z.burns || []).push({ t: up ? 14 : 30, cells: own }); z.invalidate(); under(z);
  };
  // the floor has gone from under you
  const under = (z) => { const p = z.player; if (!z.rlCarry && isHole(chAt(z, p.x, p.y))) DT.fall(z, p.x, p.y); };

  // ================================================================ trunk one: built in
  const inGap = (e, g) => W.spriteCells(e).some((c) => g.cells.some((q) => q.x === c.x && q.y === c.y));
  DT.builtIn = (z, g) => {
    for (const e of z.entities.filter((q) => q.kind === 'enemy' && !q.dead && !q.flies)) {
      if (!inGap(e, g)) continue; if (!e.golem) { W.damageEnemy(e, e.maxHp, { src: 'wall', pierce: true }); continue; }
      const body = new Set(W.spriteCells(e).map((c) => c.y * z.w + c.x)); e.gap = g.cells.filter((c) => body.has(c.y * z.w + c.x)); for (const c of e.gap) set(z, c.x, c.y, 'v');
      z.invalidate(); if (e.arm) e.arm.cancel(); e.arm = null; e.built = true; e.sprite = DT.GOLEM.built; e.spriteAnchor = { x: 6, y: 4 }; dust(z, e.x, e.y, 26); shake(z, 0.25); log('golem built in', e.id, z.id); W.log('The wall comes back with the golem stuck in the middle of it.', 'c-good');
    }
  };
  // touch its wall again and it walks out of it
  DT.letOut = (z, x, y) => { for (const e of z.entities) if (e.built && !e.dead && sameWall(z, e, x, y)) { for (const c of e.gap) set(z, c.x, c.y, c.ch); e.built = false; e.gap = []; e.wall = 0; e.sprite = DT.GOLEM.stand; e.spriteAnchor = { x: 6, y: 5 }; e.stun = 0.8; } };
  const sameWall = (z, e, x, y) => { const seen = new Set(), q = [[x, y]], near = new Set(e.gap.map((c) => c.y * z.w + c.x)); while (q.length) { const [a, b] = q.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (b + j) * z.w + a + i; if (near.has(k)) return true; if (seen.has(k) || !z.inside(a + i, b + j) || !DT.isMark(z.tileAt(a + i, b + j))) continue; seen.add(k); q.push([a + i, b + j]); } } return false; };

  // ================================================================ trunk two: planks
  // z.build = { fx, fy: the front; planks: [{ cells: [{ x, y, ch }] }], cd, off }. It lays only when you're near the front, so you can
  // stand still and think; while it runs, the holes don't let you walk off the edge by mistake (tower.js, tile `o`)
  const PLANKS = DT.PLANKS = 17, LAY = 0.2;
  const takeUp = (z, k) => { for (const c of k.cells) if (chAt(z, c.x, c.y) === 'P') set(z, c.x, c.y, c.ch); z.invalidate(); under(z); };
  DT.builder = (z) => {
    if (z.build && !z.build.off) { z.build.off = true; log('bridge undone'); return; }
    const p = z.player; z.build = { fx: p.x, fy: p.y, planks: (z.build && z.build.planks) || [], cd: 0.2, laid: 0 }; log('builder started', z.id); W.logOnce('dt:build', 'The machine ticks and pushes the end of a plank out over the edge, the way you\'re facing.', 'c-acc');
  };
  function buildFrame(z, dt) {
    const b = z.build; if (!b) return; b.cd -= dt; if (b.cd > 0) return;
    if (b.off) { b.cd = 0.06; const k = b.planks.shift(); if (k) takeUp(z, k); else z.build = null; return; }
    b.cd = LAY; const p = z.player, on = chAt(z, p.x, p.y), [dx, dy] = W.facing(); if (z.rlCarry) return;
    if ((on !== 'P' && !isHole(on)) || isHole(chAt(z, p.x + dx, p.y + dy))) { b.fx = p.x; b.fy = p.y; }   // from firm ground, or where the planks ahead of you have been shot away
    if (D2(p.x, p.y, b.fx, b.fy) > 9) return;
    // the next plank: three columns the way you face, or two rows
    const nx = b.fx + dx * 3, ny = b.fy + dy * 2, x0 = Math.min(b.fx, nx) - (dx ? 0 : 2), x1 = Math.max(b.fx, nx) + (dx ? 0 : 2), y0 = Math.min(b.fy, ny) - (dy ? 0 : 1), y1 = Math.max(b.fy, ny) + (dy ? 0 : 1), cells = [];
    if (!z.inside(nx, ny) || z.opaqueAt(nx, ny)) return; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (isHole(chAt(z, x, y))) cells.push({ x, y, ch: 'o' });
    if (!cells.length) { if (on === 'P' && chAt(z, nx, ny) === 'P') { b.fx = nx; b.fy = ny; } return; }
    for (const c of cells) set(z, c.x, c.y, 'P'); b.planks.push({ cells }); b.laid++; b.fx = nx; b.fy = ny; z.invalidate(); fx.bits(z, nx, ny, { n: 3, glyphs: '\'-', colors: ['#e0b070'], speed: 8, life: 0.25 });
    if (b.planks.length > PLANKS) takeUp(z, b.planks.shift());
  }

  // ================================================================ trunk three: it puts it back
  // a change: { x, y, back(z), warn?(z) }. The nearest chequered box minds it; while that one is smashed, it stays as it is
  DT.change = (z, c) => { (z.changes = z.changes || []).push(Object.assign({ at: z.t }, c)); if (z.undoT == null) z.undoT = z.def.undoEvery || 7; };
  const boxFor = (z, c) => { let b = null, d = 1e9; for (const e of z.entities) if (e.what === 'undoer' && !e.stand) { const q = D2(e.x, e.y, c.x, c.y); if (q < d) { d = q; b = e; } } return b; };
  function undoFrame(z, dt) {
    const L = z.changes; if (!L || !L.length || z.asleep) return; z.undoT -= dt;
    const c = L.find((q) => { const b = boxFor(z, q); return b && !(b.smashed > 0); }); if (!c) { z.undoT = Math.max(z.undoT, 1.5); return; }
    if (z.undoT < 1.4 && !c.warned) { c.warned = true; if (c.warn) c.warn(z); boxFor(z, c).tock = 1.4; }
    if (z.undoT > 0) return; z.changes = L.filter((q) => q !== c); c.back(z); const nx = z.changes[0]; z.undoT = nx && z.t - nx.at > 4 ? (nx.warn ? 1.4 : 0.35) : z.def.undoEvery || 7;
  }
  const WALKS = new Set([ZID(9), ZID(10)]);   // step 2: on these floors the chequered boxes walk about. The ones you ride out on, higher up, stay where they are
  const TOCK = ['.-----.', '|▞▚▞▚▞|', '|▚▞▚▞▚|', '\'-----\''];
  USE.undoer = { bump(e, z) {
    if (e.stand) { W.logOnce('dt:undoshow', 'The box ticks at you, and the rail round it grows back a splinter where you leant on it.', 'muted'); return; } if (e.smashed > 0) return; e.dents = (e.dents || 0) + 1; dust(z, e.x, e.y, 8, ['#f0e8f8', '#302838'], '▚▞'); if (e.dents < 3) return;
    e.dents = 0; e.smashed = 30; e.sprite = ['.- ._  ', '|▚ ,▚\' ', '▞, ▚ ▞ ', '\'-- -\' ']; W.log('The chequered box comes apart, so for now what\'s broken stays broken.', 'c-good'); log('undoer smashed', z.id); },
    tick(e, dt, z) {
      if (e.smashed > 0) { e.smashed -= dt; if (e.smashed <= 0) { e.sprite = DT.LOOK.undoer.s; dust(z, e.x, e.y, 10, ['#f0e8f8'], '▚▞'); if (z.undoT != null) z.undoT = Math.max(z.undoT, 2); } return; }
      if (WALKS.has(z.id) && RL.step('tower') >= 2 && !(e.tock > 0)) { e.x0 = e.x0 == null ? e.x : e.x0; e.dir = e.dir || 1; const [ox, oy] = [e.x, e.y]; if (glide(e, dt, e.x0 + e.dir * 14, e.y, 4, (x, y) => W.ai.canStep(e, z, x - e.x, y - e.y)) || (e.x === ox && (e.stuck = (e.stuck || 0) + dt) > 0.6)) { e.dir = -e.dir; e.stuck = 0; } if (e.x !== ox) { e.stuck = 0; e.pace = !e.pace; e.sprite = e.pace ? [...DT.LOOK.undoer.s.slice(0, -1), '\'/---\\\''] : DT.LOOK.undoer.s; } }
      if (e.tock > 0) { e.tock -= dt; e.sprite = e.tock > 0 && Math.floor(e.tock * 8) % 2 ? TOCK : DT.LOOK.undoer.s; } } };
  // a rail of the ninth: walk into it and it breaks, from post to post
  DT.snap = (z, x, y) => {
    const ch = chAt(z, x, y), [dx, dy] = ch === '-' ? [1, 0] : [0, 1], cells = [{ x, y, ch }]; for (const s of [-1, 1]) for (let k = 1; chAt(z, x + dx * s * k, y + dy * s * k) === ch; k++) cells.push({ x: x + dx * s * k, y: y + dy * s * k, ch });
    for (const c of cells) set(z, c.x, c.y, 'q'); dust(z, x, y, 10); z.invalidate(); const from = { x: z.player.x, y: z.player.y };
    DT.change(z, { x, y, back(q) { for (const c of cells) set(q, c.x, c.y, c.ch); q.invalidate(); fx.bits(q, x, y, { n: 6, glyphs: '=-', colors: ['#f0d0a0'], speed: 6, life: 0.3 }); const p = q.player; if (!cells.some((c) => c.x === p.x && c.y === p.y)) return; const f = RL.freeNear(q, from.x, from.y); if (f) W.teleport(f.x, f.y); RL.hurt(q, { raw: raw('light'), name: 'the rail', hazard: true }); W.log('The rail hits you as it goes back to where it was.', 'c-bad'); } });
  };
  // A PIECE OF THE CEILING. Up: a charred prop holds it; knock that out and it comes down where its outline is. Down: a floor you
  // can stand on. Put back: it goes home, and whoever stands on it goes too
  const PROP = ['\\_|_/', ' |x| ', '_|_|_'], SLAB = DT.LOOK.slab.s, NEXT = { [ZID(10)]: ZID(11), [ZID(11)]: ZID(12), [ZID(12)]: 'tw_dtowerx' };
  const onSlab = (e, z) => Math.abs(z.player.x - e.x) <= 7 && Math.abs(z.player.y - e.y) <= 1;
  G.registerEntityKind('twslab', { layer: 1, remember: true, verb: (e) => (e.up ? 'knock out' : null), defaults: { solid: false, glyph: '=', color: '#c09a80', name: 'a piece of the ceiling' },
    init(e, z) { pose(e, !e.down); if (e.down) DT.change(z, homeward(e)); },
    onBump(e, z) { if (!e.up || e.fall) return; e.fall = true; dust(z, e.x, e.y, 14); W.logOnce('dt:prop', 'You knock out the prop and look up.', 'muted'); log('slab down', e.id);
      RL.blow(z, { cells: RL.rect(e.x - 7, e.y - 1, 15, 3), tell: 0.95, raw: raw('medium'), name: 'the ceiling', hazard: true, onLand: (q) => { e.fall = false; pose(e, false); shake(q, 0.3); dust(q, e.x - 5, e.y, 14); dust(q, e.x + 5, e.y, 14); for (const o of q.entities.slice()) if (o.kind === 'enemy' && !o.dead && Math.abs(o.x - e.x) < 12 && Math.abs(o.y - e.y) < 4) W.damageEnemy(o, hp('medium'), { src: 'slab' }); DT.change(q, homeward(e)); } }); },
    onTick(e, dt) { if (e.warn > 0) { e.warn -= dt; e.color = Math.floor(e.warn * 9) % 2 ? '#fff0d0' : '#c09a80'; e._rgb = W.rgb(e.color); } } });
  function pose(e, up) { e.up = up; e.sprite = up ? PROP : SLAB; e.spriteAnchor = up ? { x: 2, y: 1 } : { x: 7, y: 1 }; e.footprint = true; e.footprintBox = true; e.solid = up; e.spriteBg = up ? '#2a1a18' : '#4c3630'; e.name = up ? 'a charred prop' : 'a piece of the ceiling'; e.desc = up ? 'A charred prop holding up a piece of the ceiling, but only just.' : 'A piece of the ceiling, lying flat on the floor. If you look up, you can see the gap it came out of.'; e.color = '#c09a80'; e._rgb = W.rgb(e.color); }
  const homeward = (e) => ({ x: e.x, y: e.y, warn() { e.warn = 1.4; }, back(z) { rise(e, z); } });
  const drawSlab = (pen, x, y) => SLAB.forEach((r, j) => Array.from(r).forEach((c, i) => pen.put(x - 7 + i, y - 1 + j, c === ' ' ? NB : c, [200, 160, 130], [80, 58, 50])));
  function rise(e, z) {
    const to = NEXT[z.id], p = z.player, x = p.x, y = p.y, ride = onSlab(e, z) && !z.rlCarry, ex = e.x, ey = e.y; if (e.once) z.remove(e); else pose(e, true);
    if (!ride) { fx.add(z, { life: 0.7, layer: 'air', draw(pen, t, k) { drawSlab(pen, ex, ey - Math.round(k * k * 22)); } }); return; }
    log('lift', z.id, 'to', to); W.logOnce('dt:lift', 'The piece of ceiling you\'re standing on goes back to where it came from, and takes you with it.', 'c-acc'); const racing = !!z.esc;
    fx.add(z, { life: 0.8, layer: 'ground', draw(pen, t, k) { drawSlab(pen, ex, ey - Math.round(k * k * 26)); } });
    RL.carry(z, { path: [[x, y]], secs: 0.8, height: (k) => k * k * 26, thud: false, onEnd() { DT.going = z; DT.up = racing ? 'race' : null; if (to === 'tw_dtowerx') { DT.reached(); W.goto(to, DT.ROOF.MID.x, DT.ROOF.MID.y + 18); } else { const c = DT.landing(to, x, y); W.goto(to, c.x, c.y); } } });
  }

  // ================================================================ the four levers, and the race
  // It eats the room from the middle outwards in seventeen seconds. The four pieces of ceiling go home one after another
  // while it does. On the floor above it goes on eating. Only getting out at the top ends it (DT.reached)
  const EAT = 17, RISE = [8, 9.6, 11.2, 12.8];
  DT.reached = () => { if (!st().core) { st().core = true; log('the core is spent'); } DT.up = null; };
  USE.lever = { verb: (e) => (e.pulled ? null : 'pull'), bump(e, z) {
    if (st().core) { W.logOnce('dt:lever', 'The lever moves up and down, but the white machine it worked has gone.', 'muted'); return; } if (e.pulled) return; e.pulled = true; e.sprite = ['o  ', ' \\ ', '[=]']; wave(z, e.x, e.y, { r: 14, life: 0.5, color: '#f0ecff' });
    const left = z.entities.filter((q) => q.what === 'lever' && !q.pulled).length; log('lever', 4 - left); W.log(left ? 'One of the four straps on the white machine lets go. ' + ['', 'One strap is still holding it.', 'Two are still holding it.', 'Three are still holding it.'][left] : 'The last strap lets go. The white machine opens, and the floor starts to go into it, from the middle outwards.', left ? 'c-acc' : 'c-bad'); if (!left) race(z); } };
  function race(z) { z.esc = { t: 0, r: 0, cx: 75, cy: 39, n: 0 }; z.asleep = true; z.changes = []; z.entities.filter((e) => e.kind === 'twslab').forEach((e, i) => { e.goes = RISE[i % 4]; e.once = true; }); shake(z, 0.6); }
  function raceFrame(z, dt) {
    const E = z.esc; if (!E) return; E.t += dt;
    for (const e of z.entities.filter((q) => q.goes)) { if (!e.warned && E.t > e.goes - 2) { e.warned = true; e.warn = 2; } if (E.t > e.goes) rise(e, z); }
    if (E.t > 2.5 && E.n < 6 && Math.floor((E.t - 2.5) / 0.7) >= E.n) { const a = E.n * 1.05; E.n++; z.spawn({ kind: 'enemy', enemy: 'twweeper', id: 'tw_fed' + E.n, x: Math.round(E.cx + Math.cos(a) * 8), y: Math.round(E.cy + Math.sin(a) * 4), fed: true }); }
    const r = Math.max(0, E.t - 0.8) / (EAT - 0.8) * 74; if (r - E.r < 0.9) return; E.r = r; let any = 0; const safe = z.entities.filter((e) => e.kind === 'twslab' && !e.up);
    for (let y = 8; y <= 69; y++) for (let x = 14; x <= 135; x++) { const c = chAt(z, x, y); if (c === 'o' || c === '~' || c === 'l' || c === 'L' || c === 'F') continue; if (Math.hypot(x - E.cx, (y - E.cy) * AS) * (0.9 + 0.2 * hash(x >> 2, y >> 1, 3)) > r || safe.some((e) => Math.abs(e.x - x) <= 7 && Math.abs(e.y - y) <= 1)) continue; set(z, x, y, 'o'); any++; if (hash(x, y, 8) < 0.06) fx.bits(z, x, y, { n: 2, glyphs: '=\'.', colors: ['#f0ecff', '#8a7090'], speed: 14, life: 0.4 }); }
    if (!any) return; for (const e of z.entities.slice()) if (e.kind === 'twdt' && e.what !== 'core' && isHole(chAt(z, e.x, e.y))) z.remove(e); z.invalidate(); if (!z.rlCarry) under(z);
  }
  USE.core = { tick(e, dt, z) { if (z.esc) { e.color = Math.floor(z.t * 10) % 2 ? '#ffffff' : '#ffb0c0'; e._rgb = W.rgb(e.color); } } };

  // ================================================================ red marks from a distance
  DT.MARKED = new Set(['builder', 'layer', 'clampjaw', 'cake', 'locks']);
  DT.poke = (z, x, y) => { if (DT.isMark(z.tileAt(x, y))) { DT.touch(z, x, y); return true; } const e = z.entityAt(x, y, (q) => (q.kind === 'twdt' && DT.MARKED.has(q.what)) || q.kind === 'twclamp'); if (!e) return false; if (e.kind === 'twclamp') callClamp(z); else USE[e.what].bump(e, z, true); return true; };
  // a beetle flies straight, over holes and all, to the first red mark, and lands on it; then it walks off
  DT.beetle = (b, z, dt) => {
    if (b.onMark > 0) { b.onMark -= dt; if (b.onMark <= 0) RL.beetle.sit(b); return true; } if (b.sat) return true; const [dx, dy] = b.dir; if (!dx && !dy) { RL.beetle.sit(b); return true; }
    b.acc = (b.acc || 0) + dt * 40 / (dy ? AS : 1);
    while (b.acc >= 1 && !b.sat) {
      b.acc--; const x = b.x + dx, y = b.y + dy; if (!z.inside(x, y)) { RL.beetle.sit(b); break; }
      const busy = RL.beetle.out(z).some((q) => q !== b && q.onMark > 0 && Math.abs(q.x - x) < 8 && Math.abs(q.y - y) < 3); if (!busy && DT.poke(z, x, y)) { b.onMark = 1.2; log('beetle on a mark', x + ',' + y); break; }
      if (z.opaqueAt(x, y) || z.entityAt(x, y, (e) => e.solid && e.kind !== 'enemy')) { RL.beetle.sit(b); break; } b.x = x; b.y = y;
    } return true;
  };

  // ================================================================ furniture that does something
  USE.builder = { verb: 'touch', bump(e, z) { if (z.def.shaft) { DT.builder(z); return; } fx.add(z, { life: 2.4, draw(pen, t) { const n = Math.min(4, Math.floor(t / 0.2)), a = t > 1.6 ? Math.floor((t - 1.6) / 0.2) : 0; for (let i = a; i < n; i++) for (let k = 0; k < 3; k++) pen.put(e.x - 5 + i * 3 + k, e.y + 3, '║', [240, 200, 130], [106, 74, 44]); } }); W.logOnce('dt:buildshow', 'The machine puts four planks down in front of itself, one at a time, and takes them up again.', 'muted'); } };
  // the one on the island of storey 2: planks from its edge back to the floor in the west, three wide, for half a minute
  USE.layer = { verb: 'touch', bump(e, z, far) { if (z.lay && !z.lay.off) { z.lay.t = 30; return; } const n = z.lay ? z.lay.n : 0; z.lay = { t: 30, n, cd: 0.2 }; log('the island lays its bridge'); W.log(far ? 'The beetle comes down on the mark, and the machine starts putting planks out towards you.' : 'The machine puts its planks out again, one after another.', 'c-good'); },
    tick(e, dt, z) { const p = z.player, I = DT.ISLE; if (!z.lay && p.x > 76 && p.x < I.x0 && p.y > 21 && p.y < 30 && Math.abs(W.facing()[0])) DT.tell(z, 'isle', 'There\'s a piece of floor left out there with a chest on it. The machine beside the chest has its red mark turned towards you, but it\'s much too far away to touch.', 'c-acc'); } };
  function layFrame(z, dt) {
    const L = z.lay; if (!L) return; const I = DT.ISLE, W0 = I.x0 - 1 - 87; L.t -= dt; if (L.t < 3 && !L.said) { L.said = true; W.log('The machine ticks and starts to take its planks back in.', 'muted'); } if (L.t <= 0) L.off = true; L.cd -= dt; if (L.cd > 0) return; L.cd = 0.07;
    if (!L.off) { if (L.n >= W0) return; const x = I.x0 - 1 - L.n; L.n++; for (let y = 24; y <= 26; y++) set(z, x, y, 'P'); fx.bits(z, x, 25, { n: 3, glyphs: '\'-', colors: ['#e0b070'], speed: 8, life: 0.25 }); }
    else { if (!L.n) { z.lay = null; return; } L.n--; const x = I.x0 - 1 - L.n; for (let y = 24; y <= 26; y++) set(z, x, y, 'o'); if (!z.rlCarry) under(z); }
    z.invalidate();
  }
  USE.cake = { verb: (e) => (e.gone > 0 ? null : 'eat'), bump(e, z) { if (e.gone > 0) return; const m = G.stats().maxHp, got = Math.max(0, Math.min(m - G.state.hp, Math.round(m * 0.6))); G.state.hp += got; e.got = got; DT.eaten = got; e.gone = 4; e.sprite = ['.-----.', '|  ▪  |', '\'-----\'']; W.log('You eat the whole cake and feel a great deal better.', 'c-good'); if (got) z.float(z.player.x, z.player.y - 1, '+' + got, '#a0f0a0', 1); },
    tick(e, dt, z) { if (!(e.gone > 0)) return; e.gone -= dt; if (e.gone > 0) return; DT.eaten = 0; G.state.hp = Math.max(1, G.state.hp - e.got); e.sprite = DT.LOOK.cake.s; if (e.got) z.float(z.player.x, z.player.y - 1, '-' + e.got, '#ff9a80', 1); W.log('The whole cake is back on its plate, and there\'s none of it left inside you.', 'muted'); } };
  // the furnaces go one after another, down one row and back up the other
  USE.furnace = { tick(e, dt, z) {
    if (e.k == null) { const L = z.entities.filter((q) => q.what === 'furnace'); e.k = L.indexOf(e); e.n = L.length; e.at = z.t + 2 + e.k * 1.5; } if (z.t < e.at) return; e.at = z.t + e.n * 1.5; if (D2(e.x, e.y, z.player.x, z.player.y) > 70) return;
    const up = e.y > 50, cells = RL.rect(e.x - 6, up ? e.y - 8 : e.y + 2, 13, 6);
    RL.blow(z, { cells, tell: 1.1, raw: raw('medium'), name: 'the furnace', hazard: true, onLand: (q) => { flames(q, cells, 0.8); for (const o of q.entities.slice()) if (o.kind === 'enemy' && !o.dead && cells.some((c) => W.occupies(o, c.x, c.y))) W.damageEnemy(o, hp('light') * 0.5, { src: 'fire' }); } }); } };
  // the bench of the forge: a golem a minute until it's broken
  USE.half = { init(e) { e.next = 12; }, bump(e, z) { if (!z.def.forge) { W.logOnce('dt:half' + z.id, DT.LOOK.half.desc, 'muted'); return; } if (e.broken) return; e.dents = (e.dents || 0) + 1; dust(z, e.x, e.y, 14); if (e.dents < 6) { z.float(e.x, e.y - 2, '*', '#f0c080', 0.6); return; } e.broken = true; e.sprite = ['               ', ' _  .==.   _   ', '|_\\_|[ ]|_/_|_ ', '|___/___\\_|_/_|']; e.name = 'a broken bench'; e.desc = 'A broken bench. There won\'t be any more golems off this one.'; W.log('The bench gives way, and the golem on it falls apart into planks.', 'c-good'); log('bench broken'); },
    tick(e, dt, z) { if (e.broken || !z.def.forge) return; e.next -= dt; if (e.next > 0) return; if (z.entities.filter((q) => q.golem && !q.dead && !q.built).length >= 2) { e.next = 5; return; } e.next = 60; const g = DT.golem(z, e.x, e.y - 5); if (g) { g.engaged = true; dust(z, e.x, e.y - 4, 18); W.log('The golem on the bench sits up, has its last bolt put in, and climbs down.', 'c-bad'); } } };
  // THE DOOR ON FIVE. Four locks, and somebody has had three of them off already. A key undoes the last, any key of the four; so does
  // a golem's arm, if you're standing in front of the door when it comes down; and the climb outside goes round it
  const NEED = DT.NEED = 1, lockArt = () => { const n = st().locks; return ['╔═══╗'].concat([0, 1, 2, 3].map((i) => (i < 3 + n ? '║   ║' : '║[▪]║')), ['╚═══╝']); };
  DT.unlock = (z, how) => {
    const s = st(), e = z.entities.find((q) => q.what === 'locks'); if (!e || s.locks >= NEED) return; s.locks++; e.sprite = lockArt(); dust(z, e.x, e.y, 16, ['#ff8a60', '#c89a78'], '▪#\''); log('lock', s.locks, how);
    W.log(how === 'key' ? 'The key turns, the last lock falls off, and the whole door comes away.' : 'The golem hits the door instead of you with a BANG, and the last lock and the whole door fall off.', 'c-good'); shake(z, 0.4); z.remove(e);
  };
  USE.locks = { verb: () => (G.qty('twdkey') ? 'unlock' : null), init(e) { if (st().locks >= NEED) return false; e.sprite = lockArt(); }, bump(e, z, far) { if (!far && G.qty('twdkey')) { G.take('twdkey', 1); DT.unlock(z, 'key'); return; } W.log('You give the door a push, and it moves by about a thumb. There\'s only one lock holding it now, and that one\'s bent.', 'muted'); } };
  // chests. Zone def slowChest: seconds beside it before the lid is up; chestKey: there's a key in it. Kept open in the save
  const opened = (z) => z.data.twopen || (z.data.twopen = {}), OPEN = ['.---.', '|___|'];
  USE.chest = { verb: (e) => (e.open ? null : 'open'), init(e, z) { if (opened(z)[e.id]) { e.open = true; e.sprite = OPEN; } },
    bump(e, z) { if (e.open) { W.logOnce('dtc:' + e.id, 'You\'ve already emptied this chest.', 'muted'); return; } if (!z.def.slowChest) { openChest(e, z); return; } if (!e.lid) { e.lid = 0.01; W.log('The lid is stiff, and only comes up a little at a time.', 'muted'); } },
    tick(e, dt, z) { if (!e.lid || e.open) return; const p = z.player; if (Math.abs(p.x - e.x) > 4 || Math.abs(p.y - e.y) > 2) { e.lid = 0; return; } const a = Math.floor(e.lid * 2); e.lid += dt; if (Math.floor(e.lid * 2) !== a) z.float(e.x, e.y - 1, '.'.repeat(1 + a), '#e0b868', 0.4); if (e.lid >= z.def.slowChest) openChest(e, z); } };
  function openChest(e, z) {
    e.open = true; opened(z)[e.id] = true; e.sprite = OPEN; log('chest', e.id); if (z.def.chestKey) { G.give('twdkey', 1); W.log('In the chest there\'s a key with a square red bow.', 'c-good'); return; }
    const ff = RL.ff('tower', 'creature', 2); G.gain(ff); W.log('You open the chest. +' + G.fmt(ff) + ' fireflies, into the jar.', 'c-ff');
  }

  // broodlings, and the boxes they come out of
  const LID = ['_====_', '[\'\'\'\']', '[####]'];
  // the key of the nest stays on the floor until somebody takes it, however often you come back
  const nestKey = (z, x, y) => { if (z.find('tw_key2')) return; const at = RL.freeNear(z, x, y) || { x, y }; const k = z.spawn({ kind: 'pickup', id: 'tw_key2', x: at.x, y: at.y, item: 'twdkey', glyph: 'k', color: '#ff8a60', name: 'a key', text: 'You pick a key with a square red bow out of the straw.', light: { radius: 3, color: '#ff8a60', intensity: 0.6 } }); if (k) z.data.nestAt = [at.x, at.y]; };
  USE.nest = { bump(e, z) {
    if (!z.def.nests || e.broken) { DT.tell(z, 'nest', e.desc); return; } e.dents = (e.dents || 0) + 1; dust(z, e.x, e.y, 8, ['#c0c880', '#6a7040'], '#=\''); if (e.dents < 4) return; e.broken = true; e.sprite = [' _#  #', '#_ .#_', ' [#__ ']; e.name = 'a broken box'; e.desc = 'A broken box with nothing left in it.'; e.solid = false; e.footprint = false; e.footprintBox = false; e.layer = 0;
    const left = z.entities.filter((q) => q.what === 'nest' && !q.broken).length; log('nest broken;', left, 'left'); if (!left) { W.log('The last box comes apart, and a key falls out of the straw on to the boards.', 'c-good'); nestKey(z, e.x, e.y + 3);   // beside the box, not under it: the boxes are whole again when you come back
    } },
    tick(e, dt, z) {
      if (!z.def.nests || e.broken) return; if (e.lid > 0) { e.lid -= dt; if (e.lid > 0) return; e.sprite = DT.LOOK.nest.s; e.cd = 10; for (const [i, j] of [[-5, 0], [5, 0], [-3, 2], [3, 2]]) { const at = RL.freeNear(z, e.x + i, e.y + j); if (at) z.spawn({ kind: 'enemy', enemy: 'twbroodling', id: e.id + 'b' + (e.k = (e.k || 0) + 1), x: at.x, y: at.y }); } return; }
      e.cd = Math.max(0, (e.cd || 0) - dt); if (e.cd > 0 || D2(e.x, e.y, z.player.x, z.player.y) > 34 || !clear(z, { x: e.x, y: e.y + 2 }, z.player) || z.entities.filter((q) => q.enemy === 'twbroodling' && !q.dead).length >= 4) return; e.lid = 1; e.sprite = LID; } };

  // ================================================================ creatures
  const GO = DT.GOLEM = {
    stand: ['   .=====.   ', '   |[] []|   ', ' __|  _  |__ ', '|__|_____|__|', '|_]|=|=|=|[_|', '   |_| |_|   '],
    swingL: ['[==].=====.  ', ' \\ \\|[] []|  ', '  \\_|  _  |__', '    |_____|__', '    |=|=|=|[_', '    |_| |_|  '], swingR: ['  .=====.[==]', '  |[] []|/ / ', '__|  _  |_/  ', '__|_____|    ', '_]|=|=|=|    ', '  |_| |_|    '],
    built: ['   .=====.   ', '   |[] []|   ', ' __|  _  |__ ', '▒▒▓▒▒▓▒▒▓▒▒▓▒', '▓▒▒▓▒▒▓▒▒▓▒▒▓'],
  };
  // step 2: one that has been built in before, and has brought its wall away with it on the side it faces. It takes a while to turn
  GO.wall = { [-1]: ['▓▒▓.=====.   ', '▒▓▒|[] []|   ', '▓▒▓|  _  |__ ', '▒▓▒|_____|__|', '▓▒▓|=|=|=|[_|', '▒▓▒|_| |_|   '], 1: ['   .=====.▓▒▓', '   |[] []|▒▓▒', ' __|  _  |▓▒▓', '|__|_____|▒▓▒', '|_]|=|=|=|▓▒▓', '   |_| |_|▒▓▒'] };
  GO.swing = GO.swingL; const COL = (c) => (c === '[' || c === ']' ? '#ff8a50' : c === '=' ? '#e0b080' : '▒▓'.includes(c) ? '#a04a3e' : '#b08a62');
  // THE GOLEM. Walks at you; one arm goes right over (1.1 s) and you go thirty columns. Plated, except while its arm is over and when it's in a wall
  DT.LOOK.stack = { s: ['=(o)=(o)=', '=========', '\'-\'---\'-\''], c: '#b08a62', bg: '#33241a', flat: true, name: 'what was a golem', desc: 'What\'s left of a golem. The planks and hoops have stacked themselves in a neat pile.' };
  DT.throwYou = (z, dx, dy, cols, secs) => { const p = z.player, m = Math.hypot(dx, dy * AS) || 1; RL.carry(z, { path: [[Math.round(p.x + dx / m * cols), Math.round(p.y + dy / m * cols)]], secs: secs || 0.75, height: 4, over: false }); };
  G.registerEnemy({ id: 'twgolem', name: 'golem', glyph: 'G', color: '#b08a62', desc: 'A golem twice your height, made of planks and iron hoops, with a lamp behind each eye.', hp: hp('heavy'), atk: raw('chip'), def: 0, speed: 3.2, sight: 22, dayOk: true, drops: {}, sprite: GO.stand, spriteAnchor: { x: 6, y: 5 }, footprint: true, footprintBox: true, spriteBg: '#3a281c', spriteColor: COL, noSting: true,
    onDamage(e, n) { if (e.built) return n * 1.5; if (e.wall && !e.arm && (W.zone.player.x < e.x ? -1 : 1) === e.wall) { W.logOnce('dt:wallfront', 'The golem blocks your blow with the wall it\'s carrying.', 'muted'); return 0; } if (e.arm) return n; W.logOnce('dt:plated', 'Your blow clangs off the golem\'s iron hoops and hardly hurts it.', 'muted'); return n * 0.4; },
    onDeath(e, z) { if (e.built) { for (const c of e.gap) set(z, c.x, c.y, c.ch); z.invalidate(); } z.spawn({ kind: 'twdt', what: 'stack', id: e.id + 'stack', x: e.x, y: e.y }); dust(z, e.x, e.y - 2, 20); if (e.collar && !z.data.collar) { z.data.collarKey = true; const at = RL.freeNear(z, e.x, e.y); z.spawn({ kind: 'pickup', id: 'tw_key4', x: at.x, y: at.y, item: 'twdkey', glyph: 'k', color: '#ff8a60', name: 'a key', text: 'You pick up the key from the golem\'s collar.' }); } },
    ai(e, z, dt) {
      e.atkCd = 9; if (e.built || e.arm) return; const p = z.player; if (!e.engaged) { if (D2(e.x, e.y, p.x, p.y) < 45 && clear(z, { x: e.x, y: e.y - 3 }, p)) e.engaged = true; return; }
      if (e.wall) { const s = p.x < e.x ? -1 : 1; e.turn = s === e.wall ? 0 : (e.turn || 0) + dt; if (e.turn > 1.6) { e.turn = 0; e.wall = s; } e.sprite = GO.wall[e.wall]; e.spriteAnchor = { x: 6, y: 5 }; } e.rest = Math.max(0, (e.rest || 0) - dt); if (e.rest > 0) return; const dx = p.x - e.x, dy = p.y - (e.y - 2.5), side = Math.abs(dx) - 6, over = Math.abs(dy) - 3;
      if (!((side < 8 && over < 2) || (side < 1 && over < 4))) { W.ai.chase(e, z, dt); return; }
      const flat = side > over * AS || over < 0.5, s = Math.sign(flat ? dx : dy) || 1, cells = flat ? RL.rect(e.x + (s > 0 ? 4 : -17), e.y - 6, 14, 8) : RL.rect(e.x - 8, s > 0 ? e.y : e.y - 10, 17, 6); e.sprite = dx < 0 ? GO.swingL : GO.swingR;
      e.arm = RL.blow(z, { cells, tell: 1.1, raw: raw('heavy'), name: 'the golem', by: e, onLand: (q, how) => {
        e.arm = null; e.sprite = e.wall ? GO.wall[e.wall] : GO.stand; e.rest = 0.9; shake(q, 0.25); dust(q, flat ? e.x + s * 11 : e.x, flat ? e.y : e.y + s * 4, 18); if (cells.some((c) => q.entityAt(c.x, c.y, (o) => o.what === 'locks'))) DT.unlock(q, 'golem');
        const m = cells.find((c) => DT.isMark(q.tileAt(c.x, c.y))); if (m) DT.touch(q, m.x, m.y); if (how === 'hit') DT.throwYou(q, flat ? s : 0, flat ? 0 : s, 30); } });
    } });
  // place one where its whole body fits, near a cell
  DT.golem = (z, x, y, more) => {
    const e = z.spawn(Object.assign({ kind: 'enemy', enemy: 'twgolem', id: 'tw_golem' + (DT.ng = (DT.ng || 0) + 1), x, y, golem: true }, more || {})); if (!e) return null; let best = null, bd = 1e9;
    for (let j = -14; j <= 14; j++) for (let i = -26; i <= 26; i++) { const d = Math.abs(i) + Math.abs(j) * 2; if (d >= bd || !z.inside(x + i, y + j)) continue; e.x = x + i; e.y = y + j; if (W.ai.canStep(e, z, 0, 0) && !W.spriteCells(e).some((c) => isHole(chAt(z, c.x, c.y)) || (c.x === z.player.x && c.y === z.player.y))) { best = [x + i, y + j]; bd = d; } }
    if (!best) { z.remove(e); log('no room for a golem at', x + ',' + y, z.id); return null; } [e.x, e.y] = best; e.home = { x: e.x, y: e.y }; return e;
  };

  // THE JOINER (step 1 and on). A golem no higher than your belt, with a mallet. He sees a hole in a wall and mends it at once
  const JN = [' .=. ', '[o_o]', ' /|\\T'], JH = [' .=.T', '[o_o]', ' /|/ ']; for (const s of [JN, JH]) if (s.some((r) => r.length !== 5)) s.forEach((r, i) => { s[i] = r.slice(0, 5).padEnd(5); });
  G.registerEnemy({ id: 'twjoiner', name: 'joiner', glyph: 'j', color: '#d8b080', desc: 'A golem no higher than your belt, with a mallet in its hand and a pencil behind its ear.', hp: hp('light'), atk: 1, def: 0, speed: 3, sight: 40, dayOk: true, drops: {}, noSting: true, sprite: JN, spriteAnchor: { x: 2, y: 2 }, footprint: true, spriteBg: '#3a281c', spriteColor: (c) => (c === 'o' ? '#ff8a50' : c === 'T' ? '#e8e0d0' : '#d8b080'),
    ai(e, z, dt) {
      e.atkCd = 9; e.engaged = false; let g = null, bd = 60; for (const o of z.gone || []) { const c = o.cells[o.cells.length >> 1], d = D2(e.x, e.y, c.x, c.y); if (d < bd && clear(z, e, c)) { bd = d; g = o; } }
      if (!g) { e.tap = 0; e.sprite = JN; return; } const c = g.cells.reduce((m, q) => (D2(e.x, e.y, q.x, q.y) < D2(e.x, e.y, m.x, m.y) ? q : m)); if (D2(e.x, e.y, c.x, c.y) > 7) { glide(e, dt, c.x, c.y, 15, (x, y) => W.ai.canStep(e, z, x - e.x, y - e.y)); return; }
      e.tap = (e.tap || 0) + dt; const up = Math.floor(e.tap * 7) % 2 === 1; if (up && e.sprite !== JH) z.float(e.x, e.y - 3, 'tap', '#f0d8b0', 0.3); e.sprite = up ? JH : JN; if (e.tap < 0.6) return; e.tap = 0; e.sprite = JN; log('joiner mends', c.x + ',' + c.y); DT.back(z, g);
    } });

  // THE LITTLE WEEPER. Eyes shut: it comes along behind you. Face straight at it and they open: a small cry, and one slow ball
  const facing = DT.facing = (z, e, wide) => { const p = z.player, [a, b] = W.facing(), m = Math.hypot(a, b * AS) || 1, ux = a / m, uy = b * AS / m, dx = e.x - p.x, dy = (e.y - p.y) * AS, f = dx * ux + dy * uy; return f > 0 && Math.abs(dx * uy - dy * ux) < (wide || 3) + f * 0.06; };
  // drift towards a point at v columns a second, through the air. true: you're there
  const glide = DT.glide = (e, dt, tx, ty, v, ok) => { if (e.gx == null || Math.abs(e.gx - e.x) > 1.5 || Math.abs(e.gy - e.y) > 1.5) { e.gx = e.x; e.gy = e.y; } const dx = tx - e.gx, dy = (ty - e.gy) * AS, d = Math.hypot(dx, dy); if (d < 0.5) return true; const s = Math.min(d, v * dt), nx = e.gx + dx / d * s, ny = e.gy + dy / d * s / AS; if (ok && !ok(Math.round(nx), Math.round(ny))) return false; e.gx = nx; e.gy = ny; e.x = Math.round(nx); e.y = Math.round(ny); return false; };
  const WP = DT.WEEPER = { shut: [' .--. ', '( -- )', ' )  ( ', ' j  j '], open: [' .--. ', '( oo )', ' )()( ', ' j  j '] }, pale = (c) => (c === 'o' ? '#ff5a40' : c === '-' ? '#4a3a44' : c === 'j' ? '#c8bfae' : '#f8f4ea');
  G.registerEnemy({ id: 'twweeper', name: 'little weeper', glyph: 'w', color: '#f0eadc', desc: 'A little white weeper, about as high as your chest, floating along with its eyes shut.', hp: hp('light'), atk: 1, def: 0, speed: 3, sight: 24, dayOk: true, flies: true, grounded: true, noSting: true, drops: {}, sprite: WP.shut, spriteAnchor: { x: 3, y: 2 }, footprint: true, spriteBg: '#6a655c', spriteColor: pale,
    onDeath(e, z) { const x = e.x, y = e.y; fx.add(z, { life: 2.5, draw(pen, t, k) { for (let i = -4; i <= 4; i++) pen.put(x + i, y + 1, i % 3 ? '_' : '-', [240, 234, 220].map((v) => v * (1 - k * 0.7)), [90, 86, 80].map((v) => v * (1 - k))); } }); if (DT.onWeeper) DT.onWeeper(e, z); },
    ai(e, z, dt) {
      if (!e.onBall) e.onBall = (o) => W.damageEnemy(o, o.maxHp, { src: 'ball' }); if (z.aloft) return; const p = z.player, d = D2(e.x, e.y, p.x, p.y), see = d < 80 && clear(z, e, p), open = e.fed || (see && facing(z, e)); e.engaged = false; e.cd = Math.max(0, (e.cd == null ? 1 : e.cd) - dt); if (e.tame) return;
      e.woke = open && see ? Math.min(3, (e.woke || 0) + dt * 3) : Math.max(0, (e.woke || 0) - dt); const awake = e.woke > 0.35; if (awake !== !!e.awake) { e.awake = awake; e.sprite = awake ? WP.open : WP.shut; }
      if (e.cry > 0) { e.cry -= dt; if (e.cry <= 0 && see && !z.rlCarry) { DT.ball(z, { from: [e.x, e.y], to: [p.x, p.y], speed: 19, raw: raw('light'), name: 'the little weeper\'s fire', by: e, size: 'small', burn: !!z.def.shaft }); e.cd = e.fed ? 3.6 : 2.2; } return; }
      if (awake && see && e.cd <= 0) { e.cry = 0.6; z.float(e.x, e.y - 3, 'ooo', '#f0f4ff', 0.6); return; }
      if (e.led) return;   // the ur-ghast's: tower-boss.js moves them
      if (e.fed ? d > 9 : !awake && see && d > 11 && d < (e.far || 60)) glide(e, dt, p.x, p.y, e.fed ? 17 : 9, (x, y) => !z.opaqueAt(x, y) && !z.entities.some((o) => o !== e && o.enemy === 'twweeper' && !o.dead && Math.abs(o.x - x) < 6 && Math.abs(o.y - y) < 4));
    } });

  // THE WARDER. Out of doors, going along its path; it doesn't wait to be looked at. A cry and a second, then one ball at where
  // you'll be. Two of its own in its face and it sinks past the windows. Zone def warders: [{ path: [[x, y], ...] }]
  const WD = { shut: ['    .-----.    ', '  .\'       \'.  ', ' /  _     _  \\ ', '|  (@)   (@)  |', '|      _      |', ' \\    \' \'    / ', '  \'-._____.-\'  ', '   j  j  j j   ', '    j j  j  j  '], cry: ['    .-----.    ', '  .\'       \'.  ', ' /  _     _  \\ ', '|  (@)   (@)  |', '|    .---.    |', ' \\   |###|   / ', '  \'-.|###|.-\'  ', '   j  j  j j   ', '    j j  j  j  '] };
  const OUT = new Set(['g', 'r', 't', 'b', 'h', 'D', 'P', '=', 'O', 'R', 'o', 'F', 'p', 'q', 'e']), INSIDE = (z, x, y) => !z.def.shaft && !z.def.open && 'pqe=R'.includes(chAt(z, x, y));
  G.registerEnemy({ id: 'twwarder', name: 'warder', glyph: 'W', color: '#f4f0e6', desc: 'A big white thing the size of a horse and cart, drifting along with its eyes open.', hp: hp('elite'), atk: 1, def: 0, speed: 3, sight: 40, dayOk: true, flies: true, grounded: true, noSting: true, drops: {}, sprite: WD.shut, spriteAnchor: { x: 7, y: 5 }, footprint: true, spriteBg: '#5c5852', spriteColor: (c) => (c === '@' ? '#ff5a40' : c === '#' ? '#ff9a4a' : c === 'j' ? '#c8bfae' : '#f8f4ea'),
    onDeath(e, z) { log('warder sinks', z.id); const x = e.x, y = e.y; W.log('The warder lets out a long breath and sinks down past all the windows, looking in at each one.', 'c-good'); fx.add(z, { life: 4, anywhere: true, layer: 'air', draw(pen, t, k) { WD.shut.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ' && j > k * 6) pen.put(x - 7 + i, Math.round(y - 5 + j * (1 - k * 0.6) + k * 26), c, [248, 244, 234].map((v) => v * (1 - k * 0.8)), [92, 88, 82].map((v) => v * (1 - k * 0.8))); })); } }); (z.back = z.back || []).push({ t: 120, path: e.path, k: e.k }); },
    ai(e, z, dt) {
      if (!e.onBall) e.onBall = (o) => { o.cryT = 0; o.sprite = WD.shut; W.damageEnemy(o, Math.ceil(o.maxHp / 2), { src: 'ball', pierce: true }); }; const p = z.player; e.engaged = false; e.cd = Math.max(0, (e.cd == null ? 2 : e.cd) - dt); const d = D2(e.x, e.y, p.x, p.y), see = d < 75 && !z.rlCarry && OUT.has(chAt(z, p.x, p.y)) && !INSIDE(z, p.x, p.y) && clear(z, e, p);
      if (p.x !== e.lx || p.y !== e.ly) { e.vx = p.x - (e.lx == null ? p.x : e.lx); e.vy = p.y - (e.ly == null ? p.y : e.ly); e.lx = p.x; e.ly = p.y; e.still = 0; } else e.still = (e.still || 0) + dt;
      if (e.cryT > 0) { e.cryT -= dt; if (e.cryT > 0) return; e.sprite = WD.shut; e.cd = 3.4; if (!see) return; const go = e.still > 0.2 ? 0 : Math.min(16, d * 0.35), to = [Math.round(G.clamp(p.x + Math.sign(e.vx) * go, 1, z.w - 2)), Math.round(G.clamp(p.y + Math.sign(e.vy) * go / AS, 1, z.h - 2))]; DT.ball(z, { from: [e.x, e.y + 1], to, speed: 26, raw: raw('medium'), name: 'the warder\'s fire', by: e, w: 9, h: 5, burn: true, knock: 2 }); return; }
      if (see && d < 13 && e.cd <= 1.5) { e.cd = 3; RL.blow(z, { cells: RL.disc(p.x, p.y, 11), tell: 0.8, raw: raw('light'), name: 'the warder\'s feeler', by: e, knock: 4, style: 'ground', glyphs: 'j' }); return; }
      if (see && e.cd <= 0) { e.cryT = 1; e.sprite = WD.cry; z.float(e.x, e.y - 6, 'OOOO', '#f0f4ff', 1); wave(z, e.x, e.y, { r: 20, life: 0.8, color: '#e8f0ff' }); return; }
      const P = e.path; if (!P || !P.length) return; e.leg = e.leg || 0; if (glide(e, dt, P[e.leg][0], P[e.leg][1], see ? 5 : 11)) e.leg = (e.leg + 1) % P.length;
    } });
  const warder = (z, path, k) => { const half = String(k).endsWith('b') ? path.length >> 1 : 0; return z.spawn({ kind: 'enemy', enemy: 'twwarder', id: 'tw_ward' + k + '_' + Math.floor(z.t), x: path[half][0], y: path[half][1], path, k, leg: (half + 1) % path.length }); };   // k ending in b: the other of a pair, half a turn on

  G.registerEnemy({ id: 'twbroodling', name: 'broodling', glyph: 'b', color: '#a8b060', desc: 'A small olive-green broodling with a great many brothers and sisters.', hp: hp('light') * 0.28, atk: raw('chip') * 0.5, def: 0, speed: 5.2, attackSpeed: 0.8, sight: 20, dayOk: true, ai: 'chase', drops: {}, sprite: ['o_o', '/^\\'], spriteAnchor: { x: 1, y: 1 }, footprint: true, spriteBg: '#30331a',
    onDeath(e, z) { const x = e.x, y = e.y; fx.add(z, { life: 1.5, draw(pen, t, k) { ['\\_/', 'x_x'].forEach((r, j) => Array.from(r).forEach((c, i) => pen.put(x - 1 + i, y - 1 + j, c, [150, 160, 90].map((v) => v * (1 - k))))); } }); } });
  // BORERS. In the wood until something wakes them; then all of them at once, for a quarter of a minute. Not on stone or iron.
  // Zone def borers: { n, on: 'blow' | 'noise' }
  const STONE = new Set(['x', 'y', 'Y', 'C', 'c', 'g', 'a']);
  G.registerEnemy({ id: 'twborer', name: 'borer', glyph: '~', color: '#d8b080', desc: 'A borer as long as your finger, which was inside the wood a moment ago.', hp: hp('light') * 0.12, atk: raw('chip') * 0.3, def: 0, speed: 6, attackSpeed: 1.6, sight: 30, dayOk: true, drops: {}, noSting: true,
    ai(e, z, dt) { e.up = (e.up || 0) + dt; if (e.up > 14) { z.remove(e); return; } e.engaged = true; if (!STONE.has(chAt(z, z.player.x, z.player.y))) W.ai.chase(e, z, dt); } });
  DT.wakeBorers = (z) => {
    const B = z.def.borers, p = z.player; if (!B || z.t < (z.borerT || 0)) return; z.borerT = z.t + 22; W.log('Every plank in the room starts to tick.', 'c-bad'); log('borers', z.id);
    for (let i = 0; i < B.n; i++) { const a = i / B.n * 6.28, at = RL.freeNear(z, Math.round(p.x + Math.cos(a) * (18 + 9 * hash(i, 2, 3))), Math.round(p.y + Math.sin(a) * (9 + 5 * hash(i, 5, 3)))); if (!at || STONE.has(chAt(z, at.x, at.y))) continue; z.spawn({ kind: 'enemy', enemy: 'twborer', id: 'tw_bor' + z.t.toFixed(1) + '_' + i, x: at.x, y: at.y }); fx.bits(z, at.x, at.y, { n: 4, glyphs: '.:', colors: ['#e0c090'], speed: 6, life: 0.4 }); }
  };
  G.on('enemyHurt', (e, n, o, z) => { if (z && z.def.borers && e.enemy !== 'twborer') DT.wakeBorers(z); });
  function noiseFrame(z, dt) {   // the quiet room: a step is a creak, and creaks add up
    const p = z.player; if (!z.def.borers || z.def.borers.on !== 'noise') return; z.noise = Math.max(0, (z.noise || 0) - dt * 9); if (p.x !== z.nx || p.y !== z.ny) { if (z.nx != null) z.noise += 1; z.nx = p.x; z.ny = p.y; if (z.noise > 9) fx.bits(z, p.x + 3 - 6 * hash(p.x, p.y), p.y - 1, { n: 2, glyphs: '.:\'', colors: ['#e8c890'], speed: 5, life: 0.6 }); }
    if (z.noise > 14) W.logOnce('dt:creak', 'The floor creaks, and sawdust falls out of a plank.', 'muted'); if (z.noise > 26) { z.noise = 0; DT.wakeBorers(z); }
  }

  // THE CLAMP: jaws on a rail along the top of the shaft. It takes you home to its shelf, and from its shelf to where the stair comes up
  const JAW = { open: ['╒═╤═════╤═╕', '  │ [▪] │  ', ' /│     │\\ ', '(_/     \\_)'], shut: ['╒═╤═════╤═╕', '  │ [▪] │  ', '  │\\   /│  ', '  (_)-(_)  '] }, HOME = { x: 74, y: 31 }, START = { x: 20, y: 22 };
  G.registerEntityKind('twclamp', { layer: 4, verb: () => null, defaults: { solid: false, glyph: 'M', color: '#a8b0c0', name: 'a machine with jaws', desc: 'A machine with two jaws on a rail, big enough to pick up a barrel or a person.' }, init(e) { e.sprite = JAW.open; e.spriteAnchor = { x: 5, y: 1 }; e.footprint = true; e.spriteBg = '#262a34'; e.spriteColor = (c) => (c === '▪' ? '#ff5a40' : null); e.dir = -1; e.fx = e.x; e.wait = 0; },
    onTick(e, dt, z) {
      const p = z.player, r = RL.carried(z); if (r) { if (r.clamp) { e.x = Math.round(r.x); e.fx = e.x; } return; } if (e.click > 0) { e.click -= dt; if (e.click <= 0) borne(e, z); return; }
      e.wait = Math.max(0, e.wait - dt); if (!e.wait) { e.fx += e.dir * 11 * dt; if (e.fx < 25) { e.fx = 25; e.dir = 1; e.wait = 1.5; } if (e.fx > 114) { e.fx = 114; e.dir = -1; e.wait = 1.5; } } e.x = Math.round(e.fx); if (e.cool > 0) { e.cool -= dt; return; }
      e.by = Math.abs(p.x - e.x) < 9 && Math.abs(p.y - 14) < 5 ? (e.by || 0) + dt : 0; if (e.by > 1.4) { e.by = 0; e.click = 0.6; z.float(e.x, e.y + 3, 'click', '#d8e0f0', 0.7); } } });
  function callClamp(z) { const e = z.entities.find((q) => q.kind === 'twclamp'); if (!e || DT.going === z || RL.carried(z) || e.click > 0) return; e.fx = e.x = G.clamp(z.player.x, 25, 114); e.click = 0.6; z.float(e.x, e.y + 3, 'click', '#d8e0f0', 0.7); }
  USE.clampjaw = { verb: 'touch', bump(e, z) { if (z.def.shaft) { callClamp(z); return; } e.shutT = 0.7; e.sprite = JAW.shut; W.logOnce('dt:clampshow', 'The jaws shut with a click on nothing at all, and open again.', 'muted'); }, tick(e, dt) { if (e.shutT > 0) { e.shutT -= dt; if (e.shutT <= 0) e.sprite = JAW.open; } } };
  function borne(e, z) {
    const p = z.player, shelf = D2(p.x, p.y, HOME.x, HOME.y) < 24; if (!shelf && !(Math.abs(p.x - e.x) < 12 && p.y < 20)) return; const home = shelf ? START : HOME; W.logOnce('dt:clamp', 'The jaws pick you up round the middle like a parcel and carry you off.', 'c-acc'); log('clamp takes you to', home.x + ',' + home.y);
    const path = [[p.x, 14], [home.x, 14], [home.x, home.y]], len = Math.abs(p.y - 14) * AS + Math.abs(home.x - p.x) + (home.y - 14) * AS;
    if (RL.carry(z, { path, secs: Math.max(1.5, len / 24), height: () => 0, thud: false, view(pen, x, y) { for (let j = 12; j < y - 2; j++) pen.put(x, j, '│', [150, 156, 170]); JAW.shut.forEach((s, j) => Array.from(s).forEach((c, i) => { if (c !== ' ' && !(j === 3 && i === 5)) pen.put(x - 5 + i, y - 3 + j, c, c === '▪' ? [255, 90, 64] : [180, 190, 208], [38, 42, 52]); })); }, onEnd() { e.cool = 5; } })) RL.carried(z).clamp = true;
  }

  // THE ONE IN THE TANK, drawn, not a creature: nobody can fight it. When the pane goes, four seconds of sea come through the
  // drain and down the missing quarter, and take whatever is loose. Afterwards it is outside, until the pane goes again
  const TK = { x0: 53, y0: 19, x1: 120, y1: 42 }, FLOW = (x, y) => (y >= 27 && y <= 34 && x >= 28 && x <= 52 ? (x > 39 ? [-1, 0] : y < 33 ? [-1, 1] : [0, 1]) : Math.abs(x - 34) < 17 && y > 24 && y < 48 ? [Math.sign(34 - x), 1] : null);
  function squid(z) {
    const s = z.squid = { out: 0 }; fx.add(z, { life: 1e9, layer: 'ground', draw(pen, t) {
      const a = z.t * 0.22, out = s.out, k = Math.min(1, out), ix = 86 + Math.cos(a) * 19, iy = 30 + Math.sin(a) * 4, x = ix + (36 - ix) * k, y = iy + (39 - iy) * k, sc = 1 - 0.45 * k, ok = (i, j) => (out ? !z.opaqueAt(i, j) : i > TK.x0 && i < TK.x1 && j >= TK.y0 && j < TK.y1);
      for (let n = 0; n < 9; n++) { const b = n / 9 * 6.283 + a * 1.4; for (let q = 4; q < 20 * sc; q++) { const w = b + Math.sin(z.t * 1.1 + n * 2 - q * 0.22) * 0.5, i = Math.round(x + Math.cos(w) * q), j = Math.round(y + Math.sin(w) * q * 0.5); if (ok(i, j)) pen.put(i, j, q % 3 ? '~' : 'o', [150, 90 + q * 3, 170], [40, 26, 58]); } }
      for (let j = -4; j <= 4; j++) for (let i = -9; i <= 9; i++) if ((i / (9 * sc)) ** 2 + (j / (4 * sc)) ** 2 <= 1 && ok(Math.round(x + i), Math.round(y + j))) pen.put(Math.round(x + i), Math.round(y + j), hash(i, j, 2) < 0.2 ? '.' : NB, [180, 120, 200], [74, 44, 96]);
      (out > 1 ? ['.---.', '| - |', '\'---\''] : ['.---.', z.player.x < x ? '|@  |' : '|  @|', '\'---\'']).forEach((r, j) => Array.from(r).forEach((c, i) => pen.put(Math.round(x - 2 + i), Math.round(y - 1 + j), c === ' ' ? NB : c, c === '@' ? [20, 10, 20] : [240, 230, 190], c === '@' ? [230, 214, 150] : [120, 106, 70])));
    } });
  }
  DT.touched = (z) => { if (z.def.storey !== 3 || !z.squid) return; if (z.squid.out) { z.squid.out = 0; z.squid.going = false; W.log('The thing from the tank goes back in without looking at you.', 'muted'); return; } z.sea = 4; z.squid.going = true; W.log('The sea comes pouring into the room.', 'c-bad'); log('sea'); };
  function seaFrame(z, dt) {
    if (z.squid && z.squid.going) z.squid.out = Math.min(2, z.squid.out + dt * 0.5); if (!(z.sea > 0)) return; const p = z.player;
    if (z.sea === 4) { shake(z, 0.5); fx.add(z, { life: 4.2, draw(pen, t) { const reach = t * 30, dry = Math.max(0, t - 3.4) * 60; for (let y = 25; y <= 47; y++) for (let x = 18; x <= 52; x++) { if (!FLOW(x, y) || z.opaqueAt(x, y)) continue; const d = (52 - x) + Math.max(0, y - 34) * 2; if (d <= reach && d >= dry) pen.put(x, y, hash(x + Math.floor(t * 22), y, 1) < 0.4 ? '≈' : '~', [170, 214, 236], [30 + 20 * hash(x, y, 4), 66, 96]); } } }); }
    z.sea -= dt; const go = (4 - z.sea) * 30, wet = (x, y) => (52 - x) + Math.max(0, y - 34) * 2 <= go; z.seaA = (z.seaA || 0) + dt * 24;
    while (z.seaA >= 1) {
      z.seaA--; const f = wet(p.x, p.y) && FLOW(p.x, p.y); if (f && !z.rlCarry) { const x = p.x + f[0], y = p.y + (Math.floor(z.t * 24) % 2 ? f[1] : 0); if (!z.tileSolid(x, y) && !z.entityAt(x, y, (e) => e.solid)) { W.teleport(x, y); if (isHole(chAt(z, x, y))) { W.log('The sea goes down through the hole in the floor and takes you with it.', 'c-bad'); DT.fall(z, x, y); return; } } }
      for (const e of z.entities.slice()) if (e.golem && !e.dead) { const q = wet(e.x, e.y) && FLOW(e.x, e.y); if (!q) continue; if (e.arm) { e.arm.cancel(); e.arm = null; } e.stun = 0.5; e.x += q[0]; if (Math.floor(z.t * 24) % 2) e.y += q[1]; if (e.y > 45) { W.log('The golem comes apart at the edge, and most of it goes down the hole.', 'c-good'); log('golem washed out'); z.data.washed = G.state.playTime; z.washed = true; W.damageEnemy(e, 1e9, { src: 'sea' }); } }
    }
  }

  // OVER AND BACK: somebody else's bridge, going home and coming again. Stand on it and go where it goes. The boxes keep it moving:
  // smash them both and it stops where it is
  const OB = { x0: 36, x1: 82, n: 24 };
  function drawBridge(z, b) { for (let y = 23; y <= 25; y++) for (let x = OB.x0; x <= OB.x1; x++) set(z, x, y, x >= b.at && x < b.at + OB.n ? 'b' : 'o'); z.invalidate(); }
  function bridgeFrame(z, dt) {
    if (z.id !== 'tw_dtowerb5') return; const last = OB.x1 - OB.n + 1; if (!z.ride) { z.ride = { at: last, dir: -1, wait: 1.5, a: 0 }; drawBridge(z, z.ride); } const b = z.ride; if (!z.entities.some((e) => e.what === 'undoer' && !(e.smashed > 0))) return;
    if (b.wait > 0) { b.wait -= dt; return; } b.a += dt * 13; if (b.a < 1) return; b.a--; const p = z.player, on = chAt(z, p.x, p.y) === 'b' && p.x >= OB.x0 && p.x <= OB.x1, was = b.at; b.at = G.clamp(b.at + b.dir, OB.x0, last); if (b.at === was) return; const d = b.at - was; if (b.at === OB.x0 || b.at === last) { b.dir = -b.dir; b.wait = 2.2; }
    drawBridge(z, b); if (on && !z.rlCarry) { if (chAt(z, p.x + d, p.y) === 'b') W.teleport(p.x + d, p.y); under(z); }
  }

  // ================================================================ a storey wakes up
  const little = (z, id, x, y, more) => z.spawn(Object.assign({ kind: 'enemy', enemy: 'twweeper', id, x, y }, more || {}));
  const POP = {
    [ZID(1)]: (z) => DT.golem(z, 118, 60), [ZID(2)]: (z) => { DT.golem(z, 83, 44); DT.golem(z, 102, 62); }, [ZID(3)]: (z) => { squid(z); const ago = G.state.playTime - (z.data.washed == null ? -1e9 : z.data.washed); if (ago >= 0 && ago < 1200) { z.washed = true; return; } DT.golem(z, 34, 30); },
    tw_dtowerb2: (z) => { if (z.data.nestAt) nestKey(z, ...z.data.nestAt); },
    tw_dtowerb4: (z) => { if (z.data.collar) return; if (z.data.collarKey) { if (!z.find('tw_key4')) { const at = RL.freeNear(z, 66, 93); z.spawn({ kind: 'pickup', id: 'tw_key4', x: at.x, y: at.y, item: 'twdkey', glyph: 'k', color: '#ff8a60', name: 'a key', text: 'You pick up the key from the golem\'s collar.' }); } return; } DT.golem(z, 66, 93, { collar: true, more: 1.7 }); }, [ZID(9)]: (z) => { little(z, 'tw_w1', 96, 24); little(z, 'tw_w2', 120, 52); },
  };
  const JOINERS = { 1: [[60, 40]], 2: [[45, 24], [84, 60]] };
  DT.enter = (z) => {
    DT.going = null; if (DT.eaten) { G.state.hp = Math.max(1, G.state.hp - DT.eaten); DT.eaten = 0; W.log('The cake has gone back to its plate upstairs, and there\'s none of it left inside you.', 'muted'); }
    air(z); if (POP[z.id]) POP[z.id](z); for (const e of z.entities) if (e.more) { e.maxHp = Math.round(e.maxHp * e.more); e.hp = e.maxHp; } (z.def.warders || []).forEach((path, k) => { warder(z, path, k); if (RL.step('tower') >= 1) warder(z, path, k + 'b'); });
    if (RL.step('tower') >= 1) for (const [x, y] of JOINERS[z.def.storey] || []) if (z.id === ZID(z.def.storey)) { const at = RL.freeNear(z, x, y); if (at) z.spawn({ kind: 'enemy', enemy: 'twjoiner', id: 'tw_join' + x, x: at.x, y: at.y }); }
    if (RL.step('tower') >= 2 && z.def.storey <= 5) { const q = z.entities.filter((e) => e.golem && !e.collar)[0]; if (q) { q.wall = -1; q.name = 'golem with a wall'; log('a golem carries its wall', z.id); } } const up = DT.up; DT.up = null;
    if (z.id === ZID(11)) z.asleep = !st().core; if (z.id === ZID(12)) RL.wakeAt(z, 62, 20); if (z.id === ZID(12) && up === 'race') { z.esc = { t: 0, r: 0, cx: 79, cy: 50, n: 0 }; z.asleep = true; }
    if (z.id === ZID(6)) { if (st().tame) little(z, 'tw_tame', 164, 39, { tame: true }); else if (DT.trail) { const p = z.player, at = RL.freeNear(z, p.x - 8, p.y); little(z, 'tw_trail', at.x, at.y, { far: 90 }); } } DT.trail = false;
  };
  // the first hole you come to on a storey stops you at its edge, once. Lean on it half a second and you go; after that it's up to you
  const edges = () => st().edges || (st().edges = {});
  DT.shy = (z) => !(z.edgeOk || z.esc || z.sea > 0 || z.def.open || z.id === 'tw_dtowerx' || !z.id.startsWith('tw_dtower') || edges()[z.id]);
  function edgeFrame(z, dt) {
    if (!z.def.realm || z.def.realm !== 'tower' || !DT.shy(z) || z.rlCarry) return; const p = z.player, [dx, dy] = W.facing(); if (!isHole(chAt(z, p.x + Math.sign(dx), p.y + Math.sign(dy)))) { z.edgeT = 0; return; } if (!z.edgeSaid) { z.edgeSaid = true; W.log('You stop with your toes over the edge, a whole storey up.', 'c-bad'); }
    z.edgeT = (z.edgeT || 0) + dt; if (z.edgeT > 0.6) { z.edgeOk = true; edges()[z.id] = 1; log('knows the edge', z.id); }
  }
  DT.life = (z, dt) => {
    if (z.dying) return; edgeFrame(z, dt); const p = z.player;
    for (const b of (z.burns || []).slice()) { b.t -= dt; if (b.t > 0) continue; z.burns = z.burns.filter((o) => o !== b); for (const c of b.cells) if (chAt(z, c.x, c.y) === 'D') set(z, c.x, c.y, c.ch); z.invalidate(); }
    for (const b of (z.back || []).slice()) { b.t -= dt; if (b.t <= 0) { z.back = z.back.filter((o) => o !== b); warder(z, b.path, b.k); } }
    for (const f of [buildFrame, layFrame, undoFrame, raceFrame, seaFrame, bridgeFrame, noiseFrame]) { f(z, dt); if (W.zone !== z || DT.fell) return; }
    if (z.id === ZID(7)) DT.trail = z.entities.some((e) => e.enemy === 'twweeper' && !e.dead && !e.awake && D2(e.x, e.y, p.x, p.y) < 22);
    if (z.id === ZID(6)) for (const e of z.entities) if (e.enemy === 'twweeper' && !e.dead && !e.tame && !e.awake && D2(e.x, e.y, 164, 40) < 11) { e.tame = true; e.x = 164; e.y = 39; st().tame = true; W.log('The little weeper gets up on the stand with its eyes shut, and stays there.', 'c-good'); log('tame'); }
    if (z.id === 'tw_dtowerb4' && !z.data.collar) for (const e of z.entities) if (e.built && e.collar && Math.abs(p.x - e.x) < 9 && Math.abs(p.y - e.y) < 7) { e.collar = false; z.data.collar = true; G.give('twdkey', 1); W.log('You take the key off the golem\'s collar while it watches you.', 'c-good'); }
  };
  // THE AIR OF A STOREY. Low down, the works show red through the seams of the boards; from three up the light comes in at the
  // windows, grey, green and then violet; from nine up, cloud goes over the floor
  function air(z) {
    const n = z.def.storey, A = DT.AIR[n]; if (!A) return; const tint = A[2] && W.rgb(A[2]), far = A[3], ox = z.id === ZID(6) || z.id === ZID(9) ? 46 : 0, cells = new Map();
    if (tint && !z.id.includes('towerb')) for (let y = 8; y < 70; y++) for (let x = 14 + ox; x < 136 + ox; x++) { if (z.tileAt(x, y).ch !== 'O') continue; const sy = y < 10 ? 1 : y > 67 ? -1 : 0, sx = sy ? 0 : x < 20 + ox ? 1 : -1, m = far * (sx ? 1.8 : 1); for (let k = 1; k <= m; k++) { const a = x + sx * k + (sy ? Math.round(k * 0.7) : 0), b = y + sy * k + (sx ? Math.round(k * 0.2) : 0); if (z.inside(a, b) && !z.opaqueAt(a, b)) cells.set(b * z.w + a, Math.max(cells.get(b * z.w + a) || 0, 0.42 * (1 - k / (m + 1)))); } }
    const L = [...cells].map(([i, a]) => [i % z.w, Math.floor(i / z.w), a]);
    fx.add(z, { life: 1e9, layer: 'ground', draw(pen, t) {
      const p = z.player, x0 = Math.max(0, p.x - 68), x1 = Math.min(z.w - 1, p.x + 68), y0 = Math.max(0, p.y - 25), y1 = Math.min(z.h - 1, p.y + 25);
      for (const [x, y, a] of L) if (x > x0 && x < x1 && y > y0 && y < y1) pen.mix(x, y, tint, a * (0.9 + 0.1 * Math.sin(t * 0.7 + x * 0.1)), true);
      // the broken edge of every hole: a lit lip where the boards end, and dark straight under it
      for (let y = Math.max(1, y0); y <= y1; y++) for (let x = Math.max(1, x0); x <= Math.min(z.w - 2, x1); x++) { if (!isHole(chAt(z, x, y))) continue; if (n >= 9) pen.mix(x, y, [4, 2, 6], 0.4, true); if (!isHole(chAt(z, x, y - 1)) && !z.opaqueAt(x, y - 1)) pen.put(x, y, '▀', hash(x >> 1, y, 4) < 0.3 ? [120, 84, 70] : [190, 138, 108], [6, 3, 6]); else if (!isHole(chAt(z, x - 1, y)) && !z.opaqueAt(x - 1, y)) pen.put(x, y, '▌', [140, 100, 80], [6, 3, 6]); else if (!isHole(chAt(z, x + 1, y)) && !z.opaqueAt(x + 1, y)) pen.put(x, y, '▐', [140, 100, 80], [6, 3, 6]); else if (!isHole(chAt(z, x, y - 2)) && !z.opaqueAt(x, y - 2)) pen.mix(x, y, [4, 2, 5], 0.8, true); }
      if (n <= 2) for (let y = y0; y <= y1; y++) if (y % 3 === 0) for (let x = x0; x <= x1; x++) { const a = Math.sin(x * 0.07 - t * 0.9) * Math.sin(y * 0.4 + t * 0.35); if (a > 0.45 && z.tileAt(x, y).ch === 'e') pen.mix(x, y, [200, 60, 36], (a - 0.4) * 0.6, true); }
      if (n >= 9) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const a = Math.sin((x - t * 9) * 0.035 + Math.sin(y * 0.16) * 1.4) + Math.sin((x - t * 9) * 0.021 - y * 0.11); if (a > 0.95) pen.mix(x, y, n >= 12 ? [170, 130, 210] : [130, 96, 176], Math.min(0.3, (a - 0.95) * 0.34), true); }
    } });
  }
  // for the pictures only: a golem that stands and does nothing
  G.registerEntityKind('twgolemlook', { layer: 3, verb: () => null, defaults: { solid: true, glyph: 'G', color: '#b08a62', name: 'a golem', desc: 'A golem twice your height, made of planks and iron hoops, with a lamp behind each eye.' }, init(e) { const s = GO[e.pose || 'stand']; e.sprite = s; e.spriteAnchor = { x: 6, y: s.length - 1 }; e.footprint = true; e.spriteBg = '#3a281c'; e.spriteColor = COL; } });
  DT.buildIn = (z, x, y) => { for (let j = y - 1; j <= y; j++) for (let i = x - 6; i <= x + 6; i++) set(z, i, j, 'v'); z.invalidate(); return z.spawn({ kind: 'twgolemlook', x, y, pose: 'built' }); };
})();
