// The glacier, the ice palace and the snow queen (67): what its events look like. Design: docs/wiki/67-ice-palace.md; how it plugs in: 71-realm-build.md.
//
// The floor of the palace is drawn here and not by its tiles, because it is three things at once: the ice, the room below
// seen through it, and the bands of light that make it strong. `I.look(z, x, y)` says what one cell of clear ice looks like
// now; `FX.floor` puts that on the map (js/world/fx.js); the picture tool asks the same function. Nothing here decides
// anything: whether a cell holds is ice.js's business.
(function () {
  const W = G.world, AS = W.CELL_ASPECT, I = G.ice, FX = I.fx = {}, { hash, fade, mix, strokeOf } = W.fx, P = I.PITCH;

  // per room: under the ice, the joints between the plates, a band's light, and how clearly the room below shows
  const ICE = [
    { bg: [11, 10, 26], joint: [132, 128, 214], band: [206, 204, 255], under: 0.34 },
    { bg: [38, 55, 80], joint: [84, 110, 146], band: [232, 244, 255], under: 0.26 },
    { bg: [5, 7, 14], joint: null, band: [255, 226, 168], under: 0.42 },
    { bg: [10, 27, 27], joint: [48, 96, 88], band: [150, 246, 200], under: 0.32 },
    { bg: [20, 40, 38], joint: null, band: [216, 255, 232], under: 0 },
  ];
  I.ICE = ICE;
  // the joints of the plates, six by four to a floor
  const joint = (x, y) => { if (x < 0 || x >= I.RW || y < 0 || y >= I.RH) return null; const v = x > 0 && x % I.PW === 0, h = y > 0 && y % I.PH === 0; return v && h ? '┼' : v ? '│' : h ? '─' : null; };
  const pick = (a, z, i) => a[z.vary[i] % a.length];

  // what stands on a cell, for seeing it from the floor above
  function standing(z) {
    if (z._stand && z._stand.t === z.t) return z._stand.m;
    const m = new Map(); for (const e of z.entities) { if (e.dead || e.hidden) continue; if (e.sprite) for (const c of W.spriteCells(e)) m.set(c.y * z.w + c.x, [c.ch, e._rgb]); else m.set(e.y * z.w + e.x, [e.glyph, e._rgb]); }
    z._stand = { t: z.t, m }; return m;
  }
  // the room below: [glyph, colour, background, somebody is there]
  function beneath(z, x, y, s) {
    if (y + P >= z.h) return [' ', null, null];
    const i = (y + P) * z.w + x, t = z.cells[i], her = I.queen && I.queen.cell(z, x, y + P); if (her) return her; const e = standing(z).get(i); if (e && e[0] !== ' ') return [e[0], e[1], null, true];
    if (!t.thin) return [t._glyphs[(z.vary[i] >> 2) % t._glyphs.length], pick(t._rgb, z, i), t._bg ? pick(t._bg, z, i) : null];
    const q = ICE[s + 1], lx = x - I.X0, ly = y - I.Y0 - s * P, b = I.inBand(z, s + 1, lx, ly), j = q.joint && joint(lx, ly);
    if (b >= 0) return [b < 1.2 ? '│' : ':', q.band, fade(q.band, 0.3)];
    return [j || ' ', j ? q.joint : null, q.bg];
  }
  // one cell of clear ice, [glyph, colour, background]. null: this cell isn't, leave it as its tile draws it
  I.look = (z, x, y) => {
    const i = y * z.w + x, t = z.cells[i]; if (!t || !(t.thin || t.hole)) return null;
    const { s, x: lx, y: ly } = I.local(x, y), q = ICE[s], [uc, ucol, ubg, who] = beneath(z, x, y, s);
    if (t.hole) {   // a hole has a hard white edge, a dark step inside it, and then the room below, darker than through the ice
      const h = (a, b) => { const o = z.cells[(y + b) * z.w + x + a]; return !!(o && o.hole); };
      if (!h(1, 0) || !h(-1, 0) || !h(0, 1) || !h(0, -1)) return [h(0, -1) ? (h(0, 1) ? '█' : '▀') : '▄', [255, 255, 255], [120, 150, 190]]; if (!h(2, 0) || !h(-2, 0) || !h(3, 0) || !h(-3, 0) || !h(0, -2)) return [' ', null, [0, 0, 2]];
      if (who !== 'her') return [uc, ucol ? fade(ucol, who ? 0.8 : 0.42) : null, ubg ? fade(ubg, 0.32) : [2, 3, 6]];
    }
    if (t.hole) return [uc, ucol ? fade(ucol, who === 'her' ? 0.9 : 0.72) : null, ubg ? fade(ubg, who === 'her' ? 0.85 : 0.7) : [3, 5, 9]];
    const b = I.inBand(z, s, lx, ly), dim = Math.min(0.95, q.under * (who ? 1.7 : 1) * (I.pane && I.pane() ? 2.1 : 1));
    if (b >= 0) { const edge = b < 1, k = edge ? 0.78 : Math.max(0.2, 0.42 - b * 0.03); return [edge ? '│' : (x + 2 * y) % 4 ? ' ' : ':', edge ? [255, 255, 255] : q.band, mix(q.bg, q.band, k)]; }   // light: a bright line for an edge, and inside it the ice is milky and close, brightest at the sides
    const j = q.joint && joint(lx, ly); if (j) return [j, q.joint, q.bg];
    if (s === 1) { const d = ((lx + ly * 2) % 43 + 43) % 43; if (d < 5 && (who || uc === ' ')) return [' ', null, [45, 64, 92]]; }   // swept: long streaks where the light lies on it
    return [uc, ucol && uc !== ' ' ? mix(q.bg, ucol, dim) : null, ubg ? mix(q.bg, ubg, 0.4) : q.bg];
  };

  // the part of the map that could be on the screen
  const window_ = (z) => { const p = z.player, hw = (W.VIEW_W >> 1) + 2, hh = (W.VIEW_H >> 1) + 2; return { x0: Math.max(0, Math.min(p.x - hw, z.w - W.VIEW_W - 2)), x1: Math.min(z.w - 1, Math.max(p.x + hw, W.VIEW_W + 2)), y0: Math.max(0, p.y - hh), y1: Math.min(z.h - 1, p.y + hh) }; };
  // the floor, all the time you are in there
  FX.floor = (z) => W.fx.add(z, { life: 1e9, still: () => !z.falling && !(z.going && z.going.length) && !(z.thin && z.thin.k > 0.1), clearOf: true, draw(pen) {
    const v = window_(z), a = z.falling ? Math.min(1, 0.3 + 0.7 * z.falling.t / z.falling.dur) : 1;
    for (let y = v.y0; y <= v.y1; y++) for (let x = v.x0; x <= v.x1; x++) { const l = I.look(z, x, y); if (l) pen.put(x, y, l[1] ? l[0] : ' ', l[1] ? fade(l[1], a) : [0, 0, 0], fade(l[2], a)); }
    thinning(pen, z);
  } });

  // ---------------------------------------------------------------- a floor giving way: wet, a star, gone
  // z.thin: { x, y, k } where you stand and how far it has got, 0 to 1 (ice.js); z.cracks: [{ star }] plates with a star in them
  const STAR = (x, y, r, seed) => { const out = []; for (let n = 0; n < 7; n++) { const l = r * (0.55 + 0.45 * hash(n, seed, 4)); let a = (n + hash(n, seed, 3) * 0.7) / 7 * Math.PI * 2, px = x, py = y; for (let t = 0; t < l; t += 0.8) { a += (hash(n, Math.floor(t), seed) - 0.5) * 0.5; px += Math.cos(a) * 0.8; py += Math.sin(a) * 0.8 / AS; out.push([Math.round(px), Math.round(py), strokeOf(Math.cos(a), Math.sin(a) / AS), t / l]); } } return out; };
  I.STAR = STAR;
  function thinning(pen, z) {
    for (const c of z.cracks || []) for (const [x, y, g, d] of c.star) if (z.tileAt(x, y).thin) pen.put(x, y, g, [206 - d * 40, 240 - d * 50, 110], [58, 74, 40]);   // the colour of what will give way and help you (ice-boss.js, LIME)
    for (const g of z.going || []) { const k = 1 - g.left / g.of; for (const i of g.cells) { const x = i % z.w, y = Math.floor(i / z.w); if (z.tileAt(x, y).thin) pen.put(x, y, hash(x, y, Math.floor(z.t * 8)) < 0.14 + k * 0.2 ? '╱╲│'[(x + y) % 3] : null, [255, 255, 255], [70 + 90 * k, 90 + 90 * k, 120 + 80 * k]); } }
    const q = z.thin; if (!q || q.k <= 0.12) return;
    const R = 3 + Math.min(1, q.k / 0.45) * 5;
    for (let y = -4; y <= 4; y++) for (let x = -8; x <= 8; x++) { if (Math.hypot(x, y * AS) > R || !z.tileAt(q.x + x, q.y + y).thin) continue; pen.put(q.x + x, q.y + y, hash(q.x + x, q.y + y, Math.floor(z.t * 4)) < 0.25 ? '~' : null, [150, 200, 230], [22, 44, 66]); }
    if (q.k > 0.45) { const k = (q.k - 0.45) / 0.55; for (const [x, y, g, d] of STAR(q.x, q.y, 11, q.x + q.y)) if (d <= k && z.tileAt(x, y).thin) pen.put(x, y, g, [255, 255, 255], [80, 100, 124]); }
  }

  // ---------------------------------------------------------------- your fall
  // You are already in the lower room (ice.js moved you). What is drawn over it is the floor you fell through, coming past you:
  // it is drawn bigger and bigger about the middle of the hole, so the hole opens out past the edges of the screen, and the
  // room below comes up through it out of the dark. The pillars are in both, in the same place, and don't move.
  FX.fall = (z, f) => W.fx.add(z, { life: f.dur, layer: 'air', draw(pen, t, k) {
    const { cells, cx, cy } = f, m = 1 + 7 * k * k, dark = Math.pow(1 - k, 1.3), p = z.player, v = window_(z);
    const open = (x, y) => cells.has(Math.round(cy + (y - cy) / m) * z.w + Math.round(cx + (x - cx) / m));
    for (let y = v.y0; y <= v.y1; y++) for (let x = v.x0; x <= v.x1; x++) {
      const uy = y - P, tu = z.tileAt(x, uy); if (tu.pillar || tu.opaque || open(x, uy)) continue;
      if (open(x - 1, uy) || open(x + 1, uy) || open(x, uy - 1) || open(x, uy + 1) || open(x + 2, uy) || open(x - 2, uy)) { pen.put(x, y, '▓', fade([226, 240, 255], 0.35 + 0.65 * dark), fade([120, 150, 190], 0.3 + 0.7 * dark)); continue; }   // the broken edge
      const qx = Math.round(cx + (x - cx) / m), qy = Math.round(cy + (uy - cy) / m), tl = z.tileAt(qx, qy), c = I.look(z, qx, qy) || (tl.pillar || tl.kerb ? [' ', null, ICE[f.from].bg] : null) || [tl._glyphs[0], tl._rgb[0], tl._bg ? tl._bg[0] : [10, 12, 20]];
      pen.put(x, y, c[1] ? c[0] : ' ', c[1] ? fade(c[1], dark) : [0, 0, 0], fade(c[2], dark * 0.9));
    }
    // bits of it falling with you, getting smaller; and the air going past
    for (let n = 0; n < 26; n++) { const a = hash(n, 1, 8) * 6.283, d = (3 + hash(n, 2, 8) * 13) * (1 - k * 0.45); pen.put(cx + Math.cos(a) * d, cy + P + Math.sin(a) * d / AS, k < 0.4 ? '◆' : k < 0.75 ? '▪' : '·', fade([214, 232, 250], 1 - k * 0.5)); }
    for (let n = 0; n < 10; n++) { const a = n / 10 * 6.283 + 0.3, d = 5 + ((k * 3 + hash(n, 4, 4)) % 1) * 16; pen.put(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d / AS, strokeOf(Math.cos(a), Math.sin(a) / AS), [120, 150, 190]); }
  } });
  // down: a ring, chips, and the light that comes through the hole over your head, lying on the floor round you in its shape
  FX.landed = (z, f) => {
    const p = z.player, x = p.x, y = p.y; W.fx.shake(z, 7, 0.35); W.fx.wave(z, x, y, { r: 26, from: 5, t: 0.45, glyphs: '▒░', color: '#eaf4ff' }); W.fx.bits(z, x, y, { n: 30, glyphs: '◆▪.\'', colors: ['#ffffff', '#c8dcf4', '#8fb0d8'], speed: 34, life: 0.7, up: 5 });
    const cells = [...f.cells].map((i) => [i % z.w, Math.floor(i / z.w) + P]), set = new Set(cells.map(([a, b]) => b * z.w + a));
    W.fx.add(z, { life: f.light || 6, clearOf: true, draw(pen, t, k) {
      const a = (1 - k) * 0.2; for (const [cx, cy] of cells) { if (I.far(cx - z.player.x, cy - z.player.y) < 4) continue; const i = cy * z.w + cx, rim = !(set.has(i - 1) && set.has(i + 1) && set.has(i - z.w) && set.has(i + z.w)); pen.glow(cx, cy, [226, 230, 255], rim ? a * 1.6 : a); if (hash(cx, cy, Math.floor(t * 5)) < 0.02) pen.put(cx, cy, '.', fade([255, 255, 255], 1 - k)); }
    } });
  };
  // a plate going, seen from beside it: its pieces tip and drop away into the room below
  FX.breaks = (z, cells) => {
    const list = [...cells].map((i) => [i % z.w, Math.floor(i / z.w)]);
    return W.fx.add(z, { life: 0.45, draw(pen, t, k) { const e = 1 - k; for (const [x, y] of list) { const q = hash(x >> 2, y >> 1, 6); if (q >= k * 1.1) pen.put(x, y, q < 0.3 ? '╱' : q < 0.5 ? '╲' : '▒', fade([230, 242, 255], e), fade([110, 140, 176], e)); } } });
  };

  // ---------------------------------------------------------------- the candle's warmth (`paints: true` in the zones' candle)
  // Wide and faint, and strongest near its edge, where the ice drips. Round your own sign the ground stays dark, so that you
  // can always see yourself: it's a light you carry, not one you're painted with.
  const warm = (z) => W.fx.add(z, { life: 1e9, layer: 'ground', draw(pen) {
    const c = G.realm.candle.where(z); if (!c || c.w < 2) return; const v = c.held ? W.visualPos(z) : c, p = z.player, R = c.w / 2, T0 = z.t * (W.fx.calm() ? 0.4 : 1), O = R + 7;
    for (let y = Math.floor(v.y - O / AS); y <= v.y + O / AS; y++) for (let x = Math.floor(v.x - O); x <= v.x + O; x++) {
      const d = Math.hypot(x - v.x, (y - v.y) * AS), q = d / R; if (d > O) continue; const you = I.far(x - p.x, y - p.y); if (you < 2.6) continue;
      const far = Math.min(1, (you - 2) / 6), a = q <= 1 ? 0.05 + 0.1 * q * q : 0.13 * (1 - (d - R) / 7); pen.glow(x, y, [255, 128, 52], a * far);
      if (q > 1.03) continue; if (q > 0.86) { if (hash(x, y, W.fx.beat(z.t, 2)) < 0.4) pen.put(x, y, hash(x, y, 5) < 0.5 ? '\'' : '.', [170, 214, 240]); } else if (you > 4 && W.fx.soft(x * 0.5, y * 0.6 + T0 * 2.6) > 0.76) pen.put(x, y, '≈', [214, 150, 104]);
    }
    if (c.held) for (let i = -1; i <= 1; i++) pen.put(v.x + i, v.y, null, null, [9, 10, 18]);
  } });
  G.on('zone', (id, z) => { if (z.def.candle && z.def.candle.paints && z.def.realm === 'ice') warm(z); });
})();
