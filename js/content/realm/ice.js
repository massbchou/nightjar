// The glacier, the ice palace and the snow queen (67): the place. Design: docs/wiki/67-ice-palace.md; how it plugs in: 71-realm-build.md.
//
// Zones: tw_ice (the glacier), tw_ice1 (the palace: five rooms one above the other), tw_ice2 (the last stair),
// tw_ice3 (the urchins' store), tw_ice4 (the outside wall).
//
// THE PALACE IS ONE MAP. Its five rooms lie one under the other on it, PITCH rows apart, so "the room below" is the same
// column and PITCH rows further down, and a fall is a move by that much. `at(s, x, y)` turns a place in room s (0: hers, at
// the top; 4: the hall) into a cell of the map; `local(x, y)` goes the other way. The four great pillars stand in the same
// place in every room: that is what tells you where you are after a fall.
(function () {
  const W = G.world, AS = W.CELL_ASPECT;
  const I = G.ice = {};
  // ---------------------------------------------------------------- measures
  const RW = 150, RH = 56, PW = 25, PH = 14;            // a room, and a plate: six by four to a floor
  const X0 = 48, Y0 = 23, PITCH = 84, ZW = 212, ZH = 438;   // PITCH leaves half a view of nothing between two rooms, so you never see both at once
  const PILLARS = [[50, 14], [100, 14], [50, 42], [100, 42]];
  const WING = { x: -46, y: 17, w: 44, h: 22 };          // west of the tower: the slides run out over it, and the room with no door lies under them
  const NAMES = ['her room', 'the slides', 'the lights', 'the pillars', 'the hall'];
  const at = (s, x, y) => ({ x: X0 + x, y: Y0 + s * PITCH + y });
  const roomAt = (y) => Math.max(0, Math.min(4, Math.floor((y - Y0 + 14) / PITCH)));
  const local = (x, y) => { const s = roomAt(y); return { s, x: x - X0, y: y - Y0 - s * PITCH }; };
  const inRoom = (x, y) => x >= 0 && y >= 0 && x < RW && y < RH;
  const inBox = (b, x, y) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
  Object.assign(I, { RW, RH, PW, PH, X0, Y0, PITCH, PILLARS, WING, NAMES, at, roomAt, local, inRoom, inBox });

  // ---------------------------------------------------------------- tiles
  // A map here has far more kinds of cell than there are letters, so each kind gets a character of its own from the private
  // range: `T(glyph, colour, more)` gives it. Same tile, same character.
  const FN = new WeakMap(); let fns = 0; const which = (f) => { if (!FN.has(f)) FN.set(f, 'fn' + (++fns)); return FN.get(f); };   // two doors made by one function are two doors
  function palette() {
    const legend = {}, known = new Map(), quick = new Map(); let n = 0xE000;
    // asked for every cell of every map: a cheap name for what was asked, and only a new one is looked at properly
    const T = (glyph, color, more) => {
      let q = glyph + '\n' + (typeof color === 'string' ? color : JSON.stringify(color)); for (const k in more) { const v = more[k]; q += '\n' + k + (typeof v === 'string' ? '"' + v : typeof v === 'function' ? which(v) : v && typeof v === 'object' ? JSON.stringify(v, (key, u) => (typeof u === 'function' ? which(u) : u)) : ':' + v); }
      const had = quick.get(q); if (had) return had; const c = make(glyph, color, more); quick.set(q, c); return c;
    };
    const make = (glyph, color, more) => {
      if (glyph === ' ' && more && more.bg) { glyph = '·'; color = more.bg; }   // the engine leaves a blank cell undrawn, background and all
      const o = Object.assign({ tile: '_', glyph, color, desc: 'Cold, solid ice, the same as everything else in here.' }, more), k = JSON.stringify(o, (key, v) => (typeof v === 'function' ? which(v) : v));
      if (!known.has(k)) { const c = String.fromCharCode(n++); known.set(k, c); legend[c] = o; }
      return known.get(k);
    };
    return { legend, T };
  }
  I.palette = palette;
  const SOLID = { solid: true }, WALL = { solid: true, opaque: true };
  const far = (dx, dy) => Math.hypot(dx, dy * AS), hash = W.fx.hash;   // far: how far apart two cells look, in columns
  I.far = far;

  // ---------------------------------------------------------------- the lights in the walls
  // Still for a beat, then on by their own width at one jump, through the whole house. In one the ice is strong. (In the
  // lights they have stopped, and there is one band that goes where it's sent: z.beam.)
  const BAND = { w: 34, every: 170, beat: [3, 3, 0, 4, 0] };   // one band to a room, slow: a floor has to be readable against it
  const POSTS = [{ x: 20, y: 9 }, { x: 129, y: 9 }, { x: 129, y: 45 }, { x: 20, y: 45 }];   // clockwise from the north-west
  I.BAND = BAND; I.POSTS = POSTS;
  // -1: not in a band. Otherwise how far inside its edge, in columns
  // a round lantern stands on a plate in the lights and on one in the pillars. Lit, its plate is as good as in the light
  const LAMPS = [[2, 112, 7], [3, 87, 34]];
  const lampLight = (z, s, x, y) => {
    if (s !== 2 && s !== 3) return -1; if (z._lampT !== z.t) { z._lampT = z.t; z._lamps = LAMPS.filter(([r, a, b]) => { const c = at(r, a, b), e = z._lampE && z._lampE[r] || ((z._lampE = z._lampE || {})[r] = z.entities.find((o) => o.kind === 'twround' && o.x === c.x && o.y === c.y)); return e && e.isLit && !(z.queen && z.queen.awake && z.queen.s === r && z.queen.past); }); }
    for (const [r, a, b] of z._lamps) if (r === s) { const u = x - Math.floor(a / PW) * PW, v = y - Math.floor(b / PH) * PH; if (u >= 0 && v >= 0 && u < PW && v < PH) return Math.min(u, PW - 1 - u, v * 1.86, (PH - 1 - v) * 1.86); } return -1;
  };
  function inBand(z, s, x, y) { const l = lampLight(z, s, x, y); return l >= 0 ? l : band(z, s, x, y); }
  function band(z, s, x, y) {
    const beat = BAND.beat[s];
    if (beat) { const off = (Math.floor(z.t / beat) + 1) * BAND.w, u = (((x - off) % BAND.every) + BAND.every) % BAND.every; return u < BAND.w ? Math.min(u, BAND.w - 1 - u) : -1; }
    if (s !== 2) return -1;
    const m = z.beam || (z.beam = { a: 2, b: 3 }), A = m.at || POSTS[m.a], B = m.to || POSTS[m.b];
    const vx = B.x - A.x, vy = (B.y - A.y) * AS, l = Math.hypot(vx, vy) || 1, px = x - A.x, py = (y - A.y) * AS, u = (px * vx + py * vy) / l, d = Math.abs(px * vy - py * vx) / l;
    if (u < -9 || u > l + 9) return -1;
    return d <= BAND.w / 2 ? Math.min(BAND.w / 2 - d, u + 9, l + 9 - u) : -1;
  }
  I.inBand = inBand;
  // Strike a post the light stands on, and the other end of it lets go and swings on to the next post, clockwise. Whoever is on
  // it goes with it. z.beam: { a, b } posts; while it swings { a: the one struck, b: where it's going, from, to, t }
  const SWING = 1.7;
  I.strike = (z, k) => {
    const m = z.beam || (z.beam = { a: 2, b: 3 }), P0 = POSTS[k], c = at(2, P0.x, P0.y); if (m.to) return false;
    if (z.postWait > z.t) { z.float(c.x, c.y - 3, 'mmmm', '#9ab0d8', 0.8); W.logOnce('ice:hum', 'The post is still ringing from last time, and the light won\'t move until it stops. Give it ' + Math.ceil(z.postWait - z.t) + ' seconds.', 'muted'); return false; }   // it has had her feet from under her (ice-boss.js)
    W.fx.wave(z, c.x, c.y, { r: 16, from: 4, t: 0.5, glyphs: '░', color: '#ffe2a8' });
    if (m.a !== k && m.b !== k) { z.float(c.x, c.y - 3, 'tink', '#9ab0d8', 0.8); W.logOnce('ice:tink', 'The post rings like a glass, but there\'s no light in this one to answer it.', 'muted'); return false; }
    const other = m.a === k ? m.b : m.a; let n = (other + 1) % 4; if (n === k) n = (n + 1) % 4;
    z.beam = { a: k, b: n, from: { x: POSTS[other].x, y: POSTS[other].y }, to: { x: POSTS[other].x, y: POSTS[other].y }, t: 0 };
    z.data.struck = true; z.float(c.x, c.y - 3, 'donnng', '#ffe2a8', 1); W.logOnce('ice:swing', 'The post rings, and the far end of the light lets go and swings round.', 'c-acc'); console.log('[ice] light swings from post', other, 'to', n, 'about', k); return true;
  };
  // until you've struck one, the light lies along the side of the room you come in by, so the first post you walk up to answers
  const greet = (z) => { const q = local(z.player.x, z.player.y), was = z.wasIn; z.wasIn = q.s; if (q.s !== 2 || was === 2 || z.data.struck || (z.beam && z.beam.to) || (I.fighting && I.fighting(z))) return; z.beam = q.x < 40 ? { a: 3, b: 0 } : { a: 2, b: 3 }; };
  // where a cell lies on the light: how far along it (0 to 1) and how far to the side. And back
  const onBeam = (z, x, y) => { const m = z.beam, A = POSTS[m.a], B = m.to || POSTS[m.b], vx = B.x - A.x, vy = (B.y - A.y) * AS, l = Math.hypot(vx, vy) || 1, px = x - A.x, py = (y - A.y) * AS; return { u: (px * vx + py * vy) / l / l, d: (px * vy - py * vx) / l }; };
  const offBeam = (z, q) => { const m = z.beam, A = POSTS[m.a], B = m.to || POSTS[m.b], vx = B.x - A.x, vy = (B.y - A.y) * AS, l = Math.hypot(vx, vy) || 1; return { x: Math.round(A.x + vx * q.u + vy / l * q.d), y: Math.round(A.y + (vy * q.u - vx / l * q.d) / AS) }; };
  I.riders = [];   // more who go with the light: (z) => [{ x, y, set(x, y) }], cells of the room (ice-boss.js)
  function beamFrame(z, dt) {
    const m = z.beam; if (!m || !m.to) return; const p = z.player, pq = local(p.x, p.y), you = { x: pq.x, y: pq.y, you: true, set(x, y) { const c = at(2, x, y); if (z.blocked(c.x, c.y)) { z.ride = null; return; } if (c.x !== p.x || c.y !== p.y) { const held = [...W.held]; W.teleport(c.x, c.y); for (const [k, v] of held) W.held.set(k, v); } } };
    const on = [...(pq.s === 2 && !z.falling && !(G.realm.carried && G.realm.carried(z)) ? [you] : []), ...I.riders.flatMap((f) => f(z))].filter((o) => inBand(z, 2, o.x, o.y) >= 0 && (!o.you || !z.tileAt(p.x, p.y).kerb)).map((o) => { const c = onBeam(z, o.x, o.y); if (o.you) { const r = z.ride; if (r && r.x === o.x && r.y === o.y) { c.u = r.u; c.d = r.d; } } return [o, c]; });
    m.t += dt; const k = Math.min(1, m.t / SWING), e = k * k * (3 - 2 * k), B = POSTS[m.b]; m.to = { x: m.from.x + (B.x - m.from.x) * e, y: m.from.y + (B.y - m.from.y) * e };
    for (const [o, c] of on) { const n = offBeam(z, c); if (o.you) z.ride = { x: n.x, y: n.y, u: c.u, d: c.d }; o.set(n.x, n.y); }
    if (k >= 1) { const c = at(2, B.x, B.y); z.beam = { a: m.a, b: m.b }; z.ride = null; z.float(c.x, c.y - 3, 'dinng', '#ffe2a8', 0.8); W.fx.wave(z, c.x, c.y, { r: 14, from: 4, t: 0.4, glyphs: '░', color: '#ffe2a8' }); }
  }
  G.registerEntityKind('icepost', { layer: 2, remember: true, verb: () => 'strike it', defaults: { solid: true, glyph: '↻', color: '#bcd0f0', sprite: [' .-. ', '( ↻ )', ' |▒| ', '/_▒_\\'], spriteAnchor: { x: 2, y: 2 }, footprint: true, spriteWhole: true, name: 'a post of clear ice', desc: 'A post of clear ice as thick as you are, with a light standing inside it. It would ring if you hit it.' },
    onBump(e, z) { if (!(e.cd > z.t)) { e.cd = z.t + 0.5; I.strike(z, e.k); } }, onTick(e, dt, z) { const m = z.beam, lit = !m || m.a === e.k || (m.b === e.k && !m.to); if (lit !== e.lit) { e.lit = lit; e.color = lit ? '#ffe9b8' : '#7f94c0'; e._rgb = W.rgb(e.color); } } });

  // ---------------------------------------------------------------- the five rooms, drawn
  const { legend, T } = palette();
  const K = G.mapkit.grid(ZW, ZH, ' ', 6701);
  legend[' '] = { tile: ' ', name: 'the night', desc: 'The night outside, on the other side of the wall.' };
  const put = (s, x, y, c) => { if (c) K.set(X0 + x, Y0 + s * PITCH + y, c); };
  const box = (s, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(s, x + i, y + j, typeof c === 'function' ? c(i, j) : c); };
  // a picture: one tile for every character of it that isn't a space; `look(ch)` says what it is
  const draw = (s, x, y, rows, look) => rows.forEach((r, j) => Array.from(r).forEach((ch, i) => { if (ch !== ' ') put(s, x + i, y + j, look(ch, i, j)); }));

  // floors. thin: it gives way under somebody who stands still. slip: it slides (engine). firm: it never gives way
  const FLOOR = [
    T('·', ['#3a3a6a', '#34345f'], { name: 'clear ice', thin: true, desc: 'Clear ice, about as thick as your hand. The room below is right under your feet.' }),
    T('·', ['#6a86a8', '#7490b0'], { name: 'smooth ice', thin: true, slip: true, slipTurn: false, desc: 'Ice so smooth that you can see yourself coming.' }),
    T('·', ['#1c2434'], { name: 'hardly any ice', thin: true, bare: true, desc: 'The ice here is only about as thick as a window.' }),
    T('·', ['#3c6660', '#38605a'], { name: 'clear ice', thin: true, desc: 'Clear green ice, with the hall underneath it.' }),
    T('·', ['#8fb8a8', '#86ae9e', '#98c0b0'], { name: 'the hall floor', firm: true, bg: ['#152a28', '#142826'], desc: 'The floor is green ice, so deep that you can\'t see the bottom of it.' }),
  ];
  const kerb = (c, bg) => T('░', c, { name: 'thick ice', firm: true, kerb: true, bg, desc: 'The ice is as thick as a wall here, at the foot of the pillar.' });
  const KERB = [kerb('#8a86c8', '#1c1a38'), kerb('#dfe8f4', '#4a5a72'), kerb('#5a7090', '#141c2c'), kerb('#5a9a8c', '#12302c'), kerb('#b8d8c8', '#1e3a34')];

  // where the queen's breath has been (ice-boss.js)
  I.SLICK = T('─', ['#dcecff', '#c4daf8'], { name: 'new ice', slip: true, slipTurn: false, firm: true, slick: true, bg: ['#6484b4', '#5c7cac'], desc: 'Smooth new ice, left behind by the queen\'s breath.' });

  // the outside of each room: a face four rows high along the north side, and thin walls on the others
  const WALLC = [null, '#8aa8cc', '#3a4a6a', '#4a8a80', '#5a9a80'], WALLD = 'A wall of clear ice. There\'s light going up inside it.';
  function shell(s, face) {
    const side = T('█', WALLC[s], Object.assign({ name: 'the palace wall', desc: WALLD }, WALL));
    for (let x = -1; x <= RW; x++) { put(s, x, RH, side); put(s, x, -5, side); for (let j = 0; j < 4; j++) put(s, x, j - 4, face(x, j)); }
    for (let y = -5; y <= RH; y++) { put(s, -1, y, side); put(s, RW, y, side); }
    box(s, 0, 0, RW, RH, FLOOR[s]);
  }
  const F = (g, c, bg, more) => T(g, c, Object.assign({ name: 'the palace wall', bg, desc: WALLD }, SOLID, more));

  // a pillar as thick as a cottage: thirteen by seven, round, and lit from inside
  const PIL = ['   .-===-.   ', '  /:::::::\\  ', ' /::::o::::\\ ', '|::::ooo::::|', ' \\::::o::::/ ', '  \\:::::::/  ', '   \'-===-\'   '];
  const PILC = [['#c8c8f0', '#7a78b8', '#ffffff'], ['#f0f6ff', '#9ab4d4', '#ffffff'], ['#6a84b0', '#2c3a58', '#ffe9b0'], ['#9ae0cc', '#3f8a7c', '#eafff6'], ['#c8f0dc', '#5a9a84', '#ffffff']];
  const pilTile = (s, ch) => { const [e, i, o] = PILC[s]; return T(ch === 'o' ? '░' : ch, ch === 'o' ? o : ch === ':' ? i : e, Object.assign({ name: 'a great pillar', bg: ch === 'o' ? '#5a7a8a' : ['#1a1a36', '#33486a', '#0e1526', '#14403a', '#1c4238'][s], pillar: true, desc: 'A great pillar that goes up through the ceiling. It stands in the same place on every floor.' }, SOLID)); };
  function pillar(s, cx, cy, rows) {
    for (let y = -5; y <= 5; y++) for (let x = -10; x <= 10; x++) if ((x / 10.4) ** 2 + (y / 5.3) ** 2 <= 1) put(s, cx + x, cy + y, KERB[s]);
    draw(s, cx - 6, cy - 3, rows || PIL, (ch) => pilTile(s, ch));
  }

  // a stair: broad steps, seen from above. Its second step takes you to the other end of it
  const goUp = (z, x, y) => I.climb(z, x, y, -1), goDown = (z, x, y) => I.climb(z, x, y, 1);
  const STEP = (s, j, up) => { const k = up ? 0.55 + 0.45 * (1 - j / 6) : 0.85 - j * 0.1, c = W.rgb(['#d8d8ff', '#f4faff', '#8aa0c8', '#b0f0dc', '#d8ffe8'][s]).map((v) => v * Math.max(0.25, k)); return T(j % 2 ? '─' : '═', W.hex(...c), { onStep: j === 1 ? (up ? goUp : goDown) : undefined, name: up ? 'the stair' : 'the stair down', firm: true, bg: W.hex(c[0] * 0.22, c[1] * 0.22, c[2] * 0.24), desc: up ? 'Broad steps of ice, going up.' : 'Broad steps of ice, going down.' }); };
  function stairNorth(s, up) { for (let j = 0; j < 6; j++) { const hw = 12 + Math.round(j * 0.7); for (let x = -hw; x <= hw; x++) put(s, 74 + x, j, Math.abs(x) >= hw - 1 ? KERB[s] : STEP(s, j, up)); } }

  // Every room has a window over the same spot of its north side, and the outside of the tower joins them
  const WIN = { x: 24 }; I.WIN = WIN;
  // while she's awake there is one way out of the palace, the front door: the others have iced over. True if this one has
  const iced = (z, x, y) => {
    if (!z || z.id !== 'tw_ice1' || !I.fighting || !I.fighting(z)) return false; const q = local(x, y), c = at(q.s, Math.max(2, Math.min(RW - 3, q.x)), Math.max(2, Math.min(RH - 7, q.y))); W.slideStop(z); W.teleport(c.x, c.y);
    W.logOnce('ice:iced', 'This way out has filled up with ice. The front door is the only one left.', 'c-warn'); return true;
  };
  // moved without your keys being let go of, and without what stops a knock (boots, a brass helmet)
  const nudge = (z, x, y) => { z.player.x = x; z.player.y = y; G.state.pos = { x, y }; };
  let shoved = false; { const knock = W.knock; W.knock = (...a) => { const was = shoved; shoved = true; try { return knock(...a); } finally { shoved = was; } }; }
  // the way you came in doesn't take you out again until you've let go of the key for half a second, or walked off from it
  G.on('zone', (id, z) => { if (/^tw_ice/.test(id)) z.cameAt = { x: z.player.x, y: z.player.y, t: z.t || 0 }; });
  const held = (z) => { const c = z.cameAt, p = z.player; if (!c || c.off) return false; if (far(p.x - c.x, p.y - c.y) > 9 || (z.t || 0) - c.t > 0.5) { c.off = true; return false; } c.t = z.t || 0; nudge(z, c.x, c.y); return true; };
  const door = (id, c) => (z, x, y) => { if (z.falling || held(z)) return; if (id !== 'tw_ice1' && iced(z, x, y)) return; const q = typeof c === 'function' ? c() : c; W.goto(id, q.x, q.y); };
  // landings that can be brought down, by name. A cracked urchin going off close by does it (ice-life.js). done(z) puts the stair in
  I.LANDINGS = [{ id: 'west', zone: 'tw_ice1', x: at(3, 2, 22).x, y: at(3, 2, 22).y, w: 18, h: 8 }];
  I.landingNear = (z, x, y, r) => I.LANDINGS.find((L) => L.zone === z.id && !(z.data.down || {})[L.id] && far(x - Math.max(L.x, Math.min(L.x + L.w - 1, x)), y - Math.max(L.y, Math.min(L.y + L.h - 1, y))) <= r);
  I.bringDown = (z, L, quiet) => {
    (z.data.down = z.data.down || {})[L.id] = true; L.done(z); z.invalidate(); if (quiet) return;
    const cx = L.x + (L.w >> 1), cy = L.y + (L.h >> 1); W.fx.shake(z, 9, 0.5); W.fx.wave(z, cx, cy, { r: 30, from: 6, t: 0.6, glyphs: '▓▒░', color: '#dff6ff' }); W.fx.bits(z, cx, cy, { n: 50, glyphs: '◆▪.', colors: ['#ffffff', '#a8e0e8'], speed: 40, life: 0.9, up: 8 });
    const p = z.player; if (p.x >= L.x - 1 && p.x <= L.x + L.w && p.y >= L.y - 1 && p.y <= L.y + L.h) { const c = { x: cx, y: L.y + L.h + 3 }; const f = G.realm.freeNear(z, c.x, c.y); if (f) W.teleport(f.x, f.y); W.hurtPlayer(Math.round(G.stats().maxHp * 0.12), 'a falling landing'); }
    W.log('The props shatter, and the landing comes down on one edge with a CRASH. You could walk up it now.', 'c-good'); console.log('[ice] landing down:', L.id);
  };
  // an opening in an outside wall
  function doorway(s, x, y, h, name, onStep) { for (let j = -1; j <= h; j++) put(s, x, y + j, j < 0 || j === h ? T('◊', '#ffffff', Object.assign({ name: 'a doorway', bg: '#2a4a5a', desc: 'The side of a doorway.' }, WALL)) : T('░', '#cfe8ff', { name, firm: true, onStep, bg: '#101c28', desc: 'An open doorway.' })); }

  // ---- 4: the hall. A door, an avenue, a flower of frost set in the floor, and the stair. Odd pieces of armour along the sides
  // she's come down to the hall: the stands along the walls go over, so there's nothing between you and her but floor
  const STANDS = [5, 14, 25, 36, 45].flatMap((y) => [[4, y], [141, y]]);
  I.clearHall = (z) => { for (const [x, y] of STANDS) { const a = at(4, x - 1, y - 1), floor = z.cells[a.y * z.w + a.x]; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) z.cells[(a.y + 1 + j) * z.w + a.x + 1 + i] = floor; W.fx.bits(z, a.x + 3, a.y + 2, { n: 12, glyphs: '[]o▪', colors: ['#c8ccd8', '#8a98a8'], speed: 26, life: 0.8, up: 3 }); } W.log('All round the hall the stands fall over, and the helmets and breastplates go rolling across the floor.', 'c-acc'); };
  function hall() {
    const s = 4;
    shell(s, (x, j) => { const u = ((x + 1) % 15 + 15) % 15; if (u < 2) return F('║', '#a8e0c8', '#1c4238'); return j === 0 ? F(u === 2 ? '╭' : u === 14 ? '╮' : '─', '#7ab8a0', '#10241f') : F(u === 2 || u === 14 ? '│' : j === 3 ? '▂' : ' :'[(x * 3 + j) % 2 ? 1 : 0], u === 2 || u === 14 ? '#7ab8a0' : '#2f5a50', '#0d1d1b'); });
    const cx = 74, cy = 28, pale = (g) => T(g, ['#e4fff2', '#d4f4e6'], { name: 'a flower of frost', firm: true, bg: '#24463e', desc: 'A flower of frost, made by setting pale ice into the green floor in the pattern of a snowflake.' });
    const flag = T('·', '#b8dccc', { name: 'paler ice', firm: true, bg: '#1d3a34', desc: 'Paler ice, scratched by hundreds of shoes.' }), edge = T('│', '#cfeee0', { name: 'paler ice', firm: true, bg: '#1d3a34', desc: 'The edge of the paler ice that leads in from the front door.' });
    box(s, 66, 6, 17, 50, (i) => (i === 0 || i === 16 ? edge : flag));
    // the rings round it, and the six arms with their branches
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) { const d = far(x - cx, y - cy); if (d < 35) put(s, x, y, FLOOR[4]); if ((d >= 33 && d < 35) || (d >= 8 && d < 9.6)) put(s, x, y, pale(d < 12 ? '◦' : '∙')); }
    const line = (x0, y0, a, l) => { for (let t = 0; t <= l; t += 0.4) put(s, Math.round(x0 + Math.cos(a) * t), Math.round(y0 + Math.sin(a) * t / AS), pale(W.fx.strokeOf(Math.cos(a), Math.sin(a) / AS))); };
    for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; line(cx, cy, a, 32); for (const [r, l] of [[13, 7], [20, 9], [27, 5]]) for (const q of [-1, 1]) line(cx + Math.cos(a) * r, cy + Math.sin(a) * r / AS, a + q * Math.PI / 3, l); }
    for (const [x, y] of PILLARS) pillar(s, x, y);
    stairNorth(s, true);
    // what the suits are put together from: a helmet or a breastplate on every stand, no two alike
    const HELM = [['.-^-.', '[ooo]', '\'---\''], [' /|\\ ', '(=|=)', ' \\_/ '], ['_/T\\_', '|:::|', ' \'-\' '], [' .n. ', '{- -}', ' vvv '], ['\\___/', '[_|_]', ' |_| ']];
    const PLATE = [['/\\_/\\', '|:|:|', ' \\_/ '], ['(###)', '|###|', '\'---\''], ['[\\|/]', '|/|\\|', ' === '], ['<~~~>', ' |=| ', ' \\_/ '], ['.___.', '|o o|', '\\_:_/']];
    [5, 14, 25, 36, 45].forEach((y, k) => { for (const [x, art, what] of [[4, HELM[k], 'a helmet'], [141, PLATE[k], 'a breastplate']]) { box(s, x - 1, y - 1, 7, 5, KERB[s]); box(s, x, y, 5, 3, T(' ', '#c8ccd8', Object.assign({ name: what, bg: '#20303a' }, SOLID))); draw(s, x, y, art, (ch) => T(ch, '#c8ccd8', Object.assign({ name: what, bg: '#20303a', desc: what === 'a helmet' ? 'A helmet on a stand by itself. None of the helmets in this hall match.' : 'A breastplate on a stand, made for a much wider person than you.' }, SOLID))); } });
    // (while she's up a shove doesn't put you out, and neither does backing into it: a second press of the key does)
    box(s, 67, RH, 15, 1, T('═', '#e8fff4', { name: 'the front door', firm: true, onStep: (z, x, y) => {
      if (z.falling) return; if (I.fighting && I.fighting(z) && (shoved || z.doorPress == null || z.doorPress === W._press)) { if (!shoved && z.doorPress == null) { z.doorPress = W._press; W.logOnce('ice:door', 'You\'ve got your back against the front door. Push again and you\'ll be outside.', 'c-warn'); } nudge(z, x, at(4, 0, RH - 2).y); return; }
      W.goto('tw_ice', I.glacier.court.x + 50, I.glacier.court.y + 4); }, bg: '#24463e', desc: 'The front door has no handle on this side.' }));
  }

  // ---- 3: the pillars. Log-ends stick out of them at four heights; up one at a time, down any number
  const H = new Uint8Array(RW * RH), hAt = (x, y) => (inRoom(x, y) ? H[y * RW + x] : 0), FACES = new Set();
  const heightAt = (x, y) => { const q = local(x, y); return q.s === 3 ? hAt(q.x, q.y) : 0; };
  I.heightAt = heightAt; I.FACES = FACES; I.LEDGES = [];
  // (a zone you are only just coming into has you at 0, 0 still: nothing is too high then, or a game saved on a ledge can't be loaded)
  // you can step up one height, and vault along; a creature stays on the floor. In the air (a fall) nothing is too high
  const tooHigh = (z, x, y, ent) => { const h = heightAt(x, y); if (ent) return h > 0 && !ent.climbs; return W.zone === z && !z.falling && h > heightAt(z.player.x, z.player.y) + 1; };
  // a ledge you can't get up on to says where the next lower one is, and that one says the same, down to the one you can
  const higher = (z, x, y, h) => { const p = z.player, q = local(x, y), L = I.LEDGES.filter((o) => !o.gone && o.up === h - 1).map((o) => [o.x + o.w / 2 - q.x, o.y + o.h / 2 - q.y]).sort((a, b) => far(...a) - far(...b))[0]; if (!L) return 'This ledge is too high to climb on to from down here.'; const ns = Math.abs(L[1]) * AS > 7 ? (L[1] < 0 ? 'north' : 'south') : '', ew = Math.abs(L[0]) > 9 ? (L[0] < 0 ? 'west' : 'east') : ''; return 'You can\'t climb this high from ' + (heightAt(p.x, p.y) ? 'this ledge' : 'the floor') + '. There\'s a ledge one step lower' + (ns || ew ? ' to the ' + ns + (ns && ew ? '-' : '') + ew : ' right beside it') + ' that you could climb up from.'; };
  // the queen breaks ledges off (ice-boss.js). They are back when you next come in
  const WHOLE = () => { if (I._H0) H.set(I._H0); I.LEDGES.forEach((L) => { L.gone = false; }); };
  I.breakLedge = (z, x, y) => { const q = local(x, y), L = q.s === 3 && I.LEDGES.find((o) => !o.gone && inBox(o, q.x, q.y)); if (!L) return null; L.gone = true; const cells = []; for (let j = 0; j < L.h + 4; j++) for (let i = 0; i < L.w; i++) { const X = L.x + i, Y = L.y + j; if (!inRoom(X, Y)) continue; const c = at(3, X, Y), t = z.tileAt(c.x, c.y); if (t.pillar || t.kerb || (j >= L.h && t.name !== 'the side of a ledge')) continue; if (j < L.h && H[Y * RW + X] !== L.up) continue; H[Y * RW + X] = 0; z.cells[c.y * z.w + c.x] = z.resolveTile(FLOOR[3]); cells.push(c); } z.invalidate(); return cells; };
  I.wholeLedges = WHOLE;
  const LANDC = { x: 122, y: 46, w: 28, h: 10 };         // the landing by the stair: the same place in the pillars (at the top height) and in the lights
  I.LANDC = LANDC;
  function pillars() {
    const s = 3, LEDGES = I.LEDGES;
    shell(s, (x, j) => { const l = 1 + (((x * 7 + (x >> 2) * 5) % 4) + 4) % 4; return j < l ? F(j === l - 1 ? 'v' : '│', x & 1 ? '#8ad0c0' : '#a8e8d8', '#173f3a') : F(' ', '#0c1f1e', '#0c1f1e'); });
    for (const [x, y] of PILLARS) pillar(s, x, y);
    // a ledge on each of the eight sides of a pillar
    const SIDE = { N: [-5, -7, 11, 4], NE: [6, -7, 9, 4], E: [7, -3, 8, 4], SE: [6, 1, 9, 4], S: [-5, 4, 11, 4], SW: [-14, 1, 9, 4], W: [-14, -3, 8, 4], NW: [-14, -7, 9, 4] };
    const lay = (x, y, w, h, up, beam) => { LEDGES.push({ x, y, w, h, up, beam }); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inRoom(i, j)) H[j * RW + i] = up; };
    const round = (k, o) => { const [cx, cy] = PILLARS[k]; for (const q in o) { const [x, y, w, h] = SIDE[q]; lay(cx + x, cy + y, w, h, o[q]); } };
    round(0, { E: 1, SE: 2, S: 3, NE: 2, N: 3, NW: 4 });   // one arm to a dead end with a view, the other to the long beam
    round(2, { W: 1, NW: 2, N: 3, NE: 4, E: 4 });
    round(3, { W: 4, SW: 4, S: 4, SE: 4 });
    round(1, { W: 1, NW: 2, SE: 1, S: 2 });                // this chain breaks off at two
    lay(47, 22, 7, 13, 3, true);                           // the beam from the first pillar to the third
    lay(65, 39, 7, 4, 4, true); lay(79, 39, 7, 4, 4, true);   // the broken one from the third to the fourth: a vault across the gap
    lay(115, 43, 7, 4, 4, true); lay(LANDC.x, LANDC.y, LANDC.w, LANDC.h, 4);   // the landing, at the top, and the stair
    lay(124, 11, 20, 4, 4, true);                          // a beam nobody can climb to: you have to come down on it
    const TOP = ['', '#4f8f86', '#74b8aa', '#a4e0d0', '#e2fff6'], TBG = ['', '#143531', '#1d4a44', '#2a635a', '#3f8074'];
    const top = (h, g) => T(g, TOP[h], { name: h === 4 ? 'the highest ledge' : 'a ledge', firm: true, bg: TBG[h], h, solid: tooHigh, desc: 'A ledge made of the ends of great logs of ice. This one is ' + ['', 'as high as your knee', 'as high as you are', 'twice as high as you are', 'three times as high as you are'][h] + '.', onBump: (z, x, y) => { if (!(I.fighting && I.fighting(z))) W.logOnce('ice:high' + h, higher(z, x, y, h), 'muted'); } });
    const face = (h, j, last) => T(last ? '╨' : j === 0 ? '╥' : '║', W.hex(...W.rgb(TOP[h]).map((v) => v * (0.62 - j * 0.09))), Object.assign({ name: 'the side of a ledge', bg: W.hex(...W.rgb(TBG[h]).map((v) => v * 0.55)), desc: 'The side of the ledge is hung with icicles.' }, SOLID));
    for (const L of LEDGES) for (let j = 0; j < L.h; j++) for (let i = 0; i < L.w; i++) { const x = L.x + i, y = L.y + j, q = (x + (y & 1) * 2) % 4; if (inRoom(x, y)) put(s, x, y, top(L.up, j === 0 ? '▔' : L.beam && L.w > L.h ? '═' : q === 0 ? '(' : q === 2 ? ')' : ' ')); }
    stairNorth(s, false);
    for (let j = 0; j < 6; j++) for (let x = 132; x < 146; x++) put(s, x, 48 + j, T(j % 2 ? '─' : '═', W.hex(...[216, 255, 240].map((v) => v * (0.5 + j * 0.1))), { onStep: j === 1 ? goUp : undefined, name: 'the stair', firm: true, h: 4, solid: tooHigh, bg: '#4a9082', desc: 'Broad steps of ice, going up.' }));
    // the front of a ledge hangs down over the floor in front of it: a row for each height it stands above that
    for (let y = 0; y < RH - 1; y++) for (let x = 0; x < RW; x++) { const h = hAt(x, y), n = h - hAt(x, y + 1); if (h && n > 0) for (let j = 0; j < n && y + 1 + j < RH; j++) { if (hAt(x, y + 1 + j) >= h) break; put(s, x, y + 1 + j, face(h, j, j === n - 1)); FACES.add((y + 1 + j) * RW + x); } }
    propped(s, 2, 22);
    doorway(s, RW, 26, 5, 'the way to a side tower', door('tw_ice3', { x: 13, y: 33 }));
  }
  // a landing off the room above that has come half down, still on its props
  function propped(s, x, y) {
    const c = W.rgb(PILC[s][0]), slab = (k) => T('▤', W.hex(...c.map((v) => v * k)), Object.assign({ name: 'a landing', bg: W.hex(...c.map((v) => v * 0.25)), desc: 'This landing has come away from its stair on the floor above, and it\'s standing on props.' }, SOLID)), prop = T('║', W.hex(...c), Object.assign({ name: 'a prop', desc: 'A prop about as thick as your leg.' }, SOLID));
    const ramp = Array.from({ length: 8 }, (_, j) => T(j % 2 ? '─' : '═', W.hex(...c.map((v) => v * (1 - j * 0.07))), { onStep: j === 1 ? goUp : undefined, name: 'a fallen landing', firm: true, bg: W.hex(...c.map((v) => v * (0.42 - j * 0.03))), desc: 'The landing has come down on one edge, and now it goes up to the floor above.' }));
    I.LANDINGS[0].done = (z) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 18; i++) z.cells[(y + s * PITCH + Y0 + j) * z.w + X0 + x + i] = z.resolveTile(ramp[j]); };
    box(s, x, y, 18, 5, (i, j) => slab(0.95 - j * 0.1)); for (const i of [1, 5, 9, 12, 16]) for (let j = 5; j < 8; j++) put(s, x + i, y + j, prop);
  }

  // ---- 2: the lights. Hardly any floor, four posts, one strip of light to stand on
  function lights() {
    const s = 2;
    shell(s, (x, j) => { const u = ((x + 1) % 25 + 25) % 25; return u === 12 || u === 13 ? F('┃', j < 3 ? '#8a9cc8' : '#5a6a90', '#1a2440') : F(' ', '#080c16', '#080c16'); });
    for (const [x, y] of PILLARS) pillar(s, x, y);
    stairNorth(s, true);
    const land = T('·', '#8aa0c8', { name: 'the landing', firm: true, bg: '#1a2438', desc: 'This landing feels solid.' });
    box(s, LANDC.x, LANDC.y, LANDC.w, LANDC.h, (i, j) => (i === 0 || j === 0 ? KERB[s] : i > 9 && i < 24 && j > 1 && j < 8 ? STEP(s, 7 - j, false) : land));
    for (const p of POSTS) for (let y = -2; y <= 2; y++) for (let x = -5; x <= 5; x++) if ((x / 5.4) ** 2 + (y / 2.5) ** 2 <= 1) put(s, p.x + x, p.y + y, KERB[s]);
    box(s, 138, 24, 12, 8, KERB[s]); doorway(s, RW, 25, 6, 'the way to a side tower', door('tw_ice3', { x: 46, y: 11 }));
    box(s, 0, 25, 7, 7, KERB[s]); doorway(s, -1, 26, 5, 'a bolted door');
    // the room with no door, out to the west: a round worn into the floor by somebody walking it, and what they walk round
    const w = WING, rock = T('█', '#5a6a90', Object.assign({ name: 'the wall', desc: 'There\'s no door in this wall.' }, WALL));
    box(s, w.x - 1, w.y - 1, w.w + 1, w.h + 2, rock);
    const fl = T('·', ['#7a8ab0', '#7282a8'], { name: 'thick ice', firm: true, bg: '#1b2540', desc: 'Good thick ice.' }), track = T('∙', '#dfe8ff', { name: 'a worn track', firm: true, bg: '#33426a', desc: 'A track worn into the ice by a pair of iron feet, going round and round.' }), rug = T('▒', ['#8a5a9a', '#7a4e8c'], { name: 'a rug', firm: true, bg: '#33204a', desc: 'A purple rug, frozen flat.' });
    box(s, w.x, w.y, w.w, w.h, (i, j) => { const e = Math.min(i, w.w - 1 - i), f = Math.min(j, w.h - 1 - j); if (e >= 14 && f >= 7) return rug; return e >= 5 && f >= 3 && (e < 9 || f < 5) ? track : fl; });
    box(s, -2, 25, 1, 7, rock); box(s, -2, 26, 1, 5, T('░', '#8a9cc8', { name: 'a doorway', firm: true, bg: '#101828', desc: 'A doorway with its bolt on this side.' }));
  }

  // ---- 1: the slides. Swept ice, and a few places to stop. Found and proved by tools/realm/ice-model.js: from the stair to
  // the last landing in no fewer than `best` pushes, and no stop on the way that you can't get on from
  const SLIDE = {
    snow: [{ x: 24, y: 4, w: 9, h: 3 }, { x: 117, y: 4, w: 9, h: 3 }, { x: 24, y: 49, w: 9, h: 3 }, { x: 117, y: 49, w: 9, h: 3 }, { x: 21, y: 20, w: 9, h: 3 }, { x: 120, y: 20, w: 9, h: 3 }, { x: 21, y: 33, w: 9, h: 3 }, { x: 120, y: 33, w: 9, h: 3 }],
    ridge: [{ x: 138, y: 22, w: 12, h: 2 }, { x: 138, y: 33, w: 12, h: 2 }, { x: 136, y: 22, w: 2, h: 7 }]   // round the last landing: it is open on one side only
      .concat([{ x: 68, y: 7, w: 14, h: 2 }, { x: 68, y: 47, w: 14, h: 2 }, { x: 16, y: 13, w: 14, h: 2 }, { x: 120, y: 13, w: 14, h: 2 }, { x: 16, y: 41, w: 14, h: 2 }, { x: 120, y: 41, w: 14, h: 2 }, { x: 45, y: 1, w: 3, h: 6 }, { x: 102, y: 1, w: 3, h: 6 }, { x: 45, y: 49, w: 3, h: 6 }, { x: 102, y: 49, w: 3, h: 6 }, { x: 65, y: 16, w: 3, h: 6 }, { x: 82, y: 16, w: 3, h: 6 }, { x: 65, y: 34, w: 3, h: 6 }, { x: 82, y: 34, w: 3, h: 6 }]),
  };
  const LAST = { x: 139, y: 24, w: 11, h: 9 };           // the landing before the last stair
  I.SLIDE = SLIDE; I.LAST = LAST;
  function slides() {
    const s = 1;
    shell(s, (x, j) => { const l = [3, 1, 2, 0, 2, 1][(((x >> 1) % 6) + 6) % 6]; return j >= l ? F(x & 1 ? '│' : '┃', x & 1 ? '#7a9ac4' : '#e0eeff', '#2a3c5a') : F(' ', '#101a2c', '#101a2c'); });   // organ pipes
    for (const [x, y] of PILLARS) pillar(s, x, y);
    // out over the west tower
    const w = WING, wall = T('█', WALLC[1], Object.assign({ name: 'the palace wall', desc: 'A wall of clear ice.' }, WALL));
    box(s, w.x - 1, w.y - 1, w.w + 3, w.h + 2, wall); box(s, w.x, w.y, w.w + 2, w.h, FLOOR[1]);
    const snow = (g) => T(g, ['#ffffff', '#eef4ff'], { name: 'blown snow', firm: true, snow: true, bg: '#8a9cb8', desc: 'A patch of blown snow that you can stop on.' });
    const ridge = (g) => T(g, '#f4faff', Object.assign({ name: 'a ridge of ice', bg: '#5a789c', desc: 'A sharp ridge of ice, as high as your knee.' }, SOLID));
    for (const q of SLIDE.snow) box(s, q.x, q.y, q.w, q.h, (i, j) => snow('*░∙'[(i * 5 + j * 3 + q.x) % 3]));
    for (const q of SLIDE.ridge) box(s, q.x, q.y, q.w, q.h, (i, j) => ridge(q.w > q.h ? (j === 0 ? '/\\'[i & 1] : '▒') : i % 3 === 1 ? '▲' : '/\\'[i % 3 ? 1 : 0]));
    stairNorth(s, false);
    box(s, LAST.x, LAST.y, LAST.w, LAST.h, (i, j) => (i === 0 ? KERB[s] : STEP(s, Math.min(5, Math.abs(j - 4) + 2), true)));
    doorway(s, RW, LAST.y + 1, LAST.h - 2, 'the last stair', door('tw_ice2', () => I.lastStair.spot(0.012)));
  }

  // ---- 0: hers. Bare plates under the sky, a low wall of spires, one chair at a window
  const CASTLE = [
    '                     |>                 ',
    '           |>        /\\       |>        ',
    '           /\\   _   |..|  _   /\\        ',
    '     |>   |..|_| |__|..|_| |_|..|   |>  ',
    '     /\\  _|..|.   . |..|  .  |..|_  /\\  ',
    '    |..||. .  . .  .  . .  .  . . ||..| ',
    '    |..||  . .  .. .  __  . .. . .||..| ',
    '  __|..||_.__.__.__._|##|__._.__._||..|_',
  ];
  function hers() {
    const s = 0, sky = (g, c, name, desc, bg) => T(g, c, Object.assign({ name, desc, bg }, SOLID));
    const dark = [sky('·', ['#3a3560', '#4a4478'], 'the sky', 'The sky has no moon in it.', ['#07060f', '#080711']), sky(' ', '#07060f', 'the sky', 'The sky has no moon in it.', '#07060f')], star = sky('.', ['#c8c4ff', '#ffffff', '#a8a0e0'], 'a star', 'A star that hardly twinkles.', '#08070f'), haze = sky('░', ['#1d1638', '#1a1433'], 'the sky', 'Violet haze.', ['#0c0918', '#0b0816']);
    for (let y = 0; y < Y0 + RH + 18; y++) for (let x = 0; x < ZW; x++) { const r = hash(x, y, 5); K.set(x, y, r < 0.012 ? star : W.fx.soft(x * 0.035, y * 0.13 + 7) > 0.62 ? haze : dark[r < 0.2 ? 0 : 1]); }
    // the castle, straight out of the window, with its lights on
    draw(s, 54, -20, CASTLE, (ch) => T(ch, ch === '.' ? '#ffd890' : ch === '>' ? '#d06a7a' : '#8a80c0', Object.assign({ name: 'the castle', bg: ch === '.' ? '#5a3a20' : '#151028', desc: 'The castle has a light on in every window.' }, SOLID)));
    const post = (g, c, bg) => T(g, c, Object.assign({ name: 'the wall', bg, desc: 'The wall comes up to your chin and has spikes along the top, and above that it\'s all sky.' }, SOLID));
    for (let x = -1; x <= RW; x++) { put(s, x, -1, post('▄', '#8a86d0', '#1a1838')); put(s, x, RH, post('▀', '#8a86d0', '#1a1838')); }
    for (let y = -1; y <= RH; y++) { put(s, -1, y, post('█', '#7a76c0', '#1a1838')); put(s, RW, y, post('█', '#7a76c0', '#1a1838')); }
    box(s, 0, 0, RW, RH, FLOOR[0]);
    for (let i = 0; i <= 12; i++) { const x = Math.round(-1 + i * (RW + 1) / 12), h = i % 3 === 0 ? 5 : 3; if (Math.abs(x - 74) > 14) for (let j = 0; j < h; j++) put(s, x, -1 - j, post(j === h - 1 ? '▲' : '┃', j === h - 1 ? '#ffffff' : '#a8a4e8', '#1a1838')); }
    // the pillars end here: broken crowns, with nothing on them
    const TOPS = ['   ,/^\\_,    ', '  /\\::/\\:\\   ', ' /::\\/::\\/\\  ', '|::::ooo::::|', ' \\::::o::::/ ', '  \\:::::::/  ', '   \'-===-\'   '];
    for (const [x, y] of PILLARS) pillar(s, x, y, TOPS);
    // the window: an arch with nothing in it, and a step up to it
    draw(s, 62, -5, ['   ,-=^^^^=-====-=^^^^=-, ', '  //                    \\\\', ' //                      \\\\', ' ||                      ||', ' ||======================||'], (ch) => post(ch, '#f4f2ff', '#3a3670'));
    const dais = T('▒', ['#5a56a8', '#524e9c'], { name: 'a dais', firm: true, bg: '#262250', desc: 'A step up to the window.' });
    box(s, 62, 0, 26, 5, (i, j) => (j === 4 || i === 0 || i === 25 ? KERB[0] : dais));
    box(s, 62, 51, 26, 5, (i, j) => (j === 0 || i === 0 || i === 25 ? KERB[0] : STEP(0, j, false)));   // where the last stair comes up
  }

  // ---------------------------------------------------------------- the floor's rule
  const NUM = { still: 2.8, bare: 0.45, hole: 16, beetle: 1.1, fight: 1.6, fightBare: 0.9, fall: 0.95, chip: 0.05 };   // seconds: standing still on thin ice; on hardly any; how long both are while she is awake; how long a hole stays open outside the fight; a fall. chip: of your whole health
  I.NUM = NUM;
  I.holds = (z, x, y) => { const t = z.tileAt(x, y); if (!t.thin) return !t.hole; if (I.herFloor && I.herFloor(z, x, y)) return true; const q = local(x, y); return inBand(z, q.s, q.x, q.y) >= 0; };
  // the plate of ice (six by four to a floor) a cell lies in, as cells that can go. all: whatever they are made of, but for the pillars
  I.plate = (z, s, x, y, all) => { const px = Math.max(0, Math.min(5, Math.floor(x / PW))), py = Math.max(0, Math.min(3, Math.floor(y / PH))), c = new Set(); for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) { const X = px * PW + i, Y = py * PH + j, e = Math.min(i, PW - 1 - i, 2 * j, 2 * (PH - 1 - j)); if (!inRoom(X, Y) || (e < 2 && hash(X >> 1, Y, 9) < 0.45)) continue; const q = at(s, X, Y), t = z.tileAt(q.x, q.y); if (t.thin || (all && !t.solid && !t.pillar && !t.hole)) c.add(q.y * z.w + q.x); } return { key: s + ':' + px + ',' + py, cells: c, cx: px * PW + 12, cy: py * PH + 7 }; };
  const HOLE = T(' ', '#05070c', { name: 'a hole', hole: true, desc: 'A hole in the ice, with the room below showing through it.', onStep: (z, x, y) => { const h = (z.holes || []).find((o) => o.cells.has(y * z.w + x)); if (h && !z.falling) fall(z, h.cells); } });
  // the ragged round that goes when it is only you standing on it
  const patch = (z, x, y) => { const c = new Set(); for (let j = -4; j <= 4; j++) for (let i = -8; i <= 8; i++) { const d = Math.hypot(i / 7.2, j / 3.6), a = Math.floor((Math.atan2(j, i) + Math.PI) * 2.2); if (d <= 0.72 + 0.32 * hash(a, x + y, 2) && z.tileAt(x + i, y + j).thin) c.add((y + j) * z.w + x + i); } return c; };
  // cells give way. for: seconds until they freeze over again (null: they don't)
  function drop(z, cells, secs, all) {
    for (const i of cells) if (!z.cells[i].thin && !all) cells.delete(i); if (!cells.size) return;
    const was = new Map(); for (const i of cells) { was.set(i, z.cells[i]); z.cells[i] = z.resolveTile(HOLE); }
    z.holes = z.holes || []; z.holes.push({ cells, was, left: secs == null ? Infinity : secs }); I.fx.breaks(z, cells); z.invalidate();
    if (cells.has(z.player.y * z.w + z.player.x)) fall(z, cells);
  }
  // it's going to go, in `secs`: you see it crack first (ice-fx.js, z.going), and then it does
  I.crack = (z, cells, secs, hole) => { (z.going = z.going || []).push({ cells, left: secs, of: secs, hole }); const [i] = cells; z.float(i % z.w, Math.floor(i / z.w), 'krrrk', '#ffffff', 0.7); };
  const heal = (z, h) => { for (const [i, t] of h.was) z.cells[i] = t; z.holes = z.holes.filter((o) => o !== h); z.invalidate(); };
  // you are moved to the room below at once, and are in the air there for NUM.fall: you can steer, and nothing is too high to come down on
  function fall(z, cells, more) {
    const p = z.player, q = local(p.x, p.y); if (q.s >= 4 || z.falling) return; let sx = 0, sy = 0; for (const i of cells) { sx += i % z.w; sy += Math.floor(i / z.w); }
    const f = z.falling = Object.assign({ t: 0, dur: NUM.fall, cells, cx: Math.round(sx / cells.size), cy: Math.round(sy / cells.size), from: q.s }, more), held = [...W.held];
    if (z.sliding) W.slideStop(z); W.teleport(p.x, p.y + PITCH); for (const [k, v] of held) W.held.set(k, v); z.thin = null; I.fx.fall(z, f); console.log('[ice] fall from', NAMES[q.s], 'at', q.x + ',' + q.y);
  }
  function land(z) {
    const f = z.falling, p = z.player; z.falling = null; if (I.onLand && I.onLand(z, f)) return; { const c = G.realm.freeNear(z, p.x, p.y); if (c && (c.x !== p.x || c.y !== p.y)) W.teleport(c.x, c.y); }   // (freeNear asks for forty cells joined to it, so no corner shuts you in)
    const q = local(p.x, p.y), under = z.tileAt(p.x, p.y), soft = under.snow; I.fx.landed(z, f); if (!soft) W.hurtPlayer(Math.max(1, Math.round(G.stats().maxHp * NUM.chip)), 'the fall'); W.log('You land in ' + NAMES[q.s] + '.' + (I.fighting && I.fighting(z) ? '' : ' The hole is still open right over your head, and it\'s no higher than your pole would take you.'), 'c-acc'); console.log('[ice] landed in', NAMES[q.s], 'at', q.x + ',' + q.y);
  }
  // up again: while the hole you came through is open, the pole takes you back up through it from anywhere under it
  I.back = (z) => { if (z.id !== 'tw_ice1' || z.falling || z.sliding || (I.fighting && I.fighting(z))) return false; const p = z.player, h = (z.holes || []).find((o) => o.cells.has((p.y - PITCH) * z.w + p.x)); if (!h) return false;
    let c = null; for (let R = 1; R < 40 && !c; R++) for (let j = -R; j <= R && !c; j++) for (let i = -R; i <= R && !c; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== R) continue; const x = p.x + i, y = p.y - PITCH + j; if ([-2, -1, 0, 1, 2].every((k) => z.inside(x + k, y) && !z.tileAt(x + k, y).hole && !z.tileSolid(x + k, y)) && roomAt(y) === roomAt(p.y) - 1) c = G.realm.freeNear(z, x, y); } if (!c || z.tileAt(c.x, c.y).hole) return false; W.teleport(c.x, c.y); z.thin = null; W.fx.wave(z, c.x, c.y, { r: 12, from: 2, t: 0.3, glyphs: '░·', color: '#eaf4ff' }); W.logOnce('ice:back', 'You plant the pole, go back up through the hole, and roll away from the edge.', 'c-acc'); console.log('[ice] back up through the hole to', NAMES[roomAt(c.y)]); return true; };
  { const vault = W.useVerb; W.useVerb = function (key) { const z = W.zone, v = z && z.id === 'tw_ice1' && W.verbSlots()[key]; if (v && v.id === 'vault' && !z.dying && I.back(z)) return true; return vault.apply(W, arguments); }; }
  Object.assign(I, { drop, fall, patch, HOLE });
  // a slide goes faster and faster, up to about twice a slide's own speed: the far side of the glacier is seven seconds, not fifteen
  const FAST = { from: 14, over: 40, top: 1.1 }; const rush = (z) => { const t = z.tileAt(z.player.x, z.player.y); if (!t.slip) return; const c = z.sliding ? z.sliding.cells : 0, base = W.STEP_TIME / W.S(1) / Math.max(0.2, G.stats().speed || 1) * W.SLIP; t.slipEvery = base / (1 + Math.max(0, Math.min(1, (c - FAST.from) / FAST.over)) * FAST.top); };
  function floorFrame(z, dt) {
    rush(z); greet(z);
    I.prizeFrame(z, dt); beamFrame(z, dt); beetleFrame(z, dt); sitters(z, dt); if (I.lifeFrame) I.lifeFrame(z, dt); if (I.fightFrame) I.fightFrame(z, dt); if (W.zone !== z || z.dying) return;
    for (const h of (z.holes || []).slice()) if ((h.left -= dt) <= 0) heal(z, h);
    for (const g of (z.going || []).slice()) if ((g.left -= dt) <= 0) { z.going = z.going.filter((o) => o !== g); drop(z, g.cells, g.hole); }
    if (z.falling) { if ((z.falling.t += dt) >= z.falling.dur) land(z); return; }
    const p = z.player, t = z.tileAt(p.x, p.y), air = G.realm.carried && G.realm.carried(z);
    if (t.hole && !air) { const h = (z.holes || []).find((o) => o.cells.has(p.y * z.w + p.x)); if (h) { fall(z, h.cells); return; } }   // set down over one, or carried on to it: nothing holds you there
    if (t.thin && !(z.bandT > 1e3) && inBand(z, roomAt(p.y), p.x - X0, local(p.x, p.y).y) >= 0) { z.bandT = (z.bandT || 0) + dt; if (z.bandT > 0.4) { z.bandT = 1e4; W.logOnce('ice:band', 'The ice is as hard as a road wherever the light is shining on it.', 'c-acc'); } }
    if (I.holds(z, p.x, p.y) || z.sliding || air) { z.thin = null; return; }
    const F = I.fighting && I.fighting(z), lim = F ? (t.bare ? NUM.fightBare : NUM.fight) : Math.min(t.bare ? NUM.bare : NUM.still, beetleNear(z, p.x, p.y) ? NUM.beetle : 99), q = z.thin && ((t.bare && !F) || (z.thin.x === p.x && z.thin.y === p.y)) ? z.thin : (z.thin = { t: 0 }); q.x = p.x; q.y = p.y; q.t += dt; const k0 = q.k || 0; q.k = q.t / lim; if (k0 < 0.45 && q.k >= 0.45) { z.float(p.x, p.y - 2, 'krik', '#ffffff', 0.6); W.logOnce('ice:thin', 'The ice cracks under your feet, because you\'re standing still where there\'s no light.', 'c-warn'); } if (q.k >= 1) drop(z, patch(z, p.x, p.y), NUM.hole);
  }

  // ---- beetles in the floor. Each has melted itself a hollow between two storeys: its light shows through the ice, and that's
  // where the ice is thinnest. Stand over one and you go through together, and you have it. In the fight a slab with one in it
  // goes at her first blow. Eight a visit; one that has been taken is back after an evening (z.data.btl: when each was taken)
  const HOLLOWS = [[0, 30, 14], [0, 118, 40], [1, 62, 29], [1, 115, 43], [2, 36, 18], [2, 104, 32], [3, 60, 23], [3, 113, 37]], EVENING = 1200;
  const hollow = (k) => { const [r, x, y] = HOLLOWS[k]; return at(r, x, y); }, home = (z, k) => !((z.data.btl || {})[k] && G.state.playTime - z.data.btl[k] < EVENING) && z.tileAt(hollow(k).x, hollow(k).y).thin;
  const beetleNear = (z, x, y) => HOLLOWS.findIndex((_, k) => { const c = hollow(k); return far(c.x - x, c.y - y) <= 4 && home(z, k); }) + 1;
  I.HOLLOWS = HOLLOWS; I.beetleIn = (z, P) => HOLLOWS.some((_, k) => { const c = hollow(k); return P.cells.has(c.y * z.w + c.x) && home(z, k); });
  function beetleFrame(z) { for (const h of z.holes || []) if (!h.looked) { h.looked = true; HOLLOWS.forEach((_, k) => { const c = hollow(k); if (!h.cells.has(c.y * z.w + c.x) || ((z.data.btl || {})[k] && G.state.playTime - z.data.btl[k] < EVENING)) return; const p = z.player; if (!z.falling || far(c.x - p.x, c.y + PITCH - p.y) > 16) return; (z.data.btl = z.data.btl || {})[k] = G.state.playTime; G.give('gloambeetle', 1); z.float(p.x, p.y - 2, 'a beetle', '#ffd27a', 0.9); W.logOnce('ice:beetle', 'The beetle from the floor falls down the hole with you, and you catch it in your jar on the way.', 'c-good'); console.log('[ice] beetle', k); }); } }
  // one of yours, let go, sits down on thin ice and warms it: a second, a crack, and the slab goes, whoever is on it
  const SIT = 1.1; function sitters(z, dt) { for (const b of z.entities) { if (b.kind !== 'twbeetleout' || b.dead) continue; const q = local(b.x, b.y), t = z.tileAt(b.x, b.y); if (!b.sat || !t.thin || inBand(z, q.s, q.x, q.y) >= 0) { b.iceT = 0; continue; } if ((b.iceT = (b.iceT || 0) + dt) < SIT || b.iceDone) continue; b.iceDone = true; I.crack(z, patch(z, b.x, b.y), 0.9, NUM.hole); W.logOnce('ice:sit', 'Your beetle sits down for a rest, and the ice under it warms up and starts to crack.', 'c-warn'); }
    for (const h of z.holes || []) if (!h.bt) { h.bt = true; for (const b of z.entities) if (b.kind === 'twbeetleout' && !b.dead && h.cells.has(b.y * z.w + b.x)) { b.y += PITCH; b.iceT = 0; b.iceDone = false; const c = z.tileSolid(b.x, b.y) ? G.realm.freeNear(z, b.x, b.y) : null; if (c) { b.x = c.x; b.y = c.y; } b.fx = b.fy = null; } } }
  I.hollowsFx = (z) => W.fx.add(z, { life: 1e9, clearOf: true, draw(pen, t) { for (const [r, x, y] of LAMPS) { const c = at(r, x, y), e = z.entities.find((o) => o.kind === 'twround' && Math.abs(o.x - c.x) < 2 && Math.abs(o.y - c.y) < 2); if (!e) continue; const lit = e.isLit, m = lit ? [255, 206, 120] : [226, 232, 240]; pen.put(e.x, e.y - 1, '│', m); pen.put(e.x - 1, e.y - 2, '[', m); pen.put(e.x, e.y - 2, lit ? '*' : '-', m); pen.put(e.x + 1, e.y - 2, ']', m); pen.put(e.x, e.y - 3, '^', m); } HOLLOWS.forEach((_, k) => { const c = hollow(k); if (!home(z, k)) return; const a = 0.6 + 0.4 * Math.sin(t * 2.2 + k); for (let y = -2; y <= 2; y++) for (let x = -4; x <= 4; x++) { const d = far(x, y); if (d <= 4.2) pen.glow(c.x + x, c.y + y, [255, 190, 90], 0.42 * a * (1 - d / 5.4)); } pen.put(c.x - 1, c.y, '(', [255, 214, 140]); pen.put(c.x, c.y, Math.floor(t * 1.5 + k) % 4 ? 'ö' : 'o', [255, 236, 170]); pen.put(c.x + 1, c.y, ')', [255, 214, 140]); }); } });
  // the candle, set down in here: two seconds on thin ice and it goes through, and stands in the room below, still lit
  const MELT = 2;
  I.candleTick = (c, dt, z) => {
    if (c.held || z.id !== 'tw_ice1' || (z.queen && z.queen.awake)) return; const q = local(c.x, c.y), t = z.tileAt(c.x, c.y), over = t.hole; if (!over && (!t.thin || inBand(z, q.s, q.x, q.y) >= 0)) { c.melt = 0; return; }
    if (!over && (c.melt = (c.melt || 0) + dt) < MELT) { if (z.t - (c.dripT || 0) > 0.3) { c.dripT = z.t; W.fx.bits(z, c.x, c.y, { n: 3, glyphs: '~.', colors: ['#9ad0f0'], speed: 6, life: 0.5 }); } return; }
    c.melt = 0; if (!over) drop(z, patch(z, c.x, c.y), NUM.hole); const y = c.y + PITCH, d = z.tileSolid(c.x, y) ? G.realm.freeNear(z, c.x, y) : { x: c.x, y }; Object.assign(c, { x: d.x, y: d.y, t: 0, full: false }); if (c.e) { c.e.x = d.x; c.e.y = d.y; } W._mapDirty = true;
    W.logOnce('ice:candle', 'The candle melts its way through the floor and lands in the room below, still lit.', 'c-acc'); console.log('[ice] the candle is in', NAMES[q.s + 1]);
  };

  // the other end of a stair. The great stairs are in the middle of the north side; the one between the pillars and the lights is in the south-east corner
  I.climb = (z, x, y, by) => {
    if (z.falling) return;   // you're over it, not on it
    const q = local(x, y), s = q.s + by, c = q.s === 3 && q.x < 24 ? at(2, 3, 28) : q.y < 10 ? at(s, 74, 4) : s === 2 ? at(2, 126, 51) : s === 3 ? at(3, 126, 51) : null;
    if (c) return W.teleport(c.x, c.y); if (s === 1 && by > 0) { if (iced(z, x, y)) return; const t = I.lastStair.spot(0.975); return W.goto('tw_ice2', t.x, t.y); } console.warn('[ice] no stair from room', q.s, 'at', q.x, q.y);
  };

  // everything in the palace is built once
  hall(); pillars(); nooks(); I._H0 = H.slice(); lights(); slides(); hers();
  // while she's fighting, what you brush against keeps quiet in the log
  for (const t of Object.values(legend)) if (t.solid === true && t.desc && !t.onBump) t.onBump = (z) => { if (!(I.fighting && I.fighting(z))) W.logOnce('wall:' + t.name, W.nameDesc(t.name, W.txt(t.desc, t)), 'muted'); };
  // no slots between a ledge and a pillar that a foot goes into and doesn't come out of: any floor of the pillars that isn't
  // part of an opening five wide and two high is filled with broken ice (a stranger was stuck in one at 142,288 in the fight)
  function nooks() {
    const s = 3, tile = (x, y) => { const c = at(s, x, y); return legend[K.get(c.x, c.y)]; }, open = (x, y) => { if (!inRoom(x, y)) return false; const t = tile(x, y); return !!t && t.solid !== true && hAt(x, y) < 2; }, keep = new Set();
    for (let y = 0; y < RH - 1; y++) for (let x = 0; x < RW - 4; x++) { let ok = true; for (let j = 0; j < 2 && ok; j++) for (let i = 0; i < 5 && ok; i++) ok = open(x + i, y + j); if (ok) for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) keep.add((y + j) * RW + x + i); }
    const heap = T('▒', '#a4d8cc', Object.assign({ name: 'broken ice', bg: '#2a5a50', desc: 'Broken ice that has slid in between the ledge and the pillar and frozen there.' }, SOLID)); let n = 0;
    for (let y = 1; y < RH - 1; y++) for (let x = 1; x < RW - 1; x++) if (open(x, y) && hAt(x, y) === 0 && !keep.has(y * RW + x) && !tile(x, y).onStep) { put(s, x, y, heap); n++; } I.nookCount = n;
  }
  for (const [r, x, y] of LAMPS) box(r, x - 4, y - 1, 9, 3, (i, j) => { const c = at(r, x - 4 + i, y - 1 + j), t = legend[K.get(c.x, c.y)]; return t && t.thin ? KERB[r] : null; });   // the lanterns stand on something
  // the windows
  for (let s = 1; s < 5; s++) {   // not hers: everybody takes the last stair
    const out = (z, x, y) => { if (z.falling || held(z) || iced(z, x, y)) return; const w = I.outside.wins.find((o) => o[2] === s); W.goto('tw_ice4', w[0], w[1] + 9); }, W_ = { name: 'a window', bg: ['#2a2650', '#22405e', '#141c30', '#1c4a44', '#1c4a40'][s] };
    box(s, WIN.x - 4, 0, 9, 2, KERB[s]);
    draw(s, WIN.x - 5, -4, s ? ['.---------.', '|.       .|', '|     .   |', '|.........|'] : ['           ', '           ', '           ', '|.........|'], (ch, i, j) => (i > 0 && i < 10 && j === 3 ? T('▒', '#e8f4ff', Object.assign({}, W_, { firm: true, onStep: out, desc: 'An open window with the wind blowing in, and a ledge outside.' })) : T(ch, '#ffffff', Object.assign({ desc: 'The side of a window.' }, W_, SOLID))));
    if (s) box(s, WIN.x - 4, -3, 9, 2, (i, j) => T((i * 7 + j * 4) % 11 === 0 ? '.' : ' ', '#c8c0f0', Object.assign({ name: 'a window', bg: '#0b0a1a', desc: 'The window looks out over the glacier at night.' }, SOLID)));
  }
  Object.assign(I, { legend, K, put, T, box, draw, KERB, FLOOR, SOLID, WALL, STEP });
  const FRONT = at(4, 74, 53);

  // ================================================================ outside, and between
  const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, k))), hexOf = (c) => W.hex(...c.map((v) => Math.round(v / 6) * 6));
  function zone(w, h, seed) {   // a map of its own: its palette and the same three brushes as above, without the storey
    const { T, legend } = palette(), M = G.mapkit.grid(w, h, ' ', seed), put = (x, y, c) => { if (c && x >= 0 && y >= 0 && x < w && y < h) M.set(x, y, c); };
    const box = (x, y, bw, bh, c) => { for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) put(x + i, y + j, typeof c === 'function' ? c(i, j) : c); };
    const draw = (x, y, rows, look) => rows.forEach((r, j) => Array.from(r).forEach((ch, i) => { if (ch !== ' ') put(x + i, y + j, look(ch, i, j)); }));
    return { w, h, T, legend, M, put, box, draw };
  }

  // from place to place. Every room has a window over the same spot of its north side, and the outside of the tower joins them
  const intoRift = (z, x) => { const q = I.shelves.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)); if (z.sliding) W.slideStop(z); W.log('You slide into the crevasse feet first, and land on a shelf.', 'c-warn'); W.teleport(q.x, q.y); };

  // ---------------------------------------------------------------- the glacier (tw_ice)
  // South: the foot of the cliff, and the cliff, face on, with somebody's ledges cut in it. Then the top: two screens of
  // swept ice up to the skyline, three across. North-east: the palace, and its forecourt, swept to a mirror.
  const GL = I.glacier = { w: 380, h: 176, lip: 116, foot: 150, sky: 25,
    // where you can stop. [x, y, half width, half height]; every one of them lies the way the wind blows
    tongues: [[52, 78, 17, 4], [148, 78, 18, 4], [148, 41, 15, 3], [222, 41, 14, 3], [222, 104, 20, 4], [110, 48, 12, 3], [30, 44, 12, 3], [92, 98, 15, 3], [190, 62, 12, 3], [350, 104, 17, 4]],
    // pressed-up ice, solid. [x, y, w, h]
    ridges: [[116, 62, 16, 2], [70, 64, 14, 2], [200, 84, 14, 2], [174, 34, 3, 6], [118, 88, 3, 6], [252, 98, 3, 7], [20, 62, 3, 6], [284, 108, 16, 2]],
    // [x0, y0, x1, y1, half height]; each has a shelf in it and steps out
    rifts: [[128, 30, 62, 66], [196, 80, 158, 108], [250, 56, 184, 80]],
    court: { x: 262, y: 54, w: 100, h: 40 } };
  function glacier() {
    const Z = zone(GL.w, GL.h, 6702), { T, put, box } = Z, { w, h, lip, foot, sky, court: C } = GL, cx = C.x + (C.w >> 1);
    GL.hollow = T('·', '#8fc4f0', { name: 'a hollow', bg: '#1a5488', desc: 'The hollow where the slipper was, which is full of water now.' });   // (what openCave puts where the slipper was: it has to be one of this map's own tiles)
    const n2 = (x, y, a, b, k) => W.fx.soft ? hash(Math.floor(x / a), Math.floor(y / b), k) : 0;
    // the sky: nearly black, stars, violet haze low down, and the line of the ice
    for (let y = 0; y < sky; y++) for (let x = 0; x < w; x++) { const k = Math.pow(y / sky, 2.2), wave = Math.sin(x / 37) * 2 + Math.sin(x / 13 + 1), q = Math.max(0, Math.min(1, k + wave * 0.02)), r = hash(x, y, 1), bg = hexOf(lerp([6, 5, 14], [58, 38, 92], Math.round(q * 9) / 9)); put(x, y, T(r < 0.006 ? '*' : r < 0.02 ? '.' : ' ', r < 0.006 ? '#ffffff' : '#8a84b8', Object.assign({ name: 'the sky', bg, desc: 'The sky is nearly black up here, even low down.' }, SOLID))); }
    // the ice: deep and dark, long faint cracks right across it, all the same way
    const ice = (x, y) => { const k = (y - sky) / (lip - sky), base = lerp([44, 58, 104], [20, 42, 66], k), u = x * 0.52 + y * 1.9 + Math.sin(x / 31) * 5 + Math.sin(y / 9) * 3, a = ((u % 61) + 61) % 61, crack = a < 0.9, sheen = a > 30 && a < 41 && hash(Math.floor(u / 61), 3, 3) < 0.55; return T(crack ? '╱' : ' ', '#5f86ac', { name: 'smooth ice', slip: true, slipTurn: false, bg: hexOf(sheen ? lerp(base, [120, 150, 190], 0.22) : base), desc: 'Smooth ice. A long way down inside it there\'s a road with lamp posts along it.' }); };
    for (let y = sky; y < lip; y++) for (let x = 0; x < w; x++) put(x, y, ice(x, y));
    // the road under the ice: from the cliff to the palace, with its lamps
    const road = (t) => { const x = 20 + t * (cx - 20), y = 106 - 52 * t + Math.sin(t * Math.PI * 2) * 15; return [x, y + (1 - t) * 0]; };
    for (let t = 0; t <= 1; t += 0.0012) { const [x, y] = road(t); for (let j = -2; j <= 2; j++) { const px = Math.round(x), py = Math.round(y + j); if (py < sky || py >= lip) continue; const side = Math.abs(j) === 2; put(px, py, T(side ? '·' : (px % 9 < 2 && j === 0) ? '-' : ' ', side ? '#58779a' : '#6f8aa6', { name: 'smooth ice', slip: true, slipTurn: false, bg: side ? '#22405e' : '#2b4762', desc: 'There\'s a road a very long way down under the ice, and all its lamps are lit.' })); } }
    for (let k = 0; k <= 13; k++) { const [x, y] = road(k / 13 * 0.94 + 0.02), px = Math.round(x), py = Math.round(y) - 3; for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) { const d = far(i, j); if (d > 4.4) continue; put(px + i, py + j, T(d < 0.5 ? 'o' : d < 2.2 ? '░' : '·', d < 0.5 ? '#ffe2a0' : '#d8a860', { name: 'a lamp under the ice', slip: true, slipTurn: false, bg: hexOf(lerp([112, 88, 58], [40, 60, 80], d / 4.4)), desc: 'A lamp post a long way under your feet, still lit.' })); } }
    // snow, blown in tongues: a sharp edge to windward and a long tail
    const snow = (k) => T(k > 0.72 ? '*' : k > 0.4 ? '░' : '·', k > 0.72 ? '#ffffff' : '#dfe8f6', { name: 'blown snow', snow: true, firm: true, bg: hexOf(lerp([82, 102, 146], [134, 150, 188], k)), desc: 'Blown snow, packed hard enough to stand on.' });
    const tongue = (x0, y0, a, b, tail = 1.9) => { for (let y = -b; y <= b; y++) for (let x = -a; x <= a * tail; x++) { const u = x < 0 ? x / a : x / (a * tail), wob = (hash(y0 + y, x0, 5) - 0.5) * 0.16, d = Math.hypot(u + wob, y / (b + 0.35) * (x > 0 ? 1 + u * 0.75 : 1)); if (d <= 1) put(x0 + x - Math.round(y * 3.2), y0 + y, snow(1 - d * 0.75 - (y > 0 ? 0.14 : 0))); } };
    GL.tongues.forEach(([x, y, a, b]) => tongue(x, y, a, b));
    const RT = T('▲', '#eaf4ff', Object.assign({ name: 'a pressure ridge', bg: '#4f7398', desc: 'A ridge where the ice has been squeezed up into sharp teeth.' }, SOLID)), RB = T('▓', '#a8c4e0', Object.assign({ name: 'a pressure ridge', bg: '#33526f', desc: 'A ridge where the ice has been squeezed up into sharp teeth.' }, SOLID)), RS = T('╱', '#d4e6fa', Object.assign({ name: 'a pressure ridge', bg: '#4f7398', desc: 'A ridge where the ice has been squeezed up into sharp teeth.' }, SOLID));
    for (const [x, y, a, b] of GL.ridges) box(x, y, a, b, (i, j) => (j === b - 1 ? RB : a > b ? (i % 3 === 1 ? RT : i % 3 ? RB : RS) : i === 1 ? RT : i ? RB : RS));
    // three rifts, blue going down to black, a pale lip on the north side. A shelf across the middle of each, and steps cut out of it
    I.shelves = [];
    for (const [x0, y0, x1, y1] of GL.rifts) {
      const l = Math.abs(y1 - y0), mid = [Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2)]; I.shelves.push({ x: mid[0], y: mid[1] });
      for (let j = 0; j <= l; j++) {
        const t = j / l, y = y0 + j * Math.sign(y1 - y0), jag = [0, 2, 3, 1, -2, -3, -1][(j * 3) % 7] * 0.8, x = Math.round(x0 + (x1 - x0) * t + jag), a = Math.round(2 + 10 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 1.6));
        for (let i = -a; i <= a; i++) { const e = i / a; put(x + i, y, i <= -a + 1 ? T('▌', '#dcecff', { name: 'the lip of a crevasse', slip: true, slipTurn: false, bg: '#5f86b0', desc: 'The undercut lip of a crevasse.' }) : T(e > 0.55 ? '╱' : ' ', '#4a7fb4', { name: 'a crevasse', rift: true, onStep: intoRift, bg: hexOf(lerp([4, 8, 18], [44, 92, 142], Math.pow(Math.max(0, e), 1.8))), desc: 'A crevasse, blue at the top and black further down. There\'s a shelf in it, not far below the edge.' })); }
      }
      box(mid[0] - 7, mid[1] - 1, 15, 4, (i, j) => (j === 3 ? T('▀', '#8fb4d8', Object.assign({ name: 'a shelf in the ice', bg: '#0c1c30' }, SOLID)) : T('·', '#cfe2f6', { name: 'a shelf in the ice', shelf: true, firm: true, bg: '#5a7ea6', desc: 'A shelf of ice, wide enough to lie down on.' })));
      for (let k = 0; k < 14; k++) box(mid[0] + 8 + k, mid[1] - Math.floor(k / 5), 1, 2, T(k % 2 ? '│' : '┃', '#e4f0ff', { name: 'steps cut in the ice', firm: true, bg: k % 2 ? '#48688c' : '#5a7ea6', desc: 'Steps cut into the ice with something small.' }));
      box(mid[0] + 22, mid[1] - 3, 5, 3, snow(0.6));
    }
    // the penguins' hole, in the far snow
    for (let j = -2; j <= 2; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i / 6.3, j / 2.3); if (d <= 1) put(CH.hole.x + i, CH.hole.y + j, d > 0.72 ? T(j < 0 ? '▄' : '▀', '#ffffff', { name: 'the edge of a hole', firm: true, snow: true, bg: '#6a86b8', desc: 'The snow round the edge is flat and shiny, and there are feathers in it.' }) : T(' ', '#000000', { name: 'the penguins\' hole', firm: true, onStep: (z) => W.goto('tw_ice5', 52, 6), bg: d < 0.4 ? '#04060e' : '#0c1a34', desc: 'A hole in the ice, as wide as a penguin with its elbows out. You can hear them going down it.' })); }
    // the lip of the cliff: snow all along it, where the ledges come out, then teeth
    for (let x = 0; x < w; x++) { const top = lip - 4 + Math.round(Math.sin(x / 11) * 1.2 + Math.sin(x / 4.3) * 0.7); for (let y = top; y < lip + 1; y++) put(x, y, x < 172 ? snow(0.9 - (y - top) * 0.13) : y < lip - 1 ? RT : RB); }
    // the edges of the plain: teeth all round, highest at the skyline
    for (let x = 0; x < w; x++) { const t = 1 + Math.round(1.4 * Math.abs(Math.sin(x / 7)) + hash(x >> 1, 2, 2)); for (let j = 0; j < t; j++) put(x, sky - j, j === t - 1 ? RT : RB); put(x, sky + 1, RB); }
    for (let y = sky; y < lip; y++) { const d = 2 + Math.round(1.5 * Math.abs(Math.sin(y / 5))); for (let i = 0; i < d; i++) { put(i, y, i === d - 1 ? RS : RB); put(w - 1 - i, y, i === d - 1 ? RS : RB); } }

    // the cliff, face on: flutes of blue ice, lighter at the top, darker down and to the right of each
    const footAt = (x) => foot + Math.max(0, Math.round(Math.max(0, x - 214) * 0.62 + (x > 206 ? Math.sin(x / 9) * 1.6 : 0)));
    for (let y = lip + 1; y < h; y++) for (let x = 0; x < w; x++) { if (y >= footAt(x)) continue; const u = x + Math.sin(y / 6 + x / 40) * 2.2, f = ((u % 13) + 13) % 13 / 13, k = Math.min(1, (y - lip) / (foot - lip)), c = lerp([132, 176, 220], [28, 58, 96], k * 0.8 + 0.05); put(x, y, T(f < 0.12 ? '│' : f > 0.86 ? '┆' : hash(x, y, 2) < 0.05 ? '╵' : ' ', '#d8ecff', Object.assign({ name: 'the cliff', bg: hexOf(lerp(c, [8, 18, 40], 0.12 + 0.55 * f)), desc: 'The cliff is solid blue ice, and it goes straight up.' }, SOLID))); }
    // the ledges: four, each as long as half a screen, and a flight of cut steps from one to the next. You come up from the foot at the left
    const LEDGE = [[34, 143, 70], [60, 136, 74], [28, 129, 70], [56, 122, 70]], led = T('═', '#f4faff', { name: 'a ledge', firm: true, bg: '#7492b8', desc: 'A ledge cut out of the ice, wide enough for one careful person.' }), led2 = T('·', '#ffffff', { name: 'a ledge', firm: true, bg: '#809dc2', desc: 'A ledge cut out of the ice, wide enough for one careful person.' }), under = T('▀', '#6f93bc', Object.assign({ name: 'the cliff', bg: '#1c3658' }, SOLID)), cut = T('─', '#eef6ff', { name: 'steps cut in the ice', firm: true, bg: '#7ea0c6', desc: 'Small steps, each one cut with three or four strokes of something small.' });
    LEDGE.forEach(([x, y, l]) => { box(x, y, l, 1, led); box(x, y + 1, l, 2, led2); box(x, y + 3, l, 1, under); });
    const flight = (x, y0, y1, d) => { for (let y = y0; y >= y1; y--) box(x + d * (y0 - y), y, 7, 1, cut); };
    flight(38, 153, 145, 0); flight(94, 143, 138, 1); flight(66, 136, 131, -1); flight(90, 129, 124, 1); flight(64, 122, lip - 1, -1);
    // the foot: snow, drifted up against it
    for (let y = foot; y < h; y++) for (let x = 0; x < w; x++) { if (y < footAt(x)) continue; const k = 0.35 + 0.4 * (y - foot) / (h - foot) + 0.12 * Math.sin(x / 17 + y / 4) + (hash(x, y, 7) - 0.5) * 0.1; put(x, y, x < 3 || (y > h - 3 && (x < 66 || x > 92)) ? T('▲', '#e8f0fc', Object.assign({ name: 'a drift', bg: '#6f86ae', desc: 'A drift, deeper than you are tall.' }, SOLID)) : T(k > 0.66 ? '*' : k > 0.5 ? '·' : ' ', '#ffffff', { name: 'snow', snow: true, firm: true, bg: hexOf(lerp([72, 92, 136], [126, 142, 182], k)), desc: 'Dry snow, blown up against the cliff.' })); }
    // the way back down to the forest, in the gap between the firs
    box(67, h - 1, 25, 1, T('░', '#e8f0fc', { name: 'the way down to the forest', firm: true, onStep: () => G.realm.go('snow', 'n'), bg: '#9db4d4', desc: 'The way down to the forest, with your own footprints coming up it.' }));
    // where bits have come down, and the clear blue cave
    for (const [x, y, r] of [[118, 153, 5], [132, 157, 3], [204, 156, 6], [12, 158, 4]]) for (let j = -r; j <= 0; j++) for (let i = -r * 1.6; i <= r * 1.6; i++) if (Math.abs(i) / 1.6 - j < r) put(Math.round(x + i), y + j, T(i < 0 ? '╱' : '╲', '#e6f2ff', Object.assign({ name: 'a block of blue ice', bg: i < 0 ? '#5f8ab6' : '#2f5680', desc: 'A block of blue ice from the cliff, with sharp new edges.' }, SOLID)));
    const ca = { x: 166, y: foot - 1 };
    for (let j = -13; j <= 2; j++) for (let i = -19; i <= 19; i++) { const d = Math.hypot(i / 19, j / 13.5); if (d > 1 && j < 0) continue; if (Math.abs(i) > 18) continue; const back = j < -6 || d > 0.86; if (back) put(ca.x + i, ca.y + j, T(d > 0.86 ? '▒' : '│', d > 0.86 ? '#cfe8ff' : '#3f78b0', Object.assign({ name: 'the back of the cave', bg: hexOf(lerp([30, 92, 160], [90, 150, 210], d)), desc: 'The back of the cave is clear blue ice, and you can see an arm\'s length into it.' }, SOLID))); else put(ca.x + i, ca.y + j, T('·', '#8fc4f0', { name: 'the cave', firm: true, bg: hexOf(lerp([24, 74, 128], [70, 110, 150], (j + 7) / 9)), desc: 'A cave under the foot of the cliff. All the light in here comes through the ice.' })); }
    Z.draw(ca.x - 5, ca.y - 11, [' ▟▙       ', ' ██▙▖     ', ' ██████▄▖ ', ' █▘ ▝▀▀▀▀▘'], (ch) => T(ch, '#f0dca0', Object.assign({ name: 'a slipper', bg: '#2a6eae', slipper: true, desc: 'A single slipper, frozen an arm\'s length into the ice.' }, SOLID)));

    // the forecourt: a mirror, a low rail round it, five tongues of snow, and the way in through the rail at the south
    box(C.x, C.y, C.w, C.h, (i, j) => { const edge = i < 2 || i >= C.w - 2 || j >= C.h - 1, gate = j >= C.h - 1 && Math.abs(i - C.w / 2) < 9; if (edge && !gate) return T(i % 6 === 0 || i < 2 || i >= C.w - 2 ? '◊' : '=', '#e6fbff', Object.assign({ name: 'a rail of ice', bg: '#3a6a80', desc: 'A low rail of ice, turned like the legs of a chair.' }, SOLID)); const m = facade(i + C.x, C.y - 1 - Math.floor(j * 1.12)); return T(' ', '#000000', { name: 'the forecourt', slip: true, slipTurn: false, mirror: true, bg: hexOf(m ? lerp([24, 44, 74], m.bg, 0.4 - j * 0.006) : [24, 44, 74]), desc: 'The forecourt is as smooth as a mirror, and your reflection is standing in it upside down.' }); });
    [[cx, C.y + 33, 9, 2], [C.x + 9, C.y + 25, 9, 2], [C.x + C.w - 13, C.y + 17, 9, 2], [cx - 22, C.y + 10, 8, 2], [cx - 1, C.y + 4, 8, 2]].forEach(([x, y, a, b]) => tongue(x, y, a, b, 1.2));
    for (let y = 0; y < C.y; y++) for (let x = C.x - 14; x < C.x + C.w + 14; x++) { const m = facade(x, y); if (m) put(x, y, T(m.ch, m.color, m.door ? { name: 'the door', firm: true, onStep: door('tw_ice1', at(4, 74, 53)), bg: hexOf(m.bg), desc: 'A tall door, standing open.' } : Object.assign({ name: 'the ice palace', bg: hexOf(m.bg), desc: 'The ice palace is green at the foot and deep blue at the tips, and bands of light are going up through its walls one at a time.' }, SOLID))); }

    // the palace's front, one cell of it: seven towers with roofs like horns. null: sky
    function facade(x, y) {
      const X = x - cx, base = C.y - 1; if (y > base) return null; let best = null;
      for (const [tx, r, top, horn, lean] of [[0, 15, 25, 18, 5], [-23, 9, 30, 12, -4], [23, 9, 28, 13, 4], [-40, 8, 36, 10, -4], [40, 8, 34, 11, 4], [-54, 6, 42, 8, -3], [54, 6, 41, 8, 3]]) {
        const k = y < top ? (top - y) / horn : 0; if (k > 1) continue; const off = lean * k * k, hw = y < top ? (r + 1.5) * Math.pow(1 - k, 1.35) + 0.3 : r, d = X - tx - off; if (Math.abs(d) > hw) continue;
        if (best) continue; const u = d / Math.max(0.6, hw), v = (base - y) / 46, body = lerp([52, 138, 104], [34, 62, 158], v * 1.15), light = ((y + Math.round(Math.abs(tx) / 6)) % 13) < 3 && y >= top; let c = lerp(body, [6, 12, 34], 0.12 + 0.5 * Math.abs(u + 0.25)), ch = ' ', color = '#d8fff0';
        if (light) c = lerp(c, [190, 255, 226], 0.42); if (y === top) { ch = '═'; c = lerp(c, [200, 230, 255], 0.35); } else if (y < top) { ch = Math.abs(u) > 0.75 ? (u < 0 ? '╱' : '╲') : Math.abs(d) < 0.6 ? '│' : ' '; color = '#a8c0ff'; }
        else { const wx = Math.round(d) % 6, wy = (y - top) % 8; if (Math.abs(wx) === 3 && (wy === 4 || wy === 5) && base - y > 9) { ch = wy === 4 ? '∩' : '║'; c = lerp(c, [6, 10, 26], 0.6); color = '#eafff6'; } else if (Math.abs(d) > r - 1) { ch = '┃'; } else if (Math.round(d) % 4 === 0) { ch = '┊'; color = hexOf(lerp(c, [220, 255, 240], 0.35)); } }
        if (tx === 0) { const dh = base - y, dw = 7 - Math.max(0, dh - 6) * 1.6; if (dh < 11 && Math.abs(X) <= dw) { best = { door: dh < 1, ch: dh < 1 ? '·' : ' ', color: '#cfffe8', bg: lerp([8, 22, 26], [60, 130, 104], Math.max(0, 1 - dh / 6) * 0.5) }; continue; } if (dh < 13 && Math.abs(X) <= dw + 2.4) { ch = X < 0 ? '╱' : '╲'; c = [180, 240, 214]; color = '#ffffff'; } }
        best = { ch, color, bg: c };
      }
      if (!best && Math.abs(X) < 58 && y > base - 9) best = { ch: (base - y) % 4 === 3 ? '─' : ' ', color: '#8fe0c0', bg: lerp([44, 118, 92], [10, 30, 40], 0.25 + 0.4 * Math.abs(X) / 58) };
      return best;
    }
    return Z;
  }

  // ---------------------------------------------------------------- the last stair (tw_ice2): one screen, looking down the tower
  // broken steps round the inside of the wall, once and a half round, nothing beside them; at the bottom the slides, tiny
  const LS = I.lastStair = { w: 133, h: 47, cx: 66, cy: 23, turns: 1.45, r0: 57, r1: 27, wide: 5.2, start: 0.02, gaps: [0.17, 0.3, 0.47, 0.62, 0.8], land: [0.52, 0.565] };   // land: from here to here the steps are whole and wide, a landing; from above it a fall ends on it
  LS.spot = (k) => { const a = (LS.start + LS.turns * k) * Math.PI * 2, r = LS.r0 + (LS.r1 - LS.r0) * k; return { x: Math.round(LS.cx + Math.cos(a) * r), y: Math.round(LS.cy + Math.sin(a) * r * 0.69 / AS * 1.0) }; };
  // how far up the stair a cell is, beside it or on it: the lap whose middle is nearest
  LS.kAt = (x, y) => { const dx = x - LS.cx, dy = (y - LS.cy) * AS / 0.69; let a = Math.atan2(dy, dx) / (Math.PI * 2) - LS.start, best = 0, bd = 1e9; a -= Math.floor(a); for (let t = 0; t < 2; t++) { const k = (a + t) / LS.turns, d = Math.abs(Math.hypot(dx, dy) - (LS.r0 + (LS.r1 - LS.r0) * k)); if (k <= 1 && d < bd) { bd = d; best = k; } } return best; };
  // off it: from above the landing the pole catches across it, from below you come down by the door you went up by
  const offStair = (z, x, y) => {
    const k = LS.kAt(x, y), up = k > LS.land[1], n = Math.max(1, Math.round(G.stats().maxHp * NUM.chip * (up ? 1 : 2))); console.log('[ice] off the stair at', x + ',' + y, k.toFixed(2), up ? 'to the landing' : 'to the foot');
    if (up) { const c = LS.spot((LS.land[0] + LS.land[1]) / 2); W.teleport(c.x, c.y); W.fx.shake(z, 6, 0.3); z.float(c.x, c.y - 2, 'KLACK', '#ffffff', 0.8); W.log('You fall off the stair, but your pole catches across the landing one lap down and nearly pulls your arms off.', 'c-warn'); }
    else { const q = at(1, 141, 28); W.goto('tw_ice1', q.x, q.y); W.log('You fall off the stair and land in the slides, next to the door you went up by.', 'c-warn'); }
    W.hurtPlayer(n, 'the fall');
  };
  function lastStair() {
    const Z = zone(LS.w, LS.h, 6703), { T, put } = Z, E = 0.69;
    for (let y = 0; y < LS.h; y++) for (let x = 0; x < LS.w; x++) {
      const dx = x - LS.cx, dy = (y - LS.cy) * AS / E, r = Math.hypot(dx, dy); let a = Math.atan2(dy, dx) / (Math.PI * 2) - LS.start; a -= Math.floor(a);
      if (r > 64.5) { put(x, y, T(r < 66 ? '█' : ' ', '#8a86d0', Object.assign({ name: 'the wall of the tower', bg: r < 66 ? '#4a4890' : '#0a0916', desc: WALLD }, WALL))); continue; }
      let step = null; for (let t = 0; t < 2; t++) { const k = (a + t) / LS.turns; if (k > 1) continue; const d = r - (LS.r0 + (LS.r1 - LS.r0) * k); if (Math.abs(d) <= LS.wide + (k > LS.land[0] && k < LS.land[1] && d > 0 ? 6 : 0)) step = { k, d }; }
      const gap = step && LS.gaps.some((g) => Math.abs(step.k - g) * LS.turns * 6.283 * (LS.r0 + (LS.r1 - LS.r0) * g) < 3.6);
      if (gap) { put(x, y, T(' ', '#05060e', { name: 'a gap in the stair', solid: true, gap: true, bg: '#070814', desc: 'A gap where two or three steps have fallen away.' })); continue; }
      if (step && !gap) { const n = Math.floor(step.k * 46), k = 0.35 + 0.65 * step.k, odd = n % 2, land = step.k > LS.land[0] && step.k < LS.land[1], lip = step.d < -LS.wide + 1.5, c = land ? [196, 214, 255] : lerp([70, 88, 140], [214, 216, 255], k * (odd ? 1 : 0.7));
        const frac = step.k * 46 - n, chip = Math.abs(step.d) > LS.wide - 1.6 && !land && step.d > 0 && hash(n, 1, 4) < 0.45; if (lip) { put(x, y, T(' ', '#ffffff', { name: 'the edge of the stair', firm: true, bg: '#6f8cf0', desc: 'There\'s nothing past the edge of the stair but the drop.', onStep: step.k > 0.988 ? door('tw_ice1', at(0, 74, 50)) : step.k < 0.005 ? door('tw_ice1', at(1, 145, 28)) : undefined })); continue; }
        if (land) { put(x, y, T((x + y) % 4 ? ' ' : '·', '#5068a8', { name: 'the landing', firm: true, bg: '#a8b8ec', desc: 'A landing as wide as a room, where a dozen steps are all still in one piece. You could sit down here.' })); continue; }
        if (!chip) { put(x, y, T(step.k > 0.988 ? '░' : frac < 0.16 ? (Math.abs(Math.cos((a + LS.start) * Math.PI * 2)) > 0.7 ? '─' : '│') : ' ', '#ffffff', { name: 'the last stair', firm: true, onStep: step.k > 0.988 ? door('tw_ice1', at(0, 74, 50)) : step.k < 0.005 ? door('tw_ice1', at(1, 145, 28)) : undefined, bg: hexOf(lerp([0, 0, 0], c, frac < 0.16 ? 0.95 : 0.8)), desc: 'The stair is broken ice, going up round the inside of the tower with nothing to hold up its inner end.' })); continue; } }
      // the shaft, and the slides' floor a long way down in it: its four pillars and its stops, as small as a tray
      const m = Math.abs(dx) < 13 && Math.abs(y - LS.cy) < 5, mx = dx, my = y - LS.cy, pil = m && Math.abs(Math.abs(mx) - 5) < 1 && Math.abs(my) === 2, rim = m && (Math.abs(mx) === 12 || Math.abs(my) === 4);
      put(x, y, T(pil ? '●' : rim ? '·' : m && hash(x, y, 3) < 0.12 ? '-' : r > 58 ? '│' : ' ', pil ? '#dff0ff' : '#5c80aa', { name: 'the drop', pit: true, onStep: offStair, bg: m ? '#1c3352' : hexOf(lerp([9, 12, 26], [38, 40, 84], Math.pow(Math.max(0, r / 64), 3))), desc: 'It\'s a straight drop down the inside of the tower. That little tray with four dots on it is the floor of the slides.' }));
    }
    return Z;
  }

  // the light from her window falls down the shaft, with her in it, walking up and down. Near the top she stands still
  const HER = ['  ▲│▲│▲  ', '  █████  ', ' ███████ ', '   ███   ', '  █████  ', ' ███████ ', '█████████'];
  I.overhead = (z) => {
    if (!G.realm.standing('queen') && !G.realm.again('queen')) return; let at0 = 0, hushed = false;
    W.logOnce('ice:overhead', 'There\'s a light on in the room at the top, and footsteps are going up and down in it. They go eight steps, stop, and go eight steps back.', 'c-acc');
    W.fx.add(z, { life: 1e9, draw(pen, t) {
      const p = z.player, k = LS.kAt(p.x, p.y), still = k > 0.86; if (!still) at0 = t; const s = at0 % 9, w = s < 3.6 ? s / 3.6 : s < 4.5 ? 1 : s < 8.1 ? 1 - (s - 4.5) / 3.6 : 0, hx = Math.round(LS.cx - 11 + 22 * w), hy = LS.cy + 1 - (!still && w > 0 && w < 1 ? Math.floor(t * 2.2) % 2 : 0);
      if (still && !hushed) { hushed = true; W.log('She\'s heard you, and the footsteps stop.', 'c-warn'); }
      for (let y = -10; y <= 10; y++) for (let x = -26; x <= 26; x++) { const d = Math.hypot(x, y * AS * 1.25) / 26, X = LS.cx + x, Y = LS.cy + y; if (d > 1 || !z.tileAt(X, Y).pit) continue; const i = X - hx + 4, j = Y - hy + 3, c = HER[j] && HER[j][i]; if (c && c !== ' ') { pen.put(X, Y, c === '█' ? ' ' : c, [6, 8, 26], c === '█' ? [6, 8, 26] : null); if (c !== '█') pen.glow(X, Y, [150, 176, 255], 0.25); } else pen.glow(X, Y, [150, 176, 255], 0.3 * (1 - d * d) + 0.05); }   // dim and soft-edged: it must never be taken for floor
    } });
  };

  // ---------------------------------------------------------------- the urchins' store (tw_ice3): a round tower, two landings on props
  const ST = I.store = { w: 133, h: 62, cx: 66, cy: 33, rx: 58, ry: 27, land: [{ x: 30, y: 12, w: 34, h: 8, props: [33, 46, 59] }, { x: 74, y: 25, w: 30, h: 8, props: [77, 88, 100] }], low: { x: 9, y: 33 }, high: { x: 46, y: 9 } };
  function store() {
    const Z = zone(ST.w, ST.h, 6704), { T, put, box } = Z; Z.legend[' '] = { tile: ' ', name: 'the night', desc: 'The night outside, on the other side of the wall.' }; const el = (x, y) => Math.hypot((x - ST.cx) / ST.rx, (y - ST.cy) / ST.ry);
    for (let y = 0; y < ST.h; y++) for (let x = 0; x < ST.w; x++) { const d = el(x, y); if (d > 1.05) continue; const a = Math.atan2(y - ST.cy, x - ST.cx);
      if (d > 1) { put(x, y, T('█', '#6fae9e', Object.assign({ name: 'the wall of the tower', bg: '#2c5a52', desc: WALLD }, WALL))); continue; }
      // shelves right round the wall, with the marks of what has sat on them
      if (d > 0.88) { const n = Math.floor((a + Math.PI) * 13), hole = n % 3 === 0; put(x, y, T(hole ? '∪' : '=', hole ? '#a8d8ff' : '#5a8a94', Object.assign({ name: 'a shelf', bg: hole ? '#23485e' : '#1a3238', desc: 'A shelf of ice that goes all the way round the room, with round dents in it where something sits.' }, SOLID))); continue; }
      const ring = Math.floor(d * 7); put(x, y, T((x + y * 2) % 5 === 0 ? '·' : ' ', '#5f9a94', { name: 'the store floor', firm: true, bg: ring % 2 ? '#14302f' : '#112827', desc: 'Thick green ice with little round scratches all over it.' })); }
    const high = (z, x, y, ent) => (ent || W.zone === z) && (z.tileAt(x, y).h || 0) > (ent ? 0 : (z.tileAt(z.player.x, z.player.y).h || 0) + 1);
    const TOP = T('·', '#eafff8', { name: 'a landing', firm: true, h: 4, solid: high, bg: '#4a8c84', desc: 'A landing, propped up from underneath.' }), LIPS = T('▔', '#ffffff', { name: 'a landing', firm: true, h: 4, solid: high, bg: '#4a8c84' }), SHADE = T('░', '#1c4644', { name: 'under the landing', firm: true, bg: '#081716', desc: 'It\'s dark under the landing.' });
    const PROP = (c, i) => T(c, '#dff6ff', Object.assign({ name: 'a prop', prop: true, bg: i ? '#7ab0c0' : '#a8d4e0', desc: 'A cracked prop of ice, no thicker than your leg, holding up the whole landing.' }, SOLID));
    ST.land.forEach((L, n) => { box(L.x, L.y, L.w, L.h, (i, j) => (j === L.h - 1 ? LIPS : TOP)); box(L.x, L.y + L.h, L.w, 6, SHADE); for (const px of L.props) box(px, L.y + L.h, 3, 6, (i, j) => PROP(j === 0 ? '╥' : j === 5 ? '╨' : i === 1 ? '║' : '┃', i)); });
    // brought down, a landing is a slope: the right-hand one up to its left end, where the stair starts, the left-hand one up to its door
    const RAMP = [1, 2, 3, 4].map((h) => T(h % 2 ? '─' : '═', W.hex(...W.rgb('#eafff8').map((v) => v * (0.5 + h * 0.12))), { name: 'a fallen landing', firm: true, h, solid: high, bg: W.hex(...W.rgb('#4a8c84').map((v) => v * (0.4 + h * 0.15))), desc: 'This landing has come down on one edge, and you can walk up it.' })), BITS = T('▪', '#a8d4e0', { name: 'bits of prop', firm: true, bg: '#112827', desc: 'What\'s left of the props.' });
    ST.land.forEach((L, n) => I.LANDINGS.push({ id: 'store' + n, zone: 'tw_ice3', x: L.x, y: L.y, w: L.w, h: L.h + 6, done(z) { for (let j = 0; j < L.h + 6; j++) for (let i = 0; i < L.w; i++) z.cells[(L.y + j) * z.w + L.x + i] = z.resolveTile(n ? (j < L.h + 2 ? RAMP[3 - Math.min(3, Math.floor(i / L.w * 4))] : BITS) : j < 12 ? RAMP[3 - Math.min(3, Math.floor(j / 3))] : BITS); } }));
    // from the lower landing to the upper one: a stair that has held
    for (let k = 0; k < 16; k++) box(64 + k, 14 + Math.round(k * 0.72), 2, 5, T('│', '#c8f4e8', { name: 'a stair', firm: true, h: 4, solid: high, bg: k % 2 ? '#3d7a72' : '#336a63', desc: 'A stair that hasn\'t fallen down.' }));
    box(10, 30, 10, 7, T('·', '#5f9a94', { name: 'the store floor', firm: true, bg: '#14302f' })); box(42, 9, 9, 3, TOP);
    for (const [x, y, dw, dh] of [[7, 30, 3, 7], [42, 6, 9, 3]]) box(x, y, dw, dh, T('░', '#cfe8ff', { name: 'a doorway', firm: true, onStep: x < 20 ? door('tw_ice1', at(3, 146, 28)) : door('tw_ice1', at(2, 146, 28)), bg: '#0c1620', desc: 'An open doorway.' }));
    return Z;
  }

  // ---------------------------------------------------------------- the outside of the tower (tw_ice4), face on: ledges, icicles, windows
  // `ledges`: [x, y, w]; `ice`: icicles you can climb, [x, top, bottom]; `wins`: a window on each storey, [x, y, room]
  const WINC = ['#8a80c8', '#7aa0d0', '#c89a50', '#4fa48c', '#5fb08a'];   // each shows the light of its own room
  const OW = I.outside = { w: 133, h: 150, x0: 22, x1: 110,
    ledges: [[26, 138, 80], [26, 118, 30], [64, 118, 42], [44, 100, 58], [26, 82, 36], [70, 82, 34], [30, 62, 60], [58, 44, 46], [28, 28, 40]],
    ice: [[40, 121, 137], [92, 103, 117], [50, 85, 99], [78, 65, 81], [34, 65, 81], [82, 47, 61], [62, 31, 43]],
    wins: [[72, 129, 4], [38, 109, 3], [92, 73, 2], [44, 53, 1]] };
  const inAt = [0, 1, 2, 3, 4].map((s) => door('tw_ice1', at(s, WIN.x, 1)));
  function outside() {
    const Z = zone(OW.w, OW.h, 6705), { T, put, box } = Z;
    for (let y = 0; y < OW.h; y++) { const k = y / OW.h, wob = Math.round(Math.sin(y / 9) * 1.2), a = OW.x0 - Math.round((1 - k) * -6) + wob, b = OW.x1 - Math.round((1 - k) * 6) + wob;
      for (let x = 0; x < OW.w; x++) {
        if (x < a || x > b) { const r = hash(x, y, 1); put(x, y, T(r < 0.006 ? '*' : r < 0.02 ? '.' : ' ', '#a8a2d8', Object.assign({ name: 'the air', bg: hexOf(lerp([7, 6, 16], [40, 30, 72], Math.pow(k, 2))), desc: 'The forecourt is a long way down, with a tiny reflection of you in it.' }, SOLID))); continue; }
        const u = (x - a) / (b - a), c = lerp([40, 60, 150], [46, 122, 96], k), rib = (x - a) % 11 === 0, band = ((y + 200 - Math.round(Math.abs(u - 0.5) * 8)) % 25) < 5; let bg = lerp(c, [5, 10, 28], 0.35 + 0.42 * Math.abs(u - 0.38)); if (band) bg = lerp(bg, [170, 240, 220], 0.2);
        put(x, y, T(x === a || x === b ? '┃' : rib ? '│' : y % 18 === 3 ? '─' : ' ', rib ? '#7fb4c8' : '#5a90a8', Object.assign({ name: 'the outside of the tower', bg: hexOf(bg), desc: 'The outside of the tower, polished by the wind.' }, SOLID))); } }
    const win = ([x, y, s]) => Z.draw(x - 6, y - 3, ['  .-----.  ', ' / : | : \\ ', '|  : | :  |', '|  : | :  |', '|  : | :  |', '|  : | :  |', '|  : | :  |', '|  : | :  |', "'---------'"], (ch, i, j) => T(ch, ch === ':' ? WINC[s] : '#f0fbff', { name: 'a window', firm: true, bg: j === 0 ? '#3a6a80' : ch === '|' && (i === 0 || i === 10) ? '#5a8ca0' : hexOf(W.rgb(WINC[s]).map((v) => v * 0.42)), solid: true, desc: 'A tall open window with the wind going through it.' }));
    const L1 = T('*', '#ffffff', { name: 'a ledge', snow: true, firm: true, bg: '#7f92b8', desc: 'The snow on this ledge is packed hard, and the wind is blowing in your left ear.' }), L2 = T('·', '#f4f8ff', { name: 'a ledge', snow: true, firm: true, bg: '#6f82aa', desc: 'The snow on this ledge is packed hard.' }), LF = T('▀', '#7f9cc4', Object.assign({ name: 'a ledge', bg: '#122038' }, SOLID));
    for (const [x, y, w] of [[56, 118, 8], [62, 82, 8]]) box(x, y - 1, w, 3, T('┊', '#3f6a80', { name: 'a gap where a ledge was', solid: true, gap: true, bg: '#0f2430', desc: 'The ledge has fallen away here, but it carries on further along.' }));
    OW.wins.forEach(win);
    OW.ledges.forEach(([x, y, w]) => { box(x, y - 1, w, 3, (i, j) => (j === 0 ? L2 : j === 1 ? (i % 3 ? L2 : L1) : L2)); box(x, y + 2, w, 1, LF); for (let i = 1; i < w; i += 1) { const l = hash(x + i, y, 3) < 0.4 ? 1 + Math.floor(hash(i, y, 4) * 3) : 0; for (let j = 0; j < l; j++) put(x + i, y + 3 + j, T(j === l - 1 ? '▾' : '│', '#d4ecff', Object.assign({ name: 'an icicle', bg: '#1c3050' }, SOLID))); } });
    // icicles as thick as trees, with holds worn in them
    OW.ice.forEach(([x, t, b]) => { for (let y = t - 1; y <= b; y++) { const hw = Math.max(2, 4 - Math.floor((y - t) / (b - t) * 2.4)); for (let i = -hw; i <= hw; i++) put(x + i, y, T(Math.abs(i) === hw ? (i < 0 ? '(' : ')') : y % 3 === 0 && i === (y % 2 ? 1 : -1) ? 'u' : i === -1 ? '│' : ' ', Math.abs(i) === hw ? '#ffffff' : '#4f7fae', { name: 'an icicle', firm: true, climb: true, bg: hexOf(lerp([176, 216, 246], [84, 128, 184], (i + hw) / (2 * hw))), desc: 'An icicle with footholds worn into it, a bit too small for your feet.' })); } });
    // the doorstep of a window is a ledge: open the bottom row of each to it
    OW.wins.forEach(([x, y, s]) => box(x - 3, y + 6, 7, 2, T('·', '#ffffff', { name: 'a window', firm: true, bg: hexOf(W.rgb(WINC[s]).map((v) => v * 0.6)), onStep: inAt[s], desc: 'You could get in through this window.' })));
    return Z;
  }

  // what the palace keeps in view: the room you're in and none of the dark round it. In a window too low for a whole room (a
  // laptop's: 27 rows), standing still in the slides brings the other half of the floor by, once, so that a way can be planned
  I.viewIn = (z, x, y) => { const ry = Y0 + roomAt(y) * PITCH; return x < X0 - 2 || z.peek > 0 ? null : [X0 - 3, ry - 6, X0 + RW + 2, ry + RH + 3]; };
  I.camera = (z, x, y) => {   // only for the peek: you may be off the screen while it lasts, so it keeps to the room by itself
    const k = z.peek || 0; if (!(k > 0) || x < X0 - 2) return [0, 0]; const ry = Y0 + roomAt(y) * PITCH, H2 = W.VIEW_H >> 1, w2 = W.VIEW_W >> 1, lo = ry - 6 + H2, hi = ry + RH + 3 - (W.VIEW_H - 1 - H2); if (lo >= hi) return [0, 0];
    const cx = Math.max(X0 - 3 + w2, Math.min(X0 + RW + 2 - (W.VIEW_W - 1 - w2), x)), cy = Math.max(lo, Math.min(hi, y)); return [cx - x, cy + ((y - ry > RH / 2 ? lo : hi) - cy) * k - y, true];
  };
  const peekFrame = (z, dt) => { const p = z.player, small = W.VIEW_H < 44 && roomAt(p.y) === 1 && !z.falling && !(I.fighting && I.fighting(z)); if (z.sliding || !small || z.px !== p.x || z.py !== p.y) { z.restT = 0; z.px = p.x; z.py = p.y; } else z.restT = (z.restT || 0) + dt; const t = z.restT || 0, want = t > 0.7 && t < 3.2 ? 1 : 0; z.peek = Math.max(0, Math.min(1, (z.peek || 0) + (want ? dt / 0.7 : -dt / (t ? 0.7 : 0.25)))); };

  // ---------------------------------------------------------------- the wind
  // Outside the tower: it comes from the west every GUST seconds. You hear it, streaks come by, and then for a second or so it
  // walks you along your ledge and off the end of it. Behind an icicle, in a window or on the holds it can't get hold of you.
  const GUST = { every: 4.6, warn: 1.1, blow: 1.3, speed: 24 };
  const lee = (z, x, y) => { const t = z.tileAt(x, y); if (t.climb || !t.snow) return true; for (let i = 1; i <= 6; i++) if (z.tileAt(x - i, y - 2).climb) return true; return false; };
  I.gust = (z) => { const t = (z.wind || 0) % GUST.every, a = GUST.every - GUST.warn - GUST.blow; return t < a ? 0 : t < a + GUST.warn ? 1 : 2; };
  function windFx(z) { W.fx.add(z, { life: 1e9, layer: 'air', anywhere: true, still: () => !I.gust(z), draw(pen, t) { const g = I.gust(z); if (!g) return; const p = z.player, n = g === 1 ? 10 : 34; for (let i = 0; i < n; i++) { const y = p.y - 22 + Math.floor(hash(i, 3, 1) * 44), sp = g === 1 ? 70 : 150, x = p.x - 66 + ((t * sp + hash(i, 5, 2) * 133) % 133), l = g === 1 ? 5 : 11; for (let k = 0; k < l; k++) pen.put(Math.round(x + k), y, '─', [200, 214, 240].map((v) => v * (k / l))); } } }); }
  function outsideFrame(z, dt) {
    const was = I.gust(z); z.wind = (z.wind || 0) + dt; const g = I.gust(z), p = z.player; if (g === 1 && was !== 1) z.float(p.x - 8, p.y - 4, 'hhhhh', '#c8d4f0', 1);
    if (g !== 2 || G.realm.carried(z) || z.dying || lee(z, p.x, p.y)) { z.blown = 0; z.edge = 0; return; }
    for (z.blown = (z.blown || 0) + dt * GUST.speed; z.blown >= 1; z.blown--) {
      const x = p.x; W.knock(1, 0, 1 / 3); if (p.x !== x) { z.edge = 0; if (lee(z, p.x, p.y)) return; continue; }
      if (z.tileAt(x + 1, p.y).snow || z.entityAt(x + 1, p.y, (e) => e.solid)) { z.edge = 0; continue; }   // there's ledge there still: something held you, or you're wearing it
      if ((z.edge = (z.edge || 0) + 1) < 5) continue;
      // off the end: down on to whatever is under it
      let y = p.y + 4; const x2 = Math.min(OW.x1 - 12, p.x + 3); while (y < OW.h - 8 && !(z.tileAt(x2, y).snow && !z.tileSolid(x2, y))) y++; if (z.tileSolid(x2, y)) { z.edge = 0; return; }
      z.edge = 0; W.log('The wind blows you off the end of the ledge.', 'c-warn'); G.realm.carry(z, { path: [[p.x + 7, p.y + 2], [x2, y]], secs: 0.7, height: 2, onEnd() { W.hurtPlayer(Math.max(1, Math.round(G.stats().maxHp * NUM.chip)), 'the fall'); } }); console.log('[ice] blown off to', x2, y); return;
    }
  }
  // on the glacier, until the fur is sewn in: over the lip of the cliff it puts you straight back
  // the slipper in the cave's back wall: the candle, set down in there, has it out in SLIP seconds
  const SLIP = 12, CAVE = { x: 166, y: 149 };
  function caveFrame(z, dt) {
    const d = z.data; if (d.slipper) { if (!z.caveOpen) openCave(z); return; } const c = G.realm.candle.where(z); if (!c || c.held || Math.abs(c.x - CAVE.x) > 15 || c.y > CAVE.y + 3 || c.y < CAVE.y - 7) { z.melt = 0; return; }
    if (!z.melt) W.log('The ice at the back of the cave starts to melt.', 'c-acc'); z.melt = (z.melt || 0) + dt; if ((z.dripT = (z.dripT || 0) - dt) <= 0) { z.dripT = 0.25; W.fx.bits(z, CAVE.x + Math.round((Math.random() - 0.5) * 12), CAVE.y - 7, { n: 2, glyphs: "',", colors: ['#cfe8ff'], speed: 5, life: 0.7, up: -4 }); }
    if (z.melt >= SLIP) { d.slipper = true; openCave(z); W.log('The slipper comes loose from the ice and slides down the wall in a trickle of water.', 'c-good'); console.log('[ice] the slipper is out'); }
  }
  function openCave(z) {   // a hollow where it was, and it on the floor below
    z.caveOpen = true; const t = z.resolveTile(GL.hollow); const tiles = []; for (let j = -12; j <= -7; j++) for (let i = -8; i <= 8; i++) if (z.tileAt(CAVE.x + i, CAVE.y + j).slipper) tiles.push([CAVE.x + i, CAVE.y + j]);
    for (const [x, y] of tiles) z.cells[y * z.w + x] = t; z.invalidate(); if (!G.state.everHad.lordslipper2) z.spawn({ kind: 'pickup', id: 'ice:slipper', x: CAVE.x, y: CAVE.y - 4, item: 'lordslipper2', text: 'A slipper for the right foot, soaking wet.' });
  }
  function plainFrame(z, dt) {
    rush(z);
    caveFrame(z, dt);
    if (I.plainLife) I.plainLife(z, dt); const p = z.player; if (G.flag('twYetiFur') || p.y >= GL.lip - 3 || z.dying) return;
    W.logOnce('ice:wind', 'The wind comes straight off the ice and goes right through your coat. You\'d need a coat made of something that grew on an animal.', 'c-warn'); for (z.blown = (z.blown || 0) + dt * 40; z.blown >= 1; z.blown--) if (!z.tileSolid(p.x, p.y + 1) && !z.entityAt(p.x, p.y + 1, (e) => e.solid)) nudge(z, p.x, p.y + 1);   // not W.knock: boots and a brass helmet stop that, and nothing stops this
    if (p.y < GL.lip - 6) { const c = G.realm.freeNear(z, p.x, GL.lip - 2); if (c) W.teleport(c.x, c.y); }
  }

  // ---------------------------------------------------------------- the penguins' hole (tw_ice5)
  // On the far snow of the glacier there's a hole, and the penguins queue for it. It goes down a long way, and so do you: the
  // ice carries you, you steer, and `up` only slows you. Icicles stick in from the sides, by turns. The penguins in front know the
  // way. Two thirds down it forks: they go right, all but one, and the narrow side has the pink plate at the end of it.
  const CH = I.chute = { w: 104, h: 236, speed: 17, from: 14, fork: 128, join: 206, hole: { x: 358, y: 104 }, icicles: [] };
  CH.mid = (y) => 52 + Math.round(15 * Math.sin(y / 27) * Math.min(1, y / 40)); const FK = (y) => Math.max(0, Math.min(1, (y - CH.fork) / 22));
  for (let k = 0, y = 34; y < CH.fork - 8; k++, y += 16) CH.icicles.push({ y, side: k % 2 ? 1 : -1 });
  for (let k = 0, y = CH.fork + 30; y < CH.join - 10; k++, y += 15) CH.icicles.push({ y, side: k % 2 ? 1 : -1, right: true }, { y: y + 6, side: k % 2 ? -1 : 1, left: true });
  // the two sides of it at a row: [x, half width] of each way there is
  CH.ways = (y) => { const m = CH.mid(y), k = FK(y); return y < CH.fork ? [[m, 14]] : [[Math.round(m - 21 * k - 2), Math.round(12 - 5 * k)], [Math.round(m + 15 * k + 2), 12]]; };
  CH.lane = (y, left) => { const w = CH.ways(y), v = w[left || w.length < 2 ? 0 : 1], q = CH.icicles.find((o) => Math.abs(o.y - y) < 7 && (w.length < 2 ? !o.left && !o.right : left ? o.left : o.right)); return v[0] - (q ? q.side * v[1] * 0.52 : 0); };
  CH.left = { x: CH.ways(CH.join - 1)[0][0], y: CH.join }; CH.right = { x: CH.ways(CH.join - 1)[1][0], y: CH.join };
  function chute() {
    const Z = zone(CH.w, CH.h, 6741), { T, put, box } = Z, exit = (z) => { if (z.falling) return; W.goto('tw_ice', CH.hole.x - 9, CH.hole.y + 3); };
    const wall = (x, y, d) => { const k = y / CH.h, c = lerp([58, 104, 158], [34, 22, 70], k), l = d < 2 ? 1.9 : Math.max(0.3, 1.1 - d * 0.045); return T(d < 1 ? '▒' : (x * 2 + y * 3) % 17 === 0 ? '╱' : ' ', d < 1 ? '#e8f6ff' : '#5f86ac', Object.assign({ name: 'the side of the hole', bg: hexOf(c.map((v) => Math.min(235, v * l))), desc: 'The side of the hole, worn smooth by all the penguins going down it.' }, SOLID)); };
    for (let y = 0; y < CH.h; y++) { const ws = y < CH.join ? CH.ways(y) : []; for (let x = 0; x < CH.w; x++) {
      const e = ws.reduce((m, [a, b]) => Math.min(m, Math.abs(x - a) - b), 99); if (e > 0 || y < 3) { put(x, y, wall(x, y, y < 3 ? 6 : e - 1)); continue; }
      const k = y / CH.h, u = Math.max(0, 1 + e / 14), c = lerp(lerp([150, 206, 236], [150, 120, 214], k), lerp([70, 128, 178], [66, 48, 128], k), Math.min(1, u)); put(x, y, T((x * 7 + (y >> 2) * 5) % 23 === 0 ? '│' : (x * 5 + (y >> 2) * 3) % 31 === 0 ? '╎' : ' ', '#f0faff', { name: 'the slide', slide: true, firm: true, bg: hexOf(c.map((v) => v * 0.62)), desc: 'The slide is as smooth as a plate, and it goes down.' }));
    } }
    for (const q of CH.icicles) { const w = CH.ways(q.y), v = q.left ? w[0] : w[w.length - 1], n = v[1]; for (let j = -1; j <= 1; j++) for (let i = -2; i < n - Math.abs(j) * 2; i++) { const x = v[0] + q.side * (n - i); put(x, q.y + j, T(i === n - Math.abs(j) * 2 - 1 ? (q.side < 0 ? '►' : '◄') : j < 0 ? '▀' : j ? '▄' : '█', j < 0 ? '#ffffff' : '#a8d8ff', Object.assign({ name: 'an icicle', bg: '#3f78b0', desc: 'An icicle growing in from the side of the hole. The top of it has been polished.' }, SOLID))); } }
    // the snow at the bottom of each way, and steps out of it
    const pit = (cx, hw, y0, hh) => { for (let y = -1; y <= hh * 2; y++) for (let x = -hw - 2; x <= hw + 2; x++) { const d = Math.hypot(x / hw, (y - hh + 1) / hh); if (y < 1 ? Math.abs(x) <= 7 : d <= 1.05) put(cx + x, y0 + y, T(d < 0.4 ? '*' : d < 0.8 ? '░' : '·', '#ffffff', { name: 'soft snow', snow: true, firm: true, bg: hexOf(lerp([176, 176, 226], [96, 92, 160], d)), desc: 'Soft snow, full of dents where everybody lands.' })); } box(cx + hw - 3, y0 + hh - 2, 5, 3, (i) => T(i % 2 ? '┃' : '│', '#ffffff', { name: 'steps, going up', firm: true, onStep: i > 2 ? exit : undefined, bg: ['#7a86c8', '#6a76b8', '#5a66a8', '#4a5698', '#3a4688'][i], desc: 'Steps going up through the ice to what daylight there is.' })); };
    pit(CH.left.x, 12, CH.join, 6); pit(CH.right.x, 17, CH.join, 9);
    return Z;
  }
  // carried down, a row at a time. What's under each row is stepped on, and nothing you wear stops it (W.knock asks G.knockScale)
  const carryDown = (dx, dy) => { const k = G.knockScale; G.knockScale = () => 1; try { return W.knock(dx, dy, 1 / 3).moved; } finally { G.knockScale = k; } };
  function chuteFrame(z, dt) {
    const p = z.player; if (!z.tileAt(p.x, p.y).slide || z.dying || G.realm.carried(z)) { z.down = 0; return; } z.vy = Math.min(CH.speed, (z.vy || 4) + dt * 14); if (z.bumpT > 0) z.bumpT -= dt;
    for (z.down = (z.down || 0) + dt * z.vy; z.down >= 1; z.down--) {
      if (W.zone !== z || !z.tileAt(p.x, p.y).slide) return; if (carryDown(0, 1)) continue; const way = (d) => { for (let n = 1; n < 30; n++) { if (z.tileSolid(p.x + d * n, p.y)) return 99; if (!z.tileSolid(p.x + d * n, p.y + 1)) return n; } return 99; }, side = way(1) <= way(-1) ? 1 : -1;
      const fresh = !(z.bumpT > 0); z.bumpT = 0.35; if (fresh) { z.vy = 9; z.float(p.x, p.y - 2, 'bonk', '#ffffff', 0.6); W.fx.shake(z, 4, 0.15); W.fx.bits(z, p.x, p.y + 1, { n: 10, glyphs: '◆.', colors: ['#ffffff', '#a8d8ff'], speed: 24, life: 0.4 }); W.hurtPlayer(Math.max(1, Math.round(G.stats().maxHp * 0.03)), 'an icicle'); if (W.zone !== z || z.dying) return; } carryDown(side, 0);
    }
  }
  // four penguins in front of you, on their fronts, and the streaks. The last of them goes the other way
  function chuteFx(z) { W.fx.add(z, { life: 1e9, anywhere: true, draw(pen, t) { const p = z.player, on = z.tileAt(p.x, p.y).slide; if (z.lead == null) z.lead = p.y; z.lead = Math.max(z.lead, p.y);
    [7, 11, 15, 20].forEach((d, k) => { const left = k === 0, y = Math.min(z.lead + d + Math.round(Math.sin(t * 1.7 + k * 2)), CH.join + (left ? 4 : 5 + k * 2)), end = y >= CH.join, x = Math.round(end ? (left ? CH.left.x - 6 : CH.right.x - 9 + k * 5) : (() => { let m = 0; for (let j = -5; j <= 5; j++) m += CH.lane(Math.min(CH.join - 1, y + j), left); return m / 11; })()); (end ? ['.o>', '(_)'] : [' o ', '(_)', ' " ']).forEach((row, j) => Array.from(row).forEach((c, i) => { if (c !== ' ') pen.put(x - 1 + i, y + j, c, [255, 255, 255], [22, 30, 54]); })); });
    if (on) for (let i = 0; i < 18; i++) { const y = p.y + 24 - ((t * 60 + hash(i, 1, 1) * 48) % 48), w = CH.ways(Math.max(0, Math.min(CH.join - 1, Math.round(y)))), v = w[i % w.length], x = v[0] + Math.round((hash(i, Math.floor((t * 60 + hash(i, 1, 1) * 48) / 48), 2) * 2 - 1) * (v[1] - 1)); for (let j = 0; j < 3; j++) if (z.inside(x, Math.round(y) + j) && z.tileAt(x, Math.round(y) + j).slide) pen.put(x, Math.round(y) + j, '│', [226, 244, 255].map((c) => c * (1 - j * 0.25))); } } }); }

  // who and what is in each zone: ice-life.js adds to these
  const PEOPLE = I.PEOPLE = { tw_ice: [], tw_ice1: POSTS.map((q, k) => ({ kind: 'icepost', id: 'ice:post' + k, k, x: at(2, q.x, 0).x, y: at(2, 0, q.y).y })), tw_ice3: [], tw_ice4: [] };
  const base = { realm: 'ice', scale: 3, sky: false, music: 'twilight-glade', ambientColor: '#eef2ff', wakes: true };
  // Z: the drawing, or the function that makes it when it's first wanted
  const reg = (id, name, Z, spawn, more) => { const def = Object.assign({ id, name, map: Z.M && Z.M.rows(), legend: Z.legend, spawn, entries: { door: spawn } }, base, more); G.registerZone(Z.M ? def : G.mapkit.late(def, () => { const q = Z(); return { map: q.M.rows(), legend: q.legend }; })); };
  // something on the shelf of each rift, so that going in isn't only a mistake
  [[2, 'Two pieces of clear ice, set side by side at the back of the shelf like a pair of boots.'], [2, 'Some clear ice, next to a mitten that\'s frozen so hard into the shelf that you can\'t get it out.'], [3, 'Three pieces of clear ice that a penguin has lined up in order of size.']].forEach(([q, text], k) => { const [x0, y0, x1, y1] = GL.rifts[k], c = { x: Math.round((x0 + x1) / 2), y: Math.round((y0 + y1) / 2) }; PEOPLE.tw_ice.push({ kind: 'pickup', id: 'ice:shelf' + k, item: 'iceclear', q, x: c.x - 5, y: c.y, glyph: '◆', color: '#e8f8ff', text }); });
  G.realm.place({ key: 'ice', name: 'the ice palace', zone: 'tw_ice', arrive: { x: 79, y: 170 }, inside: ['tw_ice', 'tw_ice1', 'tw_ice2', 'tw_ice3', 'tw_ice4', 'tw_ice5'] });
  reg('tw_ice5', 'the penguins\' hole', chute, { x: 52, y: 6 }, { ambient: 0.9, noBeetles: true, candle: { kind: 'warmth', paints: true, hand: 14, down: 14, can: (z) => (z.tileAt(z.player.x, z.player.y).slide ? 'You\'re going too fast to put anything down.' : null) }, entities: [], onEnter: (z) => { z.vy = 4; z.lead = null; chuteFx(z); W.logOnce('ice:hole', 'You sit down on the edge of the hole behind a penguin, and the next penguin gives you a push.', 'c-acc'); }, onFrame: chuteFrame });
  reg('tw_ice', 'the glacier', glacier, { x: 79, y: 170 }, { ambient: 0.8, candle: { kind: 'warmth', paints: true, hand: 14, down: 60 }, onFrame: plainFrame, entities: PEOPLE.tw_ice });
  reg('tw_ice2', 'the last stair', lastStair(), LS.spot(0.01), { ambient: 0.86, noBeetles: true, onEnter: (z) => { const c = LS.spot(0.06); G.realm.wakeAt(z, c.x, c.y); I.overhead(z); } });
  reg('tw_ice3', 'the urchins\' store', store(), { x: 13, y: 33 }, { ambient: 0.74, entities: PEOPLE.tw_ice3, onEnter: (z) => { for (const L of I.LANDINGS) if (L.zone === z.id && (z.data.down || {})[L.id]) I.bringDown(z, L, true); } });
  reg('tw_ice4', 'the outside of the tower', outside, { x: 30, y: 138 }, { ambient: 0.86, entities: PEOPLE.tw_ice4, onEnter: windFx, onFrame: outsideFrame });

  G.registerZone({
    id: 'tw_ice1', name: 'the ice palace', realm: 'ice', scale: 3, sky: false, ambient: 0.86, ambientColor: '#f4f6ff', music: 'twilight-glade', map: K.rows(), legend, spawn: FRONT, entries: { door: FRONT, up: at(4, 74, 8), pillars: at(3, 74, 8), store: at(3, 146, 28), lights: at(2, 126, 51), slides: at(1, 74, 3), top: at(0, 74, 50) }, wakes: true, respawn: FRONT,
    candle: { kind: 'warmth', paints: true, hand: 14, down: 14, onTick: (c, dt, z) => I.candleTick(c, dt, z), can: (z) => (z.queen && z.queen.awake ? 'If you put the candle down now, it would go straight through the floor.' : null) }, round: LAMPS.map(([r, x, y]) => { const c = at(r, x, y); return [c.x, c.y]; }),
    look: (z, x, y) => I.look(z, x, y),                                        // for tools/picture.js: clear ice isn't drawn by its tiles
    onEnter(z) { W.fx.clear(z); z.falling = null; z.thin = null; z.holes = []; z.going = []; z.cracks = []; z.postWait = 0; z.beam = { a: 2, b: 3 }; z.wasIn = null; greet(z); z.ride = null; I.wholeLedges(); for (const L of I.LANDINGS) if (L.zone === z.id && (z.data.down || {})[L.id]) I.bringDown(z, L, true); I.fx.floor(z); I.hollowsFx(z); if (I.enterPalace) I.enterPalace(z); },
    camera: (z, x, y) => I.camera(z, x, y), viewIn: (z, x, y) => I.viewIn(z, x, y), entities: PEOPLE.tw_ice1,
    onFrame(z, dt) { floorFrame(z, dt); if (W.zone === z) peekFrame(z, dt); },
  });
})();
