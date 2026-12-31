// THE SNOWY FOREST (66): what its events look like, over js/world/fx.js. Pictures only: nothing here decides a hit.
// Rule: a throw is told in three pictures. Coming: snow flying off its feet in a line. In the air: you, over a shadow that says
// where you are. Left behind: what you landed in, with a hole the shape of you in it.
(function () {
  const W = G.world, fx = W.fx, AS = W.CELL_ASPECT, S = G.realmSnow, FX = S.fx = {};
  const { hash, mix } = fx, WHITE = [240, 246, 255];

  // the snow going up behind something that runs, both sides of its feet
  FX.spray = (z, x, y, dx, dy, o) => { const q = Object.assign({ n: 14, w: 6 }, o); for (const s of [-1, 1]) fx.bits(z, x - dx * 5, y - dy * 2 + (dx ? s : 0) + 1, { n: q.n >> 1, glyphs: '·•\'°', colors: ['#ffffff', '#dfe8f6', '#b4c2da'], speed: 26, life: 0.7, dir: Math.atan2(-dy, -dx) + s * 0.5, spread: 0.5, up: 5, w: q.w, h: 1 }); };
  // the shadow of anything in the air: smaller and fainter the higher it is
  FX.shadow = (pen, x, y, high, r = 3) => { const k = 1 - Math.min(0.55, high * 0.06), R = r * k; for (let j = -2; j <= 2; j++) for (let i = -8; i <= 8; i++) { const d = Math.hypot(i, j * AS) / R; if (d < 1) { const X = Math.round(x + i), Y = Math.round(y + j), t = pen.z.tileAt(X, Y); if (t._bg) pen.put(X, Y, '\u00a0', [0, 0, 0], mix(t._bg[0], [10, 14, 26], 0.55 + 0.25 * k)); } } };
  // the path a throw will take over the ground: a trace of powder that thins out behind you
  FX.trail = (pen, x0, y0, x1, y1, hi /* rows up at 0..1 of the way */, u) => { for (let n = 0; n < 26; n++) { const q = u - n * 0.016; if (q < 0) break; const x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q - hi(Math.min(1, q)); if (hash(n, 3, 1) > n / 30) pen.put(x, y, n < 5 ? '•' : '·', mix(WHITE, [130, 146, 178], n / 26)); } };
  // landing soft: powder thrown up in a ring, higher at the edges
  FX.powder = (z, x, y) => { fx.bits(z, x, y, { n: 60, glyphs: '·•°\'*', colors: ['#ffffff', '#eef4ff', '#c4d1e6'], speed: 34, life: 1.1, up: 10, w: 6, h: 2 }); fx.wave(z, x, y, { r: 13, t: 0.55, glyphs: '•·', color: '#f0f6ff', thick: 2 }); };
  // landing hard: a flat ring on the ground, and nothing goes up
  FX.thud = (z, x, y) => { fx.wave(z, x, y, { r: 10, t: 0.3, glyphs: '=-', color: '#ffd0a0', thick: 1.5 }); fx.bits(z, x, y, { n: 10, glyphs: ',.-', colors: ['#c8b8a0', '#8a90a4'], speed: 30, life: 0.35 }); fx.shake(z, 5, 0.25); };
  // the hole you leave: arms, legs and a head. It fills in
  const HOLE = ['   ▄▄   ', '▀▄▄██▄▄▀', '   ██   ', ' ▄▀  ▀▄ '];
  FX.hole = (z, x, y, life = 40) => fx.add(z, { life, still: true, draw(pen, t, k) { HOLE.forEach((row, j) => Array.from(row).forEach((c, i) => { if (c === ' ') return; const X = x + i - 4, Y = y + j - 1, t0 = z.tileAt(X, Y); if (!t0._bg || t0.solid === true) return; pen.put(X, Y, c, mix([24, 32, 52], t0._bg[0].map((v) => v * 0.85), k)); })); } });
})();
