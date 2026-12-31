// The fire swamp and the hydra (65): what its events look like. Design: docs/wiki/60-realm-spec.md and the page in brackets; how it plugs in: 71-realm-build.md.
// THE HYDRA'S BODY is drawn here, every frame, over W.fx: a mound, a tail, and any number of necks, each a tube along a curve
// from the body (or from a fork in another neck) to its head. Only a head that is down on the floor is an entity
// (fire-boss.js); everything else is picture. One rule makes a crowd of heads readable, with the colours off as well
// (65, "How a crowd of heads can be read"): UP AND SHUT is small, dark and drawn against the hill; DOWN AND OPEN is twice
// the size, bright, and on the floor.
(function () {
  const W = G.world, fx = W.fx, AS = W.CELL_ASPECT, F = G.realm.fire, FX = F.fx = {}, { hash, beat, fade, mix } = fx;
  const NIGHT = [22, 28, 74], PLATE = [74, 96, 186], RIM = [150, 176, 246], TEAL = [64, 196, 178], EYE = [255, 84, 224], BONE = [246, 238, 214], RED = [226, 58, 52], FLESH = [92, 18, 26], HEAL = [96, 255, 220];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;

  // ---------------------------------------------------------------- the heads
  // three kinds, three outlines: long and flat (bite), square (jet), round (bomb). up: shut, watching. mid: open, for the
  // way down and for the roar. down: on the floor. O o - are eyes, V A teeth, * the inside of the mouth. bite looks right; mirrored for left
  const H = FX.HEADS = {
    bite: {
      up: ['  _/^\\__/^\\_  ', ' /_ o    o _\\ ', '<____________>', "  'v'v''v'v'  "],
      mid: ['   _/\\_/\\__      ', " .'  (O)   '--.  ", '|       __VVVVV> ', '|      (******   ', "|       ''AAAAA> ", " '.__________.'  "],
      down: ["       _/\\___/\\__                ", "   _.-'     ___   ''--..__       ", " .'        ( O )     .    ''-._  ", "/           ---    ___________:> ", "|           _.VV*V**V**V**V**V   ", "|        .*****                  ", "|       (*****                   ", "|        '*****                  ", "|           '.AA*A**A**A**A**A   ", " \\            ''''''''''''''':>  ", "  '._                    __.-'   ", "     '''--------------'''        "] },
    jet: {
      up: ['/|_______|\\', '| o     o |', '|   ...   |', '|_v_v_v_v_|'],
      mid: [' /|_________|\\ ', ' | (O)   (O) | ', ' |___________| ', '  \\V*V*V*V*V/  ', '   |*******|   ', '   /A_A_A_A\\   '],
      down: ['  /\\_             _/\\  ', "  | '\\___________/' |  ", ' .|  ___       ___  |. ', '/ | ( O )     ( O ) | \\', "|     '''  . .  '''   |", '|_____________________|', ' \\VV*VV*VV***VV*VV*VV/ ', '  |*****************|  ', '  |*****************|  ', '  /AA_AA_AA___AA_AA_\\  ', "  '-----------------'  "] },
    bomb: {
      up: ['  .-^-^-.  ', ' ( o   o ) ', '(  -----  )', " '-.___.-' "],
      mid: ['   .-^^-^^-.   ', '  ( (O) (O) )  ', ' (  .VVVVV.  ) ', ' (  (*****)  ) ', "  '. 'AAA' .'  ", "    '-...-'    "],
      down: ['     _.-^^^-^^^-._     ', "   .'  ___   ___  '.   ", '  /   ( O ) ( O )   \\  ', ' |     ---   ---     | ', '|    .VVV*VVV*VVV.    |', '|   (*************)   |', '|   (*************)   |', " \\   'AAA*AAA*AAA'   / ", "  '._    (_ _)    _.'  ", "     '--._____.--'     "] },
  };
  const FLIP = { '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<', '[': ']', ']': '[', '{': '}', '}': '{' };
  const flip = (S) => { const w = Math.max(...S.map((r) => r.length)); return S.map((r) => Array.from(r.padEnd(w)).reverse().map((c) => FLIP[c] || c).join('')); };
  for (const k in H) { H[k].flip = {}; for (const p of ['up', 'mid', 'down']) { const w = Math.max(...H[k][p].map((r) => r.length)); H[k][p] = H[k][p].map((r) => r.padEnd(w)); H[k].flip[p] = flip(H[k][p]); } }
  FX.sprite = (h, pose) => (h.dir < 0 ? H[h.kind].flip : H[h.kind])[pose];
  const inner = new Map(), mask = (S) => { let m = inner.get(S); if (!m) { m = S.map((r) => [r.search(/\S/), r.trimEnd().length - 1]); inner.set(S, m); } return m; };
  // the open mouth: teeth and what is between them. A blow on one of these cells counts in full
  // where a blow gets in: the mouth, and the jaw round it on the same rows (the outline is closed, so nobody could touch the mouth itself)
  FX.hit = (S, i, j) => { const row = S[j] || '', bite = S[0].length > 30, ok = (r) => /[VA*]/.test(r || ''); if (ok(row)) { const a = row.search(/[VA*]/), b = row.length - 1 - Array.from(row).reverse().join('').search(/[VA*]/); return i >= a - (bite ? 3 : 6) && i <= b + (bite ? 3 : 6); } return !bite && j > 4 && S.slice(0, j).some(ok); };
  FX.soft = (S, i, j) => 'VA*'.includes((S[j] || '')[i] || ' ');

  // o: { dim 0..1, wound 0..1, closing 0..1, wet, glow, asleep, wide, white }
  function head(pen, h, S, x, y, o) {
    const m = mask(S), w = S[0].length, x0 = Math.round(x) - Math.round((w - 1) / 2), y0 = Math.round(y) - Math.round((S.length - 1) / 2), n = beat(pen.z.t, 9), dim = o.dim;
    for (let j = 0; j < S.length; j++) for (let i = m[j][0]; i <= m[j][1] && i >= 0; i++) {
      const c = S[j][i], X = x0 + i, Y = y0 + j, up = 1 - j / S.length; let g = c, col = fade(mix(PLATE, RIM, 0.25 + 0.55 * up), dim), bg = fade(NIGHT, 0.7 + 0.9 * dim * up);
      if (c === 'O' || c === 'o') { if (o.asleep) { g = '-'; col = fade(RIM, dim); } else { if (o.wide) g = 'O'; col = fade(EYE, Math.max(0.75, dim)); if (o.wide || c === 'O') bg = [70, 12, 60]; } }
      else if ('VAv'.includes(c)) { col = fade(BONE, c === 'v' ? dim : 1); if (c !== 'v') bg = FLESH; }
      else if (c === '*') {
        const q = hash(X, Y, n);
        if (h.kind === 'bite') { g = q < 0.2 ? '~' : ' '; col = [220, 90, 90]; bg = mix(FLESH, [150, 26, 34], 0.4 + 0.4 * q); }
        else { const heat = 0.28 + 0.42 * (o.glow || 0) + 0.3 * fx.soft(X * 0.5, Y * 0.7 + pen.z.t * 5) - 0.1 * q; g = q < 0.4 ? '*' : q < 0.7 ? '^' : ' '; col = fx.heat(Math.min(1, heat + 0.25)); bg = fade(fx.heat(heat), 0.75); }
      } else if (c === ' ') { g = (X + Y * 2) % 5 === 0 ? '\'' : (X * 3 + Y) % 7 === 0 ? ',' : ' '; col = fade(PLATE, dim * 0.6); }
      else if (c === '^') col = fade(TEAL, dim);
      if (o.wet && hash(X, Y, 3) < 0.25) col = mix(col, HEAL, 0.55);
      if (o.white) col = [255, 255, 255];
      pen.put(X, Y, g, col, bg);
    }
    // the wound: slashes across the skin, more of them the worse it is; closing, they turn teal and shrink from the ends
    if (o.wound > 0.02) {
      const cuts = Math.max(1, Math.round(o.wound * 5)), L = Math.max(1.4, S.length * 0.62), side = h.dir < 0 ? -1 : 1, shut = o.closing > 0;
      for (let q = 0; q < cuts; q++) {
        const cx = x0 + w * ((side < 0 ? 0.88 : 0.12) + side * 0.76 * ((q * 2 + 1) % 5) / 5), cy = y0 + S.length * (h.kind === 'bite' ? 0.62 : 0.34), k = 1 - o.closing;
        for (let s = -L * k; s <= L * k; s += 0.5) { const X = Math.round(cx - s * 0.9), Y = Math.round(cy + s * 0.5), J = Y - y0, I = X - x0; if (J < 0 || J >= S.length || I < m[J][0] || I > m[J][1] || 'VA*'.includes(S[J][I])) continue; pen.put(X, Y, '╱', shut ? mix(HEAL, [255, 255, 255], 0.3) : [255, 120, 96], shut ? [14, 96, 88] : [120, 16, 18]); }
      }
    }
  }
  FX.head = head;

  // ---------------------------------------------------------------- the necks
  // P: points about half a column apart. w0, w1: how thick, in columns, at the two ends
  function tube(pen, P, w0, w1, o) {
    const cells = new Map(), n = P.length; let s = 0;
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], dx = b[0] - a[0], dy = (b[1] - a[1]) * AS, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, w = lerp(w0, w1, i / (n - 1)) / 2; if (i) s += Math.hypot(P[i][0] - P[i - 1][0], (P[i][1] - P[i - 1][1]) * AS);
      for (let j = -w; j <= w; j += 0.5) { const X = Math.round(P[i][0] - uy * j), Y = Math.round(P[i][1] + ux * j / AS), k = Y * 4096 + X, was = cells.get(k); if (!was || Math.abs(was.j) > Math.abs(j)) cells.set(k, { X, Y, j, w, s, ux, uy }); }
    }
    const L = s;
    for (const c of cells.values()) {
      const flat = Math.abs(c.ux) > 0.62, v = c.j / (c.w || 1), under = flat ? v * (c.ux >= 0 ? 1 : -1) : 0;   // under: 1 on the side of it that faces the ground
      const belly = flat ? under > 0.25 : Math.abs(v) < 0.4, link = Math.floor(c.s) % 4 === 0;
      let g, col;
      if (belly) { g = link ? ' ' : flat ? '=' : '≡'; col = fade(TEAL, 0.95); } else if (flat) { g = '(#)'[((Math.floor(c.s) + (c.Y & 1)) % 3 + 3) % 3]; col = mix(PLATE, RIM, under < -0.5 ? 0.7 : 0.1); } else { g = v * (c.uy >= 0 ? 1 : -1) > 0 ? '(' : ')'; col = mix(PLATE, RIM, 0.35); }
      let bg = fade(NIGHT, link ? 0.55 : 1.15); if (belly) bg = mix(bg, [10, 50, 56], 0.6);
      // the glow that runs up a neck before its head comes; and the fire on its way to an open mouth
      if (o.run != null) { const d = Math.abs(c.s / L - o.run) * L; if (d < 9) { const q = 1 - d / 9; bg = mix(bg, [255, 120, 40], 0.75 * q); col = mix(col, [255, 236, 170], 0.8 * q); } }
      if (o.hot && belly) { const q = 0.35 + 0.35 * fx.soft(c.s * 0.25 - pen.z.t * 9, 1); bg = mix(bg, [255, 110, 30], q * o.hot); col = mix(col, [255, 220, 140], q * o.hot); }
      // cuts on the neck behind the head, so that a wound shows on one that has gone up as well
      if (o.wound > 0.02) { const at = L - 6 - Math.round(c.j * 0.8), k = Math.floor((at - c.s) / 5), r = (at - c.s) - k * 5; if (k >= 0 && k < Math.ceil(o.wound * 4) && r < 1.3 && Math.abs(v) < 0.95 * (1 - o.closing) + 0.05) { const shut = o.closing > 0; g = flat ? '╱' : '═'; col = shut ? HEAL : [255, 116, 92]; bg = shut ? [16, 110, 100] : [128, 14, 18]; } }
      if (o.stiff) { col = mix(col, [150, 150, 160], 0.7); bg = mix(bg, [40, 40, 48], 0.7); }
      const m = o.marks && o.marks.has(c.Y * 4096 + c.X); col = fade(col, o.dim); bg = fade(bg, 0.35 + 0.65 * o.dim); pen.put(c.X, c.Y, m ? '·' : g, m ? fade(col, 0.6) : col, m ? null : bg);   // a mark on the floor is seen through it
    }
  }
  FX.tube = tube;
  const bez = FX.bez = (a, b, c, d) => { const n = Math.max(8, Math.ceil((Math.hypot(b[0] - a[0], (b[1] - a[1]) * AS) + Math.hypot(c[0] - b[0], (c[1] - b[1]) * AS) + Math.hypot(d[0] - c[0], (d[1] - c[1]) * AS)) * 1.7)), P = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t; P.push([a[0] * A + b[0] * B + c[0] * C + d[0] * D, a[1] * A + b[1] * B + c[1] * C + d[1] * D]); } return P; };

  // where a head's neck runs now. h.x, h.y: the middle of the head; h.base: where it grows from; h.k: 0 up .. 1 down
  FX.neck = (h) => {
    if (h.via || (h.state === 'sunk' && h.t > 0.7)) { const b = h.base, x = h.seat, y = F.hydra.foot(x) + 3; return bez(b, [b[0], b[1] - 5], [x, y - 13], [x, y]); }   // through the floor: only the part of it on this side
    const b = h.base, side = Math.sign(h.x - b[0]) || 1, k = h.k, bite = h.kind === 'bite', up = bite ? [h.x - side * 5, h.y - 5] : [h.x, h.y + 6], rise = Math.min(8, 3 + Math.abs(h.x - b[0]) * 0.12);
    const S = FX.sprite(h, 'down'), backX = bite ? h.x - h.dir * (S[0].length / 2 - 2) : h.x, end = [lerp(h.x, backX, k), lerp(h.y + (bite ? -1 : 1), h.y - (bite ? 0 : S.length / 2 - 1), k)];
    const over = bite ? [backX - h.dir * 12, h.y - 7] : [h.x, h.y - 12];
    return bez(b, [b[0] + side * 5 * (1 - k * 0.5), b[1] - rise], [lerp(up[0], over[0], k), lerp(up[1], over[1], k)], end);
  };
  const thick = FX.thick = (h) => Math.max(3.2, 6.2 - h.gen * 0.75);

  // ---------------------------------------------------------------- the body
  // B.fire 0..1: how much is left in it. The cracks between the plates of its belly go from white hot to dark
  function body(pen, B) {
    const { x: cx, y: cy, rx, ry } = B.body, t = pen.z.t, breath = Math.sin(t * 1.6) * 0.25;
    tube(pen, B.tail, 9, 2, { dim: 0.62, hot: B.fire * 0.8 });
    for (let y = Math.floor(cy - ry); y <= cy + ry * 0.75; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x - cx) / rx, v = (y - cy) / (ry + breath), d = u * u + v * v; if (d > 1) continue;
      const bu = (x - cx) / (rx * 0.56), bv = (y - cy - ry * 0.3) / (ry * 0.85), bd = bu * bu + bv * bv, light = clamp(0.95 - v * 0.35 - Math.abs(u) * 0.35, 0.35, 1);
      if (bd < 1 && bd > 0.1 + 0.9 * B.fire) {   // gone out: it goes dark from the edges in, and what still glows is what's left
        const row = y - Math.floor(cy - ry), sag = Math.round(bu * bu * 2.4), crack = (row + 30 - sag) % 3 === 0, edge = bd - 0.1 - 0.9 * B.fire < 0.05; pen.put(x, y, crack ? '▬' : (x + row) % 4 === 0 ? '=' : ' ', edge ? fx.heat(0.45) : crack ? [58, 50, 58] : [44, 42, 52], [20, 17, 22]);
      } else if (bd < 1) {   // the belly: broad plates in rows, fire in the cracks between
        const row = y - Math.floor(cy - ry), sag = Math.round(bu * bu * 2.4), crack = (row + 30 - sag) % 3 === 0, joint = (x + (Math.floor((row + 30 - sag) / 3) % 2) * 6 + 600) % 12 === 0;
        const gap = B.gape > 0 && B.looseMost ? Math.max(0.35, B.loose / B.looseMost) : 0, open = gap > 0.05 && (row + 30 - sag) % 3 === 1 && hash(x >> 1, row, 6) < gap + 0.1, shut = B.loose && !B.black && !(B.gape > 0) && (row + 30 - sag) % 3 === 2 && fx.soft(x * 0.12 - t * 1.5, row * 0.7) > 0.62;   // opened by a fall: the cracks gape, and draw shut along a teal line
        if (open) pen.put(x, y, '▓', fx.heat(1), fx.heat(0.8)); else if (shut) pen.put(x, y, '~', HEAL, fade([26, 120, 108], 0.8)); else if (crack || joint) { const q = B.fire * (0.62 + 0.38 * fx.soft(x * 0.22, y * 0.5 - t * 1.4)); pen.put(x, y, crack ? '▬' : '┃', fx.heat(clamp(q * 1.05, 0.06, 1)), fade(fx.heat(clamp(q * 0.85, 0.02, 1)), 0.75)); }
        else pen.put(x, y, (x + row) % 4 === 0 ? '=' : ' ', fade(TEAL, 0.75 * light), mix(fade([14, 62, 70], light), [200, 70, 20], B.fire * 0.12));
      } else { const e = d > 0.86, c = (x + (y & 1) * 2) % 4; pen.put(x, y, e && v < 0 ? '▄' : c === 0 ? '(' : c === 1 ? 'v' : c === 2 ? ')' : ' ', fade(mix(PLATE, RIM, e ? 0.6 : 0.05), light * 0.85), fade(NIGHT, 0.6 + light * 0.6)); }
    }
  }
  // a stump: k 0 fresh .. 1 about to open. held: charred black
  function stump(pen, s) {
    const t = pen.z.t, k = s.k, r = 2.6 + 3.6 * k + (k > 0.6 ? Math.sin(t * (6 + 14 * k)) * 0.4 : 0), q = beat(t, 8), two = k > 0.72 ? (k - 0.72) / 0.28 * 2.6 : 0;
    for (let y = -4; y <= 4; y++) for (let x = -10; x <= 10; x++) {
      const d = Math.min(Math.hypot(x - two, y * AS), Math.hypot(x + two, y * AS)); if (d > r) continue; const e = d > r - 1.3, h = hash(x, y, q);
      pen.put(s.x + x, s.y + y, e ? (x < 0 ? '(' : ')') : h < 0.5 ? '@' : 'o', s.held ? (s.cracks && hash(x, y, beat(t, 7)) < 0.55 ? fx.heat(0.75 + 0.25 * Math.sin(t * 9)) : fade([210, 90, 50], 0.4 + h * 0.4)) : e ? mix(RED, HEAL, k) : mix([255, 130, 110], [200, 255, 236], k * h), s.held ? [20, 14, 16] : mix([110, 14, 20], [26, 120, 108], k * 0.8));
    }
    // two of them, pushing out of it already, growing while you look: the size of a cat, then of a dog
    if (!s.held && k > 0.3) for (const d of [-1, 1]) { const S = k > 0.65 ? ['.^^^.', '(o o)', " 'v' "] : ['(oo)', " '' "], X = Math.round(s.x + d * (3 + 8 * k) - S[0].length / 2), Y = Math.round(s.y - 2 - 3 * k + Math.sin(t * 5 + d) * 0.5); S.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ' || (j === 1 && S.length > 2)) pen.put(X + i, Y + j, c, c === 'o' ? EYE : c === '^' ? HEAL : RIM, fade(NIGHT, 1.1)); })); }
  }

  // ---------------------------------------------------------------- all of it, back to front
  FX.hydra = (z, B) => {
    const marks = () => { const s = new Set(); for (const g of z.telegraphs) if (g.style !== 'light') for (const c of g.cells) s.add(c.y * 4096 + c.x); return s; };
    const opts = (h, dim) => ({ dim, wound: h.wound, closing: h.closing, wet: h.wet > 0, asleep: h.state === 'sleep', wide: ['lean', 'roar', 'peck'].includes(h.state), glow: h.glow || 0, white: h.hitT > 0 }), order = (a, b) => a.y - b.y;
    fx.add(z, { life: 1e9, until: () => B.gone, draw(pen) {
      if (B.heap) return heap(pen, B); const M = marks(); body(pen, B);
      for (const T of B.trunks) tube(pen, T.pts, T.w + 0.6, T.w, { dim: 0.62, marks: M });
      const under = (h) => h.state === 'sunk' && h.t > 0.7; for (const h of B.heads) if (h.via || under(h)) { const x = Math.round(h.seat), y = F.hydra.foot(x) + 3; for (let i = -7; i <= 7; i++) for (let j = -1; j <= 1; j++) if (Math.hypot(i / 7, j / 1.4) < 1) pen.put(x + i, y + j, '~', fx.heat(0.7 + 0.2 * Math.sin(pen.z.t * 6 + i)), fx.heat(0.35)); }
      const up = B.heads.filter((h) => h.k < 0.5).sort(order), dn = B.heads.filter((h) => h.k >= 0.5).sort(order);
      if (B.heads.length <= F.T.HYDRA.crowd) for (const h of up) tube(pen, FX.neck(h), thick(h), thick(h) * 0.8, { dim: h.state === 'lean' ? 0.95 : 0.6, wound: h.wound, closing: h.closing, run: h.run, marks: M });
      for (const s of B.stumps) { tube(pen, s.pts, s.w + 0.6, s.w, { dim: 0.7, marks: M }); stump(pen, s); }
      for (const h of up) head(pen, h, FX.sprite(h, h.k > 0.2 ? 'mid' : 'up'), h.x, h.y, opts(h, h.state === 'lean' ? 1 : 0.68));
      for (const h of dn) tube(pen, FX.neck(h), thick(h) + 0.8, thick(h), { dim: 1, wound: h.wound, closing: h.closing, hot: h.glow, marks: M });
      for (const d of B.dying) FX.dying(pen, d);
    } });
    fx.add(z, { life: 1e9, layer: 'air', until: () => B.gone, draw(pen) {   // over the engine's own drawing of them, for the inside of the mouth
      if (B.heap) return; edges(pen, B); for (const h of B.heads) if (h.kind === 'bite' && h.state === 'down' && h.blow && !h.forced) { const n = beat(pen.z.t, 12); for (let i = 0; i < 36; i++) for (const j of [-5, 5]) if ((i + n * h.dir * -1 + 300) % 4 < 2) pen.put(Math.round(h.x) + h.dir * (i - 6), Math.round(h.y) + j, h.dir > 0 ? '»' : '«', [255, 236, 190], [150, 30, 20]); }   // where its jaws are about to go, drawn over everything for (const h of B.heads) { if (h.aimed) for (const [x, y, k] of h.aimed) if ((x + y) % 3 === 0) pen.put(x, y, '·', fx.heat(0.5 + 0.3 * k), null); if (h.flame) flame(pen, h); }
      for (const h of B.heads.filter((h) => h.k >= 0.5 && !(h.state === 'sunk' && h.t > 0.7)).sort(order)) head(pen, h, FX.sprite(h, h.k > 0.85 && h.state !== 'roar' ? 'down' : 'mid'), h.x, h.y, opts(h, 1));
      for (const h of B.heads) if (h.hat && h.ent) { const S = F.LID.big, q = FX.sprite(h, 'down'), wob = Math.round(Math.sin(pen.z.t * 5) * 0.6), x0 = Math.round(h.x) - (S[0].length >> 1) + (h.kind === 'bite' ? h.dir * 3 : 0) + wob, y0 = Math.round(h.y) - Math.round((q.length - 1) / 2) - 1; S.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(x0 + i, y0 + j, c, j ? [168, 156, 148] : [226, 214, 204], [58, 48, 46]); })); }   // the stone it's wearing, over its eyes
    } });
  };
  // a head at work beyond the edge of the screen (over the top of it in a short window): its light on that side, at its own height, with a tongue pointing the way it lies
  function edges(pen, B) {
    const o = W._org; if (!o) return; const v = { x0: o[0] + 1, y0: o[1], x1: o[0] + W.VIEW_W - 2, y1: o[1] + W.VIEW_H - 1 }, t = pen.z.t;
    for (const h of B.heads) { if (!['lean', 'come', 'down'].includes(h.state)) continue; const off = h.x < v.x0 - 2 ? -1 : h.x > v.x1 + 2 ? 1 : 0; if (!off) { if (h.y < v.y0 - 2) for (let i = -7; i <= 7; i++) { const n = Math.max(1, Math.round((8 - Math.abs(i)) / 2.6 + 0.4 * Math.sin(t * 9 + i))), q = h.state === 'lean' ? 0.5 : 0.75; for (let j = 0; j < n; j++) pen.put(h.x + i, v.y0 + j, j === n - 1 ? 'v' : '|', fx.heat(q), fade(fx.heat(q * (1 - j / 5)), 0.8)); } continue; } const heat = h.state === 'lean' ? 0.45 : h.flame ? 0.95 : 0.7, X = off < 0 ? v.x0 : v.x1, Y = clamp(Math.round(h.at ? h.at.y : h.y), v.y0 + 3, v.y1 - 3);
      for (let j = -4; j <= 4; j++) { const w = Math.round((5 - Math.abs(j)) * (0.8 + 0.25 * Math.sin(t * 9 + j))); for (let i = 0; i < w; i++) pen.put(X - off * i, Y + j, j === -1 && i === 1 ? 'O' : j === 1 && i > 0 ? 'v' : ' ', j === -1 && i === 1 ? EYE : [240, 232, 214], j === -1 && i === 1 ? NIGHT : fade(fx.heat(heat * (1 - i / 6)), 0.8)); } }   // an eye and a row of teeth, coming in at the side: who that light belongs to
  }
  // its breath: white where it leaves the teeth, tongues running down it, red at the edges
  function flame(pen, h) { const t = pen.z.t; for (const [x, y, k, u] of h.flame) { const n = fx.soft(x * 0.4, y * 0.55 - t * 15), q = (1.02 - k * 0.35 - u * u * 0.45) * (0.6 + 0.5 * n); if (q < 0.24) continue; pen.put(x, y, n > 0.7 ? '*' : n > 0.48 ? '^' : n > 0.3 ? '~' : ' ', fx.heat(Math.min(1, q + 0.25)), fade(fx.heat(q), 0.9)); } }
  // the end: stumps opening all along it into heads the size of dogs, then of cats, thirty and fifty of them
  FX.crowd = (pen, B, k) => { const n = Math.floor(54 * k), t = pen.z.t, { x: cx, y: cy } = B.body; for (let i = 0; i < n; i++) { const a = hash(i, 3, 7), big = i < 16, x = Math.round(cx + (hash(i, 1, 7) - 0.5) * (70 + 80 * a)), y = Math.round(cy - 6 + (hash(i, 2, 7) - 0.4) * 17 - 3 * k + Math.sin(t * 3 + i) * 0.6); const S = big ? ['.^^^.', '(o o)', " 'v' "] : ['(oo)', " '' "]; for (let j = -1; j > -5; j--) pen.put(x + 2, y + S.length + 3 + j, ')', PLATE, fade(NIGHT, 0.8)); S.forEach((r, j) => Array.from(r).forEach((c, q) => { if (c !== ' ' || (j === 1 && big)) pen.put(x + q, y + j, c, c === 'o' ? EYE : c === '^' ? TEAL : RIM, fade(NIGHT, 1.1)); })); if (hash(i, Math.floor(t * 2), 9) < 0.2) pen.put(x + 2, y - 1 - Math.floor((t * 4 + i) % 3), "'", [130, 126, 136], null); } };
  // and afterwards: the hill, lying on it. One neck across the top, and the red going out
  function heap(pen, B) { const { x: cx, y: cy } = B.body, t = pen.z.t, cold = clamp((t - B.heapT) / 9, 0, 1); for (let y = -13; y <= 9; y++) for (let x = -62; x <= 62; x++) { const d = Math.hypot(x / 62, (y - 9) / 22); if (d > 1 - 0.07 * hash(x >> 2, y, 4)) continue; const b = hash(Math.floor((x + (y & 1) * 3) / 6), y >> 1, 5), edge = (x + (y & 1) * 3 + 600) % 6 === 0, red = b < 0.3 && edge; const L = 0.35 + 0.5 * (1 - d) + 0.25 * b; pen.put(cx + x, cy + y, red ? '┃' : edge ? '▏' : b > 0.7 ? '▒' : ' ', red ? fx.heat(clamp(0.6 - 0.75 * cold + (x + 62) / 400, 0.05, 1)) : fade([150, 124, 132], L), fade([62, 46, 54], L)); }
    const P = []; for (let i = 0; i <= 90; i++) { const u = i / 90; P.push([cx - 34 + 68 * u, cy - 8 - 3.5 * Math.sin(u * Math.PI) + 5 * Math.max(0, u - 0.8) * 5 * 0.4]); } tube(pen, P, 7, 5, { dim: 0.8 });
    if (B.thumb != null && B.thumb < 2.4) { const u = Math.sin(clamp(B.thumb / 2.4, 0, 1) * Math.PI); if (u > 0.25) { pen.put(cx + 21, cy + 6, 'o', EYE, NIGHT); pen.put(cx + 20, cy + 6, '(', RIM, NIGHT); pen.put(cx + 22, cy + 6, ')', RIM, NIGHT); } } }
  // a neck that has been cut: stiff at once, then it goes link by link from the head back towards the hill. d.keep: the share that stays as the stump's
  FX.dying = (pen, d) => {
    const t = pen.z.t - d.t0, n = d.pts.length, cut = clamp((t - 0.35) / 0.75, 0, 1), end = Math.floor(n * (1 - cut * (1 - d.keep))); if (end > 6) tube(pen, d.pts.slice(0, end), d.w + 0.6, d.w, { dim: 1, stiff: true });
    if (t < 0.35) head(pen, d.h, FX.sprite(d.h, 'down'), d.h.x, d.h.y, { dim: 1, wound: 1, closing: 0, white: t < 0.1 });
    else if (cut < 1) { const p = d.pts[Math.max(0, end - 1)], n2 = beat(t, 20); for (let i = 0; i < 22; i++) { const a = hash(i, n2, 1) * 6.28, r = hash(i, n2, 2) * 9; pen.put(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r / AS, '*#°\''[i & 3], fx.heat(0.5 + 0.5 * hash(i, n2, 3))); } }
  };
})();
