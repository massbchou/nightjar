// THE LICH'S TOWER (61): the place. A graveyard with the tower drawn standing in it, and the tower's floors one above
// another round one well. Design: docs/wiki/61-lich-tower.md; how it plugs in: 71-realm-build.md.
// Every map here is PAINTED: a cell has its own glyph, colour and ground, and P.rows() turns each different cell into a
// legend tile of its own (private-use characters). A cell's KIND says what it is to walk on. Who lives here: lich-life.js.
//   zones: tw_lich the graveyard · tw_lich0 the birch room (foot of the well) · 1 the hall · 2 the library · 3 the household
//   · 4 the cold room · 5 his room · 6 the roof · tw_lichpics the paintings · tw_lichcrypt the crypt
(function () {
  const W = G.world, AS = W.CELL_ASPECT, TWL = G.twilight, L = G.lich = {}, hash = W.fx.hash;

  // ---------------------------------------------------------------- the paint box
  const rgb = (c) => (typeof c === 'string' ? [1, 3, 5].map((i) => parseInt(c.length === 4 ? c[(i + 1) >> 1] + c[(i + 1) >> 1] : c.slice(i, i + 2), 16)) : c);
  const read = new Map(), of = (c) => { if (typeof c !== 'string') return c; let v = read.get(c); if (!v) read.set(c, v = rgb(c)); return v; };   // rgb for in here, kept: nobody may write in what it gives
  const mix = (a, b, k) => { a = of(a); b = of(b); return a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, k))); };
  const dim = (c, k) => of(c).map((v) => Math.min(255, v * k));
  const TWO = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0')), said = new Map();
  const hx = (c) => { let s = typeof c === 'string' ? said.get(c) : null; if (s) return s; s = '#'; for (const v of of(c)) s += TWO[Math.min(252, Math.max(0, Math.round(v / 6) * 6))]; if (typeof c === 'string') said.set(c, s); return s; };
  const ramp = (stops, u) => { let i = 0; while (i < stops.length - 2 && u > stops[i + 1][0]) i++; const [a, c] = stops[i], [b, d] = stops[i + 1]; return mix(c, d, (u - a) / (b - a)); };
  const pick = (s, x, y, n = 0) => { const a = Array.isArray(s) ? s : Array.from(s); return a[Math.floor(hash(x, y, n) * a.length)]; };
  // what a cell is underneath: how it walks, and what it says when you point at it
  const KIND = L.KIND = {
    floor: { tile: '_', name: 'flagstones', desc: 'Old grey flagstones.' },
    earth: { tile: '.', name: 'bare earth', desc: 'Bare brown earth, raked and weeded.' },
    path: { tile: ':', name: 'a gravel path', desc: 'Pale gravel with a very straight edge.' },
    solid: { tile: '^', name: 'stone', desc: 'Old stone.' },
    wall: { tile: '#', name: 'a wall', desc: 'A cold stone wall, as thick as you are tall.' },
    front: { tile: '^', name: 'the tower', desc: 'The tower is old grey stone, narrow at the foot, with smaller towers crowded round the top.' },   // a wall in a picture: you see what is drawn behind it
    face: { tile: '^', name: 'a wall', desc: 'A cold stone wall, as thick as you are tall.' },   // the front of a wall: solid, but you see all the way up it
    void: { tile: '^', air: true, name: 'a long way down', desc: 'There\'s no floor here.', onBump: (z) => L.edge(z) },
    gap: { tile: '^', gap: true, air: true, onBump: (z) => L.edge(z), name: 'a long way down', desc: 'A few steps of the stair are missing here, but the next one isn\'t far.' },
    step: { tile: '_', name: 'what\'s left of the stair', desc: 'A few steps that are still fixed to the wall.' },
    out: { tile: ':', name: 'the way back', desc: 'The way out through the gate and back into the wood.', onStep: (z) => TWL.out(z, 'back') },
    plank: { tile: '=', name: 'planks', desc: 'Planks laid right across the well, bending in the middle.' },
    board: { tile: '_', name: 'floorboards', desc: 'Oak floorboards, polished by years of slippers.' },
    barred: { tile: '^', name: 'a door', desc: 'This door won\'t move. It\'s barred on the other side.' },
    barred3: { tile: '^', name: 'a door', desc: 'There\'s a bar across this side of the door.', onBump: (z) => L.unbarFrom(z) },   // the household's, from the back stair
    wheel: { tile: '=', name: 'the candle wheel', desc: 'A wheel for candles, as wide as a cottage, with a floor of planks laid over the spokes.' },
    shaft: { tile: '^', name: 'a shaft', desc: 'A shaft for sending things up and down in. It goes further each way than you can see.' },
    pane: { tile: '^', name: 'a window', desc: 'A tall, narrow window with the evening outside.' },
    view: { tile: '^', name: 'the view', desc: 'The view from the roof.' },
    leads: { tile: '_', name: 'the leads', desc: 'The roof is covered in soft grey lead, and there are footprints in it going round and round.' },
    carpet: { tile: '_', name: 'a red carpet', desc: 'A freshly beaten red carpet that goes all the way round the tree.' },
    leaf: { tile: '_', name: 'birch leaves', desc: 'Small gold birch leaves, blowing about.' },
    sky: { tile: '^', name: 'the evening', desc: 'The evening sky, which has been this colour for years.' },
    candle: { tile: '^', name: 'a candle on a stand', desc: 'A neatly trimmed candle on an iron stand.' },
  };
  function paint(w, h, base) {
    const C = new Array(w * h).fill(null), P = { w, h, C };
    const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? y * w + x : -1);
    // nothing is painted until somebody looks (P.get, P.rows): the strokes wait in `strokes`, in order, and one made while they are being
    // laid down goes on at once. So a room costs nothing until you go in
    let strokes = [], busy = false; const dry = () => { if (busy || !strokes) return; busy = true; for (const f of strokes) f(); strokes = null; busy = false; };
    P.when = (f) => { if (strokes && !busy) strokes.push(f); else f(); };
    P.get = (x, y) => { dry(); const i = at(x, y); return i < 0 ? null : C[i]; };
    // set: { k, g, c, b }; whatever you leave out, or give as null, stays as it was
    P.set = (x, y, q) => (strokes && !busy ? P.when(() => set(x, y, q)) : set(x, y, q));
    const set = (x, y, q) => { const i = at(Math.round(x), Math.round(y)); if (i < 0 || !q) return; const o = Object.assign({}, C[i] || { k: ' ' }); for (const n in q) if (q[n] != null) o[n] = q[n]; C[i] = o; };
    P.each = (x0, y0, x1, y1, f) => P.when(() => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = typeof f === 'function' ? f(x, y, P.get(x, y)) : f; if (q) set(x, y, q); } });
    P.oval = (cx, cy, rx, ry, f) => P.each(Math.floor(cx - rx), Math.floor(cy - ry), Math.ceil(cx + rx), Math.ceil(cy + ry), (x, y, o) => { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); return d <= 1 ? (typeof f === 'function' ? f(x, y, d, o) : f) : null; });
    // lines of characters. A space leaves what is there; o.c a colour or (ch, i, j) -> colour; o.b the same for the ground
    P.art = (x, y, lines, o) => P.when(() => lines.forEach((row, j) => Array.from(row).forEach((ch, i) => { if (ch === ' ') return; const v = (q) => (typeof q === 'function' ? q(ch, i, j) : q), s = { g: ch === '~' && o.solid ? ' ' : ch, c: v(o.c) }; if (o.k) s.k = o.k; const b = v(o.b); if (b) s.b = b; P.set(x + i, y + j, s); })));
    // what the solid things in a rectangle are: a kind of their own, with their own words. Say it after they're painted
    P.named = (x0, y0, x1, y1, id, name, desc, o) => { KIND[id] = Object.assign({ tile: '^', name, desc }, o); P.when(() => { let n = 0; P.each(x0, y0, x1, y1, (x, y, q) => (q && q.k === 'solid' ? (n++, { k: id }) : null)); if (!n) throw new Error('[lich] nothing solid there to be called ' + name); }); };
    P.rows = (kinds) => {   // kinds: what each kind of ground was when the room was registered (some are named again by a later room)
      dry();
      const legend = {}, keys = new Map(), row = []; let n = 0xE000;
      P.key = (q) => { const id = [q.k, q.g, q.c ? hx(q.c) : '', q.b ? hx(q.b) : ''].join('|'); let ch = keys.get(id); if (ch) return ch; if (n > 0xF8FF) throw new Error('[lich] a painting with more than 6400 different cells'); ch = String.fromCharCode(n++); const base = (kinds || KIND)[q.k]; if (!base) throw new Error('[lich] no such kind of ground: ' + q.k); legend[ch] = Object.assign({}, base, { glyph: q.g == null || q.g === ' ' ? '\u00a0' : q.g, color: [q.c ? hx(q.c) : '#6a6470'] }, q.b ? { bg: [hx(q.b)] } : {}); keys.set(id, ch); return ch; };
      for (let y = 0; y < h; y++) { let s = ''; for (let x = 0; x < w; x++) { const q = C[y * w + x]; s += !q || q.k === ' ' ? ' ' : P.key(q); } row.push(s); }
      P.legend = legend; kinds = null; return row;
    };
    if (base) P.each(0, 0, w - 1, h - 1, base);
    return P;
  }
  L.fx = {};   // pictures: lich-fx.js, and the ones that belong to who lives here (lich-life.js, lich-boss.js)
  Object.assign(L, { paint, rgb, mix, dim, hx, ramp, pick });
  // swap one cell of the live zone for a painted one
  L.lay = (z, P, x, y, q) => { const o = P.get(x, y) || {}, ch = P.key(Object.assign({}, o, q)); if (!z._lichKey) z._lichKey = {}; if (!z.def.legend[ch]) z.def.legend[ch] = P.legend[ch]; z.cells[y * z.w + x] = z.resolveTile(ch); };

  // ---------------------------------------------------------------- the graveyard
  // The tower stands at the head of it, drawn from the front against the evening; the ground is seen from above. One axis:
  // gate, avenue, crossing, tower. The cross path ends in the crypt on one side and the double tomb on the other.
  const GW = 240, GH = 90, TX = 120, FOOT = 42, CROSS = { x: 120, y: 64 };
  const STONE = ['#3a3848', '#565268'], EARTH = ['#1e1713', '#201814', '#1c1511'], GRAVEL = ['#35302e', '#3a3432', '#312c2b'], VIOLET = '#b684ff';
  const SKY = [[0, '#110d24'], [0.35, '#24163e'], [0.6, '#4c2856'], [0.82, '#8c4460'], [1, '#d08058']];
  // round masonry: lit from the left, courses of blocks with the joints staggered
  const masonry = (x0, x1, tone = 1) => (x, y) => { const u = (x - x0) / Math.max(1, x1 - x0), lit = 0.5 + 0.75 * Math.exp(-(((u - 0.26) / 0.3) ** 2)) - 0.18 * u, b = dim(mix(STONE[0], STONE[1], hash(x >> 2, y, 5) * 0.35), lit * tone), j = (x + (y & 1) * 4) % 8 === 0; return { k: 'front', g: j ? '│' : hash(x, y, 3) < 0.12 ? '▁' : '_', c: dim(b, j ? 0.55 : 0.68), b }; };
  function cone(P, cx, top, rows, half) {   // a slate roof
    for (let i = 0; i < rows; i++) { const w = Math.round((i + 0.6) / rows * half); for (let x = -w; x <= w; x++) { const u = (x + w) / Math.max(1, 2 * w), lit = 0.5 + 0.8 * Math.exp(-(((u - 0.25) / 0.28) ** 2)); P.set(cx + x, top + i, { k: 'front', g: x === -w ? '╱' : x === w ? '╲' : (x + i) & 1 ? 'ʌ' : ' ', c: dim('#6a76a8', lit), b: dim('#252a48', lit) }); } }
    P.set(cx, top - 1, { k: 'sky', g: '╿', c: '#8a86a0' });
  }
  function merlons(P, x0, x1, y, tone) { for (let x = x0; x <= x1; x++) if ((x - x0) % 5 < 3) P.set(x, y, Object.assign(masonry(x0, x1, tone)(x, y), { g: '▔', c: '#8a86a4' })); }
  function windowAt(P, x, y, w, h, c, lit = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const edge = j === 0 && (i === 0 || i === w - 1); if (edge) continue; P.set(x + i, y + j, { k: 'front', g: w > 2 && i === (w >> 1) ? '│' : j === (h >> 1) ? '─' : ' ', c: dim('#1a1424', 1), b: dim(c, lit * (0.72 + 0.28 * (j / h))) }); } P.each(x - 1, y + h, x + w, y + h, (a, b) => Object.assign(masonry(x - 1, x + w, 1.3)(a, b), { g: '▔', c: '#8a86a4' })); }
  function tower(P) {
    const shaft = (x0, x1, y0, y1, t) => P.each(x0, y0, x1, y1, masonry(x0, x1, t)), corbel = (x0, x1, y, n, t) => { for (let i = 0; i < n; i++) for (let x = x0 + i * 2; x <= x1 - i * 2; x++) if ((x - x0 - i * 2) % 4 < 3 || i === 0) P.set(x, y + i, Object.assign(masonry(x0, x1, t * (0.8 - i * 0.12))(x, y + i), { g: '▄', c: dim('#2a2838', 0.8) })); };
    // behind: the stair turret on the roof, the left bartizan
    shaft(TX + 6, TX + 12, 5, 8, 0.8); cone(P, TX + 9, 2, 3, 4);
    shaft(TX - 26, TX - 18, 7, 13, 0.9); cone(P, TX - 22, 3, 4, 5); corbel(TX - 26, TX - 18, 14, 2, 0.8);
    shaft(TX - 13, TX + 13, 27, FOOT, 0.92);
    shaft(TX - 17, TX + 17, 16, 26, 1); corbel(TX - 17, TX + 17, 27, 2, 1);
    shaft(TX - 24, TX + 24, 8, 14, 1.08); merlons(P, TX - 24, TX + 24, 7, 1.2); corbel(TX - 24, TX + 24, 15, 3, 1.05);
    // the side tower over the plot, on its bracket
    shaft(TX - 24, TX - 16, 19, 27, 0.7);
    shaft(TX - 40, TX - 24, 18, 27, 1); cone(P, TX - 32, 9, 9, 10); corbel(TX - 40, TX - 24, 28, 1, 0.9);
    for (let i = 0; i < 6; i++) P.each(TX - 38 + i * 4, 29 + i, TX - 14, 29 + i, (x, y) => (x < TX - 13 ? Object.assign(masonry(TX - 40, TX - 13, 0.62 - i * 0.03)(x, y), x < TX - 35 + i * 4 ? { g: '╲', c: '#6a667e' } : {}) : null));
    // the other one, higher and on the other side
    shaft(TX + 22, TX + 38, 11, 21, 0.95); cone(P, TX + 30, 2, 9, 10); corbel(TX + 22, TX + 38, 22, 1, 0.8);
    for (let i = 0; i < 4; i++) P.each(TX + 17, 23 + i, TX + 35 - i * 5, 23 + i, (x, y) => Object.assign(masonry(TX + 13, TX + 40, 0.6 - i * 0.04)(x, y), x > TX + 32 - i * 5 ? { g: '╱', c: '#5a566c' } : {}));
    // lights: his at the top, one on each floor under it, and a warm one at the bottom
    for (const x of [-18, -7, 5, 16]) windowAt(P, TX + x, 9, 3, 4, VIOLET);
    for (const x of [-11, -1, 9]) windowAt(P, TX + x, 18, 3, 3, '#6a4aa8', 0.9);
    windowAt(P, TX - 10, 23, 3, 2, '#4a3a78', 0.8); windowAt(P, TX + 8, 23, 3, 2, '#4a3a78', 0.8);
    windowAt(P, TX + 28, 13, 5, 4, VIOLET, 0.8);
    // the broken window: over the plot
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (!(j === 0 && (i === 0 || i === 4))) P.set(TX - 34 + i, 21 + j, { k: 'front', g: i === 0 && j ? '◣' : i === 4 && j > 1 ? '◢' : j === 0 ? '▾' : ' ', c: '#8a8cb0', b: '#0a0912' });
    // the lowest opening, one floor up: a warm window with a hoist beside it
    windowAt(P, TX - 3, 30, 7, 5, '#ffb45c');
    P.each(TX + 5, 29, TX + 15, 29, (x) => ({ k: 'front', g: x === TX + 5 ? '╞' : '═', c: '#b08a5c', b: '#2a1f16' })); P.set(TX + 6, 30, { g: '╱', c: '#b08a5c' }); P.set(TX + 15, 29, { g: 'O', c: '#c8b090' });
    // the front door, walled up by its own steps
    P.each(TX - 6, 37, TX + 6, FOOT, (x, y) => (Math.hypot((x - TX) / 6.6, (y - FOOT) / 5.4) <= 1 ? { k: 'front', g: pick('▒░▓ ', x, y), c: '#4a4658', b: '#13111c' } : null));
    for (let a = 0; a <= 40; a++) { const t = Math.PI * a / 40; P.set(TX + Math.cos(t) * 7, FOOT - Math.sin(t) * 5.6, { k: 'front', g: '▓', c: '#7a7690', b: '#4a4660' }); }
  }
  const YEW = ['   ▲   ', '  ▟█▙  ', ' ▟███▙ ', '▟█████▙', '███████', '▀▀▜█▛▀▀'];
  function yew(P, x, y) { P.art(x - 3, y - 5, YEW, { k: 'solid', c: (ch, i, j) => (j === 5 ? (ch === '█' ? '#5a4636' : '#16281f') : dim(i < 3 ? '#35604e' : i > 4 ? '#1b352e' : '#28493e', 0.8 + j * 0.06)) }); P.each(x - 3, y - 4, x + 3, y, (a, b, o) => (o && o.g === '█' ? { g: pick('▒▓♣█', a, b), b: dim('#1c3a30', a < x ? 1.1 : 0.75) } : null)); }
  function oldYew(P, x, y) {
    P.oval(x, y - 9, 24, 7.6, (a, b, d) => { const n = W.fx.soft(a * 0.3, b * 0.6), e = d + (n - 0.5) * 0.35; if (e > 0.95) return null; const lit = 1.15 - (b - (y - 17)) / 20 - (a - x) / 90 + (n - 0.5) * 0.5; return { k: 'solid', g: pick('▒♣▓♠ ', a, b), c: dim('#3a6a54', lit), b: dim('#1d3a31', lit) }; });
    for (let j = 0; j < 7; j++) { const w = j < 2 ? 3 : j > 4 ? 4 + (j - 5) * 2 : 3; for (let i = -w; i <= w; i++) P.set(x + i, y - 6 + j, { k: 'solid', g: pick('│┃╎|', i + x, j >> 1), c: dim('#7a5a48', 1.1 - (i + w) / (4 * w)), b: dim('#33241c', 1.2 - (i + w) / (3 * w)) }); }
    P.each(x - 1, y - 2, x + 1, y, { k: 'solid', g: '▓', c: '#120c0a', b: '#0c0807' });
  }
  const STONES = [[' ▄█▄ ', '▐═╪═▌'], ['▗▄▄▄▖', '▐ ═ ▌'], [' ▄▄▄ ', '▐═══▌'], ['▟▀▀▀▙', '▐ · ▌']];
  function grave(P, x, y, how) {   // x, y: the middle of the foot of the stone. The mound lies in front of it
    const n = how === 'old' ? 1 : Math.floor(hash(x, y, 2) * STONES.length), t = 0.85 + hash(x, y, 9) * 0.35;
    P.art(x - 2, y - 1, STONES[n], { k: 'solid', c: (ch) => dim('·═╪'.includes(ch) ? '#3c3a4a' : '#8e8aa2', t), b: (ch, i, j) => (j ? dim('#5c586e', t) : ch === '█' || ch === '▀' ? dim('#5c586e', t) : null) });
    P.each(x - 2, y, x + 2, y, (a, b, o) => ({ k: 'solid', b: dim('#5c586e', t), g: o.g, c: o.c }));
    for (let j = 1; j <= 2; j++) for (let i = -2; i <= 2; i++) { const open = how === 'open'; P.set(x + i, y + j, { k: 'earth', g: open && Math.abs(i) < 2 ? (j === 1 ? '▒' : '░') : i === -2 ? '(' : i === 2 ? ')' : pick('.:· ', x + i, y + j), c: open ? '#5a4030' : '#7a5c44', b: open && Math.abs(i) < 2 ? '#0c0908' : '#2c2019' }); }
  }
  const PLOTS = [];   // every grave: { x, y, how }
  function railing(P, x0, x1, y) { P.each(x0, y - 1, x1, y - 1, (x) => ({ k: 'solid', g: x % 8 === 0 ? '♦' : x & 1 ? '╷' : ' ', c: x % 8 === 0 ? '#a8a4c0' : '#7c7a94' })); P.each(x0, y, x1, y, (x) => ({ k: 'solid', g: x % 8 === 0 ? '║' : x & 1 ? '┼' : '─', c: x % 8 === 0 ? '#a8a4c0' : '#7c7a94' })); }
  function sideRail(P, x, y0, y1) { P.each(x, y0, x, y1, (a, y) => ({ k: 'solid', g: y % 4 === 0 ? '♦' : '║', c: y % 4 === 0 ? '#a8a4c0' : '#7c7a94' })); }
  const yard = L.yard = (() => {
    const P = paint(GW, GH, (x, y) => ({ k: 'earth', g: pick(' ..   , ·   ', x, y), c: '#5a4332', b: EARTH[Math.floor(hash(x >> 1, y, 7) * 3)] }));
    // the evening, and the edge of the wood against it
    P.each(0, 0, GW - 1, 25, (x, y) => { const u = Math.min(1, y / 23 + 0.05 * Math.sin(x * 0.05) + (hash(x >> 3, y, 4) - 0.5) * 0.02), glow = Math.exp(-(((x - TX) / 78) ** 2)) * 0.25 * u, c = mix(ramp(SKY, u), '#f0a468', glow), star = y < 12 && hash(x, y, 1) < 0.012; const cl = Math.sin(x * 0.035 + y * 1.9) + Math.sin(x * 0.011 - y * 0.7) > 1.45 && y > 7; return { k: 'sky', g: star ? pick('·.*', x, y) : cl ? '─' : ' ', c: star ? '#d8d0f0' : dim(c, 1.35), b: cl ? dim(c, 1.13) : c }; });
    const line = (x) => 20.5 + 1.6 * Math.sin(x * 0.09) + 1.3 * Math.sin(x * 0.23 + 1) + 1.1 * hash(x >> 1, 3, 3);
    P.each(0, 14, GW - 1, 27, (x, y) => { const t = line(x); return y < Math.floor(t) ? null : { k: 'solid', g: y === Math.floor(t) ? '♠' : pick('♣ ♠  ', x, y), c: y === Math.floor(t) ? '#241c3c' : '#2e284c', b: y === Math.floor(t) ? undefined : '#15112a' }; });
    // the paths: an avenue from the gate to the tower, one across it, a round where they meet
    const gravel = (x, y, edge) => ({ k: 'path', g: edge ? '▪' : pick('· : .  ', x, y), c: edge ? '#7c7484' : '#8a7e76', b: edge ? '#2a2630' : GRAVEL[Math.floor(hash(x, y, 8) * 3)] });
    P.each(TX - 6, 44, TX + 6, GH - 2, (x, y) => gravel(x, y, Math.abs(x - TX) === 6)); P.each(14, CROSS.y - 2, GW - 15, CROSS.y + 2, (x, y) => gravel(x, y, Math.abs(y - CROSS.y) === 2 && Math.abs(x - TX) > 5));
    P.oval(CROSS.x, CROSS.y, 19, 9, (x, y, d) => gravel(x, y, d > 0.9 && Math.abs(x - TX) > 5 && Math.abs(y - CROSS.y) > 1)); P.oval(TX, 47, 26, 6, (x, y, d) => (y > 42 ? gravel(x, y, d > 0.9 && y > 45 && Math.abs(x - TX) > 5) : null));
    P.oval(CROSS.x, CROSS.y, 7, 3.4, (x, y, d) => ({ k: 'path', g: d > 0.75 ? '○' : '·', c: '#8c84a0', b: '#322e3e' }));
    // the rows. Every quarter: two rows of nine, all facing the gate
    for (const y of [50, 57, 73, 81]) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = TX + s * (24 + i * 10), h = hash(x, y, 6), how = h < 0.14 ? 'open' : h < 0.2 ? 'old' : ''; if (y < 60 && i > (s < 0 ? 5 : 5)) continue; PLOTS.push({ x, y, how }); grave(P, x, y, how); }
    // the household's row: fourteen small stones, all alike, with names and no dates, and the last of them half the size
    L.ROW = []; for (let i = 0; i < 14; i++) { const x = 152 + i * 5, y = 39; L.ROW.push({ x, y }); P.art(x - 1, i < 13 ? y - 1 : y, i < 13 ? ['▗▄▖', '▐▬▌'] : ['▄▄'], { k: 'solid', c: (ch) => (ch === '▬' ? '#3c3a4a' : '#9a96b0'), b: (ch, k, j) => (j ? '#5c586e' : null) }); }
    P.each(150, 41, 219, 41, (x) => ({ g: x % 2 ? '·' : '˙', c: '#6a5a4a' }));
    // and across from it the oldest thing here, which was a tree already when the tower was a hole in the ground
    oldYew(P, 44, 44);
    // yews in pairs, all the way up the avenue
    for (const y of [57, 73, 81]) for (const s of [-1, 1]) yew(P, TX + s * 13, y);
    tower(P);
    // the front steps, fallen in
    P.oval(TX, FOOT + 2, 11, 2.6, (x, y, d) => (y > FOOT ? { k: 'void', g: d > 0.8 ? '▄' : pick(' ░ ', x, y), c: d > 0.8 ? '#6e6a80' : '#2a2634', b: d > 0.8 ? '#2a2630' : '#07060a' } : null)); P.art(TX - 7, FOOT + 1, ['▂▃▄▖   ▗▄', '   ▝▀▄▃▂▂▃'], { c: '#7a768e' });
    // railings round it all, with the gate at the foot of the avenue
    railing(P, 4, GW - 5, 28); P.each(TX - 14, 27, TX + 14, 28, (x, y) => masonry(TX - 13, TX + 13, 0.92)(x, y)); sideRail(P, 4, 28, GH - 2); sideRail(P, GW - 5, 28, GH - 2); railing(P, 4, TX - 10, GH - 1); railing(P, TX + 10, GW - 5, GH - 1);
    for (const s of [-1, 1]) P.art(TX + s * 9 - 1, GH - 5, ['▗▄▖', '▐█▌', '▐█▌', '▐█▌', '▐█▌'], { k: 'solid', c: '#7a768e', b: '#3a3848' });
    P.each(TX - 7, GH - 1, TX + 7, GH - 1, { k: 'out', g: '·', c: '#8a86b0', b: '#201c30' }); P.each(0, 28, 3, GH - 1, (x, y) => ({ k: 'solid', g: pick('♣♠♣ ', x, y), c: '#36305c', b: '#15112a' })); P.each(GW - 4, 28, GW - 1, GH - 1, (x, y) => ({ k: 'solid', g: pick('♣♠♣ ', x, y), c: '#36305c', b: '#15112a' }));
    // the plot with no gate, under the broken window
    L.PLOT = { x: 78, y: 35, w: 22, h: 7 }; const q = L.PLOT; P.each(q.x, q.y, q.x + q.w - 1, q.y + q.h - 1, (x, y) => ({ k: 'earth', g: pick('"\',  ', x, y), c: '#5a7a52', b: '#18231a' })); railing(P, q.x - 1, q.x + q.w, q.y - 1); railing(P, q.x - 1, q.x + q.w, q.y + q.h); sideRail(P, q.x - 1, q.y - 1, q.y + q.h); sideRail(P, q.x + q.w, q.y - 1, q.y + q.h);
    P.art(q.x + 8, q.y + 2, [' ▄▄▖_▄ ', '▐███▛▀°', ' ╿╿ ╿╿ '], { k: 'solid', c: '#b4b0c8' });
    // five ladders, all too short. Two still lean where they were tried
    const LAD = [[126, 43, 7, 1, 'HARL is scratched on this ladder. It\'s about nine rungs too short.'], [131, 43, 5, 1, 'A ladder with WENNA scratched on it, and BRING A LONGER ONE underneath.'], [141, 44, 15, 0, 'Two short ladders tied together with a belt, with BASTABLE scratched on both of them.'], [143, 47, 11, 0, 'TIB is scratched on every rung of this ladder.'], [114, 50, 9, 0, 'The shortest of the five ladders, with OSK scratched on it. The scrap of snakeskin caught on the end is only as wide as your arm. The naga must have been a lot smaller then.']];
    LAD.forEach(([x, y, n, up, desc], i) => { KIND['ladder' + i] = { tile: up ? '^' : '_', name: 'a ladder', desc }; for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) if (up) P.set(x - 1 + k, y - j, { k: 'ladder' + i, g: k === 1 ? '═' : k ? '╣' : '╠', c: '#c89a60' }); else if (k < 2) P.set(x + j, y + k, { k: 'ladder' + i, g: k ? (j % 2 ? '╩' : '═') : j % 2 ? '╦' : '═', c: i === 2 && Math.abs(j - 7) < 1 ? '#d85a4a' : '#a87c4c' }); });
    KIND.scrap = { tile: '_', name: 'a scrap of snakeskin', desc: 'A scrap of shed snakeskin caught on the end of the shortest ladder, as thin as paper and as wide as your arm.' }; P.art(122, 50, ['▞▚', '▚▞'], { k: 'scrap', c: '#c8f0e0', b: '#5a8a7c' });
    // the crypt at one end of the cross path, the double tomb at the other
    L.CRYPT = { x: 21, y: 64 };
    P.each(8, 50, 34, 61, (x, y) => masonry(8, 34, 0.85)(x, y)); for (let i = 0; i < 5; i++) P.each(8 + i * 3 - 2, 49 - i, 34 - i * 3 + 2, 49 - i, (x) => ({ k: 'front', g: '▄', c: '#4a4660', b: dim('#3a3850', 1.1 - i * 0.1) }));
    for (const x of [10, 14, 27, 31]) P.each(x, 51, x + 1, 61, (a, b) => ({ k: 'front', g: a === x ? '▐' : '▌', c: '#8a86a0', b: '#565268' })); P.each(17, 54, 25, 61, (x, y) => ({ k: y === 61 ? 'path' : 'wall', g: y === 54 ? '▀' : pick(' ░ ', x, y), c: '#2c2838', b: '#08070c' })); P.art(18, 47, ['─ ─── ─'], { c: '#8a86a0' }); KIND.cryptdoor = { tile: ':', name: 'the crypt', desc: 'Steps going down into the crypt.', onStep: () => W.goto('tw_lichcrypt', 19, 41) }; P.each(18, 60, 24, 61, (x, y) => ({ k: 'cryptdoor', g: '▤', c: '#8a84a0', b: y === 60 ? '#16131e' : '#2c2838' }));
    P.each(204, 53, 232, 61, (x, y) => ({ k: 'solid', g: y === 53 || y === 61 ? '▀' : x === 204 || x === 232 ? '█' : ' ', c: '#6e6a80', b: y === 61 ? '#2a2834' : '#403c4e' }));
    for (const x of [208, 220]) { P.art(x, 54, [' .--. ', '( -- )', ' )  ( ', '/ /\\ \\', '| )( |', '|    |', '\\_/\\_/'].map((s) => s), { c: '#b0acc4' }); }
    // the words for all of it
    P.named(0, 26, GW - 1, 28, 'railing', 'the railings', 'Pointed iron railings, half as tall again as you are.');
    P.each(4, 44, 38, 61, (x, y, o) => (o && o.k === 'front' ? { k: 'solid' } : null)); P.named(4, 44, 38, 61, 'cryptwall', 'the crypt', 'A crypt, half sunk in the ground, with four thick pillars along the front and open steps between them.');
    P.named(204, 53, 232, 61, 'tomb', 'the double tomb', 'A tomb with two stone people lying on it side by side, their hands folded. The writing underneath says HE ASKED US TO WAIT, AND WE DID.');
    P.named(43, 42, 45, 44, 'yewdoor', 'a hollow in the yew', 'A hollow in the trunk of the yew, big enough to stand in. Something in there is humming, all on one note.', { onBump: (z) => L.hollow(z) }); P.named(18, 26, 70, 44, 'yewtree', 'the old yew', 'An old yew tree, wider than the tower. Two headstones and most of a third have grown into the trunk.');
    P.named(q.x + 7, q.y + 1, q.x + 16, q.y + 5, 'lamb', 'a stone lamb', 'A stone lamb, carved fast asleep, with no name on it.'); P.named(q.x - 1, q.y - 2, q.x + q.w, q.y + q.h, 'plotrail', 'the railings', 'Railings that go round all four sides of the plot, with no gate.');
    P.named(215, 38, 219, 39, 'lastsmall', 'the smallest stone', 'The smallest stone, at the end of the row. It\'s half the size of the others.'); P.named(150, 38, 219, 39, 'smallstone', 'a small stone', 'One of fourteen small stones in a row, all alike. The names have been cut and the dates left off.');
    for (const y of [57, 73, 81]) for (const s of [-1, 1]) P.named(TX + s * 13 - 3, y - 5, TX + s * 13 + 3, y, 'yew', 'a clipped yew', 'A yew that\'s been newly clipped to a point.');
    P.named(TX - 11, GH - 6, TX + 11, GH - 1, 'gatepost', 'a gatepost', 'A stone gatepost with a hole in it where the hinge was.'); P.named(0, 28, 4, GH - 1, 'railing', 'the railings', KIND.railing.desc); P.named(GW - 5, 28, GW - 1, GH - 1, 'railing', 'the railings', KIND.railing.desc); P.named(4, GH - 2, GW - 5, GH - 1, 'railing', 'the railings', KIND.railing.desc);
    P.named(0, 45, GW - 1, GH - 3, 'headstone', 'a headstone', 'The name on this headstone has been rubbed off on purpose, and it\'s as smooth as a doorstep.');
    KIND.steps = { tile: '^', air: true, name: 'the front steps', desc: 'The front steps have fallen in, and so has the door. There\'s only a hole here with stone in it.' }; P.each(0, 40, GW - 1, 48, (x, y, o) => (o && o.k === 'void' ? { k: 'steps' } : null));
    return P;
  })();
  L.GRAVES = PLOTS;
  const BACKX = TX, GATE = { x: BACKX, y: GH - 3 }, UP = { x: TX + 15, y: FOOT + 1 };
  L.SPOT = { gate: GATE, hoist: UP };
  const LIGHT = Object.assign({}, TWL.LIGHT, { ambient: 0.8, ambientColor: '#d8c4e8' }), IN = Object.assign({}, TWL.LIGHT, { ambient: 0.62, ambientColor: '#cfc0e6' });
  // everything that goes on in every room: the flames, and the room's own business (L.ROOM_DOES[id] = { enter(z), frame(z, dt) })
  L.ROOM_DOES = {}; L.after = (z, t, fn) => (z._later = z._later || []).push({ at: z.t + t, fn });   // in the room's own time; gone when you leave
  L.frame = (z, dt) => { L.flame.tick(z, dt); if (z._later) { const due = z._later.filter((q) => q.at <= z.t); if (due.length) { z._later = z._later.filter((q) => q.at > z.t); for (const q of due) q.fn(); } } const r = L.ROOM_DOES[z.id]; if (r && r.frame) r.frame(z, dt); };
  const zone = (id, name, P, o) => { const kinds = Object.assign({}, KIND); G.registerZone(G.mapkit.late(Object.assign({ onFrame: (z, dt) => L.frame(z, dt), onEnter: (z) => { const r = L.ROOM_DOES[id]; if (r && r.enter) r.enter(z); }, id, name, scale: 3, map: null, legend: null, entities: [], realm: 'lich', wakes: true }, IN, o), () => { const map = P.rows(kinds); return { map, legend: P.legend }; })); };
  const soft = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  zone('tw_lich', 'the graveyard', yard, Object.assign({}, LIGHT, {
    spawn: GATE, entries: { wood: GATE, hoist: { x: UP.x, y: UP.y + 1 }, crypt: { x: L.CRYPT.x, y: L.CRYPT.y } },
    // near the tower the view looks up, so that all of it is on the screen when you stand at its foot
    camera: (z, x, y) => [0, -Math.max(0, Math.min(21, (W.VIEW_H >> 1) - 7)) * soft((72 - y) / 24)],   // and never so far that you are lost off the bottom of a small window
    round: [[CROSS.x, CROSS.y]],
  }));

  // ---------------------------------------------------------------- the floors: what they have in common
  // Seen from above, with the far wall standing up (you see its face, and what hangs on it). The well goes through all of
  // them, in the middle, and is painted as you'd see it from there: every floor under you a ring, smaller and dimmer, and a
  // birch at the bottom with candles round it. C: the middle of the well.
  const C = L.WELL = { x: 80, y: 38, rx: 23, ry: 12.4 };
  const ell = (x, y, q = C) => Math.hypot((x - q.x) / q.rx, (y - q.y) / q.ry), ang = (x, y, q = C) => { const a = Math.atan2((y - q.y) / q.ry, (x - q.x) / q.rx) * 180 / Math.PI; return (a + 360) % 360; };
  const go = L.go = (P, x0, y0, x1, y1, to, at, q, name, desc) => { const k = 'go:' + to + at.x + ',' + at.y; KIND[k] = { tile: ':', name, desc, onStep: () => W.goto(to, at.x, at.y) }; P.each(x0, y0, x1, y1, (x, y, o) => Object.assign({}, typeof q === 'function' ? q(x, y, o) : q, { k })); };
  // walls round a shape: inside(x, y) says where the floor is. Its top edge gets a face `high` rows tall, painted by face(x, y, j)
  function walls(P, inside, high, face, o = {}) {
    P.when(() => {
    const W0 = P.w, H0 = P.h, top = o.top || '#2c2a38', foot = [];
    for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) if (inside(x, y) && !inside(x, y - 1)) foot.push([x, y]);
    const near = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) if (inside(x + i, y + j)) return true; return false; };
    P.each(0, 0, W0 - 1, H0 - 1, (x, y) => (!inside(x, y) && near(x, y) ? { k: 'wall', g: hash(x, y, 2) < 0.1 ? '·' : ' ', c: dim(top, 1.7), b: dim(top, 0.9 + hash(x >> 2, y, 3) * 0.2) } : null));
    for (const [x, y] of foot) { for (let j = 0; j < high; j++) P.set(x, y - high + j, Object.assign({ k: 'face' }, face(x, y - high + j, j, y))); for (let j = 1; j <= 2; j++) P.set(x, y - high - j, { k: 'face', g: j === 1 ? '▁' : ' ', c: dim(top, 2.4), b: dim(top, 1.1) }); }
    });
  }
  const brick = (x, y, tone, a = '#3a3848', b = '#4c485e') => { const j = (x + (y & 1) * 4) % 8 === 0, q = dim(mix(a, b, hash(x >> 2, y, 5)), tone); return { g: j ? '│' : '_', c: dim(q, 0.62), b: q }; };
  // the well. depth: how many floors are under you
  function wellCell(x, y, depth) {
    const d = ell(x, y), a = ang(x, y), rim = (k) => 1 / (1 + 0.62 * k); let k = 0; while (k < depth && d < rim(k + 1)) k++;
    const fall = Math.pow(0.62, k + (k < depth ? (rim(k) - d) / (rim(k) - rim(k + 1)) * 0.8 : 0)), f = rim(depth), R = d / f;
    if (d < f) {   // the bottom: a red carpet, a ring of candles, and the top of a small tree
      const s = f * C.rx, n = W.fx.soft(x * 1.1 / Math.max(0.6, s / 8), y * 1.9 / Math.max(0.6, s / 8)), glow = dim('#7a3a2c', 0.75 + 0.25 * fall);
      if (R < 0.52 + (n - 0.5) * 0.3) return { k: 'void', g: s < 5 ? '*' : pick('✦*°"·', x, y), c: dim(mix('#c8d89a', '#f4f0c0', n), 0.75 + (0.5 - R) * 0.5), b: dim('#4e5c34', 0.8 + n * 0.4) };
      const c = s > 4 && Math.abs(R - 0.8) < 0.09 && Math.round(a / (s > 8 ? 30 : 45)) * (s > 8 ? 30 : 45) - a < 8 && Math.abs(Math.round(a / (s > 8 ? 30 : 45)) * (s > 8 ? 30 : 45) - a) < (s > 8 ? 5 : 9);
      return { k: 'void', g: c ? 'i' : ' ', c: '#ffe2a0', b: c ? '#a8643a' : R > 0.93 ? '#1c1018' : glow };
    }
    const u = (rim(k) - d) / (rim(k) - rim(k + 1)), edge = u > 0.86, b = edge ? dim('#6a5a80', fall + 0.15) : dim(mix('#38344a', '#1a1826', u), fall + 0.1 + 0.25 * Math.max(0, -Math.sin((a + 40) * Math.PI / 180)) * fall);
    const lamp = edge && (Math.round(a) + k * 20) % 60 < 5 && depth - k < 4;
    return { k: 'void', g: lamp ? '•' : edge ? '─' : (Math.floor(a / 9) + Math.floor(u * 5)) % 2 ? '▏' : '_', c: lamp ? VIOLET : dim(b, 1.35), b };
  }
  // what's left of the stair: treads round the inside of the well, from 0.79 of the way out to the rim. segs: [from, to] in degrees
  function wellIn(P, depth, segs = []) {
    P.oval(C.x, C.y, C.rx, C.ry, (x, y) => wellCell(x, y, depth));
    P.each(C.x - C.rx - 3, Math.floor(C.y - C.ry - 2), C.x + C.rx + 3, Math.ceil(C.y + C.ry + 2), (x, y, o) => { const d = ell(x, y); return d > 1 && d < 1.09 && o && o.k !== 'wall' ? { g: '▪', c: '#8a84a0', b: '#4a465c' } : null; });
    const inSeg = (a) => segs.findIndex(([p, q]) => (p <= q ? a >= p && a <= q : a >= p || a <= q));
    if (segs.length) P.oval(C.x, C.y, C.rx, C.ry, (x, y, d, o) => {
      const e = ell(x, y), a = ang(x, y); if (e < 0.6) return null; const n = e < 0.76 ? -1 : inSeg(a);
      if (n < 0) return e < 0.76 ? { k: 'gap' } : { k: 'gap', b: dim(o.b, 0.62), c: dim(o.c, 0.7) };   // the shaft a little way in can be jumped over too, or the corners couldn't
      const t = Math.floor(a / 5) & 1, up = 0.75 + 0.5 * (n + 1) / segs.length; return { k: 'step', g: e < 0.81 ? '▖' : t ? '▌' : ' ', c: dim('#a8a0bc', up), b: dim(t ? '#6e6880' : '#5c566e', up) };
    });
  }
  // where the last piece of the stair goes on up: at the west side of the well, on every floor that has one
  const stairOn = (P, to, at) => { const k = 'go:' + to + at.x + ',' + at.y; KIND[k] = { tile: ':', name: 'what\'s left of the stair', desc: 'The stair goes on up from here, inside the well.', onStep: () => W.goto(to, at.x, at.y) }; P.each(C.x - C.rx, C.y - 4, C.x - 16, C.y + 4, (x, y, o) => (o.k === 'step' && ell(x, y) > 0.86 ? { k, g: '^', c: '#f0e8ff', b: '#9a90b4' } : null)); };
  const checker = (x, y, a, b, w = 4) => (((x + 400) / w | 0) + ((y + 400) / (w / 2) | 0)) & 1 ? a : b;
  const runner = (P, x0, y0, x1, y1, c = '#6a2434') => P.each(x0, y0, x1, y1, (x, y) => { const e = y === y0 || y === y1; return { k: 'floor', g: e ? '═' : (x + y) % 6 === 0 ? '◆' : ' ', c: e ? '#c8964a' : dim(c, 1.6), b: dim(c, e ? 0.8 : 0.9 + hash(x, y, 1) * 0.1) }; });
  const flame = (P, x, y, stick = 1) => { P.set(x, y, { k: 'candle', g: '*', c: '#ffd890' }); for (let i = 1; i <= stick; i++) P.set(x, y + i, { k: 'candle', g: i === stick ? '╨' : '║', c: '#c8b88c', b: '#4a4048' }); };

  // ---------------------------------------------------------------- 1: the hall by the window
  const HW = 161, HH = 76;
  L.hall = (() => {
    const P = paint(HW, HH), inn = (x, y) => Math.hypot((x - C.x) / 67, (y - C.y) / 32.3) <= 1;
    P.each(0, 0, HW - 1, HH - 1, (x, y) => { if (!inn(x, y)) return null; const b = checker(x, y, '#34303f', '#24212d', 6); return { k: 'floor', g: hash(x, y, 1) < 0.05 ? pick('.,\'', x, y) : ' ', c: '#6a6478', b: dim(b, 0.94 + hash(x, y, 4) * 0.12) }; });
    walls(P, inn, 6, (x, y, j) => (j === 5 ? { g: '▄', c: '#4a3428', b: '#2e2028' } : j === 0 ? { g: '═', c: '#8a6a48', b: '#33243a' } : { g: (x + j * 2) % 6 === 0 ? '♦' : ' ', c: '#54406a', b: x % 6 < 3 ? '#352743' : '#302340' }));
    // the wall across it, from the well to both sides: over there is the stair
    const wall = (y0, y1) => P.each(C.x - 2, y0, C.x + 2, y1, (x, y, o) => (o && o.k !== 'wall' ? { k: 'wall', g: hash(x, y, 2) < 0.1 ? '·' : ' ', c: '#5a5670', b: Math.abs(x - C.x) === 2 ? '#4c485e' : '#2c2a38' } : null));
    wall(6, Math.floor(C.y - C.ry)); wall(Math.ceil(C.y + C.ry), 72);
    wellIn(P, 1);
    // the runner: window, bridge, stair. The bridge is planks
    runner(P, 17, 36, 56, 40); runner(P, 104, 36, 122, 40);
    P.each(56, 37, 104, 39, (x, y) => ({ k: 'plank', g: x % 3 === 0 ? '▏' : hash(x, y, 1) < 0.12 ? '╌' : ' ', c: '#3a2618', b: dim('#7a5638', 0.8 + hash((x / 3) | 0, 3, 2) * 0.35) }));
    for (let x = 56; x <= 104; x += 8) { P.set(x, 36, { g: '╽', c: '#c8a878' }); P.set(x, 40, { g: '╿', c: '#c8a878' }); }
    // the stair up, on the far side: broad steps, lighter as they rise
    P.each(123, 31, 143, 45, (x, y) => { const n = x - 123, r = y === 31 || y === 45; return { k: r ? 'solid' : 'floor', g: r ? (n % 3 ? '═' : '╪') : n % 3 === 0 ? '▌' : ' ', c: r ? '#b08a5c' : dim('#a8a0bc', 0.7 + n / 40), b: r ? '#3a2a20' : Math.abs(y - C.y) <= 2 ? dim('#6a2434', 0.8 + n / 30) : dim('#4a465a', 0.75 + n / 28) }; });
    // the window, with the evening in it, and the light it throws on the floor
    P.each(13, 32, 15, 44, (x, y) => ({ k: 'face', g: y === 38 ? '─' : x === 14 ? '│' : ' ', c: '#4a3040', b: ramp([[0, '#8c4460'], [1, '#e89a58']], (y - 32) / 12) }));
    P.each(16, 30, 46, 46, (x, y, o) => { const u = (x - 16) / 30, w = 5 + u * 3.4; return o && o.k === 'floor' && Math.abs(y - 38) < w ? { b: mix(o.b, '#c87848', 0.34 * (1 - u)) } : null; });
    // the pegs: ten along the wall, and what hangs on them. The good one is his lordship's
    const COATS = L.COATS = [];
    const coat = (x, y, c, long) => P.art(x - 2, y, ['╭─┬─╮', '▟███▙', '█▐█▌█', long ? '█▐·▌█' : ' ███ ', long ? ' ███ ' : '     '], { k: 'face', c: (ch) => (ch === '·' ? '#e8c860' : '─╭╮┬'.includes(ch) ? '#a88a60' : c), b: (ch) => ('▐▌·'.includes(ch) ? dim(c, 0.6) : null) });
    [[34, '#4a5a48'], [42, '#5a4638'], [50, '#28407a', 1], [58, '#54485e'], [66, '#4c4438']].forEach(([x, c, long]) => { const y = Math.ceil(C.y - 32 * Math.sqrt(1 - ((x - C.x) / 67) ** 2)) - 5; COATS.push({ x, y: y + 5 }); coat(x, y, c, long); });
    // the clock: stopped
    const cy = 21; P.art(20, cy - 1, ['┌─────┐', '│ .·. │', '│·─o ·│', '│ ·│· │', '├─────┤', '│  │  │', '│  ●  │', '└─────┘'], { k: 'solid', c: (ch) => (ch === '●' ? '#e8c860' : '.·─o│'.includes(ch) ? '#d8cfb0' : '#a07a50'), b: (ch, i, j) => (j < 4 ? '#3a3040' : '#1c1418') });
    // benches in pairs, and stands with nothing in them
    for (const [x, y] of [[36, 27], [36, 49], [54, 19]]) P.each(x - 5, y, x + 5, y + 1, (a, b) => ({ k: 'solid', g: b === y ? '▀' : a === x - 5 || a === x + 5 ? '╨' : ' ', c: '#8a6442', b: b === y ? '#4a3222' : null }));
    for (const [x, y] of [[108, 24], [108, 52], [126, 27], [126, 49]]) P.art(x - 2, y - 2, [' ,*, ', ' \\|/ ', ' _|_ '], { k: 'solid', c: (ch) => (ch === '*' ? '#ffd890' : '#a89a80') });
    // where callers waited: a table with a book on it, a stand for umbrellas and one for hats, trunks nobody sent for
    P.each(36, 56, 56, 59, (x, y) => ({ k: 'solid', g: y === 56 ? '▀' : y === 59 ? (x === 37 || x === 55 ? '┃' : ' ') : ' ', c: '#b08a5c', b: y === 59 ? null : dim('#5a3c28', 1.1 - (y - 56) * 0.15) })); P.art(43, 57, ['▐≡≡│≡≡▌'], { k: 'solid', c: '#5a4a40', b: '#e0d4b8' }); P.set(52, 57, { g: '¡', c: '#e8e0d0' });
    P.art(28, 52, [' ƒfſ ', '╲███╱', ' ███ '], { k: 'solid', c: (ch) => ('ƒfſ'.includes(ch) ? '#c8a878' : '#6a7a8a') }); P.art(62, 56, [' ▄▟▙▄ ', '  ╲╱  ', '  ││  ', ' ╱┴┴╲ '], { k: 'solid', c: (ch) => ('▄▟▙'.includes(ch) ? '#4a4660' : '#a07a50') });
    for (const [x, y] of [[104, 60], [114, 57], [104, 17], [114, 19]]) P.art(x - 4, y - 1, ['▄▄▄▄▄▄▄▄▄', '█▐██◘██▌█', '▀▀▀▀▀▀▀▀▀'], { k: 'solid', c: (ch) => (ch === '◘' ? '#e8c860' : '▐▌'.includes(ch) ? '#b08a5c' : ch === '▄' ? '#8a6044' : '#5a3c2c'), b: (ch) => ('▐▌◘'.includes(ch) ? '#5a3c2c' : null) });
    go(P, 141, 32, 143, 44, 'tw_lich2', { x: 133, y: 38 }, (x, y, o) => ({ g: '›', c: '#d8d0e8', b: o.b }), 'the stair', 'This stair goes up, and none of its steps are missing.');
    go(P, 16, 37, 16, 39, 'tw_lich', { x: UP.x, y: UP.y + 1 }, { g: '‹', c: '#ffe0b0', b: '#c87848' }, 'the window', 'You came in by this window, and it\'s still open.');
    P.named(20, 20, 26, 27, 'clock', 'a tall clock', 'This clock has stopped at seven minutes to seven. The key is missing from the keyhole in its face.'); for (const [x, y] of [[36, 27], [36, 49], [54, 19]]) P.named(x - 5, y, x + 5, y + 1, 'bench', 'a bench', 'A long bench for visitors to wait on.');
    for (const [x, y] of [[108, 24], [108, 52], [126, 27], [126, 49]]) P.named(x - 2, y - 2, x + 2, y, 'candle', KIND.candle.name, KIND.candle.desc); P.named(36, 56, 56, 59, 'halltable', 'the hall table', 'A long table with a big book open on it, and a pencil on a string.'); P.named(28, 52, 33, 54, 'umbrellas', 'an umbrella stand', 'An umbrella stand with three walking sticks in it, but no umbrella.'); P.named(62, 56, 67, 59, 'armchair', 'a hat stand', 'The only hat on this hat stand is a very large one that\'s been sat on.');
    for (const [x, y] of [[104, 60], [114, 57], [104, 17], [114, 19]]) P.named(x - 4, y - 1, x + 4, y + 1, 'trunk', 'a trunk', 'A trunk, packed, strapped and locked. NOT YET is written on the label.'); P.named(0, 0, HW - 1, HH - 1, 'banister', 'the banister', 'A long oak banister.');
    return P;
  })();
  zone('tw_lich1', 'the hall by the window', L.hall, { round: [[27, 47]], spawn: { x: 19, y: 38 }, entries: { window: { x: 19, y: 38 }, stair: { x: 138, y: 38 } } });

  // ---------------------------------------------------------------- 2: the library
  const SPINES = ['#8a3a3a', '#3a5a7a', '#6a7a3a', '#8a6a3a', '#5a3a6a', '#3a6a5a', '#a88a5a'];
  const shelf = (x, y, j) => (j % 3 === 2 ? { g: '▂', c: '#8a6440', b: '#3a2618' } : { g: hash(x, y, 8) < 0.12 ? '╱' : '▌', c: dim(SPINES[Math.floor(hash(x, y - j % 3, 6) * 7)], 0.95), b: dim(SPINES[Math.floor(hash(x, y - j % 3, 9) * 7)], 0.5) });
  // a tall case from above and in front: 5 wide, 6 high, with a top
  const caseAt = (P, x, y, o = {}) => P.each(x, y, x + 4, y + 5, (a, b) => Object.assign({ k: 'solid' }, b === y ? { g: '▀', c: '#b08a5c', b: '#5a3e28' } : a === x || a === x + 4 ? { g: a === x ? '▌' : '▐', c: '#8a6440', b: '#4a3220' } : shelf(a, b, b - y - 1), o));
  L.CASES = [{ x: 112, y: 14 }, { x: 88, y: 15 }, { x: 64, y: 14 }, { x: 126, y: 51 }, { x: 119, y: 51 }, { x: 112, y: 51 }, { x: 88, y: 55 }, { x: 64, y: 56 }, { x: 13, y: 40 }];
  L.library = (() => {
    const P = paint(HW, HH), side = (x, y) => Math.hypot((x - 15) / 13, (y - 40) / 9) <= 1, inn = (x, y) => Math.hypot((x - C.x) / 62, (y - C.y) / 32.3) <= 1 || side(x, y) || (x > 14 && x < 26 && Math.abs(y - 40) <= 2);
    // the middle has gone: from wall to wall, with three pieces still standing on either side
    const edge = (x, y, s) => x + s * (W.fx.soft(y * 0.45, s * 3 + 5) * 7 + hash(y, s, 2) * 2 - 3), isle = (x, y) => [[93, 18, 8, 6], [69, 18, 8, 6], [93, 59, 8, 6], [69, 59, 8, 6]].some(([a, b, rx, ry]) => Math.max(Math.abs(x - a) / (rx + hash(y, a, 1) * 1.6), Math.abs(y - b) / (ry + hash(x, a, 3) * 0.8)) <= 1);
    const hole = L.hole = (x, y) => x > 26 && edge(x, y, -1) > 49 && edge(x, y, 1) < 111 && !isle(x, y);
    P.each(0, 0, HW - 1, HH - 1, (x, y) => {
      if (!inn(x, y)) return null;
      if (hole(x, y)) { const lip = !hole(x, y - 1), lip2 = !hole(x, y - 2); return { k: 'void', g: lip ? pick('╷│╿|', x, y) : lip2 && hash(x, y, 4) < 0.4 ? '╵' : hash(x, y, 5) < 0.05 ? '·' : ' ', c: lip ? '#7a5a3c' : '#4a4058', b: lip ? '#2a1c14' : dim('#15121e', 1.1 - Math.min(0.5, Math.abs(y - C.y) / 60)) }; }
      const seam = (x + ((y >> 1) % 3) * 7) % 21 === 0; return { k: 'board', g: seam ? '▏' : y & 1 ? '_' : ' ', c: '#3a2618', b: dim(mix('#563b28', '#664832', hash(x / 21 + (y >> 1) * 7 | 0, y >> 1, 3)), 0.86) };
    });
    walls(P, inn, 8, (x, y, j) => (j === 0 ? { g: '▄', c: '#b08a5c', b: '#5a3e28' } : j === 7 ? { g: '▀', c: '#4a3220', b: '#2a1c14' } : x % 14 === 0 ? { g: '┃', c: '#8a6440', b: '#4a3220' } : shelf(x, y, j - 1)));
    // the well, with nothing round it but what's left of the stair
    wellIn(P, 2, [[338, 22], [306, 326], [272, 294], [230, 256], [204, 222], [166, 194]]);
    P.each(101, 36, 113, 40, (x, y, o) => ({ k: 'board', g: x % 3 === 0 ? '▏' : ' ', c: '#3a2618', b: dim('#6e5038', 0.8 + hash(x / 3 | 0, 1, 1) * 0.3) }));
    // cases in rows, on both sides, the way they were
    for (const y of [22, 42]) for (const x of [118, 126]) caseAt(P, x, y); for (const y of [20, 50]) for (const x of [32, 40]) caseAt(P, x, y);
    for (const q of L.CASES) caseAt(P, q.x, q.y);
    // reading desks, two and two, and the stair up at the far side
    for (const [x, y] of [[31, 33], [41, 33], [31, 44], [41, 44]]) P.art(x - 3, y - 1, ['▄▄▄▄▄▄▄', '╿ ▭▬ *╿'], { k: 'solid', c: (ch) => (ch === '*' ? '#ffd890' : ch === '▭' || ch === '▬' ? '#e8dcc0' : '#8a6442'), b: '#3a2618' });
    P.each(30, 12, 46, 16, (x, y, o) => (o && o.k === 'board' ? { k: 'step', g: '▤', c: '#c0b8d0', b: dim('#6e6880', 0.6 + (17 - y) * 0.12) } : null));
    // the porter's bridge: a tongue of stone out over the drop, broken off
    P.each(96, 45, 113, 50, (x, y) => (x > 97 + hash(y, 2, 2) * 4 ? { k: 'step', g: y === 45 || y === 50 ? '═' : (x + (y & 1) * 3) % 6 === 0 ? '│' : ' ', c: '#8a84a0', b: '#4e4a60' } : null));
    // the broken window, at the front of the side tower: over the plot
    P.each(11, 47, 19, 49, (x, y) => ({ k: 'face', g: y === 47 ? pick('▲ ▴ ', x, y) : ' ', c: '#b8c0e0', b: ramp([[0, '#d08058'], [1, '#6a3458']], (y - 47) / 2) }));
    go(P, 34, 12, 44, 13, 'tw_lich3', { x: 12, y: 38 }, (x, y, o) => ({ g: '^', c: '#e8e0f8', b: '#8a84a0' }), 'the stair', 'A narrow stair behind the shelves, with all of its steps.');
    go(P, 136, 36, 138, 40, 'tw_lich1', { x: 138, y: 38 }, (x, y, o) => ({ g: '›', c: '#d8d0e8', b: '#4a4258' }), 'the stair', 'The stair down to the hall.');
    stairOn(P, 'tw_lich3', { x: 54, y: 38 });
    for (const [x, y] of [[31, 33], [41, 33], [31, 44], [41, 44]]) P.named(x - 3, y - 1, x + 3, y, 'desk', 'a reading desk', 'All the books on this desk are open at the same illness.'); P.named(0, 0, P.w - 1, P.h - 1, 'bookcase', 'a bookcase', 'This bookcase is twice as tall as you are and full to the top. It rocks if you lean on it.');
    return P;
  })();
  zone('tw_lich2', 'the library', L.library, { noVault: (z, p) => { const [dx, dy] = W.facing(); for (let k = 1; k < 7; k++) if (z.inside(p.x + dx * k, p.y + dy * k) && z.tileAt(p.x + dx * k, p.y + dy * k).name === 'the railings') return 'The railings are pointed, and they\'re too high to get over with the pole.'; return null; }, spawn: { x: 133, y: 38 }, entries: { stair: { x: 133, y: 38 }, up: { x: 39, y: 16 } } });

  // ---------------------------------------------------------------- 3: the household
  // One long room. Seven beds down each side, each with its shoes in front of it and the thing its owner worked with beside
  // it; the kitchen end, with the range built through the wall; and a door in that wall that is barred on the other side.
  // who lies where: the first seven along the far wall from the left, then the near side from the left. The smallest is last
  L.FOLK = ['footman', 'coachman', 'nurse', 'butler', 'piper', 'gardener', 'maid', 'cook', 'groom', 'laundress', 'clerk', 'lamplighter', 'seamstress', 'sweep'];
  const THING = { footman: ['▭', '#c8c0d8'], coachman: ['ζ', '#b08050'], nurse: ['♠', '#f0f0f8'], butler: ['¡', '#e8c860'], piper: ['♪', '#d8a060'], gardener: ['ψ', '#a8a8b8'], maid: ['¶', '#c8a070'], cook: ['σ', '#d0d0d8'], groom: ['∩', '#a0a0b0'], laundress: ['▚', '#d8d8f0'], clerk: ['✎', '#e8d8a0'], lamplighter: ['¦', '#ffd890'], seamstress: ['✂', '#c8c8d8'], sweep: ['¥', '#8a8a92'] };
  const BLANKET = ['#4a5a7a', '#6a4a4a', '#5a6a5a', '#4a4a66', '#7a5a3a', '#4e6a4a', '#66527a', '#7a4a3a', '#5a5040', '#5a7078', '#4a5668', '#6a6040', '#704a62', '#4a4a4e'];
  L.BEDS = L.FOLK.map((who, i) => ({ who, x: 20 + (i % 7) * 17, y: i < 7 ? 16 : 61, up: i < 7, small: who === 'sweep' }));
  L.household = (() => {
    const P = paint(HW, HH), inn = (x, y) => (x >= 7 && x <= 137 && y >= 14 && y <= 67) || (x >= 145 && x <= 156 && y >= 20 && y <= 56), door = (x, y) => x > 137 && x < 145 && y >= 36 && y <= 40;
    P.each(0, 0, HW - 1, HH - 1, (x, y) => { if (!inn(x, y) && !door(x, y)) return null; if (x > 137) return { k: 'floor', g: hash(x, y, 1) < 0.08 ? '.' : ' ', c: '#6a6478', b: checker(x, y, '#34303f', '#2c2836', 6) }; const seam = (x + ((y >> 1) % 3) * 9) % 27 === 0; return { k: 'board', g: seam ? '▏' : y & 1 ? '_' : ' ', c: '#40302a', b: dim(mix('#54443c', '#62524a', hash(x / 27 + (y >> 1) * 5 | 0, y >> 1, 3)), 0.8) }; });
    walls(P, (x, y) => inn(x, y) || door(x, y), 7, (x, y, j) => { const pane = x < 138 && (x - 20 + 170) % 17 > 6 && (x - 20 + 170) % 17 < 11 && x > 24 && x < 126; if (pane && j > 0 && j < 5) return { g: j === 3 ? '─' : ' ', c: '#4a3a50', b: ramp([[0, '#4c2856'], [1, '#c87858']], j / 5) }; return j === 6 ? { g: '▄', c: '#6a5040', b: '#2a2024' } : { g: x % 4 === 0 ? '╎' : ' ', c: '#6a6252', b: j ? '#4a463c' : '#5a5444' }; });
    wellIn(P, 3, [[340, 20], [304, 330], [272, 294], [230, 256], [204, 222], [166, 194]]); stairOn(P, 'tw_lich4', { x: 24, y: 38 });
    // a balustrade round it, open only at the foot of the stair, on the far side from where you come in: the top step is close, and there's no reaching it from the floor
    P.each(C.x - C.rx - 3, Math.floor(C.y - C.ry - 2), C.x + C.rx + 3, Math.ceil(C.y + C.ry + 2), (x, y, o) => { const d = ell(x, y), a = ang(x, y); return d > 1 && d < 1.13 && o && o.k !== 'wall' && !(a < 17 || a > 343) ? { k: 'solid', g: (Math.round(a) >> 2) % 3 === 0 ? '╿' : '┬', c: '#c0b8d4', b: '#4a4258' } : null; });
    // a strip of carpet down each side of the well, between the rows of shoes
    runner(P, 14, 23, 134, 24, '#3a3a5a'); runner(P, 14, 52, 134, 53, '#3a3a5a');
    for (const [n, q] of L.BEDS.entries()) {
      const w = q.small ? 5 : 9, h = q.small ? 4 : 6, x0 = q.x - (w >> 1), y0 = q.up ? 14 : 67 - h + 1, c = BLANKET[n];
      P.each(x0, y0, x0 + w - 1, y0 + h - 1, (x, y) => { const j = q.up ? y - y0 : y0 + h - 1 - y, i = x - x0, post = i === 0 || i === w - 1; return { k: 'solid', g: j === 0 ? (q.up ? '▀' : '▄') : post ? (i ? '▐' : '▌') : j === 1 ? ' ' : (i + j) % 3 === 0 ? '·' : ' ', c: j === 0 || post ? '#a07a50' : dim(c, 1.5), b: j === 0 ? '#5a3e28' : j === 1 ? '#c8c2d0' : dim(c, j === 2 ? 1.25 : 0.95) }; });
      const hy = q.up ? y0 + 1 : y0 + h - 2; P.art(q.x - 2, hy, q.small ? [' ˘˘ '] : ['(˘‿˘)'], { c: '#5a5468' });
      const sy = q.up ? y0 + h : y0 - 1; P.art(q.x - 1, sy, [q.small ? '··' : '▖▗ '], { k: 'solid', c: '#b08a5c' });
      const t = THING[q.who], tx = q.x + (w >> 1) + 3, ty = q.up ? y0 + 2 : y0 + h - 3; P.each(tx - 1, ty, tx + 1, ty, { k: 'solid', g: ' ', c: '#8a6442', b: '#4a3222' }); P.set(tx, ty, { g: t[0], c: t[1] }); P.each(tx - 1, ty + 1, tx + 1, ty + 1, (x) => ({ k: 'solid', g: x === tx ? ' ' : '╿', c: '#8a6442' }));
    }
    // the range, built through the wall: hearth on this side, hearth on the other, one chimney
    P.each(132, 18, 150, 31, (x, y) => { const m = x >= 134 && x <= 137, n = x >= 145 && x <= 148, fire = (m || n) && y >= 22 && y <= 28; return Object.assign({ k: 'solid' }, brick(x, y, 1.05, '#5a3a34', '#6e4a40'), fire ? { g: m ? pick('^*\'(', x, y) : pick('░ ', x, y), c: m ? '#ffb050' : '#3a3038', b: m ? ramp([[0, '#3a1410'], [1, '#c85a20']], (y - 22) / 6) : '#0c0a10' } : {}, y === 18 ? { g: '▀', c: '#a07a68' } : {}); });
    P.art(126, 20, ['▄▄▄▄▄', '█▒█▒█', '▀▀▀▀▀'], { k: 'solid', c: '#7a7688', b: '#3a3644' }); P.art(125, 27, [' .--. ', '(~~~~)', ' \\__/ '], { k: 'solid', c: (ch) => (ch === '~' ? '#d8a868' : '#a8a4b4'), b: null });
    P.each(116, 34, 130, 42, (x, y) => ({ k: 'solid', g: y === 34 ? '▀' : (x * 3 + y) % 11 === 0 ? pick('°o▭▪', x, y) : ' ', c: y === 34 ? '#b08a5c' : '#d8c8a8', b: '#5a4230' }));   // the long table
    P.each(140, 36, 142, 40, (x, y) => ({ k: x === 142 ? 'barred3' : 'barred', g: x === 141 ? '█' : y & 1 ? '▬' : ' ', c: x === 141 ? '#8a8698' : '#6a4a32', b: '#4a3222' }));
    P.each(147, 44, 155, 54, (x, y) => ({ k: 'step', g: '▤', c: '#c0b8d0', b: dim('#6e6880', 0.6 + (y - 44) * 0.06) })); go(P, 147, 53, 155, 54, 'tw_lich4', { x: 16, y: 38 }, { g: '^', c: '#f0e8ff', b: '#9a90b4' }, 'the back stair', 'The back stair, where the servants used to carry the trays up.');
    P.each(8, 34, 10, 42, (x, y) => ({ k: 'step', g: '▤', c: '#c0b8d0', b: dim('#6e6880', 0.6 + (x - 8) * 0.15) })); go(P, 7, 35, 8, 41, 'tw_lich2', { x: 39, y: 16 }, { g: '‹', c: '#d8d0e8', b: '#4a4258' }, 'the stair', 'The stair down to the library.');
    // the porter's bridge
    P.each(75, 45, 84, 51, (x, y) => (y > 45 + hash(x, 2, 2) * 2 ? { k: 'step', g: x === 75 || x === 84 ? '║' : (x + y * 3) % 6 === 0 ? '│' : ' ', c: '#8a84a0', b: '#4e4a60' } : null));
    P.named(132, 18, 150, 31, 'hearth', 'the hearth', 'There are two fireplaces side by side. The lit one burns violet at the bottom, and the other one has been swept all the way up.'); P.named(126, 20, 130, 22, 'range', 'the range', 'A warm iron range.'); P.named(125, 27, 130, 29, 'pot', 'a pot of soup', 'This soup has been simmering for years, and they just keep topping it up.'); P.named(116, 34, 130, 42, 'longtable', 'the long table', 'The long table is laid for fifteen.');
    P.each(C.x - C.rx - 4, Math.floor(C.y - C.ry - 3), C.x + C.rx + 4, Math.ceil(C.y + C.ry + 3), (x, y, o) => (o && o.k === 'solid' && ell(x, y) < 1.13 ? { k: 'banister' } : null)); P.named(0, 0, P.w - 1, P.h - 1, 'bedside', 'a bed', 'The bed is made. There\'s a small table beside it with one thing on it.');
    return P;
  })();
  zone('tw_lich3', 'the household', L.household, { spawn: { x: 12, y: 38 }, entries: { stair: { x: 12, y: 38 }, back: { x: 151, y: 50 } } });

  // ---------------------------------------------------------------- 4: the cold room
  // Two shafts side by side. In the well hangs the candle wheel; in the other, drawn from the front, two baskets on one beam,
  // with three landings up the side of it.
  const WHEEL = L.WHEEL = { rx: 19, ry: 10 }, D = { x: 60, y: 38, rx: 23, ry: 12.4 }, LAND = L.LANDINGS = [{ y: 19, id: 'brake' }, { y: 33, id: 'chest' }, { y: 47, id: 'pictures' }];
  // the wheel from above: a planked floor in an iron rim, eight spokes under it, twenty candles round the edge
  L.wheelCell = (x, y, c) => { const d = Math.hypot((x - c.x) / WHEEL.rx, (y - c.y) / WHEEL.ry); if (d > 1) return null; const a = Math.atan2((y - c.y) / WHEEL.ry, (x - c.x) / WHEEL.rx), sp = Math.abs(Math.sin(a * 4)) < 0.09 / Math.max(0.25, d), ring = Math.abs(d - 0.52) < 0.05; if (d > 0.9) return { g: '═', c: '#8a86a0', b: '#33303f' }; if (d < 0.13) return { g: '◉', c: '#7e7690', b: '#3a3240' }; return { g: sp ? '▪' : ring ? '∙' : x % 4 === 0 ? '▏' : ' ', c: sp || ring ? '#6a5a5c' : '#4a3626', b: dim('#4a372a', 0.92 + hash(x >> 2, y > c.y ? 1 : 0, 4) * 0.14) }; };
  L.candles = (c) => Array.from({ length: 20 }, (_, i) => { const a = (i + 0.5) / 20 * Math.PI * 2; return { x: Math.round(c.x + Math.cos(a) * WHEEL.rx * 0.95), y: Math.round(c.y + Math.sin(a) * WHEEL.ry * 0.94), i }; });
  L.cold = (() => {
    const P = paint(HW, HH), annex = (x, y) => x >= 108 && x <= 152 && y >= 58 && y <= 68, pass = (x, y) => x >= 82 && x < 109 && y >= 60 && y <= 65, inn = (x, y) => Math.hypot((x - D.x) / 48, (y - D.y) / 31.3) <= 1 || annex(x, y) || pass(x, y);
    P.each(0, 0, HW - 1, HH - 1, (x, y) => { if (!inn(x, y)) return null; const rime = Math.hypot((x - D.x) / 48, (y - D.y) / 31.3), n = W.fx.soft(x * 0.2, y * 0.4), f = Math.max(0, (rime - 0.72) * 2.4) * n, j = (x + ((y >> 1) & 1) * 5) % 10 === 0; return { k: 'floor', g: hash(x, y, 1) < f * 0.35 ? pick('·*˙', x, y) : j ? '▏' : y & 1 ? '_' : ' ', c: hash(x, y, 1) < f * 0.35 ? '#d8ecff' : '#25303e', b: mix(dim('#36445a', 0.8 + hash((x + ((y >> 1) & 1) * 5) / 10 | 0, y >> 1, 3) * 0.25), '#8aa8c8', Math.min(0.5, f * 0.7)) }; });
    walls(P, inn, 7, (x, y, j) => (y > 56 ? brick(x, y, 0.9, '#2c3442', '#3a4558') : j === 1 ? { g: '═', c: '#8a94a8', b: '#222a38' } : Object.assign(brick(x, y, 1, '#2c3848', '#3e4c62'), j === 6 ? { g: '▄', c: '#a8c4dc' } : {})));
    // hooks and chains along the far wall
    for (let x = 28; x <= 92; x += 8) { const y = Math.ceil(D.y - 31.3 * Math.sqrt(1 - ((x - D.x) / 48) ** 2)); for (let j = -5; j < 0; j++) P.set(x, y + j, { g: j === -1 ? 'ʖ' : j & 1 ? '°' : '¦', c: '#a8b4c8' }); }
    // ice in blocks, straw between them, in pairs along the walls
    for (const [x, y] of [[26, 22], [85, 22], [26, 50], [85, 50]]) P.each(x, y, x + 9, y + 4, (a, b) => ({ k: 'solid', g: b === y ? '▀' : a % 5 === 0 ? '│' : b === y + 2 ? '─' : hash(a, b, 1) < 0.2 ? '╱' : ' ', c: '#e0f4ff', b: dim('#7aa4c4', b === y ? 1.15 : 0.95 - (b - y) * 0.08) }));
    for (const [x, y] of [[44, 14], [72, 14], [44, 59], [72, 59]]) P.art(x - 3, y, [' .---. ', '(=====)', '|║│║│║|', '(=====)', ' `---\' '], { k: 'solid', c: '#a07a50', b: '#3a281c' });
    // the well, the wheel in it, and the four chains that hold it
    P.oval(D.x, D.y, D.rx, D.ry, (x, y) => wellCell(x + C.x - D.x, y, 4)); P.each(D.x - D.rx - 3, 22, D.x + D.rx + 3, 53, (x, y, o) => { const d = ell(x, y, D); return d > 1 && d < 1.09 && o.k === 'floor' ? { g: '▪', c: '#9ab0c8', b: '#46566e' } : null; });
    P.oval(D.x, D.y, WHEEL.rx, WHEEL.ry, (x, y) => { const q = L.wheelCell(x, y, D); return q && Object.assign({ k: 'wheel' }, q); }); for (const c of L.candles(D)) P.set(c.x, c.y, { k: 'solid', g: 'i', c: '#d8d0c0', b: '#33303f' });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 9; i++) P.set(D.x + a * (13 - i * 0.6), D.y + b * 7 - i * 0.9 - (b < 0 ? 0 : 0), i ? { g: i & 1 ? '°' : '¦', c: dim('#b8c4d8', 1 - i * 0.05) } : { g: '◎', c: '#d8e0f0' });
    P.each(36, 37, 42, 39, (x) => ({ k: 'plank', g: x % 3 === 0 ? '▏' : ' ', c: '#3a2618', b: '#7a5638' }));
    // the other shaft, from the front
    P.each(108, 5, 152, 57, (x, y) => (x === 108 || x === 152 ? { k: 'wall', g: ' ', c: '#4a5668', b: '#38445a' } : Object.assign({ k: 'shaft' }, brick(x, y, 0.42 + 0.22 * (y / 57), '#2c3442', '#3a4558'))));
    P.each(108, 3, 152, 5, (x, y) => ({ k: 'shaft', g: y === 3 ? '▁' : y === 5 ? '▔' : ' ', c: '#c8a070', b: y === 5 ? null : '#6a4a30' })); P.art(127, 2, [' .-"-. ', '/ \\|/ \\', '|--O--|', '\\ /|\\ /', ' `-.-\' '], { k: 'shaft', c: '#b8bcd0' });
    L.basketArt = ['     /|\\     ', '   .\' | \'.   ', ' .\'   |   \'. ', '(===========)', ' \\#%#%#%#%#/ ', '  \\%#%#%#%/  ']; const basket = (x, y) => { for (let j = 6; j < y - 3; j++) P.set(x, j, { g: j & 1 ? '°' : '¦', c: '#a8b4c8' }); P.art(x - 6, y - 3, ['     /|\\     ', '   .\' | \'.   ', ' .\'   |   \'. ', '(===========)', ' \\#%#%#%#%#/ ', '  \\%#%#%#%/  '], { k: 'solid', c: (ch) => ('#%'.includes(ch) ? '#c89a60' : ch === '=' ? '#e0b878' : '#a8b4c8'), b: (ch) => ('#%=('.includes(ch) ? '#4a3422' : null) }); };
    for (const q of LAND) { P.each(109, q.y, 119, q.y + 3, (x, y) => ({ k: 'floor', g: y === q.y ? '_' : ' ', c: '#25303e', b: dim('#46566e', 1.1 - (y - q.y) * 0.1) })); P.each(109, q.y + 4, 119, q.y + 5, (x, y) => ({ k: 'shaft', g: y === q.y + 4 ? '▀' : x % 3 ? ' ' : '╲', c: '#8aa0b8', b: y === q.y + 4 ? '#2c3442' : null })); P.each(109, q.y - 5, 114, q.y - 1, (x, y) => ({ k: 'solid', g: y === q.y - 5 ? '▄' : x === 109 || x === 114 ? '│' : ' ', c: '#7a8aa0', b: '#0c1018' })); }
    P.art(110, 17, ['─┬─', ' │ ', ' ● '], { k: 'solid', c: '#e0a060' }); P.art(110, 30, ['▄▄▄', '█▪█', '▀▀▀'], { k: 'solid', c: '#c8a060', b: '#4a3422' }); P.each(110, 43, 113, 46, (x, y) => ({ k: 'solid', g: y === 43 ? '▄' : ' ', c: '#c8964a', b: ramp([[0, '#7a3040'], [1, '#a84a4a']], (y - 43) / 3) }));
    go(P, 110, 46, 113, 46, 'tw_lichpics', { x: 12, y: 32 }, { g: '^', c: '#ffd8a0', b: '#a84a4a' }, 'a door', 'A door with a red curtain behind it.');
    // four busts on their plinths, by size
    const BUST = [[1, 132], [2, 137], [3, 143], [4, 149]]; L.BUSTS = BUST.map(([n, x]) => ({ n, x, y: 66 })); for (const [n, x] of BUST) { const a = [['.o.', '▟█▙'], ['.-.', '(")', '▟█▙'], [' .-. ', '(o o)', ' )_( ', '▟███▙'], [' .--. ', '( oo )', ' \\__/ ', ' _||_ ', '▟████▙']][n - 1], w = Math.max(...a.map((q) => q.length)); P.art(x - (w >> 1), 67 - a.length, a, { k: 'solid', c: '#c8d0e0', b: (ch) => ('▟█▙'.includes(ch) ? null : '#4a5568') }); }
    go(P, 13, 35, 14, 41, 'tw_lich3', { x: 151, y: 50 }, { g: '‹', c: '#d8e8f8', b: '#3a4a60' }, 'the stair', 'The stair down to the household.');
    for (const [x, y] of [[26, 22], [85, 22], [26, 50], [85, 50]]) P.named(x, y, x + 9, y + 4, 'iceblock', 'a block of ice', 'A block of blue lake ice, packed in straw. There\'s a very surprised fish in it.'); for (const [x, y] of [[44, 14], [72, 14], [44, 59], [72, 59]]) P.named(x - 3, y, x + 3, y + 4, 'winding', 'a drum of chain', 'A drum with a lot of chain wound round it. The end goes up through the ceiling.'); P.named(120, 50, 150, 63, 'basketwork', 'a basket', 'A wicker basket on a chain, big enough for a side of beef.'); P.named(0, 0, P.w - 1, P.h - 1, 'coldstone', 'cold stone', 'Cold stone with frost on it. There was a face drawn in the frost here, but it\'s been rubbed out.');
    return P;
  })();
  zone('tw_lich4', 'the cold room', L.cold, { round: [[24, 32]], spawn: { x: 17, y: 38 }, entries: { stair: { x: 17, y: 38 }, wheel: { x: 60, y: 41 }, pictures: { x: 111, y: 48 } } });

  // ---------------------------------------------------------------- 5: his room
  // A cross with its corners cut. The wheel in the middle of the floor, four pillars, a window at the end of every arm, and
  // tall niches along the walls you can see: three, four and two. There's a place for a tenth, and it's bare wall.
  const RW = 150, RH = 68, R0 = L.ROOM = { x: 75, y: 39, w: RW, h: RH };
  const inRoom = L.inRoom = (x, y) => { const a = Math.abs(x - R0.x), b = Math.abs(y - R0.y) * 1.86; if (a > 70 || b > 48.5) return false; return (a <= 42 && b <= 48.5 && a + b <= 82) || (b <= 25 && a + b <= 88) || (a + b <= 72); };
  const faceY = (x) => { for (let y = 0; y < RH; y++) if (inRoom(x, y)) return y; return -1; };
  L.NICHES = [16, 28, 40, 52, 62, 88, 98, 110, 122].map((x, i) => ({ x, y: faceY(x), i })); L.TENTH = { x: 134, y: faceY(134) };
  L.PILLARS = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ x: R0.x + a * 33, y: R0.y + b * 15 }));
  const SHEET = ['▗▄███▄▖', '▐ ,-. ▌', '▐(   )▌', '▐/   \\▌', '▐|   |▌', '▐|   |▌', '▐/_._\\▌', '▐▄▄▄▄▄▌'];
  L.niche = (P, q, full = true) => { P.art(q.x - 3, q.y - 8, SHEET, { k: 'face', c: (ch) => ('▗▄█▖▐▌'.includes(ch) ? '#6e6488' : '#d8d4ec'), b: (ch, i, j) => ('▗▄█▖'.includes(ch) && j === 0 ? '#2c2440' : i === 0 || i === 6 ? '#0e0a18' : null) }); P.each(q.x - 2, q.y - 7, q.x + 2, q.y - 2, (x, y, o) => { const j = y - q.y + 7, i = x - q.x; if (!full) return { g: ' ', b: '#0a0712' }; const inside = j === 0 ? Math.abs(i) <= 1 : j < 3 ? Math.abs(i) <= 2 : true; return { b: inside ? dim('#7c7698', 0.8 + 0.3 * (i < 0) - j * 0.03 + ((x + j) % 3 === 0 ? -0.08 : 0)) : '#0e0a18', g: o.g }; }); };
  L.room = (() => {
    const P = paint(RW, RH);
    P.each(0, 0, RW - 1, RH - 1, (x, y) => { if (!inRoom(x, y)) return null; const d = Math.hypot((x - R0.x) / WHEEL.rx, (y - R0.y) / WHEEL.ry), a = Math.atan2((y - R0.y) * 1.9, x - R0.x), inlay = Math.abs(d - 1.45) < 0.045 || Math.abs(d - 2.3) < 0.03, seam = (x + (y % 3) * 11) % 33 === 0; return { k: 'board', g: seam && !inlay ? '▏' : ' ', c: '#1a1018', b: inlay ? '#5a3c2c' : dim(mix('#2c1e2a', '#3a2834', hash((x + (y % 3) * 11) / 33 | 0, y, 3)), 0.95) }; });
    walls(P, inRoom, 9, (x, y, j) => (j === 0 ? { g: '═', c: '#a8763c', b: '#2a1c34' } : j === 8 ? { g: '▄', c: '#4a2e34', b: '#1c121e' } : { g: (x + (j & 1) * 4) % 8 === 0 ? '✦' : ' ', c: '#4a3468', b: x % 16 < 8 ? '#251a38' : '#2a1e40' }), { top: '#2e2740' });
    L.NICHES.forEach((q) => L.niche(P, q)); P.each(L.TENTH.x - 3, L.TENTH.y - 8, L.TENTH.x + 3, L.TENTH.y - 1, (x, y) => ({ g: ' ', b: '#33264a' })); P.art(L.TENTH.x - 3, L.TENTH.y - 4, ['  ▭ ¡  ', '▀▀▀▀▀▀▀'], { c: (ch) => (ch === '▭' ? '#f0e8d0' : ch === '¡' ? '#c8a060' : '#a8763c') });   // a shelf there instead, with a card on it
    // the wheel, flush with the floor
    P.oval(R0.x, R0.y, WHEEL.rx + 1.6, WHEEL.ry + 0.8, (x, y, d) => (d > 0.93 ? { g: '○', c: '#7a7090', b: '#120c18' } : null)); P.oval(R0.x, R0.y, WHEEL.rx, WHEEL.ry, (x, y) => { const q = L.wheelCell(x, y, R0); return q && Object.assign({ k: 'wheel' }, q); });
    // pillars, in the crook of each arm
    for (const q of L.PILLARS) P.art(q.x - 4, q.y - 4, ['▗███████▖', '▝▜█████▛▘', ' ▐█████▌ ', ' ▐█████▌ ', ' ▐█████▌ ', '▗▟█████▙▖', '▝▀▀▀▀▀▀▀▘'], { k: 'face', c: (ch, i, j) => dim('#8a7ea8', (1.15 - i * 0.09) * (j < 2 || j > 4 ? 1.1 : 0.85)), b: (ch, i, j) => ('█'.includes(ch) ? null : j > 1 && j < 5 ? null : null) });
    // the windows: over the far end, and at the ends of the other three arms, with the evening lying on the floor under each
    const pane = (x0, y0, x1, y1) => P.each(x0, y0, x1, y1, (x, y) => { const u = (y - y0) / Math.max(1, y1 - y0), lead = (x - x0) % 4 === 0 || (y - y0) % 3 === 2; return { k: 'pane', g: (x - x0) % 4 === 0 ? '│' : (y - y0) % 3 === 2 ? '─' : ' ', c: '#2a1c34', b: ramp([[0, '#6a3458'], [0.6, '#b8586a'], [1, '#f0a468']], lead ? u * 0.9 : u) }; });
    const n = faceY(R0.x); pane(R0.x - 6, n - 8, R0.x + 6, n - 2); pane(3, 32, 4, 46); pane(145, 32, 146, 46); pane(R0.x - 8, R0.y + 26, R0.x + 8, R0.y + 27);
    L.WINDOWS = [{ x: R0.x, y: n, dx: 0, dy: -1 }, { x: 5, y: R0.y, dx: -1, dy: 0 }, { x: 145, y: R0.y, dx: 1, dy: 0 }, { x: R0.x, y: R0.y + 26, dx: 0, dy: 1 }];
    const glow = (f) => P.each(0, 0, RW - 1, RH - 1, (x, y, o) => { if (!o || (o.k !== 'board' && o.k !== 'wheel')) return null; const k = f(x, y); return k > 0.02 ? { b: mix(o.b, '#d87848', k), c: mix(o.c, '#ffc890', k * 0.6) } : null; });
    glow((x, y) => { const v = (y - n) / 13, w = 6 + v * 5; return v >= 0 && v < 1 && Math.abs(x - R0.x) < w ? 0.42 * (1 - v) * (Math.abs((x - R0.x) / (1 + v * 0.8)) % 4 < 0.6 ? 0.5 : 1) : 0; });
    glow((x, y) => { const v = (y - (R0.y + 26)) / -9, w = 8 + v * 4; return v >= 0 && v < 1 && Math.abs(x - R0.x) < w ? 0.34 * (1 - v) : 0; });
    for (const s of [-1, 1]) glow((x, y) => { const v = (s < 0 ? x - 5 : 145 - x) / 26, w = 7 + v * 3; return v >= 0 && v < 1 && Math.abs(y - R0.y) < w ? 0.38 * (1 - v) * (Math.abs((y - R0.y) / (1 + v * 0.4)) % 3 < 0.5 ? 0.5 : 1) : 0; });
    // what he lives among: books in heaps along the walls, a mantelpiece, a desk nobody has got up from
    for (const [x, y] of [[47, 62], [103, 62], [15, 48], [135, 48]]) P.art(x - 3, y - 1, ['  ▂▃▂  ', '▂▄▆▅▇▃▂'], { k: 'board', c: (ch, i) => dim(SPINES[(x + i) % 7], 1.1) });
    return P;
  })();
  zone('tw_lich5', 'a room at the top', L.room, { camera: (z) => (z._cam ? [z._cam.x, z._cam.y] : [0, 0]), spawn: { x: R0.x, y: R0.y + 6 }, entries: { wheel: { x: R0.x, y: R0.y + 6 } } });

  // ---------------------------------------------------------------- 6: the roof
  // The one place all of it is seen from: the dark on the left, the water in the middle, the snow on the right, the highlands
  // behind them under a cloud, and the castle over the lot with every window lit.
  const VW = 161, VH = 66, HOR = 25;
  L.roof = (() => {
    const P = paint(VW, VH, { k: 'sky' }), fx = W.fx, put = (x, y, q) => P.set(x, y, Object.assign({ k: 'view' }, q));
    P.each(0, 0, VW - 1, 46, (x, y) => { const u = Math.min(1, y / (HOR + 3) + 0.03 * Math.sin(x * 0.06)), c = mix(ramp(SKY, u), '#f8b070', 0.35 * u * Math.exp(-(((x - 80) / 46) ** 2))), star = y < 12 && hash(x, y, 1) < 0.016; return { k: 'sky', g: star ? pick('·.*', x, y) : ' ', c: '#d8d0f0', b: c }; });
    // the crag and the castle on it
    const crag = (x) => 14 + Math.pow(Math.abs(x - 84) / 21, 1.5) * 9 + fx.soft(x * 0.5, 2) * 2.4;
    P.each(48, 8, 122, HOR + 2, (x, y) => (y >= crag(x) ? { k: 'view', g: pick('╱╲   ', x, y), c: '#5a3e5e', b: dim(mix('#4a2e50', '#7a4a60', fx.soft(x * 0.35, y * 0.5)), 1 - (x - 84) / 140) } : null));
    const keep = (x0, x1, y0, y1, t) => P.each(x0, y0, x1, y1, (x, y) => ({ k: 'view', g: y === y0 ? '▀' : ' ', c: '#a88aa0', b: y === y0 ? null : dim('#6e4c6c', t * (1.12 - (x - x0) / (x1 - x0 + 1) * 0.35)) })), spire = (x, y, h, w) => { for (let j = 0; j < h; j++) { const q = Math.round((j + 0.5) / h * w); for (let i = -q; i <= q; i++) put(x + i, y + j, { g: ' ', b: dim('#3e3052', 1.15 - (i + q) / (4 * q + 1)) }); } put(x, y - 1, { g: '╿', c: '#c8a8b8' }); };
    keep(68, 100, 11, 16, 1); keep(74, 94, 7, 11, 1.05); keep(70, 74, 6, 13, 1.1); keep(94, 98, 5, 13, 0.95); keep(81, 88, 3, 9, 1.1); spire(72, 3, 3, 3); spire(96, 2, 3, 3); spire(84, 0 + 1, 2, 4);
    for (let y = 4; y <= 15; y++) for (let x = 69; x <= 99; x++) { const o = P.get(x, y); if (o && o.k === 'view' && o.g === ' ' && x % 2 === 0 && y % 2 === 0 && o.b && hash(x, y, 3) < 0.85) P.set(x, y, { g: '▪', c: '#ffd070' }); }
    P.each(80, 14, 88, 16, (x, y) => ({ k: 'view', g: y === 14 ? '▄' : ' ', c: '#ffd070', b: y === 14 ? null : '#f0a040' }));
    // the highlands: long backs of moor, and the cloud lying on them
    const ridge = (x, a, b, c) => a + b * Math.sin(x * 0.045 + c) + 2 * fx.soft(x * 0.16, c);
    P.each(0, 14, VW - 1, 30, (x, y) => (y >= Math.min(22, ridge(x, 18.5, 2.2, 1)) && !(Math.abs(x - 84) < 30 && y < Math.min(22, crag(x))) ? { k: 'view', g: pick('   ˷ ', x, y), c: '#7a5a78', b: dim(mix('#543a5c', '#6e4a62', fx.soft(x * 0.12, y * 0.6)), 0.9) } : null));
    P.each(0, 15, VW - 1, 24, (x, y) => { const mid = 20.5 + 1.2 * Math.sin(x * 0.07), top = mid - 1 - 3.6 * Math.abs(Math.sin(x * 0.115 + 0.8 * Math.sin(x * 0.03))) * (0.5 + fx.soft(x * 0.08, 4)), low = mid + 0.6 + 1.6 * fx.soft(x * 0.13, 8), by = Math.abs(x - 84) < 24 ? 3.4 * (1 - Math.abs(x - 84) / 24) : 0; if (y < top + by || y > low + by * 0.4) return null; const u = (y - top - by) / Math.max(1, low - top - by), n = fx.soft(x * 0.22, y * 0.8); return { k: 'view', g: u < 0.2 && n > 0.5 ? '˷' : ' ', c: '#fff0e0', b: dim(ramp([[0, '#f6d2c0'], [0.45, '#d89aa0'], [1, '#8a5a80']], u), 0.92 + n * 0.16) }; });
    // the wood below, near to far, and the three places in it
    P.each(0, HOR, VW - 1, 46, (x, y) => { const t = (y - HOR) / 20, n = fx.soft(x * 0.35, y * 0.9); return y >= HOR + Math.round(fx.soft(x * 0.2, 9) * 1.6) ? { k: 'view', g: hash(x, y, 1) < 0.2 + t * 0.25 ? pick(t > 0.5 ? '♣♠' : '˄‸', x, y) : ' ', c: dim('#5a4a86', 0.8 + n * 0.5), b: dim(mix('#33284e', '#1c1834', t), 0.8 + n * 0.45) } : null; });
    P.oval(27, 33, 27, 8, (x, y, d) => (d + fx.soft(x * 0.3, y * 0.7) * 0.4 < 1.05 ? { k: 'view', g: hash(x, y, 2) < 0.16 ? '♠' : ' ', c: '#1c1828', b: dim('#0a0810', 1 + (1 - d) * 0.2) } : null));   // the dark, with one shape higher than the trees
    P.each(24, 24, 28, 32, (x, y) => ({ k: 'view', g: y === 24 ? (x & 1 ? '▄' : ' ') : x === 24 || x === 28 ? '▏' : ' ', c: '#2e2838', b: y === 24 ? null : '#14101c' })); P.set(26, 27, { g: '•', c: '#d84a3a' });
    P.oval(80, 34, 25, 6, (x, y, d) => { const n = fx.soft(x * 0.16, y * 1.3); return d + n * 0.35 < 1 ? { k: 'view', g: n > 0.62 ? '─' : hash(x, y, 2) < 0.1 ? '♣' : ' ', c: n > 0.62 ? '#d8a890' : '#3e4e44', b: n > 0.5 ? mix('#7a5668', '#c88a7a', (n - 0.5) * 1.6) : '#28302e' } : null; });   // the water
    P.oval(88, 32.5, 9, 1.8, (x, y, d) => (d < 0.95 ? { k: 'view', g: pick('^* ˄ ', x, y), c: '#ffb060', b: mix('#8a2a1c', '#d85a28', 1 - d) } : null)); for (const [x, h] of [[84, 6], [93, 5]]) for (let j = 0; j < h; j++) put(x + Math.round(Math.sin(j) * 0.8) + (j >> 1), 31 - j, { g: '░', c: '#7a4a52' });
    P.oval(134, 32.5, 25, 7.5, (x, y, d) => { const n = fx.soft(x * 0.14, y * 0.6); return d + n * 0.3 < 1.05 ? { k: 'view', g: hash(x, y, 2) < 0.07 ? '♠' : n > 0.72 ? '˷' : ' ', c: hash(x, y, 2) < 0.07 ? '#5a6a8a' : '#ffffff', b: mix('#8a98c0', '#e4e0f4', n * 0.75 + (1 - (y - 25) / 16) * 0.35) } : null; });   // the snow, and something sharp standing in it
    for (const [x, y, h] of [[137, 23, 9], [133, 26, 6], [141, 25, 7]]) for (let j = 0; j < h; j++) { const w = j < h / 2 ? 0 : 1; for (let i = -w; i <= w; i++) put(x + i, y + j, { g: i ? ' ' : '│', c: '#ffffff', b: i <= 0 ? '#a8d0ee' : '#7aa0cc' }); }
    // the parapet, and the leads
    P.each(0, 41, VW - 1, 46, (x, y) => { const m = (x + 4) % 14 < 9; return y < 44 && !m ? null : Object.assign({ k: 'solid' }, brick(x, y, 1.15, '#4a465c', '#5e5872'), y === 41 || (y === 44 && !m) ? { g: '▔', c: '#c8a8b8', b: '#6a6480' } : {}); });
    P.each(0, 47, VW - 1, VH - 1, (x, y) => ({ k: 'leads', g: x % 10 === 0 ? '▏' : (y + ((x / 10 | 0) & 1) * 2) % 5 === 0 ? '_' : ' ', c: '#23202e', b: dim('#3c394c', 0.86 + hash(x / 10 | 0, (y + ((x / 10 | 0) & 1) * 2) / 5 | 0, 2) * 0.25) }));
    const H = L.ROOFWHEEL = { x: 80, y: 57 }; P.oval(H.x, H.y, WHEEL.rx + 1.8, 7.8, (x, y, d) => (d > 0.9 ? { g: '○', c: '#8a84a0', b: '#15121e' } : null)); P.oval(H.x, H.y, WHEEL.rx, 7, (x, y) => { const q = L.wheelCell(x, H.y + (y - H.y) * WHEEL.ry / 7, H); return q && Object.assign({ k: 'wheel' }, q); });
    P.art(20, 47, ['   ╱▔╲   ', '  ╱ʌ ʌ╲  ', ' ╱ʌ ʌ ʌ╲ ', '╱ʌ_ʌ_ʌ_ʌ╲', '▐▌ ▄▄▄ ▐▌', '▐▌▐   ▌▐▌', '▐▌▐   ▌▐▌'], { k: 'solid', c: (ch) => ('ʌ╱╲▔'.includes(ch) ? '#8a96d0' : '#8a84a0'), b: (ch, i, j) => (j < 4 ? '#2a3054' : null) });
    P.art(134, 46, ['     __', ' ___/ /', '(o__ /·', '  /|\\  ', ' / | \\ '], { k: 'solid', c: (ch) => ('_()/o·'.includes(ch) ? '#d8b070' : '#8a7a60') });
    P.each(0, VH - 2, VW - 1, VH - 1, (x, y) => Object.assign({ k: 'solid' }, brick(x, y, 0.8, '#4a465c', '#5e5872'), y === VH - 2 ? { g: '▀', c: '#8a84a0' } : {})); P.named(20, 47, 28, 53, 'turret', 'a small turret', 'The door of this turret has been bricked up from the inside.'); P.named(134, 46, 140, 50, 'glass', 'a brass telescope', 'A brass telescope, pointed at the castle, with a stool behind it.'); P.named(0, 0, P.w - 1, P.h - 1, 'parapet', 'the parapet', 'The parapet comes up to your chest.');
    return P;
  })();
  zone('tw_lich6', 'the roof', L.roof, { spawn: { x: 80, y: 60 }, entries: { wheel: { x: 80, y: 60 }, wall: { x: 80, y: 48 } }, ambient: 0.85 });

  // ---------------------------------------------------------------- 0: the birch room, at the foot of the well
  const BW = 133, BH = 62, B0 = L.BIRCH = { x: 66, y: 34 };
  L.birch = (() => {
    const P = paint(BW, BH), inn = (x, y) => Math.hypot((x - B0.x) / 45, (y - B0.y) / 23.3) <= 1 || (x >= 8 && x < 26 && Math.abs(y - B0.y) <= 2), gold = '#c8964a', fx = W.fx;
    P.each(0, 0, BW - 1, BH - 1, (x, y) => { if (!inn(x, y)) return null; const d = Math.hypot((x - B0.x) / 45, (y - B0.y) / 23.3), a = Math.atan2((y - B0.y) * 1.93, x - B0.x), hem = Math.abs(d - 0.72) < 0.02 || Math.abs(d - 0.34) < 0.02, vine = Math.abs(d - (0.53 + 0.06 * Math.sin(a * 12))) < 0.022; if (d < 0.74 && d > 0.32) return { k: 'carpet', g: hem ? '▪' : vine ? '∙' : ' ', c: hem || vine ? gold : '#8a3a4a', b: dim('#6e2432', 0.92 + hash(x, y, 1) * 0.12) }; const b = checker(x, y, '#3a3444', '#2a2632', 6); return { k: 'floor', g: hash(x, y, 1) < 0.05 ? '·' : ' ', c: '#6a6478', b: mix(b, '#c8a8d8', Math.max(0, 0.2 * (1 - d / 0.34))) }; });
    walls(P, inn, 7, (x, y, j) => (j === 6 ? { g: '▄', c: '#5a5068', b: '#221e2c' } : Object.assign(brick(x, y, 0.8, '#332f42', '#454058'), Math.abs(x - B0.x) > 6 && (x + 2) % 14 < 5 && j > 0 ? { g: (x + 2) % 14 === 0 ? '▌' : (x + 2) % 14 === 4 ? '▐' : ' ', c: '#7a7090', b: '#1c1826' } : {})));
    // the tree. White, in a stone tub, no taller than a cottage, with more leaves on it than it can have grown down here
    P.each(B0.x - 24, B0.y - 24, B0.x + 24, B0.y - 4, (x, y) => { const e = Math.hypot((x - B0.x) / 21, (y - (B0.y - 14)) / 8.6), n = fx.soft(x * 0.33, y * 0.7), q = e + (n - 0.5) * 0.55; if (q > 0.98) return null; const lit = 1.16 - (y - (B0.y - 22)) / 34 - (x - B0.x) / 110 + (n - 0.5) * 0.55, hole = q > 0.5 && fx.soft(x * 0.5 + 9, y + 3) > 0.7; return hole ? null : { k: 'leaf', g: pick('✦♦•°"*,', x, y), c: dim(mix('#c0cc88', '#fff4c0', n), lit), b: dim(mix('#5c6a34', '#8a8a44', n), lit * 0.82) }; });
    const trunk = [[0, -5, 1], [0, -4, 1], [0, -3, 1], [0, -2, 2], [0, -1, 2], [0, 0, 2]]; for (const [i, j, w] of trunk) for (let k = -w; k <= w; k++) P.set(B0.x + i + k, B0.y + j, { k: 'solid', g: hash(B0.x + k, j, 4) < 0.35 ? '▬' : ' ', c: '#2c2830', b: dim('#e8e4e0', 1 - (k + w) * 0.07) }); for (const [i, j, g] of [[-3, -6, '╲'], [-5, -7, '╲'], [3, -6, '╱'], [5, -7, '╱'], [-2, -5, '╲'], [2, -5, '╱'], [0, -7, '│'], [0, -6, '│'], [-8, -9, '╲'], [8, -9, '╱']]) P.set(B0.x + i, B0.y + j, { k: 'solid', g, c: '#f4f0ec' });
    P.each(B0.x - 7, B0.y + 1, B0.x + 7, B0.y + 4, (x, y) => ({ k: 'solid', g: y === B0.y + 1 ? '▀' : (x - B0.x + 7) % 5 === 2 && y === B0.y + 3 ? '◊' : ' ', c: y === B0.y + 1 ? '#c0b8d0' : '#a49cb8', b: y === B0.y + 1 ? '#3a2c24' : dim('#6a6480', 1.1 - (x - B0.x + 7) * 0.03) }));
    // candles round it, and leaves on the carpet
    L.BIRCHCANDLES = Array.from({ length: 12 }, (_, i) => { const a = (i + 0.5) / 12 * Math.PI * 2; return { x: Math.round(B0.x + Math.cos(a) * 24), y: Math.round(B0.y + 2 + Math.sin(a) * 10.5) }; }); for (const c of L.BIRCHCANDLES) { P.set(c.x, c.y, { k: 'solid', g: '┃', c: '#f0e8d8' }); P.set(c.x, c.y - 1, { k: 'solid', g: '*', c: '#ffd890' }); P.set(c.x, c.y + 1, { k: 'solid', g: '┴', c: '#c8964a' }); }
    for (let i = 0; i < 60; i++) { const a = hash(i, 1, 1) * 6.28, d = 0.3 + hash(i, 2, 1) * 0.5, x = B0.x + Math.cos(a) * 45 * d, y = B0.y + Math.sin(a) * 23 * d, o = P.get(Math.round(x), Math.round(y)); if (o && (o.k === 'carpet' || o.k === 'floor')) P.set(x, y, { g: pick('•,\'', i, 3), c: '#d8c878' }); }
    P.each(8, B0.y - 2, 9, B0.y + 2, { k: 'floor', g: ' ', b: '#1c1826' }); go(P, 8, B0.y - 2, 9, B0.y + 2, 'tw_lichcrypt', { x: 118, y: 26 }, { g: '‹', c: '#c8c0d8', b: '#2a2632' }, 'a low door', 'You\'d have to stoop to get through this door. There\'s a bar on this side of it.'); P.named(B0.x - 7, B0.y + 1, B0.x + 7, B0.y + 4, 'tub', 'a stone tub', 'The tree is planted in this stone tub, and it\'s been watered today.'); P.named(B0.x - 3, B0.y - 5, B0.x + 3, B0.y, 'birchtree', 'a white birch', 'A white birch with gold leaves, and a branch low enough to reach. When a leaf falls off, it doesn\'t stay on the floor for long.'); P.named(0, 0, P.w - 1, P.h - 1, 'candle', KIND.candle.name, KIND.candle.desc);
    return P;
  })();
  zone('tw_lich0', 'the foot of the well', L.birch, { spawn: { x: 40, y: 34 }, entries: { fall: { x: 66, y: 41 }, door: { x: 13, y: 34 } } });

  // ---------------------------------------------------------------- the crypt
  L.crypt = (() => {
    const w = 133, h = 50, P = paint(w, h), M = { x: 74, y: 26 }, inn = (x, y) => (x >= 12 && x <= 122 && Math.abs(y - 26) <= 6) || Math.hypot((x - M.x) / 26, (y - M.y) / 14.3) <= 1 || (x >= 14 && x <= 24 && y > 26 && y < 45);
    P.each(0, 0, w - 1, h - 1, (x, y) => (inn(x, y) ? { k: 'floor', g: (x + (y % 2) * 6) % 12 === 0 ? '▏' : y & 1 ? '_' : hash(x, y, 1) < 0.04 ? '·' : ' ', c: '#1c1a26', b: dim('#383548', 0.82 + hash((x + (y % 2) * 6) / 12 | 0, y, 2) * 0.22) } : null));
    walls(P, inn, 7, (x, y, j) => { const n = (x - 14) % 11, arch = Math.abs(x - M.x) > 26 && x < 122 && n > 1 && n < 10 && j > 0 && j < 6 && !(j === 1 && (n === 2 || n === 9)); return arch ? (j === 5 ? { g: ' ', c: '#8a84a0', b: '#6a6580' } : j === 4 ? { g: n === 3 ? '(' : n === 8 ? ')' : '▄', c: '#8a84a0', b: '#0e0c14' } : { g: ' ', b: '#0e0c14' }) : brick(x, y, 0.95, '#34313f', '#474356'); });
    // the round grave, open and empty, with its lid beside it
    KIND.roundgrave = { tile: '^', air: true, name: 'a round grave', desc: 'A round grave with nothing in it. There\'s a name cut round the rim, and a place left for the date.' }; P.oval(M.x, M.y, 11.3, 5.3, (x, y, d) => ({ k: 'roundgrave', g: d > 0.8 ? '▓' : ' ', c: '#8e88a6', b: d > 0.8 ? '#5c576e' : y < M.y - 1 ? '#1a1722' : '#07060a' })); P.oval(M.x + 14, M.y + 8, 6.3, 2.4, (x, y, d) => ({ k: 'solid', g: d > 0.75 ? '▪' : '~', c: '#a8a2bc', b: '#6a657c' }));
    for (const s of [-1, 1]) for (const x of [M.x - 30, M.x + 30]) flame(P, x, M.y + s * 5 - 1, 2);
    go(P, 15, 43, 23, 44, 'tw_lich', { x: L.CRYPT.x, y: L.CRYPT.y }, { g: '‹', c: '#c8c0d8', b: '#4a465c' }, 'the steps', 'The steps up to the graveyard.');
    P.named(M.x + 6, M.y + 5, M.x + 21, M.y + 11, 'gravelid', 'a stone lid', 'The lid of the round grave has been used as a desk. There are inkstains on it, and a sum that comes out at fourteen.');
    P.each(121, 23, 122, 29, (x) => ({ k: 'barred', g: x === 121 ? '█' : ' ', c: '#6a4a32', b: '#4a3222' })); return P;
  })();
  zone('tw_lichcrypt', 'the crypt', L.crypt, { spawn: { x: 19, y: 41 }, entries: { yard: { x: 19, y: 41 }, birch: { x: 118, y: 26 } } });

  // ---------------------------------------------------------------- the room of paintings
  L.pics = (() => {
    const w = 171, h = 47, P = paint(w, h), inn = (x, y) => x >= 8 && x <= 162 && y >= 27 && y <= 42;
    P.each(0, 0, w - 1, h - 1, (x, y) => (inn(x, y) ? { k: 'board', g: (x + (y >> 1) % 2 * 9) % 18 === 0 ? '▏' : y & 1 ? '_' : ' ', c: '#2c1c18', b: dim('#583c30', 0.82 + hash((x + (y >> 1) % 2 * 9) / 18 | 0, y >> 1, 2) * 0.24) } : null));
    walls(P, inn, 23, (x, y, j) => (j > 20 ? { g: j === 21 ? '▄' : ' ', c: '#c8964a', b: '#3a2018' } : { g: (x + (j & 1) * 3) % 6 === 0 ? '♦' : ' ', c: '#8a3a44', b: x % 12 < 6 ? '#5a202c' : '#521c28' }));
    runner(P, 12, 34, 158, 37, '#4a3a5a');
    const frame = (x, y, a, b, f) => { P.each(x - 1, y - 1, x + a, y + b, (X, Y) => ({ k: 'pane', g: Y === y - 1 ? '▄' : Y === y + b ? '▀' : X === x - 1 ? '▐' : '▌', c: '#d8a858', b: '#7a5628' })); P.each(x, y, x + a - 1, y + b - 1, (X, Y) => Object.assign({ k: 'pane' }, f(X - x, Y - y))); P.each(x + (a >> 1) - 4, y + b + 1, x + (a >> 1) + 4, y + b + 1, { k: 'pane', g: '▬', c: '#e8c878', b: '#5a202c' }); };
    const Y0 = 7, A = 27, B = 13;
    // his room, small, with its niches: count them
    frame(13, Y0, A, B, (x, y) => { const n = y < 7 && y > 1 && x > 1 && x < 25; if (n && (x < 13 ? (x - 2) % 2 === 0 && x < 12 : (x - 15) % 2 === 0 && x > 14)) return { g: '▮', c: '#d8d4ec', b: '#251a38' }; if (Math.abs(x - 13) < 1.5 && y > 1 && y < 6) return { g: ' ', b: '#e08a60' }; if (y < 8) return { g: ' ', b: '#251a38' }; const d = Math.hypot((x - 13) / 7, (y - 10) / 2); return d < 1 ? { g: d > 0.7 ? 'i' : ' ', c: '#ffd890', b: '#6a4a34' } : { g: ' ', b: '#33232f' }; });
    // the household, all fourteen in a row, and somebody standing behind them
    frame(45, Y0, A, B, (x, y) => { const i = (x - 1) >> 1, c = BLANKET[i % 14], tall = i === 13 ? 9 : 7; if (x > 0 && x < 27 && (x - 1) % 2 === 0 && i < 13) { if (y === tall) return { g: 'o', c: '#e8d0b8', b: '#3a3a30' }; if (y > tall && y < 11) return { g: '█', c, b: '#3a3a30' }; } if (x === 13 && y === 4) return { g: 'O', c: '#f0e0d0', b: '#4a4a3c' }; if (Math.abs(x - 13) < 2 && y > 4 && y < 7) return { g: ' ', b: '#2a2438' }; if (x === 26 && y === 9) return { g: 'o', c: '#e8d0b8', b: '#3a3a30' }; if (x === 26 && y === 10) return { g: '█', c: '#4a4a4e', b: '#3a3a30' }; return { g: ' ', b: y > 10 ? '#5a4a30' : y > 6 ? '#3a3a30' : '#4a4a3c' }; });
    // the tower, when it had a front door
    frame(77, Y0, A, B, (x, y) => { const d = Math.abs(x - 13), t = y > 1 && ((y < 5 && d < 6) || (y >= 5 && d < 4)); if (t) return y > 8 && d < 2 ? { g: ' ', b: '#a86a3a' } : (y === 3 || y === 6) && (x === 11 || x === 15) ? { g: '▪', c: '#ffe0a0', b: '#7a7690' } : { g: y === 2 ? '▀' : ' ', c: '#a8a4b8', b: '#7a7690' }; if (y > 10) return { g: d < 2 ? ':' : '"', c: d < 2 ? '#d8c8a8' : '#8ac070', b: d < 2 ? '#8a7a60' : '#4a7a40' }; return { g: hash(x, y, 1) < 0.06 ? '~' : ' ', c: '#ffffff', b: mix('#6aa0d8', '#b8d8f0', y / 10) }; });
    // a very small tree in a very large tub
    frame(109, Y0, A, B, (x, y) => { const d = Math.hypot((x - 13) / 3, (y - 5) / 1.8); if (d < 1) return { g: '•', c: '#e8f0a0', b: '#4a6a34' }; if (x === 13 && y > 5 && y < 9) return { g: '│', c: '#f4f0ec', b: '#c8b89a' }; if (y > 8 && y < 12 && Math.abs(x - 13) < 8) return { g: y === 9 ? '▀' : ' ', c: '#8a849c', b: '#6a6480' }; return { g: ' ', b: y > 10 ? '#8a6a4a' : '#c8b89a' }; });
    // and one with its face to the wall
    frame(141, Y0, A - 9, B, (x, y) => ({ g: x === 9 || y === 6 ? '▒' : pick('  · ', x, y), c: '#8a6a4a', b: x === 9 || y === 6 ? '#6a4c34' : '#b09a78' }));
    // what each of them is, all the way down to the floor: you can only touch the wall under it
    [[12, 40, 'his room', 'A tiny painting of his room at the top of the tower, with every niche drawn in. They\'ve been numbered in pencil along the frame, up to ten.'], [44, 72, 'the household', 'The whole household is in this one, all fourteen in a row, tallest first, with a tall man standing behind them. The boy on the end is holding his brush up straight, like a soldier.'], [76, 104, 'the tower', 'The tower on a fine day, back when it had a front door, with the door standing open.'], [108, 136, 'a small tree', 'A painting of a very small tree in a very large tub. The plate under it says FROM ALL OF US DOWNSTAIRS.'], [140, 159, 'the back of a painting', 'This painting has been turned to face the wall, and the lich has written NOT A GOOD LIKENESS on the back.']].forEach(([x0, x1, name, desc], i) => { KIND['pic' + i] = Object.assign({}, KIND.face, { name, desc }); P.each(x0, 0, x1, 26, (x, y, o) => (o && ['pane', 'face', 'wall'].includes(o.k) ? { k: 'pic' + i } : null)); });
    for (const x of [43, 75, 107, 138]) { for (const y of [31, 40]) P.each(x - 4, y, x + 4, y, { k: 'solid', g: '▀', c: '#a87a4a', b: '#4a3222' }); }
    go(P, 8, 30, 9, 34, 'tw_lich4', { x: 113, y: 48 }, { g: '‹', c: '#ffd8a0', b: '#7a3040' }, 'the curtain', 'A heavy curtain, with baskets creaking behind it.'); P.named(0, 0, P.w - 1, P.h - 1, 'bench', 'a bench', 'A long bench for visitors to wait on.'); return P;
  })();
  zone('tw_lichpics', 'the room of paintings', L.pics, { spawn: { x: 12, y: 32 }, entries: { door: { x: 12, y: 32 } } });

  G.realm.place({ key: 'lich', name: 'the lich\'s tower', zone: 'tw_lich', arrive: { x: GATE.x, y: GATE.y }, inside: ['tw_lich0', 'tw_lich1', 'tw_lich2', 'tw_lich3', 'tw_lich4', 'tw_lich5', 'tw_lich6', 'tw_lichcrypt', 'tw_lichpics'] });
})();
