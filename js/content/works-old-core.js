// The old workings, the dark place behind the waterworks' iron door (section 3): map, numbers and rules, with no drawing and no G
// (docs/wiki/58-works-iron.md "Underground"). The place itself: works-old.js; the fight at the bottom: works-bloom.js.
// Distances are cells of the scale-2 map: you walk about 17 a second sideways and 10.6 up and down.
(function (root) {
  const D = root.DARK_CORE;
  const O = root.OLD_CORE = {
    ZID: 'workings', W: 168, H: 101,
    ENTRY: { x: 74, y: 33 }, HAND_R: 4,
    // ---- fire damp. A crack's cloud spreads `v` steps a second to `far` (a step sideways counts `side`). Until it's `thick` seconds old a
    // flame in it lights the crack; after that the whole room goes up. `fast` cracks do all of it that much sooner
    GAS: { v: 1.5, far: 11, side: 0.6, thick: 10.5, fast: 1.55, start: 1, bang: 0.16, near: 5, down: 0.7, choke: 0.05, chokeGrow: 0.03, chokeEvery: 0.5 },
    ROOMS: {
      a: { name: 'the first pillars', x0: 38, y0: 28, x1: 60, y1: 46, door: [60, 37] },
      b: { name: 'the second pillars', x0: 6, y0: 28, x1: 32, y1: 46, door: [32, 37] },
      c: { name: 'the last pillars', x0: 6, y0: 5, x1: 32, y1: 22, door: [18, 22] },
    },
    // [room, x, y of the crack in the wall, x, y of the floor in front, fast]. `t` is the one in the lamp room, which teaches
    CRACKS: [
      ['t', 96, 31, 96, 32], ['a', 50, 27, 50, 28], ['a', 42, 47, 42, 46], ['a', 57, 47, 57, 46],
      ['b', 29, 27, 29, 28], ['b', 5, 30, 6, 30], ['b', 20, 47, 20, 46, true],
      ['c', 33, 20, 32, 20], ['c', 9, 4, 9, 5, true], ['c', 28, 4, 28, 5, true],
    ],
    // ---- the doors. Nine chambers, three across and three down (0 to 8), and the wind. It takes the shortest way that's open from the fan to
    // the chimney; the still air lies everywhere else. Found by search: from any setting of the doors there's an answer
    CH: { x: [107, 129, 151], y: [24, 34, 44], w: 14, h: 6 },
    LINKS: [[0, 1], [0, 3], [1, 2], [1, 4], [2, 5], [3, 4], [3, 6], [4, 5], [4, 7], [5, 8], [6, 7], [7, 8]],
    DOORS: [[1, 2, true], [7, 8, false], [4, 5, false], [5, 8, false]],   // [chamber, chamber, open to start with]
    DIP: { x0: 106, y0: 23, x1: 166, y1: 50 },
    FAN: 1, CHIMNEY: 2, IN: 3, POST: 8, STILL: { breath: 2.2, every: 0.5, hurt: 0.07, grow: 0.04, slide: 1.1 },
    // ---- the knocking: boards in the walls of the long gallery. A round: how many boards, and how many seconds over what the walk takes
    BOARDS: [[50, 4], [66, 4], [84, 4], [102, 4], [118, 4], [44, 12], [125, 12], [56, 20], [72, 20], [98, 20], [114, 20]], LAST: [80, 31],
    ROUNDS: [{ n: 1, more: 2.2 }, { n: 1, more: 1.6 }, { n: 2, more: 1.6 }, { n: 1, more: 1.1 }, { n: 2, more: 1.1 }],
    // ---- firedogs: cold and hard, warm and quick, chilled and brittle
    DOG: { hp: 70, see: 26, creep: 1.6, run: 5.4, bite: 17, every: 1.1, warmIn: 1.6, warmFor: 7, lie: 3, cold: 0.04, brittle: 6, puff: 1 },
    DOGS: [['b', 17, 35], ['c', 16, 12], ['c', 9, 20], ['s', 78, 47], ['s', 91, 49], ['d', 134, 47]],
    // ---- the Bloom (works-bloom.js). Heat: 0 black, 1 red (soft from here), 2 orange, 3 white, only at the very end
    BLOOM: {
      ff: [10000, 10000], at: [58, 76], wake: 13, leave: 4, dents: 3, dent: 34,       // dent: damage that makes one dent
      heatUp: 0.95, cool: 0.085, max: 2.6, soft: 1, hot: 1.9,                       // a second over a lit line, and off it
      walk: [5, 7.5, 10], rest: [[1.1, 1.6], [0.8, 1.2], [0.55, 0.95]],              // cells a second and seconds between blows, by heat
      stamp: { tell: 0.85, dmg: 26, lane: 26 }, arms: { tell: 0.95, dmg: 32, low: 2 }, slab: { tell: 1, dmg: 28 }, sweep: { tell: 0.65, dmg: 26 },
      charge: { tell: 0.75, dmg: 32, speed: 40, far: 44 }, spit: { tell: 0.9, dmg: 20, n: 5 }, print: { dmg: 12, secs: 5 },
      steam: { dmg: 14, tell: 0.7 }, dazed: 2.8, stand: 1.4, learn: 2, bend: 3, shy: 34,   // learn, bend: plates off before it does; shy: how near you must be for it to follow you over the water then
      jet: { dmg: 9, every: 0.7 }, lump: { speed: 21, dmg: 16, pause: 0.9, kicks: 2 },
    },
    // three lines of jets [x0, x1, y, the valve's x], the quenching trough, the mould, two beds of sand
    LINES: [[38, 66, 67, 69], [40, 68, 88, 71], [98, 128, 72, 95]], TROUGH: { x0: 80, x1: 87, y0: 65, y1: 90 }, MOULD: { x: 116, y: 91 }, SAND: [[28, 74, 48, 81], [122, 78, 140, 86]],
    FLOOR: { x0: 24, y0: 56, x1: 143, y1: 99 }, GATE: { x0: 79, x1: 89, y: 54 },
  };
  O.build = (kit) => {
    const K = kit.grid(O.W, O.H, '#', 91);
    K.rect(68, 32, 100, 42, 'f'); K.rect(O.ENTRY.x, O.ENTRY.y - 2, O.ENTRY.x, O.ENTRY.y - 2, 'f');   // the lamp room, and the iron door in the rock above it
    // west: three rooms of coal with the pillars left in
    K.rect(61, 36, 67, 38, '.'); K.rect(33, 36, 37, 38, '.'); K.rect(13, 23, 23, 27, '.');
    for (const k in O.ROOMS) { const r = O.ROOMS[k]; K.rect(r.x0, r.y0, r.x1, r.y1, '.'); }
    for (const [x, y, w, h] of [[42, 31, 4, 3], [51, 30, 5, 3], [46, 36, 4, 3], [55, 36, 3, 4], [40, 38, 3, 4], [46, 42, 6, 2],
      [10, 31, 5, 3], [20, 30, 6, 3], [9, 37, 3, 4], [15, 37, 6, 3], [25, 36, 4, 4], [13, 43, 5, 2], [23, 43, 5, 2], [26, 28, 1, 2],
      [9, 8, 5, 3], [18, 7, 6, 3], [10, 14, 4, 4], [18, 13, 5, 4], [26, 9, 4, 3], [26, 15, 4, 4], [12, 5, 1, 2]]) K.rect(x, y, x + w - 1, y + h - 1, 'c');
    // east: the nine chambers
    K.rect(101, 36, 106, 38, '.'); const C = O.CH;
    for (let i = 0; i < 9; i++) { const x = C.x[i % 3], y = C.y[Math.floor(i / 3)]; K.rect(x, y, x + C.w - 1, y + C.h - 1, '.'); }
    for (const [a, b] of O.LINKS) { const q = O.link(a, b); K.rect(q.x0, q.y0, q.x1, q.y1, '.'); }
    // the nine chambers are cut into one big dip with nothing between them but low walls, so you can see over the lot
    const dip = O.DIP; for (let y = dip.y0; y <= dip.y1; y++) for (let x = dip.x0; x <= dip.x1; x++) K.rect(x, y, x, y, 'w', (c) => c === '#');
    // north: the long gallery
    K.rect(82, 20, 88, 31, '.'); K.rect(45, 5, 124, 19, '.'); K.rect(45, 12, 124, 12, 'r');
    for (let x = 52; x <= 118; x += 11) for (const y of [8, 16]) if (!(y === 16 && x === 85)) { K.set(x, y, 'o'); K.set(x + 1, y, 'o'); }
    K.rect(45, 5, 48, 6, '#'); K.rect(45, 18, 50, 19, '#'); K.rect(121, 5, 124, 7, '#'); K.rect(119, 19, 124, 19, '#');   // the corners have come in
    // south: the cooling room, the gate and the casting floor
    K.rect(79, 43, 89, 55, '.'); K.rect(74, 45, 95, 51, '.'); const F = O.FLOOR; K.rect(F.x0, F.y0, F.x1, F.y1, 'i');
    const Q = O.TROUGH; K.rect(Q.x0 - 1, Q.y0 - 1, Q.x1 + 1, Q.y1 + 1, '%'); K.rect(Q.x0, Q.y0, Q.x1, Q.y1, '~'); for (const q of O.SAND) K.rect(...q, 's');
    for (const [a, b, y] of O.LINES) K.rect(a, y, b, y, 'j');
    K.rect(O.GATE.x0, O.GATE.y, O.GATE.x1, O.GATE.y, 'G');
    return K.rows();
  };
  // the gap between two chambers, and where its door stands
  O.link = (a, b) => { const C = O.CH, xa = C.x[a % 3], ya = C.y[Math.floor(a / 3)]; return b === a + 1 ? { x0: xa + C.w, x1: xa + C.w + 7, y0: ya + 2, y1: ya + 3, door: { x: xa + C.w + 3, y: ya + 2, w: 2, h: 2 }, h: true } : { x0: xa + 5, x1: xa + 8, y0: ya + C.h, y1: ya + C.h + 3, door: { x: xa + 5, y: ya + C.h + 1, w: 4, h: 2 }, h: false }; };
  O.mid = (i) => ({ x: O.CH.x[i % 3] + 7, y: O.CH.y[Math.floor(i / 3)] + 3 });
  // which door stands between two chambers, or -1
  O.doorOf = (a, b) => O.DOORS.findIndex((d) => (d[0] === a && d[1] === b) || (d[0] === b && d[1] === a));
  // the wind's way: the shortest open one from the fan to the chimney, as a list of chambers, or [] when everything is shut
  O.wind = (open) => {
    const d = Array(9).fill(1e9), from = Array(9).fill(-1), done = Array(9).fill(false); d[O.FAN] = 0;
    for (;;) { let u = -1; for (let i = 0; i < 9; i++) if (!done[i] && d[i] < 1e9 && (u < 0 || d[i] < d[u])) u = i; if (u < 0) break; done[u] = true;
      for (const [a, b] of O.LINKS) { const v = a === u ? b : b === u ? a : -1, k = v < 0 ? -1 : O.doorOf(a, b); if (v < 0 || (k >= 0 && !open[k])) continue; const w = b === a + 1 ? 22 : 16; if (d[u] + w < d[v]) { d[v] = d[u] + w; from[v] = u; } } }
    if (d[O.CHIMNEY] >= 1e9) return []; const way = []; for (let v = O.CHIMNEY; v >= 0; v = from[v]) way.unshift(v); return way;
  };
  // which part of the nine chambers a cell is in: a chamber (0 to 8), a link (10 and up), or -1
  O.partAt = (x, y) => {
    const C = O.CH; for (let i = 0; i < 9; i++) { const a = C.x[i % 3], b = C.y[Math.floor(i / 3)]; if (x >= a && x < a + C.w && y >= b && y < b + C.h) return i; }
    for (let n = 0; n < O.LINKS.length; n++) { const q = O.link(...O.LINKS[n]); if (x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1) return 10 + n; } return -1;
  };
  // the parts with wind in them. The way in is always good: the lamp room breathes through it
  O.fresh = (open) => { const way = O.wind(open), S = new Set(way); S.add(O.IN); for (let k = 0; k + 1 < way.length; k++) S.add(10 + O.LINKS.findIndex(([a, b]) => (a === way[k] && b === way[k + 1]) || (b === way[k] && a === way[k + 1]))); return S; };
  // how old a crack's cloud is, as { r: how far it has got, thick }
  O.cloud = (age, fast) => { const G = O.GAS, t = age * (fast ? G.fast : 1); return { r: Math.min(G.far, G.start + G.v * t), thick: t >= G.thick, k: Math.min(1, t / G.thick) }; };
  Object.assign(D.POSTS, {
    e1: { zone: 'workings', x: 158, y: 46, way: [[104, 37], [114, 36], [114, 46], [136, 46], [136, 26], [158, 36], [158, 26], [136, 36], [114, 26]] },
    e2: { zone: 'workings', x: 84, y: 60, way: [[84, 48], [84, 53]] },
  });
})(typeof window !== 'undefined' ? window : globalThis);
