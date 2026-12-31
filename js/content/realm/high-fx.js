// The highlands (68): moving pictures. Nothing in here decides who is hurt: every blow is an RL.blow or an RL.hurt of its own.
(function () {
  const W = G.world, H = G.high, fx = W.fx, AS = W.CELL_ASPECT, rgb = W.rgb, P = H.fx = {}, hash = fx.hash;
  // his weapon coming down a strip: a bright edge runs out from his feet, and what's left is broken boards
  // r: {x, y, w, h}; d: [dx, dy], the way it goes; mark: glyphs left on the floor
  P.slash = (z, r, d, size, color, mark = '/\\-_=/') => {
    const long = d[0] ? r.w : r.h, C = rgb(color || '#e8f0f0'), W1 = [255, 255, 255], T = 0.16 + 0.03 * (4 - size);
    fx.add(z, { life: T + 0.14, layer: 'air', draw(pen, t) {
      const front = Math.min(1, t / T) * long, tail = Math.max(0, (t - 0.09) / T) * long, thick = Math.max(2, long * 0.16);
      for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
        const a = d[0] > 0 ? i : d[0] < 0 ? r.w - 1 - i : d[1] > 0 ? j : r.h - 1 - j; if (a > front || a < tail) continue;
        const across = d[0] ? Math.abs(j - (r.h - 1) / 2) / (r.h / 2) : Math.abs(i - (r.w - 1) / 2) / (r.w / 2), edge = front - a < thick;
        if (across > 0.5 && !edge) { if (hash(i, j, 3) > 0.8) pen.put(r.x + i, r.y + j, d[0] ? '-' : '|', fx.fade(C, 0.6)); continue; }
        pen.put(r.x + i, r.y + j, across < 0.18 ? (d[0] ? '═' : '║') : edge ? '#' : d[0] ? '=' : '|', edge ? W1 : C, fx.fade(C, edge ? 0.55 : 0.22 * (1 - across)));
      }
    } });
    fx.add(z, { life: 7, layer: 'ground', clearOf: true, still: true, draw(pen, t, k) { if (t < T * 0.6) return; const f = 1 - k; for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) { const h = hash(r.x + i, r.y + j, 7), mid = d[0] ? Math.abs(j - r.h / 2) / r.h : Math.abs(i - r.w / 2) / r.w; if (h > 0.34 - mid * 0.4) continue; pen.put(r.x + i, r.y + j, mark[Math.floor(h * 97) % mark.length], [150 * f + 30, 104 * f + 26, 66 * f + 20], h < 0.07 ? [12, 8, 6] : null); } } });
    const n = size === 1 ? 46 : size === 2 ? 22 : 8; fx.bits(z, r.x + (r.w >> 1), r.y + (r.h >> 1), { n, w: r.w, h: r.h, glyphs: '\'.,/\\', colors: ['#b08a60', '#7a5a3c', '#e0c090'], speed: 9, life: 0.7, up: 5 });
    if (size < 4) fx.shake(z, [0, 7, 4, 2][size], 0.28);
  };
  P.dust = (z, x, y, size) => { const w = [0, 24, 12, 7, 3][size]; fx.wave(z, x, y, { r: w * 1.3, t: 0.4, glyphs: '~-', color: '#c8a880' }); fx.bits(z, x, y, { n: [0, 40, 20, 8, 3][size], w, h: 3, glyphs: '.\',~', colors: ['#c8a880', '#8a7058'], speed: 12, life: 0.6, up: 4 }); if (size < 3) fx.shake(z, 8 - size * 2, 0.3); };
  // the dent he leaves where he comes down
  P.dent = (z, x, y, w) => fx.add(z, { life: 9, layer: 'ground', clearOf: true, still: true, draw(pen, t, k) { const R = w / 2; for (let j = -Math.ceil(R / AS); j <= R / AS; j++) for (let i = -Math.ceil(R); i <= R; i++) { const d = Math.hypot(i, j * AS) / R; if (d > 1) continue; pen.mix(x + i, y + j, [4, 3, 3], (d > 0.78 ? 0.35 : 0.6) * (1 - k)); if (d > 0.8 && hash(x + i, y + j, 5) > 0.4) pen.put(x + i, y + j, i < 0 ? '\\' : '/', [120 * (1 - k) + 40, 90 * (1 - k) + 30, 60 * (1 - k) + 20]); } } });
  // his shadow while he's up: e.lift rows above the floor
  P.shadow = (z, e) => fx.add(z, { life: 3, layer: 'ground', until: () => e.dead || !(e.lift > 0), draw(pen) { const R = e.S.draw / 2 * (1 - Math.min(0.4, e.lift / 60)); for (let j = -Math.ceil(R / AS / 2); j <= R / AS / 2; j++) for (let i = -Math.ceil(R); i <= R; i++) if (Math.hypot(i, j * AS * 2) <= R) pen.mix(e.x + i, e.y + j, [0, 0, 0], 0.6); } });
  // the ward: a ring of light all the way round him, standing up from the floor
  P.ward = (z, e, secs) => fx.add(z, { life: secs, layer: 'air', until: () => e.dead || e.st !== 'ward', draw(pen, t, k) {
    const R = e.S.draw * 0.72 + 2, Ry = Math.max(1.4, (e.S.tall + 3) * 0.62), cy = e.y - e.S.tall / 2 + 0.5, C = [150, 214, 255], n = Math.ceil(R * 7); for (let q = 0; q < n; q++) { const a = q / n * Math.PI * 2, lit = (Math.sin(a * 3 - t * 9) + 1) / 2, x = Math.round(e.x + Math.cos(a) * R), y = Math.round(cy + Math.sin(a) * Ry); pen.put(x, y, Math.abs(Math.cos(a)) > 0.8 ? ')'.charCodeAt && (Math.cos(a) > 0 ? ')' : '(') : '=', fx.mix(C, [255, 255, 255], lit), [18 + 50 * lit, 44 + 60 * lit, 70 + 70 * lit]); if (e.S.draw < 3 && q > 12) break; } } });
  P.warded = (z, e) => { fx.wave(z, e.x, e.y - 1, { r: e.S.draw + 8, t: 0.35, glyphs: ')(', color: '#bfe8ff' }); fx.bits(z, z.player.x, z.player.y, { n: 8, glyphs: '*+', colors: ['#bfe8ff', '#ffffff'], speed: 12, life: 0.4, up: 2 }); };
  // mending: green motes going up into him, and a light under him that grows
  P.mend = (z, e, secs) => fx.add(z, { life: secs, layer: 'air', until: () => e.dead || e.st !== 'mend', draw(pen, t, k) { const R = e.S.draw * 0.7 + 3; for (let n = 0; n < 10 + e.S.draw * 2; n++) { const h = hash(n, 3, 9), a = h * 6.28, q = (t * (0.7 + h * 0.6) + hash(n, 5, 9)) % 1, r = R * (1 - q); pen.put(e.x + Math.cos(a) * r, e.y - q * e.S.tall * 0.8 + Math.sin(a) * r / AS / 2, q > 0.7 ? '+' : '·', [120 + 90 * q, 235, 140]); } for (let i = -Math.ceil(R); i <= R; i++) for (let j = -1; j <= 1; j++) pen.glow(e.x + i, e.y + j, [60, 170, 90], (0.3 + 0.7 * k) * (1 - Math.abs(i) / R)); } });
  // a spark as big as he is: q {x, y, r}
  P.spark = (z, q) => fx.add(z, { life: 5, layer: 'air', until: () => q.gone, draw(pen, t) { const R = q.r; for (let j = -Math.ceil(R / AS); j <= R / AS; j++) for (let i = -Math.ceil(R); i <= R; i++) { const d = Math.hypot(i, j * AS) / R; if (d > 1.05) continue; const f = hash(i, j, fx.beat(t, 14)); pen.put(q.x + i, q.y + j, d < 0.45 ? '@O#'[Math.floor(f * 3)] : '*+x\''[Math.floor(f * 4)], d < 0.45 ? [255, 246, 200] : [255, 170 + 60 * f, 70], [120 * (1.1 - d), 60 * (1.1 - d), 14]); } for (let n = 1; n < 5; n++) pen.put(q.x - q.dx * n * 2.2, q.y - q.dy * n * 2.2 + (n % 2 ? 0.4 : -0.4), '·', [255, 150, 60]); } });
  P.sparkOut = (z, q) => { fx.bits(z, q.x, q.y, { n: 14, glyphs: '*\'.', colors: ['#ffd070', '#ff8a40'], speed: 14, life: 0.5, up: 3 }); fx.add(z, { life: 8, layer: 'ground', clearOf: true, still: true, draw(pen, t, k) { for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) if (Math.hypot(i, j * AS) < q.r + 0.5 && hash(i, j, 11) > 0.3) pen.mix(q.x + i, q.y + j, [8, 5, 4], 0.7 * (1 - k)); } }); };
  // his arm, in under the furniture: sleeve and hand, out and back. r: the strip; side: -1 from the left, 1 from the right, 2 from the front (below)
  P.arm = (z, r, side, look) => { const S = rgb(look.coat), K = rgb('#e6c3a0'), T = 0.75; fx.add(z, { life: T, layer: 'air', draw(pen, t, k) {
    const q = k < 0.25 ? k / 0.25 : k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1, L = side === 2 ? r.h : r.w, n = Math.round(L * q);
    for (let a = 0; a < n; a++) { const hand = n - a < (side === 2 ? 4 : 7), W2 = side === 2 ? r.w : r.h; for (let b = 0; b < W2; b++) { const m = Math.abs(b - (W2 - 1) / 2) / (W2 / 2); if (!hand && m > 0.66) continue; const x = side === 2 ? r.x + b : side < 0 ? r.x + a : r.x + r.w - 1 - a, y = side === 2 ? r.y + r.h - 1 - a : r.y + b, c = hand ? K : S; pen.put(x, y, hand ? (side === 2 ? (b % 4 === 0 ? '|' : ' ') : (b % 2 ? '_' : ' ')) || ' ' : m > 0.5 ? (side === 2 ? '|' : '-') : ' ', c, fx.fade(c, hand ? 0.5 : 0.34)); } }
  } }); };
  // smaller, all at once: what he was falls down empty round what he is
  P.shrink = (z, e, old, x, y) => { const rows = old.sprite, ax = old.spriteAnchor.x, ay = old.spriteAnchor.y; fx.add(z, { life: 1.1, layer: 'air', draw(pen, t, k) { const f = 1 - k; rows.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c === ' ' || c === '\u2007') return; const h = hash(i, j, 21); if (h < k * 1.1) return; pen.put(x + (i - ax) * (1 - k * 0.55), y - (ay - j) * (1 - k * 0.8), c, fx.mix([255, 255, 255], [140, 120, 160], k), k < 0.3 ? [60 * f, 54 * f, 80 * f] : null); })); } });
    fx.wave(z, x, y - 2, { r: rows[0].length * 1.4, t: 0.5, glyphs: '~-', color: '#e8e0ff' }); fx.shake(z, 5, 0.3); };
  // very small footprints, going away along the skirting to a crack
  P.fullStop = (z, x, y, x1) => { const s = Math.sign(x1 - x) || 1, n = Math.abs(x1 - x); fx.add(z, { life: n / 16 + 5, layer: 'ground', still: true, draw(pen, t) { const at = Math.min(n, t * 16); for (let i = 1; i < at; i += 2) pen.put(x + s * i, y, i % 4 === 1 ? '.' : ',', [140, 126, 110]); if (at < n) pen.put(x + s * at, y, '.', [255, 255, 255]); } }); };
  // a slab from a troll's hands: W.lob draws the flight; this is what it does when it comes down
  P.slabDown = (z, x, y, w = 9) => { fx.wave(z, x, y, { r: w * 1.7, t: 0.4, glyphs: '-~', color: '#a8a0b4' }); fx.bits(z, x, y, { n: 24, w, h: 4, glyphs: '.\'▪,', colors: ['#a8a0b4', '#6a6478'], speed: 13, life: 0.7, up: 5 }); fx.shake(z, 4, 0.25); };
  // torn out of the wall, held up, thrown: the slab in the air, turning, with its shadow growing where it will be
  const SL = [[' _______ ', '/:. \' . /|', '|  . : | |', '| \' .  | /', '\'------\'\' '], ['   ____  ', '  /.: /| ', ' / . / / ', '/___/ /  ', '|___|/   '], ['  .---.  ', '  |: .|  ', '  | . |  ', '  |:  |  ', '  \'---\'  ']];
  const slabAt = (pen, x, y, f) => SL[f % 3].forEach((r, j) => Array.from(r).forEach((c, i) => { const a = r.search(/\S/), b = r.trimEnd().length; if (i >= a && i < b) pen.put(Math.round(x) - 4 + i, Math.round(y) - 2 + j, c, [184, 176, 200], [48, 44, 58]); }));
  P.slabTorn = (z, x, y) => { fx.bits(z, x, y, { n: 16, w: 4, h: 5, glyphs: '.▪\'', colors: ['#a8a0b4', '#5c5668'], speed: 9, life: 0.8, up: 3 }); fx.shake(z, 2, 0.5); };
  P.slabFly = (z, a, b, secs) => fx.add(z, { life: secs, layer: 'air', draw(pen, t, k) { const x = a.x + (b.x - a.x) * k, g = a.y + (b.y - a.y) * k, up = Math.sin(k * Math.PI) * 13; for (let j = -1; j <= 1; j++) for (let i = -4; i <= 4; i++) pen.mix(Math.round(x) + i, Math.round(g) + j, [0, 0, 0], 0.5); slabAt(pen, x, g - up, Math.floor(k * 9)); } });
  // it lands short, and slides the rest of the way
  P.skid = (z, x0, y0, x1, y1) => { const n = Math.abs(x1 - x0) / 60 + 0.1; fx.add(z, { life: n, layer: 'air', draw(pen, t, k) { slabAt(pen, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 0); } }); fx.bits(z, (x0 + x1) / 2, y0 + 2, { n: 24, w: Math.abs(x1 - x0), glyphs: '.,\'', colors: ['#a8a0b4', '#6a6478'], speed: 10, life: 0.6, up: 3 }); };
  P.carried = (z, on) => fx.add(z, { life: 1e6, layer: 'air', until: () => z !== W.zone || !on(), draw(pen) { const p = G.realm.drawnAt(z); slabAt(pen, p.x, p.y - 3, 0); } });
  // the wind across the slabs: long streaks, thicker as it comes, and then one push
  P.gust = (z, x0, x1, y0, h, d, tell) => fx.add(z, { life: tell + 0.45, layer: 'air', draw(pen, t) {
    const k = Math.min(1, t / tell), n = Math.round(10 + 40 * k), v = 14 + 26 * k, H0 = h + 16;
    for (let i = 0; i < n; i++) { const x = x0 - 2 + Math.floor(fx.hash(i, 3, 7) * (x1 - x0 + 6)), at = (fx.hash(i, 5, 7) * H0 + t * v) % H0, y = d > 0 ? y0 - 8 + at : y0 + h + 7 - at; for (let q = 0; q < (t > tell ? 3 : 2); q++) pen.put(x, Math.round(y - q * d), q ? ':' : '|', t > tell ? [235, 240, 255] : [130 + 70 * k, 150 + 60 * k, 200]); } } });
  P.gapMark = (z, b, secs) => fx.add(z, { life: secs, layer: 'ground', draw(pen, t, k) { for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const e = !i || !j || i === b.w - 1 || j === b.h - 1; pen.put(b.x + i, b.y + j, e ? (j === 0 || j === b.h - 1 ? '-' : '|') : '·', [220, 120 + 60 * k, 90], [60 + 60 * k, 26, 22]); } } });
  P.armUp = (z, e, d) => fx.add(z, { life: 0.95, layer: 'air', until: () => e.dead, draw(pen, t, k) { const s = d[0] || 1, x = e.x + s * (9 - Math.round(k * 5)), y = e.y - 5 - Math.round(k * 2); ['.---.', '(___)'].forEach((r, j) => Array.from(r).forEach((c, i) => pen.put(x - 2 + i, y + j, c, [200, 192, 214], [70, 64, 84]))); for (let q = 1; q < 4; q++) pen.put(x - s * q, y + 2 + q, s > 0 ? '/' : '\\', [176, 168, 188], [46, 42, 56]); } });
  P.sweep = (z, r, d, color) => { const C = rgb(color); fx.add(z, { life: 0.3, layer: 'air', draw(pen, t, k) { for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) { const a = d[0] ? j / r.h : i / r.w; if (Math.abs(a - k * 1.2) < 0.22) pen.put(r.x + i, r.y + j, d[0] ? '=' : '"', [255, 250, 255], fx.fade(C, 0.5)); } } }); fx.bits(z, r.x + r.w / 2, r.y + r.h / 2, { n: 14, w: r.w, h: r.h, glyphs: '.,\'', colors: ['#8a8298'], speed: 9, life: 0.5, up: 3 }); fx.shake(z, 3, 0.2); };
  // a mitten as big as a door, coming down on a bush
  P.mitten = (z, man, x, y, land) => fx.add(z, { life: land + 0.32, layer: 'air', draw(pen, t) {
    const k = Math.min(1, t / land), up = Math.round((1 - k * k * k) * 9), left = x < man.x, mx = x + (left ? 3 : -3), my = y - 1 - up, sx = man.x + (left ? -9 : 9), sy = man.y - 9, n = Math.max(1, Math.abs(mx - sx));
    for (let q = 0; q <= n; q++) { const ax = Math.round(sx + (mx - sx) * q / n), ay = Math.round(sy + (my - sy) * q / n); for (let v = 0; v < 2; v++) pen.put(ax, ay + v, v ? '_' : '-', [110, 200, 140], [30, 66, 44]); }
    [' .------. ', '/        \\', '|        |', '\\________/'].forEach((r, h) => Array.from(r).forEach((c, i) => { const a = r.search(/\S/), b = r.trimEnd().length; if (i >= a && i < b) pen.put(x - 5 + i, y - 3 - up + h, c, [236, 246, 220], [52, 104, 66]); })); } });
  // a boot the size of a cart, coming down out of nowhere
  P.boot = (z, x, y, secs) => fx.add(z, { life: secs + 0.35, layer: 'air', draw(pen, t) { const k = Math.min(1, t / secs), up = t < secs ? Math.round((1 - k * k) * 9) : 0; ['  |    |  ', '  | == |  ', ' /  == |  ', '(______)_ '].forEach((r, j) => Array.from(r).forEach((c, i) => { const a = r.search(/\S/), b = r.trimEnd().length; if (i >= a && i < b) pen.put(x + i, y - up + j, c, [214, 190, 160], [70, 56, 44]); })); } });
  P.hole = (z, x, y) => fx.add(z, { life: 0.7, layer: 'ground', draw(pen, t, k) { const w = Math.round(3 + k * 14), h = Math.round(1 + k * 7); for (let j = -h; j <= h; j++) for (let i = -w; i <= w; i++) { const e = Math.abs(i) === w || Math.abs(j) === h; pen.put(x + i, y + j, e ? '#' : hash(i, j, fx.beat(t, 12)) > 0.93 ? '|' : ' ', [220, 210, 240], e ? [90, 80, 120] : [6, 5, 10]); } } });
  P.berries = (z, x, y, r) => fx.wave(z, x, y, { r, t: 1, glyphs: 'o·', color: '#fff0c0', anywhere: true });
  // rain that burns: slant streaks over open ground, each cell of it; k 0..1 is how hard it's coming down; dry(x, y): under something
  P.rain = (z, k, dry) => fx.add(z, { life: 1e9, layer: 'air', until: () => !(k() > 0), draw(pen, t) { const p = z.player, q = k(), step = fx.beat(t, 16), X = W.VIEW_W >> 1, Y = W.VIEW_H >> 1; for (let j = -Y - 1; j <= Y + 1; j++) for (let i = -X - 2; i <= X + 2; i++) { const x = p.x + i, y = p.y + j, h = hash(x + y - 0, y - step * 2, 31); if (h > 0.055 * q) continue; if (dry(x, y)) continue; pen.put(x, y, h < 0.012 * q ? '*' : '/', h < 0.012 * q ? [230, 255, 150] : [140, 190, 84]); } } });
  // a flame running along a cane
  P.burn = (z, cells, secs) => fx.add(z, { life: secs, layer: 'air', draw(pen, t) { for (const c of cells) if (t < 0.5) fx.fire(pen, c.x, c.y, t + hash(c.x, c.y, 1), 1 - t); } });
})();
