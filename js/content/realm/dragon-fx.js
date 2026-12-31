// THE CLOCK AND THE DRAGON: what everything there looks like. Pictures only, over js/world/fx.js: what is solid, marked or hurt
// is decided in dragon.js and dragon-boss.js. Design: docs/wiki/69-castle.md part 3.
(function () {
  const W = G.world, fx = W.fx, RL = G.realm, D = RL.dragon, AS = W.CELL_ASPECT, TAU = Math.PI * 2, T = D.T, { CX, CY, CW, POL, at, near } = D;
  const { hash, beat, fade, mix } = fx, FX = D.fx = {}, rgb = W.rgb;
  const BRASS = [214, 176, 96], VIOLET = [168, 120, 255], AMBER = [255, 206, 120];
  const nearYou = (z, x, y, far) => Math.max(0, 1 - Math.hypot(z.player.x - x, (z.player.y - y) * AS) / (far || 90));
  FX.jolt = (z, x, y, px, t) => { const a = (0.35 + 0.65 * nearYou(z, x, y)) * px; fx.shake(z, a, t); };

  // ---------------------------------------------------------------- the hands
  // iron: dark, with one bright edge toward the light and one black one. While you push, the strain runs out along it from your
  // shoulder both ways, as heat: when it has reached both ends the hand goes
  const EDGE = (m, l) => { const a = (m - 15) * TAU / 60; return fx.strokeOf(Math.cos(a) * 10, Math.sin(a) * 10 / AS); };
  FX.held = (z) => !!z.brain && z.brain.st === 'fight' && z.brain.feet.some((F) => F.st === 'on');   // a foot is on it: pushing warms the foot, not the hand
  function drawHand(pen, z, cells, H, m, big) {
    const h = z.hand, a = m * TAU / 60, lit = Math.cos(a) * 0.55 - Math.sin(a) * -0.3, edge = EDGE(m), eye = H.long * 0.76, R = H.long * 0.088;
    for (const c of cells) pen.put(c.x + 1, c.y + 1, null, [70, 64, 90], [8, 6, 12]);   // its shadow on the floor
    const reach = big && h.load > 0 && !FX.held(z) ? 12 + h.load * 50 : -1, warm = Math.max(0.4, h.load), hot = big ? Math.max(0, 1 - h.ring * 3) : 0;
    for (const c of cells) {
      const e = c.d / c.h, rim = Math.abs(c.d) > c.h - 1.15, side = e < 0 ? 1 : -1;   // the side you push from, and the far one
      let v = 0.42 + 0.3 * (lit > 0 ? side : -side) * Math.min(1, Math.abs(e) * 1.2), g = ' ', col = [150, 146, 176];
      if (Math.hypot(c.l - eye, c.d) < R - 1.7) { pen.put(c.x, c.y, ' ', [0, 0, 0], [20, 17, 32]); continue; }
      if (rim) g = edge; else if (Math.round(c.l) % 8 === 0 && Math.abs(c.d) < 1) { g = 'o'; col = BRASS; } else if (Math.abs(c.d) < 0.8) { g = edge; col = [92, 88, 116]; }
      if (c.l < -H.back + 9 && !rim) { g = ' '; }
      let bg = [96 * v + 16, 94 * v + 16, 128 * v + 24]; const heat = reach > 0 && Math.abs(c.l - h.pushL) < reach ? 0.25 + 0.75 * warm * (0.6 + 0.4 * Math.max(0, 1 - Math.abs(Math.abs(c.l - h.pushL) - reach) / 6)) : 0;
      if (heat) { bg = mix(bg, mix([140, 62, 26], [236, 150, 60], warm * warm), heat * 0.8); col = mix(col, [255, 224, 160], heat * 0.85); }
      if (hot) { bg = mix(bg, [220, 200, 170], hot * 0.5); col = mix(col, [255, 250, 230], hot * 0.7); }
      pen.put(c.x, c.y, g, rim ? mix(col, side > 0 === lit > 0 ? [232, 228, 250] : [84, 80, 108], 0.6) : col, bg);
    }
  }
  FX.hands = (z) => fx.add(z, { life: 1e9, still: () => z.hand.st === 'rest' && !z.hand.load && z.hand.ring > 0.6, draw(pen) {
    const h = z.hand; if (!h || !h.cells) return; drawHand(pen, z, h.small, T.small, D.smallAt(h.smallOff ? h.k : h.m) + (h.smallOff || 0), false); drawHand(pen, z, h.cells, T.hand, h.m, true);
    if (z.t - (h.wrongT || -9) < 0.2) for (const c of h.cells) if (Math.hypot(c.x - z.player.x, (c.y - z.player.y) * AS) < 4) pen.glow(c.x, c.y, [120, 120, 160], 0.2);
  } });
  // your heels while you push: grit thrown back from under them, more of it the nearer the hand is to going
  FX.heels = (z) => {
    const h = z.hand, p = h.pushAt; if (!p) return; const back = Math.atan2(-p.dy * AS, -p.dx);
    fx.bits(z, p.x - p.dx, p.y - p.dy * 0.6, { n: 2 + Math.round(h.load * 5), glyphs: '.,\'`', colors: ['#8a84a0', '#6e6884', '#b0a8c4'], speed: 12 + 16 * h.load, life: 0.4, dir: back, spread: 0.8, up: 2 + 4 * h.load, layer: 'ground' });
    if (h.load > 0.35) fx.bits(z, CX, CY, { n: Math.round(1 + h.load * 5), glyphs: '*\'.', colors: ['#ffe08a', '#ffb050', '#fff6d8'], speed: 20 + 26 * h.load, life: 0.45, up: 6 });
  };
  // the clack: the point drops into its stone. The stone jumps and lights, a ring runs out from it, the whole face answers
  FX.clack = (z, k, dir) => {
    const s = D.STONES[((k % 60) + 60) % 60], h = z.hand, back = dir < 0;
    fx.wave(z, s.x, s.y, { r: 26, t: 0.42, glyphs: '▒░·', color: back ? '#8a6ac8' : '#e8c880', thick: 3 }); fx.wave(z, CX, CY, { r: 16, t: 0.3, glyphs: '░·', color: '#c8a860', from: 5 });
    fx.bits(z, s.x, s.y, { n: 26, glyphs: '*\'.▪°', colors: back ? ['#c8a8ff', '#8a6ac8'] : ['#ffe8b0', '#e8b860', '#ffffff'], speed: 40, life: 0.7, up: 12, w: 5 }); fx.bits(z, CX, CY, { n: 16, glyphs: '*\'.', colors: ['#ffe08a', '#ffb050'], speed: 44, life: 0.5, up: 8 });
    // dust jumps off the floor all down the length of it, on the side it came to rest
    const cs = h.cells.filter((c) => c.h - Math.abs(c.d) < 1.2 && Math.sign(c.d) === dir && c.l > 6);
    fx.add(z, { life: 0.5, draw(pen, t, q) { for (const c of cs) { const n = hash(c.x, c.y, 5); if (n < q) continue; const a = POL.m[c.y * CW + c.x] * TAU / 60, o = (2 + 7 * n) * (1 - (1 - q) ** 2) * dir; pen.put(c.x + Math.cos(a) * o, c.y + Math.sin(a) * o / AS, n > 0.7 ? '°' : n > 0.4 ? '.' : '\'', fade([190, 180, 210], 1 - q * 0.8)); } } });
    // and the tick goes round the track both ways and meets on the far side
    fx.add(z, { life: 0.7, draw(pen, t, q) { const w = q * 30; for (const st of D.STONES) { const g = Math.abs(near(st.m, k)), v = 1 - Math.abs(g - w) / 2.2; if (v > 0) for (let i = -2; i <= 2; i++) { pen.glow(st.x + i, st.y, back ? VIOLET : AMBER, v * 0.75); } } } });
    FX.jolt(z, s.x, s.y, 7, 0.26); const f = at(h.m, 40); // the minute itself: the wedge of floor between the two stones, lit as it's won and draining as it's lost, and the word on your side of the hand
    const a0 = Math.min(k, k - dir), wedge = []; for (let i = 0; i < POL.r.length; i++) if (POL.r[i] > 7 && POL.r[i] < 62) { const d = near(POL.m[i], a0); if (d >= 0 && d <= 1) wedge.push([i % CW, Math.floor(i / CW), d, POL.r[i]]); }
    const w0 = at(h.m - (back ? 5 : 4.4), 33), word = back ? 'clack' : 'CLACK';
    fx.add(z, { life: 0.95, layer: 'air', draw(pen, t, q) { const v = (1 - q) * (1 - q); for (const [x, y, d, l] of wedge) { const e = back ? Math.max(0, v - (1 - l / 62) * q) : v; pen.glow(x, y, back ? VIOLET : AMBER, e * 0.6); } for (let i = 0; i < 5; i++) pen.put(w0.x - 4 + i * 2 + (back ? Math.round(-7 * q) : 0), Math.round(w0.y - 2 - (back ? -3 * q * q : 2 * q)), word[i], mix(back ? [216, 190, 255] : [255, 240, 200], [40, 34, 60], q * q)); } });
  };

  // ---------------------------------------------------------------- the ten stones that matter
  FX.stones = (z) => fx.add(z, { life: 1e9, still: true, draw(pen) {
    const h = z.hand; for (let m = D.from; m <= D.to; m++) {
      const s = D.STONES[m % 60], won = m <= h.k;
      for (let i = -2; i <= 2; i++) pen.put(s.x + i, s.y, s.hollow && Math.abs(i) < 2 ? '(_)'[i + 1] : won ? '■' : '▪', won ? [255, 214, 130] : [170, 162, 196], s.hollow && Math.abs(i) < 2 ? [10, 8, 14] : won ? [112, 76, 30] : [62, 56, 84]);
    }
  } });
  // the glass case on the spindle, empty, where seven o'clock was kept
  const CASE = [' .---. ', '/ \'   \\', '|     |', '\'=====\''];
  FX.spindle = (z) => fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen) {
    for (let y = -1; y <= 1; y++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, y * AS) < 3.4) pen.put(CX + x, CY + y, x || y ? '○' : '●', [255, 220, 140], [96, 74, 36]);
    if (z.fight) return;
    const k = 0.55 + 0.45 * Math.sin(z.t * 1.7); for (let y = -4; y <= 2; y++) for (let x = -8; x <= 8; x++) pen.glow(CX + x, CY - 1 + y, VIOLET, Math.max(0, 0.34 - Math.hypot(x, y * AS) / 26) * (0.6 + 0.4 * k));
    CASE.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(CX - 3 + i, CY - 3 + j, c, c === '=' ? BRASS : mix([130, 96, 200], [214, 190, 250], k)); }));
  } });

  // ---------------------------------------------------------------- the pale you (RL.pale; the castle's pink wing uses it too)
  // What you did, twenty times a second: { x, y, dx, dy, act, t }. act: 'walk', 'still', 'push', 'hit', 'leap'. draw() shows one of
  // them: samples is any list of those, i which one, k 0..1 how plain. You, lit from inside, in a round of light, and behind you
  // the whole way you have come so far as a road of light, freshest at your heels. o.reach: how far in front its hands go (2)
  const PALE = [176, 196, 224];
  RL.pale = {
    HZ: 20,
    record(z, keep) { const p = z.player, R = z.paleRec || (z.paleRec = { all: [], acc: 0, act: null }); return R.tick = (dt) => { R.acc += dt; while (R.acc >= 0.05) { R.acc -= 0.05; const l = R.all[R.all.length - 1], go = l && (l.x !== p.x || l.y !== p.y); R.all.push({ x: p.x, y: p.y, dx: p.dx || 0, dy: p.dy == null ? 1 : p.dy, act: R.act || (go ? 'walk' : 'still'), t: z.t }); R.act = null; if (R.all.length > (keep || 120)) R.all.shift(); } }; },
    note(z, act) { if (z.paleRec) z.paleRec.act = act; },
    last(z, secs) { return z.paleRec ? z.paleRec.all.slice(-Math.round(secs * 20)).map((q) => Object.assign({}, q)) : []; },
    draw(pen, samples, i, k, o) {
      const n = Math.max(0, Math.min(samples.length - 1, Math.floor(i))), s = samples[n], a = k == null ? 1 : k, W1 = [255, 255, 255]; if (!s || a <= 0) return;
      // the road: every cell it has stood on, once, lit by how lately
      const seen = new Map(); for (let j = 0; j <= n; j++) seen.set(samples[j].x + ',' + samples[j].y, samples[j]); let j = 0; const N = seen.size;
      for (const q of seen.values()) { j++; const v = a * (0.25 + 0.75 * j / N); for (let x = -2; x <= 2; x++) for (let y = -1; y <= 1; y++) { const e = 1 - Math.hypot(x, y * AS) / 2.7; if (e > 0) pen.glow(q.x + x, q.y + y, PALE, v * e * 0.5); } if (j % 3 === 0) pen.put(q.x, q.y, '·', fade(W1, 0.35 + 0.55 * v), null); }
      for (let y = -3; y <= 3; y++) for (let x = -6; x <= 6; x++) { const e = 1 - Math.hypot(x, y * AS) / 6.6; if (e > 0) pen.glow(s.x + x, s.y + y, PALE, a * Math.min(0.5, e * 0.9)); }
      const lit = mix([20, 24, 40], PALE, 0.92 * a), ink = [22, 28, 52]; for (const [x, y, c] of [[-1, 0, '('], [0, 0, '@'], [1, 0, ')'], [-2, 1, '/'], [-1, 1, ' '], [0, 1, ' '], [1, 1, ' '], [2, 1, '\\'], [-1, 2, '/'], [1, 2, '\\']]) pen.put(s.x + x, s.y + y, c, y ? fade(W1, a) : ink, c === ' ' || !y ? mix(lit, W1, 0.75 * a) : null);
      const side = s.dx && !s.dy, far = (o && o.reach) || 2;
      if (s.act === 'push') for (const q of [-1, 1]) for (let d = 2; d <= far + 1; d++) { const x = side ? s.x + s.dx * d : s.x + q * 2, y = side ? s.y + (q > 0 ? 0 : -1) : s.y + s.dy * (d - 1); pen.put(x, y, side ? '=' : '‖', W1, mix(lit, W1, 0.2)); pen.glow(x + (side ? s.dx : 0), y, W1, 0.5 * a); }
      if (s.act === 'hit') for (const [o, g] of [[-1, s.dx > 0 ? '\\' : '/'], [0, s.dx ? '-' : '|'], [1, s.dx > 0 ? '/' : '\\']]) for (const d of [4, 5]) pen.put(s.x + (s.dx ? s.dx * d : o * 2), s.y + (s.dx ? o : s.dy * (d - 2)), g, W1, null);
    },
  };

  // ---------------------------------------------------------------- the dragon
  // Green-gold, laid like roof tiles. It is drawn from what dragon-boss.js says in z.wyrm:
  //   lie: how far in its body lies, columns from the wall's side (0 behind the pillars .. 1 over the rim); breath: its clock;
  //   head { x, y, side (-1 looks left, 1 right), jaw 'shut'|'open', eye 0..1, fire 0..1, up: rows above its shadow }
  //   feet [{ x, y, a (which way the toes point, minutes), up, elbow {x, y}, hurt }]; at most two; the shoulder is SHOULDER
  const DARK = [22, 38, 28], MIDG = [74, 108, 50], GOLD = [186, 172, 74], HOTG = [252, 236, 150], BELLY = [196, 164, 96], BLACK = [10, 12, 12], HORN = [226, 214, 184];
  const ramp = (v) => (v < 0.33 ? mix(DARK, MIDG, v / 0.33) : v < 0.72 ? mix(MIDG, GOLD, (v - 0.33) / 0.39) : mix(GOLD, HOTG, Math.min(1, (v - 0.72) / 0.45)));
  // light in the hall: what the evening gives, your lantern, and its own fire
  const lightAt = (z, x, y) => { const w = z.wyrm; let v = 0.22 + 0.2 * (w ? w.wake == null ? 1 : w.wake : 1) + 0.34 * Math.max(0, 1 - Math.hypot(x - z.player.x, (y - z.player.y) * AS) / 46); if (w && w.head.fire) v += 0.26 * w.head.fire * Math.max(0, 1 - Math.hypot(x - w.head.x, (y - w.head.y) * AS) / 50); return v; };
  // one cell of its hide. s: columns along it, u: -1..1 across it (1 is the side toward the middle of the hall or the lamp),
  // h: half its width there, run: which way it lies on the screen, for the edges of the scales
  function hide(pen, z, x, y, s, u, h, run, L) {
    const round = Math.sqrt(Math.max(0, 1 - u * u)), row = Math.floor(u * h / 3.4 + 50), fr = u * h / 3.4 + 50 - row, q = s / 5.2 + (row & 1) * 0.5, col = Math.floor(q), fs = q - col, n = hash(col, row, 17);
    let v = (0.12 + 0.62 * Math.max(0, round * 0.72 + u * 0.42)) * (0.62 + 0.55 * (1 - fr) + 0.22 * (n - 0.5)) * L * 1.7, g = ' ', c = null;
    const lip = fs < 0.2 || fr > 0.8; if (lip) v *= 0.62;
    if (u > 0.74) { const b = Math.floor(s / 3.2); v = (0.35 + 0.4 * ((b & 1) ? 1 : 0.72)) * L * 1.5; pen.put(x, y, s / 3.2 - b < 0.34 ? (run ? '|' : '-') : ' ', fade([240, 214, 150], Math.min(1, v)), fade(BELLY, Math.min(0.72, v * 0.62))); return; }   // the plates of its belly
    if (!lip && fr > 0.45) { g = run ? (fs > 0.55 ? ')' : ' ') : (fs > 0.3 && fs < 0.75 ? 'v' : ' '); c = ramp(Math.min(1.15, v * 1.75 + 0.16)); } else if (!lip && n > 0.8) { g = '\''; c = ramp(v + 0.35); }
    pen.put(x, y, g, c || [0, 0, 0], fade(ramp(Math.min(1.1, v)), 0.8));
  }
  // breath: 0..1 in, running down it from the shoulder; asleep it is slow and deep
  const chest = (w, p) => Math.sin(w.breath - p * 0.24);
  // the long part of it, round the hall behind the pillars. p: minutes along it from the shoulder, which is a little past XII
  const S0 = 3.5, LONG = 47;
  const thick = (p, z) => girth(p) * (1 + 0.2 * (z && z.wyrm ? z.wyrm.lie : 0));
  const girth = (p) => (p < 0 ? 0 : p < 4 ? 8.5 + 2.5 * Math.sin(p / 4 * Math.PI / 2) : p < 15 ? 11 : p < 19 ? 11 - (p - 15) * 0.55 : p < 25 ? 8.8 + 2.4 * Math.sin((p - 19) / 6 * Math.PI) : Math.max(1.2, 8.8 * Math.pow(1 - (p - 25) / (LONG - 25), 0.8)));
  // the tail comes in along the rim: w.tail.on runs 0..1 as the front of it goes from its root to its tip, .off as it goes back
  const tailIn = (w, p) => { if (p < 23) return 0; const q = (p - 23) / (LONG - 23), a = Math.max(0, Math.min(1, (w.tail.on * 1.25 - q) / 0.25)), b = Math.max(0, Math.min(1, (w.tail.off * 1.25 - q) / 0.25)); return 21 * Math.min(1, (p - 23) / 5) * (a * a * (3 - 2 * a) - b * b * (3 - 2 * b)); };
  D.spine = (z, p) => { const w = z.wyrm, inn = w ? w.lie * (p < 14 ? 1 : p < 30 ? 1 - (p - 14) / 16 * 0.75 : 0.25) : 0; return T.body - 19 * inn - (w && w.tail ? tailIn(w, p) : 0) + (p > 25 ? 1.6 * Math.sin((p - 25) * 0.9 + (w ? w.lash || 0 : 0)) * Math.min(1, (p - 25) / 6) : 0); };
  D.bodyAt = (z, x, y) => { if (!z.wyrm || z.wyrm.gone) return false; const i = y * CW + x, p = (((POL.m[i] - S0) % 60) + 60) % 60; if (p > LONG) return false; return Math.abs(POL.r[i] - D.spine(z, p)) <= thick(p, z); };
  const BAND = []; for (let y = 0; y < D.CH; y++) for (let x = 0; x < CW; x++) { const r = POL.r[y * CW + x]; if (r > 58 && r < 105) BAND.push({ x, y, r, p: (((POL.m[y * CW + x] - S0) % 60) + 60) % 60 }); }
  const PILLAR = new Set(); for (const q of D.PILLARS) for (let y = q.y; y < q.y + 4; y++) for (let x = q.x; x < q.x + 5; x++) PILLAR.add(y * CW + x);
  // its wing, open: long fingers from the shoulder, a skin between them that hangs, fills and slackens
  const RIBS = [2.2, 6.4, 10.8, 15.2, 19.2, 22.4];
  function wing(pen, z, w, c, r0) {
    const beatT = w.flap || 0, sway = 0.5 * Math.sin(z.t * 1.3 + c.r * 0.05) + 2.2 * Math.sin(beatT * Math.PI), q = c.p - sway * (c.r - r0) / 40;
    let i = 0; while (i < RIBS.length - 1 && RIBS[i + 1] < q) i++; if (q < RIBS[0] || i >= RIBS.length - 1) return false;
    const f = (q - RIBS[i]) / (RIBS[i + 1] - RIBS[i]), hang = 4 * f * (1 - f), reach = r0 + w.spread * (27 - 9 * hang + 1.5 * Math.sin(z.t * 1.9 + i)); if (c.r > reach) return false;
    const L = lightAt(z, c.x, c.y) * (1 + 0.35 * Math.sin(z.t * 1.9 + i * 1.3 + (c.r - r0) * 0.12)), rib = Math.min(f, 1 - f) * (RIBS[i + 1] - RIBS[i]) * c.r * TAU / 60 < 1.1, run = Math.abs(Math.sin((c.p + S0) * TAU / 60)) > 0.72;
    if (rib) pen.put(c.x, c.y, run ? '=' : '|', fade([244, 216, 140], L), fade([140, 112, 56], L));
    else if (reach - c.r < 1.6) pen.put(c.x, c.y, run ? ')' : 'u', fade([224, 170, 100], L), fade([112, 62, 44], L));
    else pen.put(c.x, c.y, hash(c.x >> 1, c.y, 3) > 0.9 ? '\'' : ' ', fade([190, 120, 76], L), fade([118, 46 + 26 * (1 - hang), 40], L * (0.6 + 0.5 * (1 - hang))));
    return true;
  }
  function drawBody(pen, z) {
    const w = z.wyrm, half = 73, tall = 33;
    for (const c of BAND) {
      if (Math.abs(c.x - z.player.x) > half * 2 || Math.abs(c.y - z.player.y) > tall * 4 || c.p > LONG || !pen.free(c.x, c.y) || PILLAR.has(c.y * CW + c.x) && !z.risen) continue;
      const R = D.spine(z, c.p), h = thick(c.p, z) * (1 + (c.p < 22 ? 0.07 : 0.03) * chest(w, c.p)), u = (R - c.r) / h; if (u < -0.9 && w.spread && c.p > 1.5 && c.p < 23) { if (wing(pen, z, w, c, R + h * 0.9)) continue; } if (Math.abs(u) > 1) { if (u > 1 && u < 1 + 3.5 / h) pen.put(c.x, c.y, null, [50, 46, 60], [7, 6, 9]); continue; }
      const m = c.p + S0, run = Math.abs(Math.sin(m * TAU / 60)) > 0.72, s = c.p * TAU / 60 * T.body, L = lightAt(z, c.x, c.y) * (1 + 0.17 * chest(w, c.p)) * (w.flash ? 1 + w.flash : 1);
      // its wing, folded down along its side: skin between long fingers
      const e = c.p < 3 || c.p > 21 ? -2 : 0.34 - Math.max(0, c.p - 10) * 0.11 + 0.10 * Math.sin(c.p * 2.6);
      if (u < e) { const f = (u + 1) * 2.1 + (c.p - 3) * 0.19, k = f - Math.floor(f), v = Math.min(1.15, L * (0.8 + 0.8 * k * k + 0.35 * (u + 1))); if (e - u < 2.2 / h) pen.put(c.x, c.y, run ? '|' : '_', fade([250, 226, 150], v), fade([150, 126, 62], v)); else if (k < 0.2) pen.put(c.x, c.y, run ? '|' : '=', fade([236, 208, 130], v), fade([128, 104, 50], v)); else pen.put(c.x, c.y, hash(c.x >> 1, c.y, 3) > 0.86 ? '.' : ' ', fade([170, 120, 70], v), fade([104, 62, 44], v)); continue; }
      hide(pen, z, c.x, c.y, s, u, h, run, L);
      if (u > 0.36 && u < 0.36 + 2.2 / h && Math.floor(s / 2.6) % 4 === 0) pen.put(c.x, c.y, run ? '<' : '^', fade(HORN, Math.min(1, L * 1.25)), fade([126, 116, 76], L));   // the ridge
    }
  }
  // a limb or a neck: a tube along points [x, y, half its width]. Each cell takes the part of it that is nearest
  function tube(pts, paint) {
    const got = new Map(); let run = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay, aw] = pts[i], [bx, by, bw] = pts[i + 1], dx = bx - ax, dy = (by - ay) * AS, L = Math.hypot(dx, dy) || 1, w = Math.max(aw, bw) + 1;
      for (let y = Math.floor(Math.min(ay, by) - w / AS); y <= Math.max(ay, by) + w / AS; y++) for (let x = Math.floor(Math.min(ax, bx) - w); x <= Math.max(ax, bx) + w; x++) {
        const px = x - ax, py = (y - ay) * AS, k = Math.max(0, Math.min(1, (px * dx + py * dy) / (L * L))), ex = px - dx * k, ey = py - dy * k, h = aw + (bw - aw) * k, d = Math.hypot(ex, ey) / h; if (d > 1) continue;
        const id = y * CW + x, o = got.get(id); if (o && o.d <= d) continue; got.set(id, { x, y, d, h, s: run + k * L, side: (dx * py - dy * px) >= 0 ? 1 : -1, up: Math.abs(dy) > Math.abs(dx) });
      } run += L;
    }
    for (const c of got.values()) paint(c); return got;
  }
  // a curve through three or four points, as tube points
  const curve = (P, wide, n) => { const out = [], B = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n; out.push([B(a.x, b.x, c.x, d.x, t), B(a.y, b.y, c.y, d.y, t), wide((i + t) / (P.length - 1))]); } } const e = P[P.length - 1]; out.push([e.x, e.y, wide(1)]); return out; };
  const over = (z, x, y) => Math.hypot(x - z.player.x, (y - z.player.y) * AS) < 7;   // what is over your head thins out round you
  function limb(pen, z, pts, up, o) {
    if (up) tube(pts.map(([x, y, w]) => [x + up * 0.8, y + up, w * 0.9]), (c) => o && o.skip && o.skip(c) ? 0 : pen.mix(c.x, c.y, [6, 5, 10], 0.68));
    tube(pts, (c) => { if (o && o.skip && o.skip(c)) return; if (over(z, c.x, c.y)) { if ((c.x + c.y) % 3 === 0) pen.put(c.x, c.y, '·', [120, 130, 70]); return; } const u = c.d * (c.side * (o && o.flip ? -1 : 1)); hide(pen, z, c.x, c.y, c.s, Math.min(o && o.belly ? 1 : 0.7, u), c.h, c.up, lightAt(z, c.x, c.y) * 1.08); if (o && o.throat) { const v = o.throat * Math.max(0, 1 - Math.abs(u) * 0.8) * (0.55 + 0.45 * Math.sin(c.s * 0.35 - z.t * 14)); pen.glow(c.x, c.y, [255, 130, 40], v * 0.55); } });
  }
  const SHOULDER = D.SHOULDER = (z, side) => at(S0 + (side ? 5.5 : 0.5), D.spine(z, 2) - 4);
  // a foot, planted: a pad, four toes spread, a claw to each. a: where the toes point, in minutes (as on the clock)
  // each foot that stands has its own bar over its claws: what it will still take before it lets go
  FX.bar = (pen, z, f) => { if (!f.e || f.e.dead || f.st !== 'on' && f.st !== 'down' || !(f.full > 0)) return; const k = Math.max(0, Math.min(1, f.hp / f.full)), x0 = Math.round(f.x) - 4, y = Math.round(f.y) - 5, n = Math.max(1, Math.ceil(k * 9)); for (let i = 0; i < 9; i++) pen.put(x0 + i, y, i < n ? '=' : '.', i < n ? [255, 236, 190] : [120, 90, 80], i < n ? (f.hurt ? [240, 170, 90] : [186, 74, 52]) : [30, 16, 18]); };
  FX.foot = (pen, z, f, arm) => {
    if (f.x == null) return; const glow = f.st === 'on' && z.hand.load > 0.03 && FX.held(z) ? Math.min(1, 0.45 + z.hand.load * 1.2) * (0.85 + 0.15 * Math.sin(z.t * 16)) : 0, warm = (c) => { if (glow) pen.glow(c.x, c.y, [255, 130, 40], glow * 0.6); };
    const grip = f.grip || 0, work = (o) => grip * (1.4 + 1.6 * Math.sin(z.t * 13 + o * 9)), A = f.a * TAU / 60, dir = (o, r) => [f.x + Math.sin(A + o) * r, f.y - Math.cos(A + o) * r / AS], up = f.up || 0, y0 = -up;
    const S = SHOULDER(z, f.side), e = f.elbow || { x: (S.x + f.x) / 2 + 9 * (f.side ? 1 : -0.4), y: (S.y + f.y) / 2 - 5 }, back = dir(Math.PI, 7);
    for (const o of [-0.5, -0.17, 0.17, 0.5]) { const a = dir(o, 2), b = dir(o * 1.25, 12); tube([[a[0] + 1, a[1] + 1, up ? 4 : 2.6], [b[0] + 1, b[1] + 1, up ? 3 : 2]], (c) => (up > 1 ? pen.mix(c.x, c.y, [6, 5, 9], 0.4) : pen.put(c.x, c.y, null, [40, 36, 52], [6, 5, 9]))); }
    limb(arm || pen, z, curve([S, e, { x: back[0], y: back[1] + y0 }, { x: f.x, y: f.y + y0 }], (k) => (k < 0.5 ? 11 - k * 7 : 7.5 - (k - 0.5) * 1), 8), 3 + up, { belly: false, skip: (c) => { const i = c.y * CW + c.x, p = (((POL.m[i] - S0) % 60) + 60) % 60; return p < 30 && POL.r[i] > D.spine(z, p) - 3; } });
    for (const o of [-0.5, 0.5, -0.17, 0.17]) {
      const a = dir(o, 1.5), b = dir(o * 1.25, 10.5 - work(o) * 0.7), t = dir(o * (1.2 - 0.2 * grip), 16.5 - work(o));
      tube([[a[0], a[1] + y0, 4.2], [b[0], b[1] + y0, 2.6]], (c) => { hide(pen, z, c.x, c.y, c.s, c.d * c.side * 0.7, c.h * 1.4, c.up, lightAt(z, c.x, c.y) * (f.hurt ? 1.7 : 1.2)); warm(c); });
      tube([[b[0], b[1] + y0, 1.7], [t[0], t[1] + y0, 0.7]], (c) => { const k = Math.min(1, c.s / 6); pen.put(c.x, c.y, c.d < 0.4 && k > 0.5 ? '·' : ' ', [120, 110, 90], fade(HORN, 0.4 + 0.5 * k)); warm(c); });
    }
  };
  // the head, from the side. Two drawings, jaw shut and open, each with a second one under it that says what every letter is made
  // of: s scales, d scales in shadow, b the underside, h horn, t tooth, m the inside of its mouth, e eye, p the slit, n nostril
  const HEAD = {
    shut: { ax: 15, ay: 6, g: [
      '                                   __==---',
      '                        __ ____==-=--     ',
      '                   __-^^ ^^ -=-           ',
      '            ___--^^ v  v  v  \\   __==--  ',
      '      __--^^  v  __--__  v  v \\=-=--     ',
      '  _-^^  v   v     ( | )  v  v  v \\        ',
      ' /o)  v   v   v  ^^--^^  v  v  v  \\      ',
      '(    v   v   v  v   v  v  v  v  v  \\     ',
      ' \_V__v_VV_v__V__v_VV__\  v  v  v  v \    ',
      '   \^_^^__^_^^__^^_^__  \ v  v  v  v  |   ',
      '     `--__  =   =   =  \_)  v  v  v  /    ',
      '          ``--_____=__=__/ v  v   _-^     ',
    ], m: [
      '                                   hhhhhhh',
      '                        ss hhhhhhhhhh     ',
      '                   sssssssshhhh           ',
      '            ssssssssssssssssss    hhhhhh  ',
      '      ssssssssssddddddsssssssshhhhhhh     ',
      '  ssssssssssssseeeeeeeesssssssssss        ',
      ' snnssssssssssssddddddsssssssssssss       ',
      'sssssssssssssssssssssssssssssssssssss     ',
      ' ddtdddddttdddtdddttddddsssssssssssssss    ',
      '   tttttttttttttttttttttdsssssssssssssss   ',
      '     bbbbbbbbbbbbbbbbbbbbbsssssssssssss    ',
      '          bbbbbbbbbbbbbbbbsssssssss     ',
    ] },
    open: { ax: 15, ay: 6, g: [
      '                                   __==---',
      '                  __--_ ____==-=--        ',
      '       ____---^^^^ v  v  ^^-=-            ',
      '  _--^^  v   v  __--__  v  \\   __==--    ',
      ' /o)  v    v     ( | )  v  v \\=-=--      ',
      '(   v   v   v   ^^--^^ v  v  v \\         ',
      ' \_V__V_vV__v_VV__v_\   v  v  v  \\       ',
      '   V  V  v    V  v   \ v  v  v  v \\      ',
      '                      |  v  v  v   \      ',
      '        ~~---~~~~     |v  v  v  v   \     ',
      '   ^  ^  ^   ^  ^  ^ /  v  v  v  v   |    ',
      '  /_^^_^^_^_^^_^_^^_/ v  v  v  v    /     ',
      '  `--__  =   =   =   = _)  v  v  _-^      ',
      '       ``--____=___=__--^ v _--^^         ',
    ], m: [
      '                                   hhhhhhh',
      '                  sssss hhhhhhhhhh        ',
      '       sssssssssssssssssshhhh             ',
      '  sssssssssssssddddddsssssss    hhhhhh    ',
      ' snnsssssssssseeeeeeeessssssshhhhhhh      ',
      'sssssssssssssssddddddssssssssssss         ',
      ' ddtddtddtddddttddddsssssssssssssss       ',
      '   tmmtmmtmmmmtmmtmmmssssssssssssssss      ',
      '   mmmmmmmmmmmmmmmmmmmsssssssssssssss      ',
      '   mmmmmrrrrrrrrrmmmmmsssssssssssssss     ',
      '   tmmtmmtmmmtmmtmmtmssssssssssssssss    ',
      '  dddddddddddddddddddsssssssssssssss     ',
      '  bbbbbbbbbbbbbbbbbbbbbbsssssssss      ',
      '       bbbbbbbbbbbbbbbbbsssssss         ',
    ] },
  };
  const flip = { '(': ')', ')': '(', '/': '\\', '\\': '/', '<': '>', '>': '<', '`': '\'' };
  // the jaw is a number, 0 shut to 1 wide: the open drawing with some of the rows of its mouth left out
  const jawOf = (H) => (H.jaw === 'open' ? 1 : H.jaw === 'shut' ? 0 : Math.max(0, Math.min(1, +H.jaw || 0))), POSES = [1, 2, 3, 4].map((n) => { const O = HEAD.open, cut = (a) => a.slice(0, 7).concat(a.slice(11 - n, 11), a.slice(11)); return { ax: O.ax, ay: O.ay, g: cut(O.g), m: cut(O.m), wide: true }; });
  const pose = (H) => { const n = Math.round(jawOf(H) * 4); return n < 1 ? HEAD.shut : POSES[n - 1]; };
  FX.headShade = (pen, z, H) => { if (!H.up) return; const A = pose(H), r = H.side > 0, o = Math.min(9, H.up); A.m.forEach((row, j) => Array.from(row).forEach((k, i) => { if (k !== ' ' && k !== 'h') pen.mix(H.x + (r ? A.ax - i : i - A.ax) + o, H.y + j - A.ay + H.up, [6, 5, 10], 0.68); })); };
  FX.head = (pen, z, H) => {
    const A = pose(H), r = H.side > 0, w = 42, fire = H.fire || 0, L = Math.min(0.92, (lightAt(z, H.x, H.y) - 0.26 * fire) * 1.25);   // its own fire lights it from under, warm: not all over, which turned the hide pale
    A.m.forEach((row, j) => Array.from(row).forEach((k, i) => {
      if (k === ' ') return; const x = Math.round(H.x + (r ? A.ax - i : i - A.ax)), y = Math.round(H.y + j - A.ay); let g = (A.g[j] || '')[i] || ' '; if (r) g = flip[g] || g;
      const top = 1 - j / A.m.length, n = hash(i >> 2, j, 9); let bg, c = null;
      if (k === 's') { bg = fade(ramp(Math.min(1, (0.16 + 0.52 * top + 0.14 * (n - 0.5)) * L * 1.7)), 0.85); c = ramp(Math.min(1.15, 0.5 + 0.6 * top * L)); if (fire) bg = mix(bg, [196, 84, 26], fire * 0.5 * Math.pow(1 - top, 1.5)); }
      else if (k === 'd') { bg = fade(ramp(0.2 * L), 0.8); c = ramp(0.8 * L); if (g === 'V' || g === 'v') { c = HORN; } }
      else if (k === 'b') { bg = fade(BELLY, Math.min(0.75, 0.42 * L)); c = fade([250, 224, 160], Math.min(1, 0.9 * L)); }
      else if (k === 'h') { bg = fade(HORN, Math.min(0.85, (0.3 + 0.4 * top) * L * 1.4)); c = [252, 244, 220]; }
      else if (k === 't') { bg = fire ? fade(fx.heat(0.5 + 0.4 * fire), 0.6) : [34, 12, 14]; c = [255, 250, 232]; if (g === ' ' || g === '_') g = A.wide ? 'V' : 'v'; }
      else if (k === 'm') { bg = fire ? fx.heat(0.35 + 0.5 * fire * fx.soft(x * 0.4 + z.t * 9 * (r ? -1 : 1), y * 0.7 + z.t * 3)) : [58, 16, 20]; c = [120, 40, 44]; }
      else if (k === 'r') { bg = [146, 50, 56]; c = [210, 110, 110]; }
      else if (k === 'n') { bg = [12, 12, 10]; c = fire ? [255, 170, 80] : ramp(0.9); }
      else if (k === 'e') { const ew = row.indexOf('e'), look = Math.round(ew + 3.5 + (H.gaze || 0) * (r ? -2.6 : 2.6)); g = i === look ? '|' : i === look - 2 ? '(' : i === look + 2 ? ')' : ' '; const o = H.eye == null ? 1 : H.eye; if (o < 0.15) { bg = fade(ramp(0.3 * L), 0.8); c = ramp(0.8); g = '-'; } else { bg = mix([90, 50, 10], [255, 190, 40], o * (g === ' ' ? 1 : 0.92)); c = [40, 16, 4]; if (g === '|') { bg = [20, 8, 4]; c = [255, 220, 120]; } } }
      pen.put(x, y, g, c || [0, 0, 0], bg);
    }));
    if ((H.eye || 0) > 0.3) { const ex = H.x + (r ? -4 : 4), ey = H.y - (A.wide ? 2 : 1); for (let y = -3; y <= 3; y++) for (let x = -8; x <= 8; x++) pen.glow(ex + x, ey + y, [255, 180, 40], 0.16 * H.eye * Math.max(0, 1 - Math.hypot(x, y * AS) / 9)); }
  };
  FX.neck = (pen, z) => {
    const w = z.wyrm, H = w.head, A = at(S0 + 6, D.spine(z, 6)), S = at(S0 + 1.5, D.spine(z, 1.5)), hx = H.x + (H.side > 0 ? -13 : 13), hy = H.y + 0.6, bend = w.neck || { x: S.x + (hx - S.x) * 0.5, y: Math.min(S.y, hy) - 1 };
    const pts = curve([A, S, bend, { x: hx, y: hy }], (k) => (k < 0.33 ? 11.5 : 11.5 - (k - 0.33) * 2.6) * (1 + 0.12 * w.lie) * (1 + 0.05 * Math.sin(w.breath + k * 3)), 10), n = pts.length;
    if (H.up) tube(pts.slice(n >> 1).map(([x, y, q], i, a) => [x + H.up * i / a.length, y + H.up * i / a.length, q * 0.9]), (c) => pen.mix(c.x, c.y, [6, 5, 10], 0.68));
    limb(pen, z, pts, 0, { belly: true, flip: true, skip: (c) => { const i = c.y * CW + c.x, p = (((POL.m[i] - S0) % 60) + 60) % 60; return p > 4 && p < 30 && Math.abs(POL.r[i] - D.spine(z, p)) < thick(p, z) * 0.8; }, throat: w.head.fire || 0 });
  };
  // you, the marks on the floor and the hand are never behind it: there you see it as a green shade, and what is under it through it
  function veil(pen, z, hand, only) {
    const p = z.player, marks = new Set(); for (const t of z.telegraphs || []) if (t.style !== 'shadow') for (const c of t.cells || []) marks.add(c.y * CW + c.x); const big = hand && z.hand && z.hand.big;
    const thin = (x, y) => { const i = y * CW + x; if (marks.has(i) || big && big.has(i) && !(only && only.st === 'on')) return true; if (only) return false; const d = Math.hypot(x - p.x, (y - p.y) * AS); return d < 11 || d < 15 && (x + y) % 2 === 0; };
    return { put(x, y, g, c, b) { x = Math.round(x); y = Math.round(y); if (thin(x, y)) pen.mix(x, y, [70, 92, 40], 0.22); else pen.put(x, y, g, c, b); }, mix(x, y, c, a) { pen.mix(x, y, c, thin(Math.round(x), Math.round(y)) ? a * 0.25 : a); }, glow: (...a) => pen.glow(...a), free: (...a) => pen.free(...a), sees: (...a) => pen.sees(...a), z: pen.z };
  }
  // the hand about to be swung: a pale one goes round first, over all the ground it will cover, with the wind of it
  FX.gate = (z, k0, far, secs, small) => fx.add(z, { life: secs, layer: 'ground', until: () => z.brain && (!z.brain.act || z.brain.act.name !== 'sweep'), draw(pen, t) {
    const u = (t / secs) * 1.25; for (let g = 0; g < 7; g++) { const k = Math.min(1, u) - g * 0.05; if (k < 0 || u - 1 > 0.25 - g * 0.03) continue; const m = k0 - far * k, a = (1 - g / 7) * 0.85; for (const c of D.barCells(T.hand, m, 0)) if (POL.r[c.y * CW + c.x] < 57 && c.l > 7) pen.mix(c.x, c.y, [226, 220, 255], a * (g ? 0.45 : 1)); if (small) for (const c of D.barCells(T.small, D.smallAt(k0) - far * k, 0)) if (c.l > 7) pen.mix(c.x, c.y, [226, 220, 255], a * 0.7); }
    for (let r = 13; r < 56; r += 7) for (let n = 0; n < 5; n++) { const m = k0 - ((n * 4 + t * 14 + r) % far), c = at(m, r); for (let i = 0; i < 4; i++) { const q = at(m + i * 9 / r, r); pen.put(q.x, q.y, i ? '-' : '·', fade([255, 236, 236], 0.9 - i * 0.2)); } }
  } });
  FX.dragon = (z) => {
    const w = () => z.wyrm && !z.wyrm.gone;
    fx.add(z, { life: 1e9, still: () => !w() || !z.fight, draw(pen) { if (w()) drawBody(pen, z); } });
    fx.add(z, { life: 1e9, layer: 'air', still: () => !w() || !z.fight, draw(pen) { if (!w()) return; const q = z.wyrm, B = z.brain, open = B && (B.st === 'fight' || B.st === 'rise'), arm = open ? veil(pen, z, true) : pen, over = open ? veil(pen, z, true) : pen; for (const f of q.feet) FX.foot(open ? veil(pen, z, true, f) : pen, z, f, arm); FX.headShade(over, z, q.head); FX.neck(over, z); FX.head(B && B.act && B.act.name === 'bite' ? pen : over, z, q.head); if (open && B.st === 'fight') for (const f of q.feet) FX.bar(pen, z, f); if (FX.over) FX.over(pen, z); } });
  };

  // ---------------------------------------------------------------- what its blows look like
  FX.crack = (z, x, y) => { const P = []; for (let k = 0; k < 9; k++) { let a = k / 9 * TAU + hash(k, x, 3), px = x, py = y; for (let i = 0; i < 7 + 5 * hash(k, y, 5); i++) { px += Math.cos(a) * 1.7; py += Math.sin(a) * 1.7 / AS; a += (hash(i, k, 7) - 0.5) * 1.1; P.push([Math.round(px), Math.round(py), fx.strokeOf(Math.cos(a) * 10, Math.sin(a) * 10 / AS), i]); } } const f = fx.add(z, { life: 26, still: true, draw(pen, t, k) { for (const [X, Y, g, i] of P) if (t > i * 0.012) pen.put(X, Y, g, fade([206, 196, 226], t < 0.4 ? 1 : 0.5 * (1 - k)), t < 0.25 ? [70, 62, 84] : null); } }); z.cracks = (z.cracks || []).concat(f); if (z.cracks.length > 5) z.cracks.shift().life = 0; };
  FX.pillar = (z, p) => { const c = at(p.m, T.pillar + 11); fx.bits(z, c.x, c.y, { n: 26, glyphs: '░▒°.', colors: ['#b8b0cc', '#7c7494', '#5a5270'], speed: 30, life: 1.1, up: 9, w: 14, h: 5 }); fx.wave(z, c.x, c.y, { r: 20, t: 0.45, glyphs: '░·', color: '#8a84a0' }); fx.shake(z, 5, 0.25); };
  FX.roar = (z) => { const H = z.wyrm.head; for (let i = 0; i < 3; i++) setTimeout(() => { if (W.zone === z) fx.wave(z, H.x - 8, H.y + 2, { r: 74, t: 0.7, glyphs: ')) ', color: '#e8c070', thick: 3 }); }, i * 130); fx.shake(z, 9, 0.7); };
  FX.gust = (z) => { const P = []; for (let i = 0; i < 90; i++) P.push([Math.random() * CW, Math.random() * D.CH, 60 + 60 * Math.random(), Math.random() * 0.4]); fx.add(z, { life: 0.9, layer: 'air', draw(pen, t, k) { for (const [x, y, v, d] of P) { if (t < d) continue; for (let i = 0; i < 6; i++) pen.put(x - v * (t - d) + i, y + v * (t - d) * 0.25, '-', fade([200, 196, 224], (1 - k) * (1 - i / 7))); } } }); };
  // the hand comes away: white the whole length of it, and gone
  FX.breaks = (z) => { const cs = z.hand.broken; fx.add(z, { life: 0.5, layer: 'air', draw(pen, t, k) { for (const c of cs) pen.put(c.x, c.y, k < 0.4 ? '█' : '*', mix([255, 250, 230], [255, 170, 60], k), fade([255, 220, 150], 1 - k)); } }); fx.wave(z, CX, CY, { r: 90, t: 0.9, glyphs: '▒░·', color: '#ffe0a0', thick: 5 }); fx.bits(z, CX, CY, { n: 60, glyphs: '*\'.', colors: ['#ffffff', '#ffe08a', '#ffb050'], speed: 80, life: 1.1, up: 16 }); };
  FX.wall = (z) => { const c = at(2, 104); fx.bits(z, c.x, c.y, { n: 90, glyphs: '▒█▪°.', colors: ['#6e6884', '#b0a8c4', '#c8a8ff'], speed: 70, life: 1.6, up: 14, w: 40, h: 5 }); fx.add(z, { life: 1e9, still: true, draw(pen) { for (let x = -26; x <= 26; x++) for (let y = -7; y <= 7; y++) { const X = Math.round(c.x) + x, Y = Math.round(c.y) + y; if (Math.hypot(x, y * 3) < 24 + 4 * hash(X >> 1, Y, 3) && X > 0 && Y >= 0) pen.put(X, Y, hash(X, Y, 9) > 0.985 ? '.' : ' ', [255, 200, 220], mix([92, 62, 110], [196, 112, 116], Math.max(0, y + 7) / 14)); } } }); };
  // over everything: smoke before the breath, the breath itself, the dark under a wing, the hand in its teeth
  FX.over = (pen, z) => {
    const B = z.brain, w = z.wyrm, H = w.head; if (!B) return;
    const line = (m, each) => { const n = 156; for (let i = 0; i < n; i++) { const r = 5 + i / n * 73; if (D.shaded(m, r)) continue; const c = at(m, r); each(c, r); } };
    const jet = (heat) => { const x0 = H.x - 7, y0 = H.y + 3, n = 60; for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (CX - x0) * k, y = y0 + (CY - 2 - y0) * k + 5 * Math.sin(k * Math.PI) * 0.4, wd = 1.5 + 3.5 * k; for (let q = -wd; q <= wd; q++) fx.fire(pen, x + q * 0.7, y + q * 0.5, z.t, heat * (1 - Math.abs(q) / (wd + 1.5))); } };
    if (z.smoke > 0) line(55, (c, r) => { if (r / 78 < z.smoke * 1.2 && hash(Math.round(r), beat(z.t, 9), 3) > 0.35) pen.put(c.x + Math.sin(z.t * 5 + r) * 0.8, c.y - (z.smoke * 2 * hash(Math.round(r), 1, 1)), '\'', fade([200, 180, 170], 0.5 + 0.5 * z.smoke), mix([40, 26, 30], [90, 40, 24], z.smoke)); });
    if (B.ray) {
      jet(0.95); const m = B.ray.m; for (let g = 1; g < 9; g++) line(m - g * 0.42, (c, r) => { const h = 0.55 - g * 0.065; if (hash(Math.round(c.x), Math.round(c.y), 4) < h) pen.put(c.x, c.y, g < 3 ? '^' : g < 6 ? '\'' : '.', fx.heat(h * 1.3), fade(fx.heat(h), 0.4)); });
      line(m, (c, r) => { for (let q = -2; q <= 2; q++) fx.fire(pen, c.x + q, c.y, z.t, 1.05 - Math.abs(q) * 0.2); if (r > 14) fx.fire(pen, c.x, c.y - 1, z.t, 0.8); for (let q = -6; q <= 6; q += 2) pen.glow(c.x + q, c.y, [255, 120, 40], 0.05); });
    } else if (z.lastRay && z.t - z.lastRay < 0.5) jet(0.9 * (1 - (z.t - z.lastRay) * 2));
    // the shadow of the wing, coming over the floor from the right with its scalloped edge, and away
    if (z.dim > 0) { const p = z.player, back = 208 - 190 * z.dim; for (let y = -30; y <= 30; y++) { const Y = p.y + y, k = ((Y / 21) % 1 + 1) % 1, edge = back + Math.abs(Y - 58) * 0.5 + 15 * Math.sin(k * Math.PI); for (let x = -74; x <= 74; x++) { const X = p.x + x; if (X > edge) pen.mix(X, Y, [5, 4, 10], Math.min(0.62, (X - edge) * 0.2)); } } }
    if (H.stick) { const y0 = H.y + 3; for (let i = -24; i <= 34; i++) for (let j = -1; j <= 1; j++) pen.put(H.x - 6 + i, y0 + j + i * 0.12, j ? '=' : i % 8 ? '-' : 'o', j < 0 ? [232, 228, 250] : [130, 126, 156], [86, 84, 112]); }
  };
  // what the fight leaves on the clock, and it stays there: the ring its breath burnt (z.data.scorch: minutes of it, from D.BURN),
  // and what came off its feet (z.data.shed: { x, y, a, claw })
  const BURNT = []; for (let i = 0; i < POL.r.length; i++) { const r = POL.r[i], x = i % CW, y = Math.floor(i / CW), d = 0.95 * Math.exp(-(((r - 60) / 6.5) ** 2)) + (r > 8 && r < 76 ? 0.05 : 0); if (hash(x, y, 31) < d) BURNT.push({ x, y, m: (((POL.m[i] - D.BURN) % 60) + 60) % 60, g: '.,:\'\u00a0\u00a0'[Math.floor(hash(x, y, 32) * 6)] }); }
  FX.left = (z) => fx.add(z, { life: 1e9, layer: 'ground', still: () => !(z.brain && z.brain.ray), draw(pen) {
    const S = z.data.scorch || 0, R = z.brain && z.brain.ray; if (S) for (const c of BURNT) if (c.m < S) { const hot = R && R.gone > c.m ? Math.max(0, 1 - (R.gone - c.m) / 14) : 0; if (z.cells[c.y * z.w + c.x].name === 'a bitten hole') continue; pen.put(c.x, c.y, c.g, mix([58, 50, 52], [255, 150, 60], hot), mix([12, 9, 10], [150, 50, 20], hot * (0.5 + 0.5 * hash(c.x, c.y, beat(z.t, 6))))); }
    for (const q of z.data.shed || []) { if (q.claw) for (let k = 0; k <= 8; k++) { const b = q.a + k * 0.09, x = q.x + Math.cos(b) * k, y = q.y + Math.sin(b) * k / AS, w = k < 5 ? 1 : 0; pen.put(x + 1, y + 1, null, null, [8, 6, 10]); for (let j = -w; j <= w; j++) pen.put(x, y + j * 0.6, k === 8 ? '\'' : ' ', HORN, fade(HORN, 0.95 - 0.07 * k - (j > 0 ? 0.25 : 0))); }
      else { const ca = Math.cos(q.a), sa = Math.sin(q.a), n = hash(q.x, q.y); for (let j = -3; j <= 3; j++) for (let i = -5; i <= 5; i++) {   // a scale on its side any way round: broad at the root, a point, a ridge down it, and which way it lies is how green it is
        const u = i * ca + j * AS * sa, v = -i * sa + j * AS * ca, w = u < -3 ? 2.2 * Math.sqrt(Math.max(0, 1 - ((u + 3) / 1.8) ** 2)) : 2.9 * Math.sqrt(Math.max(0, (4.8 - u) / 7.8)); if (Math.abs(v) > w || u > 4.8 || u < -4.8) continue; const ridge = Math.abs(v) < 0.6, lit = 0.62 - 0.07 * u - 0.12 * v * Math.sign(ca || 1) + 0.2 * n;
        pen.put(q.x + i, q.y + j, ridge ? fx.strokeOf(ca, sa / AS) : w - Math.abs(v) < 0.7 ? '.' : ' ', HOTG, fade(mix(MIDG, GOLD, Math.max(0, Math.min(1, lit - 0.3 + 0.5 * n))), Math.max(0.35, Math.min(0.85, lit)))); } } }
  } });
  // the pale ones: at most four whole, the newest; of any more only the hands
  // a beetle on its stone: its light, over iron and claws alike, going pink and quick when it's nearly off
  FX.seats = (z) => fx.add(z, { life: 1e9, layer: 'air', still: () => !Object.keys(z.seats || {}).length, draw(pen) { for (const [m, b] of Object.entries(z.seats || {})) { const s = D.STONES[m % 60], late = b.held < 3, q = 0.5 + 0.5 * Math.sin(z.t * (late ? 16 : 4)), c = late ? [232, 144, 200] : [138, 176, 255]; for (let y = -3; y <= 3; y++) for (let x = -7; x <= 7; x++) pen.glow(s.x + x, s.y + y, c, (0.3 + 0.25 * q) * Math.max(0, 1 - Math.hypot(x, y * AS) / 7.5)); Array.from('(\u00f6)').forEach((g, i) => pen.put(s.x - 1 + i, s.y, g, mix(c, [255, 255, 255], i === 1 ? 0.8 : 0.3 * q), mix([20, 24, 44], c, 0.35 + 0.2 * q))); } } });
  FX.pales = (z) => fx.add(z, { life: 1e9, still: () => !(z.pales && z.pales.length), draw(pen) { const P = (z.pales || []); P.forEach((p, n) => { if (p.later > 0) return; if (p.hero) return FX.comes(pen, z, p); if (p.wait > 0 && !p.a) return; const a = p.out ? Math.max(0, 1 - p.out * 1.6) : p.a * (p.wait > 0 ? 0.55 : 1), i = Math.floor(p.i); if (n >= P.length - 4) RL.pale.draw(pen, p.S, i, a); else { const s = p.S[Math.min(i, p.S.length - 1)]; if (s.act === 'push') { pen.put(s.x + 1, s.y, '=', fade(PALE, a)); pen.put(s.x + 1, s.y - 1, '=', fade(PALE, a)); } } }); } });

  // the first one of a fight, coming to the hand beside you (dragon-life.js moves it)
  FX.comes = (pen, z, p) => { const h = p.hero, a = Math.min(1, h.t * 5) * (h.end ? Math.max(0, 1 - h.end / 0.7) : 1); RL.pale.draw(pen, h.road, h.road.length - 1, a, { reach: 3 }); if (h.st === 'set') { const q = Math.max(0, 1 - h.setT / 0.8); for (const c of z.hand.cells) { const v = q * Math.max(0, 1 - Math.abs(Math.abs(c.l - h.l) - h.setT * 90) / 9) + Math.max(0, 0.55 - Math.abs(c.l - h.l) / 9); if (v > 0.03) pen.glow(c.x, c.y, [214, 228, 255], v * a); } } };

  // ---------------------------------------------------------------- the last minute, on the lawn
  FX.lawn = (pen0, S, z, M) => {
    const GY = RL.castle.LAWN.GY - 1, t = M.t, white = S.white, sink = M.sink || 0; let tint = null;
    const pen = { z, free: () => true, glow() {}, put(x, y, g, c, b) { if (x < 1 || y > GY) return; if (white) { if (g && g !== ' ') pen0.put(x, y, g, [16, 16, 20], [246, 244, 238]); else if (b) pen0.put(x, y, ' ', [16, 16, 20], [246, 244, 238]); return; } let v = 0; if (tint != null) { v = Math.max(0, 1 - Math.abs(x - tint) / 9); if (v) { b = b && mix(b, [150, 90, 255], v * 0.8); c = c && mix(c, [240, 224, 255], v); } } pen0.put(x, y, g == null ? ' ' : g, c || [0, 0, 0], b || undefined); } };
    if (M.st === 'seven' && M.bell) tint = 116 - (t - M.bellT) / 0.9 * 122;
    if (M.fly < 1) { FX.flying(pen, M, S, t); if (!white) FX.men(pen0, M, S, z, GY, white); else FX.men(pen0, M, S, z, GY, true); return; }
    const L = (white ? 1 : 0.8) * (1 - 0.25 * sink), br = 1 + 0.03 * Math.sin(t * 2.2), down = 13 * sink;
    // the heap of it: back, haunch, the wing up behind, the leg laid out in front that you climb
    const flap = Math.sin(t * 1.7) * 2, rib = [[6, 34], [22, 38], [40, 37], [56, 31]];
    if (sink < 0.95) for (let x = 4; x < 60; x++) { let i = 0; while (i < 2 && rib[i + 1][0] < x) i++; const f = (x - rib[i][0]) / (rib[i + 1][0] - rib[i][0]), top = (rib[i][1] + (rib[i + 1][1] - rib[i][1]) * f - 16 * f * (1 - f) + flap * (0.4 + x / 60)) * (1 - sink); for (let e = 16; e < top; e++) { const r = Math.min(f, 1 - f) < 0.07; pen.put(x, GY - e, r ? '|' : top - e < 1.4 ? 'u' : ' ', r ? [236, 208, 130] : [200, 140, 90], r ? [128, 104, 50] : [92 - e * 0.4, 50, 42]); } }
    for (let x = 80; x <= 108; x++) for (let e = 0; e <= 13 * (106 - x) / 28; e++) FX.hide(pen, z, x, GY - e, x + 90, 0.5 - e * 0.04, 17, false, L * 0.75);
    for (let x = 1; x < 80; x++) { const top = Math.max(0, (x < 60 ? 27 * Math.sqrt(Math.max(0, 1 - ((x - 34) / 40) ** 2)) : 0) * br - down * 0.8, x > 52 ? 15 : 0); for (let e = 0; e <= top; e++) FX.hide(pen, z, x, GY - e, x * 1.0 + 90, Math.max(-1, Math.min(0.7, 0.62 - (e / top) * 1.5)), 17, false, L * 0.9); }
    FX.tube([[70, GY - 11, 6], [84, GY - 9.2, 4.6], [97, GY - 3.4, 3.6], [107, GY - 1, 2.6]], (c) => FX.hide(pen, z, c.x, c.y, c.s, Math.min(0.7, c.d * c.side * 0.8), c.h, false, L)); for (const d of [0, 1, 2]) FX.tube([[106 + d * 2, GY - 2 + d, 1.3], [113 + d, GY - 1 + d * 0.6, 0.6]], (c) => pen.put(c.x, c.y, ' ', [0, 0, 0], [206, 196, 168]));
    // its neck, up out of its chest, with the hand through it, and the head on the end watching you come
    const look = Math.max(0, Math.min(1, (300 - S.x) / 200)), hx = 76 + 10 * M.tell + 2 * Math.sin(t * 0.9) - 6 * sink, hy = GY - 31 + 5 * look + 4 * M.tell + (M.st === 'lean' ? -5 * M.pull + Math.sin(t * 30) * M.pull : 0) + 25 * sink * sink, neck = FX.curve([{ x: 50, y: GY - 14 + down }, { x: 57, y: GY - 19 + down }, { x: 55, y: hy + 4 }, { x: hx - 12, y: hy - 1 }], (k) => 9.5 - 2 * k, 9);
    FX.tube(neck, (c) => { FX.hide(pen, z, c.x, c.y, c.s, Math.min(1, c.d * c.side), c.h, c.up, L); if (M.tell > 0 && !white) { const v = M.tell * (0.5 + 0.5 * Math.sin(c.s * 0.4 - t * 16)); if (v > 0.45) pen.put(c.x, c.y, null, null, mix([80, 60, 30], [255, 130, 40], v)); } });
    const jump = t - (M.jumpT || -9), push = M.st === 'lean' ? M.pull * 5 + 3 * Math.exp(-jump * 7) * Math.cos(jump * 30) : M.st === 'run' ? 0 : 6; for (let i = 0; i < 46; i++) { const x = 62 + i - push, y = GY - 17.5 - i * 0.02; for (let j = -1; j <= 1; j++) if (Math.abs(j) < 1 || i < 40) pen.put(x, y + j + down, j ? '=' : i % 8 ? '-' : 'o', j < 0 ? [232, 228, 250] : [140, 136, 166], [84, 82, 110]); }
    FX.head(pen, z, { x: Math.round(hx), y: Math.round(hy), side: 1, jaw: M.st === 'seven' ? 0.5 * (1 - sink) : M.tell, eye: 1 - sink, fire: white ? 0 : M.tell, gaze: 0.6 });
    // the breath along the lawn, and the men
    for (const w of M.waves) for (let i = 0; i < 34; i++) { const x = w.x - i, g = RL.lawn.top(z, x), h = i < 9 ? 5 : 5 - (i - 9) * 0.19; for (let e = 0; e < h; e++) { const y = GY - g - e; if (white) { if (hash(Math.round(x), y, beat(t, 12)) > 0.4) pen.put(x, y, '^', [0, 0, 0], [0, 0, 0]); } else fx.fire({ put: pen.put, glow() {} }, x, y, t, 1.15 - i * 0.025 - e * 0.1); } }
    FX.men(pen0, M, S, z, GY, white);
    // the wind it makes, along the grass; and how hot the iron is getting
    if (M.st === 'run' && !white) for (let i = 0; i < 26; i++) { const v = 50 + 30 * hash(i, 2, 2), X = (hash(i, 7, 1) * 400 + t * v) % 400, y = GY - 1 - Math.floor(16 * hash(i, 3, 5) ** 2); if (X > 112) for (let j = 0; j < 5; j++) pen0.put(X - j, y, '-', mix([200, 190, 220], [90, 70, 110], j / 5), undefined); }
    if (M.st === 'lean' || M.clackT && t - M.clackT < 1) { const k = M.clackT ? 1 : M.pull; for (let i = 0; i < 46; i++) for (let j = -1; j <= 1; j++) if (Math.abs(j) < 1 || i < 40) { let c = mix([84, 82, 110], M.clackT ? [255, 246, 220] : [220, 110, 60], M.clackT ? 1 - (t - M.clackT) : k); if (jump < 0.5 && !M.clackT) c = mix(c, [214, 228, 255], (1 - jump * 2) * Math.max(0, 1 - Math.abs(46 - i - jump * 110) / 10)); pen0.put(62 + i - push, GY - 17.5 - i * 0.02 + j + down, j ? '=' : i % 8 ? '-' : 'o', mix(c, [255, 255, 255], 0.5), c); } if (M.on) for (let i = 0; i < 8; i++) pen0.put(62 - push + 46 * hash(i, beat(t, 14), 1), GY - 20 + 5 * hash(i, beat(t, 14), 2), '*\'.'[i % 3], [255, 214, 130], undefined); }
    if (M.clackT && t - M.clackT < 1.1) FX.big(pen0, 'CLACK', 96, 8, (t - M.clackT) / 1.1, [255, 240, 200]);
    if (M.st === 'seven' && M.bell) FX.big(pen0, D.NUMERALS[M.bell % 12].rows, 98, 9, M.bell === 7 ? Math.max(0, (t - M.bellT - 3) / 2) : (t - M.bellT) / 1.15, [240, 226, 255]);
  };
  // big things in the sky: a numeral off the clock, twice its size, or a word
  FX.big = (pen, what, x, y, k, c) => { if (k >= 1) return; const v = 1 - k * k; if (typeof what === 'string') { Array.from(what).forEach((g, i) => pen.put(x + i * 3 + Math.round(k * 4), y - k * 3, g, mix([60, 40, 70], c, v), undefined)); return; }
    what.forEach((row, j) => Array.from(row).forEach((g, i) => { if (g === '#') for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) pen.put(x + i * 2 + a, y + j * 2 + b, b ? '_' : ' ', mix([90, 60, 110], c, v * 0.7), mix([88, 56, 104], mix([168, 120, 255], c, 1 - k), v)); })); };
  // the men, and the light round each: all the light first, so that nobody's is over anybody else
  FX.men = (pen, M, S, z, GY, white) => { for (const m of M.men) { if (m.x == null) continue; const up = m.up || 0; if (!white && m.st !== 'down' && M.fly >= 1) { const lean = m.st === 'lean', since = lean ? M.t - m.setT : 9, big = lean ? 1.2 + 1.6 * Math.max(0, 1 - since * 1.6) : 1, dusk = [74, 60, 96];
      for (let i = 3; i < (lean ? 9 : 24); i++) { const x = Math.round(m.x) + i, y = GY - RL.lawn.top(z, x) - 1, v = 1 - i / 24; pen.put(x, y, i % 3 ? '-' : '·', mix(PALE, [255, 255, 255], v), mix(dusk, PALE, v * 0.8)); }
      if (lean) { for (let y = -8; y <= 1; y++) for (let x = -8; x <= 8; x++) { const e = 1 - Math.hypot(x, (y + 3) * 1.7) / (7.5 * big / 1.2); if (e > 0 && GY - m.e + y < GY - RL.lawn.top(z, Math.round(m.x + x))) pen.put(m.x + x, GY - m.e + y, ' ', PALE, mix(dusk, PALE, Math.min(0.9, 0.15 + e))); }
        if (since < 0.6) { const X = m.x - since * 80; for (let i = 0; i < 12; i++) { const x = Math.round(X + i); if (x < 80) continue; for (let j = 1; j < 3; j++) pen.put(x, GY - RL.lawn.top(z, x) - j, j > 1 ? '-' : '=', [255, 255, 255], mix(PALE, [255, 255, 255], 1 - i / 12)); } } } } }
    for (const m of M.men) { if (m.x == null) continue; const up = m.up || 0; if (m.st === 'down') { const k = Math.min(1, m.t / 0.6); if (k < 1) for (let i = 0; i < 9; i++) pen.put(m.x + (i - 4) * (1 + 3 * k), GY - m.e - 7 * Math.sin(k * Math.PI) * hash(i, m.k, 3), '#=n[]o'[i % 6], [220, 226, 240], undefined); } else if (white) Array.from('RIS').forEach((c, i) => pen.put(m.x + i - 1, GY - m.e - up, c, [16, 16, 20], [246, 244, 238])); else RL.lawn.knight(pen, m.k, m.x + (m.st === 'lean' && M.on ? Math.round(Math.sin(M.t * 20 + m.k)) * 0.6 : 0), GY - m.e - up, -1, m.st === 'run' ? m.t : null); } };
  // one wing in flight, from the side. s: the shoulder; f: -1 all the way down .. 1 all the way up. An arm to the wrist, four fingers
  // fanned back from it with skin between them, cut in a curve from tip to tip, and the last finger lies along its back
  const airWing = (pen, s, f, dx, L) => {
    const sx = s.x + dx, sy = s.y - 2, up = f * 15 + (f > 0 ? 3 : -2), w = { x: sx + 5 - 5 * Math.abs(f), y: sy - up * 0.72 }, tips = [[24, 1.35], [41, 1.12], [53, 0.66], [57, 0.16]].map(([x, y]) => ({ x: sx + x, y: sy - up * y + (1 - Math.abs(f)) * 1.5 })), P = tips.concat([{ x: sx + 34, y: sy + 2 }]), cells = new Map(), put = (x, y, c) => { x = Math.round(x); y = Math.round(y); cells.set(x + ',' + y, [x, y, c]); };
    P.slice(1).forEach((B, i) => { const A = P[i], ax = A.x - w.x, ay = A.y - w.y, bx = B.x - w.x, by = B.y - w.y, det = ax * by - ay * bx; if (Math.abs(det) < 1) return; for (let y = Math.floor(Math.min(w.y, A.y, B.y)); y <= Math.max(w.y, A.y, B.y); y++) for (let x = Math.floor(Math.min(w.x, A.x, B.x)); x <= Math.max(w.x, A.x, B.x); x++) { const qx = x - w.x, qy = y - w.y, p = (qx * by - qy * bx) / det, q = (ax * qy - ay * qx) / det; if (p < 0 || q < 0) continue; const u = p + q, v = u ? q / u : 0, lim = 1 - 0.24 * Math.sin(v * Math.PI); if (u > lim) continue; const edge = u > lim - 0.045, fold = Math.sin(v * Math.PI), k = L * (0.62 + 0.3 * fold - 0.22 * u); put(x, y, [edge ? 'u' : fold > 0.9 && (x + y) % 5 === 0 ? '\'' : ' ', fade([240, 170, 110], L * 0.8), fade([176, 88, 60], k)]); } });
    for (let i = 0; i <= 30; i++) { const k = i / 30; put(sx + 34 * k, sy + 1, [' ', [0, 0, 0], fade([140, 70, 50], L * 0.7)]); }
    for (const [A, B, h] of [[{ x: sx, y: sy + 1 }, w, 1.6], ...tips.map((t) => [w, t, 0.5])]) { const n = Math.ceil(Math.hypot(B.x - A.x, (B.y - A.y) * 2)); for (let i = 0; i <= n; i++) { const k = i / n, x = A.x + (B.x - A.x) * k, y = A.y + (B.y - A.y) * k; for (let j = -h; j <= h; j += 0.8) put(x + j, y, [fx.strokeOf(B.x - A.x, B.y - A.y), fade([252, 226, 150], L), fade([150, 122, 60], L * (h > 1 ? 1 : 0.85))]); } }
    for (const [x, y, c] of cells.values()) pen.put(x, y, c[0], c[1], c[2]); for (let i = 0; i < 3; i++) pen.put(w.x - 1 - i, w.y - (f > 0 ? i * 0.5 : -i * 0.5), i < 2 ? '=' : '-', HORN, undefined);
  };
  // over your head, out of the castle and down at the far end, the hand crosswise in its jaws
  FX.flying = (pen, M, S, t) => { const k = M.fly; if (k <= 0) return; const x0 = 400 - 400 * k, y0 = 19 - 3 * Math.sin(k * Math.PI) + 10 * k * k * k, f = Math.sin(t * 7), at = (i) => ({ x: x0 + i * 9, y: y0 + 2.2 * Math.sin(i * 0.9 - t * 5) + i * 0.25 });
    airWing(pen, at(5), Math.sin(t * 7 + 0.5), 9, 0.5); const near = () => airWing(pen, at(4.2), f, 0, 1);
    const pts = []; for (let i = 0; i <= 16; i++) { const p = at(i); pts.push([p.x, p.y, i < 2 ? 5.5 : i < 6 ? 6.5 + 1.6 * (i - 2) * 0.6 : Math.max(0.8, 9 - (i - 6) * 0.85)]); } FX.tube(pts, (c) => FX.hide(pen, pen.z, c.x, c.y, c.s, c.d * c.side * -1, c.h, c.up, 0.95)); near();
    const h = at(0); FX.head(pen, pen.z, { x: Math.round(h.x - 14), y: Math.round(h.y), side: -1, jaw: 0.3, eye: 1, fire: 0, gaze: 0 }); for (let i = -20; i < 30; i++) for (let j = -1; j <= 1; j++) pen.put(h.x - 20 + i, h.y + 3 + j + i * 0.1, j ? '=' : '-', [232, 228, 250], [86, 84, 112]); };
  Object.assign(FX, { hide, tube, curve });

  FX.all = (z) => { FX.left(z); FX.stones(z); FX.hands(z); FX.spindle(z); FX.pales(z); if (FX.dragon) FX.dragon(z); FX.seats(z); };
  let heelT = 0; D.frame = (z, dt) => { if (D.pushing(z) && z.hand.st === 'rest') { if ((heelT -= dt) <= 0) { heelT = 0.09; FX.heels(z); } } };
})();
