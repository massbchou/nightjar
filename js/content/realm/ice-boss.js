// The glacier, the ice palace and the snow queen (67): the snow queen. Design: docs/wiki/67-ice-palace.md; how it plugs in: 71-realm-build.md.
//
// THE FIGHT IN SHORT. A ring of blocks goes round her with one gap in it, and the gap keeps to her far side from you. It runs
// ahead of you, so chasing it never gets there; cut back and it runs on into you, and stops dead (LAG, STARE). Dropping from
// the air she cracks the slab of ice she lands on, and goes through a cracked one: you choose where, she goes down first, and
// you can jump after her and come down on her. Past a mark of her health (one a floor) nothing she lands on holds.
// Each floor answers her the way it was got through: slide into the ring, swing the light under her, strike down from a ledge.
//
// z.queen (q): { e, s: her room, x, y: her middle in cells of the map (fractions), up: rows off the ground, st, t, ring: is it
// up, ga: where the gap is (angle), dir: which way it's running, blocks: [7 x { st: 'ring' | 'out' | 'gone' | 'smashed', till }] }
(function () {
  const W = G.world, I = G.ice, RL = G.realm, AS = W.CELL_ASPECT, Q = I.queen = {}, { hash, fade, mix, strokeOf } = W.fx, TAU = Math.PI * 2;
  const N = Q.N = {
    R: 18, WALL: 3.4,                    // the ring's middle, and half its thickness, in columns
    SLOW: { turn: 1.1, every: 6, stay: 2.6, most: 25, first: 6 },   // until you've been inside once (q.met): how fast the gap goes; every so many seconds it comes round to you and stays so long; for no longer than `most`; seconds before she does anything
    TURN: 2.6, LEAD: 0.9, LAG: 0.6, STARE: 0.85, BOLT: 5,   // the gap: radians a second, how far ahead of you it aims, seconds to change its mind, how long it stops dead, how fast it's off again (and WARY: how long before it can be fooled again)
    THINK: [1.7, 2.8], GLIDE: 7, INSIDE: 0.6, OPEN: 1.3, ENOUGH: 0.07, WARY: 6,
    RISE: 0.6, FOLLOW: [1.1, 1.7], SHADOW: 19, DROP: 24, TELL: 0.95,
    BEAM: { len: 42, half: 0.24, tell: 1.1, secs: 3, turn: 0.5, last: 0.5, every: 0.8, slick: 14 },
    CRYSTAL: { every: 1, tell: 0.6, life: 11, gone: 12 }, WIDE: { r: 31, tell: 1.2 }, SHOVE: { long: 24, tell: 0.7 },
    LAST: [3.2, 1.8], WAIT: 7, DAZED: 3, COLLAPSE: 10, CRUSH: 1.5, CRUSHR: 13,
    HP: 1.7, MARK: [0.84, 0.68, 0.51, 0.34], PASTMARK: 0.05,   // HP: times the table's health for a boss, so that a careful player is at it for about two minutes; the last third is for the hall
  };
  const ROSE = [255, 122, 160], LIME = [206, 240, 110];   // LIME is what helps you: the ends of the true gap, a slab that will go (ice-fx.js has it too). ROSE is hers: the way her breath will turn, the threads in the hall
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const raw = (z, how) => RL.T.raw('ice', how) * z.queen.mul, polar = (q, x, y) => ({ a: Math.atan2((y - q.y) * AS, x - q.x), d: Math.hypot(x - q.x, (y - q.y) * AS) });
  const inRing = (q) => q.blocks.filter((b) => b.st === 'ring'), gapHalf = (q) => Math.PI - Math.min(6, inRing(q).length) * Math.PI / 8;
  const mine = (z) => I.roomAt(z.player.y) === z.queen.s && !z.falling, grounded = (q) => !q.up && q.st !== 'shadow' && q.st !== 'stop';
  // her cold makes the floor hard right round her: you can stand and hit her without going through it
  I.herFloor = (z, x, y) => { const q = z.queen; return !!q && grounded(q) && I.roomAt(y) === q.s && polar(q, x, y).d < N.R - 2; };
  I.fighting = (z) => !!(z.queen && z.queen.awake);
  Q.gapHalf = gapHalf; Q.polar = polar; Q.grounded = grounded;

  // ================================================================ how she looks
  // crown, face, hair to her waist, dress. Each letter of INK says how that cell is painted
  const ART = ['    ▲│▲│▲    ', '    ◆═◆═◆    ', '   /(o o)\\   ', '   ││ - ││   ', '   │/:::\\│   ', '  ▗╲:::::╱▖  ', '  │ \\:::/ │  ', '    /:::\\    ', '   /:::::\\   ', '  /::·:·::\\  ', ' /:·:::::·:\\ ', '/:::·:::·:::\\'];
  const INK = ['    ccccc    ', '    rrrrr    ', '   hfefefh   ', '   hhfffhh   ', '   hdddddh   ', '  hdddddddh  ', '  h ddddd h  ', '    ddddd    ', '   ddddddd   ', '  ddddddddd  ', ' ddddddddddd ', 'ddddddddddddd'];
  const PAINT = { c: [[255, 255, 255], [44, 60, 124]], r: [[40, 60, 130], [222, 234, 255]], h: [[84, 112, 230], [18, 28, 100]], f: [[60, 70, 120], [236, 242, 255]], e: [[40, 60, 140], [236, 242, 255]], d: [[120, 150, 246], [26, 44, 130]] };
  const BLOCK = ['▛▀▀▀▀▀▀▀▜', '▌ ░  ░░ ▐', '▌░░  ░  ▐', '▙▄▄▄▄▄▄▄▟'], TOPROW = 7;   // TOPROW: rows from her middle up to the top of the crown
  const onScreen = (z, x, y) => Math.abs(x - z.player.x) < 140 && Math.abs(y - z.player.y) < 60;
  Q.block = (pen, x, y, k = 1) => BLOCK.forEach((r, j) => Array.from(r).forEach((c, i) => pen.put(x - 4 + i, y - 2 + j, c, fade([226, 246, 255], 0.4 + 0.6 * k), fade([[112, 182, 222], [70, 132, 182], [52, 106, 156], [36, 80, 128]][j], 0.4 + 0.6 * k))));
  // a flower of frost, out from where she stands, as big as she has had time for: six arms with their branches
  function frost(pen, z, q) {
    const r = q.frost; if (r < 3) return; const cx = Math.round(q.x), cy = Math.round(q.y) + 3, p = z.player, h = Math.ceil(r / AS);
    for (let y = Math.max(-h, p.y - 27 - cy); y <= Math.min(h, p.y + 27 - cy); y++) for (let x = Math.max(-r, p.x - 70 - cx) | 0; x <= Math.min(r, p.x + 70 - cx); x++) {
      const d = Math.hypot(x, y * AS); if (d > r) continue; const t = z.tileAt(cx + x, cy + y); if (t.hole || t.pillar || t.opaque) continue;
      const a = Math.atan2(y * AS, x) - 0.26, k = Math.round(a / (Math.PI / 3)), b = a - k * Math.PI / 3, along = d * Math.cos(b), off = d * Math.sin(b), e = Math.min(1, (r - d) / 5), arm = Math.abs(off) < 0.95, side = Math.abs(off) < Math.min(9, along * 0.5) && (((along - Math.abs(off) * 0.9) % 8) + 8) % 8 < 1.15;
      pen.glow(cx + x, cy + y, [150, 186, 255], 0.16 * e * (1 - d / (r + 8)));
      if (arm || side) { const g = k * Math.PI / 3 + 0.26 + (arm ? 0 : Math.sign(off) * 0.85); pen.put(cx + x, cy + y, d > r - 2 ? '*' : strokeOf(Math.cos(g), Math.sin(g) / AS), fade([222, 236, 255], (arm ? 0.4 : 0.25) + 0.6 * e), arm ? mix([40, 52, 96], [92, 118, 184], e * (1 - d / (r + 6))) : null); }
      else if (hash(cx + x, cy + y, 8) < 0.05 * e) pen.put(cx + x, cy + y, '·', [200, 216, 250]);
    }
  }
  function body(pen, q, clear) {
    const x0 = Math.round(q.x) - 6, y0 = Math.round(q.y - (q.up || 0)) - TOPROW;
    if (!clear) for (let j = 5; j < 13; j++) { const w = 6 + Math.round((j - 4) * 0.9); for (let i = -w; i <= w; i++) { const k = 1 - Math.abs(i) / (w + 1); pen.put(x0 + 6 + i + Math.round(Math.sin(q.t2 * 2 + j / 2) * 0.8), y0 + j, hash(i, j, Math.floor(q.t2 * 3)) < 0.12 ? '*' : '▒', fade([150, 176, 250], 0.35 + 0.4 * k), fade([44, 58, 130], 0.5 + 0.5 * k)); } }   // the cloak
    if (q.seventh !== false) for (let i = -5; i <= 5; i++) pen.put(x0 + 6 + i, y0 + 12, Math.abs(i) === 5 ? (i < 0 ? '▙' : '▟') : '▄', [226, 246, 255], [62, 122, 172]);
    ART.forEach((r, j) => Array.from(r).forEach((c, i) => { const p = PAINT[INK[j][i]]; if (!p) return; const g = clear && 11 - j < clear * 12; pen.put(x0 + i, y0 + j, g && c === ':' ? '░' : c, g ? [240, 250, 255] : p[0], g ? [104, 150, 196] : p[1]); }));
  }
  // one cell of her, for the floor above to show her through the ice (ice-fx.js): [glyph, colour, background, 'her'], or null
  Q.cell = (z, x, y) => { const q = z.queen; if (!q || !grounded(q)) return null; const i = x - Math.round(q.x) + 6, j = y - Math.round(q.y) + TOPROW; if (i < 0 || j < 0 || i > 12 || j > 11) return null; const p = PAINT[INK[j][i]]; return p ? [ART[j][i], p[0], p[1], 'her'] : null; };
  // from step 1 there's a second gap, one block wide, on your side of her, and it isn't one: the block is there, dull, and comes up
  // as you step in. It never stops moving. The true one is the one that hesitates when it's caught (stare)
  const FALSE = 0.4, fakeAt = (z, q) => (q.step >= 1 && q.met && !q.final && inRing(q).length >= 3 && !(q.clak > z.t) ? wrap(q.ga + Math.PI + 0.8 * Math.sin(z.t * 1.3)) : null), inFake = (z, q, a) => { const f = fakeAt(z, q); return f != null && Math.abs(wrap(a - f)) < FALSE; };
  // how far that block has come up, 0 to 1: all the way before you can touch it
  const fakeFrame = (z, q, dt) => { const f = fakeAt(z, q), p = z.player, o = polar(q, p.x, p.y), near = f != null && mine(z) && o.d < N.R + 17 && Math.abs(wrap(o.a - f)) < 0.75; q.fk = clamp((q.fk || 0) + (near ? 5 : -2) * dt, 0, 1); };
  Q.fakeAt = fakeAt;
  const slots = (q) => { const h = gapHalf(q); return inRing(q).slice(0, 6).map((b, i) => ({ b, a: q.ga + h + (i + 0.5) * Math.PI / 4 })); };
  const spot = (q, a, r) => ({ x: Math.round(q.x + Math.cos(a) * r), y: Math.round(q.y + Math.sin(a) * r / AS) });
  Q.draw = (pen, q, z) => {
    q.t2 = (q.t2 || 0) + 1 / 60; if (!onScreen(z, q.x, q.y)) return;
    const R = N.R * (q.r || 1);
    if (q.st === 'shadow' || q.st === 'stop' || q.st === 'rise') {   // only her shadow, and frost coming down in it
      const k = q.st === 'rise' ? Math.min(1, q.t / N.RISE) : 1, r = q.st === 'stop' ? 11 - 6 * Math.min(1, q.t / N.TELL) : 7 + 4 * k;   // it draws in as she comes down, and the mark shows round it
       for (let y = -6; y <= 6; y++) for (let x = -11; x <= 11; x++) { const d = Math.hypot(x, y * AS); if (d > r) continue; const X = Math.round(q.x) + x, Y = Math.round(q.y) + y; pen.put(X, Y, hash(X, Y - Math.floor(q.t2 * 9), 2) < 0.09 ? '*' : d > r - 1.6 ? '∙' : ' ', [226, 236, 255], [6, 7, 22]); }
      if (q.st !== 'rise') return;
    }
    const dull = q.st === 'swell' ? 0.35 : 1, rise = Math.round(q.up || 0), shake = q.stare > 0 ? Math.round(Math.sin(q.t2 * 50)) : 0;
    const list = slots(q).map((o) => Object.assign({ k: dull * (q.ring ? 1 : 0.5) }, o, q.ring ? spot(q, o.a, R) : spot(q, o.a, R * 1.15 + 3 * hash(o.b.id, 1, 2)))).sort((a, b) => a.y - b.y);
    if (q.ring && !q.up) { const h = gapHalf(q); for (let a = h; a < TAU - h; a += 0.045) { if (inFake(z, q, q.ga + a)) continue; const c = spot(q, q.ga + a, R), c2 = spot(q, q.ga + a, R - 1.2); pen.put(c2.x, c2.y, '░', [150, 196, 236], [34, 66, 112]); pen.put(c.x, c.y, '▒', [190, 226, 250], [50, 92, 140]); }
      if (inRing(q).length) for (let a = -h; a <= h; a += 0.05) { const c = spot(q, q.ga + a, R), end = h - Math.abs(a) < 0.11; pen.put(c.x, c.y, end ? '█' : '·', LIME, end ? [70, 90, 30] : null); if (end) { const c2 = spot(q, q.ga + a, R + 1.6); pen.put(c2.x, c2.y, '█', LIME, [70, 90, 30]); } } }
    const show = (o) => !(q.ring && !q.up && inFake(z, q, o.a));   // where the false gap is there's only the top edge of a block, down in the floor
    for (const o of list) if (!show(o)) { const up = q.fk || 0; if (up > 0.6) Q.block(pen, o.x, o.y, 1); else for (let j = 0; j < 3; j++) Array.from(BLOCK[j]).forEach((c, i) => pen.put(o.x - 4 + i, o.y - 1 + j, c, [206, 230, 248], [[96, 156, 194], [60, 114, 158], [44, 90, 134]][j])); }
    if (q.st === 'swell') for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, g = '→↘↓↙←↖↑↗'[Math.round(a / (Math.PI / 4)) % 8]; for (let n = 0; n < 3; n++) { const c = spot(q, a, N.R + 5 + n * 3.5 + (q.t2 * 10) % 3.5); pen.put(c.x, c.y, g, fade(ROSE, 1 - n * 0.28), [44, 20, 40]); } }   // which way the ring is about to go
    for (const o of list) if (show(o) && o.y <= q.y) Q.block(pen, o.x + shake, o.y - rise, o.k);
    body(pen, q); for (const o of list) if (show(o) && o.y > q.y) Q.block(pen, o.x + shake, o.y - rise, o.k);
  };
  // her breath: a white sheet with a hard edge, streaming away from her. q.beam: { a, k, on, cells }
  const wedge = (q, a, L = N.BEAM.len) => { const out = []; for (let y = -Math.ceil(L / AS); y <= L / AS; y++) for (let x = -L; x <= L; x++) { const d = Math.hypot(x, y * AS); if (d > L || d < 7) continue; if (Math.abs(wrap(Math.atan2(y * AS, x) - a)) * d <= Math.max(3, N.BEAM.half * d)) out.push({ x: Math.round(q.x) + x, y: Math.round(q.y) + y }); } return out; };
  function breathDraw(pen, q, z) {
    const b = q.beam; if (!b) return;
    const arrows = () => { const d = b.dir || 1, t = b.a + d * Math.PI / 2, g = '→↘↓↙←↖↑↗'[((Math.round(t / (Math.PI / 4)) % 8) + 8) % 8]; for (let r = 11; r < N.BEAM.len; r += 8) for (let n = 0; n < 3; n++) { const c = spot(q, b.a + d * (Math.max(3, N.BEAM.half * r) / r + (2.5 + n * 3 + (q.t2 * 6) % 3) / r), r); if (!z.tileAt(c.x, c.y).pillar && I.roomAt(c.y) === q.s) pen.put(c.x, c.y, g, fade(ROSE, 1 - n * 0.25), [44, 20, 40]); } };
    for (const c of b.cells) {
      if (z.tileAt(c.x, c.y).pillar) continue; const o = polar(q, c.x, c.y), side = Math.abs(wrap(o.a - b.a)) * o.d / Math.max(3, N.BEAM.half * o.d);
      if (!b.on) { if (hash(c.x, c.y, 4) < b.k * 0.8 - o.d / 120) pen.put(c.x, c.y, hash(c.x, c.y, 5) < 0.5 ? '*' : '·', [214, 230, 255], [44, 62, 104]); continue; }   // frost creeps along the wedge
      const run = (o.d - q.t2 * 90) + hash(Math.round(o.a * 40), 1, 3) * 20, st = ((run % 14) + 14) % 14 < 7;
      if (I.far(c.x - z.player.x, c.y - z.player.y) < 3.5) { pen.put(c.x, c.y, st ? '─' : ' ', [150, 180, 226], [52, 74, 128]); continue; }   // so that you can see yourself in it
      pen.put(c.x, c.y, side > 0.82 ? '▓' : st ? strokeOf(Math.cos(b.a), Math.sin(b.a) / AS) : ' ', side > 0.82 ? [255, 255, 255] : [150, 180, 226], side > 0.82 ? [190, 214, 246] : mix([222, 236, 255], [150, 184, 232], o.d / N.BEAM.len));
    }
    arrows();
  }

  // ================================================================ the ring and its gap
  const put = (c) => { const held = [...W.held]; W.teleport(c.x, c.y); for (const [k, v] of held) W.held.set(k, v); };
  function ringFrame(z, q, dt) {
    const p = z.player, o = polar(q, p.x, p.y), w = q.pa == null ? 0 : wrap(o.a - q.pa) / Math.max(dt, 1e-3); q.pa = o.a; q.av = (q.av || 0) + (clamp(w, -4, 4) - (q.av || 0)) * Math.min(1, dt * 14);
    if (!q.met && ((o.d < N.R - 3 && mine(z) && grounded(q)) || (q.newT = (q.newT || 0) + dt) > N.SLOW.most || q.s > 0)) { q.met = true; console.log('[ice] the ring is itself from now on, after', (q.newT || 0).toFixed(1), 's'); }
    q.stareCd = Math.max(0, (q.stareCd || 0) - dt); q.bolt = Math.max(0, (q.bolt || 0) - dt);
    if (q.stare > 0) { if ((q.stare -= dt) <= 0) { q.bolt = 0.55; q.stareCd = N.WARY; } }
    else if (!q.met) { const c = q.newT % N.SLOW.every, come = c > N.SLOW.every - N.SLOW.stay - 1.4, to = wrap((come ? o.a : o.a + Math.PI * 0.8) - q.ga), sp = N.SLOW.turn * (come ? 2 : 1) * dt; q.ga += clamp(to, -sp, sp); }
    else if (!(q.beam && q.beam.on)) {   // (while she breathes out it stands still, gap and all)
      const want = Math.abs(q.av) > 0.3 ? Math.sign(q.av) : 0; if (want === q.dir) q.lag = 0; else if ((q.lag = (q.lag || 0) + dt) > N.LAG) { q.dir = want; q.lag = 0; }
      if (q.dir && want && want !== q.dir) q.ga += q.dir * N.TURN * dt;
      else { const to = wrap(o.a + Math.PI + q.dir * N.LEAD - q.ga), sp = (q.bolt > 0 ? N.BOLT : N.TURN) * dt; q.ga += clamp(to, -sp, sp); }
      if (mine(z) && grounded(q) && q.ring && q.stareCd <= 0 && !q.bolt && o.d < N.R + 13 && Math.abs(wrap(q.ga - o.a)) < gapHalf(q) * 0.45) { q.stare = N.STARE * (q.more.quick || 1); q.dir = 0; z.float(Math.round(q.x), Math.round(q.y) - 9, 'oh', '#e8f0ff', 0.6); }
    }
    // the wall of it: nothing goes through but at the gap. Touch it and it puts you back where you came from
    if (!q.ring || !grounded(q) || !mine(z) || RL.carried(z) || z.dying) { q.wasIn = o.d < N.R; return; }
    const at = Math.abs(o.d - N.R) < N.WALL, gap = Math.abs(wrap(q.ga - o.a)) < gapHalf(q);
    if (at && gap) q.gapT = z.t;
    const over = !at && !q.wasIn && o.d < N.R && !gap && !(z.t - (q.gapT || -9) < 0.4) && I.heightAt(p.x, p.y) < 2;   // from outside to inside between two frames, and not by the gap: the pole doesn't take you over it
    if (!over && (!at || gap)) { if (!at) q.wasIn = o.d < N.R; return; }
    if (I.heightAt(p.x, p.y) >= 2) return;                 // over the top of it
    if (z.sliding && !q.wasIn && !(q.rammed > 0)) {        // on the ice you come at it a good deal faster
      q.ga = o.a; q.stare = 1.4; q.rammed = 4; W.slideStop(z); z.float(p.x, p.y - 2, 'CRANG', '#e8ffff', 0.8); W.fx.bits(z, p.x, p.y, { n: 24, glyphs: '◆▪.', colors: ['#ffffff', '#9ad0f0'], speed: 40, life: 0.5, up: 4 }); W.fx.shake(z, 5, 0.2); W.logOnce('ice:ram', 'You slide into the ring feet first at full speed, and it opens up.', 'c-good'); console.log('[ice] slid into the ring'); return;
    }
    if (!q.wasIn && inFake(z, q, o.a)) {   // the wrong one
      q.clak = z.t + 1.2; z.float(p.x, p.y - 3, 'CLAK', '#ffffff', 0.8); W.fx.shake(z, 5, 0.2); W.logOnce('ice:fake', 'There was a block hiding in that gap, and it comes up and hits you under the chin.', 'c-warn'); RL.hurt(z, { raw: raw(z, 'chip'), name: 'the block in the gap', by: q.e, heavy: false }); if (W.zone === z && !z.dying) throwOut(z, q); return;
    }
    const out = q.wasIn ? N.R - N.WALL - 1.5 : N.R + N.WALL + 5, bad = (c) => { const l = I.local(c.x, c.y); return l.x < 1 || l.y < 1 || l.x > I.RW - 2 || l.y > I.RH - 2 || z.tileSolid(c.x, c.y) || z.entityAt(c.x, c.y, (e) => e.solid); }; let c = spot(q, o.a, out); for (let k = 1; k < 7 && bad(c); k++) c = spot(q, o.a, out + (q.wasIn ? -k : k)); if (bad(c)) return;
    put(c); if (!q.wasIn && !(q.tingT > z.t)) { q.tingT = z.t + 0.4; z.float(p.x, p.y - 2, 'tinng', '#c8e8ff', 0.6); W.logOnce('ice:ring', 'You bump into a block of ice, which rings like a glass and pushes you back.', 'muted'); }
  }
  // inside it, you have about a second before it shuts
  function insideFrame(z, q, dt) {
    const p = z.player, o = polar(q, p.x, p.y); if (q.shut && !q.shut.left()) q.shut = null; if (!((q.ring || q.final) && mine(z) && o.d < N.R - 2 && !q.up)) { q.inT = 0; return; }
    q.inT += dt; if (q.inT > N.INSIDE && !q.shut) q.shut = RL.blow(z, { cells: RL.disc(Math.round(q.x), Math.round(q.y), N.R * 2 - 2), tell: 0.6, raw: raw(z, 'light'), name: q.final ? 'the cold off her' : 'the ring', by: q.e, heavy: false, color: '#a8d0f8', until: () => !(q.ring || q.final) || q.up > 0, onLand(zz, how) { q.inT = 0; if (how === 'hit') throwOut(z, q); } });
  }
  function throwOut(z, q) { const p = z.player, c = spot(q, polar(q, p.x, p.y).a, N.R + 11); RL.carry(z, { path: [[clamp(c.x, I.X0 + 2, I.X0 + I.RW - 3), clamp(c.y, I.at(q.s, 0, 2).y, I.at(q.s, 0, I.RH - 3).y)]], secs: 0.35, height: 3, over: true }); }

  // ================================================================ what she does
  const to = (q, st) => { q.st = st; q.t = 0; };
  const think = (q) => { to(q, 'stand'); q.next = rnd(...N.THINK); q.ring = true; };
  const roomCells = (cells) => cells.filter((c) => { const l = I.local(c.x, c.y); return I.inRoom(l.x, l.y); });
  function choose(z, q) {
    if (q.past) return 'drop'; const o = polar(q, z.player.x, z.player.y), open = (z.holes || []).some((h) => h.left === Infinity);
    const w = { drop: 3.4, beam: 1.7, crystals: !q.blocks.some((b) => b.st === 'out') && inRing(q).length > 3 ? 1.6 : 0, wide: o.d < N.WIDE.r + 2 ? 1.6 : 0, shove: o.d < N.R + 14 ? (open ? 2 : 1) : 0 }; if (q.last) w[q.last] *= q.last === 'drop' ? 0.45 : 0.15;
    { const l = I.local(z.player.x, z.player.y); if ((q.s === 2 || q.s === 3) && I.inBand(z, q.s, l.x, l.y) >= 0) { w.drop *= 0.4; w.beam *= 2.2; } }   // she won't waste a drop on ice that holds
    let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) if ((r -= w[k]) <= 0) return k; return 'drop';
  }
  const MOVE = {
    drop(z, q) { to(q, 'rise'); q.ring = true; z.float(Math.round(q.x), Math.round(q.y) - 9, 'clak', '#e8f4ff', 0.6); },
    beam(z, q) {
      to(q, 'inhale'); const a = polar(q, z.player.x, z.player.y).a; q.beam = { a, dir: Math.abs(q.av || 0) > 0.3 ? Math.sign(q.av) : Math.random() < 0.5 ? -1 : 1, k: 0, on: false, cells: roomCells(wedge(q, a)) };
      q.mark = RL.blow(z, { cells: q.beam.cells, tell: N.BEAM.tell, raw: raw(z, 'medium'), name: 'her breath', by: q.e, heavy: true, color: '#b8ccf4', onLand: () => { if (q.st !== 'inhale') return; to(q, 'breath'); q.beam.on = true; q.hitT = N.BEAM.every; } });
    },
    crystals(z, q) { const all = slots(q), n = Math.min(3, 1 + (q.s >= 2 ? 1 : 0) + (q.step >= 2 ? 1 : 0) + (q.more.blocks || 0)); for (let k = 0; k < n && k * 2 < all.length; k++) crystal(z, q, all[k * 2].b, spot(q, all[k * 2].a, N.R + 7)); think(q); q.next = 1.6; },
    wide(z, q) {
      to(q, 'swell'); const x = Math.round(q.x), y = Math.round(q.y), cells = roomCells(RL.disc(x, y, N.WIDE.r * 2)).filter((c) => polar(q, c.x, c.y).d > N.R + 2.5);
      q.mark = RL.blow(z, { cells, tell: N.WIDE.tell, raw: raw(z, 'medium'), name: 'the ring, thrown wide', by: q.e, heavy: true, color: '#90b8f0', onLand(zz, how) { if (q.st === 'swell') to(q, 'thrown'); W.fx.shake(z, 5, 0.25); if (how === 'hit') W.knock(Math.sign(z.player.x - q.x) || 1, Math.sign(z.player.y - q.y), 2); } });
    },
    shove(z, q) {
      to(q, 'shove'); const p = z.player, side = Math.abs(p.x - q.x) >= Math.abs(p.y - q.y) * AS, dx = side ? Math.sign(p.x - q.x) || 1 : 0, dy = side ? 0 : Math.sign(p.y - q.y) || 1, x = Math.round(q.x), y = Math.round(q.y), L = N.SHOVE.long, r0 = N.R + 3, ry = Math.round(r0 / AS), rl = Math.round(L / AS);
      const cells = roomCells(dx ? RL.rect(dx > 0 ? x + r0 : x - r0 - L, y - 3, L, 7) : RL.rect(x - 7, dy > 0 ? y + ry : y - ry - rl, 15, rl)); if (!cells.length) return think(q);
      RL.blow(z, { cells, tell: N.SHOVE.tell, raw: raw(z, 'light'), name: 'a block of ice', by: q.e, color: '#a8d0f8', knock: { dx, dy, n: 4.5 }, onLand() { W.fx.add(z, { life: 0.4, layer: 'air', draw(pen, t, k) { const d = r0 + L * (k < 0.55 ? k / 0.55 : (1 - k) / 0.45); Q.block(pen, Math.round(x + dx * d), Math.round(y + dy * d / AS)); } }); if (q.st === 'shove') { think(q); q.next = 1.2; } } });
    },
  };
  Q.do = (z, k) => { z.queen.last = k; MOVE[k](z, z.queen); console.log('[ice] queen:', k, 'in', I.NAMES[z.queen.s]); };

  // a star in a slab: the next thing that comes down hard on it goes through
  const star = (z, P, x, y, quiet) => { if (!P.cells.size || z.plates.has(P.key)) return false; z.plates.add(P.key); z.cracks.push({ key: P.key, star: I.STAR(x, y, 15, x + y) }); if (!quiet) z.float(x, y - 3, 'krik', '#cef06e', 0.7); return true; };
  // she lands
  function impact(z, q, onYou) {
    const x = Math.round(q.x), y = Math.round(q.y), l = I.local(x, y), s = q.s, past = q.past && s < 4; q.up = 0; q.frost = 6; q.mark = null;
    const dug = () => { if (onYou) { think(q); if (!z.falling && mine(z)) throwOut(z, q); return; } to(q, 'dug'); q.ring = false; };   // if it's you she lands on, she's up again at once
    W.fx.shake(z, 10, 0.4); W.fx.wave(z, x, y, { r: 34, from: 6, t: 0.45, glyphs: '▓▒░', color: '#e8f2ff' }); W.fx.bits(z, x, y, { n: 40, glyphs: '◆▪.\'', colors: ['#ffffff', '#c8dcf8', '#88a8e0'], speed: 46, life: 0.7, up: 6 });
    if (s === 4) {   // the hall holds, and passes it on
      z.float(x, y - 9, 'DOOOM', '#e8fff4', 1); const lines = roomCells([...RL.rect(I.X0, y - 1, I.RW, 3), ...RL.rect(x - 3, I.at(4, 0, 0).y, 7, I.RH)]).filter((c) => !z.tileSolid(c.x, c.y));
      RL.blow(z, { cells: lines, tell: 0.75, raw: raw(z, 'light'), name: 'the shock in the ice', by: q.e, heavy: false, color: '#a8e8d0', onLand: () => W.fx.wave(z, x, y, { r: 60, from: 8, t: 0.5, glyphs: '░', color: '#c8ffe8' }) }); return dug();
    }
    if (s === 3 && I.breakLedge(z, x, y)) { W.fx.bits(z, x, y, { n: 40, glyphs: '()▪', colors: ['#a4e0d0', '#e2fff6'], speed: 40, life: 0.8, up: 8 }); W.logOnce('ice:ledge', 'She knocks the ledge out from under you.', 'c-warn'); }
    const lit = I.inBand(z, s, l.x, l.y) >= 0, P = I.plate(z, s, l.x, l.y, past), was = z.plates.has(P.key);
    if (lit && !past) { z.float(x, y - 9, 'TONNG', '#ffffff', 1); W.logOnce('ice:lit', 'The queen lands in the light, and the ice rings but doesn\'t break.', 'c-acc'); return dug(); }
    if (past || (P.cells.size > 30 && was)) {   // (past her mark there is always a way down, plate or no plate)
      z.plates.delete(P.key); z.cracks = z.cracks.filter((c) => c.key !== P.key); z.float(x, y - 9, 'KRRAAK', '#ffffff', 1); W.fx.shake(z, 14, 0.6);
      for (let j = -5; j <= 5; j++) for (let i = -9; i <= 9; i++) { const c = I.local(x + i, y + j), k = (y + j) * z.w + x + i; if (Math.hypot(i / 9, j / 5) <= 1 && I.inRoom(c.x, c.y) && (z.cells[k].thin || past) && !z.cells[k].solid) P.cells.add(k); }
      // she goes first. You go after her, or with her, or not
      const you = P.cells.has(z.player.y * z.w + z.player.x), m = I.local(x, y); q.s++; q.x = I.X0 + clamp(m.x, 16, I.RW - 17); q.y = I.at(q.s, 0, clamp(m.y, 10, I.RH - 10)).y; to(q, 'below'); q.ring = false; q.frost = 4; q.wasPast = past; q.through.push([s, l.x, l.y]); place(z, q); I.drop(z, P.cells, null, past);
      console.log('[ice] queen goes through', P.key, you ? 'with you' : 'alone', past ? '(past her mark)' : ''); W.logOnce('ice:first', 'The queen crashes through the floor, lands on her feet in the room below, and looks up at you.', 'c-acc'); return;
    }
    if (P.cells.size) { z.plates.add(P.key); z.cracks.push({ key: P.key, star: I.STAR(x, y, 15, x + y) }); z.float(x, y - 9, 'KRAK', '#e8f2ff', 0.9); W.logOnce('ice:crack', 'The slab she landed on has cracked in a star, from edge to edge.', 'c-acc'); }
    dug();
  }
  // you land in the room she is in: on top of her, with everything you weigh, or beside her. True if this has dealt with it
  I.onLand = (z) => {
    const q = z.queen, p = z.player; if (!q || !q.awake || q.st !== 'below' || q.s !== I.roomAt(p.y)) return false; const o = polar(q, p.x, p.y); if (o.d > N.CRUSHR) return false;
    const b = !q.smashed[q.s] && q.blocks.find((c) => c.st === 'ring'); if (b) { b.st = 'smashed'; q.smashed[q.s] = true; }
    W.fx.shake(z, 12, 0.5); W.fx.wave(z, p.x, p.y, { r: 30, from: 4, t: 0.5, glyphs: '▓▒░', color: '#ffffff' }); W.fx.bits(z, p.x, p.y, { n: 60, glyphs: '◆■▪.', colors: ['#ffffff', '#a8d8f8', '#6090e0'], speed: 56, life: 0.9, up: 9 }); z.float(p.x, p.y - 9, 'KRANG', '#ffffff', 1.1);
    W.log((b ? 'You land on the queen and smash one of the blocks in her ring for good.' : 'You land on the queen with all your weight.'), 'c-good'); console.log('[ice] crushed her in', I.NAMES[q.s], b ? 'and smashed a block' : '');
    q.crush = true; W.damageEnemy(q.e, G.stats().atk * N.CRUSH, { src: 'melee', at: { x: q.e.x, y: q.e.y } }); q.crush = false; if (q.e.dead) return true; to(q, 'dug'); q.t = -0.4; q.ring = false;
    const c = spot(q, o.a, 13), g = RL.freeNear(z, c.x, c.y); if (g) W.teleport(g.x, g.y); return true;
  };

  // ---------------------------------------------------------------- blocks that get up
  const CRY = [[' /\\|/\\ ', '<-{#}->', ' \\/|\\/ '], [' \\|/|\\ ', '--{+}--', ' /|\\|/ ']];
  G.registerEnemy({ id: 'icecrystal', dayOk: true, spriteWhole: true, noSting: true, footprint: true, name: 'a block of ice, up on its points', glyph: '#', color: '#a8dcff', hp: RL.T.hp('ice', 'light'), atk: 0, def: 0, speed: 1, sight: 0, drops: {}, desc: 'One of the queen\'s blocks of ice. It has grown points, and it comes along on them end over end.', deathText: 'The block breaks into bits.', sprite: CRY[0], spriteAnchor: { x: 3, y: 1 },
    onFlash: (e) => { e.stun = Math.max(e.stun || 0, 0.5); }, onDeath(e, z) { W.fx.bits(z, e.x, e.y, { n: 26, glyphs: '◆▪.', colors: ['#ffffff', '#a8dcff'], speed: 42, life: 0.6, up: 6 }); gone(z, e.b); const q = z.queen; if (q && q.step >= 2 && !q.final && q.s < 4) { const m = I.local(e.x, e.y); star(z, I.plate(z, m.s, m.x, m.y), e.x, e.y); } },
    ai(e, z, dt) {
      const p = z.player, C = N.CRYSTAL, q = z.queen, back = () => { if (e.b) e.b.st = 'ring'; z.remove(e); }; if (!q) { z.remove(e); return; } e.engaged = true; e.life -= dt;
      if ((e.life <= 0 && !q.final) || I.roomAt(e.y) !== q.s) return back(); if (e.hop || z.falling || I.roomAt(p.y) !== q.s || (e.cd -= dt) > 0) return; e.cd = C.every;
      const dx = p.x - e.x, dy = p.y - e.y, l = Math.hypot(dx, dy * AS) || 1, k = Math.min(9, l), A = Math.atan2(dy * AS, dx), others = z.entities.filter((o) => o !== e && o.enemy === 'icecrystal' && !o.dead), taken = (x, y) => others.some((o) => [[o.x, o.y], o.to || [o.x, o.y]].some(([a, b]) => Math.abs(a - x) < 9 && Math.abs(b - y) < 4));
      // never two on one spot: they come round you instead, one from each side
      let cx, cy; const turn = [0, 0.7, -0.7, 1.4, -1.4].find((r) => { cx = clamp(e.x + Math.round(Math.cos(A + r) * k), I.X0 + 4, I.X0 + I.RW - 5); cy = clamp(e.y + Math.round(Math.sin(A + r) * k / AS), I.at(q.s, 0, 3).y, I.at(q.s, 0, I.RH - 4).y); return !taken(cx, cy) && !z.tileAt(cx, cy).pillar; }); if (turn == null) { e.cd = 0.5; return; } e.to = [cx, cy];
      e.hop = RL.blow(z, { cells: RL.rect(cx - 4, cy - 2, 9, 5), tell: C.tell, raw: raw(z, 'light') / (e.mul || 1), name: 'a block of ice', by: e, heavy: false, color: '#a8d0f8', onLand() {
        e.hop = null; e.to = null; e.n++; if (e.dead) return; e.x = cx; e.y = cy; e.sprite = CRY[e.n % 2]; for (let i = 0, d = e.x >= p.x ? 1 : -1; i < 10 && W.occupies(e, p.x, p.y); i++) e.x += d;   // beside you, not over you: whichever side it's nearer
        const m = I.local(e.x, e.y), P = I.plate(z, m.s, m.x, m.y); if (!z.plates.has(P.key) || I.inBand(z, m.s, m.x, m.y) >= 0) return;
        z.plates.delete(P.key); z.cracks = z.cracks.filter((c) => c.key !== P.key); gone(z, e.b); z.remove(e); I.drop(z, P.cells, null); W.logOnce('ice:lead', 'The block lands on the cracked slab, and they both break.', 'c-good');
      } });
    } });
  const gone = (z, b) => { if (b && b.st === 'out') { b.st = 'gone'; b.till = z.t + N.CRYSTAL.gone; } };
  function crystal(z, q, b, c) { const x = clamp(c.x, I.X0 + 4, I.X0 + I.RW - 5), y = clamp(c.y, I.at(q.s, 0, 3).y, I.at(q.s, 0, I.RH - 4).y); b.st = 'out'; z.spawn({ kind: 'enemy', enemy: 'icecrystal', id: 'ice:cry' + b.id + '-' + (z.cryN = (z.cryN || 0) + 1), x, y, b, n: 0, cd: 0.7, life: N.CRYSTAL.life }); W.fx.wave(z, x, y, { r: 9, from: 2, t: 0.3, glyphs: '░', color: '#c8e8ff' }); }

  // ---------------------------------------------------------------- her breath, and the floor it leaves
  function mend(z, cells) {
    const tile = z.resolveTile(I.SLICK);
    const p = z.player; for (const c of cells) { if (I.far(c.x - p.x, c.y - p.y) < 7) continue;   // not under your feet: you'd slide in it and never get out
      const l = I.local(c.x, c.y), k = c.y * z.w + c.x, t = z.cells[k]; if (t.slick) { z.slick.get(k).till = z.t + N.BEAM.slick; continue; } if (!t.thin && !(l.s === 4 && t.firm && !t.kerb && !t.onStep && !t.solid)) continue; z.slick.set(k, { t, till: z.t + N.BEAM.slick }); z.cells[k] = tile; }
    // a slab whose middle it has gone over has no star in it any more
    if (z.cracks.length) { const set = new Set(cells.map((c) => c.y * z.w + c.x)); z.cracks = z.cracks.filter((c) => { const [s, x, y] = c.key.split(/[:,]/).map(Number), m = I.at(s, x * I.PW + 12, y * I.PH + 7); if (!set.has(m.y * z.w + m.x)) return true; z.plates.delete(c.key); return false; }); }
  }
  function slickFrame(z) { if (!z.slick || !z.slick.size || (z.slickT || 0) > z.t) return; z.slickT = z.t + 0.4; for (const [k, o] of z.slick) if (o.till < z.t) { if (z.cells[k].slick) z.cells[k] = o.t; z.slick.delete(k); } }
  function breathe(z, q, dt, turn) {
    const p = z.player, b = q.beam, o = polar(q, p.x, p.y); if (mine(z)) b.a = wrap(b.a + (b.dir || 1) * turn * dt);   // it doesn't change its mind: the way the arrows point
    if ((b.cT = (b.cT || 0) - dt) <= 0) { b.cT = 0.08; b.cells = roomCells(wedge(q, b.a)); mend(z, b.cells); }
    q.hitT -= dt; if (q.hitT <= 0 && mine(z) && !RL.carried(z) && b.cells.some((c) => c.x === p.x && c.y === p.y)) { q.hitT = N.BEAM.every; RL.hurt(z, { raw: raw(z, 'light'), name: 'her breath', by: q.e, hazard: true }); }
  }

  // ================================================================ from frame to frame
  // the creature stands where q says; in the air there is nothing there to hit
  const NONE = [' '];
  function place(z, q) {
    const e = q.e, on = grounded(q), p = z.player; e.x = Math.round(q.x); e.y = Math.round(q.y); e.solid = on; e.hidden = !on; e.sprite = on ? ART : NONE; e.spriteAnchor = on ? { x: 6, y: TOPROW } : { x: 0, y: 0 };
    if (on && !z.falling && W.occupies(e, p.x, p.y)) { const a = polar(q, p.x, p.y).a; for (let r = 6; r < 40; r++) { const c = spot(q, a, r); if (!W.occupies(e, c.x, c.y) && !z.tileSolid(c.x, c.y)) { put(c); break; } } }
  }
  function glide(z, q, dt, sp, away) {
    const p = z.player, o = polar(q, p.x, p.y), k = away ? -1 : o.d > 32 ? 1 : 0, Y = I.at(q.s, 0, 0).y; if (k) { q.x += Math.cos(o.a) * sp * dt * k; q.y += Math.sin(o.a) * sp * dt * k / AS; }
    const l = { x: q.x - I.X0, y: q.y - Y }, u = Math.min(1, dt * 5); for (const [cx, cy] of I.PILLARS) { const dx = l.x - cx, dy = (l.y - cy) * AS, d = Math.hypot(dx, dy) || 1; if (d < 17) { l.x += dx / d * (17 - d) * u; l.y += dy / d * (17 - d) * u / AS; } }
    q.x = I.X0 + clamp(l.x, 15, I.RW - 16); q.y = Y + clamp(l.y, 9, I.RH - 8);
  }
  function collapse(z, q, dt) {   // the ice you are on goes from the walls inward
    const c = q.col; c.t += dt; if ((c.n = (c.n || 0) - dt) > 0) return; c.n = 0.5; const k = c.t / N.COLLAPSE, cells = new Set();
    for (let y = 0; y < I.RH; y++) for (let x = 0; x < I.RW; x++) { const e = Math.min(x / 75, (I.RW - 1 - x) / 75, y / 28, (I.RH - 1 - y) / 28) + (hash(x >> 2, y >> 1, 3) - 0.5) * 0.08; if (e >= k) continue; const m = I.at(c.s, x, y), i = m.y * z.w + m.x, t = z.cells[i]; if (!t.hole && t.solid !== true && !t.pillar) cells.add(i); }
    if (cells.size) I.drop(z, cells, null, true); if (c.t > N.COLLAPSE + 1.5) { q.col = null; q.colDone = c.s; }
  }
  // she is upstairs, or down, and you aren't: a shadow on you
  function overYou(z, q, s, why) { if (q.mark) q.mark.cancel(); q.mark = null; q.beam = null; q.shut = null; q.col = null; q.r = 1; q.s = s; q.x = z.player.x; q.y = z.player.y; q.up = 30; to(q, 'shadow'); q.follow = 1.35; console.log('[ice] queen', why, I.NAMES[s]); }
  I.fightFrame = (z, dt) => {
    slickFrame(z); const q = z.queen; if (!q) return; const p = z.player, e = q.e; if (!e || e.dead) return; const pr = I.roomAt(p.y);
    if (q.hold > 0) q.hold -= dt; if (!q.awake) { if (pr === 0 && !(q.hold > 0 && !q.poked) && !z.falling && ((polar(q, p.x, p.y).d < 58 && inView(z, q)) || q.poked)) wake(z, q); else { q.frost = 14; return; } }
    e.engaged = true; q.t += dt; q.rammed = Math.max(0, (q.rammed || 0) - dt); q.hb = Math.max(0, (q.hb || 0) - dt); for (const b of q.blocks) if (b.st === 'gone' && b.till < z.t) b.st = 'ring';
    q.past = q.s < 4 && e.hp <= e.maxHp * N.MARK[q.s] + 0.5; q.frost = clamp((q.frost || 4) + (grounded(q) ? 13 : -40) * dt, 4, q.final ? 60 : 38); if (q.col) collapse(z, q, dt);
    if (pr > q.s && !z.falling && grounded(q)) overYou(z, q, pr, 'follows you down to');
    if (q.enough) { q.enough = false; q.took = 0; if (grounded(q) && mine(z) && !RL.carried(z) && q.st !== 'below') { if (q.st === 'stand' || q.st === 'dug') { think(q); q.next = 1.8; } q.stare = 0; q.ga = polar(q, p.x, p.y).a + Math.PI; q.stareCd = N.WARY; q.shut = null; z.float(Math.round(q.x), Math.round(q.y) - 9, 'enough', '#ffffff', 0.8); W.fx.wave(z, Math.round(q.x), Math.round(q.y), { r: 30, from: 5, t: 0.4, glyphs: '▒░', color: '#d8e4ff' }); if (polar(q, p.x, p.y).d < N.R + 4) throwOut(z, q); } }
        q.feet = z.falling ? 0 : (q.feet == null ? 9 : q.feet) + dt; if (!z.falling && q.feet < 1 && q.st === 'stop') { if (q.mark) q.mark.cancel(); q.mark = null; to(q, 'shadow'); q.follow = 1.3; }   // you've only just come down: she waits till you're on your feet
    threads(z, q); fakeFrame(z, q, dt); ringFrame(z, q, dt); insideFrame(z, q, dt); brake(z, dt);
    if (q.s === 4 && !q.swept4) { q.swept4 = true; I.clearHall(z); }
    if (q.past && q.starred !== q.s && grounded(q) && mine(z)) { q.starred = q.s; for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { const l = [x * I.PW + 12, y * I.PH + 7], m = I.at(q.s, ...l); star(z, I.plate(z, q.s, ...l), m.x, m.y, true); } z.float(Math.round(q.x), Math.round(q.y) - 9, 'KRRRK', '#cef06e', 1); W.logOnce('ice:allstar', 'Every slab on this floor has a star in it now. The next one she lands on will break.', 'c-warn'); }
    switch (q.st) {
      case 'stand':
        if (!mine(z)) { if (pr < q.s && q.t > N.WAIT) overYou(z, q, pr, 'comes back up to'); break; }
        glide(z, q, dt, N.GLIDE); highBlow(z, q); if (q.s === 4 && !q.final && e.hp <= e.maxHp * N.MARK[3] + 0.5) { last(z, q); break; }
        if ((q.next -= dt) <= 0 || (q.past && q.t > 0.7)) Q.do(z, choose(z, q)); break;
      case 'rise': q.up = Math.pow(Math.min(1, q.t / N.RISE), 2) * 34; if (q.t >= N.RISE) { to(q, 'shadow'); q.follow = rnd(...N.FOLLOW); } break;
      case 'shadow': {
        if (z.falling) break; if (pr !== q.s) { overYou(z, q, pr, 'goes after you to'); break; }
        const o = polar(q, p.x, p.y), s = Math.min(o.d, N.SHADOW * dt * (o.d > 45 ? 3 : 1)); if (o.d > 0.3) { q.x += Math.cos(o.a) * s; q.y += Math.sin(o.a) * s / AS; }
        if (q.t > q.follow && o.d < 26 && q.feet > 1) { to(q, 'stop'); q.mark = RL.blow(z, { cells: RL.disc(Math.round(q.x), Math.round(q.y), N.DROP), tell: N.TELL, raw: raw(z, 'heavy'), name: 'the queen, from above', by: e, heavy: true, keep: true, color: '#7f8fd8', onLand: (zz, how) => { if (q.st === 'stop') impact(z, q, how === 'hit'); } }); } break;
      }
      case 'stop': if (q.t > 5) impact(z, q); break;
      case 'dug': highBlow(z, q); if (q.t > N.OPEN * (q.more.quick || 1)) { if (q.more.twice && !q.again && !q.past && Math.random() < q.more.twice) { think(q); q.again = true; Q.do(z, 'drop'); } else if (q.step >= 2 && !q.again && !q.past && mine(z)) { think(q); q.again = true; Q.do(z, 'wide'); } else { q.again = false; think(q); } } break;
      case 'below':
        q.ring = q.t > N.DAZED; if (pr === q.s && !z.falling) { think(q); q.next = 1.3; break; } if (q.t > N.DAZED) glide(z, q, dt, 7, true);   // (she needs a moment to get up: that's when to jump)
        if (q.t > N.WAIT && pr < q.s && !z.falling) { if (!q.wasPast) overYou(z, q, pr, 'comes back up to'); else if (!q.col && q.colDone !== pr) { q.col = { s: pr, t: 0 }; W.log('The floor starts to break up, from the walls inwards.', 'c-warn'); } } break;
      case 'inhale': q.beam.k = Math.min(1, q.t / N.BEAM.tell); if (q.t > N.BEAM.tell + 4) { q.beam = null; think(q); } break;
      case 'breath': breathe(z, q, dt, N.BEAM.turn); if (q.t > N.BEAM.secs) { q.beam = null; think(q); } break;
      case 'swell': q.r = 1 - 0.12 * Math.sin(Math.min(1, q.t / N.WIDE.tell) * Math.PI / 2); if (q.t > N.WIDE.tell + 3) { q.r = 1; think(q); } break;
      case 'thrown': { const k = q.t / 0.55; q.r = 1 + (N.WIDE.r / N.R - 1) * Math.sin(Math.min(1, k) * Math.PI); if (k >= 1) { q.r = 1; think(q); } break; }
      case 'shove': if (q.t > 3) think(q); break;
      case 'last': {   // out for a while, then she has to draw breath: that's when to go in. The frost shows where the next one starts
        const c = q.t % (N.LAST[0] + N.LAST[1]), b = q.beam, on = c < N.LAST[0]; if (on && !b.on) q.hitT = 0; if (b.on && !on) { const m = polar(q, p.x, p.y); b.dir = Math.sign(wrap(m.a - b.a)) || 1; }   // she looks which way you are while she draws breath b.on = on; b.k = on ? 1 : (c - N.LAST[0]) / N.LAST[1];
        if (on) breathe(z, q, dt, N.BEAM.last); else if (b.cells.from !== b.a) { b.cells = roomCells(wedge(q, b.a)); b.cells.from = b.a; } break;
      }
    }
    if (W.zone === z && !e.dead) place(z, q);
  };
  // from a ledge twice as high as you are, her head is just there, over the ring
  function highBlow(z, q) {
    const p = z.player; if (q.s !== 3 || I.heightAt(p.x, p.y) < 2 || q.hb > 0 || !W.held.size || polar(q, p.x, p.y).d > N.R + 6) return;
    q.hb = W.attackTime(); q.crush = true; W.damageEnemy(q.e, G.stats().atk, { src: 'melee', at: { x: q.e.x, y: q.e.y - 5 } }); q.crush = false; W.logOnce('ice:over', 'From up here you can hit her over the top of the ring.', 'c-good');
  }
  // the hall, below her last mark: no ring, one long breath, and every block that's left gets up
  function last(z, q) {
    q.final = true; W.log('The queen steps down off her block on to the floor, and all round the hall the other blocks get up.', 'c-warn'); console.log('[ice] the last breath, blocks:', q.blocks.filter((b) => b.st !== 'smashed').length);
    q.seventh = false; q.ring = false; q.beam = { a: polar(q, z.player.x, z.player.y).a + Math.PI * 0.75, dir: 1, k: 1, on: true, cells: [] }; to(q, 'last'); q.hitT = 0.6; for (const b of q.blocks) if (b.st === 'gone') b.st = 'ring';
    const up = q.blocks.filter((b) => b.st === 'ring').length; q.guard = Math.max(0, up - Math.ceil(up / 2)); q.guarded = up > 0;
    if (up) W.log('There\'s a thread of frost running from every block to the queen.', 'c-acc');
    q.blocks.filter((b) => b.st === 'ring').forEach((b, i, a) => { const g = i / a.length * TAU; crystal(z, q, b, { x: Math.round(q.x + Math.cos(g) * 46), y: Math.round(q.y + Math.sin(g) * 46 / AS) }); });
  }
  const standing = (z) => z.entities.filter((o) => o.enemy === 'icecrystal' && !o.dead);
  Q.guarded = (z) => { const q = z.queen; return !!(q && q.final && q.guarded); };
  function threads(z, q) {
    if (!q.final || !q.guarded) return; const all = standing(z);
    if (all.length <= q.guard) { q.guarded = false; W.fx.wave(z, Math.round(q.x), Math.round(q.y), { r: 40, from: 4, t: 0.6, glyphs: '░·', color: '#ff9ab8' }); W.fx.shake(z, 6, 0.3); z.float(Math.round(q.x), Math.round(q.y) - 9, 'tick', '#ff9ab8', 1); W.log('The last threads snap, and now there\'s nothing protecting the queen.', 'c-good'); console.log('[ice] nothing keeps her now'); }
  }
  const threadDraw = (pen, q, z) => { if (!q.final || !q.guarded) return; for (const e of standing(z)) { const dx = q.x - e.x, dy = q.y - 2 - e.y, n = Math.max(Math.abs(dx), Math.abs(dy) * AS); for (let i = 5; i < n - 5; i++) { const x = Math.round(e.x + dx * i / n), y = Math.round(e.y + dy * i / n); pen.put(x, y, ((i - Math.floor(q.t2 * 20)) % 6 + 6) % 6 < 2 ? '*' : strokeOf(dx, dy), q.ringT > z.t ? [255, 255, 255] : ROSE); } } };
  // in the fight a slide isn't a puzzle: hold the other way and you've a foot down, and stop
  function brake(z, dt) { const m = z.sliding, h = W.held; if (!m) { z.brakeT = 0; return; } const has = (...k) => k.some((c) => h.has(c)), x = (has('d', 'ArrowRight') ? 1 : 0) - (has('a', 'ArrowLeft') ? 1 : 0), y = (has('s', 'ArrowDown') ? 1 : 0) - (has('w', 'ArrowUp') ? 1 : 0); if (!(m.dx && x === -m.dx) && !(m.dy && y === -m.dy)) { z.brakeT = 0; return; } if ((z.brakeT = (z.brakeT || 0) + dt) > 0.2) { z.brakeT = 0; W.slideStop(z); W.fx.bits(z, z.player.x, z.player.y, { n: 8, glyphs: '\'.', colors: ['#ffffff'], speed: 20, life: 0.3, up: 2 }); } }
  const inView = (z, q) => { const p = z.player, H = W.VIEW_H, a = I.local(p.x, p.y), b = I.local(Math.round(q.x), Math.round(q.y)), top = clamp(a.y - H / 2, 0, Math.max(0, I.RH - H)); return a.s === b.s && Math.abs(a.x - b.x) < W.VIEW_W / 2 && b.y >= top && b.y < top + H; };   // she turns round when you can see her do it (worked out from the room, not from what was last drawn: nothing is drawn for a bot)
  function wake(z, q) {
    const e = q.e, f = RL.fight('queen', e, z); q.awake = true; e.sight = 90; q.mul = f.atk; q.step = f.step; e.maxHp = e.hp = Math.round(RL.T.hp('ice', 'boss') * f.hp * N.HP); I.metQueen(); for (let s2 = 0; s2 < 4; s2++) for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { const l = [x * I.PW + 12, y * I.PH + 7], P = I.plate(z, s2, ...l), m = I.at(s2, ...l); if (I.beetleIn(z, P)) star(z, P, m.x, m.y, true); }   // a slab with a beetle in it is soft already, and shows it
    think(q); q.next = N.SLOW.first; q.newT = 0; q.ga = polar(q, z.player.x, z.player.y).a + Math.PI * 0.8;
    W.log(f.again ? 'The queen turns round from the window. She\'s been counting your steps on the stair.' : 'The queen turns round from the window. She has her travelling gloves on.', 'c-warn'); W.fx.wave(z, e.x, e.y, { r: 40, from: 4, t: 0.7, glyphs: '░', color: '#c8d4ff' }); console.log('[ice] the queen wakes, hp', e.hp);
  }
  // in the lights: whoever the light carries with it. It comes in under her feet and takes them from under her
  I.riders.push((z) => {
    const q = z.queen; if (!q || !q.awake || q.s !== 2 || !grounded(q)) return []; const Y = I.at(2, 0, 0).y;
    return [{ x: Math.round(q.x) - I.X0, y: Math.round(q.y) - Y, set(x, y) { q.x = I.X0 + clamp(x, 15, I.RW - 16); q.y = Y + clamp(y, 9, I.RH - 8); if (q.mark) q.mark.cancel(); q.mark = null; q.beam = null; q.r = 1; to(q, 'dug'); q.t = -0.6; q.ring = false; if (!(z.postWait > z.t)) W.log('The light swings round and sweeps the queen off her feet, and her blocks go flying.', 'c-good'); z.postWait = z.t + 14; } }];
  });

  // ================================================================ the creature
  G.registerEnemy({ id: 'icequeen', dayOk: true, boss: true, unique: false, footprint: true, footprintBox: true, spriteWhole: true, noSting: true, noReel: true, name: 'the snow queen', glyph: 'Q', color: '#8aa8ff', hp: RL.T.hp('ice', 'boss'), atk: 0, def: 0, speed: 0, sight: 0, layer: 4, sprite: ART, spriteAnchor: { x: 6, y: TOPROW },
    drops: {}, desc: 'The snow queen is about as tall as you are, if you don\'t count the crown, and she\'s wearing travelling gloves.', deathText: 'The snow queen breaks into hundreds of pieces of ice.',
    onFlash: (e) => { e.stun = 0; },
    onDamage(e, n, o, z) {
      const q = z.queen; if (!q) return 0; if (!q.awake) { q.poked = true; return 0; } if (!grounded(q)) return 0;
      if (q.final && q.guarded) { z.float(e.x, e.y - 8, 'nothing', '#ff9ab8', 0.7); q.ringT = z.t + 0.35; const left = standing(z).length - q.guard; W.logOnce('ice:guard', 'That didn\'t hurt her, because the threads carried it off into the blocks round the hall. ' + (left > 1 ? 'There are ' + left + ' too many of them still up.' : 'One more of them has to come down.'), 'c-warn'); return 0; }
      if (!(q.crush || (o && o.src === 'melee'))) n *= q.ring ? 0.2 : 0.5;
      // she loses no more on a floor than takes her a little past its mark; then she goes down a floor
      if (!q.final) { n = Math.min(Math.round(n), e.hp - least(q)); if (n <= 0) { z.float(e.x, e.y - 8, '~', '#c8d8ff', 0.5); return 0; } }
      // three good blows and she's had enough of you being in there
      if (!q.crush && !q.final && (q.took = (q.took || 0) + n) > e.maxHp * N.ENOUGH) q.enough = true;
      return Math.max(1, Math.round(n));
    },
    onDeath(e, z) { theEnd(z, z.queen, e); },
    ai() {} });
  // what a floor can take her down to. `onDamage` keeps to it, and so does this, after everything that makes a blow count for
  // more on its way (W.BLOW_MULS runs after onDamage): no sum of blows skips a floor
  const least = (q) => Math.ceil(q.e.maxHp * (q.s < 4 ? N.MARK[q.s] - N.PASTMARK : N.MARK[3] - 0.02));
  G.on('enemyHurt', (e, n, o, z) => { const q = z.queen; if (e.enemy === 'icequeen' && q && !q.final && e.hp < least(q)) { console.log('[ice] kept at her mark:', e.hp, '->', least(q)); e.hp = least(q); } });
  function theEnd(z, q, e) {
    for (const c of z.entities.slice()) if (c.enemy === 'icecrystal') { W.fx.bits(z, c.x, c.y, { n: 14, glyphs: '◆▪.', colors: ['#ffffff'], speed: 24, life: 0.8, up: 3 }); z.remove(c); }
    for (const b of (z.rlBlows || []).slice()) b.cancel(); for (const o of z.entities) if (o.kind === 'enemy' && o !== e && !o.dead) { o.stopped = true; o.st = null; o.stun = 1e9; o.engaged = false; }   // nobody in the house lifts a hand after that, until you come back another day
    if (q.mark) q.mark.cancel(); const x = Math.round(q.x), y = Math.round(q.y); z.queen = null; q.dead = true; q.up = 0; q.seventh = false;
    W.fx.add(z, { life: 1.7, layer: 'air', draw(pen, t) { body(pen, q, t / 1.5 + 0.01); } });
    W.fx.add(z, { life: 4, draw(pen, t) { const u = t - 1.7; if (u < 0) return; for (let i = 0; i < 110; i++) { const a = hash(i, 1, 1) * TAU, d = u * (12 + hash(i, 2, 2) * 34), k = 1 - u / (1 + 1.3 * hash(i, 3, 3)); if (k > 0) pen.put(Math.round(x + Math.cos(a) * d), Math.round(y - 3 + Math.sin(a) * d / AS + u * u), '◆▪╱╲'[i % 4], fade([232, 244, 255], k)); } } });
    // the lights come down through the holes she made, and lie on the floor
    W.fx.add(z, { life: 16, draw(pen, t) { const a = clamp((t - 1.7) / 2, 0, 1) * clamp((16 - t) / 3, 0, 1) * 0.34; if (a) for (const [cx, cy, r] of [[x - 26, y - 6, 15], [x + 2, y + 3, 19], [x + 30, y - 3, 13]]) for (let j = -10; j <= 10; j++) for (let i = -20; i <= 20; i++) { const d = Math.hypot(i, j * AS); if (d < r) pen.glow(cx + i, cy + j, [216, 232, 255], a * (d > r - 2 ? 1.5 : 1)); } } });
    z.data.through = (q.through || []).concat(z.data.through || []).slice(0, 6); z.data.fell = { x, y }; W.fx.shake(z, 6, 0.4); const r = RL.beaten('queen', { x: e.x, y: e.y }); if (r.first) { const ff = RL.ff('ice', 'boss'); G.gain(ff); z.float(z.player.x, z.player.y - 2, '+' + G.fmt(ff), '#f4d35e', 1.4); }
    z.prizeT = 3.2;   // what she leaves is on the floor when the light gets there; leave before that and it's there next time (prizes)
    W.log('The wind outside has stopped, and somewhere the ice has started to drip.', 'c-acc'); console.log('[ice] the queen is dead');
  }

  // her shoes and her crown lie where she stood until you have them, however often you come and go
  const PRIZE = [['iceshoes', -5, 1, 'The queen\'s shoes. They were under her dress all this time, floating a hand\'s width off the floor.'], ['icecrown', 6, 0, 'The queen\'s crown is lying here, and it hasn\'t melted at all.']];
  function prizes(z) { if (!RL.dead('queen')) return; const f = z.data.fell || I.at(4, 75, 28), had = G.state.everHad || {}; for (const [id, dx, dy, text] of PRIZE) if (!had[id] && !z.find('ice:' + id)) { const c = RL.freeNear(z, f.x + dx, f.y + dy); z.spawn({ kind: 'pickup', id: 'ice:' + id, item: id, x: c.x, y: c.y, respawns: true, glyph: id === 'iceshoes' ? '/' : 'W', sprite: id === 'iceshoes' ? ['   __ __', ' _/ |/ |', '(_,||,||'] : ['|\\/|\\/|', '|◆═◆═◆|', '\'-----\''], spriteAnchor: { x: 3, y: 1 }, spriteWhole: true, footprint: true, spriteBg: '#10202c', nearBg: '#26407a', color: id === 'iceshoes' ? '#a8c0ff' : '#ffffff', text, light: W.light({ radius: 4, color: '#c8d8ff', intensity: 0.8, flicker: 0.1 }) }); } }
  I.prizeFrame = (z, dt) => { if (z.prizeT > 0 && (z.prizeT -= dt) <= 0) prizes(z); };

  // ================================================================ her room: the chair, and the card on its stand
  const CHAIR = [' /\\_/\\_/\\ ', ' |     | ', ' |  *  | ', ' |_____| ', '(_______)', '/|     |\\', ' |     | '], CROWNED = [' ▲│▲│▲│▲ ', ' ◆══◆══◆ ', ' |  *  | ', ' |_____| ', '(_______)', '/|     |\\', ' |     | '];
  G.registerEntityKind('icechair', { layer: 3, remember: true, verb: () => 'look', defaults: { solid: true, footprint: true, spriteWhole: true, glyph: ' ', color: '#e0e6ff', nearBg: '#262a5a', spriteBg: '#262a5a', sprite: CHAIR, spriteAnchor: { x: 4, y: 6 }, name: 'a chair', desc: 'A chair turned to face the window, with the castle straight in front of it.' },
    onTick(e, dt, z) { const on = RL.again('queen'); if (e.on !== on) { e.on = on; e.sprite = on ? CROWNED : CHAIR; } },
    onBump(e, z) {
      if (RL.standing('queen')) return W.logOnce('ice:chair', 'A chair with a high back and a worn seat, turned to face the window.', 'muted');
      if (!G.has('icecrown')) return W.log('The queen\'s chair. If you sat in it you could see the castle.', 'muted');
      RL.call('queen', { text: 'The queen\'s chair is still turned to face the window. You could hang her crown on the back of it.', label: 'hang her crown on it', no: 'keep hold of it', onCall: (zz) => comeBack(zz) });
    } });
  // the house freezes over again from the top down, and she's at the window
  function comeBack(z) {
    z.data.through = []; for (const h of (z.holes || []).slice()) h.left = 0; const c = I.at(0, 75, 26); W.fx.wave(z, z.player.x, z.player.y, { r: 90, from: 3, t: 1.6, glyphs: '*░·', color: '#d8e4ff', thick: 4 }); W.fx.shake(z, 5, 0.6);
    z.spawn({ kind: 'enemy', enemy: 'icequeen', id: 'ice:queen', x: c.x, y: c.y }); set(z); z.queen.hold = 2.6; W.log('The holes freeze over, one floor after another, all the way down. When you turn round, the queen is standing behind you.', 'c-warn'); console.log('[ice] the queen is called back');
  }
  { const c = I.at(0, 82, 14); I.PEOPLE.tw_ice1.push({ kind: 'icechair', id: 'ice:chair', x: c.x, y: c.y }); }
  { const c = I.at(0, 92, 4), card = RL.card({ boss: 'queen', torn: false, text: 'I  will / -will-not-  be attending.\n\nI shall want a chair by a window.', x: c.x, y: c.y }), read = card.onBump;
    I.PEOPLE.tw_ice1.push(Object.assign(card, { sprite: [' ____ ', '|=--=|', '|_--_|', '  ||  ', '  /\\  '], spriteAnchor: { x: 2, y: 4 }, footprint: true, spriteWhole: true, name: 'a card on a stand', desc: 'A dinner card on a stand of its own, without a speck of dust on it.', onBump(e, z) { z.data.card = true; read(e, z); } })); }

  // where she waits: at her window, with her back to the room
  { const c = I.at(0, 75, 12); I.PEOPLE.tw_ice1.push({ kind: 'enemy', enemy: 'icequeen', id: 'ice:queen', x: c.x, y: c.y, when: () => RL.standing('queen') }); }
  I.enterPalace = (z) => {
    z.prizeT = 0; set(z); if (z.queen) return; prizes(z);
    if (RL.dead('queen')) for (const [s, x, y] of z.data.through || []) { const P = I.plate(z, s, x, y); if (P.cells.size) I.drop(z, P.cells, null); }   // the way she went is still open
  };
  function set(z) {
    z.plates = new Set(); z.cracks = []; z.slick = new Map(); z.queen = null; const e = z.find('ice:queen'); if (!e) return;
    if (!RL.again('queen') || !z.t) { const p = z.player, l = I.local(p.x, p.y); if (l.s === 0 && l.y < 48) { const c = I.at(0, 74, 50); W.teleport(c.x, c.y); console.log('[ice] back at the head of the stair, not beside her'); } }   // a game loaded in the middle of the fight
    const q = z.queen = { e, s: 0, x: e.x, y: e.y, up: 0, st: 'stand', t: 0, next: 2, ring: true, ga: -Math.PI / 2, dir: 0, frost: 14, r: 1, mul: 1, step: 0, more: {}, through: [], awake: false, smashed: {}, blocks: Array.from({ length: 7 }, (_, id) => ({ id, st: 'ring', till: 0 })) }, live = { life: 1e9, until: () => q.dead };
    W.fx.add(z, Object.assign({ draw(pen) { if (z.queen === q && grounded(q)) frost(pen, z, q); } }, live)); W.fx.add(z, Object.assign({ layer: 'air', draw(pen) { if (z.queen === q) { threadDraw(pen, q, z); breathDraw(pen, q, z); Q.draw(pen, q, z); } } }, live));
  }
  // the queen's shoes in her own house (ice-set.js): her blocks jump up at them, and what you come down on goes
  I.shadowStops = (z, a, b) => { const q = z.id === 'tw_ice1' && z.queen; if (!q || !q.awake || !q.ring || !grounded(q)) return false; const A = polar(q, a.x, a.y), B = polar(q, b.x, b.y); if (!(A.d >= N.R && B.d < N.R + 3) || Math.abs(wrap(q.ga - B.a)) < gapHalf(q)) return false; if (!(q.tingT > z.t)) { q.tingT = z.t + 0.6; z.float(z.player.x, z.player.y - 7, 'tinng', '#c8e8ff', 0.6); W.logOnce('ice:shoes', 'The blocks recognise the queen\'s shoes, and they jump up in front of you.', 'c-warn'); } return true; };
  I.stamp = (z) => { if (z.id !== 'tw_ice1' || z.falling) return; const p = z.player, l = I.local(p.x, p.y); if (!z.tileAt(p.x, p.y).thin || I.inBand(z, l.s, l.x, l.y) >= 0) return; if (!(z.queen && z.queen.awake)) return I.drop(z, I.patch(z, p.x, p.y), I.NUM.hole); const P = I.plate(z, l.s, l.x, l.y); if (star(z, P, p.x, p.y)) return; z.plates.delete(P.key); z.cracks = z.cracks.filter((c) => c.key !== P.key); I.drop(z, P.cells, null); };
  // for the stills and the tests: put her somewhere, awake or not
  Q.stand = (z, x, y, awake) => { const q = z.queen; if (awake && !q.awake) wake(z, q); q.s = I.local(x, y).s; q.x = x; q.y = y; q.frost = 34; q.ga = polar(q, z.player.x, z.player.y).a + Math.PI; place(z, q); return q; };
  // for the bots: what a player who has understood her does next. A cell to stand on, or the queen
  Q.plan = (z) => {
    const q = z.queen, p = z.player; if (!q || z.falling) return []; if (!q.awake) return { stand: [Math.round(q.x), Math.round(q.y) + 12] }; const pr = I.roomAt(p.y), o = polar(q, p.x, p.y), cell = (a, r) => { const c = spot(q, a, r); return [clamp(c.x, I.X0 + 1, I.X0 + I.RW - 2), clamp(c.y, I.at(pr, 0, 1).y, I.at(pr, 0, I.RH - 2).y)]; };
    if (pr < q.s) { let best = null, bd = 1e9; for (const h of z.holes || []) if (h.left === Infinity) for (const i of h.cells) { const x = i % z.w, y = Math.floor(i / z.w), d = I.roomAt(y) === pr ? I.far(x - q.x, y + I.PITCH - q.y) : 1e9; if (d < bd) { bd = d; best = [x, y]; } } return best ? { stand: best } : []; }
    if (!grounded(q)) return []; if (q.final && q.guarded) { const b = standing(z).sort((a, c) => I.far(a.x - p.x, a.y - p.y) - I.far(c.x - p.x, c.y - p.y))[0]; if (b) return [b]; } if (!q.ring || (Math.abs(wrap(q.ga - o.a)) < gapHalf(q) * 0.8 && o.d < N.R + 12) || o.d < N.R - 3) return [q.e];
    if (o.d > N.R + 11) return { stand: cell(o.a, N.R + 8) }; return { stand: cell(o.a + (Math.floor(z.t / 1.15) % 2 ? 1 : -1) * 0.55, N.R + 8) };
  };
})();
