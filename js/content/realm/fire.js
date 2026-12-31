// The fire swamp and the hydra (65): the place. Design: docs/wiki/60-realm-spec.md and the page in brackets; how it plugs in: 71-realm-build.md.
// This file: G.realm.fire (F), the numbers of the whole place, and the fen's map. The hall's map is in fire-boss.js.
(function () {
  const RL = G.realm = G.realm || {}, F = RL.fire = {};
  // Every number that isn't anchored in anchors.js. Distances in columns (a row counts W.CELL_ASPECT), times in seconds.
  F.T = {
    HYDRA: {
      fire: 125,                       // the bar: the fire in it. A head that falls costs it as many as there are heads up
      cost: 2, leak: 7,               // a head that falls costs this much on top of the number of heads; what runs out of a stump when it is burnt black, for good
      knit: { wait: 3, each: 1.6 },   // the plates of its belly draw shut after a fall and take back up to this share of what it cost, one every `each` seconds, `wait` after it. The rest is gone for good, so every fall counts: it can be slow, never stuck. A stump burnt black holds them open
      start: ['bite', 'jet', 'bomb', 'jet', 'bite'], startStep: 1,   // three of these at step 0, and one more a step
      // what each step adds, beside its heads: more fire, a shorter wait between runs of pecks (a share of peck.every), more heads down at once, and
      // a bigger share of a fall healed back (in place of regrow). Not even steps: what you carry by step 2 has outgrown her (65, "Measured")
      steps: [{ fire: 0, peck: 1, down: 0, regrow: 0.5 }, { fire: 30, peck: 0.9, down: 0, regrow: 0.5, under: 20, wide: 1.5 }, { fire: 70, peck: 1.4, down: 1, regrow: 0.65, under: 14, wide: 1.6 }],
      gape: { open: 6.5, black: 11, each: 2.6, most: 13 },   // after a fall its belly hangs open, low down, this long (longer if the stump burns): what one of your blows takes there, and all of them in one opening. For good
      more: 9,                        // how much more fire a rematch after the missed steps puts in it, each time: about one head's worth
      blows: { 3: 9, 4: 8, 5: 7, 6: 6.5, 7: 6, 8: 5, 9: 4.5, 10: 4, 11: 3 },   // how many of your blows a head takes with that many up (all share one body's health)
      roarSore: 2,                    // in a roar it shuts its mouth and goes up after this many, so a roar is a run along the row, not a stand at one
      sore: 3,                      // blows it stands in one visit before it pulls its head away (not in a roar): so two good visits at three heads, one at eleven
      skin: 1 / 8,                    // of a blow, anywhere but the open mouth
      heal: { wait: 7, close: 5 },    // a wound begins to close this long after your last blow on that head, and takes this long
      rest: 3.2, lean: 1, come: 0.55, back: 0.7,   // between a head's blows; leaning out before it comes; the way down; the way up
      near: 20,                       // heads this close to each other count as "near you": of those the most hurt one comes
      down: (n) => Math.min(6, 1 + Math.ceil(n / 3)), send: 0.45,      // how many may be down at once; between one leaning out and the next
      jet: { 3: 15, 5: 10, 7: 7, 9: 5, 11: 4, 15: 3 }, bombs: { 3: 3, 5: 2, 9: 1 },   // width of a jet at its far end; bombs in a spit
      hold: { bite: [2, 6], jet: 7, bomb: 5 },   // how long a head stays down
      swell: 5.5, held: 20, crack: 6, roar: 2.5,           // a stump; a charred one; the roar
      lidBack: 9, choke: 1.3,                    // a stone in a throat: until it's spat back, and until the head bursts
      jetAim: 9, burn: 0.8,           // how fast a jet's far end creeps after you, columns a second; between two burns from standing in fire
      fuse: 4, burst: 15, bombBlows: 5,          // a bomb's fuse; how wide it bursts; what it does in an open mouth, in blows
      last: 15,                       // with this much fire left it breathes along the whole hill after every roar
      ventRest: 6.5, ventW: 24,         // the three vents on its floor, when they aren't shut
      peck: { from: 2, every: 4.5, gap: 0.26, wide: 17, tell: 0.9, ahead: 0.55 },   // the ones that are only watching: one peck for every head past `from`, a run of them `every` seconds, `gap` apart, at where you are and at where you'll be in `ahead` seconds by turns, so running straight on doesn't do it. No cap: this is how the count is felt
      necks: 4,                       // fallen necks that lie on the floor at once
      crowd: 16,                      // beyond this new heads are drawn as heads only
    },
  };
  F.by = (tab, n) => { let v = null; for (const k of Object.keys(tab).map(Number).sort((a, b) => a - b)) if (v == null || k <= n) v = tab[k]; return v; };   // the row of a table keyed by count that holds for n
})();

