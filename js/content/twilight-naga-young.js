// THE YOUNG NAGAS (docs/wiki/49-naga-again.md section 3). They come over the wall twice in a fight. When the big one has
// struck, each does it again, small, a beat later, where you dodged to; in between they have four tricks of their own (OWN).
// Rules: four tenths of its blow; nothing while it is making a big one at you (BUSY; the owner, 2026-12-25, found them slow and
// all alike, so they no longer hold back for the rest); never two within `apart` of each other, but for the dart they do together;
// no blow of theirs starts `mercy` (that would shield you from the big one). Struck, one skips out of reach. Left alone they eat the court's beetles, and grow. They never become part of the big one (owner).
(function () {
  const W = G.world, fx = W.fx, TWL = G.twilight, NG = TWL.naga, FX = TWL.nagaFx, { HOOK, AS, MID, len, clamp, rnd, disc, setOf, has, hurt, ahead, mayStrike, gone, turnTo } = NG, { hash } = fx, TAU = Math.PI * 2;
  const Y = { hp: 92, v: 25, R: [17, 27], beat: 0.45, tell: 0.68, apart: 0.6, wait: 2.5, share: 0.4, own: [1.5, 2.6], skip: 2.6, skipV: 62, most: 4, hungry: 7, dart: 46, dartV: 58, grow: 0.25 };
  const count = (n) => (n >= 15 ? 4 : n >= 10 ? 3 : 2), young = (z) => z.entities.filter((y) => y.enemy === 'twyoungnaga' && !y.dead);
  const FACE = { up: [' _^_ ', '(o o)', ' \\v/ '], low: [' _^_ ', '(0 0)', ' VVV '] }, look = (y, k) => { if (y.look === k) return; y.look = k; y.sprite = FACE[k]; };
  G.registerEnemy({ id: 'twyoungnaga', dayOk: true, spriteWhole: true, noReel: true, name: 'a young naga', deathText: 'The young naga goes to pieces like a dropped necklace.', glyph: 'n', color: '#a8e060', hp: Y.hp, atk: 0, def: 2, speed: 0, sight: 0, drops: {}, desc: 'A naga no longer than you are. It watches the big one the whole time, and its lips move when the big one\'s do.',
    onFlash: (y) => { y.stun = 0; }, onDamage: (y, n, o, z) => { if (o && o.src === 'melee' && !y.act && !y.dash && z.t > (y.skipT || 0)) { y.skipT = z.t + Y.skip; y.skip = z.t + 0.24; const p = z.player; y.a = Math.atan2((y.fy - p.y) * AS, y.fx - p.x) + rnd(-0.6, 0.6); } return n; }, onDeath: (y, z) => { fx.bits(z, y.x, y.y, { n: 26, glyphs: '°,·o', colors: ['#a8e060', '#c8b060', '#6ac08a'], speed: 34, life: 0.7, up: 6 }); if (y.ate) NG.loose(z, y.x, y.y, null, y.ate.from); console.log('[naga] a young one is dead'); }, ai });
  function comes(e, z, n) {
    const p = z.player, k0 = z.youngN || 0; let made = 0; for (let k = 0; k < n && young(z).length < Y.most; k++) {
      const left = k % 2 === 0, x = clamp(p.x + (left ? -24 : 24) + (k > 1 ? 6 : 0), 8, NG.CW - 9), y = p.y < MID.y ? 4 : NG.CH - 5, q = z.spawn({ kind: 'enemy', enemy: 'twyoungnaga', id: 'tw_young' + (z.youngN = k0 + k + 1), unique: false, x, y, fx: x, fy: y, a: y < MID.y ? Math.PI / 2 : -Math.PI / 2, dir: k % 2 ? 1 : -1, sprite: FACE.up, look: 'up', spriteAnchor: { x: 2, y: 1 }, footprint: true, footprintBox: true, trail: [], st: 'go', idle: 0, slot: k });
      q.hp = q.maxHp = Math.round(q.maxHp * e.mul); q._met = true; made++; free(q, z); FX.youngBody(z, q); FX.chips(z, x, y, 16);
    }
    if (made) { W.log(made === 1 ? 'A smaller head comes over the wall and looks at the big one.' : ['Two', 'Three', 'Four'][made - 2] + ' smaller heads come over the walls and look at the big one.', 'c-bad'); console.log('[naga]', made, 'young come over the wall'); }
  }
  for (const [name, at] of [['young', 0.7], ['more young', 0.3]]) NG.addTurn({ name, at, ready: (e, z) => !!e.can && e.can.has('young') && e.arena !== 'giant' && young(z).length < Y.most, run: (e, z) => comes(e, z, count(e.round)) });

  // ---------------------------------------------------------------- what they copy
  // each: the cells it marks, given the young one and where you are; and which blow of the big one it is a third of
  const line = (y, p, L, w, side) => { const a = Math.atan2((p.y - y.fy) * AS, p.x - y.fx), path = [], seen = new Set(), cells = []; for (let s = 1; s <= L; s += 0.5) { const x = y.fx + Math.cos(a) * s, yy = y.fy + Math.sin(a) * s / AS, X = Math.round(x), Q = Math.round(yy); if (!NG.inside(X - 2, Q - 1) || !NG.inside(X + 2, Q + 1)) break; path.push([x, yy]); for (let j = -w; j <= w; j++) for (let i = -side; i <= side; i++) { const k = (Q + j) * NG.CW + X + i; if (!seen.has(k) && NG.inside(X + i, Q + j)) { seen.add(k); cells.push({ x: X + i, y: Q + j, i: path.length }); } } } return { a, path, cells }; };
  const COPY = {
    charge: { hit: () => NG.N.charge.hit, color: NG.HIT, say: 'hss', cells: (y, p) => { const l = line(y, p, Y.dart, 1, 2); y.path = l.path; y.a = l.a; return l.cells; },
      land: (y, z, cells) => { const n = y.path.length, d = y.dash = y.path, tg = z.telegraph(cells, n * 0.5 / Y.dartV + 0.1, () => {}, NG.HIT, { style: 'shadow', full: true }); tg.naga = true; tg.follow = () => (y.dead || y.dash !== d ? [] : cells.filter((c) => c.i > n - d.length)); } },   // the mark goes out behind it
    slam: { hit: () => NG.N.slam.hit, color: NG.SHADE, say: 'rah', cells: (y, p) => { y.to = { x: clamp(p.x, 5, NG.CW - 6), y: clamp(p.y, 4, NG.CH - 5) }; return disc(y.to.x, y.to.y, 6, 2.5); }, land: (y, z) => { y.fx = y.to.x; y.fy = y.to.y; free(y, z); FX.youngHop(z, y); } },
    loop: { hit: () => NG.N.loop.hit, color: NG.FIRE, say: 'sss', cells: (y, p) => disc(p.x, p.y, 7, 3.5), land: (y, z, c) => FX.youngFire(z, c) },
    spit: { hit: () => NG.N.spit.hit, color: NG.FIRE, say: 'hck', cells: (y, p, e) => { const a = ahead(e, p, 0.4); return disc(Math.round(a.x), Math.round(a.y), 5, 2.2); }, land: (y, z, c) => FX.youngFire(z, c) },
    bolt: { hit: () => NG.N.bolt.hit, color: NG.BLUE, say: 'ksh', cells: (y, p) => { const l = line(y, p, 60, 0, 1); y.path = l.path; return l.cells; }, land: (y, z) => { if (y.path.length > 1) fx.jag(z, y.path.filter((_, i) => i % 4 === 0), { t: 0.3, wide: 1, jit: 1.2 }); } },
  };
  // tricks of their own. when(y, d, others): is there a use for it now
  const DART = COPY.charge, OWN = {
    lash: { hit: () => NG.N.tail.hit, color: '#6e5c2a', say: 'fsh', tell: 0.76, when: (y, d) => d < 12, cells: (y) => disc(y.x, y.y, 11, 5), land: (y, z) => { fx.wave(z, y.x, y.y, { r: 12, t: 0.25, glyphs: ')(', color: '#c8e880', thick: 2 }); FX.jolt(z, y.x, y.y, 3, 0.15); } },   // round itself, if you stand by it
    cross: { ...DART, when: (y, d, o) => d > 10 && o.length > 0 },   // two of them at once, from where each is
    dart: { ...DART, when: (y, d) => d > 14 },
    sparks: { hit: () => NG.N.spit.hit, color: NG.FIRE, say: 'hck hck', when: (y, d) => d > 10, cells: (y, p, e) => { const a = ahead(e, p, 0.6), r = Math.random() * TAU, seen = new Set(); return [[p.x, p.y], [a.x, a.y], [p.x + Math.cos(r) * 14, p.y + Math.sin(r) * 14 / AS]].flatMap(([x, q]) => disc(Math.round(x), Math.round(q), 4, 1.8)).filter((c) => { const k = c.y * NG.CW + c.x; return !seen.has(k) && seen.add(k); }); }, land: (y, z, c) => FX.youngFire(z, c) },
    under: { hit: () => NG.N.slam.hit, color: NG.STONE, say: '...', tell: 0.8, when: (y, d) => d > 12 && !NG.waterAt(W.zone, y.x, y.y), cells: (y, p, e) => { const a = ahead(e, p, 0.25); y.to = { x: clamp(Math.round(a.x), 5, NG.CW - 6), y: clamp(Math.round(a.y), 4, NG.CH - 5) }; FX.chips(W.zone, y.x, y.y, 18); y.sunk = true; y.sprite = ['     ', ' ,.. ', '     ']; FX.furrow(W.zone, y, y.to, 0.8); return disc(y.to.x, y.to.y, 6, 2.8); },
      land: (y, z) => { y.sunk = false; y.look = ''; y.trail = []; y.fx = y.to.x; y.fy = y.to.y; free(y, z); FX.chips(z, y.x, y.y, 30); FX.youngHop(z, y); } },   // down through the paving and up where you are going
  };
  const BUSY = ['aim', 'charge', 'turn', 'feint', 'rear', 'shut', 'puff', 'sweep', 'wind', 'cast', 'dive', 'spout'];   // the big one is making something at you that you have to walk out of: they wait
  function trick(y, e, z) {
    const p = z.player, d = len(p.x - y.fx, p.y - y.fy), others = young(z).filter((o) => o !== y && o.st === 'go' && !o.act && !o.dash && len(p.x - o.fx, p.y - o.fy) < 42), can = Object.keys(OWN).filter((k) => k !== y.lastOwn && OWN[k].when(y, d, others)); if (!can.length) return;
    const k = can[Math.floor(Math.random() * can.length)]; y.lastOwn = k; z.youngT = z.t + Y.apart; act(y, e, z, k); if (k === 'cross') { const o = others[0]; o.lastOwn = k; o.ownT = z.t + rnd(...Y.own); act(o, e, z, k); }
  }
  COPY.breath = COPY.spit; COPY.current = COPY.bolt;
  // every blow of its is news to them; the one they copy is the latest
  HOOK.did.push((e, z, what) => { if (!COPY[what]) return; young(z).filter((y) => y.st === 'go' && !y.dash).forEach((y, k) => { y.copy = { what, at: z.t + Y.beat + k * Y.apart, until: z.t + Y.beat + k * Y.apart + Y.wait }; }); });
  const free = (y, z) => { const p = z.player; for (const [dx, dy] of [[0, 0], [6, 0], [-6, 0], [0, 4], [0, -4]]) { const x = Math.round(y.fx) + dx, q = Math.round(y.fy) + dy; if (NG.inside(x - 3, q - 2) && NG.inside(x + 3, q + 2) && !(Math.abs(p.x - x) <= 3 && Math.abs(p.y - q) <= 2)) { y.fx = x; y.fy = q; break; } } y.x = Math.round(y.fx); y.y = Math.round(y.fy); };
  function step(y, z, dt, tx, ty, v) {
    const p = z.player, d = turnTo(Math.atan2((ty - y.fy) * AS, tx - y.fx) - y.a); y.a += clamp(d, -dt * 5, dt * 5); const nx = clamp(y.fx + Math.cos(y.a) * v * dt, 4, NG.CW - 5), ny = clamp(y.fy + Math.sin(y.a) * v * dt / AS, 3, NG.CH - 4);
    if (Math.abs(Math.round(nx) - p.x) <= 2 && Math.abs(Math.round(ny) - p.y) <= 1) { y.a += dt * 6 * y.dir; return; } put_(y, nx, ny);
  }
  function put_(y, nx, ny) { y.fx = nx; y.fy = ny; y.x = Math.round(nx); y.y = Math.round(ny); const t = y.trail; if (!t.length || len(nx - t[0][0], ny - t[0][1]) > 0.8) { t.unshift([nx, ny]); if (t.length > 44) t.pop(); } }
  function ai(y, z, dt) {
    y.atkCd = 99; y.engaged = true; const e = z.find('tw_naga'), p = z.player; if (!e || e.dead) return leave(y, z);
    if (y.dash) {   // the dart: along its mark, and it only gets you once
      let left = Y.dartV * dt; while (left > 0 && y.dash.length) { left -= 0.5; const [x, q] = y.dash.shift(); if (!y.hit && Math.abs(Math.round(x) - p.x) <= 2 && Math.abs(Math.round(q) - p.y) <= 1) { y.hit = true; strike(y, e, z, COPY.charge); if (gone(z)) return; } put_(y, x, q); } if (!y.dash.length) { y.dash = null; free(y, z); } return;
    }
    if (z.t < (y.skip || 0)) { const nx = y.fx + Math.cos(y.a) * Y.skipV * dt, ny = y.fy + Math.sin(y.a) * Y.skipV * dt / AS; if (NG.inside(Math.round(nx) - 3, Math.round(ny) - 2) && NG.inside(Math.round(nx) + 3, Math.round(ny) + 2)) put_(y, nx, ny); return; }
    if (y.act) return; const c = y.copy, ready = z.t > (z.youngT || 0) && z.t > (z.skyT || 0) && !BUSY.includes(e.st) && mayStrike(z) && NG.inView(y, p) && len(p.x - y.fx, p.y - y.fy) < 42; y.idle += dt; const hungry = y.idle > Y.hungry * (1 + (y.slot % 2) * 0.8) && !y.ate && NG.beetles(z).some((q) => q !== e.prey && !q.eaten); if (y.ownT == null) y.ownT = z.t + rnd(...Y.own);
    if (c && z.t > c.until) y.copy = null; else if (c && z.t >= c.at && ready) { y.copy = null; y.ownT = z.t + rnd(...Y.own); z.youngT = z.t + Y.apart; return act(y, e, z, c.what); }
    if (!c && ready && !hungry && z.t > y.ownT) { y.ownT = z.t + rnd(...Y.own); trick(y, e, z); if (y.act) return; }
    // it has been out here for a while without eating: it leaves off its tricks and goes for a beetle, one of them before the other
    if (hungry) { const b = NG.beetles(z).filter((q) => q !== e.prey && !q.eaten).sort((a, q) => len(a.x - y.fx, a.y - y.fy) - len(q.x - y.fx, q.y - y.fy))[0]; if (b) { look(y, 'low'); step(y, z, dt, b.x, b.y, Y.v * 0.8); if (len(b.x - y.fx, b.y - y.fy) < 3.5) { z.remove(b); y.ate = { from: b.from }; y.idle = 0; const m = Math.round(y.maxHp * Y.grow); y.hp += m; y.maxHp += m; z.float(y.x, y.y - 2, 'gulp', '#8ab0ff', 0.8); W.logOnce('naga:younggulp', 'One of the young ones eats a beetle, and it\'s longer when it looks up.', 'c-bad'); console.log('[naga] a young one eats a beetle'); } return; } }
    look(y, 'up'); const a = Math.atan2((y.fy - p.y) * AS, y.fx - p.x) + y.dir * 0.4, R = Y.R[0] + (y.slot % 2) * (Y.R[1] - Y.R[0]); step(y, z, dt, clamp(p.x + Math.cos(a) * R, 5, NG.CW - 6), clamp(p.y + Math.sin(a) * R * 0.62 / AS, 4, NG.CH - 5), len(p.x - y.fx, p.y - y.fy) > 44 ? Y.v * 1.7 : Y.v);
  }
  function act(y, e, z, what) {
    const C = COPY[what] || OWN[what], tell = (C.tell || Y.tell) + NG.footing(z), cells = C.cells(y, z.player, e), set = setOf(cells); if (!cells.length) return; y.act = what; y.hit = false; if (!y.sunk) look(y, 'low'); z.float(y.x, y.y - 2, C.say, '#c8e880', 0.7); console.log('[naga] a young one', COPY[what] ? 'copies the' : 'does its own', what);
    z.telegraph(cells, tell, () => { y.act = null; if (y.dead || !z.entities.includes(y) || e.dead) return; C.land(y, z, cells); look(y, 'up'); if (C.land !== DART.land && has(set, z.player)) strike(y, e, z, C); }, C.color, { style: 'shadow', full: true }).naga = true;
  }
  function strike(y, e, z, C) { if (!mayStrike(z) || z.t < (z.youngMercy || 0)) return; const r = hurt(y, Math.min(NG.N.bite - 1, C.hit() * Y.share * (y.ate ? 1.3 : 1)), 'a young naga', { hit: C.color !== NG.FIRE }); if (r !== 'none') z.youngMercy = z.t + 0.8; }
  function leave(y, z) { z.remove(y); fx.bits(z, y.x, y.y, { n: 12, glyphs: '·,\'', colors: ['#a8e060'], speed: 26, life: 0.5 }); W.logOnce('naga:youngoff', 'The young ones are over the wall before it has stopped rattling.', 'muted'); }
  HOOK.end.push((z) => { for (const y of young(z)) leave(y, z); });

  // ---------------------------------------------------------------- what they look like: a little body behind the head
  const rgb = W.rgb, C2 = [rgb('#a8e060'), rgb('#6aa840')];
  FX.youngBody = (z, y) => fx.add(z, { life: 1e6, still: true, until: () => y.dead || !z.entities.includes(y), draw(pen) {
    if (y.sunk) return; let n = 0, last = null; const most = y.ate ? 8 : 6, t = y.trail; for (let i = 3; i < t.length; i++) {
      const X = Math.round(t[i][0]), Q = Math.round(t[i][1]); if (last && Math.abs(X - last[0]) < 3 && Q === last[1]) continue; if (Math.abs(X - y.x) <= 3 && Math.abs(Q - y.y) <= 1) continue; last = [X, Q]; const c = C2[n & 1], bg = n & 1 ? [30, 44, 18] : [24, 38, 26], full = y.ate && n === 2;
      if (++n > most) { pen.put(X, Q, '~', c); break; } pen.put(X - 1, Q, '(', c, bg); pen.put(X, Q, full ? '•' : '=', full ? [138, 176, 255] : c, bg); pen.put(X + 1, Q, ')', c, bg); } } });
  FX.youngHop = (z, y) => { fx.wave(z, y.x, y.y, { r: 9, t: 0.3, glyphs: '░·', color: '#c8b890' }); FX.jolt(z, y.x, y.y, 3, 0.15); };
  FX.furrow = (z, y, to, T) => { const x0 = y.x, y0 = y.y; fx.add(z, { life: T, until: () => y.dead, draw(pen, t, k) { const L = Math.max(1, len(to.x - x0, to.y - y0)); for (let s = 0; s < L * k; s++) { const u = s / L, h = hash(s, 1, 1); pen.put(x0 + (to.x - x0) * u, y0 + (to.y - y0) * u + (h < 0.3 ? 1 : 0), s > L * k - 4 ? '▲^▴'[s % 3] : '.:▖,'[s & 3], s > L * k - 4 ? [235, 215, 180] : [150, 136, 120]); } } }); };
  FX.youngFire = (z, cells) => { NG.flashCells(z, cells, 0.2, '#ffa050', 1); fx.add(z, { life: 0.5, layer: 'air', clearOf: true, draw(pen, t, k) { for (const c of cells) { const h = 0.9 - k; if (h > 0.1) fx.fire(pen, c.x, c.y, t, h); } } }); };
  NG.young = { Y, COPY, OWN, trick, act, young, comes, count };
})();
