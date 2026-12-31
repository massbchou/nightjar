// The roots, the dark place under the Hollow Tree north of the waterworks: map and numbers, with no drawing
// (docs/wiki/57-works-glass.md "Underground"). The place itself: works-roots.js; the fight in the middle: works-bellows.js.
// Distances are cells of the scale-2 map: you walk about 17 a second sideways and 10.6 up and down.
(function (root) {
  const D = root.DARK_CORE;
  const R = root.ROOTS_CORE = {
    ZID: 'roots', W: 170, H: 84, CX: 86, CY: 42,
    HAND_R: 4,                 // the lamp in your hand: light radius in world units (a lamp set down has DARK_CORE.LAMP_R)
    // draughts: everywhere at once, one way and then the other. `up` seconds of streaming leaves before each
    WIND: { still: 4, up: 1.5, blow: 2, push: 0.16, lee: 4 },
    // where it blows: [x0, y0, x1, y1, 'v' | 'h']
    LANES: [[32, 16, 37, 68, 'v'], [21, 16, 26, 68, 'v'], [10, 16, 15, 68, 'v'], [58, 21, 114, 24, 'h'], [140, 34, 168, 41, 'h'], [141, 18, 163, 21, 'h']],
    // pale roots: they grow from base to tip while a lamp set down within `near` cells of the tip burns, and are walked on.
    // `won`: the post whose light holds them for good. Each step is a pair of cells
    PALE: [
      { id: 'cellar', won: 'c1', pts: [[85, 64], [85, 68]] },
      { id: 'gap1', won: 'c2', pts: [[147, 50], [139, 50], [139, 45]] },
      { id: 'gap2', won: 'c2', pts: [[152, 28], [152, 49]] },
      { id: 'gap3', won: 'c2', pts: [[158, 62], [150, 62], [150, 55]] },
    ],
    PALE_GROW: 9, PALE_NEAR: 9, PALE_WAIT: 1,      // cells a second; how near the lamp must be; seconds of creaking before it draws back
    FALL: 15,
    // black roots. reach: how far off a lamp or your lit hand draws one; warm: how far off you do, in the dark
    SNATCH: { hp: 40, thick: 70, reach: 18, larder: 32, warm: 9, creep: 7, drag: 6, haul: 9, back: 14, long: 34, dmg: 14, tell: 0.55, every: 1.7, sulk: 3.5, drink: 2.4, stump: 3 },
    // [id, x, y, the post that ends them, larder?]
    BLACK: [['w1', 37, 30, 'c1'], ['w2', 20, 52, 'c1'], ['w3', 15, 34, 'c1'], ['r1', 118, 28, 'c2'], ['r2', 60, 57, 'c1'], ['g1', 162, 67, 'c2'], ['larder', 86, 12, null, true]],
    MOUTH: { x0: 84, x1: 88, y0: 57, y1: 59, dark: 20 },   // the den's mouth: it stays shut while a lamp burns within `dark` cells
    CRACK: { x0: 85, x1: 87, y0: 16, y1: 19 },
    DEN: { x: 86, y: 42, rx: 33, ry: 14 },
    CLAMPS: [[65, 33], [86, 32], [107, 33], [65, 52], [86, 52], [107, 52]],   // the foot of each, two rows of three
    BELLOWS: {
      hp: 620, ff: [6000, 6000], rows: [37, 47], ends: [67, 105],                  // it breathes along one row of clamps or the other, from one end or the other
      sideways: 11, updown: 5, tell: 1.1, blow: 1.4, rest: [0.7, 1.5], turn: 0.7,  // cells a second; turn: the chance that this breath goes the other way from the last
      half: 5, push: 0.11, drag: 0.1, fire: 30, bite: 36, eat: 70,                 // half: rows either side of its own; push, drag: seconds a cell
      belly: 9, cold: 0.1, warm: 0.35, mend: 6, mendAfter: 10,       // it never mends back over a phase line
      roll: { lean: 1.3, tell: 1, dmg: 28, rows: 3 }, cough: { every: 5, n: 3, dmg: 20, tell: 1 }, quick: 0.8,   // quick: in the last phase it breathes in straight after breathing out, with this much warning
      burn: 14, ash: 8, spent: 18, eaten: 5, swing: 5, leave: 4,
    },
  };
  R.build = (kit) => {
    const K = kit.grid(R.W, R.H, '#', 57), open = (c) => c === '#' || c === 'R';
    // the ring walk round the taproot, and the den under it
    K.disc(R.CX, R.CY, 44, 21, '.'); K.disc(R.CX, R.CY, 38, 17.4, 'R'); K.disc(R.DEN.x, R.DEN.y, R.DEN.rx, R.DEN.ry, ','); K.disc(R.CX, R.CY, 5, 1.2, 'R');
    K.rect(R.MOUTH.x0, 55, R.MOUTH.x1, 61, '.', open); K.rect(R.MOUTH.x0, R.MOUTH.y0, R.MOUTH.x1, R.MOUTH.y1, 'K');
    // ---- south: the colliers' cellar, square and tidy, and the first gap
    K.rect(64, 70, 108, 80, 'f'); K.rect(84, 62, 88, 70, '.'); K.rect(83, 65, 89, 67, ':'); K.set(86, 81, 'f');
    for (const x of [70, 78, 94, 102]) { K.set(x, 74, 'o'); K.set(x + 1, 74, 'o'); }
    K.rect(64, 70, 66, 71, 'S'); K.rect(105, 70, 108, 71, 'S'); K.rect(105, 79, 108, 80, 'S');
    // ---- west: the windings, three long galleries joined at alternate ends, with places to stand out of the wind
    K.rect(38, 40, 44, 44, '.', open);
    for (const x of [32, 21, 10]) K.rect(x, 14, x + 5, 70, '.', open);
    K.rect(21, 10, 37, 14, '.', open); K.rect(10, 70, 26, 74, '.', open); K.rect(32, 70, 37, 73, '.', open);
    for (const [x, y] of [[38, 22], [38, 58], [30, 32], [30, 50], [27, 24], [27, 44], [27, 60], [19, 34], [19, 52], [16, 26], [16, 46], [16, 62], [8, 36], [8, 56]]) K.rect(x, y, x + 1, y + 2, '.', open);
    for (const [x, y] of [[33, 28], [36, 50], [22, 38], [25, 56], [11, 60], [14, 42], [11, 24]]) { K.set(x, y, 'o'); K.set(x + 1, y, 'o'); }
    K.rect(10, 9, 15, 14, '.', open); K.disc(12, 7, 8, 3.8, '.', open);                      // the first charcoal post
    // ---- east: the gap, a cavern with no floor
    K.disc(151, 42, 17, 35, ':', open); K.rect(R.W - 2, 0, R.W - 1, R.H - 1, '#');
    K.rect(128, 40, 136, 44, '.'); K.disc(137, 42, 5, 3, '.');
    K.disc(153, 52, 6, 3.4, '.'); K.disc(151, 24, 10, 4.4, '.'); K.disc(162, 62, 4.4, 3, '.');
    for (const [x, y] of [[145, 23], [156, 23]]) { K.set(x, y, 'o'); K.set(x + 1, y, 'o'); }
    // ---- north: the larder, and the crack into it. Two niches off the ring, out of the wind
    K.disc(86, 9, 24, 5.6, '.'); K.rect(R.CRACK.x0, 13, R.CRACK.x1, 22, '.'); K.rect(R.CRACK.x0, R.CRACK.y0, R.CRACK.x1, R.CRACK.y1, 'K');
    K.rect(72, 18, 77, 21, '.', open); K.rect(95, 18, 100, 21, '.', open);
    K.set(86, 27, '.');                                                                       // the stair up, past the den
    return K.rows();
  };
  Object.assign(D.POSTS, {
    c1: { zone: 'roots', x: 12, y: 6, way: [[86, 78], [86, 71], [86, 63], [64, 58], [47, 50], [41, 42], [35, 34], [35, 20], [28, 12], [24, 24], [24, 40], [24, 58], [18, 72], [13, 60], [13, 44], [13, 28], [13, 12]] },
    c2: { zone: 'roots', x: 151, y: 24, way: [[108, 58], [124, 50], [130, 42], [138, 42], [152, 52], [152, 38], [151, 28]] },
    c3: { zone: 'roots', x: 98, y: 31, way: [[86, 55], [74, 40], [98, 40]] },
  });
  Object.assign(D.STAND, { c1: { secs: 24, gulps: 5, waves: [[1, 1, 0], [6, 1, 0], [13, 2, 0]] }, c2: { secs: 32, gulps: 7, waves: [[1, 2, 0], [10, 2, 0], [19, 2, 1]] } });
  Object.assign(D.EDGES, { c1: [[6, 5], [19, 8], [8, 9]], c2: [[143, 26], [159, 25], [148, 20], [156, 27]] });
  // the cells of a pale root, base first: each step is a pair, so it's wide enough to walk on without thinking
  R.steps = (p) => {
    const out = [];
    for (let k = 0; k + 1 < p.pts.length; k++) { const [ax, ay] = p.pts[k], [bx, by] = p.pts[k + 1], dx = Math.sign(bx - ax), dy = Math.sign(by - ay); for (let x = ax, y = ay; ; x += dx, y += dy) { out.push(dx ? [[x, y], [x, y + 1]] : [[x, y], [x + 1, y]]); if (x === bx && y === by) break; } }
    return out;
  };
  R.inDen = (x, y, g = 0) => Math.pow((x - R.DEN.x) / (R.DEN.rx + g), 2) + Math.pow((y - R.DEN.y) / (R.DEN.ry + g), 2) <= 1;
  // the wind at time t: { on, up (0..1 while it's coming), dir }
  R.wind = (t, early = 0) => { const Wd = R.WIND, len = Wd.still + Wd.up + Wd.blow, n = Math.floor(t / len), s = t - n * len, dir = n % 2 ? -1 : 1, from = Wd.still - early; return s >= Wd.still + Wd.up ? { on: true, up: 1, dir } : s >= from ? { on: false, up: (s - from) / (Wd.up + early), dir } : { on: false, up: 0, dir }; };
})(typeof window !== 'undefined' ? window : globalThis);
