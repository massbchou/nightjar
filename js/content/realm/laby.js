// THE LABYRINTH (zones tw_laby1, tw_laby2; docs/wiki/64-swamp-labyrinth.md part 2): the place. Two floors of 22 x 22 square lanes, all alike.
// Top half: LABY_CORE, the plan of a floor drawn from a seed, with no game in it (node can require this file). Bottom half: the zones.
// Your map is your thread: laby-life.js. Pictures of events: laby-fx.js. The minotaur: laby-boss.js.
(function (root) {
  // a lane is 14 x 8 cells of floor; between two lanes there is a wall WX columns or WY rows thick (the same width to look at)
  const N = 22, PX = 17, PY = 10, WX = 3, WY = 2, W = N * PX + WX, H = N * PY + WY;
  const I = (x, y) => y * N + x, at = (i) => [i % N, (i / N) | 0], DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], inN = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const key = (a, b) => (a < b ? a + ':' + b : b + ':' + a);
  const mid = (i) => { const [x, y] = at(i); return { x: x * PX + WX + 7, y: y * PY + WY + 4 }; };        // the middle of a lane, in cells
  const laneAt = (x, y) => { const a = Math.max(0, Math.min(N - 1, Math.floor((x - 1) / PX))), b = Math.max(0, Math.min(N - 1, Math.floor((y - 1) / PY))); return I(a, b); };
  const inRoom = (r, x, y) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;

  // ---- the two floors: rooms in lanes, and which part of the floor a lane belongs to
  const FLOORS = {
    1: { rooms: [
      { id: 'shaft', x: 9, y: 9, w: 3, h: 3, doors: 3 }, { id: 'cage', x: 17, y: 1, w: 3, h: 3, doors: 4 }, { id: 'pillarsA', x: 3, y: 1, w: 3, h: 3, doors: 2 },
      { id: 'hallA', x: 1, y: 6, w: 4, h: 3, doors: 2 }, { id: 'hallB', x: 2, y: 12, w: 3, h: 4, doors: 2 }, { id: 'fountain', x: 17, y: 8, w: 4, h: 3, doors: 2 }, { id: 'pillarsB', x: 12, y: 18, w: 3, h: 3, doors: 2 } ],
      part: (x, y) => (y <= 4 ? 'stalls' : y >= 17 ? 'soot' : x <= 6 ? 'fallen' : x >= 15 ? 'wet' : 'mid'), start: 'shaft', goal: 'cage', far: 60, loops: 26, ends: 42, down: 0, straight: 0.5 },
    2: { rooms: [
      { id: 'landing', x: 17, y: 1, w: 3, h: 3, doors: 3 }, { id: 'vault', x: 8, y: 1, w: 3, h: 2, doors: 0 }, { id: 'his', x: 9, y: 9, w: 4, h: 3, doors: 4 },
      { id: 'mushA', x: 18, y: 7, w: 3, h: 3, doors: 2 }, { id: 'mushB', x: 17, y: 12, w: 4, h: 3, doors: 2 }, { id: 'pillarsA', x: 10, y: 18, w: 3, h: 3, doors: 2 }, { id: 'pillarsB', x: 1, y: 12, w: 3, h: 3, doors: 2 } ],
      ground: { x: 5, y: 5, w: 12, h: 11 },                 // his: rings of lanes round his room
      part: (x, y) => (x >= 5 && x < 17 && y >= 5 && y < 16 ? 'his' : y <= 4 ? 'old' : y >= 16 ? 'flood' : x <= 4 ? 'broken' : 'mush'), start: 'landing', goal: 'his', far: 34, loops: 30, ends: 22, down: 0.16, straight: 0.5 },
  };

  // the plan: which walls are open. A walk that goes on as far as it can and backs up when it's stuck gives long lanes and wrong turnings;
  // then some second ways, but none that makes the way down short.
  // forty tries, and the first good one: long enough to the way down, plenty of wrong turnings (deterministic: the same floor for the same seed)
  function plan(floor, seed) {
    const F = FLOORS[floor]; let best = null, bs = -1e9;
    for (let k = 0; k < 40; k++) { const m = draw(floor, seed, k); if (!m) continue; const n = m.way ? m.way.length : 0, s = (n < F.far ? -200 : n > F.far * 1.5 ? -40 : 0) + Math.min(m.ends.length, F.ends); if (s > bs) { bs = s; best = m; } if (s >= F.ends) break; }
    return best;
  }
  function draw(floor, seed, tryNo) {
    const F = FLOORS[floor], r = rng(seed * 7919 + floor * 104729 + tryNo * 15485863), open = new Set(), roomOf = new Array(N * N).fill(null), pick = (a) => a[Math.floor(r() * a.length)];
    for (const q of F.rooms) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) roomOf[I(x, y)] = q;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [a, b] of [[1, 0], [0, 1]]) if (inN(x + a, y + b) && roomOf[I(x, y)] && roomOf[I(x, y)] === roomOf[I(x + a, y + b)]) open.add(key(I(x, y), I(x + a, y + b)));
    const doors = new Map(), G = F.ground, ring = (x, y) => (G ? Math.min(x - G.x, y - G.y, G.x + G.w - 1 - x, G.y + G.h - 1 - y) : -1), isHis = (i) => { const [x, y] = at(i); return G && inRoom(G, x, y); };
    const cellsOf = (q) => { const o = []; for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) o.push(I(x, y)); return o; };
    const next = (i) => { const [x, y] = at(i); return DIRS.filter(([a, b]) => inN(x + a, y + b)).map(([a, b]) => I(x + a, y + b)); };
    const link = (a, b) => { open.add(key(a, b)); for (const i of [a, b]) if (roomOf[i] && roomOf[a] !== roomOf[b]) doors.set(roomOf[i].id, (doors.get(roomOf[i].id) || 0) + 1); };
    const shut = (i) => roomOf[i] && !roomOf[i].doors;      // the vault: nothing goes in
    // his ground first: rings, each let into the next one in three places that never line up, and a cross wall or two in each
    if (G) {
      for (const i of [...Array(N * N).keys()].filter((q) => isHis(q) && !roomOf[q])) for (const j of next(i)) { const [x, y] = at(i), [u, v] = at(j); if (isHis(j) && !roomOf[j] && ring(x, y) === ring(u, v)) open.add(key(i, j)); }
      for (let k = 0; k < 4; k++) {
        const own = [...Array(N * N).keys()].filter((q) => isHis(q) && !roomOf[q] && ring(...at(q)) === k), cy = G.y + (G.h - 1) / 2, cx = G.x + (G.w - 1) / 2, ang = (i) => { const [x, y] = at(i); return Math.atan2(y - cy, x - cx); };
        own.sort((a, b) => ang(a) - ang(b)); const m = own.length, cut = (f) => { for (let s = 0; s < m; s++) { const a = own[Math.floor(f * m + s) % m], b = next(a).find((j) => !roomOf[j] && isHis(j) && ring(...at(j)) === k && open.has(key(a, j))); if (b != null) { open.delete(key(a, b)); return; } } };
        for (let c = 0; c < (k < 2 ? 3 : 2); c++) cut((c / 3 + k * 0.17 + r() * 0.08) % 1);
        for (let c = 0; c < 3; c++) for (let s = 0; s < m; s++) { const a = own[Math.floor(((c / 3 + 0.16 + k * 0.21) % 1) * m + s) % m], inn = next(a).filter((j) => isHis(j) && (roomOf[j] ? k === 3 : ring(...at(j)) === k + 1)); if (inn.length) { link(a, inn[0]); break; } }
      }
      // any stretch of ring that was cut off is let in somewhere
      for (;;) { const seen = flood(open, I(F.rooms[2].x, F.rooms[2].y)), lone = [...Array(N * N).keys()].filter((q) => isHis(q) && !seen.has(q)); if (!lone.length) break; const c = []; for (const i of lone) for (const j of next(i)) if (seen.has(j)) c.push([i, j]); link(...pick(c)); }
    }
    // everything else: the walk
    const done = new Set(), mark = (i) => (roomOf[i] ? cellsOf(roomOf[i]) : [i]).forEach((c) => done.add(c)); if (G) for (let i = 0; i < N * N; i++) if (isHis(i)) done.add(i); for (let i = 0; i < N * N; i++) if (shut(i)) done.add(i);
    const s0 = F.rooms.find((q) => q.id === F.start), first = I(s0.x + 1, s0.y + 1); mark(first); const stack = [[first, null]];
    while (stack.length) {
      const [i, d] = stack[stack.length - 1], from = roomOf[i] ? cellsOf(roomOf[i]) : [i], c = [];
      for (const a of from) { const [x, y] = at(a); for (const q of DIRS) if (inN(x + q[0], y + q[1])) { const b = I(x + q[0], y + q[1]); if (!done.has(b)) c.push([a, b, q]); } }
      if (!c.length) { stack.pop(); continue; }
      const on = d && c.find((q) => q[2] === d), go = on && r() < F.straight ? on : pick(c); link(go[0], go[1]); mark(go[1]); stack.push([go[1], go[2]]);
    }
    // into his ground from outside: four ways, one a side
    if (G) for (const [a, b] of [[G.x + 2 + Math.floor(r() * 8), 'n'], [G.x + 2 + Math.floor(r() * 8), 's'], [G.y + 2 + Math.floor(r() * 7), 'w'], [G.y + 2 + Math.floor(r() * 7), 'e']]) { const p = b === 'n' ? [I(a, G.y), I(a, G.y - 1)] : b === 's' ? [I(a, G.y + G.h - 1), I(a, G.y + G.h)] : b === 'w' ? [I(G.x, a), I(G.x - 1, a)] : [I(G.x + G.w - 1, a), I(G.x + G.w, a)]; if (!shut(p[1])) link(...p); }
    const goal = F.rooms.find((q) => q.id === F.goal), end = I(goal.x + 1, goal.y + 1), walk = () => flood(open, first).get(end), ends = () => { const o = []; for (let i = 0; i < N * N; i++) if (!roomOf[i] && !isHis(i) && degree(open, i) === 1) o.push(i); return o; };
    const closed = () => { const o = []; for (let i = 0; i < N * N; i++) for (const j of next(i)) if (j > i && !open.has(key(i, j)) && !shut(i) && !shut(j) && !(isHis(i) || isHis(j)) && !(roomOf[i] && roomOf[j])) o.push([i, j]); return o; };
    const tryOpen = (i, j) => { link(i, j); if (walk() >= F.far) return true; open.delete(key(i, j)); for (const q of [i, j]) if (roomOf[q]) doors.set(roomOf[q].id, doors.get(roomOf[q].id) - 1); return false; };
    if (walk() < F.far) return null;
    // rooms have as many doorways as they ask for, on different sides where that can be
    for (const q of F.rooms) if (q.doors && q.id !== 'his') for (let t = 0; t < 60 && (doors.get(q.id) || 0) < q.doors; t++) { const c = closed().filter(([a, b]) => (roomOf[a] === q) !== (roomOf[b] === q)); if (c.length) tryOpen(...pick(c)); }
    // second ways: between lanes that aren't dead ends, so that the wrong turnings stay wrong; downstairs, some of the dead ends go too
    { const c = closed().filter(([a, b]) => !roomOf[a] && !roomOf[b]); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
      let k = 0; for (const [a, b] of c) { if (k >= F.loops) break; if (degree(open, a) !== 2 || degree(open, b) !== 2) continue; const d = flood(open, a, 14).get(b); if (d != null && d < 14) continue; if (tryOpen(a, b)) k++; } }
    for (const i of ends()) if (r() < F.down) { const c = closed().filter((q) => q.includes(i) && !q.some((j) => roomOf[j])); if (c.length) tryOpen(...pick(c)); }
    // the fallen lanes: walls down everywhere, with what's left of them lying there
    const rubble = new Set(); if (floor === 2) for (let i = 0; i < N * N; i++) for (const j of next(i)) if (j > i && F.part(...at(i)) === 'broken' && F.part(...at(j)) === 'broken' && !roomOf[i] && !roomOf[j] && !open.has(key(i, j)) && r() < 0.42) { open.add(key(i, j)); rubble.add(key(i, j)); }
    return { floor, seed, F, open, roomOf, rubble, first, end, ends: ends(), way: route(open, first, end), part: (i) => F.part(...at(i)), isHis };
  }
  const near = (open, i) => { const [x, y] = at(i), o = []; for (const [a, b] of DIRS) if (inN(x + a, y + b)) { const j = I(x + a, y + b); if (open.has(key(i, j))) o.push(j); } return o; };
  const degree = (open, i) => near(open, i).length;
  function flood(open, from, max = 1e9) { const d = new Map([[from, 0]]), q = [from]; for (const i of q) { if (d.get(i) >= max) break; for (const j of near(open, i)) if (!d.has(j)) { d.set(j, d.get(i) + 1); q.push(j); } } return d; }
  function route(open, a, b) { const p = new Map([[a, -1]]), q = [a]; for (const i of q) { if (i === b) break; for (const j of near(open, i)) if (!p.has(j)) { p.set(j, i); q.push(j); } } if (!p.has(b)) return null; const o = [b]; while (p.get(o[0]) !== -1) o.unshift(p.get(o[0])); return o; }

  // ---- what stands at the end of each lane that ends (64, "Fifty dead ends, and something in every one")
  function furnish(m) {
    const r = rng(m.seed * 31337 + m.floor * 17), left = m.ends.slice().sort((a, b) => a - b), out = [], dist = flood(m.open, m.first), up = m.floor === 1; for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
    const take = (f) => { const k = left.findIndex(f); return k < 0 ? null : left.splice(k, 1)[0]; }, put = (what, f, more) => { const i = take(f || (() => true)); if (i != null) out.push(Object.assign({ i, what }, more)); return i; }, P = (p) => (i) => m.part(i) === p, any = () => true;
    if (up) {
      for (const p of ['stalls', 'fallen', 'wet', 'soot']) { const c = left.filter(P(p)).sort((a, b) => dist.get(a) - dist.get(b)), i = c[Math.floor(c.length / 2)]; if (i != null) { left.splice(left.indexOf(i), 1); out.push({ i, what: 'lantern' }); } }
      for (let i = take(P('wet')), k = 0; i != null; i = k < 8 ? take(P('wet')) : null, k++) out.push({ i, what: k % 4 === 3 ? 'chest' : 'spout' });
      put('firespout', P('soot')); put('firespout', P('soot')); put('straw', P('stalls'), { bull: true }); put('straw', P('stalls')); put('straw', P('stalls')); put('roots', P('fallen')); put('roots', P('fallen')); put('roots', P('mid'));
      for (let k = 0; k < 3; k++) put('painting', any, { k }); put('camp'); put('camp'); put('ball'); put('ball'); for (let k = 0; k < 4; k++) put('gate'); for (let k = 0; k < 6; k++) put('wire');
    } else { put('camp'); put('lantern', P('mush')); put('lantern', P('flood')); put('lantern', P('broken')); put('painting', any, { k: 3 }); put('spout', P('flood')); put('spout', P('flood')); put('spout'); put('wire'); put('wire'); put('gate'); put('gate'); put('roots'); }
    while (left.length) out.push({ i: left.pop(), what: r() < 0.72 ? 'chest' : 'spout' });
    // bars and growth in the straight lanes
    const has = new Set(out.map((q) => q.i)), bars = [], growth = [];
    // bars are never on the way down, and all of them together keep no more than eight lanes from somebody without the pole
    const shutBy = new Set(), all = flood(m.open, m.first).size, fair = (i) => { shutBy.add(i); const seen = new Set([m.first]), q = [m.first]; for (const a of q) for (const b of near(m.open, a)) if (!seen.has(b) && !shutBy.has(b)) { seen.add(b); q.push(b); } if (seen.size + shutBy.size >= all - 8) return true; shutBy.delete(i); return false; };
    for (let i = 0; i < N * N; i++) { if (m.roomOf[i] || has.has(i) || m.isHis(i)) continue; const n = near(m.open, i); if (n.length !== 2 || Math.abs(n[0] - n[1]) !== (n[0] % N === n[1] % N ? 2 * N : 2) || m.way.includes(i) && r() < 0.5) continue; const q = r(); if (q < 0.2 && !m.way.includes(i) && fair(i)) bars.push({ i, up: n[0] % N === n[1] % N }); else if (q < 0.27 && !['wet', 'soot', 'flood', 'his'].includes(m.part(i))) growth.push(i); }
    return { ends: out, bars, growth };
  }
  root.LABY = { N, PX, PY, WX, WY, W, H, I, at, DIRS, inN, rng, key, mid, laneAt, FLOORS, plan, furnish, near, degree, flood, route, inRoom };
  if (typeof module !== 'undefined') module.exports = root.LABY;
})(typeof window !== 'undefined' ? window : globalThis);

