// The hedge maze's and the tortoise's puzzles as plain rules (docs/wiki/44-twilight-tortoise-maze.md). No world, no G:
// the game (twilight-maze.js, twilight-tortoise.js) and the model (tools/twilight-maze-model.js) both run these.
(function (root) {
  const C = root.TWILIGHT_CORE;

  // ---------------------------------------------------------------- the hedge maze, one per save (docs/wiki/45)
  // Lanes are strokes cut into solid hedge between points, so each part of the maze has a shape of its own:
  //   w  long straight walks, and below them rings of hedge round the bowl
  //   n  narrow lanes that wander at any angle
  //   s  slanting lanes that cross each other, between round lawns with a clipped shape in the middle of each
  //   c  two rings round the archway's chamber, which opens east, away from the way in
  // The places never move; the lanes between them are the save's own. x is cells, y rows; a row is A cells tall.
  const A = 1.8, M = { W: 280, H: 108, LOOPS: 0.65 };
  const CHAMBER = { x: 176, y: 54, r: 13 }, BOWL = { x: 41, y: 83, r: 9 }, BROOD = { x: 244, y: 13, rx: 21, ry: 8 }, GREEN = { x: 190, y: 83, w: 75, h: 19 };
  const START = { x: 4, y: 49 }, KNOT_AT = { x: 4, y: 3 };
  const SIDE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * A);
  function draw(r) {
    const int = (n) => Math.floor(r() * n), nodes = [], cand = [], links = new Map();
    const add = (x, y, ward, o) => { const n = Object.assign({ i: nodes.length, x: Math.round(x), y: Math.round(y), ward, nb: new Set() }, o); nodes.push(n); return n; };
    const key = (a, b) => (a.i < b.i ? a.i + '-' + b.i : b.i + '-' + a.i);
    const link = (a, b, arc) => { links.set(key(a, b), { a, b, arc }); a.nb.add(b); b.nb.add(a); };
    const could = (a, b, arc) => cand.push({ a, b, arc });
    const cut = (a, b) => { links.delete(key(a, b)); a.nb.delete(b); b.nb.delete(a); };
    // --- w: the walks (a grid, long runs) and the rings round the bowl
    const grid = []; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) grid.push(add(4 + i * 9, 3 + j * 5.75, 'w', { gi: i, gj: j }));
    for (const n of grid) { const e = grid.find((m) => m.gi === n.gi + 1 && m.gj === n.gj), d = grid.find((m) => m.gi === n.gi && m.gj === n.gj + 1); if (e) could(n, e); if (d) could(n, d); }
    const ring = (c, rad, k, ward, turn) => { const o = Array.from({ length: k }, (_, q) => { const t = turn + (q / k) * 2 * Math.PI; return add(c.x + Math.cos(t) * rad, c.y + Math.sin(t) * rad / A, ward, { t, rad, c }); }); o.forEach((n, q) => could(n, o[(q + 1) % k], true)); return o; };
    const spokes = (ins, outs) => { for (const n of ins) { const m = outs.slice().sort((p, q) => far(p, n) - far(q, n))[0]; could(n, m); } };
    const w1 = ring(BOWL, 18, 8, 'b', 0), w2 = ring(BOWL, 27.5, 12, 'b', 0), w3 = ring(BOWL, 37, 16, 'b', 0); spokes(w1, w2); spokes(w2, w3);
    // --- c: the rings round the chamber
    const c1 = ring(CHAMBER, 22, 8, 'c', 0), c2 = ring(CHAMBER, 31.5, 16, 'c', 0);
    // --- n and s: scattered points, joined to their near neighbours
    const clear = (x, y, m) => far({ x, y }, CHAMBER) > 40.5 + m && !(Math.hypot((x - BROOD.x) / (BROOD.rx + 5 + m), (y - BROOD.y) / (BROOD.ry + 3.2 + m / A)) < 1) && !(x > GREEN.x - 5 - m && x < GREEN.x + GREEN.w + 4 + m && y > GREEN.y - 3.5 - m / A && y < GREEN.y + GREEN.h + 3);
    const scatter = (ward, gap, y0, y1, tries) => { const o = []; for (let t = 0; t < tries; t++) { const x = 87 + r() * 188, y = y0 + r() * (y1 - y0); if (clear(x, y, 0) && o.every((q) => far(q, { x, y }) >= gap)) o.push(add(x, y, ward)); }
      for (const p of o) for (const q of o) if (p.i < q.i && far(p, q) < gap * 2.3) { const h = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, d = far(p, q) / 2; if (o.some((k) => k !== p && k !== q && far(k, h) < d)) continue; if ([0.25, 0.5, 0.75].every((f) => clear(p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f, -2))) could(p, q); }
      return o; };
    const ns = scatter('n', 9.2, 3, 50, 9000);
    // s: a lattice of slanting lanes; a lawn takes the place of the lattice under it
    const lawns = []; for (let t = 0; t < 900 && lawns.length < 6; t++) { const q = { x: 98 + r() * 164, y: 65 + r() * 34 }; if (clear(q.x, q.y, 10) && lawns.every((o) => far(o, q) > 34)) lawns.push(add(q.x, q.y, 's', { lawn: true })); }
    const ss = lawns.slice(), P = 11; for (let j = 0; j * P * 0.866 / A + 58 <= 104; j++) for (let i = 0; i < 18; i++) { const q = { x: 87 + (i + (j % 2) / 2) * P, y: 58 + j * P * 0.866 / A }; if (q.x < 275 && clear(q.x, q.y, 0) && lawns.every((o) => far(o, q) > 15.5)) ss.push(add(q.x, q.y, 's')); }
    for (const p of ss) for (const q of ss) if (p.i < q.i && far(p, q) < (p.lawn || q.lawn ? 22 : P * 1.15) && [0.3, 0.5, 0.7].every((f) => clear(p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f, -3))) could(p, q);
    // --- each part: one walk through all of it, then loops. The walks keep straight on where they can.
    const part = (all, straight) => {
      const inside = new Set(all), seen = new Set(), stack = [all[int(all.length)]]; seen.add(stack[0]);
      const opt = (n) => cand.filter((e) => (e.a === n || e.b === n) && inside.has(e.a) && inside.has(e.b)).map((e) => [e.a === n ? e.b : e.a, e.arc]);
      while (stack.length) {
        const n = stack[stack.length - 1], o = opt(n).filter(([m]) => !seen.has(m)); if (!o.length) { stack.pop(); continue; }
        const p = stack[stack.length - 2], on = p && o.find(([m]) => Math.sign(m.x - n.x) === Math.sign(n.x - p.x) && Math.sign(m.y - n.y) === Math.sign(n.y - p.y));
        const [m, arc] = on && r() < straight ? on : o[int(o.length)]; link(n, m, arc); seen.add(m); stack.push(m);
      }
      if (seen.size < all.length * 0.85) return false;
      for (const n of all.slice()) if (!seen.has(n)) { all.splice(all.indexOf(n), 1); nodes.splice(nodes.indexOf(n), 1); }   // a point nothing could reach is left out
      // a short stub is joined to whichever neighbour is the longest walk away: it brings you back somewhere, late
      for (const n of all) { if (n.nb.size !== 1 || n.keep || r() >= M.LOOPS) continue; const d = steps(n), o = opt(n).filter(([m]) => !n.nb.has(m) && !m.keep).sort((p, q) => d.get(q[0]) - d.get(p[0])); if (o.length) link(n, o[0][0], o[0][1]); }
      return true;
    };
    const steps = (from) => { const d = new Map([[from, 0]]), q = [from]; for (const n of q) for (const m of n.nb) if (!d.has(m)) { d.set(m, d.get(n) + 1); q.push(m); } return d; };
    grid[0].keep = true;
    if (!part(grid, 0.6) || !part(ns, 0) || !part(ss, 0)) return null;
    // a set of rings: each ring is whole but for a hedge or two across it, and one gap leads from ring to ring, the next
    // gap on the far side of the one before
    const rings = (list, first) => { let at = first; list.forEach((o, k) => {
      o.forEach((n, q) => link(n, o[(q + 1) % o.length], true));
      const next = list[k + 1]; if (next) { const n = o.slice().sort((p, q) => Math.abs(Math.cos((p.t - at - Math.PI) / 2)) - Math.abs(Math.cos((q.t - at - Math.PI) / 2)))[o.length - 1 - int(2)]; void n; }
      }); const gaps = []; for (let k = 0; k + 1 < list.length; k++) { const turn = at + Math.PI + (r() - 0.5) * 1.2, a = Math.cos(turn), b = Math.sin(turn), n = list[k].slice().sort((p, q) => Math.cos(q.t) * a + Math.sin(q.t) * b - Math.cos(p.t) * a - Math.sin(p.t) * b)[0], m = list[k + 1].slice().sort((p, q) => far(p, n) - far(q, n))[0]; link(n, m); gaps.push([n, m]); at = n.t; }
      // one hedge across each ring, right beside its gap, so one way round is long and the other ends
      list.forEach((o, k) => { const g = k ? gaps[k - 1][1] : gaps[0][0], q = o.indexOf(g); cut(g, o[(q + (r() < 0.5 ? 1 : o.length - 1)) % o.length]); });
      return gaps; };
    rings([c1, c2], 0);          // the chamber's doorway is at 0 (east): the gap out of the first ring is west of it
    rings([w1, w2, w3], Math.PI * int(2));
    // --- the ways between the parts
    const near = (as, bs, ok, n = 1) => { const o = []; for (const p of as) for (const q of bs) if (ok(p, q)) o.push([p, q]); o.sort((p, q) => far(...p) - far(...q)); const pick = o.slice(0, n)[int(Math.min(n, o.length))]; if (!pick) return false; link(...pick); return pick; };
    const okay = [near(grid.filter((n) => n.gj === 8), w3, (p, q) => q.x < 30), near(grid.filter((n) => n.gj === 8), w3, (p, q) => q.x > 52),
      near(grid.filter((n) => n.gi === 8), ns, (p) => p.gj < 3), near(grid.filter((n) => n.gi === 8), ns, (p) => p.gj > 5),
      near(w3, ss, (p) => p.x > 60), near(ns, ss, (p, q) => p.x > 230 && q.x > 230), near(ns, ss, (p, q) => p.x < 130 && q.x < 130),
      near(c2, r() < 0.5 ? ns.filter((n) => n.x > 176) : ss.filter((n) => n.x > 176), () => true, 3)];
    if (okay.some((o) => !o)) return null;
    // --- the doorways of the hearts
    const door = {}; const west = ss.filter((n) => !n.lawn && n.x < GREEN.x).sort((p, q) => far(p, { x: GREEN.x - 6, y: GREEN.y + 9 }) - far(q, { x: GREEN.x - 6, y: GREEN.y + 9 }))[0]; if (!west) return null;
    door.s = { out: west, in: { x: GREEN.x + 2, y: GREEN.y + 9 } };
    const bn = ns.slice().sort((p, q) => far(p, BROOD) - far(q, BROOD)).slice(0, 5)[int(5)]; door.n = { out: bn, in: { x: BROOD.x, y: BROOD.y } };
    { const n = w1.filter((q) => q.nb.size).sort((p, q) => q.nb.size - p.nb.size || p.i - q.i); const g = n[0], opp = w1.slice().sort((p, q) => far(q, g) - far(p, g))[0]; door.w = { out: opp, in: { x: BOWL.x, y: BOWL.y } }; }
    door.c = { out: c1[0], in: { x: CHAMBER.x, y: CHAMBER.y } };
    const start = grid.find((n) => n.gi === 0 && n.gj === 8), dist = steps(start); if (dist.size !== nodes.length) return null;
    return { nodes, links, steps, dist, start, corner: grid[0], door, lawns: lawns.filter((n) => nodes.includes(n)), r };
  }
  function cutMap(m) {
    const g = Array.from({ length: M.H }, () => new Array(M.W).fill('h'));
    let arcing = false; const dab = (x, y, rx, ry, c = ',') => { for (let b = -Math.ceil(ry); b <= ry; b++) for (let a = -Math.ceil(rx); a <= rx; a++) { const X = Math.round(x) + a, Y = Math.round(y) + b; if (X > 1 && Y > 0 && X < M.W - 2 && Y < M.H - 1 && (rx <= 2 ? !(arcing && Math.abs(a) === rx && Math.abs(b) === ry) :  (a / (rx + 0.4)) ** 2 + (b / (ry + 0.3)) ** 2 <= 1)) g[Y][X] = c; } };
    const stroke = (a, b, arc, rx, ry) => { arcing = !!arc; const n = Math.ceil(far(a, b) * 2.5) + 1; for (let k = 0; k <= n; k++) { const f = k / n; let x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f; if (arc && a.c) { let d = b.t - a.t; d = Math.atan2(Math.sin(d), Math.cos(d)); const t = a.t + d * f; x = a.c.x + Math.cos(t) * a.rad; y = a.c.y + Math.sin(t) * a.rad / A; } dab(x, y, rx, ry); } };
    for (const { a, b, arc } of m.links.values()) { stroke(a, b, arc, 2, 1); }
    for (const n of m.lawns) dab(n.x, n.y, 11, 5);
    dab(CHAMBER.x, CHAMBER.y, CHAMBER.r, CHAMBER.r / A); dab(BOWL.x, BOWL.y, BOWL.r, BOWL.r / A); dab(BROOD.x, BROOD.y, BROOD.rx, BROOD.ry);
    for (let y = GREEN.y; y < GREEN.y + GREEN.h; y++) for (let x = GREEN.x; x < GREEN.x + GREEN.w; x++) g[y][x] = ',';
    for (const d of Object.values(m.door)) stroke(d.out, d.in, false, 2, 1);
    // a clipped shape on each lawn: a cone, a ball, a cube (hedge)
    m.lawns.forEach((n, k) => { const S = [['  h  ', ' hhh ', 'hhhhh'], [' hhh ', 'hhhhh', ' hhh '], ['hhhhh', 'hhhhh', 'hhhhh']][k % 3]; S.forEach((row, j) => Array.from(row).forEach((c, i) => { if (c === 'h') g[n.y + j - 1][n.x + i - 2] = 'h'; })); });
    return g.map((row) => row.join(''));
  }
  // three alcoves cut up into solid hedge off a lane, 5 x 2 cells, each behind a 3-cell doorway that young growth fills
  function hide(map, m) {
    const g = map.map((r) => Array.from(r)), out = [], solid = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!g[y] || g[y][x] !== 'h') return false; return true; };
    for (let t = 0; t < 40000 && out.length < 3; t++) {
      const x = 6 + Math.floor(m.r() * (M.W - 12)), y = 5 + Math.floor(m.r() * (M.H - 8));   // (x, y): the middle of the doorway
      if (![-1, 0, 1].every((a) => g[y + 1][x + a] === ',') || !solid(x - 4, y - 3, x + 4, y)) continue;
      if (y + 1 >= GREEN.y && x + 1 >= GREEN.x && x - 1 < GREEN.x + GREEN.w) continue;   // not on to the green's flower beds
      if (Math.hypot((x - BROOD.x) / BROOD.rx, (y - BROOD.y) / BROOD.ry) < 1.4) continue;   // nor into the brood room
      if (far({ x, y }, START) < 50 || out.some((o) => far(o.at, { x, y }) < 60)) continue;
      for (let a = -2; a <= 2; a++) g[y - 1][x + a] = g[y - 2][x + a] = ',';
      const door = [-1, 0, 1].map((a) => ({ x: x + a, y })); door.forEach((c) => { g[c.y][c.x] = ','; });
      out.push({ at: { x, y: y - 2 }, door });
    }
    map.forEach((_, y) => { map[y] = g[y].join(''); }); return out;
  }
  // what stands where: points picked well apart, away from the way in and from the hearts' doorways
  function place(m) {
    const doors = Object.values(m.door).map((d) => d.out), used = new Set([m.start, m.corner, ...doors]);
    let short = false;
    const pick = (wards, n, gap, ok = () => true) => { const o = [], list = m.nodes.filter((q) => wards.includes(q.ward) && !q.lawn && !used.has(q) && far(q, m.start) > 30 && ok(q)); if (list.length < n) { short = true; return o; } for (let t = 0; t < 4000 && o.length < n; t++) { const q = list[Math.floor(m.r() * list.length)]; if (used.has(q) || o.some((k) => far(k, q) < gap)) continue; o.push(q); used.add(q); } if (o.length < n) short = true; return o; };
    const xy = (l) => l.map((q) => ({ x: q.x, y: q.y, ward: q.ward }));
    const ends = (q) => q.nb.size === 1;
    const boxes = [...pick(['w'], 1, 0, ends), ...pick(['n'], 2, 50, ends), ...pick(['s'], 2, 50, ends)];
    const nests = [...pick(['n'], 4, 38), ...pick(['s'], 1, 0)];
    const lamps = [...pick(['w'], 2, 45), ...pick(['b'], 1, 0, (q) => q.nb.size > 1), ...pick(['n'], 3, 50, (q) => q.nb.size > 1), ...pick(['s'], 2, 60, (q) => q.nb.size > 1)];
    const hounds = pick(['s'], 3, 45), spiders = [...pick(['w'], 5, 24), ...pick(['b'], 2, 40), ...pick(['n'], 6, 26), ...pick(['s'], 4, 30), ...pick(['c'], 1, 0)];
    const beetles = [...pick(['b'], 6, 14), ...pick(['w'], 3, 24), ...pick(['n'], 5, 24), ...pick(['s'], 4, 24)];
    const marks = [...pick(['w'], 4, 40), ...pick(['b'], 1, 0), ...pick(['n'], 2, 50), ...pick(['s'], 2, 50), ...pick(['c'], 1, 0)];   // things to know a place by
    if (short) return null;   // this draw has no room for everything: draw again
    return { boxes: xy(boxes), nests: xy(nests), lamps: xy(lamps), hounds: xy(hounds), spiders: xy(spiders), beetles: xy(beetles), marks: xy(marks) };
  }
  function maze(seed) {
    for (let tries = 0; tries < 200; tries++) { const m = draw(C.rng(((seed ^ 0x5bd1e995) + tries * 0x9e3779b1) >>> 0)); if (!m) continue;
      const map = cutMap(m), alcoves = hide(map, m); if (alcoves.length < 3) continue; const put = place(m); if (!put) continue;
      return Object.assign(m, { map, alcoves, put, tries });
    }
    throw new Error('[maze] no maze for seed ' + seed);
  }

  // ---------------------------------------------------------------- the green (docs/wiki/45): a board of slabs with beasts on it
  // 13 x 7 slabs. You step to any of the eight slabs round you; then every beast moves one slab: a 'row' beast along its row
  // and a 'col' beast along its column (turning round at a bush or the edge), a 'hunt' beast one slab nearer to you. On your
  // slab after its move, or changing places with you: touched. In from the west side, out at the east.
  const GN = { W: 13, H: 7, SX: 5, SY: 2, BUSH: 15, ROW: 3, COL: 5, HUNT: 2 };
  const bushAt = (b, x, y) => x < 0 || y < 0 || x >= GN.W || y >= GN.H || b.bush.has(y * GN.W + x);
  // st: beasts as [x, y, d]; to: {x, y}. Returns the beasts after their move, or null if you were touched
  function greenMove(b, st, from, to) {
    if (st.some((q) => q[0] === to.x && q[1] === to.y)) return null;
    const out = st.map((q) => q.slice());
    for (let i = 0; i < out.length; i++) {
      const q = out[i], k = b.kinds[i], free = (x, y) => !bushAt(b, x, y) && !out.some((o, j) => j !== i && o[0] === x && o[1] === y); let nx = q[0], ny = q[1];
      if (k === 'hunt') { const dx = to.x - q[0], dy = to.y - q[1], a = [q[0] + Math.sign(dx), q[1]], c = [q[0], q[1] + Math.sign(dy)], o = (Math.abs(dx) >= Math.abs(dy) ? [a, c] : [c, a]).filter(([x, y]) => (x !== q[0] || y !== q[1]) && free(x, y)); if (o.length) [nx, ny] = o[0]; }
      else for (let t = 0; t < 2; t++) { const x = q[0] + (k === 'row' ? q[2] : 0), y = q[1] + (k === 'col' ? q[2] : 0); if (free(x, y)) { nx = x; ny = y; break; } q[2] = -q[2]; }
      if (nx === to.x && ny === to.y) return null;
      if (nx === from.x && ny === from.y && q[0] === to.x && q[1] === to.y) return null;
      q[0] = nx; q[1] = ny;
    }
    return out;
  }
  // the fewest steps across, or 0 if there's no way within the search. Square steps only: a diagonal one is allowed, but it has
  // to go exactly over a slab's corner, so no board may need it
  function greenSolve(b) {
    const key = (p, st) => p.x + ',' + p.y + '|' + st.map((q) => q.join('.')).join(';'), q = []; const seen = new Set();
    for (let y = 0; y < GN.H; y++) if (!bushAt(b, 0, y)) { const st = greenMove(b, b.beasts, { x: -1, y }, { x: 0, y }); if (st) q.push([{ x: 0, y }, st, 1]); }
    for (const [p, st, n] of q) {
      if (p.x === GN.W - 1) return n; if (q.length > 40000) return 0;
      for (const [a, c] of SIDE) { const to = { x: p.x + a, y: p.y + c }; if (bushAt(b, to.x, to.y)) continue; const s2 = greenMove(b, st, p, to); if (!s2) continue; const k = key(to, s2); if (!seen.has(k)) { seen.add(k); q.push([to, s2, n + 1]); } }
    }
    return 0;
  }
  // somebody who heads straight across and only goes round bushes
  function greenRush(b) { for (let y0 = 0; y0 < GN.H; y0++) { if (bushAt(b, 0, y0)) continue; let p = { x: -1, y: y0 }, st = b.beasts; for (let n = 0; n < 60; n++) { const o = [[1, 0], [1, -1], [1, 1], [0, 1], [0, -1]].map(([a, c]) => ({ x: p.x + a, y: p.y + c })).filter((t) => !bushAt(b, t.x, t.y)); if (!o.length) break; const t = p.x < 0 ? { x: 0, y: y0 } : o[0]; st = greenMove(b, st, p, t); if (!st) break; p = t; if (p.x === GN.W - 1) return true; } } return false; }
  function green(seed) {
    for (let t = 0; t < 400; t++) {
      const r = C.rng(((seed ^ 0x3c6ef372) + t * 0x9e3779b1) >>> 0), int = (n) => Math.floor(r() * n), b = { bush: new Set(), beasts: [], kinds: [] };
      while (b.bush.size < GN.BUSH) b.bush.add(int(GN.H) * GN.W + 1 + int(GN.W - 2));
      const add = (k, n, x0) => { for (let i = 0, g = 0; i < n && g < 200; g++) { const x = x0 + int(GN.W - x0 - 1), y = int(GN.H); if (bushAt(b, x, y) || b.beasts.some((q) => q[0] === x && q[1] === y)) continue; b.beasts.push([x, y, r() < 0.5 ? 1 : -1]); b.kinds.push(k); i++; } };
      add('row', GN.ROW, 3); add('col', GN.COL, 2); add('hunt', GN.HUNT, 8); if (greenRush(b)) continue;
      const n = greenSolve(b); if (n >= 15) return Object.assign(b, { steps: n, tries: t });
    }
    throw new Error('[green] no board for seed ' + seed);
  }

  // ---------------------------------------------------------------- the slab floor (bramble path)
  // 'o' a slab, ' ' none, 'K' the knot of brambles with the plate in it. One walk, four ways, over every slab once.
  const SLABS = [' ooo  o', 'ooooooo', 'oooK oo', 'ooooooo', '  ooooo'];
  const slabList = (rows) => rows.flatMap((row, y) => Array.from(row).map((c, x) => (c === 'o' ? { x, y } : null)).filter(Boolean));
  // every one-stroke walk, as lists of slab indexes, up to `max`
  function strokes(rows, max) {
    const L = slabList(rows), at = new Map(L.map((s, i) => [s.x + ',' + s.y, i])), nb = L.map((s) => SIDE.map(([a, b]) => at.get((s.x + a) + ',' + (s.y + b))).filter((i) => i != null)), out = [];
    const go = (path, used) => { if (out.length >= max) return; if (path.length === L.length) { out.push(path.slice()); return; } for (const n of nb[path[path.length - 1]]) if (!used.has(n)) { used.add(n); path.push(n); go(path, used); path.pop(); used.delete(n); } };
    L.forEach((_, i) => go([i], new Set([i])));
    return out;
  }

  // ---------------------------------------------------------------- the round's five lanterns (the clerk's house)
  // hooks 0..4, left to right (the round's order). Each rule reads an order (lantern ids by hook).
  const LANTERNS = ['copper', 'green', 'cracked', 'tall', 'tin'];
  const pos = (o, k) => o.indexOf(k);
  const HOOK_RULES = [
    { say: 'The copper one goes to Mrs Alder. She complains if I call on her first, and she complains if I call on her last.', ok: (o) => pos(o, 'copper') > 0 && pos(o, 'copper') < 4 },
    { say: 'Go straight on from the cracked one to the tall one, before the cracked one goes out.', ok: (o) => pos(o, 'tall') === pos(o, 'cracked') + 1 },
    { say: 'The green one is for the ferry. Two more calls after the ferry, then home.', ok: (o) => pos(o, 'green') === 2 },
    { say: 'Do the tin one before the copper one, because the tin one\'s dog is still asleep if I\'m early.', ok: (o) => pos(o, 'tin') < pos(o, 'copper') },
  ];
  function orders() { const out = []; const go = (p, rest) => { if (!rest.length) return out.push(p); rest.forEach((k, i) => go(p.concat([k]), rest.filter((_, j) => j !== i))); }; go([], LANTERNS); return out; }
  const hooksRight = (o) => o.length === 5 && o.every(Boolean) && HOOK_RULES.every((r) => r.ok(o));

  // ---------------------------------------------------------------- the knot garden (a chase; one screen)
  // 27 x 13 tiles, each 4 x 2 cells; rows 3 and 9 run out at one side and in at the other. '.' a lane with a light, 'o' a corner lamp, ' ' the spiders' box, '-' its door.
  const HALF = ['#############', '#o....#......', '#.###.#.####.', '.............', '#.##.##.#####', '#....#..#    ', '#.##.#.##    ', '#....#..#    ', '#.##.##.#####', '.............', '#.###.#.####.', '#o....#......', '#############'];
  const MIDC = ['#', '.', '#', '.', '-', ' ', ' ', ' ', '#', '.', '#', '.', '#'];
  const KNOT = HALF.map((h, y) => h + MIDC[y] + Array.from(h).reverse().join(''));
  const KNOT_IN = { x: 13, y: 11 };   // where you come in: bottom middle

  root.TWILIGHT_MAZE = { M, A, START, KNOT_AT, CHAMBER, BOWL, BROOD, GREEN, SIDE, GN, green, greenMove, bushAt, maze, SLABS, slabList, strokes, LANTERNS, HOOK_RULES, orders, hooksRight, KNOT, KNOT_IN };
})(typeof window !== 'undefined' ? window : globalThis);
