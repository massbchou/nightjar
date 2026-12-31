// THE STRONGHOLD (62, parts 2 and 3): the place. Three zones: `tw_hold` (the ruin on top, inside a ring of grown-together
// trees), `tw_hold1` (the quarters: lamplit, goblins at home), `tw_hold2` (the deep: no lamps, older brick). Everything is laid
// by hand, each kind of room once. How it plugs into the realm: 71-realm-build.md. The watch that walks through all of it on a
// timetable is in hold-life.js, its drawing in hold-fx.js.
//
// The two floors lie exactly over each other (same size, same coordinates): the old armoury is under the gate hall, the tree's
// roots under the atrium, the fire pit under the foundry, the fallen gallery under the balcony hall.
(function () {
  const W = G.world, AS = W.CELL_ASPECT, HD = G.hold = {};
  const w = 260, h = 140;

  // ---------------------------------------------------------------- laying bricks
  // A plan is one block of brick with rooms cut out of it. finish() then gives the brick its looks: courses facing you above a
  // floor, a lighter edge along the other sides, and the dim courses you see from inside when you ride through.
  const CUT = '\u0001';   // solid brick not yet given a look
  // a drawing in several colours: `inks` gives characters their own base tile, '*' is everybody else's
  const draw = (K) => (x, y, lines, inks) => {
    for (const base of new Set(Object.values(inks))) K.art(x, y, lines.map((r) => Array.from(r).map((c) => (c !== ' ' && (inks[c] || inks['*']) === base ? c : ' ')).join('')), base, K.legend);
  };
  function plan(seed) {
    const K = G.mapkit.grid(w, h, CUT, seed); K.legend = {}; K.draw = draw(K); K.oval = K.disc;
    K.room = (x0, y0, x1, y1, ch, cut = 0) => K.rect(x0, y0, x1, y1, ch, (c, x, y) => !cut || Math.min(x - x0, x1 - x) / AS + Math.min(y - y0, y1 - y) >= cut);   // cut: slanting corners, in rows
    // iron round a doorway: posts either side of it, and a sill you walk over
    K.iron = (x, y, n, up) => {   // up: a passage running up and down, n columns wide; else running across, n rows high
      if (up) { for (const q of [x - 2, x - 1, x + n, x + n + 1]) for (const r of [y, y + 1]) K.set(q, r, 'I'); for (let i = 0; i < n; i++) K.set(x + i, y, 'i'); }
      else { for (const q of [x, x + 1]) for (const r of [y - 1, y + n]) K.set(q, r, 'I'); for (let i = 0; i < n; i++) { K.set(x, y + i, 'i'); K.set(x + 1, y + i, 'i'); } }
    };
    K.finish = () => {
      const open = (x, y) => K.in(x, y) && K.get(x, y) !== CUT && K.get(x, y) !== 'I', out = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (K.get(x, y) !== CUT) continue;
        const bar = (x + (y % 2 ? 0 : 3)) % 6 === 0, face = open(x, y + 1) || open(x, y + 2) || open(x, y + 3);
        const edge = !face && [[1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1], [1, 1], [-1, 1], [2, 0], [-2, 0]].some(([a, b]) => open(x + a, y + b));
        out.push([x, y, face ? (bar ? 'G' : 'F') : edge ? 'E' : bar ? 'N' : 'M']);
      }
      for (const [x, y, c] of out) K.set(x, y, c);
    };
    return K;
  }

  // ---------------------------------------------------------------- what things are made of
  const solid = (color, name, desc, o) => Object.assign({ tile: '^', color, name, desc }, o);
  const flat = (color, name, desc, o) => Object.assign({ tile: '.', color, name, desc }, o);
  const INK = HD.INK = {
    wood: solid('#a37a4c', 'a table', 'A long goblin table, scrubbed white in the middle but still black round the edges.', { low: true }),
    bed: solid('#8d7d6a', 'a bunk', 'A bunk with a straw mattress, made up very neatly for the inspection.', { low: true }),
    sheet: solid('#b9b2a2', 'a bunk', 'A bunk with a straw mattress, made up very neatly for the inspection.', { low: true }),
    chest: solid('#b98a48', 'a foot chest', 'A soldier\'s chest with a name burnt into the lid. It\'s been crossed out, and another name burnt in underneath.', { low: true }),
    stone: solid('#8f98a0', 'a statue', 'A stone statue of a knight, as tall as two goblins.'),
    shield: solid('#e8b850', 'a statue\'s shield', 'A bronze shield on the statue\'s arm. It\'s been hit so often that the middle is bright.'),
    lost: solid('#6d7a74', 'a broken statue', 'This statue of a knight has lost both its arms at the shoulder.'),
    plinth: solid('#94897c', 'an empty plinth', 'An empty plinth, with two footprints worn into the top.'),
    iron: solid('#8a98a6', 'iron', 'Cold iron.'),
    spear: solid('#c0a878', 'a rack of spears', 'Goblin spears, twice as long as a goblin.', { low: true }),
    trunk: solid('#a07850', 'the tree', 'A live tree, growing under a crack in the roof.', { opaque: true, bg: ['#2a1c10'] }),
    fire: solid('#ff9a40', 'a hearth', 'This fire has been kept going ever since the evening stopped.', { light: { radius: 1.6, color: '#ff9a4a', intensity: 0.25, flicker: 0.16 } }),
    pumpkin: solid('#e88a30', 'a dummy', 'A pumpkin on a pole, with a helmet on. The goblins have taken a lot of trouble over its face.'),
    pole: solid('#9a8a68', 'a dummy', 'A pumpkin on a pole, with a helmet on.'),
    helm: solid('#93a0ac', 'a shelf of helmets', 'Helmets of all sizes, on shelves up to the ceiling.'),
    shelf: solid('#7d6b52', 'a shelf', 'A shelf, bent in the middle from holding heavy things.'),
    bench: solid('#7d6b52', 'a bench', 'A bench, polished by a lot of goblins sitting on it.', { low: true }), mug: solid('#cfc4a8', 'a row of mugs', 'A row of mugs, all with the same name on.', { low: true }),
    bricks: solid('#a08a5a', 'a length of old wall', 'A piece of brick wall, lying on its side with straw swept up against it. There\'s a band of shields along the brick.', { low: true }),
    bracket: solid('#c0ccd6', 'a bracket', 'This bracket is as big as a cart, and the chain through it goes over your head to the lump. Its bolts have worked loose, and they jump when the lump swings.'),
    tub: solid('#a8b0b0', 'a washtub', 'A tub of warm grey water, with one sock going slowly round in it.', { low: true }), linen: solid('#e4dccb', 'an ironing table', 'An ironing table covered in folded shirts. They\'ve put a helmet on top of each pile to keep it flat.', { low: true }), basket: solid('#b08a50', 'a basket', 'A basket of odd socks.', { low: true }),
    tomb: solid('#8f9a9e', 'a tomb', 'A low tomb with a stone knight lying on it.', { low: true, bg: ['#1c2224'], onBump: (z) => HD.bumpTomb(z) }),
    tombman: solid('#d4dcdf', 'a tomb', 'A low tomb with a stone knight lying on it.', { low: true, bg: ['#1c2224'], onBump: (z) => HD.bumpTomb(z) }),
    rock: solid('#7a746a', 'fallen brick', 'Fallen brick, and most of a gallery.', { low: true }),
    altar: solid('#b8ac9c', 'an altar', 'A plain stone altar.', { low: true }),
    plate: solid('#e0dccf', 'a table', 'A table laid with tin plates, all perfectly straight.', { low: true }),
    pot: solid('#a8b0b0', 'the pot', 'A big pot of porridge, so thick that the spoon stands up in it by itself.'),
    trough: solid('#9a8260', 'a trough', 'A trough of kitchen scraps, licked clean in the middle.', { low: true }),
    root: solid('#a8895c', 'roots', 'The roots of the tree upstairs, hanging down like a curtain.'),
    chalk: flat('#f0e8d0', 'chalk marks', 'The outline of a shield, chalked on the ground.'),
    carve: flat('#ffa890', 'a carved knight', 'A knight cut into the red stone, with his helmet turned away from the middle.', { bg: ['#4a1614'] }),
    rail: flat('#a8b4c0', 'a rail', 'An iron rail let into the ground.'),
    crack: flat('#4a4036', 'cracked earth', 'Something heavy keeps landing here, and the earth has cracked.'),
    leaf: flat(['#6fa658', '#5f964a', '#80b466'], 'leaves', 'Green leaves, with a few just starting to turn yellow.', { bg: ['#14270f', '#172c12'] }),
    cloth: flat('#c8c0b4', 'washing', 'Goblin shirts and one very large vest, pegged on a line.'),
  };
  // the quarters' brick is warm and looked after; the deep's is older, green and wet
  const bricks = (face, edge, mass, dark, desc) => {
    const wall = (color, glyph, bg, name = 'a brick wall') => ({ tile: '#', color, bg, glyph, name, desc });
    return { F: wall(face, '_', [dark[0]]), G: wall(face, '|', [dark[0]]), E: wall(edge, '▒', [dark[1]]), M: wall(mass, '_', null, 'solid brick'), N: wall(mass, '|', null, 'solid brick'),
      I: { tile: '#', color: ['#8494a2', '#7a8a98'], bg: ['#222a30'], glyph: 'H', name: 'an iron doorway', desc: 'An iron frame, bolted round the doorway.' }, i: flat(['#6c767e', '#646e76'], 'an iron sill', 'A low iron sill.', { glyph: '=' }) };
  };
  const FLOORS = {
    f: flat(['#7d6a56', '#756350', '#84705a'], 'flags', 'Stone flags.', { glyph: '.' }), h: flat(['#a8927a', '#9e8870'], 'pale flags', 'Pale flags, laid to show the way across.', { glyph: 'o' }), c: flat(['#6a5b4c', '#716252'], 'flags', 'Stone flags.', { glyph: '+' }),
    p: flat(['#6b5a4a', '#635344'], 'a passage', 'A brick floor.', { glyph: '·' }),
    b: flat(['#7a5c3c', '#715536', '#83643f'], 'floorboards', 'Floorboards with straw in the cracks.', { glyphs: '---=' }),
    s: flat(['#c4a870', '#bca06a'], 'raked sand', 'Sand, raked in rings.', { glyph: '~' }), 7: flat(['#c4a870', '#bca06a'], 'raked sand', 'Sand, raked in rings.', { glyph: '(' }), 8: flat(['#c4a870', '#bca06a'], 'raked sand', 'Sand, raked in rings.', { glyph: ')' }), t: flat(['#7a6844', '#82704a'], 'raked sand', 'Sand, raked in rings.', { glyph: '.' }),
    e: flat(['#77644c', '#6d5b45', '#816c50'], 'beaten earth', 'Earth, beaten as hard as brick.', { glyphs: '.,.:' }), z: flat(['#f0e2b8', '#e4d6ac'], 'a chalk ring', 'A chalk ring to stand inside. There are dents in the ground all along the line.', { glyph: '°' }),
    u: flat(['#6c6034', '#62572f', '#766a3a'], 'straw', 'Clean straw, with a shiny trail through it.', { glyphs: '\\/|-' }),
    k: flat(['#75594e', '#6a5046'], 'a ledge', 'Sooty brick, warm through your boots.', { glyphs: '.:.' }), j: flat(['#a05838', '#924e32'], 'the lowest ledge', 'The brick on this ledge is hot enough to set fire to your socks.', { glyphs: '.:.' }),
    l: solid(['#b89c80', '#a88e74'], 'the edge of a ledge', 'The edge of a ledge. The step to the next one is taller than you are.', { low: true, glyph: '=' }), n: flat(['#d0b490'], 'steps', 'Steps cut from one ledge to the next.', { slope: true, glyph: '/' }),
    q: solid(['#ff9a3c', '#f07a28', '#ffc04e', '#d85a1e'], 'the fire', 'A pit of fire as wide as a house.', { frames: '~^~*^~', glyph: '~', fps: 3, bg: ['#5a1c0a', '#6a220c', '#4a1608'] }),
    Z: solid(['#ffc04e'], 'the fire', 'A pit of fire as wide as a house.', { frames: '~^~*^~', glyph: '~', fps: 3, bg: ['#6a220c'], light: { radius: 7, color: '#ff8a3a', intensity: 0.5, flicker: 0.1 } }),
    g: { tile: ',', color: ['#5f8f4a', '#6b9c50', '#548242'] }, d: flat(['#6a5638', '#746040'], 'earth', 'Real earth, with worms in it.', { glyphs: '.,' }),
    y: flat(['#a07c50', '#967248'], 'a gallery', 'A wooden gallery, a goblin and a half above the floor.', { up: 1, glyph: '-' }), Y: flat(['#d0b490'], 'steps', 'Steps up to the gallery.', { slope: true, glyph: '/' }), x: solid(['#c89c64'], 'a balustrade', 'This balustrade has slots in it, the right size for a spear.', { low: true, glyph: '#' }),
    o: flat(['#b8645a', '#ac5c52', '#c06c60'], 'flags', 'Stone flags, lit red by the shield overhead, which is as big as a barn door.', { glyph: '.', bg: ['#220d0b'] }),
    v: flat(['#8e8070', '#7c7062'], 'stairs', 'Wide stairs going down.', { glyph: '=' }), O: flat(['#5a5048', '#4e453e'], 'stairs', 'Wide stairs going down.', { glyph: '_' }),
    V: solid(['#e04a40', '#c83e34'], 'a red seal', 'A round door of red stone, with no handle on this side.', { bg: ['#3a100e'], glyph: '#', opaque: true, onBump: (z, x, y) => HD.seal(z, x, y) }), U: solid(['#58b070', '#4c9c62'], 'a green seal', 'The back of a red seal. It\'s green on this side, and it has a handle.', { bg: ['#0f2a18'], glyph: '#', opaque: true, onBump: (z, x, y) => HD.seal(z, x, y) }),
    B: solid(['#a8b6c2', '#9aa8b4'], 'iron bars', 'Iron bars as thick as your wrist. You can see through them, but you can\'t get through.', { glyph: '║' }), D: solid(['#7a8894'], 'a drain', 'A drain that smells of soap and of the wood outside. The grating has been pushed out from inside.', { glyph: '#' }),
    a: flat(['#55635c', '#4d5a54', '#5d6b62'], 'old flags', 'Old flags, wet and uneven.', { glyphs: '..·' }), A: flat(['#48564f', '#414e48'], 'an old passage', 'An old brick floor with water standing in it.', { glyphs: '·.' }),
    m: flat(['#5c7a4e', '#527045'], 'moss', 'Moss, growing where the light gets in.', { glyphs: ',.\'' }), S: flat(['#7ad868', '#68c458'], 'slime', 'Slime that sticks to your boots.', { glyphs: '~oo~', bg: ['#16300f'] }),
    H: flat(['#7e8c92', '#76848a', '#87959b'], 'pale flags', 'Pale stone, cut to fit.', { glyph: '.' }), J: flat(['#66747a', '#6e7c82'], 'pale flags', 'Pale stone, cut to fit.', { glyph: '+' }), Q: flat(['#9cc884', '#90bc78'], 'a worn path', 'A groove worn in the stone by feet going round and round.', { glyph: '·' }),
    P: flat(['#d6b04a', '#c89c3c', '#e6c868'], 'coins', 'Old coins with a knight\'s head on them, which the shops won\'t take.', { glyphs: '.,:°' }), w: flat(['#2f2a28', '#3a3430'], 'black grains', 'A spilt line of black grains that smell of fireworks.', { glyphs: '.:;', bg: ['#6a6a60'] }),
  };
  const LAMP = '\u0002', PALE = '\u0003';
  const lampTile = (color, bg, name, desc, light) => ({ tile: '#', color, bg: [bg], glyph: 'ô', name, desc, light });
  FLOORS[LAMP] = lampTile('#ffe0a0', '#6a4a20', 'a lamp', 'An oil lamp in a bracket.', { radius: 4.6, color: '#ffbe72', intensity: 0.75, flicker: 0.07 });
  FLOORS[PALE] = lampTile('#e0f8d8', '#2c4434', 'a corpse light', 'A pale flame that gives no heat.', { radius: 15, color: '#b8d8b0', intensity: 0.62, flicker: 0.05 });
  for (const [c, bg] of [['x', '#6a4622'], ['l', '#6a4a36'], ['B', '#20282e'], ['D', '#2a3238']]) FLOORS[c].bg = [bg];
  const TOP = Object.assign({}, FLOORS, bricks(['#b0805c', '#a67856', '#ba8862'], ['#86644c', '#7c5c46'], ['#4a3a30', '#443529'], ['#2c1f18', '#241a15'], 'Brick wall, whitewashed as far up as a goblin can reach.'));
  const LOW = Object.assign({}, FLOORS, bricks(['#75877a', '#6c7e72', '#7e8f80'], ['#56675c', '#4e5f55'], ['#34403a', '#2f3a35'], ['#18211c', '#131a17'], 'Old brick, wet and green.'));

  // ---------------------------------------------------------------- pieces used more than once
  const STATUE = { up: [' .A. ', '-|#|0', ' /_\\ '], lost: [' .A. ', ' |#| ', ' /_\\ '], lostR: [' .A> ', ' |#| ', ' /_\\ '], lostL: [' <A. ', ' |#| ', ' /_\\ '], none: ['  .  ', ' |#| ', ' /_\\ '] };
  const statue = (K, x, y, kind = 'up') => { const arms = kind === 'up'; K.draw(x - 2, y - 1, STATUE[kind], arms ? { '*': INK.stone, 0: INK.shield } : { '*': INK.lost }); K.statues.push({ x, y, arms }); };
  // a niche in the wall of a passage with a statue in it, and room beside him for one. side: the wall it is in; (x, y): the wall
  // cell nearest the passage in the middle of the niche. The watch goes round its own dead, so these are safe from it.
  const niche = (K, x, y, side, kind, ch) => {
    const r = side === 'n' ? [x - 5, y - 3, x + 5, y] : side === 's' ? [x - 5, y, x + 5, y + 3] : side === 'e' ? [x, y - 2, x + 9, y + 2] : [x - 9, y - 2, x, y + 2];
    K.rect(...r, ch); K.niches.push({ x0: r[0], y0: r[1], x1: r[2], y1: r[3], x, y, side });
    K.later.push(() => statue(K, side === 'n' || side === 's' ? x - 2 : side === 'e' ? x + 6 : x - 6, side === 'n' ? y - 2 : side === 's' ? y + 2 : y, kind));
  };
  const start = (seed) => Object.assign(plan(seed), { statues: [], niches: [], later: [], lamps: [] });
  const end = (K) => { K.finish(); for (const f of K.later) f(); for (const [x, y, k] of K.lamps) K.set(x, y, k); return K; };
  const ell = (c) => (x, y, rx, ry) => ((x - c.x) / rx) ** 2 + ((y - c.y) / ry) ** 2;

  // ---------------------------------------------------------------- PAINT
  // One pass over a finished plan gives everything a body: each room its own colour of floor (you know a room by it before you
  // see what's in it), furniture a lit top, a dark front and a shadow, walls a thickness. ROOMS: first match wins.
  //   { in: (x, y) -> bool, bg, pat }   pat(x, y) -> { m: brightness, g: glyph or null for none, keep: the tile's own glyph }
  const F = W.fx, hash = F.hash, soft = (x, y) => F.soft(x, y), rgb = (c) => W.rgb(c), hex = (c) => W.hex(...c.map((v) => Math.max(0, Math.min(255, Math.round(v))))), mul = (c, k) => hex(rgb(c).map((v) => v * k)), mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * k)); };
  Object.assign(HD, { mul, mix });
  const PAT = {
    flags: (fw = 10, fh = 3) => (x, y) => { const row = Math.floor(y / fh), X = x + (row & 1 ? fw >> 1 : 0), u = ((X % fw) + fw) % fw; return { m: 0.86 + 0.26 * hash(Math.floor(X / fw), row, 3), g: u === 0 ? '▏' : y % fh === fh - 1 ? '▁' : ' ' }; },
    boards: (len = 22) => (x, y) => { const row = y >> 1, X = x + Math.floor(hash(row, 1, 4) * len), u = X % len; return { m: 0.84 + 0.3 * hash(Math.floor(X / len), row, 5), g: u === 0 ? '▏' : y & 1 ? '▁' : ' ' }; },
    checks: (a = 6, b = 3) => (x, y) => { const on = (Math.floor(x / a) + Math.floor(y / b)) & 1; return { m: (on ? 1.16 : 0.78) + 0.08 * hash(Math.floor(x / a), Math.floor(y / b), 6), g: ' ' }; },
    earth: (k = 0.12) => (x, y) => ({ m: 0.8 + 0.42 * soft(x * 0.16, y * 0.34), g: hash(x, y, 8) < k ? null : ' ' }),
    straw: () => (x, y) => ({ m: 0.72 + 0.56 * soft(x * 0.3, y * 0.6), g: hash(x, y, 8) < 0.42 ? null : ' ' }),
    herring: () => (x, y) => { const d = (Math.floor(x / 2) + y * ((Math.floor(x / 8) & 1) ? 1 : -1)) & 3; return { m: 0.84 + 0.1 * d, g: ' ' }; },
  };
  const box = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  HD.RUBBLE = '\uF8F0'; HD.BREACH = '\uF8F1'; HD.TIPPED = ['\uF8F2', '\uF8F3']; HD.BARE = '\uF8F4';   // floors for what's broken during play: every dressed plan has them
  let made = 0;
  function dress(K, floors, rooms, wall) {
    const out = {}, keys = new Map(), was = K.c.map((row) => row.slice()), L = (x, y) => { const c = K.in(x, y) ? was[y][x] : null; return c == null ? null : K.legend[c] || floors[c]; }; let n = 0xE000;
    const cell = (x, y, e, glyph, color, bg) => { if (glyph === ' ') glyph = '\u00a0';   // the engine draws nothing at all, not even the ground's colour, for a plain space
      if (glyph != null && !color) color = bg; const id = [e === floors[was[y][x]] ? was[y][x] : e._id || (e._id = 'q' + (++made)), glyph, color, bg].join('|'); let k = keys.get(id); if (!k) { if (n > 0xF8EF) throw new Error('[hold] too many different cells'); k = String.fromCharCode(n++); keys.set(id, k); const o = Object.assign({}, e); if (glyph != null) { delete o.glyphs; o.glyph = glyph; } if (color) o.color = color; if (bg) o.bg = [bg]; delete o._id; out[k] = o; } K.set(x, y, k); };
    const thing = (x, y) => { const e = L(x, y); return !!e && e.tile === '^' && !e.frames; }, walls = (x, y) => { const c = K.in(x, y) ? was[y][x] : 'M'; return 'FGEMNI'.includes(c) || c === LAMP || c === PALE; }, face = (x, y) => K.in(x, y) && ('FGI'.includes(was[y][x]) || was[y][x] === LAMP || was[y][x] === PALE), step = (v) => Math.round(v * 14) / 14;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = was[y][x], e = L(x, y); if (!e || c === CUT) continue; const col = Array.isArray(e.color) ? e.color[(x * 7 + y * 3) % e.color.length] : e.color;
      if ('FG'.includes(c)) { const top = !face(x, y - 1), low = !face(x, y + 1), b = Math.floor((x + (y & 1 ? 0 : 3)) / 6), m = step((top ? 1.25 : low ? 0.62 : 0.86) + 0.18 * hash(b, y, 2)); cell(x, y, e, top ? '▔' : c === 'G' ? '▏' : '▁', mul(wall.face, m * (top ? 1.7 : 0.62)), mul(wall.face, m)); continue; }
      if (c === 'E') { cell(x, y, e, ' ', null, mul(wall.edge, step(0.8 + 0.4 * hash(x >> 1, y, 2)))); continue; }
      if (c === LAMP || c === PALE || 'MNI'.includes(c)) { if (c === 'I') cell(x, y, e, x & 1 ? '▕' : '▏', '#9aaab8', '#3a4650'); continue; }
      if (thing(x, y) && !e._base) { const m = step(0.85 + 0.3 * hash(x >> 1, y, 2)); cell(x, y, e, e.glyph, mul(col, 1.05), mul(col, (thing(x, y + 1) || c === 'B' ? 0.5 : 0.3) * m)); continue; }
      if (thing(x, y)) {
        const front = !thing(x, y + 1), top = !thing(x, y - 1), B = e._base, solidity = B.body == null ? 0.5 : B.body, m = front && !top ? solidity * 0.55 : top ? solidity * 1.25 : solidity; const g = e.glyph === '·' ? ' ' : e.glyph; if (B.frames || B.light) { cell(x, y, e, null, null, mul(col, 0.45)); continue; }
        cell(x, y, e, g, mul(col, front && !top ? 0.95 : 1.2), mul(col, m)); continue;
      }
      // a floor of some kind
      const own = PAINT[c], R = own && own.bg && !own.under ? own : rooms.find((q) => q.in(x, y)) || rooms[rooms.length - 1], pt = (own && own.pat) || (R.pat), q = pt ? pt(x, y) : { m: 1, g: ' ' };
      let m = q.m * (own && own.m ? own.m : 1); if (thing(x, y - 1) || face(x, y - 1)) m *= 0.55; else if (thing(x - 1, y)) m *= 0.78; else if (walls(x - 1, y)) m *= 0.8;
      let bg = R.bg; if (typeof bg === 'function') bg = bg(x, y); if (own && own.under) bg = mix(bg, own.under, 0.5); bg = mul(bg, step(m)); const keep = e._base || (own && own.keep) || q.g === null;
      if (e.frames) { cell(x, y, e, null, null, null); continue; }
      if (e._base === INK.leaf) { const k = 0.65 + 0.7 * soft(x * 0.35, y * 0.7) + (was[y + 1] && L(x, y + 1)._base !== INK.leaf ? -0.25 : 0); cell(x, y, e, e.glyph, mul('#86bc64', step(k)), mul('#3f7034', step(k))); continue; }
      cell(x, y, e, keep ? e.glyph || Array.from(e.glyphs || '.')[(x * 5 + y * 11 + ((x * y) % 7)) % Array.from(e.glyphs || '.').length] : q.g, keep ? col : mul(bg, q.g === ' ' ? 1 : 0.55), bg);
    }
    // two more kinds of floor, for what is broken during play (Zone.setTile)
    out[HD.RUBBLE] = { tile: '.', glyphs: '%.:,\'', color: ['#8a948e', '#6e7874'], bg: ['#3a4448', '#343e42', '#404a4e'], name: 'rubble', desc: 'Rubble from a broken tomb.' };
    out[HD.BREACH] = { tile: '.', glyphs: '\u00a0.\u00a0\u00a0\'\u00a0,', color: ['#7a6a58'], bg: ['#2c241e', '#30281f', '#28211b'], name: 'a breach', desc: 'A hole in the wall where the six used to walk through.' };
    // a table on its edge, and the floor it stood on (hold-life.js, lean)
    const over = { tile: '^', color: '#e0b880', bg: ['#6e4a28', '#7a5430', '#644224'], low: true, name: 'a table on its edge', desc: 'A table tipped up on its edge, thick enough to stop an axe.' };
    out[HD.TIPPED[0]] = Object.assign({ glyphs: '=\u00a0=-' }, over); out[HD.TIPPED[1]] = Object.assign({ glyph: '|' }, over); out[HD.BARE] = { tile: '.', glyphs: '\u00a0\u00a0u\u00a0.\u00a0\u00a0,\u00a0', color: ['#b8ac98'], bg: ['#4a372a', '#46342a', '#4e3b2d'], name: 'the floor', desc: 'The floor where the table was, with one plate left on it.' };
    K.legend = out;
  }
  // floors that are the same thing wherever they lie. under: laid over the room's own colour. keep: their own characters show
  const PAINT = {
    o: { bg: '#6a2420', pat: PAT.flags(10, 3) }, h: { bg: '#8a7a62', pat: PAT.flags(6, 2) }, P: { under: '#8a6a20', keep: true }, z: { under: '#c8b888', m: 1.25 }, s: { m: 1.3 }, 7: { m: 1.3 }, 8: { m: 1.3 },
    y: { bg: '#6e4a28', pat: PAT.boards(16) }, Y: { bg: '#9a7444', pat: (x) => ({ m: 0.7 + 0.14 * (x % 4), g: ' ' }) }, v: { bg: '#8a7a68', pat: () => ({ m: 1.1, g: '▔' }) }, O: { bg: '#5a4e44', pat: () => ({ m: 0.8, g: ' ' }) }, i: { bg: '#4a545c', pat: () => ({ m: 1, g: ' ' }) },
    g: { bg: '#33552a', pat: PAT.earth(0.3) }, d: { bg: '#4e3c26', pat: PAT.earth(0.15) }, m: { under: '#2e5226', pat: PAT.earth(0.3) }, S: { bg: '#2f7a2a', pat: PAT.earth(0.6), keep: true }, n: { bg: '#a07850', pat: (x, y) => ({ m: 0.8 + 0.15 * ((x + y) % 3), g: ' ' }) },
    Q: { m: 1.5, under: '#9ab48a' }, w: { under: '#16120e', keep: true },
  };

  // ---------------------------------------------------------------- the quarters
  const C = HD.C = {   // middles, shared by both floors, the timetable and the creatures
    gate: { x: 32, y: 20 }, cross: { x: 118, y: 20 }, mess: { x: 191, y: 20 }, stalls: { x: 242, y: 20 }, bunks: { x: 31, y: 62 }, treasure: { x: 95, y: 60 }, foundry: { x: 206, y: 62 },
    atrium: { x: 30, y: 110 }, raked: { x: 95, y: 110 }, chain: { x: 167, y: 110 }, balcony: { x: 229, y: 111 },
    armoury: { x: 32, y: 20 }, passage: { x: 77, y: 56 }, cells: { x: 131, y: 56 }, tombs: { x: 131, y: 108 }, roots: { x: 30, y: 110 }, pit: { x: 206, y: 62 }, heap: { x: 229, y: 111 },
  };
  function quarters() {
    const K = start(62011);
    // passages first, rooms over them
    const across = (x0, x1, y) => K.rect(x0, y - 3, x1, y + 3, 'p'), down = (x, y0, y1) => K.rect(x - 5, y0, x + 5, y1, 'p');
    across(58, 84, 20); across(150, 170, 20); across(214, 230, 20); across(120, 164, 60); across(52, 62, 110); across(130, 148, 110); across(186, 206, 110);
    down(118, 34, 90); down(242, 34, 52); down(229, 76, 92); down(31, 36, 50); down(31, 74, 92);
    across(50, 72, 66); down(67, 63, 88);   // the one that turns back on itself
    for (const [x, s] of [[70, 'n'], [70, 's'], [161, 'n'], [222, 's']]) niche(K, x, s === 'n' ? 16 : 24, s, 'up', 'p');
    for (const y of [44, 72, 80]) niche(K, 124, y, 'e', 'up', 'p');
    for (const x of [134, 152]) niche(K, x, 56, 'n', 'up', 'p');
    niche(K, 143, 64, 's', 'up', 'p'); niche(K, 73, 76, 'e', 'up', 'p');

    // gate hall: six plinths with nobody on them either side of an aisle, in the red light of the shield
    K.room(4, 2, 60, 38, 'f', 5); K.rect(4, 2, 60, 38, 'c', (c, x, y) => c === 'f' && (x - 32) % 8 === 0 && (y - 20) % 4 === 0); K.oval(32, 20, 17, 7, 'o');
    // crossing: eight-sided, one pillar in the middle with a knight looking each way, four tables
    K.room(80, 3, 156, 37, 'f', 11); // the ways across it are laid in lighter stone, and meet in a ring round the pillar
    K.rect(80, 3, 156, 37, 'h', (c, x, y) => { const d = Math.hypot((x - 118) / AS, y - 20); return c === 'f' && (Math.abs(d - 9.4) < 0.75 || (d > 9.4 && (Math.abs(y - 20) === 3 || (Math.abs(x - 118) === 5 && y > 20)))); });
    K.room(168, 4, 216, 36, 'b'); K.room(228, 4, 256, 36, 'u'); K.room(10, 48, 52, 76, 'b');   // mess, stalls, bunks
    // treasure: bars down the passage's side, no door
    K.room(82, 48, 107, 72, 'f'); K.oval(95, 63, 9, 5, 'P'); K.rect(108, 53, 112, 67, 'f'); K.later.push(() => K.rect(110, 53, 110, 67, 'B'));
    // foundry: three ledges going down in rings, and the fire
    const F = C.foundry, ov = ell(F); K.rect(156, 42, 256, 82, 'k', (c, x, y) => ov(x, y, 48.5, 18.5) <= 1);
    // raked yard: rings of sand round the middle place
    K.room(60, 86, 132, 134, 's', 3); K.rect(60, 86, 132, 134, 't', (c) => c === 's'); K.rect(60, 86, 132, 134, 's', (c, x, y) => c === 't' && Math.hypot((x - 95) / AS, y - 110) % 4 < 1); K.rect(60, 86, 132, 134, '7', (c, x, y) => c === 's' && Math.abs(x - 95) / AS > Math.abs(y - 110) * 1.2 && x < 95); K.rect(60, 86, 132, 134, '8', (c, x, y) => c === 's' && Math.abs(x - 95) / AS > Math.abs(y - 110) * 1.2 && x > 95);
    // atrium: a round of grass under a crack in the roof, with a gallery round it
    const A = C.atrium, oa = ell(A); K.rect(3, 86, 57, 135, 'f', (c, x, y) => oa(x, y, 26, 23.5) <= 1);
    K.room(146, 88, 188, 134, 'e'); K.room(204, 88, 254, 136, 'f');   // chain yard, balcony hall
    for (const [x, y] of [[59, 17], [81, 17], [155, 17], [167, 17], [215, 17], [227, 17], [124, 57], [158, 57], [57, 107], [132, 107], [145, 107], [188, 107], [203, 107], [52, 63]]) K.iron(x, y, 7, false);
    for (const [x, y] of [[113, 38], [113, 84], [237, 37], [224, 80], [224, 86], [26, 39], [26, 46], [26, 77], [26, 86], [62, 84]]) K.iron(x, y, 11, true);

    K.later.push(() => {
      // gate hall
      for (const x of [9, 47]) for (const y of [9, 19, 29]) K.draw(x, y - 1, ['.-------.', '|  u u  |', '|_______|'].map((q) => q.replace(/ /g, '·')), { '*': INK.plinth });
      K.rect(27, 2, 37, 2, 'O'); K.rect(28, 3, 36, 3, 'v'); K.rect(29, 4, 35, 4, 'O');
      for (const x of [15, 40]) K.draw(x, 36, ['/|/|/|/|/', '========='], { '*': INK.spear, '=': INK.iron });
      // crossing: the pillar and its four, the tables between
      K.draw(114, 18, ['.-------.', '|#######|', '|#######|', '|#######|', '\'-------\''], { '*': INK.stone }); statue(K, 118, 15); statue(K, 118, 25); statue(K, 109, 20); statue(K, 127, 20);
      for (const x of [94, 126]) for (const y of [8, 29]) K.draw(x, y, ['.---------------.', '[=(~~)=(~~)=(~~)]', '[=[##]=[##]=[##]]', '\'---------------\''], { '*': INK.wood, '~': INK.linen, '(': INK.linen, ')': INK.linen, '#': INK.linen });
      // it's the laundry: washing on lines right across it, tubs either side of the drain, baskets
      for (const [x, y, s] of [[86, 14, '--W---v--U---v---W-'], [131, 14, '-v---U--v---W--v---'], [86, 26, '---U--v---W---v--U-'], [131, 26, '-W---v---v--U---W--']]) K.draw(x, y, [s], { '*': INK.cloth });
      for (const x of [110, 122]) K.draw(x, 4, ['.---.', '(~o~)', '\'---\''], { '*': INK.tub }); for (const [x, y] of [[113, 34], [121, 34], [144, 20]]) K.draw(x, y, ['\\%%/'], { '*': INK.basket });
      K.rect(116, 2, 120, 2, 'D');
      // mess: three long tables across, laid; the hearth and the pot at the far end; and by itself the table for six and one
      for (const y of [12, 20, 28]) K.draw(184, y - 2, ['---------------------', '[u==o==u==o==u==o==u]', '[o==u==o==u==o==u==o]', '---------------------'].map((q) => q.slice(0, 21)), { '*': INK.wood, u: INK.plate, o: INK.plate, '-': INK.bench });
      K.draw(172, 17, ['.-----.', '|u   u|', '|     |', '|u   u|', '|  _  |', '|u   u|', '\'-----\''].map((r) => r.replace(/ /g, '·')), { '*': INK.wood, u: INK.plate, _: INK.plate });
      K.draw(208, 5, ['/^^^^^^\\', '|(####)|', '|^^^^^^|'], { '*': INK.iron, '^': INK.fire, '(': INK.pot, '#': INK.pot, ')': INK.pot }); K.draw(208, 32, ['[=====]', '|o()oo|', '[=====]'], { '*': INK.wood, o: INK.plate, '(': INK.pot, ')': INK.pot });
      // stalls: five with a partition between and a trough at the head of each, shelves along the other wall
      for (let i = 0; i < 6; i++) K.draw(241, 5 + i * 6, ['[###############'], { '*': INK.wood }); for (let i = 0; i < 5; i++) K.draw(253, 7 + i * 6, ['[=]', '[=]', '[=]'], { '*': INK.trough });
      K.draw(229, 6, ['[ooo]', '[___]', '[o o]', '[___]'], { '*': INK.shelf, o: INK.mug }); K.draw(229, 27, ['[#+#]', '[+##]', '[#+#]', '[##+]'], { '*': INK.bricks, '#': INK.bricks, '+': INK.shield });
      // bunks: a dozen, heads to the wall, a chest at each foot, and the washing across the middle
      for (let i = 0; i < 6; i++) {
        const y = 49 + i * 4 + (i > 2 ? 2 : 0), lump = i % 2 ? '~~^~~' : '~~~~~', ink = { '*': INK.bed, '(': INK.sheet, ')': INK.sheet, '~': INK.sheet, '^': INK.sheet };
        K.draw(11, y, ['.-------.', '|()' + lump + '|', '\'-------\''], ink); K.draw(21, y, ['.-.', '|=|', '\'-\''], { '*': INK.chest }); K.draw(43, y, ['.-------.', '|' + lump + '()|', '\'-------\''], ink); K.draw(39, y, ['.-.', '|=|', '\'-\''], { '*': INK.chest });
      }
      K.draw(11, 61, ['-----v---U--v----W----v---U---v---W--v---'], { '*': INK.cloth });
      statue(K, 102, 50); K.draw(83, 68, [' .nn. ', '.nnnn.', '(nnnn)'], { '*': INK.helm });   // treasure
      // foundry
      for (let y = 42; y <= 82; y++) for (let x = 156; x <= 256; x++) {
        const RINGS = [[37.5, 13.6], [27.5, 9.6], [18.3, 6.2]], q = RINGS.map(([a, b]) => ov(x, y, a, b)), rim = RINGS.map(([a, b]) => ov(x, y, a + 1.7, b + 0.8)); if (rim[0] > 1) continue;
        K.set(x, y, q[2] <= 1 ? ((x - F.x) % 12 === 0 && (y - F.y) % 4 === 0 ? 'Z' : 'q') : q[1] <= 1 ? 'j' : 'k');
        for (let i = 0; i < 3; i++) if (rim[i] <= 1 && q[i] > 1) K.set(x, y, (i === 0 && Math.abs(y - F.y) <= 2) || (i === 1 && Math.abs(x - F.x) <= 5) ? 'n' : 'l');
      }
      for (const [x, y] of [[172, 51], [238, 51], [205, 78]]) K.draw(x, y, ['[#]'], { '*': INK.bracket });   // brackets, for the lump's three chains
      // raked yard: a rail above and a rail below with dummies on them, and the seven places marked between
      K.draw(66, 97, ['='.repeat(59)], { '*': INK.rail }); K.draw(66, 124, ['='.repeat(59)], { '*': INK.rail });
      for (let i = 0; i < 7; i++) K.draw(95 + (i - 3) * 9 - 3, 109, ['.----.', '|    |', '\'-\\/-\''], { '*': INK.chalk });
      for (const [x, y] of [[74, 97], [95, 97], [116, 97], [81, 124], [95, 124], [109, 124]]) K.draw(x - 2, y - 3, [' .^. ', '("")'.padStart(5), '--|--', '  |  '], { '^': INK.helm, '.': INK.helm, '*': INK.pole, '(': INK.pumpkin, ')': INK.pumpkin, '"': INK.pumpkin });
      K.draw(89, 131, ['.=========.', '\'=========\''], { '*': INK.altar });
      // atrium: gallery, grass, tree
      for (let y = 86; y <= 135; y++) for (let x = 3; x <= 57; x++) { const o = oa(x, y, 26, 23.5), i = oa(x, y, 20.5, 19.5), r = oa(x, y, 19.3, 18.7); if (o > 1 || K.get(x, y) === 'i') continue; const gap = (Math.abs(y - A.y) <= 3 && x > A.x) || (Math.abs(x - 31) <= 5 && y < A.y); if (i > 1) K.set(x, y, gap ? 'f' : 'y'); else if (r > 1) K.set(x, y, gap ? 'f' : 'x'); else K.set(x, y, oa(x, y, 14, 13) <= 1 ? 'g' : oa(x, y, 16, 15) <= 1 ? 'd' : 'f'); }
      const T = { x: 26, y: 110 };
      for (let y = -8; y <= 8; y++) for (let x = -13; x <= 13; x++) { const n = (((x * 7 + y * 13 + x * y) % 5) + 5) % 5; if (Math.hypot(x / 13, y / 7.5) <= 1 - 0.05 * n) K.art(T.x + x, T.y + y, ['♣♣%&'[(((x * 3 + y * 5) % 4) + 4) % 4]], INK.leaf, K.legend); }
      K.draw(T.x - 3, T.y - 1, ['(|||||)', '|)|(|)|', '/||)||\\'], { '*': INK.trunk }); K.draw(T.x - 5, T.y + 2, ['_/|/ \\|\\_'], { '*': INK.root });
      // chain yard: eight rings in chalk, each as wide as a ball swings
      HD.RINGS = []; for (let i = 0; i < 8; i++) { const cx = 156 + (i % 2) * 22, cy = 93 + (i >> 1) * 11.6; HD.RINGS.push({ x: cx, y: Math.round(cy) }); for (let y = -6; y <= 6; y++) for (let x = -10; x <= 10; x++) if (Math.abs(Math.hypot(x / AS, y) - 4.7) < 0.42) K.set(cx + x, Math.round(cy) + y, 'z'); K.draw(cx - 2, Math.round(cy) - 1, [' _ ', '(_)'].map((q) => ' ' + q), { '*': INK.crack }); }
      // balcony hall: a gallery all round, the stairs down the middle, the seal at the bottom of them
      for (let y = 88; y <= 136; y++) for (let x = 204; x <= 254; x++) { if (K.get(x, y) === 'i') continue; const a = Math.min(x - 204, 254 - x), b = Math.min(y - 88, 136 - y), gap = (Math.abs(x - 229) <= 5 && y < 100) || (Math.abs(y - 110) <= 3 && x < 216) || (y > 131 && x > 215 && x < 243); if (!gap) K.set(x, y, a < 7 || b < 4 ? 'y' : a === 7 || b === 4 ? 'x' : K.get(x, y)); }
      K.rect(214, 108, 244, 136, 'f'); for (let i = 0; i < 22; i++) K.rect(217, 111 + i, 241, 111 + i, i % 2 ? 'v' : 'O'); K.rect(215, 110, 216, 132, 'x'); K.rect(242, 110, 243, 132, 'x'); K.rect(215, 133, 243, 135, 'V'); K.rect(208, 117, 214, 136, 'y'); K.rect(244, 117, 250, 136, 'y');
      K.rect(205, 104, 210, 105, 'Y'); K.rect(248, 104, 253, 105, 'Y');
    });
    // lamps: on the walls, in pairs
    for (const [x, y] of [[20, 1], [44, 1], [20, 39], [44, 39], [100, 2], [136, 2], [100, 38], [136, 38], [174, 3], [210, 3], [174, 37], [210, 37], [234, 3], [250, 3], [64, 16], [64, 24], [76, 16], [76, 24], [112, 46], [112, 76], [124, 50], [124, 66], [143, 56], [134, 64], [152, 64], [18, 47], [44, 47], [18, 77], [44, 77], [88, 47], [102, 47], [74, 85], [106, 85], [74, 135], [116, 135], [154, 87], [180, 87], [154, 135], [180, 135], [212, 87], [246, 87], [203, 126], [255, 126], [61, 72], [73, 68], [25, 82], [37, 82], [235, 42], [249, 42], [138, 106], [138, 114], [196, 106], [196, 114]]) K.lamps.push([x, y, LAMP]);
    return end(K);
  }

  // ---------------------------------------------------------------- the deep
  HD.TOMBS = [[92, 96], [131, 96], [170, 96], [92, 120], [131, 120], [170, 120]];
  function deep() {
    const K = start(62012), across = (x0, x1, y) => K.rect(x0, y - 3, x1, y + 3, 'A'), down = (x, y0, y1) => K.rect(x - 5, y0, x + 5, y1, 'A');
    down(31, 34, 92); across(58, 212, 20); down(207, 17, 48); across(206, 230, 20); down(98, 20, 36); across(144, 166, 56); down(229, 74, 92); across(52, 66, 108);
    K.room(4, 2, 60, 38, 'a');   // old armoury
    // treasure passage: long, a broken knight every dozen steps on both sides, all looking at the one who still has his arms
    K.rect(36, 52, 120, 60, 'A'); const HAS = 93;
    for (const x of [45, 57, 69, 81, 105]) for (const [y, s] of [[51, 'n'], [61, 's']]) niche(K, x, y, s, x < HAS ? 'lostR' : 'lostL', 'A');
    niche(K, HAS, 51, 'n', 'up', 'A'); niche(K, HAS, 61, 's', 'none', 'A');
    for (const [x, s, k] of [[74, 's', 'lost'], [122, 'n', 'none'], [150, 's', 'none'], [180, 'n', 'lost']]) niche(K, x, s === 'n' ? 16 : 24, s, k, 'A');
    niche(K, 25, 46, 'w', 'none', 'A'); niche(K, 25, 72, 'w', 'lost', 'A'); niche(K, 37, 80, 'e', 'none', 'A');
    K.room(114, 43, 148, 69, 'a');   // cells
    // hall of tombs, eight-sided, no door
    K.room(62, 79, 200, 137, 'H', 16); K.rect(62, 79, 200, 137, 'J', (c, x, y) => c === 'H' && (x - 131) % 10 === 0 && (y - 108) % 5 === 0); K.rect(62, 79, 200, 137, 'Q', (c, x, y) => 'HJ'.includes(c) && Math.abs(Math.hypot((x - 131) / 60, (y - 108) / 25) - 1) < 0.018);
    // the tree's roots
    const or = ell(C.roots); K.rect(3, 86, 57, 135, 'a', (c, x, y) => or(x, y, 26, 23.5) <= 1); K.rect(3, 86, 57, 135, 'm', (c, x, y) => c === 'a' && or(x, y, 19, 16) <= 1);
    // the fire pit: the bottom of the foundry
    const op = ell(C.pit), P = C.pit; for (const [rx, ry, ch] of [[48.5, 18.5, 'k'], [36, 12.6, 'j'], [30.5, 10.4, 'q']]) K.rect(156, 42, 256, 82, ch, (c, x, y) => op(x, y, rx, ry) <= 1);
    K.rect(156, 42, 256, 82, 'Z', (c, x, y) => c === 'q' && (x - P.x) % 14 === 0 && (y - P.y) % 5 === 0);
    K.room(204, 88, 254, 136, 'a', 2);   // under the balcony hall
    K.room(86, 33, 110, 46, 'a', 3); K.room(226, 6, 256, 32, 'a', 5);   // two dead ends with an altar
    for (const [x, y] of [[59, 17], [148, 53], [160, 53], [225, 17]]) K.iron(x, y, 7, false); K.iron(113, 52, 9, false);
    for (const [x, y] of [[26, 39], [26, 86], [202, 44], [93, 26], [224, 80], [224, 87]]) K.iron(x, y, 11, true);
    K.later.push(() => {
      // armoury
      for (const [x0, n] of [[7, 19], [38, 20]]) for (const y of [5, 11, 26, 32]) { const row = (a, b) => Array.from({ length: n }, (_, i) => 'nnonmnnun'[(i * a + y * b) % 9]).join(''); K.draw(x0, y, ['='.repeat(n), row(5, 1), row(7, 3), '='.repeat(n)], { '*': INK.helm, '=': INK.shelf }); }
      K.oval(32, 20, 5, 2, 'm');
      // cells: bars across the front of each, walls between, one of them lived in
      for (const top of [true, false]) for (let i = 0; i < 4; i++) { const x = 114 + i * 9; K.rect(x, top ? 50 : 62, Math.min(148, x + 6), top ? 50 : 62, 'B'); if (i < 3) K.rect(x + 7, top ? 43 : 62, x + 8, top ? 50 : 69, 'E'); K.draw(x + 1, top ? 44 : 67, ['[~~]'], { '*': INK.bed }); }
      K.draw(115, 64, ['%u=u', 'o=%o', '=u%='], { '*': INK.shelf, u: INK.plate, o: INK.shield });
      // tombs: two rows of three
      for (const [x, y] of HD.TOMBS) K.draw(x - 8, y - 2, ['.---------------.', '| .-.  _______  |', '|( o )[___X___] |', '| \'-\'           |', '\'---------------\''].map((r) => r[0] + r.slice(1, -1).replace(/ /g, '·') + r.slice(-1)), { '*': INK.tomb, o: INK.tombman, X: INK.tombman, '[': INK.tombman, _: INK.tombman, ']': INK.tombman, '(': INK.tombman, ')': INK.tombman });
      // roots: curtains, thickest under the trunk
      for (let y = 88; y <= 133; y++) for (let x = 5; x <= 48; x++) {   // three rings of them, thick as a curtain, each hanging open in other places
        const dx = (x - 26) / AS, dy = y - 110, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), k = [4.5, 9, 14].findIndex((R) => Math.abs(d - R) < 0.95); if (k < 0 || (x > 36 && Math.abs(y - 110) < 5) || K.get(x, y) === CUT || Math.sin(a * [2, 3, 5][k] + [1.6, 0.4, 2][k]) < [-0.2, -0.05, 0.2][k]) continue;
        K.art(x, y, [')|('[(((x + (y >> 2)) % 3) + 3) % 3]], INK.root, K.legend);
      }
      K.draw(23, 109, ['(||||)', '|)||(|', '(/||\\)'], { '*': INK.trunk });
      // the heap: what was the gallery
      for (let y = 88; y <= 136; y++) for (let x = 204; x <= 254; x++) { const d = Math.hypot((x - 232) / 17, (y - 113) / 11), n = (((x * 7 + y * 13 + (x * y) % 7) % 11) + 11) % 11; if (K.get(x, y) !== 'a') continue; if (d < 0.8 - n * 0.02) K.set(x, y, 'S'); else if (d < 1.12 + n * 0.02 && !(Math.abs(y - 113) < 3 && x < 232)) K.art(x, y, ['#%^#'[n % 4]], INK.rock, K.legend); }
      for (let i = 0; i < 6; i++) { K.draw(205, 92 + i * 7, ['#=/'], { '*': INK.rock }); K.draw(251, 92 + i * 7, ['\\=#'], { '*': INK.rock }); }
      for (let i = 0; i < 7; i++) K.rect(217, 128 + i, 241, 128 + i, i % 2 ? 'v' : 'O'); K.rect(217, 135, 241, 136, 'U');
      // the foundry's floor: moulds in a row above the fire and below it, and the hook the lump used to hang from
      for (const x of [184, 196, 212, 224]) for (const y of [47, 76]) K.draw(x - 3, y, ['[(_)(_)]'], { '*': INK.iron, '(': INK.shield, ')': INK.shield, _: INK.shield });
      // altars, one of them on powder (which one, and the grains that give it away: hold-set.js)
      K.draw(93, 39, ['.=========.', '|····+····|', '\'=========\''], { '*': INK.altar }); K.draw(236, 18, ['.=========.', '|····+····|', '\'=========\''], { '*': INK.altar });
      K.rect(58, 105, 60, 111, 'U');   // from the hall it has a handle
    });
    for (const [x, y] of [[96, 78], [131, 78], [166, 78], [96, 138], [131, 138], [166, 138], [61, 100], [61, 116], [201, 100], [201, 116]]) K.lamps.push([x, y, PALE]);
    return end(K);
  }

  // ---------------------------------------------------------------- the ruin
  // Inside the fist: a ring of trunks grown shut, broken walls in it, and the red shield let into the ground, with six knights
  // carved round it and a pedestal in the middle. You drop in from the lid of leaves at the north.
  const RW = 141, RH = 63, RM = { x: 70, y: 32 };
  HD.SUITS = [[0, -1], [0.87, -0.5], [0.87, 0.5], [0, 1], [-0.87, 0.5], [-0.87, -0.5]].map(([a, b]) => ({ x: Math.round(RM.x + a * 22), y: Math.round(RM.y + b * 10.5), a, b }));
  function ruin() {
    const K = G.mapkit.grid(RW, RH, 'T', 6207), o = ell(RM), wob = (x, y) => 0.05 * Math.sin(Math.atan2((y - RM.y) * AS, x - RM.x) * 9); K.legend = {}; K.draw = draw(K); K.oval = K.disc;
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
      const d = o(x, y, 60, 27) + wob(x, y); if (d > 1.12) { K.set(x, y, d > 1.55 ? 'T' : 'K'); continue; }
      const ax = Math.abs(x - RM.x) / AS, ay = Math.abs(y - RM.y), m = Math.max(ax, ay, (ax + ay) * 0.74), r = o(x, y, 30, 15.6);   // m: eight-sided
      K.set(x, y, r <= 1 ? (o(x, y, 28.4, 14.7) > 1 || (o(x, y, 12, 6) <= 1 && o(x, y, 10.6, 5.2) > 1) ? 'R' : 'r') : o(x, y, 33, 17) <= 1 ? 'f' : m <= 19.8 ? 'p' : m <= 21.2 ? 'W' : d > 0.9 ? 'l' : 'g');
    }
    // the wall has come down in places
    for (const [x0, y0, x1, y1] of [[62, 9, 78, 14], [28, 22, 36, 27], [104, 38, 112, 46], [44, 48, 58, 55], [98, 14, 106, 21], [26, 41, 36, 44]]) K.rect(x0, y0, x1, y1, 'u', (c) => c === 'W'); K.rect(64, 9, 76, 14, 'p', (c) => c === 'u');
    K.rect(0, 0, RW - 1, RH - 1, 'X', (c, x, y) => c === 'W' && (x + (y % 2 ? 0 : 3)) % 6 === 0);
    for (const s of HD.SUITS) K.draw(s.x - 3, s.y - 2, ['  .A.  ', ' /[=]\\ ', '|·|#|·|', ' \' v \' '], { '*': INK.carve });
    K.draw(RM.x - 3, RM.y - 1, ['._____.', '·)___(·', '/_____\\'], { '*': solid('#d8d0c0', 'a pedestal', 'An empty pedestal. The top is worn into a hollow, the size and shape of a helmet.', { bg: ['#3a2a28'], onBump: (z) => HD.pedestal(z) }) });
    for (let j = 0; j < 4; j++) K.draw(67, 1 + j, ['|=====|'], { '*': solid('#a8895c', 'roots, like a ladder', 'Roots hanging down through the leaves, knotted enough to climb. They\'re the way back up into the wood.', { bg: ['#2a1c10'], onBump: () => HD.climbOut() }) });
    for (const [x, y] of [[43, 13], [94, 13], [43, 50], [94, 50]]) K.draw(x, y, ['(##)', '\'##\''], { '*': INK.rock });
    return K;
  }
  // the ruin's ground: soft bands of leaf and grass, slabs, and the shield as one polished red stone with a lighter rim
  const RUIN_PAINT = (x, y, c) => {
    const n = soft(x * 0.12, y * 0.26), d = Math.hypot((x - RM.x) / 30, (y - RM.y) / 15.6), sh = 1.15 - 0.4 * Math.max(0, (x - RM.x) / 60 + (y - RM.y) / 40);
    return c === 'l' ? mul('#5a3e22', 0.7 + 0.6 * n) : c === 'g' ? mul('#34502a', 0.7 + 0.6 * n) : c === 'p' ? mul('#5c5446', PAT.flags(8, 2)(x, y).m) : c === 'f' ? '#8c8070' : c === 'r' ? mul('#8a2420', sh * (d < 0.36 ? 1.2 : 1) * (0.94 + 0.1 * hash(x >> 3, y >> 1, 4))) : c === 'R' ? mul('#c85040', sh) : c === 'T' ? mul('#1c3420', 0.6 + 0.8 * n) : c === 'K' ? mul('#4a3420', 0.55 + 0.75 * hash(Math.floor((x + 40 * soft(x * 0.05, y * 0.05)) / 3), 0, 3)) : null;
  };
  function dressRuin(K, legend) {
    const out = {}, keys = new Map(); let n = 0xE800; const was = K.c.map((q) => q.slice()), raised = (x, y) => 'WXu'.includes((was[y] || [])[x] || '.');
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
      const c = was[y][x], e = K.legend[c] || legend[c]; if (!e) continue; let bg = e._base === INK.carve ? '#e0705a' : e._base === INK.rock ? '#5a5448' : e._base ? '#8a8074' : 'WX'.includes(c) ? mul(raised(x, y - 1) ? '#5e5648' : '#a89c84', 0.9 + 0.2 * hash(x >> 2, y, 1)) : c === 'u' ? mul('#5a5244', 0.7 + 0.6 * hash(x, y, 1)) : RUIN_PAINT(x, y, c);
      if (!raised(x, y) && raised(x, y - 1)) bg = mul(bg, 0.55); const col = e._base === INK.carve ? '#4a1210' : Array.isArray(e.color) ? e.color[(x + y * 3) % e.color.length] : e.color; let g = 'rRf'.includes(c) ? ' ' : c === 'p' ? PAT.flags(8, 2)(x, y).g : 'gl'.includes(c) && hash(x, y, 4) > 0.35 ? ' ' : e.glyph || Array.from(e.glyphs || '.')[Math.floor(hash(x, y, 6) * Array.from(e.glyphs || '.').length)];
      bg = hex(rgb(bg).map((v) => Math.round(v / 5) * 5)); if (g === ' ') g = '\u00a0'; const id = [c, g, col, bg].join('|'); let k = keys.get(id); if (!k) { k = String.fromCharCode(n++); keys.set(id, k); out[k] = Object.assign({}, e, { glyph: g, color: c === 'p' ? mul(bg, 0.55) : col, bg: [bg] }); delete out[k].glyphs; } K.set(x, y, k);
    }
    return out;
  }
  const rk = ruin(), brokenWall = (glyph) => ({ tile: '#', color: ['#a89a86', '#9e907c'], bg: ['#2a251f'], glyph, name: 'a broken wall', desc: 'What\'s left of a wall.' });
  HD.RUIN = { mid: RM, arrive: { x: 70, y: 7 } };
  const RUINL = dressRuin(rk, {      T: { tile: 'T', glyphs: '♣%♣', color: ['#2f4a2c', '#36532f', '#2a4228'], bg: ['#0c160c', '#0e1a0e'], name: 'trees', desc: 'Trees that have grown into each other.' },
      K: { tile: 'T', glyphs: '()|)', color: ['#7a5c40', '#6d5138', '#866648'], bg: ['#1c140e', '#20170f'], name: 'trunks grown shut', desc: 'Tree trunks, grown together so tightly that nothing can get between them.' },
      l: flat(['#a06a3c', '#8c7a44', '#7a8a48'], 'fallen leaves', 'Years of fallen leaves.', { glyphs: '.,\'"' }), g: { tile: ',', color: ['#6a8a48', '#748f4a', '#5c7a40'] },
      p: flat(['#847a6c', '#7a7062'], 'paving', 'Old paving, with grass in the cracks.', { glyphs: '.,.:' }), f: flat(['#a09484', '#988c7c'], 'a kerb', 'A kerb that goes all the way round the red stone.', { glyph: '=' }),
      r: flat(['#a8403c', '#b04842', '#9c3a36'], 'the red shield', 'The red shield is smooth, warm stone, and it glows.', { glyph: '.', bg: ['#2c0e0e', '#300f0f'] }), R: flat(['#e0685a', '#d86052'], 'the red shield', 'A border cut into the red stone of the shield.', { glyph: '*', bg: ['#3a1210'] }),
      W: brokenWall('_'), X: brokenWall('|'), u: solid(['#7a7062', '#867b6a'], 'rubble', 'Rubble from the rest of the wall.', { glyphs: '#%^.', low: true }),
  });
  // what the shield is when it has melted: dark slabs that slope to the middle, and stairs south of the pedestal
  HD.MELT = [0, 1, 2, 3].map((i) => { const k = String.fromCharCode(0xF880 + i); RUINL[k] = { tile: '.', glyph: '\u00a0', color: '#4a3a34', bg: [mul('#3a2a28', 1.5 - i * 0.22)], name: 'where the shield was', desc: 'Warm black glass, with a draught coming up from underneath.' }; return k; });
  HD.STEPS = [0, 1, 2, 3, 4].map((i) => { const k = String.fromCharCode(0xF890 + i); RUINL[k] = { tile: '.', glyph: '▔', color: mul('#d8b898', 1 - i * 0.17), bg: [mul('#6a4a38', 1 - i * 0.2)], name: 'stairs', desc: 'Stairs going down, with lamplight at the bottom.' }; return k; });
  HD.ROAD = '\uF89A'; RUINL[HD.ROAD] = { tile: '.', glyphs: '\u00a0\u00a0.\u00a0', color: '#8a7a5c', bg: ['#4e4230', '#52462f', '#4a3f2e'], name: 'a road', desc: 'This road wasn\'t here this morning.' };
  HD.SHIELD = []; for (let y = 14; y < 50; y++) for (let x = 36; x < 105; x++) { const d = Math.hypot((x - RM.x) / 30, (y - RM.y) / 15.6), t = RUINL[rk.get(x, y)]; if (d <= 1 && t && t.tile !== '^' && t.tile !== '#') HD.SHIELD.push({ x, y, d }); }
  G.registerZone({
    id: 'tw_hold', name: 'the ruin', realm: 'hold', wakes: true, scale: 3, sky: false, ambient: 0.5, ambientColor: '#c89a86', map: rk.rows(), spawn: HD.RUIN.arrive, entries: { top: HD.RUIN.arrive, shield: { x: RM.x - 10, y: RM.y + 5 } },
    legend: RUINL,
    entities: [], onEnter(z) { console.log('[hold] the ruin'); HD.enterRuin(z); }, onFrame(z, dt) { HD.ruinFrame(z, dt); },
  });

  // ---------------------------------------------------------------- the two floors
  const floor = (id, name, K, legend, dressed, o) => {
    HD[id] = { niches: K.niches, statues: K.statues };
    G.registerZone(G.mapkit.late(Object.assign({
      id, name, realm: 'hold', scale: 3, sky: false, adrift: (z, x, y) => !HD.shut(z, x, y) && !z.tileSolid(x, y),  beetleOut: (b, z, dt) => HD.beetleOut(b, z, dt),   // rooms without a door are meant (the ride goes there, a statue calls it back); a shut cell isn't
      map: null, legend: null, entities: [],
      onEnter(z) { console.log('[hold] enter', id); HD.enter(z); }, onFrame(z, dt) { HD.frame(z, dt); }, onExit(z) { HD.leave(z); },
    }, o), () => {
      dressed();
      for (const c of ['stone', 'shield', 'lost']) for (const k in K.legend) if (K.legend[k]._base === INK[c]) K.legend[k].onBump = (z, x, y) => HD.bumpStatue(z, x, y);
      return { map: K.rows(), legend: Object.assign({}, legend, K.legend) };
    }));
  };
  const ember = (cx, cy, far, hot) => (x, y) => mix(hot, far, Math.min(1, Math.max(0, Math.hypot((x - cx) / 48, (y - cy) / 18.5) * 1.5 - 0.45)));
  const inOval = (c, rx, ry) => (x, y) => ((x - c.x) / rx) ** 2 + ((y - c.y) / ry) ** 2 <= 1.02;
  const ROOMS1 = [
    { in: box(4, 2, 60, 38), bg: '#54423a', pat: PAT.flags(12, 3) }, { in: box(80, 3, 156, 37), bg: '#3a4654', pat: PAT.flags(10, 3) }, { in: box(168, 4, 216, 36), bg: '#7a5228', pat: PAT.boards(24) }, { in: box(228, 4, 256, 36), bg: '#6a5a20', pat: PAT.straw() },
    { in: box(10, 48, 52, 76), bg: '#4e2e44', pat: PAT.boards(18) }, { in: box(82, 48, 109, 72), bg: '#1f5040', pat: PAT.checks(6, 3) }, { in: inOval(C.foundry, 48.5, 18.5), bg: ember(206, 62, '#2c2220', '#8a3414'), pat: PAT.flags(8, 2) },
    { in: box(60, 86, 132, 134), bg: '#806a3c', pat: (x, y) => ({ m: 0.86 + 0.12 * soft(x * 0.2, y * 0.4), g: ' ' }) }, { in: inOval(C.atrium, 26, 23.5), bg: '#5a5440', pat: PAT.flags(8, 2) }, { in: box(146, 88, 188, 134), bg: '#5a4a42', pat: PAT.earth(0.08) },
    { in: box(204, 88, 254, 136), bg: '#64282a', pat: PAT.checks(6, 3) }, { in: () => true, bg: '#33281f', pat: PAT.flags(6, 2) },
  ];
  // the hall's floor is one drawing: bands of dark and pale stone following its eight sides in, and a shield in the middle
  const hall = (x, y) => {
    const ax = Math.abs(x - 131) / AS, ay = Math.abs(y - 108), d = Math.max(ax * 0.78, ay, (ax * 0.78 + ay) * 0.7), sx = (x - 131) / 13, sy = (y - 108) / 9, shield = Math.abs(sx) <= (sy < 0 ? 1 : Math.sqrt(Math.max(0, 1 - sy * sy))) && sy > -1 && sy < 1;
    if (shield) { const rim = Math.abs(sx) > (sy < 0 ? 0.86 : Math.sqrt(Math.max(0, 1 - sy * sy)) * 0.86) || sy < -0.86 || sy > 0.88; return rim ? '#8a7a3c' : (sx < 0) === (sy < -0.05) ? '#4a6650' : '#6e2c2c'; }
    if (d > 26.4) return '#2a3438'; if (d > 25) return '#7a7a5c'; if (Math.abs(d - 13.4) < 0.7) return '#7a7a5c'; return d < 13.4 ? '#4c5c64' : (Math.floor(Math.atan2(y - 108, (x - 131) * 0.42) * 12 / Math.PI + 24.5) & 1) ? '#3a484e' : '#44545a';
  };
  const ROOMS2 = [
    { in: box(4, 2, 60, 38), bg: '#2c4256', pat: PAT.flags(12, 3) }, { in: box(114, 43, 148, 69), bg: '#46385a', pat: PAT.flags(8, 2) }, { in: box(62, 79, 200, 137), bg: hall, pat: (x, y) => { const q = PAT.flags(10, 3)(x, y); return { m: 0.9 + (q.m - 0.86) * 0.7, g: q.g }; } }, { in: inOval(C.roots, 26, 23.5), bg: '#3a4030', pat: PAT.earth(0.1) },
    { in: inOval(C.pit, 48.5, 18.5), bg: ember(206, 62, '#2a2020', '#a04018'), pat: PAT.flags(8, 2) }, { in: box(204, 88, 254, 136), bg: '#3a3444', pat: PAT.checks(6, 3) }, { in: box(86, 28, 110, 48), bg: '#5a3a52', pat: PAT.flags(8, 2) }, { in: box(226, 6, 256, 32), bg: '#5a3a52', pat: PAT.flags(8, 2) },
    { in: box(36, 50, 120, 64), bg: '#4a4a2c', pat: PAT.flags(12, 3) }, { in: () => true, bg: '#24302c', pat: PAT.flags(6, 2) },
  ];
  const Q = quarters(), D = deep();
  floor('tw_hold1', 'the stronghold', Q, TOP, () => dress(Q, TOP, ROOMS1, { face: '#7e5236', edge: '#4c3426' }), { wakes: true, round: [[20, 24], [180, 32], [44, 100]], ambient: 0.3, ambientColor: '#d8a878', spawn: { x: 32, y: 5 }, entries: { stairs: { x: 32, y: 5 }, seal: { x: 229, y: 109 } } });
  floor('tw_hold2', 'under the stronghold', D, LOW, () => dress(D, LOW, ROOMS2, { face: '#46584c', edge: '#2c3a32' }), { wakes: true, round: [[44, 104]], ambient: 0, ambientColor: '#90b0a0', spawn: { x: 44, y: 118 }, entries: { armoury: { x: 32, y: 23 }, roots: { x: 44, y: 118 } } });
  G.realm.place({ key: 'hold', name: 'the stronghold', zone: 'tw_hold', arrive: HD.RUIN.arrive, inside: ['tw_hold', 'tw_hold1', 'tw_hold2'] });
  HD.inNiche = (z, x, y) => HD[z.id].niches.some((n) => x >= n.x0 && x <= n.x1 && y >= n.y0 && y <= n.y1);
  HD.bumpTomb = (z) => { if (z.kn || z.tombSaid) return; z.tombSaid = true; W.log('A low tomb with a stone knight lying on it.', 'muted'); };   // once a visit, and never in the fight
  HD.bumpStatue = (z, x, y) => {
    const far = (s) => Math.hypot(s.x - x, (s.y - y) * AS), s = HD[z.id].statues.reduce((a, b) => (far(a) <= far(b) ? a : b));
    if (!s.arms) { W.logOnce('hold:lost', 'The statue has lost its arms, and its shield as well.', 'muted'); return; }
    HD.call(z, s);
  };
})();
