// The beetle race (the Gallery Stakes) as plain rules. No world, no G: the game (longlog-race.js) and the bots
// (tools/race-model.js) both run this. Spec: docs/wiki/47-long-log.md 4b.
//   build(k)          a course: { rows, W, H, start, finish, D, ... }
//   start(course, o)  a race: four beetles, each with its driver; driver 0 is you
//   step(st, dt, you) dt in seconds at walking pace 1; you = { x, y } where you stand. Returns the events of this step.
// Everything is a share of your own walking pace (V columns a second), so quick boots change nothing but the clock.
// Distances are in columns; a row is A of them, and costs a walker UP columns' time.
(function (root) {
  const A = 1.86, UP = 1.6, V = 25.4, W = 112, H = 39;
  const len = (dx, dy) => Math.hypot(dx, dy * A), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const B = {   // beetles. trot, bolt: shares of your pace
    trot: 0.22, bolt: 0.78, from: 6.5, keep: 9, calmIn: 0.4, tires: 4.8, rests: 18, curl: 4, wake: 0.5, side: 9, edge: 0.3, shy: 5,
    lone: 15, back: 12, wait: 1.1, bonk: 2.3, bonkTires: 0.2, sap: 2, thread: 2, eat: 1.5, smell: 9, drip: 3.4, dripAt: 5, startle: 0.8, meet: 1 };
  // the three Tolliver tips out: they behave as they look
  const KINDS = { long: { trot: 1.1, bolt: 1.12, tires: 0.68 }, big: { trot: 0.98, bolt: 0.95, tires: 1.65, eats: true }, striped: { trot: 1.08, from: 1.5, tires: 1 } };

  // ---------------------------------------------------------------- the course
  // Three runs one above the other, joined at the ends: run 0 goes right, run 1 left, run 2 right. u is how far along a
  // run (columns from its left end), v the row in it (0..10, top to bottom). '#' wood, '.' floor, 's' sap, 'm' moss.
  const RUN = [1, 13, 25], ROWS = 11, X0 = 1, X1 = W - 2, PEN = 17, TURN = 13, END = 101;
  const COURSES = [
    { name: 'the Seedling Plate', cup: 1, knots: [[0, 46, 0, 2, 7], [0, 72, 8, 10, 8], [1, 70, 0, 2, 8], [1, 40, 8, 10, 8], [2, 38, 0, 3, 8], [2, 70, 7, 10, 8]], sap: [[1, 56, 5, 2, 0]], moss: [[2, 54, 7]], holes: [], drips: [] },
    { name: 'the Heartwood Cup', cup: 2, knots: [[0, 40, 0, 3, 7], [0, 62, 7, 10, 8], [0, 80, 0, 2, 6], [1, 78, 3, 7, 9], [1, 52, 0, 3, 7], [1, 30, 7, 10, 8], [2, 34, 3, 7, 9], [2, 62, 0, 3, 8], [2, 82, 7, 10, 7]], sap: [[0, 90, 5, 3, 2], [1, 62, 8, 3, 2], [2, 48, 8, 3, 2]], moss: [[1, 40, 2], [0, 52, 8]], holes: [[0, 90]], drips: [[2, 72, 7]] },
    { name: 'the Knot', cup: 3, knots: [[0, 44, 5, 10, 8], [0, 74, 0, 5, 8], [1, 78, 0, 3, 9], [1, 44, 5, 10, 8], [2, 34, 0, 5, 8], [2, 58, 3, 7, 14], [2, 88, 0, 3, 7]], sap: [[0, 60, 2, 3, 2], [1, 62, 8, 3, 2], [2, 48, 2, 3, 2], [2, 80, 8, 2, 2]], moss: [[0, 82, 2], [1, 36, 8]], holes: [[1, 20]], drips: [[0, 44, 7], [1, 74, 8]] },
    { name: 'the Long Dark', cup: 4, knots: [[0, 42, 0, 5, 8], [0, 72, 5, 10, 8], [1, 84, 3, 7, 10], [1, 56, 0, 5, 8], [1, 28, 5, 10, 8], [2, 34, 5, 10, 8], [2, 62, 0, 5, 8], [2, 86, 7, 10, 7]], sap: [[0, 56, 2, 3, 2], [0, 90, 8, 3, 2], [1, 68, 2, 3, 2], [2, 48, 8, 3, 2], [2, 76, 2, 2, 2]], moss: [[0, 60, 2], [1, 35, 5], [2, 88, 8]], holes: [[0, 91], [1, 19]], drips: [[0, 74, 7], [1, 64, 8], [2, 54, 8]] },
    { name: 'the Gallery Stakes', cup: 5, knots: [[0, 42, 5, 10, 8], [0, 70, 0, 5, 8], [1, 82, 3, 7, 10], [1, 54, 5, 10, 8], [1, 28, 0, 5, 8], [2, 36, 0, 5, 8], [2, 66, 5, 10, 9]], sap: [[0, 56, 8, 3, 2], [0, 90, 2, 3, 2], [1, 68, 8, 3, 2], [1, 42, 2, 2, 2], [2, 51, 2, 3, 2], [2, 84, 2, 3, 2]], moss: [[0, 53, 7], [1, 50, 8], [2, 48, 2]], holes: [[0, 90], [1, 18]], drips: [[0, 30, 2], [1, 97, 8], [2, 24, 8], [2, 97, 7]] },
  ];
  // which drivers, by cup: ids into DRIVERS; then how well they do it, 0..1, and how quick their beetles are beside yours.
  // Found by search with the bots (tools/race-model.js): the last cup has the hardest drivers and course, so its pace is lower.
  const FIELD = [['tansy', 'thole', 'junior', 0.5, 0.88], ['tansy', 'junior', 'thole', 0.7, 0.83], ['tolliver', 'junior', 'tansy', 0.6, 0.83], ['tolliver', 'tansy', 'junior', 0.7, 0.82], ['tolliver', 'tansy', 'thole', 0.6, 0.8]];
  const DRIVERS = {
    tansy: { name: 'Tansy', push: 0.45, holes: false, late: 0, kind: 'long' },     // hardly ever bolts hers, and never through a hole
    junior: { name: 'Junior', push: 0.8, holes: false, late: 0, kind: 'big', shouts: 9 },   // shouts at corners: everybody's beetles near him jump
    thole: { name: 'Thole', push: 0.95, holes: true, late: 1.6, kind: 'striped' },     // starts late: he didn't hear
    tolliver: { name: 'Tolliver', push: 1, holes: true, late: 0, kind: 'striped', drops: 11 },   // drops things for other people's beetles to eat
  };

  const runOf = (y) => Math.floor((Math.round(y) - RUN[0]) / (ROWS + 1));   // which of the three runs a row is in

  function build(k) {
    const C = COURSES[k], g = Array.from({ length: H }, () => new Array(W).fill('#')), set = (x, y, c) => { if (g[y] && g[y][x] != null) g[y][x] = c; };
    for (const y0 of RUN) for (let y = y0; y < y0 + ROWS; y++) for (let x = X0; x <= X1; x++) set(x, y, '.');
    for (let x = X1 - TURN + 1; x <= X1; x++) set(x, RUN[0] + ROWS, '.'); for (let x = X0; x < X0 + TURN; x++) set(x, RUN[1] + ROWS, '.');
    // the corners are round, not square
    const corner = (x, y, sx, sy) => [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [1, 1], [2, 1], [0, 2]].forEach(([a, b]) => set(x + a * sx, y + b * sy, '#'));
    corner(X1, RUN[0], -1, 1); corner(X1, RUN[1] + ROWS - 1, -1, -1); corner(X0, RUN[1], 1, 1); corner(X0, RUN[2] + ROWS - 1, 1, -1);
    const oval = (r, u, v, rx, ry, c) => { for (let y = v - ry; y <= v + ry; y++) for (let x = u - rx; x <= u + rx; x++) if (y >= 0 && y < ROWS && (Math.abs(x - u) < rx || Math.abs(y - v) < ry || !ry) && g[RUN[r] + y][x] === '.') set(x, RUN[r] + y, c); };
    for (const [r, u, v0, v1, w] of C.knots) for (let v = v0; v <= v1; v++) { const mid = v0 > 0 && v1 < ROWS - 1, out = mid ? Math.abs(v - (v0 + v1) / 2) : v0 === 0 ? v : ROWS - 1 - v, cut = mid ? Math.round(out) : out > 0 && out >= v1 - v0 ? 1 : 0; for (let x = u + cut; x < u + w - cut; x++) set(x, RUN[r] + v, '#'); }
    const holes = C.holes.map(([r, u]) => { const cells = []; for (let x = u - 2; x <= u + 2; x++) { set(x, RUN[r] + ROWS, '.'); cells.push(x + ',' + (RUN[r] + ROWS)); } return { r, x: u, y: RUN[r] + ROWS, cells }; });
    for (const s of C.sap) oval(s[0], s[1], s[2], s[3], s[4], 's'); for (const m of C.moss) oval(m[0], m[1], m[2], 2, 1, 'm');
    const rows = g.map((r) => r.join('')), solid = (x, y) => { const q = rows[Math.round(y)]; return !q || !q[Math.round(x)] || q[Math.round(x)] === '#'; }, tile = (x, y) => (rows[Math.round(y)] || '')[Math.round(x)] || '#';
    const inHole = new Set(holes.flatMap((h) => h.cells)), finish = { x: END, y0: RUN[2], y1: RUN[2] + ROWS - 1 };
    // how far each cell is from the ribbon, going round and not through a hole; keeping off the walls and out of the sap
    const cost = (x, y) => { let c = tile(x, y) === 's' ? 9 : 1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (solid(x + a, y + b)) c += 1.1; else if (tile(x + a, y + b) === 's') c += 2.5; return c; };
    const field = (from, ok) => {
      const d = new Float64Array(W * H).fill(Infinity), q = [[]]; const push = (x, y, v) => { const k2 = y * W + x; if (v < d[k2] - 1e-9) { d[k2] = v; const b = Math.floor(v); (q[b] = q[b] || []).push([x, y, v]); } };
      for (const [x, y, v] of from) push(x, y, v || 0);
      for (let b = 0; b < q.length; b++) for (const [x, y, v] of q[b] || []) { if (v > d[y * W + x]) continue; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if ((!i && !j) || solid(x + i, y + j) || !ok(x + i, y + j) || (i && j && (solid(x + i, y) || solid(x, y + j)))) continue; push(x + i, y + j, v + len(i, j) * cost(x + i, y + j)); } }
      return d;
    };
    const end = []; for (let y = finish.y0; y <= finish.y1; y++) if (!solid(END, y)) end.push([END, y, 0]);
    const D = field(end, (x, y) => !inHole.has(x + ',' + y));
    // plain distance to go, for places: also what a hole saves
    const L = new Float64Array(W * H).fill(Infinity); { const q = end.map(([x, y]) => [x, y]); for (const [x, y] of q) L[y * W + x] = 0; const b = [q.map(([x, y]) => [x, y, 0])]; for (let n = 0; n < b.length; n++) for (const [x, y, v] of b[n] || []) { if (v > L[y * W + x]) continue; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if ((!i && !j) || solid(x + i, y + j) || inHole.has((x + i) + ',' + (y + j)) || (i && j && (solid(x + i, y) || solid(x, y + j)))) continue; const w = v + len(i, j), k2 = (y + j) * W + x + i; if (w < L[k2] - 1e-9) { L[k2] = w; (b[Math.floor(w)] = b[Math.floor(w)] || []).push([x + i, y + j, w]); } } } }
    for (const c of inHole) { const [x, y] = c.split(',').map(Number); D[y * W + x] = D[(y + 1) * W + x] + 1; L[y * W + x] = L[(y + 1) * W + x] + A; }   // once in a hole it goes on through
    const drips = C.drips.map(([r, u, v], i) => ({ x: u, y: RUN[r] + v, t: 0.6 + i * 1.1 }));
    const starts = [1, 4, 7, 10].map((v) => ({ x: PEN + 3, y: RUN[0] + v }));
    return { k, name: C.name, rows, W, H, solid, tile, D, L, holes, inHole, finish, drips, starts, length: L[starts[1].y * W + starts[1].x], RUN, ROWS, PEN, END };
  }

  // the way a calm beetle wants to go from here: some steps down the field, and the direction of that
  function flow(c, b, n) {
    let x = clamp(Math.round(b.x), 1, W - 2), y = clamp(Math.round(b.y), 1, H - 2); const x0 = x, y0 = y;
    for (let s = 0; s < (n || 5); s++) { let bd = c.D[y * W + x], to = null; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; const v = c.D[(y + j) * W + x + i]; if (v < bd && !(i && j && (c.solid(x + i, y) || c.solid(x, y + j)))) { bd = v; to = [x + i, y + j]; } } if (!to) break; [x, y] = to; }
    const dx = x - x0, dy = y - y0, l = len(dx, dy) || 1; return { x: dx / l, y: dy * A / l, tx: x, ty: y };   // a unit vector on screen
  }
  // how far it could run straight on from here before wood or sap; what: which of the two it is
  function clear(c, x, y, hx, hy, most) { const n = most || 60; for (let s = 1; s <= n; s++) { const X = x + hx * s, Y = y + hy * s / A; if (c.solid(X, Y)) return { n: s, what: 'wood' }; if (c.tile(X, Y) === 's') return { n: s, what: 'sap' }; } return { n, what: null }; }
  // a bolt goes along the tunnel or across it, never on a slant
  const straight = (f) => (Math.abs(f.x) >= Math.abs(f.y) * 0.8 ? { x: Math.sign(f.x) || 1, y: 0 } : { x: 0, y: Math.sign(f.y) || 1 });

  function start(c, o) {
    const q = Object.assign({ kind: 'long', field: FIELD[c.k], seed: 1 }, o || {}); let s = q.seed >>> 0 || 1; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const how = q.how == null ? q.field[3] : q.how, ids = ['you'].concat(q.field.slice(0, 3)), lanes = [0, 1, 2, 3].map((v) => [rnd(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
    const st = { c, t: 0, rnd, how, pace: q.pace || q.field[4] || 1, beetles: [], people: [], threads: [], food: [], order: [], drips: c.drips.map((d) => Object.assign({}, d, { t: rnd() * B.drip })), over: false };
    ids.forEach((id, i) => {
      const at = c.starts[lanes[i]], d = DRIVERS[id] || null, kind = i ? d.kind : q.kind;
      st.beetles.push({ i, id, x: at.x, y: at.y, h: { x: 1, y: 0 }, kind, mode: 'trot', tired: 0, calmT: 0, hold: 0, aloneT: 0, dripT: 0, meetT: 0, done: 0, v: 0, ateT: 0, trail: [] });
      st.people.push({ i, id, x: at.x - 11, y: at.y, d, wait: d ? d.late * (1.2 - how * 0.5) : 0, plan: null, planT: 0, dropT: d && d.drops ? d.drops * 0.7 : 0, shoutT: 3 });
    });
    return st;
  }
  const spec = (b) => KINDS[b.kind] || {}, legs = (st, b) => (b.i ? st.pace : 1);   // the field's beetles are a little slower or not, by cup

  function hold(st, b, mode, t, ev) { b.mode = mode; b.hold = t; b.calmT = 0; b.startleT = 0; ev.push({ what: mode, i: b.i, x: b.x, y: b.y }); }
  function startle(st, b) { if (!b.done && b.mode === 'trot') { b.startleT = B.startle; } }

  // where it was d columns ago: behind it, whichever way the tunnel bends
  function behindOf(b, d) { let x = b.x, y = b.y, n = 0; for (let i = b.trail.length - 1; i >= 0; i--) { const q = b.trail[i]; n += len(q.x - x, q.y - y); x = q.x; y = q.y; if (n >= d) return { x, y }; } return { x: x - Math.max(0, d - n), y }; }

  function beetle(st, b, dt, ev) {
    const c = st.c, k = spec(b), own = st.people[b.i];
    b.dripT = Math.max(0, b.dripT - dt); b.meetT = Math.max(0, b.meetT - dt); b.ateT = Math.max(0, b.ateT - dt); b.startleT = Math.max(0, (b.startleT || 0) - dt);
    if (b.done) { b.v = B.trot * 0.7; const n = b.x + V * b.v * dt; if (n < c.W - 4 - b.done) b.x = n; else b.v = 0; b.h = { x: 1, y: 0 }; return; }
    if (b.hold > 0) {
      b.v = 0; if ((b.hold -= dt) > 0) return;
      if (b.mode === 'curl') b.tired = B.wake; if (b.mode === 'sap') b.freeT = 0.8; ev.push({ what: 'up', i: b.i, was: b.mode }); b.mode = 'trot';
    }
    b.freeT = Math.max(0, (b.freeT || 0) - dt);
    // who is near it
    let push = null, front = null, sx = 0, sy = 0; const f = flow(c, b), along = straight(f);
    for (const p of st.people) {
      const dx = p.x - b.x, dy = (p.y - b.y) * A, d = Math.hypot(dx, dy); if (d > 12) continue;
      const dot = (dx * b.h.x + dy * b.h.y) / (d || 1), near = B.from * (k.from || 1) * (p === own ? 1 : 0.55),   /* it minds its own driver most */ reach = b.mode === 'bolt' && p === own ? Math.max(B.keep, near) : near;
      if (d < 0.8 || (dot < -0.75 && d < reach) || (k.from && d < near * 0.55 && dot < 0.5)) push = !push || d < push.d ? { d, p } : push;
      else if (dot > 0.85 && d < (p === own ? 4 : 3.6) && !(p === own ? b.shyT > st.t : (b.knows || (b.knows = {}))[p.i])) front = { p, d };
      else if (d < B.side) { const w = (1 - d / B.side) + 0.35; sx -= dx / d * w; sy -= dy / d * w; }
    }
    // with its nose to the wood it won't bolt however close you are: it goes round first
    const scared = (push || b.startleT > 0) && (b.mode === 'bolt' || clear(c, b.x, b.y, along.x, along.y, 8).what !== 'wood');
    if (front) { if (front.p === own) b.shyT = st.t + 1.6; else b.knows[front.p.i] = true;   /* a stranger in its way turns it back once; after that it knows them and goes round */ b.h = { x: -b.h.x, y: -b.h.y }; b.backT = front.p === own ? 0.7 : 0.4; b.mode = 'trot'; b.calmT = 0; ev.push({ what: 'shy', i: b.i, by: front.p.i }); }
    if (b.backT > 0) { b.backT -= dt; go(st, b, b.h.x, b.h.y, B.trot, dt, ev); return; }
    // bolting
    if (scared || b.calmT > 0) {
      if (b.mode !== 'bolt') { b.mode = 'bolt'; b.h = along; ev.push({ what: 'bolt', i: b.i, why: b.startleT > 0 ? 'startle' : push && push.p !== own ? 'other' : 'own', n: clear(c, b.x, b.y, along.x, along.y, 60).n, f: along.x }); }
      b.calmT = scared ? B.calmIn : b.calmT - dt; b.tired += dt / (B.tires * (k.tires || 1)); b.aloneT = 0;
      if (b.tired >= 1) { b.tired = 1; return hold(st, b, 'curl', B.curl, ev); }
      go(st, b, b.h.x, b.h.y, B.bolt * (k.bolt || 1) * legs(st, b), dt, ev); if (b.calmT <= 0 && !scared && b.mode === 'bolt') { b.mode = 'trot'; ev.push({ what: 'calm', i: b.i }); } return;
    }
    b.mode = 'trot'; b.tired = Math.max(0, b.tired - dt / B.rests);
    // food it can smell: moss under a big one, a dropped cutting for any
    const bite = st.food.find((q) => len(q.x - b.x, q.y - b.y) < 1.8); if (bite) { st.food.splice(st.food.indexOf(bite), 1); return hold(st, b, 'eat', B.eat * 1.4, ev); }
    if (k.eats && b.ateT <= 0 && c.tile(b.x, b.y) === 'm') { b.ateT = 5; return hold(st, b, 'eat', B.eat, ev); }
    const smell = st.food.find((q) => len(q.x - b.x, q.y - b.y) < B.smell && c.L[Math.round(q.y) * W + Math.round(q.x)] < c.L[Math.round(b.y) * W + Math.round(b.x)] + 6);
    // left alone it dawdles, and then it stops and looks round for you
    const far = len(own.x - b.x, own.y - b.y); b.aloneT = far > (b.aloneT > B.wait ? B.back : B.lone) ? b.aloneT + dt : 0; if (b.aloneT > B.wait) { if (b.mode !== 'look') { b.mode = 'look'; } b.v = 0; return; }
    let vx = f.x, vy = f.y; if (smell) { const dx = smell.x - b.x, dy = (smell.y - b.y) * A, l = Math.hypot(dx, dy) || 1; vx = dx / l; vy = dy / l; }
    // someone at its side: it edges the other way, keeping on
    b.slideT = Math.max(0, (b.slideT || 0) - dt); if (b.slideT > 0) { const g = flow(c, b, 1), dx = g.tx - b.x, dy = (g.ty - b.y) * A, l = Math.hypot(dx, dy); if (l > 0.05) { vx = dx / l; vy = dy / l; } }
    else if (sx || sy) { const l = Math.hypot(sx, sy), m = B.edge / B.trot * Math.min(1, l * 1.3); const ex = sx / l * m, ey = sy / l * m; const px = Math.abs(along.x) ? 0 : ex, py = Math.abs(along.x) ? ey : 0; vx = (Math.abs(along.x) ? along.x : vx) * 0.85 + px; vy = (Math.abs(along.x) ? vy * 0.15 : along.y * 0.85) + py; }
    const v = B.trot * (k.trot || 1) * legs(st, b) * (b.aloneT > 0 ? 0.6 : 1); go(st, b, vx, vy, v, dt, ev, true); const hv = Math.hypot(vx, vy) || 1; b.h = Math.abs(vx) > Math.abs(vy) * 0.7 ? { x: Math.sign(vx), y: 0 } : { x: 0, y: Math.sign(vy) }; void hv;
  }
  function go(st, b, vx, vy, v, dt, ev, calm) {
    const c = st.c, s = V * v * dt, bolting = b.mode === 'bolt'; let nx = b.x + vx * s, ny = b.y + vy * s / A; b.v = v;
    const shut = (x, y) => c.solid(x, y) || (!bolting && c.tile(x, y) === 's' && c.tile(b.x, b.y) !== 's');   // walking, it goes round sap
    if (shut(nx, ny) || (!bolting && c.solid(nx, b.y) && c.solid(b.x, ny))) {
      if (bolting) { b.tired = Math.min(0.99, b.tired + B.bonkTires); b.h = straight(flow(c, b)); return hold(st, b, 'bonk', B.bonk, ev); }
      const f = flow(c, b, 1), l = len(f.tx - b.x, f.ty - b.y) || 1, m = Math.min(1, s / l); nx = b.x + (f.tx - b.x) * m; ny = b.y + (f.ty - b.y) * m;   // round the corner, cell by cell
      if (calm) b.slideT = 0.5;
    }
    const was = b.x; b.x = nx; b.y = ny; const q0 = b.trail[b.trail.length - 1]; if (!q0 || len(q0.x - nx, q0.y - ny) >= 1) { b.trail.push({ x: nx, y: ny }); if (b.trail.length > 40) b.trail.shift(); }
    if (c.tile(nx, ny) === 's' && !(b.freeT > 0) && !(calm && b.slowSap)) { b.freeT = 0; return hold(st, b, 'sap', B.sap, ev); }
    for (const t of st.threads) if (!t.cut && runOf(ny) === runOf(t.y) && (was - t.x) * (nx - t.x) <= 0 && was !== nx) { t.cut = true; return hold(st, b, 'thread', B.thread, ev); }
  }

  // ---------------------------------------------------------------- people on foot
  const PF = { t: null };
  // walk toward (tx, ty) round whatever is in the way: a small search from the target, stopped when it finds the walker
  function route(c, p, tx, ty, hug) {
    tx = clamp(Math.round(tx), 1, W - 2); ty = clamp(Math.round(ty), 1, H - 2); const sx = Math.round(p.x), sy = Math.round(p.y); if (sx === tx && sy === ty) return null;
    if (c.solid(tx, ty)) { let best = null, bd = 99; for (let j = -3; j <= 3; j++) for (let i = -6; i <= 6; i++) if (!c.solid(tx + i, ty + j)) { const d = len(i, j); if (d < bd) { bd = d; best = [tx + i, ty + j]; } } if (!best) return null; [tx, ty] = best; }
    // straight there if nothing is in the way
    const n = Math.max(Math.abs(tx - sx), Math.abs(ty - sy)); let ok = !hug; for (let k = 1; k <= n && ok; k++) if (c.solid(sx + (tx - sx) * k / n, sy + (ty - sy) * k / n)) ok = false; if (ok) return { x: tx, y: ty };
    const t = PF.t || (PF.t = new Int32Array(W * H)), q = [ty * W + tx], goal = sy * W + sx; t.fill(-1); t[q[0]] = 0;
    for (const k of q) { if (k === goal) break; const x = k % W, y = (k - x) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const m = (y + b) * W + x + a; if (t[m] >= 0 || c.solid(x + a, y + b) || (a && b && (c.solid(x + a, y) || c.solid(x, y + b)))) continue; t[m] = t[k] + 1; q.push(m); } }
    if (t[goal] < 0) return null; let x = sx, y = sy; for (let s = 0; s < (hug ? 1 : 4); s++) { let m = null, v = t[y * W + x]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const k = (y + b) * W + x + a; if (t[k] >= 0 && t[k] < v && !(a && b && (c.solid(x + a, y) || c.solid(x, y + b)))) { v = t[k]; m = [x + a, y + b]; } } if (!m) break; [x, y] = m; } return { x, y };
  }
  function walk(c, p, tx, ty, v, dt) {
    if (!p.way || (p.wayT -= dt) <= 0 || Math.abs(tx - p.goX) + Math.abs(ty - p.goY) > 3) { p.hug = Math.max(0, (p.hug || 0) - 1); p.way = route(c, p, tx, ty, p.hug > 0); p.wayT = p.hug ? 0.06 : 0.12; p.goX = tx; p.goY = ty; }
    const w = p.way; if (!w) return; const dx = w.x - p.x, dy = w.y - p.y, d = Math.hypot(dx, dy * UP); if (d < 0.05) { p.wayT = 0; return; }
    const m = Math.min(1, V * v * dt / d), nx = p.x + dx * m, ny = p.y + dy * m; if (!c.solid(nx, ny)) { p.x = nx; p.y = ny; } else if (!c.solid(nx, p.y) && Math.abs(nx - p.x) > 0.02) p.x = nx; else if (!c.solid(p.x, ny) && Math.abs(ny - p.y) > 0.02) p.y = ny; else { const cx = Math.round(p.x), cy = Math.round(p.y), e = Math.hypot(cx - p.x, (cy - p.y) * UP); if (e > 0.02) { const k = Math.min(1, V * v * dt / e); p.x += (cx - p.x) * k; p.y += (cy - p.y) * k; } p.wayT = 0; p.hug = 6; }   // caught on a corner: back to the middle of its cell
  }

  // ---------------------------------------------------------------- how somebody drives. q: { push, holes, how }
  // Used by the other three and by the good bot: stay beside it while there is a bend or sap ahead, get it into a clear row,
  // and get behind it when the way is long enough. Returns where to stand.
  // dy rows to the side of (x, y), or as far as there is floor: never the tunnel on the other side of the wall
  function beside(c, x, y, dy) { const s = Math.sign(dy); let k = 0; while (k < Math.abs(dy) && !c.solid(x, y + s * Math.min(Math.abs(dy), k + 0.5))) k += 0.5; return y + s * Math.max(0, Math.min(Math.abs(dy), k)); }
  function drive(st, i, q) {
    const to = where(st, i, q), b = st.beetles[i], p = st.people[i]; if (to.side == null || b.hold > 0) return to;
    // coming up beside it from behind, it keeps wide until it is level, or the beetle takes fright
    const lag = (b.x - p.x) * b.h.x + (b.y - p.y) * A * b.h.y; if (lag < 2.6 || lag > 16) return to; const w = Math.max(2.4, Math.min(3.6, lag * 0.95 / A + 0.6)), y = beside(st.c, b.x, b.y, Math.sign(to.y - b.y) * w); if (Math.abs(p.y - b.y) < w - 0.7 && !st.c.solid(p.x, y)) return { x: p.x + b.h.x * 0.6, y }; return { x: to.x, y };
  }
  function where(st, i, q) {
    const c = st.c, b = st.beetles[i], p = st.people[i], f = straight(flow(c, b)), k = spec(b);
    if (b.done) return { x: b.x - 5, y: b.y }; if (b.hold > 0) return behindOf(b, 11.5);
    const behind = (d) => behindOf(b, d), hang = k.from ? 12.5 : 10.5;
    if (b.mode === 'bolt') { const n = clear(c, b.x, b.y, b.h.x, b.h.y, 40).n, stop = V * B.bolt * (B.calmIn + (q.lag || 0.05)) * (k.bolt || 1) + 4 + (1 - q.how) * 6 * st.rnd(); return n > stop && b.tired < Math.min(q.most || 0.75, 1 - 0.95 / (B.tires * (k.tires || 1))) && b.dripT <= 0 ? { x: b.x - b.h.x * 5, y: b.y - b.h.y * 5 / A } : behindOf(b, 14); }
    // a hole through to the next run: get it to go in
    if (q.holes && f.x) for (const h of c.holes) { const y0 = h.y - c.ROWS; if (b.y < h.y && b.y > y0 - 1 && Math.abs(b.x - h.x) < 9 && (h.x - b.x) * f.x > -2) { const dx = Math.abs(b.x - h.x); if (dx < 7) return { x: b.x + f.x * (dx < 2 ? 1.5 : 0), y: beside(c, b.x, b.y, -2.6), side: 1 }; } }
    const here = clear(c, b.x, b.y, f.x, f.y, 60).n, need = 19 + (1 - q.push) * 30 - (1 - q.how) * 9;
    // a hole coming up on this run is worth not bolting past
    const past = q.holes && f.x && c.holes.some((h) => b.y < h.y && b.y > h.y - c.ROWS - 1 && (h.x - b.x) * f.x > 0 && (h.x - b.x) * f.x < 16);
    if (f.x && !past) {   // the best row for a run from here, and whether it is worth getting to
      let best = 0, bv = here; for (let v = -3; v <= 3; v++) { const y = Math.round(b.y) + v; if (!v || c.solid(b.x, y) || c.solid(b.x, b.y + Math.sign(v)) || (Math.abs(v) > 1 && c.solid(b.x, b.y + Math.sign(v) * 2))) continue; const n = clear(c, b.x + f.x * Math.abs(v) * 2.4, y, f.x, 0, 60).n - Math.abs(v) * 5; if (n > bv + 6) { bv = n; best = v; } }
      if (best && q.how > 0.5 && b.tired < 0.7) return { x: b.x - f.x * 1.2, y: beside(c, b.x, b.y, -Math.sign(best) * 2.4), side: 1 };
    }
    if (here > need && b.tired < 0.55 && !past && !(st.beetles.some((o) => o !== b && !o.done && (o.x - b.x) * f.x > 0 && Math.abs(o.x - b.x) < 9 && Math.abs(o.y - b.y) < 1.5))) return behind(5);
    return behind(hang);
  }
  function rival(st, p, dt, ev) {
    const d = p.d, b = st.beetles[p.i], c = st.c; if ((p.wait -= dt) > 0) return;
    if ((p.planT -= dt) <= 0) { p.planT = 0.08 + (1 - st.how) * 0.2 * st.rnd(); p.plan = drive(st, p.i, { push: d.push * (0.55 + st.how * 0.5), holes: d.holes && st.how > 0.5, how: st.how, most: 0.3 + st.how * 0.45 }); }
    walk(c, p, p.plan.x, p.plan.y, 0.96, dt); if (b.done) return;
    if (d.shouts && (p.shoutT -= dt) <= 0 && Math.abs(flow(c, b).y) > 0.5) { p.shoutT = d.shouts; ev.push({ what: 'shout', i: p.i, x: p.x, y: p.y }); for (const o of st.beetles) if (len(o.x - p.x, o.y - p.y) < 13) startle(st, o); }
    if (d.drops && (p.dropT -= dt) <= 0) { const o = st.beetles.find((q) => q !== b && !q.done && len(q.x - p.x, q.y - p.y) < 22 && c.L[Math.round(q.y) * W + Math.round(q.x)] > c.L[Math.round(b.y) * W + Math.round(b.x)] + 8); if (o) { p.dropT = d.drops; st.food.push({ x: Math.round(p.x), y: Math.round(p.y), by: p.i, t: st.t }); ev.push({ what: 'drop', i: p.i, x: p.x, y: p.y }); } else p.dropT = 1; }
  }

  function step(st, dt, you) {
    const ev = [], c = st.c; if (st.over) return ev; st.t += dt; if (you) { st.people[0].x = you.x; st.people[0].y = you.y; }
    for (const p of st.people) if (p.d) rival(st, p, dt, ev);
    for (const d of st.drips) if ((d.t -= dt) <= 0) { d.t = B.drip; ev.push({ what: 'drip', x: d.x, y: d.y }); for (const b of st.beetles) if (len(b.x - d.x, b.y - d.y) < B.dripAt) { startle(st, b); b.dripT = 0.8; } }
    for (const b of st.beetles) beetle(st, b, dt, ev);
    // two that meet: a calm one goes round; two bolting ones stop dead
    for (const a of st.beetles) for (const b of st.beetles) {
      if (a.i >= b.i || a.done || b.done || len(a.x - b.x, a.y - b.y) > 3.4 || Math.abs(a.y - b.y) > 0.9) continue;
      if (a.mode === 'bolt' && b.mode === 'bolt') { if (a.meetT <= 0 && b.meetT <= 0) { for (const q of [a, b]) { q.meetT = 4; hold(st, q, 'meet', B.meet, ev); } } continue; }
      const q = a.mode === 'bolt' ? b : b.mode === 'bolt' ? a : a.i % 2 ? a : b, o = q === a ? b : a; if (q.hold > 0) continue; const s = Math.sign(q.y - o.y) || (q.i % 2 ? 1 : -1), y = q.y + s * V * 0.2 * dt / A; if (!c.solid(q.x, y) && c.tile(q.x, y) !== 's') q.y = y;
    }
    for (const b of st.beetles) if (!b.done && b.x >= c.finish.x - 0.6 && b.y >= c.finish.y0 - 0.5) { st.order.push(b.i); b.done = st.order.length * 2; b.mode = 'done'; b.hold = 0; ev.push({ what: 'home', i: b.i, place: st.order.length }); }
    if (st.order.length === 4 || (st.order.length === 3 && !st.beetles[0].done) || st.t > 120)   /* the other three are home: you're last, and nobody makes you drive it in */ { st.over = true; const rest = st.beetles.filter((b) => !b.done).sort((a, b) => togo(st, a) - togo(st, b)); for (const b of rest) st.order.push(b.i); }
    return ev;
  }
  const togo = (st, b) => (b.done ? -10 + b.done : st.c.L[clamp(Math.round(b.y), 0, H - 1) * W + clamp(Math.round(b.x), 0, W - 1)]);
  const placeOf = (st, i) => (st.order.includes(i) ? st.order.indexOf(i) + 1 : 1 + st.order.length + st.beetles.filter((b) => !st.order.includes(b.i) && b.i !== i && togo(st, b) < togo(st, st.beetles[i])).length);

  root.LONGLOG_RACE = { A, UP, V, W, H, B, KINDS, COURSES, FIELD, DRIVERS, build, runOf, RUN, ROWS, flow, clear, straight, start, step, walk, drive, behindOf, placeOf, togo, len };
})(typeof window !== 'undefined' ? window : globalThis);
