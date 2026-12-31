// Section 5, the wood's half: the crossing (zone tw_far), docs/wiki/72-works-twilight.md "The crossing" and "As built: the crossing".
// You go out with the evening round: twelve beetles in a line with lamps on their backs, from the edge of the twilight wood to the top of a
// hill, and wherever they halt a lamp is hung. This file: the state everybody shares (G.far.s), the ground, the line, the ravens, the way in.
//
// How the ground is laid out (240 x 90), and why anything is where it is: you come in at the bottom, on a bank at the edge of the wood. The
// hill is at the top, against the last of the sunset, with one dark roof on it. Between the two, left to right: a mere, with a long flat way
// round it; old trees, short and close; an open slope with three stone walls across it. Values: low ground is dark and blue, and the
// higher the ground the paler and pinker it is, so the hill is the lightest thing there is and the roof on it the darkest.
(function () {
  const W = G.world, TWL = G.twilight, RL = G.realm, fx = W.fx, AS = W.CELL_ASPECT, NB = '\u00a0', log = (...a) => console.log('[far]', ...a);
  // up: how many beetles are with you (0 to 12); lamps: [[x, y], ...] hung on the crossing; road: it's been walked to the top and is lit for good;
  // hog: the hedgehog is asleep off the road; shop: the far workshop's lamp is lit. Every file of the wood's half uses G.far.s().
  // Only this file: at: [x, y] where the first of the line is, sat: [[x, y], ...] the ones that lost their lamps, way: [[x, y], ...] the ground the first one has walked, a point
  // every few steps: that's the road
  const NEW = { up: 0, lamps: [], road: false, hog: false, shop: false };
  const F = G.far = { s: () => { const h = G.state.hall || {};   /* a save that has never seen the works gets a blank one that isn't kept */ const f = h.far = h.far || {}; for (const k in NEW) if (f[k] === undefined) f[k] = Array.isArray(NEW[k]) ? [] : NEW[k]; return f; } };
  const has = () => !!(G.state && G.state.hall);

  // ================================================================ the ground
  const MW = 240, MH = 90;
  const AT = F.AT = {
    bank: { x: 42, y: 80 }, gap: { x: 42, y: 87 }, top: { x: 146, y: 13 }, gate: { x: 142, y: 6 }, roof: { x: 157, y: 0 },
    mere: { x: 57, y: 45, rx: 41, ry: 19 }, hut: { x: 98, y: 52 }, bench: { x: 214, y: 44 }, first: { x: 50, y: 44 },
  };
  // the roof, against the sky. # is roof, - the edge the light catches; anything else is drawn on the sky behind it
  F.ROOF = ['      ▄▄         ▄▄      ', '      ##         ##      ', '   ▄▄▄##▄▄▄▄▄▄▄▄▄##▄▄▄▄  ', ' ▄-------------------- ▄ '.replace(' ▄ ', '▄ '), '########################', '#########################'];
  const soft = (o) => Object.assign({ tile: '.' }, o), hard = (o) => Object.assign({ tile: '^', solid: true }, o);
  const T = {
    g: soft({ glyphs: NB.repeat(16) + ',\'', color: ['#5d6a8c'], bg: ['#232c42', '#242e44', '#222a40'], name: 'grass', desc: 'Short, wet grass.' }),
    b: soft({ glyphs: NB.repeat(7) + '",\'', color: ['#6d7a9c'], bg: ['#2e3850', '#303a52'], name: 'the bank', desc: 'The wood stops here, and the ground slopes down in front of you.' }),
    // the mere: bands lying the way the light does, and a lit streak where the sky gets at it
    w: hard({ glyphs: NB.repeat(9) + '─', color: ['#3f5c8c'], bg: ['#14213c', '#15233f'], name: 'the mere', water: true, desc: 'Black water, as flat as a table.' }),
    W: hard({ glyphs: NB.repeat(5) + '─', color: ['#8a7ab8'], bg: ['#2b3560', '#2e3966'], name: 'the mere', water: true, desc: 'Dark water with the last of the light on it.' }),
    V: hard({ glyphs: NB.repeat(6) + '─', color: ['#d0a0c0'], bg: ['#4d4678', '#544a7c'], name: 'the mere', water: true, desc: 'Dark water with the last of the light on it.' }),
    s: soft({ glyphs: NB.repeat(12) + '.', color: ['#8088a4'], bg: ['#3a4560', '#3c4762'], name: 'the shore', desc: 'Flat grey sand, packed hard.' }),
    r: soft({ glyphs: '│╵' + NB + '\'', color: ['#8a9a80', '#76866e'], bg: ['#1f2b3a', '#1d2937'], name: 'reeds', desc: 'Tall reeds that lean out of your way.' }),
    // the trees
    f: soft({ glyphs: NB.repeat(9) + ',.', color: ['#4c4a5e'], bg: ['#15182a', '#161a2c'], name: 'the floor of the wood', desc: 'Old, soft leaves.' }),
    p: soft({ glyphs: NB.repeat(6) + '.', color: ['#605a70'], bg: ['#20233a', '#22253c'], name: 'a gap between the trees', desc: 'A gap between the trees, wide enough for two.' }),
    // the slope: strokes lean the way the wind goes
    a: soft({ glyphs: NB.repeat(11) + ',.', color: ['#66749a'], bg: ['#313d58', '#323e5a'], name: 'open grass', desc: 'Grass, combed flat by the wind.' }),
    d: soft({ glyphs: NB.repeat(12) + ',.', color: ['#8084ac'], bg: ['#414b6c', '#434d6e'], name: 'open grass', desc: 'Grass, combed flat by the wind.' }),
    e: soft({ glyphs: NB.repeat(13) + ',\'', color: ['#a294bc'], bg: ['#575a80', '#595c82'], name: 'open grass', desc: 'You can see for miles here, but anything can see you as well.' }),
    h: soft({ glyphs: NB.repeat(10) + '\'', color: ['#c4a4c0'], bg: ['#75688e', '#776a90'], name: 'the hill', desc: 'There\'s still some daylight on the grass up here.' }),
    H: soft({ glyphs: NB.repeat(12) + '\'', color: ['#e0b8c4'], bg: ['#94789a', '#967a9c'], name: 'the hill', desc: 'There\'s still some daylight on the grass up here.' }),
    k: soft({ glyphs: '╲' + NB + NB, color: ['#4c4a70'], bg: ['#3c3c60'], name: 'a fold in the hill', desc: 'A crease in the side of the hill.' }),
    // the hill's own side, too steep to walk
    c: hard({ glyphs: NB + '╷' + NB + '╵' + NB, color: ['#1c1c34'], bg: ['#2b2a48', '#2d2c4a'], low: true, name: 'a steep side', desc: 'This side is too steep to climb.' }),
    m: hard({ glyphs: '▒░▒▒', color: ['#7c82a0'], bg: ['#262b40'], low: true, name: 'a stone wall', desc: 'A dry stone wall, a few hundred years old.' }),
    M: hard({ glyphs: '▄', color: ['#b4b4cc'], bg: ['#4a5478'], low: true, name: 'a stone wall', desc: 'A dry stone wall, a few hundred years old.' }),
    t: soft({ glyphs: '~' + NB + NB, color: ['#6a88b8'], bg: ['#1e3252', '#203454'], name: 'a beck', shallow: true, desc: 'A cold stream, up to your ankles.' }),
    '=': soft({ glyphs: '═', color: ['#a08a78'], bg: ['#4a4250'], name: 'a plank bridge', desc: 'Two planks, each with a line worn down the middle.' }),
    // the sky, over the brow
    1: hard({ glyphs: NB, color: ['#fff'], bg: ['#e08a86'], name: 'the last of the sun', desc: 'The sun went down a while ago, but the sky is still glowing.' }), 2: hard({ glyphs: NB, color: ['#fff'], bg: ['#b8708c'], name: 'the sky', desc: 'Pink, turning purple.' }),
    3: hard({ glyphs: NB, color: ['#fff'], bg: ['#80568a'], name: 'the sky', desc: 'Pink, turning purple.' }), 4: hard({ glyphs: NB.repeat(20) + '·', color: ['#e8dcf0'], bg: ['#524478'], name: 'the sky', desc: 'Purple, turning black.' }), 5: hard({ glyphs: NB.repeat(14) + '·', color: ['#e8dcf0'], bg: ['#352f60'], name: 'the sky', desc: 'Purple, turning black.' }),
    x: hard({ glyphs: NB.repeat(4) + '\'', color: ['#20263c'], bg: ['#0b0e1a', '#0c101c'], name: 'the edge of the wood', desc: 'The edge of the twilight wood. It looks a lot darker from out here.' }),
    '<': soft({ glyphs: '·' + NB, color: ['#8a90b8'], bg: ['#1a2136'], name: 'the way back', desc: 'The twilight wood is that way.', onStep: (z) => (z.t > 0.5 && TWL.out ? TWL.out(z, 'back') : null) }),
    '>': soft({ glyphs: '·' + NB, color: ['#fff0e0'], bg: ['#a4849e'], name: 'the way over the top', desc: 'The road goes over the hill here.', onStep: (z) => F.over(z) }),
  };
  const wob = (x, s) => Math.sin(x / 9 + s) * 0.6 + Math.sin(x / 23 + s * 2.3) * 0.9;

  // Old trees: a round crown lit from the hill's side (up and to the right), its trunk under it, row over row from the back
  function crown(K, legend, cx, foot, rx, ry, seed) {
    const cy = foot - ry - 1, key = (glyph, color, bg) => { const id = glyph + color + bg; let k = crown.keys.get(id); if (!k) { k = String.fromCharCode(0xE400 + crown.keys.size); crown.keys.set(id, k); } legend[k] = legend[k] || hard({ glyph, color, bg, oak: true, name: 'an old tree', desc: 'This tree was here before the road.' }); return k; };
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, a = Math.atan2(dy, dx), edge = 1 + 0.07 * Math.sin(a * 6 + seed) + 0.05 * Math.sin(a * 11 + seed * 2), d = Math.hypot(dx, dy); if (d > edge) continue;
      const lit = dx * 0.55 - dy * 0.95 + 0.28 * Math.sin(x * 0.9 + y * 2.1 + seed), n = fx.hash(x, y, seed | 0), L = lit > 0.62 ? 3 : lit > 0.18 ? 2 : lit > -0.35 ? 1 : 0;
      const rim = d > edge - 0.17 && L >= 2; K.set(x, y, key(n < 0.16 ? '\'' : n < 0.28 ? ',' : n < 0.36 ? '"' : rim ? '\'' : NB, ['#2a3450', '#3f5070', '#6a80a0', '#a8a4c0'][L], ['#0e1424', '#17213a', '#243352', '#3a4a6c'][L]));
    }
    const w = rx > 6 ? 1 : 0; for (let i = -w; i <= w; i++) for (let j = 0; j < 2; j++) K.set(cx + i, foot - j, key(i < 0 ? '▐' : i > 0 ? '▌' : '█', '#2c2838', j ? '#0b0f1c' : '#10142a'));
  }
  crown.keys = new Map();

  function build() {
    const K = G.mapkit.grid(MW, MH, 'g', 7201), legend = Object.assign({}, T), r = K.r;
    const blob = (cx, cy, rx, ry, ch, rough = 0.06, seed = 1, pred) => { for (let y = Math.floor(cy - ry * 1.3); y <= cy + ry * 1.3; y++) for (let x = Math.floor(cx - rx * 1.3); x <= cx + rx * 1.3; x++) { const a = Math.atan2((y - cy) / ry, (x - cx) / rx), k = 1 + rough * (Math.sin(a * 5 + seed) + Math.sin(a * 9 + seed * 3) * 0.6); if (K.in(x, y) && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= k * k && (!pred || pred(K.get(x, y)))) K.set(x, y, ch); } };
    const way = (pts, w, ch, over) => { for (let n = 0; n + 1 < pts.length; n++) { const [ax, ay] = pts[n], [bx, by] = pts[n + 1], L = Math.ceil(Math.hypot(bx - ax, (by - ay) * AS)); for (let s = 0; s <= L; s++) { const x = ax + (bx - ax) * s / L, y = ay + (by - ay) * s / L; for (let j = -Math.ceil(w / AS); j <= w / AS; j++) for (let i = -w; i <= w; i++) if (Math.hypot(i, j * AS) <= w + 0.3) { const X = Math.round(x + i), Y = Math.round(y + j); if (K.in(X, Y) && (!over || over(K.get(X, Y)))) K.set(X, Y, ch); } } } };

    // -- how high the ground is: the slope climbs from the bottom right corner up to the hill. Bands of it, their edges wandering
    const high = (x, y) => { const t = 1 - Math.exp(-Math.max(0, x - 126) / 34), up = (90 - y) / 90; const hill = Math.max(0, 1 - Math.hypot((x - 156) / 84, (y - 4) / 29)); return t * (0.18 + up * 0.62) + hill * 0.95 + (Math.sin(x / 17 + y / 9) + Math.sin(x / 7 - y / 5)) * 0.022; };
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const q = high(x, y); if (q > 0.16) K.set(x, y, q < 0.36 ? 'a' : q < 0.56 ? 'd' : q < 0.76 ? 'e' : q < 1.0 ? 'h' : 'H'); }
    // -- the sky over the brow of the hill, and dark woods along the rest of the top
    const brow = (x) => 10 - 5.4 * Math.max(0, 1 - ((x - 150) / 62) ** 2) + Math.sin(x / 11) * 0.5;
    for (let x = 0; x < MW; x++) { const b = Math.round(brow(x)); for (let y = 0; y < b; y++) { const k = (b - y) + Math.abs(x - 150) / 26; K.set(x, y, k < 2 ? '1' : k < 3.6 ? '2' : k < 5.4 ? '3' : k < 7.6 ? '4' : '5'); } }

    // -- the mere, in its flat shore
    const Q = AT.mere; blob(Q.x - 2, Q.y, Q.rx + 9, Q.ry + 5, 's', 0.06, 2, (c) => c === 'g'); blob(Q.x, Q.y, Q.rx, Q.ry, 'w', 0.07, 5); blob(Q.x + 20, Q.y - 13, 22, 8, 'w', 0.08, 1, (c) => 'sg'.includes(c)); blob(Q.x - 14, Q.y + 13, 20, 7, 'w', 0.08, 4, (c) => 'sg'.includes(c));
    for (let y = Q.y - Q.ry - 1; y <= Q.y + Q.ry + 1; y++) for (let x = Q.x - Q.rx - 3; x <= Q.x + Q.rx + 3; x++) if (K.get(x, y) === 'w') { const v = Math.sin(y * 1.9) * 0.35 + Math.sin(x / 13 + y * 0.8) * 0.4 - (y - Q.y + 12) / 11 - Math.abs(x - Q.x - 10) / 60; if (v > 0.55) K.set(x, y, 'V'); else if (v > -0.15) K.set(x, y, 'W'); }
    const reeds = (cx, cy, rx, ry, s) => blob(cx, cy, rx, ry, 'r', 0.12, s, (c) => 'swW'.includes(c));
    reeds(26, 60, 7, 3.4, 1); reeds(93, 53, 5, 5, 2); reeds(22, 34, 6, 3, 3); reeds(88, 26, 9, 2.4, 4); reeds(62, 63, 9, 2, 6); reeds(56, 27, 6, 2, 8);
    // the spit, and the first lantern on the end of it
    way([[14, 50], [27, 47], [38, 48], [47, 45]], 2.6, 's', (c) => 'wWVr'.includes(c)); blob(AT.first.x, AT.first.y, 6, 2.6, 's', 0.08, 3, (c) => 'wWV'.includes(c));

    // -- the old trees: a belt from the wood up to the foot of the hill, with one way in from the bank and three gaps in its side
    const T1 = [[72, 79], [86, 73], [95, 66], [107, 63], [121, 61], [127, 53], [118, 47], [114, 39], [126, 33], [138, 28], [147, 23]], T2 = [[107, 63], [101, 57], [97, 52], [92, 45]], T3 = [[127, 53], [137, 48], [150, 46]], T4 = [[72, 79], [92, 81], [112, 78], [130, 79], [152, 78]];
    const wood = new Set(), inWood = (x, y) => { const c = 114 + (60 - y) * 0.36 + wob(y * 4, 2) * 2, h = y > 76 ? 31 - (y - 76) * 0.3 : y > 34 ? 31 : 31 - (34 - y) * 2.4; return y > 25 && Math.abs(x - c) < h; };
    for (let y = 26; y < MH; y++) for (let x = 0; x < MW; x++) if (inWood(x, y) && !'sw'.includes(K.get(x, y))) { K.set(x, y, 'f'); wood.add(y * MW + x); }
    const near = (P, x, y) => { let d = 1e9; for (let n = 0; n + 1 < P.length; n++) { const [ax, ay] = P[n], [bx, by] = P[n + 1], vx = bx - ax, vy = (by - ay) * AS, k = G.clamp(((x - ax) * vx + (y - ay) * AS * vy) / (vx * vx + vy * vy), 0, 1); d = Math.min(d, Math.hypot(x - ax - vx * k, (y - ay) * AS - vy * k)); } return d; };
    const lane = (x, y) => Math.min(near(T1, x, y), near(T2, x, y), near(T3, x, y), near(T4, x, y));
    for (const i of wood) { const x = i % MW, y = (i - x) / MW, d = lane(x, y); if (d < 4) K.set(x, y, 'p'); }
    blob(AT.hut.x, AT.hut.y, 11, 4.4, 'p', 0.05, 4, (c) => 'fp'.includes(c));
    const free = (X, Y, rx, ry) => { if (Y < MH && !wood.has(Y * MW + X)) return false; for (let j = 0; j <= ry * 2 + 2; j++) for (let i = -Math.ceil(rx); i <= rx; i++) if (Math.hypot(i / (rx + 0.5), (j - ry - 1) / (ry + 1.4)) < 1 && Y - j < MH && (lane(X + i, Y - j) < 3.4 || 'swWV='.includes(K.get(X + i, Y - j)) || Math.hypot((X + i - AT.hut.x) / 10.5, (Y - j - AT.hut.y) / 4) < 1)) return false; return true; };
    const stood = []; for (const rx of [9, 7, 5.4, 4]) { const ry = rx * 0.44; for (let foot = 30; foot < MH + 5; foot++) for (let x = 62 + Math.floor(r() * 9); x < 172; x += 2) { if (stood.some((q) => Math.abs(q.X - x) < (q.rx + rx) * 0.84 && Math.abs(foot - q.foot) < 1.2 + (q.rx + rx) * 0.24) || !free(x, foot, rx, ry)) continue; stood.push({ X: x, foot, rx, ry }); } }
    // -- the wood you come out of, along the bottom, and the bank in front of it
    for (let x = 0; x < MW; x++) { const e = 86 + wob(x * 3, 5) + (x > 25 && x < 62 ? 1 : 0); for (let y = 0; y < MH; y++) if (y >= e) K.set(x, y, 'x'); }
    blob(AT.bank.x, 81, 30, 5, 'b', 0.05, 1, (c) => c === 'g' || c === 'x'); K.rect(37, 86, 47, 88, 'b'); K.rect(37, 89, 47, 89, '<');
    // both sides are shut as well
    for (let y = 0; y < MH; y++) { const l = 2 + Math.round(wob(y * 4, 1)), q = MW - 3 - Math.round(wob(y * 4, 7)); if (y > brow(0)) for (let x = 0; x <= l; x++) K.set(x, y, 'x'); if (y > brow(MW - 1)) for (let x = q; x < MW; x++) K.set(x, y, 'x'); }

    for (let y = 9; y < 34; y++) for (let x = 0; x < 60; x++) { const e = 21 + wob(x * 2, 3) - Math.max(0, x - 6) * 0.32; if (y < e && K.get(x, y) === 'g') K.set(x, y, 'x'); }

    // both woods are the same trees; the one you came out of only shows its front row
    const edge = (X, foot, rx, ry) => { if (foot < MH && K.get(X, foot) !== 'x') return false; if (foot > 60 && X > 26 - rx && X < 58 + rx) return false; for (let i = -rx; i <= rx; i += 2) if (lane(X + i, foot - ry * 2) < 4 || 'swW'.includes(K.get(Math.round(X + i), Math.round(foot - ry * 2 - 1)) || '-')) return false; return !stood.some((q) => Math.abs(q.X - X) < (q.rx + rx) * 0.8 && Math.abs(foot - q.foot) < 1.2 + (q.rx + rx) * 0.22); };
    for (const rx of [8, 6.4, 5]) for (const [x0, x1, y0, y1] of [[0, MW, 86, 95], [0, 60, 12, 26]]) for (let foot = y0; foot < y1; foot++) for (let x = x0 + Math.floor(r() * 6); x < x1; x += 2) if (edge(x, foot, rx, rx * 0.44)) stood.push({ X: x, foot, rx, ry: rx * 0.44 });
    stood.sort((a, b) => a.foot - b.foot); for (const q of stood) crown(K, legend, q.X, q.foot, q.rx, q.ry, q.foot * 7 + q.X);
    K.rect(37, 86, 47, 88, 'b'); K.rect(37, 89, 47, 89, '<');

    // -- three stone walls across the slope, each with one gap, and the hill's own steep side
    const wall = (pts, gap) => { for (let n = 0; n + 1 < pts.length; n++) { const [ax, ay] = pts[n], [bx, by] = pts[n + 1]; for (let x = ax; x <= bx; x++) { if (gap && x >= gap[0] && x <= gap[1]) continue; const y = Math.round(ay + (by - ay) * (x - ax) / (bx - ax) + Math.sin(x / 6) * 0.4); K.set(x, y - 1, 'M'); K.set(x, y, 'm'); } } };
    wall([[146, 70], [170, 68], [205, 71], [237, 69]], [216, 226]); wall([[151, 54], [180, 53], [210, 57], [237, 55]], [166, 176]); wall([[152, 38], [178, 36], [204, 39], [237, 37]], [199, 209]);
    const steep = (x0, x1, y0, y1, s) => { for (let x = x0; x <= x1; x++) { const t = Math.sqrt(Math.min(1, Math.min(x - x0 + 1, x1 - x + 1) / 14)), y = y0 + (y1 - y0) * (x - x0) / (x1 - x0) + wob(x * 2, s); for (let j = 0; j < Math.max(1, Math.round(3 * t)); j++) K.set(x, Math.round(y + j), 'c'); } };
    steep(119, 141, 22, 23, 1); steep(158, 200, 23, 25, 4);

    // -- the beck, out of the hill to the mere, and two planks over it
    way([[128, 17], [116, 18], [106, 23], [100, 31], [97, 42]], 1.5, 't', (c) => !'wWV'.includes(c));
    for (let x = 106; x <= 114; x++) for (let y = 18; y <= 22; y++) if (K.get(x, y) === 't' && Math.abs((y - 20.5) * 1.6 + (x - 110) * 0.25) < 2.2) K.set(x, y, '=');

    // -- the roof on the hill, and the way over the top beside it
    for (let x = AT.gate.x - 6; x <= AT.gate.x + 6; x++) { const b = Math.round(brow(x)); K.set(x, b, '>'); K.set(x, b + 1, '>'); for (let y = b + 2; y < b + 5; y++) if ('12345'.includes(K.get(x, y))) K.set(x, y, 'h'); }
    const roof = (c, bg, o) => Object.assign(hard({ glyph: c, color: '#171226', bg, roof: true, name: 'a dark roof', desc: 'A long low building with a lot of chimneys for its size, and no lights on anywhere.' }), o), SKY = { 1: '#e08a86', 2: '#b8708c', 3: '#80568a', 4: '#524478', 5: '#352f60' };
    F.ROOF.forEach((row, j) => Array.from(row).forEach((c, i) => { if (c === ' ') return; const x = AT.roof.x + i, y = AT.roof.y + j, key = String.fromCharCode(0xE300 + j * 40 + i); legend[key] = c === '#' ? roof(NB, '#171226') : c === '-' ? roof('▔', '#171226', { color: '#4a3a5c' }) : roof(c, SKY[K.get(x, y)] || '#94789a'); K.set(x, y, key); }));

    // -- what the ground looks like once the round has been over it: every open tile has a trodden one
    F.TROD = {}; const mix = (a, b, k) => { const p = W.rgb(a), q = W.rgb(b); return W.hex(...p.map((v, n) => v + (q[n] - v) * k)); };
    Object.keys(T).filter((c) => !T[c].solid && !'<>'.includes(c)).forEach((c, n) => { const t = T[c], key = String.fromCharCode(0xE200 + n); F.TROD[c] = key; legend[key] = Object.assign({}, t, { glyphs: c === '=' ? '═' : NB + NB + '·' + NB, color: [mix(t.bg[0], '#f0d0a0', 0.5)], bg: t.bg.map((b) => mix(b, '#a08a80', c === '=' ? 0.1 : 0.3)), name: c === '=' ? t.name : 'the road', desc: c === '=' ? t.desc : 'A road made by a dozen beetles walking over the grass.' }); });
    return { map: K.rows(), legend };
  }

  // ================================================================ finding the way
  // What a cell costs the beetles to cross, and how quick they are on it. The mere's shore is easy and long, the wood short and full of
  // roots, the slope quick. Beside anything solid costs more, so that the line keeps clear of trees and walls where there's room.
  const COST = { s: 0.85, f: 1.8, t: 1.8, r: 2.2, '=': 0.8 }, FEET = { s: 1, f: 0.7, p: 0.82, t: 0.6, r: 0.6, a: 1.3, d: 1.35, e: 1.4, h: 1.2, H: 1.2, k: 1.1 };
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, (ay - by) * AS), ground = (z, x, y) => { x = Math.round(x); y = Math.round(y); return (z.def.map[y] && z.def.map[y][x]) || 'g'; };
  const solidAt = (z, x, y) => { x = Math.round(x); y = Math.round(y); return !z.inside(x, y) || z._nav[y * z.w + x] === 0; };
  function nav(z) {
    const w = z.w, h = z.h, S = new Uint8Array(w * h), C = z._nav = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) S[y * w + x] = z.tileSolid(x, y) || '<>'.includes(z.def.map[y][x]) ? 1 : 0;
    for (const e of z.entities) if (e.solid && !e.dead && e.kind !== 'enemy') for (const c of e.sprite && e.footprint ? W.spriteCells(e) : [e]) if (z.inside(c.x, c.y)) S[c.y * w + c.x] = 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (S[i]) continue; let near = 0; for (let j = -1; j <= 1; j++) for (let k = -3; k <= 3; k++) if (x + k < 0 || y + j < 0 || x + k >= w || y + j >= h || S[i + j * w + k]) near = Math.max(near, Math.abs(k) <= 1 ? 2 : 1); C[i] = Math.round(10 * (COST[z.def.map[y][x]] || 1) + near * 9); }
    F.pockets(z, S);
  }
  // Gaps between trees that nobody can get into, you or they: off the map of where they walk, or one that sat down in there could never be fetched
  F.pockets = (z, S) => { const w = z.w, C = z._nav, got = new Uint8Array(C.length), Q = [AT.bank.y * w + AT.bank.x]; got[Q[0]] = 1; for (let k = 0; k < Q.length; k++) for (const d of [1, -1, w, -w]) { const n = Q[k] + d; if (n >= 0 && n < C.length && !got[n] && !S[n]) { got[n] = 1; Q.push(n); } } for (let i = 0; i < C.length; i++) if (!got[i]) C[i] = 0; };
  // the best way from one cell to another, as cells, or null
  const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, AS], [0, -1, AS], [1, 1, Math.hypot(1, AS)], [1, -1, Math.hypot(1, AS)], [-1, 1, Math.hypot(1, AS)], [-1, -1, Math.hypot(1, AS)]];
  function route(z, ax, ay, bx, by) {
    ax = Math.round(ax); ay = Math.round(ay); bx = Math.round(bx); by = Math.round(by); const w = z.w, C = z._nav, a = ay * w + ax, b = by * w + bx; if (!C[a] || !C[b]) return null; if (a === b) return [[ax, ay]];
    const far = z._farD || (z._farD = new Int32Array(w * z.h)), from = z._farF || (z._farF = new Int32Array(w * z.h)); far.fill(1e9); from.fill(-1); const B = [[b]]; far[b] = 0;
    for (let v = 0; v < B.length; v++) if (B[v]) for (const i of B[v]) {
      if (far[i] !== v) continue; if (i === a) { v = B.length; break; } const x = i % w, y = (i - x) / w;
      for (const [dx, dy, m] of STEPS) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= z.h) continue; const n = Y * w + X; if (!C[n] || (dx && dy && (!C[n - dx] || !C[i + dx]))) continue; const u = v + Math.max(1, Math.round(C[n] * m)); if (u < far[n]) { far[n] = u; from[n] = i; (B[u] = B[u] || []).push(n); } }
    }
    if (from[a] < 0) return null; const P = []; for (let i = a; i >= 0; i = from[i]) { P.push([i % w, Math.floor(i / w)]); if (i === b) break; } return P;
  }
  const openBy = (z, x, y, r = 12) => { x = Math.round(x); y = Math.round(y); let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r * 2; i <= r * 2; i++) { const X = x + i, Y = y + j; if (!z.inside(X, Y) || !z._nav[Y * z.w + X]) continue; const d = Math.hypot(i, j * AS) + (z._nav[Y * z.w + X] > 18 ? 1.5 : 0); if (d < bd) { bd = d; best = [X, Y]; } } return best; };

  // ================================================================ the line
  // The first one walks; everybody else walks exactly where it walked, GAP behind the one in front. So the line goes round a corner and
  // through a gap as one thing. Distances are in columns (a row counts AS of them).
  F.COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const N = F.N = 12, K = F.K = { GAP: 6.6, CLOSE: 5, PACE: 6.8, HURRY: 2.5, BRISK: 1.45 /* nothing after them, and you're well ahead */, LEAD: 15, EAR: 100, WITH: 34, NEAR: 20, SPACE: 20, REACH: 36, STILL: 0.9, HANG: 1.6, FLY: 24, FETCH: 5, MOST: 40 };
  const lampNear = (x, y) => F.s().lamps.reduce((d, l) => Math.min(d, dist(l[0], l[1], x, y)), dist(x, y, AT.gap.x, AT.gap.y));   // the edge of the wood counts as one
  const spot = (T0, d) => { const P = T0.P; if (d <= P[0][2]) return [P[0][0], P[0][1]]; let lo = 0, hi = P.length - 1; if (d >= P[hi][2]) return [P[hi][0], P[hi][1]]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m][2] <= d) lo = m; else hi = m; } const a = P[lo], b = P[hi], k = (d - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  const lay = (T0, x, y) => { const P = T0.P, q = P[P.length - 1], d = dist(q[0], q[1], x, y); if (d < 0.05) return; P.push([x, y, q[2] + d]); if (P.length > 700) P.splice(0, 200); };
  F.line = () => (W.zone && W.zone.id === 'tw_far' && W.zone._far) || null;

  // the round as it stands when you come in: where it was left, with the way it came by behind it
  function muster(z) {
    const s = F.s(), from = [AT.gap.x, AT.gap.y], R = z._far = { T: { P: [[from[0], from[1] + 60, 0]] }, B: [], ang: -Math.PI / 2, idle: 0, face: [0, -1], still: 0, hang: null, path: null, pi: 0, plan: 0, gap: K.GAP, v: 0, t: 0 };
    if (s.at) { const P = (s.way || [from]).slice(-24).concat([s.at]); for (let n = 0; n + 1 < P.length; n++) for (const [x, y] of route(z, P[n][0], P[n][1], P[n + 1][0], P[n + 1][1]) || [P[n + 1]]) lay(R.T, x, y); }
    else lay(R.T, from[0], from[1]);
    const H = R.T.P[R.T.P.length - 1]; R.x = H[0]; R.y = H[1]; R.goal = [R.x, R.y];
    const down = s.sat || (s.sat = []); for (let k = 0; k < N; k++) { const q = down[k - (N - down.length)], b = { k, d: H[2] - 2 - k * K.GAP, v: 0, st: q ? 'sat' : 'line' }; if (q) { b.x = q[0]; b.y = q[1]; stand(z, b); } R.B.push(b); }
    if (s.road) { R.T.P = [[from[0], from[1], 0]]; for (const [x, y] of F.road()) lay(R.T, x, y); R.end = R.T.P[R.T.P.length - 1][2]; R.B.forEach((b) => { b.st = 'line'; b.x = from[0]; b.y = from[1]; }); return R; }
    s.up = N - down.length; return R;
  }
  // the road so far, a point every few steps
  const mark = (R, sure) => { const s = F.s(), Y = s.way = s.way || [[AT.gap.x, AT.gap.y]], q = Y[Y.length - 1], x = Math.round(R.x), y = Math.round(R.y); if (dist(q[0], q[1], x, y) >= (sure ? 0.5 : 5)) Y.push([x, y]); };
  // the same without the bits where they went somewhere and came back: for a walk along it
  F.road = () => { const Y = F.s().way || [], P = []; for (const q of Y) { const k = P.findIndex((o) => dist(o[0], o[1], q[0], q[1]) < 4); if (k >= 0) P.length = k + 1; else P.push(q); } return P; };
  const keep = (R) => { const s = F.s(); if (s.road) return; mark(R); s.at = [Math.round(R.x), Math.round(R.y)]; s.sat = R.B.filter((b) => b.st === 'sat').map((b) => [Math.round(b.x), Math.round(b.y)]); s.up = N - s.sat.length; };
  const sitting = (R) => R.B.filter((b) => b.st === 'sat');

  // where they're going: a little way ahead of you, the way you're facing. While something is after them, or while you've gone back
  // for one that's sitting down, they stay where they are
  function goal(z, R) {
    const p = z.player, d = dist(p.x, p.y, R.x, R.y), s = F.s(); R.why = '';
    if (!R.B.some((b) => b.st === 'line')) { R.why = 'nobody'; return null; }
    if (R.out && !R.ready) return R.out;
    if (R.wait) { R.why = 'you'; return null; }
    if (R.under) { R.why = 'ravens'; return null; }
    if (d <= K.EAR) R.met = true; else if (!R.met) { R.why = 'far'; return null; }   // you've come in a long way behind them: they stay by their lamp till you catch up. Once you've been with them they come after you, however far you run
    const back = sitting(R).some((b) => { const vx = b.x - p.x, vy = (b.y - p.y) * AS, m = Math.hypot(vx, vy); return (R.still < 0.5 && d > 8 && (vx * R.face[0] + vy * R.face[1] * AS) / (m * Math.hypot(R.face[0], R.face[1] * AS)) > 0.75 && m > dist(p.x, p.y, R.x, R.y) * 0.2 && dist(b.x, b.y, R.x, R.y) > 10); });
    if (back) { R.why = 'fetching'; return null; }
    if (d > K.WITH) { if (sitting(R).some((b) => dist(b.x, b.y, p.x, p.y) < K.NEAR)) { R.why = 'fetching'; return null; } return openBy(z, p.x, p.y); }
    // straight on from you until something's in the way
    const m = Math.hypot(R.face[0], R.face[1] * AS); let gx = p.x, gy = p.y; for (let k = 1; k <= K.LEAD; k++) { const x = p.x + R.face[0] * k / m, y = p.y + R.face[1] * k / m; if (solidAt(z, x, y)) break; gx = x; gy = y; }
    return openBy(z, gx, gy, 5);
  }
  function walk(z, R, dt) {
    const p = z.player, s = F.s();
    if (R.px == null) { R.px = p.x; R.py = p.y; } if (p.x !== R.px || p.y !== R.py) { R.face = [Math.sign(p.x - R.px), Math.sign(p.y - R.py)]; R.px = p.x; R.py = p.y; R.still = 0; R.wait = false; } else R.still += dt;
    // hanging a lamp: they stand still for it
    if (R.hang) { R.v = 0; if ((R.hang.t += dt) >= K.HANG) { hangLamp(z, R); R.hang = null; } return; }
    if ((R.plan -= dt) <= 0) {
      R.plan = 0.25; const g = goal(z, R);
      if (!g) { R.path = null; R.goal = null; } else if (!R.path || !R.goal || dist(g[0], g[1], R.goal[0], R.goal[1]) > 2.5) { R.goal = g; R.path = route(z, R.x, R.y, g[0], g[1]); if (!R.path) { const q = openBy(z, R.x, R.y, 4); if (q) { R.x = q[0]; R.y = q[1]; } } R.pi = 0; }
    }
    const P = R.path; let want = 0; R.clear = sitting(R).length || z.entities.some((e) => e.enemy === 'farraven' && !e.dead && e.st !== 'perch') ? 0 : (R.clear || 0) + dt;
    if (P && P.length) {
      for (let k = Math.min(P.length - 1, R.pi + 12); k >= R.pi; k--) if (dist(P[k][0], P[k][1], R.x, R.y) < 2.4) { R.pi = Math.min(P.length - 1, k + 1); break; }   // it cuts corners, so it may be past the cell it was told to go to
      if (dist(P[R.pi][0], P[R.pi][1], R.x, R.y) > 7) { R.path = null; R.goal = null; R.plan = 0; return; }   // off its own path (it cut a corner, or was sent somewhere else halfway): look again from here
      const end = P[P.length - 1], left = dist(end[0], end[1], R.x, R.y);
      if (left > 1.6) want = K.PACE * (FEET[ground(z, R.x, R.y)] || 1) * (dist(p.x, p.y, R.x, R.y) > 26 ? K.HURRY : R.clear > 1.5 && dist(p.x, p.y, R.x, R.y) > 12 ? K.BRISK : 1) * Math.min(1, 0.35 + left / 6);
    }
    // the end of the light: they won't go on without another lamp behind them
    const lit = lampNear(R.x, R.y); if (want && lit >= K.REACH && !s.road && s.lamps.length < K.MOST) { R.hang = { t: 0 }; return; }
    R.v += Math.max(-dt * 30, Math.min(dt * 18, want - R.v));
    if (R.v > 0.05 && P) {
      R.idle = 0; let aim = P[R.pi]; for (let k = Math.min(P.length - 1, R.pi + 5); k > R.pi; k--) if (clear(z, R.x, R.y, P[k][0], P[k][1])) { aim = P[k]; break; }
      const to = Math.atan2((aim[1] - R.y) * AS, aim[0] - R.x); let turn = to - R.ang; while (turn > Math.PI) turn -= Math.PI * 2; while (turn < -Math.PI) turn += Math.PI * 2;
      R.ang += Math.max(-dt * 6, Math.min(dt * 6, turn)); const go = R.v * dt * Math.max(0.12, Math.cos(Math.min(1.5, Math.abs(turn))));   // slow into a sharp turn, or it goes round and round the place it's making for
      let nx = R.x + Math.cos(R.ang) * go, ny = R.y + Math.sin(R.ang) * go / AS;
      if (solidAt(z, nx, ny)) {   // a corner in the way: go along the path itself, one cell at a time, till it's round
        let j = 0, best = 1e9; for (let k = 0; k <= R.pi; k++) { const q = dist(P[k][0], P[k][1], R.x, R.y); if (q <= best) { best = q; j = k; } } if (best < 0.3 && j < P.length - 1) j++;
        const c = P[j], q = dist(c[0], c[1], R.x, R.y), m = Math.min(q, R.v * dt); R.ang = Math.atan2((c[1] - R.y) * AS, c[0] - R.x); nx = R.x + (c[0] - R.x) * (q ? m / q : 1); ny = R.y + (c[1] - R.y) * (q ? m / q : 1);
      }
      R.x = nx; R.y = ny; lay(R.T, nx, ny);
    } else { R.v = 0; R.idle += dt; if (R.why === 'nobody' || R.why === 'far' || s.road) return; if (R.idle > K.STILL && !R.under && R.still > 0.4 && lampNear(R.x, R.y) >= K.SPACE && s.lamps.length < K.MOST) R.hang = { t: 0 }; }
  }
  const clear = (z, ax, ay, bx, by) => { const n = Math.ceil(dist(ax, ay, bx, by)); for (let k = 1; k <= n; k++) if (solidAt(z, ax + (bx - ax) * k / n, ay + (by - ay) * k / n)) return false; return true; };
  function follow(z, R, dt) {
    if (R.end) { R.B.forEach((b) => { b.d = R.t * 6 - b.k * K.GAP + 30; b.d -= Math.floor(Math.max(0, b.d) / (R.end + 110)) * (R.end + 110); const [x, y] = spot(R.T, b.d); b.x = x; b.y = y; }); return; }   // the road's made: every evening's round walks it, over and over
    const D = R.T.P[R.T.P.length - 1][2]; R.gap += ((R.v > 1 ? K.GAP : K.CLOSE) - R.gap) * Math.min(1, dt * 1.6);
    R.B.filter((b) => b.st === 'line').sort((a, b) => b.d - a.d).forEach((b, k) => { const want = D - 1 - k * R.gap - b.d, top = Math.max(R.v, K.PACE) * 1.7; b.v += Math.max(-dt * 40, Math.min(dt * 16, Math.min(top, Math.max(0, want * 3)) - b.v)); b.d += Math.max(0, b.v * dt); const [x, y] = spot(R.T, b.d); b.x = x; b.y = y; b.n = k; });
    // one that's been fetched flies back to the end of the line, and lights its lamp from the one in front
    for (const b of R.B) if (b.st === 'join') {
      const n = R.B.filter((q) => q.st === 'line').length, d = D - 1 - n * R.gap, to = b.via || spot(R.T, d), q = dist(to[0], to[1], b.x, b.y), go = K.FLY * dt;
      if (q <= go + 0.5) { if (b.via) { b.via = null; b.lit = true; continue; } b.st = 'line'; b.d = d; b.v = 0; b.lit = true; fx.bits(z, Math.round(b.x), Math.round(b.y) - 1, { n: 8, glyphs: '*·', colors: ['#ffe0a0', '#ffd27a'], speed: 7, life: 0.5, up: 3 }); keep(R); continue; }
      b.x += (to[0] - b.x) * go / q; b.y += (to[1] - b.y) * go / q;
    }
    const p = z.player; for (const b of R.B) if (b.st === 'sat' && dist(p.x, p.y, b.x, b.y) <= K.FETCH) fetch(z, R, b);
  }
  function fetch(z, R, b) {
    b.st = 'join'; b.lit = false; keep(R); const n = sitting(R).length; log('fetched one;', n, 'still sitting'); tell('fetch', 'The beetle gets up as soon as you\'re beside it, and goes to find the others.', 'c-good'); z.float(Math.round(b.x), Math.round(b.y) - 1, '♪', '#8ab0ff', 0.8);
  }
  // one of your own, let go with `b` (realm/core.js): it goes to the nearest one that's sitting down, gets it up, and comes back to your bag
  function errand(e, z, dt) {
    const R = z._far, p = z.player; if (!R) return false; if (!e.to && !e.back && !e.sat) e.to = sitting(R).filter((b) => !BT.out(z).some((q) => q.to === b)).sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y))[0]; if (!e.to && !e.back) return false;
    if (e.fx == null) { e.fx = e.x; e.fy = e.y; } if (e.to && e.to.st !== 'sat') { e.to = null; e.back = true; }
    const q = e.back ? p : e.to; if (fly(e, q.x, q.y, 30, dt) > 0.5) return true;
    if (e.back) W.kinds.twbeetleout.onStep(e, z); else { fetch(z, R, e.to); e.to = null; e.back = true; } return true;
  }
  const BT = RL.beetle;
  const stand = (z, b) => { if (solidAt(z, b.x, b.y)) { const q = openBy(z, b.x, b.y); if (q) { b.x = q[0]; b.y = q[1]; } } };   // never where you couldn't get to it
  F.lose = (z, b) => { const R = z._far; b.st = 'sat'; stand(z, b); b.lit = false; keep(R); log('one lost its lamp at', Math.round(b.x), Math.round(b.y), 'with', F.s().up, 'left'); };

  // ================================================================ the lamps you leave
  const lampEnt = (x, y, k) => ({ kind: 'thing', id: 'far_lamp' + k, x, y, solid: false, verb: null, glyph: '│', color: '#8a7a70', name: 'a lamp on a hook', desc: 'One of the works\' silvered lamps, on an iron hook. You can see the one before it from here.', light: { radius: 3.3, color: '#ffc880', intensity: 1.05, flicker: 0.05 } });
  // drawn in the light, not cut out of it, which is what a sprite would be
  const POLE = [138, 122, 112], drawLamp = (pen, x, y) => { pen.put(x, y - 2, '╭', POLE); pen.put(x + 1, y - 2, '─', POLE); pen.put(x + 2, y - 2, '╮', POLE); pen.put(x, y - 1, '│', POLE); pen.put(x, y, '│', POLE); pen.put(x + 1, y - 1, '(', GOLD); pen.put(x + 2, y - 1, '☼', [255, 240, 200]); pen.put(x + 3, y - 1, ')', GOLD); };
  function hangLamp(z, R) {
    const s = F.s(), x = Math.round(R.x), y = Math.round(R.y); s.lamps.push([x, y]); z.spawn(lampEnt(x, y, s.lamps.length - 1)); keep(R); mark(R, true); tread(z, s.way.slice(R.trod || 0)); R.trod = s.way.length - 1;
    fx.wave(z, x, y, { r: 20, t: 0.9, glyphs: '·', color: '#ffd27a' }); fx.bits(z, x + 2, y - 1, { n: 10, glyphs: '*·', colors: ['#ffe8b0', '#ffd27a'], speed: 8, life: 0.7, up: 4 });
    log('lamp', s.lamps.length, 'hung at', x, y); if (s.lamps.length === 1) W.log('The beetles have stopped, so they hang up a lamp. It stays there when they go on.', 'c-ff'); G.emit('farLamp', s.lamps.length); G.save();
  }
  // the ground they've walked over between two lamps turns into a road
  function tread(z, P) { for (let n = 0; n + 1 < P.length; n++) { const [ax, ay] = P[n], [bx, by] = P[n + 1], m = Math.max(1, Math.ceil(dist(ax, ay, bx, by))); for (let k = 0; k <= m; k++) { const x = Math.round(ax + (bx - ax) * k / m), y = Math.round(ay + (by - ay) * k / m); for (let i = -2; i <= 2; i++) { const c = (z.def.map[y] || '')[x + i], q = F.TROD[c]; if (q && z.cells[y * z.w + x + i].name !== 'the road' && !(Math.abs(i) === 2 && fx.hash(x + i, y, 3) < 0.5)) z.setTile(x + i, y, q); } } } }
  // The hall's evening round pays from the first lamp hung here. The hall's side (works-hall-core.js) isn't connected yet: that's the job of whoever builds the far workshop
  F.lamps = () => (has() && G.state.hall.far ? G.state.hall.far.lamps.length : 0);

  // ================================================================ what it looks like
  const GOLD = [255, 210, 122], WARM = [255, 190, 110], BLUE = [138, 176, 255], PINK = [232, 144, 200];
  // a lamp with its beetles under it, as the round is drawn in the hall and the village (works-round.js)
  function carried(pen, x, y, t, k, lit, lift) {
    const p = W.zone.player; x = Math.round(x); y = Math.round(y); if (Math.abs(p.x - x) < 3 && Math.abs(p.y - y) < 2) y += p.y >= y ? -1 : 1;   // they go round your feet
    const top = y - 1 - (lift || 0); if (lit) { pen.put(x - 1, top, '(', GOLD); pen.put(x, top, '☼', [255, 236, 190]); pen.put(x + 1, top, ')', GOLD); }
    for (let i = -2; i <= 2; i++) { const s = fx.hash(i, k, fx.beat(t + k * 0.13, 7)); pen.put(x + i, y, s < 0.45 ? '.' : s < 0.8 ? ':' : ',', i + k & 1 ? BLUE : PINK); }
  }
  // light on the ground, drawn: where two lamps' light meets it's the brighter of them and not both, or a line that closes up would burn white
  const pool = new Map();
  const shed = (z, x, y, r, a) => { x = Math.round(x); y = Math.round(y); for (let j = -Math.ceil(r / AS); j <= r / AS; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j * AS) / r; if (d >= 1 || !z.inside(x + i, y + j)) continue; const k = (y + j) * z.w + x + i, v = a * (1 - d) * (1 - d * 0.35); if (v > (pool.get(k) || 0)) pool.set(k, v); } };
  const inView = (x, y, m = 12) => { const o = W._org; return !o || (x > o[0] - m && x < o[0] + W.VIEW_W + m && y > o[1] - m && y < o[1] + W.VIEW_H + m); };
  function pictures(z) {
    fx.add(z, { life: 1e9, layer: 'ground', still: () => !z._far, draw(pen) {
      const R = z._far, s = F.s(); if (!R) return; pool.clear();
      for (const l of s.lamps) if (inView(l[0], l[1])) shed(z, l[0] + 2, l[1], 11, 0.3 + (R.flare && R.flare(l) || 0));
      for (const q of taken(z)) if (inView(q[0], q[1])) shed(z, q[0], q[1], 7, 0.2);
      for (const e of z.entities) if (e.kind === 'twround' && e.isLit && inView(e.x, e.y)) shed(z, e.x, e.y, 13, 0.34);
      for (const b of R.B) if ((b.st === 'line' || b.lit) && b.d >= 0) shed(z, b.x, b.y, 8, 0.26);
      for (const e of z.entities) if (e.enemy === 'farraven' && e.lamp && !e.dead) shed(z, e.x, e.y, 6, 0.22);
      for (const [i, v] of pool) pen.glow(i % z.w, Math.floor(i / z.w), WARM, v);
      shadows(pen, z); eyes(pen, z, R);
      for (const b of R.B) if ((b.st === 'line' || b.lit) && b.d >= 0) mirror(pen, z, b.x, b.y); for (const l of s.lamps) mirror(pen, z, l[0] + 2, l[1]);
      for (const l of s.lamps) if (inView(l[0], l[1])) drawLamp(pen, l[0], l[1]);
      for (const b of R.B.slice().reverse()) {
        if (b.st === 'sat') { const x = Math.round(b.x), y = Math.round(b.y), v = 0.2 + 0.1 * Math.sin(z.t * 2.4 + b.k); for (let j = -1; j <= 1; j++) for (let i = -3; i <= 3; i++) pen.glow(x + i, y + j, BLUE, v * Math.max(0, 1 - Math.hypot(i, j * 2) / 4)); for (let i = -1; i <= 1; i++) pen.put(x + i, y, i ? '.' : 'o', i ? PINK : BLUE); continue; }
        if (b.x == null || b.d < 0 || b.d > (R.end || 1e9)) continue; carried(pen, b.x, b.y, z.t, b.k, b.st === 'line' || b.lit, b.n === 0 && R.hang ? Math.min(1, R.hang.t * 1.5) : 0);
      }
    } });
    fx.add(z, { life: 1e9, layer: 'air', anywhere: true, still: () => !z._far, draw(pen) { const R = z._far; if (!R) return;
      // whatever stands in the light has it on it as well
      for (const e of z.entities) if ((e.kind === 'farhare' || e.kind === 'farheron' || e.kind === 'thing' || e.enemy === 'farraven') && e.sprite && !e.dead && inView(e.x, e.y)) for (const c of W.spriteCells(e)) { const v = pool.get(c.y * z.w + c.x); if (v) pen.glow(c.x, c.y, WARM, v); }
      // what the ravens have got: in their feet, and then in their tree
      for (const e of z.entities) if (e.enemy === 'farraven' && e.lamp && !e.dead) { pen.put(e.x - 1, e.y + 1, '(', GOLD); pen.put(e.x, e.y + 1, '☼', [255, 236, 190]); pen.put(e.x + 1, e.y + 1, ')', GOLD); }
      for (const q of taken(z)) { pen.put(q[0], q[1] + 1, '☼', [255, 236, 190]); }
      horizon(pen, z); // where the ones sitting down are, at the edge of what you can see
      const o = W._org; if (o) for (const b of sitting(R).concat(R.why === 'far' ? [{ x: R.x, y: R.y, k: 0, on: true }] : [])) { const x = G.clamp(Math.round(b.x), o[0] + 1, o[0] + W.VIEW_W - 2), y = G.clamp(Math.round(b.y), o[1] + 1, o[1] + W.VIEW_H - 2); if (x === Math.round(b.x) && y === Math.round(b.y)) continue; const v = 0.6 + 0.4 * Math.sin(z.t * 4 + b.k); pen.put(x, y, x !== Math.round(b.x) ? (x < b.x ? '►' : '◄') : y < b.y ? '▼' : '▲', fx.fade(b.on ? GOLD : BLUE, v)); } } });
  }

  // ================================================================ the hill, from a long way off
  // The view is 27 to 47 rows and the ground 90, so from the bank the hill itself can't be on the screen. What you see from high ground is
  // drawn along the top of the view: the sky, the hill against it and the roof. It goes out of sight as you go down, and comes back at the bench.
  const HZ = 7, SKY = [[53, 47, 96], [70, 58, 110], [96, 72, 126], [140, 92, 140], [200, 120, 142], [226, 142, 134]], FARHILL = [92, 72, 118], NEARLAND = [50, 60, 90];
  const ease = (k) => { k = G.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  F.seen = (x, y) => Math.max(ease((y - 71) / 7) * (x < 74 ? 1 : 0), ease(1 - (dist(x, y, AT.bench.x, AT.bench.y) - 9) / 12));   // how much of it, 0 to 1
  const SMALL = ['  ▄   ▄  ', ' ▄█▄▄▄█▄ ', '█████████'];
  function horizon(pen, z) {
    const p = z.player, k = F.seen(p.x, p.y), o = W._org, rows = Math.round(HZ * k), s = F.s(); if (!o || rows < 1 || z._far.show) return;
    const mid = o[0] + Math.round(W.VIEW_W / 2 + G.clamp((AT.top.x - p.x) * 0.3, -W.VIEW_W * 0.35, W.VIEW_W * 0.35)), up = (x) => 3.4 * Math.exp(-(((x - mid) / 21) ** 2)) + 0.5 * Math.exp(-(((x - mid + 46) / 18) ** 2)) + 0.4 + Math.sin(x / 9) * 0.25;
    for (let j = 0; j < rows; j++) { const c = j + HZ - rows, y = o[1] + j; for (let x = o[0]; x < o[0] + W.VIEW_W; x++) {
      const h = HZ - 1 - up(x), near = Math.abs(x - mid) / 44, sky = SKY[Math.floor(G.clamp(c + 0.6 - near, 0, 5))], land = fx.mix(FARHILL, NEARLAND, G.clamp((c - h) / 4, 0, 1)), part = h - c;   // part: how much of this cell is sky
      if (part >= 0.75) pen.put(x, y, NB, WARM, sky); else if (part > 0.25) pen.put(x, y, '▄', land, sky); else if (c < HZ - 1) pen.put(x, y, NB, WARM, land); else pen.mix(x, y, NEARLAND, 0.6);
    } }
    SMALL.forEach((row, j) => Array.from(row).forEach((c, i) => { const y = j - (HZ - rows); if (c === ' ' || y < 0) return; const lit = s.shop && j === 2 && i % 3 === 1; pen.put(mid + 3 + i, o[1] + y, lit ? '▪' : c, lit ? GOLD : [20, 15, 32], c === '█' ? [20, 15, 32] : null); }));
    // the lamps you've hung, as small as they'd be from here: the further up the crossing, the nearer the hill
    for (const l of s.lamps) { const t = G.clamp((l[1] - 10) / 78, 0, 1), y = HZ - 1 - Math.round((1 - t) * 3) - (HZ - rows), x = Math.round(mid + (l[0] - AT.top.x) * (0.12 + t * 0.2)); if (y >= 0 && y < rows) pen.put(x, o[1] + y, '·', GOLD); }
  }

  // ================================================================ the ravens
  // They sit where you can see them, and come when the light gets near. One flies round the line, picks a lamp (its shadow says which), and
  // drops on it. Stand by that lamp and it swerves off; hit it as it comes down, or while it's carrying, and it lets go. What it gets it carries home and hangs in its tree. One lamp each.
  // [x, y, which group]: a group comes together. By the mere they're single and far apart, in the wood they're close by, on the slope they come in threes.
  const PERCH = F.PERCH = [[12, 66, 'm1'], [9, 38, 'm2'], [45, 19, 'm3'], [51, 18, 'm3'], [91, 19, 'm4'], [97, 68, 'w1'], [133, 60, 'w2'], [130, 58, 'w2'], [106, 41, 'w3'], [139, 34, 'w4'], [143, 36, 'w4'],
    [208, 69, 's1'], [213, 69, 's1'], [177, 51, 's2'], [181, 51, 's2'], [185, 52, 's2'], [193, 36, 's3'], [197, 36, 's3'], [211, 35, 's3'], [160, 21, 't1'], [165, 21, 't1']];
  const RAVEN = [',_\\>', ' "" '], RK = F.RK = { WAKE: 40, SLOPE: 58, ROUND: 2.1, STOOP: 0.75, HOME: 15, TRIES: 3, PECK: 52, LEAVE: 3 /* they never take the last three: somebody has to be left to carry */ };
  const few = (R) => R.B.filter((b) => b.st === 'line').length <= RK.LEAVE;
  const ups = ['circle', 'stoop', 'reel'], taken = (z) => z.data.hungUp || (z.data.hungUp = []), done = (z) => z.data.ravens || (z.data.ravens = {});
  G.registerEnemy({ id: 'farraven', name: 'a raven', glyph: 'v', color: '#9a96b4', atk: 0, def: 0, hp: 40, speed: 30, flies: true, dayOk: true, unique: false, drops: { fireflies: [20000, 40000], items: [{ id: 'gloambeetle', q: 1, chance: 0.25 }] },
    desc: 'A raven with its head on one side, looking at the lamps.', deathText: 'The raven goes, and leaves a lot of feathers behind.', ai: raven, onDeath(e, z) { drop(e, z); done(z)[e.id] = 1; } });
  function ravens(z) {
    if (F.s().road) return; const hp = Math.max(8, Math.round(Math.min(G.stats().atk, 46) * 1.7));   // two blows, or one from somebody who has come here late
    PERCH.forEach(([x, y, g], k) => { const id = 'far_raven' + k; if (done(z)[id]) return; const e = z.spawn({ kind: 'enemy', enemy: 'farraven', id, x, y, spriteWhole: true }); if (!e) return; e.hp = e.maxHp = hp; e.sprite = RAVEN; e.spriteAnchor = { x: 1, y: 1 }; e.footprint = true; e.home = { x, y }; e.g = g; e.st = 'perch'; e.grounded = true; e.fx = x; e.fy = y; e.wait = 0; e.tries = 0; e.onDamage = (q, n) => { drop(q, z); q.st = 'reel'; q.rt = 1.1; q.cross = true; return n; }; });
  }
  // the first time only, and once for good (W.logOnce just keeps a line from coming twice in four seconds)
  const tell = (key, text, cls) => { const t = F.s().told = F.s().told || {}; if (t[key]) return false; t[key] = 1; W.log(text, cls); return true; };
  function drop(e, z) {
    if (!e.lamp) return; e.lamp = false; const b = e.prey; e.prey = null; fx.bits(z, e.x, e.y, { n: 10, glyphs: '*·', colors: ['#ffe8b0', '#ffd27a'], speed: 9, life: 0.6, up: 4 }); if (!b || b.st !== 'sat') return;
    b.st = 'join'; b.lit = false; b.via = [e.x, e.y]; keep(z._far); log('raven drops a lamp'); tell('drop', 'The raven drops the lamp, and the beetle is already on its way to get it.', 'c-good');
  }
  const fly = (e, x, y, v, dt) => { const d = dist(e.fx, e.fy, x, y), go = Math.min(d, v * dt); if (d > 0.01) { e.fx += (x - e.fx) * go / d; e.fy += (y - e.fy) * go / d; } if (Math.abs(x - e.fx) > 1) e.dx = Math.sign(x - e.fx); e.x = G.clamp(Math.round(e.fx), 1, MW - 2); e.y = G.clamp(Math.round(e.fy), 1, MH - 2); return d - go; };
  function raven(e, z, dt) {
    const R = z._far, p = z.player; if (!R) return; const air = e.st !== 'perch'; e.grounded = ['perch', 'stoop', 'carry'].includes(e.st); /* you can reach it when it comes down, and while it's carrying */ e.sprite = !air ? RAVEN : Math.floor(z.t * (e.st === 'stoop' ? 14 : 7) + e.fx) % 2 ? ['\\^/', ' " '] : ['_^_', ' " ']; e.spriteAnchor = { x: 1, y: air ? 0 : 1 };
    if (F.s().road) { e.st = 'gone'; fly(e, e.fx + 40, -6, 26, dt); if (e.fy < 2) z.remove(e); return; }
    if (e.st === 'home') { if (fly(e, e.home.x, e.home.y, 18, dt) < 0.3) e.st = 'perch'; return; }
    if (e.st === 'perch') { e.engaged = false;   // sitting in a tree isn't a fight
      if (e.fed || !R.ready) return; if (e.wait > 0) { if ((e.wait -= dt) <= 0) { e.st = 'circle'; e.t = 0; e.a = Math.random() * 6; z.float(e.x, e.y - 1, 'caw', '#c8c4e0', 0.9); log(e.id, 'is up'); } return; }
      if (R.under || few(R) || dist(p.x, p.y, R.x, R.y) > 70) return;   // one lot at a time
      const far = e.g[0] === 's' ? RK.SLOPE : RK.WAKE; if (!R.B.some((b) => b.st === 'line' && dist(b.x, b.y, e.x, e.y) < far)) return;
      z.entities.filter((q) => q.enemy === 'farraven' && q.g === e.g && q.st === 'perch' && !q.fed && !(q.wait > 0)).forEach((q, k) => { q.wait = 0.3 + k * 1.3; }); R.under = true; tell('ravens', 'Ravens! They like anything shiny, and you\'ve brought twelve lamps.', 'c-bad'); return;
    }
    if (e.st === 'carry') { if (fly(e, e.home.x, e.home.y - 1, RK.HOME, dt) > 0.3) return; e.lamp = false; e.prey = null; e.fed = true; e.st = 'perch'; e.fx = e.home.x; e.fy = e.home.y; e.x = e.home.x; e.y = e.home.y; taken(z).push([e.x + 2, e.y]); done(z)[e.id] = 1; log(e.id, 'has a lamp in its tree'); return; }
    if (e.st === 'reel') { const s = e.cross ? 9 : 14; fly(e, p.x + Math.sign(e.fx - p.x || 1) * s, p.y - 5, 24, dt); if ((e.rt -= dt) > 0) return; if (e.cross) { e.cross = false; peck(e, z); } e.st = 'circle'; e.t = 1.1; return; }
    // round and round, over the one it has picked: whichever is furthest from you
    if (!e.prey || e.prey.st !== 'line') { const L = few(R) ? [] : R.B.filter((b) => b.st === 'line' && b.d >= 0 && b.y < 84 && !z.entities.some((q) => q !== e && q.prey === b && !q.dead && ups.includes(q.st))); if (!L.length) { e.st = 'home'; return; } const away = L.filter((b) => dist(b.x, b.y, p.x, p.y) > 9); e.prey = G.pick ? G.pick(away.length ? away : L) : (away.length ? away : L)[0]; }
    const b = e.prey;
    if (e.st === 'circle') { e.a += dt * 2.3; const near = fly(e, b.x + Math.cos(e.a) * 13, b.y - 2 + Math.sin(e.a) * 4.5, 32, dt) < 3; if (near) e.t += dt; if (e.t > RK.ROUND) { e.st = 'stoop'; e.t = 0; } return; }
    // the drop: it hangs a moment, then comes straight down
    if ((e.t += dt) < RK.STOOP) { fly(e, b.x + e.dx * -7, b.y - 5, 20, dt); return; }
    if (fly(e, b.x, b.y - 1, 46, dt) > 0.4) return;
    if (dist(p.x, p.y, b.x, b.y) < 4.5) { e.tries++; e.st = 'reel'; e.rt = 1.2; e.t = 0; e.prey = null; z.float(e.x, e.y - 1, 'caw!', '#c8c4e0', 0.8); tell('guard', 'You\'re standing too close for the raven, so it swerves off.', 'c-good'); if (e.tries >= RK.TRIES) { e.fed = true; e.st = 'home'; } return; }
    if (few(R)) { e.prey = null; e.st = 'home'; return; }
    F.lose(z, b); done(z)[e.id] = 1; e.lamp = true; e.st = 'carry'; z.float(e.x, e.y - 1, 'caw', '#c8c4e0', 0.9); if (!tell('lost', 'A raven takes one of the lamps. The beetle that was under it sits down where it is and waits.', 'c-bad')) W.logOnce('far:lost', 'A raven takes another of the lamps.', 'c-bad'); if (G.qty('gloambeetle')) tell('errand', 'One of the beetles in your bag is trying to get out and go to it. [b]', 'muted');
  }
  function peck(e, z) { const p = z.player; RL.blow(z, { cells: RL.rect(p.x - 2, p.y - 1, 5, 2), tell: 0.7, raw: RK.PECK, by: e, name: 'a raven', keep: false }); }
  // the old posts of the evening round light themselves when it goes by
  // Put here on the way in and not in the zone's list: Oswin's ledger (castle-set.js) pays by lit posts out of all the posts there are, and
  // somebody who has nothing to do with the works would be paid less for four they can't get to
  const POSTS = F.POSTS = [[70, 73], [127, 58], [174, 58], [30, 26]];
  function posts(z, R) { for (const e of z.entities) if (e.kind === 'twround' && !e.isLit && R.B.some((b) => b.st === 'line' && b.d >= 0 && dist(b.x, b.y, e.x, e.y) < 9)) { (z.data.round = z.data.round || {})[e.id] = true; W.kinds.twround.init(e, z); fx.wave(z, e.x, e.y, { r: 16, t: 0.8, glyphs: '·', color: '#ffd27a' }); tell('post', 'There\'s an old post here with EVENING ROUND on it, and it lights up as the beetles go past.', 'c-ff'); log('post lit', e.id); } }
  const mind = (z, R) => { for (const e of z.entities) if (e.enemy === 'farraven' && e.lamp && e.stun > 0) { drop(e, z); e.st = 'reel'; e.rt = 1; }   // dazzled, it lets go
    R.under = z.entities.some((e) => e.enemy === 'farraven' && !e.dead && (ups.includes(e.st) || e.wait > 0)); };
  function shadows(pen, z) { for (const e of z.entities) if (e.enemy === 'farraven' && !e.dead && e.prey && ups.includes(e.st)) { const b = e.prey, k = e.st === 'stoop' ? 1 : G.clamp((e.t || 0) / RK.ROUND, 0, 1) * 0.6; for (let j = -1; j <= 1; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i / 4.4, j / 1.6); if (d < 1) pen.mix(Math.round(b.x) + i, Math.round(b.y) + j, [10, 6, 22], k * 0.75 * (1 - d * 0.5), true); } } }

  // ================================================================ what else is out here
  // off the way: one thing on each ground, and nothing you need
  const HUT = (['        _      ', '   ____|=|____ ', '  /___________\\', ' /_____________\\', '  |  .-----. | ', '  |  |     | | ', '  |__|_____|_| ']);
  const BENCH = ([' _____________ ', '|=============|', '|_____________|', ' ||         || ']), FIRST = [' .-. ', '( o )', ' `|\' ', '  |  ', ' /|\\ '], SNAG = ['\\   |  / ', ' \\_ |_/ /', '   \\|/_/ ', '    |/   ', '    |    '].map((r) => r.replace(/ /g, NB));
  const say = (who, text, btn) => G.ui.dialog([{ who, text }], btn || [{ label: 'leave it', fn() {} }]);
  const thing = (o) => Object.assign({ kind: 'thing', solid: true, footprint: true, glyph: NB, spriteWhole: true }, o);
  function hut(z) {
    const s = F.s(), tea = () => { G.heal(G.stats().maxHp); W.log('You have a cup of tea. It\'s far too strong, but you feel a lot better.', 'c-good'); G.save(); };
    if (s.tea) return say('the tea hut', 'The kettle\'s still hot. The beetles have used all the small cups and washed them up.', [{ label: 'have a cup of tea', fn: tea }, { label: 'leave it', fn() {} }]);
    say('the tea hut', 'A hut about as big as a cupboard, with a hatch in the front. A slate hangs on a nail beside the hatch: "THE ROUND, 12. WHOEVER\'S WALKING IT, 1."\n\nInside there\'s a stove that\'s all ready to light, and a shelf with thirteen cups on it. Twelve of them are the size of your thumbnail.', [{ label: 'light the stove', fn: () => { s.tea = true; log('the stove is lit'); G.gain(200000); W.log('The stove lights first time. The tea money is in a tin behind the kettle: 200,000 fireflies, with a note saying they\'re for biscuits.', 'c-ff'); tea(); smoke(z); } }, { label: 'leave it', fn() {} }]);
  }
  const smoke = (z) => fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen, t) { for (let k = 0; k < 7; k++) { const q = (t * 0.35 + k / 7) % 1, x = AT.hut.x + 1 + Math.sin(q * 5 + k) * 2 * q + q * 5, y = AT.hut.y - 6 - q * 6; pen.put(x, y, q < 0.4 ? 'o' : q < 0.75 ? '°' : '·', fx.fade([190, 184, 210], 1 - q * 0.7)); } } });
  const TRIES = '    ______         .          _..._         .-.\n   |      |       / \\        (     )       ( o )\n   |  o   |       |o|         \\ o /         `-\'\n   |______|       |_|          `-\'\n\n   too dark    falls over   too heavy     this one';
  const OFF = [
    thing({ id: 'far_hut', x: AT.hut.x, y: AT.hut.y, sprite: HUT, spriteAnchor: { x: 7, y: 6 }, spriteBg: (c, i, j) => (j < 4 ? '#2c2438' : j < 6 && i > 5 && i < 11 ? '#0e0c18' : '#3a3040'), spriteColor: (c, i, j) => (j < 4 ? '#8a7a90' : '#b09a88'), color: '#b09a88', name: 'a tea hut', verb: 'look in', desc: 'A small hut with a hatch in the front of it, among the trees.', onBump: (e, z) => hut(z) }),
    thing({ id: 'far_bench', x: AT.bench.x, y: AT.bench.y, sprite: BENCH, spriteAnchor: { x: 7, y: 3 }, spriteBg: (c, i, j) => (j === 3 ? null : '#4a3c44'), spriteColor: () => '#c0a890', color: '#c0a890', name: 'a bench', verb: 'look at', desc: 'A bench with a good view of the hill.', onBump: () => { W.logOnce('far:bench', 'From here you can see the whole crossing, from the wood to the hill.', 'muted'); say('a bench', 'Two people called EDITH and WALTER have cut their names in the back of the bench, and the letters have been gone over every year until they\'re as deep as your thumb.\n\nThe seat is more worn at one end than the other.', [{ label: 'sit down', fn: () => { G.heal(Math.round(G.stats().maxHp * 0.4)); W.log('You sit at the less worn end and have a good rest.', 'c-good'); } }, { label: 'leave it', fn() {} }]); } }),
    thing({ id: 'far_first', x: AT.first.x, y: AT.first.y, sprite: FIRST, spriteAnchor: { x: 2, y: 4 }, spriteColor: (c, i, j) => (c === 'o' ? '#ffe0a0' : j < 3 ? '#d0a868' : '#8a7a70'), color: '#d0a868', name: 'an old round lantern', verb: 'look at', light: { radius: 3, color: '#ffc880', intensity: 0.8, flicker: 0.1 }, desc: 'A round lantern on a stand, all by itself at the end of the sand. The paint is coming off it.', onBump: () => { G.discover('n_farfirst'); say('an old round lantern', 'Under the paint there are drawings of three other lanterns, one on top of another, that were tried before this one.\n\n' + TRIES); } }),
    ...[[12, 66], [9, 38], [48, 19], [91, 19], [162, 21]].map(([x, y], n) => thing({ id: 'far_snag' + n, x, y: y + 3, sprite: SNAG, spriteAnchor: { x: 4, y: 4 }, footprint: false, spriteColor: () => '#4a4258', color: '#4a4258', verb: null, name: 'a dead tree', desc: 'A dead tree, popular with ravens.' })),
    ...[[190, 63], [226, 60], [170, 45], [222, 30], [188, 77]].map(([x, y], n) => ({ kind: 'farhare', id: 'far_hare' + n, x, y })), { kind: 'farheron', id: 'far_heron', x: 73, y: 24 },
  ];
  // nothing to catch and nothing to fight: they were here before you
  G.registerEntityKind('farhare', { layer: 1, verb: () => null, defaults: { glyph: 'n', color: '#b8a48c', solid: false, spriteWhole: true, sprite: [' //', '(")'], spriteAnchor: { x: 1, y: 1 }, name: 'a hare', desc: 'A hare, sitting up to look at the lamps.' }, onTick(e, dt, z) {
    const p = z.player; if (e.run > 0) { e.run -= dt; e.acc = (e.acc || 0) + dt * 34; while (e.acc >= 1) { e.acc--; const x = e.x + e.vx, y = e.y + (Math.floor(e.acc * 7 + e.x / 5) % 4 ? 0 : e.vy); if (!z.inside(x, y) || z.tileSolid(x, y) || !'adeghH'.includes(z.def.map[y][x])) { e.vx = -e.vx; e.vy = -e.vy; e.run *= 0.6; break; } e.x = x; e.y = y; } e.sprite = Math.floor(e.x / 4) % 2 ? ['__,', '\' "'] : ['_,_', ' "\' ']; return; }
    e.sprite = [' //', '(")']; const R = z._far, by = dist(p.x, p.y, e.x, e.y) < 17 ? p : R && R.B.find((b) => b.st === 'line' && b.d >= 0 && dist(b.x, b.y, e.x, e.y) < 11); if (by) { e.run = 1.1 + Math.random() * 0.6; e.vx = Math.sign(e.x - by.x) || 1; e.vy = Math.sign(e.y - by.y) || (Math.random() < 0.5 ? 1 : -1); } } });
  G.registerEntityKind('farheron', { layer: 1, verb: () => null, defaults: { glyph: '1', color: '#a8b0cc', solid: false, spriteWhole: true, sprite: [' ,-\'', '/( ', ' | '], spriteAnchor: { x: 1, y: 2 }, name: 'a heron', desc: 'A heron. It was standing here before there was a road.' }, onTick(e, dt, z) {
    const p = z.player, STAND = [[73, 24], [24, 57], [64, 62], [30, 35]]; if (e.to) { e.fx = e.fx == null ? e.x : e.fx; e.fy = e.fy == null ? e.y : e.fy; const left = fly(e, e.to[0], e.to[1], 17, dt); e.sprite = Math.floor(z.t * 3) % 2 ? ['\\_,-', '   '] : ['_,_-', '/   ']; e.spriteAnchor = { x: 1, y: 0 }; if (left < 0.3) { e.to = null; e.sprite = [' ,-\'', '/( ', ' | ']; e.spriteAnchor = { x: 1, y: 2 }; } return; }
    if (dist(p.x, p.y, e.x, e.y) < 15) { e.to = STAND.slice().sort((a, b) => dist(b[0], b[1], p.x, p.y) - dist(a[0], a[1], p.x, p.y))[Math.random() < 0.6 ? 0 : 1]; W.logOnce('far:heron', 'A heron gets up off the water, one end at a time, and goes to stand somewhere else.', 'muted'); } } });
  // eyes in the trees, which open when there's a light near and shut when you look too long
  const EYES = [[84, 66], [104, 70], [116, 55], [132, 47], [108, 48], [126, 41], [136, 38], [106, 31], [97, 76], [124, 72]];
  function eyes(pen, z, R) { EYES.forEach(([x, y], k) => { if (!R.B.some((b) => b.st === 'line' && dist(b.x, b.y, x, y) < 24)) return; const q = (z.t * 0.23 + k * 0.37) % 1; if (q > 0.72 || (q > 0.4 && q < 0.43)) return; pen.put(x, y, 'o', [214, 190, 120]); pen.put(x + 1, y, NB, WARM); pen.put(x + 2, y, 'o', [214, 190, 120]); }); }
  // a lamp beside water is in it as well
  function mirror(pen, z, x, y) { x = Math.round(x); y = Math.round(y); for (let r = 1; r <= 5; r++) { if (!'wWV'.includes(ground(z, x, y + r))) continue; const n = Math.sin(z.t * 2.2 + r * 1.7 + x * 0.3); pen.put(x + (n > 0.6 ? 1 : n < -0.6 ? -1 : 0), y + r, r % 2 ? '¦' : '│', fx.fade(GOLD, 0.85 - r * 0.12)); pen.glow(x, y + r, WARM, 0.2 - r * 0.025); } }

  // ================================================================ the zone
  F.over = (z) => {
    if (!(z.t > 0.5)) return; const s = F.s(), Q = G.data.zones.tw_farhill;
    if (!s.road) return W.logOnce('far:wait', 'You could go on over the top, but it\'s dark over there and the lamps are still behind you.', 'muted');
    if (!Q) { console.log('[far] there is no tw_farhill yet'); return W.logOnce('far:over', 'It\'s dark on the far side of the hill, and the lamps stop here.', 'muted'); }
    const at = Q.entries.road; W.goto('tw_farhill', at.x, at.y);
  };
  function arrive(z, R) {
    const s = F.s(); keep(R); if (lampNear(R.x, R.y) > 9) hangLamp(z, R); else { mark(R, true); tread(z, s.way.slice(R.trod || 0)); } s.road = true; s.up = R.B.filter((b) => b.st !== 'sat').length; s.sat = []; for (const b of sitting(R)) { b.st = 'join'; b.lit = false; } const P = F.road(); R.show = { t: 0, secs: 8, P }; R.flare = (l) => { const S = R.show; if (!S) return 0; const q = P[Math.min(P.length - 1, Math.round((1 - ease(Math.sin(Math.min(1, S.t / S.secs) * Math.PI))) * (P.length - 1)))]; return 0.3 * Math.exp(-((dist(l[0], l[1], q[0], q[1]) / 26) ** 2)); };
    W.log(s.up === N ? 'All twelve beetles are up. Behind them there\'s a lamp everywhere they stopped, all the way back to the wood.' : 'The beetles are up, ' + F.COUNT[s.up] + ' of them, and the rest get to their feet and come after. There\'s a lamp everywhere they stopped, all the way back to the wood.', 'c-ff'); W.log('The way they came is a road now, and it stays lit.', 'c-ff'); G.emit('farRoad', s.up); log('at the top with', s.up, 'of', N, 'and', s.lamps.length, 'lamps'); G.save();
  }
  // ================================================================ the way in
  // The Hand marks it (works-quiet.js), and it opens with the long log's door: that's where the beetles are, and there's nobody else to
  // carry a lamp. Until then its way through the wood is a wrong turning like any other, and the Hand's note says what's missing.
  F.open = () => has() && !!G.state.hall.figure && !!G.flag('twLogOpen');
  TWL.PLACE_AT.far = Object.assign({ zone: 'tw_far' }, AT.bank); TWL.SHUT.far = () => !F.open(); TWL.HEARD.far = F.open;
  G.data.notes.n_hand.text = () => 'The figure Old Wen could never make out is a hand, with one finger pointing down at **the twilight wood**. It only shows when every light in the valley is out.\n\n' + (!has() || !F.open()
    ? 'It\'s pointing at the crossing, where the wood stops and there\'s only open country. Nobody could go out there in the dark without help to carry the lamps.' + (G.state.notes.n_twlog ? ' The beetles might do it, and they\'re all by **a shut door in a fallen tree**.' : '')
    : F.s().road ? 'It was pointing at a hill with a roof on it. There\'s a lit road to it now.' : 'It\'s pointing at **the crossing**, where the wood stops and there\'s only open country. The beetles from the log could carry the lamps out there. ' + (G.qty('twmap') ? 'It\'s marked on Oswin\'s map.' : 'Oswin would know the way.'));
  G.registerNote({ id: 'n_far', cat: 'places', title: 'the crossing', text: () => 'Open country on the other side of the twilight wood, with a hill at the far end and one dark roof on top of it. There\'s a mere to go round, a wood to go through and a bare slope to go up, and they all come out at the hill.\n\nThe beetles make for wherever I am, and a little way on in front of me. Where they stop, they hang a lamp, and it stays. **Ravens** come for the lamps, but not for one I\'m standing next to.\n\nIf I hit a raven it has a go at me before it goes back to the lamps. A beetle that has lost its lamp waits until I come back for it, or let one of mine out to go and get it (b).' + (has() && F.s().road ? '\n\nThey\'ve been all the way up. It\'s a road now, with ' + F.lamps() + ' lamps on it.' : '') });
  G.registerNote({ id: 'n_farfirst', cat: 'things', title: 'the first round lantern', text: 'A round lantern on a stand by the mere on the crossing. Under the paint there are drawings of a square one, a tall one and a heavy one, which were all tried first. The works in the village has never made a round one.' });

  G.registerZone(G.mapkit.late({
    id: 'tw_far', name: 'the crossing', litSeen: (z) => (z._far && z._far.show ? z._all || (z._all = new Uint8Array(z.w * z.h).fill(1)) : null) /* while it shows you the road you see all of it, and not only what's in front of you */, scale: 3, map: null, legend: null, spawn: AT.bank, entries: { bank: AT.bank, top: AT.top }, ambient: 0.86, ambientColor: '#d8d0f4', sky: false, music: 'twilight-glade',
    entities: OFF, grass: 'gadeb', beetles: 9, beetleOut: errand,
    get respawn() { const L = has() ? F.s().lamps : [], l = L[L.length - 1]; return l ? { zone: 'tw_far', x: l[0], y: l[1] } : { zone: 'tw_far', x: AT.bank.x, y: AT.bank.y }; },
    onEnter(z) {
      if (!has()) return; const s = F.s(); ravens(z); POSTS.forEach(([x, y], k) => z.spawn({ kind: 'twround', id: 'far_post' + k, x, y, verb: null, onBump: (e) => W.logOnce('far:cold' + k, e.isLit ? 'An old post of the evening round, lit again.' : 'A cold lantern post with EVENING ROUND on a brass plate, waiting for the round to come by.', 'c-ff') })); nav(z); pictures(z); if (s.tea) smoke(z);
      s.lamps.forEach((l, k) => z.spawn(lampEnt(l[0], l[1], k)));
      const R = muster(z), Y = s.way || [], l = s.lamps[s.lamps.length - 1]; R.trod = l ? Math.max(0, Y.findIndex((q) => q[0] === l[0] && q[1] === l[1])) : 0; tread(z, Y.slice(0, R.trod + 1)); G.discover('n_far'); if (!s.at) W.log('A beetle goes past your foot with a lamp on its back, and there are eleven more behind it.', 'c-ff'); if (!s.at) R.out = [AT.bank.x + 12, AT.bank.y - 5]; else { R.ready = true; R.wait = true; }   // coming back halfway: they're where you left them, and set off when you do
      log('entered;', s.lamps.length, 'lamps hung,', s.up, 'with you,', s.road ? 'lit to the top' : 'round at ' + (s.at || 'the edge of the wood'));
    },
    camera(z, x, y) {
      const S = z._far && z._far.show; if (S) { const k = Math.sin(Math.min(1, S.t / S.secs) * Math.PI), P = S.P, at = P[Math.min(P.length - 1, Math.round((1 - ease(k)) * (P.length - 1)))]; return [at[0] - x, at[1] - y, true]; }
      return [0, -Math.round(4 + 5 * Math.max(ease((y - 66) / 12), ease(1 - dist(x, y, AT.bench.x, AT.bench.y) / 14)))];
    },
    onFrame(z, dt) {
      const R = z._far; if (!R || z.dying) return; const s = F.s(); R.t += dt; mind(z, R); if ((R.postT = (R.postT || 0) - dt) < 0) { R.postT = 0.4; posts(z, R); } if (R.show && ((R.show.t += dt) > R.show.secs || (R.show.t > 0.8 && W.held.size))) R.show = null; if (R.out && !R.ready && (dist(R.x, R.y, R.out[0], R.out[1]) < 3 || R.t > 14)) R.ready = true;
      if (!R.end) walk(z, R, dt); follow(z, R, dt); if ((R.saveT = (R.saveT || 0) + dt) > 1) { R.saveT = 0; keep(R); }
      if (!s.road && !R.hang && R.y < 16 && Math.abs(R.x - AT.top.x) < 15) arrive(z, R);
    },
    onExit(z) { if (z._far) keep(z._far); },
    hudLine(z) { const R = z._far; if (!R) return null; const s = F.s(), n = sitting(R).length; const L = s.lamps.length + (s.lamps.length === 1 ? ' lamp' : ' lamps'); return ['the round', s.road ? L + ' lit' : R.why === 'far' ? 'waiting for you further on' : s.up + ' with you, ' + L + ' hung' + (n ? ', ' + n + ' sitting down' : '')]; },
  }, build));
})();
