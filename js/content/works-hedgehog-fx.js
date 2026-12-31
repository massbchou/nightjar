// How the hedgehog and its meadow look (docs/wiki/72-works-twilight.md "As built: the hedgehog"). Rules: works-hedgehog.js. Nothing here decides anything.
// Art is drawn facing left, with a second drawing of the same size saying what each cell is: s spines, f face, e its eye, n its nose, w feet, b belly.
// Facing right is the same turned round. Bald: the more ground it loses, the more spine cells show skin.
(function () {
  const W = G.world, HG = G.hedgehog, fx = W.fx, AS = W.CELL_ASPECT, { X0, Y0, LONG, ROWS, X1, Y1, inside } = HG, BW = HG.W, BH = HG.H, F = HG.fx = {};
  // one picture: rows of what's drawn (spines draw themselves: a spine cell can be left blank) and rows of what each cell is. ax, ay: columns
  // and rows it sticks out past the body to the left and above. mid: where its spines grow out from. F: a block of face with the ground behind it
  const P = {
    stand0: { ax: 0, ay: 0, a: ['', '', '', '  ▄▄', ' ▄ ●', '▄   ) ', '●     ', ' ▀▀ uu   uu   '],
      p: ['.....ssssss...', '...ssssssssss.', '..ssssssssssss', '..FFssssssssss', '.Fffssssssssss', 'Fffffsssssssss', 'nfffffsssssss.', '.FF.ww...ww...'] },
  };
  P.stand1 = Object.assign({}, P.stand0, { a: P.stand0.a.slice(0, 7).concat('  uu        uu'), p: P.stand0.p.slice(0, 7).concat('..ww........ww') });
  P.eat0 = { ax: 2, ay: 0, a: ['', '', '', '', '    ▄▄', '  ▄▄ ●', '●>     ', '  ▀▀▀uu     uu  '],
    p: ['................', '......sssssss...', '....sssssssssss.', '...sssssssssssss', '...sFFssssssssss', '..FFffssssssssss', 'nfffffffsssssss.', '..FFFww....ww...'] };
  P.eat1 = Object.assign({}, P.eat0, { a: ['', '', '', '', '    ▄▄', '  ▄▄ -', '●-     ', '  ▀▀▀uu     uu  '] });
  P.curl = { ax: 0, ay: 0, mid: [6.5, 4.5], a: ['', '', '', '', '', '   ▄▄', '   -●', ''],
    p: ['....ssssss....', '..ssssssssss..', '.ssssssssssss.', 'ssssssssssssss', 'ssssssssssssss', 'sssFFsssssssss', '.ssfnssssssss.', '...ssssssss...'] };
  P.sleep0 = { ax: 0, ay: 0, a: ['', '', '', '', '  ▄▄', '▄▄ -', '●     ', ' ▀▀▀▀▀'],
    p: ['..............', '.....ssssss...', '...ssssssssss.', '..ssssssssssss', '..FFssssssssss', 'FFffssssssssss', 'nfffffssssssss', '.FFFFFsssssss.'] };
  P.sleep1 = Object.assign({}, P.sleep0, { p: ['.....sssss....', '...sssssssss..'].concat(P.sleep0.p.slice(2)) });
  P.swell = { ax: 0, ay: 0, big: true, a: P.stand0.a, p: P.stand0.p };
  P.up = { ax: 0, ay: 4, mid: [2, 8], a: ['   ▄▄▄', ' ▄▄ ● ', '●     )', '  ▀▀   ', '     ', '  mm   ', '      ', '  mm   ', '      ', '    ', '    ', '   uuu  uuu'],
    p: ['...FFFsss.....', '.FFffffsss....', 'nffffffssss...', '..FFfffsssss..', '....bbbssssss.', '..wwbbbbssssss', '...bbbbbssssss', '..wwbbbbssssss', '...bbbbbssssss', '...bbbbbssssss', '....bbbbsssss.', '...www..www...'] };
  const SWAP = { '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<', '`': '\'', '\'': '`' };
  const flip = (r) => Array.from(r).reverse().map((c) => SWAP[c] || c).join('');

  // the ball, turned a sixteenth at a time: rings of spines with its face going round
  const balls = [];
  for (let n = 0; n < 12; n++) {
    const spot = (d, u) => { const t = u + n * Math.PI / 6; return Math.round(6.5 + Math.cos(t) * d * 7) + ',' + Math.round(3.5 + Math.sin(t) * d * 4); }, eye = spot(0.42, 0.5), snout = spot(0.74, 0.5);   // whichever way up it is, its face has an eye and a nose
    const a = [], p = []; for (let j = 0; j < BH; j++) { let ra = '', rp = ''; for (let i = 0; i < BW; i++) {
      const x = (i - 6.5) / 7, y = (j - 3.5) / 4, d = Math.hypot(x, y), t = Math.atan2(y, x) - n * Math.PI / 6; if (d > 1.04) { ra += ' '; rp += '.'; continue; }
      const u = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), face = d < 0.72 && d > 0.2 && u < 1.0, dir = Math.atan2(y * 1.3, x), g = '-\\|/-\\|/'[((Math.round(dir / (Math.PI / 4)) % 8) + 8) % 8];
      const k = i + ',' + j; ra += k === eye ? '●' : k === snout || face ? ' ' : g; rp += k === snout ? 'n' : face || k === eye ? 'f' : Math.floor(u / (Math.PI / 3)) % 2 ? 's' : 'S'; } a.push(ra); p.push(rp); }
    balls.push({ ax: 0, ay: 0, mid: [6.5, 3.5], a, p, turn: n * Math.PI / 6 });
  }

  // ---------------------------------------------------------------- colours
  const TIP = ['#fbeecb', '#f0dcac', '#e6cd98'], MIDS = ['#c49c60', '#b08a54'], ROOT = ['#7c5c38', '#8a6840'], SBG = ['#36281a', '#3c2c1c', '#30231a'], SKIN = '#9c7264', SKIN2 = '#a87c6c', FACE = '#c09a6c', looks = new Map();
  // bare patches: where each starts, how bald it has to be, and how wide it is then and at every step after
  const BARE = [[10.6, 3, 1, 1.5], [7.2, 1.6, 2, 1.3], [8, 5.2, 3, 1.4], [12.2, 5.6, 4, 1.2]], bare = (x, y, b) => BARE.some(([cx, cy, from, r]) => b >= from && Math.hypot(x - cx, (y - cy) * AS) < r + Math.min(1, b - from) * 0.5 + fx.hash(x, y, 31) * 0.5);
  const turned = (i, j, t) => { const x = i - 6.5, y = (j - 3.5) * AS, c = Math.cos(t), s = Math.sin(t); return [Math.round(6.5 + x * c + y * s), Math.round(3.5 + (y * c - x * s) / AS)]; };   // the bare patches go round with the ball
  // how bald, 0 to 4
  const bald = (h) => Math.max(0, Math.min(4, Math.floor((1 - h.least / HG.FULL) * 5.6)));
  // a spine leans away from its middle and back towards the tail
  const spine = (x, y, mid, lean) => { const dx = x - mid[0], dy = (y - mid[1]) * AS, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy / d - 0.25, dx / d + lean), k = ((Math.round(a / (Math.PI / 4)) % 4) + 4) % 4; return '-\\|/'[k]; };
  function look(name, face, b, pic) {
    const key = name + face + b; let L = looks.get(key); if (L) return L; const q = pic || P[name], w = Math.max(...q.p.map((r) => r.length)), a = q.p.map((r, j) => (q.a[j] || '').padEnd(w)), p = q.p, R = [], C = [], B = [], K = [], mid = q.mid || [4 + q.ax, 7.5], clear = (i, j) => j >= 0 && j < p.length && i >= 0 && i < w ? p[j][i] === '.' : true;
    for (let j = 0; j < p.length; j++) {
      const cs = [], bs = [], ks = []; let row = ''; for (let i = 0; i < w; i++) {
        let c = a[j][i], co = null, bg = null; const k = p[j][i], h = fx.hash(i - q.ax, j - q.ay, 11), h2 = fx.hash(i - q.ax, j - q.ay, 23);
        if (k === '.') { row += ' '; cs.push(null); bs.push(null); ks.push(null); continue; } let what = k === 'F' || k === 'f' || k === 'e' || k === 'n' ? 'face' : k === 'b' ? 'belly' : 'spines';
        if (k === 's' || k === 'S') {
          const rim = clear(i, j - 1) || clear(i + 1, j) || clear(i - 1, j) || clear(i, j + 1), d = Math.hypot(i - mid[0], (j - mid[1]) * AS);
          if (rim ? !(b > 2 && h < 0.08 * (b - 1)) : !bare(...(q.turn == null ? [i - q.ax, (j - q.ay) * (p.length > 9 ? 0.75 : 1)] : turned(i, j, q.turn)), b)) { c = c === ' ' ? spine(i, j, mid, q.mid ? 0.1 : 0.45) : c; const n = Math.floor(d * 0.55 + h2 * 0.9) % 3; co = rim || q.big ? TIP[Math.floor(h2 * 3)] : k === 'S' ? ROOT[Math.floor(h2 * 2)] : [ROOT, MIDS, TIP][n][Math.floor(h2 * 2)]; bg = rim ? null : k === 'S' ? '#241a12' : SBG[Math.floor(h * 97) % 3]; }
          else if (rim) { c = '\u00a0'; } else if (h < 0.08) { what = 'bare'; c = '/'; co = TIP[1]; bg = SKIN; } else { what = 'bare'; c = h2 < 0.3 ? '.' : h2 < 0.42 ? '\'' : '\u2002'; co = '#6a483e'; bg = h > 0.5 ? SKIN : SKIN2; }
        } else if (k === 'F') co = FACE; else if (k === 'n') { c = '●'; co = '#ff8a94'; }
        else if (k === 'w') { co = '#e8c096'; bg = '#6a4a34'; } else if (k === 'b') { co = '#b89464'; bg = '#dcc494'; } else { co = c === '●' ? '#140c08' : '#5a3e28'; bg = FACE; }
        if (c === ' ') c = '\u2002'; row += c; cs.push(co); bs.push(bg); ks.push(what); }
      R.push(face < 0 ? row : flip(row)); C.push(face < 0 ? cs : cs.reverse()); B.push(face < 0 ? bs : bs.reverse()); K.push(face < 0 ? ks : ks.reverse());
    }
    L = { rows: R, col: C, bg: B, kind: K, ax: face < 0 ? q.ax : w - BW - q.ax, ay: q.ay }; looks.set(key, L); return L;
  }
  F.look = look; F.P = P;
  // what's drawn at a cell of the ground: 'face', 'belly', 'bare', 'spines', or null where it isn't. What looks soft has to be soft (works-hedgehog.js, struck)
  F.at = (e, x, y) => { const L = e.look, a = e.spriteAnchor; return (L && a && (L.kind[y - e.y + a.y] || [])[x - e.x + a.x]) || null; };
  const wear = (e, L) => { if (e.look === L) return; e.look = L; e.sprite = L.rows; e.spriteColor = (c, i, j) => L.col[j][i]; e.spriteBg = (c, i, j) => L.bg[j][i]; };
  F.dress = (z, e, h) => {
    const b = HG.box(h), n = Math.floor(h.t * 2.5) % 2, B = bald(h); let L;
    if (h.st === 'sleep' || (h.st === 'end' && h.leg >= 2)) L = look('sleep' + (Math.floor(h.t / 1.4) % 2), h.face, B); else if (h.st === 'eat') L = look('eat' + (Math.floor(h.s * 7) % 2), h.face, B); else if (h.st === 'curl') L = look('curl', h.face, B);
    else if (h.st === 'coil') { const m = h.s > 0.3 ? 12 - Math.floor(h.s * 14) % 12 : 0; L = h.s < 0.18 ? look('curl', h.face, B) : look('ball' + m % 12, h.face, B, balls[m % 12]); } else if (h.st === 'roll') { const m = ((Math.floor(h.bx / 2.4) % 12) + 12) % 12; L = look('ball' + (h.face < 0 ? (12 - m) % 12 : m), 1, B, balls[h.face < 0 ? (12 - m) % 12 : m]); L = Object.assign({}, L); }
    else if (h.st === 'swell') L = look('swell', h.face, B); else if (h.st === 'stand') L = look('up', h.face, B); else L = look('stand' + (h.st === 'end' || h.st === 'come' ? Math.floor(h.step / 2) % 2 : 0), h.face, B);
    wear(e, L); let jx = 0; if ((h.st === 'coil' && h.s > 0.2) || h.st === 'swell') jx = fx.calm() ? 0 : Math.floor(h.t * 22) % 2;
    e.x = b.x + 7; e.y = b.y + 4; e.spriteAnchor = { x: 7 + L.ax - jx, y: 4 + L.ay };
  };

  // ---------------------------------------------------------------- the ground: its own is dark and trodden, yours is lit
  const tint = new Map(), rgb = (s) => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, shade = (s, how) => { const k = s + how; let v = tint.get(k); if (v) return v; const [r, g, b] = rgb(s), M = how === 0 ? [1.05, 0.95, 1.2] : how === 1 ? [1.25, 1.12, 0.78] : [1.7, 1.5, 0.9]; v = W.hex(...[r, g, b].map((c, i) => Math.min(255, c * M[i]))); if (tint.size > 9000) tint.clear(); tint.set(k, v); return v; };
  const GOLD = [255, 214, 130], DIM = [168, 134, 84];
  F.ground = (z, h, v) => {
    const won = !h || h.over, k0 = h && h.shut ? (h.t - h.shut.t) * 90 : 1e9;
    for (let vy = 0; vy < v.VH; vy++) for (let vx = 0; vx < v.VW; vx++) {
      const x = vx + v.ox, y = vy + v.oy; if (!inside(x, y)) continue; const k = vy * v.VW + vx, i = (y - Y0) * LONG + x - X0; if (z.los[y * z.w + x] !== 1) continue;
      let how = won || (!h.R[i] && h.area < HG.FULL - 30) ? 1 : 0; if (how && k0 < 260 && (won || !h.R1 || h.R1[i])) { const d = Math.hypot(x - h.shut.x, (y - h.shut.y) * AS); if (d > k0) how = 0; else if (d > k0 - 9) how = 2; }
      if (v.col[k]) v.col[k] = shade(v.col[k], how); if (how) v.bgc[k] = v.bgc[k] ? shade(v.bgc[k], 1) : how === 2 ? '#3a3014' : '#1c180e'; else if (v.bgc[k]) v.bgc[k] = shade(v.bgc[k], 0);
    }
  };

  // ---------------------------------------------------------------- the lights, the lines and the beetles
  const glyph = (l) => { const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, a = Math.abs(dx), b = Math.abs(dy) * 1.2; return a > 2.2 * b ? '─' : b > 2.2 * a ? '│' : dx * dy > 0 ? '╲' : '╱'; };
  const lampAt = (pen, x, y, hot, t, k) => { const f = 0.92 + 0.08 * Math.sin(t * 5 + k); for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j * AS); if (d < 4.6) pen.glow(x + i, y + j, GOLD, (hot ? 0.34 : 0.16) * f * (1 - d / 4.6)); } pen.put(x, y, '☼', hot ? [255, 240, 200] : [226, 186, 120]); };
  const beetle = (pen, x, y, t, k, n) => { pen.glow(x, y, GOLD, 0.3); pen.put(x, y, 'ö', [226, 190, 130]); if (n > 1) pen.put(x + (Math.floor(t * 8 + k) % 2 ? 1 : -1), y, '·', GOLD); };
  F.show = (z, h) => {
    fx.add(z, { life: 1e9, layer: 'ground', until: () => z._h !== h, still: () => !h.on && !h.over && !h.coming.length, draw(pen) {
      const t = h.t;
      if (h.st === 'fall') for (const c of h.under) pen.mix(c.x, c.y, [30, 24, 44], 0.7);
      for (const l of h.lines) { const on = l.hold || l.second, c = l.hold ? GOLD : l.second ? [214, 172, 104] : DIM, since = h.shut && l.hold ? t - h.shut.t : 9, g = l.thin ? '·' : glyph(l); for (const q of l.cells) { const run = since < 0.9 ? Math.max(0, 1 - Math.abs(Math.hypot(q.x - h.shut.x, (q.y - h.shut.y) * AS) - since * 90) / 14) : 0; pen.put(q.x, q.y, g, run ? fx.mix(c, [255, 255, 240], run) : l.thin && Math.floor(t * 4) % 2 ? DIM : c); if (on) pen.glow(q.x, q.y, GOLD, (l.thin ? 0.08 : 0.2) + run * 0.5); } }
      for (const s of h.spines) { const old = s.until - t; for (let j = 0; j < 2; j++) pen.put(s.x, s.y - j, j ? '╷' : '│', old < 3 ? [130, 104, 70] : [244, 226, 180]); pen.glow(s.x, s.y, [255, 220, 160], 0.08); }
      h.lights.forEach((l, k) => lampAt(pen, l.x, l.y, l.hold, t, k)); for (const c of h.coming) beetle(pen, c.x, c.y, t, 0, 2);
      h.back = h.back.filter((q) => t - q.t < 0.7); for (const q of h.back) { const u = (t - q.t) / 0.7, p = z.player; beetle(pen, q.x + (p.x - q.x) * u, q.y + (p.y - q.y) * u, t, 1, 1); }
      if (h.over) return F.after(pen, z, h);
      // the ones still with you run along behind, two lights to a beetle
      const T = h.trail, p = z.player; if (!T.length || T[0].x !== p.x || T[0].y !== p.y) { T.unshift({ x: p.x, y: p.y }); if (T.length > 40) T.pop(); } const n = Math.ceil(h.hand / 2); for (let k = 0; k < n; k++) { const q = T[Math.min(T.length - 1, 2 + k * 2)], still = T.length <= 2 + k * 2, a = k * 2.4 + 0.5, r = 1.6 + k * 0.28; beetle(pen, still ? p.x + Math.cos(a) * r * 1.6 : q.x, still ? p.y + Math.sin(a) * r / 1.2 : q.y + (k % 2 ? 0 : 0), t, k, h.hand - k * 2); }
    } });
    fx.add(z, { life: 1e9, layer: 'air', until: () => z._h !== h, still: () => !h.on && !h.over, draw(pen) { over(pen, z, h); } });
  };
  // over its body: what it's about to do
  function over(pen, z, h) {
    const b = HG.box(h), t = h.t; if (h.st === 'end' && h.leg >= 2) onNose(pen, h);
    if (h.st === 'sleep' || (h.st === 'end' && h.leg === 3)) zed(pen, b, t, h.face);
    if (h.st === 'swell') { const k = h.s / HG.BRISTLE.warn; for (let n = 0; n < 34; n++) { const a = n / 34 * 6.283, r = 0.35 + k * 0.45; ray(pen, b, a, 1, 1 + r * 0.25, [255, 236, 190]); } }
    if (h.burst != null && t - h.burst < 0.3) { const k = (t - h.burst) / 0.3; for (let n = 0; n < 48; n++) ray(pen, b, n / 48 * 6.283, 1 + k * 0.35, 1.25 + k * 0.5, [255, 246, 214]); }
    if (h.ate != null && t - h.ate < 0.5 && h.st !== 'roll') { const n = HG.nose(h), k = (t - h.ate) / 0.5; for (let i = 0; i < 4; i++) pen.glow(n.x - h.face * (1 + i + k * 5), n.y, GOLD, 0.7 * (1 - k)); }
    if (h.st === 'coil') { const k = h.s / h.roll.warn; for (let i = 0; i < 5; i++) pen.put(b.x + (h.face < 0 ? BW + (i * 1.7 + h.t * 22) % 7 : -1 - (i * 1.7 + h.t * 22) % 7), b.y + BH - 1 - (i % 3), '.,\''[i % 3], [190, 160, 120]); }
  }
  const DIR = '-\\|/-\\|/';
  function ray(pen, b, a, r0, r1, c) { const cx = b.x + 6.5, cy = b.y + 3.5, g = DIR[((Math.round(Math.atan2(Math.sin(a) * 1.0, Math.cos(a)) / (Math.PI / 4)) % 8) + 8) % 8]; for (let r = r0; r <= r1; r += 0.12) pen.put(cx + Math.cos(a) * 7.6 * r, cy + Math.sin(a) * 4.7 * r, g, c); }
  function zed(pen, b, t, face) { for (let k = 0; k < 3; k++) { const u = ((t * 0.35 + k / 3) % 1), x = (face < 0 ? b.x + 2 - u * 4 : b.x + BW - 3 + u * 4) + Math.sin(u * 9) * 0.8, y = b.y + 2 - u * 5; pen.put(x, y, u < 0.45 ? 'z' : 'Z', fx.fade([190, 196, 240], 1 - u * 0.75)); } }

  // ---------------------------------------------------------------- one-off things
  F.gulp = (z, h, l) => { fx.bits(z, l.x, l.y, { n: 9, glyphs: '·*\'', colors: ['#ffd682', '#fff0c8'], speed: 14, life: 0.5, up: 3 }); };
  F.clink = (z, q) => { fx.bits(z, q.x, q.y, { n: 6, glyphs: '/\\|', colors: ['#f4e6c4', '#c8a468'], speed: 16, life: 0.35 }); };
  F.ouch = (z, h, d) => { const n = HG.nose(h), b = HG.box(h); fx.bits(z, n.x, n.y, { n: 14, glyphs: '*+\'', colors: ['#fff0c8', '#ff8a94'], speed: 26, life: 0.4 }); fx.shake(z, 3, 0.18);
    fx.bits(z, b.x + 7, b.y + 3, { n: 6 + d, glyphs: '/|\\', colors: ['#e8d2a0', '#a8804c'], speed: 24, life: 0.8, up: 7, w: 10, h: 4 });
    const y = [b.y + 6, b.y + 7], x0 = b.x + (h.face < 0 ? 1 : BW - 2), to = -h.face, F0 = Math.round(d); fx.add(z, { life: 7, layer: 'ground', clearOf: true, still: true, draw(pen, t, k) { const f = Math.min(F0 + 6, t * 55); for (let i = 0; i < f; i++) for (const r of y) if ((i + r) % 3) pen.put(x0 + to * i, r, '=', fx.fade([150, 116, 92], 1 - k * 0.8)); } }); };   // two furrows where it dug its feet in
  F.bump = (z, h) => { const b = HG.box(h), x = h.face < 0 ? b.x : b.x + BW - 1; fx.shake(z, 5, 0.3); fx.bits(z, x, b.y + 4, { n: 26, glyphs: '.,\'°', colors: ['#b0a8c0', '#8a7c78'], speed: 26, life: 0.7, up: 4, h: 7 }); fx.bits(z, x, b.y + 4, { n: 8, glyphs: '/|\\', colors: ['#e8d2a0'], speed: 20, life: 0.8, up: 6, h: 6 }); };
  F.track = (z, h) => { const seen = [], add = () => { const b = HG.box(h), q = seen[seen.length - 1]; if (!q || q[0] !== b.x || q[1] !== b.y) seen.push([b.x, b.y, h.t]); }; fx.add(z, { life: 9, layer: 'ground', clearOf: true, still: () => h.st !== 'roll', draw(pen, t, k) { if (h.st === 'roll') add();   // the grass it went over, flat, and dust off the last of it
    for (const [x, y, at] of seen) for (let j = 1; j < BH; j++) { const u = x + 7, r = fx.hash(u, y + j, 4); if (r < 0.55) pen.put(u, y + j, r < 0.3 ? '_' : '-', fx.fade([146, 122, 124], 1 - k * 0.85)); } if (h.st === 'roll') { const b = HG.box(h); for (let i = 0; i < 9; i++) pen.put(b.x + (h.face < 0 ? BW + (i * 3.1 + h.t * 40) % 12 : -1 - (i * 3.1 + h.t * 40) % 12), b.y + BH - 1 - (i * 5) % 4, '.\'°'[i % 3], [170, 146, 130]); } } }); };
  F.thud = (z, h) => { const b = HG.box(h); fx.shake(z, 8, 0.45); fx.wave(z, b.x + 7, b.y + 4, { r: 24, t: 0.5, glyphs: '·°', color: '#b8a890' }); fx.bits(z, b.x + 7, b.y + 6, { n: 34, glyphs: '.,\'"', colors: ['#7a7a9a', '#b0a8c0', '#8a7c78'], speed: 34, life: 0.8, up: 5, w: 14, h: 3 });
    const C = []; for (let k = 0; k < 40; k++) C.push([b.x + Math.random() * BW, b.y + 1 + Math.random() * (BH - 1)]); fx.add(z, { life: 8, layer: 'ground', clearOf: true, still: true, draw(pen, t, k) { for (const [x, y] of C) pen.put(x, y, '_', fx.fade([120, 100, 110], 1 - k * 0.8)); } }); };   // the grass it lay on, flat

  // ---------------------------------------------------------------- the end, and afterwards
  const LAMPS = Array.from({ length: 12 }, (v, k) => ({ x: X0 + 7 + Math.round(k * 12.3), y: Y0 + HG.ROAD + (k % 2 ? 4 : -1) })), bed = { x: X0 + HG.BED.bx, y: Y0 + HG.BED.by };
  F.LAMPS = LAMPS;
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  F.after = (pen, z, h) => {   // every light walks to the side of the road; the last one goes up on its nose
    const from = h.home.length ? h.home : [{ x: z.player.x, y: z.player.y }], t = h.t - h.t1; LAMPS.forEach((l, k) => { const a = from[k % from.length], u = ease((t - 1 - k * 0.12) / 2.6), x = a.x + (l.x - a.x) * u, y = a.y + (l.y - a.y) * u; if (u < 1) beetle(pen, x, y, t, k, 2); else lampAt(pen, l.x, l.y, true, t, k); });
  };
  function onNose(pen, h) { const t = h.t, u = h.leg > 2 ? 1 : ease(h.s / 1.1), a = LAMPS[9], n = { x: bed.x, y: bed.y + 5 }, x = a.x + (n.x - a.x) * u, y = a.y + (n.y - a.y) * u; u < 1 ? beetle(pen, x, y, t, 1, 2) : lampAt(pen, n.x, n.y, true, t, 1); }
  F.rest = (z) => { const e = z.find('hh_asleep'), t0 = z.t; e.y = bed.y + 4; fx.add(z, { life: 1e9, layer: 'ground', still: true, draw(pen, t) { LAMPS.forEach((l, k) => lampAt(pen, l.x, l.y, true, t, k)); } });
    fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen, t) { const n = Math.floor(t / 1.4) % 2; const L = look('sleep' + n, -1, 1); wear(e, L); e.spriteAnchor = { x: 7, y: 4 }; zed(pen, bed, t, -1); lampAt(pen, bed.x, bed.y + 5, true, t, 1); } }); wear(e, look('sleep0', -1, 1));   /* most of its spines have grown back by the time you come again */ e.spriteAnchor = { x: 7, y: 4 }; };
})();
