// THE STRONGHOLD AND THE KNIGHTS: what they look like. Pictures only: where anybody is comes from hold-life.js and hold-boss.js.
// Moss green and brown. A ghost is an outline with no legs; only the one with the body is filled in, has legs and raises dust.
(function () {
  const W = G.world, AS = W.CELL_ASPECT, HD = G.hold, F = W.fx, P = HD.PLACE;
  const MOSS = [138, 196, 134], PALE = [206, 240, 196], STEEL = [226, 232, 214], DARK = [92, 104, 84], BRASS = [232, 184, 80], BLUE = [138, 176, 255], COLD = [150, 190, 220];
  const D = HD.draw = {};
  const lit = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  // ---------------------------------------------------------------- the knights
  const FLIP = { '/': '\\', '\\': '/', '[': ']', ']': '[', '(': ')', ')': '(', '<': '>', '>': '<', '{': '}', '}': '{' }, flip = (s) => Array.from(s).reverse().map((c) => FLIP[c] || c).join('');
  const GHOST = [' .^. ', '(:|:)', '(:::)', ' \' \' '], BIG = ['  .^.  ', ' (:|:) ', '(::V::)', '(:::::)', ' \' \' \' '];
  // seen: 0..1. low: rows it has sunk into the floor (more than 0) or still has to come down from the ceiling (less). big: in the hall
  D.ghost = (pen, x, y, o = {}) => {
    const { seen = 1, low = 0, t = 0, i = 0, big = false, weapon, face = 1 } = o, bob = Math.sin(t * 3 + i * 1.3) > 0.75 ? 1 : 0, A = big ? BIG : GHOST, hx = big ? 3 : 2, up = big ? 3 : 2, last = A.length - 1;
    A.forEach((row, j) => Array.from(row).forEach((ch, a) => {
      const Y = y - up + j + low; if (low > 0 && Y > y + 1.4) return; const inside = j < last && row.trim().length > a - row.search(/\S/) && a >= row.search(/\S/);
      if (inside) pen.mix(x - hx + a, Y, lit([84, 132, 88], j === 0 ? 1.2 : 1 - j * 0.09), (a === 0 || a === row.length - 1 ? 0.4 : 0.62) * seen, true);
      if (ch === ' ') return; pen.put(x - hx + a, Y, j === last && bob ? ',' : ch, lit(j === 0 ? PALE : ch === 'V' ? lit(PALE, 0.9) : MOSS, seen * (j === last ? 0.55 : 1.12)));
    }));
    if (big && weapon) D.weapon(pen, x, y, face, weapon, 'carry', lit(MOSS, 0.85 * seen), true);
  };
  // The one with the body: 11 x 7, anchor column 5, row 4. Glyphs, and under them what each cell is made of
  const KNIGHT = ['    ,^~~   ', '   /[==]\\  ', '  {|####|} ', ' /=\\+##+|\\ ', ' |+|####| |', ' \\_/|##|\\ \\', '    /_ \\_  '];
  const STUFF = ['    cccc   ', '   hhhhhh  ', '  ppqqqqss ', ' rrgqqqqsk ', ' ggrqqqqskk', ' rrgqqqskkk', '    bbbbb  '], BACK = ['    ,^~~   ', '   /[__]\\  ', '  {/~~~~\\} ', '  |~~||~~| ', '  |~~||~~| ', '  /~~||~~\\ ', '    /_ \\_  '], BSTUFF = ['    cccc   ', '   hhhhhh  ', '  pkkkkkks ', '  kkjkkjkk ', '  kkjkkjkk ', '  kkjkkjkk ', '    bbbbb  '];
  const MADE = { c: ['#ffb060', '#b03424'], h: ['#fff0c0', '#8a7430'], p: ['#f4faec', '#97a690'], q: ['#e4ecd8', '#6c7a68'], s: ['#b8c4ac', '#46523f'], r: ['#ffc8b0', '#8c2f2a'], g: ['#e8f4c8', '#3f6e4a'], k: ['#9ab878', '#33502e'], j: ['#b8d490', '#4a6e40'], b: ['#d0d8c4', '#2f382c'] };
  const ARTS = {};
  D.art = (weapon, face, side = 'front', step = 0) => {
    const id = [face, side, step ? 1 : 0].join(); if (ARTS[id]) return ARTS[id]; let g = side === 'back' ? BACK : KNIGHT, m = side === 'back' ? BSTUFF : STUFF; if (step) { g = g.slice(0, 6).concat(['   _/  |_  ']); m = m.slice(0, 6).concat(['   bb  bb  ']); }
    if (face < 0) { g = g.map(flip); m = m.map((r) => Array.from(r).reverse().join('')); }   // the shield goes round to the other side with him
    return ARTS[id] = { rows: g, fg: m.map((r) => Array.from(r).map((c) => (MADE[c] || MADE.q)[0])), bg: m.map((r) => Array.from(r).map((c) => (MADE[c] ? MADE[c][1] : null))) };
  };
  const ARMS = {   // what he holds, from his fist (0, 0), to the right
    sword: { carry: [[0, 0, '+'], [0, -1, '|'], [0, -2, '|'], [0, -3, '|'], [0, -4, '\'']], raise: [[0, -2, '+'], [1, -3, '/'], [2, -4, '/'], [3, -5, '/'], [4, -6, '/']], level: [[0, 0, '='], [1, 0, '+'], [2, 0, '='], [3, 0, '='], [4, 0, '='], [5, 0, '='], [6, 0, '='], [7, 0, '>']], strike: [[0, 1, '+'], [1, 1, '='], [2, 1, '='], [3, 2, '='], [4, 2, '='], [5, 2, '>']] },
    axe: { carry: [[0, 1, '|'], [0, 0, '|'], [0, -1, '|'], [0, -2, '|'], [1, -3, ')'], [0, -3, '#'], [-1, -3, '('], [1, -2, ')']], raise: [[0, -2, '\\'], [-1, -3, '\\'], [-2, -4, '#'], [-3, -4, '{'], [-2, -5, '^'], [-1, -4, '}']], strike: [[0, 1, '='], [1, 1, '='], [2, 1, '='], [3, 1, '#'], [4, 1, ')'], [4, 2, ')'], [4, 0, ')']] },
    pick: { carry: [[0, 1, '|'], [0, 0, '|'], [0, -1, '|'], [0, -2, '|'], [0, -3, '+'], [-1, -3, '-'], [1, -3, '-'], [-2, -3, '<'], [2, -3, '>']], raise: [[-1, -3, '|'], [-1, -4, '|'], [-1, -5, '+'], [-2, -5, '-'], [0, -5, '-'], [-3, -5, '<'], [1, -5, '>']], strike: [[0, 1, '='], [1, 1, '='], [2, 1, '+'], [2, 0, '^'], [2, 2, 'v']] },
  };
  D.weapon = (pen, x, y, face, weapon, pose, col = [240, 246, 230], thin) => { const L = ARMS[weapon][pose] || ARMS[weapon].carry; for (const [a, b, ch] of L) pen.put(x + face * (thin ? 4 + a : 6 + a), y - 1 + b, face < 0 ? FLIP[ch] || ch : ch, col, thin ? null : [58, 62, 52]); };
  // fill 0..1: how much of the armour is on (from the boots up)
  D.body = (pen, x, y, o = {}) => {
    const { fill = 1, face = 1, weapon = 'sword', t = 0, step = 0, pose = 'carry' } = o, A = D.art(weapon, face, 'front', step && Math.floor(t * 6) % 2), from = 7 - Math.round(fill * 7);
    A.rows.forEach((row, j) => { if (j < from) return; Array.from(row).forEach((ch, a) => { if (A.bg[j][a]) pen.put(x - 5 + a, y - 4 + j, ch, W.rgb(A.fg[j][a]), W.rgb(A.bg[j][a])); }); });
    if (fill > 0.7) D.weapon(pen, x, y, face, weapon, pose);
  };
  // the armour going from one to the next: a string of plates in the air, k 0..1
  D.stream = (pen, x0, y0, x1, y1, k) => {
    const n = 34, gl = ['[#]', '{=}', '/#', '[+]', '#\\', '==', '(#)'], far = Math.hypot(x1 - x0, (y1 - y0) * AS), high = Math.min(5, 2 + far * 0.05);
    for (let i = 0; i < n; i++) {
      const q = k * 1.55 - i / n * 0.55; if (q <= 0 || q >= 1) continue; const e = q * q * (3 - 2 * q), lift = Math.sin(e * Math.PI) * (high + (i % 4) * 0.7), X = x0 + (x1 - x0) * e + (i % 3) - 1, Y = y0 + 1 - (i % 5) * 0.9 + (y1 - y0) * e - lift, c = i % 4 === 0 ? MADE.c : i % 4 === 1 ? MADE.p : i % 4 === 2 ? MADE.r : MADE.q;
      Array.from(gl[i % 7]).forEach((ch, a) => pen.put(X + a, Y, ch, W.rgb(c[0]), W.rgb(c[1]))); pen.glow(X, Y + 1, [120, 110, 60], 0.35); pen.glow(X, Y - 1, [90, 90, 60], 0.25);
    }
    // its shadow runs along the floor under it, so you see where it is going
    for (let i = 0; i < 10; i++) { const q = Math.min(1, k * 1.2 - i * 0.02); if (q > 0) pen.mix(x0 + (x1 - x0) * q + i % 4 - 2, y0 + (y1 - y0) * q + 2, [0, 0, 0], 0.5, true); }
  };
  // a place marked on the floor: a shield's outline. k: how bright (the empty one is lit from inside)
  const MARK = ['.----.', '|    |', '|    |', '\'-\\/-\''];
  const MARKB = ['.-------.', '|       |', '|       |', '|       |', '\'-.___.-\''];
  D.placeBig = (pen, x, y, k, o = {}) => {
    const c = o.next ? [255, 214, 120] : o.empty ? [190, 214, 255] : MOSS, a = o.empty ? (o.next ? 0.5 : 0.3) : 0.1;
    for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) if (o.empty) pen.glow(x + i, y + j, c, a * k * (Math.abs(i) === 4 || Math.abs(j) === 2 ? 0.55 : 0.8));
    MARKB.forEach((row, j) => Array.from(row).forEach((ch, i) => { if (ch !== ' ') pen.put(x - 4 + i, y - 2 + j, ch, lit(c, (o.empty ? 1 : 0.5) * k)); }));
    if (o.empty && o.weapon && o.weapon !== 'own') { const g = { sword: '-+==>', axe: '==={)', pick: '==<+>' }[o.weapon]; Array.from(g).forEach((ch, i) => pen.put(x - 2 + i, y, ch, lit([230, 236, 214], k))); }
  };
  D.place = (pen, x, y, k, empty) => {
    if (empty) for (let j = -2; j <= 1; j++) for (let a = -3; a <= 2; a++) pen.glow(x + a, y + j, BLUE, (a === -3 || a === 2 ? 0.12 : 0.2) * k);
    MARK.forEach((row, j) => Array.from(row).forEach((ch, a) => { if (ch !== ' ') pen.put(x - 3 + a, y - 2 + j, ch, empty ? lit([214, 228, 255], k) : lit(MOSS, 0.5 * k)); }));
  };
  // the beetles that fly in it: half a dozen blue lights, a step in front
  D.lights = (pen, x, y, t, k = 1) => {
    for (let i = 0; i < 6; i++) { const a = t * (1.1 + (i % 3) * 0.3) + i * 1.05, X = x + Math.cos(a) * (3.2 + (i % 2)), Y = y + Math.sin(a * 1.3) * 1.5; pen.put(X, Y, i % 2 ? '*' : '\'', lit([190, 214, 255], k)); for (const [b, c] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) pen.glow(X + b, Y + c, BLUE, (b || c ? 0.1 : 0.3) * k); }
  };

  // ---------------------------------------------------------------- the watch, over the map
  const solidAt = (z, x, y) => { const t = z.tileAt(x, y); return !!t.opaque; };
  // How far round the empty place the brick can be seen: a long way for somebody walking in it, a little from a room.
  const round = () => (HD.riding() ? { rx: 30, ry: 13 } : { rx: 11, ry: 5 });
  // Cells out of sight aren't drawn, and from inside a wall you see one brick. So what the lights fall on counts as seen.
  let mine = null;
  HD.sight = (z, o) => {
    const p = z.player, key = p.x + ',' + p.y;
    if (mine && mine.z === z) for (const i of mine.fresh) z.seen[i] = 0;   // and isn't put on your map
    if (z.losKey !== key) { const c = z.fovCells(p.x, p.y, W.LOS_RADIUS * z.scale, true); z.los.fill(0); for (const i of c.idx) z.los[i] = 1; z.losKey = key; } else if (mine && mine.z === z) for (const i of mine.idx) z.los[i] = 0;
    mine = { z, idx: [], fresh: [] }; if (!o || o.zone !== z.id) return;
    const mark = (x, y) => { if (!z.inside(x, y)) return; const i = y * z.w + x; if (z.los[i] !== 1) { z.los[i] = 1; mine.idx.push(i); if (!z.seen[i]) mine.fresh.push(i); } };
    const { rx, ry } = round(), cx = Math.round(o.lights.x), cy = Math.round(o.lights.y); for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) mark(cx + x, cy + y);
    if (Math.abs(p.x - o.x) < 90) for (const g of o.ghosts) for (let y = -3; y <= 2; y++) for (let x = -3; x <= 3; x++) mark(Math.round(g.x) + x, Math.round(g.y) + y);
  };
  HD.fxWatch = (z) => {
    // the second rank (step 1): seven of them, and nobody missing
    F.add(z, { life: 1e9, layer: 'air', anywhere: true, still: () => !HD.second(), draw(pen, t) { const o = HD.second(); if (!o || o.zone !== z.id) return; o.ghosts.concat([o.hole]).forEach((g, i) => D.ghost(pen, Math.round(g.x), Math.round(g.y), { seen: o.seen, low: o.low, t: t + 0.4, i })); } });
    F.add(z, { life: 1e9, layer: 'ground', anywhere: true, still: () => { const o = HD.now(); return !o || o.zone !== z.id; }, draw(pen) {
      const o = HD.now(); if (!o || o.zone !== z.id) return; const { rx, ry } = round(), cx = o.lights.x, cy = o.lights.y;
      // the bricks they are passing through
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = Math.hypot(x / rx, y / ry); if (d > 1) continue; const X = Math.round(cx) + x, Y = Math.round(cy) + y; if (!z.inside(X, Y) || !solidAt(z, X, Y)) continue; const q = z.tileAt(X, Y), f = (1 - d) * (1 - d) * o.seen; const c = W.rgb(Array.isArray(q.color) ? q.color[0] : q.color); pen.put(X, Y, q.glyph || '_', [c[0] * 0.3 + f * 130, c[1] * 0.3 + f * 150, c[2] * 0.3 + f * 190], [f * 34, f * 44, f * 70]); }
      // where they will walk, as far as the next halt: red under each of the six, and the empty seventh blue, with arrows going the same way
      if (o.kind === 'go' || o.kind === 'halt') {
        const L = HD.watch.line.legs, i0 = L.findIndex((g) => HD.watch.t < g.t1), g = o.kind === 'go' ? L[i0] : L.slice(i0 + 1).find((q) => q.kind === 'go'), ready = o.kind === 'halt' ? Math.max(0, o.wheel * 1.6 - 0.6) : 1;
        if (g && g.zone === z.id && ready > 0) {
          const dx = g.dx, dy = g.dy, far = dx ? 64 : 34, beat = z.t * 9;
          const lane = (q, mine) => { for (let d = 3; d < far; d++) { const f = (1 - d / far) * ready * o.seen, X0 = Math.round(q.x + dx * d), Y0 = Math.round(q.y + dy * d); if (!z.inside(X0, Y0) || solidAt(z, X0, Y0)) continue; const w = dx ? 1 : 2; for (let a = -w; a <= w; a++) { const X = X0 + (dy ? a : 0), Y = Y0 + (dx ? a : 0); if (z.inside(X, Y) && !z.tileSolid(X, Y)) pen.glow(X, Y, mine ? [110, 160, 255] : [215, 60, 40], (mine ? 0.42 : 0.3) * f); } if (mine && (d - Math.floor(beat)) % 7 === 0 && !z.tileSolid(X0, Y0)) pen.put(X0, Y0, dx > 0 ? '»' : dx < 0 ? '«' : dy > 0 ? 'v' : '^', lit([200, 222, 255], 0.4 + 0.6 * f)); } };
          if (dx || dy) { o.ghosts.forEach((q) => lane(q, false)); lane(o.hole, true); }
        }
      }
      // cold runs ahead of them along the floor
      if (o.kind === 'go') for (const g of o.ghosts) for (let d = 2; d < 13; d++) { const n = o.dx ? P.h : P.w; for (let a = 0; a < n - 1; a++) { const X = Math.round(g.x + o.dx * (d + 1) + (o.dy ? a - 3 : 0)), Y = Math.round(g.y + o.dy * (d / AS + 1) + (o.dx ? a - 2 : 0)), f = 1 - d / 13; pen.glow(X, Y, COLD, 0.15 * f * f * (0.7 + 0.6 * F.hash(X, Y, 9))); if (F.hash(X, Y, 5) < 0.3 * f + 0.05 && z.inside(X, Y) && !z.tileSolid(X, Y)) pen.put(X, Y, '*', lit(COLD, 0.5 + 0.5 * f)); } }
      const dim = o.kind === 'halt' ? Math.min(1, Math.max(0.35, o.wheel * 1.4)) : 1; D.place(pen, Math.round(o.hole.x), Math.round(o.hole.y), dim * o.seen, true);
      if (o.kind === 'halt' && o.wheel < 0.5) D.place(pen, Math.round(o.old.x), Math.round(o.old.y), 0.4 * (1 - o.wheel * 2), false);
    } });
    F.add(z, { life: 1e9, layer: 'ground', anywhere: true, still: () => { const o = HD.now(); return !o || o.zone !== z.id; }, draw(pen, t) {
      const o = HD.now(); if (!o || o.zone !== z.id) return; const thin = G.inCombat && !HD.riding() ? 0.5 : 1, p = z.player, over = Object.assign(Object.create(pen), { put: (x, y, ...a) => { x = Math.round(x); y = Math.round(y); if (!(z.inside(x, y) && z.tileAt(x, y).low) && (x !== p.x || y !== p.y)) pen.put(x, y, ...a); } });
      o.ghosts.forEach((g, i) => D.ghost(over, Math.round(g.x), Math.round(g.y), { seen: o.seen * thin, low: o.low, t, i }));
    } });
    F.add(z, { life: 1e9, layer: 'air', anywhere: true, still: () => { const o = HD.now(); return !o || o.zone !== z.id; }, draw(pen, t) {
      const o = HD.now(); if (!o || o.zone !== z.id) return;
      D.lights(pen, o.lights.x + o.dx * 5, o.lights.y + o.dy * 3, t, o.seen);
      // through the floor: it closes over you like water
      if (HD.riding() && o.kind === 'sink') { const k = o.k; for (let y = -14; y <= 14; y++) for (let x = -34; x <= 34; x++) { const d = Math.hypot(x / AS, y); if (d > 17 * (1 - k) + 1.5) pen.put(o.hole.x + x, o.hole.y + y, d < 17 * (1 - k) + 3 ? '~' : ' ', lit(COLD, 0.7), [6, 8, 10]); } }
    } });
  };
  // struck by the front of the rank: cold bursts off you the way they were going
  HD.fxCold = (z, x, y, o) => { F.bits(z, x, y, { n: 22, glyphs: '*+\'.', colors: ['#c8e4ff', '#96bedc', '#e8f4ff'], speed: 34, life: 0.7, dir: Math.atan2(o.dy, o.dx), spread: 0.9 }); F.shake(z, 6, 0.3); };
  // the goblin with the broom, after: blue, on its back, for the rest of the visit
  HD.fxFrozen = (z, x, y) => F.add(z, { life: 1e9, layer: 'ground', draw(pen, t) { const k = Math.min(1, t / 0.6); ['  _^^_ ', '=(x.x)=', "' '`' '"].forEach((r, j) => Array.from(r).forEach((ch, i) => { if (ch !== ' ') pen.put(x - 3 + i, y - 1 + j, ch, lit([190, 220, 255], 0.5 + 0.5 * k), j === 1 ? [40, 62, 96] : null); })); for (let i = 0; i < 14; i++) { const a = F.hash(i, 3, 1) * 6.28, r = 3 + F.hash(i, 5, 1) * 5; pen.put(x + Math.cos(a) * r, y + Math.sin(a) * r / AS, '*', lit(COLD, 0.6 * k)); } } });
  // a shield rung: rings off it
  HD.fxRing = (z, s) => { for (let i = 0; i < 3; i++) F.add(z, { life: 0.5 + i * 0.25, draw(pen, t) { const r = (t - i * 0.22) * 26; if (r <= 0) return; const n = Math.ceil(r * 5); for (let a = 0; a < n; a++) { const q = a / n * 6.2832; pen.put(s.x + 2 + Math.cos(q) * r, s.y + Math.sin(q) * r / AS, ')', lit(BRASS, Math.max(0.2, 1 - r / 24))); } } }); };

  // ---------------------------------------------------------------- the fight
  const T0 = (z, life, layer, draw, o) => F.add(z, Object.assign({ life, layer, draw }, o)), rgb = W.rgb;
  const LANE = (pen, x, y, a, long, half, c, k) => { const X = Math.cos(a), Y = Math.sin(a), done = new Set(); for (let u = 6; u < long; u += 0.7) for (let v = -half; v <= half; v += 0.7) { const cx = Math.round(x + X * u - Y * v), cy = Math.round(y + (Y * u + X * v) / AS), id = cy * 1000 + cx; if (done.has(id)) continue; done.add(id); pen.mix(cx, cy, c, Math.min(0.62, k), true); } };
  // which empty place would he send it to next, by himself
  const nextPlace = (K) => { const m = K.has || (K.pass && K.pass.to !== 'you' && K.pass.to); if (!m || HD.FIGHT.living(K).length !== 1) return -1; return (((m.slot + 2 * K.dir) % 7) + 7) % 7; };
  HD.fxFight = (z, K) => {
    T0(z, 1e9, 'ground', (pen, t) => {
      if (z.kn !== K || K.phase === 'end') return; const men = HD.FIGHT.living(K), q = HD.FIG[K.fig], nx = nextPlace(K), here = K.ride ? K.ride.slot : -1;
      for (const s of K.slots) {
        const empty = !men.some((m) => m.slot === s.i && !m.out) && (men.length === 1 ? s.i === nx : s.i === K.mid)   /* one light only: the place that counts */, k = K.phase === 'figure' && !K.moving ? Math.min(1, K.pt * 1.6) : K.phase === 'break' || K.phase === 'intro' ? 0.25 : 1; if (K.yours) continue;
        D.placeBig(pen, Math.round(s.x), Math.round(s.y), k * (here === s.i ? 1.25 : 1), { empty, next: s.i === nx, weapon: s.weapon });
        if (empty) D.lights(pen, s.x, s.y, t, k);
      }
      if (q.cold && K.moving && K.phase === 'figure') for (const m of men) { if (m === K.has) continue; const [dx, dy] = q.dir(K, m.slot); for (let d = 2; d < 14; d++) for (let a = -2; a <= 2; a++) { const X = Math.round(m.x + dx * (d + 2) + (dy ? a : 0)), Y = Math.round(m.y + dy * (d / AS + 2) + (dx ? a * 0.8 : 0)), f = 1 - d / 14; pen.glow(X, Y, COLD, 0.3 * f * f); if (F.hash(X, Y, 5) < 0.35 * f + 0.05) pen.put(X, Y, '*', lit(COLD, 0.5 + 0.5 * f)); } }
      for (const m of men) for (let i = -4; i <= 4; i++) pen.mix(m.x + i, m.y + (K.has === m ? 3 : 2), [0, 0, 0], K.has === m ? 0.6 : 0.3, true);
      if (K.yours) { const p = z.player, k = K.yours.t / 1.6, r = 17 - 9 * k; for (let a = 0; a < 80; a++) pen.put(p.x + Math.cos(a / 80 * 6.283) * r, p.y + Math.sin(a / 80 * 6.283) * r / AS, 'x', [255, 120 + 60 * Math.sin(t * 20), 90]); }
      if (K.sev && K.phase === 'figure') { const s = K.slots[K.mid]; D.ghost(pen, Math.round(s.x), Math.round(s.y), { t, i: 6, big: true, weapon: 'axe', face: 1 }); }
      if (K.free && K.has) LANE(pen, K.has.x, K.has.y, K.free.a, 90, 1.6, [230, 120, 70], 0.3 + 0.9 * K.free.t);
      const S = K.s, m = K.has; if (S && m && S.aim) LANE(pen, m.x, m.y, S.aim.a, 90, 1.6, [230, 120, 70], 0.25 + 0.5 * (K.t - S.aim.t));
      if (S && m && m.weapon === 'pick' && S.t < 2.1) { const half = S.t > 1.05 ? 0.5 : 0, k = half ? (S.t - 1.05) / 1.05 : S.t / 1.05; for (let i = 0; i < 8; i++) LANE(pen, m.x, m.y, (i + half) * Math.PI / 4, 8 + 44 * Math.min(1, k * 1.8), 1.4, [230, 120, 70], 0.2 + 0.4 * k); }
      if (S && m && m.weapon === 'sword' && S.blow && !S.go) for (let i = 0; i < 8; i++) { const u = ((t * 50 + i * 11) % S.L.end); pen.put(m.x + Math.cos(S.a) * u, m.y + Math.sin(S.a) * u / AS, '»', [255, 200, 150]); }
    });
    T0(z, 1e9, 'air', (pen, t) => {
      if (z.kn !== K || K.phase === 'end') return; const men = HD.FIGHT.living(K), p = z.player;
      for (const m of men) { if (m === K.has) { D.weapon(pen, Math.round(m.x), Math.round(m.y), m.face, m.weapon, m.pose === 'stand' ? 'carry' : m.pose); if (m.pose === 'raise') pen.glow(m.x + m.face * 7, m.y - 5, [255, 220, 160], 0.7); if (m.pose === 'back') for (let i = 0; i < 3; i++) pen.put(m.x - 2 + i * 2, m.y - 6 + Math.sin(t * 8 + i), '*', BRASS); continue; }
        const f = K.pass && K.pass.to === m ? K.pass.t / K.pass.d : K.pass && K.pass.a === m ? 1 - K.pass.t / K.pass.d * 1.6 : 0, face = p.x >= m.x ? 1 : -1; D.ghost(pen, Math.round(m.x), Math.round(m.y), { t, i: m.i, big: true, weapon: f > 0.7 ? null : m.weapon, face }); if (f > 0.1) D.body(pen, Math.round(m.x), Math.round(m.y), { fill: Math.min(1, f), face, weapon: m.weapon }); }
      if (K.pass && K.pass.to !== 'you') { const m = K.pass.to, k = K.pass.t / K.pass.d; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283 + t * 3, r = 15 - 6 * k; pen.glow(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r / AS, [240, 226, 130], 0.35 + 0.5 * k); } }   // a ring closes on whoever it is going to
      // in pieces over the empty place, with the boots at the bottom and the helmet at the top, and light coming down through it. Closer together with somebody under it
      if (K.hang) {
        const h = K.hang, s = K.slots[K.mid], x = Math.round(s.x), y = Math.round(s.y); if (h.t < h.fly) D.stream(pen, h.from.x, h.from.y, s.x, s.y - 7, h.t / h.fly);
        else {
          const u = h.t - h.fly, near = h.in ? Math.min(1, h.in / 0.35) : 0, gap = 1.9 - 0.9 * near, A = D.art('sword', 1);
          for (let j = -3; j <= 2; j++) for (let i = -7; i <= 7; i++) pen.glow(x + i, y + j, [255, 214, 110], 0.4 + 0.25 * Math.sin(u * 9) + 0.3 * near);
          for (let j = -12; j < -3; j++) for (const i of [-7, 7]) pen.glow(x + i, y + j, [255, 226, 150], 0.3 + 0.2 * near);
          A.rows.forEach((row, j) => { const Y = Math.round(y - 4 + near + (j - 6) * gap + Math.sin(u * 5 + j) * 0.4), X = x - 5 + Math.round(Math.sin(u * 3 + j * 2) * (1 - near)); Array.from(row).forEach((ch, a) => { if (A.bg[j][a]) pen.put(X + a, Y, ch, rgb(A.fg[j][a]), rgb(A.bg[j][a])); }); });
        }
      }
      // whoever has it, or it in the air, off the picture: plates at the edge on that side, going that way
      { const P0 = K.pass, e = K.has || (P0 && (P0.to === 'you' ? null : { x: P0.from.x + (P0.to.x - P0.from.x) * P0.t / P0.d, y: P0.from.y + (P0.to.y - P0.from.y) * P0.t / P0.d })), hx = W.VIEW_W / 2 - 4, hy = W.VIEW_H / 2 - 3;
        if (e && (Math.abs(e.x - p.x) > hx || Math.abs(e.y - p.y) > hy)) { const q = Math.min(hx / Math.max(1e-6, Math.abs(e.x - p.x)), hy / Math.max(1e-6, Math.abs(e.y - p.y))), ex = p.x + (e.x - p.x) * q, ey = p.y + (e.y - p.y) * q; for (let i = 0; i < 5; i++) { const f = 1 - ((t * 2 + i / 5) % 1), X = ex - (e.x - p.x) * q * 0.16 * f, Y = ey - (e.y - p.y) * q * 0.16 * f; Array.from(['[#]', '{=}', '(#)'][i % 3]).forEach((ch, a) => pen.put(X - 1 + a, Y, ch, [244, 250, 236], [108, 122, 104])); pen.glow(X, Y, [255, 214, 110], 0.6); } } }
      if (K.pass) { const to = K.pass.to === 'you' ? p : K.pass.to; D.stream(pen, K.pass.from.x, K.pass.from.y, to.x, to.y, K.pass.t / K.pass.d); }
      for (const s of K.shots) { const g = s.kind === 'axe' ? [['(#', ' |'], ['#)', '/ '], ['| ', '#)'], [' \\', '(#']][Math.floor(t * 18) % 4] : [['-+>'], ['>+-']][0]; g.forEach((r, j) => Array.from(r).forEach((ch, i) => { if (ch !== ' ') pen.put(s.x - 1 + i, s.y + j - (g.length > 1 ? 0.5 : 0), ch, [250, 250, 236], [70, 66, 50]); })); for (let i = 1; i < 6; i++) pen.glow(s.x - Math.cos(s.a) * i * 1.5, s.y - Math.sin(s.a) * i * 1.5 / AS, [230, 190, 120], 0.45 - i * 0.07); }
      if (K.yours) { const f = p.dx < 0 ? -1 : 1; D.body(pen, p.x, p.y, { fill: 1, face: f, weapon: K.yours.weapon === 'own' ? 'sword' : K.yours.weapon, pose: 'raise' }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + t * 2; pen.glow(p.x + Math.cos(a) * 8, p.y - 1 + Math.sin(a) * 4.4, [255, 220, 120], 0.6); } }
    });
    // out of the shield in the floor, at the beginning
    T0(z, 2.5, 'air', (pen, t) => { for (let i = 0; i < 40; i++) { const h = F.hash(i, 3, 1), q = (t - h * 0.9) / 1.1; if (q <= 0 || q > 1) continue; const c = [MADE.p, MADE.r, MADE.g, MADE.c][i % 4]; pen.put(131 + (F.hash(i, 5, 2) - 0.5) * 22 * (1 - q), 111 - q * 7 + (F.hash(i, 7, 2) - 0.5) * 9 * (1 - q), '[#]=+'[i % 5], rgb(c[0]), rgb(c[1])); } });
  };
  // your weapon goes through one who isn't there; and the one who is draws back to throw what he's holding
  HD.fxThrough = (z, g, dx, dy) => { F.bits(z, g.x, g.y - 1, { n: 14, glyphs: '~-\'·', colors: ['#c8e4ff', '#7a98a8', '#e8f4ff'], speed: 26, life: 0.5, dir: Math.atan2(dy, dx), spread: 0.7 }); };
  HD.fxClang = (z, m, p) => { const a = Math.atan2(m.y - p.y, m.x - p.x); F.bits(z, m.x, m.y - 1, { n: 16, glyphs: '*+\'#', colors: ['#fff4d0', '#e8b850', '#cfd8c0'], speed: 40, life: 0.45, dir: a, spread: 1 }); F.shake(z, 3, 0.12); };
  HD.fxSwing = (z, m, a) => {
    const x = m.x, y = m.y; T0(z, 0.22, 'air', (pen, t, k) => { for (let i = -20; i <= 20; i++) { const q = a - 1.1 + 2.2 * k + i * 0.02; for (let r = 7; r < 16; r += 0.7) pen.put(x + Math.cos(q) * r, y + Math.sin(q) * r / AS, r > 14 ? ')' : '/', [255, 250, 224], [90, 84, 60]); } });
    F.shake(z, 4, 0.15); T0(z, 3, 'ground', (pen, t, k) => { for (let i = 0; i < 34; i++) { const q = a - 1 + i / 17, r = 13 + F.hash(i, 1, 4) * 2; pen.put(x + Math.cos(q) * r, y + Math.sin(q) * r / AS, '-', lit([190, 180, 150], 0.9 - 0.8 * k)); } }, { clearOf: true });
  };
  HD.fxRush = (z, K, m, a, long) => {
    const x = m.x, y = m.y, X = Math.cos(a), Y = Math.sin(a) / AS; T0(z, 0.45, 'air', (pen, t, k) => { for (let i = 0; i < 5; i++) { const u = long * Math.min(1, t / 0.22) - i * 9; if (u > 0) for (let j = -3; j <= 2; j++) for (let b = -3; b <= 3; b++) pen.glow(x + X * u + b, y + Y * u + j, [230, 236, 200], (0.5 - i * 0.09) * (1 - k)); } });
    F.shake(z, 6, 0.25); T0(z, 4, 'ground', (pen, t, k) => { for (let u = 4; u < Math.min(long, t * 380); u++) { const v = (F.hash(u, 2, 2) - 0.5) * 2; pen.put(x + X * u - Math.sin(a) * v, y + Y * u + X * v / AS, F.hash(u, 1, 1) < 0.5 ? '=' : '-', lit([220, 200, 150], 1 - k), lit([60, 48, 34], 1 - k * 0.5)); if (t < 0.6 && u % 3 === 0) pen.put(x + X * u + (F.hash(u, 4, 1) - 0.5) * 8, y + Y * u + (F.hash(u, 5, 1) - 0.5) * 5, '\'', [200, 190, 150]); } }, { clearOf: true });
  };
  HD.fxPlant = (z, m) => { const x = m.x, y = m.y; F.wave(z, x, y + 1, { r: 14, t: 0.35, glyphs: '-=', color: '#e8c890' }); F.shake(z, 5, 0.2); T0(z, 4, 'ground', (pen, t, k) => { for (let i = 0; i < 40; i++) { const a = F.hash(i, 1, 8) * 6.283, r = F.hash(i, 2, 8) * 9; pen.put(x + Math.cos(a) * r, y + 1 + Math.sin(a) * r / AS, '/\\_'[i % 3], lit([150, 140, 120], 1 - k)); } }, { clearOf: true }); };
  HD.fxStuck = (z, K, s) => { const x = Math.round(s.x - Math.cos(s.a) * 2), y = Math.round(s.y - Math.sin(s.a)); F.bits(z, x, y, { n: 8, glyphs: '\'.*', colors: ['#d8d0b0', '#a09880'], speed: 22, life: 0.4 }); T0(z, 3, 'ground', (pen, t, k) => { const g = s.kind === 'axe' ? '={#)' : '=<+>', c = lit([236, 238, 220], 1 - k * 0.8); Array.from(Math.cos(s.a) < 0 ? flip(g) : g).forEach((ch, i) => pen.put(x - 2 + i, y + (t < 0.3 ? Math.sin(t * 60) * 0.4 : 0), ch, c)); }, { clearOf: true }); };
  HD.fxStone = (z, q, gone) => { F.bits(z, q.x, q.y, { n: gone ? 60 : 24, glyphs: '#%=\'', colors: ['#9aa4a0', '#6e7874', '#c8d0c8'], speed: gone ? 40 : 26, life: 0.8, up: 5, w: 16, h: 4 }); F.shake(z, gone ? 7 : 3, 0.3); if (!gone) T0(z, 1e9, 'air', (pen) => { if (q.hp > 0) [[-6, -1, '\\'], [-5, 0, '\\'], [-4, 0, '_'], [-3, 1, '\\'], [3, -2, '/'], [2, -1, '/'], [3, 0, '\\'], [4, 1, '\\']].forEach(([a, b, ch]) => pen.put(q.x + a, q.y + b, ch, [20, 24, 24])); }, { still: true }); };
  // you have it: it closes round you, and they turn
  HD.fxDon = (z) => { const p = z.player; F.wave(z, p.x, p.y, { r: 20, t: 0.4, glyphs: '+=', color: '#ffe0a0' }); F.shake(z, 4, 0.2); };
  HD.fxGreat = (z, K, w, dx, dy, hit) => {
    const p = z.player, x = p.x, y = p.y, a = Math.atan2(dy * AS, dx); F.shake(z, 10, 0.45);
    if (w === 'own') T0(z, 0.32, 'air', (pen, t, k) => { for (let i = 0; i < 90; i++) { const q = a - 1 + k * 7.4 - i * 0.022; for (let r = 5; r < 18; r += 0.8) pen.put(x + Math.cos(q) * r, y + Math.sin(q) * r / AS, r > 15 ? '#' : '=', lit([255, 246, 210], 1 - i / 110), lit([150, 110, 40], 1 - i / 100)); } });
    if (w === 'sword') T0(z, 0.4, 'air', (pen, t, k) => { for (let u = 0; u < 46 * Math.min(1, k * 2.4); u += 0.7) for (let v = -5; v <= 5; v++) { const f = (1 - Math.abs(v) / 6) * (1 - k); pen.put(x + dx * u - dy * v, y + (dy * u + dx * v) / AS, v ? '=' : '>', lit([255, 246, 214], f + 0.2), lit([170, 130, 50], f)); } });
    if (w === 'axe') T0(z, 0.6, 'air', (pen, t, k) => { for (let i = -3; i <= 3; i++) { const q = a + i * 0.17, u = 62 * k; [['(', '#', ')'], [' ', '|', ' ']].forEach((r, j) => r.forEach((ch, b) => { if (ch !== ' ') pen.put(x + Math.cos(q) * u + b - 1, y + Math.sin(q) * u / AS + j, ch, [255, 250, 224], [140, 104, 40]); })); for (let b = 1; b < 9; b++) pen.glow(x + Math.cos(q) * (u - b * 1.6), y + Math.sin(q) * (u - b * 1.6) / AS, [255, 200, 90], 0.6 - b * 0.06); } });
    if (w === 'pick') T0(z, 0.5, 'air', (pen, t, k) => { for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4; for (let u = 4; u < 27 * Math.min(1, k * 1.8); u += 0.8) for (let v = -1; v <= 1; v++) pen.put(x + Math.cos(q) * u - Math.sin(q) * v, y + (Math.sin(q) * u + Math.cos(q) * v) / AS, v ? '\'' : '#', lit([255, 240, 200], 1 - k * 0.7), lit([150, 100, 40], 1 - k)); } });
    F.wave(z, x, y, { r: w === 'pick' ? 27 : 19, t: 0.45, glyphs: '=-', color: '#ffe0a0' }); for (const m of hit) F.bits(z, m.x, m.y, { n: 22, glyphs: '#=+*', colors: ['#fff4d0', '#a8d8a0', '#e8b850'], speed: 46, life: 0.6, dir: Math.atan2(m.y - y, m.x - x), spread: 0.7 });
    T0(z, 6, 'ground', (pen, t, k) => { for (let i = 0; i < 60; i++) { const q = i / 60 * 6.283, r = 7 + F.hash(i, 1, 6) * 9; pen.put(x + Math.cos(q) * r, y + Math.sin(q) * r / AS, '-_/\\'[i % 4], lit([214, 180, 110], 1 - k), lit([54, 44, 26], 1 - k)); } }, { clearOf: true });
  };
  HD.fxAll = (z, K, p) => { const x = p.x, y = p.y, men = HD.FIGHT.living(K).map((m) => ({ x: m.x, y: m.y })); F.shake(z, 9, 0.4); T0(z, 0.3, 'air', (pen, t, k) => { for (const m of men) for (let i = 0; i < 12; i++) { const u = Math.min(1, k * 1.6) * i / 12; pen.put(m.x + (x - m.x) * u, m.y + (y - m.y) * u, '=', [255, 236, 214], [120, 50, 40]); } }); T0(z, 4, 'ground', (pen, t, k) => { for (const m of men) for (let i = 3; i < 12; i++) pen.put(m.x + (x - m.x) * i / 12, m.y + (y - m.y) * i / 12, '-', lit([200, 150, 120], 1 - k)); }, { clearOf: true }); };
  // one fewer: the ghost comes apart upward, his helmet stays, his light goes to a tomb and stands there
  HD.fxDies = (z, K, m) => {
    const x = m.x, y = m.y, n = K.lit.length, tb = HD.TOMBS[n - 1]; F.bits(z, x, y - 2, { n: 40, glyphs: ':.\'^', colors: ['#a8e8a0', '#ceF0c4', '#5a9a5a'], speed: 16, life: 1.3, up: 14 });
    T0(z, 1e9, 'ground', (pen, t) => { const r = Math.min(8, t * 14); ['.^.', '(=)'].forEach((s, j) => Array.from(s).forEach((ch, i) => pen.put(x + r - 1 + i, y + 1 + j - Math.abs(Math.sin(t * 7)) * Math.max(0, 1.2 - t) * 2, ch, [190, 200, 170], [58, 66, 50]))); }, { still: true });
    T0(z, 1e9, 'air', (pen, t) => { const k = Math.min(1, t / 1.8), e = k * k * (3 - 2 * k), X = x + (tb[0] - x) * e, up = z.lightsUp != null ? Math.max(0, z.t - z.lightsUp - (n - 1) * 0.55) : 0, Y = y + (tb[1] - 3 - y) * e - Math.sin(k * Math.PI) * 6 - up * up * 14; if (up > 3) return; [[0, -1, '\''], [0, 0, 'o'], [-1, 0, '('], [1, 0, ')']].forEach(([a, b, ch]) => pen.put(X + a, Y + b, ch, [206, 255, 190])); for (let j = -2; j <= 2; j++) for (let i = -5; i <= 5; i++) pen.glow(X + i, Y + j, [110, 220, 110], Math.max(0, 0.55 - Math.hypot(i / AS, j) * 0.18)); });
  };
  HD.fxEnd = (z, K) => {
    z.lightsUp = z.t + 2.6; const x = 131, y = 108; F.shake(z, 8, 0.6);
    T0(z, 1e9, 'air', (pen, t) => { for (let i = 0; i < 70; i++) { const h = F.hash(i, 1, 9), a = F.hash(i, 2, 9) * 6.283, r = 4 + F.hash(i, 3, 9) * 17, q = Math.min(1, Math.max(0, (t - h * 0.8) / 0.9)), c = [MADE.p, MADE.r, MADE.g, MADE.c, MADE.q][i % 5], Y = y + Math.sin(a) * r / AS - (1 - q) * (10 + h * 6); if (t < h * 0.3) continue; pen.put(x + Math.cos(a) * r, Y + (q === 1 && t < h * 0.8 + 1.2 ? -Math.abs(Math.sin(t * 16)) * 0.8 : 0), '[]#=+/\\'[i % 7], rgb(c[0]), rgb(c[1])); } });
  };

  // the ruin: what stands on the pedestal, and lamplight up the stairs. While the shield melts, its edge glows and drips
  HD.fxRuin = (z) => {
    const M = HD.RUIN.mid; F.add(z, { life: 1e9, layer: 'air', still: () => z.melting == null, draw(pen, t) {
      const m = HD.mem(); if (m.trophy) { ['.^.', '(")'].forEach((r, j) => Array.from(r).forEach((ch, i) => pen.put(M.x - 1 + i, M.y - 2 + j, ch, [255, 224, 130], [96, 72, 24]))); for (let j = -3; j <= 1; j++) for (let i = -5; i <= 5; i++) pen.glow(M.x + i, M.y - 1 + j, [255, 200, 90], 0.3 - Math.hypot(i / AS, j) * 0.09); }
      if (m.open && z.melting == null) for (let j = 0; j < 7; j++) for (let i = -8; i <= 8; i++) pen.glow(M.x + i, M.y + 3 + j, [255, 176, 90], 0.24 * (1 - Math.abs(i) / 9));
      for (const s of HD.SUITS) { const turned = m.open ? Math.min(1, z.melting == null ? 1 : z.melting / 0.9) : 0; if (turned > 0.5) { const a = Math.sign(M.x - s.x), b = Math.sign(M.y - s.y); pen.put(s.x + a, s.y - 1, a > 0 ? '>' : a < 0 ? '<' : b > 0 ? 'v' : '^', [255, 240, 200], [120, 40, 32]); } }
      if (z.melting == null) return; const k = Math.max(0, z.melting - 0.9) / 2.2; for (let i = 0; i < 260; i++) { const a = i / 260 * 6.283, r = k + (F.hash(i, 1, 2) - 0.5) * 0.06; if (r > 1 || k <= 0) continue; const X = M.x + Math.cos(a) * r * 30, Y = M.y + Math.sin(a) * r * 15.6; pen.put(X, Y, '~*o'[i % 3], [255, 200, 120], [220, 80 + 60 * F.hash(i, Math.floor(t * 8), 1), 40]); }
    } });
  };

  // ---------------------------------------------------------------- who lives there
  // Poses are sprites with a second picture of what each cell is made of (MOB): glyph rows, stuff rows. Drawn facing right.
  const STUFFS = { r: ['#ffd0b0', '#a83426'], g: ['#e8ffb0', '#5c7a34'], l: ['#d8c090', '#5a4224'], m: ['#eef4e8', '#6c7670'], d: ['#c8d0cc', '#3a4442'], s: ['#ffe8b0', '#8a5a24'], w: ['#f0dcb0', '#6a4a26'], y: ['#d8ffb0', '#3c9a34'], j: ['#f0ffd8', '#62d04a'], k: ['#ffe0a0', '#7a4a1c'], b: ['#dff0ff', '#66727c'], c: ['#9ab0bc', '#2c3338'], o: ['#ffe4c0', '#9a6238'] };
  const MOB = {
    holdred: { stand: [['.^^. ', '(o.o)', '/##\\)', ' /\\  '], ['rrrr ', 'ggggg', 'llllb', ' ll  ']], act: [['.^^._', '(o.o)', '/##\\|', ' /\\  '], ['rrrrb', 'ggggg', 'llllb', ' ll  ']] },
    holdthrow: { stand: [[' .-. |', '(o.o)|', '/##\\-|', ' /\\  |'], [' lll w', 'gggggw', 'lllllw', ' ll  w']], act: [['___.-.', '(o.o) ', '/##\\  ', ' /\\   '], ['wwwlll', 'ggggg ', 'llll  ', ' ll   ']] },
    holdknight: { stand: [['  .^.   ', ' (o.o)__', ' /##|==|', '(o.o|++|', '/###|==|', ' /  \\\'\' '], ['  mmm   ', ' gggggww', ' mmmssss', 'ggggssss', 'llllssss', ' ll llss ']], act: [['  .^.   ', ' (O.O)  ', '=/##|==|', '(o.o|++|', '/###|==|', ' /  \\\'\' '], ['  mmm   ', ' ggggg  ', 'wmmmssss', 'ggggssss', 'llllssss', ' ll llss ']] },
    holdknightbare: { stand: [['  .^.   ', ' (O.O)  ', ' /##\\   ', '(o.o)   ', '/###\\   ', ' /  \\   '], ['  mmm   ', ' ggggg  ', ' mmmm   ', 'ggggg   ', 'lllll   ', ' ll l   ']] },
    holdchain: { stand: [[' .--. ', '(o..o)', '/|##|\\', ' /  \\ '], [' dddd ', 'gggggg', 'gmmmmg', ' ll ll ']], act: [['\\.--./', '(O..O)', ' |##| ', ' /  \\ '], ['gddddg', 'gggggg', ' mmmm ', ' ll ll ']] },
    holdcrab: { stand: [[' .-. ', '[===]', '/v v\\'], [' bbb ', 'bcccb', 'dd dd']], hid: [[' .-. ', '[===]'], [' bbb ', 'bcccb']], lift: [[' .-. ', '[   ]', '[o o]', '/v v\\'], [' bbb ', 'bcccb', 'ccccc', 'dd dd']], dazed: [['\\^ ^/', '[===]', ' \'-\' '], ['dd dd', 'bcccb', ' bbb ']] },
    holdslime: { stand: [['  .--.  ', ' (  o ) ', '(_____)>', ' /\\/\\/\\ '], ['  jjjj  ', ' jjjjjj ', 'yyyyyyyy', ' dd dd d ']], act: [[' .--.   ', '( o  )  ', '(_____)>', ' /\\/\\/\\ '], [' jjjj   ', 'jjjjjj  ', 'yyyyyyyy', ' dd dd d ']] },
    holdsapper: { stand: [[' .^. ', '(o.o)', '(##)|', ' /\\  '], [' kkk ', 'ggggg', 'wwwwg', ' ll  ']], act: [[' .^. ', '(O.O)', '\\##/ ', ' /\\  '], [' kkk ', 'ggggg', 'llll ', ' ll  ']] },
    holddrum: { stand: [['  .^^. ', ' (o.o)', '(##)/ ', ' /\\   '], ['  rrrr ', ' ggggg', 'wwwwb ', ' ll   ']], act: [['  .^^. ', '\\(O.O)', '(##)  ', ' /\\   '], ['  rrrr ', 'bggggg', 'wwww  ', ' ll   ']] },
    holdcook: { stand: [[' .oOo. ', ' (o.o) ', '/####\\)', '[____] ', ' /  \\  '], [' wwwww ', ' ggggg ', 'wwwwwwb', 'ssssss ', ' ll ll ']], act: [[' .oOo._', ' (O.O)|', '/####\\|', '[____] ', ' /  \\  '], [' wwwwwb', ' gggggb', 'wwwwwwb', 'ssssss ', ' ll ll ']] },
    holdkobold: { stand: [['/\\_/\\', '(o.o)', ' /\\ '], ['ooooo', 'ooooo', ' ll ']], act: [['/\\_/\\', '(o.o)$', ' /\\ '], ['ooooo', 'oooook', ' ll ']] },
  };
  const cut = {};
  const sprite = (id, pose, dir) => { const k = id + pose + dir; if (cut[k]) return cut[k]; let [g, m] = MOB[id][pose] || MOB[id].stand; const w = Math.max(...g.map((r) => r.length)); g = g.map((r) => r.padEnd(w)); m = m.map((r) => r.padEnd(w).slice(0, w)); if (dir < 0) { g = g.map(flip); m = m.map((r) => Array.from(r).reverse().join('')); } return cut[k] = { rows: g, m, w, h: g.length }; };
  const stuffAt = (e, i, j) => e.look && STUFFS[(e.look.m[j] || '')[i]];
  D.mobColor = (ch, i, j, e) => { const c = stuffAt(e, i, j); return c ? c[0] : '#e8e8d8'; };
  D.mobBg = (ch, i, j, e) => { const c = stuffAt(e, i, j); return !c ? null : e.mad && c === STUFFS.g ? '#a04a24' : c[1]; };
  D.pose = (e, z) => {
    const st = e.st, crab = e.enemy === 'holdcrab', pose = crab ? (e.hid ? 'hid' : st === 'lift' ? 'lift' : st === 'dazed' ? 'dazed' : 'stand') : (['chop', 'throw', 'aim', 'swirl', 'lob', 'drum'].includes(st) || (e.enemy === 'holdsapper' && e.used) || e.carrying ? 'act' : 'stand'), q = sprite(e.bare ? 'holdknightbare' : e.enemy, pose, e.face || 1);
    if (crab && (st === 'on' || (st === 'lift' && e.stT > 0.12 && e.stT < 0.75))) { e.hidden = true; return; } if (crab) e.hidden = st === 'leap'; e.look = q; e.sprite = q.rows; e.spriteAnchor = { x: q.w >> 1, y: q.h - 2 };
  };
  const SLIME = [120, 224, 74], later = (z, secs, fn) => { let done = false; T0(z, secs + 0.1, 'ground', (pen, t) => { if (t >= secs && !done) { done = true; fn(); } }); };
  HD.fxMob = {
    chop: (z, e, x, y) => T0(z, 0.18, 'air', (pen, t, k) => { for (let i = 0; i < 9; i++) { const a = -1.4 + k * 2.4 + i * 0.05; pen.put(x + e.face * (Math.cos(a) * 4 - 1), y + Math.sin(a) * 2.4, ')', [255, 250, 230], [110, 110, 100]); } }),
    clang: (z, e) => { F.bits(z, e.x + e.face * 4, e.y - 1, { n: 12, glyphs: '*+\'', colors: ['#ffe8b0', '#ffffff'], speed: 30, life: 0.35, dir: e.face > 0 ? 0 : Math.PI, spread: 1.1 }); F.shake(z, 2, 0.1); },
    plate: (z, e) => { const f = e.face, x = e.x - f * 4, y = e.y + 1; F.bits(z, x, y - 2, { n: 6, glyphs: '#]=', colors: ['#eef4e8', '#8a968e'], speed: 20, life: 0.6, up: 4 }); T0(z, 8, 'ground', (pen, t, k) => pen.put(x - f * Math.min(3, t * 9), y + 1, ']', lit([220, 228, 214], 1 - k * 0.7), [70, 78, 72])); },
    thrust: (z, e) => { const x = e.x, y = e.y, f = e.face; F.shake(z, 7, 0.25); T0(z, 0.5, 'air', (pen, t, k) => { const n = 32 * Math.min(1, t / 0.09); for (let i = 3; i < n; i++) pen.put(x + f * i, y, i > n - 3 ? (f > 0 ? '>' : '<') : '=', lit([255, 240, 200], 1 - k * 0.6), lit([130, 90, 40], 1 - k)); }); T0(z, 4, 'ground', (pen, t, k) => { for (let i = 6; i < 32; i++) if (F.hash(i, 1, 1) < 0.7) pen.put(x + f * i, y + (F.hash(i, 2, 1) < 0.5 ? 0 : 1), '-', lit([170, 150, 110], 1 - k)); }); },
    spear: (z, e, at, secs) => { const x = e.x, y = e.y - 2; T0(z, secs, 'air', (pen, t, k) => { const X = x + (at.x - x) * k, Y = y + (at.y - y) * k - Math.sin(k * Math.PI) * 6; for (let i = -2; i <= 2; i++) pen.put(X + i * Math.sign(at.x - x || 1), Y + i * 0.3 * (k - 0.4), i === 2 ? (at.x < x ? '<' : '>') : '-', [255, 236, 190]); pen.mix(X, y + 2 + (at.y - y) * k, [0, 0, 0], 0.5, true); }); later(z, secs, () => T0(z, 4, 'ground', (pen, t, k) => { const w = t < 0.4 ? Math.sin(t * 50) * 0.6 : 0, c = lit([255, 236, 190], 1 - k * 0.6); pen.put(at.x, at.y, '|', c); pen.put(at.x + w, at.y - 1, '|', c); pen.put(at.x + w * 2, at.y - 2, '\'', c); }, { clearOf: true })); },
    thud: (z, x, y) => { F.bits(z, x, y, { n: 14, glyphs: '\'.*#', colors: ['#c8c0a8', '#8a8478'], speed: 24, life: 0.45 }); F.shake(z, 4, 0.15); },
    leap: (z, e, at, secs) => { const x = e.x, y = e.y; T0(z, secs, 'air', (pen, t, k) => { if (k < 0.16) return; const q = (k - 0.16) / 0.84, X = x + (at.x - x) * q, Y = y + (at.y - y) * q - Math.sin(q * Math.PI) * 9; [' .-. ', '[   ]', '\\v v/'].forEach((r, j) => Array.from(r).forEach((ch, i) => { if (ch !== ' ') pen.put(X - 2 + i, Y - 1 + j, ch, [226, 238, 246], [80, 92, 102]); })); }); },
    jump: (z, e, at, secs) => { const x = e.x, y = e.y, q = sprite(e.enemy, e.enemy === 'holdslime' || e.enemy === 'holdcrab' ? 'stand' : 'act', e.face || 1) || sprite('holdthrow', 'act', e.face || 1); T0(z, secs, 'air', (pen, t, k) => { const X = x + (at.x - x) * k, Y = y + (at.y - y) * k - Math.sin(k * Math.PI) * 5; q.rows.forEach((r, j) => Array.from(r).forEach((ch, i) => { const c = STUFFS[q.m[j][i]]; if (c) pen.put(X - (q.w >> 1) + i, Y - q.h + 2 + j, ch === ' ' ? '\u00a0' : ch, W.rgb(c[0]), W.rgb(c[1])); })); }); },
    lob: (z, e, at, secs) => { const x = e.x - e.face, y = e.y - 2; T0(z, secs, 'air', (pen, t, k) => { const X = x + (at.x - x) * k, Y = y + (at.y - y) * k - Math.sin(k * Math.PI) * 10; for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) if (Math.hypot(i / 2, j) < 1.2) pen.put(X + i, Y + j, i || j ? 'o' : 'O', [220, 255, 190], [70, 170, 50]); }); },
    burst: (z, x, y, small) => F.bits(z, x, y, { n: small ? 18 : 50, glyphs: 'oO*.', colors: ['#7ae04a', '#c8ffa0', '#4aa030'], speed: small ? 20 : 34, life: 0.6, up: 5 }),
    keg: (z, k) => T0(z, k.secs, 'air', (pen, t) => { [' ___ ', '(===)', '(===)'].forEach((r, j) => Array.from(r).forEach((ch, i) => { if (ch !== ' ') pen.put(k.x - 2 + i, k.y - 2 + j, ch, [255, 226, 170], [120, 72, 30]); })); const f = t / k.secs; for (let i = 0; i < 4; i++) pen.put(k.x + 2 - f * 2 + (F.hash(i, Math.floor(t * 20), 1) - 0.5) * 4, k.y - 3 + (F.hash(i, Math.floor(t * 20), 2) - 0.5) * 2, '*', [255, 220, 120]); pen.glow(k.x, k.y - 3, [255, 180, 60], 0.9); }),
    boom: (z, k) => { F.shake(z, 11, 0.5); F.wave(z, k.x, k.y, { r: 17, t: 0.35, glyphs: '#%*', color: '#ffd080' }); T0(z, 0.7, 'air', (pen, t, q) => { for (let y = -8; y <= 8; y++) for (let x = -15; x <= 15; x++) { const d = Math.hypot(x, y * AS) / 15; if (d < Math.min(1, q * 3) && F.hash(x, y, Math.floor(t * 14)) > q) F.fire(pen, k.x + x, k.y + y, t, 1 - d * 0.6 - q * 0.6); } }); T0(z, 12, 'ground', (pen, t, q) => { for (let y = -7; y <= 7; y++) for (let x = -13; x <= 13; x++) { const d = Math.hypot(x, y * AS) / 14; if (d < 1 - 0.25 * F.hash(x, y, 3)) pen.mix(k.x + x, k.y + y, [8, 6, 4], 0.7 * (1 - d * 0.6) * (1 - q), true); } }); },
  };
  // over the whole floor: slime on the ground, balls and chains, your eyes in a crab
  // A creature that stands in a red mark keeps its own dark ground: without it, its letters lie loose on the red (first in the list, so every other effect goes over it)
  HD.fxSolid = (z) => {
    const f = T0(z, 1e9, 'air', (pen) => {
      if (!z.telegraphs.length) return; for (const e of z.entities) {
        if (e.kind !== 'enemy' || e.dead || e.hidden || !e.sprite || !/^hold/.test(e.enemy || '')) continue; const d = G.data.enemies[e.enemy], bg = e.spriteBg || (d && d.spriteBg); if (typeof bg !== 'function') continue; const a = e.spriteAnchor || { x: e.sprite[0].length >> 1, y: e.sprite.length >> 1 };
        for (let j = 0; j < e.sprite.length; j++) { const r = Array.from(e.sprite[j]); for (let i = 0; i < r.length; i++) { const c = r[i] === '\u00a0' ? null : bg(r[i], i, j, e); if (c) pen.put(e.x - a.x + i, e.y - a.y + j, null, null, rgb(c)); } }
      }
    }, { still: true }); z.fxs.splice(z.fxs.indexOf(f), 1); z.fxs.unshift(f);
  };
  // the moment the lump turns and starts back into the pit: its near face lights up for as long as a push counts
  HD.fxMob = HD.fxMob || {}; HD.fxMob.turn = (z, L) => { z.float(Math.round(L.x) + 2, L.y - 4, 'grroan', '#ffb060', 0.9); T0(z, HD.LUMP.WINDOW, 'air', (pen, t) => { const k = 1 - t / HD.LUMP.WINDOW; for (let j = -3; j <= 3; j++) for (let i = 0; i < 2; i++) pen.put(L.x - 1 + i, L.y + j, i ? ']' : ')', [255, 220, 130], [150 * k + 40, 80 * k + 20, 20]); for (let i = 0; i < 9; i++) pen.glow(L.x - 2 - i, L.y, [255, 180, 80], 0.4 * k * (1 - i / 9)); }); };
  HD.fxLife = (z) => { HD.fxSolid(z);
    T0(z, 1e9, 'ground', (pen, t) => { for (const q of z.slime || []) { const a = Math.min(1, (10 - (z.t - q.t)) / 2); for (let y = -(q.h >> 1); y <= q.h >> 1; y++) for (let x = -(q.w >> 1); x <= q.w >> 1; x++) { if (Math.hypot(x / (q.w / 2 + 0.6), y / (q.h / 2 + 0.6)) > 1 - 0.18 * F.hash(x + q.x, y + q.y, 2)) continue; pen.mix(q.x + x, q.y + y, lit(q.c || SLIME, 0.55 + 0.15 * F.hash(x, y, 4)), 0.75 * a, true); if (F.hash(x, y, Math.floor(t * 2)) < 0.12) pen.put(q.x + x, q.y + y, 'o', lit([220, 255, 190], a)); } } }, { still: () => !(z.slime || []).length });
    T0(z, 1e9, 'air', (pen) => {
      for (const e of z.entities) { if (e.enemy !== 'holdchain' || e.dead || !e.ball) continue; const b = e.ball, n = Math.max(2, Math.round(Math.hypot(b.x - e.x, (b.y - e.y) * AS) / 1.6)); for (let i = 1; i < n; i++) pen.put(e.x + (b.x - e.x) * i / n, e.y - 1 + (b.y - e.y + 1) * i / n, i % 2 ? 'o' : '-', [190, 200, 206]); [' ## ', '####', ' ## '].forEach((r, j) => Array.from(r).forEach((ch, i) => { if (ch !== ' ') pen.put(b.x - 2 + i, b.y - 1 + j, j === 0 ? '^' : '#', [226, 232, 236], j === 0 ? [128, 138, 146] : [62, 70, 78]); })); }
    }, { still: () => !z.entities.some((e) => e.enemy === 'holdchain' && e.woke) });
    z.visor = T0(z, 1e9, 'air', (pen) => {
      if (!z.crab) return; const p = z.player, f = W.facing(), a0 = Math.atan2(f[1], f[0]); for (let y = -26; y <= 26; y++) for (let x = -70; x <= 70; x++) { const d = Math.hypot(x, y * AS), a = Math.atan2(y * AS, x) - a0, q = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (d < 7 || q < 0.42) continue; const e = q < 0.48 || d < 8; pen.put(p.x + x, p.y + y, e ? '|' : ' ', [150, 166, 176], e ? [60, 70, 78] : [9, 10, 12]); }
    }, { anywhere: () => !!z.crab, still: () => !z.crab });
  };

  // the lump over the fire, its shadow on the ledges and its three chains
  HD.fxMob.shove = (z, L) => { F.shake(z, 2 + L.n, 0.18); F.bits(z, L.x, L.y, { n: 8 + L.n * 5, glyphs: '\'*.', colors: ['#ffd890', '#c87840'], speed: 22, life: 0.5, dir: Math.PI, spread: 1.4 }); };
  HD.fxLump = (z) => {
    const B = [[173, 51], [239, 51], [206, 78]], on = () => !!z.lump, W1 = 15, H1 = 6, face = ['  _________    ', ' /::..:..::\\_  ', '/:.::::.:..::\\ ', '|::.:.:::.:::.|', '\\.::..::.:::/  ', ' \'--..____--\'  '];
    T0(z, 1e9, 'ground', (pen) => { const L = z.lump; if (!L) return; for (let y = -3; y <= 3; y++) for (let x = -1; x <= W1; x++) if (Math.hypot((x - 7) / 8.5, y / 3.4) < 1) pen.mix(L.x + x, L.y + y + 2, [0, 0, 0], 0.55, true); }, { until: () => !on(), still: () => !z.lump || !z.lump.n });
    T0(z, 1e9, 'air', (pen, t) => {
      const L = z.lump; if (!L) return; const X = Math.round(L.x), Y = Math.round(L.y) - 3, roll = L.roll ? Math.floor(L.roll * 9) : 0;
      if (L.loose == null || L.loose < 0) for (const [bx, by] of B) { const n = Math.round(Math.hypot(bx - X - 7, (by - Y - 2) * AS) / 2), slack = L.loose == null ? 0 : (L.loose + 0.9) * 6; for (let i = 0; i < n; i++) { const k = i / n; pen.put(bx + (X + 7 - bx) * k, by + (Y + 2 - by) * k + Math.sin(k * Math.PI) * slack, i % 2 ? 'o' : '=', [186, 170, 150]); } }
      for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) { const ch = face[j][i]; if (ch === ' ') continue; const hot = Math.max(0, (j - 2) / 3) * (0.55 + 0.25 * Math.sin(t * 3 + i * 0.6)), lump = F.hash(i + roll, j, 5), c = 58 + (1 - j / H1) * 52 + lump * 16; pen.put(X + i, Y + j, ch, [200 + hot * 55, 186 - hot * 10, 170 - hot * 90], [c + hot * 100, c * 0.92 + hot * 22, c * 0.9 - hot * 25]); }
    }, { until: () => !on(), still: () => !z.lump || !z.lump.n });
  };

  // a red felt toe, out of the brick under the cells
  HD.fxSlipper = (z) => T0(z, 1e9, 'air', (pen) => { const q = z.slipper; if (!q) return; [['c', -1], ['=', 0], [')', 1]].forEach(([ch, i]) => pen.put(q.x + i, q.y - 1, ch, [255, 200, 180], [168, 54, 50])); pen.put(q.x, q.y, 'n', [255, 200, 180], [130, 40, 40]); }, { until: () => !z.slipper });
})();
