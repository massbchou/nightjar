// The dark place under the works: the map, the lamp rules and the numbers, with no drawing (docs/wiki/55-works-revamp.md
// "Underground"). dark.js is the place itself. Distances are cells of the scale-2 map.
(function (root) {
  const D = root.DARK_CORE = {
    LAMP_R: 6.5,          // light radius of a works lamp, in world units (x2 in cells)
    LIT_MIN: 0.12,        // a cell counts as lit by works light when its falloff is at least this (what looks lit)
    SELF_LIGHT: 1.1,      // your own lantern's radius down here, world units
    LAMP_CD: 0.7,         // seconds to set a lamp down
    PULL_CD: 1.6,         // and when it has to be pulled in from where it stood first
    // Snuffers. In your light they go for the lamp; in the dark they come for you
    SNUFFER: { hp: 16, bite: 9, speed: 2.6, see: 20, gape: 1.3, full: 2.6, biteEvery: 1.3, hearing: 11 },
    BIG: { hp: 44, bite: 15, speed: 1.9, see: 24, gape: 1.6, full: 2, biteEvery: 1.7, hearing: 14 },
    // holding a new post while it catches: seconds, gulps it can lose, [second, small, big] waves
    STAND: {
      s1: { secs: 20, gulps: 3, waves: [[1, 2, 0], [8, 2, 0]] }, b1: { secs: 24, gulps: 5, waves: [[1, 2, 0], [9, 1, 0], [16, 2, 0]] },
      s2: { secs: 30, gulps: 4, waves: [[1, 3, 0], [9, 2, 1], [18, 3, 0]] }, b2: { secs: 32, gulps: 4, waves: [[1, 3, 1], [9, 3, 0], [19, 3, 1]] },
    },
    // the settling tank past the far sand post, and the Damper in it (works-damper.js). share: how much of a blow lands with
    // 0, 1, 2 or 3 lamps on her; reach: cells round her where her breath puts lamps out; smoke: seconds before one will light again
    DAMPER: { hp: 330, ff: [2500, 2500], speed: 1.5, share: [0, 0.25, 0.55, 1], gape: 1.5, hold: 3.2, reach: 6, smoke: 6, leave: 4,
      swing: { tell: 0.75, dmg: 20, every: 3.4 }, spit: { tell: 0.9, dmg: 24 } },
    TANK: { x: 87, y: 51, rx: 19, ry: 8, door: { x: 62, y: 51 }, edges: [[72, 47], [102, 55], [90, 58], [78, 57]] },
    BRACKETS: [[79, 47], [95, 47], [79, 55], [95, 55]],
    W: 150, H: 62, HATCH: { x: 75, y: 30 },
  };
  // the map. # brick, . stone, ~ water (light crosses it, you don't), o a pillar, = a plank, s sand, P a big pipe, , rubble floor
  D.build = (kit) => {
    const K = kit.grid(D.W, D.H, '#', 77), open = (c) => c === '#';
    // the hatch room
    K.disc(75, 30, 12, 6, '.'); K.set(75, 23, '.');   // the gap north is the door to the roots
    for (const [x, y] of [[68, 27], [82, 27], [68, 33], [82, 33]]) K.set(x, y, 'o');
    // ---- west: the sand cisterns. Wide water, planks across it, long sight
    K.rect(56, 29, 64, 31, '.');
    K.disc(43, 26, 15, 9, '.'); K.disc(43, 26, 11, 5.5, '~');
    K.rect(32, 26, 54, 26, '='); K.rect(43, 20, 43, 32, '=');              // two planks that cross
    K.disc(43, 26, 2, 1, '.');                                             // the middle island
    K.rect(43, 35, 45, 40, '.', open); K.disc(48, 42, 6, 2.5, '.', open);     // pocket: south
    K.rect(24, 19, 32, 21, '.', open); K.disc(20, 17, 9, 5.5, '.', open); K.disc(20, 16, 3, 1.4, 's');   // the first sand post's room
    K.rect(18, 22, 21, 34, '.', open);                                     // down to the far cistern
    K.disc(22, 45, 17, 11, '.', open); K.disc(22, 45, 13, 7.5, '~');
    K.rect(20, 34, 21, 46, '='); K.disc(20, 46, 4, 2, 's'); K.rect(24, 46, 37, 46, '='); K.rect(8, 45, 16, 45, '=');
    K.rect(38, 49, 50, 51, '.', open); K.disc(54, 51, 6, 4, 's', open); K.disc(54, 51, 7, 5, '.', open);   // the far sand post
    K.rect(3, 44, 6, 46, '.', open); K.disc(6, 38, 3, 3, '.', open); K.rect(5, 40, 7, 45, '.', open);       // pocket: west
    // ---- east: the brass galleries. Narrow, full of pipes and pillars that throw shade
    K.rect(86, 29, 94, 31, '.');
    K.rect(94, 20, 118, 38, '.');
    for (let y = 22; y <= 36; y += 4) for (let x = 97; x <= 116; x += 5) { K.set(x, y, 'o'); K.set(x + 1, y, 'o'); }
    K.rect(103, 26, 103, 33, 'P'); K.rect(110, 20, 110, 24, 'P'); K.rect(110, 31, 110, 38, 'P');
    K.rect(104, 12, 106, 19, '.', open); K.rect(98, 5, 116, 12, '.', open); K.rect(102, 8, 104, 8, 'P'); K.rect(110, 8, 112, 8, 'P');   // the first brass post's room
    K.rect(117, 8, 124, 9, '.', open); K.disc(128, 8, 5, 3, '.', open);                          // pocket: north-east
    K.rect(119, 34, 126, 36, '.', open); K.rect(126, 26, 146, 40, '.', open);
    for (let x = 129; x <= 144; x += 5) for (const y of [29, 33, 37]) { K.set(x, y, 'o'); K.set(x + 1, y, 'o'); }
    K.rect(136, 26, 136, 30, 'P'); K.rect(131, 35, 131, 40, 'P');
    K.rect(140, 40, 142, 47, '.', open); K.rect(112, 47, 146, 57, '.', open);
    K.rect(136, 47, 136, 53, 'P'); K.rect(128, 51, 128, 57, 'P'); K.rect(122, 47, 122, 52, 'P');
    for (const [x, y] of [[132, 50], [132, 54], [125, 50], [118, 54], [118, 50]]) { K.set(x, y, 'o'); K.set(x + 1, y, 'o'); }
    K.rect(143, 18, 145, 26, '.', open); K.disc(143, 15, 5, 3, '.', open);                       // pocket: far east
    // the settling tank: a door in the far sand post's room, a passage, one big round room
    K.set(62, 51, '.'); K.rect(63, 50, 69, 52, '.', open); K.disc(87, 51, 19, 8, '.', open);
    return K.rows();
  };
  D.POSTS = {
    s1: { x: 15, y: 17, way: [[60, 30], [52, 26], [43, 22], [43, 30], [34, 26], [28, 20], [20, 18]] },
    s2: { x: 55, y: 52, way: [[20, 26], [20, 33], [21, 40], [20, 46], [30, 46], [37, 48], [46, 50], [54, 50]] },
    b1: { x: 107, y: 7, way: [[90, 30], [99, 30], [106, 28], [106, 21], [105, 14], [107, 10], [114, 28], [99, 24], [99, 35], [114, 35]] },
    s3: { x: 103, y: 51, way: [[65, 51], [74, 51], [83, 51], [92, 51]] },
    n1: { zone: 'nightstore', x: 152, y: 59, way: [] },
    b2: { x: 114, y: 52, way: [[122, 35], [128, 31], [134, 31], [141, 35], [141, 43], [141, 50], [133, 48], [125, 54], [120, 49], [115, 54]] },
  };
  // where they wait, and which part they belong to: [part, x, y, big]
  D.DENS = [
    ['s1', 47, 34], ['s1', 34, 31], ['s1', 38, 18], ['s1', 28, 20], ['s1', 22, 20],
    ['s2', 20, 30], ['s2', 10, 40], ['s2', 34, 40], ['s2', 32, 53], ['s2', 38, 46], ['s2', 47, 50, 1], ['s2', 12, 53],
    ['b1', 100, 28], ['b1', 108, 35], ['b1', 114, 24], ['b1', 116, 35], ['b1', 105, 16],
    ['b2', 128, 38], ['b2', 134, 28], ['b2', 143, 31], ['b2', 141, 44], ['b2', 134, 56], ['b2', 126, 48, 1], ['b2', 117, 56],
  ];
  // the edges a stand's waves come from
  // (from different sides, so nobody holds a post by standing on one square)
  D.EDGES = { s1: [[27, 20], [13, 14], [20, 30]], s2: [[44, 50], [59, 54], [40, 49]], b1: [[105, 17], [100, 6], [122, 8]], b2: [[126, 55], [113, 56], [118, 48]] };
  // the stand for turning a post up for the nth time: longer, with one more in each wave and a big one in the last n waves
  D.stand = (k, n) => { const s = D.STAND[k]; return { secs: s.secs + 3 * n, gulps: s.gulps + Math.max(0, n - 1), waves: s.waves.map(([t, a, b], i) => [t, a + Math.ceil(n / 2), b + (i >= s.waves.length - n ? 1 : 0)]) }; };
  D.CHESTS = [
    { id: 'dk_lamp', x: 51, y: 42, gives: 'lamp' }, { id: 'dk_ff', x: 6, y: 37, gives: 'ff' },
    { id: 'dk_brass', x: 130, y: 8, gives: 'brass' }, { id: 'dk_cand', x: 144, y: 14, gives: 'candles' },
  ];
  D.ENDS = [{ x: 112, y: 49, branch: 'brass' }];
  D.partOf = (x, y) => { let b = null, bd = 1e9; for (const [p, dx, dy] of D.DENS) { const d = Math.hypot(dx - x, (dy - y) * 2); if (d < bd) { bd = d; b = p; } } return b; };
})(typeof window !== 'undefined' ? window : globalThis);
