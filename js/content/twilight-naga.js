// THE NAGA'S COURT (zone tw_court), at the end of the hedge maze. Spec and intent: docs/wiki/46-naga.md; numbers
// TWILIGHT_TUNING.NAGA. The game of Snake from the other side: a snake nearly as long as the screen goes round you, its last
// ring is soft, you cut it down from there (or crack it in the middle), and it eats gloaming beetles to grow back.
//
// The head (`twnaga`) is the one creature with an AI and the hp bar. Its hp is headHp plus the hp of every ring. Each ring
// (`twnagabody`) is an enemy entity whose own onDamage does the counting. Rings sit on the head's own trail, so the body
// goes where the head went. Positions are fractions of a cell; distances are in columns (a row counts W.CELL_ASPECT).
(function () {
  const W = G.world, T = window.TWILIGHT_TUNING, TWL = G.twilight, FX = TWL.nagaFx;
  const { tellOf, clearTells, sweepTells, LIGHT } = TWL;
  // This fight's numbers. The first fight's are T.NAGA itself, which nothing may change; a rematch gets its own copy with the
  // steps of REALM_TUNING.GROW up to its number (docs/wiki/49-naga-again.md section 4). Made in setUp.
  let N = T.NAGA;
  // What the rematches add hangs on these (twilight-naga-more.js, -young.js, -arenas.js); all of them empty in the first fight.
  // e.can: the Set of names this round has (G.registerRematch's rounds, twilight-court.js).
  //   options(e, z, out, at)  more moves to choose from   tick(e, z, dt)  every step of the fight   launch(e, z)  a run is about to
  //   start; true: taken over   wind(e, z)  the current is being wound up   shed(e, z, s)  a ring came off; true: it isn't in pieces
  //   burn(z, cells)  new fire on the ground   did(e, z, what)  a blow has been struck, wherever it landed   place(e, s, k)  -> {x, y}
  //   of a ring that isn't where the trail puts it   end(z, e)  it's dead   sky(e, z, at)  lightning has come down at those places
  const HOOK = { options: [], tick: [], launch: [], wind: [], shed: [], burn: [], did: [], place: [], end: [], sky: [] };
  const FIRM = new Set();   // states of its that nothing breaks off (an arena's big change has to happen)
  const run = (k, ...a) => { let r = false; for (const f of HOOK[k]) r = f(...a) || r; return r; };
  function tuned(n) {
    if (!n) return T.NAGA; const o = JSON.parse(JSON.stringify(T.NAGA)), G_ = window.REALM_TUNING.GROW;
    for (const path in G_) { const [a, b] = path.split('.'); for (const [at, v] of G_[path]) if (n >= at) (o[a] = o[a] || {})[b] = v; }
    o.breath.sweep = T.NAGA.breath.sweep * o.breath.half / T.NAGA.breath.half;   // it turns no faster for being wider
    return o;
  }
  const CW = 209, CH = 79, PAD = 0.15, AS = W.CELL_ASPECT, MID = { x: 104, y: 39 };
  const ARRIVE = { x: 6, y: 39 }, WAKE = 52, TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a), len = (dx, dy) => Math.hypot(dx, dy * AS), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const turnTo = (d) => Math.atan2(Math.sin(d), Math.cos(d));

  // ---------------------------------------------------------------- the court
  // A formal garden, the same in all four quarters (owner, 2026-12-24, of the first one: "just a buncha random pillars boxes
  // of greenery"). Every piece belongs to something: two avenues cross at the round plaza and its basin, columns stand in
  // pairs along the avenues, and each quarter is two square hedge gardens with a gap in every side and a clipped bush in the
  // middle. Placed for the top left quarter and mirrored about MID.
  const four = (x, y, w, h) => [[x, y], [CW - x - w, y], [x, CH - y - h], [CW - x - w, CH - y - h]].map(([a, b]) => ({ x: a, y: b, w, h }));
  const ROOMS = [{ x: 14, y: 6 }, { x: 54, y: 6 }], RW = 33, RH = 19, CLW = 5, CLH = 3;
  // hedges: low clipped blocks { x, y, w, h, b: a beetle sits in it }: a corner in eight pieces and a bush each
  const HEDGES = (() => {
    const out = [];
    ROOMS.forEach((r, n) => {
      for (const [x, y, w, h] of [[0, 0, 12, 2], [21, 0, 12, 2], [0, 17, 12, 2], [21, 17, 12, 2], [0, 2, 4, 5], [0, 12, 4, 5], [29, 2, 4, 5], [29, 12, 4, 5]]) out.push(...four(r.x + x, r.y + y, w, h));
      four(r.x + 13, r.y + 7, 7, 5).forEach((q, i) => out.push(Object.assign(q, { b: n === 0 || i % 3 === 0 })));   // six of them hold a beetle
    });
    out.forEach((o, k) => { o.k = k; }); return out;
  })();
  const COLS = [[26, 31], [44, 31], [62, 31], [92, 11]].flatMap(([x, y]) => four(x, y, CLW, CLH).map((q) => ({ x: q.x, y: q.y })));   // top left cell of each; clear of its coils when it sleeps
  const BASIN = { x: 91, y: 34, w: 27, h: 11 }, FIRES = [[50, 15], [8, 3], [50, 28], [4, 34]].flatMap(([x, y]) => four(x, y, 1, 1));
  const map = (() => {
    const K = G.mapkit.grid(CW, CH, 'h', 9711), oval = (x, y, rx, ry) => ((x - MID.x) / rx) ** 2 + ((y - MID.y) / ry) ** 2, all = (f) => { for (let y = 1; y < CH - 1; y++) for (let x = 1; x < CW - 1; x++) { const c = f(x, y); if (c) K.set(x, y, c); } };
    const ew = (y) => Math.abs(y - MID.y), ns = (x) => Math.abs(x - MID.x);
    all((x, y) => (ns(x) % 8 === 4 && ew(y) % 4 === 2 ? '+' : '_'));   // flags, with their corners showing
    for (const r of ROOMS) for (const q of four(r.x, r.y, RW, RH)) { K.rect(q.x, q.y, q.x + RW - 1, q.y + RH - 1, 't'); for (const [x, y] of [[6, 4], [24, 4], [6, 13], [24, 13]]) K.rect(q.x + x, q.y + y, q.x + x + 2, q.y + y + 1, 'f'); }
    all((x, y) => {
      const o = oval(x, y, 34, 15), i = oval(x, y, 31.5, 13.6), m = oval(x, y, 22, 9), n = oval(x, y, 19.5, 7.8);
      if (o <= 1) return i > 1 ? 'o' : m <= 1 && n > 1 ? 'n' : 'p';   // the plaza: a kerb, and a band of green stones round the basin
      if (ew(y) <= 5) return ew(y) === 5 ? '-' : ew(y) === 0 && ns(x) % 6 < 3 ? 'n' : 'p';
      if (ns(x) <= 7) return ns(x) === 7 ? '|' : ns(x) === 0 && ew(y) % 4 < 2 ? 'n' : 'p';
      return null;
    });
    for (let i = 0; i < 150; i++) { const x = 1 + Math.floor(K.r() * (CW - 2)), y = 1 + Math.floor(K.r() * (CH - 2)); if ('_+p'.includes(K.get(x, y))) K.set(x, y, K.r() < 0.6 ? 'm' : 'c'); }
    K.rect(1, 1, CW - 2, 1, 'n'); K.rect(1, CH - 2, CW - 2, CH - 2, 'n'); K.rect(1, 1, 1, CH - 2, 'n'); K.rect(CW - 2, 1, CW - 2, CH - 2, 'n');   // the snake along the foot of the wall
    for (let x = 0; x < CW; x++) if (ns(x) % 13 < 2) { K.set(x, 0, 'H'); K.set(x, CH - 1, 'H'); } for (let y = 0; y < CH; y++) if (ew(y) % 6 === 3) { K.set(0, y, 'H'); K.set(CW - 1, y, 'H'); }
    for (const q of HEDGES) K.rect(q.x, q.y, q.x + q.w - 1, q.y + q.h - 1, 'k');
    K.rect(BASIN.x, BASIN.y, BASIN.x + BASIN.w - 1, BASIN.y + BASIN.h - 1, 'b'); K.rect(BASIN.x + 2, BASIN.y + 1, BASIN.x + BASIN.w - 3, BASIN.y + BASIN.h - 2, 'v');
    K.rect(0, 38, 0, 40, 'W');
    return K.rows();
  })();
  const inside = (x, y) => x > 0 && y > 0 && x < CW - 1 && y < CH - 1;
  const inRect = (q, x, y) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h;
  const meets = (q, b) => q.x < b.x + b.w && b.x < q.x + q.w && q.y < b.y + b.h && b.y < q.y + q.h;
  const cellsOf = (q) => { const o = []; for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) if (inside(x, y)) o.push({ x, y }); return o; };
  const disc = (cx, cy, rx, ry) => { const o = []; for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) if (inside(x, y) && ((x - cx) / (rx + 0.5)) ** 2 + ((y - cy) / (ry + 0.5)) ** 2 <= 1) o.push({ x, y }); return o; };
  const setOf = (cells) => new Set(cells.map((c) => c.y * CW + c.x)), has = (set, p) => set.has(p.y * CW + p.x);
  function put(z, q, ch, pred) { for (const { x, y } of cellsOf(q)) if (!pred || pred(x, y)) { const c = typeof ch === 'function' ? ch(x, y) : ch; if (c) z.cells[y * z.w + x] = z.resolveTile(c); } }
  const litter = (a, b) => (x, y) => ((x * 7 + y * 13 + (x * y) % 5) % 3 ? a : b);
  // z.low: what stands at about knee height and gets flattened: the hedges, and the drums of fallen columns
  function flatten(z, q) {
    if (q.gone) return; q.gone = true; z.low = z.low.filter((o) => o !== q);
    put(z, q, q.drum ? litter('g', '_') : litter('l', '_'), (x, y) => !waterAt(z, x, y)); z.invalidate();
    if (z.fight) { if (q.drum) FX.chips(z, q.x + (q.w >> 1), q.y + (q.h >> 1), 20); else { const e = z.find('tw_naga'); FX.leaves(z, q, e && e.st === 'charge' ? e.ang : null); } }
    for (const b of z.entities) if (b.kind === 'twcourtbeetle' && b.perch === q) { b.perch = null; b.runs = 0; }
  }
  const waterAt = (z, x, y) => !!z.wet && z.wet.has(y * CW + x);
  const wetCells = (z) => Array.from(z.wet).map((i) => ({ x: i % CW, y: (i / CW) | 0 }));
  function flood(z, k) {
    const [rx, ry] = N.water.sizes[k];
    for (const { x, y } of disc(MID.x, MID.y, rx, ry)) { const i = y * CW + x; if (z.wet.has(i) || z.cells[i].solid || (x * 5 + y * 11) % 23 === 0) continue; z.wet.add(i); z.cells[i] = z.resolveTile('w'); }
    z.invalidate(); z.floodK = k; z.floodT = z.t + N.water.every;
  }
  function burst(z, quiet) {   // the basin breaks, and its water spreads over the middle of the court for good
    if (z.wet || z.noBurst) return; z.wet = new Set(); const st = z.find('tw_courtstatue'); if (st) z.remove(st);
    put(z, BASIN, (x, y) => ((x * 3 + y * 5) % 11 === 0 ? 'g' : '_')); flood(z, 0);
    if (!quiet) { FX.splash(z, BASIN); W.log('The basin breaks, and the water runs out across the court.', 'c-water'); console.log('[naga] basin broken'); }
  }

  // ---------------------------------------------------------------- columns
  const COLUMN = { up: ['╔═══╗', '║│││║', '╚═══╝'], lean: ['╔═╱═╗', '║╱│╲║', '╚═╲═╝'] };
  G.registerEntityKind('twcolumn', { layer: 2, remember: true, verb: (e) => (e.lean && !e.falling ? 'push it' : null), defaults: { solid: true, glyph: '║', color: '#b4aec4', name: 'a column', desc: 'A stone column, three times as high as you are.' },
    init(e) { e.sprite = COLUMN.up; e.spriteAnchor = { x: 0, y: 0 }; e.footprint = true; e.footprintBox = true; e.spriteBg = '#34303f'; },
    onBump(e, z) {
      if (e.falling) return;
      if (!e.lean) { W.logOnce('col:' + e.id, 'You push the column, but it would take something much bigger than you to move it.', 'muted'); return; }
      const t = z.t - (e.pushT == null ? -9 : e.pushT); if (t > 0.8) { e.pushT = z.t; z.float(e.x + 2, e.y, 'creak', '#e8c880', 0.6); return; } if (t < 0.12) return;   // lean on it for a moment: brushing past one must not bring it down
      const [dx, dy] = W.facing(); W.log('You put your shoulder to the column and push it over.', 'c-acc'); topple(z, e, Math.sign(dx), dx ? 0 : Math.sign(dy), true);
    } });
  function lean(z, c, quiet) {
    if (c.lean || c.falling || c.dead) return; c.lean = true; c.leanT = z.t; c.sprite = COLUMN.lean; c.color = '#e8c880'; c._rgb = W.rgb(c.color); c.spriteBg = '#4a3c28'; c.name = 'a leaning column'; c.desc = 'A stone column that has cracked at the bottom and is leaning over.';
    if (quiet) return; FX.chips(z, c.x + 2, c.y + 2); z.float(c.x + 2, c.y, 'crack', '#e8c880', 0.8); if (!z.saidLean) { z.saidLean = true; W.log('One of the columns has cracked at the bottom, and now it\'s leaning.', 'c-acc'); } console.log('[naga] column leans', c.id);
  }
  // the ground a column falls on, from its foot outward
  function strip(c, dx, dy) { const K = N.column; return dx ? { x: dx > 0 ? c.x + CLW : c.x - K.long, y: c.y, w: K.long, h: CLH } : { x: c.x, y: dy > 0 ? c.y + CLH : c.y - K.high, w: CLW, h: K.high }; }
  // yours: you pushed it. Only then does it hurt the naga: what it knocks down itself rolls off it (owner, 2026-12-24: "the
  // loop is to trick it into stunning itself. Again.")
  function topple(z, c, dx, dy, yours) {
    if (c.falling || c.dead) return; if (!dx && !dy) dx = 1; c.falling = true; const q = strip(c, dx, dy);
    const tg = z.telegraph(cellsOf(q), N.column.fall, () => land(z, c, q, dx, dy, yours), STONE, { style: 'shadow', full: true }); tg.naga = true; FX.fall(z, c, q, dx, dy, N.column.fall);
    console.log('[naga] column falls', c.id, dx, dy);
  }
  function drums(z, c, q) {   // what is left lying: a row of drums with gaps between, until something heavy goes over it
    for (const o of z.low.slice()) if (meets(o, q)) flatten(z, o);
    put(z, { x: c.x, y: c.y, w: CLW, h: CLH }, 'g', (x, y) => !waterAt(z, x, y));
    const x1 = Math.min(CW - 2, q.x + q.w - 1), y1 = Math.min(CH - 2, q.y + q.h - 1), d = { x: Math.max(1, q.x), y: Math.max(1, q.y), drum: true }; d.w = x1 - d.x + 1; d.h = y1 - d.y + 1; if (d.w < 1 || d.h < 1) return z.invalidate();
    const p = z.player, side = d.w > d.h;
    put(z, d, (x, y) => (side ? ((x - d.x) % 6 < 3 ? '123'[(x - d.x) % 6] : 'g') : ((y - d.y) % 4 < 2 ? '12223'[(x - d.x) % 5] : 'g')), (x, y) => !(Math.abs(x - p.x) <= 3 && Math.abs(y - p.y) <= 2) && !waterAt(z, x, y));   // nothing round you, or you'd be walled in
    if (cellsOf(d).some((o) => z.tileSolid(o.x, o.y))) z.low.push(d); z.invalidate();   // in the water nothing is left standing
  }
  function land(z, c, q, dx, dy, yours) {
    if (c.dead) return; z.remove(c); if (c.k != null) z.fallen.push([c.k, dx, dy]);
    const e = z.find('tw_naga'), p = z.player, under = inRect(q, p.x, p.y); let n = 0;
    if (z.data.wreck && !z.data.whole) z.data.wreck.cols = z.fallen;   // pushed over after the win
    if (yours && e && !e.dead) {
      const hit = e.segs.filter((s) => meets(q, rbox(s))).slice(0, c.brittle ? 1 : 99);   /* brittle: one it threw (49) */ n = hit.length; for (const s of hit) crack(e, z, s); for (const s of hit) if (!s.dead) ringHurt(e, z, s, N.column.dent * e.mul, true);
      if (n) W.log('The column lands on the naga and breaks the scales under it.', 'c-good');
    }
    if (yours && !c.brittle && e && !e.dead && meets(q, box(e))) {   // on its head: it holds it down a moment, and hurts it once the crest has split (hard scales take most of it before that)
      W.log(FIRM.has(e.st) ? 'The column lands on the naga\'s head with a CLONK, but it keeps coming.' : e.soft ? 'The column lands on the naga\'s head.' : 'The column lands on the naga\'s head and pins it down, but the scales there are too hard to crack.', 'c-good'); console.log('[naga] column on its head'); if (!FIRM.has(e.st)) { clearTells(e, z); endLoop(e, z); e.then = null; e.path = []; e.rush = null; e.chain = 0; rest(e, z, N.column.pin); } W.damageEnemy(e, N.column.onHead * e.mul, { src: 'column' });
    }
    if (c.brittle) { put(z, { x: c.x, y: c.y, w: CLW, h: CLH }, 'g', (x, y) => !waterAt(z, x, y)); put(z, q, litter('g', null), (x, y) => !z.tileSolid(x, y) && !waterAt(z, x, y)); z.invalidate(); } else drums(z, c, q);
    FX.land(z, q); console.log('[naga] column down', c.id, 'on', n, 'rings');
    if (under && mayStrike(z)) hurt(e || c, N.column.hit, 'a falling column', { hit: false, down: N.down, knock: { dx: dy ? 1 : 0, dy: dx ? 1 : 0, n: 2 } });
  }

  // ---------------------------------------------------------------- braziers: light, and something else to go flying
  G.registerEntityKind('twbrazier', { layer: 2, remember: true, verb: () => null, defaults: { solid: true, glyph: 'Y', color: '#e8a860', name: 'a brazier', desc: 'An iron bowl of coals on three legs.', light: { radius: 4.5, color: '#ffb066', intensity: 0.9, flicker: 0.25 } },
    init(e) { e.f = 0; e.sprite = BRAZIER[0]; e.spriteAnchor = { x: 1, y: 1 }; e.footprint = true; e.spriteColor = (c, i, j) => (j === 0 ? (c === '*' ? '#ffe08a' : '#ff8a3a') : '#8a8498'); },
    onTick(e, dt, z) { const f = Math.floor(z.t * (W.fx.calm() ? 1.5 : 7) + e.x) % BRAZIER.length; if (f !== e.f) { e.f = f; e.sprite = BRAZIER[f]; } } });
  const BRAZIER = [['(*)', '\\_/'], [')*\'', '\\_/'], ['\'*(', '\\_/'], [')*)', '\\_/']];
  function spill(z, b, quiet) { z.remove(b); z.spilt.push(b.k); put(z, { x: b.x - 1, y: b.y - 1, w: 4, h: 3 }, litter('i', null), (x, y) => !z.tileSolid(x, y) && !waterAt(z, x, y)); z.invalidate(); if (!quiet) FX.spill(z, b.x, b.y); }

  // ---------------------------------------------------------------- how it looks
  const HEAD = {
    up: ['   _/^^^\\_   ', ' /~~~~~~~~~\\ ', '{~~(O)~(O)~~}', ' \\~~\\___/~~/ ', '   \\_/Y\\_/   '],
    low: ['   _/^^^\\_   ', ' /~~\\\\~//~~\\ ', '{~~(0)~(0)~~}', ' \\~|VVVVV|~/ ', '   \\AAAAA/   '],
    cast: ['   *_*^*_*   ', ' /~~~~~~~~~\\ ', '{~~(*)~(*)~~}', ' \\~~( o )~~/ ', '   \\_/Y\\_/   '],
    open: ['   _/^^^\\_   ', ' /~\\\\~~~//~\\ ', '{~(0)VVV(0)~}', ' \\|   "   |/ ', '  \\_AAAAA_/  '],
    shut: ['   _/^^^\\_   ', ' /~~\\\\~//~~\\ ', '{~~(0)~(0)~~}', ' \\~VAVAVAV~/ ', '   \\_____/   '],
    soft: ['   _/\\ /\\_   ', ' /~~~\\ /~~~\\ ', '{~~(O)x(O)~~}', ' \\~|VVVVV|~/ ', '   \\AAAAA/   '],
  };
  const HX = 6, HY = 2, RX = 3, RY = 1;   // the head is 13 x 5 round (x, y); a ring 7 x 4 from (x - 3, y - 1)
  const RING = { hard: [' /~~~\\ ', '(~=~=~)', '(=~=~=)', ' \\~~~/ '], hard2: [' /~=~\\ ', '(=~=~=)', '(~=~=~)', ' \\~=~/ '], up: [' /^^^\\ ', '<^=^=^>', '<=^=^=>', ' \\vvv/ '], up2: [' /^^^\\ ', '<=^=^=>', '<^=^=^>', ' \\vvv/ '], crack: [' /x~x\\ ', '(~/x\\~)', '(x\\~/x)', ' \\~x~/ '], tail: ['  .-.  ', ' (-=-) ', ' (=-=) ', '  `-\'  '], lump: [' /~~~\\ ', '(~(•)~)', '(=(•)=)', ' \\~~~/ '] };
  const pose = (e, k) => { e.sprite = HEAD[e.soft && (k === 'up' || k === 'low') ? 'soft' : k]; e.spriteAnchor = { x: HX, y: HY }; e.footprint = true; e.footprintBox = true; e.spriteOnly = true; e.spriteBg = e.soft ? '#4a2420' : '#12301f'; };
  const isTail = (e, s) => s === e.segs[e.segs.length - 1], isSoft = (e, s) => !!(s.crack || s.lump || isTail(e, s));
  // how much of a blow a ring takes
  const share = (e, s) => (s.crack || s.lump ? 1 : isTail(e, s) ? N.tailShare : N.armour);
  // each ring's drawing and colours say what it is: hard green and blue-green, cracked red, the tail pale, a beetle going down blue
  function dress(e) {
    const z = W.zone, parts = new Set(e.segs.concat(e)); if (z && z.entities.includes(e)) z.entities = z.entities.filter((o) => !parts.has(o)).concat(e.segs.slice().reverse(), e);   // drawn in this order: the head on top
    e.segs.forEach((s, k) => {
      const look = s.lump ? 'lump' : s.crack ? 'crack' : isTail(e, s) ? 'tail' : 'hard', dark = k % 2 === 1; if (s.look === look && s.dark === dark) return;
      s.look = look; s.dark = dark; s.sprite = RING[look]; s.spriteAnchor = { x: RX, y: RY }; s.footprint = true; s.footprintBox = true;
      s.spriteBg = { lump: '#2a3a70', crack: '#5a201e', tail: '#5a5038', hard: dark ? '#123040' : '#173a28' }[look];
      s.color = { lump: '#c0d0ff', crack: '#ff9a7a', tail: '#f0dca8', hard: dark ? '#4aa0a0' : '#58b07a' }[look]; s._rgb = W.rgb(s.color);
      s.desc = { lump: 'The naga\'s body, with a lump in it where a beetle is going down.', crack: 'The naga\'s body. The scales on this part are broken.', tail: 'The end of the naga\'s tail, where the scales are small and pale.', hard: 'The naga\'s body, covered in scales as big as roof tiles.' }[look];
    });
  }

  // ---------------------------------------------------------------- hurting you
  // A ward catches any blow of its own named 'the naga...' (js/content/forest.js); only a caught charge does more (STATES.charge).
  let wards = 0; G.on('wardCaught', () => wards++);   // counted, because a ward may catch more than one blow (a graft)
  function hurt(e, raw, src, opts) {
    const z = W.zone, o = Object.assign({ hit: true, by: e }, opts || {});
    if (o.knock && !o.knock.dx && !o.knock.dy) o.knock.dx = Math.sign(z.player.x - e.x) || 1;
    if (z.t < (z.mercyT || 0)) return 'none'; if (raw >= N.bite) z.mercyT = z.t + 0.05;   // nothing lands on top of a big blow
    const h = G.state.hp, w0 = wards; W.hurtPlayer(Math.max(1, Math.round(W.afterDef(raw * (z.mul || 1)) * rnd(0.9, 1.1))), src, o);   /* z.mul: what a rematch is multiplied by (47-long-log.md 8), on the blow itself and not on what armour leaves of it, or a coat takes the rematches' growth away (the owner, 2026-12-25); the tests on `raw` below are on the plain number */
    const got = G.state.hp < h || W.zone !== z; if (got && o.knock) z.thrown = z.t; const caught = !got && wards > w0; if ((got || caught) && raw >= N.bite) z.mercyT = z.t + N.mercy; if (o.down && got) { TWL.downUntil = z.t + o.down + 0.5; TWL.downZone = z; }
    return got ? 'hit' : caught ? 'warded' : 'none';
  }
  const SHADE = '#5a5670', HIT = '#7a4a2c', RED = '#8a2a22', BLUE = '#34549a', TAILC = '#6e5c2a', FIRE = '#8a4c1c', STONE = '#6a5838', DOOR = '#5c3c86';   // the marks' colours: dark enough to read what is standing on them
  const gone = (z) => z !== W.zone || z.dying;
  // nothing big starts while you are down, held, or just up
  // shut in by its body (or drums) with next to no room: it starts nothing that would need you to get away
  function boxed(z) {
    const p = z.player, seen = new Set([p.y * CW + p.x]), q = [[p.x, p.y]]; for (const [x, y] of q) { if (q.length > 260) return false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (y + b) * CW + x + a; if (!seen.has(k) && inside(x + a, y + b) && !z.blocked(x + a, y + b)) { seen.add(k); q.push([x + a, y + b]); } } }
    return true;
  }
  // where you will be in s seconds if you go on as you have for the last moment: what its fire and its last lightning aim at
  function ahead(e, p, s) {
    const w = e.went || [], a = w[0], b = w[w.length - 1], T = a ? b.t - a.t : 0; if (T < 0.1) return { x: p.x, y: p.y };
    return { x: clamp(p.x + (b.x - a.x) / T * s, 3, CW - 4), y: clamp(p.y + (b.y - a.y) / T * s, 2, CH - 3) };
  }
  // Where what it throws is meant to come down. All of a volley ahead of you misses anyone who doesn't walk in one line (the
  // owner, 2026-12-25: "I know its predicting us, but that makes all of the balls miss. probably some on, some predicting, plus
  // some noise"). So they are dealt from a hand, and every five have two on you, two ahead of you and one somewhere about.
  function aimAt(e, p, T) {
    if (!e.hand || !e.hand.length) { e.hand = ['on', 'on', 'ahead', 'ahead', 'near']; for (let i = 4; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [e.hand[i], e.hand[j]] = [e.hand[j], e.hand[i]]; } }
    const how = e.hand.pop(); if (how === 'on') return { x: p.x, y: p.y }; const q = ahead(e, p, T * rnd(0.5, 1)); if (how === 'ahead') return q;
    const a = Math.random() * TAU, r = rnd(5, 12); return { x: clamp((p.x + q.x) / 2 + Math.cos(a) * r, 3, CW - 4), y: clamp((p.y + q.y) / 2 + Math.sin(a) * r / AS, 2, CH - 3) };
  }
  const mayStrike = (z) => !(TWL.downZone === z && TWL.downUntil > z.t) && !W.status.has('held') && !W.status.has('down');
  // a mark on the ground, never over its own body (which moves while the mark is up). Its head is drawn away from where it is
  // while it draws back or rears, and the floor it has left there is bare and still inside the blow: only cells under both stay out
  const underHead = (e) => { const b = box(e), a = e.spriteAnchor || { x: HX, y: HY }, x = Math.max(b.x, e.x - a.x), y = Math.max(b.y, e.y - a.y); return { x, y, w: Math.min(b.x, e.x - a.x) + b.w - x, h: Math.min(b.y, e.y - a.y) + b.h - y }; };
  function mark(e, z, cells, t, color) {
    const tg = tellOf(e, z, cells, t + PAD, () => {}, color || HIT, { style: 'shadow', full: true });
    tg.follow = () => { const b = [underHead(e)].concat(e.segs.map(rbox)).filter((q) => q.x < z.player.x + 70 && q.x > z.player.x - 77); return cells.filter((c) => !(c.i < e.ran) && !b.some((q) => inRect(q, c.x, c.y))); };
    return tg;
  }
  const shutArch = (z, on) => [38, 39, 40].forEach((y) => { const g = z.find('tw_courtshut' + y); if (on && !g) z.spawn({ kind: 'thing', id: 'tw_courtshut' + y, x: 0, y, glyph: '▒', color: '#4a7a5a', solid: true, opaque: true, name: 'the archway, grown shut', verb: () => null, desc: 'The archway, which the hedge has grown right across in a few seconds.' }); else if (!on && g) z.remove(g); });

  // ---------------------------------------------------------------- moving, and the body behind it
  const X0 = HX + 1, X1 = CW - 2 - HX, Y0 = HY + 1, Y1 = CH - 2 - HY;
  const fits = (x, y) => x >= X0 && x <= X1 && y >= Y0 && y <= Y1;
  const box = (e) => ({ x: e.x - HX, y: e.y - HY, w: HX * 2 + 1, h: HY * 2 + 1 }), rbox = (s) => ({ x: s.x - RX, y: s.y - RY, w: 7, h: 4 });
  const inHead = (e, p) => inRect(box(e), p.x, p.y), headGap = (e, p) => Math.max(0, Math.abs(p.x - e.x) - HX, Math.abs(p.y - e.y) - HY);
  const inView = (e, p) => Math.abs(p.x - e.x) <= 52 && Math.abs(p.y - e.y) <= 13;   // at the owner's window, 113 x 27
  // trail: [{x, y, s}] newest first, s = distance travelled; a doorway adds a point with `cut` and no distance
  function moveTo(e, x, y, cut) {
    const last = e.trail[0]; e.fx = x; e.fy = y; e.headMoved = true;
    if (cut) e.trail.unshift({ x, y, s: last.s, cut: true });
    else { const d = len(x - last.x, y - last.y); if (d > 0) e.trail.unshift({ x, y, s: last.s + d }); }
    const keep = N.first + (N.rings + 2) * N.spacing; while (e.trail.length > 2 && e.trail[0].s - e.trail[e.trail.length - 2].s > keep) e.trail.pop();
    e.x = Math.round(x); e.y = Math.round(y);
  }
  function placeBody(e, z) {
    let i = 0, moved = e.headMoved; const t = e.trail;
    e.segs.forEach((s, k) => {
      const want = t[0].s - N.first - k * N.spacing;
      while (i < t.length - 1 && t[i + 1].s > want) i++;
      const a = t[i], b = t[Math.min(i + 1, t.length - 1)], span = a.s - b.s, f = span > 0 && !a.cut ? Math.min(1, (a.s - want) / span) : 0;
      let x = Math.round(a.x + (b.x - a.x) * f), y = Math.round(a.y + (b.y - a.y) * f); for (const f2 of HOOK.place) { const o = f2(e, s, k, x, y); if (o) { x = o.x; y = o.y; } }
      s.moved = x !== s.x || y !== s.y; if (s.moved) { s.x = x; s.y = y; moved = true; }
      s.hp = e.hp; s.maxHp = e.maxHp;   // the hud shows whichever part of it you can see
    });
    if (moved) wreck(e, z);
    shove(e, z);
  }
  // whatever it touches: hedges and drums go flat; a column it rubs in passing cracks and leans; one it hits with its head at
  // speed (a charge, a slam), or rubs with its head when it already leans, comes down
  const STRIKES = new Set(['charge', 'slammed']);
  function wreck(e, z) {
    if (e.st === 'arrive') return;   // coming in it goes over the hedges without bending a leaf: it knows this garden
    const hb = box(e), bs = e.segs.filter((s) => s.moved).map(rbox);
    for (const q of z.low.slice()) if (meets(q, hb) || bs.some((b) => meets(q, b))) flatten(z, q);
    for (const c of z.entities.filter((o) => o.kind === 'twcolumn' && !o.falling)) {
      const cb = { x: c.x, y: c.y, w: CLW, h: CLH }, dx = c.x + 2 - e.x, dy = (c.y + 1 - e.y) * AS, side = Math.abs(dx) >= Math.abs(dy);
      if (meets(cb, hb) && (STRIKES.has(e.st) || e.flying || (c.lean && z.t - c.leanT > 2))) topple(z, c, side ? Math.sign(dx) || 1 : 0, side ? 0 : Math.sign(dy)); else if (!c.lean && [hb].concat(bs).some((b) => meets({ x: c.x - 3, y: c.y - 1, w: CLW + 6, h: CLH + 2 }, b))) lean(z, c);
    }
    for (const b of z.entities.filter((o) => o.kind === 'twbrazier')) { const q = { x: b.x - 1, y: b.y - 1, w: 3, h: 2 }; if (meets(q, hb) || bs.some((c) => meets(q, c))) spill(z, b); }
    if ((e.st === 'charge' || e.st === 'slammed') && !z.wet && meets(hb, BASIN)) burst(z);
  }
  // Going at you, all of it is dangerous (the owner, 2026-12-28: "Touching its parts/body when its mid attack (e.g. charge) can hurt and
  // knock back a bit"): from the wind-up of a charge or a slam its scales stand up and the ground right round its body is marked, and once it
  // is on its way whoever is in that is struck, once a run. The rest of the time its scales cost nothing (`shove`).
  const RUSHES = (e) => e.st === 'charge' || e.st === 'turn' || !!e.flying, WINDS = (e) => RUSHES(e) || e.st === 'aim' || e.st === 'rear';
  // The ground is marked from the wind-up along the whole way the body will take (its rings follow the head's trail, then its path), and
  // only ground that has been marked for `NAGA.rub.lead` seconds can hurt you: time to notice and to step out from the middle of it.
  const about = (s) => ({ x: Math.round(s.x) - RX - 1, y: Math.round(s.y) - RY - 1, w: 9, h: 6 });
  function bodyWay(e) {
    const out = [], reach = N.first + e.segs.length * N.spacing, s0 = e.trail[0].s; let at = -9; const each = (l) => { let q = null; for (const c of l) if (!q || c === l[l.length - 1] || len(c.x - q.x, c.y - q.y) >= 2) { out.push(c); q = c; } };
    for (const t of e.trail) { if (s0 - t.s > reach) break; if (t.s <= at - 2 || at === -9) { out.push(t); at = t.s; } }
    if (e.st === 'aim' || e.st === 'charge') each(e.path || []);
    if (e.st === 'rear') { const f = e.flying || { x: e.fx, y: e.fy }, n = Math.ceil(len(e.at.x - f.x, e.at.y - f.y) / 2) || 1; for (let i = 0; i <= n; i++) out.push({ x: f.x + (e.at.x - f.x) * i / n, y: f.y + (e.at.y - f.y) * i / n }); }
    return out.concat(e.segs);
  }
  // ground its head is still to come over, marked as such
  const headsOwn = (e, k) => (e.st === 'rear' ? e.hits.has(k) : (e.st === 'aim' || e.st === 'charge') && !!e.lane && e.lane.has(k) && !(e.lane.get(k).i < e.ran));
  function brush(e, z) {
    if (!N.rub.hit || !WINDS(e) || !e.segs.length) { if (e.brush) { const i = z.telegraphs.indexOf(e.brush); if (i >= 0) z.telegraphs.splice(i, 1); e.brush = null; e.brushAt = null; } return; }
    if (e.st === 'aim' || (e.st === 'rear' && !e.flying)) e.brushed = false;
    if (!e.brush || !z.telegraphs.includes(e.brush)) { e.brush = z.telegraph([], 60, () => {}, TAILC, { style: 'shadow', full: true }); e.brush.naga = true; e.brushAt = null; }
    const p = z.player, under = [underHead(e)].concat(e.segs.map(rbox)) /* `mark` leaves these out of the lane */, was = e.brushAt || new Map(), now = (e.brushAt = new Map()), cells = []; for (const s of bodyWay(e)) for (const c of cellsOf(about(s))) { const k = c.y * CW + c.x; if (!now.has(k)) { now.set(k, was.has(k) ? was.get(k) : z.t); if (!headsOwn(e, k) || under.some((q) => inRect(q, c.x, c.y))) cells.push(c); } } e.brush.cells = cells;   /* the head's own mark stays clear of this one: its colour says whether a ward stops the run */
    if (!RUSHES(e) || e.brushed || !mayStrike(z) || !(z.t - now.get(p.y * CW + p.x) >= N.rub.lead)) return;
    const s = e.segs.filter((q) => inRect(about(q), p.x, p.y)).sort((a, b) => len(p.x - a.x, p.y - a.y) - len(p.x - b.x, p.y - b.y))[0]; if (!s) return;
    if ((e.st === 'charge' && e.struck) || headsOwn(e, p.y * CW + p.x)) return;   // the head has had you, or is about to: that is the blow, and this one must never stand in for it
    e.brushed = true; const m = z.mercyT, got = hurt(e, N.rub.hit / Math.pow(z.mul || 1, 2) /* less with every rematch, and from the fourth on nothing: REALM_TUNING.GROW */, 'the naga\'s scales, going past', { knock: { dx: Math.sign(p.x - s.x), dy: Math.sign(p.y - s.y), n: N.rub.shove } }); z.mercyT = m;   /* no shelter from the head's own blow */
    console.log('[naga] scales:', got); if (!gone(z) && got === 'hit') FX.jolt(z, p.x, p.y, 4, 0.2);
  }
  // a ring that runs into you shoves you aside. It costs you nothing (owner, 2026-12-24: "make it so the scales don't
  // hurt you") but for `brush`, above; its mouth, its head at speed, its tail and its magic do
  function shove(e, z) {
    const p = z.player, parts = [e].concat(e.segs), up = e.snap || e.snapBack;
    for (const s of parts) s.solid = !e.flying && !(e.st === 'charge' && s !== e) && !((up || e.st === 'grab') && s === e);   // charging, the body runs over you and never walls you in; in the air or snapping, the head isn't in your way
    if (e.flying) return;
    if (!parts.some((s) => s.solid && W.occupies(s, p.x, p.y))) return;
    // drawing the ring of fire, it takes you along into the ring (it used to throw you out of it as often as not), unless you are
    // on your way out of it
    const L = e.st === 'loop' && e.loop, far = L ? len(p.x - L.c.x, p.y - L.c.y) : 0, q = L && ahead(e, p, 0.4), leaving = L && len(q.x - L.c.x, q.y - L.c.y) > far + 4, inward = L && !leaving && far < N.loop.R + 4 ? (dx, dy) => len(p.x + dx - L.c.x, p.y + dy - L.c.y) < far : null;
    for (const want of inward ? [inward, null] : [null]) for (let r = 1; r <= 9; r++) {
      const c = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) c.push([dx, dy]);
      c.sort((a, b) => len(a[0], a[1]) - len(b[0], b[1]));
      const to = c.find(([dx, dy]) => (!want || want(dx, dy)) && inside(p.x + dx, p.y + dy) && !z.blocked(p.x + dx, p.y + dy) && !parts.some((s) => W.occupies(s, p.x + dx, p.y + dy)));
      if (to) { p.x += to[0]; p.y += to[1]; G.state.pos = { x: p.x, y: p.y }; z.losKey = ''; return; }
    }
    for (const s of parts) if (W.occupies(s, p.x, p.y)) s.solid = false;
  }
  const speed = (e) => N.speed * Math.pow(N.quicker, N.rings - e.segs.length) * (e.dashT > 0 ? N.tail.dash : 1);
  // a column standing in front of its nose, as an angle: it winds round them when it isn't striking, and its sides rub them.
  // Not while it draws the ring of fire, which has to come out round
  function inItsWay(e) {
    for (const c of W.zone.entities) {
      if (c.kind !== 'twcolumn' || c.falling || e.st === 'loop') continue; const dx = c.x + 2 - e.fx, dy = (c.y + 1 - e.fy) * AS, d = Math.hypot(dx, dy); if (d > 22) continue;
      const a = Math.atan2(dy, dx); if (Math.abs(turnTo(a - e.ang)) < Math.asin(Math.min(1, 10.5 / d))) return a;
    }
    // and round its own gas, when it isn't busy (49)
    if (e.st === 'circle') for (const c of W.zone.gas || []) { const dx = c.x - e.fx, dy = (c.y - e.fy) * AS, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (d < 34 && d > 16 && Math.abs(turnTo(a - e.ang)) < Math.asin(Math.min(1, 19 / d))) return a; }
    return null;
  }
  // the head goes toward (tx, ty) at v, turning no tighter than R columns: a snake, not a cursor
  function steer(e, dt, tx, ty, v, R) {
    let left = v * dt; tx = clamp(tx, X0, X1); ty = clamp(ty, Y0, Y1);
    while (left > 0) {
      const st = Math.min(0.5, left); left -= st; const dx = tx - e.fx, dy = (ty - e.fy) * AS; if (Math.hypot(dx, dy) < 0.8) return;
      let d = turnTo(Math.atan2(dy, dx) - e.ang); const m = st / (R || N.turnR), c = inItsWay(e); if (c) d = -Math.sign(turnTo(c - e.ang)) || 1; e.ang += clamp(d, -m, m);
      const nx = clamp(e.fx + Math.cos(e.ang) * st, X0, X1), ny = clamp(e.fy + Math.sin(e.ang) * st / AS, Y0, Y1);
      if (len(nx - e.fx, ny - e.fy) < st * 0.3) e.ang += m * 2 * (d >= 0 ? 1 : -1);   // nose against a wall: it turns along it
      moveTo(e, nx, ny);
    }
  }
  // going round c on an oval, rx columns by ry rows (flat, to fit the window)
  function around(e, dt, c, rx, ry, v) {
    const a = Math.atan2((e.fy - c.y) / ry, (e.fx - c.x) / rx) + e.dir * 0.45;
    steer(e, dt, c.x + rx * Math.cos(a), c.y + ry * Math.sin(a), v, Math.min(N.turnR, rx * 0.5));
  }
  const ringMid = (p, rx, ry) => ({ x: clamp(p.x, X0 + rx * 0.7, X1 - rx * 0.7), y: clamp(p.y, Y0 + ry * 0.7, Y1 - ry * 0.7) });

  // ---------------------------------------------------------------- marks
  // the ground its head goes over; each cell knows the last step of the path that touches it (i), so a mark can go out behind it
  function swept(path) {
    const seen = new Map(), out = [];
    path.forEach((c, i) => { const X = Math.round(c.x), Y = Math.round(c.y); for (let y = Y - HY; y <= Y + HY; y++) for (let x = X - HX; x <= X + HX; x++) { const k = x + y * CW, o = seen.get(k); if (o) o.i = i; else if (inside(x, y)) { const n = { x, y, i }; seen.set(k, n); out.push(n); } } });
    return out;
  }
  function lane(a, p, past) {   // the head's way from a through p and `past` columns on, or to the wall
    const d = len(p.x - a.x, p.y - a.y) || 1, ux = (p.x - a.x) / d, uy = (p.y - a.y) / d, path = [];
    for (let s = 0.5; s < d + past; s += 0.5) { const x = a.x + ux * s, y = a.y + uy * s; if (!fits(Math.round(x), Math.round(y))) break; path.push({ x, y }); }
    return path;
  }
  // the bite and the tail go on while the head changes what it is doing, so clearTells must leave their marks up
  const markOwn = (e, z, cells, t, color) => { const tg = mark(e, z, cells, t, color); tg.naga = true; e._tgs = e._tgs.filter((q) => q !== tg); return tg; };
  // a run's mark stays until the head has gone by
  const markRun = (e, z, path, color) => { e.ran = 0; e.long = path.length; const lane = swept(path); e.lane = new Map(lane.map((c) => [c.y * CW + c.x, c])); mark(e, z, lane, e.t + path.length * 0.5 / N.charge.speed + 1, color); };
  const flashCells = (z, cells, t, c, i) => { z.telegraph(cells, t, () => {}, c, { style: 'light', light: { color: c, intensity: i } }).naga = true; };

  // ---------------------------------------------------------------- its turns
  const say = (z, e, t, c) => z.float(e.x, e.y - HY, t, c, 0.9);
  const go = (e, st, t) => { e.st = st; e.t = t; e.snap = 0; e.snapBack = 0; e.flying = null; };
  function circle(e, z) { clearTells(e, z); e.chain = 0; e.red = false; go(e, 'circle', rnd(...N.circle) * (e.soft ? 0.5 : e.can ? 0.7 : 1)); pose(e, 'up'); }
  function rest(e, z, t) { clearTells(e, z); go(e, 'rest', t == null ? N.rest : t); pose(e, 'up'); }
  const beetles = (z) => z.entities.filter((b) => b.kind === 'twcourtbeetle' && !b.dead);
  const wetPart = (e, z) => e.segs.some((s) => waterAt(z, s.x, s.y));

  // What next: whatever the moment allows, weighed, and never what it did last. A list, so the checks can ask it.
  function options(e, z) {
    const p = z.player, n = e.segs.length, d = len(p.x - e.x, p.y - e.y), out = [];
    const by = e.segs.some((s) => len(p.x - s.x, p.y - s.y) < 11), wet = waterAt(z, p.x, p.y), wall = p.x < 12 || p.y < 7 || p.x > CW - 13 || p.y > CH - 8;
    if (d > 14) out.push(['charge', 3]);
    if (d < N.slam.reach) out.push(['slam', wall ? 4 : 2.5]);
    if (n && (by || (wet && wetPart(e, z)))) out.push(['current', !e.round && by ? N.current.near : wet ? 4 : 3]);   // by: you're up against its body, and in the first fight this is what it has for that
    out.push(['bolt', wall ? 4 : d > 32 ? 3 : 1.6]);
    if (!wall && n >= N.loop.from && z.t > (e.loopT || 0)) out.push(['loop', 4]);
    if (n <= N.spit.at && d > 12) out.push(['spit', 3]);
    if (n <= N.breath.at && d < N.breath.reach - 4) out.push(['breath', 3]);
    if (!e.soft && n < N.rings && (e.grown || 0) < N.feed.most && z.t > (e.feedT || 0) && beetles(z).length) out.push(['feed', 4]);
    if (n <= N.door.at) out.push(['door', 3]);
    if (e.can) run('options', e, z, out, { p, n, d, by, wet, wall });
    const fresh = out.filter((o) => o[0] !== e.last); return fresh.length ? fresh : out;
  }
  function choose(e, z) { const o = options(e, z); let r = Math.random() * o.reduce((a, q) => a + q[1], 0); begin(e, z, (o.find((q) => (r -= q[1]) <= 0) || o[0])[0]); }
  function begin(e, z, k) { endLoop(e, z); e.last = k; if (e.can) (e.used = e.used || {})[k] = z.t; e.then = null; console.log('[naga]', k, 'with', e.segs.length, 'rings'); MOVES[k](e, z); }
  function follow(e, z) {   // the move is over: what it leads to (once you are on your feet), or back to going round
    if (!e.then) return rest(e, z); clearTells(e, z); go(e, 'poise', 1.6); pose(e, 'up');
  }

  // out of a fake it comes round at once: your own way out of the new lane and 0.3 s to see it, no more (the owner,
  // 2026-12-25: "the fakeout pause is too long and you have plenty of time to react")
  const hookTell = (e, z) => { const L = setOf(swept(e.path)); return Math.max(0.38, (has(L, z.player) ? Math.min(1, wayOut(z, L, 1)) : 0) * 1.1 + 0.3); };
  const MOVES = {
    charge(e, z) {
      const C = N.charge, n = e.segs.length; e.doored = false;   /* a ward can stop the doorway's run before it clears this itself */
      if (!e.chain) { e.chain = 1; e.runs = n <= C.threeAt ? 3 : n <= C.twoAt ? 2 : 1; e.red = !!e.wary || (n <= C.redAt && Math.random() < 0.5); e.wary = false; }   /* wary: a ward stopped the last one, so this one is red */
      pose(e, 'low'); e.path = lane({ x: e.fx, y: e.fy }, e.hook ? ahead(e, z.player, 0.2) : z.player, C.past); go(e, 'aim', e.hook ? hookTell(e, z) : (e.chain > 1 ? C.again : C.tell) + Math.max(0, 16 - len(z.player.x - e.fx, z.player.y - e.fy)) / 30 + footing(z)); e.aimT = e.t; e.hook = false;   /* longer when it is right on you; hook: the turn out of a fake run */
      say(z, e, e.red ? 'HSSSSS' : 'HSSS', e.red ? '#ff7a5a' : '#a8e0a0'); markRun(e, z, e.path, e.red ? RED : HIT); FX.lane(z, e, e.path, e.red ? RED : HIT, e.red);
    },
    slam(e, z) {
      const S = N.slam, p = z.player; pose(e, 'open'); e.flying = null; e.at = { x: clamp(p.x, X0, X1), y: clamp(p.y, Y0, Y1) }; go(e, 'rear', S.tell);
      const c = disc(e.at.x, e.at.y, S.rx, S.ry); e.hits = setOf(c); mark(e, z, c, S.tell, SHADE); FX.shade(z, e); say(z, e, 'RAAH', '#e0c890');
    },
    current(e, z) {
      const live = !!z.wet && wetPart(e, z); if (live && z.lake && has(z.wet, z.player) && wayOut(z, z.wet, 3.5) >= 3.5) return MOVES.charge(e, z);   /* no dry ground you could get to */
      pose(e, 'cast'); e.sparkK = -1; e.sparkHit = false; e.shone = false; go(e, 'wind', live ? (z.lake ? fairTell(z, z.wet, N.current.wet) : N.current.wet) : N.current.wind); say(z, e, 'KRRR', '#a0c8ff');
      if (live) { const T = e.t + N.current.step * (e.segs.findIndex((s) => waterAt(z, s.x, s.y)) + 1); mark(e, z, wetCells(z), T, BLUE); FX.water(z, wetCells(z), T, () => e.dead || e.shone || !['wind', 'spark'].includes(e.st)); } /* until the first ring lying in it */ for (let k = 0; k < 6; k++) sparkMark(e, z, k, e.t + N.current.step * k); if (e.can) run('wind', e, z);
    },
    bolt(e, z) { pose(e, 'cast'); const p = z.player; say(z, e, 'KSSH', '#a0c8ff'); go(e, 'cast', N.bolt.tell); e.bolt = ray(e, z, Math.atan2((p.y - e.y) * AS, p.x - e.x)); mark(e, z, e.bolt.cells, N.bolt.tell, BLUE); FX.gather(z, e, e.bolt.line); },
    loop(e, z) {
      const R = N.loop.R; e.loopT = z.t + N.loop.every; const q = ahead(e, z.player, N.loop.lead), c = ringMid(q, R, R / AS), side = turnTo(Math.atan2((q.y - z.player.y) * AS, q.x - z.player.x) - Math.atan2((e.fy - z.player.y) * AS, e.fx - z.player.x));
      if (len(q.x - z.player.x, q.y - z.player.y) > 4) e.dir = side >= 0 ? 1 : -1;   /* the way round that cuts you off */
      e.loop = { c, swept: 0, pts: [], set: new Set(), tg: null }; go(e, 'loop', N.loop.give); pose(e, 'low'); say(z, e, 'SSSSS', '#ffb060');
    },
    // fire of its own, for when it hasn't the length to draw a ring (docs/wiki/46-naga.md "Fire and lightning that are meant for you")
    spit(e, z) { const S = N.spit; pose(e, 'open'); e.gobs = e.soft ? S.last : Math.round(S.n + (S.last - S.n) * clamp((S.at - e.segs.length) / (S.at - N.softAt), 0, 1)); e.gob = 0; go(e, 'spit', S.tell); say(z, e, 'HRRK', '#ffb060'); FX.kindle(z, e, 'spit'); },
    breath(e, z) {
      const S = N.breath, p = z.player, q = ahead(e, p, 0.5); let T = S.tell; const at = (o) => Math.atan2((o.y - e.y) * AS, o.x - e.x), a = at(q), going = turnTo(a - at(p));
      e.puff = { a, dir: Math.abs(going) > 0.12 ? -Math.sign(going) : Math.random() < 0.5 ? 1 : -1, u: 0 }; const c = e.puff.cells = fan(e, z, a, e.puff.dir);   /* it starts on the side you are making for */
      if (e.round) { const set = setOf(c), me = c.find((o) => o.x === p.x && o.y === p.y), out = has(set, p) ? wayOut(z, set, 3) : 0; if (out >= 3) return MOVES.charge(e, z); T = Math.max(T, out * 1.15 + 0.5 - (me ? clamp((me.q + S.half - S.width) / (S.half * 2), 0, 1) * S.sweep : 0)); }   /* a wide one by a wall: time to walk out of it, or it does something else */
      pose(e, 'open'); e.ran = 0; e.singed = false; go(e, 'puff', T); e.puff.tell = T; mark(e, z, c, T + S.sweep * (S.twice ? 2 : 1) + (S.twice ? S.turn : 0), FIRE); say(z, e, 'HAAAA', '#ffb060'); FX.kindle(z, e, 'puff'); FX.fan(z, e, e.puff);
    },
    feed(e, z) {
      const b = beetles(z).sort((a, c) => len(a.x - e.x, a.y - e.y) - len(c.x - e.x, c.y - e.y))[0]; e.feedT = z.t + N.feed.every; if (!b) return rest(e, z, 0.2);
      e.prey = b; go(e, 'feed', N.feed.give); pose(e, 'low'); W.logOnce('naga:feed', 'The naga turns away from you and goes for a beetle.', 'c-acc');
    },
    door(e, z) {
      const D = N.door, p = z.player, inn = [];
      for (let s = 0.5; s < 14; s += 0.5) { const x = e.fx + Math.cos(e.ang) * s, y = e.fy + Math.sin(e.ang) * s / AS; if (!fits(Math.round(x), Math.round(y))) break; inn.push({ x, y }); }
      const back = Math.atan2((p.y - e.fy) * AS, p.x - e.fx); let out = null;
      for (const t of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const o = { x: p.x + Math.cos(back + t) * D.off, y: p.y + Math.sin(back + t) * D.off / AS * 0.7 }; if (fits(Math.round(o.x), Math.round(o.y)) && len(o.x - e.fx, o.y - e.fy) > 20 && !e.segs.some((s) => len(s.x - o.x, s.y - o.y) < 9)) { out = o; break; } }
      if (!out || inn.length < 12) return MOVES.charge(e, z);
      const B = lane(out, p, N.charge.past); e.path = inn.concat([Object.assign({ cut: true }, out)], B); e.chain = 1; e.runs = e.segs.length <= N.charge.threeAt ? 2 : 1; e.red = false;
      go(e, 'aim', D.tell); pose(e, 'cast'); say(z, e, 'OM', '#c8a0ff'); markRun(e, z, e.path, DOOR); FX.lane(z, e, e.path, DOOR, false); shutDoors(z); e.doorsShut = null; e.doored = true;
      [inn[inn.length - 1], out].forEach((c, k) => z.spawn({ kind: 'twcourtdoor', id: 'tw_courtdoor' + k, x: Math.round(c.x), y: Math.round(c.y) })); for (const d of doors(z)) FX.swirl(z, d);
    },
  };

  // a bolt: a straight line that comes back off the walls. A hedge stops it and goes up; a column stops it and cracks
  function ray(e, z, a) {
    const cells = [], line = [], turns = [], seen = new Set(), cols = z.entities.filter((o) => o.kind === 'twcolumn' && !o.falling); let x = e.x, y = e.y, ux = Math.cos(a) / 2, uy = Math.sin(a) / AS / 2, left = N.bolt.bounces, low = null, col = null;
    for (let s = 0; s < N.bolt.range; s += 0.5) {
      x += ux; y += uy; const rx = Math.round(x), ry = Math.round(y);
      if (!inside(rx, ry)) { if (left-- <= 0) break; if (rx < 1 || rx > CW - 2) ux = -ux; if (ry < 1 || ry > CH - 2) uy = -uy; x += ux * 2; y += uy * 2; turns.push([rx, ry]); continue; }
      if (s < 7) continue;
      if ((low = z.low.find((q) => inRect(q, rx, ry)))) break;
      if ((col = cols.find((q) => inRect({ x: q.x, y: q.y, w: CLW, h: CLH }, rx, ry)))) break;
      line.push([x, y]); for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1]]) { const k = rx + i + (ry + j) * CW; if (!seen.has(k) && inside(rx + i, ry + j)) { seen.add(k); cells.push({ x: rx + i, y: ry + j }); } }
    }
    if (line.length) turns.push(line[line.length - 1]); return { cells, seen, low, col, line, turns };
  }
  // the ground its breath goes over, from where it starts to where it stops. A standing column keeps off what is behind it
  function fan(e, z, a, dir) {
    const S = N.breath, cols = z.entities.filter((o) => o.kind === 'twcolumn' && !o.falling && !o.dead), seen = new Set(), out = [], H = S.half + S.width;
    for (let q = -H; q <= H; q += 0.02) { const b = a + q * dir; for (let s = S.from || 4; s < S.reach; s += 0.5) {
      const x = Math.round(e.x + Math.cos(b) * s), y = Math.round(e.y + Math.sin(b) * s / AS), k = y * CW + x; if (!inside(x, y) || cols.some((o) => inRect({ x: o.x, y: o.y, w: CLW, h: CLH }, x, y))) break;
      if (!seen.has(k)) { seen.add(k); out.push({ x, y, q, s, i: Math.max(0, (q + S.half + S.width) / (S.half * 2)) }); }   /* i: when the flames have gone by, 0 to 1 and a bit */
    } }
    return out;
  }
  // burning ground: it scorches whoever walks into it, and goes out by itself. Not on water
  function burn(e, z, cells, T) {
    const c = cells.filter((q) => !waterAt(z, q.x, q.y) && !z.tileSolid(q.x, q.y)); if (e.can) run('burn', z, cells, e); if (!c.length) return; const tg = z.telegraph(c, T, () => {}, '#8a3a1a', { style: 'ground', glyphs: '^\'' }); tg.naga = tg.burning = true; /* burning: patches that lie over each other don't put each other's flames out (fx.js) */ FX.burning(z, tg, c, T);
    const B = z.burns = (z.burns || []).filter((b) => z.t < b.until); B.push({ until: z.t + T, set: setOf(c), tg, at: z.t }); while (B.length > 12) { const o = B.shift(); z.telegraphs = z.telegraphs.filter((q) => q !== o.tg); }
  }
  function scorch(e, z) { const p = z.player; if (z.t > (e.burnT || 0) && mayStrike(z) && (z.burns || []).some((b) => z.t < b.until && has(b.set, p))) { e.burnT = z.t + 0.7; hurt(e, N.loop.line, 'the burning ground', { hit: false }); } }
  // something it threw at you, sent back by a shield (G.turnsBack): the nearest ring to you that isn't broken yet cracks
  function sentBack(e, z, bolt) {
    const p = z.player, n = G.shieldCracks ? G.shieldCracks() : 1, near = e.segs.filter((s) => !s.crack && !s.lump).sort((a, b) => len(a.x - p.x, a.y - p.y) - len(b.x - p.x, b.y - p.y)).slice(0, n);
    for (const s of near) { crack(e, z, s); W.fx.jag(z, [[p.x, p.y], [(p.x + s.x) / 2, (p.y + s.y) / 2 - 1], [s.x, s.y]], { t: 0.35, color: bolt ? '#f0f8ff' : '#ffe0a0', glow: bolt ? '#5a90ff' : '#ff7a20' }); } FX.jolt(z, p.x, p.y, 5, 0.25); console.log('[naga] sent back:', near.length, 'cracked');
  }
  // one ball of fire, out of its mouth and over everything to where it comes down
  function gob(e, z, to) {
    const S = N.spit, x = Math.round(to.x), y = Math.round(to.y), cells = disc(x, y, S.rx, S.ry), set = setOf(cells);
    z.telegraph(cells, S.fly, () => {
      if (e.dead) return; flashCells(z, cells, 0.25, '#ffa050', 1.3); FX.burst(z, x, y); for (const q of z.low.slice()) if (cells.some((c) => inRect(q, c.x, c.y))) flatten(z, q);
      if (has(set, z.player) && mayStrike(z)) { if (G.turnsBack && G.turnsBack({ x, y }, z, 'a ball of fire')) return sentBack(e, z); hurt(e, S.hit, 'the naga\'s ball of fire', { hit: false }); } if (!gone(z)) burn(e, z, disc(x, y, S.rx - 2, S.ry - 1), S.burn);
    }, FIRE, { style: 'shadow', full: true }).naga = true; FX.gob(z, e, x, y, S.fly);
  }
  const sparkBox = (s) => ({ x: s.x - RX - N.current.bx, y: s.y - RY - N.current.by, w: 7 + N.current.bx * 2, h: 4 + N.current.by * 2 });
  const sparkMark = (e, z, k, t) => { const s = e.segs[k]; if (s) { mark(e, z, cellsOf(sparkBox(s)), t, BLUE); FX.crackle(z, e, s, t, sparkBox); } };

  // ---------------------------------------------------------------- the doorway's two rings: open to you as well
  G.registerEntityKind('twcourtdoor', { layer: 1, verb: () => 'step through', defaults: { solid: false, glyph: 'O', color: '#c8a0ff', name: 'a ring of light', desc: 'A ring of violet light standing on the stones. You can see another part of the court through it.', light: { radius: 3, color: '#c8a0ff', intensity: 1, flicker: 0.2 } },
    init(e) { e.sprite = ['  .oOo.  ', ' o     o ', 'O       O', ' o     o ', '  \'oOo\'  ']; e.spriteAnchor = { x: 4, y: 2 }; e.footprint = true; },
    onStep(e, z) {
      const n = z.find('tw_naga'), o = z.entities.find((q) => q.kind === 'twcourtdoor' && q !== e && !q.dead); if (!o || z.t < (z.doorT || 0)) return;
      if (n && (n.st === 'aim' || [n].concat(n.segs).some((s) => len(s.x - e.x, s.y - e.y) < 9 || len(s.x - o.x, s.y - o.y) < 9))) return;   // the naga is still going through
      z.doorT = z.t + 1; W.teleport(o.x, o.y); TWL.naga.setDown(z, o.x, o.y); W.log('You step through the ring and come out across the court.', 'c-acc'); console.log('[naga] you take the doorway');
    } });
  const doors = (z) => z.entities.filter((q) => q.kind === 'twcourtdoor'), shutDoors = (z) => { for (const d of doors(z)) z.remove(d); };

  // ---------------------------------------------------------------- beetles
  const free = (z, x, y) => x > 1 && y > 1 && x < CW - 2 && y < CH - 2 && !z.blocked(x, y);
  G.registerEntityKind('twcourtbeetle', { layer: 4, verb: () => null, defaults: { glyph: '•', color: '#8ab0ff', solid: false, name: 'a gloaming beetle', light: { radius: 1.6, color: '#8ab0ff', intensity: 0.7, flicker: 0.2 } },
    init(e) { e.runs = 0; e.runT = 0; },
    onTick(e, dt, z) {
      if (e.perch || (e.runT -= dt) > 0) return; const p = z.player, d = len(p.x - e.x, p.y - e.y), n = z.find('tw_naga');
      if (n && n.prey === e) return;   // the naga looks at it, and it can't move
      const from = d < 14 && e.runs < 18; if (from) e.runs++; else if (d > 26) e.runs = 0;
      e.runT = from ? 0.045 : 0.5; const c = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && free(z, e.x + a, e.y + b)) c.push({ x: e.x + a, y: e.y + b });
      if (!c.length) return; const to = from ? c.sort((a, b) => len(b.x - p.x, b.y - p.y) - len(a.x - p.x, a.y - p.y))[0] : c[Math.floor(Math.random() * c.length)]; e.x = to.x; e.y = to.y;
    },
    // each hedge's beetle is yours once a save (dying and coming back must not be a beetle farm); after that catching one
    // only keeps it from the naga
    onStep(e, z) {
      const paid = z.data.paid = z.data.paid || {}; if (e.from != null && !paid[e.from] && !G.rematch.called('naga') && !z.def.courtRound) { paid[e.from] = 1; TWL.beetles.take(e, z); return; }
      if (!z.find('tw_naga')) { const q = G.pick(z.hedge.filter((h) => !h.gone && h !== e.perch)); if (!q) return; e.x = q.x + (q.w >> 1); e.y = q.y + (q.h >> 1); e.perch = q; W.logOnce('naga:pets', 'The beetle goes up your sleeve, out at your collar and into another hedge.', 'muted'); return; }   // nobody to save it from now
      z.remove(e); z.float(e.x, e.y, '•', '#8ab0ff', 0.8); W.log('You catch the beetle and put it over the wall, where the naga can\'t get it.', 'c-acc'); console.log('[naga] beetle put over the wall');
    } });
  const loose = (z, x, y, perch, from) => { z.beetleN = (z.beetleN || 0) + 1; return z.spawn({ kind: 'twcourtbeetle', id: 'tw_courtbeetle' + z.beetleN, x, y, perch: perch || null, from }); };
  function swallow(e, z, b) {
    z.remove(b); e.prey = null; if (!e.segs.length) return; W.log('The naga swallows the beetle, and you can see the lump going down.', 'c-bad'); console.log('[naga] swallows a beetle');
    e.lump = { s: e.segs[0], t: N.feed.lump, from: b.from }; e.segs[0].lump = true; dress(e);
  }
  function lumpDown(e, z, dt) {
    const L = e.lump; if (!L || (L.t -= dt) > 0) return; const k = e.segs.indexOf(L.s); L.s.lump = false; L.t = N.feed.lump;
    if (k >= 0 && k + 1 < e.segs.length) { L.s = e.segs[k + 1]; L.s.lump = true; dress(e); return; }
    e.lump = null; if (e.soft || e.segs.length >= N.rings) { dress(e); return; }
    e.grown = (e.grown || 0) + 1; e.segs.push(ringEnt(e, z)); e.hp += ringHp(e); dress(e); W.log('The naga\'s tail grows a ring longer.', 'c-bad'); console.log('[naga] grew a ring,', e.segs.length);
  }
  const ringHp = (e) => Math.round(N.ring * e.mul);
  function ringEnt(e, z) { e.ringN = (e.ringN || 0) + 1; const s = z.spawn({ kind: 'enemy', enemy: 'twnagabody', id: 'tw_nagaring' + e.ringN, x: e.x, y: e.y, seg: true, redirect: () => (e.dead ? null : e), rhp: ringHp(e) }); s.boss = true; s._met = true; return s; }

  // its head after the fight: eyes shut, for a couple of seconds, then loose scales
  G.registerEntityKind('twcourtdead', { layer: 3, verb: () => null, defaults: { solid: false, glyph: 'N', color: '#8a9a8a', name: 'the naga\'s head', desc: 'The naga\'s head, lying still on the stones.' },
    init(e) { e.sprite = ['   _/\\ /\\_   ', ' /~~~\\ /~~~\\ ', '{~~(-)x(-)~~}', ' \\~~\\___/~~/ ', '   \\_/Y\\_/   ']; e.spriteAnchor = { x: HX, y: HY }; e.footprint = true; e.spriteBg = '#24302a'; e.left = 2.4; },
    onTick(e, dt, z) { if ((e.left -= dt) > 0) return; z.remove(e); put(z, { x: e.x - HX, y: e.y - HY, w: HX * 2 + 1, h: HY * 2 + 1 }, (x, y) => ((x * 5 + y * 3) % 3 ? 's' : null), (x, y) => !z.tileSolid(x, y) && !waterAt(z, x, y)); z.invalidate(); } });

  // ---------------------------------------------------------------- hurting it
  const byHand = (opts) => !!opts && (opts.src === 'melee' || opts.src === 'thorns' || opts.src === 'column');
  function countered(z, opts, part) {
    if (byHand(opts)) return false; const p = z.player, b = part.enemy === 'twnaga' ? [HX, HY] : [RX, 2];
    if (len(Math.max(0, Math.abs(p.x - part.x) - b[0]), Math.max(0, Math.abs(p.y - part.y) - b[1])) <= N.near * 3) return false;
    z.float(part.x, part.y, '~', '#b0a0ff', 0.5); W.logOnce('naga:counter', 'The naga says a word, and your light falls apart in the air before it lands.', 'muted'); return true;
  }
  // one cast counts once, however many parts of it the spark goes through
  const again = (e, z, opts) => { if (byHand(opts)) return false; if (e.castT != null && z.t - e.castT < 0.35) return true; e.castT = z.t; return false; };
  function crack(e, z, s) { s.crackT = z.t + N.mend; if (s.crack) return; s.crack = true; dress(e); FX.cracked(z, s); z.float(s.x, s.y, 'crack', '#ff9a7a', 0.7); }
  function mend(e, z) { let any = false; for (const s of e.segs) if (s.crack && z.t > s.crackT) { s.crack = s.alone = false; any = true; } if (any) dress(e); }
  function soften(e, z) {   // two rings or fewer: the crest splits, and it stays split
    if (e.soft || e.segs.length > N.softAt) return; e.soft = true; pose(e, 'up'); FX.splits(z, e); e.color = '#ffb08a'; e._rgb = W.rgb(e.color); e.stormT = 1.5;
    W.log('The crest on the naga\'s head splits down the middle, and the sky over the court starts to crackle.', 'c-good'); console.log('[naga] head soft');
  }
  function drop(e, z, s, first) {   // a ring comes off
    e.segs = e.segs.filter((o) => o !== s); e.hp -= s.rhp; s.rhp = 0; if (!(first && e.can && run('shed', e, z, s))) FX.shed(z, s); z.remove(s);
    put(z, rbox(s), (x, y) => ((x * 5 + y * 3) % 4 === 0 ? 's' : null), (x, y) => !z.tileSolid(x, y) && !waterAt(z, x, y));
    if (e.lump && e.lump.s === s) { const from = e.lump.from; e.lump = null; loose(z, s.x, s.y, null, from); }
  }
  // `amount` comes off this ring. A cracked one that goes takes up to N.tear of the rings behind it with it
  function ringHurt(e, z, s, amount, dent) {
    const n = Math.min(s.rhp - (dent ? 1 : 0), Math.max(1, Math.round(amount))); if (n > 0) { s.took = n; s.rhp -= n; e.hp -= n; s.hitT = 0.12; z.float(s.x, s.y, n, '#f4d35e', 0.55); }
    if (s.rhp > 0) return;
    const k = e.segs.indexOf(s), with_ = s.crack && !s.alone ? e.segs.slice(k + 1, k + 1 + N.tear) : []; drop(e, z, s, true); for (const o of with_) drop(e, z, o);
    if (!e.segs.length) W.log('The last of the naga\'s body breaks off, and only the head is left.', 'c-acc'); else if (with_.length) W.log('The naga breaks where its scales were cracked, and all the rings behind come off too.', 'c-good'); else if (!e.saidEnd) { e.saidEnd = true; W.log('A ring breaks off the end of the naga, and it moves faster without it.', 'c-acc'); }
    e.dashT = Math.max(e.dashT || 0, N.tail.dashT);   // and what is left of it pulls away from you
    console.log('[naga] broken off:', 1 + with_.length, 'left:', e.segs.length); soften(e, z); dress(e);
  }
  G.on('flash', (z) => { const e = z && z.def.court && z.find('tw_naga'); if (e && !e.dead) W.logOnce('naga:flash', 'The flash doesn\'t bother the naga, because it has no eyelids.', 'muted'); });
  G.registerEnemy({ id: 'twnaga', dayOk: true, spriteWhole: true, noSting: true, noReel: true, name: 'naga', deathText: 'The naga goes down with a noise like a cartload of plates, and its scales come loose and roll about on the stones.', glyph: 'N', color: '#6ac08a', hp: N.headHp + N.rings * N.ring, atk: 0, def: N.def, speed: 1, sight: 90, boss: true, layer: 4,
    drops: { fireflies: N.ff, items: [{ id: 'gloambeetle', q: N.beetles }, { id: 'nagascale', q: N.scales }, { id: 'nagatooth', q: window.REALM_TUNING.NAGA.first.teeth }, { id: 'nagatrophy', q: 1 }] },
    desc: 'A snake as thick as a cart, with green scales and a gold crest. It has a face that\'s nearly a person\'s, and its lips keep moving.',
    onFlash: (e) => { e.stun = 0; },   // its line is said from the 'flash' event above, after the engine's own
    onDamage: (e, amount, opts, z) => {
      if (e.st === 'arrive') return 0; if (e.st === 'sleep') e.woken = true; if (countered(z, opts, e) || again(e, z, opts)) return 0;
      let n = Math.max(1, Math.round(amount * (e.soft ? 1 : N.armour) * (byHand(opts) ? 1 : N.spell)));
      // until the crest splits the head can lose half of its own at most
      if (!e.soft) { W.logOnce('naga:hard', 'Your blow slides off the naga\'s scales.', 'muted'); n = Math.min(n, e.headHp - Math.ceil(N.headHp * e.mul / 2)); if (n <= 0) { z.float(e.x, e.y, '~', '#8c86a8', 0.5); return 0; } }
      e.headHp -= n; if (e.headHp <= 0) { G.ui.holdFinds(2600); return e.hp; }   /* held here, because the drops are given before onDeath */
      if (e.soft) { e.soreHp = (z.t - (e.soreT || -9) < 3 ? e.soreHp : 0) + n; e.soreT = z.t; if (e.soreHp >= N.sore * e.mul && ['circle', 'rest', 'slammed', 'poise', 'spit', 'puff'].includes(e.st)) { e.soreHp = 0; e.then = null; e.again = false; circle(e, z); e.dashT = N.tail.dashT; e.biteCd = Math.max(e.biteCd || 0, 1); /* it stands still to bite, and would never get away */ console.log('[naga] pulls its head away'); } }
      return n;
    },
    onDeath: (e, z) => {
      FX.death(z, e, e.segs); clearTells(e, z); endLoop(e, z); shutArch(z, false); shutDoors(z); if (e.can) run('end', z, e); z.telegraphs = z.telegraphs.filter((t) => !t.naga); for (const s of e.segs) z.remove(s); e.segs = []; z.fight = false;
      for (const c of z.entities) if (c.falling) c.falling = false;
      z.spawn({ kind: 'twcourtdead', id: 'tw_courtdead', x: e.x, y: e.y });
      const first = !G.flag('twnagaDead'); if (z.def.courtWon) z.def.courtWon(z, e); else if (!first) TWL.nagaBeaten(z, e);   /* a rematch: twilight-court.js counts it and gives what it leaves */
      G.setFlag('twnagaDead'); G.setFlag('nagaTeeth'); if (first) z.data.wreck = { low: z.hedge.filter((q) => q.gone).map((q) => q.k), cols: z.fallen, lean: z.entities.filter((c) => c.kind === 'twcolumn' && c.lean).map((c) => c.k), basin: !!z.wet, fires: z.spilt }; G.discover('n_twnaga'); console.log('[naga] dead');
    },
    ai });
  G.registerEnemy({ id: 'twnagabody', dayOk: true, spriteWhole: true, noSting: true, noReel: true, name: 'naga', glyph: '#', color: '#58b07a', hp: 9999, atk: 0, def: N.def, speed: 0, sight: 0, drops: {}, desc: 'The naga\'s body, covered in scales as big as roof tiles.',
    onFlash: (s) => { s.stun = 0; },
    onDamage: (s, amount, opts, z) => {
      const e = s.redirect && s.redirect(); if (!e || e.dead || s.dead || e.st === 'arrive') return 0; if (e.st === 'sleep') e.woken = true;
      if (countered(z, opts, s) || again(e, z, opts)) return 0;
      if (!isSoft(e, s)) W.logOnce('naga:hard', 'Your blow slides off the naga\'s scales.', 'muted');
      if (s.lump && byHand(opts)) {
        const at = W.spriteCells(s).flatMap((c) => [[c.x + 1, c.y], [c.x - 1, c.y], [c.x, c.y + 1], [c.x, c.y - 1]]).find(([x, y]) => free(z, x, y)) || [s.x, s.y];
        s.lump = false; loose(z, at[0], at[1], null, e.lump && e.lump.from); e.lump = null; dress(e); W.log('The beetle pops back out between two of the naga\'s scales.', 'c-good'); console.log('[naga] beetle knocked out');
      }
      ringHurt(e, z, s, amount * share(e, s) * (byHand(opts) ? 1 : N.spell)); return 0;
    },
    ai: () => {} });

  // ---------------------------------------------------------------- the AI
  function ai(e, z, dt) {
    const p = z.player; e.atkCd = 99; e.engaged = true; e.lostT = 0; e.headMoved = false;
    if (e.st === 'sleep') { if (!e.woken && len(p.x - MID.x, p.y - MID.y) > WAKE) return; W.log('The heap of coils round the basin lifts its head and looks at you.', 'c-bad'); console.log('[naga] wakes'); shutArch(z, true); z.fight = true; FX.wakes(z, e); FX.neck(z, e); circle(e, z); return; }
    if (e._aiT != null && z.t - e._aiT > 0.2 && !FIRM.has(e.st)) { endLoop(e, z); e.then = null; e.prey = null; e.path = []; circle(e, z); }   // a daze from outside (a bell) ends whatever it was at
    e.went = (e.went || []).filter((q) => z.t - q.t < 0.4); if (z.thrown || (e.went.length && len(p.x - e.went[e.went.length - 1].x, p.y - e.went[e.went.length - 1].y) > 12)) { e.went = []; z.thrown = 0; } e.went.push({ t: z.t, x: p.x, y: p.y });   // where you have been going (not where you were thrown or stepped through a ring to)
    e._aiT = z.t; e.t -= dt; e.dashT = Math.max(0, (e.dashT || 0) - dt); e.biteCd = Math.max(0, (e.biteCd || 0) - dt);
    mend(e, z); lumpDown(e, z, dt); guard(e, z, dt); if (gone(z)) return; bite(e, z, dt); if (gone(z)) return; scorch(e, z); if (gone(z)) return; if (e.soft) storm(e, z, dt); if (gone(z)) return;
    if (z.wet && z.floodK < N.water.sizes.length - 1 && z.t > z.floodT) flood(z, z.floodK + 1);
    if (e.can && e.st !== 'arrive') { run('tick', e, z, dt); if (gone(z) || e.dead) return; }
    if (e.snap || e.snapBack) e.t += dt; else STATES[e.st](e, z, dt, p);   // it stops for a bite, and then goes on with what it was at
    if (gone(z) || e.dead) return; animate(e, z, dt);
    // its doorway stays a while after the last of it is through
    if (doors(z).length && e.st !== 'aim' && e.st !== 'charge' && !e.trail.some((q) => q.cut && e.trail[0].s - q.s < N.first + e.segs.length * N.spacing)) { if (e.doorsShut == null) e.doorsShut = z.t + N.door.stay; if (z.t > e.doorsShut) { shutDoors(z); e.doorsShut = null; } }
    placeBody(e, z); brush(e, z);
  }
  // its mouth: when you are beside the head it stops, draws its head back, and in the last of the wind-up throws it at you,
  // faster than it ever charges. The ground round it is marked from the start, and it only gets you if you stayed there
  function bite(e, z, dt) {
    const p = z.player, b = e.lunge; if (e.snapBack) { e.snapBack = Math.max(0, e.snapBack - dt); if (!e.snapBack) pose(e, 'up'); return; }
    if (e.snap) {
      const was = e.snap; e.inSnap = headGap(e, p) <= 3 ? e.inSnap + dt : 0; e.snap = Math.max(0, e.snap - dt);
      if (was > N.biteHit && e.snap <= N.biteHit) { aimBite(e, p); FX.lunge(z, e); }
      if (e.snap > 0) return; e.snapBack = N.biteBack; e.biteCd = N.biteEvery; pose(e, 'shut'); e.off = [b.x, b.y]; FX.snap(z, e); if (e.inSnap >= 0.45 && mayStrike(z)) hurt(e, N.bite, 'the naga\'s teeth'); z.float(e.x, e.y - HY, 'SNAP', '#e0c890', 0.5); return;
    }
    if (['circle', 'rest', 'feed', 'turn', 'slammed'].includes(e.st) && e.biteCd <= 0 && headGap(e, p) <= 3 && mayStrike(z)) {
      const T = N.biteTell + footing(z); e.snap = T; e.inSnap = 0; e.lunge = {}; aimBite(e, p); pose(e, 'open'); FX.jaws(z, e); const tg = markOwn(e, z, [], T, TAILC); tg.follow = () => (e.snap > 0 ? cellsOf({ x: e.x - HX - 3, y: e.y - HY - 3, w: HX * 2 + 7, h: HY * 2 + 7 }).filter((c) => !inRect(underHead(e), c.x, c.y)) : []);
    }
  }
  function aimBite(e, p) { const dx = p.x - e.x, dy = (p.y - e.y) * AS, l = Math.hypot(dx, dy) || 1, r = Math.min(l, 8); Object.assign(e.lunge, { ux: dx / l, uy: dy / l, x: dx / l * r, y: dy / l * r / AS }); }
  // where its drawing is, each step: the head's offset (FX.offset), a flick of the tongue, scales sliding, a tail that rattles
  function animate(e, z, dt) {
    const o = e.off = FX.offset(e, z); e.spriteAnchor = { x: HX - Math.round(o[0]), y: HY - Math.round(o[1]) };
    if (['circle', 'rest'].includes(e.st) && !e.snap && (e.tongueT = (e.tongueT == null ? 1 : e.tongueT) - dt) <= 0) { e.tongueT = rnd(1.2, 3); FX.tongue(z, e); }
    if (['circle', 'rest'].includes(e.st) && !e.snap && !e.snapBack && speed(e) > 20 && z.t > (e.dustT || 0)) { e.dustT = z.t + 0.12; FX.hurry(z, e, speed(e)); }
    const f = Math.floor(e.trail[0].s / 3) & 1, t = e.segs[e.segs.length - 1]; for (const s of e.segs) { if (s.look === 'hard') s.sprite = WINDS(e) ? (f ? RING.up2 : RING.up) : f ? RING.hard2 : RING.hard; const r = s === t && e.whip && !W.fx.calm() ? Math.round(Math.sin(z.t * 60)) : 0; if (s.spriteAnchor.x !== RX - r) s.spriteAnchor = { x: RX - r, y: RY }; }
  }
  // it minds its tail. Stay about it (blows or not) and the tail lashes round, then slips away; keep at it and the head comes back for you
  function guard(e, z, dt) {
    const L = N.tail, t = e.segs[e.segs.length - 1], p = z.player, near = t && len(Math.max(0, Math.abs(p.x - t.x) - RX), Math.max(0, Math.abs(p.y - t.y) - 2)) < L.near;
    e.tailT = Math.max(0, (e.tailT || 0) + (near ? dt : -dt * 0.5));
    if (e.whip) { if ((e.whip.t -= dt) > 0) return; const c = e.whip; e.whip = null; e.dashT = L.dashT; if (has(c.cells, p) && mayStrike(z)) hurt(e, L.hit, 'the naga\'s tail', { knock: { dx: Math.sign(p.x - c.x) || 1, dy: 0, n: N.knock } }); return; }
    if (!t || e.tailT < L.warn || z.t < (e.whipT || 0) || !mayStrike(z) || e.snap || !['circle', 'rest', 'poise'].includes(e.st)) return;
    e.tailT = L.warn * 0.3; e.whipT = z.t + L.every;
    if (e.lashes && inView(e, p)) { e.lashes = 0; console.log('[naga] the head comes back for its tail'); return begin(e, z, len(p.x - e.x, p.y - e.y) < N.slam.reach && Math.random() < 0.5 ? 'slam' : e.last === 'current' ? 'charge' : Math.random() < 0.5 ? 'current' : 'charge'); }
    e.lashes = 1; const cells = disc(t.x, t.y, L.r, L.r / AS); e.whip = { t: L.tell, x: t.x, cells: setOf(cells) }; markOwn(e, z, cells, L.tell, TAILC); FX.tail(z, e, t.x, t.y + 0.5, L.r); console.log('[naga] lashes its tail');
  }
  // the last part: lightning comes down while it goes on with everything else. Some of it falls round you, and some comes after
  // you: one on you, then where you are making for. With another blow on its way only the one on you (and `mercy` between hits)
  function storm(e, z, dt) {
    const S = N.storm, p = z.player; if (e.chase && (e.chase.t -= dt) <= 0) { const c = e.chase; c.t = S.gap; if (--c.n <= 0) e.chase = null; if (mayStrike(z) && !striking(e)) bolts(e, z, [ahead(e, p, S.tell)]); }
    if ((e.stormT -= dt) > 0) return; e.stormT = S.every; if (!mayStrike(z)) return;
    const at = [{ x: p.x, y: p.y }]; for (let k = 0; k < S.n; k++) { const a = Math.random() * TAU, r = rnd(14, 30); at.push({ x: clamp(p.x + Math.cos(a) * r, 4, CW - 5), y: clamp(p.y + Math.sin(a) * r / AS, 3, CH - 4) }); }
    bolts(e, z, at); e.chase = { n: S.chase - 1, t: S.gap };
  }
  const striking = (e) => ['aim', 'charge', 'turn', 'rear', 'wind', 'cast', 'shut', 'puff', 'spit', 'feint', 'grab', 'sweep', 'dive', 'spout'].includes(e.st);
  function bolts(e, z, at) {
    z.skyT = z.t + N.storm.tell + 0.2; const S = N.storm, cells = at.flatMap((q) => disc(Math.round(q.x), Math.round(q.y), S.rx, S.ry)), set = setOf(cells);
    z.telegraph(cells, S.tell, () => { if (e.dead) return; flashCells(z, cells, 0.2, '#cfe4ff', 1.4); for (const q of at) FX.skyfall(z, Math.round(q.x), Math.round(q.y)); if (e.can) run('sky', e, z, at); if (has(set, z.player) && mayStrike(z)) hurt(e, S.hit, 'the naga\'s lightning out of the sky', { hit: false }); }, BLUE, { style: 'shadow', full: true }).naga = true; for (const q of at) FX.sky(z, Math.round(q.x), Math.round(q.y), S.tell);
  }
  const STATES = {
    arrive(e, z, dt, p) {   // nothing it does here can hurt you, and nothing can hurt it
      const C = { x: MID.x, y: MID.y }, v = 58; if (e.turned < TAU * (e.round > 1 ? 0.5 : 1.02)) { const a = Math.atan2((e.fy - C.y) * AS, e.fx - C.x), b = e.wasA == null ? a : e.wasA; e.turned += Math.abs(turnTo(a - b)); e.wasA = a; around(e, dt, C, 62, 25, v); if (Math.random() < dt * 6) FX.hurry(z, e, 30); return; }
      if (!e.saw) { steer(e, dt, e.lure.x, e.lure.y, 40, 7); if (len(e.lure.x - e.fx, e.lure.y - e.fy) > 3) return; e.saw = 1; e.t = 1.5; pose(e, 'open'); TWL.lureEaten(z, e); return; }
      if (e.t > 0) { if (e.t < 0.9 && e.saw === 1) { e.saw = 2; pose(e, 'low'); say(z, e, 'HSSSSS', '#ff7a5a'); FX.wakes(z, e); } return; }
      FX.neck(z, e); circle(e, z);
    },
    circle(e, z, dt, p) {
      const [rx, ry] = N.oval, k = 0.7 + 0.3 * e.segs.length / N.rings; around(e, dt, ringMid(p, rx * k, ry * k), rx * k, ry * k, speed(e));
      if (e.t <= 0 && !e.whip && mayStrike(z) && (inView(e, p) || e.t < -6) && (e.t < -4 || !boxed(z))) choose(e, z);   // nothing starts from where you can't see it, or while you're shut in
    },
    rest(e, z) { if (e.t <= 0) circle(e, z); },
    poise(e, z) { if (e.t <= 0) { e.then = null; return rest(e, z); } if (!mayStrike(z) || e.whip || boxed(z)) return; const k = e.then; e.then = null; e.last = k; console.log('[naga] then', k); MOVES[k](e, z); },
    aim(e, z) { if (e.t > 0) return; if (e.can && run('launch', e, z)) return; e.struck = false; go(e, 'charge', 9); FX.launch(z, e, e.red); },
    charge(e, z, dt, p) {
      let left = N.charge.speed * Math.pow(N.quicker, (N.rings - e.segs.length) / 2) * dt;
      while (left > 0 && e.path.length) {
        left -= 0.5; e.ran = e.long - e.path.length; const c = e.path.shift(), o = { x: e.fx, y: e.fy }; moveTo(e, c.x, c.y, c.cut); if (c.cut) FX.through(z, o, c); if (!c.cut) e.ang = Math.atan2((c.y - o.y) * AS, c.x - o.x);
        if (e.struck || !inHead(e, p)) continue; e.struck = true;
        const got = hurt(e, N.charge.hit, 'the naga\'s charge', { knock: { dx: Math.sign(Math.round(Math.cos(e.ang))), dy: Math.sign(Math.round(Math.sin(e.ang))), n: N.knock }, down: N.down }); console.log('[naga] charge:', got, e.red ? '(red)' : ''); if (gone(z)) return; if (got === 'hit') FX.struck(z, p, e.ang); else if (got === 'warded') FX.warded(z, p.x, p.y);
        if (got === 'warded' && !e.red) {   // met by a ward: it stops dead, the scales behind its head break and the run is off. No daze
          e.path = []; e.rush = null; e.then = null; e.wary = true; for (const s of e.segs.slice(0, 1)) crack(e, z, s); z.float(e.x, e.y - HY, 'THUD', '#9ad1ff', 1); W.log('The ring of fireflies stops the naga dead, and the scales behind its head break.', 'c-good'); e.biteCd = Math.max(e.biteCd || 0, N.wardBite); /* stopped dead means its teeth too, for a moment */ return rest(e, z, e.soft ? N.column.pin : 0.25);
        }
      }
      if (z.t > (e.wakeT || 0)) { e.wakeT = z.t + 0.05; FX.wake(z, e, e.red); }
      e.rush = { cells: e.path.filter((_, i) => i % 6 === 0).map((c) => ({ x: Math.round(c.x), y: Math.round(c.y) })) }; if (e.path.length) return; e.rush = null;
      const door = e.doored; e.doored = false; if (door && e.segs.length && Math.random() < 0.5) { e.then = 'current'; return follow(e, z); }
      if (e.chain < e.runs) { e.chain++; clearTells(e, z); pose(e, 'low'); return go(e, 'turn', 1.4); }
      e.chain = 0; if (e.can) run('did', e, z, 'charge'); if (Math.random() < 0.35 && len(p.x - e.x, p.y - e.y) < N.slam.reach) e.then = 'slam'; follow(e, z);
    },
    turn(e, z, dt, p) {   // between two runs it comes round on itself
      steer(e, dt, p.x, p.y, speed(e) * 1.3); const d = Math.abs(turnTo(Math.atan2((p.y - e.fy) * AS, p.x - e.fx) - e.ang));
      const seen = inView(e, p); if (((d < 0.35 && seen && len(p.x - e.x, p.y - e.y) > 16) || e.t <= (seen ? 0 : -2)) && mayStrike(z)) MOVES.charge(e, z);
    },
    rear(e, z, dt, p) {
      // up it goes, and for the last of the wind-up it is on its way: the body streams after it
      if (e.t <= N.slam.fly && !e.flying) { e.flying = { x: e.fx, y: e.fy }; pose(e, 'low'); }
      const o = e.flying; if (o) { const k = Math.min(1, 1 - Math.max(0, e.t) / N.slam.fly), D = len(e.at.x - o.x, e.at.y - o.y), to = D * k * k; for (let s = len(e.fx - o.x, e.fy - o.y) + 0.5; s < to; s += 0.5) moveTo(e, o.x + (e.at.x - o.x) * s / D, o.y + (e.at.y - o.y) * s / D); if (D > 1) e.ang = Math.atan2((e.at.y - o.y) * AS, e.at.x - o.x); }
      if (e.t > 0) return; clearTells(e, z); if (len(e.at.x - e.fx, e.at.y - e.fy) > 0.1) moveTo(e, e.at.x, e.at.y);
      go(e, 'slammed', N.slam.lie); e.biteCd = Math.max(e.biteCd, N.slam.lie); wreck(e, z); FX.slam(z, e); z.float(e.x, e.y - HY, 'WHUMP', '#e0c890', 0.8);
      if (has(e.hits, p) || inHead(e, p)) hurt(e, N.slam.hit, 'the naga\'s head coming down', { down: N.down, knock: { dx: Math.sign(p.x - e.x), dy: 0, n: N.knock } }); if (gone(z)) return; if (e.can) run('did', e, z, 'slam');
      const r = Math.random(); e.then = e.soft && !e.again && r < 0.6 ? 'slam' : !e.soft && r < 0.4 ? 'current' : null; e.again = e.then === 'slam';
    },
    slammed(e, z) { if (e.t <= 0) follow(e, z); },
    wind(e, z) { if (e.t <= 0) go(e, 'spark', 0); },
    spark(e, z, dt, p) {   // down the body a ring at a time, marked six rings ahead of it; in water, all of the water
      if (e.t > 0) return; const C = N.current, k = ++e.sparkK, s = e.segs[k]; if (!s) { if (e.can) run('did', e, z, 'current'); return follow(e, z); } e.t += C.step;
      const q = sparkBox(s); flashCells(z, cellsOf(q), C.step * 1.6, '#cfe4ff', 1.3); FX.spark(z, s, q); sparkMark(e, z, k + 6, C.step * 6); let hit = inRect(q, p.x, p.y);
      if (!e.shone && waterAt(z, s.x, s.y)) { e.shone = true; flashCells(z, wetCells(z), 0.3, '#9ac4ff', 1.1); FX.water(z, wetCells(z), 0.6); FX.jolt(z, MID.x, MID.y, 6, 0.3); if (waterAt(z, p.x, p.y)) hit = true; }
      // on its body it throws you off your feet (the owner, 2026-12-28: "more punishing to get lightning blasted by its body shock"); through water it is the lesser one
      if (hit && !e.sparkHit) { e.sparkHit = true; if (inRect(q, p.x, p.y)) { if (hurt(e, Math.max(C.water, C.hit / (z.mul || 1)) /* the same in a rematch, until what grows is more */, 'the lightning in the naga\'s body', { knock: { dx: Math.sign(p.x - s.x), dy: Math.sign(p.y - s.y), n: N.rub.shove }, down: C.down }) === 'hit' && !gone(z)) FX.jolt(z, p.x, p.y, 6, 0.3); } else hurt(e, C.water, 'the naga\'s lightning, in the water'); }
    },
    cast(e, z, dt, p) {
      if (e.t > 0) return; clearTells(e, z); const b = e.bolt; flashCells(z, b.cells, 0.2, '#cfe4ff', 1.4); FX.bolt(z, b.line, b.turns); let hit = has(b.seen, p); if (b.low) flatten(z, b.low); if (b.col) lean(z, b.col);
      if (hit && G.turnsBack && G.turnsBack(e, z, 'the bolt')) { hit = false; sentBack(e, z, true); }
      if (hit) hurt(e, N.bolt.hit, 'the naga\'s bolt of lightning'); if (gone(z)) return; if (e.can) run('did', e, z, 'bolt'); follow(e, z);
    },
    // round you, its belly leaving a burning line. Its middle goes for where you are making for, so the ring comes with you, slower
    // than you walk: fight on, or dawdle, and it closes round you; make off in one direction at once and you leave it behind.
    // It is shut when the head comes back to its own line with you (or the middle) inside, whatever shape that is by then
    loop(e, z, dt, p) {
      const L = e.loop, C = N.loop, R = C.R, a0 = Math.atan2((e.fy - L.c.y) * AS, e.fx - L.c.x), held = L.ready; L.ready = null;
      if (!held) { const m = ringMid(ahead(e, p, C.lead), R, R / AS), d = len(m.x - L.c.x, m.y - L.c.y), k = d > 0 ? Math.min(1, C.drift * dt / d) : 0; L.c.x += (m.x - L.c.x) * k; L.c.y += (m.y - L.c.y) * k; }
      if (!held) around(e, dt, L.c, R, R / AS, speed(e) * C.speed);
      if (!L.tg && Math.abs(len(e.fx - L.c.x, e.fy - L.c.y) - R) < 6) { L.tg = z.telegraph([], 60, () => {}, '#8a3a1a', { style: 'ground', glyphs: '^\'' }); L.tg.naga = true; L.cells = L.tg.cells; FX.line(z, e, L); }
      if (L.tg && !held) {
        L.swept += turnTo(Math.atan2((e.fy - L.c.y) * AS, e.fx - L.c.x) - a0) * e.dir; L.pts.push([e.fx, e.fy]);
        const X = Math.round(e.fx), Y = Math.round(e.fy); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [-1, 0]]) { const k = X + x + (Y + y) * CW; if (!L.set.has(k) && inside(X + x, Y + y)) { L.set.add(k); L.tg.cells.push({ x: X + x, y: Y + y }); } }
        if (has(L.set, p) && z.t > (e.burnT || 0) && mayStrike(z)) { e.burnT = z.t + 0.7; hurt(e, C.line, 'the burning line', { hit: false }); if (gone(z)) return; }
      }
      // it shuts only when you have a way out of it: with its own body across every way, it goes on round until there is one
      const ring = held || (z.t > (L.tryT || 0) && L.swept > TAU * 0.6 && closes(L.pts, p, L.swept > TAU * 1.5 ? L.c : null, 5 + clamp((L.swept - TAU) * 8, 0, 16))); let c = null, T = 9;   /* the longer it goes round, the wider the gap it closes over */
      if (ring && !held) { L.ready = ring; return; }   /* its body comes to rest before it looks for your way out */
      if (ring) { const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); c = cellsOf({ x: Math.floor(Math.min(...xs)), y: Math.floor(Math.min(...ys)), w: Math.ceil(Math.max(...xs) - Math.min(...xs)) + 1, h: Math.ceil(Math.max(...ys) - Math.min(...ys)) + 1 }).filter((q) => within(ring, q.x, q.y)); T = wayOut(z, setOf(c), 2); if (T >= 2) L.tryT = z.t + 0.25; }
      if (T < 2) {   // shut: everything inside what it drew. There is always time to walk out
        e.fire = c; e.hits = setOf(c); L.shutT = z.t; T = Math.max(C.shut, T * 1.15 + 0.55); L.outT = z.t + T + 0.6; console.log('[naga] ring shut', e.hits.has(p.y * CW + p.x) ? 'round you' : 'empty'); const tg = mark(e, z, c, T, FIRE), D = FX.creep(z, e, c, ring, T, tg); go(e, 'shut', T); e.fireT0 = T; pose(e, 'cast'); say(z, e, 'SHA', '#ffb060'); e.fireD = D;
      } else if (e.t <= 0 || len(p.x - L.c.x, p.y - L.c.y) > C.most) { if (z.t < (L.upT || 0) || !erupt(e, z, L)) return; console.log('[naga] ring left open'); follow(e, z); }
    },
    shut(e, z, dt, p) {
      if (e.t > 0) return; clearTells(e, z); flashCells(z, e.fire, 0.45, '#ffa050', 1.3); FX.blaze(z, e.fire, e.fireD); endLoop(e, z);
      if (has(e.hits, p) && mayStrike(z)) hurt(e, N.loop.hit, 'the naga\'s circle of fire', { hit: false }); if (gone(z)) return; if (e.can) run('did', e, z, 'loop'); e.dir = -e.dir; if (Math.random() < 0.6) e.then = 'charge'; follow(e, z);
    },
    // four balls of fire, eight by the end, one after another. Each is aimed as it leaves (aimAt): some at you, some where you will be when it comes down
    spit(e, z, dt, p) {
      const S = N.spit; e.ang += clamp(turnTo(Math.atan2((p.y - e.fy) * AS, p.x - e.fx) - e.ang), -dt * 2, dt * 2); if (e.t > 0) return;
      if (e.gob < e.gobs) { gob(e, z, aimAt(e, p, S.fly)); e.gob++; e.t += e.gob < e.gobs ? S.gap : S.fly; return; }
      if (e.can) run('did', e, z, 'spit'); if (Math.random() < 0.35) e.then = 'charge'; follow(e, z);
    },
    puff(e, z, dt, p) {   // drawing breath, then the flames go across
      const S = N.breath, f = e.puff; if (e.t > 0) return; f.on = true; const past = -e.t - S.sweep;
      if (S.twice && past > 0) {   // and back again, after a moment (49): all of it stays marked until the flames have been over it the second time
        if (!f.back) { f.back = true; e.singed = false; e.ran = 0; for (const o of f.cells) o.i = 1 + S.width / S.half - o.i; FX.turns(z, e, f); } f.u = 1 - clamp((past - S.turn) / S.sweep, 0, 1); e.ran = 1 - f.u; if (f.u <= 0) f.done = true;
      } else { f.u = Math.min(1, -e.t / S.sweep); e.ran = S.twice ? 0 : f.u; if (f.u >= 1 && !S.twice) f.done = true; }
      const at = -S.half + S.half * 2 * f.u;
      for (const q of z.low.slice()) if (f.cells.some((c) => Math.abs(c.q - at) < S.width && inRect(q, c.x, c.y))) flatten(z, q);
      const c = f.cells.find((o) => o.x === p.x && o.y === p.y); if (c && !e.singed && Math.abs(c.q - at) <= S.width && mayStrike(z)) { e.singed = true; hurt(e, S.hit, 'the naga\'s breath of fire', { hit: false }); if (gone(z)) return; }
      if (e.can) run('burn', z, f.cells.filter((q) => Math.abs(q.q - at) < S.width), e);
      if (f.done) { clearTells(e, z); if (e.can) run('did', e, z, 'breath'); follow(e, z); }
    },
    feed(e, z, dt) {
      const b = e.prey; if (!b || b.dead || !z.entities.includes(b)) { e.prey = null; W.logOnce('naga:fed', 'The naga misses the beetle and comes up with its mouth empty.', 'c-good'); return follow(e, z); }
      steer(e, dt, b.x, b.y, speed(e) * N.feed.speed, 6); if (inHead(e, b)) { swallow(e, z, b); return rest(e, z, 0.3); }
      if (e.t <= 0) { e.prey = null; rest(e, z, 0.3); }
    },
  };
  // seconds you need to walk out of `set` (cell keys), round whatever stands in the way; `most` if there is no way in that time
  const rough = (z, x, y) => (z.craters || []).some((c) => ((x - c.x) / c.rx) ** 2 + ((y - c.y) / c.ry) ** 2 <= 1);   // broken paving, which slows you (twilight-naga-more.js)
  const footing = (z) => (z.craters && rough(z, z.player.x, z.player.y) ? 0.25 : 0);   // what a warning of fixed length gets on top while you stand on broken paving
  function wayOut(z, set, most) {
    const p = z.player, step = W.STEP_TIME / Math.max(0.2, G.stats().speed || 1) / W.scale(), ax = step * W.stepMul(1, 0), ay = step * W.stepMul(0, 1), best = new Map([[p.y * CW + p.x, 0]]), B = [[[p.x, p.y, 0]]];
    // Its body is a wall here even where you stand in it (it shoves you out to either side), the head at its full height, and a
    // gap counts only if there is a cell to spare all round you (but not in your first steps: you may be right beside it)
    const e = z.find('tw_naga'), wall = new Set(), tight = new Set(); for (const q of e ? [e].concat(e.segs) : []) { const w = q === e ? HX : RX, up = q === e ? HY : RY, dn = q === e ? HY : 3 - RY; for (let y = q.y - up - 1; y <= q.y + dn + 1; y++) for (let x = q.x - w - 1; x <= q.x + w + 1; x++) { const k = y * CW + x; tight.add(k); if (Math.abs(x - q.x) <= w && y >= q.y - up && y <= q.y + dn) wall.add(k); } }
    const body = (x, y) => wall.has(y * CW + x) || (tight.has(y * CW + x) && Math.abs(x - p.x) + Math.abs(y - p.y) > 3);
    if (body(p.x, p.y)) return most;
    // a lake of a mark: what is solid is looked up once, not asked of every creature for every cell
    let shut = (x, y) => z.blocked(x, y); if (set.size > 2500) { const S = new Set(); for (const o of z.entities) if (o.solid && !o.dead) for (let y = o.y - 5; y <= o.y + 5; y++) for (let x = o.x - 9; x <= o.x + 9; x++) if (W.occupies(o, x, y)) S.add(y * CW + x); shut = (x, y) => z.tileSolid(x, y) || S.has(y * CW + x); }
    for (let b = 0; b < B.length; b++) for (const [x, y, t] of B[b] || []) {
      if (!set.has(y * CW + x)) return t; if (t > best.get(y * CW + x)) continue;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (y + j) * CW + x + i, u = t + (i ? ax : ay) * (z.craters && rough(z, x, y) ? 1.4 : 1); if (u > most || !inside(x + i, y + j) || shut(x + i, y + j) || body(x + i, y + j) || (best.has(k) && best.get(k) <= u)) continue; best.set(k, u); const n = Math.max(b, Math.floor(u / 0.02)); (B[n] = B[n] || []).push([x + i, y + j, u]); }
    }
    return most;
  }
  // the warning a mark needs that is too big to step off: your own way out, or `least`
  const fairTell = (z, set, least) => (has(set, z.player) ? Math.max(least, Math.min(3.5, wayOut(z, set, 3.5)) * 1.15 + 0.55) : least);
  // (a ring with you in it; one round c, its middle, will do too if c is given)
  // has its head come back to its own line? The part of the line that makes the ring then, or null
  function closes(pts, p, c, gap) {
    const h = pts[pts.length - 1]; let s = 0; for (let i = pts.length - 2; i >= 0; i--) { s += len(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (s < 70 || len(pts[i][0] - h[0], pts[i][1] - h[1]) > gap) continue; const r = pts.slice(i); if (within(r, p.x, p.y) || (c && within(r, c.x, c.y))) return r; }
    return null;
  }
  const within = (pts, x, y) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) on = !on; } return on; };
  // a ring it can't close isn't wasted: the line flares and then goes up along all of its length. It goes on with something else
  // meanwhile. Marked like any blow, and there is always time to walk off it (wayOut)
  function erupt(e, z, L) {
    const C = N.loop, p = z.player; if (!L.tg || L.pts.length < 4) { endLoop(e, z); return true; }
    const line = L.pts.filter((_, i) => i % 2 === 0).map((q) => [Math.round(q[0]), Math.round(q[1])]), set = new Set(), cells = []; for (const [x, y] of line) for (const c of disc(x, y, ...C.wide)) { const k = c.y * CW + c.x; if (!set.has(k)) { set.add(k); cells.push(c); } }
    // boxed in on it by its body: it goes on round until you have a way off (its body moves), and if you never do the line just goes out
    const out = has(set, p) ? wayOut(z, set, 2) : 0; if (out >= 2) { L.upT = z.t + 0.25; L.boxed = L.boxed || z.t; if (z.t - L.boxed < 3) return false; endLoop(e, z); return true; }
    const T = Math.max(C.flare, out * 1.15 + 0.55); endLoop(e, z); L.shutT = z.t; L.outT = z.t + T;
    L.own = z.telegraph(cells, T, () => {
      if (e.dead) return; console.log('[naga] ring goes up', has(set, z.player) ? 'on you' : 'clear of you'); flashCells(z, cells, 0.35, '#ffa050', 1.3); FX.erupt(z, cells, line);
      if (has(set, z.player) && mayStrike(z)) hurt(e, C.miss, 'the naga\'s line of fire', { hit: false });
    }, FIRE, { style: 'shadow', full: true }); L.own.naga = true; FX.flare(z, e, cells, line, T, L.own); return true;
  }
  function endLoop(e, z) { if (e.loop && e.loop.tg) { const tg = e.loop.tg; z.telegraphs = z.telegraphs.filter((t) => t !== tg); } e.loop = null; }

  // ---------------------------------------------------------------- setting it up, and putting the court right afterwards
  function setUp(z, e) {   // hp and blows are the first fight's, times the round's percentage
    const n = z.def.courtRound ? z.def.courtRound() : G.rematch.wins('naga'); e.round = G.flag('twnagaDead') ? n : 0; N = tuned(e.round); FX.tune(N);
    z.mul = G.flag('twnagaDead') ? G.rematch.scale('naga', n) : 1; e.mul = z.mul + (G.flag('twnagaDead') ? REALM_TUNING.NAGA.hp : 0);   /* z.mul its blows, e.mul its hp and all that goes by it */ e.drops = G.flag('twnagaDead') ? {} : e.drops;   // what a rematch leaves is given by TWL.nagaBeaten; the first fight's drops are paid by the engine
    const head = Math.round(N.headHp * e.mul); Object.assign(e, { st: 'sleep', t: 0, dir: 1, segs: [], headHp: head, hp: head + N.rings * ringHp(e), ang: -Math.PI / 2 }); e.maxHp = e.hp; pose(e, 'up');
  }
  function layAsleep(z, e) {   // wound round the basin: the trail it would have left getting there
    e.trail = []; let s = 0; for (let a = 0; a < 9; a += 0.04) { const R = 21 + a * 1.9, x = MID.x + R * Math.cos(a), y = MID.y + R * 0.85 * Math.sin(a) / AS, q = e.trail[e.trail.length - 1]; if (q) s -= len(x - q.x, y - q.y); e.trail.push({ x, y, s }); }
    e.fx = e.trail[0].x; e.fy = e.trail[0].y; e.x = Math.round(e.fx); e.y = Math.round(e.fy);
    for (let k = 0; k < N.rings; k++) e.segs.push(ringEnt(e, z)); dress(e); placeBody(e, z);
  }
  // a rematch: over the north wall, once round the garden, and down to the lure in the middle (STATES.arrive)
  function comeOver(z, at) {
    const x = MID.x + 46, y = Y0, e = z.spawn({ kind: 'enemy', enemy: 'twnaga', id: 'tw_naga', unique: false, x, y }); setUp(z, e); e.lure = at; e.fx = x; e.fy = y; e.ang = Math.PI / 2; e.trail = [{ x, y, s: 0 }, { x, y, s: -N.first - (N.rings + 2) * N.spacing }];
    for (let k = 0; k < N.rings; k++) e.segs.push(ringEnt(e, z)); e.woken = true; e.st = 'arrive'; e.t = 0; e.turned = 0; dress(e); placeBody(e, z); shutArch(z, true); z.fight = true; return e;
  }
  const LADY = { kind: 'thing', id: 'tw_courtstatue', x: MID.x, y: MID.y, solid: true, verb: null, name: 'a statue', glyph: '&', color: '#c8c2d8', sprite: ['  _n_  ', ' (o o) ', ' /| |\\ ', '  |_|  '], spriteAnchor: { x: 3, y: 2 }, footprint: true, desc: 'A statue of a lady standing in the basin, holding a jug with a big bite out of it.' };
  const OLD_WRECK = () => ({ low: HEDGES.filter((q) => (q.k * 7) % 5 < 3).map((q) => q.k), cols: COLS.map((c, k) => [k, k % 2 ? 1 : -1, 0]).filter((q) => q[0] % 4 !== 1), lean: COLS.map((c, k) => k).filter((k) => k % 4 === 1), basin: true, fires: FIRES.map((f, k) => k).filter((k) => k % 3) });   // beaten in a build that kept no list
  // A tidy win can leave most of it standing, and putting it right costs the same: what isn't mended goes on falling down, so
  // that each of Clement's three jobs always has plenty to do. Returns whether anything was added.
  function settle(w, done) {
    let n = 0; const top = (list, all, least) => { for (const k of all) if (list.length < least && !list.includes(k)) { list.push(k); n++; } return list; };
    if (!done.columns) { w.cols = w.cols || []; w.lean = w.lean || []; const down = w.cols.map((q) => q[0]); for (const k of COLS.map((c, i) => (i * 5) % COLS.length)) if (down.length + w.lean.length < 10 && !down.includes(k) && !w.lean.includes(k)) { w.lean.push(k); n++; } }
    if (!done.hedges) w.low = top(w.low || [], HEDGES.map((q, i) => (i * 7) % HEDGES.length), Math.round(HEDGES.length * 0.55));
    if (!done.water) { w.fires = top(w.fires || [], FIRES.map((q, i) => (i * 5) % FIRES.length), Math.round(FIRES.length * 0.6)); if (!w.basin) { w.basin = true; n++; } }
    return n > 0;
  }
  function replay(z, w) {
    for (const k of w.low || []) if (z.hedge[k]) flatten(z, z.hedge[k]);
    for (const [k, dx, dy] of w.cols || []) { const c = z.find('tw_column' + k); if (c) { z.remove(c); drums(z, c, strip(c, dx, dy)); } }
    z.fallen = w.cols || (w.cols = []); for (const k of w.lean || []) { const c = z.find('tw_column' + k); if (c) lean(z, c, true); }
    for (const k of w.fires || []) { const b = z.find('tw_brazier' + k); if (b) spill(z, b, true); } if (w.basin) { burst(z, true); flood(z, N.water.sizes.length - 1); }
  }
  // the ground as it was laid, under q (and nothing else changed)
  const relay = (z, q) => { put(z, q, (x, y) => map[y][x]); z.invalidate(); };

  // ---------------------------------------------------------------- the zone
  const low = (o) => Object.assign({ tile: '#', opaque: false, low: true }, o);
  G.registerZone(Object.assign({
    id: 'tw_court', court: true /* the naga is fought here; a zone made from this def (js/content/far/hedges-rares.js) may give courtRound(), courtHard() (times its health and blows), courtArena(), courtWon(z, e) and courtEmpty(z) */, name: 'the naga\'s court', scale: 3, map, spawn: ARRIVE, entries: { maze: ARRIVE },
    respawn: { zone: 'tw_maze', x: TWL.MAZE.courtDoor.x, y: TWL.MAZE.courtDoor.y },   // outside the court's door
    legend: {
      h: { tile: '#', glyph: '▓', color: ['#5a6a5e', '#526256'], name: 'the court wall', desc: 'A wall of square grey stones, with a snake carved along it and a hedge growing over the top.' },
      H: { tile: '#', glyph: '█', color: ['#7a8a80', '#738378'], name: 'the court wall', desc: 'A square stone pier. The carved snake goes behind it and comes out again.' },
      '+': { tile: '_', glyph: '+', color: ['#4e4c5e'], name: 'flagstones', desc: 'The corner where four flagstones meet.' },
      '-': { tile: '_', glyph: '─', color: ['#a29eb8'], bg: ['#2a2839'], name: 'a kerb', desc: 'A flat kerb along the edge of the avenue.' }, '|': { tile: '_', glyph: '│', color: ['#a29eb8'], bg: ['#2a2839'], name: 'a kerb', desc: 'A flat kerb along the edge of the avenue.' },
      o: { tile: '_', glyph: '○', color: ['#a29eb8', '#928ea8'], bg: ['#2a2839'], name: 'a kerb', desc: 'A ring of round stones, set close together at the edge of the plaza.' },
      n: { tile: '_', glyph: '≈', color: ['#5aa07a', '#6aae7a', '#4a8e74'], bg: ['#16291f'], name: 'green stones', desc: 'Small green stones, set into the floor like scales.' },
      t: { tile: '_', glyph: '\'', color: ['#4a7250', '#446a4c', '#527c58'], bg: ['#13231a', '#12211a'], name: 'a lawn', desc: 'A lawn that has been squashed flat by something heavy.' },
      f: { tile: '_', glyph: '*', color: ['#a88ad0', '#8a9ae0', '#c8a0c8'], bg: ['#1a2030'], name: 'a flower bed', desc: 'Pale flowers in a square bed, all the same height.' },
      _: { tile: '_', glyph: '·', color: ['#4a4858', '#454352'], name: 'flagstones', desc: 'Square flagstones with long, curved scratches in them.' },
      p: { tile: '_', glyph: '·', color: ['#8a86a2', '#7e7a96'], bg: ['#211f2e', '#1f1d2b'], name: 'a path of paler flagstones', desc: 'Paler flagstones, worn smooth down the middle.' },
      m: { tile: '_', glyph: '"', color: ['#3e5e4a'], name: 'moss', desc: 'Moss between the flagstones.' }, c: { tile: '_', glyph: ',', color: ['#66627a'], name: 'a chip of stone', desc: 'A chip off one of the columns.' },
      k: low({ glyph: '♣', color: ['#4a9a5a', '#418a50', '#54a864'], bg: ['#16331f', '#143020'], name: 'a clipped hedge', desc: 'A box hedge, clipped flat at the height of your knee.' }),
      l: { tile: '_', glyph: ';', color: ['#4a7a4a', '#5a6a3a'], name: 'flattened hedge', desc: 'A box hedge that has been squashed flat.' },
      i: { tile: '_', glyph: ',', color: ['#a05a3a', '#6a5a5a', '#8a4a34'], name: 'spilt coals', desc: 'Coals that have spilled out of a brazier and are going out.' },
      g: { tile: '_', glyph: '.', color: ['#a09ab0', '#8a849a'], name: 'broken stone', desc: 'Small bits of broken stone.' },
      s: { tile: '_', glyph: '°', color: ['#8ac07a', '#c8b060'], name: 'loose scales', desc: 'Loose scales off the naga, still rocking on their backs.' },
      b: low({ glyph: '▒', color: ['#9a94ac', '#908aa2'], name: 'the rim of the basin', desc: 'The stone rim of the basin, polished smooth by something heavy sliding over it.' }),
      v: low({ glyph: '≈', color: ['#5a88c0', '#5480b4'], name: 'the basin', desc: 'A basin of still water with a leaf floating on it.' }),
      w: { tile: '_', glyph: '~', color: ['#5a88c0', '#4a78b0', '#6a98cc'], name: 'spilt water', desc: 'Water from the basin, a finger deep over the flagstones.' },
      L: { tile: '_', glyph: '~', color: ['#3f6ca6', '#386199', '#4676b2'], bg: ['#122a4a', '#142e50', '#112744'], name: 'the lake', desc: 'A very cold lake that comes up to your shins, with the avenue somewhere underneath it.' },   // rematches only: twilight-naga-arenas.js
      1: low({ glyph: '(', color: ['#b4aec4'], name: 'a fallen column', desc: 'Pieces of a fallen column, lying where they rolled.' }), 2: low({ glyph: '=', color: ['#a49eb4'], name: 'a fallen column', desc: 'Pieces of a fallen column, lying where they rolled.' }), 3: low({ glyph: ')', color: ['#b4aec4'], name: 'a fallen column', desc: 'Pieces of a fallen column, lying where they rolled.' }),
      W: { tile: ':', glyph: '·', color: ['#8a8aa0'], name: 'the archway', desc: 'The archway back into the maze.', onStep: () => W.goto('tw_maze', TWL.MAZE.courtDoor.x, TWL.MAZE.courtDoor.y) },
    },
    entities: COLS.map((c, k) => ({ kind: 'twcolumn', id: 'tw_column' + k, k, x: c.x, y: c.y })).concat(FIRES.map((c, k) => ({ kind: 'twbrazier', id: 'tw_brazier' + k, k, x: c.x, y: c.y })))
      .concat([LADY,
        { kind: 'enemy', enemy: 'twnaga', id: 'tw_naga', x: MID.x + 20, y: MID.y, unique: false /* its death is the flag's business, or a rematch could never spawn */, when: () => !G.flag('twnagaDead') || G.rematch.called('naga') }]),
    onEnter(z) {
      G.zoneData('tw_maze').court = true; z.low = HEDGES.map((q) => Object.assign({}, q)); z.hedge = z.low.slice(); z.fallen = []; z.spilt = []; W.fx.clear(z); z.wet = null; z.fight = false;
      z.mul = 1; const e = z.find('tw_naga');
      if (!e && z.def.courtEmpty) return z.def.courtEmpty(z);
      if (!e) {   // beaten: the court stays as the fight left it, until it is put right (twilight-court.js); after that it grows back
        if (!z.data.whole) { const w = z.data.wreck = z.data.wreck || OLD_WRECK(), more = settle(w, z.data.mended || {}); replay(z, w); W.log('The naga\'s court is quiet now.' + (more ? ' More of it has fallen down since you were last here.' : ''), 'muted'); }
        TWL.courtPeace(z); return;
      }
      G.discover('n_twnaga'); for (const q of z.hedge) if (q.b) loose(z, q.x + (q.w >> 1), q.y + (q.h >> 1), q, q.k);
      setUp(z, e); layAsleep(z, e); if (G.flag('twnagaDead')) TWL.nagaRound(z, e);
      W.log('A walled garden with columns round it. Something huge and scaly is asleep, coiled round the basin in the middle.', 'muted');
    },
    onFrame(z) { sweepTells(z); TWL.rfx.run(z); },
  }, LIGHT));
  G.registerNote({ id: 'n_twnaga', cat: 'creatures', title: 'the naga', text: 'A huge snake with a face that\'s nearly a person\'s. It lives in the garden behind the stone archway in the hedge maze. It can cast spells, and it eats gloaming beetles.' });
  G.registerItem({ id: 'nagascale', name: 'a naga scale', plural: 'naga scales', color: '#6ac08a', desc: 'A scale the size of a saucer, green at one edge and gold at the other. Oswin can sew these into a coat.' });
  G.registerItem({ id: 'nagatrophy', name: 'the naga\'s crest', color: '#c8b060', desc: 'The gold crest from the naga\'s head. It\'s still trying to cast a spell, but it only knows the first half of the word.' });
  TWL.SPOTS.court = { fight: { x: 40, y: 39 }, arrive: ARRIVE };
  // for the checks (tools/playtest.js) and the fight bots (tools/twilight-fights.js)
  TWL.naga = { get N() { return N; }, tuned, FIRM, HOOK, MOVES, STATES, CW, CH, X0, X1, Y0, Y1, HX, HY, RX, RY, ROOMS, RW, RH, four, go, pose, follow, rest, circle, say, mark, markOwn, markRun, ahead, aimAt, rough, footing, mayStrike, boxed, striking, gone, box, rbox, inHead, inView, fits, inside, cellsOf, has, steer, moveTo, lane, drop, dress, ringEnt, ringHp, flatten, wayOut, fairTell, flashCells, beetles, turnTo, clamp, rnd, AS, clearTells, endLoop, shutArch, SHADE, HIT, BLUE, FIRE, STONE, wetCells, speed, COLUMN, map, LADY, inRect, meets, CLW, CLH, FIRES, FXN: FX, comeOver, relay, put, land, rest, strip2: strip, setOf, disc, HEDGES, COLS, MID, BASIN, isSoft, options, begin, crack, topple, lean, burst, flood, waterAt, inHead, headGap, len, strip, loose, hurt, burn };
})();
