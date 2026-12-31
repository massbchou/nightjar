// The Keeper, the fight on the long shelf of the night store (docs/wiki/59-works-night.md "The fight: the Keeper"). Numbers and the room:
// works-night-core.js KEEPER and SHELF. The place and lit(x, y): works-night.js. State: hs().keeper once it's over, hs().night.fell (his pages are
// gone and the lantern isn't out yet), .lost (times you were beaten). Logs: '[keeper]'.
// The fight in one line: he's brick in the light and paper in the dark, and he carries the light: put a lamp out, be somewhere else when he
// comes to see, and hit him from the dark.
(function () {
  const W = G.world, N = window.NIGHT_CORE, B = N.KEEPER, F = N.SHELF, H = window.HALL_CORE, NS = G.night, A = N.A, RAD = Math.PI / 180, hs = () => G.hall.state(), st = NS.st;
  const inRoom = (x, y) => x >= F.x0 && x <= F.x1 && y >= F.y0 && y <= F.y1, won = () => !!hs().keeper, near = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * A), angle = (a, b) => Math.atan2((b.y - a.y) * A, b.x - a.x), norm = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const K = (z) => z._k, phase = (k) => (k.pages > B.pages * 2 / 3 ? 0 : k.pages > B.pages / 3 ? 1 : 2), learnt = (k) => B.pages / B.quire - Math.ceil(k.pages / B.quire);

  // ---------------------------------------------------------------- the light in the room: a lamp to each bay, and his lantern's beam
  const lampOn = (z, b) => b >= 0 && K(z).on[b];
  NS.shelfLit = (z, x, y) => { const k = K(z); if (!k || won() || NS.inDark(z, x, y)) return false; return lampOn(z, F.bay(x, y)) || k.cells.has(y * z.w + x); };
  NS.fallen = (z, x, y) => { const k = K(z), s = k && k.gone.size && F.shelfOf(x, y); return !!s && k.gone.has(s.n); };
  function beam(z, k, from, half, far) {   // every square his lantern shines on
    const key = [Math.round(from.x), Math.round(from.y), Math.round(from.f / RAD), k.gone.size].join(); if (key === k.key) return; k.key = key; const C = new Set(), h = half * RAD, cx = Math.cos(from.f), sy = Math.sin(from.f), ch = Math.cos(h);
    for (let y = Math.max(F.y0, Math.ceil(from.y - far / A)); y <= Math.min(F.y1, from.y + far / A); y++) for (let x = Math.max(F.x0, Math.ceil(from.x - far)); x <= Math.min(F.x1, from.x + far); x++) {
      const dx = x - from.x, dy = (y - from.y) * A, d = Math.hypot(dx, dy); if (d > far || (d > 1 && (dx * cx + dy * sy) / d < ch)) continue;
      const s = F.shelfOf(x, y); if (s && !k.gone.has(s.n)) { const e = Math.max(0, d - 3) / (d || 1); if (F.cut(from.x, from.y, from.x + dx * e, from.y + dy / A * e, k.gone)) continue; } else if (F.cut(from.x, from.y, x, y, k.gone)) continue;
      C.add(y * z.w + x);
    }
    k.cells = C;
  }
  const seen = (z) => K(z).cells.has(z.player.y * z.w + z.player.x) && !NS.inDark(z, z.player.x, z.player.y);
  // paper: his bay is dark, or he's standing in a broken jar's night, and his own lantern isn't on you
  const paper = (z, e) => { const x = e.x, y = Math.max(F.y0, e.y - 2); return !(K(z).shut > 0) && !seen(z) && !NS.shelfLit(z, x, y); };
  function setLamp(z, b, on, why) {
    const k = K(z), l = z.find('ks_lamp' + b); if (k.on[b] === on) return; k.on[b] = on; l.glyph = on ? 'Ö' : 'O'; l.color = on ? '#ffd98a' : '#6a6458'; l._rgb = W.rgb(l.color); l.name = on ? 'a lamp' : 'a lamp, out'; z.dmapKey = ''; k.key = null; console.log('[keeper] lamp', b, on ? 'on' : 'out', why || '');
  }

  // ---------------------------------------------------------------- how he looks: a lantern on a pile of ledgers, shorter as they go
  const PILE = ['▐≡≡≡≡≡▌ ', ' ▐≡≡≡≡≡▌', ' ▐≡≡≡≡▌ ', '▐≡≡≡≡≡≡▌'], looks = new Map();
  function dress(z, e) {
    const k = K(z), rows = 2 + Math.ceil(k.pages / B.pages * 7), soft = paper(z, e), shut = k.shut > 0, key = [rows, soft, shut, k.lantern, k.st === 'reach', phase(k)].join(); if (e.lookKey === key) return; e.lookKey = key; e.soft = soft;
    let L = looks.get(key); if (!L) {
      const head = k.lantern === 'head' ? ['   ╓─╖   ', '   ║Ö║   '] : ['         ', '  ┌───┐  '], body = Array.from({ length: rows }, (v, n) => (PILE[(n * 7 + 1) % PILE.length] + ' ').slice(0, 9)); if (k.st === 'reach') { head[0] = head[0].slice(0, 7) + '/ '; head[1] = head[1].slice(0, 7) + '/ '; }
      if (!shut) { body[1] = '╱' + body[1].slice(1, 8) + '╲'; if (rows > 3) body[2] = '│' + body[2].slice(1, 8) + '│'; } if (shut) for (let n = 0; n < rows; n++) body[n] = '▐███████▌'; else if (!soft) for (let n = 0; n < rows; n++) body[n] = body[n].replace(/≡/g, (c, i) => ((i + n) % 3 ? '▄' : '█'));
      L = head.concat(body, ['  ▟▌ ▐▙  ']); looks.set(key, L);
    }
    e.sprite = L; e.spriteAnchor = { x: 4, y: L.length - 1 }; e.color = soft ? '#dfe4f6' : '#a8644a'; e._rgb = W.rgb(e.color);
  }
  const fits = (x, y) => [Math.max(F.x0 + 5, Math.min(F.x1 - 5, x)), Math.max(F.y0 + 12, Math.min(F.y1 - 1, y))];
  // he doesn't walk through you: you're shoved along
  function put(z, e, x, y) { const p = z.player, h = e.sprite.length; [x, y] = fits(x, y); if (Math.abs(p.x - x) <= 4 && p.y <= y && p.y > y - h) { W.knock(Math.sign(p.x - x) || 1, 0, 1); if (Math.abs(p.x - x) <= 4 && p.y <= y && p.y > y - h) return false; } e.x = x; e.y = y; return true; }
  function walk(z, e, to, v, dt) {
    const k = K(z), d = near(e, to); if (d < 1.5) return true; const m = Math.min(d, v * dt); k.ax = (k.ax || 0) + (to.x - e.x) / d * m; k.ay = (k.ay || 0) + (to.y - e.y) / d * m; const sx = Math.trunc(k.ax), sy = Math.trunc(k.ay); if (sx || sy) { k.ax -= sx; k.ay -= sy; put(z, e, e.x + sx, e.y + sy); } return false;
  }
  function turnTo(k, a, deg, dt) { const d = norm(a - k.f), m = deg * RAD * dt; if (Math.abs(d) <= m) { k.f = a; return true; } k.f = norm(k.f + Math.sign(d) * m); return false; }

  // ---------------------------------------------------------------- his blows
  const cellsIn = (z, x0, y0, x1, y1, keep) => { const C = []; for (let y = Math.max(F.y0, y0); y <= Math.min(F.y1, y1); y++) for (let x = Math.max(F.x0, x0); x <= Math.min(F.x1, x1); x++) if (!z.tileSolid(x, y) && (!keep || keep(x, y))) C.push({ x, y }); return C; };
  const under = (C, p) => C.some((c) => c.x === p.x && c.y === p.y), hurt = (z, e, dmg, name, more) => { if (more && more.down) { const k = K(z); k.wait = Math.max(k.wait, more.down + 1); }   // time to get up and take a step before the next one
    return W.hurtPlayer(W.afterDef(dmg), name, Object.assign({ hit: true, by: e }, more)); };
  const breakIn = (z, C) => { for (const j of z.entities.slice()) if (j.kind === 'njar' && !j.dead && C.some((c) => Math.abs(c.x - j.x) <= 1 && c.y === j.y)) spill(j, z); };
  const MOVES = {
    arm(z, e) {   // the long arm, down his own beam as far as the first shelf
      const p = z.player, k = K(z), o = { x: e.x, y: e.y - 3 }, a = angle(o, p), C = new Map(); for (let r = 4; r <= B.arm.far; r += 0.5) { const x = o.x + Math.cos(a) * r, y = o.y + Math.sin(a) * r / A; if (z.inside(Math.round(x), Math.round(y)) && z.tileSolid(Math.round(x), Math.round(y))) break; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1]]) { const X = Math.round(x) + i, Y = Math.round(y) + j; if (inRoom(X, Y) && !z.tileSolid(X, Y)) C.set(Y * z.w + X, { x: X, y: Y }); } }
      const cells = [...C.values()]; k.busy = B.arm.tell + 0.25; z.telegraph(cells, B.arm.tell, (cs) => { breakIn(z, cs); W.fx.add(z, { life: 0.25, draw(pen, t, q) { for (const c of cs) pen.put(c.x, c.y, '═', [255, 236, 190]); } }); if (under(cs, z.player)) hurt(z, e, B.arm.dmg, 'a very long arm', { knock: { dx: Math.sign(Math.round(Math.cos(a))), dy: Math.sign(Math.round(Math.sin(a))), n: 2 } }); }, '#e8c070', { style: 'lane' });
    },
    stamp(z, e) {   // OVERDUE, where you're going to be
      const p = z.player, k = K(z), x = p.x + Math.max(-7, Math.min(7, (p.x - k.px) * 1.5)) | 0, y = p.y + Math.max(-3, Math.min(3, p.y - k.py)) | 0, C = cellsIn(z, x - 6, y - 2, x + 6, y + 2); k.busy = 0.5;
      z.telegraph(C, B.stamp.tell, (cs) => { breakIn(z, cs); W.fx.shake(z, 5, 0.25); k.marks.push({ x, y, t: 7 }); if (k.marks.length > 5) k.marks.shift(); if (under(cs, z.player)) { hurt(z, e, B.stamp.dmg, 'the stamp', { down: 0.5 }); W.logOnce('keeper:stamp', 'The stamp comes down on you. It says OVERDUE, back to front.', 'c-bad'); } }, '#c84a4a', { style: 'shadow' });
    },
    flight(z, e) {   // pages he has lost
      const p = z.player, k = K(z), dx = p.x - e.x, dy = (p.y - e.y + 3); k.busy = 0.5; z.float(e.x, e.y - 8, 'frrrp', '#f0ecd8', 0.7);
      for (let n = 0; n < B.flight.n; n++) { const a = Math.atan2(dy * A, dx) + (n - 2) * 0.24, u = Math.round(Math.cos(a) * 3), v = Math.round(Math.sin(a) * 2); if (!u && !v) continue; const len = Math.max(Math.abs(u), Math.abs(v)); z.projectile({ x: e.x + Math.sign(u) * 5, y: e.y - 3, dx: Math.sign(u) * (Math.abs(u) === len || n % 2 ? 1 : 0) || 0, dy: Math.sign(v) * (Math.abs(v) >= 1 && (Math.abs(v) === len || n > 2) ? 1 : 0) || (u ? 0 : 1), speed: B.flight.speed + n * 2, range: 30, glyph: '▱', color: '#f4f0dc', damage: W.afterDef(B.flight.dmg), fromPlayer: false, name: 'a page' }); }
    },
    push(z, e) {   // a shelf, over on to you. It stays down
      const p = z.player, k = K(z), s = F.shelves.filter((q) => !k.gone.has(q.n) && NS.lit(z, q.x0 + 1, q.y0 + 5) && p.y >= q.y0 - 1 && p.y <= q.y1 + 1 && Math.abs(p.x - q.x0 - 1) < 13).sort((a, b) => Math.abs(a.x0 - p.x) - Math.abs(b.x0 - p.x))[0]; if (!s) return MOVES.stamp(z, e);
      const d = p.x > s.x0 + 1 ? 1 : -1, C = cellsIn(z, d > 0 ? s.x1 + 1 : s.x0 - 11, s.y0, d > 0 ? s.x1 + 11 : s.x0 - 1, s.y1); k.busy = B.push.tell + 0.3; z.float(s.x0 + 1, s.y0 - 1, 'creeeak', '#e8d0a0', 0.9);
      z.telegraph(C, B.push.tell, (cs) => { k.gone.add(s.n); k.key = null; z.dmapKey = ''; W.fx.shake(z, 8, 0.4); W.fx.bits(z, s.x0 + d * 6, s.y0 + 5, { n: 30, glyphs: '▱▪\'·', colors: ['#f4f0dc', '#c89858', '#b8c8ff'], speed: 24, w: 10, h: 9, life: 0.8 }); if (under(cs, z.player)) hurt(z, e, B.push.dmg, 'a falling shelf', { down: 0.8 }); W.logOnce('keeper:push', 'The whole shelf goes over. That\'s one less to stand behind.', 'c-bad'); }, '#b08050', { style: 'shadow' });
    },
    clap(z, e) {   // both covers shut, like a book
      const k = K(z); k.st = 'clap'; k.busy = B.clap.tell; const C = cellsIn(z, e.x - 9, e.y - 9, e.x + 9, e.y + 3); z.telegraph(C, B.clap.tell, (cs) => { k.shut = B.shut; k.shutFor = 0; k.st = 'sweep'; k.spin = 0; k.visit = 0; z.float(e.x, e.y - 10, 'CLAP', '#ffffff', 0.9); W.fx.shake(z, 5, 0.25); if (under(cs, z.player)) hurt(z, e, B.clap.dmg, 'two covers shutting', { knock: { dx: Math.sign(z.player.x - e.x) || 1, dy: 0, n: 4 } }); W.logOnce('keeper:clap', 'He claps shut like a book, and he\'s brick all over. He\'ll stay shut until he\'s back in the light.', 'c-bad'); }, '#d8b070', { style: 'shadow' });
    },
  };
  // two seconds in his light. Once in each third of the fight it's a jar, and after that you're put out
  function caught(z, e) {
    const k = K(z), p = z.player, ph = phase(k); k.sawT = 0; k.busy = 1; if (k.jarred[ph]) { hurt(z, e, B.throw.dmg, 'being put out', { knock: { dx: Math.sign(p.x - e.x) || 1, dy: 0, n: 8 }, down: 0.8 }); W.log('He picks you up by the collar, carries you out of the light, and drops you.', 'c-bad'); return; }
    k.jarred[ph] = true; k.jar = 0; W.log('"Out of place," he says, and there\'s glass all round you. Push one way and then the other, and it rocks.', 'c-bad'); console.log('[keeper] jarred, third', ph);
    W.fx.add(z, { life: 1e9, layer: 'air', until: () => !k.jar && k.jar !== 0, draw(pen, t) { const q = z.player, s = Math.round(Math.sin(t * 6)); for (const [a, b, c] of [[-2, -1, '╱'], [2, -1, '╲'], [-3, 0, '│'], [3, 0, '│'], [-2, 1, '╰'], [2, 1, '╯'], [-1, 1, '─'], [0, 1, '─'], [1, 1, '─'], [-1, -2, '▁'], [0, -2, '▁'], [1, -2, '▁']]) pen.put(q.x + a + (b < 0 ? s : 0), q.y + b, c, [200, 220, 255]); } });
    W.grab(e, { hold: B.held.secs, perSecond: B.held.per, attack: 'none', breakPresses: B.held.presses, name: 'the jar', onEnd: (zz, why) => { k.jar = null; if (zz.dying || W.zone !== zz) return; night(zz, zz.player.x, zz.player.y); heard(zz, zz.player, 'jar'); const on = near(e, zz.player) < 11; W.log('The jar goes over and breaks' + (on ? ', and it breaks on him.' : '. It\'s dark all round you now.'), 'c-good'); if (on) for (let n = 0; n < 3; n++) page(zz, e); } });
  }
  const night = (z, x, y) => NS.smash(z, x, y, { rx: B.jarR[0], ry: B.jarR[1], t: B.jarSecs });
  function spill(j, z) { if (j.dead) return; z.remove(j); night(z, j.x, j.y); heard(z, j, 'jar'); W.logOnce('keeper:jar', 'The night runs out of the jar over the floor. No lamp in the room can light that, for as long as it lies there.', 'c-good'); console.log('[keeper] a jar broke at', j.x + ',' + j.y); }
  G.registerEntityKind('njar', { layer: 2, verb: () => 'push over', defaults: { solid: true, footprint: true, sprite: ['╭▒╮'], spriteAnchor: { x: 1, y: 0 }, color: '#b8c8ff', name: 'a jar of night', desc: 'A big jar at the end of a shelf, with a night in it. You could push it over.' }, onBump: spill });

  // ---------------------------------------------------------------- hearing, and losing pages
  function heard(z, at, what) { const k = K(z); if (!k || !k.awake || k.st === 'clap') return; if (k.next && k.next.what === 'blow' && what === 'step') return; k.next = { x: at.x, y: at.y, what, b: at.b, t: B.hear[phase(k)] }; }
  function wake(z, e, how) { const k = K(z); if (k.awake) return; k.awake = true; e.engaged = true; e.spriteAlways = true; st().inFight = G.count('deaths'); W.log(how === 'seen' ? '"You\'re out of your place," he says, very politely, and puts down what he was carrying.' : 'At the far end of the shelves somebody very tall stops what he\'s doing and turns round.', 'c-bad'); W.logOnce('keeper:how', 'In the light he\'s as hard as brick. You can see the edges of the pages where it\'s dark.', 'c-acc'); console.log('[keeper] awake,', how); }
  const bar = (e, k) => { e.hp = Math.max(1, k.pages); };
  function page(z, e) {
    const k = K(z); if (k.pages <= 0) return; const was = phase(k), q = learnt(k); k.pages--; k.visit++; k.quiet = 0; bar(e, k); W.fx.bits(z, e.x, e.y - 5, { n: 5, glyphs: '▱▱\'', colors: ['#f4f0dc', '#d8d0b8'], speed: 18, life: 0.9 }); if (k.floor.length < 40) k.floor.push([e.x + Math.round((Math.random() - 0.5) * 16), e.y + Math.round((Math.random() - 0.5) * 6)]);
    if (k.pages <= 0) return fall(z, e); if (k.visit >= B.clapAfter * (NS.inDark(z, e.x, Math.max(F.y0, e.y - 2)) ? 2 : 1) && k.st !== 'clap' && !W.status.has('held')) k.full = true; if (learnt(k) !== q) learn(z, e, learnt(k)); if (phase(k) !== was) turn(z, e, phase(k));
  }
  function learn(z, e, n) { W.log(['', 'A whole quire of him comes loose and goes all over the floor. He won\'t be caught like that again: he\'s going to look behind him first.', '', 'Another quire. He puts a hand flat against the nearest shelf, as if to see how heavy it is.', '', 'There\'s only one quire of him left. He has stopped hurrying, and he\'s listening.'][n] || 'Another quire goes.', 'c-ff'); console.log('[keeper] learnt', n); }
  function turn(z, e, ph) {
    const k = K(z); if (ph === 1) { k.lantern = 'down'; const s = F.shelves.filter((q) => !k.gone.has(q.n) && q.n > 0 && q.n < 7).sort((a, b) => near(e, { x: a.x0, y: a.y1 }) - near(e, { x: b.x0, y: b.y1 }))[0] || F.shelves[1]; k.at = { x: s.x0 + 1, y: s.n < 4 ? s.y1 + 2 : s.y0 - 2, f: k.f }; z.spawn({ kind: 'thing', id: 'ks_lantern', x: k.at.x, y: k.at.y, solid: false, verb: null, glyph: 'Ö', color: '#fff0c0', name: 'his lantern', desc: 'His lantern, standing at the end of a shelf. It\'s turning round by itself.' }); W.log('He takes the lantern off his shoulders and stands it at the end of a shelf. It goes on turning. He comes to look for you without it.', 'c-bad'); }
    if (ph === 2) { k.lantern = 'head'; k.key = null; const l = z.find('ks_lantern'); if (l) z.remove(l); W.log('He takes his lantern back. There\'s so little of him left to carry it that it swings.', 'c-bad'); }
    k.st = 'idle'; k.t = 1; e.lookKey = null; console.log('[keeper] third', ph);
  }

  // ---------------------------------------------------------------- what he does
  function fresh(z, e) {
    const s = z._k = { on: Array(10).fill(true), cells: new Set(), key: null, gone: new Set(), marks: [], floor: [], pages: B.pages, f: 0, st: 'idle', t: 1, lantern: 'head', at: null, awake: false, visit: 0, quiet: 0, sawT: 0, wait: 1.2, busy: 0, shut: 0, sum: 0, jarred: [], full: false, shutFor: 0, next: null, goal: null, spin: 0, px: 0, py: 0, away: 0, n: 3, jar: null };
    for (const j of z.entities.slice()) if (j.kind === 'njar' || j.id === 'ks_lantern') z.remove(j); for (let b = 0; b < 10; b++) { s.on[b] = false; setLamp(z, b, true); }
    if (e) { const at = F.feet(3); e.x = at.x; e.y = at.y; e.engaged = false; e.spriteAlways = false; e.lookKey = null; F.jars.forEach(([x, y], n) => z.spawn({ kind: 'njar', id: 'ks_jar' + n, x, y })); bar(e, s); dress(z, e); } return s;
  }
  const goLight = (k, b) => { k.st = 'go'; k.goal = Object.assign({ b, what: 'round' }, F.feet(b)); };
  function ai(e, z, dt) {
    const k = K(z), p = z.player; if (!k || k.end) return; e.stun = 0; const here = inRoom(p.x, p.y);
    if (!here) { if (k.awake && (k.away += dt) > B.leave) { if (!z.dying) W.log('Behind you he puts the lamps on again, one after another, and picks up his pages.', 'muted'); delete st().inFight; W.fx.clear(z); fresh(z, e); picture(z); NS.handLamp(z); z.combatT = 0; return; } if (!k.awake) return; } else k.away = 0;
    const ph = phase(k), held = W.status.has('held'); k.quiet += dt; k.wait -= dt; if (k.shut > 0 && (k.shut -= dt) <= 0 && (k.shutFor += dt) < B.shutMost && !NS.lit(z, e.x, Math.max(F.y0, e.y - 2))) k.shut = 0.01; if (k.busy > 0) k.busy -= dt;
    if (k.awake) z.combatT = Math.max(z.combatT || 0, 2);
    // the lantern: on his shoulders it looks where he does, and swings once he's thin; on its own it goes round and round
    if (k.lantern === 'down') { k.at.f = norm(k.at.f + B.down * RAD * dt); beam(z, k, k.at, B.half, B.beam); } else beam(z, k, { x: e.x, y: e.y - 3, f: norm(k.f + (ph === 2 ? Math.sin(z.t * 2.4) * B.swing * RAD : 0)) }, k.hood ? 0 : B.half, k.hood ? 0 : B.beam);
    const looking = k.lantern === 'down' || ['look', 'sweep', 'idle', 'behind'].includes(k.st); if (looking) for (let b = 0; b < 10; b++) if (!k.on[b] && !(k.goal && k.goal.b === b && k.st === 'reach')) { const l = F.lamp(b); if (k.cells.has((b < 5 ? l.y + 1 : l.y - 1) * z.w + l.x)) { setLamp(z, b, true, 'his light'); if (k.awake) W.logOnce('keeper:relit', 'His light goes across a lamp you put out, and it comes on again by itself.', 'c-bad'); } }
    const see = here && seen(z); if (see && !k.awake) wake(z, e, 'seen'); dress(z, e);
    if (!k.awake) { if (k.st === 'go') { turnTo(k, angle(e, k.goal), 120, dt); if (walk(z, e, k.goal, 6, dt)) { k.st = 'idle'; k.t = 1.5; k.goal = null; } } else { k.f = norm(k.f + 50 * RAD * dt); if ((k.t -= dt) <= 0) { k.n = (k.n + 1) % 10; goLight(k, F.round[k.n]); } } return; }
    if (held) return; if (z.t - (k.pt || 0) > 0.35) { k.pt = z.t; k.px = p.x; k.py = p.y; }
    if (see) { k.sawT += dt; if (k.sawT > B.seenFor && k.shut <= 0) return caught(z, e); } else k.sawT = Math.max(0, k.sawT - dt * 2);
    // tidying up, when it has been quiet a while: never past a whole quire
    if (k.quiet > B.file && k.pages % B.quire) { k.quiet = B.file - B.fileEvery; k.pages++; k.floor.pop(); bar(e, k); z.float(e.x, e.y - 9, 'filed', '#f4f0dc', 0.8); W.logOnce('keeper:file', 'He picks up one of his pages, finds the place it came from, and puts it back.', 'c-bad'); }
    // without his lantern he goes by ear: he hears you walk, if you're near
    if (ph === 1 && here && (p.x !== k.lx || p.y !== k.ly)) { if (near(e, p) < B.steps && k.st !== 'go' && !k.next) heard(z, p, 'step'); } k.lx = p.x; k.ly = p.y;
    if (k.next && (k.next.t -= dt) <= 0 && k.st !== 'clap') { const n = k.next; k.next = null; k.hood = false; if (n.what === 'blow') { k.st = 'turn'; k.goal = n; } else if (k.shut <= 0 || n.what !== 'step') { k.st = 'go'; k.goal = n.b !== undefined ? Object.assign({}, n, F.feet(n.b), { b: n.b }) : n; k.checked = false; k.visit = 0; } }
    if (k.full && k.st !== 'clap') { k.full = false; k.next = null; z.telegraphs.length = 0; return MOVES.clap(z, e); }   // three pages in one visit, however fast you were: he shuts
    if (k.busy > 0) return;
    // a blow, if he knows where you are
    const gap = Math.max(0, Math.abs(p.x - e.x) - 5) + Math.max(0, p.y > e.y ? p.y - e.y : e.y - e.sprite.length + 1 - p.y) * A, knows = here && (see || (gap < 8 && (ph === 1 || k.st === 'turn')));
    if (knows && k.wait <= 0 && k.st !== 'reach' && k.shut <= 0) { const last = k.last, L = ['arm', 'stamp']; if (learnt(k) >= 1 && gap > 8) L.push('flight'); if (learnt(k) >= 3) L.push('push'); const c = L.filter((m) => m !== last && !(m === 'arm' && gap > B.arm.far - 5)), m = c[Math.floor(Math.random() * c.length)] || 'stamp', r = B.rest[ph]; k.last = m; k.wait = r[0] + Math.random() * (r[1] - r[0]); MOVES[m](z, e); return; }
    switch (k.st) {
      case 'turn': if (turnTo(k, angle({ x: e.x, y: e.y - 3 }, k.goal), B.turn, dt)) { k.st = 'look'; k.t = B.lookFor; } break;
      case 'sweep': k.f = norm(k.f + B.turn * RAD * dt); if ((k.spin += B.turn * dt) > 360) {   // and then somewhere there's light
        const L = [...Array(10).keys()].filter((b) => k.on[b] && b !== F.bay(e.x, Math.max(F.y0, e.y - 2))).sort((a, b) => near(e, F.feet(a)) - near(e, F.feet(b)));
        if (k.lantern === 'down' && L.length) { k.st = 'go'; k.goal = Object.assign({ what: 'round' }, F.feet(L[0])); } else { k.st = 'look'; k.t = 0.6; } } break;
      case 'look': if (see) turnTo(k, angle({ x: e.x, y: e.y - 3 }, p), B.look, dt); else k.f = norm(k.f + B.look * RAD * dt); if ((k.t -= dt) <= 0) { k.st = 'idle'; k.t = 0.3; k.goal = null; } break;
      case 'behind': k.f = norm(k.f + B.turn * RAD * dt); if ((k.spin += B.turn * dt) > 360) { k.checked = true; k.st = 'reach'; k.t = B.relight; } break;
      case 'go': {
        turnTo(k, angle(e, k.goal), B.turn, dt); if (!walk(z, e, k.goal, B.walk[ph], dt) && !(k.goal.b === undefined && near(e, k.goal) < 8)) break; const b = k.goal.b, n = learnt(k);
        if (b !== undefined && !k.on[b] && k.lantern === 'head') { if (n >= 5 && !k.checked) { k.checked = true; k.st = 'wait'; k.t = 2.6; k.hood = true; k.key = null; W.logOnce('keeper:hood', 'He gets to the lamp and doesn\'t light it. He shuts his lantern instead, and stands there in the dark.', 'c-bad'); } else if (n >= 1 && n < 5 && !k.checked) { k.st = 'behind'; k.spin = 0; } else { k.st = 'reach'; k.t = B.relight; } }
        else { k.st = 'look'; k.t = B.lookFor; } break;
      }
      case 'wait': if ((k.t -= dt) <= 0) { k.hood = false; k.key = null; k.f = angle({ x: e.x, y: e.y - 3 }, p); k.st = 'reach'; k.t = B.relight; } break;   // and then it opens, towards you
      case 'reach': turnTo(k, angle({ x: e.x, y: e.y - 3 }, F.lamp(k.goal.b)), B.turn, dt); if ((k.t -= dt) <= 0) { setLamp(z, k.goal.b, true, 'he lit it'); k.st = 'look'; k.t = B.lookFor; } break;
      default: k.f = norm(k.f + 60 * RAD * dt); if ((k.t -= dt) <= 0) { const D = [...Array(10).keys()].filter((b) => !k.on[b]).sort((a, b) => near(e, F.feet(a)) - near(e, F.feet(b))); k.visit = 0; k.checked = false; if (ph === 1) { k.st = 'go'; k.goal = see ? { x: p.x, y: p.y, what: 'you' } : Object.assign({ what: 'round' }, F.feet(F.round[k.n = (k.n + 1) % 10])); } else if (D.length) goLight(k, D[0]); else { k.n = (k.n + 1) % 10; goLight(k, F.round[k.n]); } }
    }
  }
  G.registerEnemy({
    id: 'nkeeper', name: 'the Keeper', glyph: 'K', color: '#a8644a', hp: B.pages, atk: B.arm.dmg, attackSpeed: 0.01, speed: 1, sight: 0, boss: true, dayOk: true, music: 'boss', sprite: ['   ╓─╖   ', '   ║Ö║   ', '▐≡≡≡≡≡▌  ', '  ▟▌ ▐▙  '], spriteAnchor: { x: 4, y: 3 }, footprint: true, footprintBox: true, spriteWhole: true, drops: {},
    desc: 'A very tall, thin person made of ledgers, with a lantern where the head should be. He\'s putting jars straight on their shelves.', spriteColor: (ch, i, j, e) => (ch === 'Ö' ? '#ffffff' : ch === '║' || ch === '╓' || ch === '╖' || ch === '─' ? '#ffd98a' : ch === '╱' || ch === '╲' || ch === '│' ? '#c8b088' : null), ai,
    onDamage(e, amount, opts, z) {
      const k = K(z); if (!k || k.end) return 0; if (!k.awake) wake(z, e, 'hit'); const p = z.player; z.combatT = 4; if (opts.src === 'melee') heard(z, p, 'blow');
      if (k.st === 'clap') return 0; if (!paper(z, e)) { z.float(e.x, e.y - 7, k.shut > 0 ? 'thud' : 'tok', '#d8a888', 0.6); W.logOnce('keeper:brick', seen(z) ? 'You\'re standing in his light, and it\'s like hitting a wall.' : k.shut > 0 ? 'He\'s shut. It\'s like hitting a wall.' : 'It\'s like hitting a wall. There\'s a lamp lit over him.', 'c-bad'); const b = F.bay(e.x, Math.max(F.y0, e.y - 2)); if (!(k.shut > 0) && !seen(z) && lampOn(z, b)) { const l = F.lamp(b); z.float(l.x, l.y + (b < 5 ? 1 : -1), 'lit', '#ffd98a', 0.8); } return 0; }
      e.hitT = 0.14; k.sum += opts.src === 'melee' ? (opts.crit ? 2 : 1) * (NS.inDark(z, e.x, Math.max(F.y0, e.y - 2)) ? 2 : 1) : amount / B.bolt; if (k.st === 'reach') { k.st = 'turn'; k.goal = { x: p.x, y: p.y }; W.logOnce('keeper:stop', 'He takes his hand off the lamp and looks round for you.', 'c-good'); }
      while (k.sum >= 1 && k.pages > 0 && !k.full) { k.sum--; page(z, e); } if (k.full) k.sum = 0; z.float(e.x, e.y - 7, 'rrrip', '#f4f0dc', 0.6); W.logOnce('keeper:rip', 'Pages come away. In the dark he\'s only paper.', 'c-good'); return 0;
    },
    onFlash(e, z) { e.stun = 0; return undefined; },
  });

  // ---------------------------------------------------------------- the lamps in the bays
  function lampBump(e, z) {
    const k = K(z), b = e.bay; if (!k) return; if (won()) return W.log('The lamp\'s out. Nobody has come to light it.', 'muted'); if (!k.on[b]) return W.log('You\'ve put this one out. You haven\'t got anything here to light it with.', 'muted');
    const q = z.find('ks_keeper'); setLamp(z, b, false, 'you'); z.float(e.x, e.y + (b < 5 ? 1 : -1), 'fff', '#c8d0f0', 0.7); k.quiet = 0; if (k.end) return endLog(z); if (q) { if (!k.awake) wake(z, q, 'heard'); heard(z, { x: e.x, y: e.y, b }, 'lamp'); }
    W.logOnce('keeper:out', 'You turn the lamp down, and that whole bay is an orchard. It wasn\'t quiet, and he\'s coming to see to it.', 'c-acc');
  }

  // ---------------------------------------------------------------- the end: the lantern goes on with his round by itself
  function fall(z, e) {
    const k = K(z); const at = { x: e.x, y: e.y - 4 }; e.dead = true; z.remove(e); st().fell = true; delete st().inFight; z.combatT = 0; W.fx.shake(z, 6, 0.6); W.fx.bits(z, at.x, at.y, { n: 60, glyphs: '▱▱▪\'', colors: ['#f4f0dc', '#d8d0b8', '#c89858'], speed: 26, w: 7, h: 6, life: 1.4 });
    W.log('That was the last of his pages. The ledgers slide off one another and fall down in a heap, and the lantern is left where it was, hanging in the air.', 'c-ff'); console.log('[keeper] down at playTime', Math.round(G.state.playTime)); G.save(); last(z, at);
  }
  function last(z, at) {
    const k = K(z); k.end = { n: 0, wait: 2.5 }; k.lantern = 'none'; k.cells = new Set(); k.key = null; k.marks = []; const o = z.find('ks_lantern'); if (o) z.remove(o); for (const j of z.entities.slice()) if (j.kind === 'njar') z.remove(j); for (let b = 0; b < 10; b++) setLamp(z, b, false); z._n.darks = []; k.gone.clear();
    z.telegraphs.length = 0; z.spawn({ kind: 'nlantern', id: 'ks_last', x: Math.round(at.x), y: Math.round(at.y) }); const near0 = F.round.map((b, i) => [near(at, F.lamp(b)), i]).sort((a, b) => a[0] - b[0])[0][1]; k.end.way = F.round.map((v, i) => F.round[(i + near0) % 10]);
  }
  G.registerEntityKind('nlantern', { layer: 3, verb: () => (W.zone._k && W.zone._k.end && W.zone._k.end.n >= 10 ? 'put out' : null), defaults: { solid: false, sprite: ['╓─╖', '║Ö║'], spriteAnchor: { x: 1, y: 1 }, footprint: true, color: '#ffe0a0', name: 'the lantern', desc: 'The Keeper\'s lantern, at about the height of your own head, with nobody under it.' }, onBump(e, z) {
    const k = K(z), left = k.on.filter(Boolean).length; if (k.end.n < 10) return; if (left) return W.log('It\'s looking past you, at ' + (left === 1 ? 'the lamp that\'s still lit.' : 'the ' + left + ' lamps that are still lit.') + ' It won\'t go out while there\'s one left.', 'c-acc');
    finish(z, e);
  } });
  function endLog(z) { const k = K(z), left = k.on.filter(Boolean).length; if (k.end.n >= 10 && !left) W.log('They\'re all out. There\'s only the lantern now, and it has turned round to look at you.', 'c-acc'); else W.logOnce('keeper:behind', 'It doesn\'t look back. It has always been him who came round again.', 'muted'); }
  function endFrame(z, dt) {
    const k = K(z), q = k.end, e = z.find('ks_last'); if (!q || !e) return; const C = new Set(); for (let y = e.y - 4; y <= e.y + 3; y++) for (let x = e.x - 7; x <= e.x + 7; x++) if (inRoom(x, y) && Math.hypot((x - e.x) / 7.5, (y - e.y + 0.5) / 4) <= 1) C.add(y * z.w + x); k.cells = C; z.dmapKey = '';
    if (q.wait > 0) { if ((q.wait -= dt) <= 0 && !q.n) W.log('It sets off along the shelves, lighting the lamps as it goes, the way he must have done every evening. It takes no notice of you.', 'c-acc'); return; }
    if (q.n >= 10) return; const b = q.way[q.n], l = F.lamp(b), to = { x: l.x, y: b < 5 ? l.y + 3 : l.y - 2 }, d = near(e, to); q.acc = (q.acc || 0) + B.lantern * dt; while (q.acc >= 1) { q.acc--; const dx = to.x - e.x, dy = to.y - e.y; if (!dx && !dy) break; if (Math.abs(dx) >= Math.abs(dy) * A) e.x += Math.sign(dx); else e.y += Math.sign(dy); }
    if (d < 1) { setLamp(z, b, true, 'the lantern'); q.n++; q.wait = q.n < 10 ? 0.6 : 0; if (q.n >= 10) { e.solid = true; W.log('That was the last lamp. The lantern stays where it is, as if it can\'t think what comes next.', 'c-acc'); } }
  }
  function sit(z) { return z.spawn({ kind: 'thing', id: 'ks_sat', x: 57, y: 72, solid: true, verb: 'talk to', footprint: true, sprite: [' ▁▁▁ ', '(- -)', '▐≡≡≡▌', '▟▄▄▄▙'], spriteAnchor: { x: 2, y: 3 }, color: '#dfe4f6', name: 'the Keeper', onBump: () => G.ui.say('the Keeper', 'He\'s sitting under a tree with his hands on his knees, looking up.\n\n"I hadn\'t seen one from underneath," he says.', [{ label: 'leave him to it', fn() {} }]) }); }
  function finish(z, e) {
    const h = hs(); z.remove(e); h.keeper = true; delete st().fell; K(z).cells = new Set(); H.winPost(h, 'n1'); G.gain(G.income.pay(B.ff)); G.give('overduestamp'); G.findSecret('works_keeper'); G.discover('n_keeper'); G.save(); NS.relight(z); sit(z); console.log('[keeper] the lantern is out at playTime', Math.round(G.state.playTime));
    for (const q of z.entities.slice()) if (q.enemy === 'gmoth') z.remove(q);
    G.ui.dialog([{ who: 'the lantern', text: 'You turn the little wheel at the side, and the flame goes down to a blue bead, and then there isn\'t one.\n\nIt\'s an orchard from wall to wall. There\'s a tree in the middle of it that you hadn\'t noticed, and somebody very tall is sitting under it.' }, { who: 'the Keeper', text: '"Thank you," he says. "I couldn\'t reach."\n\nHe looks up through the branches for a while.\n\n"I kept lighting it so that I could see to put them back, and they wouldn\'t stay back, because it was lit. I did wonder." He feels in his pocket. "This is the lady\'s. One night, clear. I\'ve stamped it for her. You\'d better have the stamp as well."' }]);
    W.log('With his lantern out the nights have settled, and ' + G.fmt(H.postSends(h, 'n1')) + ' of them a minute go up the pipe to the works by themselves.', 'c-ff'); W.log('You have Wen\'s night, with RETURNED stamped on the lid.', 'c-good');
  }

  // ---------------------------------------------------------------- the room, each time you come in and each frame
  const picture = (z) => W.fx.add(z, { life: 1e9, layer: 'ground', still: () => !(K(z) && K(z).awake), draw(pen, t, q, zz) {
    const k = K(zz); if (!k) return; for (const [x, y] of k.floor) if (inRoom(x, y)) pen.put(x, y, '▱', NS.lit(zz, x, y) ? [220, 210, 180] : [120, 126, 150]);
    for (const m of k.marks) { const s = 'OVERDUE'; for (let i = 0; i < s.length; i++) pen.put(m.x - 3 + i, m.y, s[i], [200, 70, 70]); for (let i = -5; i <= 5; i++) { pen.put(m.x + i, m.y - 1, '═', [150, 50, 50]); pen.put(m.x + i, m.y + 1, '═', [150, 50, 50]); } }
  } });
  NS.paints.push((z, x, y, ch, L, out) => {
    const k = K(z); if (!k || !inRoom(x, y)) return false; if (ch === 'S' && NS.fallen(z, x, y)) { NS.look(z, x, y, '.', L, out); const r = W.fx.hash(x, y, 2); out[0] = r < 0.4 ? '▂' : r < 0.7 ? '▱' : ' '; out[1] = L ? [170, 124, 74] : [90, 92, 110]; return true; }
    if (!L || !k.cells.has(y * z.w + x) || ch !== '.') return false; NS.look(z, x, y, ch, L, out); out[2] = [118, 92, 48]; return true;   // his beam, plain on the floor
  });
  NS.enters.push((z) => {
    const s = st(), done = won(), e = z.find('ks_keeper'); for (let b = 0; b < 10; b++) { const l = F.lamp(b); z.spawn({ kind: 'thing', id: 'ks_lamp' + b, bay: b, x: l.x, y: l.y, glyph: 'Ö', color: '#ffd98a', solid: true, verb: done ? null : 'put out', name: 'a lamp', desc: 'A lamp on a bracket, with a small brass wheel for turning it down. It lights this bay and no further.', onBump: lampBump }); }
    if (s.inFight !== undefined) { if (G.count('deaths') > s.inFight) { s.lost = (s.lost || 0) + 1; s.back = s.shelf = true; ['ns_dpath', 'ns_dcounter', 'ns_dshelf'].forEach((d) => NS.openDoor(z, d)); W.log('Somebody has written something in the ledger on the counter, and the ink\'s still wet. The door marked STAFF, north of the counter, has been left open.', 'muted'); } delete s.inFight; }
    fresh(z, done || s.fell ? null : e); picture(z); if (done) { for (let b = 0; b < 10; b++) setLamp(z, b, false); if (e) z.remove(e); } else if (s.fell) { if (e) z.remove(e); last(z, { x: 57, y: 70 }); }
  });
  NS.fight = (z, dt) => { const k = K(z); if (!k) return; if (k.end) endFrame(z, dt); for (const m of k.marks) m.t -= dt; k.marks = k.marks.filter((m) => m.t > 0); if (inRoom(z.player.x, z.player.y)) NS.stepOut(z); };
  NS.hud = (z) => { const k = K(z); if (!k || !inRoom(z.player.x, z.player.y) || won()) return null; if (k.end) return ['lamps lit', k.on.filter(Boolean).length + '']; if (!k.awake) return null; const e = z.find('ks_keeper'); return ['pages', k.pages + ' of ' + B.pages + ', and he\'s ' + (e && e.soft ? 'paper' : 'brick')]; };
  G.data.zones[N.ZID].entities.push({ kind: 'enemy', enemy: 'nkeeper', id: 'ks_keeper', x: F.feet(3).x, y: F.feet(3).y });
  // going away in the middle of it isn't losing: only a death in there goes in the ledger
  G.on('zone', (id) => { const h = G.state.hall, s = h && h.night;   // not hs(): that would open the works for somebody who has never been in it
    if (id !== N.ZID && s && s.inFight !== undefined && G.count('deaths') <= s.inFight) delete s.inFight; });
  NS.keeperKit = { paper, seen, setLamp, page, fresh, phase, learnt, inRoom };

  G.registerItem({ id: 'overduestamp', name: 'the OVERDUE stamp', slot: 'offhand', ability: 'overdue', stats: { atk: 2 }, color: '#c84a4a', does: 'your first blow marks a creature, and a marked one pays double fireflies', desc: 'A big wooden stamp with a rubber face. It says OVERDUE, and it has never run out of ink.' });
  G.ABILITIES.overdue = 'the first blow by hand marks a creature, and a marked one pays its fireflies again when it dies; not in a rematch (js/content/works-keeper.js; the OVERDUE stamp)';
  // a boss you've called back is a rematch, and a rematch mustn't pay for the next one (tools/loop-check.js)
  const calledBack = (e, z) => !!e.boss && Object.values(G.data.rematches || {}).some((d) => d.zone === z.id && G.rematch.wins(d.id) > 0);
  const owes = (e, z) => G.hasAbility('overdue') && !e._due && !!(e.drops && e.drops.fireflies) && !calledBack(e, z); let swing = null;
  G.on('meleeHit', (i) => { swing = { e: i.e, t: i.z.t }; });   // a creature that goes down at the first blow is dead before meleeDealt is heard
  G.on('meleeDealt', (i) => { const e = i.e; swing = null; if (!e || !owes(e, i.z || W.zone)) return; e._due = true; (i.z || W.zone).float(e.x, e.y - 1, 'OVERDUE', '#e06a5a', 0.9); });
  G.on('kill', (e, z) => { if (swing && swing.e === e && swing.t === z.t && owes(e, z)) { e._due = true; z.float(e.x, e.y - 1, 'OVERDUE', '#e06a5a', 0.9); } if (!e._due) return; const f = e.drops.fireflies, n = G.income.pay(Array.isArray(f) ? G.irand(f[0], f[1]) : f); if (!(n > 0)) return; G.gain(n); W.log('It was overdue, so it pays again: ' + G.fmt(n) + ' more.', 'c-ff'); });
  G.registerNote({ id: 'n_keeper', cat: 'creatures', title: 'the Keeper', text: 'He looked after the night store, and when everybody else went home he went on looking after it. The nights had got out. He put them back every evening and lit the lamps so that he could see to do it, and it was the lamps that let them out again.\n\nHe was **brick in the light and paper in the dark**, and he carried the light himself. He\'s sitting down now, and he lends out **a night a day** at the counter.' });
  G.registerSecret('works_keeper', 'somewhere to sit');
})();