// ======================================================================
// the zones: a floor's plan painted in tiles, and what stands in it
// ======================================================================
(function () {
  if (typeof window === 'undefined' || !window.G) return;
  const W = G.world, L = window.LABY, { N, PX, PY, WX, WY, I, at, key, mid, inRoom } = L, LB = (G.realm = G.realm || {}).laby = {};
  const hash = (x, y, n = 0) => { let h = (x * 374761393 + y * 668265263 + n * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const lerp = (a, b, k) => a + (b - a) * k, soft = (x, y, n) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y; return lerp(lerp(hash(X, Y, n), hash(X + 1, Y, n), u), lerp(hash(X, Y + 1, n), hash(X + 1, Y + 1, n), u), v); };
  LB.seed = () => { const zm = G.state && G.state.zoneMemory, b = zm && zm.tw_back; return (b && b.data && b.data.seed) || 1; };   // the save's own, read at load, never drawn here
  const FLOOR = { tw_laby1: 1, tw_laby2: 2 };
  LB.floorOf = (z) => FLOOR[(z && z.id) || z] || 0;

  // the walls are one stone and one band all over; only the light and the dirt on them differ. What tells the parts apart is the floor
  const PART = {
    mid: { fg: '#9a92ac', bg: '#2c2836', name: 'a wall' }, stalls: { fg: '#a89a7c', bg: '#312b25', name: 'a wall' }, fallen: { fg: '#b0866a', bg: '#35261f', name: 'a wall' }, wet: { fg: '#7fa09e', bg: '#1f302f', name: 'a wet wall' }, soot: { fg: '#6a5f60', bg: '#161214', name: 'a black wall' },
    old: { fg: '#86829a', bg: '#24212c', name: 'an old wall' }, his: { fg: '#b87e6a', bg: '#33201d', name: 'a wall' }, flood: { fg: '#6c8aaa', bg: '#192435', name: 'a wet wall' }, broken: { fg: '#968e7c', bg: '#2b2822', name: 'a cracked wall' }, mush: { fg: '#a287aa', bg: '#2b2134', name: 'a soft wall' },
  };
  const BAND_H = ['╔═╗▒', '╝▒╚═'], BAND_V = ['╔═╝', '║▒▒', '╚═╗', '▒▒║'], POST = ['╔╦╗', '╚╩╝'];

  function painter() {
    const legend = {}, by = new Map(), g = Array.from({ length: L.H }, () => new Array(L.W).fill(' ')); let n = 0xE000;
    const ch = (spec) => { const k = JSON.stringify(spec); let c = by.get(k); if (!c) { c = String.fromCharCode(n++); by.set(k, c); legend[c] = spec; } return c; };
    const put = (x, y, spec) => { if (x >= 0 && y >= 0 && x < L.W && y < L.H) g[y][x] = ch(spec); };
    // a drawing in tiles: '·' in it leaves the floor alone, a space is bare floor. solid: which characters stop you; low: which the vault clears
    const stamp = (x0, y0, rows, o) => rows.forEach((row, j) => Array.from(row).forEach((c, i) => { if (c === '·' || (c === ' ' && !o.blank)) return; const s = o.solid === true || (o.solid || '').includes(c), low = (o.low || '').includes(c); put(x0 + i, y0 + j, Object.assign({ tile: low ? '|' : s ? '^' : '.', glyph: c === ' ' ? '\u00a0' : c, color: (o.colors && o.colors[c]) || o.color, name: o.name, desc: o.desc }, o.bg ? { bg: o.bg } : {}, o.opaque && s ? { opaque: true } : {}, low ? { low: true, solid: true } : {})); }));
    return { legend, g, ch, put, stamp, rows: () => g.map((r) => r.join('')) };
  }

  const TONE = { mid: ['#1f1d2e', '#23213a', '#1b1a28'], stalls: ['#2e2510', '#342a13', '#28200e'], fallen: ['#33190f', '#3a1d12', '#2c160e'], wet: ['#0c2b2d', '#0f3335', '#0a2426'], soot: ['#1a0d0b', '#200f0b', '#140b0b'],
    old: ['#1d1c22', '#222128', '#19181d'], his: ['#2b1e15', '#322318', '#251a12'], flood: ['#0a1d3c', '#0c2348', '#081833'], broken: ['#27240f', '#2d2a13', '#211e0d'], mush: ['#2b1238', '#321540', '#251030'] };
  // one cell of floor in a part
  function ground(P, part, x, y) {
    // each part's floor has a tone of its own, in slabs of 7 x 4, so one look at your feet says which part you're in (owner's review of look 1)
    const h = hash(x, y), jx = (x - WX) % PX % 7, jy = (y - WY) % PY % 4, sl = hash(Math.floor((x - WX) / 7), Math.floor((y - WY) / 4), 77), bg = TONE[part][sl < 0.4 ? 0 : sl < 0.75 ? 1 : 2], F = (glyph, color, name, desc, more) => P.put(x, y, Object.assign({ tile: '.', glyph, color, name, desc, bg }, more || {}));
    if (part === 'mid') return F(jx === 6 && jy === 3 ? '+' : jy === 3 ? '-' : jx === 6 ? '\'' : '\u00a0', '#4a4664', 'a flagstone', 'A clean, square flagstone.');
    if (part === 'stalls') return h < 0.12 + 0.5 * soft(x / 9, y / 4, 3) ? F(',\'-`"/'[(h * 97 | 0) % 6], ['#8a7440', '#746038', '#9a8450'][(h * 31 | 0) % 3], 'straw', 'Old straw.') : F(jy === 3 && h > 0.7 ? '-' : '\u00a0', '#6a5a34', 'a stone floor', 'A stone floor, worn down by hooves.');
    if (part === 'fallen') return h < 0.6 * soft(x / 7, y / 3.5, 4) ? F('.:°,.'[(h * 97 | 0) % 5], ['#8a5c42', '#6e4a38', '#a4704c'][(h * 31 | 0) % 3], 'gravel', 'Gravel from the fallen roof.') : F(h > 0.94 ? '.' : '\u00a0', '#5a4034', 'a dusty floor', 'A dusty floor without any footprints.');
    if (part === 'wet') return soft(x / 8, y / 3.5, 5) > 0.55 ? F(h < 0.5 ? '~' : '-', ['#3e6a70', '#4a7c80'][h < 0.25 ? 0 : 1], 'a puddle', 'A salty puddle.') : F(h > 0.85 ? '.' : '\u00a0', '#35504f', 'a wet floor', 'A wet floor.');
    if (part === 'soot') return h < 0.3 * soft(x / 6, y / 3, 6) + 0.05 ? F('.,`\''[(h * 97 | 0) % 4], h < 0.03 ? '#a8502c' : '#4e4648', h < 0.03 ? 'an ember' : 'ash', 'Still warm.') : F('\u00a0', '#332c2e', 'a black floor', 'A warm black floor.');
    if (part === 'old') return F(jx === 6 && jy === 3 ? '+' : jy === 3 && h > 0.35 ? '-' : h > 0.95 ? '/' : h < 0.03 ? '\\' : '\u00a0', '#4a4654', 'a cracked flagstone', 'A cracked flagstone, older than the ones upstairs.');
    if (part === 'his') return F(jx === 6 && jy === 3 ? '╬' : jy === 3 ? '═' : jx === 6 ? '║' : '\u00a0', '#74382f', 'a ringing flag', 'A thick square flag with a hollow under it. It would ring if you were heavier.');
    if (part === 'flood') return (x - WX) % PX < 1 || (x - WX) % PX > 12 || (y - WY) % PY < 1 || (y - WY) % PY > 6 ? F(h > 0.6 ? '.' : '\u00a0', '#4a5668', 'a kerb', 'A dry kerb, one step wide.') : F(h < 0.55 ? '~' : h < 0.7 ? '-' : '\u00a0', ['#2c4a6e', '#3a5e86', '#24405e'][(h * 31 | 0) % 3], 'black water', 'Black water, ankle deep. It rings a little when you step in it.', { rings: 1 });
    if (part === 'broken') return h < 0.25 + 0.55 * soft(x / 8, y / 4, 8) ? F('.:°,%o'[(h * 97 | 0) % 6], ['#7e7664', '#665f50', '#948a74'][(h * 31 | 0) % 3], h > 0.4 ? 'rubble' : 'grit', 'Loose bits of wall.', h > 0.4 ? { rubble: 1 } : {}) : F('\u00a0', '#4a463c', 'a floor', 'A dusty floor.');
    return h < 0.35 + 0.3 * soft(x / 6, y / 3, 9) ? F('",\'°"'[(h * 97 | 0) % 5], ['#7a5a8a', '#5e4a72', '#8c6c94'][(h * 31 | 0) % 3], 'soft ground', 'Soft ground, like a mattress. It doesn\'t make a sound when you walk on it.', { hush: 1 }) : F('\u00a0', '#4a3a56', 'soft ground', 'Soft ground, like a mattress. It doesn\'t make a sound when you walk on it.', { hush: 1 });
  }
  const box = (r) => ({ x0: r.x * PX + WX, y0: r.y * PY + WY, x1: (r.x + r.w) * PX - 1, y1: (r.y + r.h) * PY - 1, cx: Math.round((r.x * PX + WX + (r.x + r.w) * PX - 1) / 2), cy: Math.round((r.y * PY + WY + (r.y + r.h) * PY - 1) / 2) });
  LB.box = box;

  // the cells of the wall between two lanes
  LB.wallCells = (a, b) => { if (a > b) [a, b] = [b, a]; const [x, y] = at(b), o = []; if (b - a === 1) for (let j = 0; j < PY - WY; j++) for (let i = 0; i < WX; i++) o.push([x * PX + i, y * PY + WY + j]); else for (let j = 0; j < WY; j++) for (let i = 0; i < PX - WX; i++) o.push([x * PX + WX + i, y * PY + j]); return o; };

  // ---------------------------------------------------------------- the seven rooms of a floor
  const COLUMN = [' ▄▄▄ ', '▐███▌', '▐███▌', ' ▀▀▀ '], BARS = ['╔╤═╤═╤═╤╗', '╟┼─┼─┼─┼╢', '╟┼─┼─┼─┼╢', '╚╧═╧═╧═╧╝'];
  const SHROOM = ['····_.-"""""-._····', '··.\'  o    O   \'.··', '·/  O    o    o  \\·', '(_________________)', '·······|   |·······', '·······|   |·······', '······_|___|_······'];
  const ROOMS = {
    // where you're dropped: a ring of paler flags under the hole, a slope of what else has come down it, and the bars somebody tied an end of wool to
    shaft(P, r) {
      const b = box(r); for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) { const d = Math.hypot((x - b.cx) / 19, (y - b.cy) / 10); if (d < 1) P.put(x, y, { tile: '.', glyph: d > 0.86 ? '░' : hash(x, y) < 0.16 ? '\'' : '\u00a0', color: d > 0.86 ? '#5e5a78' : '#7a7698', bg: d < 0.5 ? '#1c1b28' : '#15141d', name: 'the foot of the shaft', desc: 'The foot of the shaft. A little evening light gets down this far.' }); }
      for (const [x, y] of [[b.x0 + 1, b.y0], [b.x1 - 5, b.y0], [b.x0 + 1, b.y1 - 3], [b.x1 - 5, b.y1 - 3]]) P.stamp(x, y, COLUMN, { solid: true, opaque: true, color: '#8a84a0', bg: '#262330', name: 'a column', desc: 'The column is holding the roof up.', onBump: () => W.logOnce('laby:column', 'The column is holding the roof up.', 'muted') });
      P.stamp(b.cx - 5, b.cy - 5, ['···\\|/·····', '..,;%;,. ··', '.:%;%%;:.,·'], { color: '#6a7a50', name: 'leaves', desc: 'Leaves and reeds that fell down the shaft before you did.' });
    },
    // the way down: a cage as thick as your arm round a hole, on a step, in the middle of four doorways
    cage(P, r, m) {
      const b = box(r); for (let y = b.cy - 7; y <= b.cy + 7; y++) for (let x = b.cx - 15; x <= b.cx + 15; x++) { const e = x === b.cx - 15 || x === b.cx + 15 || y === b.cy - 7 || y === b.cy + 7; P.put(x, y, { tile: '.', glyph: e ? '▒' : hash(x, y) < 0.08 ? '.' : '\u00a0', color: e ? '#6a6052' : '#5a5246', bg: '#1d1a17', name: 'a wide step', desc: 'A wide step that goes all the way round.' }); }
      if (m.floor !== 1) return;
      P.stamp(b.cx - 8, b.cy - 4, ['╔╤═╤═╤═╤═╤═╤═╤═╤╗', '║│ │ │ │ │ │ │ │║', '╟┼─┼─┼─┼─┼─┼─┼─┼╢', '║│ │ │▒▒▒▒▒│ │ │║', '║│ │▒▒     ▒▒│ │║', '║│ │ │▒▒▒▒▒│ │ │║', '╟┼─┼─┼─┼─┼─┼─┼─┼╢', '║│ │ │ │ │ │ │ │║', '╚╧═╧═╧═╧═╧═╧═╧═╧╝'], { solid: true, blank: true, color: '#a8683c', colors: { '▒': '#4a4450', ' ': '#000000' }, bg: '#0b090a', name: 'a cage', desc: 'A rusty iron cage round a hole in the floor.' });
      LB.cageAt = { x: b.cx, y: b.cy };
    },
    landing(P, r, m) { ROOMS.cage(P, r, m); const b = box(r); P.stamp(b.cx - 8, b.cy - 3, ['··.,-\'"""`-.,····', '·/╤ │╲ ╧ ─┼ ╲ \\··', '(  ╲ ┼─ │ ╧ ╱  )·', '·`-.,__.,__.,-\'··'], { color: '#a8683c', name: 'a fallen cage', desc: 'The cage you brought down with you. The hole it used to stand round is a long way up.' }); },
    pillarsA(P, r) { pillars(P, r); }, pillarsB(P, r) { pillars(P, r); },
    // two halls with the roof half down: columns in two rows, the far ones broken, gravel in a slope from one long side, evening in four shafts
    hallA(P, r, m) { fallenHall(P, r, false, m); }, hallB(P, r, m) { fallenHall(P, r, true, m); },
    // a dry fountain as big as a cottage: three basins, one in the other, and nobody on top
    fountain(P, r) {
      const b = box(r); P.stamp(b.cx - 19, b.cy - 7, ['··········.-=================-.··········', '······.-=\'                     `=-.······', '···.-\'      .-=============-.      `-.···', '··/      .-\'                 `-.      \\··', '·|      /      .-=======-.      \\      |·', '(      |      (   \\_|_/   )      |      )', '·|      \\      `-=======-\'      /      |·', '··\\      `-.                 .-\'      /··', '···`-.      `-=============-\'      .-\'···', '······`-=.                     .=-\'······', '··········`-=================-\'··········'], { solid: '.-=\'`/\\|()_', blank: true, low: '', color: '#7fa09e', colors: { ' ': '#000' }, bg: '#172423', name: 'a fountain', desc: 'A dry fountain so big that a whole lane would fit in it. There\'s a tide mark at about the height of your chin.' });
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) P.stamp(b.cx + sx * 27 - 2, b.cy + sy * 9 - 1, COLUMN, { solid: true, opaque: true, color: '#7fa09e', bg: '#1f302f', name: 'a column', desc: 'The column is green up to the height of your chin.', onBump: () => W.logOnce('laby:column', 'The column is green up to the height of your chin.', 'muted') });
    },
    // his: straw to one side, the pot on its fire at the back, his rack, and a fence across each doorway so that he's seen first
    his(P, r, m) {
      const b = box(r); for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) { const dx = Math.min(x - b.x0, b.x1 - x), dy = Math.min(y - b.y0, b.y1 - y), rim = dx < 2 || dy < 1, h = hash(x, y); P.put(x, y, { tile: '.', glyph: rim ? '▒' : (dx === 5 && dy >= 2) || (dy === 2 && dx >= 5) ? '·' : h < 0.05 ? ',' : '\u00a0', color: rim ? '#54342e' : '#5e4038', bg: rim ? '#3a1a15' : ((x >> 3) + (y >> 2)) & 1 ? '#3a1a14' : '#34170f', name: rim ? 'a worn edge' : 'his floor', desc: 'A swept floor. The hoof marks in it are as deep as soup plates.' }); }
      P.stamp(b.cx - 8, b.y0 + 1, ['····( ) ) ·······', '··.-=======-.····', '··|  ~ o ~  |····', '··\\_________/····', '··/ ^(^)^(^ \\····'], { solid: '.-=|\\_/~o', color: '#a0785a', colors: { '^': '#ff9a3a', '(': '#d8b8a0', ')': '#d8b8a0', '~': '#c86a4a', o: '#d8a060' }, bg: '#241613', name: 'a pot', desc: 'A cooking pot big enough to feed a village. It smells of onions and bay leaves.' });
      P.stamp(b.x0 + 4, b.cy + 1, ['··.,-~-~-~-,.··', '·( ,\' `, \' `, )·', '( `, \' , `\' , ` )', '·`~-,_,-_,_,-~\'·'], { color: '#9a8450', name: 'a bed of straw', desc: 'A huge round bed of straw, squashed flat from being slept in every night.' });
      P.stamp(b.x1 - 14, b.cy - 1, ['╒══╤══╤══╕', '│  ┼  ╪  │', '│  ┴  ╧  │', '╘════════╛'].map((r) => r.replace(/ /g, '\u00a0')), { solid: true, color: '#8a6a58', bg: '#201412', name: 'a rack', desc: 'A kitchen rack. It has hooks for ladles, an apron, and a gap about as long as an axe.' });
      // the fences: across every doorway into the room
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) for (const [a, c] of L.DIRS) { const i = I(x, y), j = I(x + a, y + c); if (inRoom(r, x + a, y + c) || !m.open.has(key(i, j))) continue; for (const [X, Y] of LB.wallCells(i, j)) if ((a ? X % PX === 1 && ![4, 5, 6].includes(Y % PY) : Y % PY === (c < 0 ? 1 : 0) && ![8, 9, 10, 11].includes(X % PX))) P.put(X, Y, { tile: '|', glyph: a ? '╫' : (X % 4 ? '═' : '╪'), color: '#9a7048', name: 'a fence', desc: 'A low fence with its gate left open. You can see right over it.' }); }
      // mushroom beds in the corners of his ground
      const Gd = m.F.ground; for (const [x, y] of [[0, 0], [Gd.w - 1, 0], [0, Gd.h - 1], [Gd.w - 1, Gd.h - 1]]) for (const [i, j] of [[0, 0], [x ? -1 : 1, 0], [0, y ? -1 : 1]]) bed(P, Gd.x + x + i, Gd.y + y + j);
    },
    mushA(P, r) { shrooms(P, r, [[-14, -4], [12, 1]]); }, mushB(P, r) { shrooms(P, r, [[-22, 2], [0, -5], [21, 2]]); },
    // sand, four chests, two pegs. Nothing goes in
    vault(P, r) {
      const b = box(r); for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) { const h = hash(x, y), e = Math.min(x - b.x0, b.x1 - x) < 3 + h * 5; P.put(x, y, { tile: '.', glyph: e ? '▒' : h < 0.35 ? '.' : h < 0.42 ? ':' : '\u00a0', color: e ? '#a08a5a' : '#75653f', bg: '#1d180f', name: 'sand', desc: 'Dry sand. A thin stream of it is still trickling down from somewhere.' }); }
    },
  };
  function pillars(P, r) {
    const b = box(r); for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = b.cx + sx * 13 - 4, y = b.cy + sy * 7 - 2; P.stamp(x - 1, y - 1, ['▗▄▄▄▄▄▄▄▄▄▖', '▐·········▌', '▐·········▌', '▐·········▌', '▐·········▌', '▝▀▀▀▀▀▀▀▀▀▘'], { solid: '', color: '#4e4858', name: 'a plinth', desc: 'A low step round a barred pillar.' }); P.stamp(x, y, BARS, { solid: true, blank: true, color: '#9a8c9e', bg: '#17141c', name: 'a barred pillar', desc: 'A hollow square pillar with bars for sides. There\'s nothing in it, and it\'s holding the roof up.', onBump: () => W.logOnce('laby:pillar', 'The pillar is hollow, with bars for sides. There\'s nothing in it, and it\'s holding the roof up.', 'muted') }); }
  }
  // the middles of a room's doorways, just inside. Nothing that falls down in a room falls in front of one
  const doors = (r, m) => { const o = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) for (const [a, c] of L.DIRS) if (L.inN(x + a, y + c) && !inRoom(r, x + a, y + c) && m.open.has(key(I(x, y), I(x + a, y + c)))) { const q = mid(I(x, y)); o.push([q.x + a * 6, q.y + c * 3]); } return o; };
  function fallenHall(P, r, tall, m) {
    const D = doors(r, m), clear = (x, y) => D.some(([a, c]) => Math.abs(x - a) < 13 && Math.abs(y - c) < 7);
    const b = box(r), w = b.x1 - b.x0, h = b.y1 - b.y0, sx = Math.round(w / (tall ? 2.4 : 4)), n = tall ? 3 : 4;
    for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) { const u = (x - b.x0) / w, v = (y - b.y0) / h, s = (tall ? 1 - u : v) + (soft(x / 6, y / 3, 11) - 0.5) * 0.5; if (s > 0.82 && !clear(x, y)) P.put(x, y, { tile: '^', glyph: '▒▓░'[(hash(x, y) * 3) | 0], color: ['#7a5240', '#8e6048', '#64443a'][(hash(x, y, 2) * 3) | 0], bg: '#2c1d18', name: 'the roof', desc: 'A slope of fallen roof, with a few roots growing through it.' }); else if (s > 0.6 && hash(x, y) < 0.7) P.put(x, y, { tile: '.', glyph: 'o.:°'[(hash(x, y) * 40 | 0) % 4], color: ['#8a5c42', '#a4704c'][(hash(x, y, 2) * 2) | 0], name: 'gravel', desc: 'Gravel from the fallen roof.' }); }
    for (let k = 0; k < n; k++) for (const s of [0, 1]) { const x = tall ? b.x0 + 8 + s * 24 : b.x0 + 7 + k * sx, y = tall ? b.y0 + 5 + k * 11 : b.y0 + 5 + s * 11; if (hash(k, s, r.x) < 0.7) P.stamp(x, y, COLUMN, { solid: true, opaque: true, color: '#b0866a', bg: '#35261f', name: 'a column', desc: 'The column is doing its best to hold the roof up.', onBump: () => W.logOnce('laby:column', 'The column is doing its best to hold the roof up.', 'muted') }); else P.stamp(x - 1, y + 1, ['·▄▄ ▖··', '▝▀▘▗▄▖ '], { solid: '▄▀', color: '#b0866a', bg: '#2a1d18', name: 'half a column', desc: 'Half a column. The rest of it is all over the floor.' }); }
    // evening comes down in four places, slanting
    for (let k = 0; k < 4; k++) { const X = tall ? b.x0 + 15 + (k % 2) * 9 : b.x0 + 8 + k * 14, Y = tall ? b.y0 + 3 + k * 8 : b.cy - 4 + (k % 2) * 3; for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) P.put(X + i - j, Y + j, { tile: '.', glyph: hash(X + i, Y + j) < 0.25 ? '\'' : '\u00a0', color: '#f0c090', bg: j === 0 || j === 4 || !i || i === 8 ? '#4a3228' : '#6a4a38', name: 'a patch of evening', desc: 'A patch of evening light. This is the only place in here where you can tell what time it is.', light: i === 4 && j === 2 ? { radius: 5, color: '#f0c090', intensity: 0.9, flicker: 0 } : undefined }); }
  }
  function shrooms(P, r, list) { const b = box(r); for (const [x, y] of list) P.stamp(b.cx + x - 9, b.cy + y - 3, SHROOM, { solid: '_.-"\'/\\()|oO', blank: true, color: '#c890b8', colors: { o: '#f0d8e8', O: '#f0d8e8', '|': '#d8c8d0' }, bg: '#2e1e34', name: 'a mushroom', desc: 'A mushroom, taller than you are and dry underneath.' }); for (let k = 0; k < 14; k++) { const x = b.x0 + 2 + Math.floor(hash(k, r.x, 1) * (b.x1 - b.x0 - 4)), y = b.y0 + 1 + Math.floor(hash(k, r.x, 2) * (b.y1 - b.y0 - 2)); P.stamp(x, y, ['.o.', '·|·'], { color: '#b080a8', name: 'a small mushroom', desc: 'A small mushroom, about the size of a hat.' }); } }
  function bed(P, x, y) { const X = x * PX + WX, Y = y * PY + WY; for (let j = 0; j < 8; j++) for (let i = 0; i < 14; i++) { const h = hash(X + i, Y + j); P.put(X + i, Y + j, { tile: '.', glyph: h < 0.12 ? '♠' : h < 0.5 ? '"' : h < 0.6 ? '°' : '\u00a0', color: h < 0.12 ? '#c890b8' : '#6a4a72', bg: '#1b1220', name: 'a mushroom bed', desc: 'A soft bed of mushrooms. Nothing makes a noise on it.', hush: 1 }); } }

  // ---------------------------------------------------------------- the floor, painted
  let cache = {};
  function build(floor) {
    const seed = LB.seed(), k = floor + ':' + seed; if (cache[k]) return cache[k];
    const t0 = Date.now(), m = L.plan(floor, seed), f = L.furnish(m), P = painter();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = I(x, y), p = m.part(i); for (let j = 0; j < PY - WY; j++) for (let q = 0; q < PX - WX; q++) ground(P, p, x * PX + WX + q, y * PY + WY + j); }
    // walls: a band of keys along every one of them
    const wall = (X, Y, g, p, edge) => { const c = PART[p]; P.put(X, Y, Object.assign({ tile: '#', glyph: g, color: c.fg, bg: c.bg, name: c.name, desc: 'A stone wall with a band of keys carved along the middle. All the walls in here have it.' }, edge ? { edge: 1 } : { wall: 1 })); };
    const partOf = (x, y) => m.part(I(Math.min(N - 1, Math.max(0, x)), Math.min(N - 1, Math.max(0, y)))), isOpen = (a, b) => m.open.has(key(a, b));
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) {
      const p = partOf(x, y), up = y && y < N && x < N, lf = x && x < N && y < N;
      if (x < N) { if (up && isOpen(I(x, y - 1), I(x, y))) for (const [X, Y] of LB.wallCells(I(x, y - 1), I(x, y))) ground(P, p, X, Y); else for (let j = 0; j < WY; j++) for (let q = 0; q < PX - WX; q++) wall(x * PX + WX + q, y * PY + j, BAND_H[j][q % 4], p, !up); }
      if (y < N) { if (lf && isOpen(I(x - 1, y), I(x, y))) for (const [X, Y] of LB.wallCells(I(x - 1, y), I(x, y))) ground(P, p, X, Y); else for (let j = 0; j < PY - WY; j++) for (let q = 0; q < WX; q++) wall(x * PX + q, y * PY + WY + j, BAND_V[j % 4][q], p, !lf); }
      // the block where walls meet; none in the middle of a room
      const room = x && y && x < N && y < N && m.roomOf[I(x, y)] && [I(x - 1, y), I(x, y - 1), I(x - 1, y - 1)].every((c) => m.roomOf[c] === m.roomOf[I(x, y)]);
      for (let j = 0; j < WY; j++) for (let q = 0; q < WX; q++) if (room) ground(P, p, x * PX + q, y * PY + j); else wall(x * PX + q, y * PY + j, POST[j][q], p, true);
    }
    for (const w of m.rubble) { const [a, b] = w.split(':').map(Number); LB.wallCells(a, b).forEach(([X, Y]) => LB.rubbleAt(P, X, Y)); }
    for (const r of m.F.rooms) if (ROOMS[r.id]) ROOMS[r.id](P, r, m);
    // bars and growth in the straight lanes
    for (const q of f.bars) { const c = mid(q.i); if (q.up) for (let i = -7; i < 7; i++) P.put(c.x + i, c.y, { tile: '|', glyph: i % 2 ? '╪' : '═', color: '#a07a5a', name: 'iron bars', desc: 'Iron bars, waist high, right across the lane. You could vault them, or strike over them.', bars: 1 }); else for (let j = -4; j < 4; j++) for (const s of [0, 1]) P.put(c.x + s, c.y + j, { tile: '|', glyph: s ? '╢' : '╟', color: '#a07a5a', name: 'iron bars', desc: 'Iron bars, waist high, right across the lane. You could vault them, or strike over them.', bars: 1 }); }
    for (const i of f.growth) { const [x, y] = at(i), n = L.near(m.open, i), up = n[0] % N === n[1] % N, c = mid(i); for (let j = -4; j < 4; j++) for (let q = -7; q < 7; q++) { const d = up ? Math.abs(j + 0.5) / 2.2 : Math.abs(q + 0.5) / 4.5, h = hash(x * 40 + q, y * 40 + j); if (d + h * 0.5 < 1) P.put(c.x + q, c.y + j, { tile: '.', glyph: '⌡}|){'[(h * 97 | 0) % 5], color: ['#7a5a3e', '#6a6a40', '#8a6848'][(h * 31 | 0) % 3], bg: '#1c1610', opaque: d < 0.55, name: 'hanging roots', desc: 'A curtain of hanging roots. You can push through it, but you can\'t see through it.', roots: 1 }); } }
    const busy = new Set(f.ends.map((q) => q.i).concat(f.bars.map((q) => q.i), f.growth));
    for (let i = 0; i < N * N; i++) { if (m.roomOf[i] || busy.has(i)) continue; const [x, y] = at(i), p = m.part(i), X = x * PX + WX, Y = y * PY + WY, above = !y || !isOpen(I(x, y - 1), i), h = hash(x, y, 21);
      if (p === 'stalls' && above && h < 0.45) P.stamp(X + 2 + Math.floor(h * 8), Y, ['╔════════╗', '╚╤══════╤╝'].map((r, j) => (j ? r : '╔' + '≈"≈,"≈≈"' + '╗')), { solid: true, color: '#8a6a44', colors: { '"': '#a89050', '≈': '#a89050', ',': '#a89050' }, bg: '#1d1610', name: 'a manger', desc: 'A manger full of dry hay.' });
      if (p === 'soot') for (const [a, b, u, v] of [[-1, -1, 0, 0], [1, -1, 13, 0], [-1, 1, 0, 7], [1, 1, 13, 7]]) { if ((L.inN(x + a, y) && isOpen(i, I(x + a, y))) || (L.inN(x, y + b) && isOpen(i, I(x, y + b))) || hash(x * 3 + a, y * 3 + b, 22) < 0.35) continue; for (let j = 0; j < 3; j++) for (let q = 0; q < 6 - j * 2; q++) P.put(X + u - a * q, Y + v - b * j, { tile: '.', glyph: '▒░'[(q + j) > 2 ? 1 : 0], color: hash(X + q, Y + j) < 0.12 ? '#c8602c' : '#5a5052', bg: '#120f10', name: 'ash', desc: 'Ash that has blown into the corner. It\'s still warm in the middle.' }); }
    }
    for (const k in P.legend) { const t = P.legend[k]; if (t.wall) t.onBump = (z, x, y) => LB.bumpWall && LB.bumpWall(z, x, y); if (t.edge) t.onBump = (z) => LB.bumpEdge && LB.bumpEdge(z); if (t.name === 'a cage') t.onBump = (z, x, y) => LB.bumpCage && LB.bumpCage(z, x, y); }
    cache = Object.assign({}, cache, { [k]: { floor, seed, m, f, legend: P.legend, ch: P.ch, map: P.rows() } }); console.log('[laby] floor', floor, 'drawn in', Date.now() - t0, 'ms: the way down is', m.way.length, 'lanes,', m.ends.length, 'dead ends'); return cache[k];
  }
  LB.build = build;
  LB.RUBBLE = (x, y) => { const h = hash(x, y, 5); return { tile: '.', glyph: '%o.:▪°'[(h * 97 | 0) % 6], color: ['#8a8070', '#6e665a', '#a09684'][(h * 31 | 0) % 3], bg: '#1a1713', name: 'rubble', desc: 'Rubble from a broken wall.', rubble: 1 }; };
  LB.rubbleAt = (P, x, y) => P.put(x, y, LB.RUBBLE(x, y));

  // ---------------------------------------------------------------- the zones
  // where you come in is in the middle of a room that never moves, so nothing has to be drawn to know it
  const first = (floor) => { const F = L.FLOORS[floor], b = box(F.rooms.find((q) => q.id === F.start)); return { x: b.cx, y: b.cy + 5 }; };
  const zone = (floor, id, name) => {
    // forget: what you've walked is taken off your map by laby-life.js (the thread decides), not by time; the flag is for the lamps, which
    // else light the ground behind a wall for you
    const at0 = first(floor), def = { id, name, scale: 3, sky: false, realm: 'laby', wakes: true, forget: { walk: 1e9 }, ambient: 0.03, ambientColor: '#8a86a8', spawn: at0, entries: { start: at0 }, entities: [],
      onEnter: (z) => LB.enter && LB.enter(z, build(floor)), onExit: (z) => LB.leave && LB.leave(z), onFrame: (z, dt) => LB.frame && LB.frame(z, dt) };
    for (const [k, get] of [['map', () => build(floor).map], ['legend', () => build(floor).legend]]) Object.defineProperty(def, k, { enumerable: true, configurable: true, get });
    G.registerZone(def);
  };
  zone(1, 'tw_laby1', 'the labyrinth'); zone(2, 'tw_laby2', 'the labyrinth, below');
  G.realm.place({ key: 'laby', name: 'the labyrinth', zone: 'tw_laby1', arrive: first(1), inside: ['tw_laby2'] });
})();