// ---------------------------------------------------------------- the fen, burnt
// The swamp's own plan (RL.fen, swamp.js), dry and red. F.plan says where everything is; F.build draws it. Read top to bottom:
// the jetty (top left); five walls of glass in rings round it; the open middle; the lake's bowl on the left hand, the farm on
// the right; the hill at the far end with the three big vents in front of it, as they stand on the floor inside it.
(function () {
  const RL = G.realm, F = RL.fire, N = RL.fen;
  if (!N || !N.course) { console.log('[fire] the swamp\'s plan (G.realm.fen) isn\'t here, so its burnt half has no map'); return; }
  const AS = 1.86, W = N.W, H = N.H, hash = N.hash, soft = N.soft, J = { x: N.jetty.to, y: N.jetty.y };
  const way = (r) => { const dx = N.fork.x - J.x, dy = (N.fork.y - J.y) * AS, l = Math.hypot(dx, dy); return { x: J.x + dx / l * r, y: J.y + dy / l * r / AS }; };   // the straight way from the jetty to the fork, r columns along
  const off = (r, k) => { const a = way(r), b = way(r + 1), dx = b.x - a.x, dy = (b.y - a.y) * AS; return { x: Math.round(a.x - dy * k), y: Math.round(a.y + dx * k / AS) }; };   // the same, k columns to its right
  const P = F.plan = { from: J, way: [way(1).x - J.x, way(1).y - J.y],
    walls: [72, 103, 134, 165, 196],              // rings of glass, columns from the end of the jetty
    // a vent: id, where, the one it's joined to. Of the glass ones a1 b1 c1 have a lid beside them; f1..f5 stand at the foot of walls 1..5
    vents: [
      // Wall 1: shut a1 with the lid beside it and f1 takes the glass out. Wall 2: f2 stands near enough to soften it, so go through (or shut b1).
      // Wall 3: c1 has no lid; one of the baked has to stop on it, or a lid be brought along. Wall 4: the slag is asleep on f5, so f4 does it by
      // itself. Wall 5: shove the slag at it, which is hot enough to go through glass (or shut f4 with something). f1, f3, f4 and f5 stand too far off to soften anything by themselves
      Object.assign({ id: 'a1', to: 'f1', lid: [11, 2], first: 6 }, off(38, -14)), Object.assign({ id: 'f1', to: 'a1' }, off(55, 0)),
      Object.assign({ id: 'b1', to: 'f2', lid: [-11, 2] }, off(86, 26)), Object.assign({ id: 'f2', to: 'b1' }, off(92, 0)),
      Object.assign({ id: 'c1', to: 'f3' }, off(117, -28)), Object.assign({ id: 'f3', to: 'c1' }, off(117, 0)),
      Object.assign({ id: 'f4', to: 'f5' }, off(148, 0)), Object.assign({ id: 'f5', to: 'f4', slag: true }, off(179, 0)),
      { id: 'l1', x: 272, y: 66, to: 'l2', lid: [13, -2] }, { id: 'l2', x: 292, y: 50, to: 'l1', w: 10, under: true }, { id: 'l3', x: 346, y: 62, to: 'l4', w: 10, under: true }, { id: 'l4', x: 362, y: 48, to: 'l3', w: 10, under: true },   // the lake's: the first on the shore, the rest under the fire, which throw up cinder (F.lakeStep)
      { id: 'barn', x: 293, y: 119, hearth: true }, { id: 'mill', x: 332, y: 119, hearth: true }, { id: 'house', x: 292, y: 135, hearth: true }, { id: 'byre', x: 339, y: 135, hearth: true }, { id: 'privy', x: 366, y: 146, small: true },
    ],
    smokers: [off(22, 6), off(52, 24), off(124, 24), off(150, -26), { x: 268, y: 92 }, { x: 352, y: 95 }].map((q) => ({ x: q.x, y: q.y })),
    big: [{ id: 'left', x: 374, y: 119, lid: [15, 2] }, { id: 'middle', x: 402, y: 127, lid: [15, 2] }, { id: 'right', x: 430, y: 119, lid: [-15, 2] }],   // the same three as on the hydra's floor, in the same order
    bowl: { x: 322, y: 48, rx: 88, ry: 35, lava: 0.56, stairs: 344 },
    hill: { x: 402, y: 101, rx: 37, ry: 19, floor: 109 },   // `floor`: the row its cut side stands on
    rooms: [{ id: 'barn', x: 278, y: 114, w: 30, h: 10 }, { id: 'mill', x: 318, y: 114, w: 28, h: 10 }, { id: 'house', x: 278, y: 130, w: 28, h: 9, bell: true }, { id: 'byre', x: 324, y: 130, w: 30, h: 9 }],
    // the baked, in rows: x, y of the first, how many
    baked: [{ n: 4, x: 142, y: 38 }, Object.assign({ n: 5 }, off(146, 22)), { x: 238, y: 84, n: 5 }, { x: 241, y: 88, n: 5 }, { x: 244, y: 92, n: 5 }, { x: N.weir.x0 + 3, y: N.weir.y, n: 9 }, { x: 268, y: 102, n: 6 }],
  };

  const legend = {}, keys = new Map(); let next = 0xE000;
  const tile = (key, make) => { if (keys.has(key)) return keys.get(key); const c = String.fromCharCode(next++); if (next > 0xF8FF) throw new Error('[fire] too many kinds of tile'); keys.set(key, c); legend[c] = make(); return c; };
  const LIE = ['─', '╲', '│', '╱'], lieOf = (dx, dy) => { const a = Math.abs(dx), b = Math.abs(dy); return a > b * 2.2 ? 0 : b > a * 2.2 ? 2 : dx * dy > 0 ? 1 : 3; };
  const go = (glyphs, color, bg, name, desc, more) => Object.assign({ tile: '.', glyphs, color, bg, name, desc }, more);
  const ash = (k) => tile('ash' + k, () => go(['·.', '·.,', '.·,\''][k], [['#4a403e', '#423937'], ['#5a4e4a', '#52463f'], ['#73655e', '#6a5c56']][k], ['#110d0d', '#161110', '#1c1614'][k], 'ash', 'Grey ash up to your ankles. You can see your last few footprints in it.'));
  const drift = (l) => tile('drift' + l, () => go(LIE[l], ['#6a5c56', '#5e524c'], '#1a1413', 'a drift of ash', 'A drift of ash, blown into a low ridge where the bank used to be.'));
  const lip = () => tile('lip', () => go('▪·', ['#54403c', '#4a3836'], '#1a0f0e', 'black crust', 'Black crust along the edge of the channel, set hard.'));
  const stub = (k) => tile('stub' + k, () => go('¦\'¦,', k ? ['#7fa08a', '#6c8c78'] : ['#4f6a5c', '#465e52'], k ? '#141a17' : '#101412', 'broken reeds', 'Reeds turned to glass and broken off short. They crunch when you walk on them.'));
  const crust = (l, k) => tile('crust' + l + k, () => go(k ? LIE[l] : '▪·', [['#6a2418', '#5c2016'], ['#d8521e', '#c04418'], ['#ff9a3a', '#ff8428']][k], ['#2a0c08', '#4a1208', '#6e1c08'][k], 'red crust', 'Red crust over the channel. It\'s only warm, and it takes your weight.'));
  const deep = (k) => tile('deep' + k, () => go(['~', '~≈', '≈*'][k], [['#e05a1c', '#d04e18'], ['#ff8a2a', '#f47820'], ['#ffd060', '#ffbe48']][k], ['#8a2408', '#a8330a', '#c84a10'][k], 'open fire', 'Deep, open fire with no crust on it, going round slowly.', { tile: '^' }));
  const shelf = (k, l) => tile('shelf' + k + l, () => (l < 0 ? go(['·', '·.', '.·', '·:'][k], ['#4c4442', '#54403c', '#5e3c34', '#6e3a2a'][k], ['#14110f', '#190f0e', '#210f0c', '#2c100a'][k], 'the bed of the lake', 'Baked mud, cracked into plates. You floated over this when it was forty feet down.') : go(LIE[l], ['#7a6e68', '#86665c', '#985c4a', '#b45a38'][k], ['#231d1b', '#2a1a17', '#341a14', '#421a10'][k], 'a step in the lake bed', 'A step in the mud, where the lake stood for a while on its way down.')));

  let built = null;
  F.build = () => {
    if (built) return built; const t0 = Date.now(), n = W * H, near = new Float32Array(n).fill(1e9), S = new Float32Array(n), D = new Float32Array(n), C = new Int8Array(n), g = [];
    const width = (c) => (c.id === 'race' ? 4 : c.id === 'lake' ? 7 : c.w - 2);
    N.courses.forEach((c, ci) => c.points.forEach((p, s) => { const R = 44, ry = Math.ceil(R / AS); for (let y = Math.max(0, Math.floor(p.y - ry)); y <= Math.min(H - 1, p.y + ry); y++) { const v = (y - p.y) * AS, half = Math.sqrt(Math.max(0, R * R - v * v)); for (let x = Math.max(0, Math.ceil(p.x - half)); x <= Math.min(W - 1, p.x + half); x++) { const u = x - p.x, d = Math.hypot(u, v) - width(c), i = y * W + x; if (d < near[i]) { near[i] = d; S[i] = s; C[i] = ci; D[i] = u * -p.dy + v * p.dx; } } } }));
    const el = (x, y, e, k = 1) => Math.hypot((x - e.x) / (e.rx * k), (y - e.y) / (e.ry * k)), B = P.bowl, L = P.hill;
    for (let y = 0; y < H; y++) { g.push([]); for (let x = 0; x < W; x++) {
      const i = y * W + x, d = near[i], c = N.courses[C[i]], p = d < 1e8 ? c.points[Math.round(S[i])] : null, l = p ? lieOf(p.dx, p.dy) : 0, wob = (soft(x / 9, y / 5, 21) - 0.5); let q;
      const r = el(x, y, B) + wob * 0.04, apron = Math.hypot((x - L.x) / 44, (y - L.floor) / 23);
      if (r < 1) {
        const t = (1 - r) / (1 - B.lava);
        if (t >= 1) { const u = soft(x / 15 + soft(x / 20, y / 9, 6) * 2, y / 5, 7); q = deep(t < 1.06 ? 2 : u > 0.72 ? 2 : u > 0.45 ? 1 : 0); }
        else { const k = Math.floor(t * 4), a = Math.max(0, 1 - (k / 4) * (1 - B.lava)); q = shelf(k, (a - r) * B.rx < 1.4 || (Math.abs(y - B.y) / (B.ry * r) > 0.8 && (a - r) * B.ry < 0.85) ? lieOf(-(y - B.y) / B.ry * B.rx, (x - B.x) / B.rx * B.ry * AS) : -1); }
      } else if (y >= L.floor && apron < 1) { const w = apron * 5, edge = w - Math.floor(w) > 0.8; q = edge && apron < 0.98 ? tile('wave' + lieOf(-(y - L.floor) / 23 * 44, (x - L.x) / 44 * 23 * AS), () => go(LIE[lieOf(-(y - L.floor) / 23 * 44, (x - L.x) / 44 * 23 * AS)], ['#a07c78', '#94726e'], '#2a1c20', 'the edge of a wave', 'The edge of a wave of lava, which ran out this far and set.')) : tile('set', () => go('·', '#4a383e', '#110b0f', 'set lava', 'Smooth black lava, warm through your boots.')); }
      else if (d <= 0 && c.id !== 'race' && !(c.id === 'lake' && x > 372)) { const lane = Math.round(D[i] / 2), run = (S[i] + hash(lane, 5, C[i]) * 23) % 23; q = crust(l, Math.abs(D[i]) < 1.3 ? 2 : run < 9 && hash(lane, Math.floor((S[i] + hash(lane, 5, C[i]) * 23) / 23), 3) < 0.6 ? 1 : 0); }
      else if (d < 2 && c.id !== 'race') q = lip();
      else { const b = d + wob * 5; q = b < 8 && c.id !== 'race' && c.id !== 'lake' && b > 3.5 ? stub(b < 5.5 ? 1 : 0) : ash(0); if (b >= 8 || c.id === 'race' || c.id === 'lake') { const m = (Math.max(0, b - 8) + wob * 8) % 17; q = d > 1e8 ? ash(0) : m > 15.4 ? drift(l) : ash(m > 12 ? 2 : m > 6 ? 1 : 0); } }
      g[y].push(q);
    } }
    F.furnish(g, { near, S, D, C, el });
    built = { map: g.map((r) => r.join('')) }; console.log('[fire] drawn: ' + W + ' x ' + H + ', ' + keys.size + ' kinds of tile, in ' + (Date.now() - t0) + ' ms'); return built;
  };

  const art = (g, x, y, lines, o) => lines.forEach((row, j) => Array.from(row).forEach((ch, i) => {
    if (ch === ' ' || !g[y + j] || g[y + j][x + i] === undefined) return; const paint = (o.paint && o.paint(ch, i, j)) || {}, under = [].concat(legend[g[y + j][x + i]].bg || '#110d0d')[0], col = paint.color || o.color, bg = paint.bg || o.bg || under, solid = typeof o.solid === 'string' ? o.solid.includes(ch) : !!o.solid, glyph = paint.glyph || (ch === '·' && o.blank ? ' ' : ch);
    g[y + j][x + i] = tile([o.name, glyph, col, bg, solid].join('|'), () => ({ tile: solid ? '^' : '.', glyph, color: col, bg, name: o.name, desc: o.desc, onStep: o.onStep }));
  }));
  F.art = art; F.legend = legend; F.keyOf = (k) => { if (!keys.has(k)) throw new Error('[fire] nothing is drawn as ' + k); return keys.get(k); };

  F.furnish = (g, k) => {
    const { near, S, D, C } = k, put = (x, y, c) => { if (g[y] && g[y][x] !== undefined) g[y][x] = c; }, oval = (x, y, rx, ry, fn) => { for (let b = Math.ceil(-ry); b <= ry; b++) for (let a = Math.ceil(-rx); a <= rx; a++) { const r = Math.hypot(a / rx, b / ry); if (r <= 1) fn(x + a, y + b, r, a / rx, b / ry); } };
    // ---- the edge, and the way back
    const TRUNK = () => tile('trunk', () => go('╿│', ['#4a3632', '#3e2e2a', '#57403a'], '#0a0707', 'a burnt tree', 'The trunk of a burnt tree. The rest of the tree is the ash you\'re walking in.', { tile: '^' }));
    for (let y = 0; y < H; y++) for (let x = 0; x < 9 + soft(y / 5, 3, 8) * 7 - Math.max(0, y - 46) * 0.3; x++) if (Math.abs(y - N.arrive.y) > 2) put(x, y, (x + y) % 2 ? TRUNK() : ash(0));
    const PATH = tile('path', () => go('·', ['#8a6a5a', '#7c5e50'], '#1d1311', 'a path', 'A path trodden by boots, a long time ago.', { tile: ':' })), BACK = tile('back', () => go('·', '#6a9a7a', '#0c1510', 'the way back', 'The way back to where it\'s green.', { tile: ':', onStep: () => RL.go('swamp', 'shore') }));
    for (let y = N.arrive.y - 1; y <= N.arrive.y + 1; y++) for (let x = 0; x < N.jetty.x; x++) put(x, y, x ? PATH : BACK);
    for (let x = N.jetty.x; x <= N.jetty.to; x++) for (let y = J.y - 1; y <= J.y + 1; y++) if (hash(x >> 1, y, 61) >= Math.max(0, (x - N.jetty.x - 8) / 26) * 0.75) put(x, y, tile('char' + ((x + y) % 3), () => go('=', ['#6e564c', '#5c483f', '#4a3a34'][(x + y) % 3], '#0e0a09', 'the jetty', 'The jetty, burnt to charcoal with its planks still in their places.', { tile: '=' })));
    for (let x = N.jetty.x + 2; x <= J.x + 2; x += 6) for (const y of [J.y - 2, J.y + 2]) art(g, x, y, ['▌'], { name: 'a mooring post', color: '#5c4840', solid: true, desc: 'A mooring post, burnt down to the height of your knee. The ring is still on it.' });
    art(g, 16, 10, ['  /       /\\  ', ' /_/__ __/__\\ ', ' |  |   |  |  ', ' |__|  _|_ |  '], { name: 'the boathouse', color: '#6e564c', solid: true, desc: 'The boathouse, burnt down to its four corner posts.' });

    // ---- five walls of glass, in rings round the jetty. Each three deep, tall, green, with the light of the channels in it
    const glass = (q) => tile('glass' + q, () => go(['|', '║│', '|¦'][q], [['#d2f0dc', '#b8e4cc'], ['#7fb898', '#94c8a8', '#6ea88a'], ['#4e7a66', '#e0884a', '#46705e']][q], ['#2c4a3e', '#1c342b', '#14241f'][q], 'reeds of glass', 'Reeds taller than you are, turned to solid glass. They ring when you touch them, but they don\'t bend.', { tile: '^' }));
    tile('soft', () => go('|¦', ['#fff0b0', '#ffc860', '#ffe08a'], '#b0481a', 'soft glass', 'Soft glass, glowing and starting to sag. You could go through it now.')); tile('cinderroad', () => go('▪·▫', ['#8a6e62', '#7a5e54', '#9a7c6e'], '#2a1a17', 'cinder, set hard', 'Cinder that has just landed, ringing as it cools.')); tile('cindersoft', () => go('▪·▫', ['#ffb050', '#ff8a30'], '#6a2008', 'cinder, going soft', 'Cinder that\'s heating up and going soft.')); tile('shards', () => go('\'.,', ['#7fb898', '#a8dcc0', '#5c8a74'], '#141d19', 'broken glass', 'Broken glass, all lying the way the fire went.'));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = Math.hypot(x - J.x, (y - J.y) * AS); P.walls.forEach((R) => { const q = r - R - (soft(x / 14, y / 8, 31) - 0.5) * 3; if (q >= 0 && q < 4.5) put(x, y, glass(q < 1.3 ? 0 : q < 3 ? 1 : 2)); }); }

    // ---- the street, dry: the race between its two walls, in setts, down past the farm
    const race = N.courses.findIndex((c) => c.id === 'race'), SETT = (q) => tile('sett' + q, () => go(['▫·', '·▫'][q], [['#7a5c50', '#6e5348'], ['#5c463e', '#664e44']][q], '#1f1411', 'the street', 'A paved street with ash in the cracks. It used to be the bottom of the river.')), KERB = tile('kerb', () => go('▬', ['#94786a', '#88705f'], '#2a1c18', 'the wall of the race', 'You walked along the top of this wall before, and from down here it\'s as high as a house.', { tile: '.' }));
    for (let y = 0; y < H; y++) for (let x = 236; x < 386; x++) { const i = y * W + x; if (C[i] !== race || k.el(x, y, P.hill, 1.1) < 1 || (y >= P.hill.floor && Math.hypot((x - P.hill.x) / 44, (y - P.hill.floor) / 23) < 1)) continue; if (near[i] <= 0) put(x, y, SETT((x >> 1) + y & 1)); else if (near[i] < 1.7) put(x, y, KERB); }

    // ---- the lake's bowl: stairs, the three circles, the hut, the boat, the buoy with the cellar's door under it, the dry pond
    const B = P.bowl; for (let y = Math.round(B.y + B.ry * B.lava * 0.98); y <= B.y + B.ry; y++) for (let x = B.stairs - 5; x <= B.stairs + 5; x++) if (k.el(x, y, B) > B.lava + 0.03) put(x, y, tile('stair' + (y & 1), () => go(y & 1 ? '▔' : '═', y & 1 ? '#8a7468' : '#c0a494', y & 1 ? '#241a17' : '#3a2a25', 'stairs', 'Stairs cut into the rock, going down into the lake.')));
    const isl = (x, y, rx, ry) => oval(x, y, rx, ry, (X, Y, r) => put(X, Y, r > 0.84 ? tile('islip', () => go('▪', '#a0604a', '#3a160e', 'black rock', 'Black rock, hot at the edges.')) : tile('isle', () => go('·.', ['#6a5650', '#5e4c46'], '#1c1210', 'black rock', 'Flat black rock.'))));
    for (const c of N.circles) { isl(c.x, c.y, c.rx + 4, c.ry + 2); const M = c.id === 'mid' ? 10 : 8; for (let i = 0; i < M; i++) { const a = (i + 0.5) / M * Math.PI * 2, x = Math.round(c.x + Math.cos(a) * c.rx), y = Math.round(c.y + Math.sin(a) * c.ry), far = Math.sin(a) < 0; art(g, x - 1, y - 5, ['▗▄▖', '▐█▌', '▐█▌', '▐█▌', '▐█▌', '▐█▌'], { name: 'a standing stone', color: far ? '#5c5450' : '#7c706a', bg: '#130e0d', solid: true, desc: 'A standing stone, three times as tall as you thought. There\'s a tidemark round it at the height of a roof.' , paint: (ch, u, v) => (v === 2 ? { color: '#8fa890' } : v > 4 ? { color: '#a8553a' } : null) }); } }
    const HUT = N.hut; art(g, HUT.x - 10, HUT.y - 7, ['        _.^._        ', "     _.'/ | \\'._     ", "   .'/ /  |  \\ \\'.   ", ' _/_/_/___|___\\_\\_\\_ ', '    |▒▒▒▒▒▒▒▒▒|      ', '    |▒▒()▒▒|∩|▒|      ', '=====================', '  ║    ║   H   ║   ║ ', '  ║    ║   H   ║   ║ ', '  ║    ║   H   ║   ║ ', '  ║    ║   H   ║   ║ '], { name: 'the druids\' hut', color: '#7a5e50', solid: "_.^'/|\\▒()∩║", desc: 'The druids\' hut, burnt black but still up on its legs, with something boiling inside.', paint: (c, i, j) => (j < 4 ? { color: '#6a5248', bg: '#140d0b' } : c === '▒' ? { color: '#3c2c26', bg: '#120b0a' } : c === '=' ? { color: '#7a5e50', bg: '#150d0b' } : { color: '#5c463e' }) });
    art(g, HUT.x + 6, HUT.y - 2, ['(U)'], { name: 'your pot', color: '#ff9a4a', solid: 'U', bg: '#1a0d08', desc: 'Your pot, right where you left it, on a stove that has been lit all this time.' });
    art(g, 368, 60, ["  __              ", "  \\ '-.__         ", "   \\  ,  ''--..__ ", "    '-.,_ ,  ,  /  ", "         ''--..'   "], { name: 'a boat', color: '#94786a', bg: '#1d1310', solid: true, desc: 'A boat lying on its side on the bottom of the lake.' });
    const Q = N.pond; oval(Q.x, Q.y, 19, 7, (X, Y, r) => put(X, Y, r > 0.88 ? tile('pondlip', () => go('▪', '#7a665c', '#241b18', 'the bank of the pond', 'The bank of the round pond.')) : tile('pondbed', () => go('┼·┴·', ['#5c4a44', '#524139'], '#120d0c', 'the bed of the pond', 'Cracked mud, with a ring round it where the water used to be.'))));
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2 - Math.PI / 2; art(g, Math.round(Q.x + Math.cos(a) * 16) - 1, Math.round(Q.y + Math.sin(a) * 6) - 2, ['\\ /', ' | ', ' | '], { name: 'a burnt tree', color: '#8a7066', solid: '|', desc: 'One of the eight small trees, burnt. It didn\'t have any leaves before the fire either.' }); }
    art(g, N.buoy.x - 5, N.buoy.y - 4, ["   __..--.  ", " <(♦)     | ", "   ''--..'  "], { name: 'a bell buoy', color: '#c07a4a', solid: true, bg: '#1a0f08', desc: 'A bell buoy lying on its side at the end of its chain.', paint: (c) => (c === '♦' ? { color: '#ffd080' } : null) });
    art(g, N.buoy.x - 4, N.buoy.y, ['▄▄▄▄▄▄▄', '█ ┌─┐ █', '█ │∘│ █'], { name: 'the cellar', color: '#a08878', bg: '#2a1c18', solid: '▄█┌─┐│', desc: 'The cellar that used to be under the buoy. Now you can walk right up to the door.' });

    // ---- the farm: four houses with their roofs burnt off, a hearth and a chimney each. The rest is ash in the shape of itself
    const WALL = (t) => tile('hw' + t, () => go(t ? '▀' : '▓', t ? '#c8a08a' : '#7a5c50', t ? '#8a6656' : '#33231e', 'a wall', 'A farmhouse wall. The roof\'s gone, so you can see over it.', { tile: '^' })), FLOOR = tile('boards', () => go('─·', ['#4e3a32', '#453430'], '#17100e', 'the floor', 'A kitchen floor, burnt to ash, with the grain of the boards still showing.'));
    for (const q of P.rooms) {
      const cx = q.x + (q.w >> 1), my = q.y + (q.h >> 1); for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { const e = x < q.x + 2 || x >= q.x + q.w - 2 || y === q.y || y === q.y + 1 || y === q.y + q.h - 1, door = (Math.abs(y - my) < 2 && (x < q.x + 2 || x >= q.x + q.w - 2)) || (y === q.y + q.h - 1 && Math.abs(x - cx - 7) < 3); put(x, y, e && !door ? WALL(y === q.y || y === q.y + q.h - 1 ? 1 : 0) : FLOOR); }
      art(g, cx - 3, q.y - 4, ['▄███▄', ' ███ ', ' ███ ', ' ███ ', ' ███ ', '▐▀∩▀▌'], { name: 'a chimney', color: '#a8745e', bg: '#2a1712', solid: true, desc: 'A chimney with its hearth still at the bottom, and an iron flap in the throat of it.', paint: (c, i, j) => (c === '∩' ? { color: '#ffb050', bg: '#7a2408' } : j === 0 ? { color: '#c08a70' } : j === 3 && i === 2 ? { glyph: '▬', color: '#d0c0b0', bg: '#2a1712' } : null) });
      art(g, q.x + 4, q.y + q.h - 4, ['o▄▄▄▄o', '╹▀▀▀▀╹'], { name: 'people at a table', color: '#b0643e', bg: '#1c0f0b', solid: true, desc: 'Two people sitting at a table with their hands on the cloth. They\'ve been baked hard, like clay.', paint: (c) => (c === '▄' || c === '▀' ? { color: '#5c463e' } : null) });
      if (q.bell) { art(g, q.x - 9, q.y - 6, ['  ▄█▄  ', ' █|♦|█ ', ' █|║|█ ', ' █▀▀▀█ ', ' █   █ ', ' █   █ '], { name: 'the bell', color: '#94786a', bg: '#1a1a17', solid: true, desc: 'A bell hanging in a gable. Melted glass has run down over it and set.', paint: (c) => (c === '♦' ? { color: '#ffb050', bg: '#2c4a3e' } : c === '|' || c === '║' ? { color: '#a8dcc0', bg: '#1c342b' } : null) }); }
    }
    for (const r of N.farm.roofs) if (['stable', 'granary', 'gable'].includes(r.id)) for (let y = r.y; y < Math.min(H - 1, r.y + r.h); y++) for (let x = r.x; x < r.x + r.w; x++) { const e = x === r.x || x === r.x + r.w - 1 || y === r.y || y === r.y + r.h - 1, i = y * W + x; if ((C[i] === race && near[i] < 2) || P.rooms.some((q) => x >= q.x - 1 && x <= q.x + q.w && y >= q.y - 4 && y <= q.y + q.h)) continue; put(x, y, e && hash(x >> 1, y, 88) < 0.7 ? tile('foot', () => go('▫', ['#7a665c', '#6a5850'], '#1c1513', 'where a wall was', 'The bottom of a wall. The rest of it has burnt to ash.')) : ash(0)); }
    art(g, 363, 138, ['▗▄▄▄▖', '▐ ☾ ▌', '▐   ▌', '▐▄▄▄▌'], { name: 'the privy', color: '#94786a', bg: '#1c1310', solid: true, desc: 'An outdoor privy with no door and no seat.' });

    // ---- vents. One that blows has a ring of cinder round it; one that only smokes looks the same
    const RIM = (q) => tile('rim' + q, () => go(q ? '▒' : '░', q ? '#a88a78' : '#7a5c46', q ? '#46322a' : '#1f1410', 'cinders', 'Cinders heaped up round a hole, still ticking.')), MOUTH = (q) => tile('mouth' + q, () => go('*', q ? ['#ffb040', '#ff9030'] : ['#ff7a2a', '#e8641e'], q ? '#8a2a08' : '#6a1c06', 'a vent', 'A vent, with fire a long way down in it.'));
    const vent = (x, y, rx, ry) => oval(x, y, rx, ry, (X, Y, r) => { const cur = legend[g[Y] && g[Y][X]]; if (cur && cur.tile === '^' && cur.name !== 'open fire') return; put(X, Y, r > 0.78 ? RIM(0) : r > 0.52 ? RIM(1) : MOUTH(r < 0.3 ? 1 : 0)); });
    for (const v of P.vents) { if (v.under) { isl(v.x, v.y, 5, 2); vent(v.x, v.y, 3, 1); continue; } if (v.hearth || v.small) vent(v.x, v.y, 4, 1.6); else vent(v.x, v.y, 7, 3.4); }
    for (const v of P.smokers) vent(v.x, v.y, 5, 2.4);
    // ---- the hill with its side cut off, and the way in: heaped rock above, a row of spikes, the dark, and eyes in it
    const L = P.hill, rock = (q) => tile('rock' + q, () => go('▒▓', ['#3a2a2e', '#4a363a', '#5c444a', '#70565c'][q], ['#150d10', '#1c1216', '#24171c', '#2c1d22'][q], 'the hill', 'The hill is black all the way up.', { tile: '^' }));
    oval(L.x, L.y, L.rx, L.ry, (X, Y, r, a, b) => { if (Y >= L.floor) return; const inn = Math.hypot((X - L.x) / 29, (Y - L.floor) / 15), lit = Math.max(0, Math.min(3, Math.floor((Math.sqrt(1 - r * r) * 0.6 - a * 0.35 - b * 0.45) * 3.6))); put(X, Y, inn > 1 ? rock(lit) : tile('dark', () => go(' ', '#120a14', '#07040a', 'the dark under the hill', 'It\'s dark in there, and all one room, and something is breathing in it.', { tile: '.', onStep: () => F.goIn && F.goIn() }))); });
    for (let x = L.x - 28; x <= L.x + 28; x++) { const top = Math.ceil(L.floor - 15 * Math.sqrt(Math.max(0, 1 - ((x - L.x) / 29) ** 2))), m = ((x - L.x) % 8 + 8) % 8, len = [2.6, 1.6, 0.6, 0, 0, 0, 0.6, 1.6][m]; for (let y = top; y < Math.min(L.floor - 1, top + len); y++) put(x, y, tile('spike', () => go('▒', '#70565c', '#2c1d22', 'spikes of rock', 'Spikes of rock, hanging all along the edge.', { tile: '^' }))); }
    for (const [ex, ey] of [[-15, -6], [0, -9], [14, -5]]) for (const s of [-2, 2]) art(g, L.x + ex + s, L.floor + ey, ['O'], { name: 'an eye', color: '#ff4ab8', bg: '#1c0716', desc: 'A magenta eye, wide open and looking at you.' });
    for (const v of P.big) { vent(v.x, v.y, 9, 4.4); }
    // the lord's feet, going out to look at it and coming back in longer steps
    const feet = (x, y, back) => art(g, x, y, ['▖▗'], { name: 'footprints', color: back ? '#a88470' : '#e8c4aa', desc: back ? 'The same footprints coming back, a good deal further apart.' : 'Footprints set hard in the crust, two feet side by side, going out to look at the hill.' });
    for (let i = 0; i < 8; i++) feet(338 + i * 4, 100 + Math.round(i * 0.8)); for (let i = 0; i < 4; i++) feet(334 + i * 10, 104 + i * 2, true);
    art(g, 410, 20, ['  \\ |  /  ', '   \\|_/   ', ' --.║      ', '    ║ __   ', '   _║_\\/_  '], { name: 'a burnt tree', color: '#8a7066', solid: '║', desc: 'A burnt tree, all by itself, with a kettle hanging on it.' });
    // out by the back, to the shore you came from
    for (let i = 0; i <= 11; i++) for (let q = 0; q < 2; q++) put(430 + i, Math.round(131 + i * 0.5) + q, i > 7 ? BACK : PATH);
  };

  // the corner behind the hill leads to the swamp's far shore and back. Until you've been across once, coming from there puts you at the jetty as well
  const corner = { x: 435, y: 134 }, entries = { jetty: N.arrive, hill: { x: P.hill.x, y: P.hill.floor + 3 } };
  Object.defineProperty(entries, 'swamp', { enumerable: true, get: () => (G.flag('twFireAcross') ? corner : { x: N.arrive.x - 5, y: N.arrive.y }) });
  // the millstones as they were left: true for each big vent that is shut (the hydra's floor asks)
  F.bigShut = () => { const at = G.zoneData('tw_fire').lids || {}; return P.big.map((v) => { const q = at['tw_firebig-' + v.id]; return !!q && Math.abs(q[0] - v.x) <= 2 && Math.abs(q[1] - v.y) <= 1; }); };
  const row = (z, r, k, n) => { for (let i = 0; i < r.n; i++) z.spawn({ kind: 'enemy', enemy: 'twbaked', id: 'tw_baked' + k + '-' + i + (n ? '-' + n : ''), row: k, x: r.x + 1 + i * 4, y: r.y }); };
  // the third wall needs one of the first row: when fewer than two are left and it still stands, more come up in the same place
  function more(z, dt) { if (z.entities.filter((e) => e.enemy === 'twbaked' && e.row === 0 && !e.dead).length > 1 || !z.fireGlass.cells.some((c) => c.wall === 3 && Math.hypot(c.x - f3.x, (c.y - f3.y) * 1.86) < 22)) { z.moreT = 0; return; } z.moreT = (z.moreT || 0) + dt; if (z.moreT < 5) return; z.moreT = 0; z.moreN = (z.moreN || 0) + 1; row(z, P.baked[0], 0, z.moreN); if (Math.hypot(z.player.x - P.baked[0].x, z.player.y - P.baked[0].y) < 60) G.world.log('Four more come up through the crust and sit down in a row.'); }
  const f3 = P.vents.find((v) => v.id === 'f3');
  function enter(z) {
    G.world.fx.clear(z); const at = G.zoneData('tw_fire').lids || {}, put = (id, v, big) => { const s = at[id], kept = s && P.vents.concat(P.big).some((q) => !q.under && Math.abs(s[0] - q.x) <= 2 && Math.abs(s[1] - q.y) <= 1), [x, y] = kept ? s : [v.x + v.lid[0], v.y + v.lid[1]], e = F.lid(z, id, x, y, big), on = P.vents.concat(P.big).find((q) => q.x === e.x && q.y === e.y); if (on) e.seat = on.id; };
    for (const e of z.entities.slice()) if (['firelid', 'fireslag'].includes(e.kind) || e.enemy === 'twbaked') z.remove(e);
    for (const v of P.vents) if (v.lid && !v.under) put('tw_firelid-' + v.id, v); for (const v of P.big) put('tw_firebig-' + v.id, v, true);
    F.slag(z, P.vents.find((v) => v.slag)); P.baked.forEach((r, k) => row(z, r, k, 0));
    F.glassStart(z); F.slagLook(z); F.vents.start(z, P.vents.filter((v) => !v.hearth && !v.small).concat(P.big.map((v) => Object.assign({ w: 18 }, v)))); z.fireVents.cold = !RL.standing('hydra');
  }
  const frame = (z, dt) => { F.vents.step(z, dt); F.glassStep(z); F.lakeStep(z); more(z, dt); if (!G.flag('twFireAcross') && z.player.x > P.hill.x - 45 && z.player.y > 95) { G.setFlag('twFireAcross'); console.log('[fire] across'); } };

  const def = {
    id: 'tw_fire', name: 'the fire swamp', scale: 3, realm: 'fire', wakes: true, spawn: N.arrive, map: null, legend, entities: [],
    respawn: { zone: 'tw_fire', x: N.arrive.x, y: N.arrive.y }, entries, onEnter: enter, onFrame: frame,
    round: N.circles.filter((c) => c.id !== 'mid').map((c) => [c.x, c.y]), ambient: 0.62, ambientColor: '#ffd0b0', sky: false,
  };
  Object.defineProperty(def, 'map', { enumerable: true, get: () => F.build().map });
  G.registerZone(G.mapkit.lateMap(def)); F.goIn = () => { RL.wakeAt(G.world.zone, P.hill.x, P.hill.floor + 4); G.enterZone('tw_fire1'); };   // whoever dies in there wakes at the hill's mouth
  RL.place({ key: 'fire', name: 'the fire swamp', zone: 'tw_fire', arrive: N.arrive, inside: ['tw_fire', 'tw_fire1'], gate: () => ({ open: !!G.flag('twStew'), why: 'The ground is smoking under your boots, and now your boots are smoking too. You\'d need to be fireproof to go any further.' }) });
})();
