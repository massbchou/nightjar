// The swamp (64, part 1): the place. Design: docs/wiki/60-realm-spec.md and the page in brackets; how it plugs in: 71-realm-build.md.
// THE PLAN (RL.fen) comes first: coordinates only, in cells of tw_swamp, no tiles. fire.js draws the same country burnt from it.
// Every channel is a line the raft can go down. A channel starts where another one passes or ends, and `to` says where it lets out.
(function () {
  const RL = (G.realm = G.realm || {});
  RL.fen = {
    W: 440, H: 156,
    arrive: { x: 9, y: 22 },
    jetty: { x: 14, y: 22, to: 38 },              // planks run east along y, from x to `to`
    mooring: { x: 46, y: 22 },                    // where the raft waits
    // w: half the channel's width in columns (a row counts 1.86); v: columns a second the water goes there
    channels: [
      { id: 'reeds', part: 'reeds', w: 10, v: 14.5, pts: [[46, 22], [62, 20], [84, 25], [108, 20], [134, 25], [160, 21], [181, 29], [190, 44], [180, 59], [154, 67], [128, 63], [102, 69], [74, 64], [50, 71], [36, 87], [46, 104], [74, 112], [100, 108], [128, 115], [156, 112], [178, 122], [198, 134], [216, 130], [222, 116], [224, 104], [234, 95]], to: 'fork' },
      { id: 'stump', part: 'reeds', w: 7, v: 12, from: 'reeds', pts: [[72, 22], [86, 36], [104, 43], [126, 43], [146, 41], [158, 33], [160, 21]], to: 'reeds' },
      { id: 'stones', part: 'reeds', w: 7, v: 12, from: 'reeds', pts: [[128, 63], [126, 78], [112, 87], [88, 89], [64, 88], [36, 87]], to: 'reeds' },
      { id: 'otter', part: 'reeds', w: 7, v: 12, from: 'reeds', pts: [[64, 110], [76, 126], [94, 134], [118, 136], [142, 132], [154, 124], [156, 112]], to: 'reeds' },
      { id: 'lake', part: 'lake', w: 16, v: 7, from: 'reeds', pts: [[234, 95], [246, 82], [262, 70], [282, 62], [298, 46], [326, 33], [354, 42], [368, 58], [390, 66], [397, 78], [388, 91], [380, 102]], to: 'hill' },
      { id: 'race', part: 'farm', w: 8, v: 17, from: 'reeds', pts: [[234, 95], [250, 98], [266, 107], [288, 111], [314, 110], [344, 110], [360, 118], [344, 127], [314, 126], [284, 128], [270, 128], [261, 136], [272, 143], [296, 142], [324, 142], [356, 142], [374, 135], [380, 120], [380, 102]], to: 'hill' },
    ],
    pools: [{ x: 32, y: 22, rx: 22, ry: 7 }, { x: 222, y: 116, rx: 22, ry: 7 }, { x: 116, y: 43, rx: 15, ry: 6 }, { x: 98, y: 84, rx: 15, ry: 6 }, { x: 106, y: 135, rx: 15, ry: 6 }, { x: 378, y: 102, rx: 11, ry: 9 }],   // wide places: the jetty, the weir, three still ones inside the side channels, the landing
    weir: { x0: 201, x1: 243, y: 114 },           // nine people side by side across the river, which runs north here
    fork: { x: 234, y: 95 },
    lake: { x: 322, y: 50, rx: 92, ry: 40 },
    circles: [{ id: 'low', x: 266, y: 42, rx: 13, ry: 5 }, { id: 'mid', x: 330, y: 53, rx: 16, ry: 6 }, { id: 'high', x: 386, y: 40, rx: 12, ry: 5 }],   // stone circles, up to their knees, a round lantern in each
    hut: { x: 296, y: 21 },                       // the druids' hut on legs
    pot: { x: 278, y: 23 },                       // the druids' pot, on stones in the shallows beside it
    pond: { x: 312, y: 76, rx: 25, ry: 12 },      // eight bare trees round it (the red plate)
    buoy: { x: 358, y: 72 },                      // the bell buoy, over the drowned cellar
    farm: { x0: 262, y0: 98, x1: 372, y1: 153, roofs: [
      { id: 'stable', x: 288, y: 98, w: 24, h: 6 }, { id: 'barn', x: 280, y: 115, w: 28, h: 7 }, { id: 'mill', x: 322, y: 115, w: 22, h: 7 },
      { id: 'house', x: 279, y: 132, w: 22, h: 7 }, { id: 'granary', x: 306, y: 132, w: 16, h: 7 }, { id: 'byre', x: 328, y: 131, w: 26, h: 7 }, { id: 'gable', x: 306, y: 149, w: 20, h: 5 }] },
    hill: { x: 408, y: 104, rx: 22, ry: 13, hole: { x: 408, y: 101 }, landing: { x: 380, y: 102 } },
    shore: { x: 431, y: 134 },                    // the far shore: the way to the fire swamp
  };
  const F = RL.fen, W = G.world, AS = 1.86;
  // the same number for the same cell, always: the map is the same on every visit
  const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const soft = (x, y, n) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(X, Y, n) * (1 - u) + hash(X + 1, Y, n) * u) * (1 - v) + (hash(X, Y + 1, n) * (1 - u) + hash(X + 1, Y + 1, n) * u) * v; };

  // ---------------------------------------------------------------- the courses, as points one column apart
  // course(id) -> { id, w, v, len, at(s) -> { x, y, dx, dy } }: dx, dy is the way the water goes there, in columns
  const courses = F.channels.map((c, idx) => {
    const P = c.pts.map(([x, y]) => [x, y * AS]), raw = [];
    for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 40; k++) { const t = k / 40, t2 = t * t, t3 = t2 * t, f = (j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t3); raw.push([f(0), f(1)]); } }
    raw.push(P[P.length - 1]);
    const q = [raw[0]]; let need = 1; for (let i = 1; i < raw.length; i++) { let [x0, y0] = raw[i - 1]; const [x1, y1] = raw[i]; let l = Math.hypot(x1 - x0, y1 - y0); while (l >= need) { x0 += (x1 - x0) * need / l; y0 += (y1 - y0) * need / l; l -= need; need = 1; q.push([x0, y0]); } need -= l; }
    const pt = q.map((p, i) => { const a = q[Math.max(0, i - 3)], b = q[Math.min(q.length - 1, i + 3)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: p[0], y: p[1] / AS, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l }; });
    return Object.assign({}, c, { idx, len: pt.length - 1, points: pt, at(s) { const u = Math.max(0, Math.min(pt.length - 1.001, s)), i = Math.floor(u), k = u - i, a = pt[i], b = pt[i + 1]; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: a.dx, dy: a.dy }; } });
  });
  F.course = (id) => { const c = courses.find((q) => q.id === id); if (!c) throw new Error('[swamp] no channel "' + id + '"'); return c; };
  F.courses = courses; F.hash = hash; F.soft = soft;
  // where a side channel leaves its mother and where it comes back, in columns along the mother
  for (const c of courses) { const near = (m, [x, y]) => { let b = 0, bd = 1e9; m.points.forEach((p, i) => { const d = Math.hypot(p.x - x, (p.y - y) * AS); if (d < bd) { bd = d; b = i; } }); return b; }; if (c.from) c.leaves = near(F.course(c.from), c.pts[0]); if (c.to === 'reeds') c.joins = near(F.course('reeds'), c.pts[c.pts.length - 1]); }

  // ---------------------------------------------------------------- tiles
  // Every look is a tile of its own, named by a private-use character. tile(base, glyph, colour, more) hands out the key
  const legend = {}, keys = new Map(); let next = 0xE000;
  const tile = (key, def) => { if (keys.has(key)) return keys.get(key); const c = String.fromCharCode(next++); if (next > 0xF8FF) throw new Error('[swamp] too many kinds of tile'); keys.set(key, c); legend[c] = def; return c; };
  F.keyOf = (key) => { if (!keys.has(key)) throw new Error('[swamp] nothing is drawn as ' + key); return keys.get(key); };
  const T = {};   // what a character of the map is: 'water', 'pad', ... by key, for swamp-life.js
  const mark = (c, what) => { T[c] = what; return c; };
  F.what = (z, x, y) => (z.inside(x, y) ? T[z.tileAt(x, y).ch] || 'land' : null);
  const WET = '#07150f', wade = (z, x, y) => F.wade && F.wade(z, x, y);
  // the look of standing water with weed in it, lying the way it goes (0 across, 1 falling, 2 up and down, 3 rising)
  const LIE = ['~', '╲', '│', '╱'], lieOf = (dx, dy) => { const a = Math.abs(dx), b = Math.abs(dy); return a > b * 2.2 ? 0 : b > a * 2.2 ? 2 : dx * dy > 0 ? 1 : 3; };
  F.LIE = LIE; F.lieOf = lieOf;
  const RIVER = { tile: '.', name: 'the river', desc: 'The river is green-black and comes up to your thighs. You can wade through it, but only slowly.', onStep: wade };
  const water = (lie, k) => mark(tile('w' + lie + k, Object.assign({}, RIVER, { glyph: k ? LIE[lie] : '·', color: [['#16332a'], ['#1f4a3a'], ['#2c5f38'], ['#4a7a3a']][k], bg: [WET, '#08170f'] })), 'river');
  const still = (k) => mark(tile('s' + k, Object.assign({}, RIVER, { name: 'still water', desc: k === 2 || k === 3 ? 'Still water, completely covered in green duckweed.' : 'Black water with nothing moving on it.', glyphs: ['··.', '·~.', ':∴,', '∴:∵', '·-~', '~-·'][k], color: [['#13261f'], ['#1c3a2e'], ['#3f6a2e', '#4a7a34'], ['#5c8c3a', '#527f36', '#66983f'], ['#24483e', '#1e3f38'], ['#3f7c6c', '#4a8c7a']][k], bg: ['#060f0c', '#07130e', '#0d1f10', '#122a12', '#0a1c1a', '#0c2220'][k] })), 'still');
  const REED = [['#5a6230', '#525a2c', '#646c36'], ['#7c8040', '#74783a', '#8a8c48'], ['#a09a58', '#968f50']];
  const reed = (k) => mark(tile('r' + k, { tile: '.', glyphs: ['|¦|', '|¦|', '|!|'][k], color: REED[k], bg: ['#10170a', '#161c0c', '#1a200e'][k], opaque: true, name: 'reeds', desc: 'Thick reeds, taller than you are. You can push through them, but you can\'t see where you\'re going.', onStep: wade }), 'reeds');
  const sedge = () => mark(tile('sedge', { tile: '.', glyphs: ',;\'"', color: ['#4e6a34', '#5a763a', '#465e30'], bg: '#0b180d', name: 'sedge', desc: 'Sedge, with the river running between the stalks.', onStep: wade }), 'sedge');
  const turf = (k) => tile('t' + k, { tile: '.', glyphs: [',.\'.', ',\'",', '"\',"'][k], color: [['#4a5c3a', '#42543a'], ['#5a7042', '#52683c'], ['#6c8248', '#627842']][k], bg: ['#0c140c', '#0f190d', '#121e0f'][k], name: 'turf', desc: 'Wet turf that gives under your feet and comes back up.' });
  const lily = () => tile('lily', { tile: '.', glyphs: '✽*', color: ['#d868b8', '#c858a8', '#e88acc'], bg: '#0f190d', name: 'lilies', desc: 'Magenta lilies, all leaning the way the river goes.' });
  // a drawing: one tile for each character and colour. solid: the characters you can't walk through
  const art = (g, x, y, lines, o) => lines.forEach((row, j) => Array.from(row).forEach((ch, i) => { if (ch === ' ' || !g[y + j] || g[y + j][x + i] === undefined) return; const paint = o.paint ? o.paint(ch, i, j) : null, col = (paint && paint.color) || o.color, bg = paint && paint.bg !== undefined ? paint.bg : o.bg, solid = typeof o.solid === 'string' ? o.solid.includes(ch) : !!o.solid, glyph = (paint && paint.glyph) || (ch === '·' && o.blank ? ' ' : ch); const under = bg === undefined ? legend[g[y + j][x + i]] : null, b2 = under && under.bg ? [].concat(under.bg)[0] : bg; g[y + j][x + i] = mark(tile([o.name, glyph, col, b2, solid].join('|'), { tile: solid ? '^' : '.', glyph, color: col, bg: b2 || undefined, name: o.name, desc: o.desc, onStep: o.onStep, onBump: o.onBump }), o.what || 'land'); }));

  const TREES = [[
    '  .   \\  |  /   . ',
    ' -._\\  \\ | /  /_.-',
    '   `-.\\_\\|/_/.-\'  ',
    ' .--._`-.|.-\'_.--.',
    '       `\\║/\'      ',
    '        )║(       ',
    '     .-/║║\\-.     ',
    '  .-\' / / \\ \\ `-.  '], [
    '    \\ |   . /    ',
    ' .__ \\|  / / _.- ',
    '    `-\\\\|/ /.-\'   ',
    '  .--._\\║/_.-._   ',
    '       )║(        ',
    '    _./║║\\._      ',
    '  .\' / / \\  `.    ']];
  const BARE = ['#b8b49a', '#a8a48c', '#c6c2aa'];
  const tree = (g, x, y, k) => art(g, x - 9, y - 7, TREES[k % 2], { name: 'a pale tree', what: 'tree', color: BARE[k % 3], solid: '║', desc: 'A pale tree standing on tiptoe on its roots. They hold it a foot clear of the water.' });

  // far from any channel: the river's oldest courses, dried to long curved dips with a little water in some of them
  const scar = (b, x, y) => { const m = b % 25; return m < 13 ? turf(m < 3 || m > 10 ? 1 : 2) : m < 15.5 || m > 22 ? sedge() : soft(x / 15, y / 8, 11) > 0.42 ? still(soft(x / 9, y / 4, 5) > 0.5 ? 3 : 1) : turf(0); };

  // ---------------------------------------------------------------- the map
  let built = null;
  F.build = () => {
    if (built) return built; const t0 = Date.now();
    const w = F.W, h = F.H, n = w * h, near = new Float32Array(n).fill(1e9), S = new Float32Array(n), D = new Float32Array(n), C = new Int8Array(n).fill(-1), g = [];
    // how far every cell is from the nearest course (as a share of that course's width, so a wide one wins), and where along it
    for (const c of courses) c.points.forEach((p, s) => {
      const R = c.part === 'lake' ? 95 : 46, ry = Math.ceil(R / AS);
      for (let y = Math.max(0, Math.floor(p.y - ry)); y <= Math.min(h - 1, p.y + ry); y++) { const v = (y - p.y) * AS, half = Math.sqrt(Math.max(0, R * R - v * v)); for (let x = Math.max(0, Math.ceil(p.x - half)); x <= Math.min(w - 1, p.x + half); x++) { const u = x - p.x, d = Math.hypot(u, v) - c.w, i = y * w + x; if (d < near[i]) { near[i] = d; S[i] = s; C[i] = c.idx; D[i] = u * -p.dy + v * p.dx; } } }
    });
    const inEl = (x, y, e, k = 1) => { const a = (x - e.x) / (e.rx * k), b = (y - e.y) / (e.ry * k); return a * a + b * b; };
    const L = F.lake, H = F.hill, FM = F.farm;
    for (let y = 0; y < h; y++) { g.push([]); for (let x = 0; x < w; x++) {
      const i = y * w + x, d = near[i], c = courses[C[i]], ragged = (soft(x / 7, y / 4, 1) - 0.5) * 5;
      const pool = F.pools.some((p) => inEl(x, y, p) < 1 + ragged * 0.03), lake = inEl(x, y, L) < 1 + (soft(x / 16, y / 9, 2) - 0.5) * 0.22;
      const farm = x > FM.x0 - 6 + ragged && x < FM.x1 + 12 && y > FM.y0 - 2 + ragged * 0.4;
      const p = c && c.points[Math.round(S[i])], lie = p ? lieOf(p.dx, p.dy) : 0;
      let q;
      if (d <= 0 || (pool && d < 14 && !(x < 40 && y < 40))) {        // moving water: weed in strands along it
        const lane = Math.round(D[i]), a = hash(lane, Math.floor((S[i] + hash(lane, 5, c.idx) * 19) / 13), 40 + c.idx), run = (S[i] + hash(lane, 5, c.idx) * 19) % 13; q = water(lie, a < 0.2 && run < 8 ? (run < 3 ? 3 : 2) : a < 0.5 && run > 5 ? 1 : 0);
      } else if (pool) q = still(1);
      else if (lake) { const m = soft(x / 13, y / 5, 3); q = d < 10 ? water(lie, hash(x >> 2, y, 9) < 0.25 ? 1 : 0) : still(m > 0.8 ? 3 : m > 0.7 ? 2 : hash(x >> 2, y, 7) < 0.16 ? 5 : 4); }
      else if (farm) q = still(hash(x >> 2, y, 7) < 0.2 ? 1 : 0);
      else if (inEl(x, y, H, 1.25) < 1) q = turf(1);
      else {
        // between the channels the river has left its old banks behind, one inside another: reeds, a slot of still water,
        // reeds again, and turf in the middle. That is why the reed beds lie in long curves beside it
        const b = d + ragged * 0.6, gap = soft(S[i] / 9, (C[i] + 2) * 7.7, 4) > 0.8;
        q = x < 13 + ragged ? turf(y < 40 ? 1 : 0) : b < 3 ? sedge() : b < 8 ? (gap ? sedge() : reed(b < 4.6 ? 2 : b < 6 ? 1 : 0)) : b < 14 ? still(soft(x / 9, y / 4, 5) > 0.45 ? 3 : 1) : b < 20 ? (gap ? sedge() : reed(b < 15.5 ? 2 : b < 18 ? 1 : 0)) : b < 23 ? sedge() : b < 33 ? turf(b < 27 ? 0 : 1) : scar(b - 33 + soft(x / 11, y / 6, 6) * 8, x, y);
      }
      g[y].push(q);
    } }
    F.furnish(g, { near, S, D, C, inEl, tile, mark, art, tree, turf, still, water, lily, sedge, reed, hash, soft });
    // whatever the furniture has closed in on all sides is not floor
    const shut = (c) => '^T#'.includes(legend[c].tile), seen = new Uint8Array(n), todo = [F.arrive.y * w + F.arrive.x]; seen[todo[0]] = 1;
    while (todo.length) { const i = todo.pop(), x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !seen[j] && !shut(g[Math.floor(j / w)][j % w])) { seen[j] = 1; todo.push(j); } }
    for (let i = 0; i < n; i++) if (!seen[i]) { const y = Math.floor(i / w), x = i % w, c = g[y][x]; if (!shut(c)) g[y][x] = tile('shut' + c, Object.assign({}, legend[c], { tile: '^', onStep: undefined })); }
    for (const c of courses) for (const p of c.points) { const t = legend[g[Math.round(p.y)][Math.round(p.x)]]; if (t.tile === '^') console.error('[swamp] ' + t.name + ' stands in the channel ' + c.id + ' at ' + Math.round(p.x) + ',' + Math.round(p.y)); }
    built = { map: g.map((r) => r.join('')), near, S, D, C };
    if (legend) console.log('[swamp] drawn: ' + w + ' x ' + h + ', ' + keys.size + ' kinds of tile, in ' + (Date.now() - t0) + ' ms');
    return built;
  };
  F.legend = legend; F.art = art;
})();

