// THE LABYRINTH: what it looks like (docs/wiki/64-swamp-labyrinth.md part 2): the wool on the floor, the map made of it, rings
// going out through stone, water in the gutters, dust and chips. Nothing here decides anything; laby-life.js does.
// LB.far(z, {life, draw(pen, t, k)}): like W.fx.add, but it draws on cells you can't see too (rings, wool, water).
// 71 promises W.fx.add(z, {anywhere: true}); when that lands, far() can become a call to it.
(function () {
  const W = G.world, fx = W.fx, L = window.LABY, LB = G.realm.laby, { N, PX, PY, WX, WY, I, at, key, mid } = L, A = W.CELL_ASPECT, F = LB.fx = {};
  const rgb = W.rgb, BLUE = rgb('#7aa4f0'), num = (s) => (s ? parseInt(s.slice(1), 16) : 0);

  // ---------------------------------------------------------------- drawing through the stone
  LB.far = (z, o) => { const f = Object.assign({ life: 1 }, o, { t0: z.t }); (z.lb.fars = z.lb.fars || []).push(f); if (!o.still) fx.add(z, { life: f.life, draw() {} }); return f; };
  const draw0 = fx.draw;
  fx.draw = (z, layer, v) => {
    draw0(z, layer, v); const s = z.lb; if (!s || !s.fars || layer !== 'ground') return; s.fars = s.fars.filter((f) => z.t - f.t0 < f.life && !(f.until && f.until()));
    const cell = (x, y) => { const a = x - v.ox, b = y - v.oy; return a < 0 || b < 0 || a >= v.VW || b >= v.VH || !z.inside(x, y) || (v.drawn && v.drawn[b * v.VW + a]) ? -1 : b * v.VW + a; };
    const pen = { v, put(x, y, ch, c) { x = Math.round(x); y = Math.round(y); const k = cell(x, y); if (k < 0) return; v.ch[k] = ch; v.col[k] = W.hex(c[0], c[1], c[2]); }, glow(x, y, c, a) { x = Math.round(x); y = Math.round(y); const k = cell(x, y); if (k < 0) return; const n = num(v.bgc[k]); v.bgc[k] = W.hex(Math.min(255, (n >> 16) + c[0] * a), Math.min(255, ((n >> 8) & 255) + c[1] * a), Math.min(255, (n & 255) + c[2] * a)); } };
    for (const f of s.fars) f.draw(pen, z.t - f.t0, Math.min(1, (z.t - f.t0) / f.life));
  };

  // ---------------------------------------------------------------- the wool: a strand down the middle of every lane it lies in, and to your hand
  const LINE_H = '~-~~-~', LINE_V = ')(()(';
  function strand(o, x0, y0, x1, y1) {
    if (Math.abs(x1 - x0) >= Math.abs(y1 - y0) * 1.2) { const n = Math.abs(x1 - x0), d = Math.sign(x1 - x0); for (let i = 0; i <= n; i++) { const x = x0 + d * i; o.set((Math.round(y0 + (y1 - y0) * i / (n || 1))) * L.W + x, LINE_H[(x % 6 + 6) % 6]); } } else { const n = Math.abs(y1 - y0), d = Math.sign(y1 - y0); for (let i = 0; i <= n; i++) { const y = y0 + d * i; o.set(y * L.W + Math.round(x0 + (x1 - x0) * i / (n || 1)), LINE_V[(y % 5 + 5) % 5]); } }
  }
  const gap = (z, a, b) => { const h = z.data.holes[key(a, b)], c = mid(a), d = mid(b), x = (c.x + d.x) / 2, y = (c.y + d.y) / 2; return Math.abs(a - b) === 1 ? [Math.round(x), h ? h.c : Math.round(y)] : [h ? h.c : Math.round(x), Math.round(y)]; };   // where the thread goes through from one lane to the next
  LB.paintThread = (z) => {
    const s = z.lb, t = z.data.thr, o = new Map(), step = (a, b) => { const c = mid(a), d = mid(b), g = gap(z, a, b); strand(o, c.x, c.y, g[0], g[1]); strand(o, g[0], g[1], d.x, d.y); };
    for (const k in t.laid) { const [a, b] = k.split(':').map(Number); step(a, b); } for (const c of [t.cur, t.tied]) if (c) for (let i = 1; i < c.length - (c === t.cur ? 1 : 0); i++) step(c[i - 1], c[i]);
    s.wool = o; s.tail = t.cur && t.cur.length > 1 ? [mid(t.cur[t.cur.length - 2]), gap(z, t.cur[t.cur.length - 2], t.cur[t.cur.length - 1])] : null;
    if (!s.woolFx) s.woolFx = LB.far(z, { life: Infinity, still: true, draw(pen) {
      const v = pen.v, m = new Map(s.wool); if (s.tail && !s.by && s.lane != null) { const [c, g] = s.tail; strand(m, c.x, c.y, g[0], g[1]); strand(m, g[0], g[1], z.player.x, z.player.y); }
      for (const [k, ch] of m) { const y = Math.floor(k / L.W), x = k - y * L.W; if (x < v.ox || y < v.oy || x >= v.ox + v.VW || y >= v.oy + v.VH) continue; const now = z.los[k] === 1; if (!now && !z.seen[k]) continue; if (z.tileSolid(x, y)) continue; pen.put(x, y, ch, now ? BLUE : fx.fade(BLUE, 0.45)); if (now) pen.glow(x, y, BLUE, 0.1); }
    } });
  };

  // ---------------------------------------------------------------- the map: nothing but what the thread knows
  // a lane is two characters by one. Thick where the wool lies, thin where it has lain. BOX[up, right, down, left], each 0, 1 (thin) or 2 (thick)
  const BOX = Array.from(' ╴╸╷┐┑╻┒┓╶─╾┌┬┭┎┰┱╺╼━┍┮┯┏┲┳╵┘┙│┤┥╽┧┪└┴┵├┼┽┟╁╅┕┶┷┝┾┿┢╆╈╹┚┛╿┦┩┃┨┫┖┸┹┞╀╃┠╂╉┗┺┻┡╄╇┣╊╋');
  const COL = { him: '#ff5a3a', way: '#ffe08a', thick: '#8ab4ff', thin: '#5f719c', loose: '#a8a0c8', looseThin: '#6e6884', you: '#fff4c8', cut: '#ff6a50' }, STRIP = 10;
  const known = (t) => { const e = Object.assign({}, t.known); for (const k in t.laid) e[k] = 2; for (const k in e) if (e[k] !== 2) e[k] = 1; for (const c of [t.cur, t.tied]) if (c) for (let i = 1; i < c.length; i++) e[key(c[i - 1], c[i])] = 2; return e; };
  // -> rows of [glyph, colour], 44 wide: the piece you came in by, where it is; loose pieces under a rule, where nobody can say
  LB.mapGrid = (z) => {
    const s = z.lb, t = z.data.thr, of = LB.parts(z), e = known(t), w = N * 2, H = N + 1 + STRIP, g = Array.from({ length: H }, () => new Array(w).fill(null)), arms = new Map();
    for (const k in e) { const [a, b] = k.split(':').map(Number), d = b - a === 1 ? 1 : 2, q = (i) => arms.get(i) || arms.set(i, [0, 0, 0, 0]).get(i); q(a)[d] = e[k]; q(b)[(d + 2) % 4] = e[k]; }
    const box = {}; for (const [i, n] of of) { const [x, y] = at(i), b = box[n] = box[n] || { x0: 99, y0: 99, x1: 0, y1: 0 }; b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); }
    let left = 0; const off = { 0: [0, 0] }; for (const n of Object.keys(box).map(Number).filter((q) => q).sort((a, b) => a - b)) { off[n] = [left - box[n].x0, N + 1 - box[n].y0]; left += box[n].x1 - box[n].x0 + 2; }
    const sl = s.slide, k = sl ? Math.min(1, (z.t - sl.t) / 1.1) : 1; if (sl && k >= 1) s.slide = null;
    const put = (x, y, c, col) => { if (y >= 0 && y < H && x >= 0 && x < w) g[y][x] = [c, col]; };
    const place = (i) => { const n = of.get(i) || 0, [x, y] = at(i); let [ox, oy] = off[n] || [0, 0]; if (s.slide && s.slide.was.get(i) === s.slide.moved && s.slide.from) { const u = 1 - (1 - k) * (1 - k); ox = Math.round(s.slide.from[0] * (1 - u)); oy = Math.round(s.slide.from[1] * (1 - u)); } return [x + ox, y + oy, n]; };
    const icon = new Map(s.b.f.ends.map((q) => [q.i, q.what]));
    for (const [i] of of) { const a = arms.get(i) || [0, 0, 0, 0], [x, y, n] = place(i), th = a.includes(2), c = n ? (th ? COL.loose : COL.looseThin) : th ? COL.thick : COL.thin; let ch = BOX[a[0] * 27 + a[1] * 9 + a[2] * 3 + a[3]], col = c; if (icon.has(i) && LB.ICON[icon.get(i)]) [ch, col] = LB.ICON[icon.get(i)]; else if (i === s.m.first) { ch = '◎'; col = '#c8c0e8'; } else if (i === s.m.end) { ch = '▓'; col = LB.under && LB.under(z) ? COL.him : COL.way; } put(x * 2, y, ch, col); if (a[1]) put(x * 2 + 1, y, a[1] === 2 ? '━' : '─', a[1] === 2 ? (n ? COL.loose : COL.thick) : n ? COL.looseThin : COL.thin); }
    if (t.cut != null && of.has(t.cut)) { const [x, y] = place(t.cut); put(x * 2, y, '×', COL.cut); }
    if (of.has(s.lane) && !s.by && (t.cur || of.get(s.lane) === 0)) { const [x, y] = place(s.lane); put(x * 2, y, '@', COL.you); }
    s.offs = off; return { g, loose: Object.keys(box).length > 1 || !!s.slide };
  };
  let el = null, last = '';
  LB.drawMap = (z) => {
    if (!W.view || !W.view.clip) return; if (!el || el.parentNode !== W.view.clip) { el = document.createElement('pre'); el.className = 'laby-map'; el.style.cssText = 'position:absolute;right:6px;top:6px;margin:0;padding:4px 6px;font:10px/12px Menlo,Consolas,monospace;background:rgba(8,8,14,.78);transition:opacity .25s;border:1px solid #34344a;pointer-events:none;z-index:3;white-space:pre'; W.view.clip.appendChild(el); last = ''; }
    // out from under the box that says what you've found, for as long as that's up
    const box = document.getElementById('finds'), away = !!(box && box.children.length); el.style.left = away ? '6px' : ''; el.style.right = away ? 'auto' : '6px';
    const s = z.lb; if (s.slide && !s.slide.from) s.slide.from = (s.offs || {})[s.slide.moved] || [0, 0];
    // only as big as what it knows: it says nothing about where in the building that is
    const { g } = LB.mapGrid(z), used = (r) => r.some(Boolean), xs = g.flatMap((r) => r.map((q, i) => (q ? i : -1)).filter((i) => i >= 0)), x0 = Math.min(...xs), x1 = Math.max(...xs), top = g.slice(0, N).map((r, i) => (used(r) ? i : -1)).filter((i) => i >= 0), low = g.slice(N + 1).map((r, i) => (used(r) ? i + N + 1 : -1)).filter((i) => i >= 0); let h = '';
    const line = (y) => { let c0 = null; for (let i = x0; i <= x1; i++) { const q = g[y][i]; if (q && q[1] !== c0) { if (c0) h += '</span>'; h += '<span style="color:' + q[1] + '">'; c0 = q[1]; } h += q ? q[0] : ' '; } h += (c0 ? '</span>' : '') + '\n'; };
    if (top.length) for (let y = top[0]; y <= top[top.length - 1]; y++) line(y); if (low.length) { h += '<span style="color:#44445c">' + '┄'.repeat(x1 - x0 + 1) + '</span>\n'; for (let y = low[0]; y <= low[low.length - 1]; y++) line(y); }
    if (h !== last) { el.innerHTML = h; last = h; } el.style.display = '';
  };
  LB.hideMap = () => { if (el) el.style.display = 'none'; };
  // it gets out of the way of you, and of him
  LB.mapFrame = (z) => {
    if (z.lb.slide) LB.drawMap(z); if (!el || !W.cellPx || !W._org || !W.VIEW_W) return; const w = el.offsetWidth / W.cellPx.w + 3, hh = el.offsetHeight / W.cellPx.h + 2, over = (q, m) => q && !q.dead && q.x - W._org[0] > W.VIEW_W - w - m && q.y - W._org[1] < hh + m / 2, him = z.lb.m.floor === 2 && z.find('laby_him');
    const o = over(z.player, 1) || (him && z.los[him.y * z.w + him.x] === 1 && over(him, 10)) ? '0.18' : '1'; if (el.style.opacity !== o) el.style.opacity = o;
  };

  // ---------------------------------------------------------------- rings: square, because the stone is
  // the first ring you see of somebody else's comes with whoever made it in sight, and says what it is. Until then the others go by unseen
  F.rings = (z, x, y, lanes, by) => {
    if (by && !by.boss && !z.data.sawRing) { if (z.los[Math.round(y) * z.w + Math.round(x)] !== 1) return; z.data.sawRing = 1; W.log('Every time it puts its feet down, a square goes out from them through the walls. That shows how far away a noise can be heard in here, and it\'s the same for yours.', 'c-ff'); }
    const c = rgb(by && by.boss ? '#ff7a5a' : by ? '#e0a060' : '#e8e0b0'), speed = 11 * PX, R = lanes * PX;   // columns a second, columns
    LB.far(z, { life: R / speed + 0.25, draw(pen, t) { const v = pen.v; for (const lag of [0, 0.16]) { const r = (t - lag) * speed; if (r < 3 || r > R) continue; const k = 1 - r / R, q = Math.round(r * PY / PX), a = 0.1 + 0.45 * k, col = fx.fade(c, 0.35 + 0.65 * k), x0 = Math.round(x - r), x1 = Math.round(x + r), y0 = Math.round(y - q), y1 = Math.round(y + q);
      for (let i = Math.max(x0, v.ox); i <= Math.min(x1, v.ox + v.VW - 1); i++) for (const j of [y0, y1]) { pen.glow(i, j, c, a * 0.5); if (i % 2 === 0) pen.put(i, j, '▪', col); } for (let j = Math.max(y0, v.oy); j <= Math.min(y1, v.oy + v.VH - 1); j++) for (const i of [x0, x1]) { pen.glow(i, j, c, a * 0.5); pen.put(i, j, '▪', col); } } } });
  };
  // a bellow from a long way off: the edge of the picture on that side goes red, in square steps, and fades
  F.bellow = (z, u, v) => { const c = rgb('#ff5a3a'), dark = getComputedStyle(document.body).getPropertyValue('--panel').trim();   // a cell you haven't seen has no colour of its own, and light added to that starts from black: a black square as it comes and goes. Start from the pane's
    fx.shake(z, 2, 0.5); LB.far(z, { life: 2.2, draw(pen, t, k) {
    const w = pen.v, hx = w.VW / 2, hy = w.VH / 2, q = Math.min(Math.abs(u) > 0.01 ? hx / Math.abs(u) : 1e9, Math.abs(v) > 0.01 ? hy * A / Math.abs(v) : 1e9), X = w.ox + hx + u * q, Y = w.oy + hy + v * q / A, a = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.6;
    for (let j = w.oy; j < w.oy + w.VH; j++) for (let i = w.ox; i < w.ox + w.VW; i++) { const d = Math.max(Math.abs(i - X), Math.abs(j - Y) * A); if (d >= 34) continue; const n = (j - w.oy) * w.VW + i - w.ox; if (!w.bgc[n]) w.bgc[n] = dark; pen.glow(i, j, c, a * (1 - Math.floor(d / 5) * 5 / 34)); } } }); };
  const STONE = ['#a09684', '#6e665a', '#c8bca4'];
  F.chip = (z, x, y, dx, dy, k) => { fx.shake(z, 1.5 + 2 * k, 0.12); fx.bits(z, x - dx, y - dy, { n: 6 + Math.round(8 * k), glyphs: '.,▪°', colors: STONE, speed: 26, life: 0.45, up: 3, dir: Math.atan2(-dy * A, -dx), spread: 0.9 }); fx.add(z, { life: 9, still: true, until: () => !z.tileSolid(x, y), draw(pen) { const n = Math.round(2 + 6 * k); for (let i = -n; i <= n; i++) { const X = x + (dy ? i : (fx.hash(i, x, 3) * 3 | 0) * dx), Y = y + (dx ? Math.round(i / A) : (fx.hash(i, y, 3) * 2 | 0) * dy); if (z.tileSolid(X, Y)) pen.put(X, Y, '╳/\\<>'[(fx.hash(X, Y, 7) * 5) | 0], [232, 220, 190]); } } }); };
  F.fallIn = (z, a, b, c, w, by) => { const p = mid(a), q = mid(b), flat = Math.abs(a - b) !== 1, x = flat ? c : (p.x + q.x) / 2, y = flat ? (p.y + q.y) / 2 : c; fx.shake(z, by ? 6 : 4, 0.35); fx.bits(z, x, y, { n: by ? 60 : 30, glyphs: '▪▒.,°%', colors: STONE, speed: by ? 60 : 34, life: 0.8, up: 5, w: flat ? w : 3, h: flat ? 2 : w }); fx.wave(z, x, y, { r: by ? 18 : 10, t: 0.5, glyphs: '░·', color: '#8a8070' }); };
  F.clang = (z, x, y, n) => { fx.shake(z, 2 + n * 0.3, 0.2); fx.bits(z, x, y, { n: 12 + n, glyphs: '*\'.+', colors: ['#ffd080', '#ff9040', '#c86a3a'], speed: 36, life: 0.5, up: 3 }); };
  F.under = (z) => { fx.shake(z, 5, 0.9); const p = z.player, x = p.x, y = p.y; LB.far(z, { life: 1.8, draw(pen, t, k) { const v = pen.v; for (let j = v.oy; j < v.oy + v.VH; j++) for (let i = v.ox; i < v.ox + v.VW; i++) { const d = Math.max(Math.abs(i - x), Math.abs(j - y) * 1.7), r = t * 90; if (Math.abs(d - r) < 3) pen.glow(i, j, [150, 50, 40], 0.4 * (1 - k)); } } }); };
  F.jaws = (z, e) => { fx.bits(z, e.x, e.y - 2, { n: 6, glyphs: '·*', colors: ['#8ac0ff'], speed: 9, life: 0.5, up: 4 }); fx.shake(z, 1.5, 0.15); };
  F.dust = (z, e) => { if (z.t - (e.dustT || 0) < 0.05) return; e.dustT = z.t; fx.bits(z, e.x, e.y + 2, { n: 4, glyphs: '.,°', colors: ['#8a8070', '#b0a48c'], speed: 12, life: 0.5, up: 2, w: 8, layer: 'ground' }); };
  F.thud = (z, e) => { fx.shake(z, 4, 0.25); fx.bits(z, e.x, e.y, { n: 18, glyphs: '.,▪°', colors: STONE, speed: 28, life: 0.6, up: 3 }); };
  F.snip = (z) => { const p = z.player; fx.shake(z, 4, 0.25); fx.bits(z, p.x, p.y, { n: 14, glyphs: '~\'-.', colors: ['#7aa4f0', '#a8c4ff'], speed: 22, life: 0.8, up: 4 }); };
  F.knot = (z) => { const p = z.player; fx.wave(z, p.x, p.y, { r: 22, t: 0.7, glyphs: '·°', color: '#8ab4ff' }); fx.bits(z, p.x, p.y, { n: 16, glyphs: '*·~', colors: ['#8ab4ff', '#d8e6ff'], speed: 16, life: 0.9, up: 4 }); };
  F.sparks = (z, e) => fx.bits(z, e.x - e.face * 3, e.y + 2, { n: 5, glyphs: '*\'.', colors: ['#ffd080', '#c8a070'], speed: 24, life: 0.35, up: 3, dir: e.face > 0 ? Math.PI : 0, spread: 0.7 });
  F.paw = (z, e) => { F.sparks(z, e); fx.shake(z, 1, 0.1); };

  // a wide cut through the air and what it leaves on the floor: his axe, his horns, the wall coming in
  F.gash = (z, x, y, r) => { fx.shake(z, 6, 0.3); fx.bits(z, x, y, { n: 26, glyphs: '▪.,°\'', colors: STONE, speed: 44, life: 0.6, up: 4 }); fx.add(z, { life: 0.35, draw(pen, t, k) { for (let a = -1.3; a < 1.3; a += 0.05) for (const q of [0, 1, 2]) { const R = r * (0.5 + 0.6 * k) - q; pen.put(x + Math.cos(a) * R, y + Math.sin(a) * R / A, q ? '▒' : '█', fx.fade([255, 240, 214], 1 - k * 0.7)); pen.put(x - Math.cos(a) * R, y + Math.sin(a) * R / A, q ? '░' : '▓', fx.fade([230, 180, 150], 1 - k * 0.7)); } } });
    const t0 = z.t; fx.add(z, { life: 14, still: true, draw(pen, t, k) { for (let i = -r; i <= r; i++) for (let j = -Math.round(r / A); j <= r / A; j++) { const d = Math.hypot(i, j * A) / r; if (d < 1 && fx.hash(x + i, y + j, Math.round(t0)) < 0.22 * (1 - d * 0.5)) pen.put(x + i, y + j, '╳/\\.'[(fx.hash(x + i, y + j, 2) * 4) | 0], [20, 10, 8].map((v) => v + 60 * k)); } } }); };
  // the shock: flags jump as it passes, and lie crooked after. A crooked flag rings when it's stepped on
  F.heave = (z, cells) => { fx.shake(z, 4, 0.2); const m = cells.filter((c) => fx.hash(c.x >> 1, c.y, 17) < 0.6); fx.add(z, { life: 0.45, draw(pen, t, k) { for (const c of m) { pen.put(c.x, c.y - (k < 0.5 ? 1 : 0), '▀', fx.fade([255, 196, 150], 1 - k)); pen.glow(c.x, c.y, [255, 120, 60], 0.35 * (1 - k)); } } }); for (const c of cells) if (fx.hash(c.x >> 2, c.y >> 1, 23) < 0.22 && !z.tileSolid(c.x, c.y)) { const t = z.tileAt(c.x, c.y); if (!t.hush && !t.rubble) z.setTile(c.x, c.y, z.lb.b.ch({ tile: '.', glyph: '▟▙▚▞'[(c.x + c.y) & 3], color: '#8a4a3c', bg: '#25100e', name: 'a lifted flag', desc: 'A loose flag that rocks. It would ring if you trod on it.', rubble: 1 })); } };
  F.puff = (z, x, y) => { fx.wave(z, x, y, { r: 40, t: 1.2, glyphs: '°·', color: '#e58ab4' }); fx.bits(z, x, y - 4, { n: 90, glyphs: '°·●.', colors: ['#e58ab4', '#ffd0e4', '#a8547e'], speed: 26, life: 2.2, up: 5 }); };
  F.hornOff = (z, e) => { fx.shake(z, 7, 0.5); fx.bits(z, e.x, e.y - 7, { n: 24, glyphs: '▪*\'', colors: ['#efe2bd', '#ffffff'], speed: 40, life: 0.8, up: 6 }); const x = e.x + 9, y = e.y; fx.add(z, { life: Infinity, still: true, draw(pen) { [['▄', 0, 0], ['█', 1, 0], ['▀', 2, 0], ['▀', 1, -1]].forEach(([c, i, j]) => pen.put(x + i, y + j, c, [239, 226, 189])); } }); };
  F.flame = (z, e, cells) => { const [dx, dy] = e.dir, x0 = e.x + dx * 5, y0 = e.y + dy * 3; fx.add(z, { life: 0.16, draw(pen, t, k) { for (const c of cells) { const d = Math.hypot(c.x - x0, (c.y - y0) * A) / 18, h = fx.hash(c.x + ((z.t * 30) | 0), c.y, 3); if (h > 1.05 - d * 0.55) continue; pen.put(c.x, c.y, '█▓▒░*'[Math.min(4, (d * 3 + h * 2) | 0)], d < 0.3 ? [255, 244, 180] : d < 0.65 ? [255, 176, 70] : [220, 84, 36]); pen.glow(c.x, c.y, [255, 120, 40], 0.5); } } }); };
  F.red = (z) => { fx.add(z, { life: 1.6, layer: 'air', draw(pen, t, k) { const v = z.player; for (let j = -23; j <= 23; j++) for (let i = -66; i <= 66; i++) { const d = Math.max(Math.abs(i) / 66, Math.abs(j) / 23); if (d > 0.45) pen.mix(v.x + i, v.y + j, [210, 30, 20], (d - 0.45) * 1.3 * (1 - k)); } } }); };
  F.lines = (z, x, y, c) => fx.bits(z, x, y, { n: 14, glyphs: '*\'·', colors: c, speed: 20, life: 0.6, up: 3 });

  // ---------------------------------------------------------------- water, in the gutter down the middle of the lane: you see it go round the corner without you
  F.frame = (z) => { for (const w of z.lb.water || []) if (!w.fx) { w.fx = true; const pts = []; for (let i = 0; i < w.path.length; i++) { const c = mid(w.path[i]); if (i) { const g = gap(z, w.path[i - 1], w.path[i]), b = mid(w.path[i - 1]); for (const [p, q] of [[[b.x, b.y], g], [g, [c.x, c.y]]]) { const n = Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])); for (let s = 0; s < n; s++) pts.push([Math.round(p[0] + (q[0] - p[0]) * s / n), Math.round(p[1] + (q[1] - p[1]) * s / n) + 1]); } } }
    const col = w.e.fire ? rgb('#ff9040') : rgb('#6ac0e0'); LB.far(z, { life: 1e9, draw(pen, t) { if (!z.lb.water.includes(w)) return; const n = Math.min(pts.length, t * 46); for (let i = 0; i < n; i++) { const [x, y] = pts[i], b = fx.beat(z.t, 7), h = fx.hash(i - b * 2, 0, 9), k = i > n - 5 && n < pts.length ? 1 : 0.55 + 0.35 * h; pen.put(x, y, w.e.fire ? '^\'*,'[(h * 4) | 0] : '~≈-~'[(h * 4) | 0], fx.fade(col, k)); pen.glow(x, y, col, 0.12); } } }); } };
})();
