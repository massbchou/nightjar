// The dark tower and the ur-ghast (63): the place. Design: docs/wiki/63-dark-tower.md; how it plugs in: 71-realm-build.md.
//
// TWELVE STOREYS, one zone each, all on the same grid so that a stair, a hole and a fall keep their column and row from one
// storey to the next: tw_dtower is the first, tw_dtower2 to tw_dtower12 the rest, tw_dtowerb1 to b6 the boxes hung on the
// outside, tw_dtowerx the roof (tower-boss.js). Walls of the tower at x 14..135, y 8..69 (plus `ox` on the two storeys that a
// bridge comes in to); galleries outside them, then air. A quarter of each floor is missing ('o', `seeBelow`): you see the
// storey under it and can fall through. A stair climbs inside the hole of the storey above, so it has the same cells on both.
//
// WHAT IS MARKED RED goes when you touch it, with every marked cell touching it, and comes back after GONE seconds.
(function () {
  const W = G.world, TWL = G.twilight, RL = G.realm, DT = G.dtower = {}, h = W.fx.hash;
  const MW = 150, MH = 78, X0 = 14, Y0 = 8, X1 = 135, Y1 = 69, IX0 = 17, IY0 = 10, IX1 = 132, IY1 = 67, CX = 75, CY = 39;
  const GONE = 4, NB = '\u00a0';   // NB: drawn as nothing, but the ground's own colour stays (a plain space is drawn black)
  const zid = (n) => 'tw_dtower' + (n === 1 ? '' : n);
  DT.zid = zid; DT.GONE = GONE;

  // ---------------------------------------------------------------- what things are made of
  const T = (tile, glyphs, color, bg, name, desc, more) => Object.assign({ tile, color: [].concat(color), name, desc }, glyphs.length > 1 ? { glyphs } : { glyph: glyphs }, bg ? { bg: [].concat(bg) } : {}, more || {});
  // three trunks, three woods: warm and lived in; planed and cold; burnt
  // and how high you are is told by the light on them: black trunks and red work light at the foot, iron and wet, the leaves
  // pressing in at the fourth, green crowns round the second trunk, a violet evening round the third
  const WOOD = {
    1: { a: '#432e26', b: '#3c2822', seam: '#2c1c19', ink: '#8a5a48', wall: '#54352a', wallInk: '#93604c', iron: '#302a30' },
    2: { a: '#402c28', b: '#392624', seam: '#291b1b', ink: '#84564c', wall: '#50322e', wallInk: '#8c5c50', iron: '#302a30' },
    3: { a: '#34363a', b: '#2f3135', seam: '#222428', ink: '#6c7884', wall: '#4a3a36', wallInk: '#806a60', iron: '#2a3036' },
    4: { a: '#48402a', b: '#403a26', seam: '#2f2c1c', ink: '#8a8050', wall: '#565032', wallInk: '#8e8858', iron: '#30362c' },
    5: { a: '#4a3222', b: '#422c1f', seam: '#301f17', ink: '#946246', wall: '#5e3a28', wallInk: '#a06848', iron: '#362e2e' },
    6: { a: '#36423c', b: '#303b36', seam: '#27302c', ink: '#6e8878', wall: '#445248', wallInk: '#7a9684', iron: '#28342f' },
    7: { a: '#3a4a40', b: '#34433a', seam: '#2a362f', ink: '#76907c', wall: '#48584c', wallInk: '#80a08a', iron: '#2a3832' },
    8: { a: '#44524e', b: '#3d4a47', seam: '#313c3a', ink: '#86a09a', wall: '#52625e', wallInk: '#92aea6', iron: '#303e3c' },
    9: { a: '#392e3c', b: '#332936', seam: '#271f2a', ink: '#7c6484', wall: '#4a3848', wallInk: '#8a6c88', iron: '#2e2838' },
    10: { a: '#352a36', b: '#2f2531', seam: '#241c26', ink: '#74587a', wall: '#463442', wallInk: '#84647e', iron: '#2c2534' },
    11: { a: '#362b3c', b: '#302636', seam: '#251d2a', ink: '#785e88', wall: '#483648', wallInk: '#886a8a', iron: '#2e2738' },
    12: { a: '#40324a', b: '#392c42', seam: '#2c2234', ink: '#8c70a0', wall: '#523f58', wallInk: '#9678a0', iron: '#322a40' },
  };
  const trunkOf = (n) => (n <= 5 ? 1 : n <= 8 ? 2 : 3);
  const goto = (id, at) => () => { const e = G.data.zones[id].entries[at]; W.goto(id, e.x, e.y); };
  function legend(n, more) {
    const w = WOOD[n], hi = n >= 9, open = n >= 5, sky = n <= 2 ? ['#0c0c10', '#120f12', '#0a090c'] : n === 3 ? ['#0d1114', '#11171a', '#0c0f13'] : n === 4 ? ['#142019', '#1a2a1f', '#111b17'] : hi ? ['#241c38', '#2c2440', '#342a42'] : ['#10181c', '#16211f', '#1b2823'];
    const PLANK = (z) => DT.tell(z, 'plank', 'A plain wall of planks, with no mark on it anywhere.');
    const air = (g, c, b, nm, d) => T('^', g, c, b, nm, d, { solid: true, opaque: false });
    const [nm, d] = n <= 3 ? ['the dark', 'Tree trunks, and more tree trunks behind them.'] : n === 4 ? ['leaves', 'The undersides of the leaves. You could touch them if you had something to stand on.'] : ['a long way down', 'The leaves of the forest, a long way down.'];
    return Object.assign({
      '~': air(NB + NB + NB + (open ? '\'' : '.'), ['#3a4a50'], sky[0], nm, d), l: air('.' + NB + '\'' + NB, open ? ['#46584e', '#3e5048'] : ['#2e3a36'], sky[1], nm, d), L: air(open ? ':.' + NB + '\'' : '|' + NB + NB, open ? ['#566a56', '#4c6050'] : ['#4a4038', '#40382f'], sky[2], nm, d),
      X: T('#', '▓▒▓', [w.wallInk], [w.wall], 'the wall of the tower', 'The wall is made of planks as thick as a doorstep, laid flat on top of each other.', { onBump: (z) => DT.tell(z, 'wall', 'The planks of the wall are as thick as a doorstep.') }), Y: T('#', '█', [w.wallInk], [w.wall], 'a post', 'A square post that goes up through every floor.', { onBump: (z) => DT.tell(z, 'post', 'The post goes up through the floor above and the one above that.') }),
      N: T('#', '═', [w.wallInk], [w.wall], 'a wall of planks', 'A wall of planks, all cut to the same length.', { onBump: PLANK }), Z: T('#', '║', [w.wallInk], [w.wall], 'a wall of planks', 'A wall of planks, all cut to the same length.', { onBump: PLANK }),
      p: T('_', NB + NB + NB + NB + '-', w.ink, w.a, 'boards', 'Dark boards, planed smooth and a little warm.'), q: T('_', NB + NB + NB + '\'' + NB, w.ink, w.b, 'boards', 'Dark boards, planed smooth and a little warm.'), e: T('_', '─', w.b, w.seam, 'boards', 'Dark boards, planed smooth and a little warm.'),
      x: T('_', '·' + NB + NB, '#6e727e', w.iron, 'iron plates', 'Iron plates, with the studs worn flat down the middle.'), y: T('_', '+', '#5e626e', w.iron, 'iron plates', 'Iron plates, with the studs worn flat down the middle.'),
      O: T('#', '░', ['#8fb0b8', '#7fa0aa'], '#2c3c44', 'a window', 'A window, with nothing but air on the other side.', { opaque: false }),
      g: T('_', '=' + NB + NB, '#8a6e56', '#463629', 'a gallery', 'A gallery three boards wide, on the outside of the tower.'), r: T('#', '╌', '#a08468', '#2c221c', 'a rail', 'A rail that comes up to your belt.', { opaque: false }), t: T('#', '╎', '#a08468', '#2c221c', 'a rail', 'A rail that comes up to your belt.', { opaque: false }),
      o: T('_', '·' + NB + NB + NB + NB + NB, '#5a4038', '#120c0e', 'nothing', 'There\'s no floor here, and you can see the storey below.', { seeBelow: true, solid: (z, x, y, ent) => !!ent || !!z.build || DT.shy(z), onStep: (z, x, y) => DT.fall(z, x, y) }),
      D: T('_', NB + NB + '^' + NB, '#d0583a', '#160c0c', 'a burnt hole', 'A hole burnt through the planks.', { seeBelow: true, solid: (z, x, y, ent) => !!ent || DT.shy(z), onStep: (z, x, y) => DT.fall(z, x, y) }),
      P: T('_', '║│', ['#e0b070', '#c89858'], '#6a4a2c', 'a new plank', 'A plank that wasn\'t here a moment ago.'),
      R: T('_', '▁', '#7e342c', '#5e2a25', 'the edge of the floor', 'The edge of the floor, along a beam painted red.'),
      U: T('_', '▏', '#c8a888', '#6a5140', 'a stair', 'A stair with gaps between the steps, so you can see down through it.'), V: T('_', '▏', '#8a7060', '#33271f', 'a stair', 'A stair with gaps between the steps, so you can see down through it.'),
      M: T('#', '▒', ['#a04a3e', '#96443a'], '#5a2a24', 'a wall with a mark on it', 'A wall with a square red mark in the middle.', { onBump: (z, x, y) => DT.touch(z, x, y) }),
      1: T('#', '[', '#ffb09a', '#7a2a20', 'a red mark', 'A square red mark, warm when you hold a hand to it.', { onBump: (z, x, y) => DT.touch(z, x, y) }), 2: T('#', '▪', '#ff5a40', '#7a2a20', 'a red mark', 'A square red mark, warm when you hold a hand to it.', { onBump: (z, x, y) => DT.touch(z, x, y) }), 3: T('#', ']', '#ffb09a', '#7a2a20', 'a red mark', 'A square red mark, warm when you hold a hand to it.', { onBump: (z, x, y) => DT.touch(z, x, y) }),
      v: T('_', '┄', '#d06a58', '#241416', 'where a wall was', 'There was a wall here a moment ago.'), i: T('_', '┆', '#d06a58', '#241416', 'where a wall was', 'There was a wall here a moment ago.'), j: T('_', NB, '#d06a58', '#1c1214', 'where a wall was', 'There was a wall here a moment ago.'),
      c: T('_', ':', ['#a8483c', '#98403a'], '#4a2420', 'a carpet', 'A red carpet, worn through down the middle.'), C: T('_', '░', ['#c08a4a', '#b07e44'], '#4a2420', 'a carpet', 'The edge of the carpet, with a pattern of small cogs.'),
      k: T('_', NB + '.' + NB, '#8a6a58', WOOD[1].seam, 'sawdust', 'Sawdust, swept into a line.'),
      S: T('_', '╫', ['#5a6a78', '#4e5c6a'], '#12161c', 'a drain', 'A wet iron drain that runs down to where the floor stops.'),
      J: T('^', '═', ['#b07a5c', '#9c6a50'], '#50362c', 'a rafter', 'A rafter from the roof, charred at both ends.', { solid: true, opaque: false }),
      n: T('_', '~^-', ['#b0a060', '#988a50'], '#3a3120', 'straw', 'Straw and bits of plank, chewed soft and trodden round and round.'),
      Q: T('^', '\'' + NB, '#4a5a60', '#0c1014', 'a gap', 'A gap in the ledge. It starts again a little further on.', { solid: true, opaque: false, low: true }), z: T('#', '▓▒', ['#5e4638'], ['#33251d'], 'the outside of the tower', 'The outside of the tower, grey with weather. There\'s nothing to hold on to.', { opaque: false }),
      K: T('^', '▄', '#9a7a5e', '#3a2b22', 'a bench', 'A bench with a vice on it.', { solid: true }), B: T('^', '≡', ['#a88460', '#987656'], '#4e3a2b', 'planks', 'Planks stacked up to dry, with little sticks between them.', { solid: true }),
      '=': T('_', '=', ['#a8805e', '#9a7454'], w.seam, 'a beam', 'A beam as wide as a door.'), '%': T('_', ':;' + NB, ['#6e6460', '#8a7a72'], '#1e1819', 'ash', 'Ash, up to your ankles.'),
      '!': T('_', '^,' + NB, ['#e0683c', '#a04030'], '#33140f', 'cinders', 'Cinders, still red.'), '*': T('^', '▲▒▓', ['#6a5550', '#5a4844'], '#241c1c', 'what fell down', 'Half a ceiling, lying where it landed.', { solid: true }),
      w: T('^', '~≈~', ['#3a5a78', '#2e4a66'], '#070d16', 'black water', 'Black water, with no light in it at all.', { solid: true, opaque: false }), G: T('#', '│', '#a8d0dc', '#22404c', 'thick glass', 'Glass as thick as your arm is long.', { opaque: false }), H: T('#', '─', '#a8d0dc', '#22404c', 'thick glass', 'Glass as thick as your arm is long.', { opaque: false }),
      f: T('^', '░▒', ['#ff9a4a', '#ffb866'], '#7a2a12', 'a gutter of fire', 'Slow red fire, running along a gutter in the floor.', { solid: true, light: { radius: 1.6, color: '#ff8a4a', intensity: 0.5, flicker: 0.2 } }),
      u: T('_', 'τγ' + NB, ['#6aa060', '#5a8a52', '#86b070'], '#27331f', 'something growing', 'The long end of a pot plant, growing along the floor.'), '&': T('^', '♣', ['#6aa060', '#7cb46c'], '#22331f', 'a pot plant', 'A pot plant that has climbed out of its pot and set off along the floor.', { solid: true }),
      h: T('_', '#', ['#c0a080', '#b09272'], '#1a1416', 'a ladder', 'A ladder bolted to the wall.'), b: T('_', '│', ['#8a6e56', '#7e644e'], '#3e2f25', 'a bridge', 'A plank bridge hung on two chains. It gives when you step on it.'), s: T('#', '○', ['#a8a4a8', '#908c92'], '#1a1a20', 'a chain', 'A chain with links as long as your arm.', { opaque: false }),
      '-': T('#', '═', ['#a07a5a', '#8c6a4e'], '#241b1b', 'a rail', 'A wooden rail between two posts.', { opaque: false }), '|': T('#', '║', ['#a07a5a', '#8c6a4e'], '#241b1b', 'a rail', 'A wooden rail between two posts.', { opaque: false }), '+': T('#', '╬', ['#c09a74'], '#3a2a24', 'a post', 'A post with rails let into it.', { opaque: false }),
      7: T('_', NB + NB + '.' + NB + '\'', ['#4a3c3a', '#3a2e2e'], '#120d0f', 'charcoal', 'Floorboards, burnt to charcoal.'),
      4: T('#', '═', w.wallInk, w.wall, 'the outside of the tower', 'A band of iron round the outside of the tower.', { opaque: false }), 5: T('#', '▓', w.iron, w.wall, 'the outside of the tower', 'A post let into the outside of the tower.', { opaque: false }), 6: T('#', '░', '#e0b070', '#4a3420', 'a window', 'A lit window that doesn\'t open.', { opaque: false }),
      m: T('_', '~≈', ['#5a8ab0', '#7aa8c8'], '#142636', 'black water', 'Black water, up to your waist and all flowing the same way.'),
      A: T('#', '▓', ['#d8d4e0', '#c8c4d4'], '#8a8698', 'the white core', 'The core is white and cold, and it makes a humming noise.', { opaque: false }), a: T('_', '·' + NB, ['#8a8698'], '#35323e', 'white boards', 'The boards round the core have gone white.'),
    }, n === 9 ? { '-': T('#', '═', ['#c09070', '#b08464'], '#241b26', 'a rail', 'A thin wooden rail between two posts.', { opaque: false, onBump: (z, x, y) => DT.snap(z, x, y) }), '|': T('#', '║', ['#c09070', '#b08464'], '#241b26', 'a rail', 'A thin wooden rail between two posts.', { opaque: false, onBump: (z, x, y) => DT.snap(z, x, y) }) } : {}, more || {});
  }

  // ---------------------------------------------------------------- drawing a storey
  const board = (x, y) => (y % 3 === 0 ? 'e' : Math.floor(y / 3) % 2 ? 'p' : 'q');
  // stairs: from storey n to n + 1. x, y, w, h: its cells; up: the way it climbs, 1 right, -1 left. The high end is at the rim
  // of the hole on the storey above
  const STAIR = { 1: { x: 114, y: 13, w: 14, up: 1 }, 2: { x: 22, y: 62, w: 14, up: -1 }, 3: { x: 112, y: 13, w: 14, up: 1 }, 4: { x: 22, y: 13, w: 14, up: -1 }, 6: { x: 114, y: 62, w: 14, up: 1 }, 7: { x: 22, y: 13, w: 14, up: -1 }, 9: { x: 112, y: 13, w: 14, up: 1 } };
  const HOLE = { 2: [88, 12, 40, 20], 3: [22, 47, 40, 19], 4: [88, 12, 38, 18], 5: [22, 12, 38, 17], 10: [88, 12, 38, 18] };
  DT.STAIR = STAIR; DT.HOLE = HOLE;
  // where you stand at each end: `low` on storey n, `high` on n + 1
  const ends = (n) => { const s = STAIR[n], ax = n === 6 ? 46 : 0, bx = n + 1 === 9 ? 46 : 0, a = s.up > 0 ? [s.x - 1, s.x + s.w] : [s.x + s.w, s.x - 1]; return { low: { x: a[0] + (n === 9 ? 46 : 0) + ax, y: s.y + 1 }, high: { x: a[1] + bx + (s.up > 0 ? 1 : -1), y: s.y + 1 } }; };
  function sky(K, w, hh, n) { for (let i = 0; i < w * hh / 90; i++) { const big = n <= 3 ? 1 : 1.6 - n * 0.06; K.disc(Math.floor(K.r() * w), Math.floor(K.r() * hh), (3 + K.r() * 6) * big, (n <= 3 ? 6 + K.r() * 8 : 1.6 + K.r() * 3) * big, K.r() < 0.55 ? 'l' : 'L'); } }
  function frame(n, o) {
    const ox = o.ox || 0, w = MW + ox + (o.wide || 0), K = G.mapkit.grid(w, MH, '~', 4000 + n * 17), R = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = typeof c === 'function' ? c(x, y) : c; if (q) K.set(x + ox, y, q); } };
    sky(K, w, MH, n);
    const gal = o.gal || '';   // galleries: which sides, and the gaps burnt or broken out of them
    if (gal.includes('N')) { R(8, 5, 141, 7, 'g'); R(7, 4, 142, 4, 'r'); } if (gal.includes('S')) { R(8, 70, 141, 72, 'g'); R(7, 73, 142, 73, 'r'); }
    if (gal.includes('W')) { R(8, 5, 13, 72, 'g'); R(7, 4, 7, 73, 't'); } if (gal.includes('E')) { R(136, 5, 141, 72, 'g'); R(142, 4, 142, 73, 't'); }
    R(X0, Y0, X1, Y1, 'X'); for (const x of [X0, 53, 94, X1 - 2]) { R(x, Y0, x + 2, Y0 + 1, 'Y'); R(x, Y1 - 1, x + 2, Y1, 'Y'); } for (const y of [28, 48]) { R(X0, y, X0 + 2, y + 1, 'Y'); R(X1 - 2, y, X1, y + 1, 'Y'); }
    R(IX0, IY0, IX1, IY1, o.floor || board);
    if (n > 1) for (const x of o.win || [30, 40, 66, 80, 106, 118]) { if (o.winN !== false) R(x, Y0, x + 4, Y0 + 1, 'O'); if (o.winS !== false) R(x, Y1 - 1, x + 4, Y1, 'O'); }
    if (n > 1) for (const y of [17, 37, 56]) { R(X0, y, X0 + 2, y + 3, 'O'); R(X1 - 2, y, X1, y + 3, 'O'); }
    const H = HOLE[n]; if (H) { R(H[0] - 1, H[1] - 1, H[0] + H[2], H[1] + H[3], 'R'); R(H[0], H[1], H[0] + H[2] - 1, H[1] + H[3] - 1, 'o'); }
    const B = { K, R, ox, n, ents: [], entries: {},
      wall: (x0, y0, x1, y1) => R(x0, y0, x1, y1, x1 - x0 > (y1 - y0) * 2 ? 'N' : 'Z'),
      mark: (x0, y0, x1, y1) => { R(x0, y0, x1, y1, 'M'); const mx = (x0 + x1) >> 1, my = (y0 + y1) >> 1; if (x1 - x0 >= 2) { K.set(mx - 1 + ox, my, '1'); K.set(mx + 1 + ox, my, '3'); } K.set(mx + ox, my, '2'); },
      disc: (x, y, rx, ry, c, pred) => { for (let b = Math.floor(y - ry); b <= y + ry; b++) for (let a = Math.floor(x - rx); a <= x + rx; a++) if (((a - x) / rx) ** 2 + ((b - y) / ry) ** 2 <= 1 && (!pred || pred(a, b))) K.set(a + ox, b, typeof c === 'function' ? c(a, b) : c); },
      put: (kind, x, y, more) => B.ents.push(Object.assign({ kind: 'twdt', id: 'tw_dt' + n + '_' + kind + B.ents.length, what: kind, x: x + ox, y }, more || {})),
    };
    return B;
  }
  // stairs last, so that nothing is laid over them. Up: getting lighter; down: getting darker
  function stairs(B, exits) {
    const n = B.n, up = STAIR[n], dn = STAIR[n - 1], { R, K, ox } = B;
    if (up) { R(up.x, up.y, up.x + up.w - 1, up.y + 2, 'U'); const x = up.up > 0 ? up.x + up.w - 1 : up.x; for (let y = up.y; y < up.y + 3; y++) { K.set(x + ox, y, '>'); } exits['>'] = goto(zid(n + 1), 'down'); B.entries.up = { x: (up.up > 0 ? up.x - 2 : up.x + up.w + 1) + ox, y: up.y + 1 }; }
    if (dn) { R(dn.x, dn.y, dn.x + dn.w - 1, dn.y + 2, 'V'); const x = dn.up > 0 ? dn.x : dn.x + dn.w - 1; for (let y = dn.y; y < dn.y + 3; y++) K.set(x + ox, y, '<'); exits['<'] = goto(zid(n - 1), 'up'); B.entries.down = { x: (dn.up > 0 ? dn.x + dn.w + 1 : dn.x - 2) + ox, y: dn.y + 1 }; }
  }
  // a box on the outside, seen from the gallery beside it: its near wall, a lit door, the chains it hangs by, and the bridge
  function hung(B, side, at, box, exits) {
    const { R } = B, c = side === 'W' ? '(' : side === 'E' ? ')' : '_';
    if (side === 'W') { R(0, at - 9, 2, at + 9, 'X'); R(0, at - 1, 2, at + 1, c); R(3, at - 1, 7, at + 1, 'b'); R(X0, at - 1, X0 + 2, at + 1, 'g'); R(1, 0, 1, at - 10, 's'); B.entries[box] = { x: 6, y: at }; }
    if (side === 'E') { R(147, at - 9, 149, at + 9, 'X'); R(147, at - 1, 149, at + 1, c); R(142, at - 1, 146, at + 1, 'b'); R(X1 - 2, at - 1, X1, at + 1, 'g'); R(148, 0, 148, at - 10, 's'); B.entries[box] = { x: 143 + B.ox, y: at }; }
    if (side === 'S') { R(at - 20, 76, at + 20, 77, 'X'); R(at - 3, 76, at + 3, 77, c); R(at - 3, 73, at + 3, 75, 'b'); R(at - 3, Y1 - 1, at + 3, Y1, 'g'); R(at - 18, 74, at - 18, 75, 's'); R(at + 18, 74, at + 18, 75, 's'); B.entries[box] = { x: at + B.ox, y: 74 }; }
    exits[c] = goto('tw_dtower' + box, 'tower');
  }
  // a fall is one storey and a chip, wherever you fall (63, "Plan"): on to the nearest clear floor under you, or in at the window
  // the def's `drops` names. Never on to furniture, a way out or another hole
  const edge = (def, x, y) => { for (let j = -2; j <= 2; j++) for (let i = -5; i <= 5; i++) { const t = def.legend[(def.map[y + j] || '')[x + i]]; if (t && t.seeBelow) return true; } return false; };   // not where one more step is another fall
  // the cells of a storey you can walk to from its ways in, with every marked wall and every rail counted as passable: a fall never
  // puts you in a pocket of rubble that has no way out
  const REACH = {}, reach = (id) => {
    if (REACH[id]) return REACH[id]; const def = G.data.zones[id], w = def.map[0].length, got = new Set(), q = []; const ok = (x, y) => { const c = (def.map[y] || '')[x], t = c && def.legend[c]; return !!t && ('M123-|'.includes(c) || W.standable(def, x, y)); };
    for (const e of Object.values(def.entries || {}).concat(def.spawn ? [def.spawn] : [])) if (ok(e.x, e.y)) q.push([e.x, e.y]); while (q.length) { const [x, y] = q.pop(), k = y * w + x; if (got.has(k) || !ok(x, y)) continue; got.add(k); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + i >= 0 && x + i < w && y + j >= 0) q.push([x + i, y + j]); } return REACH[id] = { w, got };
  };
  DT.landing = (id, x, y) => {
    const can = reach(id), def = G.data.zones[id], busy = (def.entities || []).filter((e) => e.kind !== 'twpebble'); let to = null, best = 1e9;
    for (let j = 0; j < def.map.length; j++) for (let i = 0; i < def.map[j].length; i++) {
      const dist = Math.hypot(i - x, (j - y) * 2); if (dist >= best) continue;
      const t = def.legend[def.map[j][i]]; if (!t || t.seeBelow || t.onStep || !can.got.has(j * can.w + i) || !W.standable(def, i, j) || busy.some((e) => Math.abs(e.x - i) < 9 && Math.abs(e.y - j) < 5) || edge(def, i, j)) continue;
      to = { x: i, y: j }; best = dist;
    }
    if (!to) throw new Error('[tower] nowhere to land in ' + id + ' near ' + x + ',' + y); return to;
  };
  const LANDED = (z) => { W.log('You fall a storey and land hard.', 'muted'); if (z.id === zid(10) || z.id === zid(11)) DT.tell(z, 'dt:up' + z.id, z.id === zid(10) ? 'Pieces of the ceiling have been propped up in here with burnt posts, and there\'s a clean patch on the floor under every one.' : 'Four pieces of the ceiling are lying on the floor in here, and one of them lifts at a corner and goes down again.', 'muted'); RL.hurt(z, { raw: RL.T.raw('tower', 'chip'), name: 'the fall', hazard: true, falls: true }); };
  DT.fall = (z, x, y) => {
    if (DT.going === z) return;
    const b = z.def.below, dr = z.def.drops, d = dr && (!dr.while || dr.while(z)) ? dr : b; if (!d || DT.fell || z.rlCarry || z.dying) return;
    if (d.zone === z.id) { const e = z.def.entries[d.entry], q = RL.freeNear(z, e.x, e.y) || e; console.log('[tower] fell at', x + ',' + y, 'and climbed back to', q.x + ',' + q.y); W.teleport(q.x, q.y); W.log(d.text || 'You fall, but the gallery catches you.', 'muted'); RL.hurt(z, { raw: RL.T.raw('tower', 'chip'), name: 'the fall', hazard: true, falls: true }); return; }
    const at = d.entry ? G.data.zones[d.zone].entries[d.entry] : { x: x + d.dx, y: y + d.dy }, to = DT.landing(d.zone, at.x, at.y);
    console.log('[tower] fell from', z.id, x + ',' + y, 'to', d.zone, to.x + ',' + to.y); DT.fell = d.zone; W.goto(d.zone, to.x, to.y);
  };
  G.on('zone', (id) => { const was = DT.fell; DT.fell = null; if (was === id) LANDED(W.zone); });
  DT.leave = () => { const d = G.data.zones.tw_dark; return RL.go('forest', d && d.entries && d.entries.tower ? 'tower' : undefined); };
  const DOOR = { name: 'the way out', color: '#e8c890', bg: ['#5a4630'] };
  const EXITS = { '>': [':', '∙', 'up', 'The stair goes up into the light.'], '<': [':', '∙', 'down', 'The stair goes down.'], '(': [':', '∙', 'a door', 'A door with a light behind it.'], ')': [':', '∙', 'a door', 'A door with a light behind it.'], _: [':', '∙', 'a door', 'A door with a light behind it.'], W: [':', '∙', 'the way back', 'This goes back the way you came.'], F: [':', '∙', 'the way on', 'This goes on up.'], E: [':', '∙', 'an open window', 'A window that\'s been left open.'] };
  const exitLegend = (exits) => { const o = {}; for (const k of Object.keys(exits)) { if (!EXITS[k]) throw new Error('[tower] no such exit: ' + k); const [tile, glyph, name, desc] = EXITS[k]; o[k] = Object.assign({ tile, glyph, desc, onStep: exits[k] }, DOOR, { name }); } return o; };
  // [how light it is, its colour, what comes in at the windows, how far in]
  const AIR = DT.AIR = [null, [0.52, '#ffb090', null, 0], [0.5, '#ffa890', '#2a2030', 3], [0.52, '#c8d0e0', '#26303a', 4], [0.6, '#f0ecb0', '#5a7a3c', 7], [0.56, '#ffc090', '#4a6a34', 5], [0.64, '#d0f0d8', '#5c9a68', 9], [0.62, '#ccf0d4', '#5c9a68', 10], [0.7, '#d8f4ec', '#74b094', 12], [0.62, '#e8ccff', '#7a5cae', 12], [0.58, '#e4c4f8', '#7452a4', 12], [0.58, '#e6caff', '#7a58b0', 12], [0.72, '#f0d4ff', '#946cc8', 14]];
  // the lord of the castle was here: a pebble under a north window of every storey (63, "Off the way")
  const SILL = [null, 'The pebble has been stood here on purpose, on the side towards the castle. You can\'t see anything out there but trunks.', 'There\'s another white pebble on the same side, but you still can\'t see out past the trees.', 'The pebble is on the castle side again, but there are leaves right up against the window.',
    'You can see a bit of sky by the pebble if you put your cheek against the wall.', 'From the pebble you can see over the lower trees, and the highlands are a grey line behind them.', 'You\'re above the top of the forest here, and you can start to see the shape of the highlands past the pebble.', 'You can make out a road going up the highlands.',
    'There\'s a roof at the end of that road, so far away that you can cover it with the pebble.', 'The roof belongs to a castle, a long way off, and you can count four towers.', 'The castle has a great many windows, and all of them are dark.', 'One window is lit, high up in the castle, and the pebble is exactly in line with it.', 'You can see the lit window easily from here, and the sill by the pebble has been worn smooth.'];
  G.registerEntityKind('twpebble', { layer: 1, remember: true, verb: () => 'look out', onBump: (e, z) => { W.fx.wave(z, e.x, e.y, { r: 5, life: 0.4, color: '#e8e4dc' }); W.logOnce('dt:sill' + z.id, SILL[z.def.storey], 'c-acc'); }, defaults: { solid: true, glyph: '•', color: '#e8e4dc', name: 'a white pebble', desc: 'A small white pebble on the windowsill.' } });
  const PEBBLE = [0, 82, 76, 82, 68, 68, 82, 82, 128, 112, 68, 32, 120], ROUND = { 1: [[56, 62]], 4: [[46, 33]], 6: [[64, 33]], 9: [[19, 41]], 12: [[62, 18]] };   // round lanterns: where you wake
  function zone(id, name, n, B, exits, o) {
    const up = !String(B.n).startsWith('b'); if (up) B.ents.push({ kind: 'twpebble', id: 'tw_pebble' + n, x: PEBBLE[n] + B.ox, y: n === 1 ? IY1 : n === 11 ? 12 : IY0 });
    o = Object.assign({ realm: 'tower', wakes: true }, up && ROUND[n] ? { round: ROUND[n].map(([x, y]) => [x + B.ox, y]) } : {}, n >= 9 ? { loose: 'tower' } : {}, o);
    G.registerZone(Object.assign({}, TWL.LIGHT, { ambient: AIR[n][0], ambientColor: AIR[n][1], storey: n }, { id, name, scale: 3, map: B.K.rows(), spawn: Object.values(B.entries)[0], entries: B.entries, legend: Object.assign(legend(n), exitLegend(exits)), entities: B.ents }, o || {}));
  }
  DT.legend = legend;

  // ---------------------------------------------------------------- furniture: one kind, many drawings
  const LOOK = DT.LOOK = {
    wheel: null,
    hub: { s: ['.-=====-.', '|=(###)=|', '|=(###)=|', '\'-=====-\''], c: '#c89a78', m: { '#': '#ff5a40' }, bg: '#3a2620', name: 'the shaft', desc: 'A shaft as thick as an oak goes round and round here, up through the floor and out through the ceiling.', light: { radius: 3, color: '#ff6a4a', intensity: 0.7, flicker: 0.1 } },
    post: { s: ['▛▀▜', '▙▄▟'], c: '#a07a5c', bg: '#4a3426', name: 'a post', desc: 'A square post that goes up through every floor.' },
    crate: { s: ['+---+', '|\\ /|', '+---+'], c: '#a8845e', bg: '#3a2a20', name: 'a crate', desc: 'A crate that says THIS WAY UP on the side, upside down.' },
    planks: { s: ['=========', '=========', '========='], c: '#b08a62', bg: '#4a3628', name: 'planks', desc: 'Planks stacked up to dry, with little sticks between them.' },
    bench: { s: ['.___________.', '|_o__/__#_T_|', '||         ||'], c: '#a8845e', bg: '#3a2a20', name: 'a workbench', desc: 'The tools on this workbench are laid out in order of size.' },
    cot: { s: ['.-----.', '|O|~~~|', '\'-----\''], c: '#9a8a7a', bg: '#33282a', name: 'a cot', desc: 'A narrow cot with the blanket folded back.' },
    bucket: { s: ['\\_/'], c: '#8a8088', name: 'a bucket', desc: 'An empty bucket.' },
    chair: { s: ['.---.', '|   |', '[___]'], c: '#c0705a', bg: '#4a2420', name: 'an armchair', desc: 'An armchair with a dip in the seat, twice as wide as you are.' },
    books: { s: ['|▌▐||▌|▐|', '|▐|▌||▐▌|', '\'-------\''], c: '#c0a070', bg: '#3a2a20', name: 'books', desc: 'A shelf of books about carpentry, and one about ghosts that\'s falling apart from being read so much.' },
    stove: { s: ['  _||_  ', ' /####\\ ', '|  ##  |', ' \\____/ '], c: '#a0989c', m: { '#': '#ff9a4a' }, bg: '#241c20', name: 'a stove', desc: 'A round stove with a ring on top for a kettle, but there\'s no kettle.', light: { radius: 6, color: '#ffb066', intensity: 1, flicker: 0.2 } },
    table: { s: ['.-------------------------.', '|  Y   Y   Y   Y   Y Y  Y |', '\'-------------------------\''], c: '#b08a62', m: { Y: '#d0e8f0' }, bg: '#3e2c20', name: 'a long table', desc: 'Seven clean glasses on a long table.' },
    cake: { s: ['.-"""-.', '|=[▪]=|', '\'-----\''], c: '#f0d8c0', m: { '▪': '#ff5a40', '[': '#ffb09a', ']': '#ffb09a' }, bg: '#4a3230', name: 'a cake', desc: 'A whole cake, on a plate with a small red mark on it.' },
    plan: { s: ['.-------.', '|  /^\\  |', '| |=|o  |', '|o|=|   |', '| |=|=| |', '\'-------\''], c: '#d8ccb0', bg: '#2c2a30', name: 'a drawing', desc: 'A scale drawing of the tower, with one more storey than the tower has.' },
    pot: { s: ['\\|/', '(_)'], c: '#7cb46c', name: 'a pot', desc: 'A flowerpot, cracked open by the plant that used to live in it.' },
    furnace: { s: ['.-/=====\\-.', '| /#####\\ |', '| |#####| |', '\'-+-----+-\''], c: '#a07a68', m: { '#': '#ff8a3a' }, bg: '#2a1a18', name: 'a furnace', desc: 'The furnace door is taller than you are, and it hasn\'t been shut for years.', light: { radius: 4, color: '#ff8a4a', intensity: 0.9, flicker: 0.25 } },
    half: { s: ['  .=====.      ', '  |[] []|   ___', '__|  _  |__|_|_', '|_________|  T '], c: '#b08a62', bg: '#33241c', name: 'most of a golem', desc: 'A golem lying on a bench, finished except for one arm.' },
    tipped: { s: ['   ___/| ', '.-"####/ ', '|=|####)~', '\'-.####\\ ', '   ---\\| '], c: '#a0989c', m: { '#': '#ff8a3a' }, bg: '#1c1416', name: 'a stove on its side', desc: 'This stove has fallen on its side with the door open. The burnt part of the room starts here.', light: { radius: 4, color: '#ff8a4a', intensity: 0.8, flicker: 0.25 } },
    coal: { s: [' .oOo. ', 'oOoOoOo'], c: '#5a5460', bg: '#17151a', name: 'coal', desc: 'A heap of coal.' },
    locks: { s: ['╔═══╗', '║[▪]║', '║[▪]║', '║[▪]║', '║[▪]║', '╚═══╝'], c: '#c89a78', m: { '▪': '#ff5a40', '[': '#ffb09a', ']': '#ffb09a' }, bg: '#4a241e', name: 'a door with four locks', desc: 'The door has four locks. Three of them have already come off and are lying on the floor, and the last one has a red mark round the keyhole.' },
    stand: { s: ['.-----------.', '|           |', '|           |', '\'-----------\''], c: '#9a9eaa', bg: '#24262e', name: 'a stand', desc: 'A low stand, neatly labelled.' },
    undoer: { s: ['.-----.', '|▚▞▚▞▚|', '|▞▚▞▚▞|', '\'-----\''], c: '#e0d8e8', bg: '#2a2030', name: 'a chequered box', desc: 'A ticking box, painted in black and white squares.' },
    layer: { s: ['.--╥--.', '| [▪] |', '\'-----\''], c: '#b8c0cc', m: { '▪': '#ff5a40', '[': '#ffb09a', ']': '#ffb09a' }, bg: '#30303a', name: 'a machine with a red mark', desc: 'This machine has a red mark on it. There\'s a stack of planks behind it, and a slot in the front for them to come out of.', light: { radius: 4, color: '#ff8a60', intensity: 0.8 } },
    builder: { s: ['.--╥--.', '| [▪] |', '\'-----\''], c: '#b8c0cc', m: { '▪': '#ff5a40', '[': '#ffb09a', ']': '#ffb09a' }, bg: '#30303a', name: 'a machine with a red mark', desc: 'A machine with a red mark on it, and a slot in the front just wide enough for a plank.' },
    clampjaw: { s: ['╒═╤═════╤═╕', '  │ [▪] │  ', ' /│     │\\ ', '(_/     \\_)'], c: '#a8b0c0', m: { '▪': '#ff5a40', '[': '#ffb09a', ']': '#ffb09a' }, bg: '#262a34', name: 'a machine with jaws', desc: 'The jaws of this machine slide along a rail, and they could pick up a barrel or a person.' },
    nest: { s: ['[####]', '[#()#]', '[####]'], c: '#9aa060', m: { '(': '#e8e0a0', ')': '#e8e0a0' }, bg: '#2a2a18', name: 'a box with a lid', desc: 'Several small things are scrabbling about inside this box.' },
    bed: { s: ['~^~^~^~'], c: '#b0a060', name: 'straw', desc: 'Straw.', flat: true },
    weeper: { s: [' .--. ', '( -- )', ' )  ( ', ' j  j '], c: '#f0eadc', bg: '#5a5650', name: 'a little weeper', desc: 'A little weeper, fast asleep. It\'s white, and about as high as your chest.' },
    slab: { s: ['/=============\\', '|== == == == =|', '\\=============/'], c: '#a07a68', bg: '#40302c', name: 'a piece of the ceiling', desc: 'A piece of the ceiling, lying flat on the floor. If you look up, you can see the gap it came out of.' },
    lever: { s: ['  o', ' / ', '[=]'], c: '#e8e4f0', m: { o: '#ff5a40' }, bg: '#4a4658', name: 'a lever', desc: 'A lever with a red knob on the end, pointing down.' },
    core: { s: ['   .-=========-.   ', ' .\'  |  |  |  |  \'. ', '|----+--+--+--+----|', '|----+--+--+--+----|', ' \'.  |  |  |  |  .\' ', '   \'-=========-\'   '], c: '#f4f0fa', bg: '#6a667c', name: 'a white machine', desc: 'A white machine with four levers. It isn\'t finished, but you can see where everything is meant to go.', light: { radius: 7, color: '#e8e4ff', intensity: 1, flicker: 0.05 } },
    scope: { s: ['   __/|', '__/  /|', '\\___/  ', ' /|\\   '], c: '#c8b080', bg: '#2a2420', name: 'a telescope', desc: 'A brass telescope on three legs, pointing straight up.' },
    rope: { s: ['(@@)', '(@@)'], c: '#b09a70', bg: '#2a2420', name: 'a coil of rope', desc: 'A coil of rope, wound the way sailors do it.' },
    chest: { s: ['.===.', '|_$_|'], c: '#e0b868', bg: '#3a2a18', name: 'a chest', desc: 'A chest with iron corners.' },
    lamp: { s: ['(o)', ' I '], c: '#ffd890', name: 'a round lantern', desc: 'A round lantern, full of oil, with a thumbprint in the soot on the glass.', light: { radius: 5, color: '#ffc880', intensity: 0.9, flicker: 0.1 } },
    bite: { s: ['▓▓▓▓▓▓▓▓▓', '▓▓/  \\▓▓▓', '▓|    |▓▓', '▓▓\\__/▓▓▓'], c: '#8a6258', bg: '#3e2c2a', name: 'a wall with a piece out of it', desc: 'A wall with a piece missing. The hole is shaped like a post with a rail through it.' },
    beetlebox: { s: ['.-._.-.', '| ( ) |', '| \\_/ |', '\'--=--\''], c: '#90b8e0', bg: '#20283a', name: 'a machine with a small door', desc: 'This machine has a small door. Inside is a row of five seats, each the right size for a beetle.' },
    bench2: { s: ['.---------------------.', '|_[]_/_\\_[]_|_o_|_T_=_|'], c: '#a8845e', bg: '#3a2a20', name: 'a workbench', desc: 'Every tool has its outline drawn on this workbench, and one of them hasn\'t been put back.' },
  };
  // what a thing does is in tower-life.js: DT.USE[what] = { init?(e, z), verb?(e, z), bump?(e, z), tick?(e, dt, z) }
  DT.USE = {}; DT.LOOK = LOOK;
  // said once for each time you're on a storey: walls and furniture don't repeat themselves
  DT.tell = (z, key, msg, cls) => { const t = z.told || (z.told = new Set()); if (t.has(key)) return; t.add(key); W.log(msg, cls || 'muted'); };
  G.registerEntityKind('twdt', { layer: 2, remember: true, verb: (e) => { const u = DT.USE[e.what]; return u && u.verb ? (typeof u.verb === 'function' ? u.verb(e, W.zone) : u.verb) : null; }, defaults: { solid: true, glyph: '?' },
    onBump(e, z) { const u = DT.USE[e.what]; if (u && u.bump) return u.bump(e, z); DT.tell(z, e.what, e.desc); }, onTick(e, dt, z) { const u = DT.USE[e.what]; if (u && u.tick) u.tick(e, dt, z); },
    init(e, z) { const q = LOOK[e.what]; if (!q) throw new Error('[tower] no drawing called ' + e.what); e.sprite = q.s; e.spriteAnchor = { x: q.s[0].length >> 1, y: q.s.length >> 1 }; e.footprint = !q.flat; e.footprintBox = !q.flat; e.solid = !q.flat; e.name = q.name; e.desc = q.desc; e.color = q.c; e._rgb = W.rgb(q.c); const mid = Array.from(q.s[q.s.length >> 1]); e.glyph = mid[mid.length >> 1].trim() || mid.find((c) => c.trim()) || '▪'; if (q.bg) e.spriteBg = q.bg; if (q.m) e.spriteColor = (c) => q.m[c]; if (q.light) e.light = W.light(q.light); const u = DT.USE[e.what]; if (u && u.init) return u.init(e, z); } });

  // ---------------------------------------------------------------- marked walls
  // Touch one and it goes, with every marked cell touching it. Its place is drawn as a dotted outline until it's back; for the
  // last second it flickers. It comes back whether or not something is standing there.
  const isMark = (t) => t.ch === 'M' || t.ch === '1' || t.ch === '2' || t.ch === '3';
  DT.isMark = isMark;
  // step 1 and on (63, "How it gets harder"): in the cells, two walls of one cell answer for each other: you touch this one and that
  // one goes. Def `swaps`: [[a cell of one], [a cell of the other]]. Every cell keeps at least two honest walls. Stand by one and the
  // other shows its outline
  const wallAt = (z, x, y) => { const seen = new Set(), out = [], q = [[x, y]]; while (q.length) { const [a, b] = q.pop(), k = b * z.w + a; if (seen.has(k) || !z.inside(a, b)) continue; seen.add(k); if (!isMark(z.tileAt(a, b))) continue; out.push({ x: a, y: b }); q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return out; };
  const swaps = (z) => z.swaps || (z.swaps = z.def.swaps && RL.step('tower') >= 1 ? z.def.swaps.map((p) => p.map(([x, y]) => wallAt(z, x, y))).filter((p) => p[0].length && p[1].length) : []);
  const other = (z, x, y) => { for (const p of swaps(z)) for (const k of [0, 1]) if (p[k].some((c) => c.x === x && c.y === y)) return p[1 - k]; return null; };
  function hint(z, dt) {
    const p = z.player; let o = null; for (const q of swaps(z)) for (const k of [0, 1]) if (!o && isMark(z.tileAt(q[k][0].x, q[k][0].y)) && q[k].some((c) => Math.abs(c.x - p.x) <= 3 && Math.abs(c.y - p.y) <= 2)) o = q[1 - k];
    z.hintT = o && z.hintFor === o ? (z.hintT || 0) + dt : 0; if (z.hintFor === o) return; z.hintFor = o; if (!o) return; const has = new Set(o.map((c) => c.y * z.w + c.x)), rim = o.filter((c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !has.has((c.y + j) * z.w + c.x + i)));
    W.fx.add(z, { life: 1e9, until: () => z.hintFor !== o, draw(pen, t) { if (z.hintT < 0.6 || !isMark(z.tileAt(o[0].x, o[0].y))) return; rim.forEach((c, i) => { if ((i + Math.floor(t * 6)) % 3) pen.put(c.x, c.y, '·', [255, 210, 150], [120, 60, 40]); }); } });
  }
  DT.touch = (z, x, y) => {
    const o = other(z, x, y); if (o) { if (!isMark(z.tileAt(o[0].x, o[0].y))) return null; [x, y] = [o[0].x, o[0].y]; W.logOnce('dt:nextdoor', 'You touch this wall, but it\'s the one next to it that goes.', 'c-acc'); }
    if (DT.letOut) DT.letOut(z, x, y);
    const got = [], seen = new Set([y * z.w + x]), q = [[x, y]]; while (q.length) { const [a, b] = q.pop(), t = z.tileAt(a, b); if (!isMark(t)) continue; got.push({ x: a, y: b, ch: t.ch }); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (b + j) * z.w + a + i; if (z.inside(a + i, b + j) && !seen.has(k)) { seen.add(k); q.push([a + i, b + j]); } } }
    if (!got.length) return null; if (DT.touched) DT.touched(z, got); const set = new Set(got.map((c) => c.y * z.w + c.x)), inn = (a, b) => set.has(b * z.w + a);
    for (const c of got) z.cells[c.y * z.w + c.x] = z.resolveTile(!inn(c.x, c.y - 1) || !inn(c.x, c.y + 1) ? 'v' : !inn(c.x - 1, c.y) || !inn(c.x + 1, c.y) ? 'i' : 'j');
    const g = { cells: got, t: GONE, from: { x: z.player.x, y: z.player.y } }; (z.gone = z.gone || []).push(g); z.invalidate(); return g;
  };
  function back(z, g) {
    if (z.washed && z.def.storey === 3) { g.t = 9; return; }   // what the sea has been through stays open for the visit
    z.gone = z.gone.filter((o) => o !== g); for (const c of g.cells) z.cells[c.y * z.w + c.x] = z.resolveTile(c.ch); z.invalidate();
    const p = z.player; if (!z.rlCarry && g.cells.some((c) => c.x === p.x && c.y === p.y)) { W.teleport(g.from.x, g.from.y); W.log('The wall comes back while you\'re standing in it, and spits you out the way you came.', 'c-bad'); RL.hurt(z, { raw: RL.T.raw('tower', 'light'), name: 'the wall', hazard: true }); }
    if (DT.builtIn) DT.builtIn(z, g);
  }
  DT.back = back;
  DT.frame = (z, dt) => { if (z.def.swaps) hint(z, dt); for (const g of (z.gone || []).slice()) { g.t -= dt; if (g.t <= 0) back(z, g); } };
  const RUN = { onEnter: (z) => DT.enter(z), onFrame: (z, dt) => { DT.frame(z, dt); DT.life(z, dt); }, beetleOut: (b, z, dt) => DT.beetle(b, z, dt) };

  // ================================================================ TRUNK ONE
  // 1. The door hall. A passage with one marked wall across it, then the wheel that drives the whole tower, flat in the floor
  {
    const B = frame(1, {}), { R, wall, mark, disc, put } = B, ex = {};
    wall(62, 50, 64, IY1); wall(86, 50, 88, IY1); R(65, 50, 85, IY1, (x, y) => (x === 65 || x === 85 ? 'C' : 'c')); mark(65, 57, 85, 58);
    R(70, Y1 - 1, 80, Y1, 'W'); R(68, Y1 - 1, 69, Y1, 'Y'); R(81, Y1 - 1, 82, Y1, 'Y'); ex.W = () => DT.leave && DT.leave();
    disc(CX, 30, 27, 14, 'x'); disc(CX, 30, 25, 13, (x, y) => { const d = Math.hypot((x - CX) / 25, (y - 30) / 13), a = Math.atan2((y - 30) * 1.86, x - CX); return d > 0.86 ? (Math.floor((a + Math.PI) / (Math.PI / 12)) % 2 ? 'y' : 'R') : Math.abs(Math.sin(a * 3)) < 0.13 + 0.05 / (d + 0.1) ? '=' : 'x'; }); put('hub', CX, 30);
    for (const s of [-1, 1]) for (const y of [15, 25, 35, 45]) put('post', CX + s * 34, y);
    // a room each side, shut with a marked wall: what's waiting to go up
    wall(17, 48, 45, 49); R(25, 48, 39, 49, board); mark(25, 48, 39, 49); wall(46, 48, 48, IY1); wall(105, 48, 132, 49); mark(110, 48, 124, 49); wall(102, 48, 104, IY1);
    for (const [x, y] of [[24, 53], [36, 53], [24, 58], [36, 58]]) put('planks', x, y); put('chest', 24, 65); for (const [x, y] of [[128, 53], [128, 57], [128, 61], [109, 65]]) put('crate', x, y); put('chest', 126, 65);
    put('bench2', 30, 12); put('bench', 25, 38); put('bench', 125, 38); R(18, 16, 40, 16, 'k'); put('lamp', 94, 62);
    B.entries.door = { x: CX, y: 65 }; stairs(B, ex); zone(zid(1), 'the dark tower', 1, B, ex, RUN);
  }
  const ISLE = DT.ISLE = { x0: 100, y0: 21, x1: 113, y1: 29 };
  // 2. The cells. Six by six square cells with every wall marked, a quarter of them fallen in
  {
    const B = frame(2, { gal: 'W' }), { R, mark, put } = B, ex = {}, PX = 19, PY = 9, GX = 17, GY = 11;
    const inHole = (x0, y0, x1, y1) => x1 >= 86 && y0 <= 33;
    for (let j = 0; j <= 6; j++) for (let i = 0; i < 6; i++) { const x = GX + i * PX, y = GY + j * PY; if (j > 0 && j < 6 && !inHole(x, y - 1, x + PX - 1, y)) mark(i ? x + 2 : IX0, y - 1, i < 5 ? x + PX - 2 : IX1, y); }
    for (let j = 0; j < 6; j++) for (let i = 1; i < 6; i++) { const x = GX + i * PX, y = GY + j * PY; if (!inHole(x - 1, y, x + 1, y + PY - 1)) if (!(i === 1 && j === 5)) mark(x - 1, j ? y + 1 : IY0, x + 1, j < 5 ? y + PY - 2 : IY1); }
    for (let j = 0; j <= 6; j++) for (let i = 0; i <= 6; i++) { const x = GX + i * PX, y = GY + j * PY; if (!inHole(x - 1, y - 1, x + 1, y) && i > 0 && i < 6 && j > 0 && j < 6) R(x - 1, y - 1, x + 1, y, 'Y'); }
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const x = GX + i * PX, y = GY + j * PY, k = Math.floor(h(i, j, 7) * 5); if (inHole(x, y, x + PX - 1, y + PY - 2) || (j === 5 && i < 2) || (i === 0 && j === 3)) continue; if (k < 2) put('cot', x + 6, y + 2); if (k === 1 || k === 3) put('bucket', x + 14, y + 6); if ((i === 0 && j === 0) || (i === 5 && j === 5) || (i === 2 && j === 2)) put('chest', x + 13, y + 2); }
    const swap = []; for (let j = 1; j < 5; j++) for (let i = 0; i < 5; i++) if ((i + 2 * j) % 5 === 0) { const x = GX + i * PX, y = GY + j * PY; if (!inHole(x + PX - 1, y, x + PX + 1, y + PY - 1) && !inHole(x, y + PY - 1, x + PX - 1, y + PY)) swap.push([[x + PX, y + 3], [x + 8, y + PY - 1]]); }
    // a piece of floor that is still there in the middle of the hole, with a plank machine on it. Its mark faces you across twelve
    // columns of nothing: a beetle flies to it, and it lays a bridge (USE.layer)
    R(ISLE.x0, ISLE.y0, ISLE.x1, ISLE.y1, 'R'); R(ISLE.x0 + 1, ISLE.y0 + 1, ISLE.x1 - 1, ISLE.y1 - 1, board); put('layer', ISLE.x0 + 4, 25); put('chest', ISLE.x1 - 3, 25);
    hung(B, 'W', 42, 'b1', ex); stairs(B, ex); zone(zid(2), 'the cells', 2, B, ex, Object.assign({}, RUN, { swaps: swap, adrift: (z, x, y) => x >= ISLE.x0 && x <= ISLE.x1 && y >= ISLE.y0 && y <= ISLE.y1, below: { zone: zid(1), dx: 0, dy: 0 } }));
  }
  // 3. The tank. Glass and black water take up the middle, and you go round it with whatever is in there
  {
    const B = frame(3, { gal: 'E', wide: 20, floor: (x, y) => ((x % 8 === 0 && y % 4 === 0) ? 'y' : 'x') }), { R, mark, put, K } = B, ex = {}, A = { x0: 50, y0: 17, x1: 123, y1: 44 };
    for (let y = A.y0; y <= A.y1; y++) for (let x = A.x0; x <= A.x1; x++) { const cut = Math.max(0, 8 - (x - A.x0), 8 - (A.x1 - x)) / 2 + Math.max(0, 4 - (y - A.y0), 4 - (A.y1 - y)); if (cut > 4) continue; const edge = x < A.x0 + 2 || x > A.x1 - 2 || y === A.y0 || y === A.y1 || cut > 3; K.set(x, y, edge ? (y <= A.y0 + 1 || y >= A.y1 - 1 || cut > 3 ? 'H' : 'G') : h(x >> 2, y, 5) < 0.09 ? 'l' : 'w'); }
    R(A.x0 + 1, A.y0 + 1, A.x1 - 1, A.y1 - 1, (x, y) => (K.get(x, y) === 'l' ? 'w' : null)); mark(A.x0, 27, A.x0 + 1, 34); R(28, 27, 49, 34, (x, y) => (y === 27 || y === 34 ? 'R' : 'S')); R(28, 34, 39, 45, (x) => (x === 28 || x === 39 ? 'R' : 'S'));
    for (let x = 64; x <= 112; x += 16) { R(x, A.y1 + 1, x + 3, A.y1 + 4, 'Z'); R(x, A.y1 + 5, x + 3, A.y1 + 5, 'N'); } R(66, 56, 128, 57, (x) => (x % 6 < 4 ? '=' : 'x')); for (const x of [66, 82, 98, 114]) put('hub', x, 61);
    for (const x of [22, 30, 38, 46]) { put('crate', x, 20); if (x < 27 || x > 41) put('crate', x, 40); } put('bench2', 32, 12);
    hung(B, 'E', 52, 'b2', ex); stairs(B, ex); zone(zid(3), 'the tank', 3, B, ex, Object.assign({}, RUN, { warders: [[[160, 12], [160, 66]]], below: { zone: zid(2), dx: 0, dy: 0 } }));
  }
  // 4. The lounge. Books down one side, plants down the other, chairs round the stove, and a cake
  {
    const B = frame(4, { gal: 'W' }), { R, disc, put, wall } = B, ex = {};
    disc(CX, 46, 28, 12, 'C'); disc(CX, 46, 26, 10.8, 'c'); disc(CX, 46, 11, 4.6, 'C'); disc(CX, 46, 9.5, 3.8, 'c'); put('stove', CX, 46);
    for (const [x, y] of [[58, 41], [58, 51], [67, 37], [83, 37], [92, 41], [92, 51]]) put('chair', x, y);
    for (const y of [22, 30, 48, 56]) { R(17, y, 31, y, 'N'); put('books', 22, y + 2); put('books', 22, y + 5); } R(17, 64, 31, 64, 'N'); put('chair', 40, 27); put('chair', 40, 59);
    put('table', CX, 62); put('cake', 97, 62); put('plan', 72, 13); put('lamp', 64, 13); put('lamp', 80, 13);
    for (let i = 0; i < 9; i++) { const x = 109 + (i % 3) * 8, y = 38 + Math.floor(i / 3) * 10; for (let k = 0; k < 40; k++) { const a = h(i, k, 3) * 6.28, d = k / 5.5; R(Math.round(x + Math.cos(a) * d * 1.4), Math.round(y + Math.sin(a) * d * 0.7), Math.round(x + Math.cos(a) * d * 1.4) + 1, Math.round(y + Math.sin(a) * d * 0.7), (X, Y) => (X <= IX1 && Y >= IY0 + 24 && Y <= IY1 && X > 102 ? 'u' : null)); } R(x, y, x + 2, y + 1, '&'); if (i % 2 === 0) put('pot', x + 1, y + 3); }
    hung(B, 'W', 40, 'b3', ex); stairs(B, ex); zone(zid(4), 'the lounge', 4, B, ex, Object.assign({}, RUN, { below: { zone: zid(3), dx: 0, dy: 0 } }));
  }
  // 5. The forge. Two rows of four furnaces with a gutter of fire behind each, a golem on the bench, and the door
  {
    const B = frame(5, { gal: 'ES', wide: 20, floor: (x, y) => ((x % 8 === 0 && y % 4 === 0) ? 'y' : 'x') }), { R, put, wall } = B, ex = {};
    for (const [y, g] of [[35, 32], [61, 65]]) { R(30, g, 116, g, 'f'); for (const x of [38, 58, 78, 98]) put('furnace', x, y); R(30, y - 1, 32, y + 1, 'Y'); R(107, y - 1, 109, y + 1, 'Y'); }
    R(20, 45, 128, 51, (x, y) => (y === 45 || y === 51 ? 'R' : y === 48 && x % 4 < 2 ? '=' : board(x, y))); put('half', 76, 48); put('bench', 58, 48); put('bench', 94, 48);
    put('coal', 24, 60); put('coal', 32, 57); put('coal', 25, 65); for (const y of [15, 20, 25]) put('planks', 122, y); put('crate', 108, 14); put('crate', 100, 14); put('bench2', 82, 13); put('lamp', 126, 40);
    R(X1 - 2, 45, X1, 51, 'N'); R(X1 - 2, 47, X1, 49, 'F'); put('locks', 133, 48); ex.F = goto(zid(6), 'bridge'); B.entries.bridge = { x: 126, y: 48 };
    hung(B, 'S', 75, 'b4', ex); stairs(B, ex); zone(zid(5), 'the forge', 5, B, ex, Object.assign({}, RUN, { forge: true, warders: [[[160, 64], [160, 12]]], below: { zone: zid(4), dx: 0, dy: 0 } }));
  }
  // ================================================================ TRUNK TWO
  const bridge = (B, y) => { B.R(-46, y - 1, X0 + 2, y + 1, 'b'); for (const k of [-3, 3]) B.R(-46, y + k, X0 - 1, y + k, (x) => (((x % 7) + 7) % 7 < 5 ? 's' : null)); B.R(-46, y - 12, -43, y + 12, 'X'); B.R(-46, y - 1, -43, y + 1, 'W'); };
  // 6. The show floor. A carpet from the bridge to the ladder, and one of each thing they made on a stand either side of it
  {
    const B = frame(6, { ox: 46, gal: '' }), { R, put } = B, ex = {};
    bridge(B, 40); ex.W = goto(zid(5), 'bridge'); B.entries.bridge = { x: 6, y: 40 }; R(17, 36, 124, 44, (x, y) => (y === 36 || y === 44 ? 'C' : 'c'));
    [[28, 'builder'], [52, 'undoer'], [76, 'clampjaw'], [100, 'nest']].forEach(([x, w]) => { R(x - 9, 21, x + 9, 31, 'R'); R(x - 8, 22, x + 8, 30, 'x'); put(w, x, 26, { stand: true }); });
    [[28, 'half'], [52, 'slab'], [76, 'lever'], [100, 'beetlebox']].forEach(([x, w]) => { R(x - 9, 49, x + 9, 59, 'R'); R(x - 8, 50, x + 8, 58, 'x'); put(w, x, 54); });
    B.disc(118, 40, 9, 5, 'R'); B.disc(118, 40, 7.6, 4, 'a'); put('stand', 118, 40); for (const x of [40, 64, 88]) for (const y of [26, 54]) put('lamp', x, y);
    B.entries.window = { x: 34 + 46, y: 12 }; stairs(B, ex); zone(zid(6), 'the show floor', 6, B, ex, RUN);
  }
  // 7 and 8. The shaft. No floor: ledges, beams and what you lay yourself
  const beam = (B, x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0) * 2); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let d = -1; d <= 1; d++) B.R(x + d, y, x + d, y + 1, '='); } };
  {
    const B = frame(7, { gal: 'W', floor: () => 'o' }), { R, put } = B, ex = {}, ledge = (x0, y0, x1, y1) => { R(x0, y0, x1, y1, 'R'); R(x0 + 1, y0 + 1, x1 - 1, y1 - 1, board); };
    ledge(108, 50, 132, 60); ledge(128, 58, 132, 67); ledge(17, 10, 48, 20); ledge(17, 34, 30, 46); ledge(66, 30, 86, 42);
    beam(B, 108, 52, 80, 42); beam(B, 70, 30, 47, 17); beam(B, 66, 38, 31, 40); beam(B, 126, 50, 104, 11); beam(B, 104, 11, 60, 24); beam(B, 92, 66, 24, 47); beam(B, 100, 58, 92, 66); beam(B, 45, 66, 62, 22); beam(B, 116, 32, 87, 36); beam(B, 20, 33, 26, 21);
    for (const [x, y] of [[111, 22], [58, 32], [100, 33], [84, 16], [36, 49], [53, 43]]) B.ents.push({ kind: 'enemy', enemy: 'twweeper', id: 'tw_w' + x, x, y });
    hung(B, 'W', 40, 'b5', ex); put('builder', 114, 56); put('lamp', 122, 53); stairs(B, ex); zone(zid(7), 'the shaft', 7, B, ex, Object.assign({}, RUN, { shaft: true, below: { zone: zid(6), dx: 46, dy: 0 } }));
  }
  {
    const B = frame(8, { gal: 'NE', floor: () => 'o' }), { R, put } = B, ex = {}, ledge = (x0, y0, x1, y1) => { R(x0, y0, x1, y1, 'R'); R(x0 + 1, y0 + 1, x1 - 1, y1 - 1, board); };
    ledge(17, 10, 21, 34); ledge(17, 25, 40, 34); ledge(17, 44, 24, 67); ledge(17, 60, 58, 67); ledge(84, 60, 132, 67); ledge(124, 48, 132, 67); ledge(118, 10, 132, 30); ledge(64, 27, 86, 34);
    R(24, 11, 116, 11, (x) => (x % 5 ? '-' : '+')); B.ents.push({ kind: 'twclamp', id: 'tw_clamp', x: 40, y: 13 }); put('builder', 34, 29); put('builder', 125, 26); put('chest', 80, 31); put('clampjaw', 69, 30); R(18, Y0, 20, Y0 + 1, 'g'); R(60, 5, 68, 7, 'Q'); put('lamp', 128, 52);
    R(X1 - 2, 55, 149, 57, 'g'); R(143, 55, 149, 57, 'b'); R(143, 54, 149, 54, 's'); R(143, 58, 149, 58, 's'); R(147, 55, 149, 57, 'F'); ex.F = goto(zid(9), 'bridge'); B.entries.bridge = { x: 139, y: 56 };
    stairs(B, ex); zone(zid(8), 'the top of the shaft', 8, B, ex, Object.assign({}, RUN, { shaft: true, warders: [[[70, 46], [70, 60], [104, 46], [104, 40]]], below: { zone: zid(7), dx: 0, dy: 0 } }));
  }
  // ================================================================ TRUNK THREE: burnt
  // bites out of the walls and the floor, with the ends still red
  const burn = (B, list) => { for (const [x, y, rx, ry] of list) { const rag = (a, b) => 1 + (h(Math.round(Math.atan2(b - y, a - x) * 7), x, 2) - 0.5) * 0.4; B.disc(x, y, rx * 1.35, ry * 1.4, '!', (a, b) => { const r = Math.hypot((a - x) / rx, (b - y) / ry); return r > rag(a, b) && r < rag(a, b) * 1.14 && a >= X0 && a <= X1 && b >= Y0 && b <= Y1; }); B.disc(x, y, rx * 1.3, ry * 1.3, (a, b) => (B.n > 9 && a >= IX0 && a <= IX1 && b >= IY0 && b <= IY1 ? 'o' : '~'), (a, b) => Math.hypot((a - x) / rx, (b - y) / ry) <= rag(a, b)); } };
  const ash = (B, n, seed) => { for (let i = 0; i < n; i++) { const x = IX0 + h(i, seed, 1) * 114, y = IY0 + h(i, seed, 2) * 56; B.disc(x, y, 3 + h(i, seed, 3) * 6, 1.4 + h(i, seed, 4) * 2, '%', (a, b) => 'pqe'.includes(B.K.get(a + B.ox, b))); } };
  // 9. Posts and rails
  {
    const B = frame(9, { ox: 46, gal: 'S' }), { R, put, K } = B, ex = {}, PX = 9, PY = 5, NX = 12, NY = 11, GX = 21, GY = 11, open = new Set(), seen = new Set(['0,6']), st = [[0, 6]], key = (a, b, c, d) => (a < c || b < d ? a + ',' + b + ',' + c + ',' + d : c + ',' + d + ',' + a + ',' + b);
    ash(B, 26, 9); while (st.length) { const [i, j] = st[st.length - 1], o = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => i + a >= 0 && j + b >= 0 && i + a < NX && j + b < NY && !seen.has((i + a) + ',' + (j + b))); if (!o.length) { st.pop(); continue; } const [a, b] = o[Math.floor(K.r() * o.length)]; open.add(key(i, j, i + a, j + b)); seen.add((i + a) + ',' + (j + b)); st.push([i + a, j + b]); }
    for (let j = 0; j <= NY; j++) for (let i = 0; i < NX; i++) if (j === 0 || j === NY || (!open.has(key(i, j - 1, i, j)) && K.r() > 0.14)) R(GX + i * PX, GY + j * PY, GX + i * PX + PX, GY + j * PY, '-');
    for (let j = 0; j < NY; j++) for (let i = 0; i <= NX; i++) if ((i === 0 || i === NX || (!open.has(key(i - 1, j, i, j)) && K.r() > 0.14)) && !(i === 0 && j === 6)) R(GX + i * PX, GY + j * PY, GX + i * PX, GY + j * PY + PY, '|');
    R(IX0, IY0, IX1, IY1, (x, y) => ((x < GX || x > GX + NX * PX || y < GY || y > GY + NY * PY) && !(x < GX && y > 40 && y < 47) ? '*' : null));
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) K.set(GX + i * PX + B.ox, GY + j * PY, '+');
    R(108, 10, 132, 18, board); R(108, 11, 108, 18, '|'); R(108, 18, 132, 18, '-'); R(108, 10, 108, 11, '|'); R(108, 13, 108, 15, board);
    for (const [i, j] of [[2, 2], [5, 5], [9, 7], [3, 9], [7, 1]]) { R(GX + i * PX + 1, GY + j * PY + 1, GX + i * PX + PX - 1, GY + j * PY + PY - 1, 'x'); put('undoer', GX + i * PX + 4, GY + j * PY + 3); }
    burn(B, [[134, 64, 16, 7], [15, 14, 8, 7], [70, 70, 14, 4]]); bridge(B, 43); R(X0, 42, IX0 + 3, 44, board); ex.W = goto(zid(8), 'bridge'); B.entries.bridge = { x: 6, y: 43 };
    stairs(B, ex); zone(zid(9), 'posts and rails', 9, B, ex, RUN);
  }
  // 10. The burnt room. The roof timbers have come down in a row like ribs, with the ceiling on top of them
  {
    const B = frame(10, { gal: 'E', wide: 20, winS: false }), { R, put } = B, ex = {};
    // it began at the stove, which fell over against the west wall; it went east with the wind behind it, getting wider, and
    // stopped in a line of cinders. What stands beyond the line hasn't been touched
    const SX = 31, SY = 40; for (let y = IY0; y <= IY1; y++) for (let x = IX0; x <= IX1; x++) { const dx = x - SX, dy = (y - SY) * 1.86, d = Math.hypot(dx, dy), a = Math.abs(Math.atan2(dy, dx)), end = 80 + 7 * h(y >> 1, 3, 7) - 14 * a; if (!'pqe'.includes(B.K.get(x, y)) || (d > 9 && a > 0.95 + 0.1 * h(x >> 2, y, 2)) || d > end) continue; R(x, y, x, y, d > end - 3 ? '!' : h(x, y, 4) < 0.94 - d / 110 ? '7' : '%'); }
    burn(B, [[16, 40, 13, 9], [40, 70, 22, 6], [136, 66, 15, 6]]);
    for (let i = 0; i < 5; i++) for (let k = 0; k < 25; k++) { if ([11, 12, 19].includes((k + i * 2) % 25) || (i === 2 && k > 17)) continue; const x = Math.round(20 + i * 13 + k * 0.55 + (k * k) / 40), y = 10 + k, end = [10, 13, 18, 20].includes((k + i * 2) % 25); R(x, y, x + 3, y, (a, b) => ('~lLoR!'.includes(B.K.get(a, b)) || a > 84 ? null : end ? '!' : 'J')); }
    for (const [x, y] of [[56, 46], [83, 56], [104, 44]]) B.ents.push({ kind: 'twslab', id: 'tw_slab' + x, x, y }); put('tipped', SX, SY); put('undoer', 76, 38); put('bite', 122, 38); put('chair', 129, 34); put('books', 127, 62); put('chair', 117, 65); for (const [x, y] of [[62, 60], [96, 62], [112, 56]]) B.disc(x, y, 6, 2.2, '*', (a, b) => 'pqe%'.includes(B.K.get(a, b)));
    hung(B, 'E', 50, 'b6', ex); stairs(B, ex); zone(zid(10), 'the burnt room', 10, B, ex, Object.assign({}, RUN, { borers: { n: 12, on: 'blow' }, warders: [[[160, 12], [160, 66]]], below: { zone: zid(9), dx: 46, dy: 0 } }));
  }
  // 11. The four levers. Everything in the room has been pushed back from the middle, in a ring
  {
    const B = frame(11, { winN: false, winS: false }), { R, put, disc } = B, ex = {};
    ash(B, 30, 5); disc(CX, CY, 60, 29.5, '*', (x, y) => { const d = Math.hypot((x - CX) / 44, (y - CY) / 23); return x >= IX0 && x <= IX1 && y >= IY0 && y <= IY1 && d > 0.98 + 0.16 * h(Math.round(Math.atan2(y - CY, x - CX) * 5), 1, 4) && h(x >> 1, y, 6) < 0.86; });
    disc(CX, CY, 36, 18, (x, y) => { const a = Math.atan2((y - CY) * 1.86, x - CX), d = Math.hypot((x - CX) / 36, (y - CY) / 18); return d > 0.93 ? 'R' : Math.abs(Math.sin(a * 6)) < 0.12 || Math.abs(d - 0.62) < 0.05 ? 'x' : 'a'; }); put('core', CX, CY);
    for (const [x, y] of [[CX, CY - 8], [CX, CY + 8], [CX - 18, CY], [CX + 18, CY]]) put('lever', x, y);
    for (const [x, y] of [[35, 24], [115, 54], [112, 22], [38, 56]]) { disc(x, y, 10, 4, '%'); B.ents.push({ kind: 'twslab', id: 'tw_slab' + x, x, y, down: true }); } put('undoer', 58, 60); put('undoer', 92, 16); B.entries.up = { x: 52, y: 40 };
    burn(B, [[134, 38, 10, 7], [15, 62, 9, 6]]); R(CX - 48, CY - 1, CX - 36, CY + 1, '%'); B.entries.lift = { x: 40, y: 39 }; zone(zid(11), 'four levers', 11, B, ex, Object.assign({}, RUN, { below: { zone: zid(10), dx: 0, dy: 0 } }));
  }
  // 12. The top. Mostly sky: a landing along the north wall with the stair to the roof, and what's left of the rest
  {
    const B = frame(12, { gal: '', winN: true, winS: false }), { R, put } = B, ex = {};
    ash(B, 30, 7); burn(B, [[CX + 4, 46, 44, 17], [20, 66, 22, 9], [132, 60, 18, 13], [98, 66, 30, 8]]); 
    R(CX - 9, IY0, CX + 9, IY0 + 5, 'N'); R(CX - 7, IY0, CX + 7, IY0 + 5, 'U'); R(CX - 7, IY0, CX + 7, IY0, 'F'); ex.F = () => { const M = DT.ROOF.MID; W.goto('tw_dtowerx', M.x, M.y + 18); };
    put('undoer', 34, 32); for (const [x, y] of [[112, 24], [30, 20]]) B.ents.push({ kind: 'twslab', id: 'tw_slab' + x, x, y }); B.entries.roof = { x: CX, y: 18 }; B.entries.lift = { x: 30, y: 26 }; zone(zid(12), 'the top landing', 12, B, ex, Object.assign({}, RUN, { below: { zone: zid(11), dx: 0, dy: 0 } }));
  }
  RL.place({ key: 'tower', name: 'the dark tower', zone: zid(1), arrive: { x: CX, y: 65 }, inside: Array.from({ length: 12 }, (q, i) => zid(i + 1)).concat([1, 2, 3, 4, 5, 6].map((n) => 'tw_dtowerb' + n), 'tw_dtowerx'),
    gate: () => ({ open: RL.dead('knights'), why: 'There are four red marks on the door of the tower, but you can\'t make them do anything.' }) });
  // ================================================================ THE BOXES
  // One picture each: the floors of a box are laid one above another up the page, joined by the stair that really joins them
  function boxmap(n, side, hh) {
    const w = 133, K = G.mapkit.grid(w, hh, '~', 7100 + n), R = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = typeof c === 'function' ? c(x, y) : c; if (q) K.set(x, y, q); } }; sky(K, w, hh, n < 6 ? n : 8);
    const B = { K, R, ox: 0, n: 'b' + n, ents: [], entries: {}, put: (kind, x, y, m) => B.ents.push(Object.assign({ kind: 'twdt', id: 'tw_dtb' + n + '_' + kind + B.ents.length, what: kind, x, y }, m || {})),
      mark: (x0, y0, x1, y1) => { R(x0, y0, x1, y1, 'M'); const mx = (x0 + x1) >> 1, my = (y0 + y1) >> 1; if (x1 - x0 >= 2) { K.set(mx - 1, my, '1'); K.set(mx + 1, my, '3'); } K.set(mx, my, '2'); },
      floor: (x0, y0, x1, y1, f) => { R(x0, y0, x1, y1, 'X'); R(x0 + 3, y0 + 2, x1 - 3, y1 - 2, f || board); for (const [a, b] of [[x0, y0], [x1 - 2, y0], [x0, y1 - 1], [x1 - 2, y1 - 1]]) R(a, b, a + 2, b + 1, 'Y'); for (const x of [x0 + 8, x1 - 13]) { R(x, y0, x + 5, y0 + 1, 'O'); } for (const y of [y0 + 7, y1 - 10]) { R(x0, y, x0 + 2, y + 2, 'O'); R(x1 - 2, y, x1, y + 2, 'O'); } },
      chains: (x0, x1, y) => { for (const x of [x0 + 2, x1 - 2]) R(x, 0, x, y, 's'); } };
    // the tower's own wall down one side, and the bridge from it. at: the row it comes in on; to: the column it reaches
    B.tower = (at, to) => { const l = side === 'W'; /* the box hangs on the tower's west side: the tower is on the right */ R(l ? 121 : 0, 0, l ? 132 : 11, hh - 1, 'X'); for (let y = 4; y < hh - 6; y += 13) R(l ? 121 : 9, y, l ? 123 : 11, y + 3, 'O'); R(l ? 121 : 0, at - 1, l ? 132 : 11, at + 1, 'F'); R(l ? to : 12, at - 1, l ? 120 : to, at + 1, 'b'); for (const k of [-2, 2]) R(l ? to + 3 : 12, at + k, l ? 120 : to - 3, at + k, (x) => (x % 7 < 5 ? 's' : null)); B.entries.tower = { x: l ? 118 : 14, y: at }; };
    return B;
  }
  const boxzone = (B, n, name, storey, ex, o) => { ex.F = goto(zid(storey), 'b' + n); zone('tw_dtowerb' + n, name, storey, B, ex, Object.assign({}, RUN, o)); };
  // b1. the lookout: three floors of windows and a stair up the outside of them
  {
    const B = boxmap(1, 'W', 88), { R, put, floor } = B; B.chains(40, 86, 8);
    [[62, 85], [34, 57], [6, 29]].forEach(([a, b], k) => { floor(40, a, 86, b); for (const x of [58, 65]) R(x, a, x + 5, a + 1, 'O'); R(87, a + 4, 94, a + 6, 'b'); R(84, a + 4, 86, a + 6, 'g'); if (k < 2) { R(93, a - 24, 96, a + 6, 'h'); R(97, a - 24, 97, a + 6, 't'); } });
    R(47, 6, 52, 7, 'O'); B.tower(77, 87); R(84, 76, 86, 78, 'g'); B.ents.push({ kind: 'pickup', id: 'tw_key1', x: 63, y: 9, item: 'twdkey', glyph: 'k', color: '#ff8a60', name: 'a key', text: 'You take a key with a square red bow off its hook.' }); put('rope', 48, 68); put('rope', 55, 68); put('crate', 48, 81); put('crate', 55, 81); put('crate', 62, 81); put('planks', 72, 81); R(52, 42, 74, 50, 'C'); R(54, 43, 72, 49, 'c'); put('bench2', 63, 46); put('books', 50, 37); put('books', 76, 37); put('chair', 48, 53); put('chair', 78, 53); put('scope', 63, 14); put('lamp', 47, 25); put('lamp', 79, 25); R(60, 21, 66, 23, 'C'); R(61, 22, 65, 22, 'c');
    boxzone(B, 1, 'the lookout', 2, {}, { warders: [[[111, 14], [111, 70]]], drops: { zone: zid(2), entry: 'b1' } });
  }
  // b2. the nest
  {
    const B = boxmap(2, 'E', 88), { R, put, floor, K } = B; B.chains(46, 92, 8);
    for (const [a, b] of [[62, 85], [34, 57], [6, 29]]) floor(46, a, 92, b); R(80, 54, 84, 64, 'h'); R(54, 26, 58, 36, 'h');
    // straw, trodden into rings round every box, and the paths they make between them
    const nests = [[56, 67], [70, 80], [84, 80], [54, 51], [69, 46], [84, 41], [69, 16]]; for (const [x, y] of nests) { const big = y === 16 ? 2 : 1; for (let b = -4 * big; b <= 4 * big; b++) for (let a = -8 * big; a <= 8 * big; a++) { const d = Math.hypot(a / (8 * big), b / (4 * big)); if (d < 1 && h(x + a, y + b, 5) < 1.25 - d * 0.7) R(x + a, y + b, x + a, y + b, (X, Y) => ('pqe'.includes(K.get(X, Y)) ? 'n' : null)); } put('nest', x, y); }
    B.tower(74, 46); R(46, 73, 48, 75, 'g'); for (const [x, y] of [[88, 66], [88, 70], [52, 81], [52, 39], [88, 54], [51, 10], [87, 10], [87, 25]]) put('crate', x, y); boxzone(B, 2, 'the nest', 3, {}, { nests: true });
  }
  // b3. four seconds: a cell of marked walls in the middle of a bare room, in rings
  {
    const B = boxmap(3, 'W', 50), { R, put, floor, mark } = B; B.chains(28, 94, 7); floor(28, 6, 94, 43, 'x'); R(36, 11, 86, 38, 'R'); R(38, 12, 84, 37, 'x'); R(44, 15, 78, 34, 'R'); R(46, 16, 76, 33, 'x'); B.tower(25, 95); R(92, 24, 94, 26, 'g');
    R(50, 18, 72, 31, 'Y'); R(53, 20, 69, 29, 'x'); mark(53, 18, 69, 19); mark(53, 30, 69, 31); mark(50, 20, 52, 29); mark(70, 20, 72, 29); put('chest', 61, 25); for (const [x, y] of [[33, 10], [89, 10], [33, 39], [89, 39]]) put('lamp', x, y); boxzone(B, 3, 'four seconds', 4, {}, { slowChest: 3, chestKey: true });
  }
  // b4. the golem's collar, and the outside climb up the wall of the tower from it to a window on the sixth
  {
    const B = boxmap(4, 'S', 104), { R, put, floor, mark } = B, ex = {}; R(0, 0, 132, 49, (x, y) => (y % 9 === 0 ? '4' : 'z')); for (const x of [20, 62, 104]) R(x, 0, x + 2, 49, '5');
    for (const y of [40, 22]) for (const x of [8, 34, 50, 76, 92, 118]) R(x, y - 2, x + 5, y, '6');
    floor(26, 64, 106, 101); for (const x of [28, 104]) R(x, 54, x, 63, 's'); R(8, 50, 124, 52, 'g'); R(8, 53, 124, 53, (x) => (x % 23 < 17 ? 'r' : null)); R(64, 53, 68, 65, 'b'); for (const x of [61, 71]) R(x, 54, x, 63, 's'); R(64, 46, 68, 49, 'F'); B.entries.tower = { x: 66, y: 51 };
    // from the gallery's east end: a ladder, a ledge with a gap, a broken ladder, a ledge with another gap, and a window
    R(110, 34, 113, 49, 'h'); R(44, 31, 113, 33, 'g'); R(82, 31, 85, 33, 'Q'); R(44, 34, 113, 34, (x) => (x % 19 < 8 && x < 109 ? 'r' : null)); R(44, 17, 47, 30, (x, y) => (y > 21 && y < 25 ? 'Q' : 'h')); R(20, 14, 78, 16, 'g'); R(30, 14, 33, 16, 'Q'); R(20, 17, 78, 17, (x) => (x % 17 < 6 && (x < 40 || x > 52) ? 'r' : null)); R(20, 8, 23, 13, 'h'); R(18, 4, 25, 7, 'E'); ex.E = goto(zid(6), 'window');
    mark(29, 82, 103, 83); R(60, 66, 72, 80, (x, y) => (x === 60 || x === 72 ? 'C' : 'c')); for (const x of [34, 98]) for (const y of [70, 94]) put('post', x, y); put('lamp', 44, 68); put('lamp', 88, 68); put('planks', 46, 97); put('bench', 66, 97); put('planks', 86, 97);
    boxzone(B, 4, 'the golem\'s box', 5, ex, { warders: [[[98, 23], [62, 24]], [[24, 42], [100, 42]]], drops: { zone: 'tw_dtowerb4', entry: 'tower' } });
  }
  // b5. over and back: two halves of a room with nothing between them but somebody else's planks
  {
    const B = boxmap(5, 'W', 50), { R, put, floor } = B; B.chains(10, 104, 7); floor(10, 8, 104, 41); R(36, 10, 82, 39, 'o'); R(35, 10, 35, 39, 'R'); R(83, 10, 83, 39, 'R'); B.tower(25, 105); R(102, 24, 104, 26, 'g'); R(36, 23, 82, 25, 'b');
    put('undoer', 91, 15); put('undoer', 91, 36); put('chest', 20, 20); put('chest', 20, 30); put('beetlebox', 28, 25); put('lamp', 16, 13); put('lamp', 16, 37); boxzone(B, 5, 'over and back', 7, {}, { drops: { zone: zid(6), entry: 'window' } });
  }
  // b6. the quiet room: one long room of old wood, panel after panel, and a chest at the end of it
  {
    const B = boxmap(6, 'E', 50), { R, put, floor } = B; B.chains(26, 126, 7); floor(26, 10, 126, 39, (x, y) => ((x - 29) % 12 < 2 ? '=' : board(x, y))); for (let x = 41; x < 120; x += 24) { R(x, 12, x + 1, 19, 'Z'); R(x, 30, x + 1, 37, 'Z'); } B.tower(25, 26); R(26, 24, 28, 26, 'g');
    put('chest', 120, 25); for (let x = 34; x < 118; x += 24) { put('cot', x, 14); put('cot', x, 35); } boxzone(B, 6, 'the quiet room', 10, {}, { borers: { n: 16, on: 'noise' } });
  }
})();
