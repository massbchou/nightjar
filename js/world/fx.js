// EFFECTS: moving pictures drawn over the map (flames, bolts, dust, a shaken view). Decoration only: nothing here may
// decide whether anybody is hurt. A blow keeps its own marked cells and time (Z.telegraph); an effect is what it looks like.
//
//   W.fx.add(z, { life, layer, until, draw(pen, t, k, z) })   t: seconds since it was added, k: t / life (0..1)
//        layer 'ground' (default): under creatures; 'air': over everything but you. until(): true ends it early.
//        clearOf: true, or a function that says so now: it keeps off every cell a blow is marked on, for what is left over
//        of one blow (flames, smoke) while the next one is already coming. If the function gives a telegraph, that one's
//        own cells don't count.
//        still: true, or a function: it doesn't need the faster redraw (W.FX_MS) now. For one that is there all the time.
//        anywhere: true, or a function: it is drawn on cells you can't see as well (rings that come through a wall, a sound).
//        It draws on the wall and on the dark; what you haven't seen stays unseen under it.
//   pen.sees(x, y)                             can you see that cell: for an `anywhere` effect that is fainter where you can't
//   pen.put(x, y, glyph, colour, background)   colours are [r, g, b]; null leaves what is there. glyph null: colours only
//   pen.glow(x, y, colour, a)                  adds light to the background, a 0..1
//   pen.mix(x, y, colour, a, bgOnly)           draws a cell toward a colour, a 0..1: a shadow, or a veil with the floor showing
//   W.fx.bits(z, x, y, { n, glyphs, colors, speed, life, up, dir, spread, w, h })   things flying off: dust, leaves, chips
//   W.fx.wave(z, x, y, { r, t, glyphs, color, square, anywhere })  a ring running outward along the ground; square: true, a square
//                                                                  one (to the eye), r is half its side in columns
//   W.fx.jag(z, points, { t, color, wide, fork })                  lightning along points [[x, y], ...]
//   W.fx.fire(pen, x, y, t, heat)                                  one cell of flame; heat 0..1
//   W.fx.shake(z, pixels, seconds)
// Times are game time (z.t), so effects stop with the game. "Reduce flicker" (options, flag reduceFlicker) turns off the
// shake and slows the flicker. js/world/engine.js compose() calls W.fx.draw twice, W.render reads W.fx.offset.
(function () {
  const W = G.world, AS = W.CELL_ASPECT, fx = W.fx = {};
  const calm = () => !!G.flag('reduceFlicker');
  const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const beat = (t, fps) => Math.floor(t * (calm() ? 3 : fps));
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const fade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const BURNING = { burning: true };
  const list = (c) => (Array.isArray(c) ? c : [c]).map((q) => (typeof q === 'string' ? W.rgb(q) : q));
  Object.assign(fx, { hash, beat, mix, fade, calm });

  fx.add = (z, o) => { const f = Object.assign({ life: 1, layer: 'ground' }, o, { t0: z.t }); (z.fxs = z.fxs || []).push(f); return f; };
  const now = (v) => (typeof v === 'function' ? v() : v);
  fx.busy = (z) => !!z.fxs && z.fxs.some((f) => !now(f.still));
  fx.clear = (z) => { z.fxs = []; z.shakes = []; };
  fx.draw = (z, layer, v) => {
    if (!z.fxs || !z.fxs.length) return;
    z.fxs = z.fxs.filter((f) => z.t - f.t0 < f.life && !(f.until && f.until()));
    const under = layer === 'ground' ? v.drawn : null;
    const cell = (x, y) => { const a = x - v.ox, b = y - v.oy; if (a < 0 || b < 0 || a >= v.VW || b >= v.VH || !z.inside(x, y) || (!any && z.los[y * z.w + x] !== 1)) return -1; const k = b * v.VW + a; return (under && under[k]) || (keepOff && keepOff.has(y * z.w + x)) ? -1 : k; };
    let any = false, keepOff = null; const marked = new Map(), marks = (own) => { const k = own === true ? null : own; if (!marked.has(k)) marked.set(k, k === BURNING || (k && k.burning) ? marked.get(BURNING) || (marked.set(BURNING, cellsMarked(BURNING)), marked.get(BURNING)) : cellsMarked(k)); return marked.get(k); },   /* worked out once a frame: every patch of burning ground asks the same question */ cellsMarked = (own) => { const s = new Set(); for (const g of z.telegraphs) if (g.style !== 'light' && g !== own && !(g.burning && own && own.burning)) for (const c of g.cells) s.add(c.y * z.w + c.x); return s; };
    const num = (s) => (s ? parseInt(s.slice(1), 16) : 0);
    const pen = {
      z,
      sees: (x, y) => { x = Math.round(x); y = Math.round(y); return z.inside(x, y) && z.los[y * z.w + x] === 1; },
      free: (x, y) => cell(Math.round(x), Math.round(y)) >= 0,   // would it draw here
      put(x, y, ch, c, bg) { x = Math.round(x); y = Math.round(y); const k = cell(x, y); if (k < 0) return; if (bg) v.bgc[k] = W.hex(bg[0], bg[1], bg[2]); if (ch != null && c) { v.ch[k] = ch; v.col[k] = W.hex(c[0], c[1], c[2]); } else if (c && v.col[k]) v.col[k] = W.hex(c[0], c[1], c[2]); },
      glow(x, y, c, a) { x = Math.round(x); y = Math.round(y); const k = cell(x, y); if (k < 0 || a <= 0.01) return; const n = num(v.bgc[k]); v.bgc[k] = W.hex(Math.min(255, (n >> 16) + c[0] * a), Math.min(255, ((n >> 8) & 255) + c[1] * a), Math.min(255, (n & 255) + c[2] * a)); },
      // draws the cell toward a colour, letter and ground alike: a shadow (toward black), a veil you can see the floor through
      mix(x, y, c, a, bgOnly) { x = Math.round(x); y = Math.round(y); const k = cell(x, y); if (k < 0 || a <= 0.01) return; const on = (s) => { const n = num(s); return W.hex((n >> 16) + (c[0] - (n >> 16)) * a, ((n >> 8) & 255) + (c[1] - ((n >> 8) & 255)) * a, (n & 255) + (c[2] - (n & 255)) * a); }; v.bgc[k] = on(v.bgc[k]); if (!bgOnly && v.col[k]) v.col[k] = on(v.col[k]); },
    };
    for (const f of z.fxs) if (f.layer === layer) { const t = z.t - f.t0; const off = now(f.clearOf); keepOff = off ? marks(off) : null; any = !!now(f.anywhere); f.draw(pen, t, Math.min(1, t / f.life), z); }
  };

  fx.shake = (z, px, secs) => { (z.shakes = z.shakes || []).push({ px, secs, t0: z.t }); };
  fx.offset = (z) => {
    if (!z.shakes || !z.shakes.length) return [0, 0];
    z.shakes = z.shakes.filter((s) => z.t - s.t0 < s.secs); if (calm()) return [0, 0];
    let a = 0; for (const s of z.shakes) a = Math.max(a, s.px * (1 - (z.t - s.t0) / s.secs)); if (!a) return [0, 0];
    const n = Math.floor(z.t * 40); return [(hash(n, 1, 3) - 0.5) * 2 * a, (hash(n, 2, 5) - 0.5) * 2 * a];
  };

  // things flying off. dir (radians, screen space) and spread aim them; up: rows a second they start rising at (they fall back)
  fx.bits = (z, x, y, o) => {
    const q = Object.assign({ n: 12, glyphs: '.,\'*', colors: ['#b0a8c0'], speed: 20, life: 0.6, up: 0, dir: 0, spread: Math.PI, w: 0, h: 0, layer: 'air' }, o), cs = list(q.colors), gs = Array.from(q.glyphs), P = [];
    for (let i = 0; i < q.n; i++) { const a = q.dir + (Math.random() * 2 - 1) * q.spread, v = q.speed * (0.3 + Math.random() * 0.7); P.push({ x: x + (Math.random() - 0.5) * q.w, y: y + (Math.random() - 0.5) * q.h, vx: Math.cos(a) * v, vy: Math.sin(a) * v / AS, up: q.up * (0.5 + Math.random() * 0.8), l: q.life * (0.5 + Math.random() * 0.5), g: gs[i % gs.length], c: cs[i % cs.length] }); }
    return fx.add(z, { life: q.life, layer: q.layer, draw(pen, t) { for (const p of P) { if (t > p.l) continue; const k = t / p.l, e = (1 - Math.exp(-3 * t)) / 3 * 1.6; pen.put(p.x + p.vx * e, p.y + p.vy * e - (q.up ? Math.max(0, p.up * t * (1 - k)) : 0), p.g, fade(p.c, 1 - k * k * 0.75)); } } });
  };
  fx.wave = (z, x, y, o) => {
    const q = Object.assign({ r: 14, t: 0.4, glyphs: '░▒', color: '#c8b890', thick: 2.2, from: 2 }, o), c = list(q.color)[0], gs = Array.from(q.glyphs);
    const dot = (pen, X, Y, d, k) => { if (hash(X, Y, d) >= 0.25 + k * 0.4) pen.put(X, Y, gs[d % gs.length], fade(c, 1 - k * 0.7)); };
    return fx.add(z, { life: q.t, anywhere: q.anywhere, draw(pen, t, k) { const R = q.from + (q.r - q.from) * (1 - (1 - k) * (1 - k));
      if (q.square) {   // a side is as long to the eye across as down; `thick` is in columns, and rows are as thick to the eye
        const A = Math.round(R), B = Math.round(R / AS), T = Math.max(1, Math.round(q.thick)), TY = Math.max(1, Math.round(q.thick / AS));
        for (let j = -B; j <= B; j++) for (let i = -A; i <= A; i++) { const d = Math.min(A - Math.abs(i), (B - Math.abs(j)) * T / TY); if (d < T) dot(pen, x + i, y + j, Math.floor(d), k); else if (i < 0) i = -i - 1; }
        return;
      }
      const n = Math.ceil(R * 7); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; for (let d = 0; d < q.thick; d++) { const X = Math.round(x + Math.cos(a) * (R - d)), Y = Math.round(y + Math.sin(a) * (R - d) / AS); dot(pen, X, Y, d, k); } } } });
  };

  // lightning. The line is drawn afresh a few times a second, so it jumps about; at the end it is a fading trace
  const STROKE = (dx, dy) => { const a = Math.abs(dx), b = Math.abs(dy) * AS; return a > b * 2.2 ? '─' : b > a * 2.2 ? '│' : dx * dy > 0 ? '╲' : '╱'; };
  fx.strokeOf = STROKE;
  function stroke(pen, pts, n, jit, c, glow, spread) {
    let px = null, py = null; const m = pts.length;
    for (let i = 0; i < m; i++) {
      const [x, y] = pts[i], end = Math.min(i, m - 1 - i), j = Math.min(1, end / 3) * jit, X = Math.round(x + (hash(i >> 1, n, 7) - 0.5) * 2 * j), Y = Math.round(y + (hash(i >> 1, n, 11) - 0.5) * 2 * j / AS);
      if (px == null) { px = X; py = Y; continue; }
      const steps = Math.max(Math.abs(X - px), Math.abs(Y - py)); for (let s = 1; s <= steps; s++) { const qx = px + (X - px) * s / steps, qy = py + (Y - py) * s / steps; pen.put(qx, qy, STROKE(X - px, Y - py), c); for (let g = -spread; g <= spread; g++) for (let h = -1; h <= 1; h++) pen.glow(qx + g, qy + h, glow, 0.22 / (1 + Math.abs(g) + Math.abs(h))); }
      px = X; py = Y;
    }
  }
  fx.stroke = stroke;
  fx.jag = (z, pts, o) => {
    const q = Object.assign({ t: 0.45, color: '#f0f8ff', glow: '#5a90ff', jit: 2.2, fork: 0.12, wide: 2, layer: 'air' }, o), c = list(q.color)[0], g = list(q.glow)[0], forks = [];
    for (let i = 4; i < pts.length - 4; i += 3) if (Math.random() < q.fork) { const a = Math.random() * Math.PI * 2, l = 4 + Math.random() * 7, b = []; for (let s = 0; s < l; s++) b.push([pts[i][0] + Math.cos(a) * s, pts[i][1] + Math.sin(a) * s / AS]); forks.push(b); }
    return fx.add(z, { life: q.t, layer: q.layer, draw(pen, t, k) { const n = beat(t, 18), f = k < 0.5 ? 1 : 1 - (k - 0.5) * 1.8; stroke(pen, pts, n, q.jit, fade(c, f), fade(g, f), q.wide); if (k < 0.55) forks.forEach((b, i) => stroke(pen, b, n + i * 13, 1.4, fade(g, f), fade(g, f * 0.5), 1)); } });
  };

  // one cell of flame. The heat comes out of a smooth field that slides upward, so neighbouring cells make tongues that lick
  // and part, instead of every cell flickering by itself
  const HOT = [[46, 12, 10], [128, 28, 12], [206, 66, 18], [250, 132, 34], [255, 196, 84], [255, 242, 190]];
  const soft = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (i, j) => hash(X + i, Y + j, 21); return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; };
  fx.soft = soft;
  fx.heat = (h) => { const q = Math.max(0, Math.min(0.999, h)) * (HOT.length - 1), i = Math.floor(q); return mix(HOT[i], HOT[i + 1], q - i); };
  fx.fire = (pen, x, y, t, heat) => {
    const X = Math.round(x), Y = Math.round(y), T = calm() ? t * 0.35 : t, f = (u) => soft(u * 0.42, Y * 0.62 + T * 6) * 0.7 + soft(u * 0.95, Y * 1.1 + T * 10) * 0.45, n = f(X), h = heat * (0.25 + 0.95 * n); if (h < 0.13) return;
    const lean = f(X + 1) - f(X - 1), g = h < 0.22 ? '\'' : h < 0.33 ? ',' : h < 0.45 ? '^' : Math.abs(lean) < 0.1 ? (h > 0.72 ? '%' : 'Λ') : lean > 0 ? '(' : ')', c = fx.heat(h * 1.08); pen.put(X, Y, g, c, fade(fx.heat(h * 0.8), 0.5));
  };
})();
