// Pictures for the things you do with loot in the realm: a thing going over a counter, sap running up wood, a hedge growing
// back, smoke, warmth. Decoration only (js/world/fx.js). docs/wiki/47-long-log.md 3, "Things that show what they do".
(function () {
  const W = G.world, fx = W.fx, TAU = Math.PI * 2, rgb = W.rgb, { mix, fade, hash } = fx;
  const R = G.twilight.rfx = {};
  // a small thing thrown in an arc from a to b, then `done` (which runs even with nobody looking at it: see R.later)
  R.toss = (z, a, b, glyph, color, T, done) => {
    const c = rgb(color); fx.add(z, { life: T, layer: 'air', draw(pen, t, k) { const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 5; pen.put(x, y, glyph, c); pen.glow(x, y, c, 0.35); for (let i = 1; i < 4; i++) { const q = Math.max(0, k - i * 0.05); pen.put(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q - Math.sin(q * Math.PI) * 5, '·', fade(c, 0.6 - i * 0.12)); } } });
    if (done) R.later(z, T, done);
  };
  // something that has to happen a little later in this visit to the zone (R.run is called from the zone's onFrame)
  R.later = (z, s, fn) => { (z.soon = z.soon || []).push({ at: z.t + s, fn }); };
  R.run = (z) => { if (!z.soon || !z.soon.length) return; const due = z.soon.filter((q) => z.t >= q.at); if (!due.length) return; z.soon = z.soon.filter((q) => z.t < q.at); for (const q of due.sort((a, b) => a.at - b.at)) if (z === W.zone) q.fn(); };
  // light running along cells [[x, y], ...], from the first to the last
  R.sap = (z, cells, T, color, glyphs) => { const c = rgb(color), g = Array.from(glyphs || '~≈'); fx.add(z, { life: T + 0.6, draw(pen, t) { const head = t / T * cells.length; cells.forEach(([x, y], i) => { const d = head - i; if (d < 0) return; const q = Math.max(0.15, 1 - d / (cells.length * 0.6)); pen.put(x, y, g[(i + Math.floor(t * 9)) % g.length], mix(fade(c, 0.5), [255, 255, 230], q * 0.7)); pen.glow(x, y, c, 0.4 * q); }); } }); };
  // leaves bursting out along cells, and staying a moment
  R.sprout = (z, cells, T, colors, glyphs) => { const cs = colors.map(rgb), g = Array.from(glyphs || ',;♣'); fx.add(z, { life: T + 0.5, draw(pen, t) { for (const [x, y, u] of cells) { const q = (t - (u || 0) * T) / 0.35; if (q < 0) continue; const n = Math.min(g.length - 1, Math.floor(q * g.length)); pen.put(x, y, g[n], cs[Math.floor(hash(x, y, 4) * cs.length)]); if (q < 1) pen.glow(x, y, cs[0], 0.5 * (1 - q)); } } }); };
  // a ring of light and a few sparks: something is finished
  R.done = (z, x, y, color) => { fx.wave(z, x, y, { r: 14, t: 0.5, glyphs: '*·', color, thick: 2 }); fx.bits(z, x, y, { n: 26, glyphs: '*·\'°', colors: [color, '#fff2c8'], speed: 26, life: 0.8, up: 7 }); };
  R.light = (z, x, y, color, r, T) => { const c = rgb(color); fx.add(z, { life: T, draw(pen, t, k) { const q = Math.min(1, k * 2) * r; for (let j = -Math.ceil(q / 2); j <= q / 2; j++) for (let i = -Math.ceil(q); i <= q; i++) { const d = Math.hypot(i, j * 2) / Math.max(1, q); if (d < 1) pen.glow(x + i, y + j, c, 0.34 * (1 - d) * (1 - k * 0.7)); } } }); };
  // steps of a small walk out of the way, for anybody standing where something solid is about to be
  R.stepAside = (z) => { const p = z.player; if (!z.blocked(p.x, p.y)) return; for (let r = 1; r < 16; r++) for (let j = -r; j <= r; j++) for (let i = -r * 2; i <= r * 2; i++) if (z.inside(p.x + i, p.y + j) && !z.blocked(p.x + i, p.y + j)) { W.teleport(p.x + i, p.y + j); return; } };
})();