// WHAT STANDS IN IT. Drawn on to the map once, in this order. Each thing is where it is for a reason: trees where the ground is
// furthest from any channel, walls along the race, the rest from the plan.
(function () {
  const F = G.realm.fen, W = G.world, AS = 1.86;
  F.trees = [];
  F.furnish = (g, k) => {
    const { near, S, C, inEl, tile, mark, art, tree, turf, still, lily, hash, soft } = k, w = F.W, h = F.H;
    const put = (x, y, c) => { if (g[y] && g[y][x] !== undefined) g[y][x] = c; };
    const oval = (x, y, rx, ry, fn) => { for (let b = Math.ceil(-ry); b <= ry; b++) for (let a = Math.ceil(-rx); a <= rx; a++) { const r = (a / rx) ** 2 + (b / ry) ** 2; if (r <= 1) fn(x + a, y + b, Math.sqrt(r), a / rx, b / ry); } };
    const islet = (x, y, rx, ry) => oval(x, y, rx, ry, (X, Y, r) => put(X, Y, r > 0.82 ? k.sedge() : turf(r > 0.5 ? 1 : 2)));

    // ---- the wood on the west side, and the jetty
    const WOODS = tile('wood', { tile: 'T', glyph: '♣', color: ['#3a3a6a', '#34346a', '#40406e', '#2e2e5e'], name: 'a tree', desc: 'The last tree in the wood. Its roots stop where the ground gets soft.' });
    const PATH = tile('path', { tile: ':', glyph: '·', color: ['#7a6a4a', '#6e6042'], bg: '#14110b', name: 'a path', desc: 'A muddy path with a few other people\'s boots still stuck in it.' });
    for (let y = 0; y < h; y++) for (let x = 0; x < 9 + soft(y / 5, 3, 8) * 7 - Math.max(0, y - 46) * 0.3; x++) if (Math.abs(y - F.arrive.y) > 2) put(x, y, WOODS);
    const BACK = tile('back', { tile: ':', glyph: '·', color: '#6a6a9a', name: 'the way back', desc: 'The way back into the wood, where it\'s dry.', onStep: (z) => G.twilight.out(z, 'back') });
    for (let y = F.arrive.y - 1; y <= F.arrive.y + 1; y++) for (let x = 0; x < F.jetty.x; x++) put(x, y, x ? PATH : BACK);
    const J = F.jetty, PLANK = (c) => mark(tile('plank' + c, { tile: '=', glyph: '=', color: ['#8a7650', '#7a6846', '#6a5a3e'][c], bg: '#171209', name: 'the jetty', desc: 'Grey planks, green underneath. Some of them have floated away.' }), 'dry');
    for (let x = J.x; x <= J.to; x++) for (let y = J.y - 1; y <= J.y + 1; y++) { const gone = Math.max(0, (x - J.x - 12) / 26); if (hash(x >> 1, y, 61) >= gone * 0.62) put(x, y, PLANK(x < J.x + 10 ? 0 : hash(x, y, 62) < 0.5 ? 1 : 2)); }
    for (let x = J.x + 2; x <= J.to + 2; x += 6) for (const y of [J.y - 2, J.y + 2]) art(g, x, y, ['▌'], { name: 'a mooring post', color: '#9a8a66', solid: true, desc: 'A post with a hundred years of rope marks round it.' });
    art(g, 16, 9, ['   __________   ', '  /_/_/_/_/_/\\  ', ' /_/_/_/_/_/__\\ ', ' |▒▒▒▒▒▒▒▒|▒▒|  ', ' |▒▒[]▒▒▒▒|∩▒|  '], { name: 'the boathouse', color: '#7a6a50', solid: true, desc: 'The boathouse is empty. There\'s a clean patch in the dust where a boat used to be.', paint: (c) => (c === '▒' ? { color: '#3c3426', bg: '#1a150d' } : c === '_' || c === '/' || c === '\\' ? { color: '#8a6a4a', bg: '#22180f' } : { bg: '#1a150d' }) });

    // ---- pale trees, on the driest ground there is between the channels, never two close together
    const spots = []; for (let y = 9; y < h - 3; y++) for (let x = 22; x < w - 22; x++) { const i = y * w + x; if (near[i] > 27 && !(x > F.farm.x0 - 12 && x < F.farm.x1 + 14 && y > 92) && inEl(x, y, F.lake) > 1.35 && inEl(x, y, F.hill) > 2.2) spots.push([near[i] + hash(x, y, 71) * 5, x, y]); }
    spots.sort((a, b) => b[0] - a[0]); for (const [, x, y] of spots) if (F.trees.every((q) => Math.hypot(q[0] - x, (q[1] - y) * AS) > 27)) F.trees.push([x, y]);
    F.trees.forEach(([x, y], i) => { oval(x, y + 1, 12, 3, (X, Y, r) => { if (hash(X, Y, 72) < 0.42 - r * 0.3) put(X, Y, lily()); }); tree(g, x, y, i); });

    // ---- the three still pools inside the side channels: something worth leaving the smoke for in each
    islet(116, 38, 14, 3); art(g, 106, 32, [
      '     _.-"""""-._     ',
      "   .'(( ((@)) ))'.   ",
      "   |'-._______.-'|   ",
      '   |  | || | |  ||   ',
      '  /| ,| || | |\\ |\\   ',
      '_/_/_/|_||_|_\\_\\_\\_\\_'], { name: 'a stump', color: '#a88e5e', solid: true, desc: 'The stump of what must have been the biggest tree in the swamp. There\'s room on it for a cow.', paint: (c, a, b) => (b < 2 ? { color: '@()'.includes(c) ? '#e0c888' : '#c0a468', bg: '#3a2c16' } : { color: b > 3 ? '#8a6e44' : '#a0824e', bg: '#241a0e' }) });
    islet(98, 82, 10, 3); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 - Math.PI / 2; art(g, Math.round(98 + Math.cos(a) * 9), Math.round(82 + Math.sin(a) * 3), ['▟'], { name: 'a small standing stone', color: '#8c9488', solid: true, desc: 'A knee-high stone, one of seven.' }); }
    art(g, 95, 82, ['▐═╦═╗▌'], { name: 'a carved slab', color: '#a8b0a0', bg: '#1a1e1a', desc: 'A slab with a pattern of square lanes cut in it.' });

    // ---- the lake: three stone circles, the hut on legs, the pond with eight trees, the bell
    for (const c of F.circles) {
      islet(c.x, c.y, Math.round(c.rx * 0.5), Math.max(2, Math.round(c.ry * 0.5)));
      const N = c.id === 'mid' ? 12 : 9; for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * Math.PI * 2, x = Math.round(c.x + Math.cos(a) * c.rx), y = Math.round(c.y + Math.sin(a) * c.ry), fallen = hash(i, c.x, 73) < 0.2; const st = { name: 'a standing stone', color: ['#7e877e', '#6e776e', '#8c948a'][i % 3], solid: true, desc: fallen ? 'A standing stone that fell over a long time ago.' : 'A standing stone, up to its knees in the lake.' }, over = { solid: false, what: 'still', onStep: (z, X, Y) => F.wade && F.wade(z, X, Y) }; if (fallen) art(g, x - 1, y, ['▄▄▄▖'], Object.assign({}, st, over)); else { art(g, x - 1, y - 2, [' ▄ ', '▐█▌'], Object.assign({}, st, over)); art(g, x - 1, y, ['▐█▌'], st); }   // only its foot is in the way: they wedged people (three times in one crossing)
        if (!fallen) art(g, x - 2, y + 1, ['~~~~~'], { name: 'the river', what: 'still', color: '#35584a', desc: 'The river makes rings round the foot of the stone.', onStep: (z, X, Y) => F.wade && F.wade(z, X, Y) }); }
    }
    // no slots between the stones that you can be carried into and not see out of
    for (const c of F.circles) { const shut = (x, y) => '^T#'.includes(F.legend[g[y][x]].tile), fill = []; for (let y = c.y - c.ry - 4; y <= c.y + c.ry + 3; y++) for (let x = c.x - c.rx - 4; x <= c.x + c.rx + 4; x++) if (!shut(x, y) && ((shut(x - 1, y) && (shut(x + 1, y) || shut(x + 2, y))) || (shut(x + 1, y) && shut(x - 2, y)) || (shut(x, y - 1) && shut(x, y + 1)))) fill.push([x, y]); for (const [x, y] of fill) art(g, x, y, ['▒'], { name: 'broken stone', color: '#4e564e', solid: true, desc: 'Pieces of stone that have broken off the big ones.' }); }
    const HUT = F.hut; art(g, HUT.x - 10, HUT.y - 7, [
      "        _.^._        ",
      "     _.'/ | \\'._     ",
      "   .'/ /  |  \\ \\'.   ",
      " _/_/_/___|___\\_\\_\\_ ",
      "    |▒▒▒▒▒▒▒▒▒|      ",
      "    |▒▒()▒▒|∩|▒|      ",
      "=====================",
      "=====================",
      "  ║    ║   H   ║   ║ ",
      "  ║    ║   H   ║   ║ ",
      "  ~    ~   H   ~   ~ "], { name: 'the druids\' hut', color: '#8a7648', solid: "_.^'/|\\▒()∩║", desc: 'A hut on long legs, well above the water.', paint: (c, i, j) => (j < 4 ? { color: j === 3 ? '#a08a50' : '#8a7844', bg: '#1f1a0c' } : c === '▒' ? { color: '#4a3e2a', bg: '#1a150c' } : c === '=' ? { color: '#8a7650', bg: '#17120a' } : c === '~' ? { color: '#35584a' } : { color: '#7a6846' }) });
art(g, HUT.x + 5, HUT.y - 1, ['( )'], { name: 'a ring of stones', color: '#b0a890', bg: '#17120a', desc: 'The druids used to light a fire in here, and there\'s soot on every stone.' });
    const P = F.pond; oval(P.x, P.y, P.rx, P.ry, (X, Y, r, a, b) => { const water = (a / 0.56) ** 2 + (b / 0.46) ** 2; put(X, Y, water < 1 ? still(0) : water < 1.25 ? k.sedge() : r > 0.9 ? k.sedge() : turf(r > 0.72 ? 1 : 2)); });
    const B8 = [['\\ | /', ' \\|/ ', '--|  ', '  |  '], ['  |/ ', '\\ |--', ' \\|  ', '  |  '], ['\\   /', ' \\ / ', '  Y  ', '  |  '], ['_ | _', ' \\|/ ', '  |  ', '  |  ']], flip = (r) => r.map((q) => Array.from(q).reverse().map((c) => (c === '/' ? '\\' : c === '\\' ? '/' : c)).join(''));
    F.bare = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * Math.PI * 2 - Math.PI / 2; return { x: Math.round(P.x + Math.cos(a) * P.rx * 0.8), y: Math.round(P.y + Math.sin(a) * P.ry * 0.78) }; });
    F.trees = F.bare.map((_, i) => (i < 4 ? B8[i] : flip(B8[i - 4])));   // the trees themselves are things: the red plate, swamp-set.js
    art(g, F.buoy.x - 4, F.buoy.y - 3, ['   .^.   ', '  /(♦)\\  ', ' /_____\\ ', '(_______)', ' ~~~~~~~ '], { name: 'a bell buoy', color: '#b87a4a', solid: '/(♦)\\_', desc: 'A buoy with a bell in it, moored to something deep down.', paint: (c, i, j) => (j === 4 ? { color: '#35584a' } : c === '♦' ? { color: '#e0b860', bg: '#1a0f08' } : { bg: '#1a0f08' }) });

    // ---- the farm: the race between its two walls, an orchard in rows, stubble in rows, roofs
    const WALL = mark(tile('wall', { tile: '.', glyphs: '▬▪', color: ['#6c7068', '#5e625a', '#787c72'], bg: '#101410', name: 'the top of a wall', desc: 'The top of a wall. The rest of it goes down into the race.' }), 'dry'), race = F.course('race').idx;
    for (let y = F.farm.y0; y < F.farm.y1; y++) for (let x = F.farm.x0; x <= F.farm.x1 + 8; x++) { const i = y * w + x; if (C[i] === race && near[i] > 0 && near[i] <= 1.4 && hash(x >> 3, y >> 1, 81) > 0.24) put(x, y, WALL); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) art(g, 318 + i * 9, 98 + j * 4, [' _._ ', '(%%%)'], { name: 'the top of an apple tree', color: '#6a7a3a', bg: '#0d160a', desc: 'One of twelve apple trees in two rows. All the apples you could reach from a boat have been picked.', paint: (c, a) => ((i * 5 + j * 3 + a) % 4 === 0 && c === '%' ? { glyph: 'o', color: '#c86a4a' } : null) });
    for (let y = 149; y < 154; y += 2) for (let x = 264; x < 300; x += 3) art(g, x, y, ["'¦"], { name: 'stubble', color: '#8a7e44', desc: 'The ends of last year\'s barley, still in its rows.' });
    // brighter than anything else in the swamp, in colours it hasn't got: roofs, and nothing under them
    const LOOK = { barn: ['#6a5620', '#94792c', '#f0d468', "',"], stable: ['#37455a', '#526880', '#bcd2ea', '⌐'], mill: ['#5c4434', '#866248', '#e8bc8c', '⌐'], house: ['#702a20', '#a2402e', '#f49474', '‿'], granary: ['#5e4c24', '#8a7032', '#e4c868', "',"], byre: ['#38503a', '#52745a', '#b8dca8', '⌐'], gable: ['#5a3428', '#84503e', '#e8a484', '‿'] };
    for (const r of F.farm.roofs) {
      const [back, front, line, gs] = LOOK[r.id], ridge = Math.floor((r.h - 1) / 2) - (r.h > 6 ? 1 : 0), glyphs = Array.from(gs);
      for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
        const last = j === r.h - 1, inset = j < ridge ? ridge - j : 0; if (i < inset || i >= r.w - inset) continue; const x = r.x + i, y = r.y + j, edge = i === inset || i === r.w - 1 - inset;
        const hole = r.id === 'barn' && Math.abs(i - 19) < 4 && j > ridge && j < r.h - 1 && !(j === ridge + 1 && i === 16);
        if (last) { const win = i % 7 === 3; art(g, x, y, [win ? '▭' : '▒'], { name: 'a wall', color: win ? '#9ab0a0' : '#4a463c', bg: '#1c1a15', solid: true, desc: win ? 'An upstairs window, with the river nearly up to the sill.' : 'A wall that goes straight down into the water.' }); } else if (hole) art(g, x, y, [i % 2 ? '┼' : '─'], { name: 'a hole in the thatch', color: '#5a4a2a', bg: '#050403', solid: true, desc: 'A hole with rafters across it, and hay floating about inside.' });
        else art(g, x, y, [j === ridge ? '═' : edge ? (i < r.w / 2 ? '/' : '\\') : glyphs[(i + j * 2) % glyphs.length]], { name: 'a roof', what: 'dry', color: j === ridge ? line : j < ridge ? '#' + W_mix(line, back, 0.62) : '#' + W_mix(line, front, 0.55), bg: j < ridge ? back : j === ridge ? front : front, desc: { barn: 'The thatched roof of the barn. It gives a bit when you walk on it.', stable: 'A slate roof, with a horseshoe nailed to it for luck.', mill: 'The mill\'s roof. There\'s still old flour in the cracks.', house: 'The farmhouse roof, with a cold chimney and a boot on the ridge.', granary: 'The granary\'s roof, covered in birds\' footprints.', byre: 'The cowshed roof, mossy from end to end.', gable: 'What\'s left of a cottage: half a roof and one gable.' }[r.id] });
      }
      if (r.id === 'house') art(g, r.x + 15, r.y, ['▛▜', '▙▟'], { name: 'a chimney', color: '#a05a48', bg: '#2a1410', solid: true, desc: 'A chimney with a nest in it.' });
      if (r.id === 'mill') art(g, r.x + r.w - 1, r.y, ['  .-+-.  ', ' /\\ | /\\ ', '|--(O)--|', ' \\/ | \\/ ', "  '-+-'  "], { name: 'the mill wheel', color: '#9a7a52', bg: '#0c0f0b', solid: true, desc: 'The mill wheel is still going round, but it isn\'t joined to anything any more.' });
      if (r.id === 'gable') art(g, r.x + 8, r.y - 3, ['  ^  ', '--O--', ' /█\\ ', '  ║  '], { name: 'a drowned scarecrow', color: '#a89a5a', solid: true, desc: 'A scarecrow, up on the ridge with its arms out. A bird has moved into its hat.', paint: (c) => (c === '^' ? { color: '#6a5a3a' } : c === '█' ? { color: '#5a4a6a' } : null) });
      if (r.id === 'stable') art(g, r.x + 11, r.y - 2, [' ♞ ', '-┼-'], { name: 'a weathercock', color: '#d8b45a', solid: '♞', desc: 'A weathercock in the shape of a horse.' });
    }

    // ---- the hill: rings of turf one above another, lit from the evening side, and a hole in the top
    const H = F.hill, ramp = ['#2a3f26', '#36502c', '#436134', '#52733c', '#638645', '#769a50', '#8bad5e', '#a2c070'], bgs = ['#0a120a', '#0d170c', '#101c0e', '#142211', '#182813', '#1d2f17', '#22371a', '#28401e'];
    oval(H.x, H.y, H.rx, H.ry, (X, Y, r, a, b) => { const up = Math.sqrt(1 - r * r), lit = Math.max(0, Math.min(7, Math.round((up * 0.45 + (-a * 0.42 - b * 0.55) * 0.75 + 0.42) * 7))), step = Math.floor(r * 5.2), out = Math.floor(Math.hypot((X + Math.sign(a) - H.x) / H.rx, (Y - H.y) / H.ry) * 5.2) !== step || Math.floor(Math.hypot((X - H.x) / H.rx, (Y + Math.sign(b) - H.y) / H.ry) * 5.2) !== step; put(X, Y, tile('hill' + lit + out + F.lieOf(-b / H.ry, a / H.rx * AS) , { tile: '.', glyphs: out ? ['─', '╲', '│', '╱'][F.lieOf(-b * H.rx, a * H.ry * AS)] : ',\'"', color: out ? ramp[Math.min(7, lit + 1)] : [ramp[lit], ramp[Math.max(0, lit - 1)]], bg: bgs[lit], name: 'a round green hill', desc: 'A round green hill, as smooth as a bun.' })); });
    for (let x = H.landing.x + 4; x < H.hole.x - 5; x++) { const y = Math.round(H.landing.y - (x - H.landing.x) * 0.05); put(x, y, PATH); put(x, y + 1, PATH); }
    oval(H.hole.x, H.hole.y, 8, 3.2, (X, Y, r) => put(X, Y, r > 0.74 ? tile('rim' + (hash(X, Y, 83) < 0.4), { tile: '.', glyph: hash(X, Y, 83) < 0.4 ? '▪' : '·', color: '#8a8a78', bg: '#15150f', name: 'the edge of a hole', desc: 'Bare earth and old square stones, worn round by hooves.' }) : mark(tile('hole', { tile: '.', glyph: '·', color: '#1a1620', bg: '#020203', name: 'a hole in the hill', desc: 'A hole going straight down. The air coming out of it smells of straw.', onStep: () => F.drop && F.drop() }), 'hole')));

    // ---- the far shore, where the next country starts
    const burnt = (q) => tile('burnt' + q, { tile: '.', glyphs: [',.\'', '¦,.', '·.,'][q], color: [['#7a4a32', '#6a3e2a'], ['#3a2a26', '#8a4a2e'], ['#a85a34', '#c86a3a']][q], bg: ['#140b08', '#1a0c08', '#260f08'][q], name: 'burnt ground', desc: 'The reeds stop here. Past them there are only burnt stumps, and the ground is warm.' });
    for (let y = 116; y < h; y++) for (let x = 396; x < w; x++) { const e = (x - 412) / 26 + (y - 134) / 34 + (soft(x / 6, y / 3, 84) - 0.5) * 0.7; if (e > 0.1 && inEl(x, y, H, 1.12) > 1) put(x, y, burnt(e > 0.85 ? 2 : e > 0.42 ? 1 : 0)); }
    const ON = tile('on', { tile: ':', glyph: '·', color: '#d87a44', bg: '#2a1008', name: 'the way on', desc: 'The path goes on from here, and it gets warmer.', onStep: () => G.realm.go('fire', 'swamp') });
    for (let i = 0; i <= 26; i++) for (let q = 0; q < 2; q++) put(Math.round(416 + i * 0.9), Math.round(116 + i * 0.72) + q, i > 24 ? ON : PATH);
  };
  const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), W_mix = (a, b, k) => { const p = hx(a), q = hx(b); return p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };

  const def = {
    id: 'tw_swamp', name: 'the swamp', scale: 3, realm: 'swamp', wakes: true, spawn: F.arrive, map: null, legend: F.legend, entities: [],
    entries: { wood: F.arrive, hill: { x: F.hill.landing.x + 8, y: F.hill.landing.y }, shore: { x: F.shore.x - 2, y: F.shore.y - 6 } },
    respawn: { zone: 'tw_swamp', x: F.arrive.x, y: F.arrive.y },
    round: F.circles.map((c) => [c.x, c.y]), beetles: 14,
    ambient: 0.5, ambientColor: '#a8e0c0', sky: false,
    onEnter: (z) => { if (F.enter) F.enter(z); }, onFrame: (z, dt) => { if (F.frame) F.frame(z, dt); },
  };
  Object.defineProperty(def, 'grass', { enumerable: true, get: () => { F.build(); return F.keyOf('t1') + F.keyOf('t2'); } });
  Object.defineProperty(def, 'map', { enumerable: true, get: () => F.build().map });
  G.registerZone(G.mapkit.lateMap(def));
  G.realm.place({ key: 'swamp', name: 'the swamp', zone: 'tw_swamp', arrive: F.arrive, inside: ['tw_swamp'] });
  F.drop = () => G.realm.go('laby');
})();
