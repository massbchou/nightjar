// The hollow hill and the well (60, "Two small places"): what things look like while they move. Decoration only, with one
// exception that is a promise: gaze() lights exactly the cells SM.sees() says the open eye can see. Rules: small-life.js (the
// hill), small-boss.js (the well).
(function () {
  const W = G.world, SM = G.realmSmall, fx = W.fx, AS = W.CELL_ASPECT, CAVE = SM.CAVE, rgb = W.rgb, { cx, cy } = CAVE;
  const GOLD = rgb('#ffc84a'), PALE = rgb('#ffe9a8');
  Object.assign(SM, {
    // on your feet they are two sizes too small, and they shine; in the last seconds they blink
    shoes(z) { const L = z.hl; fx.add(z, { life: 1e9, layer: 'air', until: () => L.lead !== z.player, still: true, draw(pen) { const p = z.player, k = L.still < 0.2 ? Math.floor(z.t * SM.T.BEAT) & 1 : 0, left = L.until - z.t, c = left < 5 && Math.floor(z.t * 6) & 1 ? rgb('#ff6040') : GOLD; pen.put(p.x - 1, p.y + 1, k ? '▝' : '▐', c); pen.put(p.x + 1, p.y + 1, k ? '▌' : (L.still < 0.2 ? '▘' : '▌'), c); for (let i = -2; i <= 2; i++) pen.glow(p.x + i, p.y + 1, c, 0.16); } }); },
    // the bed, with somebody in it: the eye that is open is the one on the side it watches. side 0: nobody in it
    bedLook(z, side) { const e = z.find('small_bed'); if (!e) return; const b = SM.BED; e.sprite = side ? [b[0][0] + (side < 0 ? 'ö' : '-') + b[0].slice(2), '|(▲' + b[1].slice(3), b[2][0] + (side > 0 ? 'ö' : '-') + b[2].slice(2)] : b; e.spriteAnchor = { x: b[0].length >> 1, y: 1 }; e.spriteColor = (c) => ({ '~': '#c04a4a', '(': '#f0e8d8', ')': '#f0e8d8', 'ö': '#ffe060', '▲': '#e04040', '-': side ? '#f0c8a0' : null }[c] || null); },
    gaze(z) {
      const far = SM.T.EYE.far, c = rgb('#ffe060'); fx.add(z, { life: 1e9, layer: 'ground', until: () => !z.hl.bed, draw(pen, t) { const hot = z.hl.bed ? Math.min(1, z.hl.bed.seen / SM.T.EYE.wake) : 0; for (let y = cy - 19; y <= cy + 19; y++) for (let x = cx - 40; x <= cx + 34; x++) if (SM.sees(z, x, y)) { const r = Math.hypot(x - cx + 4, (y - cy) * AS) / far, edge = r > 0.94; pen.glow(x, y, hot ? [255, 224 - 120 * hot, 96] : c, (edge ? 0.26 : 0.2 * (1 - r) + 0.07) * Math.min(1, t * 3)); } } });
      fx.add(z, { life: 1e9, layer: 'air', until: () => !z.hl.bed, draw(pen, t) { for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; pen.put(cx + 1 + k * 7 + Math.sin(k * 9), cy - 2 - k * 4, k > 0.6 ? 'Z' : 'z', fx.fade([190, 200, 240], 1 - k)); } } });
    },
    // the evening, coming down the slope from the hole in the roof: brightest at the top, spreading as it falls, with dust in it
    skylight(z, S, wide) { fx.add(z, { life: 1e9, layer: 'air', still: () => SM.D(z.player.x, z.player.y, cx, 14) > 60, draw(pen, t) {
      for (let y = S.y0; y <= S.y1 + 5; y++) { const w = wide(y) + 1, k = 1 - (y - S.y0) / (S.y1 + 6 - S.y0); for (let x = cx - w; x <= cx + w; x++) pen.glow(x, y, [176, 156, 250], (0.16 + 0.44 * k * k) * (1 - 0.6 * Math.abs(x - cx) / w)); }
      for (let i = 0; i < 12; i++) { const u = (t * 0.11 + i / 12) % 1, y = S.y0 + u * (S.y1 + 4 - S.y0), x = cx + (fx.hash(i, 3, 7) * 2 - 1) * wide(y) + Math.sin(t + i * 2); pen.put(x, y, i % 3 ? '·' : '\'', fx.fade([226, 214, 255], Math.min(1, u * 5) * (1 - u))); } } }); },
    // from outside: the light and the singing that come up out of the hole, and a thread of smoke from the pot
    holeLook(z) { const h = SM.HILL.hole; fx.add(z, { life: 1e9, layer: 'ground', still: false, draw(pen, t) {
      // black at the back, and the slope coming up out of the lamplight to the near edge
      for (let y = h.y - 2; y <= h.y + 2; y++) for (let x = h.x - 6; x <= h.x + 6; x++) { if (Math.hypot((x - h.x) / h.rx, (y - h.y) / h.ry) >= 1) continue; const v = (y - h.y + 2) / 4, c = 0.75 + 0.25 * Math.sin(t * 4 + x); if (v > 0.2) pen.put(x, y, v > 0.6 ? '▒' : '░', fx.fade([200, 146, 78], 0.25 + 0.6 * v)); pen.glow(x, y, [255, 176, 84], 0.3 * c * (1 - Math.abs(x - h.x) / 8) * (v > 0.2 ? 1 : 0.3)); }
      for (let i = 0; i < 5; i++) { const k = (t * 0.24 + i / 5) % 1; pen.put(h.x - 3 + i * 1.5 + Math.sin(t * 1.4 + i * 2) * 1.6, h.y - 1 - k * 9, i & 1 ? '♪' : '♫', fx.fade([255, 216, 144], Math.min(1, k * 6) * (1 - k))); } } }); },
    roofFalls(z, cells, secs) {
      fx.add(z, { life: secs, layer: 'air', draw(pen, t, k) { for (const c of cells) { const h = fx.hash(c.x, c.y, 5), up = (1 - Math.min(1, (k * k) * (1.1 + h * 0.3))) * 22; if (up > 0.5 && h < 0.75) pen.put(c.x, c.y - up, '▓▒"▪'[Math.floor(h * 97) % 4], h < 0.25 ? [90, 160, 90] : [154, 138, 120]); } if (k > 0.96) fx.shake(z, 7, 0.4); } });
      fx.add(z, { life: secs + 1.2, layer: 'air', draw(pen, t) { const u = t - secs; if (u < 0) return; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, r = 6 + u * 18 * (0.5 + fx.hash(i, 2, 9)); pen.put(cx + Math.cos(a) * r, 13 + Math.sin(a) * r / AS - u * 2, '.:°,'[i % 4], fx.fade([176, 160, 140], 1 - u / 1.2)); } } });
    },
    // the boots, one after the other, from whoever had them to you
    thrown(z, e, secs) { const x0 = e ? e.x : cx, y0 = e ? e.y : cy; fx.add(z, { life: secs + 0.05, layer: 'air', draw(pen, t) { const p = z.player; for (const lag of [0, 0.12]) { const k = Math.max(0, Math.min(1, (t - lag) / (secs - 0.12))); if (k >= 1) continue; const x = x0 + (p.x - x0) * k, y = y0 + (p.y - y0) * k - Math.sin(k * Math.PI) * 7; pen.put(x, y, '▙▛▜▟'[fx.beat(t, 14) % 4], GOLD); pen.glow(x, y, GOLD, 0.5); } } }); },
    skid(z) { const p = z.player; fx.add(z, { life: 1.6, layer: 'ground', draw(pen, t, k) { if (Math.floor(t * 40) % 2 === 0) (this.q = this.q || []).push([p.x, p.y, t]); for (const [x, y, t0] of this.q || []) if (t - t0 < 0.7) pen.put(x + (fx.hash(Math.round(x), Math.round(y), 1) > 0.5 ? 1 : -1), y, '"', fx.fade([160, 208, 128], 1 - (t - t0))); } }); },
    // the wall that calls: it glows while they look at it, and now and then a chip of it jumps out into the room
    CALLS: { teal: [122, 224, 208], plate: [255, 144, 224], old: [255, 232, 180], gold: [255, 208, 96] },
    chip(z, q, f) { const c = SM.CALLS[q.id], x1 = q.mouth.x + (cx - q.mouth.x) * 0.16, y1 = q.mouth.y + (cy - q.mouth.y) * 0.16; fx.wave(z, f.x, f.y, { r: 14, t: 0.6, glyphs: '°*', color: W.hex(c[0], c[1], c[2]), thick: 1.6 }); fx.add(z, { life: 1.1, layer: 'air', draw(pen, t) { for (let i = 0; i < 3; i++) { const k = Math.min(1, t / (0.5 + i * 0.12)), x = f.x + (x1 + (i - 1) * 3 - f.x) * k, y = f.y + (y1 + (i % 2) - f.y) * k - Math.sin(k * Math.PI) * 4; pen.put(x, y, k < 1 ? '◆' : '▪', fx.fade(c, t > 0.8 ? 1 - (t - 0.8) / 0.3 : 1)); pen.glow(x, y, c, 0.3); } } }); },
    callLook(z) { fx.add(z, { life: 1e9, layer: 'ground', still: () => !z.hl.call, draw(pen, t) { const q = z.hl.call; if (!q) return; const g = z.hl.dig[q.id], c = SM.CALLS[q.id], b = 0.55 + 0.4 * Math.sin(t * 5); for (let i = Math.floor(g.n); i < Math.min(g.cells.length, g.n + 46); i++) pen.glow(g.cells[i].x, g.cells[i].y, c, b * (1 - (i - g.n) / 60)); } }); },
    // you've walked out in them: they go back in without you, one after the other
// they start on the far side of you from the hill, and come past your elbow and in, leaving their prints
    bootsHome(z, by) { const [x0, y0, x1, y1] = { door: [80, 50, 79, 44], slab: [79, 3, 79, 11], roof: [84, 30, 70, 29] }[by], flat = y1 === y0 || Math.abs(x1 - x0) > 6, q = [], secs = 2.4; fx.add(z, { life: secs + 1.8, layer: 'air', draw(pen, t) {
      const k = Math.max(0, Math.min(1, (t - 0.35) / secs)), st = Math.floor(t * 7) & 1, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; for (const a of q) { const f = 1 - (t - a[2]) / 1.4; if (f > 0) pen.put(a[0], a[1], '"', fx.fade([200, 160, 90], f)); } if (k >= 1) return; const l = q[q.length - 1]; if (k > 0 && (!l || SM.D(l[0], l[1], x, y) > 2.4)) q.push([Math.round(x) + (flat ? 0 : st ? 1 : -1), Math.round(y), t]);
      const g = flat ? '▟' : st ? '▟' : '▙'; pen.put(x - 1, y, k > 0 && st ? (flat ? '▞' : '▀') : g, GOLD); pen.put(x + 1, y, k > 0 && !st ? (flat ? '▞' : '▀') : g, GOLD); for (let i = -2; i <= 2; i++) pen.glow(x + i, y, GOLD, 0.34); } }); W.log('You\'re outside, but the boots aren\'t staying. They turn round and walk back in past you.', 'c-acc'); },
    // always there in the cave: notes coming out of the wall with the plate behind it, balls on the alley, the hand over the line
    caveLook(z) {
      SM.callLook(z);
      if (!G.zoneData('tw_hill1').took.small_plate) fx.add(z, { life: 1e9, layer: 'air', until: () => G.zoneData('tw_hill1').took.small_plate, still: () => SM.D(z.player.x, z.player.y, 106, 26) > 70, draw(pen, t) { for (let i = 0; i < 7; i++) { const k = (t * 0.22 + i / 7) % 1, a = Math.PI * 0.86 + Math.sin(i * 2.3) * 0.5, r = 2 + k * 20; pen.put(107 + Math.cos(a) * r, 26 + Math.sin(a) * r / AS + Math.sin(t * 3 + i), i & 1 ? '♪' : '♫', fx.fade([255, 144, 224], Math.min(1, k * 5) * (1 - k))); } } });
      fx.add(z, { life: 1e9, layer: 'air', still: () => !z.hl.balls.length && !SM.bowling(z) && SM.D(z.player.x, z.player.y, CAVE.alley.x0 + 8, cy) > 60, draw(pen, t) {
        for (const e of z.entities) if (e.kind === 'smallpin' && !e.down) { const f = 0.8 + 0.2 * Math.sin(t * 9 + e.k * 2.1); for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) pen.glow(e.x + i, e.y + j, [255, 170, 70], 0.34 * f / (1 + Math.abs(i) + Math.abs(j) * 1.5)); pen.put(e.x, e.y, '¡', [255, 236 * f, 170 * f]); }
        for (const b of z.hl.balls) if (!b.pin) { pen.put(b.x, b.y, '●', b.mine ? GOLD : [150, 130, 110]); pen.put(b.x + 1, b.y, '-', [90, 74, 60]); pen.put(b.x + 2, b.y, '·', [70, 58, 48]); }
        if (SM.bowling(z)) { const y = SM.hand(z), x = CAVE.alley.x1 - 6; for (let i = 0; i < 20; i++) pen.glow(x - i, y, GOLD, 0.2 * (1 - i / 20)); pen.put(x, y, '●', PALE); } } });
    },
    // the hill hums from the back: rings of light run over the turf from the slab, and the light leaks out round it
    hillLook(z) {
      const H = SM.HILL, sx = H.cx, sy = H.cy - H.ry; fx.clear(z); fx.add(z, { life: 1e9, layer: 'ground', still: false, draw(pen, t) {
        for (let y = H.cy - H.ry; y <= H.cy + H.ry; y++) for (let x = H.cx - H.rx; x <= H.cx + H.rx; x++) { if (Math.hypot((x - H.cx) / H.rx, (y - H.cy) / H.ry) > 1) continue; const d = Math.hypot(x - sx, (y - sy) * AS), u = ((d / 26 - t * 0.9) % 1 + 1) % 1; if (u > 0.86) pen.glow(x, y, [255, 214, 130], (u - 0.86) * 1.9 * Math.max(0.12, 1 - d / 75)); }
        for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.27, n = 5 + (fx.beat(t, 5) + i * 3) % 3; for (let r = 1; r < n + 3; r++) pen.glow(sx + Math.cos(a) * r * 1.9, sy - 0.6 + Math.sin(a) * r / 1.2, [255, 190, 110], 0.34 * (1 - r / 10)); } } });
      fx.add(z, { life: 1e9, layer: 'air', draw(pen, t) { for (let i = 0; i < 6; i++) { const k = (t * 0.2 + i / 6) % 1; pen.put(sx + Math.sin(i * 2.1 + t * 0.6) * (3 + k * 9), sy - 1 - k * 7, i & 1 ? '♪' : '♫', fx.fade([255, 216, 144], Math.min(1, k * 6) * (1 - k))); } } });
    },

    // ================================================================ the well
    // everything there that leans, hangs or reflects. up: the far side of the rope
    wellLook(z, up) {
      const WL = SM.WELL, w = WL.well, rope = rgb('#e8d0a0'), S = z.wl || { hx: 0, hy: 0, m: 0 };
      // the grass: standing still, it leans away from you all round; when you walk, all of it leans the way you're going
      if (up) fx.add(z, { life: 1e9, layer: 'ground', draw(pen, t) {
        const p = z.player, m = S.m; for (let j = -11; j <= 11; j++) for (let i = -20; i <= 20; i++) { const x = p.x + i, y = p.y + j, r = Math.hypot(i, j * AS); if (r > 20 || r < 1.4 || !z.inside(x, y)) continue; const q = z.cells[y * z.w + x]; if (!q || (q.name !== 'grass' && q.name !== 'ferns')) continue;
          const vx = S.hx * m * 1.3 + i / r * (1 - m), vy = S.hy * m * 1.3 + j * AS / r * (1 - m), sway = Math.sin(t * 2.2 + x * 0.5 + y) * 0.16, k = 1 - r / 20, ax = vx + sway; pen.put(x, y, Math.abs(ax) < 0.34 ? (vy < 0 ? '\'' : ',') : ax > 0 ? '/' : '\\', [106 + 90 * k, 138 + 90 * k, 74 + 30 * k]); }
      } });
      // the rope: hanging up into the sky on this side; on the far side it comes to whoever leaves it
      fx.add(z, { life: 1e9, layer: 'air', draw(pen, t) { const R = up ? S.rope : { x: w.x, y: w.y, lift: 0 }, n = 17; for (let i = 0; i < n; i++) { const s = Math.sin(t * 1.3 - i * 0.28) * i * (up ? 0.13 : 0.07); if (i >= R.lift) pen.put(R.x + s, R.y - i, i <= R.lift + 0.99 ? 'δ' : i % 2 ? '¦' : '|', fx.fade(rope, 1 - 0.5 * i / n)); } } });
      // you, in the water, going the other way
      fx.add(z, { life: 1e9, layer: 'ground', draw(pen, t) {
        const p = z.player, s = up ? -1 : 1, a = Math.max(-4, Math.min(4, s * (p.x - w.x) / 4)), b = Math.max(-1, Math.min(1, s * (p.y - w.y) / 7)); pen.put(w.x + a, w.y + b, '@', [200, 214, 250]);
        if (up && S.off != null) { const mx = SM.streamAt(z, p.y), gap = Math.abs(p.x - mx); if (gap < 34) { const y = S.mir * 2 - p.y; for (const [d, c] of [[0, '@'], [1, '~']]) if (z.inside(mx, Math.round(y + d))) pen.put(SM.streamAt(z, Math.round(y + d)) + (p.x < mx ? -1 : 1), y + d, c, d ? [120, 170, 190] : [220, 240, 250]); } }
      } });
    },
    // the stream going by under you: both banks light up away from your feet, and the water rings. side 0: only the rings
    crossed(z, side) {
      const p = z.player, y0 = p.y, h = SM.WELL.stream.half, c = rgb('#bff4ff'), g = rgb('#d8f090'); fx.wave(z, p.x, p.y, { r: 13, t: 0.6, glyphs: '~≈', color: '#8ae0f0', thick: 2.2 });
      if (side) fx.add(z, { life: 1.3, layer: 'air', draw(pen, t) { const f = t * 34; for (let j = -30; j <= 30; j++) { const y = y0 + j, d = Math.abs(j) - f; if (!z.inside(0, y) || d > 0 || d < -11) continue; const k = 1 + d / 11, m = SM.streamAt(z, y); for (const s of [-1, 1]) { pen.put(m + s * (h + 1), y, '¦', fx.fade(g, 0.35 + 0.65 * k)); pen.glow(m + s * (h + 1), y, g, 0.5 * k); } for (let i = -h; i <= h; i++) if ((i + y) % 3 === 0) pen.put(m + i, y, '≈', fx.fade(c, 0.3 + 0.7 * k)); } } });
    },
    // a ram has its head down: the turf comes up in a line from it to the small of your back
    charge(z, e) { fx.add(z, { life: 1.4, layer: 'ground', until: () => e.st !== 'head', draw(pen, t) { const p = z.player, n = Math.max(1, Math.round(SM.D(e.fx, e.fy, p.x, p.y) / 1.5)), c = rgb('#ff9a60'), u = Math.min(1, t / 0.5); for (let i = 1; i < n; i++) { const k = i / n; if (k > u) break; pen.put(e.fx + (p.x - e.fx) * k, e.fy + (p.y - e.fy) * k, i % 2 ? '·' : '"', fx.fade(c, 0.5 + 0.5 * Math.sin(t * 20 - i))); } pen.glow(p.x, p.y, c, 0.35 * u); pen.glow(p.x - 1, p.y, c, 0.25 * u); pen.glow(p.x + 1, p.y, c, 0.25 * u); } }); },
    // the plate on its way after you: the grass parts round it and stays pressed down behind it, and its light comes up on your heels
    plateLook(z, e) {
      const L = rgb('#c8f04a'), q = []; let n = 0; fx.add(z, { life: 1e9, layer: 'ground', until: () => e.had, draw(pen, t) {
        const l = q[q.length - 1]; if (!l || l.x !== e.x || l.y !== e.y) { q.push({ x: e.x, y: e.y, t }); if (q.length > 60) q.shift(); if (++n % 5 === 0) fx.wave(z, e.x, e.y, { r: 6, t: 0.35, glyphs: '·\'', color: '#c8f04a', thick: 1.2 }); }
        for (const a of q) { const k = 1 - (t - a.t) / 2.2; if (k > 0) { pen.put(a.x, a.y, '_', fx.fade(L, k * 0.8)); pen.glow(a.x, a.y, L, 0.2 * k); } } pen.put(e.x - 3, e.y, '\\', L); pen.put(e.x + 3, e.y, '/', L);
        const p = z.player, d = SM.D(e.x, e.y, p.x, p.y); if (d < 30) { const k = 0.45 * (1 - d / 30), s = z.wl; for (let i = 0; i < 5; i++) pen.glow(p.x - s.hx * i, p.y - s.hy * i / AS, L, k * (1 - i / 6)); } } });
    },
    // in the clearing: the stones you've been past, and what the rope lets down
    lapLook(z) { const w = SM.WELL.well, c = rgb('#fff0c0'), done = () => !!G.zoneData('tw_well1').lapped; fx.add(z, { life: 1e9, layer: 'air', still: () => !z.lap, draw(pen, t) { const L = z.lap; if (!L && !done()) return; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.26; let lit = done(); if (!lit) { let d = (a - L.a0) * Math.sign(L.sum); d = ((d % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); lit = d < Math.abs(L.sum); } if (!lit) continue; const x = Math.round(w.x + Math.cos(a) * 21), y = Math.round(w.y + Math.sin(a) * 9.4); pen.put(x, y, '●', c); for (let u = -2; u <= 2; u++) for (let v = -1; v <= 1; v++) pen.glow(x + u, y + v, c, (done() ? 0.12 : 0.3) / (1 + Math.abs(u) + Math.abs(v))); } } }); },
    purse(z, end) { const w = SM.WELL.well; let got = false; fx.add(z, { life: 2.6, layer: 'air', draw(pen, t) { const p = z.player, k = Math.min(1, t / 1.3), u = Math.max(0, Math.min(1, (t - 1.4) / 0.6)), x = w.x + (p.x - w.x) * u, y = w.y - 16 + 15 * k * k + (p.y - w.y + 1) * u - Math.sin(u * Math.PI) * 5; if (u < 1) { pen.put(x, y, 'ö', rgb('#ffd060')); for (let i = -1; i <= 1; i++) pen.glow(x + i, y, rgb('#ffd060'), 0.4); } else if (!got) { got = true; end(); } } }); },
    hoist(z, x, y) { fx.wave(z, x, y, { r: 9, t: 0.5, glyphs: '·\'', color: '#e8d0a0', thick: 1.6 }); },
  });
})();
