// THE CASTLE: what it looks like (docs/wiki/69-castle.md). Pictures only: nothing in here decides anything.
// The lawn drawn: CA.lawnPaint writes every cell of the view (engine hook def.paint). Left of S.wash it is a white page with
// black letters, right of it the evening as this game draws it; the edge between them runs along the lawn once.
(function () {
  const W = G.world, fx = W.fx, RL = G.realm, CA = RL.castle, L = CA.LAWN, raw = String.raw, { hash, mix, fade, beat } = fx, GY = L.GY;
  const H = (c) => W.hex(c[0], c[1], c[2]), cap = (c) => [Math.min(255, c[0]), Math.min(255, c[1]), Math.min(255, c[2])];

  // ================================================================ the white page
  const PAPER = H([240, 237, 228]), INK = H([22, 22, 28]), PALE = H([120, 118, 120]);
  const OLD = [   // one tall tower, one small one, a door. Bottom row on the ground line
    raw`                      /\        `,
    raw`                     /  \       `,
    raw`                    /    \      `,
    raw`                   /______\     `,
    raw`                    |    |      `,
    raw`                    | [] |      `,
    raw`                    |    |      `,
    raw`                    |    |      `,
    raw`          /\        | [] |      `,
    raw`         /  \       |    |      `,
    raw`        /____\      |    |      `,
    raw`         |  |  _  _ | [] |_  _  `,
    raw`         |[]|_| || ||    | || | `,
    raw`         |  |            |    | `,
    raw`       __|  |            |    | `,
    raw`      |  |  |    ____    |    | `,
    raw`      |  |[]|   /    \   | [] | `,
    raw`      |  |  |   |    |   |    | `,
    raw`______|__|__|___|    |___|____|_`];
  const OX0 = L.WALL - 16;

  // ================================================================ the castle: five towers, a wall, a gatehouse
  // x0..x1: the round body; top: its first row; cone: how tall the black cap is; bites: square holes; win: windows [dx, y]
  const T = [
    { x0: 398, x1: 411, top: 17, cone: 9, win: [[5, 22], [5, 29]], bites: [[404, 411, 24, 27]], dim: 0.72 },
    { x0: 381, x1: 392, top: 13, cone: 8, win: [], scales: true, dim: 0.62 },                   // the fifth. From the thorns there are four
    { x0: 362, x1: 376, top: 11, cone: 9, win: [[6, 15], [6, 21]], bites: [[362, 367, 17, 19]], dim: 0.9 },
    { x0: 391, x1: 403, top: 20, cone: 7, win: [[5, 25], [5, 32]], dim: 0.95 },
    { x0: 340 + 12, x1: 361, top: 16, cone: 7, win: [], gate: true, dim: 1.05 },
  ];
  CA.STARAT = { x: 369, y: 3 };
  const WALLTOP = 26, SILLY = GY - L.SILL, WIN = { x0: L.WALL + 1, x1: L.WALL + 6, y0: SILLY - 5, y1: SILLY - 1 };
  const STONE = [206, 202, 222], EDGE = [84, 78, 104], CONE = [20, 17, 30], CONEL = [92, 80, 122], LAMP = [255, 214, 122], WRITE = [255, 224, 120];
  const castleCell = (() => {   // static: built once for every cell from x = WALL - 2 on
    let memo = null; return () => {
      if (memo) return memo; memo = new Map(); const put = (x, y, c) => memo.set(y * L.W + x, c);
      const tower = (q) => {
        const w = q.x1 - q.x0, mid = (q.x0 + q.x1) / 2;
        for (let y = q.top; y < GY; y++) for (let x = q.x0; x <= q.x1; x++) {
          const u = (x - q.x0) / w, lit = (0.62 + 0.42 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.12))) * q.dim, end = x === q.x0 || x === q.x1; let ch = ' ', ink = EDGE;
          const row = y - q.top, seam = row % 3 === 2 && (x + (row % 2) * 3) % 6 !== 0; if (seam) ch = '_'; if (row % 3 === 1 && (x * 5 + row * 7) % 11 === 0) ch = '|';
          if (q.scales) { ch = (x + (y % 2) * 2) % 4 === 0 ? '(' : ' '; if (y === q.top) ch = '_'; } if (end) ch = '|'; if (row === 0) ch = '▄'; if (row === 1) ch = '▀';
          put(x, y, { ch, c: ink, bg: fade(STONE, lit * 0.84), who: q });
        }
        for (let r = 0; r < q.cone; r++) { const y = q.top - 1 - r, half = (w / 2 + 1.6) * (1 - r / q.cone); for (let x = Math.ceil(mid - half); x <= Math.floor(mid + half); x++) { const a = x - 1 < mid - half, b = x + 1 > mid + half; put(x, y, { ch: a ? '/' : b ? '\\' : r === 0 ? '_' : (x + r) % 4 === 0 ? '\'' : ' ', c: a || b ? CONEL : [58, 50, 80], bg: CONE, who: q }); } }
        put(Math.round(mid), q.top - q.cone - 1, { ch: '|', c: CONEL, who: q }); put(Math.round(mid) + 1, q.top - q.cone - 1, { ch: '►', c: [190, 80, 110], who: q });
        for (const [dx, wy] of q.win) for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) put(q.x0 + dx + i - 0, wy + j, { ch: j === 0 ? '▀' : i === 1 ? '|' : ' ', c: j === 0 ? EDGE : [150, 110, 60], bg: LAMP, lamp: 1, who: q });
        for (const [bx0, bx1, by0, by1] of q.bites || []) for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) { const rim = y === by0 || y === by1 || x === bx0 || x === bx1; put(x, y, { ch: rim ? '#' : ' ', c: [120, 112, 140], bg: rim ? [46, 42, 60] : [16, 13, 24], who: q }); }
      };
      tower(T[0]); tower(T[1]); tower(T[2]);
      for (let y = WALLTOP; y < GY; y++) for (let x = L.WALL + 8; x < L.W; x++) { const row = y - WALLTOP; if (row < 2 && Math.floor((x - 2) / 3) % 2) continue; put(x, y, { ch: row % 3 === 0 && row > 1 ? '_' : row % 3 === 2 && (x + (row % 2) * 4) % 8 === 0 ? '|' : ' ', c: EDGE, bg: fade(STONE, 0.5 + 0.004 * (GY - y)) }); }
      tower(T[3]); tower(T[4]);
      // the gatehouse: the window under the eaves, and the door
      for (let y = WIN.y0 - 1; y <= WIN.y1 + 1; y++) for (let x = WIN.x0 - 1; x <= WIN.x1 + 1; x++) { const f = y < WIN.y0 || y > WIN.y1 || x < WIN.x0 || x > WIN.x1; put(x, y, f ? { ch: y > WIN.y1 ? '▀' : y < WIN.y0 ? '▄' : '█', c: [120, 108, 136], bg: [60, 52, 74] } : { ch: x === WIN.x0 + 2 || x === WIN.x0 + 3 ? (x === WIN.x0 + 2 ? '│' : ' ') : y === WIN.y0 + 2 ? '─' : ' ', c: [150, 104, 60], bg: LAMP, lamp: 1 }); }
      for (let y = GY - 8; y < GY; y++) for (let x = L.WALL - 1; x <= L.WALL + 6; x++) { const top = y === GY - 8, side = x === L.WALL + 6; if (top && (x < L.WALL || x > L.WALL + 5)) continue; put(x, y, top || side ? { ch: top ? '▄' : '█', c: [120, 108, 136], bg: [60, 52, 74] } : { ch: ' ', c: [60, 40, 30], bg: [34, 22, 20], door: 1 }); }
      return memo;
    };
  })();
  // the writing on the gatehouse: a line of strokes for each man who has come out this time round
  const LINES = [[354, 26], [354, 27], [354, 28], [354, 29], [354, 30]];

  // ================================================================ the evening
  const SKY = [[0, [20, 17, 44]], [14, [38, 28, 68]], [24, [78, 44, 92]], [31, [140, 70, 104]], [36, [206, 118, 110]], [40, [236, 160, 116]]];
  const skyRow = Array.from({ length: L.H }, (_, y) => { for (let i = 1; i < SKY.length; i++) if (y <= SKY[i][0]) { const a = SKY[i - 1], b = SKY[i]; return mix(a[1], b[1], (y - a[0]) / (b[0] - a[0])); } return SKY[SKY.length - 1][1]; });
  const BITS = Array.from('&%8oO0#=&%'), BITC = [[196, 202, 224], [150, 158, 184], [118, 124, 150], [176, 140, 110], [208, 212, 230], [136, 140, 166]];

  CA.lawnPaint = (z, v) => {
    const S = z.S; if (!S) return; const { VW, VH, ox, oy, ch, col, bgc } = v, C = castleCell(), t = z.t, wash = S.wash, slow = fx.calm() ? 0.3 : 1;
    const lampK = S.dawn != null ? (n) => G.clamp((t - S.dawn) * 2.2 - n * 0.8, 0, 1) : () => 1, far = S.x < 90;   // from the thorns you can only count four
    for (let vx = 0; vx < VW; vx++) {
      const x = vx + ox, hill = 30 + 5 * fx.soft((x - ox * 0.62) * 0.045, 3) + 2.4 * fx.soft((x - ox * 0.62) * 0.21, 8), wood = 34.5 + 2.6 * fx.soft((x - ox * 0.35) * 0.11, 5) + 2 * hash(Math.round(x - ox * 0.35), 1, 4), hx = x >= 0 && x < L.W ? S.H[x] : 0;
      for (let vy = 0; vy < VH; vy++) {
        const y = vy + oy, k = vy * VW + vx; if (x < 0 || x >= L.W || y < 0 || y >= L.H) { ch[k] = ' '; col[k] = null; bgc[k] = null; continue; }
        const edge = wash + (hash(y, 3, 7) - 0.5) * 16;
        if (x < edge) {   // ---- the page
          let g = ' ', c = INK; if (y === GY) g = '_'; const r = y - (GY - OLD.length + 1), i = x - OX0; if (r >= 0 && r < OLD.length && i >= 0 && i < OLD[0].length && OLD[r][i] !== ' ') g = OLD[r][i];
          if (y === GY - 1) for (const q of S.lying) if (Math.abs(x - q) <= 1) { g = 'sir'[x - q + 1]; c = PALE; }
          if (x > edge - 5) { bgc[k] = H([255, 236, 170]); ch[k] = hash(x, y, beat(t, 12)) < 0.3 ? '·' : g; col[k] = c; continue; }
          ch[k] = g; col[k] = c; bgc[k] = PAPER; continue;
        }
        if (y >= GY) {   // ---- the grass, mown in stripes that widen towards you
          const d = y - GY, stripe = Math.floor((x - 210 + (x - 210 - (ox + VW / 2 - 210)) * d * 0.05) / 11) & 1, near = Math.max(0, 1 - (L.WALL - x) / 80) * (x < L.WALL ? 1 : 0.6), base = stripe ? [34, 66, 44] : [26, 52, 38];
          let bg = fade(base, 1 - d * 0.055), c = stripe ? [104, 150, 88] : [82, 124, 76], g = ' '; bg = cap([bg[0] + 70 * near * lampK(1), bg[1] + 46 * near * lampK(1), bg[2] + 8 * near]);
          const h = hash(x, y, 1); if (d === 0) { g = h < 0.3 ? '"' : h < 0.6 ? '\'' : h < 0.85 ? ',' : ';'; } else if (h < 0.17) g = ',\'.`'[Math.floor(h * 100) % 4];
          if (hash(x, y, 5) < 0.02) { const tw = Math.sin(t * 1.7 * slow + x); g = tw > 0.2 ? '∙' : '.'; c = [190, 220, 230]; }
          if (hx && d === 0) c = fade(c, 0.6); ch[k] = g; col[k] = H(c); bgc[k] = H(bg); continue;
        }
        const up = GY - y;
        if (hx >= up) {   // ---- the heap: rims, plates and helmets, lighter along the top where the light catches it
          const q = Math.floor(hash(x, y, 2) * 60), top = hx - up, sh = top === 0 ? 1.15 : top === 1 ? 0.95 : 0.78, crest = hash(x, y, 9) < 0.035; ch[k] = crest ? '~' : BITS[q % BITS.length];
          col[k] = H(crest ? W.rgb(CA.lawn.ART[q % 9].crest) : fade(BITC[q % BITC.length], sh)); bgc[k] = H(top === 0 ? [58, 60, 84] : [40, 42, 62]); continue;
        }
        const cc = C.get(y * L.W + x);
        if (cc && !(cc.who === T[1] && far)) {   // ---- the castle
          let bg = cc.bg || skyRow[y], c = cc.c, g = cc.ch; if (cc.lamp) { const rung = S.bell != null && t - S.bell < 1.6 && (cc.who === T[2] || cc.who === T[3]) ? (Math.sin((t - S.bell) * 16) > 0 ? 1.25 : 0.1) : 1, l = lampK(cc.who ? T.indexOf(cc.who) + 1 : 0) * rung, f = 0.94 + 0.06 * Math.sin(t * 3 * slow + x * 0.3 + y); bg = l > 0.05 ? fade(LAMP, l * f) : [30, 26, 40]; }
          if (!cc.who || cc.who === T[4]) for (let n = 0; n < LINES.length; n++) if (y === LINES[n][1] && x >= 354 && x < 361 && !cc.door && !cc.lamp && y < GY - 8) { const i = n * 7 + x - 354, on = S.bell != null && t - S.bell < 2.4 ? i > (t - S.bell - 0.3) / 1.9 * 36 && i < 36 : i < (S.next || 0) * 4; if (hash(i, 2, 2) < 0.8) { g = i % 5 === 4 ? '/' : 'ı'; c = on ? WRITE : [134, 126, 150]; if (on) bg = mix(bg, [150, 116, 40], 0.45); } }
          if (cc.door && S.due) bg = mix(bg, [6, 4, 10], S.due.k === 3 ? 0.9 : 0.45); else if (cc.door && S.white === false) { const near2 = 0.7 + 0.3 * Math.sin(t * 2 * slow); bg = mix(bg, [120, 74, 34], 0.5 * near2 * (y - (GY - 9)) / 9); }
          ch[k] = g; col[k] = H(c); bgc[k] = H(bg); continue;
        }
        // ---- the sky, hills, and the wood behind the lawn
        let bg = skyRow[y], c = null, g = ' ';
        if (y >= wood) { bg = [22, 24, 34]; const h = hash(Math.round(x - ox * 0.35), y, 6); if (y < wood + 1) { g = h < 0.5 ? '▲' : '♣'; c = [36, 40, 50]; } else if (h < 0.1) { g = '|'; c = [40, 42, 54]; } }
        else if (y >= hill) { bg = mix([70, 42, 82], skyRow[y], 0.35); if (y < hill + 1) { g = '▔'; c = [120, 74, 108]; } }
        else { const cl = fx.soft((x - ox * 0.75 + t * 0.35 * slow) * 0.035, y * 0.42) + 0.35 * fx.soft((x - ox * 0.75) * 0.12, y * 0.9); if (cl > 0.86) { bg = mix(bg, [226, 140, 150], Math.min(0.42, (cl - 0.86) * 1.7) * (y / 34)); if (cl > 1.0 && hash(x, y, 8) < 0.4) { g = '~'; c = mix(bg, [255, 200, 190], 0.3); } } }
        // ---- the thorns, and the way you burnt through them
        if (x < L.THORN) { const th = 13 + 5 * fx.soft(x * 0.5, 2) + x * 1.1; if (y > th && !(y > GY - 7 - x * 0.12)) { const h = hash(x, y, 3); bg = [20, 15, 24]; g = '}{%&)(/\\'[Math.floor(h * 8)]; c = h < 0.12 ? [170, 70, 100] : [78, 60, 82]; } else if (y > GY - 7 - x * 0.12) { bg = [16, 13, 18]; if (y === GY - 1) { g = '.,'[x & 1]; c = [120, 110, 116]; } } }
        if (S.night) { bg = mix(bg, [8, 10, 30], y < 40 ? 0.78 : 0.55); if (c) c = mix(c, [10, 12, 34], 0.5); if (y < hill && hash(x - Math.round(ox * 0.9), y, 12) < 0.02) { g = '.*·'[Math.floor(hash(x, y, 2) * 3)]; c = fade([230, 236, 255], 0.55 + 0.45 * Math.sin(t * 1.5 + x)); } }
        ch[k] = g; col[k] = c ? H(c) : null; bgc[k] = H(bg);
      }
    }
    if (S.star) drawStar(S, v, t); if (S.white) versus(z, S, v); if (S.draw) S.draw({ put: (x, y, g, c, b) => pen(v, x, y, g, c, b) }, S, z);
  };
  function pen(v, x, y, g, c, b) { x = Math.round(x) - v.ox; y = Math.round(y) - v.oy; if (x < 0 || y < 0 || x >= v.VW || y >= v.VH) return; const k = y * v.VW + x; if (g != null) v.ch[k] = g; if (c) v.col[k] = H(c); if (b) v.bgc[k] = H(b); }

  // YOU VERSUS SIR: over your heads, while you are at it
  function versus(z, S, v) {
    const m = S.men.find((o) => o.k === 9 && o.st === 'fight'); if (!m) return; const w = 47, x0 = Math.round((S.x + m.X) / 2) - (w >> 1), y0 = GY - 13, bar = (f) => '#'.repeat(Math.max(0, Math.ceil(f * 14))).padEnd(14, ' ');
    const line = '+' + '-'.repeat(w - 2) + '+', row = (s) => '|' + s.padEnd(w - 2) + '|', rows = [line, row('      YOU           VERSUS          SIR'), row(''), row('  [' + bar(G.state.hp / G.stats().maxHp) + ']           [' + bar(m.hp / m.maxHp) + ']'), line];
    rows.forEach((r, j) => Array.from(r).forEach((c, i) => pen(v, x0 + i, y0 + j, c, [22, 22, 28], [240, 237, 228])));
  }
  const STAR = [raw` \ | / `, raw`-- * --`, raw` / | \ `];
  function drawStar(S, v, t) {
    const s = S.star, n = beat(t, 6); for (let j = -4; j <= 4; j++) for (let i = -9; i <= 9; i++) { const d = Math.hypot(i, j * 1.86) / 9; if (d >= 1) continue; const x = Math.round(s.x) + i - v.ox, y = Math.round(s.y) + j - v.oy; if (x < 0 || y < 0 || x >= v.VW || y >= v.VH) continue; const k = y * v.VW + x, b = v.bgc[k] ? W.rgb(v.bgc[k]) : [0, 0, 0]; v.bgc[k] = H(cap([b[0] + 120 * (1 - d) * (1 - d), b[1] + 116 * (1 - d) * (1 - d), b[2] + 150 * (1 - d) * (1 - d)])); }
    for (let q = 1; q < 9; q++) pen(v, s.x + (CA.STARAT.x - s.x) * q * 0.018 + (hash(q, n, 1) - 0.5) * 3, s.y - q * 0.9, hash(q, n, 2) < 0.5 ? '·' : '.', fade([255, 246, 200], 1 - q / 10));
    STAR.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen(v, s.x - 3 + i, s.y - 1 + j, n % 2 && c !== '*' ? (c === '-' ? '─' : c) : c, c === '*' ? [255, 255, 255] : [255, 236, 160]); }));
  }

  // ================================================================ blows
  // you, over everybody: a little lantern light, and a dark edge wherever you are in front of a man or his armour
  const F = CA.fx = {}; F.you = (z) => fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen2) {
    const S = z.S, p = z.player; if (!S || S.x < S.wash || z.dying) return; for (let j = -2; j <= 2; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i, j * 1.86) / 5.5; if (d < 1) pen2.glow(p.x + i, p.y + j, [255, 214, 140], 0.2 * (1 - d)); }
    if (S.men.some((m) => Math.abs(m.x - p.x) < 12 && m.y - p.y > -2 && m.y - p.y < 11) || S.H[p.x] > 0) for (const i of [-1, 0, 1]) if (!i || S.H[p.x + i] > S.e || S.men.some((m) => Math.abs(m.x - p.x - i) <= 3 && m.y >= p.y && m.y - p.y < 6)) pen2.put(p.x + i, p.y, ' ', [0, 0, 0], [12, 10, 18]);
  } });
  const CLASH = ['#ffffff', '#ffe9a0', '#c8d8ff'], at = (S, e) => GY - 1 - (e == null ? S.e : e);
  F.blow = (z, S, m) => { const x = (S.x + m.X) / 2 + Math.sign(m.X - S.x) * 1.5; if (S.white) return; fx.bits(z, x, at(S) - 1, { n: 6, glyphs: '*\'·', colors: CLASH, speed: 30, life: 0.25, dir: m.X > S.x ? -0.6 : Math.PI + 0.6, spread: 0.7 }); fx.add(z, { life: 0.14, layer: 'air', draw(pen2, t, k) { const d = Math.sign(m.X - S.x); for (let i = 0; i < 4; i++) pen2.put(S.x + d * (1 + i), at(S) - 1 + (i === 0 ? -1 : 0) + Math.round(k * i * 0.5), d > 0 ? '─╲'[i > 2 ? 1 : 0] : '─╱'[i > 2 ? 1 : 0], [255, 250, 220]); } }); };
  F.hit = (z, S, m) => { if (S.white) return; fx.bits(z, S.x, at(S), { n: 7, glyphs: '*!\'', colors: ['#ff9a6a', '#ffe0a0'], speed: 26, life: 0.3, up: 3 }); };
  F.crash = (z, S, m) => { fx.bits(z, S.x, at(S), { n: 22, glyphs: '*!.,\'', colors: ['#fff2c0', '#ff9a6a', '#8ab070'], speed: 44, life: 0.5, up: 5, dir: m.dir < 0 ? Math.PI : 0, spread: 1 }); fx.shake(z, 6, 0.3); fx.add(z, { life: 4, until: () => m.st !== 'carry', draw(pen2, t) { for (let i = 0; i < 9; i++) pen2.put(m.X - m.dir * (6 + i * 1.7 + hash(i, beat(t, 14), 1) * 2), at(S, m.e) - (hash(i, beat(t, 14), 2) * 1.6), '.,:\''[i % 4], [130, 150, 110]); } }); };
  F.bump = (z, S, m) => { fx.bits(z, (S.x + m.X) / 2, at(S) - 2, { n: 6, glyphs: '*+', colors: ['#fff2c0'], speed: 18, life: 0.6, up: 4 }); fx.shake(z, 2, 0.15); };
  F.ward = (z, S) => { fx.wave(z, S.x, at(S) - 1, { r: 12, t: 0.4, glyphs: '*·', color: '#c8e8ff', thick: 2 }); fx.shake(z, 5, 0.3); };
  // the long sword comes down: an arc from over his head to the ground, and the turf it takes up
  F.cut = (z, S, m, cells) => { const xs = cells.map((c) => c.x), a = Math.min(...xs), b = Math.max(...xs), d = m.dir; fx.add(z, { life: 0.22, layer: 'air', draw(pen2, t, k) { const R = (b - a) + 3, e = 1 - (1 - k) * (1 - k); for (let q = 0; q < 14; q++) { const ang = (e * 1.15 - q * 0.05) * Math.PI / 2; if (ang < 0) continue; for (let r = R * 0.55; r < R; r += 1) pen2.put(m.X + d * (2 + Math.sin(ang) * r), at(S, m.e) - 1 - Math.cos(ang) * r / 1.86, q === 0 ? '█' : '▒░·'[Math.min(2, q >> 2)], fade([255, 250, 230], 1 - q / 15)); } } }); fx.bits(z, d > 0 ? b - 2 : a + 2, at(S, m.e), { n: 18, glyphs: '.,\'"', colors: ['#7aa860', '#5a4030', '#d8d0b0'], speed: 26, life: 0.55, up: 7 }); fx.shake(z, 5, 0.25); };
  // he comes apart: helmet, plates and boots go up and come down where the heap is
  F.apart = (z, S, m) => { fx.bits(z, m.X, at(S, m.e) - 3, { n: 26, glyphs: 'O#=&%()o', colors: ['#d8dcec', '#9aa2be', CA.lawn.ART[m.k].crest], speed: 26, life: 0.7, up: 8, w: 6, h: 4 }); fx.wave(z, m.X, at(S, m.e), { r: 9, t: 0.25, glyphs: '░', color: '#8a94a8', thick: 1.4 }); };

  // ================================================================ the feast's rooms, laid: food on the cloths, coats on the chairs, candlelight, and dust along the walls where nobody has sat
  // Everything is found from the map once, on coming in, and never changes, so a round going back leaves it alone.
  const COATS = [[150, 60, 70], [70, 96, 150], [90, 120, 70], [140, 96, 50], [110, 76, 140], [60, 60, 76]];
  const FOOD = [['(≈≈)', [150, 110, 60]], ['◦°◦', [120, 140, 60]], ['▄█▄', [196, 138, 70]], ['~u~', [150, 120, 90]], ['{@}', [170, 60, 60]], ['▂▃▂', [230, 200, 90]]];
  CA.fx.laid = (z) => {
    const H = W.fx.hash, coats = [], food = [], candles = [], dusty = [];
    for (let y = 1; y < z.h - 1; y++) for (let x = 1; x < z.w - 1; x++) {
      const n = z.tileAt(x, y).name, cloth = (X) => { const m = z.tileAt(X, y); return (m.name === 'a long table' || m.name === 'a table') && m.glyph !== '▀'; };
      if (n === 'a candlestick') candles.push([x, y]);
      else if (n === 'a chair' && z.tileAt(x - 1, y).name !== 'a chair') { let w = 1; while (z.tileAt(x + w, y).name === 'a chair') w++; const r = H(x, y, 21); if (r < 0.2) coats.push([x, y, w, COATS[Math.floor(H(x, y, 22) * COATS.length)]]); else if (r > 0.86) dusty.push([x, y, w]); }
      else if (cloth(x) && x % 9 === 4 && H(x, y, 23) < 0.42) { const f = FOOD[Math.floor(H(x, y, 24) * FOOD.length)]; let ok = true; for (let i = 0; i < f[0].length; i++) if (!cloth(x + i)) ok = false; if (ok) food.push([x, y, f]); }
    }
    return { coats, food, candles, dusty };
  };
  CA.fx.dress = (z) => {
    const L = CA.fx.laid(z), H = W.fx.hash, rooms = CA.keep.rooms.filter((r) => r.zone === z.id).map((r) => r.box);
    W.fx.add(z, { life: 1e9, layer: 'ground', still: true, draw(pen, t) {
      const p = z.player, seen = (x, y) => Math.abs(x - p.x) < 76 && Math.abs(y - p.y) < 34;
      for (const [x0, y0, x1, y1] of rooms) if (p.x > x0 - 76 && p.x < x1 + 76) for (let y = Math.max(y0, p.y - 34); y <= Math.min(y1, p.y + 34); y++) for (let x = Math.max(x0, p.x - 76); x <= Math.min(x1, p.x + 76); x++) { const e = Math.min(x - x0, x1 - x, (y - y0) * 1.86, (y1 - y) * 1.86); if (e < 7 && H(x, y, 31) < 0.75 - e * 0.1 && z.tileAt(x, y).tile === '.') pen.mix(x, y, [176, 168, 160], 0.2 * (1 - e / 8)); }
      for (const [x, y, w] of L.dusty) if (seen(x, y)) for (let i = 0; i < w; i++) pen.mix(x + i, y, [190, 184, 176], 0.5, true);
      for (const [x, y, w, c] of L.coats) if (seen(x, y)) { for (let i = 0; i < w; i++) pen.put(x + i, y, i ? (i === w - 1 ? '\\' : '▒') : '/', c.map((v) => v * 1.5), c); if (z.tileAt(x, y + 1).tile === '.') pen.put(x, y + 1, '▀', c.map((v) => v * 0.8)); }
      for (const [x, y, f] of L.food) if (seen(x, y)) Array.from(f[0]).forEach((ch, i) => pen.put(x + i, y, ch, f[1]));
      for (const [X, Y] of L.candles) if (seen(X, Y)) { const f = 0.86 + 0.14 * Math.sin(t * 9 + X * 1.7 + Y); for (let j = -4; j <= 4; j++) for (let i = -9; i <= 9; i++) { const d = Math.hypot(i, j * 1.86) / 9; if (d < 1) pen.glow(X + i, Y + j, [255, 176, 80], 0.26 * (1 - d) * f); } }
    } });
  };
})();
