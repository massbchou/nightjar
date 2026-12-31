// Section 5, the wood's half: the hedgehog (zone tw_farhill), docs/wiki/72-works-twilight.md "The fight: the hedgehog" and "As built: the hedgehog".
// The fight in one line: a blow on the nose sends it back a body's length, and what you keep of that is what you've fenced before it comes on again.
// This file is the rules: the lights and the lines between them, which ground is its own, what it does. How it all looks: works-hedgehog-fx.js.
// State: G.far.s() (works-far.js): .up beetles that came up with you, .hog it's asleep off the road for good, .hogKit the row of KIT it was
// met at. Everything else is z._h and is gone when you leave. Logs: '[hedgehog]'.
(function () {
  const W = G.world, RL = G.realm, TWL = G.twilight, AS = W.CELL_ASPECT, KIT = RL.T.KIT, far = () => { if (!G.state.hall) G.hall.state(); return G.far.s(); };
  const HG = G.hedgehog = {
    X0: 20, Y0: 8, LONG: 150, ROWS: 28, ROAD: 12,        // the meadow inside its walls; ROAD: the road's first row, counted from Y0, of 4
    W: 14, H: 8, NOSE: 6,                                 // its body, and the row its nose is in
    LIGHTS: 24, EACH: 2, GAP: 3, REST: 5,                 // lights in all, how many a beetle carries, rows between two, or as far across, seconds between two beetles coming up the road
    CAP: 42, WIN: 20, POCKET: 60, TIDY: 5, GATE: 6,                                     // in columns of ground: more than CAP less than the least it has had and it steps over; WIN or less left and the next blow is the last
    SHOVE: 15, CURL: 2.1, EAT: 0.9, SPEED: 6.5, UP: 5,    // a blow: columns back, seconds curled up. Seconds a light. Columns, and rows, a second
    STAGES: [2 / 3, 1 / 3], ROLL: { warn: 1.15, again: 1.15, speed: 46 }, BRISTLE: { warn: 1.1, dx: 5, dy: 3, spines: 5, last: 18 }, STAND: { warn: 1.1, fall: 0.22 }, EVERY: [11, 15],
    HURT: { roll: 0.2, bristle: 0.12, drop: 0.25 },       // shares of a full health bar, after armour (71)
    ASLEEP: { bx: 26, by: 10 }, BED: { bx: 121, by: 2 },  // where it lies when you come and where it lies for good, from the meadow's corner
  };
  const { X0, Y0, LONG, ROWS } = HG, X1 = X0 + LONG - 1, Y1 = Y0 + ROWS - 1, BW = HG.W, BH = HG.H, FULL = LONG * ROWS;
  const say = (...a) => console.log('[hedgehog]', ...a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), inside = (x, y) => x >= X0 && x <= X1 && y >= Y0 && y <= Y1, at = (x, y) => (y - Y0) * LONG + x - X0;
  const S = (z) => z._h, cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)), fx = W.fx, apart = (a, b) => Math.hypot((a.x - b.x) / AS, a.y - b.y);   // in rows, to the eye: a step across is about half a step up or down

  // ---------------------------------------------------------------- the lights, and the lines between them
  // A node is a light, one of its spines ({spine}) or a spot on the wall ({wall}). A line {a, b, thin, cells} joins two of them. Take a light out
  // of a line and the two beside it are joined by a thin line, which still holds; take one of those as well and there's a gap.
  // A spine never lets a line go thin.
  const between = (a, b) => { const C = [], dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y), n = Math.max(dx, dy); for (let k = 1; k < n; k++) C.push({ x: Math.round(a.x + (b.x - a.x) * k / n), y: Math.round(a.y + (b.y - a.y) * k / n) }); if (b.wall && inside(b.x, b.y) && n) C.push({ x: b.x, y: b.y }); return C; };
  const join = (h, a, b, thin) => { if (a === b || h.lines.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a))) return; if (a.wall) [a, b] = [b, a]; h.lines.push({ a, b, thin: !!thin, cells: between(a, b), t0: h.t }); };
  const linesOf = (h, n) => h.lines.filter((l) => l.a === n || l.b === n), other = (l, n) => (l.a === n ? l.b : l.a);
  function takeOut(h, n) {   // a light or a spine leaves its line
    const L = linesOf(h, n); h.lines = h.lines.filter((l) => !L.includes(l)); (n.spine ? h.spines : h.lights).splice((n.spine ? h.spines : h.lights).indexOf(n), 1); if (h.last === n) h.last = null;
    if (L.length < 2) return; const [p, q] = L.map((l) => other(l, n)), post = p.spine || q.spine; if (p.wall && q.wall) return;
    if ((post || !(L[0].thin || L[1].thin)) && apart(p, q) <= 8) join(h, p, q, !post);
  }
  const lightAt = (h, x, y) => h.lights.find((l) => l.x === x && l.y === y), out = (h) => h.lights.length, total = (h) => h.hand + out(h) + h.coming.reduce((n, c) => n + c.n, 0);
  // what you're laying now: the lights tied to the last one you put down, without the lines that already hold
  HG.chain = (h) => { const now = new Set(), q = h.last ? [h.last] : []; while (q.length) { const n = q.pop(); if (now.has(n)) continue; now.add(n); for (const l of linesOf(h, n)) if (!l.hold && !l.second) { const o = other(l, n); if (!o.wall && !o.spine) q.push(o); } } return now; };
  // which light comes along when your hands are empty: one that does nothing, then the way you came to the wall you started this line from,
  // then the line before the one it's at, then one here and there out of the line that holds (it goes thin, and still holds)
  function spare(h) {
    const now = HG.chain(h), first = (f) => h.lights.filter((l) => l !== h.last && !l.hold && f(l)).sort((a, b) => a.t0 - b.t0)[0], from = Math.max(...[...now].filter((l) => linesOf(h, l).some((q) => q.b.wall)).map((l) => l.t0), -1);
    const thin = () => { const n = nose(h); return h.lights.filter((l) => { if (!l.hold || l === h.last) return false; const L = linesOf(h, l), [p, q] = L.map((k) => other(k, l)); return L.length === 2 && !L[0].thin && !L[1].thin && !(p.wall && q.wall) && apart(p, q) <= 8; }).sort((a, b) => apart(b, n) - apart(a, n))[0]; };
    return first((l) => !l.second && !now.has(l)) || first((l) => now.has(l) && l.t0 < from) || first((l) => l.second) || thin() || null;
  }
  function lay(z, h, x, y) {
    if (h.hand < 1 || h.lights.filter((l) => l.hold).length > 13) neaten(z, h, HG.chain(h)); if (h.hand < 1) { const l = spare(h); if (!l) return; takeOut(h, l); h.hand++; h.back.push({ x: l.x, y: l.y, t: h.t }); }
    h.hand--; const n = { x, y, t0: h.t }; h.lights.push(n); if (h.last && apart(h.last, n) <= HG.GAP + 1.2) join(h, h.last, n);
    for (const [a, b] of [[x, Y0 - 1], [x, Y1 + 1], [X0 - 1, y], [X1 + 1, y]]) if (apart(n, { x: a, y: b }) <= HG.GAP + 1.1) join(h, n, { wall: true, x: a, y: b });
    // and to another line close by, once, where they meet: not rung after rung while it runs alongside
    const beside = (m) => h.lights.concat(h.spines).filter((l) => l !== n && l !== m && l !== h.last && !linesOf(h, m).some((q) => other(q, m) === l) && !(h.last && linesOf(h, h.last).some((q) => !q.b.wall && other(q, h.last) === l && l.t0 > h.t - 1.5))).sort((a, b) => apart(a, m) - apart(b, m))[0];
    const near = beside(n), d = near ? apart(near, n) : 99, was = h.last && beside(h.last); if (d <= HG.GAP + 0.2 && !(was && apart(was, h.last) <= d + 1)) join(h, n, near);
    h.last = n; survey(z, h, true);
    if (h.st === 'sleep' && Math.abs(x - X0 - (h.bx + 7)) < 22) wake(z, h);   // it smells them
  }
  G.on('step', (z, x, y) => {
    const h = S(z); if (!h || z.id !== 'tw_farhill' || h.over) return; if (!inside(x, y)) { h.steps = 0; h.last = null; h.at = null; return; } const gone = h.at ? apart(h.at, { x, y }) : 1; h.at = { x, y };
    const l = lightAt(h, x, y); if (l && l.hold) { h.steps = 0; h.last = l; return; }   // the line it's up against stays where it is, and what you lay next is tied to it
    if (l) { takeOut(h, l); h.hand++; h.steps = 0; h.last = null; survey(z, h); return; }
    const rim = (x < X0 + 2 || x > X1 - 2 || y < Y0 + 2 || y > Y1 - 2) && !h.lights.some((q) => apart(q, { x, y }) < HG.GAP - 0.5);   // a line always starts and ends at the wall
    h.steps += gone; if (h.lines.some((q) => q.hold && q.cells.some((c) => c.x === x && c.y === y))) return; /* there's a line there already */ if (h.steps < HG.GAP - 0.05 && h.laid && !rim) return; h.steps = 0; h.laid = true; lay(z, h, x, y);
  });

  // whose ground is whose: everything it can walk to without crossing a line. `hold` lines are the ones it's up against; `second` the ones behind those
  function flood(h, blocked) {
    const R = new Uint8Array(LONG * ROWS), q = []; const go = (x, y) => { if (!inside(x, y)) return; const i = at(x, y); if (R[i] || blocked[i]) return; R[i] = 1; q.push(i); };
    for (let y = 3; y < BH; y++) for (let x = 1; x < BW - 1; x++) go(Math.round(h.bx) + X0 + x, Math.round(h.by) + Y0 + y);
    for (let k = 0; k < q.length; k++) { const x = q[k] % LONG + X0, y = Math.floor(q[k] / LONG) + Y0; go(x + 1, y); go(x - 1, y); go(x, y + 1); go(x, y - 1); }
    R.n = q.length;
    // a pocket too small for anything, between two lines: on your side if a line of it has your ground behind it, else on its own, so a loop
    // of loose lights isn't taken for a fence
    const M = new Int16Array(LONG * ROWS), small = []; let id = 0; const DD = [[1, 0], [-1, 0], [0, 1], [0, -1]], near = (m, d, f) => { const x = m % LONG, y = Math.floor(m / LONG); for (const [i, j] of d) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < LONG && b < ROWS) f(b * LONG + a); } };
    for (let s = 0; s < M.length; s++) { if (R[s] || blocked[s] || M[s]) continue; const c = [s]; M[s] = ++id; for (let k = 0; k < c.length; k++) near(c[k], DD, (m) => { if (!R[m] && !blocked[m] && !M[m]) { M[m] = id; c.push(m); } }); if (c.length < HG.POCKET) small.push(c); }
    for (const c of small) for (const m of c) M[m] = -1;
    for (let more = small.length > 0; more;) { more = false; for (const c of small) { if (M[c[0]] !== -1) continue; let yours = false; for (const m of c) near(m, DD, (q) => { if (blocked[q]) near(q, DD, (o) => { if (M[o] > 0) yours = true; }); }); if (yours) { for (const m of c) M[m] = 1; more = true; } } }
    for (const c of small) if (M[c[0]] === -1) { for (const m of c) R[m] = 2; R.n += c.length; }
    return R;
  }
  function survey(z, h, laid) {
    const B = new Uint8Array(LONG * ROWS), put = (B, l) => { for (const c of l.cells) if (inside(c.x, c.y)) B[at(c.x, c.y)] = 1; }, nodes = (B) => { for (const n of h.lights.concat(h.spines)) B[at(n.x, n.y)] = 1; };
    for (const l of h.lines) put(B, l); nodes(B); const was = h.area, R = flood(h, B);
    const edge = (R, B, l) => { let a = false, b = false; for (const c of l.cells.concat(l.a, l.b.wall ? [] : l.b)) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x = c.x + i, y = c.y + j; if (!inside(x, y) || B[at(x, y)]) continue; if (R[at(x, y)]) a = true; else b = true; } return a && b; };
    for (const l of h.lines) { l.hold = edge(R, B, l); l.second = false; }
    const B2 = new Uint8Array(LONG * ROWS), rest = h.lines.filter((l) => !l.hold); for (const l of rest) put(B2, l); const kept = new Set(rest.flatMap((l) => [l.a, l.b])); for (const n of kept) if (!n.wall) B2[at(n.x, n.y)] = 1;
    if (rest.length !== h.lines.length) { const R2 = flood(h, B2); for (const l of rest) l.second = edge(R2, B2, l); }
    for (const n of h.lights) { const L = linesOf(h, n); n.hold = L.some((l) => l.hold); n.second = !n.hold && L.some((l) => l.second); }
    if (laid && was - R.n > 40) h.R1 = h.R;   // what it had before this line: the light runs out over that and nothing else
    h.R = R; h.area = R.n; h.wall = B; h.no = B2; h.aim = h.aim && h.lights.includes(h.aim) && h.aim.hold ? h.aim : null; h.map++;
    if (laid && was - R.n > 40) closed(z, h, was - R.n); else if (R.n - was > 40) { say('through: it has', Math.round(R.n / ROWS), 'columns'); if (h.on && !h.over && R.n - was > 12 * ROWS) W.log(R.n > FULL - 6 * ROWS ? 'The hedgehog gets through your last line and takes back the whole meadow.' : 'The hedgehog gets through your line and takes back the ground up to the next one.', 'c-bad'); }
  }
  function closed(z, h, took) {
    h.shut = { t: h.t, x: h.last.x, y: h.last.y }; const cols = took / ROWS; say('fenced', cols.toFixed(1), 'columns; it has', (h.area / ROWS).toFixed(1)); h.give = HG.SHOVE;
    neaten(z, h); if (h.st === 'sleep') wake(z, h); if (h.area < h.least - HG.CAP * ROWS) { h.much = true; return; }   /* ground it has lost to you before doesn't count: a line that broke can be laid again */ if (h.area < h.least) h.next = Math.max(h.next, 1.5);
  }
  // a line has just closed: whatever it doesn't need (the run up to it, a loop, a second thickness) goes back to you. The line before it stays
  // Bits and pieces laid against a line grow into a tangle that all holds, and leaves nothing in your hands: so first it's cut back to the
  // fewest lights that still go from the top wall to the bottom one, if that gives it no more than TIDY columns
  function fewest(h) {
    const side = (l) => (l.b.wall ? (l.b.y < Y0 ? 1 : l.b.y > Y1 ? 2 : 0) : 0), L = h.lines.filter((l) => l.hold), from = new Map(), q = []; for (const l of L) if (side(l) === 1 && !from.has(l.a)) { from.set(l.a, l); q.push(l.a); }
    for (let k = 0; k < q.length; k++) { const n = q[k], M = linesOf(h, n).filter((l) => l.hold), end = M.find((l) => side(l) === 2); if (end) { const P = new Set([end]); for (let m = n; m;) { const l = from.get(m); P.add(l); m = l.b.wall ? null : other(l, m); } return P; } for (const l of M) if (!l.b.wall) { const o = other(l, n); if (!from.has(o)) { from.set(o, l); q.push(o); } } }
    return null;
  }
  function neaten(z, h, keep) {
    const kept = new Set(h.lines), still = () => { const B = new Uint8Array(LONG * ROWS); for (const l of kept) { for (const c of l.cells) if (inside(c.x, c.y)) B[at(c.x, c.y)] = 1; B[at(l.a.x, l.a.y)] = 1; if (!l.b.wall) B[at(l.b.x, l.b.y)] = 1; } return flood(h, B).n; };
    const n = still(), P = fewest(h); if (P) { const was = [...kept]; for (const l of was) if (l.hold && !P.has(l) && !(keep && (keep.has(l.a) || keep.has(l.b)))) kept.delete(l); if (still() > n + HG.TIDY * ROWS) for (const l of was) kept.add(l); }
    const n1 = still(); for (const l of [...kept].filter((q) => !q.second && !(keep && (keep.has(q.a) || keep.has(q.b)))).sort((a, b) => a.hold - b.hold || a.t0 - b.t0)) { kept.delete(l); if (still() > n1 + HG.POCKET) kept.add(l); }
    const used = new Set([...kept].flatMap((l) => [l.a, l.b])); h.lines = [...kept]; const go = h.lights.filter((l) => !used.has(l) && l !== h.last && !(keep && keep.has(l))); h.lights = h.lights.filter((l) => !go.includes(l)); for (const l of go) { h.hand++; h.back.push({ x: l.x, y: l.y, t: h.t }); } survey(z, h);
  }
  const stage = (h) => (h.least > FULL * HG.STAGES[0] ? 0 : h.least > FULL * HG.STAGES[1] ? 1 : 2);
  function settle(z, h) { if (h.much || h.area >= h.least) return; const s = stage(h); h.least = h.area; if (stage(h) !== s) { say('stage', stage(h) + 1); } }   // ground it has come up against a line for counts as lost

  // ---------------------------------------------------------------- where it is and what it can walk through
  const box = (h, bx, by) => ({ x: Math.round(bx == null ? h.bx : bx) + X0, y: Math.round(by == null ? h.by : by) + Y0 });
  const inBox = (b, x, y, m = 0) => x >= b.x - m && x < b.x + BW + m && y >= b.y - m && y < b.y + BH + m;
  const holding = (h) => { if (h.hm === h.map) return h.hc; const C = []; for (const l of h.lines) if (l.hold) { for (const c of l.cells) C.push(c); C.push(l.a); if (!l.b.wall) C.push(l.b); } h.hm = h.map; return (h.hc = C); };
  const fits = (h, bx, by) => { bx = Math.round(bx); by = Math.round(by); if (bx < 0 || by < 0 || bx > LONG - BW || by > ROWS - BH) return false; const b = box(h, bx, by); return !holding(h).some((c) => c.x > b.x && c.x < b.x + BW - 1 && c.y > b.y + 2 && c.y < b.y + BH); };   // its back can lean out over a line, its feet can't cross it
  const nose = (h) => { const b = box(h), far = h.st === 'eat' ? 2 : 0; return { x: h.face < 0 ? b.x - far : b.x + BW - 1 + far, y: b.y + HG.NOSE }; };
  // What a blow gets through to: its nose; and anywhere it looks soft, because that's what people hit (a blind player spent half an hour on the
  // bare skin and the belly, and every blow slid off). Its face and its bare skin while it's walking, all of it while it's lying down to eat with
  // its spines flat, its belly while it's standing up. Nothing while it's rolled up, rolling or bristling
  HG.open = (h, x, y) => { if (HG.soft(h, x, y)) return true; const k = HG.fx.at(h.e, x, y); return h.st === 'eat' ? !!k : h.st === 'come' || h.st === 'spent' ? k === 'face' || k === 'bare' : h.st === 'stand' ? k === 'belly' || k === 'face' || k === 'bare' : false; };
  HG.nose = nose; HG.soft = (h, x, y) => { const n = nose(h), d = (x - n.x) * -h.face; return (h.st === 'come' || h.st === 'eat') && y === n.y && d >= 0 && d <= (h.st === 'eat' ? 2 : 1); };
  function tread(z, h) {   // whatever isn't a line that holds goes under its feet, and the beetles bring those lights back to you
    const b = box(h), under = h.lights.filter((l) => !l.hold && inBox(b, l.x, l.y)); let cut = false;
    for (const l of under) { takeOut(h, l); h.hand++; h.back.push({ x: l.x, y: l.y, t: h.t }); } const n = h.lines.length; h.lines = h.lines.filter((l) => l.hold || !l.cells.some((c) => inBox(b, c.x, c.y))); cut = n !== h.lines.length;
    if (under.length || cut) survey(z, h);
  }
  function move(z, h, dx, dy) {   // along x, then y, as far as it can; true if it got anywhere
    let any = false; const x0 = h.bx, y0 = h.by; if (dx && fits(h, h.bx + dx, h.by)) { h.bx = clamp(h.bx + dx, 0, LONG - BW); any = true; } if (dy && fits(h, h.bx, h.by + dy)) { h.by = clamp(h.by + dy, 0, ROWS - BH); any = true; }
    if (Math.round(x0) !== Math.round(h.bx) || Math.round(y0) !== Math.round(h.by)) { h.step++; tread(z, h); } return any && (Math.abs(h.bx - x0) + Math.abs(h.by - y0) > 1e-6);
  }
  // it never walks through you and never hurts you by touching: you're nudged along
  function nudge(z, e, h) {
    const p = z.player; e.solid = h.st !== 'fall' && h.st !== 'roll'; if (!e.solid || !W.occupies(e, p.x, p.y)) return;
    for (let r = 1; r <= 9; r++) { const C = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) C.push([i, j]); C.sort((a, b) => Math.hypot(a[0], a[1] * AS) - Math.hypot(b[0], b[1] * AS));
      const to = C.find(([i, j]) => z.inside(p.x + i, p.y + j) && !z.blocked(p.x + i, p.y + j) && !W.occupies(e, p.x + i, p.y + j)); if (to) { p.x += to[0]; p.y += to[1]; G.state.pos = { x: p.x, y: p.y }; z.losKey = ''; return; } }
    e.solid = false;
  }

  // ---------------------------------------------------------------- what it does
  const set = (h, st) => { h.st = st; h.s = 0; }, pick = (a, b) => a + Math.random() * (b - a), again = (h) => { h.next = pick(...HG.EVERY) * (1 - 0.12 * stage(h)); };
  // penned in so tightly that the next blow is the last: said once each time it comes to that
  function cornered(h) { const now = h.on && !h.over && h.area <= HG.WIN * ROWS && !h.much; if (now && !h.corner) W.log('The hedgehog hasn\'t got room to turn round in there. One more hit on the nose and it\'ll give up.', 'c-good'); h.corner = now; }
  function wake(z, h) { if (h.st !== 'sleep') return; set(h, 'wake'); h.on = true; again(h); say('wakes; kit', far().hogKit, 'lights', h.hand + out(h)); }
  const mine = (z, h) => inside(z.player.x, z.player.y) && !!h.R[at(z.player.x, z.player.y)];
  // the light it goes for: one its nose can get at with all of it on its own side. The middle of a line at first, later the end that's furthest from you
  function seek(z, h) {
    const p = z.player, C = []; for (const l of h.lights) { if (!l.hold) continue; const by = clamp(l.y - Y0 - HG.NOSE, 0, ROWS - BH); if (Math.abs(by + HG.NOSE + Y0 - l.y) > 1) continue;
      for (const f of [-1, 1]) for (const g of [1, 2, 3]) { const bx = f < 0 ? l.x - X0 + g : l.x - X0 - g - BW + 1; if (!fits(h, bx, by) || !h.R[at(clamp(bx + X0 + 7, X0, X1), by + Y0 + 4)]) continue; C.push({ l, f, bx, by, w: stage(h) ? -Math.hypot(l.x - p.x, (l.y - p.y) * AS) : Math.abs(l.y - Y0 - ROWS / 2) + Math.abs(bx - h.bx) * 0.05 }); break; } }
    C.sort((a, b) => a.w - b.w); return C[0] || null;
  }
  function walkTo(z, h, bx, by, dt, v) {
    const dx = bx - h.bx, dy = by - h.by, sx = Math.min(Math.abs(dx), HG.SPEED * v * dt) * Math.sign(dx), sy = Math.min(Math.abs(dy), HG.UP * v * dt) * Math.sign(dy); if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3) return true;
    if (!move(z, h, sx, sy)) h.stuck += dt; else h.stuck = Math.max(0, h.stuck - dt); return false;
  }
  function choose(z, h) {   // never the same thing twice running unless there's nothing else to do
    const p = z.player, b = box(h), dx = Math.max(b.x - p.x, 0, p.x - b.x - BW + 1), dy = Math.max(b.y - p.y, 0, p.y - b.y - BH + 1), can = []; if (dx <= HG.BRISTLE.dx && dy <= HG.BRISTLE.dy) can.push('bristle'); if (dx > 3 || dy > 6) can.push('roll'); if (!can.length) can.push('bristle');
    const L = can.filter((m) => m !== h.did); const m = (L.length ? L : can)[Math.floor(Math.random() * (L.length || can.length))]; h.did = m; again(h); m === 'roll' ? startRoll(z, h, HG.ROLL.warn, stage(h) === 2 ? 1 : 0) : startBristle(z, h);
  }
  // The road goes out through the walls: a blow that gets as far as a gateway comes GATE columns into it
  const gate = (x, y) => y >= Y0 + HG.ROAD && y < Y0 + HG.ROAD + 4 && ((x < X0 && x >= X0 - HG.GATE) || (x > X1 && x <= X1 + HG.GATE));
  const cellsOf = (list) => { const M = new Map(); for (const c of list) if (inside(c.x, c.y) || gate(c.x, c.y)) M.set(c.x + ',' + c.y, c); return [...M.values()]; };
  // What a blow is going to hit is lit first, and nothing else is ever hit: everywhere you could be standing, so not the cells its body is drawn on
  const mark = (z, h, cells, warn, color, opts) => { HG.fx.dress(z, h.e, h); const lit = cells.filter((c) => !W.occupies(h.e, c.x, c.y)); h.lit = new Set(lit.map((c) => c.x + ',' + c.y)); z.telegraph(lit, warn, () => {}, color, opts); }, caught = (h, p) => h.lit.has(p.x + ',' + p.y);
  const hurt = (z, h, share, name, more) => { const K = KIT[far().hogKit]; say('hits you:', name, 'at', z.player.x, z.player.y, 'it', Math.round(h.bx) + X0, Math.round(h.by) + Y0); return RL.hurt(z, Object.assign({ raw: Math.round(K.def + K.hp * share), name, by: h.e, heavy: true }, more)); };
  function startRoll(z, h, warn, more) {   // a ball, straight at where you are, as far as a wall or a line that holds
    const p = z.player, b = box(h), dx = p.x - (b.x + 7), dy = p.y - (b.y + 4), s = Math.sign(dx) || h.face, slope = clamp(dy / (Math.abs(dx) || 1), -0.35, 0.35), path = []; h.face = s;
    for (let k = 1; k < LONG; k++) { const by = clamp(h.by + slope * k, 0, ROWS - BH); if (!fits(h, h.bx + s * k, by)) break; path.push({ bx: h.bx + s * k, by }); }
    set(h, 'coil'); h.roll = { path, at: 0, hit: false, more, warn }; const C = []; for (const q of path) { const o = box(h, q.bx, q.by); for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) C.push({ x: o.x + x, y: o.y + y }); }
    const end = path.length ? path[path.length - 1] : { bx: h.bx, by: h.by }, o = box(h, end.bx, end.by); if (end.bx <= 0 || end.bx >= LONG - BW) for (let y = 0; y < BH; y++) for (let k = 1; k <= HG.GATE; k++) C.push({ x: s < 0 ? o.x - k : o.x + BW - 1 + k, y: o.y + y });   // against a wall it bursts out into the gateway
    h.lane = cellsOf(C); mark(z, h, h.lane, warn, null, { style: 'lane' });
  }
  function startBristle(z, h) {
    set(h, 'swell'); const b = box(h), Q = HG.BRISTLE, C = []; for (let y = -Q.dy; y < BH + Q.dy; y++) for (let x = -Q.dx; x < BW + Q.dx; x++) { const ox = Math.max(-x, 0, x - BW + 1) / Q.dx, oy = Math.max(-y, 0, y - BH + 1) / Q.dy; if (ox * ox + oy * oy <= 1.15) C.push({ x: b.x + x, y: b.y + y }); }
    h.ring = cellsOf(C); mark(z, h, h.ring, Q.warn, '#d8a070');
  }
  function burst(z, h) {
    const p = z.player, b = box(h), Q = HG.BRISTLE; set(h, 'spent'); h.burst = h.t; if (caught(h, p)) hurt(z, h, HG.HURT.bristle, 'a hedgehog\'s spines', { knock: 2 });
    let left = Q.spines; for (let k = 0; k < 60 && left; k++) { const a = Math.random() * 6.28, x = Math.round(b.x + 7 + Math.cos(a) * (7 + Q.dx - 1)), y = Math.round(b.y + 4 + Math.sin(a) * (4 + Q.dy - 1)); if (!inside(x, y) || inBox(b, x, y) || lightAt(h, x, y) || h.spines.some((s) => cheb(s, { x, y }) < 4)) continue; plant(z, h, x, y); left--; }
    survey(z, h);
  }
  function plant(z, h, x, y) { const n = { spine: true, x, y, until: h.t + HG.BRISTLE.last, t0: h.t }; h.spines.push(n); const l = h.lines.find((q) => q.cells.some((c) => cheb(c, n) <= 1)); if (l) { h.lines.splice(h.lines.indexOf(l), 1); join(h, l.a, n); join(h, l.b, n); } }
  function startStand(z, h, why) {   // up on its back legs, a look over, and down on the other side of the line that's nearest
    const b = box(h), c = { x: b.x + 7, y: b.y + 4 }, L = holding(h).slice(); if (!L.length) { h.much = false; return; }
    const gap = (q) => Math.max(Math.max(b.x - q.x, q.x - b.x - BW + 1, 0), Math.max(b.y - q.y, q.y - b.y - BH + 1, 0) * AS); L.sort((p, q) => gap(p) - gap(q)); let to = null;
    for (const q of L) { const gx = Math.max(b.x - q.x, q.x - b.x - BW + 1), gy = Math.max(b.y - q.y, q.y - b.y - BH + 1) * AS; let bx = h.bx, by = h.by; if (gx >= gy) bx = q.x - X0 + (q.x < c.x ? -5 : -8); else by = q.y - Y0 + (q.y < c.y ? -3 : -4); bx = clamp(bx, 0, LONG - BW); by = clamp(by, 0, ROWS - BH); if (inBox(box(h, bx, by), q.x, q.y)) { to = { bx, by }; if (q.x !== c.x) h.face = Math.sign(q.x - c.x); break; } }
    if (!to) { h.much = false; return; } set(h, 'stand'); h.stuck = 0; h.much = false; h.did = 'stand'; h.to = to; h.from = { bx: h.bx, by: h.by }; again(h); say('stands up to look over:', why); const o = box(h, to.bx, to.by), C = []; for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) C.push({ x: o.x + x, y: o.y + y }); h.under = cellsOf(C);
    mark(z, h, h.under, HG.STAND.warn, null, { style: 'shadow' });   // coming down, the shadow is in works-hedgehog-fx.js, under it
  }
  function land(z, h) {
    h.bx = h.to.bx; h.by = h.to.by; const b = box(h), p = z.player; for (const l of h.lights.filter((q) => inBox(b, q.x, q.y))) { takeOut(h, l); h.hand++; h.back.push({ x: l.x, y: l.y, t: h.t }); } h.lines = h.lines.filter((l) => !l.cells.some((c) => inBox(b, c.x, c.y))); survey(z, h);
    if (caught(h, p)) hurt(z, h, HG.HURT.drop, 'a hedgehog coming down', { knock: 3, down: 0.6 }); set(h, 'spent'); HG.fx.thud(z, h); h.give = HG.SHOVE;
  }
  const refit = (z, h) => { if (h.much) { startStand(z, h, 'too much at once'); return true; } if (h.stuck > 1.4) { h.stuck = 0; startStand(z, h, 'no way round'); return true; } return false; };
  const MIND = {
    sleep() {}, wake(z, h) { if (h.s > 1.3) set(h, 'come'); },
    come(z, h, dt) {
      const p = z.player, v = 1 + 0.12 * stage(h); if (h.shy > 0) { h.shy -= dt; return; } if (refit(z, h)) return; if (h.next <= 0) return choose(z, h);
      // a light lying loose where its nose goes is a mouthful on the way
      const n = nose(h), l = h.lights.find((q) => !q.hold && cheb(q, n) <= 2); if (l) { swallow(z, h, l); h.shy = 0.3; return; }
      if (!mine(z, h)) { const a = seek(z, h); if (a) { h.aim = a.l; h.face = a.f; if (walkTo(z, h, a.bx, a.by, dt, v)) { set(h, 'eat'); h.give = HG.SHOVE; h.stuck = 0; settle(z, h); } return; } if (holding(h).length && h.area > HG.WIN * 1.4 * ROWS) { h.stuck += dt; return; } }   // in its last pen it comes as near you as it can instead
      const s = p.x < h.bx + X0 + 7 ? -1 : 1, c = p.x - X0, mid = c >= h.bx && c < h.bx + BW; if (!mid) h.face = s; const bx = clamp(mid ? h.bx : s < 0 ? c + 1 : c - BW, 0, LONG - BW), by = clamp(p.y - Y0 - HG.NOSE, 0, ROWS - BH); const x0 = h.bx; walkTo(z, h, bx, by, dt, v); h.stuck = 0; h.give = Math.min(HG.SHOVE, h.give + Math.max(0, (h.bx - x0) * h.face));
    },
    eat(z, h, dt) {
      if (refit(z, h)) return; if (!h.aim || !h.aim.hold) { const n = nose(h), l = h.lights.filter((q) => q.hold && Math.abs(q.x - n.x) <= 3 && Math.abs(q.y - n.y) <= 3).sort((a, b) => cheb(a, n) - cheb(b, n))[0]; if (!l) return set(h, 'come'); h.aim = l; h.s = 0; }
      if (h.s >= HG.EAT) { const l = h.aim; h.aim = null; h.s = 0; swallow(z, h, l); }
    },
    curl(z, h, dt) { const s = h.sl; if (s && s.left > 0) { const d = Math.min(s.left, dt * 55); if (!move(z, h, s.dx * d, 0)) s.left = 0; else s.left -= d; } if (h.s >= h.tuck) { if (h.next <= 0 && !h.much) choose(z, h); else set(h, 'come'); } },
    coil(z, h) { if (h.s >= h.roll.warn) { set(h, 'roll'); HG.fx.track(z, h); } },
    roll(z, h, dt) {
      const r = h.roll, p = z.player; r.at += dt * HG.ROLL.speed; let stop = false; for (let k = r.done || 0; k < Math.min(r.at, r.path.length); k++) { const q = r.path[k]; if (!fits(h, q.bx, q.by)) { stop = true; break; } h.bx = q.bx; h.by = q.by; r.done = k + 1; tread(z, h); if (!r.hit && caught(h, p) && inBox(box(h), p.x, p.y)) { const c = box(h); r.hit = true; hurt(z, h, HG.HURT.roll, 'a hedgehog, rolled up', { knock: { dx: 0, dy: p.y < c.y + 4 ? -1 : 1, n: 3 } }); } }
      if (!stop && r.at < r.path.length) return; HG.fx.bump(z, h); if (!stop && !r.hit && gate(p.x, p.y) && caught(h, p)) hurt(z, h, HG.HURT.roll, 'a hedgehog, rolled up', { knock: 3 }); const b = box(h), l = h.lights.filter((q) => q.hold && inBox(b, q.x, q.y, 2)).sort((a, c) => Math.abs(a.y - b.y - 4) - Math.abs(c.y - b.y - 4))[0]; if (l) { takeOut(h, l); h.hand++; h.back.push({ x: l.x, y: l.y, t: h.t }); survey(z, h); }   // it knocks one out of the line it hits
      h.give = HG.SHOVE; if (r.more) return startRoll(z, h, HG.ROLL.again, r.more - 1); set(h, 'spent');
    },
    swell(z, h) { if (h.s >= HG.BRISTLE.warn) burst(z, h); },
    spent(z, h) { if (h.s >= 0.7) set(h, 'come'); },
    stand(z, h) { if (h.s >= HG.STAND.warn) set(h, 'fall'); },
    fall(z, h) { const k = Math.min(1, h.s / HG.STAND.fall); h.bx = h.from.bx + (h.to.bx - h.from.bx) * k; h.by = h.from.by + (h.to.by - h.from.by) * k; if (k >= 1) land(z, h); },
    end(z, h, dt) {   // off the road, round and round once, and down
      const B = HG.BED; if (h.leg === 0) { if (h.s > 1.2) { h.leg = 1; h.s = 0; h.v = Math.max(1.6, Math.max(Math.abs(B.bx - h.bx) / HG.SPEED, Math.abs(B.by - h.by) / HG.UP) / 5); } return; }
      if (h.leg === 1) { h.face = Math.abs(B.bx - h.bx) < 1 ? -1 : Math.sign(B.bx - h.bx); if (walkTo(z, h, B.bx, B.by, dt, h.v) || h.s > 9) { h.bx = B.bx; h.by = B.by; h.leg = 2; h.s = 0; h.face = -1; } return; }
      if (h.leg === 2 && h.s > 1.2) { h.leg = 3; h.s = 0; W.log('The hedgehog goes back to sleep beside the road.', 'c-good'); }
    },
  };
  function swallow(z, h, l) { HG.fx.gulp(z, h, l); takeOut(h, l); h.ate = h.t; h.eaten++; survey(z, h); }

  function struck(e, amount, o, z) {
    const h = S(z); e.engaged = false; if (!h || h.over) return 0; const q = o && o.at; if (!q || (o.src && o.src !== 'melee' && o.src !== 'spell')) return 0;   // only what you aim at it yourself: a wisp in a bottle or a poison doesn't count
    if (h.st === 'sleep') { wake(z, h); HG.fx.clink(z, q); return 0; }
    if (!HG.open(h, q.x, q.y)) {
      HG.fx.clink(z, q); const up = ['curl', 'coil', 'roll', 'swell'].includes(h.st); if (h.t - (h.told || -9) > 2.5) { h.told = h.t; const n = up ? 0 : (h.slid = (h.slid || 0) + 1); W.log(h.st === 'swell' ? 'All the hedgehog\'s spines are standing up, and your blow goes CLINK.' : up ? 'The hedgehog is rolled up, so you only hit spines.' : n < 3 ? 'Your blow slides off the hedgehog\'s spines.' : 'Your blow slides off the hedgehog\'s spines, which stop at its ears.', 'muted'); if (n === 3) G.discover('n_hedgehog'); }
      return 0;
    }
    e.took = Math.min(amount, 60); e.hitT = 0.14; h.blows++; if (h.blows === 1) W.log('That hurt the hedgehog. It squeaks, slides back and rolls itself up.', 'c-good'); h.vain = holding(h).length ? 0 : (h.vain || 0) + 1; if (h.vain && h.vain % 3 === 0) W.log(h.vain === 3 ? 'The hedgehog slides back, uncurls and walks straight back over the same grass.' : 'The hedgehog walks straight back again, because there\'s nothing in its way.', 'muted');   // hitting it and not laying anything gets nowhere: it has to say so
    if (h.area <= HG.WIN * ROWS && !h.much) return finish(z, h);
    const d = Math.min(HG.SHOVE, h.give); h.give -= d; h.tuck = d < 4 ? 1.2 : HG.CURL; /* further than a body's length from the last line it digs its feet in */ settle(z, h); HG.fx.ouch(z, h, d); set(h, 'curl'); h.sl = { dx: -h.face, left: d }; h.aim = null; h.stuck = 0; return 0;
  }
  function finish(z, h) {
    const f = far(); f.hog = true; G.save(); h.over = true; h.on = false; say('beaten in', h.t.toFixed(1), 's,', h.blows, 'blows,', h.eaten, 'lights eaten'); if (G.ui.holdFinds) G.ui.holdFinds(9000);
    W.log('The hedgehog sneezes, sits down in the grass and looks at all the lights.', 'c-ff'); HG.fx.ouch(z, h, 3); h.lines = []; h.spines = []; h.home = h.lights.map((l) => ({ x: l.x, y: l.y })); h.lights = []; h.t1 = h.t; set(h, 'end'); h.leg = 0; survey(z, h); z.combatT = 0; z.telegraphs.length = 0; return 0;
  }

  G.registerEnemy({
    id: 'whedgehog', name: 'the hedgehog', glyph: 'n', color: '#b89468', hp: 100, atk: 0, attackSpeed: 0.01, speed: 1, sight: 0, boss: true, unique: false, dayOk: true, noReel: true, music: 'boss', drops: {},
    sprite: [' '], spriteAnchor: { x: 0, y: 0 }, footprint: true, spriteWhole: true, spriteOnly: true, spriteAlways: true, desc: 'A hedgehog the size of a barn. It eats beetles, and it\'s lying right across their road.',
    onDamage: struck, onFlash(e, z) { const h = S(z); if (!h || h.over || h.st !== 'come') return null; if (h.t < h.blind) return 'seen'; h.shy = 0.8; h.blind = h.t + 9; return 'dazed'; },
    ai(e, z, dt) { e.engaged = false; },
  });

  // ---------------------------------------------------------------- every frame, in or out of its sight
  const START = { x: X0 - 1, y: Y0 + HG.ROAD + 1 };
  function frame(z, dt) {
    const h = S(z); if (!h || z.dying) return; h.t += dt; h.s += dt; const e = h.e, p = z.player;
    if (h.on) { z.combatT = Math.max(z.combatT, 1.5); for (const s of h.spines.slice()) if (h.t > s.until) { takeOut(h, s); survey(z, h); } }
    e.hp = clamp(Math.round(100 * (h.area - HG.WIN * ROWS) / (FULL - HG.WIN * ROWS)), 1, 100);   // its health is its ground
    if (!h.over) {   // beetles come up the road with two lights each while you've fewer than there could be
      if (total(h) < HG.LIGHTS && (h.rest += dt) > HG.REST) { h.rest = 0; h.coming.push({ x: START.x, y: START.y, n: Math.min(HG.EACH, HG.LIGHTS - total(h)) }); }
      for (const c of h.coming.slice()) { const dx = p.x - c.x, dy = (p.y - c.y) * AS, d = Math.hypot(dx, dy), m = dt * 42; if (d <= m + 2) { h.coming.splice(h.coming.indexOf(c), 1); h.hand += c.n; h.got = h.t; } else { c.x += dx / d * m; c.y += dy / d * m / AS; } }
    }
    cornered(h); if (h.over) z.combatT = 0;
    if (h.on && h.st !== 'eat') h.next -= dt; MIND[h.st](z, h, dt); HG.fx.dress(z, e, h); nudge(z, e, h);
  }
  // flashed while it's busy: it says so, or the engine says that nothing here minds the light
  G.on('flash', (z) => { const h = z && z.id === 'tw_farhill' && S(z); if (h && h.on && !h.over && h.st !== 'come') W.log(h.st === 'eat' ? 'The hedgehog is too busy chewing to notice the flash.' : 'The hedgehog has its eyes shut and doesn\'t see the flash.', 'muted'); });
  G.registerNote({ id: 'n_hedgehog', cat: 'creatures', title: 'the hedgehog', text: () => 'A hedgehog the size of a barn. I found it asleep across the old road to the dark roof. It eats beetles, and the lights they put down behind me.\n\nIt won\'t walk through a line of lights that goes from one wall to another, so it lies down and eats its way through. ' + (HG.far().hog ? 'It sleeps beside the road now, with a lamp on its nose.' : 'When I hit it on the nose it backs away and curls up. If there\'s a line in front of it by the time it uncurls, that ground stays mine.') });
  function kitNow() { const f = G.state.flags; if (!f.twLichDead) return 'lich'; if (f.twGiantDead) return 'castle'; const n = ['twUrghastDead', 'twHydraDead', 'twQueenDead'].filter((k) => f[k]).length; return ['branch', 'branch2', 'branch3', 'high'][n]; }
  function begin(z) {
    const f = far(); if (!f.hogKit) { f.hogKit = kitNow(); say('met at', f.hogKit); }
    const e = z.spawn({ kind: 'enemy', enemy: 'whedgehog', id: 'hh_hog', x: X0 + HG.ASLEEP.bx + 7, y: Y0 + HG.ASLEEP.by + 4 });
    const h = z._h = { e, t: 0, s: 0, st: 'sleep', on: false, over: false, face: -1, bx: HG.ASLEEP.bx, by: HG.ASLEEP.by, give: HG.SHOVE, lights: [], lines: [], spines: [], coming: [], back: [], hand: Math.min(HG.LIGHTS, f.up * HG.EACH), rest: HG.REST - 1, steps: 0, last: null, area: FULL, least: FULL, next: 9, stuck: 0, shy: 0, map: 0, step: 0, blows: 0, eaten: 0, blind: 0, trail: [] };
    survey(z, h); HG.fx.dress(z, e, h); nudge(z, e, h); HG.fx.show(z, h);
  }
  function quiet(z) { z.spawn({ kind: 'thing', id: 'hh_asleep', x: X0 + HG.BED.bx + 7, y: Y0 + HG.BED.by + 4, glyph: 'n', color: '#b89468', name: 'the hedgehog', solid: true, footprint: true, spriteWhole: true, spriteOnly: true, sprite: [' '], desc: 'The hedgehog is asleep with a lamp on its nose, which goes up and down as it breathes.', verb: () => 'look', onBump() { W.log('The hedgehog breathes out and flattens the grass for a yard in front of it.', 'muted'); } }); HG.fx.rest(z); }

  // ---------------------------------------------------------------- the place
  const ZW = LONG + 40, ZH = ROWS + 16, r0 = Y0 + HG.ROAD, map = (() => {
    const g = G.mapkit.grid(ZW, ZH, 'Y', 7), hash = fx.hash;
    for (let y = 0; y < ZH; y++) for (let x = 0; x < ZW; x++) { const d = Math.max(X0 - 2 - x, x - X1 - 2, Y0 - 2 - y, y - Y1 - 2), road = y >= r0 && y < r0 + 4; if (road) g.set(x, y, ':'); else if (d < 0) g.set(x, y, hash(x >> 2, y >> 1, 3) < 0.08 ? 'b' : hash(x >> 1, y, 5) < 0.1 ? 'f' : ','); else if ((x < X0 || x > X1) && Math.abs(y - r0 - 1.5) < 5 + hash(x >> 2, 1, 9) * 3) g.set(x, y, ','); }
    for (let y = Y0 - 1; y <= Y1 + 1; y++) for (let x = X0 - 1; x <= X1 + 1; x++) if (!inside(x, y) && !(y >= r0 && y < r0 + 4)) g.set(x, y, '%');
    return g.rows();
  })();
  const exits = (id, x, to, at, extra) => [0, 1, 2, 3].map((k) => Object.assign({ kind: 'exit', id: id + k, x, y: r0 + k, to, at, glyph: x ? '>' : '<', color: '#9a9ac0', name: x ? 'the road on, to the dark building' : 'the road down', requires: () => !!G.data.zones[to] && !!(G.data.zones[to].entries || {})[at] && (!x || far().hog), lockedText: () => (x && !far().hog ? 'It\'s dark up there, and the beetles won\'t carry their lights past the hedgehog.' : 'The road goes on, but there\'s nothing at the end of it yet.') }, extra));
  G.registerZone(Object.assign({
    id: 'tw_farhill', name: 'the walled meadow', scale: 3, map, legend: Object.assign({}, TWL.WOOD_LEGEND, {
      '%': { tile: '#', glyphs: '▒▓▒░', color: ['#5c5a70', '#545268', '#64627a'], name: 'a wall', desc: 'A wall of flat stones, bulging in the places where the hedgehog likes to lean on it.' },
      ':': { tile: '.', glyphs: '··.,', color: ['#8a7c78', '#7c706e'], name: 'the road', desc: 'The old road, worn down in the middle by thousands of small feet.' },
    }),
    spawn: { x: 10, y: r0 + 1 }, entries: { road: { x: 4, y: r0 + 1 }, shop: { x: ZW - 5, y: r0 + 1 } }, respawn: { x: 12, y: r0 + 1 },
    entities: exits('hh_down', 0, 'tw_far', 'top').concat(exits('hh_on', ZW - 1, 'tw_farshop', 'door')),
    onEnter(z) { z._h = null; if (far().hog) quiet(z); else { begin(z); W.logOnce('hog:in', 'The beetles stay close behind you with two lights each, and put them down wherever you walk.', 'c-acc'); } }, onFrame: frame,
    hudLine(z) { const h = S(z); return h && !h.over ? ['lights', h.hand + ' with you, ' + out(h) + ' down' + (h.on ? ' · its ground ' + Math.round(100 * h.area / FULL) + '%' : '')] : null; },
    camera(z) { const h = S(z), p = z.player; if (!h || h.over) return null; const want = clamp((h.bx + X0 + 7 - p.x) * 0.45, -30, 30); h.cam = h.cam == null ? want : h.cam + clamp(want - h.cam, -0.7, 0.7); return [Math.round(h.cam), 0]; },
    paint(z, v) { HG.fx.ground(z, S(z), v); },
  }, TWL.LIGHT));
  Object.assign(HG, { S, box, inside, FULL, stage, far, kitNow, survey, takeOut, lightAt, total, X1, Y1, holding, startRoll, startBristle, startStand, finish, mine });
})();
