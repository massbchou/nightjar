// THE RANDOM AREAS you go to for materials ("far"; docs/wiki/74-far-ground.md): how one is made. Everything here is worked out from a
// theme, a seed and a job, so the same three always give the same area (a save made inside keeps only those).
//   FAR.theme({ key, name, tiles, ones, features, spots, dress, scatter, finish })   a theme: one content file (hedges.js is the pattern)
//   FAR.small({ id, w, h, draw })   a small piece any theme may use (pieces.js)      FAR.one({ id, w, h, doors, slots, draw })   a one-off any theme may use (ones.js)
//   FAR.rare({ ... })   a rare place (rares.js): as many as the trip rolled, most often none, each at the end of a way of its own (`A.dens`)
//   theme.floors: [{ name, ambient?, hard?, says }]   more than one: the map is cut into that many floors, one under the other, with stairs between and a hoist from each
//     lower landing up to where you came in (docs/wiki/74-far-ground.md, "Floors"). It needs theme.stairs { down, up }: two pieces with marks (down: [the step, where you
//     arrive]; up: [the step, where you arrive, the hoist]). A.floorOf(y); A.hops: cell -> cell, every step that takes you somewhere else; q.floor on each place.
//   A.extra (set by theme.finish): more tile names content may put down while you play; A.codeOf(name) is the character for setTile
//   theme.size: [columns, rows]; theme.bigs: [least, most] features for each floor; theme.tall: how many rooms tall a floor is along its length (see `run` in build). Left out: 480 x 220, 6 to 14, anywhere
//   theme.room(r)   its own plain rooms in place of FAR.room; theme.straight: passages in straight runs with square turns
//   FAR.generate(theme, seed, job, rares?) -> { map, legend, entities, spawn, places, links, route, targets, out, foes, chests, report }
// An area is PLACES joined by passages, with solid ground between. Places are: the job's spot (boss and rescue), two to five ONE-OFFS (drawn
// by hand, remembered, so there's a big pool to pick from), six to fourteen FEATURES (built by code and different every time), and plain ROOMS for the rest.
// Plain random, on purpose (the owner, 2026-12-25: "you'll want purer random and expect some jank to spawn in"; 2026-12-27, on repeats: "do
// not use code to enforce that"). Only what would spoil a trip is checked: see `check`.
// A piece is drawn by draw(P), with no dice in it (a feature rolls its dice in make(r)). P is a pen over its own w x h cells.
(function () {
  const FAR = G.farground = { themes: {}, smalls: {}, ones: {}, rares: {} }, SIZE = [480, 220], AS = 1.86;   // SIZE: columns and rows of an area, unless the theme has a `size`; a row is 1.86 columns to the eye
  FAR.AS = AS;
  // THE GENERATOR'S VERSION. Add one whenever the same seed would come out as another area: any change in here that rolls a dice more, less or in another order; a size or a count;
  // a one-off, feature, small piece, spot or stairs added, taken out or drawn at another size; a theme's room, dress, scatter or passages. Not for looks (`finish`, colours, words).
  // A trip keeps the version it was made with; one saved inside an area by another version ends in the weighing yard with everything found (trip.js, the `load` handler).
  // Several changes that go out in the same build need only one step.
  FAR.GEN = 2;
  FAR.theme = (t) => { FAR.themes[t.key] = t; return t; };
  FAR.small = (p) => { p.small = true; p.doors = [[p.w >> 1, p.h]]; FAR.smalls[p.id] = p; return p; };

  FAR.one = (p) => { FAR.ones[p.id] = p; return p; };

  // smooth noise 0..1 from a seed: size in columns, the same size to the eye downwards
  FAR.noise = (seed, size) => {
    const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }, s = (t) => t * t * (3 - 2 * t);
    return (x, y) => { const u = x / size, v = y * AS / size, a = Math.floor(u), b = Math.floor(v), p = s(u - a), q = s(v - b); return (h(a, b) * (1 - p) + h(a + 1, b) * p) * (1 - q) + (h(a, b + 1) * (1 - p) + h(a + 1, b + 1) * p) * q; };
  };

  // ---------------------------------------------------------------- the pen
  // Cells hold tile names ('wall', 'floor', 'path', any name in theme.tiles) or a key made by `art`.
  const FLIP = { '/': '\\', '\\': '/', '(': ')', ')': '(', '[': ']', ']': '[', '<': '>', '>': '<', '{': '}', '}': '{', '`': "'", '◣': '◢', '◢': '◣', '◤': '◥', '◥': '◤', '▌': '▐', '▐': '▌' };
  function pen(cells, arts, W, x0, y0, w, h, flip, tiles) {
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : (y0 + y) * W + x0 + (flip ? w - 1 - x : x));
    const P = { w, h, flip,
      get: (x, y) => { const i = at(Math.round(x), Math.round(y)); return i < 0 ? null : cells[i]; },
      set: (x, y, t) => { const i = at(Math.round(x), Math.round(y)); if (i >= 0) cells[i] = t; },
      rect: (x, y, w1, h1, t) => { for (let j = 0; j < h1; j++) for (let i = 0; i < w1; i++) P.set(x + i, y + j, t); },
      frame: (x, y, w1, h1, t, tx = 2, ty = 1) => { for (let j = 0; j < h1; j++) for (let i = 0; i < w1; i++) if (i < tx || j < ty || i >= w1 - tx || j >= h1 - ty) P.set(x + i, y + j, t); },
      oval: (cx, cy, rx, ry, t, rin = 0) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d <= 1 && d >= rin) P.set(x, y, t); } },
      // rows of characters, as they are; spaces are left alone. o: { name, desc, color, bg, solid (true, or the characters that are), paint(c, i, j) -> { color, bg, solid } }
      art: (x, y, rows, o) => rows.forEach((row, j) => { if (flip) row = row.replace(/[A-Z][A-Z ¬]*[A-Z]/g, (q) => Array.from(q).reverse().join(''));   // writing reads the right way round in a flipped piece
        const cs = Array.from(row); cs.forEach((c, i) => { if (c === ' ') return; const q = Object.assign({}, o, o.paint ? o.paint(c, i, j) : null), solid = typeof q.solid === 'string' ? q.solid.includes(c) : !!q.solid, g = c === '¬' ? '\u00a0' : flip ? FLIP[c] || c : c;   // ¬ draws a blank that covers what is under it
        if (!q.bg) { q.on = P.get(x + i, y + j); if (arts[q.on]) q.on = arts[q.on].on; const u = arts[P.get(x + i, y + j)] || tiles[P.get(x + i, y + j)]; q.bg = u && u.bg && u.bg[0]; }   // nothing said: the colour of the ground it stands on
        const k = '@' + [g, q.color, q.bg, solid, o.name].join('|'); if (!arts[k]) arts[k] = { tile: solid ? '^' : '_', solid, glyph: g, color: [q.color], bg: q.bg ? [q.bg] : undefined, name: o.name, desc: o.desc || '', on: q.on }; P.set(x + i, y + j, k); }); }),
    };
    return P;
  }

  // ---------------------------------------------------------------- plain rooms: a shape cut in the solid ground
  // Themes dress them (theme.dress). Meant to be forgettable: this is the hallway you don't mind seeing again
  FAR.room = (r) => {
    const ri = (a, b) => a + Math.floor(r() * (b - a + 1)), kind = ['box', 'box', 'oval', 'oval', 'bend', 'gallery', 'gallery', 'cross', 'island', 'pair'][ri(0, 9)];
    const tall = kind === 'gallery' && r() < 0.4, w = kind === 'gallery' ? (tall ? ri(11, 15) : ri(34, 58)) : ri(18, 38), h = kind === 'gallery' ? (tall ? ri(16, 26) : ri(5, 7)) : ri(8, 16), a = r(), b = r();
    return { id: 'room:' + kind, w, h, plain: true, draw(P) {
      const cx = (w - 1) / 2, cy = (h - 1) / 2;
      if (kind === 'oval' || kind === 'island') P.oval(cx, cy, w / 2, h / 2, 'floor'); else if (kind === 'bend') { P.rect(0, 0, Math.round(w * 0.45), h, 'floor'); P.rect(0, a < 0.5 ? 0 : h - Math.round(h * 0.5), w, Math.round(h * 0.5), 'floor'); }
      else if (kind === 'cross') { P.rect(Math.round(w * 0.3), 0, Math.round(w * 0.4), h, 'floor'); P.rect(0, Math.round(h * 0.28), w, Math.round(h * 0.46), 'floor'); }
      else if (kind === 'pair') { P.oval(w * 0.28, cy - (a - 0.5) * h * 0.3, w * 0.28, h * 0.38, 'floor'); P.oval(w * 0.72, cy + (a - 0.5) * h * 0.3, w * 0.28, h * 0.38, 'floor'); P.rect(Math.round(w * 0.3), Math.round(cy) - 1, Math.round(w * 0.4), 3, 'floor'); }
      else P.rect(0, 0, w, h, 'floor');
      if (kind === 'island') P.oval(cx, cy, w * (0.14 + b * 0.1), h * (0.12 + b * 0.1), 'wall');
    } };
  };

  // ---------------------------------------------------------------- one area
  // how each job is laid out. newest: how often the net of passages grows from the place it reached last (high: long and winding); crowd: how much more often a place has creatures (collect: the owner's 15%, 2026-12-28); loops: how many
  // of the other possible links are open too; spot: the one place it all leads to; rooms: how many places at least lie on the way to it, for each floor you go through
  const BRANCH = 150;   // columns, about a screen and a quarter
  const BIGS = [6, 14], ONES = [2, 5], OWN = 2;   // how many features a floor has (theme.bigs instead) and how many one-offs an area; OWN: a theme's own one-off is this many times as likely as one any theme may use (all three the owner's, 2026-12-30)
  const JOBS = FAR.JOBS = { boss: { newest: 0.7, loops: 0.07, spot: true, rooms: 7 }, rescue: { newest: 0.65, loops: 0.1, spot: true, rooms: 7, out: true }, hunt: { newest: 0.35, loops: 0.3, marks: 3 }, collect: { newest: 0.3, loops: 0.38, marks: 8, crowd: 1.15 } };
  const ROOF = 5;   // rows of solid ground along the edge of a floor
  const LANE = 3;   // and between that and a place: a passage has to get to a gate in its far side
  function build(T, seed, job, rares) {
    const r = G.mapkit.rng(seed), pick = (a) => a[Math.floor(r() * a.length)], ri = (a, b) => a + Math.floor(r() * (b - a + 1)), shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const J = JOBS[job], [W, H] = T.size || SIZE, FL = (T.floors || [0]).length, BH = Math.floor(H / FL), floorOf = (y) => Math.min(FL - 1, Math.floor(y / BH)), cells = new Array(W * H).fill('wall'), arts = {}, own = new Int16Array(W * H).fill(-1), places = [], report = [], no = (why) => ({ bad: [why] });

    const solid = (k) => { const t = arts[k] || T.tiles[k]; return k === 'wall' || !!(t && (t.solid != null ? t.solid : (G.world.tiles[t.tile] || {}).solid)); };   // as the engine has it: what a tile doesn't say comes from the tile it is made of
    // ---- places
    const clear = (x, y, w, h, gx, gy) => x >= 5 && y >= 4 && x + w <= W - 5 && y + h <= H - 4 && (FL < 2 || floorOf(y) === floorOf(y + h - 1) && y - floorOf(y) * BH >= ROOF + LANE && (floorOf(y) + 1) * BH - y - h >= ROOF + LANE) && !places.some((q) => x < q.x + q.w + gx && q.x < x + w + gx && y < q.y + q.h + gy && q.y < y + h + gy);
    const paint = (p, x, y, n) => { const flip = r() < 0.5 && !p.noflip, q = { id: p.id, n, x, y, w: p.w, h: p.h, flip, p, cx: x + p.w / 2, cy: y + p.h / 2 }, ox = (dx, w = 1) => x + (flip ? p.w - dx - w : dx);
      p.draw(pen(cells, arts, W, x, y, p.w, p.h, flip, T.tiles), FAR); if (n >= 0) for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) if (!p.plain || cells[(y + j) * W + x + i] !== 'wall') own[(y + j) * W + x + i] = n;
      q.doors = (p.doors || []).map((d) => ({ x: ox(d[0]), y: y + d[1] })); q.slots = (p.slots || []).map((s) => Object.assign({}, s, { x: ox(s.x, s.w), y: y + s.y })); q.marks = (p.marks || []).map((m) => ({ x: ox(m[0]), y: y + m[1] })); return q; };
    const add = (p, kind, x, y) => { const q = paint(p, x, y, places.length); q.kind = kind; q.floor = floorOf(y); places.push(q); if (run) stood(q); return q; };
    // HOW MANY ROOMS TALL (theme.tall = { rooms: [1, 3], run: [least, most columns], half: [rows either side of its middle, for one room, two, three] }; owner, 2026-12-30: "1-3 rooms tall varying
    // per floor and mid floor is good"). Each floor is cut into stretches, each a different number of rooms tall from the one before and as high or low on the floor as it was rolled: one room tall is a
    // long run, three opens out. run: for each column of each floor `deep` (rooms), `mid` and `half` (the rows they may lie in) and `has` (how many stand there already).
    const TOP = (f) => f * BH + ROOF + LANE, LOW = (f) => (f + 1) * BH - ROOF - LANE, ENDS = ['spot', 'rare'];
    const run = T.tall ? Array.from({ length: FL }, (_, f) => { const l = new Array(W), [lo, hi] = T.tall.rooms; let deep = ri(lo, hi); for (let x = 0; x < W;) { const half = T.tall.half[deep - 1], mid = TOP(f) + half + r() * (LOW(f) - TOP(f) - 2 * half), end = x + ri(...T.tall.run); for (; x < Math.min(end, W); x++) l[x] = { deep, mid, half, has: 0 }; deep = lo + (deep - lo + ri(1, hi - lo)) % (hi - lo + 1); } return l; }) : null;
    // the job's place and the rare ones stand against the top or the bottom of the floor, their way in towards the middle, and the run goes by on the other side
    const stood = (q) => { const l = run[q.floor]; if (!ENDS.includes(q.kind)) { for (let x = q.x; x < q.x + q.w; x++) l[x].has++; return; } const up = q.cy < (TOP(q.floor) + LOW(q.floor)) / 2, a = up ? q.y + q.h + 5 : TOP(q.floor), b = up ? LOW(q.floor) : q.y - 5; for (let x = Math.max(0, q.x - 9); x < Math.min(W, q.x + q.w + 9); x++) { const c = l[x], half = Math.min(c.half, (b - a) / 2); l[x] = { deep: Math.min(c.deep, 2), half, mid: Math.max(a + half, Math.min(b - half, c.mid)), has: c.has }; } };
    const slack = (p, c) => Math.max(1, c.half - p.h / 2), lane = (p, kind, x, y) => { if (!run || ENDS.includes(kind)) return true; const l = run[floorOf(y)], c = l[x + (p.w >> 1)]; if (Math.abs(y + p.h / 2 - c.mid) > slack(p, c) + 1) return false; for (let k = x; k < x + p.w; k++) if (l[k].has >= l[k].deep) return false; return true; };
    // a piece whose only way in is at one end of it keeps off the ends of the area, as it may be turned round and a passage has to fit in front of it
    const somewhere = (p, kind) => { const d = p.doors || [], gap = d.length && [0, p.w - 1].some((k) => d.every((o) => o[0] === k)) ? 14 : 0, x = ri(6 + gap, W - 7 - p.w - gap); if (!run) return { x, y: ri(5, H - 6 - p.h) }; const f = ri(0, FL - 1); if (ENDS.includes(kind)) { const low = p.doors.filter((o) => o[1] * 2 > p.h).length, up = low === p.doors.length || (low > 0 && r() < 0.5); return { x, y: up ? TOP(f) : LOW(f) - p.h }; } // one room to a storey, a little up or down in it so that they make no grid; what is taller than a storey takes up more, from the top or the bottom
      const c = run[f][x + (p.w >> 1)], room = 2 * c.half / c.deep, off = Math.max(1, (room - 5 - p.h) / 2), at = c.mid - c.half + (ri(0, c.deep - 1) + 0.5) * room + (r() * 2 - 1) * off, s = slack(p, c); return { x, y: Math.round(Math.max(c.mid - s, Math.min(c.mid + s, at)) - p.h / 2) }; };
    const drop = (p, kind, ok, gx = 9, gy = 5, tries = 300) => { for (let k = 0; k < tries; k++) { const { x, y } = somewhere(p, kind); if ((!ok || ok(x + p.w / 2, y + p.h / 2)) && clear(x, y, p.w, p.h, gx, gy) && lane(p, kind, x, y)) return add(p, kind, x, y); } report.push('no room for ' + p.id); return null; };
    const side = pick(FL > 1 ? ['w', 'e'] : ['w', 'w', 'e', 'e', 'n', 's']), along = 0.12 + r() * 0.76, room0 = { id: 'start', w: 23, h: 9, plain: true, draw: (P) => (T.straight ? P.rect(0, 0, 23, 9, 'floor') : P.oval(11, 4, 11.5, 4.5, 'floor')) };
    const start = add(room0, 'start', side === 'w' ? 6 : side === 'e' ? W - 30 : Math.round((W - 40) * along) + 6, side === 'n' ? 5 : side === 's' ? H - 15 : run ? Math.round(run[0][side === 'w' ? 17 : W - 19].mid - 4.5) : Math.round(((FL > 1 ? BH : H) - 26) * along) + 6), land = [start], far = (x, y) => { const s = FL > 1 && land[floorOf(y)] || start; return Math.hypot(x - s.cx, (y - s.cy) * AS); };   // far: from where you arrive on that floor
    // stairs: down from each floor, a long way from where you arrive on it, to somewhere at a side of the next
    const stairs = []; for (let f = 0; f < FL - 1; f++) { const a = drop(T.stairs.down, 'stair', (x, y) => floorOf(y) === f && far(x, y) > W * 0.5, 9, 5, 900), b = drop(T.stairs.up, 'stair', (x, y) => floorOf(y) === f + 1 && (x < W / 4 || x > W * 3 / 4), 9, 5, 900); if (!a || !b) return no('no room for the stairs'); land.push(b); stairs.push([a.n, b.n]); }
    const deepest = FL > 1 && J.spot ? ri(1, FL - 1) : 0;   // the floor the job is on, when it is in one place: never the first
    const spot = J.spot ? drop(T.spots[job], 'spot', (x, y) => (FL > 1 ? floorOf(y) === deepest && far(x, y) > W * 0.5 : far(x, y) > W * 0.5625), 9, 5, 400) : null; if (J.spot && !spot) return no('no room for the job');
    // rare places keep a screen's edge apart, as the view and the sound of one belong to it alone. The first has to fit; a further one that doesn't is left out
    const dens = []; for (const p of rares) { const q = drop(p, 'rare', (x, y) => far(x, y) > 90 && far(x, y) < W * 0.708 && !dens.some((d) => Math.abs(d.cx - x) < (d.w + p.w) / 2 + 30 && Math.abs(d.cy - y) < (d.h + p.h) / 2 + 17), 9, 5, 400); if (q) dens.push(q); else if (!dens.length) return no('no room for the rare place'); }
    const fits = (p, y) => !p.on || p.on.includes(floorOf(y));   // on: [floors] a one-off or a feature may stand on; left out, any
    // one-offs: a plain weighted draw. Features: as many on each floor as it rolled, of those that may stand there, never the same one twice (an area without floors is so big that each may come twice).
    // The biggest are put down first, while there's most room; one that still doesn't fit is left out and said so in `report`
    const ones = Object.values(FAR.ones).map((p) => [p, 1]).concat(T.ones.map((p) => [p, OWN])), big = []; for (let n = ri(...ONES); n > 0 && ones.length; n--) { let v = r() * ones.reduce((a, o) => a + o[1], 0), k = 0; while (k < ones.length - 1 && (v -= ones[k][1]) >= 0) k++; big.push([ones.splice(k, 1)[0][0], 'one']); }
    for (let f = 0; f < FL; f++) { const kinds = T.features.filter((o) => !o.on || o.on.includes(f)), n = ri(...(T.bigs || BIGS)), l = shuffle(FL > 1 ? kinds : kinds.concat(kinds)).slice(0, n); if (l.length < n) report.push('floor ' + f + ' rolled ' + n + ' features and has only ' + l.length + ' kinds'); for (const o of l) { const p = o.make(r); p.id = o.id; big.push([p, 'feature', f]); } }
    for (const [p, kind, f] of big.sort((a, b) => b[0].w * b[0].h - a[0].w * a[0].h)) drop(p, kind, (x, y) => far(x, y) > (kind === 'one' ? 45 : 40) && fits(p, y) && (f == null || floorOf(y) === f));
    for (let k = 0; k < (run ? 1800 : 900); k++) { const p = (T.room || FAR.room)(r), { x, y } = somewhere(p, 'room'); if (clear(x, y, p.w, p.h, 9, 5) && lane(p, 'room', x, y)) add(p, 'room', x, y); }

    // ---- links. Two places may be joined if no third lies between them (with `tall`, the job's place or a rare one doesn't count: the run goes by it); from those, a tree that grows from the start, and some loops
    const N = places.length, near = places.map(() => []), d2 = (a, b) => (a.cx - b.cx) ** 2 + ((a.cy - b.cy) * AS) ** 2, pairs = [];
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) { const D = d2(places[a], places[b]); let ok = places[a].floor === places[b].floor; for (let c = 0; c < N && ok; c++) if (c !== a && c !== b && !(run && ENDS.includes(places[c].kind)) && d2(places[a], places[c]) + d2(places[b], places[c]) < D) ok = false; if (ok) { near[a].push(b); near[b].push(a); pairs.push([a, b]); } }
    for (const [a, b] of stairs) { near[a].push(b); near[b].push(a); } const level = (a, b) => places[a].floor === places[b].floor;   // level: a passage and not a flight of stairs
    const links = [], linked = new Set(), join = (a, b) => { links.push([a, b]); linked.add(Math.min(a, b) * 1000 + Math.max(a, b)); }, S = spot ? spot.n : -1, end = (q) => q === S || dens.some((d) => d.n === q), seen = new Set([0]), order = [0];   // end: a place nothing else is reached by way of
    while (true) { const from = order.filter((k) => near[k].some((q) => !end(q) && !seen.has(q))); if (!from.length) break; const k = r() < J.newest ? from[from.length - 1] : pick(from), q = pick(near[k].filter((o) => !end(o) && !seen.has(o))); seen.add(q); order.push(q); join(k, q); }
    if (FL > 1 && places.some((q) => !end(q.n) && !seen.has(q.n))) return no('a room with no way in');   // it lies behind the job's place or a rare one
    const depths = () => { const d = new Array(N).fill(-1), prev = []; d[0] = 0; const Q = [0]; for (let i = 0; i < Q.length; i++) for (const [a, b] of links) for (const [p, q] of [[a, b], [b, a]]) if (p === Q[i] && d[q] < 0) { d[q] = d[p] + 1; prev[q] = p; Q.push(q); } return { d, prev }; };
    if (spot) { const { d } = depths(), k = near[S].filter((q) => d[q] >= 0 && !end(q)).sort((a, b) => d[b] - d[a])[0]; if (k == null) return no('nothing next to the job'); join(k, S); }
    for (const { n } of dens) { const { d } = depths(), k = near[n].filter((q) => d[q] >= 0 && !end(q)).sort((a, b) => d[a] - d[b])[0]; if (k == null) return no('nothing next to a rare place'); join(k, n); }
    for (const [a, b] of pairs) if (!end(a) && !end(b) && a && !linked.has(a * 1000 + b) && r() < J.loops) join(a, b);
    // no long way that only leads to a hedge: the far end of a branch more than `BRANCH` deep is joined on to whatever is beside it (the pictures of
    // 2026-12-27 had the best sights of one area at the end of a branch four screens deep, under the boss and shut off from it)
    const hop = (a, b) => Math.sqrt(d2(places[a], places[b])), nextTo = (k) => links.flatMap(([a, b]) => (!level(a, b) ? [] : a === k ? [b] : b === k ? [a] : [])), shut = (a, b) => { if (places[b].kind === 'stair') return null; const q = new Map([[b, hop(a, b)]]); for (const [k, far] of q) for (const m of nextTo(k)) { if (m === a) { if (k !== b) return null; continue; } if (m === 0 || end(m) || places[m].kind === 'stair') return null; if (!q.has(m)) q.set(m, far + hop(k, m)); } return q; };
    const alone = new Set(); for (let tries = 0; tries < 12; tries++) {   // alone: branches with nothing beside them to be joined to
      let most = null; for (const [a, b] of links) if (level(a, b)) for (const [p, q] of [[a, b], [b, a]]) { if (q === 0 || end(q) || alone.has(p * 1000 + q)) continue; const m = shut(p, q); if (!m) continue; const far = Math.max(...m.values()); if (far > BRANCH && (!most || far > most.far)) most = { far, m, id: p * 1000 + q }; }
      if (!most) break; const { d } = depths(); let to = null; for (const [k] of [...most.m].sort((a, b) => b[1] - a[1])) { const o = near[k].filter((q) => q && !end(q) && level(k, q) && !most.m.has(q)).sort((a, b) => d[b] - d[a])[0]; if (o != null) { to = [k, o]; break; } }
      if (!to) alone.add(most.id); else join(...to);
    }
    const { d: depth, prev } = depths(), deep = Math.max(...depth), route = []; places.forEach((q, k) => { q.depth = depth[k]; q.ways = links.filter((l) => l.includes(k)).length; }); if (spot) for (let k = S; k != null; k = prev[k]) route.unshift(k); if (route.length && route.length < J.rooms * (spot.floor + 1) + 2) return no('the job is too close');

    // ---- passages: the cheapest way between two doors through solid ground, not through anybody else's place. A little noise bends them
    const wob = T.straight ? () => 0 : FAR.noise(seed + 5, 13), D = new Float64Array(W * H), F = new Int32Array(W * H), used = new Uint8Array(W * H);   // used: 1 a passage, 2 the line down the middle of it
    // a door that only leads to a pocket of its place is no door
    for (const q of places) if (q.doors.length > 1) { const size = q.doors.map((o) => { const first = o.y * W + o.x; if (solid(cells[first])) return 0; const seen = new Set([first]); for (const i of seen) for (const k of [1, -1, W, -W]) if (own[i + k] === q.n && !solid(cells[i + k])) seen.add(i + k); return seen.size; }), most = Math.max(...size); q.doors = q.doors.filter((o, k) => size[k] === most); }
    const door = (q, to) => (q.doors.length ? q.doors.filter((o) => !solid(cells[o.y * W + o.x])).sort((a, b) => Math.hypot(a.x - to.cx, (a.y - to.cy) * AS) - Math.hypot(b.x - to.cx, (b.y - to.cy) * AS))[0] : { x: Math.round(q.cx), y: Math.round(q.cy) });
    const inOwn = (q) => { let c = { x: Math.round(q.cx), y: Math.round(q.cy) }; if (cells[c.y * W + c.x] !== 'wall') return c; for (let k = 1; k < 30; k++) for (const [a, b] of [[k, 0], [-k, 0], [0, k >> 1], [0, -(k >> 1)]]) if (own[(c.y + b) * W + c.x + a] === q.n) return { x: c.x + a, y: c.y + b }; return c; };
    // (D must hold full numbers: rounded to 32 bits a distance can look shorter than itself, and the same cells are done over and over)
    const lay = (a, b) => {
      const A = a.doors.length ? door(a, b) : inOwn(a), B = b.doors.length ? door(b, a) : inOwn(b), x0 = Math.max(6, Math.min(a.x, b.x) - 24), x1 = Math.min(W - 7, Math.max(a.x + a.w, b.x + b.w) + 24), y0 = run ? a.floor * BH + ROOF : Math.max(5, Math.min(a.y, b.y) - 13, FL > 1 ? a.floor * BH + ROOF : 0), y1 = run ? (a.floor + 1) * BH - ROOF - 1 : Math.min(H - 6, Math.max(a.y + a.h, b.y + b.h) + 13, FL > 1 ? (a.floor + 1) * BH - ROOF - 1 : H), goal = B.y * W + B.x, first = A.y * W + A.x;
      if (T.straight) return straight(a, b, first, goal, x0, x1, y0, y1);
      for (let y = y0; y <= y1; y++) D.fill(Infinity, y * W + x0, y * W + x1 + 1); const Q = [], push = (i, d, f) => { if (d < D[i]) { D[i] = d; F[i] = f; const n = Math.floor(d * 2); (Q[n] || (Q[n] = [])).push(i); } }; push(first, 0, -1);
      for (let n = 0; n < Q.length; n++) for (let k = 0; Q[n] && k < Q[n].length; k++) { const i = Q[n][k], d = D[i]; if (Math.floor(d * 2) < n) continue; if (i === goal) { const out = []; for (let j = i; j >= 0; j = F[j]) out.push(j); return out; }
        const X = i % W, Y = (i - X) / W; for (const [ax, ay, m] of [[1, 0, 1], [-1, 0, 1], [0, 1, AS], [0, -1, AS]]) { const x = X + ax, y = Y + ay, j = y * W + x; if (x < x0 || x > x1 || y < y0 || y > y1) continue; const o = own[j], q = o >= 0 ? places[o] : null; let c = 1 + wob(x, y) * 3; if (q && !q.p.plain) { if ((o !== a.n && o !== b.n) || solid(cells[j])) continue; c = 1.5; } else if (q) c = o === a.n || o === b.n ? 0.8 : 9; else if (used[j]) c = 2.6; push(j, d + c * m, i); } }
      return null;
    };
    // the same in straight runs: each cell is held twice, by which way it was come to, and a turn costs as much as TURN columns. Slow if anything here is a string
    const TURN = 14, D2 = T.straight ? new Float64Array(W * H * 2) : null, F2 = T.straight ? new Int32Array(W * H * 2) : null;
    function straight(a, b, first, goal, x0, x1, y0, y1) {
      for (let y = y0; y <= y1; y++) D2.fill(Infinity, (y * W + x0) * 2, (y * W + x1 + 1) * 2); const Q = [], push = (s, d, f) => { if (d < D2[s]) { D2[s] = d; F2[s] = f; const n = Math.floor(d * 2); (Q[n] || (Q[n] = [])).push(s); } }; push(first * 2, 0, -1); push(first * 2 + 1, 0, -1);
      for (let n = 0; n < Q.length; n++) for (let k = 0; Q[n] && k < Q[n].length; k++) { const s = Q[n][k], d = D2[s]; if (Math.floor(d * 2) < n) continue; const i = s >> 1, was = s & 1; if (i === goal) { const out = []; for (let j = s; j >= 0; j = F2[j]) out.push(j >> 1); return out; }
        const X = i % W, Y = (i - X) / W; for (const [ax, ay, m] of [[1, 0, 1], [-1, 0, 1], [0, 1, AS], [0, -1, AS]]) { const x = X + ax, y = Y + ay, j = y * W + x, up = ay ? 1 : 0; if (x < x0 || x > x1 || y < y0 || y > y1) continue; const o = own[j], q = o >= 0 ? places[o] : null; let c = 1; if (q && !q.p.plain) { if ((o !== a.n && o !== b.n) || solid(cells[j])) continue; c = 1.2; } else if (q) c = o === a.n || o === b.n ? 0.8 : 9; else if (used[j]) c = 1.3; push(j * 2 + up, d + c * m + (up === was ? 0 : TURN), s); } }
      return null;
    }
    const STY = T.passages || [{ floor: 'floor', w: [3, 5], h: [1.6, 2.6] }];
    const group = places.map((q, k) => k), root = (k) => (group[k] === k ? k : (group[k] = root(group[k]))), dig = (a, b) => { const p = lay(places[a], places[b]); if (!p) { report.push('no way from ' + places[a].id + ' to ' + places[b].id); return false; } group[root(a)] = root(b); const s = pick(STY), w = s.w[0] + r() * (s.w[1] - s.w[0]), h = s.h[0] + r() * (s.h[1] - s.h[0]);
      for (const i of p) { const x = i % W, y = (i - x) / W; used[i] = 2; for (let v = -3; v <= 3; v++) for (let u = -8; u <= 8; u++) { const X = x + u, Y = y + v, k = Y * W + X; if (X < 5 || Y < 4 || X >= W - 5 || Y >= H - 4 || own[k] >= 0) continue; if (T.straight ? Math.abs(u) <= w && Math.abs(v) <= h : (u / w) ** 4 + (v / h) ** 4 <= 1) { if (!used[k]) used[k] = 1; if (cells[k] === 'wall' || s.over) cells[k] = s.floor; } } } return true; };
    for (const [a, b] of links) if (level(a, b)) dig(a, b);
    // where something big was in the way, whatever is behind it is joined up from another side
    for (const [a, b] of pairs) if (!end(a) && !end(b) && root(a) !== root(b)) dig(a, b);

    // ---- dressing: what stands in plain rooms, and what is in the slots of the rest
    const foes = [], chests = [], smalls = shuffle(Object.values(FAR.smalls)), mid = (s) => ({ x: s.x + (s.w >> 1), y: s.y + (s.h >> 1) }), nooks = [], inside = (p, x, y) => { const q = paint(p, x, y, -1); nooks.push({ id: 'nook', piece: p.id, n: 1000 + nooks.length, x, y, w: p.w, h: p.h }); return q; };
    const A = { T, seed, job, r, W, H, cells, own, arts, used, spawn: { x: Math.round(start.cx), y: Math.round(start.cy) }, side, spot, dens, places, links, route, depth, deep, floors: FL, floorOf, run, land, foes, chests, entities: [], report, far, noise: (n, s) => FAR.noise(seed * 7 + n, s), P: pen(cells, arts, W, 0, 0, W, H, false, T.tiles) };
    A.solid = solid;
    // a bare stretch of a place w x h across, well inside it and off the ways through
    A.bare = (q, w, h) => { for (let k = 0; k < 30; k++) { const x = q.x + ri(1, Math.max(1, q.w - w - 1)), y = q.y + ri(1, Math.max(1, q.h - h - 1)); let ok = true; for (let j = -1; j <= h && ok; j++) for (let i = -2; i < w + 2 && ok; i++) { const c = (y + j) * W + x + i; if (own[c] !== q.n || cells[c] !== 'floor') ok = false; } if (ok) return { x, y }; } return null; };
    const way = (x, y, w, h) => { for (let j = 0; j < h; j++) if (used.subarray((y + j) * W + x, (y + j) * W + x + w).some(Boolean)) return true; return false; };   // a passage runs through here: nothing is stood in it
    // the steps of the stairs and the hoists: cell to cell
    A.hops = new Map(); A.back = new Map(); A.stairs = []; { const id = (c) => c.y * W + c.x, hop = (from, to) => { A.hops.set(id(from), id(to)); A.back.set(id(to), (A.back.get(id(to)) || []).concat(id(from))); }; for (const [a, b] of stairs) { const d = places[a].marks, u = places[b].marks; hop(d[0], u[1]); hop(u[0], d[1]); hop(u[2], A.spawn); A.stairs.push({ kind: 'down', floor: places[a].floor, at: d[0], to: u[1] }, { kind: 'up', floor: places[b].floor, at: u[0], to: d[1] }, { kind: 'lift', floor: places[b].floor, at: u[2], to: A.spawn }); } }
    let left = 6; for (const q of shuffle(places)) { if (q.kind === 'room') { if (left > 0 && r() < 0.3) { const p = smalls[0], at = p && A.bare(q, p.w, p.h); if (at) { smalls.shift(); inside(p, at.x, at.y); left--; continue; } } if (T.dress) T.dress(A, q); }
      for (const s of q.slots) { const what = pick(s.takes || ['small', 'foes', 'chest', 'nothing']); if (what === 'small') { const k = smalls.findIndex((p) => p.w <= s.w && p.h <= s.h); if (k >= 0) { const p = smalls[k], x = s.x + ((s.w - p.w) >> 1), y = s.y + ((s.h - p.h) >> 1); if (way(x, y, p.w, p.h)) continue; smalls.splice(k, 1); inside(p, x, y); } } else if (what === 'foes') foes.push(Object.assign(mid(s), { q: q.n })); else if (what === 'chest') chests.push(mid(s)); } }
    if (T.scatter) T.scatter(A);

    // ---- what can be walked to, and what is put there
    const reach = A.reach = new Uint8Array(W * H), Q = [A.spawn.y * W + A.spawn.x]; reach[Q[0]] = 1; for (let n = 0; n < Q.length; n++) for (const k of [1, -1, W, -W]) { const i = Q[n] + k; if (!reach[i] && !solid(cells[i])) { reach[i] = 1; Q.push(i); } if (k === 1 && A.hops.has(Q[n]) && !reach[A.hops.get(Q[n])]) { reach[A.hops.get(Q[n])] = 1; Q.push(A.hops.get(Q[n])); } }
    const spotIn = A.spotIn = (q, rx = 2, ry = 1) => { for (let k = 0; k < 60; k++) { const x = q.x + ri(rx, q.w - 1 - rx), y = q.y + ri(ry, q.h - 1 - ry); let ok = true; for (let j = -ry; j <= ry && ok; j++) for (let i = -rx; i <= rx && ok; i++) if (!reach[(y + j) * W + x + i] || own[(y + j) * W + x + i] !== q.n) ok = false; if (ok) return { x, y }; } return null; };
    // creatures: more often, and a stronger pack, the further in. Dead ends mostly hold a chest
    for (const q of places) { if (q.kind === 'start' || q.kind === 'spot' || q.kind === 'rare' || q.kind === 'stair' || (FL > 1 || q.depth < 2) && far(q.cx, q.cy) < 70) continue; const f = q.depth / deep; if (!foes.some((o) => o.q === q.n) && r() < (0.2 + f * 0.36) * (J.crowd || 1)) { const at = spotIn(q, 4, 1); if (at) foes.push(Object.assign(at, { q: q.n })); } if (q.ways === 1 && r() < 0.65) { const at = spotIn(q, 2, 1); if (at) chests.push(at); } }
    for (const q of shuffle(places)) { if (chests.length >= 6) break; if (q.depth < 2 || q.kind === 'spot' || q.kind === 'rare' || q.kind === 'stair') continue; const at = spotIn(q, 2, 1); if (at) chests.push(at); }   // few dead ends: some lie about elsewhere
    for (const o of foes) o.tier = FL > 1 ? 1 + Math.min(2, places[o.q].floor) : 1 + Math.min(2, Math.floor(places[o.q].depth / deep * 3));
    // the job's own things: anywhere at all but the first two places
    A.targets = []; if (J.marks) for (const q of shuffle(places.filter((o) => o.depth > 1 && o.kind !== 'rare' && o.kind !== 'stair'))) { if (A.targets.length >= J.marks) break; if (job === 'hunt' && (far(q.cx, q.cy) < 110 || A.targets.some((o) => Math.hypot(o.x - q.cx, (o.y - q.cy) * AS) < 90))) continue; const at = spotIn(q, job === 'hunt' ? 4 : 1, 1); if (at) A.targets.push(at); }
    if (spot && !J.marks) A.targets = spot.marks.slice(0, 1);   // the job in one place
    // rescue: the way out is somewhere on the edge that isn't where you came in, some way from the summerhouse
    A.out = null; if (J.out) { const q = shuffle(places.filter((o) => o.kind === 'room' && (FL > 1 ? o.floor === spot.floor && far(o.cx, o.cy) > W * 0.1875 : far(o.cx, o.cy) > W / 3) && Math.hypot(o.cx - spot.cx, (o.cy - spot.cy) * AS) > W * 0.27 && (o.x < 40 || o.y - o.floor * BH < 22 || o.x + o.w > W - 40 || o.y + o.h > (o.floor + 1) * BH - 22))).map((o) => spotIn(o, 3, 1)).find(Boolean); if (!q) return no('no way out'); A.out = q; }
    A.nooks = nooks; A.finds = []; fill(A, { shuffle, inside, chain: (k) => { const l = []; for (; k != null; k = prev[k]) l.unshift(k); return l; } });
    A.bad = check(A); return A;
  }
  // EMPTY GROUND. About half of the places come out with nothing in them (tools/far-empty.js times it). Half of those get one small thing, rolled from
  // `FILL`, and on the way to any part of the job there are never more than two empty places in a row. Mostly not creatures (the owner, 2026-12-28:
  // "not everything is filled w combat"). Nothing here is placed by hand: a theme may give its own `fill` weights, and `share` in place of SHARE (chests and the job's things are so many an area, so a big one has more places left over).
  //   nook: one of the small pieces (pieces.js), which all do something (uses.js, 'nook'); find: something lying about; lone: one creature
  const FILL = FAR.FILL = { nook: 0.5, find: 0.28, lone: 0.22 }, SHARE = 0.5, ROW = 2;
  FAR.holds = (A, q) => q.kind === 'start' || q.kind === 'stair' || q.kind === 'spot' || q.kind === 'rare' || FAR.hasUse(q) || [A.foes, A.chests, A.targets, A.finds, A.nooks, A.out ? [A.out] : []].some((l) => l.some((c) => c.x >= q.x && c.x < q.x + q.w && c.y >= q.y && c.y < q.y + q.h));
  function fill(A, { shuffle, inside, chain }) {
    const { r, T, W, places, reach, own, cells, used } = A, w = T.fill || FILL, kinds = Object.keys(w), small = Object.values(FAR.smalls), full = places.map((q) => FAR.holds(A, q));
    // room for a small piece with a clear ring round it, so it can be walked round and shuts nothing off
    const room = (q, p) => { for (let k = 0; k < 40; k++) { const x = q.x + 2 + Math.floor(r() * Math.max(1, q.w - p.w - 3)), y = q.y + 1 + Math.floor(r() * Math.max(1, q.h - p.h - 1)); let ok = true; for (let j = -1; j <= p.h && ok; j++) for (let i = -1; i <= p.w && ok; i++) { const c = (y + j) * W + x + i, on = i >= 0 && j >= 0 && i < p.w && j < p.h; if (!reach[c] || on && (own[c] !== q.n || used[c] === 2)) ok = false; } if (ok) return { x, y }; } return null; };
    const put = {
      nook(q) { for (const p of shuffle(small)) { const at = room(q, p); if (!at) continue; inside(p, at.x, at.y); for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { const c = (at.y + j) * W + at.x + i; if (A.solid(cells[c])) reach[c] = 0; } return true; } return false; },
      find(q) { const at = A.spotIn(q, 2, 1); if (at) A.finds.push(at); return !!at; },
      lone(q) { const at = A.far(q.cx, q.cy) > 70 && A.spotIn(q, 4, 1); if (at) A.foes.push(Object.assign(at, { q: q.n, tier: 0 })); return !!at; } };
    const some = (n) => { let v = r() * kinds.reduce((s, k) => s + w[k], 0), first = kinds[0]; for (const k of kinds) { if ((v -= w[k]) < 0) { first = k; break; } } for (const k of [first, 'nook', 'find']) if (put[k](places[n])) { full[n] = true; A.filled[k] = (A.filled[k] || 0) + 1; return true; } return false; };
    A.filled = {}; const empty = places.filter((q) => !full[q.n]).length;
    for (const g of A.spot ? [A.spot.n] : A.targets.map((c) => places.findIndex((q) => c.x >= q.x && c.x < q.x + q.w && c.y >= q.y && c.y < q.y + q.h))) { let run = 0; for (const n of chain(g)) if (full[n]) run = 0; else if (++run > ROW && some(n)) run = 0; }
    for (const q of shuffle(places)) { if (places.filter((o) => !full[o.n]).length <= empty * (1 - (T.share || SHARE))) break; if (!full[q.n]) some(q.n); }
  }
  // only what would spoil a trip. (Untidy is fine.)
  function check(A) {
    const bad = [], at = (o) => A.reach[o.y * A.W + o.x], J = JOBS[A.job]; if (A.spot && !A.spot.doors.some(at)) bad.push('the job can\'t be reached');
    if (A.spot && A.spot.marks.some((m) => !at(m))) bad.push('part of the job can\'t be reached'); if (J.marks && A.targets.length < J.marks) bad.push('not enough for the job');
    if (A.stairs.some((s) => !at(s.at))) bad.push('some of the stairs can\'t be reached');   // or a whole floor is missing
    if (A.places.some((q) => { for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) if (A.reach[y * A.W + x] && A.own[y * A.W + x] === q.n) return false; return true; })) bad.push('somewhere is sealed off');
    if (A.dens.some((q) => !q.doors.some(at) || q.marks.some((m) => !at(m)))) bad.push('a rare place can\'t be reached');
    if (A.foes.some((f) => A.far(f.x, f.y) < 40)) bad.push('something waits where you arrive'); return bad;
  }
  // cells to the map and legend a zone wants. A tile name gets a character of its own
  function pack(T, A) {
    const { W, H } = A, legend = {}, ch = {}, map = []; let n = 0; const code = (k) => { if (ch[k]) return ch[k]; const t = A.arts[k] || T.tiles[k]; if (!t) throw new Error('[far] ' + T.key + ': no tile "' + k + '"'); if (A.arts[k] && T.words && T.words.things) { const o = T.words.things[t.name]; if (o) { if (o.desc) t.desc = o.desc; if (o.name) t.name = o.name; } }   /* what this theme calls it (trip.js, FAR.word) */ const c = String.fromCharCode(0xE000 + n++); legend[c] = t; return (ch[k] = c); };
    for (let y = 0; y < H; y++) { let row = ''; for (let x = 0; x < W; x++) row += code(A.cells[y * W + x]); map.push(row); } for (const k of A.extra || []) code(k); return Object.assign(A, { map, legend, codeOf: (k) => ch[k], codes: { floor: code('floor'), wall: code('wall'), lawn: T.tiles.lawn ? code('lawn') : code('floor'), lawn2: T.tiles.lawn2 ? code('lawn2') : code('floor'), box: code(T.tiles.box ? 'box' : 'wall'), gravel: code(T.tiles.gravel ? 'gravel' : 'floor') } });   // codes: the characters content may set a tile to while you play
  }
  // every one-off, spot and some of each feature on one page, for looking at the drawings (tools/picture.js --job sheet)
  FAR.sheet = (key, seed) => {
    const T = FAR.themes[key], [W, H] = T.size || SIZE, r = G.mapkit.rng(seed), cells = new Array(W * H).fill('wall'), arts = {}, ps = Object.values(FAR.ones).concat(T.ones, Object.values(T.spots), Object.values(T.stairs || {}), Object.values(FAR.rares).filter((p) => !p.theme || p.theme === key)); for (let k = 0; k < 4; k++) for (const f of T.features) { const p = f.make(r); p.id = f.id; ps.push(p); } let x = 6, y = 5, tall = 0; const places = [];
    for (const p of ps) { if (x + p.w > W - 6) { x = 6; y += tall + 4; tall = 0; } if (y + p.h > H - 5) break; p.draw(pen(cells, arts, W, x, y, p.w, p.h, false, T.tiles), FAR); places.push({ id: p.id, x, y, w: p.w, h: p.h }); x += p.w + 5; tall = Math.max(tall, p.h); }
    const A = { T, seed, r, W, H, cells, own: new Int16Array(W * H).fill(-1), arts, places, noise: (n, s) => FAR.noise(seed * 7 + n, s), spawn: { x: 5, y: 4 }, entities: [], dens: [], foes: [], chests: [], targets: [], route: [], report: [], why: [], rolls: 1 }; cells[4 * W + 5] = 'floor'; if (T.finish) T.finish(A); return pack(T, A);
  };
  FAR.generate = (key, seed, job, rares) => {   // rares: ids, or one id
    if (job === 'sheet') return FAR.sheet(key, seed);
    const T = FAR.themes[key]; if (!T) throw new Error('[far] no theme "' + key + '"'); if (!JOBS[job]) throw new Error('[far] no job "' + job + '"');
    let A = null, s = seed; const why = []; for (let k = 0; k < 40; k++, s = (s + 7919) >>> 0) { A = build(T, s, job, [].concat(rares || []).map((id) => FAR.rares[id])); if (!A.bad.length) { A.rolls = k + 1; break; } why.push(A.bad[0]); A = null; }
    if (!A) throw new Error('[far] ' + key + ' ' + job + ': forty rolls from seed ' + seed + ' and none that can be played: ' + [...new Set(why)].join('; ')); A.why = why;
    if (T.finish) T.finish(A);   // looks only
    return pack(T, A);
  };
})();
