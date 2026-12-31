// THE CASTLE: the lawn, the keep, and seven o'clock and after (docs/wiki/69-castle.md, parts 1, 2 and 4; the dragon is dragon*.js).
// How it plugs in: docs/wiki/71-realm-build.md. This file: the numbers, the maps, the zones.
//   tw_castle   the lawn, seen from the side. It moves and draws itself (castle-life.js "The lawn", castle-fx.js "The lawn drawn")
//   tw_castle1  yellow: the hall of the nine, the diagonal stair, the feast (five rooms), the chests, the landing, the unicorn
//   tw_castle2  blue: three towers and the bell tower, the bridges, the lord's bedroom
//   tw_castle3  pink: under the clock
//   tw_castle4  the last stair, the violet door, the ledge round the outside
//   tw_castle5  the great hall, laid for two hundred (seven, and after)
(function () {
  const W = G.world, RL = G.realm = G.realm || {};
  const CA = RL.castle = RL.castle || {};

  // ---------------------------------------------------------------- numbers (hp and blows: REALM_ANCHORS)
  CA.LAWN = {
    W: 420, H: 47, GY: 40,             // GY: the row of the grass; you stand on GY - 1 - (height of the heap)
    WALL: 352, SILL: 15,               // the castle's face, and the window over the door: rows above the lawn
    THORN: 15,                         // the thorns end here; you start at START
    START: 19,
    walk: 13, run: 26, back: 15, quick: 9,   // columns a second; quick: how fast you change speed
    jump: 31, fall: 74,                // rows a second: 6.5 rows up, 0.84 s in the air
    knightRun: 25, every: 3.4, most: 3,      // columns a second; seconds between men; how many out at once
    carry: 45, carryDug: 15, carryV: 32,     // columns he carries you, and if you've dug in
    pile: 18,                          // cells of armour a man leaves
    dent: 0.7, breath: 4,              // hp left each time he comes back; seconds after the ninth
    star: { every: 34, first: 20, v: 9, lift: 1.7, back: 110 },
    sirs: 5,                           // of the first minute
  };
  const L = CA.LAWN;

  // ---------------------------------------------------------------- the lawn
  const lawnMap = [];
  for (let y = 0; y < L.H; y++) lawnMap.push(y < L.GY ? 's'.repeat(L.WALL) + 'c'.repeat(L.W - L.WALL) : 'g'.repeat(L.W));
  G.registerZone({
    id: 'tw_castle', name: 'the castle lawn', scale: 3, sky: false, ambient: 1, ambientColor: '#ffffff', realm: 'castle', wakes: true, noBeetles: true, map: lawnMap,
    spawn: { x: L.START, y: L.GY - 1 }, respawn: { x: L.START, y: L.GY - 1 }, entries: { thorns: { x: L.START, y: L.GY - 1 } },
    legend: {
      s: { tile: '.', glyph: ' ', color: '#000000', name: 'the evening sky', desc: 'The sky has been about to get dark for a very long time.' },
      c: { tile: '.', glyph: ' ', color: '#000000', name: 'the castle', desc: 'The castle has white walls, and there are rows of small strokes written on every brick.' },
      g: { tile: '#', glyph: ' ', opaque: false, color: '#4f7d3f', name: 'the lawn', desc: 'A lawn, mown in stripes.' },
    },
    side: true, bare: (z) => !!z.S && z.S.x < z.S.wash,
    onEnter: (z) => CA.lawn.enter(z), onExit: (z) => CA.lawn.exit(z), onFrame: (z, sdt) => CA.lawn.frame(z, sdt),
    walk: (z, dx, dy) => CA.lawn.press(z, dx, dy), paint: (z, v) => CA.lawnPaint(z, v),
  });

  // ================================================================ the keep: maps
  // Everything is drawn by a function that can't put down one piece by itself: pairs, rows and rings. A room is 112 columns
  // wide (the view shows 133), so a whole room is always on the screen.
  const AS = 1.86;
  const grid = (w, h, c = ' ') => {
    const g = Array.from({ length: h }, () => new Array(w).fill(c));
    const o = { w, h, g, set(x, y, q) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = typeof q === 'function' ? q(x, y) : q; },
      fill(x0, y0, x1, y1, q) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) o.set(x, y, q); },
      disc(cx, cy, r, q, from = 0) { for (let y = Math.floor(cy - r / AS); y <= cy + r / AS; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot(x - cx, (y - cy) * AS); if (d <= r && d >= from) o.set(x, y, q); } },
      art(x, y, rows) { rows.forEach((r, j) => Array.from(r).forEach((q, i) => { if (q !== ' ') o.set(x + i, y + j, q); })); },
      rows: () => g.map((r) => r.join('')) };
    return o;
  };
  const chq = (x, y) => ((Math.floor(x / 6) + Math.floor(y / 3)) & 1 ? 'f' : 'F');
  // a walled room: thick white walls and a tall north face with two lines of writing on it
  function room(o, x0, y0, x1, y1, floor) {
    o.fill(x0, y0, x1, y1, 'X'); o.fill(x0 + 3, y0 + 2, x1 - 3, y0 + 6, 'W'); for (const r of [3, 5]) o.fill(x0 + 5, y0 + r, x1 - 5, y0 + r, (x) => ((x - x0) % 6 === 4 ? 'W' : 'y')); o.fill(x0 + 3, y0 + 7, x1 - 3, y1 - 2, floor);
  }
  const pillar = (o, x, y) => o.art(Math.round(x) - 2, y - 2, ['pPPPq', 'pPPPq', 'pPPPq', 'BBBBB']);
  const pillars = (o, xs, ys) => { for (const x of xs) for (const y of ys) pillar(o, x, y); };
  const table = (o, x0, y0, x1, y1, q = 'tukd') => { const my = (y0 + y1) >> 1; o.fill(x0, y0, x1, y1, (x, y) => (y === y1 ? q[1] : (x - x0) % 21 === 10 && y === my ? q[2] : (x - x0) % 7 === 3 && (y === y0 || y === y1 - 1) ? q[3] : q[0])); };
  const chairs = (o, x0, x1, y) => { for (let x = x0 + 2; x <= x1 - 2; x += 7) o.fill(x, y, x + 2, y, 'h'); };

  // ---------------------------------------------------------------- yellow: the feast
  const Y = CA.Y = { W: 832, H: 96, top: 32, bot: 74, x0: 194, rw: 112, mid: 56 }, RX = CA.roomX = (i) => Y.x0 + i * Y.rw;
  function yellowMap() {
    const o = grid(Y.W, Y.H), t = Y.top, b = Y.bot, MY = Y.mid;
    // the hall of the nine: a door on the lawn, and nine worn places in a row in front of it
    room(o, 2, 50, 78, 93, chq); o.fill(5, 75, 72, 79, 'C'); o.fill(5, 74, 72, 74, 'c'); o.fill(5, 80, 72, 80, 'c'); for (let i = 0; i < 9; i++) o.fill(15 + i * 6, 77, 17 + i * 6, 77, 'n');
    o.fill(2, 72, 4, 82, 'D'); pillars(o, [14, 30, 46, 62], [66, 88]); o.fill(9, 51, 18, 56, 'G'); o.fill(8, 51, 8, 56, 'q'); o.fill(19, 51, 19, 56, 'p');   // the window you came in by
    // one flight of stairs, from the bottom left corner of the screen to the top right
    for (let i = 0; i <= 108; i++) { const x = 78 + i, y = 85 - i * 0.29; for (let r = -5; r <= 5; r++) o.set(x, y + r, Math.abs(r) === 5 ? 'r' : i % 3 === 0 ? 'S' : 's'); }
    o.fill(74, 81, 78, 89, 's'); o.fill(186, 49, 196, 59, 's'); o.fill(186, 48, 193, 48, 'r'); o.fill(187, 60, 193, 60, 'r');
    const start = (i, floor) => { const x = RX(i); room(o, x, t, x + Y.rw - 1, b, floor); return [x, x + Y.rw - 1, x + Y.rw / 2]; };
    let x0, x1, mx;
    // 1 the plates: a bare chequered floor between two dressers as long as the walls
    [x0, x1] = start(0, chq); for (const x of [x0 + 5, x1 - 10]) for (let y = t + 8; y <= b - 3; y++) if (y < MY - 5 || y > MY + 5) o.fill(x, y, x + 5, y, (X) => ((X - x) % 3 === 1 ? 'o' : 't'));
    // 2 the chandeliers: two round carpets, pillars at the corners of each
    [x0, x1] = start(1, 'F'); for (const cx of [x0 + 33, x0 + 78]) { o.disc(cx, MY, 21, 'c', 18.9); o.disc(cx, MY, 18.9, 'C'); o.disc(cx, MY, 9, 'f'); o.disc(cx, MY, 9, 'c', 6.9); } pillars(o, [x0 + 12, x0 + 55, x0 + 99], [MY - 11, MY + 13]);
    // 3 the boar: one long table with a track worn round it; the kitchen below, the chests above
    [x0, x1, mx] = start(2, 'F'); o.fill(x0 + 8, MY - 13, x1 - 8, MY + 13, (x, y) => (Math.pow(Math.abs(x - mx) / 47, 4) + Math.pow(Math.abs(y - MY) / 13, 4) < 1 ? 'e' : 'F')); o.fill(mx - 34, MY - 6, mx + 33, MY + 6, 'F');
    table(o, mx - 30, MY - 3, mx + 29, MY + 3); chairs(o, mx - 30, mx + 29, MY - 5); chairs(o, mx - 30, mx + 29, MY + 5); o.fill(mx - 6, b - 2, mx + 5, b, 'K'); o.fill(mx - 4, t, mx + 3, t + 6, 'v');
    // 4 the toast: three tables, wall to wall, and chairs everywhere there isn't one
    [x0, x1] = start(3, 'F'); for (const y of [t + 12, b - 9]) table(o, x0 + 14, y - 1, x1 - 14, y + 2); table(o, x0 + 10, MY - 3, x1 - 10, MY + 3, 'TYJØ'); for (const y of [t + 9, t + 16, MY - 5, MY + 5, b - 12, b - 5]) chairs(o, x0 + 12, x1 - 12, y);
    // 5 the window: the whole of one wall, and the light it throws on the floor
    [x0, x1] = start(4, 'F'); o.fill(x0 + 6, t + 1, x1 - 6, t + 7, (x) => ((x - x0) % 12 === 6 ? 'p' : 'G')); for (let k = 0; k < 8; k++) for (let j = 0; j < 9; j++) o.fill(x0 + 8 + k * 12 + (j >> 1), t + 9 + j, x0 + 16 + k * 12 + (j >> 1), t + 9 + j, 'g');
    o.fill(x0 + 3, MY - 3, x1 - 3, MY + 3, 'C'); for (const q of [-4, 4]) o.fill(x0 + 3, MY + q, x1 - 3, MY + q, 'c'); pillars(o, [x0 + 12, x0 + 33, x0 + 55, x0 + 77, x0 + 98], [b - 4]);
    // the landing: round, with a door each way
    const LX = RX(5) + 34, LY = MY; CA.LAND1 = { x: LX, y: LY }; o.disc(LX, LY, 36, 'X'); o.disc(LX, LY, 32, 'F'); o.disc(LX, LY, 32, 'c', 29.8); o.disc(LX, LY, 14, 'c', 11.9); o.disc(LX, LY, 11.9, 'C'); o.disc(LX, LY, 4, 'f'); for (const a of [-17, 17]) for (const q of [-9, 11]) pillar(o, LX + a, LY + q);
    // the doorways are all on one line, and all sheets of light
    for (let i = 0; i <= 5; i++) o.fill(RX(i) - (i ? 3 : 0), MY - 4, RX(i) + (i === 5 ? 6 : 2), MY + 4, 'v');
    o.fill(LX + 29, LY - 4, LX + 36, LY + 4, '2'); o.fill(LX - 6, LY + 14, LX + 6, LY + 19, '3');
    // above the landing: the unicorn, and beside it the stair to the last stair
    room(o, LX - 28, 4, LX + 12, 33, 'F'); o.disc(LX - 8, 21, 15, 'g'); o.disc(LX - 8, 21, 15, 'c', 12.9); o.fill(LX - 5, 31, LX + 5, LY - 16, 'v'); o.fill(LX + 17, LY - 19, LX + 26, LY - 13, 'X'); o.fill(LX + 15, LY - 17, LX + 23, LY - 12, '4');
    // off the third room, the chests: bays of them down both walls, all open
    const cx = RX(2) + Y.rw / 2; CA.CHESTS = { x: cx, y: 20, x0: cx - 42, x1: cx + 41 }; room(o, cx - 45, 1, cx + 44, 31, 'f'); o.fill(cx - 4, 29, cx + 3, 33, 'v'); o.fill(cx - 4, 8, cx + 3, 28, 'C'); o.fill(cx - 5, 8, cx - 5, 28, 'c'); o.fill(cx + 4, 8, cx + 4, 28, 'c');
    for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) for (const x of [cx - 41 + q * 9, cx + 9 + q * 9]) o.art(x, 10 + r * 5, ['$$$$$', 'jjjjj']);
    return o.rows();
  }

  // ---------------------------------------------------------------- blue: towers seen from above, strung together with bridges
  const B = CA.B = { W: 300, H: 112, mid: 56 };
  function blueMap() {
    const o = grid(B.W, B.H, 'z');
    // a long way down: the caps of lower towers
    for (const [x, y, r] of [[84, 14, 15], [40, 98, 18], [126, 98, 13], [198, 14, 17], [208, 98, 20], [288, 96, 11], [286, 13, 13], [22, 12, 12]]) { o.disc(x, y, r, (X, Q) => { const a = Math.atan2((Q - y) * AS, X - x) / (Math.PI / 8); return Math.abs((((a % 1) + 1) % 1) - 0.5) > 0.36 ? 'a' : 'A'; }); o.disc(x, y, 1.5, 'a'); }
    const tower = (x, y, r, fl) => { o.disc(x, y, r + 5, 'X'); o.disc(x, y, r + 1.6, 'W', r); o.disc(x, y, r, fl); o.disc(x, y, r, 'c', r - 2.1); };
    const bridge = (x0, x1, y) => { o.fill(x0, y - 5, x1, y + 5, 'r'); o.fill(x0, y - 4, x1, y + 4, (x) => ((x - x0) % 8 === 0 ? 'I' : 'i')); for (let x = x0 + 4; x < x1; x += 16) { o.fill(x, y - 6, x + 2, y - 5, 'X'); o.fill(x, y + 5, x + 2, y + 6, 'X'); } };
    bridge(58, 118, 56); bridge(164, 236, 56); o.fill(133, 26, 147, 40, 'r'); o.fill(135, 26, 145, 40, 'i');
    tower(36, 56, 26, 'F'); tower(140, 56, 27, 'F'); tower(262, 56, 29, 'b');
    for (const x of [36, 140]) { o.disc(x, 56, 9, 'c', 6.9); o.disc(x, 56, 6.9, 'C'); for (const a of [-14, 14]) for (const q of [-7, 9]) pillar(o, x + a, 56 + q); }
    o.disc(262, 56, 13, 'c', 10.9); o.fill(238, 56, 286, 56, 'm'); o.disc(262, 56, 9.5, 'N'); o.disc(262, 56, 9.5, 'M', 8); o.disc(262, 56, 2.5, 'M');   // the bell, on its beam
    o.fill(57, 52, 68, 60, 'v'); o.fill(108, 52, 115, 60, 'v'); o.fill(165, 52, 172, 60, 'v'); o.fill(228, 52, 235, 60, 'v'); o.fill(5, 52, 11, 60, '1'); o.fill(135, 36, 145, 42, 'v');
    // the lord's bedroom, over the middle tower
    o.fill(104, 1, 176, 28, 'X'); o.fill(107, 3, 173, 7, 'W'); o.fill(107, 8, 173, 26, 'l'); o.fill(135, 26, 145, 29, 'v');
    o.fill(109, 3, 131, 7, 'O'); o.fill(115, 9, 125, 11, 'w'); o.fill(119, 13, 121, 13, 'h');                       // the wall over his desk, in pebbles
    o.fill(136, 3, 144, 6, 'G'); o.fill(153, 8, 170, 9, 'E'); o.fill(153, 10, 170, 16, 'L'); o.fill(148, 9, 150, 10, 'w'); o.fill(108, 20, 118, 22, 'R'); o.fill(162, 22, 172, 24, 'w');   // window, bed, the slipper rack, drawers
    o.fill(131, 12, 149, 20, 'C'); o.fill(130, 12, 130, 20, 'c'); o.fill(150, 12, 150, 20, 'c');
    // the bites: square, and all the same width. The one on the longest bridge goes right across it
    for (const [x, y] of [[276, 68], [16, 38], [150, 70]]) o.fill(x, y, x + 8, y + 4, 'z'); CA.BITE = { x0: 196, x1: 204, y0: 51, y1: 61 }; o.fill(196, 50, 204, 62, 'z');
    return o.rows();
  }

  // ---------------------------------------------------------------- pink: under the clock
  const K = CA.K = { W: 158, H: 92, cx: 78, cy: 49, slots: [26, 50, 106, 130] };
  function pinkMap() {
    const o = grid(K.W, K.H); room(o, 2, 2, K.W - 3, K.H - 3, 'x');
    for (const r of [68, 40, 24]) o.disc(K.cx, K.cy, r, 'c', r - 2.1);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; for (let q = 61; q < 67; q += 0.4) for (const w of [-0.6, 0.6]) o.set(K.cx + Math.cos(a) * q - Math.sin(a) * w, K.cy + (Math.sin(a) * q + Math.cos(a) * w) / AS, 'c'); }   // twelve hours, no hands
    for (const x of K.slots) o.fill(x - 1, 10, x + 1, K.H - 6, 'V'); for (const x of [9, 148]) for (const y of [16, 82]) pillar(o, x, y);
    o.disc(K.cx, K.cy, 5, 'M');
    o.fill(71, 2, 85, 22, 'H'); o.fill(72, 2, 84, 21, (x, y) => (y % 2 ? 'S' : 's')); o.fill(75, 22, 81, 22, 's'); o.fill(72, 2, 84, 4, '1');   // the stair down, in its cage of light
    return o.rows();
  }

  // ---------------------------------------------------------------- the last stair: a ring inside a tower, and a ledge round the outside
  const S4 = CA.S4 = { W: 172, H: 92, cx: 86, cy: 46 };
  CA.ang = (x, y) => ((Math.atan2((y - S4.cy) * AS, x - S4.cx) / Math.PI * 180 - 90) + 720) % 360;   // 0 at the foot, clockwise on the screen
  const ringAt = CA.ringAt = (deg, r) => { const a = (deg + 90) / 180 * Math.PI; return { x: Math.round(S4.cx + Math.cos(a) * r), y: Math.round(S4.cy + Math.sin(a) * r / AS) }; };
  function stairMap() {
    const o = grid(S4.W, S4.H, 'z'), { cx, cy } = S4, wedge = (a0, a1, r0, r1, q) => { for (let y = 0; y < S4.H; y++) for (let x = 0; x < S4.W; x++) { const d = Math.hypot(x - cx, (y - cy) * AS), a = CA.ang(x, y); if (d >= r0 && d <= r1 && a >= a0 && a <= a1) o.set(x, y, q); } };
    wedge(4, 212, 66, 77, 'r'); wedge(5, 211, 66, 75, 'i');                                               // the ledge
    o.disc(cx, cy, 66, 'X'); o.disc(cx, cy, 61.5, 'W', 60); const LAND = [118, 236, 330];
    o.disc(cx, cy, 60, (x, y) => { const a = CA.ang(x, y); return LAND.some((q) => Math.abs(q - a) < 12) || a < 15 || a > 349 ? 'F' : Math.floor(a / 2.6) % 2 ? 'S' : 's'; });
    o.disc(cx, cy, 37, 'Q'); o.disc(cx, cy, 37, 'c', 34.9);
    wedge(342, 348.9, 36, 66, 'X'); wedge(15, 20, 37.1, 60, 'U'); wedge(4.5, 12.5, 59, 68, 'i'); wedge(196, 206, 59, 68, 'i');   // a wall behind you, the violet door in front, and two bites
    o.fill(cx - 5, cy + 27, cx + 5, cy + 31, '1'); const top = ringAt(336, 49); o.disc(top.x, top.y, 6, '5'); return o.rows();
  }

  // ---------------------------------------------------------------- the great hall, with everybody expected
  const D5 = CA.D5 = { W: 200, H: 84, cx: 100 };
  function dinnerMap() {
    const o = grid(D5.W, D5.H), cx = D5.cx; room(o, 2, 2, D5.W - 3, D5.H - 3, 'F');
    o.fill(cx - 6, 20, cx + 6, D5.H - 5, 'C'); for (const q of [-7, 7]) o.fill(cx + q, 20, cx + q, D5.H - 5, 'c');
    for (let i = 0; i < 4; i++) for (const x of [12 + i * 21, D5.W - 13 - i * 21 - 12]) o.fill(x, 3, x + 12, 7, (X) => ((X - x) % 6 === 0 ? 'p' : 'G'));
    table(o, cx - 47, 15, cx + 47, 18); o.fill(cx - 2, 12, cx + 2, 13, 'E'); chairs(o, cx - 47, cx - 5, 13); chairs(o, cx + 5, cx + 47, 13);   // the high table, and the host's chair in the middle of it
    for (const x of [cx - 58, cx - 22, cx + 22, cx + 58]) { for (let y = 25; y <= 73; y++) o.fill(x - 5, y, x + 5, y, (X) => (y === 73 ? 'u' : (y - 25) % 12 === 6 && X === x ? 'k' : (y - 25) % 3 === 1 && Math.abs(X - x) === 3 ? 'd' : 't')); for (let y = 26; y <= 72; y += 3) { o.fill(x - 9, y, x - 7, y, 'h'); o.fill(x + 7, y, x + 9, y, 'h'); } }
    pillars(o, [cx - 80, cx - 40, cx + 40, cx + 80], [26, 42, 58, 74]); o.fill(5, 34, 9, 56, 'Z'); o.fill(D5.W - 10, 34, D5.W - 6, 56, 'Z'); o.fill(cx - 8, D5.H - 5, cx + 8, D5.H - 3, 'D'); o.fill(12, D5.H - 6, 22, D5.H - 3, '1');
    return o.rows();
  }

  // ---------------------------------------------------------------- what the letters are. Each wing has its own floor, carpet and light
  const low = { tile: '#', opaque: false, low: true }, open = { tile: '#', opaque: false };
  const leg = (c) => {
    const O = (o, more) => Object.assign({}, o, more), go = (k) => (z) => CA.go && CA.go(z, k);
    return {
      ' ': { tile: ' ', name: 'the dark', desc: 'Darkness. The castle stops at the wall.' },
      X: { tile: '#', glyph: ' ', color: '#8a86a4', bg: ['#6e6a86', '#6b6783', '#716d89'], name: 'a white wall', desc: 'White brick, four deep.' },
      W: { tile: '#', glyphs: ' _ |  _', color: '#8f8aa8', bg: ['#bcb8d0', '#b7b3cc'], name: 'a white wall', desc: 'A white brick wall. Every brick has a stroke of writing on it.' },
      y: { tile: '#', glyphs: 'ııı/ııı', color: c.ink, bg: ['#bcb8d0', '#b7b3cc'], name: 'the writing', desc: 'The writing is all strokes in bundles, line under line, right along the wall.' },
      F: { tile: '.', glyphs: '   .   \'', color: c.a2, bg: c.a, name: 'the floor', desc: 'A scrubbed floor. The small dents in it are all in the same places.' }, f: { tile: '.', glyphs: '  .    ', color: c.b2, bg: c.b, name: 'the floor', desc: 'A scrubbed floor. The small dents in it are all in the same places.' },
      C: { tile: '.', glyphs: ' ░  ', color: c.c2, bg: c.c, name: 'a carpet', desc: 'A carpet, worn down the middle.' }, c: { tile: '.', glyph: ' ', color: '#f0d890', bg: c.edge, name: 'a brass edge' },
      n: { tile: '.', glyph: '▫', color: '#e8d8b0', bg: c.c, name: 'a worn place', desc: 'Two hollows the size of boots, side by side in the carpet.' },
      p: { tile: '#', glyph: '▌', color: '#eceaf6', bg: '#a29eb8', name: 'a pillar', desc: 'A cold white pillar. Two small strokes are written on it, low down.' }, P: { tile: '#', glyph: ' ', color: '#d0ccde', bg: '#cfcbe0', name: 'a pillar', desc: 'A cold white pillar. Two small strokes are written on it, low down.' }, q: { tile: '#', glyph: '▐', color: '#7a7692', bg: '#a29eb8', name: 'a pillar', desc: 'A cold white pillar. Two small strokes are written on it, low down.' }, B: O(open, { glyph: '▀', color: '#8a86a2', bg: '#4c4860', name: 'the foot of a pillar' }),
      t: O(low, { glyph: ' ', color: '#f4efe0', bg: ['#e6e0d0', '#e2dccb'], name: 'a table', desc: 'A table with an ironed white cloth.' }), u: O(low, { glyph: '▀', color: '#e6e0d0', bg: '#6a4630', name: 'a table', desc: 'The edge of a table, worn down by being leaned on every time it\'s laid.' }), d: O(low, { glyph: 'o', color: '#8a86a0', bg: '#e6e0d0', name: 'a plate', desc: 'A white plate, warm.' }),
      T: { tile: '.', glyph: ' ', color: '#f4efe0', bg: ['#e6e0d0', '#e2dccb'], name: 'a long table', desc: 'A long table, low enough to step up on. It goes from one end of the room to the other.' }, Y: { tile: '.', glyph: '▀', color: '#e6e0d0', bg: '#6a4630', name: 'the edge of the table' }, J: { tile: '.', glyph: '¥', color: '#b07a10', bg: '#f0e2a8', name: 'a candlestick', light: { radius: 3, color: '#ffd08a', intensity: 0.4 } }, 'Ø': { tile: '.', glyph: 'o', color: '#8a86a0', bg: '#e6e0d0', name: 'a plate' },
      o: O(low, { glyph: '≡', color: '#7a7690', bg: '#e6e0d0', name: 'plates', desc: 'A neat stack of plates.' }), k: O(low, { glyph: '¥', color: '#b07a10', bg: '#f0e2a8', name: 'a candlestick', desc: 'A candlestick. The candles have burnt down exactly as far as they do every evening.', light: { radius: 3, color: '#ffd08a', intensity: 0.4 } }), h: O(low, { glyph: '╥', color: '#c8905a', bg: '#4a3226', name: 'a chair', desc: 'A chair, tucked in so neatly that you\'d feel bad about moving it.' }),
      e: { tile: '.', glyphs: ' . , ', color: '#a07c50', bg: ['#5e4a34', '#594632'], name: 'worn boards', desc: 'The boards are worn from something with trotters going round and round.' },
      v: { tile: '.', glyphs: '░░▒░', color: c.ink, bg: c.door, name: 'a doorway', desc: 'A doorway full of light. It\'s only open while its colour is being written.' }, K: O(open, { glyphs: '▒░', color: '#c86a3a', bg: '#4a2018', name: 'the kitchen', desc: 'The kitchen. It\'s very hot in there, and you can hear shouting about plates.' }),
      G: O(open, { glyphs: '  │ ─', color: '#d89aa0', bg: ['#a4566e', '#b4626c', '#94506e'], name: 'a window', desc: 'A window. The evening sky outside is pink at the bottom.' }), g: { tile: '.', glyph: ' ', color: '#d8a07a', bg: ['#a8764e', '#a2724c'], name: 'a patch of light' },
      D: O(open, { glyphs: '│▒', color: '#8a5a38', bg: '#4e3020', name: 'the door to the lawn', desc: 'The door to the lawn, which opens outwards.', onBump: (z) => (z.id === 'tw_castle5' ? CA.out() : CA.after() ? W.goto('tw_castle5', 17, CA.D5.H - 9) : W.logOnce('tw:outdoor', 'You can\'t get through, because one man is coming in and another is going out.', 'muted')) }), s: { tile: '.', glyph: ' ', color: '#a8a4bc', bg: '#8e8aa4', name: 'a step' }, S: { tile: '.', glyph: ' ', color: '#5a566e', bg: '#6c6884', name: 'a step' }, r: O(open, { glyph: '▪', color: '#e8e6f2', bg: '#9a96b0', name: 'a parapet', desc: 'A low parapet that you can look over. There\'s writing along the top of it.' }),
      $: O(open, { glyphs: '$*$•', color: ['#ffe07a', '#ffd050', '#fff0b0'], bg: '#6a4a18', name: 'an open chest', desc: 'An open chest, full of gold and completely unguarded.', onBump: () => W.logOnce('tw:chestlook', 'An open chest, full of gold and completely unguarded.', 'muted') }), j: O(open, { glyph: '▬', color: '#d8a850', bg: '#4a3018', name: 'an open chest', desc: 'An open chest. The lid has been leaning on the wall for so long that it\'s left a mark.' }),
      1: { tile: '.', glyphs: '░▒', color: '#ffe08a', bg: '#6a5424', name: 'the way back', onStep: go('1') }, 2: { tile: '.', glyphs: '░▒', color: '#9ac0ff', bg: '#2c4270', name: 'a doorway', onStep: go('2') }, 3: { tile: '.', glyph: '▤', color: '#ff9ac0', bg: '#6a2c48', name: 'a stair down', onStep: go('3') }, 4: { tile: '.', glyph: '▤', color: '#c8a0ff', bg: '#3e2c66', name: 'the foot of the last stair', onStep: go('4') }, 5: { tile: '.', glyph: '▤', color: '#c8a0ff', bg: '#3e2c66', name: 'the last few steps', onStep: go('5') },
      z: O(open, { glyph: ' ', color: '#2a2038', bg: ['#1b1530', '#1a142e', '#1d1632'], name: 'the air', desc: 'There\'s a long drop here, and thorns at the bottom.', onBump: (z, x, y) => CA.keep.air(z, x, y) }), a: O(open, { glyph: '·', color: '#5a4c78', bg: '#2a2340', name: 'a roof, far below', desc: 'A roof, so far down that you could drop a penny on it and not hear it land.' }), A: O(open, { glyph: ' ', color: '#3a3154', bg: '#130f1e', name: 'a roof, far below', desc: 'A roof, so far down that you could drop a penny on it and not hear it land.' }),
      β: { tile: '.', glyphs: '▖ ▘ ', color: '#e8b890', bg: ['#a87858', '#a07050'], name: 'bare brick', desc: 'Bare brick. There\'s no writing on it, so nothing puts it back.' },
      i: { tile: '.', glyphs: '    . ', color: '#b0acc6', bg: ['#a8a4be', '#a4a0ba'], name: 'the bridge' }, I: { tile: '.', glyph: '│', color: '#8a86a2', bg: '#a4a0ba', name: 'the bridge' }, b: { tile: '.', glyphs: '  · ', color: '#6a86c0', bg: ['#3a5288', '#364e82'], name: 'blue tiles' },
      m: O(open, { glyph: '═', color: '#a87848', bg: '#5a3c26', name: 'a beam', desc: 'The beam that the bell hangs from. There\'s a groove worn in the middle.' }), M: O(open, { glyph: '●', color: '#e8c878', bg: '#8a6428', name: 'iron and brass', desc: 'Oiled machinery, warm to the touch.' }), N: O(open, { glyphs: ' ░', color: '#d8b060', bg: '#a87c34', name: 'the bell', desc: 'A big bell with half a stroke still stuck in it.' }),
      l: { tile: '.', glyph: '─', color: '#7a5a48', bg: ['#6a4a3a', '#644636'], name: 'floorboards' }, L: O(open, { glyphs: '  ≈ ', color: '#8a9ad8', bg: ['#5a6aa8', '#5666a2'], name: 'a bed', desc: 'A bed that\'s been made and not slept in.' }), E: O(open, { glyph: '▄', color: '#f0e8d8', bg: '#7a4a30', name: 'a carved headboard', desc: 'There\'s a setting sun carved on the headboard.' }), O: { tile: '#', glyphs: '•••••|', color: '#6a6678', bg: '#c4c0d4', name: 'rows of pebbles', desc: 'Small pebbles stuck to the wall in fives, from the floor to the ceiling.' },
      w: O(open, { glyphs: '──═─', color: '#c89a68', bg: '#8a5c3a', name: 'his furniture', desc: 'Old polished furniture, very tidy.' }), R: O(open, { glyph: '‿', color: '#e8d8b0', bg: '#54382a', name: 'a slipper rack', desc: 'A wooden slipper rack.' }),
      x: { tile: '.', glyphs: '      ·', color: '#5a3a56', bg: ['#2a1c30', '#281a2e'], name: 'bare stone' }, V: { tile: '.', glyph: '┆', color: '#a05a80', bg: '#120a16', name: 'a slot in the floor', desc: 'A slot in the floor, worn smooth by something heavy going up and down in it.' }, H: O(open, { glyph: '║', color: '#ff9ac8', bg: '#4a1c38', name: 'a bar of light', desc: 'A bar of light that comes down through the ceiling. You can lean on it.' }),
      Q: { tile: '#', glyphs: ')()(', color: ['#a8b85a', '#c8b04a', '#8aa050'], bg: ['#4a5a26', '#5a5a24', '#42522a'], name: 'green-gold tiles', desc: 'Warm green-gold tiles.' }, U: O(open, { glyphs: '▓▒', color: '#c090ff', bg: '#4a2a80', name: 'a violet door', desc: 'A violet door with four strokes on it. It\'s shut, like all the others.' }),
      Z: O(open, { glyphs: '▒░^', color: ['#ff9a4a', '#ffc86a'], bg: '#5a2414', name: 'the fire', light: { radius: 7, color: '#ffa860', intensity: 0.3 } }),
    };
  };
  const YEL = { ink: '#c08a10', a: ['#8a6a42', '#86663f'], a2: '#a8844e', b: ['#5e4630', '#5a432e'], b2: '#7a5c3e', c: '#7a2c34', c2: '#8e3a40', door: '#8a6c1c', edge: '#b08a3c' };
  const BLU = { ink: '#3a6cc8', a: ['#5c6c92', '#58688e'], a2: '#7a8cb8', b: ['#46567c', '#435278'], b2: '#5c6e98', c: '#2c3c74', c2: '#38498a', door: '#2c4a90', edge: '#8a9ac8' };
  const PNK = { ink: '#d04a88', a: ['#5a3a52', '#56384e'], a2: '#7a5270', b: ['#40283c', '#3d2639'], b2: '#5a3a54', c: '#3c1c34', c2: '#4a2440', door: '#8a2c5c', edge: '#8c4a70' };
  const VIO = { ink: '#8a50d8', a: ['#5a5276', '#564e72'], a2: '#766c96', b: ['#463e60', '#423a5c'], b2: '#5c5278', c: '#3a2a66', c2: '#4a3880', door: '#4a2a80', edge: '#8a74b8' };
  // The faces of the walls and the pillars don't hide what is behind them: the writing up there is the room's clock, and a room
  // is learnt by seeing all of it. Thick wall (X) does, except out of doors (`out`).
  // The engine leaves a cell whose glyph is a plain space black, floor and all (engine.js compose): a no-break space keeps the ground
  const filled = (o, out) => { for (const k of 'WypPqO' + (out ? 'XQ' : '')) o[k].opaque = false; for (const k in o) for (const g of ['glyph', 'glyphs']) if (o[k][g]) o[k][g] = o[k][g].replace(/ /g, '\u00a0'); return o; };
  const zone = (id, name, map, col, spawn, more) => G.registerZone(Object.assign({ id, name, map, legend: filled(leg(col), more && more.out), spawn, entries: { door: spawn }, entities: [], scale: 3, sky: false, ambient: 0.82, ambientColor: '#ffeede', realm: 'castle', wakes: true, loose: 'castle', onEnter: (z) => CA.keep.enter(z), onExit: (z) => CA.keep.exit(z), onFrame: (z, dt) => CA.keep.frame(z, dt) }, more));
  zone('tw_castle1', 'the castle, inside', yellowMap(), YEL, { x: 13, y: 60 }, { round: [[70, 85], [CA.LAND1.x, CA.LAND1.y + 5]] });
  zone('tw_castle2', 'the bridges', blueMap(), BLU, { x: 16, y: 56 }, { out: true, ambientColor: '#dfe6ff' });
  zone('tw_castle3', 'under the clock', pinkMap(), PNK, { x: K.cx, y: 12 }, { respawn: { x: K.cx, y: 14 }, ambient: 0.7, ambientColor: '#ffd8ea' });
  const top4 = ringAt(318, 52);
  zone('tw_castle4', 'the last stair', stairMap(), VIO, { x: S4.cx, y: S4.cy + 25 }, { out: true, round: [[top4.x, top4.y]], ambientColor: '#e8dcff' });
  zone('tw_castle5', 'the great hall', dinnerMap(), YEL, { x: D5.cx, y: 74 }, { round: [[D5.cx - 12, 77]] });
  const at4 = ringAt(320, 49), L1 = CA.LAND1;
  CA.AT = { window: { x: 13, y: 60 }, hall: { x: 72, y: 85 } };
  CA.landing = { zone: 'tw_castle4', x: at4.x, y: at4.y };   // where the dragon's stair-head leads back to, and where you wake
  // the ways between: which stair or doorway, from which zone
  CA.out = () => W.goto('tw_castle', L.WALL - 8, L.GY - 1);   // out of the front door, once it's an evening again
  CA.after = () => G.flag('twSeven') && !(RL.again && RL.again('dragon'));   // it has gone seven, and nobody has wound it back
  CA.go = (z, k) => {
    const to = { tw_castle1: { 2: ['tw_castle2', 16, 56], 3: ['tw_castle3', K.cx, 12], 4: ['tw_castle4', S4.cx, S4.cy + 25] }, tw_castle2: { 1: ['tw_castle1', L1.x + 24, L1.y] }, tw_castle3: { 1: ['tw_castle1', L1.x, L1.y + 11] }, tw_castle4: { 1: ['tw_castle1', L1.x + 12, L1.y - 11] }, tw_castle5: { 1: ['tw_castle1', CA.AT.hall.x, CA.AT.hall.y] } }[z.id];
    if (z.id === 'tw_castle4' && k === '5') { RL.go('dragon'); return; }
    if (k === '4' && z.id === 'tw_castle1' && !G.flag('twCastleWound')) { W.logOnce('tw:nostair', 'There\'s a square hole in the ceiling where a stair ought to be. Its chains run across over your head and go down to where the pink light is coming up.', 'muted'); return; }
    if (!to || !to[k]) throw new Error('[castle] no way "' + k + '" out of ' + z.id); W.goto(...to[k]);
  };
  RL.place({ key: 'castle', name: 'the castle', zone: 'tw_castle', arrive: { x: L.START, y: L.GY - 1 }, inside: ['tw_castle1', 'tw_castle2', 'tw_castle3', 'tw_castle4', 'tw_castle5'] });
})();
