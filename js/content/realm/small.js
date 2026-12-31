// The hollow hill and the well (60, "Two small places"): the places themselves, drawn. Design: docs/wiki/60-realm-spec.md
// "Two small places"; how it plugs in: 71-realm-build.md. Who lives there and the rules: small-life.js.
//   tw_hill    the clearing with the hill in it          tw_hill1   inside it: a wheel with four arms
//   tw_well    the clearing with the well                tw_well1   up the rope: the same clearing, and the rest of the wood
// G.realmSmall = { CAVE, HILL, WELL, ... }: every place anything stands is named there once, for small-life.js and the tests.
(function () {
  const W = G.world, AS = 1.86, LIGHT = G.twilight.LIGHT;
  const SM = G.realmSmall = {};
  const el = (x, y, cx, cy, rx, ry) => Math.hypot((x - cx) / rx, (y - cy) / ry);   // under 1: inside the ellipse
  // the rules live in small-life.js, which loads after this
  const run = (name) => (z, dt) => { if (!SM[name]) throw new Error('[small] small-life.js has no ' + name); return SM[name](z, dt); };
  const run3 = (name) => (z, x, y) => SM[name](z, x, y);
  const ground = (glyph, color, bg, name, desc, more) => Object.assign({ tile: '_', glyph, color, name, desc }, bg ? { bg } : {}, more);
  // a thing you touch says its line once a visit (z.told: the zone is made new every time you come in)
  const told = SM.told = (key, text, cls = 'muted') => { const z = W.zone, T = z.told = z.told || new Set(); if (T.has(key)) return false; T.add(key); W.log(text, cls); return true; };
  const seen = (name, desc) => told(name + ':' + desc, desc);
  const stand = (glyph, color, bg, name, desc, more) => Object.assign({ tile: '^', glyph, color, name, desc, onBump: () => seen(name, desc) }, bg ? { bg } : {}, more);

  // ================================================================ inside the hill
  // The plan: a wheel. In the hub, the one good bed. Round it the cart track, and between them two tables laid for forty.
  // Four arms: south the door, west the skittle alley, east the beds, north the face they are working. In the rock between
  // the arms, one to each quarter, the four places nobody has dug yet.
  const CAVE = SM.CAVE = {
    w: 152, h: 70, cx: 76, cy: 38, rx: 43, ry: 19, ring: { rx: 31, ry: 13.5 }, hub: { rx: 12, ry: 4.6 },
    door: { x: 76, y: 66 }, slab: { x: 100, y: 62 }, bed: { x: 76, y: 38 },
    alley: { x0: 5, x1: 36, y0: 33, y1: 43 }, beds: { x0: 115, x1: 146, y0: 32, y1: 44 }, face: { x0: 57, x1: 95, y0: 6, y1: 21 },
    // mouth: where you stand to have it dug; x, y: the middle of what is behind
    pockets: [
      { id: 'teal', ch: '1', x: 30, y: 15, rx: 10, ry: 4, mouth: { x: 46, y: 26 } },
      { id: 'plate', ch: '2', x: 122, y: 15, rx: 10, ry: 4, mouth: { x: 106, y: 26 } },
      { id: 'old', ch: '3', x: 126, y: 59, rx: 8, ry: 3.4, mouth: { x: 108, y: 50 } },
      { id: 'gold', ch: '4', x: 28, y: 59, rx: 10, ry: 4, mouth: { x: 45, y: 50 } },
    ],
  };
  const ROCK = 'RFGO1234', SOFT = '1234';
  SM.isRock = (c) => ROCK.includes(c);
  // rock next to open ground shows its face; the row behind that is half lit; the rest is dark. Soft ground keeps its own look
  SM.skin = (get, set, x0, y0, x1, y1) => {
    const near = (x, y, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const c = get(x + a, y + b); if (c != null && !ROCK.includes(c)) return true; } return false; };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = get(x, y); if (!'RFG'.includes(c)) continue; const n = near(x, y, 1) ? 'F' : near(x, y, 2) ? 'G' : 'R'; if (n !== c) set(x, y, n); }
  };
  const caveMap = (() => {
    const { w, h, cx, cy } = CAVE, K = G.mapkit.grid(w, h, 'R', 6401), A = CAVE.alley, B = CAVE.beds, F = CAVE.face;
    for (const p of CAVE.pockets) {
      for (let i = 0; i <= 60; i++) K.disc(p.mouth.x + (p.x - p.mouth.x) * i / 60, p.mouth.y + (p.y - p.mouth.y) * i / 60, 5, 2.4, p.ch, (c) => ROCK.includes(c));
      K.disc(p.x, p.y, p.rx, p.ry, '.');
    }
    // the cave, a little ragged, and its four arms
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.atan2((y - cy) * AS, x - cx), q = 1 + 0.016 * Math.sin(a * 11) + 0.01 * Math.sin(a * 23 + 1); if (el(x, y, cx, cy, CAVE.rx, CAVE.ry) < q) K.set(x, y, '.'); }
    K.rect(A.x0, A.y0, A.x1, A.y1, '.'); K.rect(B.x0, B.y0, B.x1, B.y1, '.'); K.rect(F.x0, F.y0, F.x1, F.y1, '.');
    K.rect(cx - 6, 54, cx + 6, CAVE.door.y, '.'); K.rect(CAVE.slab.x - 3, 52, CAVE.slab.x + 3, CAVE.slab.y, '.');
    for (const [x, y] of [[F.x0, F.y0], [F.x1, F.y0], [F.x0, F.y0 + 1], [F.x1, F.y0 + 1], [F.x0 + 1, F.y0], [F.x1 - 1, F.y0], [F.x0 + 2, F.y0], [F.x1 - 2, F.y0]]) K.set(x, y, 'R');
    // where they walk: a cross through the hub, out along every arm, and round
    const tread = (x0, y0, x1, y1) => K.rect(x0, y0, x1, y1, ',', (c) => c === '.');
    tread(cx - 4, cy, cx + 4, CAVE.door.y); tread(cx - 4, F.y0 + 3, cx + 4, cy); tread(A.x1 - 4, cy - 1, cx, cy + 1); tread(cx, cy - 1, B.x1 - 1, cy + 1); tread(CAVE.slab.x - 1, 46, CAVE.slab.x + 1, CAVE.slab.y);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = el(x, y, cx, cy, CAVE.ring.rx, CAVE.ring.ry); if (d > 0.92 && d < 1.08 && K.get(x, y) === '.') K.set(x, y, ','); }
    const on = SM.ring = []; for (let i = 0; i < 900; i++) { const a = i / 900 * Math.PI * 2, x = Math.round(cx + Math.cos(a) * CAVE.ring.rx), y = Math.round(cy + Math.sin(a) * CAVE.ring.ry), l = on[on.length - 1]; if (!l || l.x !== x || l.y !== y) on.push({ x, y, a }); }
    for (const q of on) { const tx = -Math.sin(q.a) * CAVE.ring.rx, ty = Math.cos(q.a) * CAVE.ring.ry * AS, r = Math.abs(tx) / (Math.abs(ty) || 1); if (el(q.x, q.y, cx, cy, CAVE.ring.rx, CAVE.ring.ry) > 1.034) continue; K.set(q.x, q.y, r > 2.4 ? 'a' : r < 0.45 ? 'b' : tx * ty > 0 ? 'd' : 'c'); }
    K.disc(cx, cy, CAVE.hub.rx, CAVE.hub.ry, 'k'); K.disc(cx, cy, CAVE.hub.rx - 1.3, CAVE.hub.ry - 1, 's');
    // two tables, twenty mugs on each
    for (const y of [cy - 8, cy + 8]) { K.rect(cx - 11, y - 1, cx + 11, y + 1, 'h'); for (let i = 0; i < 10; i++) for (const d of [-1, 1]) K.set(cx - 9 + i * 2, y + d, 'u'); }
    // the alley: boards from the line to the pins, a gutter on each side, sacks at the end
    K.rect(A.x0 + 2, cy - 2, A.x1 - 5, cy + 2, 'w'); for (const y of [cy - 3, cy + 3]) K.rect(A.x0 + 2, y, A.x1 - 5, y, 'g'); K.rect(A.x1 - 5, cy - 2, A.x1 - 5, cy + 2, 'l'); K.rect(A.x0, cy - 3, A.x0 + 1, cy + 3, 'B');
    // the face: three pairs of props down to the seam, and between them what has been got out today, a heap a side
    for (const y of [10, 14, 18]) for (const s of [-1, 1]) K.rect(cx + s * 10 - 1, y, cx + s * 10 + 1, y, 'T');
    for (const y of [12, 16]) for (const s of [-1, 1]) { K.disc(cx + s * 14, y, 3.2, 1.2, 'H'); K.set(cx + s * 14, y - 1, 'J'); }
    K.rect(F.x0 + 3, F.y0 + 1, F.x1 - 3, F.y0 + 1, 'e'); K.disc(cx, 13, 5.4, 2, 'i');   // and in the middle the roof is thin: evening comes in
    // the beds: four rows of ten
    for (const y of [B.y0 + 1, B.y0 + 3, B.y1 - 3, B.y1 - 1]) for (let i = 0; i < 10; i++) { const x = B.x0 + 2 + i * 3; K.set(x, y, 'p'); K.set(x + 1, y, (i + y) % 3 === 0 ? 'q' : (i + y) % 3 === 1 ? 'Q' : 'P'); }
    SM.skin(K.get, K.set, 0, 0, w - 1, h - 1);
    for (let y = 0; y < F.y0 + 3; y++) for (let x = F.x0 - 1; x <= F.x1 + 1; x++) if ('FG'.includes(K.get(x, y)) && (x * 7 + y * 5) % 6 < 2) K.set(x, y, 'O');   // the seam they are working
    K.rect(cx - 4, CAVE.door.y, cx + 4, CAVE.door.y, 'X'); K.rect(CAVE.slab.x - 3, CAVE.slab.y, CAVE.slab.x + 3, CAVE.slab.y, 'Z');
    return K.rows();
  })();
  const soft = (glyph, color, bg, name, desc) => ({ tile: '#', glyph, color, bg, name, desc, onBump: run3('kick') });
  const bed = (glyph, color, desc) => ground(glyph, [color], ['#2a1c14'], 'a bed', desc, { onStep: () => seen('a bed', desc) });
  const lamp = { radius: 3.4, color: '#ffc070', intensity: 1.1, flicker: 0.1 };
  // lamps: a pair at the mouth of every arm, and four on the hub's rim
  CAVE.lamps = [[70, 18], [82, 18], [70, 56], [82, 56], [36, 35], [36, 41], [116, 35], [116, 41], [66, 36], [86, 36], [66, 40], [86, 40], [44, 28], [108, 28], [44, 48], [108, 48]];
  G.registerZone(Object.assign({}, LIGHT, {
    id: 'tw_hill1', realm: 'small', beetleOut: (b, z, dt) => SM.beetleIn(b, z, dt), name: 'inside the hollow hill', scale: 3, map: caveMap, spawn: { x: CAVE.door.x, y: CAVE.door.y - 3 }, entries: { door: { x: CAVE.door.x, y: CAVE.door.y - 3 }, slab: { x: CAVE.slab.x, y: CAVE.slab.y - 2 } },
    respawn: { zone: 'tw_hill', x: 76, y: 50 }, ambient: 0.5, ambientColor: '#e0b080',
    legend: {
      R: { tile: '#', glyphs: '    .  \' ', color: ['#2e241c', '#352a20'], name: 'rock', desc: 'Solid rock.' },
      G: { tile: '#', glyph: '░', color: ['#4a3a2c', '#443528'], bg: ['#18120d'], name: 'rock', desc: 'Rough, cold rock.' },
      F: { tile: '#', glyph: '▓', color: ['#8a6a4c', '#7e6044', '#947252'], bg: ['#2c2118'], name: 'the wall of the cave', onBump: run3('kick'), desc: 'The wall of the cave has been picked smooth up to the height of your knee, and it\'s rough above that.' },
      O: { tile: '#', glyphs: '*▓*', color: ['#ffd060', '#e8b848', '#8a6a4c'], bg: ['#33260f'], name: 'the seam', onBump: run3('kick'), desc: 'A yellow seam of ore, covered in small pick marks.' },
      1: soft('▒', ['#5a8a86', '#4a6a5e', '#5a5648'], ['#16211f'], 'loose rock', 'Loose rock. There\'s something blue-green in it, and a cold draught coming through.'),
      2: soft('▒', ['#8a5a86', '#7a5670', '#6a5450'], ['#22161f'], 'loose rock', 'Loose rock. The singing comes through it louder than anywhere else in the room.'),
      3: soft('▒', ['#7a7062', '#8a7e6c', '#6a6052'], ['#1e1b16'], 'loose rock', 'Loose rock. Now and then there\'s a knock from inside it, and then a pause.'),
      4: soft('▒', ['#a08040', '#8a6a3a', '#7a6040'], ['#241c0c'], 'loose rock', 'Loose rock with yellow specks in it.'),
      T: stand('╬', ['#a0703c', '#8a5e30'], ['#2c1c0c'], 'a prop', 'A table leg, holding up the roof. It has been doing that for longer than it ever held up a table.'), H: stand('▒', ['#8a94a4', '#5a8a86', '#a08040'], ['#241f1a'], 'a heap of ore', 'A heap of ore, blue and yellow together. They got it out of the wall today.', { low: true, onBump: run3('lump') }), J: stand('▲', ['#7ae0d0', '#ffd060'], ['#241f1a'], 'a heap of ore', 'A heap of ore that they got out of the wall today.', { low: true, onBump: run3('lump') }),
      m: ground('▒', ['#8a7a68', '#7c6c5a', '#94826e'], ['#2a221c'], 'a slope of rubble', 'A slope made of fallen roof and bits of grass. You can walk up it.'), M: ground('▒', ['#b8a898', '#a89a9a', '#c4b4a4'], ['#3c3440'], 'a slope of rubble', 'A slope made of fallen roof and bits of grass. It goes all the way up to the evening outside.'),
      U: { tile: ':', glyph: '▒', color: ['#b0a0e8', '#d0a8d8'], bg: ['#4a4478'], name: 'the hole in the roof', desc: 'A hole in the roof, with the evening outside.', onStep: (z) => SM.leave(z, 'roof') },
      i: ground('\'', ['#b0a0e8', '#d0a8d8', '#9aa8f0'], ['#2c2844'], 'evening light', 'A patch of evening light on the floor. The roof must be thin up there.'),
      e: ground('.', ['#e8b848', '#8a6a3a', '#6a5238'], ['#1c140c'], 'chippings', 'Chippings, which would be ankle deep if you were a redcap.'),
      '.': ground('·', ['#5c4836', '#544230'], ['#120d09'], 'the floor', 'Trodden earth, covered in very small footprints.'),
      ',': ground('·', ['#9a7c5a', '#8e7252'], ['#241a12'], 'a trodden way', 'The ground is trodden hard and shiny here, by very small people walking four abreast.'),
      a: ground('═', ['#8a94a4'], ['#241a12'], 'the cart track', 'A track for very small carts, going round in a ring.'), b: ground('║', ['#8a94a4'], ['#241a12'], 'the cart track', 'A track for very small carts, going round in a ring.'),
      c: ground('╱', ['#8a94a4'], ['#241a12'], 'the cart track', 'A track for very small carts, going round in a ring.'), d: ground('╲', ['#8a94a4'], ['#241a12'], 'the cart track', 'A track for very small carts, going round in a ring.'),
      k: ground('○', ['#a89a88', '#9a8c7a'], ['#2c2420'], 'a kerb', 'A kerb of round stones, painted white.'), s: ground('·', ['#a89a88', '#968a7a'], ['#2c2622'], 'a stone step', 'A big flat stone step, swept clean.'),
      h: stand('▬', ['#a0703c', '#94672f'], ['#3a2611'], 'a long table', 'A long table, laid for twenty. It comes up to your shin.', { low: true }), u: stand('u', ['#d8d0c0', '#c8c0b0'], ['#3a2611'], 'a mug', 'A very small mug, one of twenty on this table.', { low: true }),
      w: ground('─', ['#b88a54', '#a87c48'], ['#33220f'], 'the skittle alley', 'The skittle alley is made of waxed planks, and it\'s the best floor in the hill.'), g: ground('▁', ['#5a4226'], ['#0c0805'], 'the gutter', 'The gutter of the skittle alley. There\'s a ball in it further along.'),
      l: ground('┃', ['#f0e0c0'], ['#33220f'], 'the line', 'A chalk line, with a lot of small toe marks in front of it and a few over it.'), B: stand('█', ['#8a7450', '#7a6644'], ['#4a3c26'], 'sacks', 'Soft sacks, to stop the skittle balls.'),
      p: bed('▪', '#e0d8c8', 'A pillow so small that you could lose it in your pocket.'), q: bed('▬', '#b05a4a', 'A bed as long as your hand, with a red blanket. A redcap has only just got out of it.'), Q: bed('▬', '#5a7a9a', 'A bed with a blue blanket, and half a carrot hidden under it for later.'), P: bed('▬', '#8a9a5a', 'A bed with a green blanket, tucked in tightly on all four sides.'),
      X: { tile: ':', glyph: '▒', color: ['#b48ad8', '#8a9ae0'], bg: ['#2a2040'], name: 'the way out', desc: 'The way out is the little door, with the evening on the other side of it.', onStep: (z) => SM.leave(z, 'door') },
      Z: { tile: ':', glyph: '▒', color: ['#8a9ae0', '#7a86c8'], bg: ['#1c2040'], name: 'the loose slab', desc: 'The loose slab is the back way out. Cold air comes in round it.', solid: (z, x, y, ent) => !ent && !z.let, onStep: (z) => SM.leave(z, 'slab') },
    },
    entities: CAVE.lamps.map(([x, y], k) => ({ kind: 'thing', id: 'small_lamp' + k, x, y, glyph: '¤', color: '#ffd890', solid: false, name: 'a lamp', desc: 'A lamp made from a thimble.', verb: null, light: lamp })).concat([
      { kind: 'smallbed', id: 'small_bed', x: CAVE.bed.x, y: CAVE.bed.y },
      { kind: 'smallhoard', id: 'small_teal', x: 30, y: 15, color: '#7ae0d0' }, { kind: 'smallhoard', id: 'small_gold', x: 28, y: 59, color: '#ffd060' },
      { kind: 'smallplate', id: 'small_plate', x: 122, y: 15 }, { kind: 'smallparlour', id: 'small_parlour', x: 128, y: 58 },
      { kind: 'smallrack', id: 'small_rack', x: 53, y: 38 }, { kind: 'smallstove', id: 'small_stove', x: 99, y: 38 },
    ], [0, 1, 2, 3].map((k) => { const a = (0.25 + k * 0.5) * Math.PI; return { kind: 'smallcart', id: 'small_cart' + k, k, x: Math.round(CAVE.cx + Math.cos(a) * CAVE.ring.rx), y: Math.round(CAVE.cy + Math.sin(a) * CAVE.ring.ry) }; }),
    // nine skittles, in a diamond
    [[0, 0], [2, -1], [2, 1], [4, -2], [4, 0], [4, 2], [6, -1], [6, 1], [8, 0]].map(([a, b], k) => ({ kind: 'smallpin', id: 'small_pin' + k, k, x: CAVE.alley.x0 + 4 + a, y: CAVE.cy + b }))),
    onEnter: run('enterCave'), onFrame: run('frameCave'),
  }));
  const prop = (id, sprite, name, desc, color, colors, more) => G.registerEntityKind(id, Object.assign({ layer: 1, remember: true, verb: () => null, touch: true, onBump: () => seen(name, desc), defaults: Object.assign({ solid: true, spriteOnly: true, glyph: '=', color, name, desc }, more),
    init(e) { e.sprite = sprite; e.spriteAnchor = { x: sprite[0].length >> 1, y: sprite.length >> 1 }; e.footprint = !!e.solid; e.spriteColor = (c) => (colors && colors[c]) || null; } }));
  SM.BED = [' .--.________. ', ' |()|~~~~~~~~| ', ' \'--\'~~~~~~~~\' '].map((r) => r.slice(1, -1));
  prop('smallbed', SM.BED, 'the good bed', 'The good bed is twice as long as the others. Every redcap who has been in charge has darned a bit of the blanket.', '#c8a070', { '~': '#c04a4a', '(': '#f0e8d8', ')': '#f0e8d8' }, { solid: false });
  prop('smallrack', ['.---------.', '|" " " " "|', '|" " " " "|', '|" " " " "|', '|" " " " "|', '\'---------\''], 'a boot rack', 'A rack for forty pairs of boots, with a name by every space. The dust in it has never been disturbed.', '#a0703c', { '"': '#5a4630' });
  prop('smallstove', ['   ||   ', ' .-\'\'-. ', '( ~oo~ )', ' \\____/ ', '  *^*^  '], 'the pot', 'A pot of soup with thirty-nine carrots in it. One of the forty redcaps has to go without.', '#8a94a4', { '*': '#ff9a40', '^': '#ffd060', '~': '#d89a50', o: '#ff9a40' }, { light: { radius: 3, color: '#ff9a50', intensity: 1, flicker: 0.25 } });
  prop('smallhoard', ['    *    ', '  *°*°*  ', ' *°*°*°* ', '*°*°*°*°*'], 'ore', 'More ore than you could get both arms round.', '#ffd060', { '°': '#fff0c0' }, { onBump: (e, z) => SM.hoard(e, z) });
  prop('smallplate', ['  .---.  ', ' ( ### ) ', '  \'---\'  '], 'the magenta plate', 'The magenta plate is standing on its edge in the rock. It\'s humming along with the singing, a third too low.', '#e858c8', { '#': '#ff90e0' }, { solid: true, light: { radius: 3, color: '#e858c8', intensity: 1.1, flicker: 0.3 }, onBump: (e, z) => SM.magenta(e, z) });
  prop('smallparlour', [' ▲          ', '(-)  _u_  ¡ ', '/ \\  | |  | ', '||||/||||/| '], 'a very old redcap', 'A very old redcap in a chair, with a table, a mug and half a candle. The others still keep this redcap a place at supper, but they\'ve forgotten who it\'s for.', '#a89878', { '▲': '#b85050', '(': '#e0d8c8', ')': '#e0d8c8', '¡': '#ffd060' }, { light: { radius: 2.5, color: '#ffc070', intensity: 0.9, flicker: 0.2 }, onBump: (e, z) => SM.old(e, z) });
  prop('smallcart', ['\\*°*°/', ' o  o '], 'a cart', 'A cart full of ore. It belongs to all of the redcaps, and each of them thinks it\'s another one\'s job to empty it.', '#8a94a4', { '*': '#ffd060', '°': '#7ae0d0' }, { solid: false });
  G.registerEntityKind('smallpin', { layer: 2, remember: true, verb: () => null, defaults: { solid: false, glyph: '¡', color: '#f0e8d8', name: 'a skittle', desc: 'A skittle made from a candle end. They light it before they play.' }, init(e) { e.glyph = '¡'; } });

  // ================================================================ the clearing with the hill in it
  // The plan: a round hill in the middle, in rings like a cut onion. South of it the door, the path and the spoil heaps, a pair;
  // over it the cart track goes round to the back, where the slab is.
  const HILL = SM.HILL = { w: 152, h: 70, cx: 76, cy: 27, rx: 40, ry: 16, door: { x: 76, y: 45 }, slab: { x: 76, y: 9 }, in: { x: 76, y: 66 }, hole: { x: 65, y: 28, rx: 5.6, ry: 2.3 } };
  const hillMap = (() => {
    const { w, h, cx, cy, rx, ry } = HILL, K = G.mapkit.grid(w, h, 'Y', 6402);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.atan2((y - 31) * AS, x - cx), q = 1 + 0.05 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 13); if (el(x, y, cx, 31, 66, 28) < q) K.set(x, y, ','); }
    for (const s of [-1, 1]) K.disc(cx + s * 34, 55, 28.4, 8.4, ',');
    K.rect(cx - 5, 50, cx + 5, h - 1, ',');
    for (let i = 0; i < 620; i++) { const x = 2 + Math.floor(K.r() * (w - 4)), y = 2 + Math.floor(K.r() * (h - 4)); if (K.get(x, y) === ',') K.set(x, y, K.r() < 0.55 ? 'f' : 'b'); }
    // the way round, the way in, and the hill in its rings
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = el(x, y, cx, cy, rx + 5, ry + 2.4); if (d < 1 && K.get(x, y) !== 'Y') K.set(x, y, 'p'); }
    K.rect(cx - 3, cy + ry, cx + 3, h - 1, 'p'); K.rect(cx - 5, cy - ry - 4, cx + 5, cy - ry, 'p');
    const R = [[1, '1'], [0.86, '2'], [0.69, '3'], [0.5, '4'], [0.29, '5']]; for (const [k, c] of R) K.disc(cx, cy, rx * k, ry * k, c);
    // the door: cut into the foot of the hill, with a lit step in front
    K.rect(cx - 6, cy + ry - 3, cx + 6, cy + ry, 'D'); K.rect(cx - 2, cy + ry - 1, cx + 2, cy + ry, 'd'); K.rect(cx - 3, cy + ry - 2, cx + 3, cy + ry - 2, 'D'); K.rect(cx - 4, cy + ry + 1, cx + 4, cy + ry + 2, 'l');
    K.rect(cx - 4, cy - ry, cx + 4, cy - ry + 1, 'z');
    // the spoil heaps, one each side of the path
    for (const s of [-1, 1]) { K.disc(cx + s * 30, 52, 9.4, 2.7, 'h'); K.disc(cx + s * 30, 51, 5.4, 1.4, 'H'); K.rect(Math.min(cx + s * 4, cx + s * 21), 52, Math.max(cx + s * 4, cx + s * 21), 52, 'a'); }
    for (let x = cx - 3; x <= cx + 3; x++) K.set(x, h - 1, 'S');
    return K.rows();
  })();
  const tree = { tile: 'T', glyph: '♣', color: ['#3a3a6a', '#34346a', '#40406e', '#2e2e5e'], name: 'a tree', desc: 'A tree with dark blue leaves.' };
  const turf = (g, color, bg, more) => stand(g, color, bg, 'the hill', 'A round green hill. It\'s humming, and it keeps very good time.', more);
  G.registerZone(Object.assign({}, LIGHT, {
    id: 'tw_hill', realm: 'small', name: 'a clearing with a hill in it', scale: 3, map: hillMap, spawn: { x: HILL.in.x, y: HILL.in.y }, entries: { wood: { x: HILL.in.x, y: HILL.in.y } }, ambient: 0.8,
    respawn: { zone: 'tw_hill', x: HILL.in.x, y: HILL.in.y },
    legend: {
      Y: tree, ',': { tile: '.', glyphs: ',.\'.', color: ['#5a5a8a', '#545484'], name: 'grass', desc: 'Long grass, wet with dew.' }, f: { tile: '"', glyph: '"', color: ['#4e6a7a', '#466272'], name: 'ferns', desc: 'Ferns, up to your knees.' }, b: { tile: '.', glyph: '♣', color: ['#8a8ae8', '#9a8ae0'], name: 'bluebells', desc: 'The bluebells nod in time with the hill.' },
      p: ground('·', ['#8a7a9a', '#7e6e8e'], ['#1c1626'], 'a trodden way', 'A path trodden hard by very small feet.'), a: ground('═', ['#8a94a4'], null, 'a cart track', 'A track for very small carts. It goes from the door to the spoil heap.'),
      1: turf('▒', ['#3a6a44', '#34603e'], ['#12241a']), 2: turf('"', ['#4a8a50', '#458048'], ['#17301f']), 3: turf('"', ['#5aa05a', '#549654'], ['#1c3b24']), 4: turf('\'', ['#78b866', '#6eac5e'], ['#22462a'], { onBump: run3('slide') }), 5: ground('\'', ['#a0d080', '#94c474'], ['#2a5230'], 'the top of the hill', 'The top of the hill. The grass is short, and there\'s a good view of the washing.'),
      D: stand('█', ['#6a5038', '#5e4632'], ['#4a3624'], 'the door frame', 'A door frame made out of three bits of a chair.'), l: ground('▒', ['#ffd890', '#ffca78'], ['#4a3614'], 'the doorstep', 'A doorstep with lamplight falling on it.', { light: { radius: 2, color: '#ffc070', intensity: 0.7, flicker: 0.15 } }),
      d: { tile: '^', glyph: '█', color: ['#ffe0a0', '#ffd488'], bg: ['#c08a3a'], name: 'a little door', desc: 'A little door the size of a cat flap. It\'s open, and there\'s lamplight and a lot of singing inside.', onBump: run('goIn') },
      // once you've been in (enterHill puts these down): a door your own size, and once the roof is in, the hole it left
      E: { tile: '^', glyph: '█', color: ['#ffe0a0', '#ffd488'], bg: ['#c08a3a'], name: 'the door', desc: 'The door is nearly your size now, with the old little door still hung in the bottom of it.', onBump: run('goIn') },
      O: ground('▓', ['#6a5236', '#5e4830', '#74603c'], ['#2e2214'], 'broken turf', 'The edge of the roof, all that\'s left of it.'),
      o: { tile: ':', glyph: ' ', color: ['#3a2814'], bg: ['#0a0604'], name: 'a hole in the hill', desc: 'The roof of the hill has fallen in and made a slope you can walk down. There\'s lamplight and singing at the bottom.', solid: (z, x, y, ent) => !ent && !z.let, onStep: run('goDown') },
      z: { tile: ':', glyph: '≡', color: ['#a8a0b8', '#988fa8'], bg: ['#4a3a24'], light: { radius: 2.6, color: '#ffc070', intensity: 0.9, flicker: 0.35 }, name: 'a loose slab', desc: 'A loose slab in the back of the hill. Lamplight comes out all round it, and it rocks when you put your foot on it.', solid: (z, x, y, ent) => !ent && !z.let, onStep: run('goInBack') },
      h: stand('▒', ['#8a7258', '#7a644c'], ['#2a2018'], 'a spoil heap', 'A heap of everything that has ever been dug out of the hill, apart from what was worth keeping.', { low: true }), H: stand('▓', ['#a88a68', '#967a5c'], ['#3a2c20'], 'a spoil heap', 'A heap of everything that has ever been dug out of the hill, apart from what was worth keeping.', { low: true }),
      S: { tile: ':', glyph: '·', color: ['#6a6a9a', '#62628e'], name: 'the way back', desc: 'The way back into the wood.', onStep: run('outOfHill') },
    },
    entities: [{ kind: 'smallcrown', id: 'small_crown', x: HILL.cx, y: HILL.cy }, { kind: 'smallline', id: 'small_line0', x: 44, y: 59 }, { kind: 'smallline', id: 'small_line1', x: 108, y: 59 }],
    onEnter: run('enterHill'), onFrame: run('frameHill'),
  }));
  SM.CROWN = ['   |>  ', '   |   ', ' .---. ', ' |[_]| ']; prop('smallcrown', SM.CROWN, 'a chest with a flag on it', 'A chest on the very top of the hill, with a flag planted on it.', '#d8a050', { '>': '#d84040', '|': '#c8a070' }, { spriteAlways: true, onBump: (e, z) => SM.crown(e, z) });
  // forty caps out to dry, twenty on each line
  prop('smallline', ['|' + '-'.repeat(41) + '|', '| ' + '▼ '.repeat(20) + '|'], 'a washing line', 'Twenty red caps pegged out on a washing line, and not a single sock.', '#8a7a68', { '▼': '#d84040' }, { solid: false });

  // ================================================================ the wood with the well in it
  // One map, twice. The plan: the well in its ring of stones in the west; from the ring three long straight lanes, each to a
  // chest at a dead end, and one east to the stream; the stream from top to bottom with an open bank on both sides; and past
  // it, in the middle of a ring of toadstools, the stump. On this side of the rope only the clearing is open.
  const WELL = SM.WELL = {
    w: 180, h: 72, well: { x: 46, y: 36 }, ring: { rx: 30, ry: 13 }, arrive: { x: 46, y: 45 }, in: { x: 46, y: 68 },
    stream: { x: 108, half: 4, sway: (y) => Math.round(3 * Math.sin(y / 9)) }, bank: { x0: 91, x1: 125 }, stump: { x: 151, y: 36 }, dell: { rx: 22, ry: 11 },
    chests: [{ x: 12, y: 9 }, { x: 12, y: 63 }, { x: 80, y: 9 }, { x: 168, y: 10 }],
  };
  const wellMap = (whole) => {
    const { w, h, well, ring, stump, dell, stream, bank } = WELL, K = G.mapkit.grid(w, h, 'Y', 6403);
    const r2 = G.mapkit.rng(77), lane = (x0, y0, x1, y1, half) => { const n = 200; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; K.rect(Math.round(x) - 5, Math.round(y - half), Math.round(x) + 5, Math.round(y + half), ',', (c) => c === 'Y'); } };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.atan2((y - well.y) * AS, x - well.x), q = 1 + 0.05 * Math.sin(a * 6) + 0.03 * Math.sin(a * 11 + 2); if (el(x, y, well.x, well.y, ring.rx, ring.ry) < q) K.set(x, y, ','); }
    K.rect(well.x - 5, well.y, well.x + 5, h - 1, ',');   // the way in from the wood, south
    if (whole) {
      for (const c of WELL.chests.slice(0, 3)) { const y = c.y; lane(c.x, y, c.x < well.x ? 44 : 50, y, 3); lane(well.x + (c.x < well.x ? -6 : 6), y, well.x + Math.sign(c.x - well.x) * 12, well.y, 3); }
      lane(well.x, well.y, bank.x0 + 4, well.y, 3.2);
      K.rect(well.x - 7, WELL.chests[0].y, well.x + 7, well.y, ',');   // the two lanes north run side by side, with the rope going up between them
      for (let y = 2; y < h - 2; y++) for (let x = bank.x0 + Math.round(2 * Math.sin(y / 5)); x <= bank.x1 + Math.round(2 * Math.sin(y / 6 + 2)); x++) K.set(x, y, ',');
      lane(bank.x1 - 4, well.y, stump.x, stump.y, 3.2); K.disc(stump.x, stump.y, dell.rx + 0.4, dell.ry - 0.3, ','); const c = WELL.chests[3]; lane(bank.x1 - 4, c.y, c.x, c.y, 3);
    }
    for (let i = 0; i < 760; i++) { const x = 2 + Math.floor(r2() * (w - 4)), y = 2 + Math.floor(r2() * (h - 4)); if (K.get(x, y) === ',') K.set(x, y, r2() < 0.7 ? 'f' : 'b'); }
    // the paths
    const path = (x0, y0, x1, y1) => { for (let i = 0; i <= 240; i++) { const x = x0 + (x1 - x0) * i / 240, y = y0 + (y1 - y0) * i / 240; K.rect(Math.round(x) - 1, Math.round(y), Math.round(x) + 1, Math.round(y), 'p', (q) => q !== 'Y'); } };
    const loop = (cx, cy, rx, ry, ch) => { for (let i = 0; i < 500; i++) { const a = i / 500 * Math.PI * 2; K.set(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), ch); } };
    loop(well.x, well.y, 15, 6.6, 'p'); loop(well.x, well.y, 14, 6, 'p'); path(well.x, well.y + 7, well.x, h - 1);
    if (whole) {
      path(well.x + 15, well.y, bank.x0 + 9, well.y); path(bank.x1 - 7, well.y, stump.x - 10, stump.y); for (const c of WELL.chests.slice(0, 3)) { const s = Math.sign(c.x - well.x), t = Math.sign(c.y - well.y); path(well.x + s * 9, well.y + t * 5, well.x + s * 9, c.y); path(well.x + s * 9, c.y, c.x - s * 3, c.y); }
      const c = WELL.chests[3]; path(bank.x1 - 7, c.y, c.x - 3, c.y);
    }
    K.disc(well.x, well.y, 6.4, 2.8, 'W'); K.disc(well.x, well.y, 4.4, 1.5, 'V');
    if (whole) { K.disc(stump.x, stump.y, 9.4, 3.8, 'U'); K.disc(stump.x, stump.y, 7.4, 2.8, '0'); K.disc(stump.x, stump.y, 5.4, 1.9, '9'); K.disc(stump.x, stump.y, 3.2, 0.9, '0'); }
    // the stones round the well, and round the stump the toadstools
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.26; K.set(Math.round(well.x + Math.cos(a) * 21), Math.round(well.y + Math.sin(a) * 9.4), 'o'); }
    if (whole) {
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + 0.17; K.set(Math.round(stump.x + Math.cos(a) * 16), Math.round(stump.y + Math.sin(a) * 7.6), 't'); }
      for (let y = 2; y < h - 2; y++) { const m = stream.x + stream.sway(y); K.rect(m - stream.half - 1, y, m + stream.half + 1, y, 'r'); K.rect(m - stream.half, y, m + stream.half, y, 'v'); }
    }
    for (let x = well.x - 1; x <= well.x + 1; x++) K.set(x, h - 1, 'S');
    if (whole) K.rect(well.x - 5, h - 1, well.x + 5, h - 1, 'Y');
    return K.rows();
  };
  const wellZone = (id, name, whole, more) => G.registerZone(Object.assign({}, LIGHT, {
    id, name, realm: 'small', scale: 3, map: wellMap(whole),
    legend: {
      Y: Object.assign({}, tree, whole ? { color: ['#4a6a34', '#44622e', '#527238', '#3c5828'], desc: 'A tree with green leaves.' } : {}), ',': { tile: '.', glyphs: ',.\'.', color: whole ? ['#6a8a4a', '#647f44'] : ['#5a5a8a', '#545484'], name: 'grass', desc: whole ? 'The grass leans towards you when you walk away from it.' : 'Long grass, wet with dew.' },
      f: { tile: '"', glyph: '"', color: whole ? ['#5a9a5a', '#529052'] : ['#4e6a7a', '#466272'], name: 'ferns', desc: 'Ferns, up to your knees.' }, b: { tile: '.', glyph: '♣', color: whole ? ['#e0d860', '#d0e070'] : ['#8a8ae8', '#9a8ae0'], name: 'bluebells', desc: whole ? 'Yellow bluebells.' : 'Bluebells, and they\'re blue.' },
      p: ground('·', whole ? ['#b0b070', '#a4a466'] : ['#8a7a9a', '#7e6e8e'], whole ? ['#1c2212'] : ['#1c1626'], 'a path', 'A path worn by one person walking along it again and again.'),
      o: stand('●', ['#a8a0b8', '#988fa8'], ['#2c2838'], 'a white stone', 'One of twelve white stones, set in a ring round the well.', { low: true }), t: ground('♠', ['#e84a5a', '#d84052'], null, 'a toadstool', 'A red toadstool with its back to you.'),
      W: stand('▓', ['#a8a0b8', '#988fa8', '#b4acc4'], ['#4a465a'], 'the wall of the well', 'The wall of the well, rubbed smooth all the way round.', { onBump: run('climb') }), V: stand('≈', ['#6a86c0', '#5a76b0'], ['#141c34'], 'the well', 'The well has the sky in it.'),
      U: stand('▓', ['#8a6a48', '#7c5e40'], ['#3c2c1c'], 'a stump', 'A broad old stump, about knee-high.', { onBump: run3('offer') }), 0: stand('·', ['#a88a60'], ['#6a5236'], 'a stump', 'The stump has been sawn flat and polished.'), 9: stand('·', ['#a88a60'], ['#58432b'], 'a stump', 'The stump has been sawn flat and polished.'),
      v: { tile: '~', color: ['#4aa0b0', '#4494a4', '#54acba'], bg: ['#10303a'], name: 'the stream', desc: 'The stream keeps its distance from you.', solid: (z, x, y, ent) => SM.wet(z, x, y, ent), onBump: run3('bank') }, r: { tile: '"', glyph: '¦', color: ['#7aa04a', '#8ab054'], name: 'reeds', desc: 'The reeds go wherever the stream goes.' },
      S: { tile: ':', glyph: '·', color: ['#6a6a9a', '#62628e'], name: 'the way back', desc: 'The way back into the wood.', onStep: run('outOfWell') },
    },
  }, more));
  wellZone('tw_well', 'a clearing with a well in it', false, { ambient: 0.7, spawn: { x: WELL.in.x, y: WELL.in.y }, entries: { wood: { x: WELL.in.x, y: WELL.in.y } }, respawn: { zone: 'tw_well', x: WELL.in.x, y: WELL.in.y }, entities: [{ kind: 'smallwell', id: 'small_well', x: WELL.well.x, y: WELL.well.y }, { kind: 'thing', id: 'small_pebble', x: 49, y: 38, solid: true, glyph: '•', color: '#f0e8d8', name: 'a pebble', verb: 'look', desc: 'The pebble is sitting next to eleven scratches in the stone. The lord of the castle has been round this well eleven times, and has kept count.', onBump: (e) => SM.pebble(e) }], onEnter: run('enterWell'), onFrame: run('frameWell') });
  wellZone('tw_well1', 'the same clearing', true, { noVault: (z, p) => SM.pole(z, p), beetleOut: (b, z, dt) => SM.beetleBack(b, z, dt), ambient: 0.8, ambientColor: '#c8dc8a', spawn: { x: WELL.arrive.x, y: WELL.arrive.y }, respawn: { zone: 'tw_well', x: WELL.arrive.x, y: WELL.arrive.y },
    entities: [{ kind: 'smallwell', id: 'small_well', x: WELL.well.x, y: WELL.well.y, up: true }, { kind: 'smallstump', id: 'small_stump', x: WELL.stump.x, y: WELL.stump.y }].concat([[36, 22], [82, 38], [140, 29]].map(([x, y], k) => ({ kind: 'smallram', id: 'small_ram' + k, k, x, y }))).concat(WELL.chests.map((c, k) => ({ kind: 'smallchest', id: 'small_chest' + k, k, x: c.x, y: c.y }))), onEnter: run('enterUp'), onFrame: run('frameUp') });
  // the rope goes up from it and out at the top of the sky, on both sides
  const ROPE = 16, rope = Array.from({ length: ROPE }, (_, k) => (k % 2 ? '¦' : '|'));
  G.registerEntityKind('smallwell', { layer: 3, remember: true, verb: () => 'climb the rope', defaults: { solid: true, glyph: '|', color: '#e8d0a0', name: 'the rope' },
    init(e) { e.solid = false; e.hidden = false; e.nearBg = '#3a3428'; },
    descExtra: () => 'A wishing well with a rope that goes up instead of down.', onBump: (e, z) => run('climb')(z) });
  prop('smallstump', ['(###)'], 'the lime plate', 'A lime green plate, with a small bite out of it.', '#c8f04a', { '#': '#a8d838' }, { solid: false });
  SM.CHEST = [['.-----.', '|=[_]=|', '\'-----\''], ['\\_____/', '|* ° *|', '\'-----\''], ['\\_____/', '|     |', '\'-----\'']];
  G.registerEntityKind('smallchest', { layer: 2, remember: true, verb: () => null, defaults: { solid: true, glyph: '$', color: '#d8a050', name: 'a chest', desc: 'A chest that\'s wide open, until you look as if you want it.' }, onBump: (e, z) => SM.shut(e, z), init(e) { e.sprite = SM.CHEST[0]; e.spriteAnchor = { x: 3, y: 1 }; e.spriteBg = '#2a1c0c'; e.footprint = true; e.spriteColor = (c) => ('[]'.includes(c) ? '#f0e0a0' : null); } });

  // washing lines and carts aren't solid: you're told as you walk into one
  G.on('step', (z, x, y) => { if (z.id !== 'tw_hill' && z.id !== 'tw_hill1') return; for (const e of z.entities) if ((e.kind === 'smallline' || e.kind === 'smallcart') && Math.abs(e.x - x) < 24 && Math.abs(e.y - y) < 3 && W.spriteCells(e).some((c) => c.x === x && c.y === y)) seen(e.name, e.desc); });

  // ================================================================ how you get there: by getting lost
  const RL = G.realm, TWL = G.twilight;
  for (const p of [{ key: 'hill', name: 'the hollow hill', zone: 'tw_hill', arrive: HILL.in, inside: ['tw_hill1'] }, { key: 'well', name: 'a wishing well', zone: 'tw_well', arrive: WELL.in, inside: ['tw_well1'] }]) {
    RL.place(Object.assign({ lost: true }, p));
  }
})();
