// The Bloom, the fight on the casting floor at the bottom of the old workings (docs/wiki/58-works-iron.md "The fight: the
// Bloom"). Numbers and the floor's layout: works-old-core.js BLOOM, LINES, TROUGH, MOULD. The rest of the place: works-old.js.
// State: hs().bloom once it's won, hs().heart until Brannoch has it, hs().flags.anvil. Logs: '[bloom]'.
// The fight in one line: hot enough to dent, dented enough to crack, and then get it wet.
(function () {
  const W = G.world, D = window.DARK_CORE, O = window.OLD_CORE, B = O.BLOOM, H = window.HALL_CORE, T = window.HALL_TUNING, DARK = G.dark, OLD = G.old, F = O.FLOOR, Q = O.TROUGH, hs = () => G.hall.state();
  const won = () => !!hs().bloom, inRect = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1, glow = (r, color, intensity, flicker = 0.1) => Object.assign(W.light({ radius: r, color, intensity, flicker }), { _scaled: true });
  const onFloor = (x, y) => inRect(F, x, y), open = (z, x, y) => onFloor(x, y) && z.inside(x, y) && !z.tileSolid(x, y);
  const SIDES = ['front', 'back', 'near', 'far', 'top'], NAME = { front: 'front', back: 'back', near: 'near side', far: 'far side', top: 'top' };

  // ---------------------------------------------------------------- how it's drawn: thirteen by seven, facing right. A letter is a plate, and the rest is what's underneath
  const BODY = ['    TTTTT    ', '  AAAAAAAAA  ', ' B:::::::::FF', 'BB:::::o:o:FF', ' B::::::-::FF', '  NNNNNNNNN  ', '  /█\\   /█\\  '], ARMS = ['  TTTTT      ', ' AAAAAAAAAA__', 'BB:::::::::FF', 'BB::::::o:oFF', 'BB:::::::-:FF', ' NNNNNNNNNN--', '  /█\\   /█\\  '], HEAP = ['             ', '     TTTT    ', '   AAAAAAAA  ', ' BB:::::::FF ', 'BB:::::::::FF', 'BNNNNNNNNNNNF', '             '];
  const KEY = { T: 'top', A: 'far', B: 'back', F: 'front', N: 'near' }, TURN = { '/': '\\', '\\': '/' }, looks = new Map();
  function look(e) {
    const base = e.awake ? (e.low > 0 ? ARMS : BODY) : HEAP, key = (base === HEAP ? 'h' : base === ARMS ? 'l' : 'b') + e.face + SIDES.map((s) => (e.plates[s].on ? e.plates[s].n : '-')).join('');
    if (e.lookKey === key) return; e.lookKey = key; let s = looks.get(key);
    if (!s) {
      const seen = { top: 0, far: 0, back: 0, front: 0, near: 0 };
      s = base.map((r) => { const line = Array.from(r).map((c) => { const k = KEY[c]; if (!k) return c; const q = e.plates[k], n = seen[k]++; if (!q.on) return ':'; if (q.n >= B.dents) return n % 2 ? '╳' : '▓'; return n % 4 === 1 && Math.floor(n / 4) < q.n * 2 ? '×' : '▓'; }); return (e.face > 0 ? line : line.reverse().map((c) => TURN[c] || c)).join(''); }); looks.set(key, s);
    }
    e.sprite = s;
  }
  const HOT = ['#62626e', '#b8483a', '#ff8a3a', '#fff0d0'], CORE = ['#7a4a3a', '#ff8a4a', '#ffd070', '#ffffff'], step = (e) => (e.heat >= 3 ? 3 : e.heat >= B.hot ? 2 : e.heat >= B.soft ? 1 : 0);
  const bodyAt = (e, x = e.x, y = e.y) => ({ x0: x - 6, x1: x + 6, y0: y - 3, y1: y + 3 }), touching = (e, x, y, m = 0) => Math.abs(x - e.x) <= 6 + m && Math.abs(y - e.y) <= 3 + m;
  const off = (e) => SIDES.filter((s) => !e.plates[s].on).length;

  // ---------------------------------------------------------------- the lines of jets, and the mould
  const lines = (z) => z._lines || [];
  function setLine(z, L, on, how) {
    if (L.bent && on) return; L.on = on; for (const e of z.entities.filter((q) => q.line === L)) z.remove(e);
    if (on) for (let x = L.x0 + 3; x <= L.x1; x += 9) z.spawn({ kind: 'thing', id: 'bl_jet' + L.n + '_' + x, x, y: L.y, line: L, glyph: '"', color: '#8ab8ff', name: 'a line of jets', verb: null, solid: false, light: glow(12, '#ff9a5a', 1, 0.2) });
    L.valve.name = L.bent ? 'a valve on a bent line' : on ? 'an open valve' : 'a shut valve'; L.valve.color = L.bent ? '#6a5a50' : on ? '#ff9a5a' : '#8a98a8'; L.valve._rgb = W.rgb(L.valve.color); z.invalidate(); if (how) console.log('[bloom] line', L.n, on ? 'lit' : 'shut', 'by', how);
  }
  G.registerEntityKind('blvalve', { layer: 2, remember: true, verb: (e) => (won() || e.L.bent ? null : e.L.on ? 'shut' : 'open'), defaults: { solid: true, glyph: '⊕', color: '#8a98a8', name: 'a shut valve', desc: 'A valve as big as a cartwheel, for one line of jets.' }, onBump(e, z) {
    const L = e.L; if (won()) return W.log('The valve is shut, and it can stay that way.', 'muted'); if (L.bent) return W.log('The line is bent flat. Nothing will come through it now.', 'muted'); if (z.t < (L.cd || 0)) return; L.cd = z.t + 0.45;
    setLine(z, L, !L.on, 'you'); z.float(e.x, e.y - 1, L.on ? 'fwoomp' : 'squeak', L.on ? '#ff9a5a' : '#a0b0c0', 0.8);
    const b = z.find('bloom'); if (b && !b.dead && !b.awake) wake(b, z);
  } });
  const overJets = (e, z) => lines(z).find((L) => L.on && Math.abs(L.y - e.y) <= 4 && e.x + 6 >= L.x0 && e.x - 6 <= L.x1);

  // ---------------------------------------------------------------- blows
  const cellsOf = (z, x0, y0, x1, y1, not) => { const out = []; for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) if (open(z, x, y) && !(not && not(x, y))) out.push({ x, y }); return out; };
  const under = (cs, p) => cs.some((c) => c.x === p.x && c.y === p.y);
  function blow(e, z, cells, tell, dmg, name, o = {}) {
    e.busy = tell + (o.after || 0.25);
    return z.telegraph(cells, tell, (cs) => {
      if (e.dead) return; const p = z.player; if (o.boom) W.fx.shake(z, o.boom, 0.3); if (o.dust) W.fx.bits(z, o.dust.x, o.dust.y, { n: 22, w: 10, h: 2, glyphs: '.,:\'', colors: o.hot ? ['#ffb060', '#ff7a3a'] : ['#8a8a92', '#6a6a72'], speed: 26, life: 0.7 });
      if (under(cs, p)) W.hostileHit({ damage: dmg, blockable: true, by: e, name, burns: !!o.burns, knock: o.knock === 0 ? undefined : { dx: Math.sign(p.x - e.x) || e.face, dy: Math.sign(p.y - e.y), n: o.knock || 2 } }, z); if (o.then) o.then(cs);
    }, step(e) ? '#a04a2a' : '#5a5a68', { style: 'shadow', full: true });
  }
  const MOVES = {
    stamp(e, z) {   // one foot down, and a crack that runs along the floor at you. It stops at sand and at the trough
      const p = z.player, x = e.x + e.face * 6; blow(e, z, cellsOf(z, x - 5, e.y - 1, x + 5, e.y + 5, (a, b) => touching(e, a, b)), B.stamp.tell, B.stamp.dmg, 'an iron foot', { boom: 5, dust: { x, y: e.y + 4 }, then() {
        const dx = p.x - x, dy = p.y - e.y, d = Math.hypot(dx, dy * 1.6) || 1, path = []; for (let k = 4; k < B.stamp.lane; k++) { const a = x + dx / d * k, b = e.y + 2 + dy / d * k; const c = cellsOf(z, a - 1, b - 1, a + 1, b + 0.5); if (!c.length || c.some((q) => z.tileAt(q.x, q.y).ch === 's')) break; for (const q of c) if (!path.some((o) => o.x === q.x && o.y === q.y)) path.push(Object.assign(q, { k })); }
        for (let n = 0; n < 4; n++) { const part = path.filter((q) => Math.floor((q.k - 4) / 6) === n); if (part.length) z.telegraph(part, 0.3 + n * 0.16, (cs) => { if (!e.dead && under(cs, z.player)) W.hostileHit({ damage: Math.round(B.stamp.dmg * 0.7), hazard: true, by: e, name: 'a crack in the floor' }, z); }, '#8a7a6a', { style: 'lane' }); }
      } });
    },
    arms(e, z) {   // both arms down in front. It stays bent over, and then you can reach the top of it
      const x = e.x + e.face * 12; blow(e, z, cellsOf(z, x - 7, e.y - 4, x + 7, e.y + 4, (a, b) => touching(e, a, b)), B.arms.tell, B.arms.dmg, 'both its arms', { boom: 8, knock: 4, dust: { x, y: e.y }, after: B.arms.low, then() { e.low = B.arms.low; look(e); W.logOnce('bloom:low', 'It\'s bent right over with both hands on the floor. You could reach the top of it now.', 'c-acc'); } });
    },
    slab(e, z) {   // a piece of the floor, thrown flat
      const p = z.player, x = p.x + Math.round((p.x - (e.px == null ? p.x : e.px)) * 0.6), y = p.y; blow(e, z, cellsOf(z, x - 5, y - 1, x + 5, y + 2), B.slab.tell, B.slab.dmg, 'a slab of iron', { boom: 5, dust: { x, y } }); const from = { x: e.x, y: e.y - 3 };
      W.fx.add(z, { life: B.slab.tell, layer: 'air', draw(pen, t, k) { const a = from.x + (x - from.x) * k, b = from.y + (y - from.y) * k - Math.sin(k * Math.PI) * 8; for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) pen.put(a + i, b + j, '▓', [120, 116, 124]); } });
    },
    sweep(e, z) { blow(e, z, cellsOf(z, e.x - 12, e.y - 6, e.x + 12, e.y + 6, (a, b) => touching(e, a, b) || Math.hypot((a - e.x) / 12.5, (b - e.y) / 6.5) > 1), B.sweep.tell, B.sweep.dmg, 'a red-hot arm', { burns: true, knock: 3, hot: true, dust: { x: e.x, y: e.y + 3 } }); },
    spit(e, z) {   // sparks and drops off it, all round where you are
      const p = z.player; e.busy = 0.5; for (let n = 0; n < B.spit.n; n++) { const a = n * 2.4, r = n ? 8 : 0, x = Math.round(p.x + Math.cos(a) * r * 1.5), y = Math.round(p.y + Math.sin(a) * r * 0.55); const cells = cellsOf(z, x - 2, y - 1, x + 2, y + 1); if (cells.length) W.lob(z, { x: e.x, y: e.y - 2 }, { x, y }, B.spit.tell + n * 0.07, { cells, glyph: '*', color: '#ffb060', shadowColor: '#8a3a1a', damage: B.spit.dmg, burns: true, by: e, name: 'a drop of hot iron' }); }
    },
    charge(e, z) {   // straight at where you'll be, through anything, leaving its footprints burning
      const p = z.player, tx = p.x + Math.max(-9, Math.min(9, (p.x - (e.px == null ? p.x : e.px)) * 1.4)), dx = tx - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy * 1.6) || 1, far = Math.min(B.charge.far, d + 12), ux = dx / d, uy = dy / d, seen = new Set(), cells = [];
      e.face = Math.sign(dx) || e.face; look(e); for (let k = 7; k <= far; k += 1.5) for (const c of cellsOf(z, e.x + ux * k - 3, e.y + uy * k - 2, e.x + ux * k + 3, e.y + uy * k + 2, (a, b) => touching(e, a, b))) { const i = c.y * z.w + c.x; if (!seen.has(i)) { seen.add(i); cells.push(c); } }
      e.busy = B.charge.tell; z.telegraph(cells, B.charge.tell, () => { if (e.dead) return; e.run = { ux, uy, left: far, x: e.x, y: e.y, hit: false, k: 0 }; }, '#c85a2a', { style: 'lane', full: true });
    },
  };
  function running(e, z, dt) {
    const r = e.run, p = z.player; let go = B.charge.speed * dt;
    while (go > 0 && e.run) {
      const s = Math.min(1, go); go -= s; r.left -= s; r.k += s; r.x += r.ux * s; r.y += r.uy * s; put(e, r.x, r.y);
      if (touching(e, p.x, p.y)) { const dy = Math.sign(p.y - e.y); clear(e, z, r.ux, r.uy); if (!r.hit) { r.hit = true; const to = Math.sign(p.y - e.y) || dy; W.hostileHit({ damage: B.charge.dmg, burns: true, blockable: true, by: e, name: 'the whole weight of it', knock: { dx: to ? 0 : Math.sign(p.x - e.x) || 1, dy: to, n: 3 } }, z); } }
      const pl = z.entities.find((q) => q.kind === 'blplate' && !q.dead && touching(e, q.x, q.y, 1));
      if (pl) { z.remove(pl); W.fx.shake(z, 9, 0.4); W.fx.bits(z, pl.x, pl.y, { n: 30, glyphs: '▓×\'', colors: ['#d0d0d8', '#ffb060'], speed: 40, life: 0.8 }); dent(e, z, 'front', 2); e.run = null; e.daze = B.stand; z.float(e.x, e.y - 5, 'CLANG', '#ffffff', 1); W.log('It runs straight into its own plate. The plate breaks, and the front of it has two new dents in it.', 'c-good'); console.log('[bloom] ran into a plate'); return; }
      if (r.k > 4) { r.k = 0; print(z, e.x - Math.sign(r.ux) * 5, e.y + 3); } if (wet(e, z)) return; if (r.left <= 0) { e.run = null; e.wait = 0.5; }
    }
  }
  function print(z, x, y) { const cells = cellsOf(z, x - 1, y, x + 1, y); if (cells.length) z._prints.push({ cells, t: B.print.secs }); }
  const put = (e, x, y) => { e.x = Math.max(F.x0 + 6, Math.min(F.x1 - 6, Math.round(x))); e.y = Math.max(F.y0 + 3, Math.min(F.y1 - 3, Math.round(y))); };

  // It's 13 by 7 and solid, and a knock can't get you out from under it: so whatever puts it on top of you puts you beside it first.
  // `ux`, `uy`: the way it's going, so you're thrown to the side of that and not back in front
  function clear(e, z, ux = 0, uy = 0) {
    const p = z.player; if (!touching(e, p.x, p.y)) return false; let best = null, least = 1e9;
    for (let y = e.y - 9; y <= e.y + 9; y++) for (let x = e.x - 14; x <= e.x + 14; x++) { if (touching(e, x, y) || !open(z, x, y) || z.blocked(x, y)) continue; const ahead = ((x - e.x) * ux + (y - e.y) * uy) >= 6.5, d = Math.hypot(x - p.x, (y - p.y) * 1.6) + (ahead ? 6 : 0); if (d < least) { least = d; best = [x, y]; } }
    if (best) W.teleport(best[0], best[1]); return !!best;
  }

  // ---------------------------------------------------------------- dents, the trough, the plates
  function dent(e, z, side, n = 1) {
    let s = side; if (!e.plates[s].on || e.plates[s].n >= B.dents) { s = SIDES.filter((k) => e.plates[k].on && e.plates[k].n < B.dents).sort((a, b) => e.plates[b].n - e.plates[a].n)[0]; if (!s) { W.logOnce('bloom:all', 'Everything that\'s still on it is cracked right across. It wants cold water.', 'c-acc'); return; } if (side === s) return; if (!n) return; }
    const q = e.plates[s]; q.n = Math.min(B.dents, q.n + n); e.lookKey = null; look(e); z.float(e.x, e.y - 4, q.n >= B.dents ? 'CRACK' : 'dent', q.n >= B.dents ? '#ffffff' : '#ffd0a0', 0.8); bar(e);
    if (q.n >= B.dents) { W.log('A crack runs right across the plate on its ' + NAME[s] + '.', 'c-good'); W.logOnce('bloom:crack', 'The plate\'s still on. Iron this hot would come apart if it got wet.', 'c-acc'); } console.log('[bloom] dent in the', s, q.n);
  }
  const bar = (e) => { e.hp = Math.max(1, SIDES.reduce((n, s) => n + (e.plates[s].on ? 20 - Math.min(3, e.plates[s].n) * 4 : 0), 0)); };
  // it's in the trough. True if that did anything
  function wet(e, z) {
    if (!(e.heat >= B.soft) || !(e.x + 3 >= Q.x0 && e.x - 3 <= Q.x1 && e.y + 2 >= Q.y0 && e.y - 2 <= Q.y1)) return false;
    const ready = SIDES.filter((s) => e.plates[s].on && e.plates[s].n >= B.dents), lost = SIDES.filter((s) => e.plates[s].on && e.plates[s].n > 0 && e.plates[s].n < B.dents); e.heat = 0; e.run = null; e.low = 0; e.daze = B.dazed; e.crossed = false; e.lookKey = null;
    W.fx.shake(z, 8, 0.6); z.float(e.x, e.y - 5, 'TSSSSSSSS', '#e0e8f0', 1.4); steam(e, z); console.log('[bloom] quenched; ready', ready.join() || 'none', 'lost', lost.join() || 'none');
    const mid = (Q.x0 + Q.x1) / 2, side = z.player.x < mid ? 1 : -1;   // they're thrown out on the side away from you
    ready.forEach((s, n) => { e.plates[s] = { on: false, n: 0 }; const x = (side < 0 ? Q.x0 - 7 : Q.x1 + 7) + side * n * 5, y = Math.max(F.y0 + 4, Math.min(F.y1 - 4, e.y + (n % 2 ? 4 : -4))); z.spawn({ kind: 'blplate', id: 'bl_plate' + z.t.toFixed(2) + s, x, y, side: s }); });
    for (const s of lost) e.plates[s].n = 0; bar(e); look(e); const n = off(e);
    if (ready.length) W.log((ready.length > 1 ? ['', '', 'Two plates come', 'Three plates come', 'Four plates come', 'All of it comes'][ready.length] : 'The plate on its ' + NAME[ready[0]] + ' comes') + ' off with a bang like a gun, and ' + (ready.length > 1 ? 'land' : 'lands') + ' standing on edge.' + (lost.length ? ' The other dents close up as it cools.' : ''), 'c-good');
    else W.log(lost.length ? 'It goes black in a cloud of steam, and the dents close up as it cools. None of the plates was cracked right across.' : 'It goes black in a cloud of steam. The water has hardened it again, and it isn\'t marked.', 'c-bad');
    if (n >= SIDES.length) return shed(e, z, ready.length), true; if (ready.length && n >= B.learn && !e.said) { e.said = true; W.log('It looks at the water, and then at you. It won\'t walk in there again unless you\'re close enough to grab.', 'c-bad'); } return true;
  }
  function steam(e, z) {
    const cells = cellsOf(z, e.x - 20, e.y - 3, e.x + 20, e.y + 3, (x, y) => touching(e, x, y)); W.fx.add(z, { life: 1.8, layer: 'air', draw(pen, t, k) { for (const c of cells) { const d = Math.abs(c.x - e.x) / 20; if (d < k * 3 && W.fx.hash(c.x, c.y, W.fx.beat(t, 6)) > 0.35 + k * 0.6) pen.put(c.x, c.y - k * 3, '░▒'[c.x % 2], [210, 216, 224]); } } });
    z.telegraph(cells, B.steam.tell, (cs) => { const p = z.player; if (under(cs, p)) W.hostileHit({ damage: B.steam.dmg, burns: true, hazard: true, by: e, name: 'the steam', knock: { dx: Math.sign(p.x - e.x) || 1, dy: 0, n: 3 } }, z); }, '#a0b0c0', { style: 'shadow' });
  }
  G.registerEntityKind('blplate', { layer: 2, remember: true, verb: () => 'shove', defaults: { solid: true, footprint: true, sprite: ['▐█▌', '▐█▌'], spriteAnchor: { x: 1, y: 1 }, glyph: '█', color: '#8a8a96', name: 'one of its plates', desc: 'One of the Bloom\'s own plates, standing on edge where it landed. It\'s as tall as you are, and you can just about shove it along.' }, onBump(e, z) {
    if (won()) return; const p = z.player, dx = p.x < e.x - 1 ? 1 : p.x > e.x + 1 ? -1 : 0, dy = dx ? 0 : p.y < e.y - 1 ? 1 : -1; for (let k = 0; k < (dx ? 3 : 2); k++) { const x = e.x + dx, y = e.y + dy; if ([[-1, 0], [0, 0], [1, 0], [-1, -1], [0, -1], [1, -1]].some(([a, b]) => !open(z, x + a, y + b) || z.entities.some((q) => q !== e && !q.dead && q.solid && W.occupies(q, x + a, y + b)))) break; e.x = x; e.y = y; } z.float(e.x, e.y - 2, 'scrape', '#b0b0bc', 0.5); z.invalidate();
    W.logOnce('bloom:shove', 'You put your shoulder to it and it grates along the floor. It would stop something running.', 'muted');
  } });
  // walking over one while it's soft puts it back on
  function weld(e, z) { if (!(e.heat >= B.hot)) return; const pl = z.entities.find((q) => q.kind === 'blplate' && !q.dead && touching(e, q.x, q.y)); if (!pl) return; z.remove(pl); e.plates[pl.side] = { on: true, n: B.dents - 1 }; e.lookKey = null; look(e); bar(e); z.float(e.x, e.y - 5, 'hssss', '#ffb060', 1); W.log('It walks over the plate you knocked off, and the plate sticks to it and stays. That\'s the ' + NAME[pl.side] + ' covered again, but it was badly dented to begin with.', 'c-bad'); console.log('[bloom] welded the', pl.side, 'back on'); }

  // ---------------------------------------------------------------- what it does
  function wake(e, z) { e.awake = true; e.spriteAlways = true; e.gone = 0; e.wait = 1.8; e.engaged = true; e.lookKey = null; look(e); W.fx.shake(z, 6, 0.8); W.log('The heap of iron in the middle of the floor gets up.', 'c-bad'); console.log('[bloom] awake'); }
  function fresh(e) { e.plates = {}; for (const s of SIDES) e.plates[s] = { on: true, n: 0 }; e.heat = 0; e.awake = e.spriteAlways = e.engaged = false; e.run = null; e.low = e.daze = e.busy = 0; e.wait = 1; e.said = e.bent = e.crossed = false; e.sums = {}; e.last = e.px = e.light = null; e.turnT = e.ax = e.ay = e.pt = e.puffT = 0; e.face = 1; e.lookKey = null; e.x = B.at[0]; e.y = B.at[1]; bar(e); look(e); }
  function reset(e, z) { fresh(e); for (const q of z.entities.slice()) if (q.kind === 'blplate') z.remove(q); for (const L of lines(z)) { L.bent = false; setLine(z, L, false); } z._prints = []; z.combatT = 0; z.invalidate(); console.log('[bloom] settles back into a heap'); }
  const across = (e, p) => (e.x < (Q.x0 + Q.x1) / 2) !== (p.x < (Q.x0 + Q.x1) / 2) && p.y >= Q.y0 - 2 && p.y <= Q.y1 + 2;
  function walk(e, z, tx, ty, dt) {
    const v = B.walk[Math.min(2, step(e))] * dt; e.ax = (e.ax || 0) + v; e.ay = (e.ay || 0) + v * 0.62; const p = z.player;
    const by = (dx, dy) => { const x = e.x + dx, y = e.y + dy; if (Math.abs(p.x - x) <= 6 && Math.abs(p.y - y) <= 3) { W.knock(dx, dy, 0.5); if (Math.abs(p.x - x) <= 6 && Math.abs(p.y - y) <= 3) return; } put(e, x, y); };
    while (e.ax >= 1) { e.ax--; if (e.x !== tx) by(Math.sign(tx - e.x), 0); } while (e.ay >= 1) { e.ay--; if (e.y !== ty) by(0, Math.sign(ty - e.y)); }
  }
  function ai(e, z, dt) {
    const p = z.player, here = onFloor(p.x, p.y); e.stun = 0; if (!e.plates) fresh(e);
    if (!e.awake) { if (here && touching(e, p.x, p.y, B.wake - 6)) wake(e, z); return; }
    e.gone = here ? 0 : (e.gone || 0) + dt; if (e.gone > B.leave) { if (!(G.state.hp <= 0) && !z.dying) W.log('Behind you something very heavy sits down. The valves turn themselves shut, one after another.', 'c-bad'); return reset(e, z); }
    e.engaged = true; clear(e, z); const L = overJets(e, z), was = step(e); if (L) e.heat = Math.min(B.max, e.heat + B.heatUp * dt); else e.heat = Math.max(0, e.heat - B.cool * dt);
    if (step(e) !== was) { e.light = step(e) ? glow(6 + step(e) * 4, step(e) > 1 ? '#ff9a4a' : '#e0503a', 0.8 + step(e) * 0.3, 0.15) : null; z.invalidate(); if (step(e) === 1 && was === 0) W.logOnce('bloom:red', 'It goes a dull red. It looks softer, and it has stopped being slow.', 'c-acc'); if (step(e) === 0) W.logOnce('bloom:black', 'It has gone black again, and hard.', 'muted'); }
    if (e.low > 0 && (e.low -= dt) <= 0) { e.lookKey = null; look(e); }
    if (e.run) return running(e, z, dt); weld(e, z); if (wet(e, z)) return;
    if (e.daze > 0) { e.daze -= dt; return; } if (e.busy > 0) { e.busy -= dt; if (e.busy <= 0) e.wait = rest(e); return; } e.wait -= dt;
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(Math.max(0, Math.abs(dx) - 6), Math.max(0, Math.abs(dy) - 3) * 1.6), n = off(e), hot = e.heat >= B.soft; if (Math.abs(dx) > 5 && !(e.low > 0)) { const f = Math.sign(dx); if (f !== e.face && e.wait > -0.2) { e.turnT = (e.turnT || 0) + dt; if (e.turnT > (hot ? 0.45 : 0.8)) { e.face = f; e.turnT = 0; e.lookKey = null; look(e); } } else e.turnT = 0; }
    // it has learnt what the jets are for: it walks onto one and stamps it flat. Never the last that works
    if (n >= B.bend && !e.bent) { const ok = lines(z).filter((q) => !q.bent), t = ok.filter((q) => q.on).sort((a, b) => Math.abs(a.y - e.y) - Math.abs(b.y - e.y))[0]; if (ok.length > 1 && t) { const tx = Math.max(t.x0 + 4, Math.min(t.x1 - 4, e.x)); if (Math.abs(e.x - tx) <= 2 && Math.abs(e.y + 3 - t.y) <= 2) { e.bent = true; blow(e, z, cellsOf(z, e.x - 9, t.y - 2, e.x + 9, t.y + 2), 0.9, B.stamp.dmg, 'an iron foot', { boom: 9, dust: { x: e.x, y: t.y }, then() { t.bent = true; setLine(z, t, false, 'it'); t.bent = true; W.log('It stamps the whole line of jets flat. That one won\'t light again.', 'c-bad'); } }); return; } return walk(e, z, tx, t.y - 3, dt); } }
    const shy = n >= B.learn && across(e, p) && d > B.shy;
    if (e.wait <= 0) {
      const last = e.last, pick = (a) => { const c = a.filter((m) => m !== last); return (c.length ? c : a)[Math.floor(Math.random() * (c.length || a.length))]; };
      const m = d <= 5 ? (hot ? pick(['sweep', 'arms', 'stamp']) : pick(['arms', 'stamp'])) : hot && d > 9 && !shy ? pick(n >= 2 ? ['charge', 'spit', 'charge'] : ['charge', 'stamp']) : d > 20 ? pick(hot && n >= 2 ? ['slab', 'spit'] : ['slab', 'stamp']) : d < 14 ? 'stamp' : null;
      if (m) { e.last = m; if (m !== 'charge' && Math.abs(dx) > 5) { e.face = Math.sign(dx); e.lookKey = null; } look(e); MOVES[m](e, z); e.px = p.x; return; }
    }
    if (z.t - (e.pt || 0) > 0.4) { e.pt = z.t; e.px = p.x; }
    if (!shy && d > 1) walk(e, z, p.x, p.y, dt);
  }
  const rest = (e) => { const r = B.rest[Math.min(2, step(e))], k = 1 - off(e) * 0.07; return (r[0] + Math.random() * (r[1] - r[0])) * k; };
  G.registerEnemy({
    id: 'bloom', name: 'the Bloom', glyph: 'B', color: HOT[0], hp: 100, atk: B.stamp.dmg, attackSpeed: 0.01, speed: 1, sight: 0, boss: true, dayOk: true, music: 'boss', sprite: HEAP, spriteAnchor: { x: 6, y: 3 }, footprint: true, footprintBox: true, spriteWhole: true, spriteAlways: false,
    drops: {}, desc: 'A lump of raw iron the size of a hay cart. Somebody left it in the furnace when the works shut, and it has grown arms.',
    spriteColor: (ch, i, j, e) => { const s = step(e); return ch === '▓' || ch === '█' || ch === '/' || ch === '\\' ? HOT[s] : ch === '×' ? ['#a8a8b4', '#ffb0a0', '#ffe0b0', '#fff'][s] : ch === '╳' ? '#ffffff' : ch === ':' ? CORE[s] : ch === 'o' ? '#ffe08a' : HOT[s]; }, ai,
    onDamage(e, amount, opts, z) {
      if (!e.plates) return 0; if (!e.awake) wake(e, z); const p = z.player;
      if (!(e.heat >= B.soft)) { z.float(e.x, e.y - 4, 'tang', '#b0b0bc', 0.6); W.logOnce('bloom:ring', 'The blow rings all the way up your arm. It\'s cold iron, and you haven\'t marked it.', 'c-bad'); return 0; }
      const far = Math.abs(p.x - e.x) - 6, side = e.low > 0 ? 'top' : far > 0 ? ((p.x - e.x) * e.face > 0 ? 'front' : 'back') : p.y < e.y ? 'far' : 'near'; e.hitT = 0.14; z.combatT = 4;
      if (opts.src === 'melee' && G.hasAbility('puff') && e.heat >= B.hot && z.t > (e.puffT || 0)) { e.puffT = z.t + 6; e.heat = B.soft + 0.35; z.float(e.x, e.y - 5, 'pfff', '#c0d0e0', 0.8); W.logOnce('bloom:puff', 'The bellows blow some of the heat off it. It slows down, but it\'s still soft.', 'c-good'); }
      const mine = e.sums || (e.sums = {}); const plate = e.plates[side]; if (plate.on && plate.n >= B.dents) { z.float(e.x, e.y - 4, 'clack', '#c0c0c8', 0.5); W.logOnce('bloom:done', 'That plate is cracked already. Hit it somewhere else, or get it to the water.', 'muted'); return 0; }
      if (!plate.on) W.logOnce('bloom:bare', 'There\'s no plate on this side, and the blow goes right through and dents another one from the inside.', 'c-good');
      mine[side] = (mine[side] || 0) + amount * (plate.on ? 1 : 0.6); while (mine[side] >= B.dent) { mine[side] -= B.dent; dent(e, z, side); } return 0;
    },
    onFlash(e) { e.stun = 0; return undefined; },
  });

  // ---------------------------------------------------------------- the end: what's left of it runs from one warm place to the next
  function shed(e, z, last = 1) {
    const x = e.x > Q.x0 - 3 && e.x < Q.x1 + 3 && e.y > Q.y0 - 3 && e.y < Q.y1 + 3 ? (e.x < (Q.x0 + Q.x1) / 2 ? Q.x0 - 3 : Q.x1 + 3) : e.x, y = e.y; e.dead = true;   // on the bank: it can't cross the water
    z.remove(e); for (const q of z.entities.slice()) if (q.kind === 'blplate') z.remove(q); for (const L of lines(z)) if (!L.bent) setLine(z, L, true, 'the last of it');
    z.spawn({ kind: 'bllump', id: 'bl_lump', x, y, kicks: B.lump.kicks }); W.fx.shake(z, 9, 0.8); W.log((last > 1 ? 'That was the last of its plates' : 'That was its last plate') + ', and there\'s hardly anything left inside. It\'s a small bright lump about the size of a dog. Every line of jets that still works comes on by itself, and it\'s off across the floor to the nearest.', 'c-ff');
    W.hint('It goes from one warm place to the next. There\'s a pilot light under the mould that never goes out.'); z._lumpHint = W.hintLine; console.log('[bloom] the last plate is off'); G.old.lumpAt = z.t;
  }
  G.registerEntityKind('bllump', { layer: 3, remember: false, verb: () => null, defaults: { solid: false, sprite: ['▄█▄', '▀▀▀'], spriteAnchor: { x: 1, y: 1 }, glyph: '█', color: '#fff4d8', spriteAlways: true, name: 'what\'s left of the Bloom', desc: 'White hot, and very quick on its feet for something that hasn\'t got any.' }, init(e) { e.light = glow(13, '#ffe0a0', 1.5, 0.2); } });
  function lumpFrame(z, dt) {
    const e = z.find('bl_lump'); if (!e) return; const p = z.player, L = lines(z).filter((q) => q.on), M = O.MOULD; z.combatT = 2;
    if (!onFloor(p.x, p.y)) { e.gone = (e.gone || 0) + dt; if (e.gone > 20) e.gone = 0; }
    if (!L.length) { if (!e.goal || !(e.goal.mould || e.goal.V)) { const s = e.kicks > 0 && lines(z).filter((q) => !q.bent && Math.abs(q.valve.x - p.x) > 16); if (s && s.length) { const q = s[Math.floor(Math.random() * s.length)]; e.kicks--; e.goal = { V: q, x: q.valve.x + (q.valve.x > 84 ? 1 : -1), y: q.valve.y }; W.log('There\'s nothing left burning, so it runs for one of the valves. You could get there first.', 'c-bad'); } else e.goal = { x: M.x, y: M.y, mould: true }; } } else if (!e.goal || e.goal.mould || e.goal.V || (e.goal.L && !e.goal.L.on) || (e.stay = (e.stay || 0) - dt) <= 0) { const o = L.length > 1 ? L.filter((q) => !e.goal || q !== e.goal.L) : L, q = o[Math.floor(Math.random() * o.length)]; e.goal = { L: q, x: q.x0 + 2 + Math.floor(Math.random() * (q.x1 - q.x0 - 4)), y: q.y }; e.stay = 2.4; }
    let dx = e.goal.x - e.x, dy = e.goal.y - e.y; const inWater = (x, y) => x >= Q.x0 - 1 && x <= Q.x1 + 1 && y >= Q.y0 - 1 && y <= Q.y1 + 1;
    // round the trough, not through it
    if ((e.x < Q.x0) !== (e.goal.x < Q.x0) && Math.min(e.y, e.goal.y) <= Q.y1 + 1 && Math.max(e.y, e.goal.y) >= Q.y0 - 1) { const up = (e.y + e.goal.y) / 2 < (Q.y0 + Q.y1) / 2, ry = up ? Q.y0 - 3 : Q.y1 + 3; if (Math.abs(e.y - ry) > 0) { dx = 0; dy = ry - e.y; } else { dy = 0; } }
    e.ax = (e.ax || 0) + B.lump.speed * dt; e.ay = (e.ay || 0) + B.lump.speed * 0.62 * dt; while (e.ax >= 1) { e.ax--; if (dx && Math.sign(dx) && !inWater(e.x + Math.sign(dx), e.y)) { e.x += Math.sign(dx); dx -= Math.sign(dx); } } while (e.ay >= 1) { e.ay--; if (dy && !inWater(e.x, e.y + Math.sign(dy))) { e.y += Math.sign(dy); dy -= Math.sign(dy); } }
    if (Math.abs(p.x - e.x) <= 2 && Math.abs(p.y - e.y) <= 1 && z.t > (e.hitCd || 0)) { e.hitCd = z.t + 1.2; W.hostileHit({ damage: B.lump.dmg, burns: true, hazard: true, name: 'the bright lump', knock: { dx: Math.sign(p.x - e.x) || 1, dy: 0, n: 2 } }, z); }
    // it can open a valve itself, a time or two: it has to get there, and it won't come near one you're standing by
    if (e.goal.V) { const q = e.goal.V, by = Math.abs(p.x - q.valve.x) <= 4 && Math.abs(p.y - q.valve.y) <= 3, at = Math.abs(e.x - e.goal.x) <= 1 && Math.abs(e.y - e.goal.y) <= 1; if (by) { e.goal = { x: M.x, y: M.y, mould: true }; W.log('You\'re standing by the valve, and it thinks better of it.', 'c-good'); } else if (at) { setLine(z, q, true, 'the lump'); z.float(q.valve.x, q.valve.y - 1, 'clunk', '#ff9a5a', 1); W.log('It butts the valve, and that line lights again.', 'c-bad'); e.goal = null; return; } }
    if (e.goal.mould && Math.abs(e.x - M.x) <= 2 && Math.abs(e.y - M.y) <= 2) finish(z, e);
  }
  function finish(z, e) {
    const h = hs(); z.remove(e); h.bloom = true; h.heart = true; (h.flags || (h.flags = {})).anvil = true; z.combatT = 0; console.log('[bloom] won at playTime', Math.round(G.state.playTime)); const m = z.find('bl_mould'); if (m) { OLD.cast = true; mould(m); } if (W.hintLine && W.hintLine === z._lumpHint) W.hintLine = null;
    G.gain(B.ff[0]); G.give('foundersclogs'); G.findSecret('works_bloom'); G.discover('n_bloom'); post(z);
    G.ui.dialog([{ who: 'the mould', text: 'There\'s nowhere else warm to go. It stops at the edge of the mould, puts one corner in, and then climbs in and pulls itself about until it fits.\n\nIt goes orange, and red, and then for a long time nothing happens.' }, { who: 'the mould', text: 'When you knock the sides off, it\'s an anvil. It rings when you tap it, and it sounds pleased.\n\nThere\'s a lump the size of your fist left over, still warm. It beats.\n\nYou have the Bloom\'s heart, 10,000 fireflies, and a pair of clogs somebody left beside the mould.' }]);
    W.log('The Bloom has run out of warm places, and it\'s an anvil now. That can go up to the village, and Brannoch will want to see the piece in your pocket.', 'c-good'); W.log('There\'s a lamp post at the back of the casting floor, with a gas main running up it as thick as you are.', 'c-acc'); G.save(); z.invalidate(); DARK.sync(z);
  }
  const mould = (e) => { e.sprite = won() ? (OLD.cast ? ['▄▄▄▄▄▄▄', ' ▀███▀ ', ' ▄███▄ '] : ['       ', '▁ ___ ▁', '▔▔▔▔▔▔▔']) : ['╔═════╗', '║▄▄▄▄▄║', '╚═════╝']; e.color = won() ? '#8a8a96' : '#a08a70'; e._rgb = W.rgb(e.color); e.name = won() ? 'the mould, with the sides off' : 'a mould'; };

  // ---------------------------------------------------------------- the floor, each frame
  OLD.fight = (z, dt) => {
    const p = z.player; if (!onFloor(p.x, p.y) && !z.find('bl_lump')) { if (z._prints.length) z._prints = []; return; } lumpFrame(z, dt); if (z.dying) return;
    for (const q of z._prints.slice()) if ((q.t -= dt) <= 0) z._prints.splice(z._prints.indexOf(q), 1);
    z._burnT = Math.max(0, (z._burnT || 0) - dt); if (z._burnT > 0) return;
    const L = lines(z).find((q) => q.on && (p.y === q.y || p.y === q.y - 1) && p.x >= q.x0 && p.x <= q.x1); if (L) { z._burnT = B.jet.every; W.hostileHit({ damage: B.jet.dmg, burns: true, hazard: true, name: 'a gas jet' }, z); W.logOnce('bloom:jet', 'The jets are as hot as they look. You can walk round the end of a line.', 'c-bad'); }
    else if (z._prints.some((q) => under(q.cells, p))) { z._burnT = B.jet.every; W.hostileHit({ damage: B.print.dmg, burns: true, hazard: true, name: 'a burning footprint' }, z); }
  };
  OLD.hud = (z) => { const e = z.find('bloom'); if (!e || !e.awake || !e.plates) return z.find('bl_lump') ? ['lines lit', lines(z).filter((L) => L.on).length + ''] : null; return ['plates', SIDES.map((s) => NAME[s].replace(' side', '') + ' ' + (e.plates[s].on ? (e.plates[s].n >= B.dents ? '╳' : e.plates[s].n) : '-')).join('  ')]; };
  const picture = (z) => W.fx.add(z, { life: 1e9, layer: 'ground', still: () => !(onFloor(z.player.x, z.player.y) && (lines(z).some((L) => L.on) || z._prints.length)), draw(pen, t, k, zz) {
    for (const L of lines(zz)) if (L.on) for (let x = L.x0; x <= L.x1; x++) { const h0 = W.fx.hash(x, L.n, W.fx.beat(t, 9)); pen.put(x, L.y, '^*"'[Math.floor(h0 * 3)], h0 > 0.5 ? [255, 190, 110] : [255, 140, 70], [70, 28, 16]); pen.put(x, L.y - 1, h0 > 0.35 ? '\'' : '"', [150, 180, 255]); for (const b of [-2, 1, 2]) pen.glow(x, L.y + b, [255, 130, 60], b === 1 ? 0.2 : 0.1); }
    for (const q of zz._prints) for (const c of q.cells) W.fx.fire(pen, c.x, c.y, t + c.x, Math.min(1, q.t / 2)); const M = O.MOULD, f = W.fx.hash(1, 1, W.fx.beat(t, 8)); if (!won()) pen.put(M.x, M.y + 2, f > 0.5 ? '^' : '"', [140, 180, 255]);
  } });
  function post(z) { if (won() && !z.find('post_e2')) z.spawn({ kind: 'wpost', id: 'post_e2', post: 'e2', x: D.POSTS.e2.x, y: D.POSTS.e2.y }); }
  OLD.wake = (z) => {
    OLD.cast = false;   // the anvil stands in the mould for the visit that made it, and in the village after that
    z._prints = []; picture(z); z._lines = O.LINES.map(([x0, x1, y, vx], n) => ({ n, x0, x1, y, on: false, bent: false, valve: z.find('bl_valve' + n) })); for (const L of z._lines) L.valve.L = L; const e = z.find('bloom'); if (e) fresh(e); post(z); mould(z.find('bl_mould'));
    OLD.lamps(z);
  };
  OLD.lamps = (z) => { for (const q of z.entities) if (q.floorLamp) q.light = (hs().gasRooms || 0) >= 3 ? glow(24, '#c8b8a8', 0.75, 0.04) : null; z.invalidate(); };
  DARK.talk.e2 = (e, z) => {
    const h = hs(), P = T.POSTS.e2, q = h.posts.e2, up = { label: 'go back up to the hall', fn: () => G.hall.enter('hatch') }, leave = { label: 'leave it', fn() {} }, does = 'enough gas for ' + T.GAS.cast + ' more machines, and twice as much ore from the ore post';
    if (q) return G.ui.say(P.name, q.on ? 'It\'s burning ' + G.fmt(H.postLight(h, 'e2')) + ' light a minute. While it does, the hall has ' + does + '.' : 'It\'s dark. You can light it again from here or from the order book.', [q.on ? { label: 'put it out', fn: () => { H.setPost(h, 'e2', false); DARK.sync(z); } } : { label: 'light it (' + G.fmt(P.light) + ' light a minute)', fn: () => { if (!H.setPost(h, 'e2', true).ok) W.log('There aren\'t enough candles on the shelf to start it.', 'c-bad'); DARK.sync(z); } }, up, leave]);
    G.ui.say(P.name, 'A lamp post with a gas main as thick as you are running up the back of it. Lit, it would burn ' + G.fmt(P.light) + ' light a minute, and the hall would have ' + does + '.\n\nThere\'s nothing left down here to come and put it out.', [{ label: 'light it', cls: h.light >= H.toStart('e2') ? 'ffbtn' : 'cant', fn: () => { if (h.light < H.toStart('e2')) return W.log('It takes ' + G.fmt(H.toStart('e2')) + ' candles on the shelf to start it, and there are ' + G.fmt(Math.floor(h.light)) + '.', 'c-bad'); H.winPost(h, 'e2'); G.save(); DARK.sync(z); console.log('[bloom] the casting floor\'s post is lit'); W.log('The post catches with a thump you can feel in your feet, and the main starts to hum.', 'c-good'); W.log('Up in the works there\'s gas for ' + T.GAS.cast + ' more machines.', 'c-ff'); } }, { label: 'not yet', fn() {} }, up]);
  };
  G.ABILITIES.planted = 'knocks and drags move you half as far (js/core/player.js knockScale, pullScale; the founder\'s clogs)';
  G.registerItem({ id: 'foundersclogs', name: 'the founder\'s clogs', slot: 'feet', ability: 'planted', stats: { def: 3, hp: 20 }, color: '#9a8a7a', does: 'whatever knocks you about or drags you along moves you half as far', desc: 'Wooden clogs with iron soles, left standing side by side next to the mould. They\'re the only thing in there that wasn\'t covered in rust.' });
  G.registerNote({ id: 'n_bloom', cat: 'creatures', title: 'the Bloom', text: 'A bloom is a lump of raw iron as it comes out of the furnace, before anybody has worked it. The foreman left this one in and wrote TAKE IT OUT WHEN IT MOVES on the slate, and then the works shut.\n\nCold, nothing marks it. Hot, it dents. Dented all over and dropped in cold water, it comes apart. It\'s an **anvil** now, and it stands in the village.' });
  G.registerSecret('works_bloom', 'when it moved');
  // put on the floor of the zone works-old.js registers
  const valveAt = ([, , y, x]) => ({ x, y });
  G.data.zones[O.ZID].entities.push(
    { kind: 'enemy', enemy: 'bloom', id: 'bloom', x: B.at[0], y: B.at[1], when: () => !won() }, ...O.LINES.map((L, n) => Object.assign({ kind: 'blvalve', id: 'bl_valve' + n }, valveAt(L))),
    { kind: 'thing', id: 'bl_mould', x: O.MOULD.x, y: O.MOULD.y, solid: true, footprint: true, spriteAnchor: { x: 3, y: 1 }, sprite: ['╔═════╗', '║▄▄▄▄▄║', '╚═════╝'], color: '#a08a70', verb: null, name: 'a mould', light: { radius: 4, color: '#8ab8ff', intensity: 0.7, flicker: 0.1 }, desc: () => (won() && OLD.cast ? 'The anvil, standing in what\'s left of its mould. It\'s still ticking as it cools.' : won() ? 'The sides of the mould are lying on the floor, and the anvil has gone up to the village.' : 'An iron mould the shape of an anvil, with a small blue pilot light burning under it. It has never been filled.') },
    { kind: 'sign', id: 'bl_slate', x: 92, y: 57, glyph: '▤', color: '#a8b0b8', name: 'the foreman\'s slate', text: () => 'TAKE IT OUT WHEN IT MOVES.\n\nUnder that, in the same chalk: "Heat, hammer, quench. In that order, Tom."' },
    ...[[34, 58], [64, 58], [104, 58], [134, 58], [34, 96], [70, 97], [98, 97], [134, 96]].map(([x, y], n) => ({ kind: 'thing', id: 'bl_lamp' + n, x, y, floorLamp: true, solid: false, verb: null, glyph: '¤', color: '#e8d8b8', name: 'a gas lamp in the floor', desc: 'A gas lamp behind a grating. It came on when the gate went up.' })));
})();
