// The night store, the dark place behind the iron door in the brass galleries (section 4): map, numbers and rules, with no drawing and
// no G (docs/wiki/59-works-night.md "Underground"). The place: works-night.js; the fight on the long shelf: works-keeper.js.
// Two stores stand in the same place. Where the store's own light falls it's shelves, and where it doesn't it's an orchard. Floor never
// changes; only the GAPS between bits of floor do: 'S' a shelf (shut in the light), 'T' a tree (shut in the dark), 'N' a shelf that is
// also shut while either bracket lamp is lit. Distances are cells of the scale-2 map; rows count for A (1.7) columns.
(function (root) {
  const A = 1.7, LAMP = 20.4;
  const N = root.NIGHT_CORE = { ZID: 'nightstore', W: 164, H: 95, A, LAMP };
  // ---- the counter and the aisles: bits of floor (name: [x, y, half width, half height]) and what is between them
  N.NODES = {
    door: [156, 57, 5, 5], desk: [140, 57, 5, 5], west: [122, 57, 4, 5], coats: [156, 67, 5, 2], bed: [138, 67, 6, 2],
    in1: [118, 40, 5, 2], mid1: [135, 40, 5, 2], end1: [152, 40, 5, 2], first: [101, 40, 5, 2],
    a0: [152, 26, 5, 2], a1: [135, 26, 5, 2], a2: [118, 26, 5, 2], a3: [101, 26, 5, 2], a4: [84, 26, 5, 2],
    b0: [152, 16, 5, 2], b1: [135, 16, 5, 2], b2: [118, 16, 5, 2], b3: [101, 16, 5, 2], b4: [84, 16, 5, 2],
    c0: [152, 6, 5, 2], c1: [135, 6, 5, 2], c2: [118, 6, 5, 2], c3: [101, 6, 5, 2], c4: [84, 6, 5, 2],
  };
  // [from, to, kind, x and y of the middle of the gap when it isn't half way between them]
  N.GAPS = [
    ['door', 'desk', '.'], ['desk', 'west', 'T', 131, 54], ['desk', 'west', 'S', 131, 60], ['door', 'coats', '.'], ['coats', 'bed', 'S'],
    ['west', 'in1', '.'], ['in1', 'mid1', 'T'], ['mid1', 'end1', 'T'], ['in1', 'first', 'N'], ['end1', 'a0', 'S', 152, 32],
    // the second room, turned half round from the drawing in 59: in at the bottom right, out at the top left
    ['a0', 'a1', '.'], ['a1', 'a2', 'S'], ['a2', 'a3', 'T'], ['a3', 'a4', 'S'],
    ['b0', 'b1', '.'], ['b1', 'b2', 'T'], ['b2', 'b3', 'T'], ['b3', 'b4', 'S'],
    ['c0', 'c1', 'S'], ['c1', 'c2', 'S'], ['c2', 'c3', 'T'], ['c3', 'c4', 'S'],
    ['a0', 'b0', '.'], ['a1', 'b1', 'S'], ['a2', 'b2', '.'], ['a3', 'b3', '.'], ['a4', 'b4', 'T'],
    ['b0', 'c0', '.'], ['b1', 'c1', 'S'], ['b2', 'c2', 'S'], ['b3', 'c3', 'S'], ['b4', 'c4', 'T'],
  ].map(([a, b, k, x, y], n) => { const p = N.NODES[a], q = N.NODES[b]; return { n, a, b, k, x: x || (p[0] + q[0]) / 2, y: y || (p[1] + q[1]) / 2, up: p[0] === q[0] || (a === 'west' && b === 'in1') }; });
  // the two lamps that can be carried and the hooks each of them can hang on. The second stands on the floor at a0, not lit (`cold`), until it's
  // picked up; it can't be put back there. Then the bracket lamps, and the bits of floor their cords hang over
  N.LAMPS = [{ from: 'desk', hooks: ['desk', 'mid1'] }, { from: 'cold', cold: 'a0', hooks: ['a1', 'b3', 'b2'] }];
  N.BRACKETS = [{ id: 'X', at: 'c3', cord: 'c3', on: false }, { id: 'Y', at: 'c0', cord: 'a4', on: true }];
  const far = (x, y, u, v) => Math.hypot(x - u, (y - v) * A);
  // is this gap lit? S: { lamps: [where each of the two is: a node, or 'hand'], on: [bracket lamps], at: the node you stand on }
  N.gapLit = (S, g) => S.lamps.some((l) => { if (l === 'cold') return false; const n = N.NODES[l === 'hand' ? S.at : l]; return far(n[0], n[1], g.x, g.y) <= LAMP; }) || N.BRACKETS.some((b, k) => S.on[k] && far(N.NODES[b.at][0], N.NODES[b.at][1], g.x, g.y) <= LAMP);
  N.gapOpen = (S, g) => g.k === '.' || (g.k === 'T' ? N.gapLit(S, g) : !N.gapLit(S, g) && (g.k !== 'N' || !S.on.some(Boolean)));
  N.start = () => ({ at: 'door', lamps: N.LAMPS.map((l) => l.from), on: N.BRACKETS.map((b) => b.on) });
  // every state that can be reached: Map(key -> { S, d: decisions (hang, take, pull), from, what }). `without`: 'hook a1' or 'cord X' taken away
  const key = (S) => S.at + '|' + S.lamps.join() + '|' + S.on.map(Number).join('');
  N.key = key;
  N.moves = (S, without) => {
    const out = [], hand = S.lamps.indexOf('hand');
    for (const g of N.GAPS) { const to = g.a === S.at ? g.b : g.b === S.at ? g.a : null; if (to && N.gapOpen(S, g)) out.push([Object.assign({}, S, { at: to }), 0, to]); }
    N.LAMPS.forEach((l, k) => {
      const put = (v, what) => { const L = S.lamps.slice(); L[k] = v; out.push([Object.assign({}, S, { lamps: L }), 1, what]); };
      if ((S.lamps[k] === S.at || (S.lamps[k] === 'cold' && l.cold === S.at)) && hand < 0) put('hand', 'take'); if (S.lamps[k] === 'hand' && l.hooks.includes(S.at) && without !== 'hook ' + S.at && !S.lamps.includes(S.at)) put(S.at, 'hang at ' + S.at);
    });
    N.BRACKETS.forEach((b, k) => { if (b.cord === S.at && without !== 'cord ' + b.id) { const o = S.on.slice(); o[k] = !o[k]; out.push([Object.assign({}, S, { on: o }), 1, 'pull ' + b.id]); } });
    return out;
  };
  N.search = (from, without) => {
    const seen = new Map([[key(from), { S: from, d: 0 }]]); let cur = [key(from)], d = 0;
    while (cur.length) { const next = []; for (let i = 0; i < cur.length; i++) { const k = cur[i], q = seen.get(k); if (q.d !== d) continue; for (const [T, w, what] of N.moves(q.S, without)) { const t = key(T), old = seen.get(t); if (old && old.d <= d + w) continue; seen.set(t, { S: T, d: d + w, from: k, what }); (w ? next : cur).push(t); } } cur = next; d++; }
    return seen;
  };
  // the fewest decisions from a state to a bit of floor
  N.solve = (from, goal, without) => { const seen = N.search(from, without); let b = null; for (const [k, q] of seen) if (q.S.at === goal && (!b || q.d < b.d)) b = Object.assign({ k }, q); if (!b) return null; const path = []; for (let k = b.k; seen.get(k).from; k = seen.get(k).from) path.unshift(seen.get(k).what); return { d: b.d, path, states: seen.size }; };

  // ---- the moon pond. The moon on the water is always `dy` rows up from you, and only where it lies can the small one walk. It stands on
  // the open square nearest the middle of the moon; if the light leaves it, it can only wait on a stone. Two hedges on your bank
  const P = N.POND = { x0: 3, x1: 68, water: [2, 15], bank: [19, 32], dy: -17, rx: 9, ry: 3.6, chan: [7, 10], hedges: [{ x: 21, w: 3, gap: 'top' }, { x: 45, w: 3, gap: 'foot' }], gap: 2,
    landing: { x0: 3, x1: 6 }, stones: [[16, 7, 10], [29, 5, 6], [36, 11, 12], [41, 7, 10]], start: [4, 8], goal: 67 };   // stones: [middle x, from row, to row], three wide. Only the first and the last are any use
  P.hedge = (x, y) => P.hedges.some((h) => x >= h.x && x < h.x + h.w && (h.gap === 'top' ? y >= P.bank[0] + P.gap : y <= P.bank[1] - P.gap));
  P.stone = (x, y, only) => (x >= P.landing.x0 && x <= P.landing.x1 && y >= P.chan[0] && y <= P.chan[1]) || P.stones.some(([m, a, b], n) => (!only || only.includes(n)) && Math.abs(x - m) <= 1 && y >= a && y <= b);
  P.open = (x, y, only) => x >= P.x0 && x <= P.x1 && ((y >= P.chan[0] && y <= P.chan[1]) || P.stone(x, y, only));
  P.lit = (px, py, x, y) => ((x - px) / P.rx) ** 2 + ((y - py - P.dy) / P.ry) ** 2 <= 1;
  // where the small one at (x, y) wants to be with you at (px, py): the next step there, itself if it's there, or null when it's in the dark
  P.want = (px, py, x, y, only) => {
    if (!P.lit(px, py, x, y)) return null; const seen = new Map([[x + ',' + y, null]]), q = [[x, y]]; let b = null, bd = 1e9;
    for (let i = 0; i < q.length; i++) { const [u, v] = q[i], d = Math.hypot(u - px, (v - py - P.dy) * A); if (d < bd - 1e-9) { bd = d; b = q[i]; } for (const [e, f] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (u + e) + ',' + (v + f); if (!seen.has(k) && P.open(u + e, v + f, only) && P.lit(px, py, u + e, v + f)) { seen.set(k, [u, v]); q.push([u + e, v + f]); } } }
    let s = b; for (let u = seen.get(b.join()); u && seen.get(u.join()); u = seen.get(u.join())) s = u; return { to: b, step: seen.get(b.join()) ? s : b };
  };
  // can it be brought across with only these stones there? Steps you'd walk, or null
  P.solve = (only) => {
    const d = new Map(), q = [[60, 30, ...P.start]]; d.set(q[0].join(), 0);
    for (let i = 0; i < q.length; i++) { const [px, py, sx, sy] = q[i], n = d.get(q[i].join()); if (sx >= P.goal) return n;
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = px + a, y = py + c; if (x < P.x0 || x > P.x1 || y < P.bank[0] || y > P.bank[1] || P.hedge(x, y)) continue; const w = P.want(x, y, sx, sy, only), s = w ? w.to : P.stone(sx, sy, only) ? [sx, sy] : null; if (!s) continue; const k = [x, y, ...s].join(); if (!d.has(k)) { d.set(k, n + 1); q.push([x, y, ...s]); } } }
    return null;
  };

  // ---- the trolleys: a bright stretch of the way in to the long shelf, from right to left. `shelves` are gaps for as long as a jar's dark covers
  // them. A trolley shoved rolls until it hits something, its jar breaks there, and it's back where it was once the dark has gone
  N.STRETCH = { x0: 1, x1: 71, y0: 36, y1: 42, shelves: [[52, 56], [30, 34], [17, 21]], trolleys: [[63, 39], [40, 39], [46, 39]], lamps: [[64, 35], [43, 35], [25, 35], [9, 35]], secs: 5, rx: 8, ry: 5, speed: 40, back: 1.5 };

  // ---- the long shelf: ten bays, a lamp to each, and it lights its own bay and no more
  N.SHELF = { x0: 1, y0: 48, cols: 5, rows: 2, bw: 22, bh: 23 };
  const F = N.SHELF; F.x1 = F.x0 + F.cols * F.bw - 1; F.y1 = F.y0 + F.rows * F.bh - 1;
  F.bay = (x, y) => (x < F.x0 || x > F.x1 || y < F.y0 || y > F.y1 ? -1 : Math.floor((x - F.x0) / F.bw) + F.cols * Math.floor((y - F.y0) / F.bh));
  F.lamp = (b) => ({ x: F.x0 + (b % F.cols) * F.bw + 10, y: b < F.cols ? F.y0 : F.y1 });
  // shelves stand between the bays, with gaps at both ends, and along the middle
  F.shelf = (x, y) => { const u = (x - F.x0) % F.bw, c = Math.floor((x - F.x0) / F.bw), v = (y - F.y0) % F.bh; return c > 0 && u <= 2 && v >= 6 && v <= 16; };

  // the eight shelves as boxes, and whether a straight line between two squares goes through one that's standing (`gone`: a Set of the ones that aren't)
  F.shelves = []; for (let r = 0; r < F.rows; r++) for (let c = 1; c < F.cols; c++) F.shelves.push({ n: F.shelves.length, x0: F.x0 + c * F.bw, x1: F.x0 + c * F.bw + 2, y0: F.y0 + r * F.bh + 6, y1: F.y0 + r * F.bh + 16 });
  F.shelfOf = (x, y) => F.shelves.find((s) => x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) || null;
  F.cut = (ax, ay, bx, by, gone) => F.shelves.some((s) => {
    if (gone && gone.has(s.n)) return false; const dx = bx - ax, dy = by - ay; let a = 0, b = 1;
    for (const [d, lo, hi, o] of [[dx, s.x0 - 0.5, s.x1 + 0.5, ax], [dy, s.y0 - 0.5, s.y1 + 0.5, ay]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return false; continue; } const u = (lo - o) / d, v = (hi - o) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } return a <= b;
  });
  F.jars = [[24, 66], [68, 66], [90, 66], [24, 75], [46, 75], [90, 75]];
  F.round = [0, 1, 2, 3, 4, 9, 8, 7, 6, 5];   // the way he goes round the lamps of an evening
  F.feet = (b) => { const l = F.lamp(b); return { x: l.x, y: b < F.cols ? F.y0 + 14 : F.y1 - 3 }; };   // where he stands to light one

  // ---- the Keeper. Speeds in squares across a second, angles in degrees, times in seconds
  N.KEEPER = {
    ff: 40000, pages: 36, quire: 6, walk: [10, 11, 13], turn: 190, look: 90, lookFor: 1.4, hear: [0.35, 0.35, 0.25], steps: 15, relight: 2, half: 28, beam: 34,
    clapAfter: 3, shut: 2, shutMost: 6, file: 8, fileEvery: 3, seenFor: 2, down: 50, swing: 32, jarSecs: 10, jarR: [13, 6.5], bolt: 34, leave: 4,   // shut, shutMost: he stays shut at least so long, and then until he's in the light, but no longer than the second; down: how fast the lantern turns by itself; bolt: how much of anything but a blow makes a page
    arm: { tell: 0.65, dmg: 38, far: 24 }, stamp: { tell: 0.85, dmg: 44 }, flight: { n: 5, dmg: 18, speed: 15 }, push: { tell: 0.95, dmg: 50 }, clap: { tell: 0.65, dmg: 34 }, throw: { dmg: 46 }, held: { secs: 5, per: 14, presses: 7 },
    rest: [[1.3, 1.9], [1, 1.5], [0.75, 1.2]], lantern: 9,   // lantern: squares a second, on its last round
  };

  // ---- the figure nobody knows, through Old Wen's telescope: stars [name, x, y] and the lines that belong. A star shows which way its own lines go
  // (eight ways), and only one set of lines fits them all (a rule in the works scenario). It's a hand, pointing down
  N.FIGURE = { stars: [['A', 30, 1], ['B', 42, 1], ['C', 26, 6], ['D', 46, 5], ['T', 18, 8], ['U', 14, 12], ['V', 22, 12], ['I', 28, 11], ['J', 30, 18], ['K', 34, 12], ['M', 39, 14], ['R', 43, 11], ['P', 48, 9], ['a', 8, 3], ['b', 57, 3], ['c', 38, 7], ['d', 20, 17], ['e', 54, 15]], lines: 'AB AC BD CT TU UV VI IJ JK IK KM MR RP PD'.split(' ') };
  { const G0 = N.FIGURE, at = Object.fromEntries(G0.stars.map((s) => [s[0], s])), way = (a, b) => (Math.round(Math.atan2((at[b][2] - at[a][2]) * 2, at[b][1] - at[a][1]) / (Math.PI / 4)) + 8) % 8, rays = Object.fromEntries(G0.stars.map((s) => [s[0], Array(8).fill(0)]));
    for (const l of G0.lines) { rays[l[0]][way(l[0], l[1])]++; rays[l[1]][way(l[1], l[0])]++; }
    Object.assign(G0, { at, way, rays, left(lines) { const r = Object.fromEntries(Object.keys(rays).map((k) => [k, rays[k].slice()])); for (const l of lines) { r[l[0]][way(l[0], l[1])]--; r[l[1]][way(l[1], l[0])]--; } return r; },
      fits(a, b, lines) { const r = G0.left(lines); return a !== b && r[a][way(a, b)] > 0 && r[b][way(b, a)] > 0; }, done: (lines) => lines.length === G0.lines.length && G0.lines.every((l) => lines.includes(l) || lines.includes(l[1] + l[0])) }); }

  // ---- the whole map. # brick, % what stands in both places, . floor, S T N the gaps, ~ the water, c the channel through the reeds, 0 a stone, h a hedge
  N.build = (kit) => {
    const K = kit.grid(N.W, N.H, '#', 41), rect = (x0, y0, x1, y1, ch) => K.rect(x0, y0, x1, y1, ch);
    rect(77, 2, 159, 30, '%'); rect(95, 37, 159, 43, '%'); rect(117, 50, 162, 71, '%');
    for (const k in N.NODES) { const [x, y, a, b] = N.NODES[k]; rect(x - a, y - b, x + a, y + b, '.'); }
    for (const g of N.GAPS) {
      const p = N.NODES[g.a], q = N.NODES[g.b], ch = g.k;
      if (g.up) { const y0 = Math.min(p[1] + p[3], q[1] + q[3]) + 1, y1 = Math.max(p[1] - p[3], q[1] - q[3]) - 1; rect(g.x - 3, y0, g.x + 3, y1, '.'); if (ch !== '.') { g.x0 = g.x - 3; g.x1 = g.x + 3; g.y0 = Math.round(g.y) - 1; g.y1 = g.y0 + 2; } }
      else { const x0 = Math.min(p[0] + p[2], q[0] + q[2]) + 1, x1 = Math.max(p[0] - p[2], q[0] - q[2]) - 1, y = Math.round(g.y); rect(x0, y - 1, x1, y + 1, '.'); if (ch !== '.') { g.x0 = Math.floor(g.x) - 1; g.x1 = g.x0 + 3; g.y0 = y - 1; g.y1 = y + 1; } }
      if (ch !== '.') rect(g.x0, g.y0, g.x1, g.y1, ch);
    }
    // the path outside the aisles, and the ways off it
    rect(72, 4, 75, 45, '.'); rect(76, 5, 78, 7, '.'); rect(69, 28, 71, 31, '.');
    // the pond
    rect(P.x0, P.water[0], P.x1, P.water[1], '~'); rect(P.x0, P.chan[0], P.x1, P.chan[1], 'c'); rect(P.landing.x0, P.chan[0], P.landing.x1, P.chan[1], '0'); for (const [m, a, b] of P.stones) rect(m - 1, a, m + 1, b, '0');
    rect(P.x0, 16, P.x1, 18, '~'); rect(P.x0, P.bank[0], P.x1, P.bank[1], '.'); for (let y = P.bank[0]; y <= P.bank[1]; y++) for (let x = P.x0; x <= P.x1; x++) if (P.hedge(x, y)) K.set(x, y, 'h');
    // the stretch with the trolleys, and down to the long shelf
    const Q = N.STRETCH; rect(Q.x0, Q.y0, Q.x1, Q.y1, '.'); for (const [a, b] of Q.shelves) rect(a, Q.y0, b, Q.y1, 'S'); rect(4, 43, 10, 47, '.');
    rect(F.x0, F.y0, F.x1, F.y1, '.'); for (let y = F.y0; y <= F.y1; y++) for (let x = F.x0; x <= F.x1; x++) if (F.shelf(x, y)) K.set(x, y, 'S');
    // the way the staff went: behind the aisles from the path to the counter, with a door at each end and one to the long shelf
    rect(76, 45, 117, 45, '.'); rect(100, 46, 100, 47, '.');   // one square wide, as the doors are
    return K.rows();
  };
  N.OUTSIDE = { x: 145, y: 47 };   // its iron door, in the far gallery of the waterworks
  N.DOORS = { path: [76, 45], counter: [114, 45], shelf: [100, 47] };
  root.NIGHT_CORE = N;
})(typeof window !== 'undefined' ? window : globalThis);
