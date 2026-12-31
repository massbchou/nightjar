// The lich's tower (61, 70): who lives there. The drawings first; what they do goes below them.
// Whoever has a flame is solid, whoever hasn't is dots (L.dress, lich-fx.js). The porter never has one and is always solid.
(function () {
  const W = G.world, L = G.lich, FX = L.fx, fx = W.fx, BONE = '#efe6d4', OWN = { o: '#ffffff', O: '#ffffff', '(': BONE, ')': BONE, _: BONE, W: BONE, M: BONE, m: BONE, J: BONE, L: BONE, '-': BONE };
  // the household, in what they worked in: a hat each, the same bones, and something under the ribs where the flame goes
  const HAT = { footman: ' ▄█▄ ', coachman: '▄▟█▙▄', nurse: ' ▟+▙ ', butler: ' ,~, ', piper: ' ▟▙/ ', gardener: '▄███▄', maid: ' ^^^ ', cook: '▟███▙', groom: ' ▄▄▄ ', laundress: ' @@@ ', clerk: ' ,,, ', lamplighter: ' ▐█▌ ', seamstress: ' ,@, ', sweep: ' \\|/ ' };
  const CLOTH = { footman: '#3a5a8a', coachman: '#7a4a3a', nurse: '#8a8aa0', butler: '#3c3c54', piper: '#8a6434', gardener: '#4a7a4a', maid: '#5a4a72', cook: '#a89c8c', groom: '#6a5c44', laundress: '#5c8088', clerk: '#5a5470', lamplighter: '#80703a', seamstress: '#84506e', sweep: '#44444c' };
  const HATC = { footman: '#f0c858', coachman: '#2c2438', nurse: '#f4f4ff', butler: '#d8d4e4', piper: '#c84a3a', gardener: '#e0c070', maid: '#f4f4ff', cook: '#ffffff', groom: '#8a6a44', laundress: '#e8a0b0', clerk: '#a08050', lamplighter: '#ffd070', seamstress: '#c06a3a', sweep: '#8a8a92' };
  L.keptRows = Object.fromEntries(L.FOLK.map((who) => [who, who === 'sweep' ? [HAT.sweep, ' (o) ', ' /#\\ ', '  J  '] : [HAT[who], '(o_o)', '/###\\', 'M###M', ' J L ']]));
  L.keptLook = (who) => ({ cloth: CLOTH[who], own: KEPTOWN(who) });   // for drawing one of them another way (js/content/far/cellars-home.js)
  const RISER = L.riserRows = { out: [' .-. ', '(o_o)', '/|#|\\', ' J L '], half: [' .-. ', '(o_o)', '\\|#|/', '▗▟█▙▖'], hand: ['     ', '     ', ' \\|/ ', '▗▟█▙▖'] };
  L.porterRows = ['   .-.   ', '  (o_o)  ', '▟███████▙', '█▌█████▐█', '█▌█████▐█', 'M  J J  M'];
  const BOOK = ['▗▄▄', '▐≡▌'], BOOKOPEN = ['\\≡/', '▝▀▘'];
  const KEPTOWN = (who) => Object.assign({ '█': HATC[who], '▄': HATC[who], '▟': HATC[who], '▙': HATC[who], '▐': HATC[who], '▌': HATC[who], '@': HATC[who], '^': HATC[who], '~': HATC[who], ',': HATC[who], '+': '#d84a4a', '\\': '#8a8a92', '|': '#8a8a92', '/': BONE }, OWN);
  const KIND = {
    kept: (e) => L.dress(e, L.keptRows[e.who], e.has !== false, { hat: true, cloth: CLOTH[e.who], lx: 2, ly: 3, own: KEPTOWN(e.who), reach: 7, glow: 0.4 }),
    riser: (e) => { L.dress(e, RISER[e.pose || 'out'], e.has !== false, { cloth: '#7a6a5a', lx: 2, ly: 2, own: Object.assign({ '|': BONE, '/': BONE, '\\': BONE }, OWN), reach: 7, glow: 0.4 }); },
    porter: (e) => { e.sprite = L.porterRows; e.spriteColor = (c, i, j) => ('o'.includes(c) ? '#ffffff' : '(_)MJ.-'.includes(c) ? BONE : j === 2 ? '#a08a6a' : i < 4 ? '#80694e' : '#6a563f'); e.spriteBg = (c, i, j) => (j < 2 ? (c === ' ' ? null : '#3a332c') : c === '▌' || c === '▐' ? '#3a2c20' : null); },
    book: (e) => { e.sprite = e.open ? BOOKOPEN : BOOK; e.spriteColor = (c) => (c === '≡' ? '#fff4d8' : '#b04a4a'); e.spriteBg = (c) => (c === '≡' ? '#c8b890' : null); },
  };
  G.registerEntityKind('lichfolk', { layer: 3, verb: () => null, defaults: { solid: true, footprint: true, glyph: ' ', color: '#d8c8f0', name: 'one of the household' }, init(e) { KIND[e.body](e); e.spriteAnchor = { x: e.sprite[0].length >> 1, y: e.sprite.length - 1 }; } });

  // ================================================================ THE FLAME: one thing that changes hands (61, "Its rule")
  // f = L.flame.add(z, { x, y, ... }) lives in z.flames. f.st says where it is:
  //   'on' (e has it) · 'fly' (thrown: straight, any angle) · 'roll' and 'lie' (on the floor) · 'you' (in your glass, about four
  //   seconds) · 'beetle' (burning on a beetle's back) · 'call' (sliding home along the floor to f.home) · 'away' (out of a window)
  // give(f, e) · knock(f, dx, dy) · throwTo(f, dx, dy, { speed, yours, from }) · call(f, e). Whoever has it can't be hurt, you
  // included: L.has(e) is the only test. Hooks on a flame: onRest(f, z), onYou(f, z), onWall(f, x, y, z) -> true if it dealt with it.
  // An enemy that can be met by a flying flame has onFlame(e, f, z) -> true when it has taken it or stopped it.
  const AS = W.CELL_ASPECT, RL = G.realm, F = L.flame = {}, S = F.S = { ROLL: 30, STOP: 5, DRAG: 2.6, THROW: 62, BAT: 85, CALL: 34, GLASS: 4, BEETLE: 10, LEAD: 4 };
  const dist = L.dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), unit = L.unit = (dx, dy) => { const m = Math.hypot(dx, dy * AS) || 1; return { x: dx / m, y: dy / m }; };   // a unit of columns
  L.has = (e) => !!(e && e.flame && e.flame.st === 'on' && e.flame.e === e);
  const list = F.list = (z) => z.flames || (z.flames = []);
  F.within = (q, e) => dist(q, e) < 70;   // near enough to run after (the far cellars have a rule of their own: cellars-life.js)
  F.yours = (z) => list(z).find((f) => f.st === 'you') || null;
  const air = (z, x, y) => { if (!z.inside(x, y)) return false; const t = z.tileAt(x, y); return !t.solid || t.gap || t.air || !z.tileSolid(x, y, z.player); };   // a flame flies over a hole and through nothing else
  const to = (f, st) => { f.st = st; f.t = 0; f.rested = false; };
  F.add = (z, o) => { const f = Object.assign({ z, st: 'lie', t: 0, vx: 0, vy: 0, trail: [], big: false }, o); list(z).push(f); if (!z._flameFx) { z._flameFx = true; fx.add(z, { life: 1e9, layer: 'ground', draw: (pen) => F.under(pen, z) }); fx.add(z, { life: 1e9, layer: 'air', still: () => !list(z).length, draw: (pen) => F.draw(pen, z) }); } return f; };
  F.drop = (f) => { if (f.e) { const e = f.e; f.e = null; if (e.flame === f) { e.flame = list(f.z).find((q) => q !== f && q.st === 'on' && q.e === e) || null; /* he may have two (lich-flame.js) */ if (e.onLost) e.onLost(e, f, f.z); } } f.b = null; if (f.ball) { const i = f.z.projectiles.indexOf(f.ball); if (i >= 0) f.z.projectiles.splice(i, 1); f.ball = null; } };
  F.out = (f, quiet) => { F.drop(f); f.st = 'gone'; const L0 = list(f.z), i = L0.indexOf(f); if (i >= 0) L0.splice(i, 1); if (!quiet) fx.bits(f.z, f.x, f.y, { n: 8, glyphs: '.\'°', colors: ['#6a4aa8', '#5a5468'], speed: 8, life: 0.8, up: 8 }); if (f.onOut) f.onOut(f, f.z); };
  F.give = (f, e) => { F.drop(f); f.e = e; e.flame = f; to(f, 'on'); f.x = e.x; f.y = e.y; if (e.onHave) e.onHave(e, f, f.z); fx.wave(f.z, e.x, e.y - 1, { r: 9, t: 0.3, glyphs: '°·', color: '#b684ff' }); };
  // out of whoever has it, rolling the way (dx, dy)
  F.knock = (f, dx, dy, speed) => { const by = f.e || (f.st === 'you' ? f.z.player : f), u = unit(dx, dy); f.last = f.e || null; F.drop(f); f.x = by.x + u.x * 3; f.y = by.y + u.y * 3; if (!air(f.z, Math.round(f.x), Math.round(f.y))) { f.x = by.x; f.y = by.y; } const v = speed || S.ROLL; f.vx = u.x * v; f.vy = u.y * v; to(f, 'roll'); f.no = 0.45; FX.sparks(f.z, f.x, f.y, 18); };
  F.throwTo = (f, dx, dy, o = {}) => { const u = unit(dx, dy), p = o.at || (f.e ? { x: f.e.x, y: f.e.y - (f.e.crown || 1) } : f); f.from = o.from || f.e || null; F.drop(f); f.x = p.x; f.y = p.y; f.ux = u.x; f.uy = u.y; f.speed = o.speed || S.THROW; f.yours = !!o.yours; f.bats = o.bats || 0; f.gone = 0; f.far = o.far || 170; to(f, 'fly'); if (!f.yours) ball(f); };
  F.call = (f, e) => { const was = f.b; F.drop(f); f.home = e; f.yours = false; to(f, 'call'); ball(f); if (was) f.x = was.x; };
  F.catch = (f) => { F.drop(f); f.left = S.GLASS; to(f, 'you'); f.x = f.z.player.x; f.y = f.z.player.y; fx.wave(f.z, f.x, f.y, { r: 12, t: 0.3, glyphs: '°·', color: '#d8b8ff' }); if (f.onYou) f.onYou(f, f.z); console.log('[lich] the flame is in your glass'); };
  // While it is coming at you there is a stand-in among the engine's projectiles, a few cells ahead of it, so that a press towards
  // it is a swing (H2, `reflect`). The stand-in has no speed and can hit nothing: the flame does its own flying.
  function ball(f) {
    const z = f.z, q = z.projectile({ x: Math.round(f.x), y: Math.round(f.y), dx: 0, dy: 1, speed: 0, range: 1e9, glyph: '\u00a0', color: '#c89cff', damage: 0, fromPlayer: false, reflect: true, name: 'the flame', scaled: false, onReflect: () => bat(f) }); f.ball = q; aimBall(f);
  }
  const aimBall = (f) => { const q = f.ball; if (!q) return; const p = f.z.player, d = unit(p.x - f.x, p.y - f.y), far = dist(f, p), k = Math.min(S.LEAD, Math.max(0, far - 1.2)); q.x = Math.round(f.x + d.x * k); q.y = Math.round(f.y + d.y * k); q.dx = Math.sign(Math.round((p.x - q.x) * 10)); q.dy = Math.sign(Math.round((p.y - q.y) * 10)); if (!q.dx && !q.dy) q.dy = 1; q.dist = 0; q.acc = 0; };
  // you hit it as it came: off it goes the way you face, faster, and it finds somebody within 45 degrees of that
  function bat(f) {
    const z = f.z, p = z.player, [dx, dy] = W.facing(), prey = L.preyOf ? L.preyOf(z, f) : null; let u = unit(dx, dy);
    if (prey) { const v = unit(prey.x - p.x, prey.y - 4 - p.y); if (v.x * u.x + v.y * u.y * AS * AS > 0.707) u = v; }
    f.ball = null; const n = (f.bats || 0) + 1; z.projectiles = z.projectiles.filter((q) => q.onReflect == null || q.name !== 'the flame' || list(z).some((g) => g !== f && g.ball === q)); F.throwTo(f, u.x, u.y, { at: { x: p.x + dx, y: p.y + dy }, speed: S.BAT * (1 + Math.min(1, (n - 1) * 0.12)), yours: true, from: p, bats: n });
    fx.wave(z, f.x, f.y, { r: 14, t: 0.25, glyphs: '░▒', color: '#d8b8ff' }); FX.sparks(z, f.x, f.y, 22, Math.atan2(dy * AS, dx)); fx.shake(z, 4, 0.15); if (f.onBat) f.onBat(f, z); console.log('[lich] you hit the flame away', n);
  }
  function fly(f, z, dt) {
    const p = z.player; let left = f.speed * dt;
    while (left > 0 && f.st === 'fly') {
      const s = Math.min(0.7, left); left -= s; const nx = f.x + f.ux * s, ny = f.y + f.uy * s, X = Math.round(nx), Y = Math.round(ny); f.gone += s;
      if (!air(z, X, Y)) { const hit = z.entities.find((e) => e.onFlame && !e.dead && W.occupies(e, X, Y)); if (hit && hit.onFlame(hit, f, z)) return; if (f.onWall && f.onWall(f, X, Y, z)) return; const bx = !air(z, X, Math.round(f.y)), by = !air(z, Math.round(f.x), Y); if (bx || !by) f.ux = -f.ux; if (by || !bx) f.uy = -f.uy; f.vx = f.ux * Math.min(34, f.speed * 0.45); f.vy = f.uy * Math.min(34, f.speed * 0.45); F.drop(f); to(f, 'roll'); f.no = 0.2; FX.sparks(z, f.x, f.y, 16); if (f.onBounce) f.onBounce(f, z); return; }
      f.x = nx; f.y = ny;
      if (!f.yours && Math.abs(p.x - f.x) < 1.3 && Math.abs(p.y - f.y) < 0.8 && !RL.carried(z)) { const dx = f.ux, dy = f.uy; F.drop(f); const how = f.raw ? RL.hurt(z, { raw: f.raw, name: 'the violet flame', by: f.by || null, knock: 2, from: { x: f.x - dx * 5, y: f.y - dy * 5 } }) : 'none'; f.vx = dx * 26; f.vy = dy * 26; to(f, 'roll'); f.no = 0.8; FX.sparks(z, f.x, f.y, 26); console.log('[lich] the flame meets you:', how); return; }
      for (const e of z.entities) if (e.onFlame && !e.dead && !(e === f.from && f.gone < 8) && W.occupies(e, X, Y)) { if (e.onFlame(e, f, z)) return; }
      if (f.st === 'fly') onBeetle(f, z);
      if (f.gone > f.far) { f.vx = f.ux * 24; f.vy = f.uy * 24; F.drop(f); to(f, 'roll'); }
    }
  }
  function onBeetle(f, z) { const b = z.entities.find((q) => q.kind === 'twbeetleout' && !q.dead && !q.burnt && Math.abs(q.x - f.x) < 2.2 && Math.abs(q.y - f.y) < 1.2); if (!b) return false; F.drop(f); f.b = b; b.sat = true; b.burnt = true; to(f, 'beetle'); f.left = S.BEETLE; fx.wave(z, b.x, b.y, { r: 8, t: 0.3, glyphs: '°·', color: '#8ab0ff' }); if (f.onRest) f.onRest(f, z); console.log('[lich] a beetle has the flame'); return true; }
  F.puff = (f, z) => { const b = f.b; f.x = b.x; f.y = b.y; fx.bits(z, b.x, b.y, { n: 20, glyphs: '*.°\'', colors: ['#8ab0ff', '#e890c8', '#ffffff'], speed: 22, life: 0.9, up: 9 }); f.b = null; z.remove(b); to(f, 'lie'); };
  // The lich's own flame never goes out: without it he can't be hurt and does nothing but throw black fire. Thrown from over his head with
  // a wall behind him, or knocked into one, it can stop inside it; it comes out on the nearest floor that you can walk to
  function ashore(f, z) {
    const p = z.player, seen = new Set([p.y * z.w + p.x]), todo = [[p.x, p.y]]; let best = null, far = 1e9;
    while (todo.length) { const [x, y] = todo.pop(), d = dist({ x, y }, f); if (d < far) { far = d; best = { x, y }; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (y + b) * z.w + x + a; if (!seen.has(k) && open(z, x + a, y + b)) { seen.add(k); todo.push([x + a, y + b]); } } }
    console.log('[lich] the flame stopped in a wall at', Math.round(f.x) + ',' + Math.round(f.y), 'and came out at', best.x + ',' + best.y); f.x = best.x; f.y = best.y; f.trail = []; FX.sparks(z, f.x, f.y, 10);
  }
  F.tick = (z, dt) => {
    const p = z.player;
    for (const f of list(z).slice()) {
      f.t += dt; if (f.no > 0) f.no -= dt; f.trail.unshift([f.x, f.y]); if (f.trail.length > 9) f.trail.pop();
      if (f.st === 'on') { const e = f.e; if (!e || e.dead) { const q = e || f; f.x = q.x; f.y = q.y; F.drop(f); f.vx = 6; f.vy = 0; to(f, 'roll'); } else { f.x = e.x + (f.side || 0); f.y = e.y - (e.crown || 1); } }
      else if (f.st === 'fly') { fly(f, z, dt); aimBall(f); }
      else if (f.st === 'roll') {
        const n = Math.max(1, Math.ceil(Math.hypot(f.vx, f.vy * AS) * dt / 0.7)); for (let i = 0; i < n; i++) { const nx = f.x + f.vx * dt / n, ny = f.y + f.vy * dt / n; if (!open(z, nx, f.y)) f.vx *= -0.5; else f.x = nx; if (!open(z, f.x, ny)) f.vy *= -0.5; else f.y = ny; }
        const k = Math.exp(-S.DRAG * dt); f.vx *= k; f.vy *= k; if (!onBeetle(f, z) && Math.hypot(f.vx, f.vy * AS) < S.STOP) to(f, 'lie');
      }
      if (f.big && (f.st === 'lie' || f.st === 'roll') && !open(z, f.x, f.y)) ashore(f, z);
      if (f.st === 'lie' && !open(z, f.x, f.y) && f.t > 0.6) { F.out(f); continue; }   // it came down over the well: nobody can fetch it, and the hearth must be able to light another
      if (f.st === 'lie') {
        if (!f.rested) { f.rested = true; if (f.onRest) f.onRest(f, z); } if (f.dies && f.t > f.dies) { F.out(f); continue; }
        if (z.entities.some((q) => q.kind === 'twround' && q.isLit && dist(q, f) < 14)) { F.out(f); continue; }
        onBeetle(f, z);
      }
      if (f.st === 'beetle') { const b = f.b; if (!b || b.dead) { f.b = null; to(f, 'lie'); } else { f.x = b.x; f.y = b.y; b.sat = true; f.left -= dt; if (f.left <= 0) F.puff(f, z); } }
      if (f.st === 'call') { const e = f.home; if (!e || e.dead) to(f, 'lie'); else { const u = unit(e.x - f.x, e.y - f.y), s = S.CALL * Math.min(1, 0.3 + f.t * 1.4) * dt; f.x += u.x * s; f.y += u.y * s; f.ux = u.x; f.uy = u.y; aimBall(f); if (dist(f, e) < 4) F.give(f, e); } }
      if (f.st === 'you') { f.x = p.x; f.y = p.y; f.left -= dt; if (f.left <= 0) { const [dx, dy] = W.facing(); F.knock(f, dx, dy, 22); f.no = 1; W.logOnce('lich:glass', 'The flame burns its way out of your lantern glass.', 'c-magic'); } }
      else if ((f.st === 'lie' || f.st === 'roll') && !(f.no > 0) && !z.dying && Math.abs(p.x - f.x) < 1.6 && Math.abs(p.y - f.y) < 1 && !F.yours(z) && !RL.carried(z)) { W.logOnce('lich:walkon', 'The flame climbs into your lantern glass and burns there.', 'c-magic'); F.catch(f); }
      // its light goes with it
      if (f.st === 'gone') continue; if (!f.lamp || f.lamp.dead) f.lamp = z.spawn({ kind: 'lichglow', x: Math.round(f.x), y: Math.round(f.y), light: { radius: f.big ? 6 : 4, color: '#b684ff', intensity: f.big ? 0.9 : 0.6, flicker: 0.1, ownLight: true } }); const X = Math.round(f.x), Y = Math.round(f.y); if (z.inside(X, Y)) { f.lamp.x = X; f.lamp.y = Y; }
    }
    for (const e of z.entities) if (e.kind === 'lichglow' && !list(z).some((f) => f.lamp === e)) z.remove(e);
  };
  const open = (z, x, y) => { x = Math.round(x); y = Math.round(y); return z.inside(x, y) && !z.tileSolid(x, y, z.player); };
  G.registerEntityKind('lichglow', { layer: 0, verb: () => null, defaults: { solid: false, glyph: '\u00a0', color: '#b684ff', name: 'a violet light' } });
  // flash: catch one that's in the light, or throw the one you have the way you face
  G.on('flash', (z) => {
    if (!z.flames || !z.flames.length) return; const f = F.yours(z);
    if (f) { z.flashThrew = z.t; const [dx, dy] = W.facing(), p = z.player, prey = L.preyOf ? L.preyOf(z, f) : null; let u = unit(dx, dy); if (prey) { const v = unit(prey.x - p.x, prey.y - 4 - p.y); if (v.x * u.x + v.y * u.y * AS * AS > 0.94) u = v; } F.throwTo(f, u.x, u.y, { at: { x: p.x + dx, y: p.y + dy }, yours: true, from: p }); W.log('You open the glass and throw the flame.', 'c-magic'); if (f.onBat) f.onBat(f, z); return; }
    const near = z.flames.filter((q) => ['lie', 'roll', 'fly', 'call'].includes(q.st) && W.inFlash(Math.round(q.x), Math.round(q.y), z)).sort((a, b) => dist(a, z.player) - dist(b, z.player))[0]; if (near) { W.log('The flame jumps into your lantern glass.', 'c-magic'); F.catch(near); }
  });
  // while it's in your glass a blow knocks it out of you, and does nothing else
  G.on('playerHurt', (info) => { const z = W.zone, f = z && z.flames && F.yours(z); if (!f || f.long || !info.hit || !(info.amount > 0)) return; info.amount = 0; const b = info.by, p = z.player; F.knock(f, b ? p.x - b.x : 1, b ? p.y - b.y : 0, 34); fx.shake(z, 4, 0.2); console.log('[lich] a blow knocks the flame out of you'); });
  F.draw = (pen, z) => { for (const f of list(z)) {
    const x = Math.round(f.x), y = Math.round(f.y);
    if (f.st === 'on') { if (f.big) FX.flameAt(pen, x, y - 1, z.t, 2, { gold: f.gold }); else { pen.put(x, y, '♦', [255, 246, 255], [170, 104, 250]); for (const [i, j] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) pen.glow(x + i, y + j, [160, 96, 255], 0.5 + 0.2 * fx.soft(z.t * 6, x + i)); } continue; }
    if (f.st === 'away' || f.long) continue;   // f.long: held for longer, and drawn by lich-flame.js
    if (f.st === 'you') { FX.flameAt(pen, x, y - 2, z.t, 1); const n = Math.ceil(f.left / S.GLASS * 6); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - Math.PI / 2; pen.put(x + Math.cos(a) * 5, y - 1 + Math.sin(a) * 3, i < n ? '◦' : '╱', i < n ? [232, 210, 255] : [110, 90, 150]); } continue; }
    if (f.st === 'fly' || f.st === 'call' || f.st === 'roll') f.trail.forEach(([a, b], i) => { if (i) { pen.put(a, b, '█▓▓▒▒░░·'[i - 1] || '·', fx.mix([214, 170, 255], [60, 24, 120], i / 9), null); pen.glow(a, b, [150, 90, 255], 0.35 * (1 - i / 9)); } });
    FX.flameAt(pen, x, y, z.t, f.st === 'fly' && f.big ? 2 : 1, { lean: f.st === 'fly' ? -f.ux * 1.6 : 0, gold: f.gold });
  } };
  F.under = (pen, z) => { for (const f of list(z)) if (f.st === 'fly') { const x = Math.round(f.x), y = Math.round(f.y) + 2; for (let i = -2; i <= 2; i++) pen.glow(x + i, y, [170, 120, 255], 0.35); } };
  FX.sparks = (z, x, y, n, dir) => fx.bits(z, x, y, { n, glyphs: '*·\'°✦', colors: ['#ffffff', '#d8b8ff', '#9a5af0'], speed: 34, life: 0.5, up: 4, dir: dir || 0, spread: dir == null ? Math.PI : 0.7 });
  // a blow on somebody who has it: a ring of light where it struck, and nothing else at all
  FX.ward = (z, x, y) => { fx.wave(z, x, y, { r: 8, t: 0.28, glyphs: '─·', color: '#e8d8ff', from: 1 }); FX.sparks(z, x, y, 7); };

  // ================================================================ the kept (61, 70)
  // With a flame: comes for you, arm back 0.6 s, a middling blow on the next cells. Without: goes after the flame, and can die.
  const KEPT = L.KEPT = { SPEED: 11, AFTER: 13, SEE: 46, TELL: 0.6, REST: 1.1 };
  const free = (e, z, x, y) => { if (!z.inside(x, y) || z.tileSolid(x, y, z.player) || z.tileAt(x, y).onStep) return false; const p = z.player; if (Math.abs(p.x - x) < 3 && p.y <= y + 0 && p.y > y - 4) return false; return !z.entities.some((q) => q !== e && !q.dead && q.solid && (q.body || q.boss ? Math.abs(q.x - x) < 5 && Math.abs(q.y - y) < 2 : q.sprite ? W.occupies(q, x, y) : q.x === x && q.y === y)); };
  // a step of a body whose feet are what matters. Straight at it, else round: a map of steps from where it wants to be
  function route(z, tx, ty) { const key = tx + ',' + ty, R = z._routes || (z._routes = new Map()); let D = R.get(key); if (D && z.t - D.at < 2) return D.d; const d = new Int16Array(z.w * z.h).fill(-1), q = [ty * z.w + tx]; d[q[0]] = 0; for (let h = 0; h < q.length; h++) { const i = q[h], x = i % z.w, y = (i / z.w) | 0; if (d[i] > (z.far ? 130 : 260)) break; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, j = Y * z.w + X; if (!z.inside(X, Y) || d[j] >= 0 || z.tileSolid(X, Y, z.player)) continue; d[j] = d[i] + 1; q.push(j); } } if (R.size > 12) R.clear(); R.set(key, { at: z.t, d }); return d; }
  // the map of ways knows a chest by its foot only, so a creature right behind one has no nearer cell to step to: along it, then, and not back over the last few cells
  const round = (e, z, d, here) => { let best = null, bs = Infinity; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = e.x + a, y = e.y + b, i = y * z.w + x; if (!z.inside(x, y) || d[i] < 0 || here < 0 || d[i] > here + 1 || (e.past || []).includes(i) || !free(e, z, x, y)) continue; const s = d[i] + (a && b ? 0.5 : 0); if (s < bs) { bs = s; best = [a, b, a && b ? 2.1 : b ? AS : 1]; } } return best; };
  const walk = L.walk = (e, z, tx, ty, dt, speed) => {
    e.go = (e.go || 0) + dt * speed * (e.far && e.pace || 1); tx = Math.round(tx); ty = Math.round(ty); if (!z.inside(tx, ty)) return false; const d = e.far && tx === z.player.x && ty === z.player.y ? z.dmap : route(z, tx, ty); let moved = false;   /* the way to you is worked out already, and in a random area (105,600 cells) that counts */
    while (e.go >= 1) { let best = null, bs = Infinity; const here = d[e.y * z.w + e.x]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = e.x + a, y = e.y + b, c = b ? AS : 1; if (!z.inside(x, y)) continue; const v = d[y * z.w + x]; if (v < 0 || (here >= 0 && v >= here) || !free(e, z, x, y)) continue; const s = v + Math.hypot(tx - x, (ty - y) * AS) * 0.6 + (a && b ? 0 : 0.1); if (s < bs) { bs = s; best = [a, b, a && b ? 2.1 : c]; } } if (!best && e.far) best = round(e, z, d, here); if (!best) { e.go = 0; break; } if (e.go < best[2]) break; e.go -= best[2]; e.x += best[0]; e.y += best[1]; moved = true; if (e.far) { (e.past = e.past || []).push(e.y * z.w + e.x); if (e.past.length > 12) e.past.shift(); } }
    return moved;
  };
  const see = (z, e, d) => dist(e, z.player) < d && W.lineClear(z, e.x, e.y, z.player.x, z.player.y);
  const MARK = '#8a52d0';   // violet: the usual brown can't be seen on boards, bridge and bare earth
  // A habit each, for three of them: something they do from further off, before they come up to you. Not his own dead (e.niche)
  const HABIT = {
    // the cook throws what's to hand: it comes over in an arc
    cook: { from: 9, to: 40, every: 3, go(e, z) { const p = z.player, at = { x: p.x, y: p.y }, s = { x: e.x, y: e.y - 3 }, n = e.pans = (e.pans || 0) + 1; e.busy = 0.5;
      fx.add(z, { life: 0.95, layer: 'air', draw(pen, t, k) { const x = s.x + (at.x - s.x) * k, y = s.y + (at.y - s.y) * k - Math.sin(k * Math.PI) * 9; [(n & 1 ? '(__)' : '\\__/'), n & 1 ? '  \\ ' : ' '].forEach((r, j) => Array.from(r).forEach((c, i) => c !== ' ' && pen.put(x - 2 + i, y + j, c, [226, 214, 190], [70, 60, 58]))); } });
      RL.blow(z, { cells: RL.disc(at.x, at.y, 9), tell: 0.95, raw: RL.T.raw('lich', 'light'), name: n & 1 ? 'a frying pan' : 'a soup bowl', by: e, color: MARK, keep: true, onLand: () => { fx.bits(z, at.x, at.y, { n: 18, glyphs: '/\\,°-', colors: ['#e2d6be', '#8a7a70'], speed: 28, life: 0.7, up: 9 }); fx.shake(z, 2, 0.1); } }); } },
    // the laundress flings a sheet up between you, and is somewhere else when it comes down
    laundress: { from: 6, to: 24, every: 5, go(e, z) { const p = z.player, at = { x: Math.round((e.x + p.x) / 2), y: Math.round((e.y + p.y) / 2) }, x0 = e.x, y0 = e.y - 2; e.dash = z.t + 1.3; const s = Math.sign(e.x - p.x) || 1, c = RL.freeNear(z, p.x - s * 13, p.y + 1, 6); e.dashTo = c ? { x: c.x, y: c.y } : null;
      fx.add(z, { life: 1.9, layer: 'air', draw(pen, t, k) { const u = Math.min(1, t / 0.35), cx = x0 + (at.x - x0) * u, cy = y0 + (at.y - 3 - y0) * u + Math.max(0, t - 1.2) * 6, w = Math.round(3 + 9 * u), h = k > 0.7 ? 2 : 4; for (let i = -w; i <= w; i++) { const f = Math.sin(i * 0.5 + t * 7), o = Math.round(f * 1.2); for (let j = -h; j <= h; j++) { const x = Math.round(cx) + i, y = Math.round(cy) + j + o; if (Math.abs(x - p.x) < 4 && Math.abs(y - p.y) < 2) continue; pen.put(x, y, f > 0.5 ? '▒' : f > -0.3 ? '░' : '·', [236, 232, 246], f > 0 ? [198, 194, 214] : [168, 164, 188]); } } } }); } },
    // the coachman has his whip: a long thin line, straight out to one side
    coachman: { from: 8, to: 26, every: 2.8, go(e, z) { const p = z.player, s = Math.sign(p.x - e.x) || 1, y = p.y; if (Math.abs(p.y - e.y) > 3) return false; e.busy = 0.75; e.arm = { s, v: 0, t: z.t };
      RL.blow(z, { cells: RL.rect(s > 0 ? e.x + 3 : e.x - 28, y - 1, 26, 2), tell: 0.75, raw: RL.T.raw('lich', 'light'), name: 'the coachman\'s whip', by: e, color: MARK, until: () => !L.has(e), onLand: () => { e.arm = null; e.rest = 0.9; const x0 = e.x + s * 3; fx.add(z, { life: 0.3, layer: 'air', draw(pen, t, k) { for (let i = 0; i < 26; i++) { const f = Math.sin(i * 0.6 - k * 14) * 1.6 * (1 - i / 30); if (i / 26 > k * 2.4) break; pen.put(x0 + s * i, y - 0.5 + f, i > 23 ? '✦' : '~', fx.mix([255, 240, 200], [150, 100, 60], k)); } } }); fx.bits(z, x0 + s * 25, y, { n: 8, glyphs: '*\'', colors: ['#fff0c8'], speed: 18, life: 0.3, up: 3 }); } }); } },
  };
  function habit(e, z) { const h = HABIT[e.who], d = dist(e, z.player); if (!h || e.niche || z.rlCarry || d < h.from || d > h.to || z.t < (e.nHabit || 0) || !see(z, e, h.to)) return false; if (h.go(e, z) === false) return false; e.nHabit = z.t + h.every; return true; }
  // where an arm comes down: beside it, or over or under it. It strikes when you're in there and not before (it used to from the corners too, and never hit anybody standing in one). Every cell you can hit it from is in here: tools/lib/cellars-life.js, `reach`
  const armAt = (e, p) => { const dx = p.x - e.x, dy = (p.y - (e.y - 1)) * AS, side = Math.abs(dx) >= Math.abs(dy), s = side ? Math.sign(dx) || 1 : Math.sign(dy) || 1; return { side, s, cells: side ? RL.rect(s > 0 ? e.x + 2 : e.x - 8, e.y - 3, 7, 5) : RL.rect(e.x - 4, s > 0 ? e.y : e.y - 7, 9, s > 0 ? 4 : 5) }; };
  L.armAt = armAt; const near = L.near = (e, p) => Math.abs(p.x - e.x) < 9 && armAt(e, p).cells.some((c) => c.x === p.x && c.y === p.y);
  function strike(e, z) {
    const p = z.player, { side, s, cells } = armAt(e, p); if (L.shove(e, z, side, s, cells)) return;   /* with your back to a drop: lich-small.js */ e.arm = { s: side ? s : 0, v: side ? 0 : s, t: z.t }; e.busy = KEPT.TELL;
    RL.blow(z, { cells, tell: KEPT.TELL, raw: RL.T.raw('lich', 'light'), name: e.name, by: e, color: MARK, until: () => !L.has(e), onLand: () => { e.rest = KEPT.REST; e.arm = null; if (!e.dead) FX.swipe(z, e.x + (side ? s * 5 : 0), e.y - 1 + (side ? 0 : s * 3), side ? s : 0); } });
  }
  FX.swipe = (z, x, y, s) => fx.add(z, { life: 0.22, layer: 'air', draw(pen, t, k) { for (let i = -3; i <= 3; i++) { if (Math.abs(i / 3) > k * 2) continue; const c = fx.mix([240, 220, 255], [90, 50, 150], k); if (s) pen.put(x + s * (2 - Math.abs(i) * 0.6), y + i * 0.6, s > 0 ? ')' : '(', c); else pen.put(x + i, y + 0.3 * (3 - Math.abs(i)), '‿', c); } } });
  G.registerEnemy({ id: 'lichkept', name: 'one of the household', glyph: 'k', color: '#c8b8e8', hp: 185, atk: 0, def: 0, speed: 1, sight: 30, dayOk: true, footprint: true, solid: true, drops: { fireflies: 0 }, desc: 'A servant, dressed for work, with a small flame burning under the ribs.', deathText: 'The servant folds its hands and lies down.',
    ai(e, z, dt) {
      if (e.busy > 0) { e.busy -= dt; return; } if (e.rest > 0) { e.rest -= dt; if (e.rest > 0.4) return; }
      if (e.work) return e.work(e, z, dt);
      const p = z.player;
      if (L.has(e)) { if (!e.awake && !see(z, e, e.see || KEPT.SEE)) return; e.awake = true; if (e.dash > z.t && e.dashTo) { walk(e, z, e.dashTo.x, e.dashTo.y, dt, 26); return; } if (habit(e, z)) return; if (!z.rlCarry && near(e, p)) return strike(e, z); walk(e, z, p.x, p.y, dt, KEPT.SPEED * (e.fast || 1)); return; }
      const f = list(z).filter((q) => ['lie', 'roll', 'beetle'].includes(q.st) && !q.noDead && F.within(q, e)).sort((a, b) => dist(a, e) - dist(b, e))[0], you = F.yours(z);
      if (f) { if (dist(f, e) < 4.5) { if (f.st === 'lie' || f.st === 'beetle') { if (f.st === 'beetle') F.puff(f, z); F.give(f, e); e.rest = 0.5; } } else walk(e, z, f.x, f.y, dt, KEPT.AFTER); }
      else if (you && dist(e, p) < 60) { if (dist(e, p) < 8) { if (!(e.grab > z.t)) { e.grab = z.t + 1; RL.blow(z, { cells: RL.rect(p.x - 2, p.y - 1, 5, 3), tell: 0.5, raw: RL.T.raw('lich', 'chip'), name: e.name, by: e, color: MARK }); } } else walk(e, z, p.x, p.y, dt, KEPT.AFTER); }
    },
    onDamage(e, n, o, z) {
      if (!L.has(e)) return n; const at = o.at || e, p = z.player; FX.ward(z, at.x, at.y); e.awake = true; e.busy = 0; const f = e.flame; if (o.src === 'flash') return 0; f.last = e; F.knock(f, e.x - p.x, (e.y - 1) - p.y); return 0;
    },
    onFlame(e, f, z) { if (L.has(e)) return false; F.give(f, e); return true; },
    onDeath(e, z) { FX.fold(z, e.x, e.y); },
  });
  FX.fold = (z, x, y) => { fx.bits(z, x, y - 1, { n: 14, glyphs: '-,°o\'', colors: ['#efe6d4', '#8a8298'], speed: 14, life: 0.9, up: 4 }); fx.add(z, { life: 7, still: true, draw(pen, t, k) { [' ,-. ', '(_-_)'].forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ' && fx.hash(i, j, 3) > k * k) pen.put(x - 2 + i, y - 1 + j, c, fx.fade([200, 190, 210], 1 - k * 0.6)); })); } }); };
  const bones = (e) => L.dress(e, L.keptRows[e.who], L.has(e), { hat: true, cloth: CLOTH[e.who], lx: 2, ly: 3, own: KEPTOWN(e.who), reach: 7, glow: 0.4 });
  // put one somewhere: L.kept(z, x, y, who, { flame: true, hp })
  L.kept = (z, x, y, who, o = {}) => { const e = z.spawn(Object.assign({ name: 'the ' + who, kind: 'enemy', enemy: 'lichkept', id: 'lichkept' + (z.keptN = (z.keptN || 0) + 1), x, y, who, body: 'kept', hp: RL.T.hp('lich', o.small ? 'light' : 'medium'), onHave: bones, onLost: bones }, o, { flame: null })); e.crown = 1; bones(e); e.spriteAnchor = { x: 2, y: e.sprite.length - 1 }; if (o.flame !== false) F.give(F.add(z, { x, y, dies: 14 }), e); return e; };

  // for looking at them: [[body, x, y, { who, has, pose }]]
  L.showFolk = (z, list) => list.forEach(([body, x, y, o = {}]) => { z.spawn(Object.assign({ kind: 'lichfolk', body, x, y }, o)); if (o.has !== false && (body === 'kept' || body === 'riser')) fx.add(z, { life: 1e9, layer: 'air', draw(pen) { pen.put(x, y - 1, '♦', [255, 246, 255], [170, 104, 250]); for (const [i, j] of [[0, -2], [-1, -1], [1, -1], [0, 0]]) pen.glow(x + i, y + j, [160, 96, 255], 0.5 + 0.2 * fx.soft(z.t * 6, x + i)); } }); });

  // ================================================================ THE WAYS (61, "How you get through")
  // What is remembered: G.state.lichTower { skin 0-6, reached 1-5, bells { 3, 4 }, door, brake, bar, cases [[n, dx, dy]], busts }
  const M = L.mem = () => G.state.lichTower || (G.state.lichTower = { reached: 1, skin: 0, bells: {}, cases: [], busts: [] });
  const DOES = L.ROOM_DOES, FLOOR = { tw_lich1: 1, tw_lich2: 2, tw_lich3: 3, tw_lich4: 4 };
  // After he dies ten of them have gone: nine down to the far cellars to look for him, and the lamplighter to the weighing yard. Their beds are empty from then on, and nobody who still fights you
  // in here is one of them (L.who gives somebody who stayed). L.peace(room): nobody fights you in it any more, as one of them has come home to it (js/content/far/cellars-home.js, which sets it).
  L.LOST = ['cook', 'nurse', 'sweep', 'laundress', 'piper', 'gardener', 'clerk', 'seamstress', 'footman']; L.away = (who) => RL.dead('lich') && (who === 'lamplighter' || L.LOST.includes(who)); L.who = (who, stand) => (L.away(who) ? stand : who); L.peace = () => false;
  // something you can walk into, over cells that are painted already
  G.registerEntityKind('lichbit', { layer: 0, verb: (e) => (typeof e.does === 'function' ? e.does(e) : e.does) || null, defaults: { solid: true, footprint: true, glyph: '\u00a0', color: '#c8c0d8', name: 'something' } });
  // A key held down is one push, not a push every step: true if this bump is still the press that made the last one (W.held numbers them)
  const again = (z) => { const n = Math.max(0, ...W.held.values()), was = z._pushN; z._pushN = n; return n > 0 && n === was; };
  const bit = L.bit = (z, id, x, y, w, h, o) => z.spawn(Object.assign({ kind: 'lichbit', id, x, y, sprite: Array.from({ length: h }, () => '\u00a0'.repeat(w)), spriteAnchor: { x: 0, y: 0 } }, o));
  // Carried somewhere that isn't floor, and then through to another zone: then() is called when you are there.
  // (RL.carry sets you down on floor at its end, so the last stretch, back down, is never reached.)
  const lift = L.lift = (z, path, secs, then, view, o = {}) => { const end = path[path.length - 1]; if (!RL.carry(z, Object.assign({ path: path.concat([[z.player.x, z.player.y]]), secs, view }, o))) return false; z._lift = { x: end[0], y: end[1], then, near: 99 }; return true; };
  const lifting = (z) => { const l = z._lift, c = z.rlCarry; if (!l) return; const d = c ? Math.hypot(c.x - l.x, (c.y - l.y) * AS) : 99; if (!c || d < 1.6 || (d > l.near + 0.4 && l.near < 5)) { z._lift = null; l.then(z); } else l.near = Math.min(l.near, d); };
  const frame0 = L.frame; L.frame = (z, dt) => { frame0(z, dt); lifting(z); };
  // ---- falling. Lean on an edge for a second and you go; one of the kept can knock you off. A chip, and the birch tree
  L.edge = (z) => { if (z.rlCarry || z._off) return; if (!z._edge || z.t - z._edge.last > 0.35) { z._edge = { t: z.t, last: z.t }; if (FLOOR[z.id]) W.logOnce('lich:edge', 'You lean out over the edge. If you lean any longer, you\'ll fall.', 'muted'); } z._edge.last = z.t; if (z.t - z._edge.t > 1 && FLOOR[z.id]) L.fall(z); };
  L.fall = (z, said) => { if (z._off || !FLOOR[z.id]) return; z._off = true; const m = M(); if (z.id === 'tw_lich2') m.cases = []; m.fell = true; m.reached = Math.max(m.reached, FLOOR[z.id]); console.log('[lich] fell from', z.id); W.log(said || 'You go over the edge and fall all the way down the well.', 'c-bad'); W.goto('tw_lich0', 66, 15); };
  DOES.tw_lich0 = { enter(z) {
    const m = M(), B = L.BIRCH;
    bit(z, 'lich_ladder', B.x + 9, B.y + 1, 3, 4, { does: 'climb', name: 'a rope ladder', desc: 'A rope ladder, hanging down the well.', onBump: () => G.ui.dialog([{ who: '', text: 'The ladder goes up past every floor you\'ve been to.' }], [1, 2, 3, 4].filter((n) => n <= m.reached).reverse().map((n) => ({ label: ['', 'the hall', 'the library', 'the household', 'the cold room'][n], fn: () => up(z, n) })).concat([{ label: 'stay here', esc: true, fn: () => {} }])) });
    const up = (zz, n) => lift(zz, [[B.x + 10, B.y - 2], [B.x + 10, 8]], 1.6, () => W.goto('tw_lich' + n, ...[[], [19, 38], [133, 38], [12, 38], [17, 38]][n]));
    fx.add(z, { life: 1e9, still: true, layer: 'air', draw(pen) { for (let y = 1; y < B.y + 5; y++) { const s = Math.round((fx.soft(z.t * 0.7, y * 0.12) - 0.5) * 1.6 * (y / 40)); pen.put(B.x + 9 + s, y, '║', [200, 168, 120]); pen.put(B.x + 10 + s, y, y & 1 ? '═' : ' ', [216, 188, 140]); pen.put(B.x + 11 + s, y, '║', [200, 168, 120]); } } });
    L.birchWheel(z);
    if (m.fell) { m.fell = false; const lose = Math.min(Math.round(G.stats().maxHp * 0.08), Math.max(0, Math.floor(G.state.hp) - 1)); RL.carry(z, { path: [[B.x, 26], [B.x - 6, 41]], secs: 0.75, ease: (k) => k * k, onEnd: () => { if (lose) W.hurtPlayer(lose, 'the fall'); W.log('You land in the tree, and then you fall out of it on to the carpet.', 'muted'); fx.shake(z, 5, 0.3); } });
      for (let i = 0; i < 5; i++) fx.bits(z, B.x - 2, 18 + i * 4, { n: 18, glyphs: '•*,°', colors: ['#f0eca0', '#c0cc88', '#d8c878'], speed: 26, life: 1.4, up: 5 }); }
  }, frame(z) { if (!M().bar && z.player.x < 22) { M().bar = true; W.log('You lift the bar off the low door and stand it against the wall.', 'muted'); console.log('[lich] the crypt door is unbarred'); } } };

  // the hollow in the old yew: gloaming beetles, once
  L.hollow = (z) => { const m = M(); if (m.hollow) return W.logOnce('lich:hollow', 'The hollow is empty now.', 'muted'); m.hollow = true; G.give('gloambeetle', 4); fx.bits(z, 44, 42, { n: 26, glyphs: '*·°', colors: ['#8ab0ff', '#e890c8', '#c8d8ff'], speed: 16, life: 1.3, up: 9 }); W.log('There are four gloaming beetles asleep in the hollow. They come out one at a time and settle on you.', 'c-good'); console.log('[lich] the hollow'); };
  // ---- the graveyard: the hoist, and what comes up when you walk off the paths
  FX.scrap = 1; const HO = { x: 134, y: 43, top: 30 };
  DOES.tw_lich = { enter(z) {
    FX.yard(z); const m = M(); z._skin = m.skin >= 6 ? 1 : m.skin / 6; z._risen = {}; z._offT = 0;
    fx.add(z, { life: 1e9, still: true, layer: 'air', draw(pen) { if (M().skin) FX.skin(pen, HO.x, HO.top, HO.y, z._skin, z.t); else { const s = z._tug > z.t ? Math.sin(z.t * 30) * (z._tug - z.t) * 2 : 0; for (let y = HO.top; y < HO.y - 2; y++) pen.put(HO.x, y, '│', [200, 176, 144]); ['.-(=)-.', '((===))', " '~-~' "].forEach((r, j) => Array.from(r).forEach((c, i) => c !== ' ' && pen.put(Math.round(HO.x - 3 + i + s), HO.y - 2 + j, c, '=~'.includes(c) ? [110, 158, 128] : [170, 196, 172], '=()~'.includes(c) ? [28, 42, 34] : null))); } } });
    bit(z, 'lich_hoist', HO.x - 1, HO.y - 1, 3, 2, { does: () => (M().skin >= 6 ? 'climb' : M().skin ? 'haul' : G.has('nagaskin') && M().pulled ? 'tie the skin on' : 'pull the rope'), name: 'a sling on a rope', desc: () => (M().skin ? 'The naga\'s skin, going up beside the lit window to the end of the beam.' : 'A sling on the end of a rope, which comes down from a wheel on a beam beside a lit window. The sling is made of shed snakeskin, as wide as your arm and full of holes.'),
      onBump: () => { const q = M(); if (!q.skin) { if (!G.has('nagaskin') || !q.pulled) { if (again(z)) return; q.tugged = true; if (G.has('nagaskin')) q.pulled = true; z._tug = z.t + 0.5; fx.bits(z, HO.x, HO.y, { n: 5, glyphs: '°,', colors: ['#8ab898'], speed: 8, life: 0.6, up: 2 }); return W.logOnce('lich:sling', 'You put your weight in the sling, and a piece of it comes away in your hands. Snakeskin was a good idea, but it would have to come off a bigger snake.' + (RL.skin.out() ? ' The naga you met was a lot longer, and it left its skin over the north wall of the court.' : ''), 'c-acc'); } if (again(z)) return; G.take('nagaskin'); q.skin = 1; W.log('You tie the naga\'s skin on by the jaw.', 'c-acc'); console.log('[lich] the skin is on the hoist'); return; }
        if (q.skin < 6) { q.skin++; fx.bits(z, HO.x, HO.y, { n: 6, glyphs: '°·', colors: ['#8ab898'], speed: 12, life: 0.5, up: 3 }); if (q.skin === 6) { W.log('The naga\'s jaw catches on the beam and snaps shut.', 'c-good'); fx.shake(z, 3, 0.2); again(z); z._jaw = z.t; console.log('[lich] the way up is open'); } return; }
        if (again(z) || z.t - (z._jaw == null ? -9 : z._jaw) < 0.6) return;   // the jaw shuts, and you see it: the climb is a push of its own
        lift(z, [[HO.x, HO.y], [HO.x, 33], [TXW, 32]], 2.6, () => W.goto('tw_lich1', 19, 38)); } });
  }, frame(z, dt) {
    const want = M().skin / 6, p = z.player; z._skin += (want - z._skin) * Math.min(1, dt * 7);
    // a grave you pass on bare earth. One at a time, three standing at most
    const earth = z.tileAt(p.x, p.y).name === 'bare earth', up = z.entities.filter((e) => e.enemy === 'lichriser' && !e.dead).length; z._offT = earth ? z._offT + dt : Math.max(0, z._offT - dt * 2); if (!earth || z._offT < 0.7 || up >= 3 || z.t < (z._next || 0)) return;
    const g = L.GRAVES.find((q) => !z._risen[q.x + ',' + q.y] && Math.abs(q.x - p.x) < 7 && p.y > q.y && p.y - q.y < 5); if (!g) return; z._risen[g.x + ',' + g.y] = 1; z._next = z.t + 3.5; L.rise(z, g);
  } };
  const TXW = 121;
  const riser = L.riserPose = (e, pose) => { e.pose = pose; L.dress(e, RISER[pose], false, { cloth: '#7a6a5a', lx: 2, ly: 2, reach: 7 }); const c = e.spriteColor; e.spriteColor = (ch, i, j) => (j === 3 && pose !== 'out' ? '#7a5c44' : c(ch, i, j)); e.spriteAnchor = { x: 2, y: 3 }; };
  L.rise = (z, g) => { const x = g.x, y = g.y + 2, e = z.spawn({ kind: 'enemy', enemy: 'lichriser', id: 'lr' + g.x + '_' + g.y, x, y, hp: RL.T.hp('lich', 'light') }); e.born = z.t; riser(e, 'hand'); fx.bits(z, x, y, { n: 16, glyphs: '.,▪°', colors: ['#7a5c44', '#3a2a20'], speed: 18, life: 0.7, up: 8 });
    L.riserGrab(e, z); return e; };
  L.riserGrab = (e, z) => { const x = e.x, y = e.y; if (dist(z.player, e) < 9) RL.blow(z, { cells: RL.rect(x - 4, y - 1, 9, 4), tell: 0.5, raw: RL.T.raw('lich', 'chip') * 0.5, name: 'a hand', by: e, color: MARK, onLand: (zz, how) => { if (how === 'hit') W.grab(e, { hold: 1.4, name: 'a hand', attack: 'any' }); } }); };
  G.registerEnemy({ id: 'lichriser', name: 'a sleeper', glyph: 'r', color: '#cfc8ea', hp: 90, atk: 0, def: 0, speed: 1, sight: 20, dayOk: true, footprint: true, drops: { fireflies: 0 }, desc: 'A sleeper from under the graveyard. It\'s been dead for years, but it still wants to know who\'s walking about up here.', deathText: 'The sleeper lies down again.',
    ai(e, z, dt) { const age = z.t - e.born, p = z.player; if (age < 1) return; if (age < 4.5) { if (e.pose !== 'half') riser(e, 'half'); if (inArm(e, p) && !(e.rest > z.t)) { e.rest = z.t + 1.6; swing(e, z); } return; } if (e.pose !== 'out') { riser(e, 'out'); fx.bits(z, e.x, e.y, { n: 10, glyphs: '.,▪', colors: ['#7a5c44'], speed: 14, life: 0.5, up: 5 }); }
      if (e.rest > z.t) return; const onPath = !e.far && z.tileAt(p.x, p.y).name !== 'bare earth'; if (inArm(e, p)) { e.rest = z.t + 1.5; return swing(e, z); } if (dist(e, p) > 60) return; if (onPath && dist(e, p) > 30) return; walk(e, z, p.x, p.y, dt, 9); },
    onDeath(e, z) { FX.fold(z, e.x, e.y); } });
  const inArm = L.riserNear = (e, p) => Math.abs(p.x - e.x) < 7 && p.y - e.y >= -4 && p.y - e.y <= 1;   // what swing covers, no more: it used to swing from a step too far and never hit somebody who stood still
  const swing = (e, z) => { const p = z.player, s = Math.sign(p.x - e.x) || 1; RL.blow(z, { cells: RL.rect(s > 0 ? e.x : e.x - 6, e.y - 4, 7, 6), tell: 0.55, raw: RL.T.raw('lich', 'chip'), name: 'a sleeper', by: e, color: MARK, onLand: () => { if (!e.dead) FX.swipe(z, e.x + s * 4, e.y - 1, s); } }); };

  // ---- the crypt: the ones in the wall watch you go by, until you look
  DOES.tw_lichcrypt = { enter(z) {
    if (M().bar) for (let y = 23; y <= 29; y++) for (const x of [121, 122]) { L.go(L.crypt, x, y, x, y, 'tw_lich0', { x: 13, y: 34 }, { g: '›', c: '#c8c0d8', b: '#2a2632' }, 'a low door', 'The door at the foot of the well. You took the bar off it.'); L.lay(z, L.crypt, x, y, {}); }
    const heads = []; for (let x = 14; x < 122; x += 11) if (Math.abs(x + 5 - 74) > 28) heads.push(x + 5); z._heads = heads;
    fx.add(z, { life: 1e9, still: true, draw(pen) { const p = z.player; heads.forEach((x, i) => { const near = Math.abs(p.x - x) < 5, [fx0] = W.facing(), look = Math.max(-1, Math.min(1, Math.round((p.x - x) / 9))); for (const s of [-1, 1]) pen.put(x + s + look, 16, near ? '˘' : (z.t + i * 1.7) % 5 < 0.15 ? '-' : '•', near ? [120, 112, 140] : [232, 214, 160]); }); } });
  } };

  // ---- the hall: the first of the kept, on the bridge, with his flame
  // the pegs: a coat that isn't one of theirs, and the drawer under it
  const bare = (z) => { const q = L.COATS[2]; for (let y = q.y - 5; y < q.y; y++) for (let x = q.x - 2; x <= q.x + 2; x++) if (y > q.y - 5) L.lay(z, L.hall, x, y, { g: ' ', b: x % 6 < 3 ? '#352743' : '#302340' }); z.invalidate(); };
  DOES.tw_lich1 = { enter(z) { reach(z); const q = L.COATS[2]; if (M().coat) bare(z);
    bit(z, 'lich_coat', q.x - 2, q.y - 1, 5, 1, { does: () => (M().coat ? null : 'take the coat'), name: 'a coat peg', desc: () => (M().coat ? 'This peg is bare. The coats on either side have been eaten by moths, down to the buttons.' : 'There are five coats here, and moths have eaten four of them. The blue one has a castle on every button, and it\'s far too big for anybody who worked here.'), onBump: () => { if (M().coat) return W.logOnce('lich:peg', 'This peg is empty.', 'muted'); M().coat = true; if (!G.has('lordcoat')) G.give('lordcoat'); bare(z); console.log('[lich] the coat is taken'); } });
    [[0, 'the gardener\'s coat', 'The gardener\'s coat has twine in one pocket and a bulb in the other. The bulb has started growing up through the lining.'], [1, 'the coachman\'s coat', 'The coachman\'s coat has two tickets in the pocket, for a Saturday.'], [3, 'the cook\'s coat', 'The cook\'s coat still smells of onions, and the moths have eaten round the smelly parts.'], [4, 'the butler\'s coat', 'The butler\'s coat has been brushed so often that it\'s nearly worn through.']].forEach(([i, name, desc]) => { const c = L.COATS[i]; bit(z, 'lich_coat' + i, c.x - 2, c.y - 1, 5, 1, { does: null, name, desc, onBump: () => W.logOnce('lich:coat' + i, desc, 'muted') }); });
    L.hallHooks(z); const d = L.COATS[3]; bit(z, 'lich_drawer', d.x + 1, d.y - 1, 5, 1, { does: () => (M().drawer ? null : 'open the drawer'), sprite: ['▐═o═▌'], spriteColor: (c) => (c === 'o' ? '#e8c860' : '#a07a50'), spriteBg: '#3a281c', name: 'a drawer under the pegs', desc: () => (M().drawer ? 'There\'s one glove in the drawer, and a lot of fluff.' : 'A shallow drawer under the coat pegs, for gloves.'), onBump: () => { if (M().drawer) return W.logOnce('lich:drawer', 'There\'s one glove in the drawer, and a lot of fluff.', 'muted'); M().drawer = true; G.give('lichkey'); console.log('[lich] the clock key'); } }); if (!M().bridge && !L.peace(z.id)) L.kept(z, 92, 38, L.who('footman', 'coachman'), { see: 34, first: true, onDeath: null }); } };
  const reach = (z) => { const m = M(); if (FLOOR[z.id] > m.reached) { m.reached = FLOOR[z.id]; console.log('[lich] reached', z.id); } };
  G.on('kill', (e) => { if (e && e.first) M().bridge = true; });

  // ---- the library: put your shoulder to a case and it goes over, and stays
  const LONG = 15, spine = (x, y) => ({ k: 'board', g: (x * 7 + y * 3) % 5 === 0 ? '▬' : (x + y) % 4 ? '▌' : ' ', c: ['#c86a5a', '#6a9ac8', '#a8b85a', '#d8a85a', '#a87ac8'][Math.abs((x >> 1) * 3 + y) % 5], b: '#6a4a30' });
  const strip = (q, dx, dy) => (dx ? { x: dx > 0 ? q.x + 5 : q.x - LONG, y: q.y, w: LONG, h: 6 } : { x: q.x, y: dy > 0 ? q.y + 6 : q.y - LONG, w: 5, h: LONG });
  function lies(z, n, dx, dy) { const P = L.library, q = L.CASES[n], s = strip(q, dx, dy); for (const c of RL.rect(q.x, q.y, 5, 6)) L.lay(z, P, c.x, c.y, { k: 'board', g: ' ', b: '#4a3222' }); for (const c of RL.rect(s.x, s.y, s.w, s.h)) { const o = P.get(c.x, c.y), t = z.tileAt(c.x, c.y); if (o && (o.k === 'void' || o.k === 'gap') && t.solid) L.lay(z, P, c.x, c.y, spine(c.x, c.y)); } z.invalidate(); const e = z.find('lich_case' + n); if (e) z.remove(e); }
  function push(z, n, dx, dy) {
    const q = L.CASES[n], e = z.find('lich_case' + n); if (!e || e.going) return; e.going = true; const s = strip(q, dx, dy);
    for (const c of RL.rect(q.x, q.y, 5, 6)) L.lay(z, L.library, c.x, c.y, { k: 'solid', g: ' ', b: '#2a1c14' });  z.invalidate();
    if (n === 8 && dy > 0) W.log('The bookcase goes out through what\'s left of the window.', 'muted');
    RL.topple(z, { x: q.x, y: q.y, w: 5, h: 6, dx, dy, long: LONG, tell: 0.55, glyphs: '▤▌▐', color: '#c89a68', back: '#4a3222', raw: 0, name: 'a bookcase', onLand: () => { lies(z, n, dx, dy); M().cases.push([n, dx, dy]); console.log('[lich] bookcase', n, 'over'); fx.bits(z, s.x + s.w / 2, s.y + s.h / 2, { n: 22, glyphs: '▬▪▭', colors: ['#c86a5a', '#6a9ac8', '#a8b85a', '#e8dcc0'], speed: 26, life: 1, up: 9, w: s.w / 2, h: s.h / 2 });
      for (const en of z.entities) if (en.kind === 'enemy' && !en.dead && en.x >= s.x && en.x < s.x + s.w && en.y >= s.y && en.y < s.y + s.h) W.damageEnemy(en, RL.T.hp('lich', 'light'), { src: 'case' });
      if (n === 8 && dy > 0 && !M().plot) { M().plot = true; console.log('[lich] a case has gone out over the plot'); }
      L.CASES.forEach((o, i) => { if (i !== n && z.find('lich_case' + i) && o.x < s.x + s.w && o.x + 5 > s.x && o.y < s.y + s.h && o.y + 6 > s.y) push(z, i, dx, dy); });
      if (n % 3 === 1 && !z['_bk' + n]) { z['_bk' + n] = 1; L.book(z, s.x + (s.w >> 1), s.y + (s.h >> 1)); } } });
  }
  DOES.tw_lich2 = { enter(z) { reach(z); const m = M();
    L.CASES.forEach((q, n) => bit(z, 'lich_case' + n, q.x, q.y, 5, 6, { does: 'push', name: 'a bookcase', desc: 'A full bookcase, taller than you are. It rocks when you touch it.', onBump: () => { const [dx, dy] = W.facing(); push(z, n, dx, dx ? 0 : dy); } })); for (const [n, dx, dy] of m.cases) lies(z, n, dx, dy);
    if (z.player.x < 60 && !m.cases.length) m.over2 = true;
    bell(z, 3, 86, 41); porter(z, 100, 47, 3, [[88, 40], [84, 20]], 'tw_lich3', [80, 56], 1); if (!L.peace(z.id)) { stand(z, 'lib', 77, 28); L.kept(z, 120, 33, L.who('clerk', 'maid'), { see: 26 }); L.kept(z, 40, 27, 'butler', { see: 26 }); } L.book(z, 122, 30); L.book(z, 36, 47);
  } };
  // the false book: a page turns when nothing else moves
  G.registerEnemy({ id: 'lichbook', name: 'a book', glyph: '▬', color: '#b04a4a', hp: 90, atk: 0, def: 0, speed: 0, sight: 30, dayOk: true, footprint: true, drops: { fireflies: 0 }, desc: 'A book, lying open at a page about you.', deathText: 'The book shuts.',
    ai(e, z, dt) { const p = z.player, d = dist(e, p); e.cd = (e.cd == null ? 0.8 : e.cd) - dt; const open = d < (e.reach || 40) && W.lineClear(z, e.x, e.y, p.x, p.y); if (e.open !== (open && e.cd < 0.7)) { e.open = open && e.cd < 0.7; KIND.book(e); } if (!open || e.cd > 0) return; e.cd = 2.6; const u = unit(p.x - e.x, p.y - e.y), q = z.projectile({ x: e.x, y: e.y - 1, dx: Math.sign(Math.round(u.x)), dy: Math.sign(Math.round(u.y * AS)) || (u.x ? 0 : 1), speed: 30, scaled: false, fromPlayer: false, range: 44, glyph: '▱', color: '#f0e8d0', damage: RL.T.raw('lich', 'chip') * 0.5 * (e.far && e.mul || 1), name: 'a page', by: e, reflect: true, onHit: () => { W.status.add('slowed', { s: 1.6 }); return false; } }); RL.turnShot(z, q, p.x - e.x, p.y - e.y + 1, { yours: false }); },
    onDeath(e, z) { fx.bits(z, e.x, e.y, { n: 16, glyphs: '▱▭,', colors: ['#f0e8d0', '#c8b890'], speed: 22, life: 1.2, up: 9 }); } });
  L.book = (z, x, y) => { const e = z.spawn({ kind: 'enemy', enemy: 'lichbook', id: 'lbk' + x + '_' + y, x, y, hp: RL.T.hp('lich', 'light') }); KIND.book(e); e.spriteAnchor = { x: 1, y: 1 }; return e; };
  // a stand with a flame on it: it lights the dead again, two at a time, until somebody takes it
  function stand(z, id, x, y, list = ['maid', 'coachman']) {
    if (M()['stand' + id]) return; const e = z.spawn({ kind: 'lichbit', id: 'lich_stand' + id, x, y, sprite: ['\\_/', ' ║ ', '_╨_'], spriteAnchor: { x: 1, y: 2 }, color: '#b8a8c8', name: 'a stand', desc: 'An iron stand with a flame in the dish.', does: 'take the flame', crown: 2, onBump: () => { if (L.has(e) && !F.yours(z)) { const f = e.flame; F.catch(f); M()['stand' + id] = true; W.log('The flame jumps into your lantern glass, and the stand is left empty.', 'c-magic'); } } });
    F.give(F.add(z, { x, y }), e); z._stand = { e, list, next: 1, n: 0 };
  }
  const standing = (z) => { const s = z._stand; if (!s || !L.has(s.e) || s.n >= 3) return;   // three in all, and then it only burns
    const up = z.entities.filter((q) => q.fromStand && !q.dead).length; if (up >= 2 || z.t < s.next || dist(z.player, s.e) > 70) return; s.next = z.t + 5; const x = s.e.x + (s.n & 1 ? 7 : -7), y = s.e.y + 1, c = RL.freeNear(z, x, y, 8); if (c) { L.kept(z, c.x, c.y, s.list[s.n++ % s.list.length], { fromStand: true, awake: true, see: 60 }); fx.wave(z, c.x, c.y - 1, { r: 9, t: 0.4, glyphs: '°·', color: '#b684ff' }); } };
  const frame1 = L.frame; L.frame = (z, dt) => { frame1(z, dt); standing(z); };

  // ---- bells and porters. A porter takes you up if the bell on the floor above has rung, and down if it hasn't
  const BELL = ['┌┴┐', '│ │', '╰●╯'];
  function bell(z, n, x, y) { const ring = (e) => { const was = M().bells[n]; M().bells[n] = 1; e.rung = z.t; fx.wave(z, x, y, { r: 26, t: 0.7, glyphs: ')·', color: '#ffe0a0' }); if (!was) { W.log('The bell rings, and it rings upstairs as well.', 'c-good'); console.log('[lich] bell', n); } return false; };
    z.spawn({ kind: 'lichbit', id: 'lich_bell' + n, x, y, sprite: BELL, spriteAnchor: { x: 1, y: 1 }, color: '#e8c060', spriteBg: '#3a2c14', does: 'ring it', name: 'a bell', desc: 'A brass bell, for calling a porter to carry your bags.', onBump: ring, onFlame: (e) => { ring(e); return false; } }); }
  const porterView = (pen, x, y) => { L.porterRows.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(x - 4 + i, y - 1 + j, c, c === 'o' ? [255, 255, 255] : j < 2 ? [239, 230, 212] : [128, 105, 78], j > 1 ? [90, 72, 54] : null); })); };
  function porter(z, x, y, n, path, to, at, down) {
    const e = z.spawn({ kind: 'lichfolk', body: 'porter', id: 'lich_porter' + n, x, y, name: 'a porter', desc: 'The porter is as wide as a door, and he seems to think you\'re luggage.', verb: () => (M().bells[n] ? 'be carried up' : 'be carried down') });
    e.onBump = () => { const up = !!M().bells[n]; console.log('[lich] the porter takes you', up ? 'up' : 'down'); z.remove(e); if (up) lift(z, [[x, y]].concat(path), 2, () => W.goto(to, at[0], at[1]), porterView); else { W.log('The bell upstairs hasn\'t been rung, so the porter takes you down.', 'muted'); lift(z, [[x, y], [x - 10, y + 6], [x - 14, y + 14]], 1.5, () => W.goto('tw_lich' + down, ...(down === 1 ? [138, 38] : [39, 16])), porterView); } }; return e;
  }

  // ---- the household: lend it
  const HEARTH = { x: 135, y: 32 }, DOORY = [36, 37, 38, 39, 40];
  const unbar = (z) => { for (const y of DOORY) for (const x of [140, 141, 142]) L.lay(z, L.household, x, y, { k: 'floor', g: ' ', c: '#6a6478', b: '#2c2836' }); z.invalidate(); };
  // the household's door, from the back stair: the bar's on your side, so you can lift it (KIND.barred3 in lich.js)
  L.unbarFrom = (z) => { if (M().door) return; M().door = true; unbar(z); fx.bits(z, 141, 38, { n: 14, glyphs: '▬▪.', colors: ['#8a8698', '#6a4a32'], speed: 22, life: 0.8, up: 6 }); W.log('You lift the bar out and stand it against the wall. The household is on the other side.', 'c-good'); console.log('[lich] the household door is open, from the stair'); };
  const JOB = { coachman: [70, 38 + 16, '~', 'He drives the bed.'], cook: [126, 32, 'σ', '', (q, z, n) => { if (n === 6) { z.spawn({ kind: 'lichbowl', id: 'lich_bowl' + Math.round(z.t * 10), x: q.x - 5, y: q.y + 1 }); W.log('The cook puts a bowl of soup down for you.', 'c-good'); } }], nurse: [40, 24, '♥', '', (q, z) => { if (dist(z.player, q) < 14 && G.state.hp < G.stats().maxHp) { G.heal(Math.ceil(G.stats().maxHp * 0.03)); z.float(z.player.x, z.player.y, '♥', '#ff9ab0', 0.6); } }], butler: [120, 44, '¡'], piper: [60, 24, '♪', '', (q, z) => { for (const o of z.entities) if (o.enemy === 'lichkept' && o !== q && !o.work && dist(o, q) < 46) { o.stun = Math.max(o.stun || 0, 0.7); if (Math.random() < 0.3) z.float(o.x, o.y - 5, '♪', '#d8b8ff', 0.7); } }], gardener: [30, 53, '"'], maid: [90, 24, '·'], footman: [112, 38, '▭'], groom: [80, 54, '∩'], laundress: [100, 54, '▚'], clerk: [48, 54, '✎'], lamplighter: [110, 24, '*', '', (q, z, n) => { if (n === 8 && list(z).length < 4) { const f = F.add(z, { x: q.x - 5, y: q.y + 1, dies: 40 }); FX.sparks(z, f.x, f.y, 14); W.log('The lamplighter lights another flame, out of habit.', 'c-acc'); } }], seamstress: [30, 24, '✂'] };
  G.registerEntityKind('lichbowl', { layer: 2, verb: () => 'eat it', defaults: { solid: false, sprite: ['\\~/'], spriteAnchor: { x: 1, y: 0 }, spriteColor: (c) => (c === '~' ? '#f0c878' : '#c8c0d8'), color: '#c8c0d8', glyph: 'u', name: 'a bowl of soup', desc: 'A bowl of hot soup.' }, onStep(e, z) { z.remove(e); G.heal(Math.round(G.stats().maxHp * 0.3)); W.log('You eat the soup. It\'s mostly barley, and it\'s very good.', 'c-good'); } });
  function getUp(z, b, f) {
    const e = L.kept(z, b.x, b.up ? b.y + 8 : b.y - 5, b.who, { flame: false, small: b.small }); b.e = e; e.bed = b; F.give(f, e); f.dies = 0; W.log(b.small ? 'The sweep sits up, picks up his brush and goes to work.' : 'The ' + b.who + ' gets up and goes back to work.', 'c-acc'); console.log('[lich] lent to the', b.who);
    e.work = b.small ? sweep : (q, zz, dt) => { const j = JOB[b.who]; q.w = (q.w || 0) + dt; if (dist(q, { x: j[0], y: j[1] }) > 4 && q.w < 9) walk(q, zz, j[0], j[1], dt, 14); else { q.did = (q.did || 0) + dt; if (q.did > 0.45) { q.did = 0; q.n = (q.n || 0) + 1; if (j[4]) j[4](q, zz, q.n); fx.bits(zz, q.x, q.y - 4, { n: 2, glyphs: j[2], colors: ['#ffe0a0', '#d8b8ff'], speed: 7, life: 1.1, up: 7 }); } if (q.w > 16) F.knock(q.flame, 0, 1, 14); } };
  }
  const sweep = (e, z, dt) => { e.w = (e.w || 0) + dt; if (e.stage == null) { if (dist(e, HEARTH) > 4 && e.w < 14) return walk(e, z, HEARTH.x, HEARTH.y, dt, 17); e.stage = 1; e.w = 0; e.x = 135; e.y = 31; fx.bits(z, 135, 26, { n: 30, glyphs: '▒░.,', colors: ['#4a4650', '#2a2830'], speed: 20, life: 1.4, up: 14 }); W.log('The sweep goes up the chimney.', 'c-acc'); return; } if (e.stage === 1) { e.y = Math.round(31 - e.w * 12); if (e.w > 1) { e.stage = 2; e.w = 0; e.x = 147; e.y = 33; fx.bits(z, 147, 30, { n: 30, glyphs: '▒░.,', colors: ['#4a4650', '#2a2830'], speed: 20, life: 1.4, up: 4 }); } return; } if (e.stage === 2) { if (dist(e, { x: 146, y: 38 }) > 3 && e.w < 5) return walk(e, z, 146, 38, dt, 14); e.stage = 3; M().door = true; unbar(z); fx.bits(z, 141, 38, { n: 14, glyphs: '▬▪.', colors: ['#8a8698', '#6a4a32'], speed: 22, life: 0.8, up: 6 }); fx.shake(z, 3, 0.2); W.log('You hear something heavy being lifted off the other side of the door.', 'c-good'); console.log('[lich] the household door is open'); } };
  DOES.tw_lich3 = { enter(z) { reach(z); if (RL.dead('lich')) M().door = true;   /* they went out by it, and the sweep who opened it for you is one of them */ if (M().door) unbar(z);
    z._beds = L.BEDS.filter((b) => !L.away(b.who)).map((b) => { const q = Object.assign({}, b), w = b.small ? 5 : 9, h = b.small ? 4 : 6; q.bit = bit(z, 'lich_bed_' + b.who, b.x - (w >> 1), b.up ? 14 : 67 - h, w, h + 1, { does: () => (F.yours(z) ? 'lend it' : 'wake'), name: 'the ' + b.who, desc: 'Lying in bed, asleep or nearly asleep.', onBump: () => { const f = F.yours(z); if (q.e && !q.e.dead) return; if (!f) return W.log('The ' + b.who + ' turns over.', 'muted'); getUp(z, q, f); }, onFlame: (e, f) => { if (q.e && !q.e.dead) return false; getUp(z, q, f); return true; } }); return q; });
    if (!L.away('cook')) { const c = L.kept(z, 126, 32, 'cook', { see: 0 }); c.work = (e, zz, dt) => { e.did = (e.did || 0) + dt; if (e.did > 0.6) { e.did = 0; fx.bits(zz, e.x - 3, e.y - 4, { n: 2, glyphs: '~°', colors: ['#f0d8b0'], speed: 5, life: 1.2, up: 8 }); } if (e.awake) e.work = null; }; }
    bell(z, 4, 96, 34); porter(z, 80, 48, 4, [[70, 34], [60, 14]], 'tw_lich4', [24, 40], 2); if (z.player.y > 30 && !L.peace(z.id)) L.kept(z, 60, 52, 'groom', { see: 24 });
    fx.add(z, { life: 1e9, still: true, layer: 'air', draw(pen) { const you = F.yours(z); for (const b of z._beds) { const gone = b.e && !b.e.dead, y = b.up ? 15 : 66; if (gone) { for (let i = -2; i <= 2; i++) pen.put(b.x + i, y, '~', [140, 132, 160], [200, 194, 208]); } else if (you) { pen.put(b.x - 1, y - 1, 'o', [255, 255, 255], [60, 40, 90]); pen.put(b.x + 1, y - 1, 'o', [255, 255, 255], [60, 40, 90]); pen.put(b.x, y - 1, ' ', [255, 255, 255], [60, 40, 90]); } } } });
  }, frame(z) {
    if (!list(z).length && z.t > (z._hearth || 2)) { z._hearth = z.t + 4; const f = F.add(z, { x: HEARTH.x - 6, y: 33, noDead: true }); F.knock(f, -1, 0.3, 10); FX.sparks(z, HEARTH.x, 30, 20); console.log('[lich] the hearth lights it again'); }
    // whoever has lost his flame goes back to bed
    for (const b of z._beds) { const e = b.e; if (!e || e.dead) { if (e) b.e = null; continue; } if (!L.has(e) && e.stage == null) { e.tired = (e.tired || 0) + 1 / 60; if (e.tired > 0.6) { const y = b.up ? b.y + 7 : b.y - 5; if (e.tired > 9 || dist(e, { x: b.x, y }) < 4) { z.remove(e); e.dead = true; b.e = null; } else { e.work = (q, zz, dt) => walk(q, zz, b.x, y, dt, 13); } } } }
  } };

  // ---- the cold room: two baskets on one beam. Busts go in the right one, you in the left; you weigh three
  const BX = [126, 143], LANDY = { 0: 60, 1: 47, 2: 33, 3: 19 }, YOU = 3;
  const weigh = () => M().busts.reduce((a, n) => a + n, 0), stop = () => Math.max(0, Math.min(3, weigh() - YOU));
  // the chain running from the handle to the wheel, and the wheel's shadow going over the room, where you can see it from the landing
  FX.letGo = (z) => { const P = [[111, 16], [96, 9], [73, 14], [60, 30]], at = (u) => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(u * n)), k = u * n - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k]; };
    fx.add(z, { life: 3.2, layer: 'air', draw(pen, t, k) { for (let i = 0; i < 120; i++) { const [x, y] = at(i / 120); pen.put(x, y, (i + Math.floor(t * 40)) % 4 < 2 ? '°' : '¦', fx.mix([255, 236, 190], [120, 130, 150], k)); } } });
    // from the landing you can't see the wheel itself, so its candles swing their light over the shaft in front of you, ring and all
    fx.add(z, { life: 4.2, layer: 'air', draw(pen, t, k) { const cx = 132 + Math.sin(t * 2.6) * 20 * (1 - k * 0.7), cy = 24 + Math.cos(t * 1.7) * 3, f = Math.min(1, t * 4) * (1 - k); for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * Math.PI * 2, x = Math.round(cx + Math.cos(a) * 17), y = Math.round(cy + Math.sin(a) * 9); for (let j = -1; j <= 1; j++) for (let q = -2; q <= 2; q++) pen.glow(x + q, y + j, [255, 206, 130], (0.75 - Math.hypot(q * 0.5, j) * 0.3) * f); } for (let i = 0; i < 100; i++) { const a = i / 100 * Math.PI * 2; pen.glow(Math.round(cx + Math.cos(a) * 17), Math.round(cy + Math.sin(a) * 9), [200, 150, 90], 0.3 * f); } } });
    fx.add(z, { life: 2.6, layer: 'air', draw(pen, t, k) { for (let y = 6; y < 17; y++) pen.put(111, y, (y + Math.floor(t * 30)) % 3 ? '°' : '●', fx.mix([255, 236, 190], [150, 160, 180], k)); } });
    fx.bits(z, 60, 38, { n: 40, glyphs: '.,▪', colors: ['#8a8070', '#d8d0c0'], speed: 16, life: 1.6, up: 2, w: 18, h: 9 }); };
  DOES.tw_lich4 = { enter(z) { reach(z); const m = M(); z._bk = { l: 60, r: 28, on: false }; if (z.find('tw_round')) z._r = 1;
    if (!RL.dead('lich')) RL.wakeAt(z, 24, 34);
    if (!m.brake && !m.busts.length) z._bk.sway = 1.2;   // the baskets are the first thing that moves when you come in
    for (const b of L.BUSTS) bit(z, 'lich_bust' + b.n, b.x - 3, 67 - [3, 3, 4, 5][b.n - 1], 6, [3, 3, 4, 5][b.n - 1], { does: () => (M().busts.includes(b.n) ? 'take it out' : 'put it in the basket'), name: 'a stone bust', desc: ['A stone bust, about as heavy as a cat.', 'A stone bust, about as heavy as two full buckets.', 'A stone bust that weighs about as much as you do.', 'This stone bust is so big that you can only just get your arms round it.'][b.n - 1], onBump: () => { if (again(z)) return; const q = M().busts, i = q.indexOf(b.n); if (i >= 0) q.splice(i, 1); else q.push(b.n); z._bk.sw = z.t; fx.shake(z, 2, 0.12); console.log('[lich] in the basket:', weigh(), 'you:', YOU); } });
    // the left basket: step in from the front
    bit(z, 'lich_basket', 121, 58, 11, 4, { does: 'get in', name: 'a basket', desc: 'A wicker basket on a chain, big enough for a side of beef. The chain goes over a wheel at the top, and there\'s another basket on the other end of it.', onBump: () => { const s = stop(), y = LANDY[s]; if (!s) { if (again(z)) return; z._bk.sw = z.t; return W.logOnce('lich:basket' + weigh(), weigh() === YOU ? 'You get in, and the basket swings but stays where it is.' : 'You get in, but the basket doesn\'t go up.', 'muted'); } const p = z.player; z._bk.on = true; RL.carry(z, { path: [[126, 60], [126, y], [116, y + 1]], secs: 1 + s * 0.6, view: () => {}, onEnd: () => { z._bk.on = false; z._bk.at = y; console.log('[lich] landing', y); } }); } });
    // back down by the chain, from any landing
    for (const y of [19, 33, 47]) bit(z, 'lich_down' + y, 120, y - 1, 2, 5, { does: 'slide down', name: 'the chain', desc: 'The chain that the baskets hang on. From up here, the floor looks about the size of a plate.', onBump: () => RL.carry(z, { path: [[126, y], [126, 63]], secs: 0.8, ease: (k) => k * k }) });
    bit(z, 'lich_brake', 109, 16, 5, 4, { does: () => (M().brake ? null : 'let it off'), name: 'a brake', desc: 'An iron handle on the wall, with a chain that goes across to the candle wheel.', onBump: () => { if (M().brake) return; M().brake = true; W.log('You pull the handle over. The chain runs up through your hands and out along the ceiling, and the candle wheel in the next room comes loose and swings.', 'c-good'); fx.shake(z, 6, 0.5); FX.letGo(z); console.log('[lich] the brake is off'); } });
    bit(z, 'lich_chest', 110, 30, 3, 3, { does: () => (M().chest ? null : 'open'), name: 'a chest', desc: 'A chest with a stone lid and freshly oiled hinges.', onBump: () => { if (M().chest) return; M().chest = true; G.give('gloambeetle', 4); G.gain(RL.ff('lich', 'creature', 8)); console.log('[lich] chest'); } });
    // the quick way: up one of the wheel's own chains, from the wheel
    bit(z, 'lich_chain', 72, 30, 3, 2, { does: 'climb', name: 'one of the wheel\'s chains', desc: 'This chain goes up over a hook in the ceiling and across to the wall by the handle.', onBump: () => { z._climb = true; lift(z, [[73, 30], [73, 14], [96, 9], [113, 14], [115, 20]], 3, () => { RL.endCarry(z); const c = RL.freeNear(z, 115, 20, 6); if (c) W.teleport(c.x, c.y); }); } });
    if (!RL.dead('lich')) { L.kept(z, 66, 41, 'gardener', { see: 34 }); L.kept(z, 54, 34, 'laundress', { see: 34 }); L.kept(z, 90, 62, 'lamplighter', { see: 22 }); }
    fx.add(z, { life: 1e9, still: true, layer: 'air', draw(pen) { const b = z._bk, c = z.rlCarry, sw = b.sw ? Math.sin((z.t - b.sw) * 14) * Math.max(0, 1 - (z.t - b.sw)) : 0; if (b.on && c && c.x > 120) { b.l = c.y + 2; b.r = 88 - b.l; } else if (!c && (z.player.x > 119 || z.player.y > 56)) { b.l += (60 - b.l) * 0.12; b.r = 88 - b.l; } [[BX[0], b.l], [BX[1], b.r]].forEach(([x, y0], k) => { const y = Math.round(y0 + sw * (k ? -1 : 1)); for (let j = 6; j < y - 3; j++) pen.put(x, j, j & 1 ? '°' : '¦', [168, 180, 200]); L.basketArt.forEach((r, j) => Array.from(r).forEach((ch, i) => { if (ch !== ' ') pen.put(x - 6 + i, y - 3 + j, ch, '#%'.includes(ch) ? [200, 154, 96] : ch === '=' ? [224, 184, 120] : [168, 180, 200], '#%=('.includes(ch) ? [74, 52, 34] : null); })); if (k) M().busts.forEach((n, i) => { const X = x - 4 + i * 3; pen.put(X, y - 1, '▄', [200, 208, 224], [74, 85, 104]); pen.put(X, y - 2, n > 2 ? '☻' : 'o', [216, 224, 240]); }); }); for (const n of M().busts) { const q = L.BUSTS[n - 1]; for (let j = 0; j < 5; j++) for (let i = -3; i <= 3; i++) if (z.tileAt(q.x + i, 66 - j).glyph !== '\u00a0' && W.occupies(z.find('lich_bust' + n), q.x + i, 66 - j)) pen.put(q.x + i, 66 - j, j ? '\u00a0' : '░', [70, 84, 104], [48, 60, 78]); } } });
  }, frame(z) {
    if (z._bk.sway && z.t > z._bk.sway) { z._bk.sway = 0; z._bk.sw = z.t; fx.shake(z, 2, 0.15); fx.bits(z, BX[0], 60, { n: 12, glyphs: '.,\'', colors: ['#c89a60'], speed: 12, life: 0.7, up: 4 }); W.logOnce('lich:creak', 'Two baskets are creaking on one beam, on the far side. One comes down a little, and the other goes up.', 'muted'); }
    const p = z.player; if (M().brake && !z.rlCarry && Math.hypot((p.x - 60) / 6, (p.y - 38) / 3.4) < 1 && !z._up) { z._up = true; console.log('[lich] the wheel goes up'); L.ride(z, { x: 60, y: 38 }, -34, () => W.goto('tw_lich5', 75, 45)); }
  } };
  // the wheel moving, with you on it: everything else slides away under it. dy: rows it travels
  L.ride = (z, c, dy, then) => { const secs = 3, t0 = z.t; z._ride = { t0, secs }; W.held.clear(); fx.shake(z, 3, 0.4); lift(z, [[c.x, c.y], [c.x, c.y + dy * 0.45]], secs, then, (pen, x, y) => { const w = L.WHEEL; for (let j = -w.ry; j <= w.ry; j++) for (let i = -w.rx; i <= w.rx; i++) { const q = L.wheelCell(c.x + i, c.y + j, c); if (q) pen.put(x + i, y + j, q.g, W.rgb(q.c), W.rgb(q.b)); } for (const q of L.candles({ x, y })) { FX.candle(pen, q.x, q.y, z.t, RL.dead('lich') ? 1 : 0); } for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let j = 1; j < 30; j++) pen.put(x + a * 13, y + b * 7 - j, j & 1 ? '°' : '¦', [168, 180, 200]); }); };
  // a candle of the wheel: how 0 plain, 1 gold, 2 violet, 3 out
  FX.candle = (pen, x, y, t, how) => { pen.put(x, y, 'i', how === 3 ? [58, 54, 66] : [232, 224, 208], how === 3 ? [16, 14, 20] : [40, 36, 50]); if (how === 3) return; const n = fx.soft(t * 7, x * 3 + y), c = how === 2 ? [206, 150, 255] : how === 1 ? [255, 214, 110] : [255, 226, 160]; pen.put(x, y - 1, n > 0.62 ? '\'' : n > 0.3 ? '*' : '˄', c); pen.glow(x, y - 1, c, 0.5); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [2, 0], [-2, 0]]) pen.glow(x + i, y + j, c, 0.2); };

  // ---- the wheel once he's dead: up to the roof, down to the cold room. Before that, the only way out of his room is him or the ladder home
  // It asks once you've stood still on it, so a key still held from the walk doesn't shut the question; stepped away from, it asks
  // again when you next stand still. Told 'stay here' it waits till you've been off it
  const stood = (z) => { const p = z.player, k = p.x + ',' + p.y; if (z._at !== k) { z._at = k; z._since = z.t; } return z.t - z._since > 0.45 && !G.ui.dialogOpen(); };
  const onWheel = (z, c, ry) => { const still = stood(z), p = z.player, d = Math.hypot((p.x - c.x) / 4, (p.y - c.y) / (ry || 2)); if (d > 1) { z._offW = true; return false; } return z._offW && still && !z.rlCarry && !z._asked; };
  L.wheelRoom = (z) => { if (z._ending) return; if (z.find('lich_candle')) { z._offW = !z.find('lich_crown') && !z.find('lich_stick'); return; }   /* with something of his still on the floor it waits till you've been off it and on again */   /* it asks as soon as you've picked the candle up off it */ if (!RL.dead('lich') || RL.again('lich') || !onWheel(z, L.ROOM)) return; z._since = Infinity; G.ui.dialog([{ who: '', text: 'The wheel dips a little when you stand in the middle of it. It can take you up or down.' }], [{ label: 'up, to the roof', fn: () => L.ride(z, L.ROOM, -34, () => W.goto('tw_lich6', 80, 60)) }, { label: 'down', fn: () => L.ride(z, L.ROOM, 30, () => W.goto('tw_lich4', 60, 45)) }, { label: 'stay here', esc: true, fn: () => { z._offW = false; } }]); };
  DOES.tw_lich6 = { enter(z) {
    if (!G.flag('twSawAll')) { G.setFlag('twSawAll'); console.log('[lich] saw all of it from the roof'); }
    fx.add(z, { life: 1e9, still: true, draw(pen) { const c = L.ROOFWHEEL; for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * Math.PI * 2; FX.candle(pen, Math.round(c.x + Math.cos(a) * 18), Math.round(c.y + Math.sin(a) * 6.6), z.t, 1); } } });
  }, frame(z) { if (!onWheel(z, L.ROOFWHEEL, 1.6)) return; z._since = Infinity; G.ui.dialog([{ who: '', text: 'The wheel is ready to take you down.' }], [{ label: 'down', fn: () => L.ride(z, L.ROOFWHEEL, 30, () => W.goto('tw_lich5', 75, 45)) }, { label: 'stay here', esc: true, fn: () => { z._offW = false; } }]); } };
})();
