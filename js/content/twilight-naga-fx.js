// WHAT THE NAGA'S BLOWS LOOK LIKE (docs/wiki/46-naga.md "How it looks"). Pictures only, over js/world/fx.js: which cells are
// marked, for how long, and what they cost is all in twilight-naga.js. Rule (owner, 2026-12-24): you can tell every blow
// from every other by what it looks like, before it lands, with the colours taken away: arrows run down a charge's lane, a
// shadow grows under the slam, the lightning crackles, the ring burns.
// `e` is the naga's head: e.st its state, e.t seconds left in it, e.segs its rings, e.off what animate() adds to its place.
(function () {
  const W = G.world, fx = W.fx, AS = W.CELL_ASPECT, TWL = G.twilight, TAU = Math.PI * 2, HX = 6, HY = 2;
  const { hash, beat, fade, mix } = fx, FX = TWL.nagaFx = {}, rgb = W.rgb;
  let N = window.TWILIGHT_TUNING.NAGA; FX.tune = (n) => { N = n; };   // this fight's numbers (twilight-naga.js tuned)
  const LEAF = ['#6ab070', '#4a8a50', '#8ac070'], STONE = ['#c8c0d8', '#a098b0', '#807890'], SCALE = ['#8ae0a0', '#58b07a', '#c8b060'], SPARK = ['#ffffff', '#a8d0ff', '#6a98ff'], EMBER = ['#ffe08a', '#ff9a3a', '#c84a1a'], BONE = [240, 232, 208];
  const GREEN = [106, 192, 138], NECK = [22, 54, 36];
  const near = (z, x, y) => Math.max(0, 1 - Math.hypot(z.player.x - x, (z.player.y - y) * AS) / 70);
  const jolt = (z, x, y, px, t) => { const a = near(z, x, y) * px; if (a > 0.4) fx.shake(z, a, t); };
  FX.jolt = jolt;

  // ---------------------------------------------------------------- the head and neck
  // how far its drawing is from where it is: drawn back before a run or a bite, up in the air before a slam, thrown forward
  FX.offset = (e, z) => {
    if (e.snap || e.snapBack) {
      const b = e.lunge, back = [-b.ux * 5, -b.uy * 5 / AS]; if (e.snapBack) { const k = Math.min(1, e.snapBack / (N.biteBack * 0.6)); return [b.x * k, b.y * k]; }
      const hit = N.biteHit, u = N.biteTell - e.snap; if (e.snap > hit) { const k = Math.min(1, u / (N.biteTell - hit) * 1.3), q = k * (2 - k); return [back[0] * q, back[1] * q]; }
      const k = 1 - e.snap / hit; return [back[0] + (b.x - back[0]) * k, back[1] + (b.y - back[1]) * k];
    }
    if (e.st === 'puff' || e.st === 'spit') { const f = e.puff, b = e.st === 'puff' ? f.a + (f.on ? -N.breath.half + N.breath.half * 2 * f.u : -N.breath.half * 0.5) * f.dir : Math.atan2((z.player.y - e.y) * AS, z.player.x - e.x), d = e.st === 'puff' ? (f.on ? 2 : -2.5) : e.t > 0.3 ? -2 : 2; return [Math.cos(b) * d, Math.sin(b) * d / AS]; }
    if (e.st === 'aim' && e.path && e.path.length > 9 && !e.doored) { const p = e.path[8], dx = p.x - e.fx, dy = (p.y - e.fy) * AS, l = Math.hypot(dx, dy) || 1, k = Math.min(1, (1 - e.t / (e.aimT || 1)) * 1.4), a = e.t < 0.07 ? 0 : -6 * k * (2 - k); return [dx / l * a, dy / l * a / AS]; }
    if (e.st === 'grab' && e.huck) return FX.huckHead(e, z);
    if (e.st === 'rear') { const S = N.slam, k = e.flying ? Math.max(0, e.t / S.fly) : Math.min(1, (S.tell - e.t) / (S.tell - S.fly) * 1.5); return [0, e.flying ? -4 * Math.sin(Math.min(1, k + 0.2) * Math.PI / 2) : -4 * k * (2 - k)]; }
    if (['wind', 'cast', 'shut'].includes(e.st)) return [fx.calm() ? 0 : Math.round(Math.sin(z.t * 45) * 0.8), -1];
    return [0, 0];
  };
  // the neck: fills the gap between its first ring and a head that has gone away from it
  FX.neck = (z, e) => fx.add(z, { neck: true, life: 9999, still: () => !e.snap && !e.snapBack && !e.flying, until: () => e.dead || z.find('tw_naga') !== e, draw(pen) {
    const o = e.off || [0, 0], s = e.segs[0]; if (!s || (Math.abs(o[0]) < 2 && Math.abs(o[1]) < 1 && Math.hypot(e.x - s.x, (e.y - s.y) * AS) < 11)) return;
    const ax = s.x, ay = s.y + 0.5, bx = e.x + o[0], by = e.y + o[1], L = Math.hypot(bx - ax, (by - ay) * AS), px = -(by - ay) * AS / (L || 1), py = (bx - ax) / (L || 1) / AS, soft = e.soft; if (L > 60) return;
    for (const q of e.trail) { if (e.trail[0].s - q.s > N.first) break; if (q.cut) return; }   // its head is through the doorway and the rest isn't
    for (let q = 0; q <= L; q += 0.5) for (let j = -2.5; j <= 2.5; j += 0.5) { const x = ax + (bx - ax) * q / (L || 1) + px * j, y = ay + (by - ay) * q / (L || 1) + py * j; pen.put(x, y, '~='[(Math.round(x) + Math.round(y)) & 1], soft ? [230, 150, 110] : GREEN, soft ? [70, 34, 30] : NECK); }
  } });
  FX.tongue = (z, e) => fx.add(z, { life: 0.4, layer: 'air', until: () => e.dead || !['circle', 'rest', 'feed'].includes(e.st), draw(pen, t) { if (beat(t, 12) % 2) return; const x = e.x, y = e.y + HY + 1; pen.put(x, y, '|', [240, 110, 130]); pen.put(x - 1, y + 1, '/', [240, 110, 130]); pen.put(x + 1, y + 1, '\\', [240, 110, 130]); } });

  // ---------------------------------------------------------------- the charge
  // arrows run down the lane the way it will come, faster as the time gets short; a red one's lane smoulders as well
  FX.lane = (z, e, path, color, red) => {
    const c0 = rgb(color), hot = mix(c0, [255, 235, 200], 0.55), full = path.slice(), T = Math.max(0.2, e.t); let run = 0, last = z.t;
    fx.add(z, { life: 12, until: () => e.dead || e.path !== path || (e.st !== 'aim' && e.st !== 'charge'), draw(pen, t) {
      const k = Math.min(1, t / T); run += (z.t - last) * (40 + 130 * k); last = z.t;
      for (let i = Math.max(12, (e.ran || 0) + 14); i < full.length - 3; i++) {
        if (full[i].cut || full[i + 2].cut || (i - Math.floor(run)) % 20 !== 0) continue; const a = full[i], b = full[Math.min(full.length - 1, i + 2)], dx = b.x - a.x, dy = (b.y - a.y) * AS, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
        for (let j = -5; j <= 5; j += 0.5) { const s = Math.abs(j) * 0.9, x = a.x + ux * (4 - s) - uy * j, y = a.y + (uy * (4 - s) + ux * j) / AS, ax = -ux * 0.9 * Math.sign(j) - uy, ay = -uy * 0.9 * Math.sign(j) + ux; pen.put(x, y, Math.abs(j) < 0.4 ? '█' : Math.abs(ax) > Math.abs(ay) * 2.2 ? '━' : Math.abs(ay) > Math.abs(ax) * 2.2 ? '┃' : ax * ay > 0 ? '╲' : '╱', fade(hot, 0.45 + 0.55 * k)); }
      }
      if (red) for (let i = (e.ran || 0) + 8; i < full.length; i += 2) { const p = full[i]; for (let j = -2; j <= 2; j++) if (hash(i, j, beat(t, 8)) < 0.16 + 0.2 * k) fx.fire(pen, p.x + (hash(i, j, 1) - 0.5) * 9, p.y + j, t, 0.35 + 0.35 * k); }
    } });
  };
  // while it runs: streaks behind the head and dust off the stones
  FX.wake = (z, e, red) => {
    const a = e.ang, x = e.x, y = e.y, ux = Math.cos(a), uy = Math.sin(a), g = Math.abs(ux) > 0.8 ? '━' : Math.abs(uy) > 0.8 ? '┃' : ux * uy > 0 ? '╲' : '╱';
    fx.add(z, { life: 0.28, draw(pen, t, k) { for (let n = 0; n < 7; n++) { const j = (n - 3) * 1.9, l = 6 + hash(n, x, y) * 14; for (let s = 0; s < l; s++) pen.put(x - ux * (4 + s) - uy * j, y + (-uy * (4 + s) + ux * j) / AS, g, fade(red ? [255, 130, 70] : [190, 225, 190], (1 - k) * (1 - s / l) * 0.8)); } } });
    fx.bits(z, x - ux * 5, y - uy * 3, { n: 7, glyphs: '.,:°', colors: red ? EMBER : STONE, speed: 22, life: 0.55, dir: a + Math.PI, spread: 1.1, up: 4, w: 6, h: 3, layer: 'ground' });
  };
  FX.launch = (z, e, red) => { fx.wave(z, e.x, e.y + 1, { r: 13, t: 0.3, color: red ? '#ff8a5a' : '#a8c0a8', glyphs: '░' }); jolt(z, e.x, e.y, 3, 0.25); };
  FX.struck = (z, p, a) => { fx.bits(z, p.x, p.y, { n: 16, glyphs: '*\'!.', colors: ['#fff2c0', '#ff9a6a'], speed: 44, life: 0.45, dir: a, spread: 0.9, up: 3 }); jolt(z, p.x, p.y, 8, 0.4); };
  FX.warded = (z, x, y) => { fx.wave(z, x, y, { r: 20, t: 0.5, glyphs: '*✦·', color: '#c8e8ff', thick: 3 }); fx.bits(z, x, y, { n: 34, glyphs: '*·✦', colors: ['#ffe08a', '#c8e8ff', '#ffffff'], speed: 46, life: 0.9, up: 3 }); jolt(z, x, y, 7, 0.45); };

  // ---------------------------------------------------------------- the head coming down
  FX.shade = (z, e) => { const at = e.at; fx.add(z, { life: 4, until: () => e.dead || e.st !== 'rear', draw(pen) {
    const k = 1 - Math.max(0, e.t) / N.slam.tell, rx = 2 + 7 * k, ry = 0.7 + 2.6 * k, n = beat(z.t, 12);
    for (let y = -4; y <= 4; y++) for (let x = -11; x <= 11; x++) { const d = (x / rx) ** 2 + (y / ry) ** 2; if (d <= 1) pen.put(at.x + x, at.y + y, d > 0.7 ? '▒' : '▓', fade([26, 22, 38], 1), [14, 11, 22]); else if (hash(x, y, n) < 0.05 + 0.1 * k) pen.put(at.x + x, at.y + y, '.', [190, 180, 160]); }
  } }); };
  FX.slam = (z, e) => {
    const x = e.x, y = e.y; fx.wave(z, x, y + 1, { r: N.slam.rx + 5, t: 0.42, glyphs: '▓▒░', color: '#d8c8a0', thick: 3.5 }); fx.wave(z, x, y + 1, { r: N.slam.rx + 11, t: 0.6, glyphs: '░·', color: '#8a8098', thick: 1.6 });
    fx.bits(z, x, y + 1, { n: 40, glyphs: '.,:*°▪', colors: STONE, speed: 40, life: 0.8, up: 9, w: 12, h: 3 }); jolt(z, x, y, 11, 0.5);
    const rays = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + Math.random() * 0.5, l = 7 + Math.random() * 9; for (let s = 5; s < l; s++) rays.push([x + Math.cos(a + (hash(i, s >> 2, 4) - 0.5) * 0.35) * s, y + 1 + Math.sin(a + (hash(i, s >> 2, 4) - 0.5) * 0.35) * s / AS, fx.strokeOf(Math.cos(a), Math.sin(a) / AS)]); }
    fx.add(z, { life: 7, draw(pen, t, k) { for (const [a, b, g] of rays) pen.put(a, b, g, fade([150, 142, 170], 1 - k)); } });   // cracks in the flags
  };

  // ---------------------------------------------------------------- the bite, the tail
  FX.snap = (z, e) => { const o = e.off || [0, 0], x = e.x + o[0], y = e.y + o[1] + 1; fx.bits(z, x, y, { n: 14, glyphs: '\'`,.', colors: ['#ffffff', '#f0e8d0'], speed: 34, life: 0.3, w: 8 }); jolt(z, x, y, 4, 0.2); };
  FX.lunge = (z, e) => { const b = e.lunge, x = e.x, y = e.y; fx.add(z, { life: N.biteHit + 0.12, draw(pen, t, k) { for (let j = -2; j <= 2; j++) for (let s = -5; s < 6; s += 0.5) pen.put(x + b.ux * s - b.uy * j * 1.8, y + (b.uy * s + b.ux * j * 1.8) / AS, Math.abs(b.ux) > 0.6 ? '─' : '│', fade(BONE, (1 - k) * 0.7)); } }); };
  // where the bite will close: two rows of teeth on the marked ground, coming together as the time runs out
  FX.jaws = (z, e) => fx.add(z, { life: N.biteTell + 0.1, until: () => e.dead || (!e.snap && !e.snapBack), draw(pen, t) {
    const u = Math.min(1, t / N.biteTell), k = u * u * 2.2, c = mix([150, 128, 70], BONE, u); for (let i = -9; i <= 9; i++) { const bow = Math.abs(i) > 6 ? 1 : 0, a = e.y - 5 + bow + k, b = e.y + 5 - bow - k; pen.put(e.x + i, a, '▀', c); pen.put(e.x + i, b, '▄', c); if (i & 1) { pen.put(e.x + i, a + 1, 'V', BONE); pen.put(e.x + i, b - 1, 'Λ', BONE); } }
  } });
  // when it has few rings left it goes so fast that the dust comes up behind it
  FX.hurry = (z, e, v) => { for (const s of [e].concat(e.segs)) if (Math.random() < 0.7) fx.bits(z, s.x - Math.cos(e.ang) * 4, s.y + 1.5, { n: v > 28 ? 3 : 1, glyphs: '.,·░', colors: STONE, speed: 10, life: 0.5, up: 2, w: 6, h: 1 }); };
  // the tail goes all the way round the end of its body: it is drawn back, quivering, arrows run round the way it will go, and it comes past
  FX.tail = (z, e, x, y, r) => { const T = N.tail.tell, sw = 0.26, a0 = Math.random() * TAU; fx.add(z, { life: T + 0.18, layer: 'air', until: () => e.dead, draw(pen, t) {
    const arm = (ang, c, bg) => { for (let d = 2; d <= r; d += 0.5) for (let w = -1; w <= 1; w += 0.5) { const l = 1.2 * (1 - d / r * 0.5); pen.put(x + Math.cos(ang) * d - Math.sin(ang) * w * l, y + (Math.sin(ang) * d + Math.cos(ang) * w * l) / AS, '(=)~'[Math.round(d) & 3], c, bg); } };
    if (t < T - sw) {
      const k = t / (T - sw), run = e.dir * (t * 3 + t * t * 5); for (let i = 0; i < 3; i++) for (let q = 0; q < 16; q++) { const b = a0 + run + i * TAU / 3 - q * 0.05 * e.dir; for (const d of q < 5 ? [r - 2 - q * 0.7, r - 2 + q * 0.7] : [r - 2]) pen.put(x + Math.cos(b) * d, y + Math.sin(b) * d / AS, fx.strokeOf(-Math.sin(b), Math.cos(b) / AS), fade([255, 240, 200], (0.45 + 0.55 * k) * (1 - q / 18))); }
      arm(a0 - e.dir * 0.9 * k * (2 - k) + (fx.calm() ? 0 : Math.sin(t * 50) * 0.05), [250, 232, 180], [90, 78, 44]);
      const n = beat(t, 14); for (let i = 0; i < 10; i++) if (hash(i, n, 2) < 0.5) { const a = hash(i, n, 3) * TAU, d = 4 + hash(i, n, 5) * 4; pen.put(x + Math.cos(a) * d, y + Math.sin(a) * d / AS, '\'"'[i & 1], [240, 220, 168]); } return; }
    const u = Math.min(1, (t - T + sw) / sw), a = a0 + ((TAU + 0.9) * u - 0.9) * e.dir, out = t > T ? 1 - (t - T) / 0.18 : 1;
    for (let q = 0; q < 34; q++) { const b = a - q * 0.055 * e.dir; if (q * 0.055 > u * TAU) break; for (let d = r - 5; d <= r; d++) pen.put(x + Math.cos(b) * d, y + Math.sin(b) * d / AS, '░▒'[d > r - 2 ? 1 : 0], fade([240, 220, 168], out * (1 - q / 34) * 0.75)); }
    if (out === 1) arm(a, [250, 232, 180], [90, 78, 44]);
  } }); };

  // ---------------------------------------------------------------- lightning
  const crackle = (pen, x, y, w, h, n, amt, c) => { for (let i = 0; i < amt; i++) { const px = x + hash(i, n, 1) * w, py = y + hash(i, n, 2) * h, d = hash(i, n, 3) < 0.5 ? 1 : -1; for (let s = 0; s < 3; s++) { const X = px + s * d, Y = py + (s === 1 ? 0 : s === 2 ? 1 : 0); pen.put(X, Y, s === 1 ? '─' : d > 0 ? '╲' : '╱', c); pen.glow(X, Y, [90, 140, 255], 0.3); } } };
  // round a ring that is about to go off: more and more of it
  FX.crackle = (z, e, s, T, box) => fx.add(z, { life: T, until: () => e.dead || s.dead || !['wind', 'spark'].includes(e.st), draw(pen, t, k) { const b = box(s); crackle(pen, b.x, b.y, b.w - 2, b.h - 1, beat(z.t, 14) + s._uid, 1 + 8 * k * k, mix([90, 140, 230], [235, 245, 255], k)); } });
  FX.spark = (z, s, b) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + Math.random(), pts = []; for (let d = 0; d < 9; d++) pts.push([s.x + Math.cos(a) * d * b.w / 16, s.y + 0.5 + Math.sin(a) * d * b.h / 16]); fx.jag(z, pts, { t: 0.24, fork: 0, wide: 1, jit: 1.4 }); } s.hitT = 0.1; jolt(z, s.x, s.y, 2, 0.12); };
  FX.water = (z, cells, T, live) => fx.add(z, { life: T, until: live, draw(pen, t, k) { const n = beat(z.t, 10), A = live ? 0.04 + 0.16 * k : 0.5 * (1 - k), p = z.player; for (const c of cells) { if (Math.abs(c.x - p.x) > 64 || Math.abs(c.y - p.y) > 18) continue; /* a whole lake of it: only what is on the screen */ const h = hash(c.x >> 1, c.y, n); if (h < A) pen.put(c.x, c.y, '╱╲─'[Math.floor(h / A * 3)], live ? [170, 205, 255] : [245, 250, 255]); if (!live) pen.glow(c.x, c.y, [120, 170, 255], 0.5 * (1 - k)); } } });
  // light is drawn into its mouth, and little sparks run out along the way the bolt will go
  FX.gather = (z, e, line) => fx.add(z, { life: N.bolt.tell, layer: 'air', until: () => e.dead || e.st !== 'cast', draw(pen, t, k) {
    const X = e.x, Y = e.y + 1; for (let i = 0; i < 26; i++) { const u = (t * 1.9 + hash(i, 1, 1)) % 1, a = hash(i, 2, 2) * TAU + u * 1.5, d = 17 * (1 - u); pen.put(X + Math.cos(a) * d, Y + Math.sin(a) * d / AS, '·*+'[i % 3], mix([70, 110, 220], [235, 245, 255], u)); }
    for (let y = -1; y <= 1; y++) for (let x = -3; x <= 3; x++) pen.glow(X + x, Y + y, [120, 170, 255], k * 0.7);
    const n = Math.floor(t * 150); for (let i = 8; i < line.length; i++) { const u = ((i - n) % 26 + 26) % 26; if (u < 5) pen.put(line[i][0], line[i][1], '·∙•*'[Math.min(3, Math.floor(u))], mix([80, 120, 220], [240, 248, 255], k)); }
  } });
  FX.bolt = (z, line, turns) => {
    const pts = line.filter((_, i) => i % 2 === 0); fx.jag(z, pts, { t: 0.55, jit: 2.6, wide: 3, fork: 0.22 }); fx.jag(z, pts, { t: 0.4, jit: 3.4, wide: 0, color: '#8ab8ff', fork: 0 });
    for (const [x, y] of turns) fx.bits(z, x, y, { n: 18, glyphs: '*+·\'', colors: SPARK, speed: 40, life: 0.5, up: 3 });
    const p = z.player, d = Math.min(...pts.map((q) => Math.hypot(q[0] - p.x, (q[1] - p.y) * AS))); if (d < 40) fx.shake(z, 7 * (1 - d / 50), 0.3); FX.scorch(z, pts.map(([x, y]) => ({ x: Math.round(x), y: Math.round(y) })), 4, 0.6);
  };
  FX.scorch = (z, cells, T, dens) => fx.add(z, { life: T, draw(pen, t, k) { for (const c of cells) { const h = hash(c.x, c.y, 9); if (h > dens) continue; const a = 1 - k; pen.put(c.x, c.y, h < dens * 0.4 ? '▪' : '·', mix([70, 64, 72], [230, 110, 50], Math.max(0, 1 - t * 1.6 - h) * a)); } } });
  // out of the sky: the spot crackles and a ring closes on it, then it comes straight down
  FX.sky = (z, x, y, T) => fx.add(z, { life: T, draw(pen, t, k) { crackle(pen, x - 5, y - 1.5, 10, 3, beat(t, 12), 1 + 5 * k * k, [150, 190, 255]); const R = 3 + 11 * (1 - k); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; pen.put(x + Math.cos(a) * R, y + Math.sin(a) * R / AS, '·', fade([190, 215, 255], 0.35 + 0.65 * k)); } } });
  FX.skyfall = (z, x, y) => { const pts = []; for (let s = 18; s >= 0; s--) pts.push([x + (hash(s, x, y) - 0.5) * 3 * Math.min(1, s / 4), y - s]); fx.jag(z, pts, { t: 0.4, jit: 2, wide: 2, fork: 0.25 }); fx.wave(z, x, y, { r: 10, t: 0.3, glyphs: '*·', color: '#b8d4ff', thick: 1.5 }); fx.bits(z, x, y, { n: 10, glyphs: '*·\'', colors: SPARK, speed: 26, life: 0.45, up: 5 }); jolt(z, x, y, 4, 0.2); FX.scorch(z, [[0, 0], [1, 0], [-1, 0], [2, 0], [0, 1], [0, -1], [-2, 0], [1, 1], [-1, -1]].map(([a, b]) => ({ x: x + a, y: y + b })), 4, 0.8); };

  // ---------------------------------------------------------------- the ring of fire
  // the line behind its belly: real flames a row or two high, and taller once the ring is nearly shut
  FX.line = (z, e, L) => fx.add(z, { life: 60, clearOf: () => (e.loop === L ? false : L.own || true), until: () => e.dead || (e.loop !== L && z.t > (L.outT || 0)), draw(pen, t) {
    const tall = L.shutT ? 1 : L.swept > TAU * 0.6 ? 0.85 : 0.6, C = L.cells;
    for (let i = 0; i < C.length; i++) { const c = C[i], h = (0.55 + 0.45 * Math.sin(z.t * 9 + c.x * 0.7 + c.y)) * tall + 0.3; fx.fire(pen, c.x, c.y, z.t, h); if (i % 2 === 0) { fx.fire(pen, c.x, c.y - 1, z.t, h * 0.75); if (tall > 0.7) fx.fire(pen, c.x, c.y - 2, z.t + 0.3, h * 0.45); } pen.glow(c.x, c.y + 1, [255, 120, 40], 0.12); }
    const n = beat(z.t, 9); for (let i = 0; i < C.length; i += 9) { const c = C[(i + n) % C.length]; pen.put(c.x + (hash(i, n, 1) - 0.5) * 4, c.y - 2 - hash(i, n, 2) * 2, '\'', [255, 170, 80]); }
  } });
  // shut: small flames creep in from the line to the middle, over grass and stone alike, and meet as the time runs out
  FX.creep = (z, e, cells, pts, T, own) => {
    const P = pts.filter((_, i) => i % 5 === 0), D = cells.map((c) => { let m = 1e9; for (const q of P) { const d = (q[0] - c.x) ** 2 + ((q[1] - c.y) * AS) ** 2; if (d < m) m = d; } return Math.sqrt(m); }), max = Math.max(1, ...D);
    fx.add(z, { life: T + 0.3, clearOf: () => own, until: () => e.dead || e.st !== 'shut', draw(pen, t) { const k = Math.min(1, t / T), n = beat(t, 10); cells.forEach((c, i) => { const f = k * 1.05 - D[i] / max; if (f > 0) { const edge = f < 0.12; if (edge || hash(c.x, c.y, 1) < 0.72) fx.fire(pen, c.x, c.y, t, edge ? 0.78 : 0.34 + 0.3 * k); } else if (hash(c.x, c.y, n) < 0.03 + 0.07 * k) pen.put(c.x, c.y, '·', [255, 150, 60]); }); } });
    return { D, max };
  };
  // and then all of it goes up at once: tall flames, smoke, black stones. The next blow is marked while it still burns, so
  // the flames part where the ground is marked
  FX.blaze = (z, cells, q) => {
    fx.add(z, { life: 1.5, layer: 'air', clearOf: true, draw(pen, t) { const n = beat(t, 10); cells.forEach((c, i) => { const h = 1.3 - t * 1.5 - 0.3 * (1 - q.D[i] / q.max) + 0.25 * hash(c.x >> 2, 0, 3); if (h > 0.12) fx.fire(pen, c.x, c.y, t, Math.min(1, h)); else if (hash(c.x >> 1, c.y + n, 6) < 0.16 * (1.5 - t)) pen.put(c.x, c.y, '░', fade([120, 112, 124], 1.6 - t)); }); } });
    const m = cells[cells.length >> 1]; fx.bits(z, m.x, m.y, { n: 60, glyphs: '\'*·,', colors: EMBER, speed: 16, life: 1.3, up: 12, w: 40, h: 18 }); jolt(z, m.x, m.y, 9, 0.6); FX.scorch(z, cells, 7, 0.3);
  };

  // a ring left open: the flames of the line spread to both sides of it, jumping, and then it goes up like a fuse, bursts all along it
  const off = (cells, line) => { const D = cells.map((c) => { let m = 1e9; for (const q of line) { const d = (q[0] - c.x) ** 2 + ((q[1] - c.y) * AS) ** 2; if (d < m) m = d; } return Math.sqrt(m); }); return { D, max: Math.max(1, ...D) }; };
  FX.flare = (z, e, cells, line, T, own) => { const q = off(cells, line); fx.add(z, { life: T, clearOf: () => own, until: () => e.dead, draw(pen, t, k) { const n = beat(t, 14); cells.forEach((c, i) => { const f = k * 1.1 - q.D[i] / q.max; if (f > 0) fx.fire(pen, c.x, c.y, t, 0.4 + 0.5 * k + 0.2 * hash(c.x, c.y, n)); else if (hash(c.x, c.y, n) < 0.05 + 0.15 * k) pen.put(c.x, c.y, '·*'[n & 1], [255, 190, 90]); }); } }); };
  FX.erupt = (z, cells, line) => {
    const q = off(cells, line); FX.blaze(z, cells, { D: q.D.map((d) => q.max - d), max: q.max }); const by = Math.max(6, Math.ceil(line.length / 14));
    for (let i = 0; i < line.length; i += by) { const [x, y] = line[i]; fx.wave(z, x, y, { r: 11, t: 0.35, glyphs: '▓▒░', color: '#ff9a4a', thick: 3 }); fx.bits(z, x, y, { n: 14, glyphs: '*·\',°', colors: EMBER, speed: 38, life: 0.9, up: 12, w: 6, h: 2 }); }
    // you may be long gone (that is how a ring gets left open): then the blow of it passes over you, with embers from that side. It only looks
    const p = z.player; let m = line[0], d = 1e9; for (const c of line) { const l = Math.hypot(c[0] - p.x, (c[1] - p.y) * AS); if (l < d) { d = l; m = c; } } jolt(z, p.x, p.y, d < 30 ? 9 : 5, 0.5); if (d < 30) return;
    const a = Math.atan2((p.y - m[1]) * AS, p.x - m[0]), k = Math.min(1, 44 / d), k2 = Math.min(1, 16 / Math.max(1, Math.abs(p.y - m[1]))), e = Math.min(k, k2); fx.wave(z, m[0], m[1], { r: d + 46, t: 0.9, glyphs: '▒░\'·', color: '#ff9a4a', thick: 5, from: Math.max(0, d - 46) });
    fx.bits(z, p.x - (p.x - m[0]) * e, p.y - (p.y - m[1]) * e, { n: 60, glyphs: '*·\',°', colors: EMBER, speed: 75, life: 1.1, up: 10, dir: a, spread: 0.7, w: 10, h: 14 });
  };

  // ---------------------------------------------------------------- fire of its own
  // it draws breath: sparks go in at its mouth, and the fire stands between its teeth, higher all the time
  FX.kindle = (z, e, st) => { const T = e.t; fx.add(z, { life: T + 1.6 + (st === 'spit' ? e.gobs * N.spit.gap : 0), layer: 'air', until: () => e.dead || e.st !== st || (st === 'puff' && e.t <= 0), draw(pen, t) {
    const o = e.off || [0, 0], X = e.x + o[0], Y = e.y + o[1] + 1, k = Math.min(1, t / T); for (let i = 0; i < 24; i++) { const u = (t * 2 + hash(i, 1, 1)) % 1, a = hash(i, 2, 2) * TAU + u, d = 16 * (1 - u); pen.put(X + Math.cos(a) * d, Y + Math.sin(a) * d / AS, '·*\'.'[i & 3], mix([150, 50, 20], [255, 230, 150], u)); }
    for (let y = -1; y <= 1; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) + Math.abs(y) * 2 < 1 + 4 * k) fx.fire(pen, X + x, Y + y, t, 0.5 + 0.6 * k);
  } }); };
  // the breath: small flames where it will start and arrows the way it will go; then a sheet of fire that turns with its head,
  // hottest in the middle, tongues falling behind it
  FX.fan = (z, e, f) => { let done = 0; fx.add(z, { life: 9, until: () => e.dead || e.puff !== f || e.st !== 'puff' && (done = done || z.t) && z.t - done > 0.5, draw(pen, t) {
    const S = N.breath, at = f.on ? -S.half + S.half * 2 * f.u : -S.half; if (!f.on) {
      const run = (t * 1.6) % 1; for (let r = 10; r < S.reach - 2; r += 8) for (let i = 0; i < 3; i++) { const q = -S.half + ((run + i / 3) % 1) * S.half * 2; for (let w = -2; w <= 2; w++) { const b = f.a + (q - Math.abs(w) * 0.035) * f.dir, d = r + w * 1.4; pen.put(e.x + Math.cos(b) * d, e.y + Math.sin(b) * d / AS, fx.strokeOf(-Math.sin(b), Math.cos(b) / AS), [255, 190, 110]); } }
      for (const c of f.cells) if (c.q < at + S.width && hash(c.x, c.y, 2) < 0.35) fx.fire(pen, c.x, c.y, t, 0.35 + 0.3 * Math.min(1, t / (f.tell || S.tell))); return;
    }
    const over = e.st === 'puff' ? 0 : z.t - done; for (const c of f.cells) { const g = (at - c.q) * (f.back ? -1 : 1); if (g < -S.width) continue; const h = g <= S.width ? 1.15 - Math.abs(g) / S.width * 0.35 - c.s / S.reach * 0.15 : 0.85 - (g - S.width) * 1.5; if (h - over * 2 > 0.12) fx.fire(pen, c.x, c.y, t * 1.6 + c.s * -0.06, h - over * 2); }
  } }); };
  // at the end of a breath that will come back: the flames stand still a moment, and arrows run the other way
  FX.turns = (z, e, f) => { const S = N.breath; jolt(z, e.x, e.y, 4, 0.25); fx.add(z, { life: S.turn + 0.25, layer: 'air', until: () => e.dead || e.puff !== f, draw(pen, t) { for (let r = 14; r < S.reach - 2; r += 8) for (let i = 0; i < 5; i++) { const q = S.half - i * 0.16 - (t * 1.2) % 0.16; for (let w = -2; w <= 2; w++) { const b = f.a + (q + Math.abs(w) * 0.035) * f.dir, d = r + w * 1.4; pen.put(e.x + Math.cos(b) * d, e.y + Math.sin(b) * d / AS, fx.strokeOf(-Math.sin(b), Math.cos(b) / AS), [255, 230, 160]); } } } }); };
  // a ball of fire on its way over, high in the middle, with its own tail of flame; where it will land a ring of sparks draws in
  FX.gob = (z, e, x, y, T) => { const x0 = e.x, y0 = e.y; jolt(z, x0, y0, 3, 0.15); fx.bits(z, x0, y0, { n: 10, glyphs: '*·\'', colors: EMBER, speed: 30, life: 0.4, up: 5 });
    fx.add(z, { life: T, draw(pen, t, k) { const R = 2 + 9 * (1 - k); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + t * 3; pen.put(x + Math.cos(a) * R, y + Math.sin(a) * R / AS, '·', mix([170, 70, 30], [255, 230, 150], k)); } } });
    fx.add(z, { life: T, layer: 'air', draw(pen, t, k) { for (let n = 9; n >= 0; n--) { const u = k - n * 0.022; if (u < 0) continue; const X = x0 + (x - x0) * u, Y = y0 + (y - y0) * u - Math.sin(u * Math.PI) * 9, r = n < 2 ? 2.4 : 2 - n * 0.18; for (let j = -1; j <= 1; j++) for (let i = -3; i <= 3; i++) if (Math.hypot(i, j * AS) <= r) fx.fire(pen, X + i, Y + j, t + n * 0.1, 1.15 - n * 0.09); } } }); };
  const BURNT = { burning: true };   // clearOf: keep off every mark but burning ground (fx.js)
  FX.burst = (z, x, y) => { fx.wave(z, x, y, { r: 13, t: 0.32, glyphs: '▓▒░', color: '#ff9a4a', thick: 3 }); fx.bits(z, x, y, { n: 30, glyphs: '*·\',°', colors: EMBER, speed: 40, life: 0.8, up: 9, w: 6, h: 2 }); jolt(z, x, y, 7, 0.3); fx.add(z, { life: 0.4, layer: 'air', clearOf: () => BURNT, draw(pen, t, k) { for (let j = -4; j <= 2; j++) for (let i = -7; i <= 7; i++) { const d = Math.hypot(i / 7.5, (j + 0.5) / 4); if (d < 1) fx.fire(pen, x + i, y + j, t, 1.2 - d * 0.5 - k * 0.9); } } }); };
  FX.burning = (z, tg, cells, T) => { fx.add(z, { life: T, clearOf: () => tg, until: () => !z.telegraphs.includes(tg), draw(pen, t, k) { const h = 0.85 * Math.min(1, (1 - k) * 3); for (const c of cells) fx.fire(pen, c.x, c.y, z.t, h - 0.2 * hash(c.x, c.y, 4)); } }); FX.scorch(z, cells, T + 4, 0.35); };

  // ---------------------------------------------------------------- the doorway
  FX.through = (z, a, b) => { for (const q of [a, b]) { fx.wave(z, q.x, q.y, { r: 16, t: 0.5, glyphs: 'o°·', color: '#d8b8ff', thick: 2.5 }); fx.bits(z, q.x, q.y, { n: 24, glyphs: '*°·✦', colors: ['#e8d0ff', '#a878ff', '#ffffff'], speed: 34, life: 0.8 }); } };
  FX.swirl = (z, d) => fx.add(z, { life: 9999, until: () => d.dead || !z.entities.includes(d), draw(pen, t) { for (let i = 0; i < 40; i++) { const u = (t * 0.8 + i / 40) % 1, a = i * 2.4 + t * 4, r = 9 * (1 - u); pen.put(d.x + Math.cos(a) * r, d.y + Math.sin(a) * r / AS, '·°*o'[i % 4], mix([70, 40, 130], [232, 208, 255], u)); } } });

  // ---------------------------------------------------------------- what gets broken
  FX.leaves = (z, q, a) => fx.bits(z, q.x + q.w / 2, q.y + q.h / 2, { n: Math.min(26, 6 + q.w * q.h / 2), glyphs: '♣;,\'"', colors: LEAF, speed: 32, life: 0.8, up: 6, dir: a || 0, spread: a == null ? Math.PI : 1.2, w: q.w, h: q.h });
  FX.chips = (z, x, y, n) => fx.bits(z, x, y, { n: n || 14, glyphs: '.,▪°', colors: STONE, speed: 26, life: 0.6, up: 5, w: 5, h: 2 });
  FX.spill = (z, x, y) => { fx.bits(z, x, y, { n: 26, glyphs: '*·\',', colors: EMBER, speed: 34, life: 1, up: 6 }); };
  FX.splash = (z, q) => { fx.bits(z, q.x + q.w / 2, q.y + q.h / 2, { n: 80, glyphs: '~\'°,·', colors: ['#a8d0ff', '#5a88c0', '#e0f0ff'], speed: 44, life: 1.1, up: 10, w: q.w, h: q.h }); fx.wave(z, q.x + q.w / 2, q.y + q.h / 2, { r: 34, t: 0.9, glyphs: '≈~~', color: '#8ab8e8', thick: 4, from: 12 }); jolt(z, q.x + q.w / 2, q.y, 9, 0.6); };
  // a column going over: it leans out from its foot and gets longer as it comes down
  FX.fall = (z, c, q, dx, dy, T) => { fx.bits(z, c.x + 2, c.y + 1, { n: 10, glyphs: '.,', colors: STONE, speed: 16, life: 0.4, up: 3 }); fx.add(z, { life: T, layer: 'air', until: () => !c.falling, draw(pen, t, k) {
    const u = k * k, up = Math.round(3 * (1 - u)), light = [200 + 30 * u, 192 + 28 * u, 214]; if (dx) { const l = Math.max(2, q.w * (0.15 + 0.85 * u)); for (let i = 0; i < l; i++) { const x = dx > 0 ? c.x + 5 + i : c.x - 1 - i, lift = i > l * 0.55 ? Math.min(1, up) : 0; for (let j = 0; j < 3; j++) pen.put(x, c.y + j - lift, j === 1 ? (i % 6 === 5 ? '║' : '─') : '═', light, [58, 53, 70]); } }
    else { const l = Math.max(1, q.h * (0.15 + 0.85 * u)); for (let i = 0; i < l; i++) { const y = dy > 0 ? c.y + 3 + i : c.y - 1 - i; for (let j = 0; j < 5; j++) pen.put(c.x + j, y - up, j === 0 || j === 4 ? '║' : i % 3 === 2 ? '═' : '│', light, [58, 53, 70]); } }
  } }); };
  FX.land = (z, q) => { for (let i = 0; i < 3; i++) fx.bits(z, q.x + q.w * (i + 0.5) / 3, q.y + q.h * (i + 0.5) / 3, { n: 16, glyphs: '.:▪,°', colors: STONE, speed: 30, life: 0.8, up: 6, w: q.w / 3, h: q.h / 2 }); fx.add(z, { life: 0.7, draw(pen, t, k) { for (let y = q.y - 1; y <= q.y + q.h; y++) for (let x = q.x - 2; x <= q.x + q.w + 1; x++) if (hash(x, y, beat(t, 10)) < 0.55 * (1 - k)) pen.put(x, y, '░', fade([190, 182, 200], 1 - k)); } }); jolt(z, q.x + q.w / 2, q.y + q.h / 2, 8, 0.4); };
  FX.cracked = (z, s) => fx.bits(z, s.x, s.y, { n: 12, glyphs: '°,\'', colors: ['#ff9a7a', '#8ae0a0'], speed: 24, life: 0.6, up: 5, w: 6, h: 2 });
  FX.shed = (z, s) => { fx.bits(z, s.x, s.y + 1, { n: 26, glyphs: '°o()~,', colors: SCALE, speed: 34, life: 0.9, up: 8, w: 7, h: 3 }); fx.wave(z, s.x, s.y + 1, { r: 11, t: 0.3, glyphs: '°·', color: '#a8e0b0', thick: 1.4 }); jolt(z, s.x, s.y, 5, 0.25); };
  // the end of it: the rings lie there and go off one after another from the tail to the head
  FX.death = (z, e, segs) => { const S = segs.slice().reverse().map((s, i) => ({ x: s.x, y: s.y, sprite: s.sprite, at: 0.25 + i * 0.12, done: false })); fx.add(z, { life: 0.4 + S.length * 0.12, draw(pen, t) { for (const s of S) { if (t >= s.at) { if (!s.done) { s.done = true; FX.shed(z, s); } continue; } s.sprite.forEach((row, j) => Array.from(row).forEach((ch, i) => { if (ch !== ' ') pen.put(s.x - 3 + i, s.y - 1 + j, ch, [150, 170, 150], [36, 48, 42]); })); } } }); fx.wave(z, e.x, e.y, { r: 30, t: 0.8, glyphs: '▒░·', color: '#e8d090', thick: 3 }); fx.shake(z, 12, 0.9); };
  FX.wakes = (z, e) => { fx.bits(z, e.x, e.y + 2, { n: 30, glyphs: '.,°', colors: STONE, speed: 26, life: 0.9, up: 4, w: 12, h: 4 }); fx.shake(z, 5, 0.6); };
  FX.splits = (z, e) => { FX.skyfall(z, e.x, e.y); fx.bits(z, e.x, e.y - 1, { n: 30, glyphs: '*°✦', colors: ['#ffd27a', '#ff8a5a', '#ffffff'], speed: 36, life: 1, up: 7 }); fx.shake(z, 9, 0.6); };
})();
