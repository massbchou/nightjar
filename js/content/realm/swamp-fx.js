// The swamp (64, part 1): what it looks like when it moves: water, pads, the raft, smoke, midges. Decoration only: where things
// are and what they do is swamp-life.js. Design: docs/wiki/64-swamp-labyrinth.md; W.fx: js/world/fx.js.
(function () {
  const RL = G.realm, F = RL.fen, W = G.world, AS = W.CELL_ASPECT, { hash, soft, LIE } = F, T = F.T, mix = W.fx.mix, INK = [6, 18, 14];
  const inView = (z, fn) => { const p = z.player, a = W.VIEW_W + 3, b = W.VIEW_H + 3, x0 = Math.max(0, Math.min(z.w - a, p.x - (a >> 1))), y0 = Math.max(0, Math.min(z.h - b, p.y - (b >> 1))); for (let y = y0; y < Math.min(z.h, y0 + b); y++) for (let x = x0; x < Math.min(z.w, x0 + a); x++) if (z.los[y * z.w + x]) fn(x, y, y * z.w + x); };

  // ---------------------------------------------------------------- the water
  // The river runs in threads, one column apart across the stream. A thread is a string of dashes sliding along it at that
  // thread's own pace, slower by the banks; so every dash goes round the bends, and the pace you see is the pace a pad goes
  const DASH = 17, SHADES = [[22, 58, 48], [40, 98, 78], [84, 158, 124], [160, 214, 176]];
  function thread(lane, c, s, t, v) {
    const u = s - v * t + hash(lane, c, 1) * DASH, k = Math.floor(u / DASH), at = u - k * DASH, h = hash(lane, k, 2 + c);
    if (h > 0.62) return -1; const len = 3 + h * 16, back = len - at; if (at > len) return -1;       // `back`: from its head
    return Math.min(1, 1.15 - back / len) * (0.45 + hash(k, lane, 9) * 0.6);
  }
  function water(pen, t, k, z) {
    const m = F.build(), r = RL.candle.where(z) || z.player, lit = 24;
    inView(z, (x, y, i) => {
      const what = F.what(z, x, y); if (what !== 'river') return;
      const c = F.courses[m.C[i]], q = c.points[Math.round(m.S[i])], lie = F.lieOf(q.dx, q.dy), lane = Math.round(m.D[i] / (lie === 0 ? AS : 1)), across = Math.min(1, Math.abs(m.D[i]) / c.w), v = c.v * (1 - 0.45 * across * across) * (m.near[i] > 0 ? 0.5 : 1), b = thread(lane, c.idx, m.S[i], z.sw.flow || 0, v);
      const near = Math.max(0, 1 - Math.hypot(x - r.x, (y - r.y) * AS) / lit);
      if (b < 0) return; const col = b < 0.34 ? SHADES[0] : b < 0.58 ? SHADES[1] : b < 0.9 ? SHADES[2] : SHADES[3];
      pen.put(x, y, b > 0.9 && lie === 0 ? '≈' : LIE[lie], near ? mix(col, [250, 206, 130], near * 0.4) : col);
    });
  }

  // An eddy: two arms of foam winding in to a dark hole, seen from as far off as the river is. It turns the way you'd be thrown
  function whirls(pen, t, k, z) {
    const R = T.whirl.r; for (const w of F.whirls) { if (Math.abs(w.x - z.player.x) > W.VIEW_W || Math.abs(w.y - z.player.y) > W.VIEW_H) continue;
      for (let j = -Math.ceil(R / AS); j <= R / AS; j++) for (let i = -R; i <= R; i++) {
        const x = Math.round(w.x) + i, y = Math.round(w.y) + j, b = j * AS, d = Math.hypot(i, b); if (d > R || !z.inside(x, y) || !/river|still/.test(F.what(z, x, y))) continue; const a = Math.atan2(b, i), arm = Math.cos(2 * (a + Math.log(d + 2) * 2.6 - t * 2.2)), fade = 1 - d / R;
        pen.glow(x, y, [3, 14, 12], 0.75 * fade); if (d < 2) { pen.put(x, y, 'o', [120, 176, 150]); continue; }
        if (arm > 0.35) pen.put(x, y, LIE[F.lieOf(-b, i)], mix([44, 96, 78], [196, 236, 210], Math.min(1, (arm - 0.35) * 0.9 + fade * 0.4)));
      } }
  }

  // Reeds and pale trees are taller than you: from the channel you see their heads going back over ground you can't see. What is
  // between and behind them is there as well, only just: two colours, marks, how many of them, ground. The swamp has no edge of nothing
  const BEYOND = { land: [[34, 46, 24], [64, 82, 40], '",\'.', 0.34, [13, 21, 10]], river: [[20, 52, 44], [44, 92, 74], '~-', 0.3, [5, 19, 17]], still: [[18, 42, 36], [36, 74, 60], '-.', 0.14, [5, 17, 15]], sedge: [[52, 60, 28], [92, 100, 44], '"\'', 0.4, [11, 18, 8]], dry: [[60, 58, 44], [96, 92, 70], '-.', 0.3, [18, 18, 13]] };
  function heads(pen, t, k, z) {
    const m = F.build(), [ox, oy] = W._org || [0, 0];
    for (let y = Math.max(0, oy); y < Math.min(z.h, oy + W.VIEW_H); y++) for (let x = Math.max(0, ox); x < Math.min(z.w, ox + W.VIEW_W); x++) {
      const i = y * z.w + x; if (z.los[i]) continue; const what = F.what(z, x, y); if (what === 'reeds') { const sway = soft(x / 9 - t * 0.6, y / 5, 51); pen.put(x, y, sway > 0.62 ? '/' : hash(x, y, 52) < 0.3 ? "'" : '|', mix([44, 48, 26], [78, 80, 42], Math.max(0, 1 - m.near[i] / 22) * (0.5 + sway * 0.5)), [9, 13, 7]); } else if (what === 'tree') { const d = z.tileAt(x, y); pen.put(x, y, d.glyph, [92, 92, 78]); } else { const b = BEYOND[what] || BEYOND.land, n = hash(x, y, 53), m2 = soft(x / 11, y / 4, 54); pen.put(x, y, n < b[3] ? b[2][Math.floor(n / b[3] * b[2].length)] : ' ', mix(b[0], b[1], m2), mix([7, 11, 7], b[4], m2)); }
    }
  }

  // ---------------------------------------------------------------- pads and the raft
  // Half blocks above and below make them round: the upper edge catches the light, the lower one is in shadow
  const PAD = [' ▗▄▄▄▖ ', '▐ ──< ▌', ' ▝▀▀▀▘ '], SHAM = [' ▗▄▄▄▖ ', '▐ (_) ▌', ' ▝▀▀▀▘ '], BIG = ['  ▗▄▄▄▄▄▖  ', ' ▟╲  │  ╱▙ ', '▐ ─── ─── ▌', ' ▜╱  │  ╲▛ ', '  ▝▀▀▀▀▀▘  '];
  const LEAF = [28, 82, 44], RIM = [66, 136, 70], VEIN = [70, 140, 74], RAFT = [74, 108, 40], RAFTRIM = [150, 176, 84], RIB = [124, 158, 66];
  function leaf(pen, z, o, art, fill, rim, vein, wet) {
    const X = Math.round(o.x) - (art[0].length >> 1), Y = Math.round(o.y) - (art.length >> 1), bg = mix(fill, INK, wet * 0.75), edge = mix(rim, INK, wet * 0.6), low = mix(fill, INK, 0.35 + wet * 0.5), fg = mix(vein, INK, wet * 0.5);
    art.forEach((row, j) => Array.from(row).forEach((c, i) => {
      const x = X + i, y = Y + j, block = '▄▀▐▌▗▖▝▘▟▙▜▛'.includes(c), inside = !block && i > row.search(/\S/) && i < row.trimEnd().length - 1;
      if (c === ' ' && !inside) return; const what = F.what(z, x, y); if (what === 'dry' || what === 'land') return;
      if (z.entityAt(x, y)) return inside ? pen.put(x, y, null, null, bg) : undefined;
      if (wet > 0.55 && hash(i, j, Math.floor(z.t * 6)) < (wet - 0.55) * 1.8) return pen.put(x, y, '~', [120, 190, 160], inside ? bg : null);   // going down: the river comes in over it
      if (block) z.sw.rim.add(y * z.w + x);
      pen.put(x, y, c, !block ? fg : '▀▝▘'.includes(c) ? low : '▄▗▖'.includes(c) ? edge : fill === bg ? fill : bg, inside ? bg : null);
    }));
  }
  function floating(pen, t, k, z) {
    z.sw.rim = new Set();   // the cells that are only edge: midges leave them alone, or the leaf looks bitten
    for (const p of z.sw.pads) { if (p.under) { if (p.under > T.pad.under - 0.9) { const a = 1 - (T.pad.under - p.under) / 0.9; for (let i = 0; i < 5; i++) if (hash(i, Math.floor(t * 8), p.n) < 0.7) pen.put(p.x + (hash(i, 1, p.n) - 0.5) * 6, p.y + (hash(i, 2, p.n) - 0.5) * 2, 'o°.'[i % 3], [150 * a, 210 * a, 180 * a]); } continue; } leaf(pen, z, p, p.sham ? SHAM : PAD, LEAF, RIM, VEIN, Math.max(p.t / F.holds(p), 1 - p.up)); }
    const r = z.sw.raft; leaf(pen, z, r, BIG, RAFT, RAFTRIM, RIB, Math.min(0.5, r.t / T.raft.holds * 0.5));
    if (r.moored) for (let i = 1; i < 6; i++) pen.put(r.x - T.raft.rx - i, r.y + (i > 3 ? 1 : 0), i % 2 ? '~' : '-', [150, 170, 90]);          // its stalk, back to the jetty
    else for (let i = 1; i < 5; i++) pen.put(r.x - r.dx * (T.raft.rx + i), r.y - r.dy * (T.raft.ry + i * 0.6) + Math.sin(t * 5 - i) * 0.5, i % 2 ? '~' : ',', mix([150, 170, 90], INK, i / 6));   // and what's left of it, trailing
    const c = RL.candle.where(z); if (!c || c.held) return;                                    // a warm pool under the flame (core.js draws the flame)
    for (let b = -2; b <= 2; b++) for (let a = -6; a <= 6; a++) pen.glow(c.x + a, c.y + b, [120, 74, 20], 0.35 * Math.max(0, 1 - Math.hypot(a, b * AS) / 7));
  }

  // ---------------------------------------------------------------- the smoke, and what it keeps off
  // A round of clean air with a wall of smoke turning slowly round it. It is dragged a little behind the way the raft goes
  function smoke(pen, t, k, z) {
    const c = RL.candle.where(z); if (!c) return; const raft = z.sw.raft, riding = !c.held && !!c.ride && c.ride.e === raft.body, [ox, oy] = F.blown(z), r = riding ? { x: raft.x + ox, y: raft.y + oy, dx: raft.dx, dy: raft.dy } : { x: c.x, y: c.y, dx: 0, dy: 0 }, R = c.w / 2, w = c.held ? 0.7 : Math.min(1, R / 15), lag = !riding || raft.moored || raft.home ? 0 : 1; if (R < 1) return;
    for (let y = Math.floor(r.y - (R + 5) / AS); y <= r.y + (R + 5) / AS; y++) for (let x = Math.floor(r.x - R - 7); x <= r.x + R + 7; x++) {
      const a = x - r.x, b = (y - r.y) * AS, d = Math.hypot(a, b), back = -(a * r.dx + b * r.dy) / (d || 1) * lag, ang = Math.atan2(b, a), n = soft(ang * 5 + t * 0.7 + 40, d / 4 - t * 0.9 + 60, 31) * 0.65 + soft(ang * 11 - t * 0.5 + 80, d / 2 - t * 1.7 + 90, 32) * 0.35;
      const wide = 3.4 + Math.max(0, back) * 3.2, e = 1 - Math.abs(d - R + 0.8 - Math.max(0, back) * 1.6) / wide;
      if (e > 0) {
        const h = e * (0.25 + n * 1.15) * w; pen.glow(x, y, [150, 148, 170], Math.min(0.42, h * h * 0.6));       // thick and thin of it, with the water showing through
        if (h > 0.46 && hash(x, y, Math.floor(t * 3)) < 0.5) pen.put(x, y, F.lieOf(-b, a) === 2 ? (a < 0 ? '(' : ')') : h > 0.8 ? '≈' : '~', mix([96, 94, 112], [206, 202, 218], Math.min(1, (h - 0.46) * 2)));
      } else if (d < R) pen.glow(x, y, [30, 34, 36], 0.3 + 0.3 * n);
    }
    // what goes straight up from the flame, leaning back as it's drawn along
    for (let i = 0; i < 7; i++) { const q = (t * 1.3 + i / 7) % 1, up = q * 7; pen.put(r.x - ox * (1 - q) - r.dx * lag * up * 1.1 + Math.sin(q * 9 + i) * (0.4 + q), r.y - 2 - up, q < 0.35 ? '(' : q < 0.7 ? ')' : '~', mix([190, 184, 200], [40, 44, 48], q)); }
  }
  function midges(pen, t, k, z) {
    const at = RL.candle.where(z), [ox, oy] = F.blown(z), r = at ? { x: at.x + ox, y: at.y + oy, w: at.w } : { x: -999, y: -999, w: 0 }, R = r.w / 2, p = z.player, tt = W.fx.beat(t, 9);
    inView(z, (x, y, i) => {
      const d = Math.hypot(x - r.x, (y - r.y) * AS); if (d < R + 1.5 || (z.sw.rim && z.sw.rim.has(i)) || F.onBack(z, x, y)) return;
      const wall = d < R + 13 ? Math.pow(1 - (d - R) / 13, 1.6) : 0, you = Math.max(0, 1 - Math.hypot(x - p.x, (y - p.y) * AS) / 16), cloud = soft(x / 8 + t * 0.5, y / 3.5 - t * 0.35, 41), thick = wall * (0.1 + cloud * 0.55) + Math.max(0, cloud - 0.42) * (you * 1.4 + 0.12);   // thickest right up against the smoke
      if (thick > 0.1) pen.glow(x, y, [96, 94, 82], Math.min(0.2, thick * 0.25));
      if (hash(x + ((y * 3 + tt) & 1), y, tt) < 0.004 + thick * 0.85) pen.put(x, y, '.·\'∴'[(x * 5 + y + tt) & 3], thick > 0.4 ? [206, 200, 180] : [140, 138, 122]);
    });
  }
  // wind: streaks over the water the way it's blowing, only while it is
  function wind(pen, t, k, z) {
    const g = z.sw.gust; if (!g || g.k < 0.08) return; const r = z.sw.raft, a = g.nx, b = g.ny * AS, l = Math.hypot(a, b) || 1;
    for (let i = 0; i < 26; i++) { const T0 = t * 0.9 + hash(i, 1, 71), n = Math.floor(T0), q = T0 - n, across = (hash(i, n, 72) - 0.5) * 70, go = (q - 0.5) * 60; for (let m = 0; m < 5; m++) { const e = go - m * 1.2, x = r.x + a / l * e - b / l * across, y = r.y + (b / l * e + a / l * across) / AS; pen.put(x, y, LIE[F.lieOf(a, b)], mix([30, 50, 46], [196, 214, 210], g.k * Math.sin(q * Math.PI) * (1 - m / 5))); } }
  }
  // the way the raft will go at the parting ahead: its foam is already running there
  function wayOn(pen, t, k, z) {
    const w = F.ahead(z); if (!w) return; const c = F.course(w.id); for (let i = 2; i < 34; i += 1) { const q = c.at(w.s + i), u = ((i / 11 - t * 1.6) % 1 + 1) % 1; if (u > 0.5) continue; for (const e of [-1, 1]) { const side = e * (1 + u * 5); pen.put(q.x - q.dy * side, q.y + q.dx * side / AS, LIE[F.lieOf(q.dx, q.dy)], mix([70, 130, 104], [240, 250, 214], (1 - i / 34) * (1 - u))); } }
  }
  // the cloud that has learnt to wait: a solid thing, darker inside than out, boiling at the edge
  function cloud(pen, t, k, z) {
    const c = F.cloud(z); if (!c) return; const { rx, ry } = T.cloud, n = Math.floor(t * 10);
    for (let j = -Math.ceil(ry / AS) - 1; j <= ry / AS + 1; j++) for (let i = -rx - 2; i <= rx + 2; i++) {
      const x = Math.round(c.x) + i, y = Math.round(c.y) + j, d = Math.hypot(i / rx, j * AS / ry) + (soft(x / 3 + t * 2, y / 2 - t, 61) - 0.5) * 0.35; if (d > 1.05) continue; pen.glow(x, y, [54, 46, 40], 0.75 * c.k);
      if (hash(x + (n & 1), y, n) < (d > 0.75 ? 0.6 : 0.85) * c.k) pen.put(x, y, '.·:∴∵%'[(x * 5 + y * 3 + n) % 6 | 0] || '·', d > 0.75 ? [226, 216, 190] : [140, 126, 104]);
    }
  }
  F.sank = (z, p) => { W.fx.wave(z, p.x, p.y, { r: 9, t: 0.6, glyphs: '~-', color: '#7ac0a0', thick: 1.2, from: 3 }); };
  F.paint = (z) => { W.fx.add(z, { life: Infinity, still: true, anywhere: true, draw: heads }); for (const [draw, layer] of [[water, 'ground'], [whirls, 'ground'], [wayOn, 'ground'], [floating, 'ground'], [smoke, 'air'], [midges, 'air'], [cloud, 'air'], [wind, 'air']]) W.fx.add(z, { life: Infinity, layer, still: true, anywhere: draw === smoke, draw }); };
})();
