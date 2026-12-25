// The lich's tower (61): what its events look like. Pictures only (js/world/fx.js): nothing here decides a hit.
// THE RULE OF THE PLACE, drawn: a body that has the flame is SOLID, blocks of colour lit from the flame, with an outline you
// could cut out; a body without it is DOTS with the floor showing through. It has to read in grey, in a second (61, "Try first").
//   L.dress(e, rows, has, paint): puts an entity in one of the two bodies of one drawing
//   L.fx.flameAt(pen, x, y, t, size, o): the flame itself, violet, or gold at the end
(function () {
  const W = G.world, fx = W.fx, AS = W.CELL_ASPECT, L = G.lich, FX = L.fx, { soft, mix, fade } = fx, rgb = W.rgb, H = '\u00a0';
  const VIO = [[24, 10, 46], [74, 30, 140], [142, 74, 232], [200, 156, 255], [252, 244, 255]], GOLD = [[46, 20, 8], [140, 66, 16], [240, 150, 50], [255, 210, 120], [255, 248, 220]];
  const heat = (P, h) => { const q = Math.max(0, Math.min(0.999, h)) * (P.length - 1), i = Math.floor(q); return mix(P[i], P[i + 1], q - i); };
  // size 1: a small one on the floor or in somebody's ribs (5 x 2); 2: his crown's (7 x 4). It stands on (x, y).
  // o.gold: turned gold at the end. o.out: 0..1 how far it is from going out. o.lean: the way it streams, in columns a row
  FX.flameAt = (pen, x, y, t, size = 1, o = {}) => {
    const P = o.gold ? GOLD : VIO, w = size === 1 ? 2 : 3.6, h = size === 1 ? 2 : 4, T = fx.calm() ? t * 0.35 : t, k = 1 - (o.out || 0);
    const R = size === 1 ? 5 : 9; for (let j = -R; j <= R; j++) for (let i = -R * 2; i <= R * 2; i++) { const d = Math.hypot(i, j * AS) / (R * 1.86); if (d < 1) pen.glow(x + i, y - 1 + j, P[2], 0.3 * (1 - d) * (1 - d) * k * (0.9 + 0.1 * soft(T * 9, 3))); }
    for (let j = 0; j < h; j++) for (let i = -Math.ceil(w) - 1; i <= Math.ceil(w) + 1; i++) {
      const u = j / h, wide = w * Math.pow(1 - u, 0.75) * (u < 0.15 ? 0.8 : 1), sway = (soft(T * 3.1, j * 0.5) - 0.5) * 1.4 * u * size + (o.lean || 0) * j, d = Math.abs(i - sway) / Math.max(0.5, wide), n = soft(i * 0.8 + 40, j * 0.7 + T * 7), q = (1.15 - d * 0.75 - u * 0.45) * (0.62 + 0.6 * n) * k; if (d > 1.15 || q < 0.24 || Math.abs(i) > w + 0.4) continue;
      const g = q > 0.78 ? '█' : q > 0.6 ? '▓' : u > 0.6 ? (i - sway > 0.3 ? '\'' : '˄') : i - sway < -0.4 ? '(' : i - sway > 0.4 ? ')' : '▒'; pen.put(x + i, y - j, g, heat(P, q * 1.05), fade(heat(P, q * 0.7), 0.85));
    }
  };
  // One drawing, two bodies. In the rows '#' is cloth; the first five rows' eyes stay eyes when it's hollow
  const cache = new Map(), both = (rows) => {
    let q = cache.get(rows); if (q) return q; const w = Math.max(...rows.map((r) => r.length)), at = (i, j) => (rows[j] && rows[j][i]) || ' ', edge = (i, j) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(i + a, j + b) === ' ');
    const solid = rows.map((r) => r.padEnd(w).replace(/#/g, '█')), hollow = rows.map((r, j) => Array.from(r.padEnd(w)).map((c, i) => (c === ' ' ? ' ' : 'oO°'.includes(c) && j < 8 ? 'o' : edge(i, j) ? ':' : (i + j) % 3 === 0 ? '·' : H)).join(''));
    q = { solid, hollow, rows: rows.map((r) => r.padEnd(w)) }; cache.set(rows, q); return q;
  };
  // paint for a solid body: `cloth`, lit from (lx, ly) in the sprite, where its flame is. own: { char: colour }
  const lit = (rows, o) => { const near = (i, j) => Math.max(0, 1 - Math.hypot(i - o.lx, (j - o.ly) * AS) / (o.reach || 13)); const paint = {
    bg: (c, i, j) => { if (o.hat && j === 0) return null; const k = near(i, j), r = rows[j] ? rows[j][i] : '#', bone = o.bone && o.bone.includes(r); return W.hex(...mix(mix(rgb(bone ? '#b8a890' : r === ':' ? '#5a3a1c' : o.cloth), [8, 6, 14], Math.min(0.5, j * 0.045)), [178, 126, 255], k * k * (bone ? 0.25 : o.glow || 0.62))); },
    fg: (c, i, j) => (c === '█' && !(o.hat && j === 0) ? paint.bg(c, i, j) : o.own && o.own[c]) || W.hex(...mix(mix(rgb(o.cloth), [255, 255, 255], 0.4), [232, 210, 255], near(i, j) * 0.7)) }; return paint; };
  L.dress = (e, rows, has, o) => { const b = both(rows), s = has ? b.solid : b.hollow; if (e.sprite === s) return; e.sprite = s; e.hasFlame = has; const p = lit(b.rows, o); e.spriteBg = has ? p.bg : null; e.spriteColor = has ? p.fg : (c) => (c === 'o' ? '#f0ecff' : c === ':' ? '#cfc8ea' : '#8f88ac'); };

  // the naga's skin on the hoist: k 0..1 of it hauled up. Its jaw goes first, and there's a ring to every rung
  FX.skin = (pen, x, top, foot, k, t) => {
    const n = foot - top, y0 = foot - Math.round(n * k); for (let y = top; y < y0; y++) pen.put(x, y, '│', [200, 176, 144]);
    for (let j = 0; y0 + j <= foot; j++) { const sway = Math.round((soft(t * 0.8, j * 0.18) - 0.5) * 2.2 * (1 - j / (n + 1)) * 1.4), w = j === 0 ? 2 : j < 3 ? 3 : j > n - 2 ? 2 : 3; for (let i = -w; i <= w; i++) { const e = Math.abs(i) === w, l = 1 - (i + w) / (2 * w) * 0.45; pen.put(x + i + sway, y0 + j, j === 0 ? (e ? (i < 0 ? '╱' : '╲') : 'v') : e ? (i < 0 ? '(' : ')') : j & 1 ? '═' : '≈', fade([214, 250, 236], l + 0.1), fade(j & 1 ? [72, 116, 104] : [92, 142, 126], l)); } }
  };
  // what is always going on in the graveyard: mist lying over the graves, light in the high windows, and somebody walking past them
  FX.yard = (z) => {
    const TX = 120, WIN = [-18, -7, 5, 16].map((i) => TX + i);
    fx.add(z, { life: 1e9, still: true, draw(pen) {
      const t = z.t * (fx.calm() ? 0.4 : 1), p = z.player;
      for (let y = Math.max(44, p.y - 46); y <= Math.min(z.h - 2, p.y + 26); y++) for (let x = Math.max(5, p.x - 66) & ~1; x <= Math.min(z.w - 6, p.x + 66); x += 2) { const n = soft(x * 0.045 - t * 0.22, y * 0.21 + 3) * 0.65 + soft(x * 0.11 + t * 0.12, y * 0.42) * 0.35, a = (n - 0.5) * 0.75 * (Math.abs(x - TX) < 8 ? 0.45 : 1); if (a > 0.02) { pen.glow(x, y, [150, 136, 200], a); pen.glow(x + 1, y, [150, 136, 200], a); } }
      if (G.realm.dead('lich') && !G.realm.again('lich')) { for (const [x, y, w, h] of WIN.map((x) => [x, 9, 3, 4]).concat([[TX + 28, 13, 5, 4]])) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (j || (i && i < w - 1)) pen.put(x + i, y + j, i === w >> 1 ? '│' : j === h >> 1 ? '─' : ' ', [58, 36, 24], fx.mix([255, 206, 120], [232, 150, 70], j / h + 0.2 * soft(t * 4, x))); return; }   // he's gone: gold candles, and nobody walking past them
      const walk = (t * 7) % 90 - 30; for (const x of WIN) for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { if (Math.abs(x + i - TX - walk) < 1.6 && j > 0) pen.put(x + i, 9 + j, ' ', [20, 12, 34], [26, 16, 46]); else pen.glow(x + i, 9 + j, [150, 90, 255], 0.14 * soft(t * 4, x)); }
    } });
  };
})();
