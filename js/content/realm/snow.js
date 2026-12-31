// THE SNOWY FOREST (66): the place. Zones tw_snow (the wood), tw_snowcot1..5 (the buried cottages); the alpha's hall and the
// top of his mound are snow-boss.js. Design: docs/wiki/66-snow-forest.md; how it plugs in: 71-realm-build.md.
//
// How the wood is laid out (280 x 120), and why anything is where it is: a hillside going up north to the glacier. West, three
// long shelves, each with a drift behind it. Middle, a bowl with no trees. East, a pond. A lane once ran from the wood up to the
// pond with five cottages on it; the snow has buried them, and their chimneys still stand in a row along it. North of a last
// long drift: a slope with a lip of snow over it and a crack on each side, the mound with a mouth in each side, and an open
// field. Everything else is firs, right up to the edges.
//
// Three values of light mean height, everywhere in this chapter: low ground is a middle dark, high ground is LIGHT and nearly
// empty, and the side of anything high is the darkest thing there is.
(function () {
  const W = G.world, TWL = G.twilight, AS = W.CELL_ASPECT;
  const S = G.realmSnow = {};
  const LIGHT = S.LIGHT = { ambient: 0.82, ambientColor: '#d8e0ff', sky: false, music: 'twilight-glade' };
  const NB = '\u00a0';   // an empty cell that still has its background (the engine skips a plain space)

  // ---------------------------------------------------------------- what things are made of
  const soft = (o) => Object.assign({ tile: '.', name: 'snow', desc: 'The snow here is deeper than you are tall.' }, o);
  const hard = (o) => Object.assign({ tile: '^', solid: true }, o);
  const P = S.PAL = { low: ['#5a6884', '#5c6a86', '#586682'], high: ['#c4d1e6', '#c8d4e8', '#c1cee3'], face: '#0c111d', dark: '#0a1416' };
  const T = S.TILES = {
    s: soft({ glyphs: NB.repeat(22) + '.\'', color: ['#a0afcc'], bg: P.low }),
    // the wind blows one way here, and every ridge it has left leans that way: a light back, and a dark hollow in its lee
    S: soft({ glyphs: '~' + NB + '-' + NB + NB, color: ['#a4b3d0', '#aab8d4'], bg: ['#6a7998', '#6c7b9a'], name: 'wind-blown snow', desc: 'Snow that the wind has blown into ripples, all going the same way.' }),
    Z: soft({ glyphs: NB.repeat(11) + '.', color: ['#7a89a8'], bg: ['#4b5773', '#495571'], name: 'the lee of a ridge', desc: 'Deep blue snow in the lee of a ridge.' }),
    // the blue shade under a drift, darkest at its foot
    O: soft({ glyphs: NB, color: ['#7a89a8'], bg: ['#2f3b5a'], name: 'blue shade', desc: 'Blue shade under a drift that hangs out over your head.' }),
    o: soft({ glyphs: NB, color: ['#7a89a8'], bg: ['#3d4a69'], name: 'blue shade', desc: 'Blue shade under a drift that hangs out over your head.' }),
    // where the yetis want you to stand
    X: soft({ glyphs: NB.repeat(5) + '.', color: ['#a0afcc'], bg: ['#6c7a99', '#6a7896', '#66749a'], name: 'the mark', desc: 'A long mark trodden flat in the snow, with a line scratched across each end and smaller ones along the sides. It\'s where things get thrown from.' }),
    B: soft({ glyphs: '│', color: ['#1c2540'], bg: ['#6a7896'], name: 'the mark', desc: 'A line scratched in the snow.' }),
    p: soft({ glyphs: NB + NB + '.' + NB + '·', color: ['#8e9cba'], bg: ['#4a5670', '#4c5872'], name: 'a trodden way', desc: 'A way trodden flat in the snow by a lot of big feet.' }),
    g: soft({ glyphs: '",\'' + NB, color: ['#76806a', '#6a7460'], bg: ['#262c2c', '#282f2e'], name: 'bare ground', bare: true, desc: 'Bare ground with frozen grass on it, which would be a hard place to land.' }),
    i: soft({ glyphs: NB.repeat(9) + '─╱', color: ['#80b4d6'], bg: ['#2f5878', '#315b7c'], name: 'ice', bare: true, ice: true, desc: 'The pond has frozen right down to the bottom.' }),
    j: soft({ glyphs: NB, color: ['#a8d4ec'], bg: ['#79b0cf'], name: 'a ring on the ice', bare: true, ice: true, desc: 'A perfect ring, marked out on the ice.' }),
    k: soft({ glyphs: NB, color: ['#e8f4ff'], bg: ['#c4e6f6'], name: 'the middle ring', bare: true, ice: true, desc: 'The middle ring is about as big as a hat.' }),
    r: hard({ glyphs: '▲^▴', color: ['#7c8296', '#6e7488'], bg: ['#1f222e', '#222633'], name: 'a rock', desc: 'A black rock with a bit of snow on one side.' }),
    // a drift is high ground: up on to it from behind, off it at the front, and never up from below
    D: soft({ up: 1, face: { rows: 0 }, glyphs: NB.repeat(7) + '~', color: ['#94a5c2'], bg: P.high, name: 'a drift', drift: true, desc: 'A drift of snow blown over a ledge of rock. The top is twice as high as you can reach.' }),
    c: soft({ up: 1, face: { rows: 0 }, onStep: (z, x, y) => S.offEdge(z, x, y), glyphs: '▂▃▂▂', color: ['#e6eefb'], bg: P.high, name: 'the lip of a drift', drift: true, desc: 'The lip of a drift, hanging out past the rock underneath.' }),
    d: hard({ glyphs: '╵' + NB + '│' + NB + NB, color: ['#3c4a68'], bg: ['#131a2a'], name: 'the foot of a drift', drift: true, desc: 'The foot of a drift. There\'s solid rock behind the snow.' }),
    e: hard({ glyphs: NB + '╷' + NB + NB, color: ['#2a3550'], bg: [P.face], name: 'the foot of a drift', drift: true, desc: 'The foot of a drift. There\'s solid rock behind the snow.' }),
    // the back of a drift, where it slopes up out of the snow behind it
    a: soft({ glyphs: NB, color: ['#a0afcc'], bg: ['#7685a2', '#7887a4'], name: 'the back of a drift', drift: true, desc: 'The back of a drift, where the snow slopes up. On the other side it drops straight down.' }),
    A: soft({ slope: true, glyphs: NB + NB + '▵' + NB, color: ['#e6eefb'], bg: ['#9baac5', '#9dacc7'], name: 'the back of a drift', drift: true, desc: 'The back of a drift, where the snow slopes up. On the other side it drops straight down.' }),
    F: hard({ glyphs: NB, color: ['#1c2c2c'], bg: [P.dark, '#0b1618'], name: 'the dark under the firs', desc: 'The dark under the firs, which grow so close together that the snow can\'t get in, and neither can you.' }),
    G: hard({ glyphs: '│╲' + NB + '│╱' + NB, color: ['#5a9ac8', '#4a86b4'], bg: ['#17344e', '#193a56', '#152f48'], name: 'the glacier', desc: 'A cliff of blue ice with a wind coming off it.' }),
    H: hard({ glyphs: NB + NB + '─', color: ['#a8d8f4'], bg: ['#7fb4d4', '#86bad8'], name: 'the top of the glacier', desc: 'The top of the glacier is so high up that you can\'t see it from here.' }),
    R: hard({ glyphs: NB + NB + NB + '.', color: ['#1a2236'], bg: ['#05070c'], name: 'a ravine', gapdown: true, desc: 'A ravine, too deep for your light to reach the bottom.' }),
    q: hard({ glyphs: '│╵', color: ['#2c3a58'], bg: ['#0f1524'], name: 'the side of the ravine', gapdown: true, desc: 'The side of the ravine. It\'s just as steep on the other side.' }),
    v: hard({ glyphs: '\'"', color: ['#d2deee'], bg: ['#8494b0'], name: 'a lip of snow', gapdown: true, desc: 'A lip of snow sticking out over the ravine. It\'s too soft to hold a plank, never mind you.' }),
    M: hard({ glyphs: NB.repeat(9) + '\'', color: ['#93a4c2'], bg: P.high, name: 'the mound', desc: 'A huge mound of snow with a flat top.' }),
    m: hard({ glyphs: '│' + NB + '╵' + NB, color: ['#33405e'], bg: ['#121928', '#111726'], name: 'the side of the mound', desc: 'The side of the mound, frozen as hard as a brick wall.' }),
    n: hard({ glyphs: NB + NB + '╷', color: ['#232d46'], bg: [P.face], name: 'the side of the mound', desc: 'The side of the mound, frozen as hard as a brick wall.' }),
    K: soft({ glyphs: NB, color: ['#101420'], bg: ['#020306'], name: 'a black mouth', desc: 'The black mouth of a tunnel, with warm air coming out of it in slow breaths.' }),
    C: hard({ glyphs: NB.repeat(5) + '~', color: ['#a4b4cc'], bg: ['#ccd8ea', '#c8d5e8'], name: 'the cornice', cornice: true, desc: 'The cornice is a lip of snow as long as a street. It hangs out over the slope with nothing under it.' }),
    x: hard({ glyphs: '▀', color: ['#f2f7ff'], bg: ['#080c16'], name: 'the edge of the cornice', cornice: true, desc: 'The creaky edge of the cornice.' }),
    y: soft({ glyphs: '╱' + NB + NB, color: ['#7282a2'], bg: ['#4b5771'], name: 'a gully', desc: 'A gully worn into the slope by snow sliding down it.' }),
    z: soft({ glyphs: '╲' + NB + NB, color: ['#7282a2'], bg: ['#4b5771'], name: 'a gully', desc: 'A gully worn into the slope by snow sliding down it.' }),
    // the bowl: strokes round its side that say it goes down, and a floor a shade darker than the wood's
    1: soft({ glyphs: '╲' + NB, color: ['#8292b0'], bg: ['#4e5b76'], name: 'the side of the hollow' }), 2: soft({ glyphs: '╱' + NB, color: ['#8292b0'], bg: ['#4e5b76'], name: 'the side of the hollow' }),
    3: soft({ glyphs: '‿' + NB + '_', color: ['#8292b0'], bg: ['#4e5b76'], name: 'the side of the hollow' }), 4: soft({ glyphs: '¯' + NB, color: ['#8292b0'], bg: ['#4e5b76'], name: 'the side of the hollow' }),
    h: soft({ glyphs: NB.repeat(20) + '.', color: ['#7484a4'], bg: ['#455169', '#47536b'], name: 'the hollow', desc: 'A wide hollow full of flat snow, with paw prints all over it.' }),
    b: soft({ glyphs: '¬⌐=~', color: ['#fff6dc'], bg: ['#455169'], name: 'a bone', desc: 'A bone that the wolves have licked clean.' }),
    '.': soft({ glyphs: '⁘', color: ['#1e2740'], bg: P.low, name: 'small round prints', desc: 'Lots of small round prints, in sets of four. They cross over each other and never stop anywhere.' }),
    w: soft({ glyphs: '·', color: ['#7a86a8'], bg: ['#2a3142'], name: 'the way back', desc: 'The way back to the twilight wood, where it\'s warmer.', onStep: (z) => (z.t > 0.5 && TWL.out ? TWL.out(z, 'back') : null) }),
    u: soft({ glyphs: '≡', color: ['#a8d8f4'], bg: ['#2a5576'], name: 'ledges', desc: 'Ledges that were cut into the ice a long time ago.' }),
  };

  // ---------------------------------------------------------------- firs
  // Whole trees, drawn row over row from the back, so the wood has a front. Snow lies on the side the wind comes from.
  const FIR = {
    big: ['   ▲   ', '  /"\\  ', ' /"^"\\ ', '  /"\\  ', ' /"^"\\ ', '/"^"^"\\', '   ║   '],
    mid: ['  ▲  ', ' /"\\ ', '/"^"\\', ' /"\\ ', '/"^"\\', '  ║  '],
    small: [' ▲ ', '/"\\', '/^\\', ' ║ '],
  };
  const needle = (c, i, w) => ({ glyph: c, color: c === '▲' ? '#dbe6f4' : c === '/' ? '#c3d0e4' : c === '\\' ? '#5f7f86' : c === '║' ? '#6a5446' : i < w / 2 ? '#7fa89c' : '#3f6c62', bg: c === '║' ? '#0b1416' : i < w / 2 ? '#1c3534' : '#132726' });
  function firs(K, legend, isWood, seed) {
    const keys = {}, r = G.mapkit.rng(seed), W1 = K.w, H1 = K.h;
    const key = (c, i, w) => { const n = needle(c, i, w), id = n.glyph + n.color; if (!keys[id]) { keys[id] = String.fromCharCode(0xE800 + Object.keys(keys).length); legend[keys[id]] = Object.assign({ tile: '^', solid: true, fir: true, name: 'a fir', desc: 'A fir tree with a whole year of snow on it.' }, n); } return keys[id]; };
    const wood = new Uint8Array(W1 * H1); for (let y = 0; y < H1; y++) for (let x = 0; x < W1; x++) wood[y * W1 + x] = isWood(K.get(x, y)) ? 1 : 0;
    const done = new Uint8Array(W1 * H1), can = (x, y, art) => art.every((row, j) => Array.from(row).every((c, i) => c === ' ' || (x + i >= 0 && x + i < W1 && (y + j < 0 || y + j >= H1 || wood[(y + j) * W1 + x + i]))));
    const plant = (x, y, art) => art.forEach((row, j) => Array.from(row).forEach((c, i) => { if (c !== ' ' && K.in(x + i, y + j)) { K.set(x + i, y + j, key(c, i, row.length)); done[(y + j) * W1 + x + i] = 1; } }));
    for (let foot = 3; foot < H1 + 5; foot += 2) for (let x = (foot & 2 ? -3 : 1) + Math.floor(r() * 2); x < W1; x += 6 + (r() < 0.3 ? 1 : 0)) {
      const jit = Math.floor(r() * 2), order = r() < 0.6 ? ['big', 'mid', 'small'] : ['mid', 'small'];
      for (const k of order) { const a = FIR[k], X = x + ((7 - a[0].length) >> 1), Y = foot + jit - a.length; if (can(X, Y, a)) { plant(X, Y, a); break; } }
    }
    // what no tree covers: open snow at the edge of a wood, the dark between the trunks further in
    const near = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) { const X = x + i, Y = y + j; if (K.in(X, Y) && !wood[Y * W1 + X] && !T[K.get(X, Y)].solid) return true; } return false; };
    for (let y = 0; y < H1; y++) for (let x = 0; x < W1; x++) if (wood[y * W1 + x] && !done[y * W1 + x]) K.set(x, y, near(x, y) ? 's' : 'F');
  }
  S.firs = firs;

  // ---------------------------------------------------------------- the lie of the land
  const MW = 280, MH = 120;
  // where things are: every other file asks here
  const AT = S.AT = {
    arrive: { x: 150, y: 114 }, mound: { x: 176, y: 24 }, hollow: { x: 138, y: 61, rx: 37, ry: 17 }, rink: { x: 229, y: 61, rx: 34, ry: 17 }, rings: { x: 244, y: 61 }, stone: { x: 203, y: 61 },
    mouths: { s: { x: 176, y: 40 }, w: { x: 133, y: 26 }, e: { x: 219, y: 26 }, n: { x: 176, y: 10 } }, ledges: { x: 206, y: 6 },
    // the five chimneys, along the lane. The third is Winnie's, the fifth is the lord's
    chimneys: [{ x: 146, y: 99 }, { x: 178, y: 103 }, { x: 210, y: 103 }, { x: 241, y: 98 }, { x: 266, y: 86 }],
    // the three lines of his prints, each to a mouth of its own
    trail: {
      shelves: [[146, 103], [128, 101], [100, 101], [70, 101], [46, 97], [46, 78], [50, 68], [50, 52], [66, 47], [88, 47], [97, 38], [97, 28], [112, 27], [133, 26]],
      hollow: [[146, 103], [140, 92], [139, 82], [138, 66], [150, 61], [178, 61], [183, 51], [176, 41]],
      rink: [[146, 103], [164, 107], [196, 107], [226, 105], [252, 96], [270, 80], [271, 62], [270, 44], [262, 32], [240, 26], [219, 26]],
    },
  };
  const wob = (x, seed) => Math.sin(x / 9 + seed) * 0.6 + Math.sin(x / 23 + seed * 2.3) * 0.9;
  function build() {
    const K = G.mapkit.grid(MW, MH, 'F', 6601), legend = Object.assign({}, T);
    const blob = (cx, cy, rx, ry, ch, rough = 0.06, seed = 1) => { for (let y = Math.floor(cy - ry * 1.3); y <= cy + ry * 1.3; y++) for (let x = Math.floor(cx - rx * 1.3); x <= cx + rx * 1.3; x++) { const a = Math.atan2((y - cy) / ry, (x - cx) / rx), k = 1 + rough * (Math.sin(a * 5 + seed) + Math.sin(a * 9 + seed * 3) * 0.6); if (K.in(x, y) && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= k * k) K.set(x, y, ch); } };
    const way = (pts, w, ch, over) => { for (let n = 0; n + 1 < pts.length; n++) { const [ax, ay] = pts[n], [bx, by] = pts[n + 1], L = Math.ceil(Math.hypot(bx - ax, (by - ay) * AS)); for (let s = 0; s <= L; s++) { const x = ax + (bx - ax) * s / L, y = ay + (by - ay) * s / L; for (let j = -Math.ceil(w / AS); j <= w / AS; j++) for (let i = -w; i <= w; i++) if (Math.hypot(i, j * AS) <= w + 0.3) { const X = Math.round(x + i), Y = Math.round(y + j); if ((over || ((c) => c === 'F'))(K.get(X, Y))) K.set(X, Y, ch); } } } };
    // a drift along a ledge: a light top, a lip, a dark side. `low`: columns [from, to] where it is only half as high
    const drift = (x0, x1, y, seed, low) => { for (let x = x0; x <= x1; x++) {
      const dip = low && x >= low[0] && x <= low[1] ? Math.min(1, Math.min(x - low[0], low[1] - x) / 5) : 0, taper = Math.sqrt(Math.min(1, Math.min(x - x0 + 1, x1 - x + 1) / 12)), run = Math.sin(x / 5.3 + seed * 1.7) * 0.45 + Math.sin(x / 13 + seed) * 0.9;
      const base = Math.round(y + run), up = Math.max(1, Math.round((2.6 - 1.4 * dip) * taper + Math.sin(x / 7 + seed) * 0.5)), dn = Math.max(1, Math.round((3 - 1.7 * dip) * taper));
      if (taper > 0.55) { K.set(x, base - up - 1, 'A'); if (!dip) K.set(x, base - up - 2, 'a'); }
      for (let j = up; j >= 1; j--) K.set(x, base - j, 'D'); K.set(x, base, 'c'); for (let j = 1; j <= dn; j++) K.set(x, base + j, j === dn && dn > 1 ? 'e' : 'd');
    } };

    // -- the glacier along the top, and the way under it
    for (let x = 0; x < MW; x++) { const t = Math.round(1.4 + Math.sin(x / 17) * 0.8), f = Math.round(6 + Math.sin(x / 11) * 0.7 + Math.sin(x / 5) * 0.5); for (let y = 0; y <= f; y++) K.set(x, y, y <= t ? 'H' : 'G'); for (let y = f + 1; y <= f + 5; y++) if (x > 116 && x < 271) K.set(x, y, 's'); }
    K.rect(AT.ledges.x - 4, 5, AT.ledges.x + 4, 8, 'u');

    // -- the three shelves, wide enough for a yeti to run in
    const shelf = (y0, y1, x1, seed) => { for (let y = y0; y <= y1; y++) { const l = 9 + Math.round(wob(y * 3, seed)), r = x1 + Math.round(wob(y * 4, seed + 1)); for (let x = l; x <= r; x++) K.set(x, y, 's'); } };
    shelf(94, 114, 88, 1); shelf(68, 90, 88, 2); shelf(42, 64, 90, 3);
    // -- the slope under the cornice, with a crack on each side of it
    for (let y = 12; y <= 34; y++) for (let x = 9 + Math.round(wob(y * 3, 4)); x <= 113; x++) K.set(x, y, 's');
    way([[96, 44], [97, 32]], 7, 's');
    drift(3, 88, 91, 1, [38, 56]); drift(3, 88, 65, 2, [42, 60]);

    // -- the bowl. Its sides are drawn as strokes going down to the middle
    const Q = AT.hollow; blob(Q.x, Q.y, Q.rx + 6, Q.ry + 3, 's', 0.03, 2);
    for (let y = Q.y - Q.ry; y <= Q.y + Q.ry; y++) for (let x = Q.x - Q.rx; x <= Q.x + Q.rx; x++) { const dx = (x - Q.x) / Q.rx, dy = (y - Q.y) / Q.ry, d = Math.hypot(dx, dy); if (d > 0.985) continue; K.set(x, y, d < 0.72 ? 'h' : Math.abs(dy) > Math.abs(dx) * 1.5 ? (dy < 0 ? '3' : '4') : (dx < 0) === (dy < 0) ? '2' : '1'); }
    // -- the pond, and the rings at one end of it
    const O = AT.rink, N = AT.rings; blob(O.x, O.y, O.rx + 6, O.ry + 3, 's', 0.02, 5); blob(O.x, O.y, O.rx - 0.4, O.ry - 0.4, 'i', 0, 7);
    for (const [r, c] of [[13, 'j'], [10.4, 'i'], [7.4, 'j'], [5.4, 'i'], [3.6, 'k']]) for (let y = N.y - 8; y <= N.y + 8; y++) for (let x = N.x - 14; x <= N.x + 14; x++) if (Math.hypot(x - N.x, (y - N.y) * AS) <= r) K.set(x, y, c);
    // -- the white field: flat, no trees, and hundreds of small prints
    for (let y = 9; y <= 35; y++) for (let x = 214 + Math.round(wob(y * 3, 6)); x <= 270; x++) K.set(x, y, 's');
    for (let n = 0; n < 7; n++) { const a = n * 1.3; for (let s = 0; s < 70; s += 2) K.set(Math.round(248 + Math.sin(s / 11 + a) * (22 - n)), Math.round(21 + Math.sin(s / 7 + a * 2.1) * 10), '.'); }

    // -- ways through the firs: the lane with the chimneys, and what leaves it
    way([[150, 119], [150, 108], [146, 103]], 6, 's'); way(AT.trail.rink.slice(0, 8), 6, 's'); way([[270, 46], [268, 36]], 6, 's');
    way([[146, 103], [128, 101], [92, 101], [86, 101]], 7, 's'); way([[128, 104], [112, 112], [86, 111]], 4, 's');
    way([[143, 100], [140, 90], [139, 76]], 7, 's'); way([[152, 50], [164, 45], [176, 42]], 7, 's'); way([[176, 61], [195, 61]], 5, 's'); way([[180, 61], [183, 51], [176, 42]], 6, 's'); way([[240, 98], [234, 88], [230, 78]], 4, 's');
    way([[89, 53], [104, 56]], 4, 's'); way([[88, 80], [108, 72]], 4, 's');
    for (const c of AT.chimneys) blob(c.x, c.y, 11, 5, 's', 0.05, c.x);
    // -- the last long drift, with the mound standing in it
    drift(116, 146, 39, 5); drift(212, 260, 39, 6); drift(96, 131, 83, 8); drift(148, 196, 84, 9);
    // a ridge across the short way from the bowl to the mound: thrown over it you're there, and on foot you go round by the pond
    drift(140, 176, 49, 7, [150, 164]);
    // the drift across the first lane: nobody sees it's the way on until something throws them over it
    for (let y = 95; y <= 106; y++) { const l = 93 + Math.round(wob(y * 5, 2)); for (let x = l; x <= l + 7; x++) K.set(x, y, 'D'); if (y === 106) for (let x = l; x <= l + 7; x++) { K.set(x, y, 'c'); K.set(x, y + 1, 'd'); K.set(x, y + 2, 'e'); } }

    // -- the mound
    const Mo = AT.mound, half = (y) => { const d = Math.abs(y - 23) / 13; return Math.round(41 * Math.pow(Math.max(0, 1 - Math.pow(d, 4)), 0.25)); };
    way([[122, 24], [130, 40]], 5, 's'); for (let y = 10; y <= 42; y++) for (let x = Mo.x - 53; x <= Mo.x + 52; x++) if (((x - Mo.x) / 53) ** 4 + ((y - 25) / 18) ** 4 <= 1 && !'Dcde'.includes(K.get(x, y))) K.set(x, y, 's');
    for (let y = 11; y <= 35; y++) { const w = half(y); for (let x = Mo.x - w; x <= Mo.x + w; x++) K.set(x, y, 'M'); }
    for (let x = Mo.x - 41; x <= Mo.x + 41; x++) { let y = 35; while (y > 11 && K.get(x, y) !== 'M') y--; const t = y - 3; for (let j = t; j <= y + 2; j++) K.set(x, j, j <= t + 2 ? 'm' : 'n'); K.set(x, t - 1, 'c'); }
    // four mouths. The south and north ones are seen from in front and behind, the other two from the side
    const mouth = (cx, y0, w, h) => { for (let y = 0; y < h; y++) { const q = w - Math.max(0, 2 - y); for (let x = -q; x <= q; x++) K.set(cx + x, y0 + y, 'K'); } };
    mouth(Mo.x, 32, 7, 6); mouth(Mo.x, 11, 6, 2); K.rect(Mo.x - 42, 24, Mo.x - 34, 27, 'K'); K.rect(Mo.x + 34, 24, Mo.x + 42, 27, 'K');
    for (const s of [-1, 1]) for (let x = 33; x <= 42; x++) { K.set(Mo.x + s * x, 23, 'n'); K.set(Mo.x + s * x, 22, 'm'); }
    // where feet have been: into all four of them
    for (let y = 38; y <= 46; y++) for (let x = 164; x <= 188; x++) { const d = Math.hypot((x - 176) / 11, (y - 38) / 8); if (K.get(x, y) === 's' && d < 0.62 + 0.3 * W.fx.hash(x, y, 4)) K.set(x, y, 'p'); } way([[133, 26], [124, 27]], 2, 'p', (c) => c === 's'); way([[219, 26], [232, 26]], 2, 'p', (c) => c === 's');

    // -- the cornice, the two gullies, and the crack on each side
    for (let x = 14; x <= 111; x++) { const b = Math.round(13 + Math.sin((x - 14) / 97 * Math.PI) * 3 + wob(x, 3) * 0.5); for (let y = 7; y < b; y++) K.set(x, y, 'C'); K.set(x, b, 'x'); }
    for (let y = 17; y <= 34; y++) for (let x = 40; x <= 112; x++) { const u = (y - 17) / 14, rx = 84 + u * 24, lx = 45 - u * 8; if (K.get(x, y) === 's') { if (Math.abs(x - rx) < 8 - u * 2) K.set(x, y, 'z'); else if (Math.abs(x - lx) < 8 - u * 2) K.set(x, y, 'y'); } }
    const crack = (x, y0, y1, w, seed) => { for (let y = y0; y <= y1; y++) { const c = x + Math.round(wob(y * 2.4, seed) * 1.6), t = Math.min(1, Math.min(y - y0 + 1, y1 - y + 1) / 3), h = Math.round(w * t); for (let i = -h; i <= h; i++) K.set(c + i, y, 'R'); K.set(c - h - 1, y, 'v'); K.set(c + h + 1, y, 'v'); } for (let i = x - w - 4; i <= x + w + 4; i++) for (let y = y1; y >= y0; y--) if (K.get(i, y) === 'R' && K.get(i, y - 1) !== 'R') { K.set(i, y, 'q'); K.set(i, y + 1, 'q'); break; } };
    crack(118, 8, 40, 5, 1); crack(33, 16, 38, 3, 2);
    // the rock you wait behind stands between the gullies, open to the south: in its lap is a pocket of snow, straight over the
    // third drift. Thrown the whole way you hit the rock; dropped short, you land in the pocket
    for (let y = 18; y <= 36; y++) for (let x = 42; x <= 86; x++) { const q = ((x - 64) / 18) ** 2 + ((y - 34) / 13) ** 2, n = ((x - 64) / 12) ** 2 + ((y - 35) / 5.4) ** 2, k = 1 + Math.sin(x * 0.9 + y) * 0.07; if (q <= k && n > 1) K.set(x, y, 'r'); }
    drift(3, 87, 38, 3, [54, 74]);
    // two shoulders of rock come up through it, one under the left crack and one at the other end, so nobody walks along the top of it to either chest
    for (const [x0, x1] of [[26, 48], [80, 88]]) for (let x = x0; x <= x1; x++) for (let y = 31 + Math.abs(((x * 7) % 3) - 1); y <= 40; y++) if ('aADc'.includes(K.get(x, y)) || (y < 38 && K.get(x, y) === 's')) K.set(x, y, 'r');
    // a few firs that stand by themselves, each in the lee of something
    for (const [x, y] of [[12, 112], [78, 113], [14, 88], [74, 87], [82, 62], [12, 61], [108, 34], [272, 14], [214, 44], [192, 50]]) K.rect(x - 3, y - 6, x + 3, y, 'F');
    for (let y = 5; y <= 36; y++) for (let x = 4; x <= 124; x++) if (K.get(x, y) === 'F' && (y < 12 || x > 106)) K.set(x, y, 's');
    firs(K, legend, (c) => c === 'F', 41);
    // the wind: long ridges, all leaning one way, each with its dark lee. Only in the open, so the paths stay plain
    const openAt = (x, y) => [[-9, 0], [9, 0], [0, -4], [0, 4]].every(([i, j]) => K.in(x + i, y + j) && T[K.get(x + i, y + j)] && !T[K.get(x + i, y + j)].solid);
    const ridge = (x, y) => { const u = (x * 0.5 + y * 1.9) / 4.6, v = x - y * 1.1, w = u + Math.sin(v / 19) * 0.8, here = Math.sin(v / 13 + Math.floor(u / 6.283) * 2.7) + Math.sin(v / 31); return here < -0.55 ? null : Math.sin(w) > 0.84 ? 'S' : Math.sin(w) > 0.2 && Math.cos(w) < 0 ? 'Z' : null; };
    const wind = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (K.get(x, y) === 's' && openAt(x, y)) { const c = ridge(x, y); if (c) wind.push([x, y, c]); } for (const [x, y, c] of wind) K.set(x, y, c);
    for (let y = 1; y < MH; y++) for (let x = 0; x < MW; x++) if ('sSZ'.includes(K.get(x, y))) { let d = 0; for (let j = 1; j <= 5 && !d; j++) { if (!K.in(x, y - j)) break; const c = K.get(x, y - j); if (c === 'd' || c === 'e') d = j; else if (!'sSZoO'.includes(c)) break; } if (d) K.set(x, y, d <= 2 ? 'O' : 'o'); }
    // the mark at the west end of the pond
    K.rect(194, 58, 216, 64, 'X'); for (let y = 58; y <= 64; y++) { K.set(194, y, 'B'); K.set(216, y, 'B'); } for (let x = 198; x < 216; x += 4) for (const y of [58, 64]) K.set(x, y, 'B');   // scratches to count by
    // a bare cell shut in on every side by trees or rock is no place to drop into: it's a tree too
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if ('sSZoOa'.includes(K.get(x, y)) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => { const c = K.get(x + i, y + j), t = T[c] || legend[c]; return t && (t.solid || 'cD'.includes(c)); })) K.set(x, y, 'F');
    for (let y = 0; y < MH; y++) for (const x of [0, 1, MW - 2, MW - 1]) if ('sSZoO'.includes(K.get(x, y))) K.set(x, y, 'F');   // no way off the edge
    // ribs, a skull and odd bones, in the bowl
    const bones = (x, y, rows) => rows.forEach((row, j) => Array.from(row).forEach((c, i) => { if (c === ' ') return; const k = String.fromCharCode(0xF000 + c.charCodeAt(0) % 0x700); legend[k] = Object.assign({}, T.b, { glyphs: undefined, glyph: c }); K.set(x + i, y + j, k); }));
    bones(124, 56, ['╭╭╭╭╭╭╮  ', '┼┼┼┼┼┼┼━━', '╰╰╰╰╰╰╯  ']); bones(146, 67, [' ╭╭╭╭╮ ', '━┼┼┼┼┼━', ' ╰╰╰╰╯ ']); bones(140, 58, ['▟▀▀▙', '▜▖▗▛', ' ▚▞ ']); bones(116, 65, ['●━━━●']); bones(152, 58, ['●━━●']); bones(130, 71, ['●━━━●']);
    for (const [x, y] of [[126, 60], [128, 61], [131, 60], [144, 65], [146, 65], [147, 64], [138, 57], [152, 60], [121, 65], [140, 70], [142, 70]]) K.set(x, y, 'b');
    for (let x = 130; x < 170; x++) if ('sSZoO'.includes(K.get(x, 119))) K.set(x, 119, 'w');   // the whole width of the way in
    return { map: K.rows(), legend };
  }

  // ---------------------------------------------------------------- his prints
  // One print is seven columns by three or four rows, pressed into the snow: a long round heel and three toes the way he went. Drawn as
  // an effect under everything (W.fx); how sharp one is comes from how long ago it was and how open the ground is.
  const PRINT = { n: ['▗ ▄ ▖', '▟███▙', '▐███▌', ' ▜█▛ '], s: [' ▟█▙ ', '▐███▌', '▜███▛', '▝ ▀ ▘'], e: ['▗▄▟██▖▘', '██████▐', '▝▀▜██▘▖'], w: ['▝▗██▙▄▖', '▌██████', '▗▝██▛▀▘'] };
  const INK = [22, 29, 46];
  S.prints = (z, trails) => {
    const all = []; for (const pts of trails) { let side = 1, left = 6; for (let n = 0; n + 1 < pts.length; n++) { const [ax, ay] = pts[n], [bx, by] = pts[n + 1], dx = bx - ax, dy = (by - ay) * AS, L = Math.hypot(dx, dy), dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n'; for (let s = left; ; s += 15) { if (s > L) { left = s - L; break; } side = -side; all.push({ x: Math.round(ax + dx / L * s - dy / L * side * 3.4), y: Math.round(ay + (dy / L * s + dx / L * side * 3.4) / AS), dir }); } } }
    // in the open the snow has nearly filled them; among trees or under a drift they are sharp
    for (const q of all) { let n = 0; for (let j = -4; j <= 4; j++) for (let i = -8; i <= 8; i++) { const t = z.tileAt(q.x + i, q.y + j); if (t.fir || t.drift) n++; } q.k = Math.min(1, 0.28 + n / 40); }
    return W.fx.add(z, { life: 1e9, still: true, draw(pen) { for (const q of all) { const a = PRINT[q.dir]; a.forEach((row, j) => Array.from(row).forEach((c, i) => { if (c === ' ') return; const X = q.x + i - 2, Y = q.y + j - 1, t = z.tileAt(X, Y); if (t.solid || t.ice || !t._bg) return; const f = W.fx.mix(t._bg[0], INK, q.k * 0.85); pen.put(X, Y, c, [f[0] * 0.8, f[1] * 0.8, f[2] * 0.8]); })); } } });
  };

  // ---------------------------------------------------------------- chimneys: all there is to see of a cottage
  const CHIM = [' ▄▄▄▄▄ ', ' █▒▒▒█ ', '  ███  ', '▄▟███▙▄'];
  G.registerEntityKind('snowchimney', { layer: 2, remember: true, verb: () => 'climb down', defaults: { solid: true, glyph: '▓', color: '#c8b8a8', name: 'a chimney' },
    init(e, z) { e.sprite = CHIM; e.spriteAnchor = { x: 3, y: 2 }; e.footprint = true; e.isLit = e.n === 0 || e.n === 2 || !!(z.data.stoves && z.data.stoves[e.n]); if (e.isLit) e.light = { radius: 3.2, color: '#ffb870', intensity: 0.7, flicker: 0.12 };
      e.spriteBg = '#2a1f24'; e.spriteColor = (c, i, j) => (j === 0 || (j === 3 && (i < 2 || i > 4)) ? '#eef3fc' : c === '▒' ? (e.isLit ? '#ffb060' : '#4a3c42') : (i + j) % 2 ? '#8a5a50' : '#9a6a5c'); },
    descExtra: (e) => (e.isLit ? 'Smoke is coming out of this chimney, from a cottage under your feet with its stove lit.' : 'There\'s no smoke coming out of this chimney, but there\'s a cottage under your feet all the same.'),
    onBump(e) { if (e.n && !G.realm.candle.have()) { W.log('The rungs are icy, and your lantern is only bright enough to show you the first one. The first cottage is as far as it will get you.', 'c-warn'); return; } W.goto('tw_snowcot' + (e.n + 1)); } });
  S.smoke = (z, e) => W.fx.add(z, { life: 1e9, layer: 'air', until: () => e.dead, draw(pen, t) {
    if (!e.isLit) return; const T1 = W.fx.calm() ? t * 0.4 : t;
for (let n = 0; n < 15; n++) { const u = (n / 15 + T1 * 0.07) % 1, y = e.y - 3 - u * 12, x = e.x + Math.sin(u * 5 + T1 * 0.6) * (0.4 + u * 2) + u * 8, r = 0.7 + u * 3.4, a = 0.55 * (1 - u) * Math.min(1, u * 8); for (let j = -2; j <= 2; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i, j * AS) / r; if (d < 1) pen.glow(x + i, y + j, [150, 152, 168], a * (1 - d * d)); } }
  } });

  // it snows, thinly, the whole time. The flakes belong to the ground, not to the window: walking doesn't drag them along
  S.snowfall = (z, count = 70) => W.fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen, t) {
    const n = W.fx.calm() ? Math.min(count, 30) : count, VW = W.VIEW_W + 4, VH = W.VIEW_H + 4, ox = z.player.x - (VW >> 1), oy = z.player.y - (VH >> 1), wrap = (v, m) => ((v % m) + m) % m;
    for (let i = 0; i < n; i++) { const x = W.fx.hash(i, 7, 2) * VW + t * 2.2 + Math.sin(t * 0.8 + i) * 2, y = W.fx.hash(i, 5, 1) * VH + t * (3 + W.fx.hash(i, 2, 9) * 4); pen.put(ox + wrap(x - ox, VW), oy + wrap(y - oy, VH), i % 4 ? '·' : '•', i % 4 ? [168, 182, 210] : [220, 230, 246]); }
  } });

  // ---------------------------------------------------------------- the zone
  G.registerZone(G.mapkit.late(Object.assign({
    id: 'tw_snow', name: 'the snowy forest', scale: 3, realm: 'snow', wakes: true, reachUp: true, map: null, legend: null, spawn: AT.arrive, entries: { wood: AT.arrive, s: { x: 176, y: 42 }, w: { x: 130, y: 26 }, e: { x: 222, y: 26 }, n: { x: 176, y: 9 } },
    candle: { kind: 'warmth', hand: 14, down: 14, after: 0 }, noVault: () => 'You can\'t vault here. The pole goes straight down into the snow up to your hand.',
    entities: AT.chimneys.map((c, n) => ({ kind: 'snowchimney', id: 'snow_chimney' + (n + 1), n, x: c.x, y: c.y })),
    // two steps into a black mouth and you are in the hall, by the tunnel on that side
    onFrame(z, dt) { if (S.woodFrame) S.woodFrame(z, dt); if (W.zone !== z) return; const p = z.player; if (z.t < 0.4 || z.tileAt(p.x, p.y).name !== 'a black mouth') return; if (!G.realm.candle.have()) { z.cold = 1; return; } const dx = p.x - AT.mound.x, dy = p.y - 24, side = Math.abs(dx) > 25 ? (dx < 0 ? 'w' : 'e') : dy < 0 ? 'n' : 's', at = G.data.zones.tw_snowcave.entries[side]; W.goto('tw_snowcave', at.x, at.y); },
    onEnter(z) { G.discover('n_twsnow'); S.prints(z, Object.values(AT.trail)); for (const e of z.entities.filter((o) => o.kind === 'snowchimney')) S.smoke(z, e); S.snowfall(z); if (S.life) S.life(z); },
  }, LIGHT), build));
  G.registerNote({ id: 'n_twsnow', cat: 'places', title: 'the snowy forest', text: 'It has snowed here for so long that the cottages are buried and only the chimneys stick out. I can walk along the top of the snow as long as I keep moving.' });

  // you are dark against high ground, and light against everything else
  const color0 = W.playerColor; W.playerColor = () => { const z = W.zone, c = color0(); if (!z || !/^tw_snow/.test(z.id) || W.hurtT > 0) return c; const b = z.tileAt(z.player.x, z.player.y)._bg; return b && b[0][1] > 140 ? '#10131e' : c; };
})();
