// THE CLOCK (zone tw_clock): the ballroom at the top of the castle's keep, whose floor is the castle's clock. The place and
// its two hands. Design: docs/wiki/69-castle.md part 3; how it plugs in: 71-realm-build.md. The dragon: dragon-boss.js; what
// everything looks like: dragon-fx.js; beetles and the pale you: dragon-life.js.
//
// Everything on the face is measured from the spindle: r in columns (a row counts W.CELL_ASPECT) and m in minutes, clockwise
// from XII. D.at(m, r) and D.pol(x, y) turn one into the other. The hands are drawn and walked round at whatever angle they
// have (z.hand.m), which is worked out here; nothing else moves them.
(function () {
  const W = G.world, RL = G.realm = G.realm || {}, AS = W.CELL_ASPECT, TAU = Math.PI * 2;
  const D = RL.dragon = { from: 50, to: 60 };   // ten to seven, seven
  const CX = 108, CY = 58, CW = CX * 2 + 1, CH = CY * 2 + 1;

  // ---------------------------------------------------------------- numbers (hp and blows come from REALM_ANCHORS)
  const T = D.T = {
    hand: { long: 55, back: 15, half: 2.5 }, small: { long: 34, back: 9, half: 1.9 },
    hub: 4.5, dance: 32, sun: 22, ray: [22, 49], stone: 56, numeral: 68.5, pillar: 80, inner: 81.5, wall: 103, body: 92,
    // pushing: seconds a stone takes, by the spindle and out at the rim; how fast the strain runs off when you let go, there and
    // there; each stone straight after the last is quicker, down to `least`
    push: { near: 1.45, rim: 0.8, pale: 0.5, slipNear: 0.25, slipRim: 2.2, roll: 0.84, least: 0.66, hold: 0.16 },
    swing: 0.19, drop: 0.24, creep: 0.3,
  };
  const at = D.at = (m, r) => ({ x: CX + r * Math.sin(m * TAU / 60), y: CY - r * Math.cos(m * TAU / 60) / AS });
  const pol = D.pol = (x, y) => { const dx = x - CX, dy = (y - CY) * AS, m = Math.atan2(dx, -dy) / TAU * 60; return { r: Math.hypot(dx, dy), m: m < 0 ? m + 60 : m }; };
  const near = D.near = (a, b) => { const d = (((a - b) % 60) + 60) % 60; return d > 30 ? d - 60 : d; };   // from b to a, -30..30
  const POL = D.POL = (() => { const r = new Float32Array(CW * CH), m = new Float32Array(CW * CH); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const q = pol(x, y); r[y * CW + x] = q.r; m[y * CW + x] = q.m; } return { r, m }; })();
  Object.assign(D, { CX, CY, CW, CH });

  // ---------------------------------------------------------------- the floor
  // From the middle out: the spindle; a brass collar; a sun let into the floor; twelve wedges, dark and less dark by turns, with
  // a brass line between them and a ring where people danced; the track with its sixty minute-stones; twelve numerals, standing;
  // a walk behind them; pillars in pairs with the hours; and what lies behind those.
  const LETTER = { X: ['##   ##', ' ## ## ', '  ###  ', ' ## ## ', '##   ##'], V: ['##   ##', '##   ##', '##   ##', ' ## ## ', '  ###  '], I: ['##', '##', '##', '##', '##'] };
  const NAMES = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const NUMERALS = D.NUMERALS = NAMES.map((name, k) => {
    const rows = ['', '', '', '', '']; Array.from(name).forEach((c, i) => rows.forEach((s, j) => { rows[j] = s + (i ? '  ' : '') + LETTER[c][j]; }));
    const w = rows[0].length, c = at(k * 5, T.numeral), x = Math.round(c.x - (w - 1) / 2), y = Math.round(c.y - 2); return { k, name, rows, x, y, w, h: 5 };
  });
  const STONES = D.STONES = Array.from({ length: 60 }, (_, m) => { const c = at(m, T.stone); return { m, x: Math.round(c.x), y: Math.round(c.y), hollow: [51, 53, 54, 56, 57, 59].includes(m) }; });   // the stone is 5 x 1 round (x, y) with its lip a row under
  const PILLARS = D.PILLARS = Array.from({ length: 36 }, (_, k) => { const m = (k + 0.5) * 60 / 36, c = at(m, T.pillar); return { k, m, x: Math.round(c.x) - 2, y: Math.round(c.y) - 1, w: 5, h: 3 }; });
  const STAIR = D.STAIR = { x: CX, y: Math.round(at(30, 78).y) }, ARRIVE = { x: CX - 5, y: STAIR.y - 1 };
  const map = D.map = (() => {
    const K = G.mapkit.grid(CW, CH, ' ', 6907);
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const i = y * CW + x, r = POL.r[i], m = POL.m[i], h = m / 5, ray = Math.abs(near(m, Math.round(h) * 5)) * TAU / 60 * r, wedge = Math.floor(h) % 2;
      let c = ' ';
      if (r < T.hub) c = 'O';
      else if (r < 8.5) c = 'c';
      else if (r < T.sun) c = ray < (T.sun - r) * 0.17 + 0.2 ? 'y' : r < 12 ? 'Y' : 'q';
      else if (r < 49.5) c = Math.abs(r - T.dance) < 1.15 ? 'o' : ray < 0.62 ? 'l' : wedge ? 'a' : 'b';
      else if (r < 51.6) c = 'k';
      else if (r < 60.4) c = 't';
      else if (r < 62.4) c = 'k';
      else if (r < T.wall) c = r < 77.5 ? 'e' : r < T.inner ? 'j' : 'd';
      else if (r < 107.5) c = 'w';
      K.set(x, y, c);
    }
    for (const s of STONES) { K.rect(s.x - 2, s.y, s.x + 2, s.y, s.m % 5 ? 's' : 'S'); }
    for (const n of NUMERALS) for (let j = 0; j < 5; j++) for (let i = 0; i < n.w; i++) if (n.rows[j][i] === '#') { K.set(n.x + i, n.y + j, 'N'); if (j === 4 || n.rows[j + 1][i] !== '#') K.set(n.x + i, n.y + j + 1, 'n'); }
    for (const p of PILLARS) { K.rect(p.x, p.y, p.x + 4, p.y + 2, 'P'); K.rect(p.x, p.y + 3, p.x + 4, p.y + 3, 'p'); }
    K.rect(STAIR.x - 3, STAIR.y - 1, STAIR.x + 3, STAIR.y + 1, 'u'); K.rect(STAIR.x - 2, STAIR.y, STAIR.x + 2, STAIR.y, 'U');
    return K.rows();
  })();

  // ---------------------------------------------------------------- the hands
  // A hand is a bar seen from above: a round weight behind the spindle, a shaft, a ring let into it, a point. bar() gives how far
  // along it a cell is (l) and how far to the side (d, clockwise positive), or null outside. `flex` bends it: the tip lags or whips.
  const halfAt = (H, l) => {
    if (l < -H.back || l > H.long) return 0;
    const eye = H.long * 0.76, R = H.long * 0.088, tip = H.long * 0.86;
    if (l < -H.back + 9) return Math.max(H.half, Math.sqrt(Math.max(0, 20 - (l + H.back - 4.5) ** 2)));
    if (Math.abs(l - eye) < R) return Math.max(H.half, Math.sqrt(R * R - (l - eye) ** 2));
    if (l > tip) return l < tip + 2 ? H.half + 1 : (H.half + 1) * Math.max(0.12, (H.long - l) / (H.long - tip - 2));
    return H.half * (1.15 - 0.25 * l / H.long);
  };
  D.bar = (H, m, flex, x, y) => {
    const i = y * CW + x, r = POL.r[i]; if (r > H.long + 1) return null;
    let a = near(POL.m[i], m); const behind = Math.abs(a) > 15; if (behind) { if (r > H.back + 1) return null; a = near(POL.m[i], m + 30); } else if (flex) a -= flex * (r / H.long) ** 2;
    const q = a * TAU / 60, l = r * Math.cos(q) * (behind ? -1 : 1), d = r * Math.sin(q) * (behind ? -1 : 1), h = halfAt(H, l);
    return h > 0 && Math.abs(d) <= h ? { l, d, h } : null;
  };
  // every cell of a hand at that angle: [{ x, y, l, d, h }]
  D.barCells = (H, m, flex) => {
    const A = at(m, H.long + 2), B = at(m + 30, H.back + 2), out = [], x0 = Math.floor(Math.min(A.x, B.x)) - 6, x1 = Math.ceil(Math.max(A.x, B.x)) + 6, y0 = Math.floor(Math.min(A.y, B.y)) - 4, y1 = Math.ceil(Math.max(A.y, B.y)) + 4;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = D.bar(H, m, flex, x, y); if (q) { q.x = x; q.y = y; out.push(q); } }
    return out;
  };
  const smallAt = D.smallAt = (m) => 30 + m / 12;   // the small hand, a hair short of VII at ten to
  // k: the stone it stands on; load 0..1: how near your shoulder has it to the next one; st: 'rest', 'on' (falling on to the
  // next stone) or 'back' (dragged off this one); t: seconds left of that; ring: seconds since it last dropped home
  D.lay = (z) => lay(z, 0);
  D.BURN = 56.4;   // the minute the long breath starts at
  D.setHand = (z, k) => { z.hand = { k, m: k, load: 0, st: 'rest', t: 0, ring: 9, flex: 0, roll: 0, pushT: -9, pushL: 0, from: k }; lay(z, 0); };
  function lay(z, dir) {
    const h = z.hand, key = Math.round(h.m * 60) + ':' + Math.round(h.flex * 40) + ':' + Math.round((h.smallOff || 0) * 60); if (key === h.key) return; h.key = key;
    const p = z.player, i = p ? p.y * CW + p.x : -1, side = (m, was) => { let a = near(POL.m[i], m); if (Math.abs(a) > 15) a = near(POL.m[i], m + 30); return Math.sign(a) || was; };
    const sb = p && h.wasM != null ? side(h.wasM, dir || 1) : dir || 1, sl = p && h.wasM != null ? side(smallAt(h.wasM), 1) : 1; h.wasM = h.m;   // which side of each hand you were on before it moved: that's the side you're pushed to
    h.cells = D.barCells(T.hand, h.m, h.flex); h.small = D.barCells(T.small, smallAt(h.smallOff ? h.k : h.m) + (h.smallOff || 0), 0);   // smallOff: the dragon has it too (a rematch), minutes from where it belongs
    h.big = new Map(h.cells.map((c) => [c.y * CW + c.x, c])); h.lil = new Set(h.small.map((c) => c.y * CW + c.x));
    if (!p) return;
    if (h.big.has(i)) { if (h.swing) { if (D.swept) D.swept(z, p); shoved(z, p, -h.swing); } else shoved(z, p, sb); } else if (h.lil.has(i)) { if (h.swing && h.smallOff) { if (D.swept) D.swept(z, p); shoved(z, p, -h.swing); } else shoved(z, p, sl); } if (dir > 0 && h.grip && z.t - h.pushT < T.push.hold + T.swing) follow(z, p);
  }
  // your hands stay on it: while you push you go with it, at the place along it where you took hold, and don't slide down it
  function follow(z, p) {
    const h = z.hand, [dx, dy] = [h.pushAt.dx, h.pushAt.dy], q = at(h.m + (h.pushL < 0 ? 30 : 0), h.grip), held = (x, y) => h.big.has((y + dy) * CW + x + dx) && !h.big.has(y * CW + x); let best = null, bd = 1e9;
    if (held(p.x, p.y) && Math.abs(pol(p.x, p.y).r - h.grip) < 1.6) return;
    for (let y = Math.round(q.y) - 5; y <= q.y + 5; y++) for (let x = Math.round(q.x) - 9; x <= q.x + 9; x++) { if (!z.inside(x, y) || !held(x, y) || z.blocked(x, y)) continue; const a = POL.m[(y + dy) * CW + x + dx] * TAU / 60; if (dx * Math.cos(a) + dy * Math.sin(a) < 0.3) continue; const d = Math.abs(POL.r[y * CW + x] - h.grip) * 3 + Math.hypot(x - p.x, (y - p.y) * AS); if (d < bd) { bd = d; best = { x, y }; } }
    if (!best || bd > 26 || (best.x === p.x && best.y === p.y)) return; W.glideTo(z, best.x, best.y, 0.05, 0); p.x = best.x; p.y = best.y; G.state.pos = { x: p.x, y: p.y }; z.losKey = '';
  }
  // it comes up against you and takes you along: to the first free cell on the side it is going
  function shoved(z, p, dir) {
    const a = pol(p.x, p.y).m * TAU / 60, ux = Math.cos(a) * dir, uy = Math.sin(a) * dir / AS; let best = null;
    for (let q = 0.5; q < 16 && !best; q += 0.5) { const x = Math.round(p.x + ux * q), y = Math.round(p.y + uy * q); if (z.inside(x, y) && !z.blocked(x, y)) best = { x, y }; }
    for (let r = 1; r < 14 && !best; r++) for (let j = -r; j <= r && !best; j++) for (let i = -r; i <= r && !best; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && z.inside(p.x + i, p.y + j) && !z.blocked(p.x + i, p.y + j)) best = { x: p.x + i, y: p.y + j };
    if (!best) return console.log('[dragon] nowhere to shove you from', p.x, p.y);
    W.glideTo(z, best.x, best.y, 0.05, 0); p.x = best.x; p.y = best.y; G.state.pos = { x: p.x, y: p.y }; z.losKey = '';
  }
  // one step against the hand, from the tile you walked into. Pushing the way it goes is the only way it gives.
  function leanOn(z, x, y) {
    const h = z.hand, c = h && h.big && h.big.get(y * CW + x); if (!c) return false; if (!z.saidBig) { z.saidBig = true; W.log('The big hand is cold, and it comes up to your chest.', 'muted'); }
    const [dx, dy] = W.facing(), a = POL.m[y * CW + x] * TAU / 60, along = dx * Math.cos(a) + dy * Math.sin(a);   // both halves of the bar turn the same way round
    if (along < 0.3) { h.wrongT = z.t; return true; }
    if (z.t - h.pushT > T.push.hold + T.swing || !h.grip) h.grip = pol(z.player.x, z.player.y).r;
    h.pushT = z.t; h.pushL = c.l; h.pushAt = { x: z.player.x, y: z.player.y, dx, dy }; return true;
  }
  // two keys held and one of them is into the bar: that's a push, not a walk along it (the engine would take whichever side is open)
  const walk = W.move; W.move = (dx, dy) => {
    const z = W.zone, p = z && z.player, h = z && z.id === 'tw_clock' && z.hand;
    if (h && !(dx && dy) && W.held.size > 1 && !h.big.has((p.y + dy) * CW + p.x + dx)) {
      const all = Array.from(W.held.keys()), keys = dx ? { w: -1, arrowup: -1, up: -1, s: 1, arrowdown: 1, down: 1 } : { a: -1, arrowleft: -1, left: -1, d: 1, arrowright: 1, right: 1 }, o = all.reduce((v, k) => keys[k] || v, 0), ox = dx ? 0 : o, oy = dx ? o : 0;
      if (o && h.big.has((p.y + oy) * CW + p.x + ox)) { const a = POL.m[(p.y + oy) * CW + p.x + ox] * TAU / 60; if (ox * Math.cos(a) + oy * Math.sin(a) >= 0.3) return walk(ox, oy); }
    }
    return walk(dx, dy);
  };
  const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  D.pushing = (z) => z.t - z.hand.pushT < T.push.hold;
  D.pushSecs = (z) => { const h = z.hand, P = T.push; return Math.max(P.least, lerp(P.near, P.rim, (Math.abs(h.pushL) - 7) / 44) * Math.pow(P.roll, h.roll)); };
  D.dropOn = (z, dir) => {   // it goes: on to the next stone, or back over the last
    const h = z.hand; h.st = dir > 0 ? 'on' : 'back'; h.from = h.m; h.t = h.long = dir > 0 ? T.swing : T.drop; h.goal = h.k + dir; h.load = 0;
  };
  // h.stuck: something on the other side is holding it: it gives a little and no more
  D.turn = function (z, dt) {
    const h = z.hand; if (!h || h.off) return; h.ring += dt; if (h.swing || h.lifted) return lay(z, 0);
    const on = D.pushing(z), P = T.push, s = (Math.abs(h.pushL) - 7) / 44;
    if (h.st === 'rest') {
      const help = z.palePush || 0;
      if (h.held != null) { h.load = h.held; h.idle = 0; }
      else if ((on || help) && h.k < D.to) { const cap = h.stuck ? 0.45 : 1; h.load = h.load > cap ? Math.max(cap, h.load - dt * 3) : Math.min(cap, h.load + dt * ((on ? 1 : 0) + help * P.pale) / D.pushSecs(z)); h.idle = 0; }
      else { h.load = Math.max(0, h.load - dt * lerp(P.slipNear, P.slipRim, s)); h.idle = (h.idle || 0) + dt; if (h.idle > 0.6) h.roll = 0; }
      if (h.load >= 1) { h.roll++; D.dropOn(z, 1); }
    }
    let dir = 0;
    if (h.st === 'on' || h.st === 'back') {
      dir = h.st === 'on' ? 1 : -1; h.t -= dt; const u = 1 - Math.max(0, h.t) / h.long;
      if (h.t <= 0) { h.k = h.goal; h.st = 'rest'; h.ring = 0; h.m = h.k; h.flex = 0.34 * dir; G.emit('clockclack', z, h.k, dir); if (D.fx && D.fx.clack) D.fx.clack(z, h.k, dir); }
      else { h.m = h.from + (h.goal - h.from) * u * u; h.flex = -0.3 * dir * Math.sin(Math.min(1, u * 1.4) * Math.PI / 2); }
    } else {
      const give = T.creep * Math.pow(h.load, 1.6), shiver = h.load > 0.5 && on ? Math.sin(z.t * 70) * 0.035 * (h.load - 0.5) * 2 : 0, home = h.ring < 0.5 ? 0.11 * Math.exp(-h.ring * 10) * Math.cos(h.ring * 46) : 0;
      const m = h.k + give + shiver + home; dir = Math.sign(m - h.m); h.m = m;
      h.flex = (h.ring < 0.6 ? 0.34 * Math.exp(-h.ring * 8) * Math.cos(h.ring * 34) : 0) - 0.16 * h.load;
    }
    lay(z, dir);
  };

  // the pillars it was lying behind go over as it gets up, one after another round from its shoulder. Each leaves its stump, and
  // lies outward from it in five drums with the gaps it broke at. Everything behind them is floor now. secs 0: all at once
  D.rise = (z, secs) => {
    z.risen = true; z.falling = PILLARS.filter((p) => !(p.m > 40 && p.m < 53)).map((p) => ({ p, at: z.t + (secs || 0) * ((p.m + 57) % 60) / 52 })); if (!secs) D.fall(z);
  };
  D.fall = (z) => {
    if (!z.falling || !z.falling.length) return; let any = false; const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (z.inside(x, y) && POL.r[y * CW + x] < T.wall) z.cells[y * z.w + x] = z.resolveTile(c); };
    z.falling = z.falling.filter(({ p, at: when }) => {
      if (when > z.t) return true; any = true; const lean = p.k % 2 ? 0.55 : -0.4;
      for (let y = p.y; y < p.y + 4; y++) for (let x = p.x; x < p.x + 5; x++) set(x, y, 'r'); for (let x = p.x + 1; x < p.x + 4; x++) set(x, p.y + 1, 'R');
      for (let d = 0; d < 20; d++) { const c = at(p.m + lean * d / 10, T.pillar + 4 + d); for (let q = -2; q <= 2; q++) { const a = p.m * TAU / 60, x = c.x + Math.cos(a) * q, y = c.y + Math.sin(a) * q / AS; set(x, y, d % 5 === 4 || Math.abs(q) === 2 ? 'r' : 'R'); } }
      if (D.fx && D.fx.pillar && W.zone === z) D.fx.pillar(z, p); return false;
    }); if (any) z.invalidate();
  };

  // ---------------------------------------------------------------- what you can stand on
  const handAt = D.handAt = (z, x, y) => { const h = z && z.hand; if (!h || !h.big) return false; const i = y * CW + x; return h.big.has(i) || h.lil.has(i); };
  // the ground beyond the pillars is the dragon's until it is up and has stopped moving (z.open). A game saved out there comes back
  // to a clock that isn't set up yet (open undefined): it is let in where it stood, and onEnter brings it inside the pillars
  const beyond = (z, x, y) => !z || z.open === false || !!(z.open && D.bodyAt && D.bodyAt(z, x, y));
  const floor = (o) => Object.assign({ tile: '_', low: true, solid: (z, x, y) => handAt(z, x, y), onBump: (z, x, y) => { if (!leanOn(z, x, y) && handAt(z, x, y) && !z.saidSmall) { z.saidSmall = true; W.log('The small hand only moves when the big one does.', 'muted'); } } }, o);
  const inlay = ['#a8905a', '#9a8452'];

  G.registerZone({
    id: 'tw_clock', name: 'the castle clock', scale: 3, sky: false, realm: 'castle', wakes: true, beetleOut: (b, z, dt) => (D.beetle ? D.beetle(b, z, dt) : false), beetleMax: 6, ambient: 0.62, ambientColor: '#b4a4dc', map, spawn: ARRIVE, entries: { stair: ARRIVE },
    legend: {
      O: { tile: '#', opaque: false, onBump: (z) => { if (D.touch) D.touch(z); }, glyph: '●', color: ['#c8a860', '#a88a4c'], bg: ['#3a2e1a'], name: 'the spindle', desc: 'The spindle that both hands turn on. You can feel it ticking through your boots.' },
      c: floor({ glyph: '=', color: ['#8a7448', '#7c6840'], bg: ['#241e18'], name: 'the collar', desc: 'A brass plate round the foot of the spindle, worn by people going round it.' }),
      y: floor({ glyph: '*', color: ['#d0aa5c', '#c09c54'], bg: ['#5a4526'], name: 'a sun', desc: 'A brass sun, let into the floor.' }),
      Y: floor({ glyph: '·', color: ['#7a6438'], bg: ['#2c2320'], name: 'a sun', desc: 'A brass sun, let into the floor.' }),
      q: floor({ glyph: '.', color: ['#262138'], bg: ['#1e1a30'], name: 'the clock\'s face', desc: 'Waxed blue slate.' }),
      a: floor({ glyphs: '····.', color: ['#3a3554', '#35304d'], bg: ['#1b182b', '#1c192d'], name: 'the clock\'s face', desc: 'Waxed blue slate, scuffed by dancing shoes.' }),
      b: floor({ glyphs: '····.', color: ['#4a4468', '#454062'], bg: ['#282440', '#292541'], name: 'the clock\'s face', desc: 'Waxed blue slate, scuffed by dancing shoes.' }),
      l: floor({ glyph: '·', color: inlay, bg: ['#403626'], name: 'a brass line', desc: 'A brass line, running from the sun to one of the hours.' }),
      o: floor({ glyph: '○', color: inlay, bg: ['#352d2c'], name: 'the dancing ring', desc: 'A ring of brass studs, where the dancers stood when the music started.' }),
      k: floor({ glyph: '-', color: ['#9a8656', '#8c7a4e'], bg: ['#3a3128'], name: 'the edge of the track', desc: 'A brass rail, flush with the floor.' }),
      t: floor({ glyph: '·', color: ['#4a4462'], bg: ['#131020', '#141122'], name: 'the minute track', desc: 'The track the big hand goes round on, sixty stones to the hour.' }),
      s: floor({ glyph: '▪', color: ['#8a84a4', '#807a9a'], bg: ['#4a4466'], name: 'a minute', desc: 'A minute-stone, set in the track. The end of the big hand drops into the dip in the top.' }),
      S: floor({ glyph: '◆', color: ['#d0b878', '#c4ac70'], bg: ['#6a5634'], name: 'five minutes', desc: 'A minute-stone with a brass face. There\'s one to each hour.' }),
      e: floor({ glyphs: '..·.', color: ['#2e293a', '#2c2737', '#3a3548'], bg: ['#211d2a', '#1f1b28'], name: 'the hour ring', desc: 'Plain stone, where the hours stand.' }),
      j: floor({ glyph: '·', color: ['#3a3548', '#4a4458'], bg: ['#2a2634'], name: 'the walk behind the hours', desc: 'The people who didn\'t dance stood here to watch.' }),
      d: { tile: '_', glyph: '.', color: ['#17141e'], bg: ['#0e0c13'], solid: beyond, name: 'behind the pillars', desc: 'It\'s dark and warm behind the pillars.', onBump: () => W.logOnce('clock:beyond', 'There isn\'t room for you behind the pillars. It\'s dark, and whatever\'s in there is warm.', 'muted') },
      w: { tile: '#', opaque: false, glyphs: '/▒/▒', color: ['#4a3e62', '#423858'], bg: ['#201b2a', '#1d1826'], name: 'the ballroom wall', desc: 'White bricks, each with one unlit stroke of violet writing on it.' },
      N: { tile: '#', opaque: false, glyph: '█', color: ['#d8d0e4', '#cec6dc'], bg: ['#a8a0b8'], name: 'an hour', desc: 'A stone numeral, as tall as you are.' },
      n: { tile: '#', opaque: false, glyph: '▓', color: ['#7a7290', '#726a88'], bg: ['#544c68'], name: 'an hour', desc: 'A stone numeral, as tall as you are.' },
      P: { tile: '#', opaque: false, glyph: '░', color: ['#b8b0cc', '#aca4c2'], bg: ['#7c7494', '#78708f'], name: 'a pillar', desc: 'A thick pillar, so tall that you can\'t see the top.' },
      p: { tile: '#', opaque: false, glyph: '▒', color: ['#5a5270'], bg: ['#3a344c'], name: 'a pillar', desc: 'A thick pillar, so tall that you can\'t see the top.' },
      r: floor({ glyphs: '.,:.', color: ['#8a84a0', '#76708c'], bg: ['#1f1b28'], name: 'broken stone', desc: 'Broken stone from a pillar.' }),
      V: { tile: '_', glyphs: 'o*+o', color: ['#a8843c', '#6a5430', '#c8a050'], bg: ['#07060a', '#0c0a10'], name: 'a bitten hole', desc: 'A square hole with wheels turning in it, a long way in.', onStep: (z) => { if (D.fallIn) D.fallIn(z); } },
      R: { tile: '#', opaque: false, low: true, glyph: '=', color: ['#b8b0cc', '#a49cba'], bg: ['#5a5470'], name: 'a drum of a pillar', desc: 'A round piece of a pillar, lying on its side.' },
      u: { tile: '_', glyph: '▒', color: ['#8a82a0'], bg: ['#332d40'], name: 'the stair-head', desc: 'The top of the last stair.' },
      U: { tile: '_', glyph: '≡', color: ['#6a627e'], bg: ['#0a080e'], name: 'the last stair', desc: 'The last stair, going down to the landing.', onStep: () => leave() },
    },
    entities: [],
    onEnter(z) { W.fx.clear(z); z.saidSmall = z.saidBig = false; z.wind = 0; z.risen = z.open = false; for (const q of D.NUMERALS) q.gone = false; z.falling = null; z.fight = false; z.wyrm = null; z.palePush = 0; inside(z); D.setHand(z, D.from); if (D.setUp) D.setUp(z); if (D.fx) D.fx.all(z); console.log('[dragon] on the clock, hand at', z.hand.k); },
    onFrame(z, dt) { D.turn(z, dt); D.fall(z); if (D.frame) D.frame(z, dt); },
  });
  // nobody is left out there under it: D.inside(z) brings you in between the pillars if you are where it is, or where it's shut
  const inside = D.inside = (z) => { const p = z.player, q = p && pol(p.x, p.y); if (!q || q.r <= T.inner) return; const c = at(q.m, 72), f = RL.freeNear(z, Math.round(c.x), Math.round(c.y), 30) || ARRIVE; console.log('[dragon] you were behind the pillars: brought in to', f.x, f.y); p.x = f.x; p.y = f.y; G.state.pos = { x: f.x, y: f.y }; z.losKey = ''; };
  function leave() { const l = RL.castle && RL.castle.landing; if (l) W.goto(l.zone, l.x, l.y); else console.log('[dragon] the castle isn\'t built yet: nowhere to go down to'); }
  if (RL.place) RL.place({ key: 'dragon', name: 'the castle clock', zone: 'tw_clock', arrive: ARRIVE, inside: ['tw_clock'] });
})();
