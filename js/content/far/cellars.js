// THE FAR CELLARS: the second of the random areas (docs/wiki/78-lich-extension.md section 6; docs/wiki/74-far-ground.md "Floors"), under the lich's tower. Three floors, each darker and richer
// than the one above: the house cellars (chequered floors, red carpet, brick and plaster), the bone cellars (vaults with bones packed into the walls and floors) and the old cellars (bare earth,
// boards to walk on, stone that was there before the house, roots). Straight edges everywhere: somebody built this.
// HOW THE LOOK IS MADE. Pieces are drawn with the plain tile names every theme has (`tiles`, below); `finish` then puts each cell in the dress of the floor it is on (HOUSE, BONE, OLD), by
// where it is: the joints of a pavement and the courses of a wall need to know their x and y. So nobody who draws a piece has to know which floor it will come out on.
//   A wall seen from the front, with floor below it: up to three rows of front (dark at the foot), then a lit top edge, then dark solid ground. `finish` works that out from bare 'wall' cells.
//   What a feature does is cellars-features.js.
//   A.under: cell -> the name of the ground under a drawing that can be moved or broken while you play (MOVES); A.codeOf(name) is its character (cellars-features.js).
//   A.stands: where a candle stand goes, { x, y }: open floor, never on a way through. Whoever draws the stands reads this.
//   A feature's `on` is the floors it may stand on; its first mark is where a stand would go in it, and `lit` says there is always one.
// The page of drawings (picture.js --job sheet) comes out as floor `seed % 3`.
(function () {
  const FAR = G.farground;
  // (a plain blank is drawn black by the game, ground and all, so blanks here are made no-break ones)
  const T = (tile, glyphs, color, bg, name, desc, o) => Object.assign({ tile, glyphs: glyphs.replace(/ /g, '\u00a0'), color: [].concat(color), bg: [].concat(bg), name, desc }, o);
  const ground = (name, color, bg, desc, glyphs = ' ', o) => T('_', glyphs, color, bg, name, desc, o);
  const mul = (c, q) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * q)).toString(16).padStart(2, '0')).join('');
  const hash = (a, b, c = 0) => { let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }, mod = (a, n) => ((a % n) + n) % n;

  // ---------------------------------------------------------------- what pieces are drawn with. Each floor has its own version of most of these (below); these are what they fall back on
  const tiles = {
    wall: T('#', '▒░▒ ', ['#4a4458', '#443e52'], ['#1c1826', '#1e1a28'], 'a cellar wall', 'A thick cellar wall.'),
    floor: ground('flagstones', ['#5e586e', '#565066'], ['#1f1b28', '#211d2a'], 'Big square flagstones.', ' · .'),
    rough: ground('sawdust', ['#8a7450', '#7c6846'], ['#241c12', '#261e14'], 'Sawdust, to soak up whatever gets spilt.', '.,·\''),
    bare: ground('bare earth', ['#6a5444', '#5e4a3c'], ['#1a130e', '#1c1510'], 'Hard earth with no floor on it.', '. ,·'),
    path: ground('red carpet', ['#a84a54'], ['#4a161f'], 'A strip of red carpet, dusty but still thick.'),
    pave: ground('smooth paving', ['#7a7490'], ['#292436'], 'Good square paving, polished by a lot of feet.'),
    kerb: ground('an edging stone', ['#8a84a0'], ['#292436'], 'A row of edging stones.', '▪'),
    lawn: ground('green carpet', ['#5a8a6a'], ['#17301f'], 'A green carpet, a good deal thicker than most lawns.', '·'), lawn2: ground('green carpet', ['#6a9c72'], ['#1c3a26'], 'A green carpet, a good deal thicker than most lawns.', '·'),
    box: T('^', '▣', ['#9a7a52', '#8e7048'], ['#2a2016'], 'a stack of crates', 'Crates, stacked to about chest height.', { solid: true, opaque: false }),
    gravel: ground('coal dust', ['#4a4850', '#403e46'], ['#0e0d11', '#100f13'], 'Black dust that gets in your shoes.', '.·,'),
    water: ground('water', ['#5a7ab0', '#4c6ca4', '#6a8cc0'], ['#10203a', '#122440'], 'Cold cellar water, up to your knees. It slows you down.', '≈~ ~'),
    moss: ground('moss', ['#6a8a5a', '#5c7c50'], ['#18220f', '#1a2512'], 'Thick, damp moss.', '"·,'),
    // the features' own ground (what happens on it: cellars-features.js)
    coal: ground('a heap of coal', ['#5c5a68', '#3e3c48', '#7c7a8c'], ['#0b0a0e', '#0e0d12'], 'A heap of coal. You can climb over it, but not quickly.', '▲●◆▴'),
    ash: ground('hot ash', ['#8a6a5a', '#6a5a58'], ['#1a1210', '#1d1412'], 'What\'s left of a heap of coal.', '.,:·'),
    glass: ground('broken bottles', ['#7ab88a', '#5a9a78', '#c8e0c8'], ['#1a1c20'], 'Broken bottles. It\'s a good thing you\'re wearing shoes.', '\',^`'),
    spill: ground('loose bones', ['#e0d4b4', '#c4b898'], ['#231f18'], 'Loose bones all over the floor. Anything that chases you over them will trip.', '~=-°'),
    cinder: ground('cold ash', ['#6a6068', '#565058'], ['#0d0b0d'], 'Cold ash, with bits of charcoal in it.', '.:·,'),
    silt: ground('wet mud', ['#5a5a50', '#4a4a44'], ['#16181a', '#181a1c'], 'The mud from the bottom of the water. There\'s a fish bone in it.', '~.,·'),
    sheet: T('_', '▒░▒', ['#c8c4d6', '#d8d4e4'], ['#8e8aa2', '#9692aa'], 'a wet sheet', 'A bed sheet hung up to dry. You can push through it, but you can\'t see through it.', { opaque: true }),
    bars: T('^', '║', ['#a8a4bc'], ['#17141d'], 'a shut gate', 'An iron gate, shut and bolted.', { solid: true, opaque: false, air: true }),
    lamp: T('#', '▄', ['#ffd890'], ['#7a4c1c'], 'a lamp', 'An oil lamp in a niche.', { light: { radius: 3.4, color: '#ffc870', intensity: 0.95, flicker: 0.12 } }),
    candle: T('^', 'i', ['#ffe8b0'], ['#3a2a1c'], 'a candle', 'A tall candle.', { solid: true, opaque: false, light: { radius: 3.6, color: '#ffd08a', intensity: 1, flicker: 0.16 } }),
    rug: ground('red carpet', ['#c85a62', '#a84a54'], ['#5a1a26'], 'A red carpet, brushed that same morning.', ' '), rugedge: ground('red carpet', ['#e2b45c'], ['#6e2a24'], 'A red carpet, brushed that same morning.', '▪'),
  };

  // ================================================================ the three floors. Each gives the tile for one cell: front(x, d, f, n) of a wall (d: rows up from its foot, 1 to f; n: a number of
  // the place below it), and the ground by name. Everything is worked out from where the cell is, so that lines run on from cell to cell. Each gives [a name for the tile, the tile]
  const WALL = (glyphs, color, bg, name, desc) => T('#', glyphs, color, bg, name, desc), FOOT = [0, 0.5, 0.86, 1.12];   // how light the front is, by rows up from the foot
  // good paving: big slabs laid true, with a small dark stone where four corners meet
  const PAVE = (x, y, C, desc) => { const u = mod(x, 14), v = mod(y, 7), dot = u === 0 && v === 0, s = Math.floor(hash(Math.floor(x / 14), Math.floor(y / 7), 6) * 2), g = dot ? '◆' : u === 0 ? '▏' : v === 0 ? '▔' : ' '; return ['v' + s + g, ground('smooth paving', dot ? C[3] : C[2], C[s], desc, g)]; };
  // is this the side of a strip of k? Its ends don't count, so nothing runs across a doorway
  const edgeOf = (A, i, k) => { const run = (d, m) => { let n = 0; while (n < m && A.was[i + d * (n + 1)] === k) n++; return n; }, l = run(-1, 12), r = run(1, 12), u = run(-A.W, 6), d = run(A.W, 6); return ((l < 1 || r < 1) && !(u + d < 5 && l + r > 9)) || ((u < 1 || d < 1) && !(l + r < 11 && u + d > 4)); };
  const HOUSE = {
    mass: ['#0c0a10', '#26222e'], cope: ['#8a7c84', '#3c343c'], side: ['#6c6070', '#2a242c'], jamb: ['#a89a9c', '#6e6268', 'a stone doorpost', 'The stone side of an opening.'],
    front(x, d, f, n) {
      if (n % 3 === 1) {   // plaster over a row of wainscot
        const N = ['a panelled wall', 'Plaster, with brown boards along the bottom of it.'];
        if (d === 1) return ['w1' + (mod(x, 5) === 0), WALL(mod(x, 5) ? '▁' : '│', '#2a1c14', '#38281e', ...N)];
        const c = Math.floor(hash(x >> 3, d, n) * 2), crack = hash(x, d, n) > 0.965; return ['w' + d + c + crack, WALL(crack ? '╲' : ' ', '#6a5e54', mul(['#8a8076', '#847a70'][c], [0, 0, 0.72, 0.9][d]), ...N)];
      }
      const u = mod(x + (d % 2) * 3, 6), b = Math.floor(hash(Math.floor((x + (d % 2) * 3) / 6), d, n) * 3); return ['b' + d + (u === 0) + b, WALL(u === 0 ? '│' : '▁', mul('#4a2c22', FOOT[d] * 0.8), mul(['#8a5444', '#7c4a3e', '#94604c'][b], FOOT[d]), 'a brick wall', 'A wall of old red bricks.')];
    },
    ground: {
      floor(x, y, n, room) {
        if (room && n % 3 !== 2) { const c = (Math.floor(x / 6) + Math.floor(y / 3)) & 1; return ['q' + c, ground('chequered tiles', '#4a4452', c ? '#343040' : '#19161f', 'Black and white tiles, like a kitchen floor. The white ones have gone grey.')]; }
        const row = Math.floor(y / 4), u = mod(x + (row & 1) * 4, 9), v = mod(y, 4), s = Math.floor(hash(Math.floor((x + (row & 1) * 4) / 9), row) * 3), g = u === 0 ? '▏' : v === 3 ? '▁' : ' '; return ['f' + s + g, ground('flagstones', '#3c3648', ['#211d2a', '#25202e', '#1e1a26'][s], 'Big square flagstones.', g)];
      },
      path(x, y, n, room, A, i, k) { const e = edgeOf(A, i, k), m = mod(x, 12) === 0 && mod(y, 6) === 0; return ['p' + e + m, ground('red carpet', e ? '#c8984e' : '#c86a5a', e ? '#4e1a1e' : '#5c1a26', 'A strip of red carpet, dusty but still thick.', e ? '∙' : m ? '◆' : ' ')]; },
      pave: (x, y) => PAVE(x, y, ['#2b2530', '#2f2934', '#453c4a', '#7a5a4a'], 'Good square paving, polished by a lot of feet.'), kerb: ground('an edging stone', ['#9a7a62'], ['#2b2530'], 'A row of edging stones.', '▪'),
    } };
  const SKULL = '(°°)', BONEW = (g, c, b) => WALL(g, c, b, 'a wall of bones', 'Bones, packed in as neatly as firewood. There are skulls every so often, to break it up.'), PACKED = 'A floor made of bones, pushed in end first and worn flat.';
  const CHIPS = ground('bone chips', ['#5e5848', '#524c3e'], ['#1f1c16', '#221f18'], 'Chips and splinters of bone, left over from the walls.', ',-\'·');
  const BONE = {
    mass: ['#0b0b0a', '#252420'], cope: ['#b8ae90', '#4a4436'], side: ['#7c745e', '#2e2a20'], jamb: ['#c8bea0', '#7e765e', 'a stone pier', 'A pier, holding up one end of an arch.'],
    front(x, d, f, n) {
      const u = mod(x, 4), q = FOOT[d] * 0.86, way = n % 3, a = mod(x, 16);   // three ways of packing them, under a row of arches
      if (a > 13) return ['v' + d, WALL(d === f ? '▀' : ' ', '#b8ae90', mul('#7e765e', q), ...BONE.jamb.slice(2))];
      if (d === f && f > 1) { const g = a === 0 ? '◤' : a === 13 ? '◥' : a === 1 || a === 12 ? '▀' : '▔'; return ['a' + g, WALL(g, '#a89e80', '#17150f', 'a vault', 'A low stone arch, with bones packed in under it.')]; }
      if (d === 1) return ['l' + mod(x, 2), BONEW('║╿'[mod(x, 2)], '#7a7058', '#1a1711')];
      if (way !== 2 || mod(Math.floor(x / 4), 2) === 0) return ['s' + d + u, BONEW(SKULL[u], mul('#efe4c4', q), mul(u === 1 || u === 2 ? '#4a4434' : '#2c2820', q))];
      return ['o' + d + mod(x + d, 2), BONEW('oº'[mod(x + d, 2)], mul('#b4a888', q), mul('#322d22', q))];
    },
    ground: {
      floor(x, y, n, room) {
        if (room && n % 4 !== 3) { const way = n % 3, on = way === 0 ? mod(x + y * 2, 16) < 1 || mod(x - y * 2, 16) < 1 : way === 1 ? mod(y, 4) === 0 : mod(x, 12) < 1 || mod(y, 6) === 0, o = mod(x + y, 2), g = on ? (way === 1 ? '=' : '•') : '∘·'[o]; return ['k' + on + g, ground('packed bone', on ? '#7e755c' : '#4a4436', on ? '#2a261b' : '#1f1c16', PACKED, g)]; }
        const row = Math.floor(y / 3), u = mod(x + (row % 3) * 5, 14), v = mod(y, 3), s = Math.floor(hash(Math.floor((x + (row % 3) * 5) / 14), row, 3) * 3), g = u === 0 ? '▏' : v === 2 ? '▁' : ' '; return ['f' + s + g, ground('grey slabs', '#3a3e44', ['#1d2024', '#212529', '#1a1c20'][s], 'Long grey slabs, laid end to end.', g)];
      },
      path(x, y, n, room, A, i, k) { const e = !(A.own[i] >= 0 && A.places[A.own[i]].kind === 'one') && edgeOf(A, i, k), g = e ? '●∘'[mod(x + y, 2)] : mod(x, 9) === 4 ? '·' : ' '; return ['p' + e + g, e ? ground('packed bone', '#8a8066', '#2a261c', PACKED, g) : ground('pale slabs', '#4c4e52', '#2e3034', 'Pale slabs, worn into a dip along the middle.', g)]; },
      pave: (x, y) => PAVE(x, y, ['#2a2b29', '#2e2f2c', '#45463f', '#a89c7c'], 'Good square paving, polished by a lot of feet.'), kerb: ground('packed bone', ['#8a8066'], ['#2a2b29'], PACKED, '●'),
      rough: CHIPS, gravel: CHIPS, bare: ground('grey dust', ['#5a5a58', '#4c4c4c'], ['#151514', '#171716'], 'Fine grey dust. It\'s probably best not to ask.', '·  .'),
    } };
  const OLD = {
    mass: ['#0a0908', '#241c14'], cope: ['#7a6a52', '#33291d'], side: ['#5a4a36', '#211a12'], jamb: ['#a8824e', '#5e4526', 'a pit prop', 'A thick post, holding the roof up.'],
    front(x, d, f, n, A) {
      const r = A.roots(x, 0), k = Math.floor(hash(x, d, 2) * 4), hang = 3 - Math.floor((r - 0.55) * 14); if (r > 0.55 && hash(x, 0, 8) < 0.3 && d > hang) return ['r' + d + k, WALL('│╲╱┆'[k], mul('#a07c4a', 0.5 + d * 0.17), mul('#33281a', 0.4 + d * 0.2), 'a root', 'A root that has come down through the wall.')];
      const X = x + n * 5, big = Math.floor(X / 12), at = mod(X, 12), size = 5 + Math.floor(hash(big, n, 4) * 6), off = Math.floor(hash(big, n, 5) * (12 - size)), in1 = at - off, tall = 1 + Math.floor(hash(big, n, 6) * 3), stone = in1 >= 0 && in1 < size && d <= tall && !(d === tall && tall > 1 && (in1 === 0 || in1 === size - 1));
      if (!stone) { const h = hash(x, d, 12), g = h > 0.94 ? 'o' : h > 0.8 ? '.' : h > 0.7 ? ',' : ' '; return ['m' + d + g, WALL(g, mul('#8a6e50', FOOT[d]), mul('#40301f', FOOT[d]), 'an earth wall', 'Bare earth, with stones sticking out of it.')]; }
      const c = Math.floor(hash(big, n, 7) * 3), g = d === tall ? '▔' : in1 === size - 1 ? '▐' : hash(x, d, 13) > 0.9 ? '╲' : ' '; return ['s' + d + c + g, WALL(g, d === tall ? mul('#a8a08c', FOOT[d]) : '#2a2620', mul(['#6a6456', '#5c574c', '#746c5a'][c], FOOT[d]), 'an old stone', 'A huge rough stone, sticking out of the wall.')];
    },
    ground: {
      floor(x, y, n, room, A) {
        const w = A.damp(x, y), r = A.roots(x, y), k = Math.floor(r * 90) % 3, b = w > 0.62 ? 2 : w > 0.4 ? 1 : 0, h = hash(x, y, 9), B = ['#231a11', '#1c150e', '#16110c'][b];
        if (Math.abs(r - 0.5) < 0.012 && A.damp(y * 3, x) > 0.45) return ['r' + b + k, ground('a root', '#8a6a40', B, 'A root, running along just under the dirt.', '~≈-'[k])];
        const g = h > 0.965 ? 'o' : h > 0.9 ? ',' : h > 0.82 ? '.' : ' '; return ['e' + b + g, ground('bare earth', g === 'o' ? '#6e6454' : '#5e4a38', B, 'Bare earth, trodden hard. Nobody ever got round to putting a floor down here.', g)];
      },
      path(x, y, n, room, A, i, k) { let l = 0, r = 0; while (l < 12 && A.was[i - l - 1] === k) l++; while (r < 12 && A.was[i + r + 1] === k) r++; const up = l + r < 11, s = Math.floor(hash(up ? 0 : Math.floor(x / 3), up ? y : 0, 5) * 3), j = up ? (l === 1 || r === 1 ? '•' : '▁') : mod(x, 3) === 0 ? '▏' : ' '; return ['p' + s + j, ground('duckboards', j === '•' ? '#2a1e12' : '#2e2114', ['#46351f', '#3f2f1c', '#4e3d24'][s], 'Boards, laid over the mud to walk on.', j)]; },
      rough: tiles.moss, lawn: tiles.moss, lawn2: Object.assign({}, tiles.moss, { bg: ['#202c14'] }), pave: ground('old paving', ['#4a5446'], ['#262c24', '#23291f'], 'Paving from before there was a house, sunk at the corners.', ' ·  '), kerb: ground('an edging stone', ['#7a8670'], ['#262c24'], 'A row of edging stones.', '▪'),
      gravel: ground('gravel', ['#6a6254', '#5a5448'], ['#1a1611'], 'Gravel, with some teeth in it.', '.·,'),
    } };
  const FLOORS = [HOUSE, BONE, OLD], SOFT = new Set(['floor', 'path', 'rough', 'bare', 'pave', 'kerb', 'lawn', 'lawn2', 'gravel', 'moss', 'board']), MOVES = new Set(['a rack of bottles', 'a big crate', 'a low wall of bones', 'a line post', 'a wet sheet', 'a heap of coal', 'puffballs']);

  const OVER = new Set(['a low wall of bones', 'a gate', 'a rusted gate', 'the old hearth', 'a bone bench', 'a log']);   // waist high, or bars: a flame flies over

  // ================================================================ drawings
  const S = (name, desc, paint, o) => Object.assign({ name, desc, solid: true, paint }, o);
  // ---------------------------------------------------------------- the stairs. marks: down [the step, where you arrive coming up]; up [the step, where you arrive coming down, the hoist]
  // down: the steps get narrower and darker as they go. up: each step has a lit top and a dark front, and is narrower than the one below it
  const RAIL = '╔═╗║', DOWN = ['╔═══════════════╗', '║¬¬¬¬▁▁▁▁▁▁▁¬¬¬¬║', '║¬¬¬▁▁▁▁▁▁▁▁▁¬¬¬║', '║¬¬▁▁▁▁▁▁▁▁▁▁▁¬¬║', '║¬▁▁▁▁▁▁▁▁▁▁▁▁▁¬║'], UP = ['     ▀▀▀▀▀▀▀     ', '    ▀▀▀▀▀▀▀▀▀    ', '   ▀▀▀▀▀▀▀▀▀▀▀   ', '  ▀▀▀▀▀▀▀▀▀▀▀▀▀  ', ' ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ '];
  const going = (c, i, j) => (RAIL.includes(c) ? { color: '#d8d0c0', bg: '#4a4450' } : c === '¬' ? { color: '#050407', bg: '#050407' } : { color: ['#2a2634', '#54505e', '#8a8492', '#d0c8d0'][j - 1], bg: ['#09080c', '#17141c', '#2a2630', '#443e4a'][j - 1] });
  const rising = (c, i, j) => ({ color: ['#fff4d8', '#e8dcc8', '#ccc0b8', '#b0a6a8', '#968e98'][j], bg: ['#4e4648', '#463f44', '#3e383f', '#36313a', '#2e2a34'][j] });
  const stairs = {
    down: { id: 'cellardown', w: 25, h: 10, doors: [[12, 9]], marks: [[12, 6], [12, 8]], draw(P) { P.rect(0, 0, 25, 10, 'pave'); P.art(4, 1, DOWN, S('the stairs down', 'Stone stairs, going down into the dark.', going)); P.rect(9, 6, 7, 1, 'rug'); } },
    up: { id: 'cellarup', w: 39, h: 10, doors: [[16, 9]], marks: [[12, 6], [12, 8], [30, 6]], draw(P) { P.rect(0, 0, 39, 10, 'pave'); P.art(4, 1, UP, S('the stairs up', 'Stone stairs, going back up to the floor above.', rising)); P.rect(9, 6, 7, 1, 'rug');
      P.art(25, 0, ['╔═══(○)═══╗', '║    │    ║', '║ ┌──┴──┐ ║', '║ │     │ ║', '║ │     │ ║', '║ └─────┘ ║'].map((q) => q.replace(/ /g, '¬')), S('the hoist', 'A hoist on a rope. It goes all the way up to where you came in.', (c, i, j) => { const post = RAIL.includes(c); return { color: post ? '#b08a4c' : '○()'.includes(c) ? '#d8d4e4' : j < 3 && i === 5 ? '#d8c49a' : '#e2b45c', bg: post ? '#33240f' : i > 2 && i < 8 && j > 2 && j < 5 ? '#4a3614' : '#0b090d' }; })); P.rect(27, 6, 7, 1, 'rug'); } },
  };
  const steps = { down: { name: 'the stairs down', desc: 'Stone stairs, going down to a darker floor than this one.', go: 'go down', says: 'You go down the stairs.' }, up: { name: 'the stairs up', desc: 'Stone stairs, going back up.', go: 'go up', says: 'You go back up the stairs.' }, lift: { name: 'the hoist', desc: 'A hoist on a rope. You can ride it up to where you came in, but not down again.', go: 'ride up', says: 'You pull the rope, and the hoist takes you up to where you came in.' } };

  // ---------------------------------------------------------------- plain rooms: square, all of them. What stands in one is put there by `dress`, once the ways through it are known
  const room = (r) => {
    const ri = (a, b) => a + Math.floor(r() * (b - a + 1)), kind = ['box', 'box', 'hall', 'hall', 'ell', 'vault', 'cross', 'pair'][ri(0, 7)], w = kind === 'hall' ? ri(38, 60) : kind === 'vault' ? ri(28, 44) : ri(20, 36), h = kind === 'hall' ? ri(7, 9) : kind === 'vault' ? ri(12, 16) : ri(9, 15), a = r();
    return { id: 'room:' + kind, w, h, plain: true, draw(P) {
      if (kind === 'ell') { P.rect(0, 0, Math.round(w * 0.45), h, 'floor'); P.rect(0, a < 0.5 ? 0 : h - Math.round(h * 0.5), w, Math.round(h * 0.5), 'floor'); }
      else if (kind === 'cross') { P.rect(Math.round(w * 0.3), 0, Math.round(w * 0.4), h, 'floor'); P.rect(0, Math.round(h * 0.28), w, Math.round(h * 0.46), 'floor'); }
      else if (kind === 'pair') { const n = Math.round(w * 0.42); P.rect(0, a < 0.5 ? 0 : 2, n, h - 2, 'floor'); P.rect(w - n, a < 0.5 ? 2 : 0, n, h - 2, 'floor'); P.rect(n, (h >> 1) - 1, w - 2 * n, 3, 'floor'); }
      else P.rect(0, 0, w, h, 'floor');
    } };
  };

  // ================================================================ the features (big rooms built by code, a different one each time): cellars-big.js draws them; what each does to a fight is cellars-features.js
  const features = FAR.cellarBig.slice();

  // ================================================================ the one place of a rescue: where the servant has been waiting. The boss's place is cellars-boss.js's
  const spots = {
    boss: { id: 'cellarboss', w: 93, h: 25, doors: [[46, 24]], slots: [], marks: [[46, 12]], draw(P) { P.rect(0, 0, 93, 25, 'pave'); P.frame(0, 0, 93, 25, 'kerb', 1, 1); } },
    rescue: { id: 'cellarrescue', w: 51, h: 19, noflip: true, doors: [[25, 18]], marks: [[38, 9]], draw(P) { P.rect(0, 0, 51, 19, 'pave'); P.rect(9, 3, 33, 12, 'rugedge'); P.rect(10, 4, 31, 10, 'rug'); P.rect(22, 14, 7, 5, 'rugedge'); P.rect(23, 13, 5, 6, 'rug');
      P.art(20, 0, [' /\\_____/\\ ', ' |¬¬¬¬¬¬¬| ', ' |¬.^^^.¬| ', ' |¬|¬¬¬|¬| ', '_|¬\'---\'¬|_', '|=|_____|=|'], S('his chair', 'A high black chair with a cushion on it. It\'s been dusted, in case he comes.', (c, i, j) => ({ color: '^.\'-'.includes(c) ? '#e09af0' : '#b098e0', bg: j > 1 && j < 5 && i > 2 && i < 8 ? '#4a2458' : '#221a30' })));
      P.art(15, 7, ['.___________________.', '|¬¬(¬)¬¬.--.¬¬(o)¬u¬|', '|¬¬¬¬¬¬(____)¬¬¬¬¬¬¬|', '\'~~~~~~~~~~~~~~~~~~~\''], S('a table laid for one', 'His supper, under a silver lid. It has been warmed up nine times.', (c, i, j) => { const dish = j > 0 && j < 3 && i > 6 && i < 14; return { color: j === 3 ? '#a49cc0' : dish ? '#ffffff' : j === 0 ? '#f4f0ff' : '#6e6886', bg: j === 3 ? '#5e5876' : dish && (j === 2 || (i > 7 && i < 13)) ? '#7a7890' : '#c4c0d2' }; })); for (const x of [17, 33]) P.set(x, 8, 'candle');
      P.art(4, 1, ['  _.-._  ', ' /¬¬¬¬¬\\ ', ' |¬|¬|¬| ', ' |¬|¬|¬| ', ' |_|_|_| ', '    |    ', '   /|\\   '], S('his other robe', 'His other robe, ironed and hung on a stand.', (c, i, j) => ({ color: j > 4 ? '#a8845a' : '#a47ae0', bg: j > 4 || !j ? undefined : '#341f58' })));
      P.art(40, 1, [' _______ ', '|¬1¬1¬1¬|', '|¬1¬1¬1¬|', '|¬1¬1¬1¬|', '|_______|', ' |     | '], S('a slate', 'A slate with a chalk mark on it for every supper that\'s gone cold.', (c, i, j) => ({ color: c === '1' ? '#e8e4f0' : '#a8845a', bg: j && j < 5 ? '#16191c' : undefined })));
      P.art(22, 12, ['(_)(_)'], S('his slippers', 'Two black slippers, put out side by side.', () => ({ color: '#c89ae8', bg: '#2a1838' }))); } },
  };
  // ---------------------------------------------------------------- placeholders, until the one-offs' builder has the twelve
  const plain = (id, w, h) => ({ id, w, h, doors: [[w >> 1, h - 1]], slots: [], marks: [[w >> 1, h >> 1]], draw(P) { P.rect(0, 0, w, h, 'pave'); P.frame(0, 0, w, h, 'kerb', 1, 1); } });

  // ---------------------------------------------------------------- what plain rooms are used for, by floor. wall: it stands against the back wall
  const tint = (map, bg) => (c, i, j) => ({ color: map[c] || map.x, bg: typeof bg === 'function' ? bg(c, i, j) : bg }), thing = (name, desc, rows, paint, wall) => ({ rows, wall, t: S(name, desc, paint) });
  const THINGS = [
    [thing('shelves of jam', 'Shelves of jam. The plum is from before there was a tower on top of it.', ['▔▔▔▔▔▔▔▔▔▔▔▔', '│▄▖▄▄▗▄¬▄▄▖│', '│▄▄¬▄▄▖▄▗▄▄│', '└──────────┘'], (c, i, j) => ({ color: '▄▖▗'.includes(c) ? ['#c8566a', '#d89a48', '#8a5ab0'][(i * 5 + j) % 3] : '#b08858', bg: j === 0 ? '#7a5632' : '#22170e' }), true),
      thing('two barrels', 'Two barrels of vinegar. They both started out as wine.', ['▗▄▄▄▖¬▗▄▄▄▖', '▐───▌¬▐───▌', '▐▁▁▁▌¬▐▁▁▁▌', '▝▀▀▀▘¬▝▀▀▀▘'], (c, i, j) => ({ color: c === '─' || c === '▁' ? '#3a3a42' : j === 0 ? '#a87a48' : '#7c5632', bg: c === '─' || c === '▁' ? '#7c5632' : undefined })),
      thing('the servants\' table', 'Where the servants used to have their dinner. There are eight places at it and one mug.', ['▗▄▖¬▗▄▖¬▗▄▖¬▗▄▖', '▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔', '¬¬¬¬¬¬¬¬¬o¬¬¬¬¬', '▝▀▘¬▝▀▘¬▝▀▘¬▝▀▘'], (c, i, j) => ({ color: c === 'o' ? '#d8d4e4' : j === 1 ? '#c89a64' : '#8a6440', bg: j === 1 || j === 2 ? '#5c4026' : undefined })),
      thing('a mangle', 'A machine for squeezing the water out of sheets. It could do with some oil.', ['┌═════════┐¬', '│▒▒▒▒▒▒▒▒▒├○', '│▒▒▒▒▒▒▒▒▒│¬', '┴¬¬¬¬¬¬¬¬¬┴¬'], (c) => ({ color: c === '▒' ? '#c8b090' : '#9a98b0', bg: c === '▒' ? '#8a7050' : c === '¬' ? undefined : '#2a2834' })),
      thing('sacks of potatoes', 'Sacks of potatoes that have started to sprout.', ['¬¬¬▗▙▟▖¬¬¬¬¬¬', '¬¬▟¬¬¬¬▙▗▙▟▖¬', '¬▐¬¬¬¬¬¬▌¬¬¬▙', '¬▝▄▄▄▄▄▄▘▄▄▄▘'], (c, i, j) => ({ color: j === 0 || j === 1 && i > 7 ? '#c8a878' : j === 3 ? '#5a452c' : '#a08458', bg: j === 1 && i > 2 && i < 7 ? '#8a6e46' : j === 2 && i > 1 ? (i < 8 ? '#745a38' : '#624c30') : undefined })),
      thing('a dresser', 'A dresser full of the second-best plates.', ['▔▔▔▔▔▔▔▔▔▔▔▔▔', '│(¬)(¬)(¬)¬u│', '├───────────┤', '│¬¬°¬¬│¬¬°¬¬│', '┴▔▔▔▔▔┴▔▔▔▔▔┴'], (c, i, j) => ({ color: '()'.includes(c) ? '#a8c4e8' : c === 'u' ? '#e8a0a8' : c === '°' ? '#e8c860' : '#b88a58', bg: j === 0 ? '#7a5632' : j === 1 ? ((i > 0 && i < 10) ? (c === '¬' ? '#d8dcec' : '#2a1c10') : '#2a1c10') : j < 4 ? '#5c4026' : undefined }), true),
      thing('a tin bath', 'A tin bath full of warm water, with a pink towel over the side.', ['¬¬¬¬¬¬¬°¬¬¬¬¬¬', '(▀▀▀▀▀▀▀▀▀███)', '¬\\~~≈~~~~~███¬', '¬¬\'▀▀▀▀▀▀▀▀\'¬¬'], (c, i, j) => ({ color: c === '█' ? '#e4a8b0' : '~≈'.includes(c) ? '#a8d4f0' : c === '°' ? '#c8e0f0' : j === 3 ? '#6a6c7c' : '#b8bccc', bg: j === 2 && i > 1 && i < 13 ? '#3a6a90' : j === 1 && i && i < 13 ? '#565a6c' : undefined })),
      thing('some luggage', 'Three trunks. They belong to a guest who was only staying for the weekend.', ['¬¬▗▄▄▄▄▄▖¬¬¬¬', '¬¬▐¬¬═¬¬▌▗▄▄▖', '▗▄▄▄▄▄▄▄▄▟══▙', '▐¬│¬¬◘¬¬│¬▌¬▌', '▝▀▀▀▀▀▀▀▀▀▀▀▘'], (c, i, j) => ({ color: '═◘'.includes(c) ? '#f0c860' : j < 2 ? (i < 9 ? '#5a8a80' : '#b06a5a') : i > 9 ? '#b06a5a' : '#b88850', bg: j === 1 && i > 2 && i < 8 ? '#2c4a44' : j === 3 && i && i < 12 ? (i > 9 ? '#5a2e28' : '#5c4024') : j === 2 && i > 9 && i < 12 ? '#5a2e28' : undefined }))],
    [thing('a coffin', 'A coffin on two trestles. It\'s empty, and it\'s a good deal more comfortable than it looks.', ['¬▄▄▄▄▄▄▄▄▄▄¬', '▐¬¬¬¬┼¬¬¬¬¬▌', '¬▀▀▀▀▀▀▀▀▀▀¬', '¬/\\¬¬¬¬¬¬/\\¬'], (c, i, j) => ({ color: j === 1 && c === '┼' ? '#d8c890' : j > 2 ? '#7a6244' : j ? '#5a4430' : '#8a6c4c', bg: j === 1 && i > 0 && i < 11 ? '#6a5038' : undefined })),
      thing('a heap of bones', 'Bones that haven\'t been put in a wall yet. There\'s a label on one that says LEFT.', ['¬¬¬¬.o=o.¬¬¬¬', '¬¬.=o~°=o~.¬¬', '¬o~=(°°)=~°o¬', '=~o°=~o=~°=~o'], (c, i, j) => ({ color: '()°'.includes(c) ? '#d0c6a8' : j < 2 ? '#b0a688' : '#8a8066', bg: i > 4 - j * 1.5 && i < 8 + j * 1.5 ? '#2e291d' : undefined })),
      thing('a cart of skulls', 'A cart of skulls, all facing the same way.', ['¬(°°)(°°)(°°)¬', '▐▄▄▄▄▄▄▄▄▄▄▄▄▌', '¬▀(O)▀▀▀▀(O)▀¬'], (c, i, j) => ({ color: j === 0 ? '#cfc5a6' : '(O)'.includes(c) ? '#a89468' : '#7a5c3a', bg: j === 0 ? (c === '¬' ? undefined : '#3a3426') : j === 1 ? '#3a2a1a' : undefined })),
      thing('a mason\'s bench', 'A bench with a mallet on it, and a skull that didn\'t fit anywhere.', ['¬¬(°°)¬¬¬╤═¬', '▔▔▔▔▔▔▔▔▔▔▔▔', '▌¬¬¬¬¬¬¬¬¬¬▐'], (c, i, j) => ({ color: j === 0 ? (i < 6 ? '#cfc5a6' : '#a8845a') : '#b0905e', bg: j === 1 ? '#5c4428' : undefined })),
      thing('three gravestones', 'Three gravestones for sale. There\'s nothing written on them yet.', ['¬▗▄▄▖¬¬▗▄▄▖¬¬▗▄▄▖¬', '▐¬¬¬¬▌▐¬¬¬¬▌▐¬¬¬¬▌', '▐¬──¬▌▐¬6¬¬▌▐¬──¬▌', '▟▄▄▄▄▙▟▄▄▄▄▙▟▄▄▄▄▙'], (c, i, j) => ({ color: c === '6' ? '#f0d080' : c === '─' ? '#3a3c44' : j === 3 ? '#54565e' : '#a4a6b0', bg: j && j < 3 && i % 6 && i % 6 < 5 ? (j === 1 ? '#74767f' : '#62646e') : undefined })),
      thing('a stone angel', 'A stone angel with its hands over its ears.', ['¬¬▄¬¬.-.¬¬▄¬¬', '¬▟█▙(¬¬¬)▟█▙¬', '¬▜██▙¬¬¬▟██▛¬', '¬¬▀▜█¬¬¬█▛▀¬¬', '¬¬¬▐▄▄▄▄▄▌¬¬¬'], (c, i, j) => ({ color: j === 4 ? '#6a6c78' : '.-()'.includes(c) ? '#e0e2ea' : i < 6 ? '#b8bac6' : '#8c8e9a', bg: j < 4 && i > 4 && i < 8 ? (j < 2 ? '#a0a2ae' : '#7c7e8a') : undefined })),
      thing('a rack of spades', 'Spades, hung up in order of size. There\'s a teaspoon at the end.', ['▔▔▔▔▔▔▔▔▔▔▔▔▔', '¬┬¬¬┬¬¬┬¬¬┬¬,', '¬│¬¬│¬¬│¬¬▼¬\'', '¬│¬¬│¬¬▼¬¬¬¬¬', '▐█▌▐█▌¬¬¬¬¬¬¬', '¬▀¬¬▀¬¬¬¬¬¬¬¬'], (c, i, j) => ({ color: j === 0 ? '#c09a68' : '▐█▌▀▼,\''.includes(c) ? '#b4b6c4' : '#a07c50', bg: j === 0 ? '#5c4428' : '#1c1a16' }), true),
      thing('a heap of wreaths', 'Wreaths made of tin flowers, so that they\'ll keep.', ['¬¬¬¬.-*-.¬¬¬¬', '¬.*-.¬¬¬).-*.', '(¬¬¬)\'*\'(¬¬¬)', '¬\'*-\'¬¬¬¬\'-*\''], (c, i, j) => ({ color: c === '*' ? ['#e88aa0', '#f0d080', '#c8a0f0'][(i + j) % 3] : '#6aa866', bg: c === '¬' ? undefined : '#1e3a24' }))],
    [thing('a heap of earth', 'Earth from the digging, with a spade left in it.', ['¬¬¬¬¬¬¬╤¬¬¬¬', '¬¬¬▗▄▄▄│▖¬¬¬', '¬▗▟████│█▙▖¬', '▟██████▼███▙'], (c, i, j) => ({ color: '╤│'.includes(c) ? '#c89c62' : c === '▼' ? '#a8a4b4' : j < 2 ? '#6e5438' : j < 3 ? '#5a432c' : '#483524', bg: '│▼'.includes(c) ? '#5a432c' : undefined })),
      thing('a wheelbarrow', 'A wheelbarrow with a load of stones in it. Whoever was pushing it has gone to bed.', ['¬¬▗▄o▄O▄▖¬¬¬', '══▜¬¬¬¬¬▛¬¬¬', '¬¬¬▀▀▀▀▀(o)¬', '¬¬¬/¬¬¬¬¬¬¬¬'], (c, i, j) => ({ color: j === 0 ? '#8a8472' : '(o)'.includes(c) ? '#a8a4b4' : '#a07a4a', bg: j === 1 && i > 2 && i < 8 ? '#4e3820' : undefined })),
      thing('a hole', 'Somebody\'s day\'s digging. It comes up to your knees.', ['▗▄▄▄▄▄▄▄▄▄▄▄▖', '▐¬¬¬¬¬¬¬¬¬¬¬▌', '▐¬¬¬¬,¬¬o¬¬¬▌', '▝▀▀▀▀▀▀▀▀▀▀▀▘'], (c, i, j) => ({ color: j === 0 || '▐▌▝▘▀'.includes(c) ? '#5e4830' : '#5e4a38', bg: j > 0 && j < 3 && i > 0 && i < 12 ? '#060504' : undefined })),
      thing('a stack of pit props', 'Posts for holding the roof up, waiting for more roof.', ['(O)(O)(O)¬¬¬¬', '▔▔▔▔▔▔▔▔▔▔▔▔▔', '(O)▔▔▔▔▔▔▔▔▔▔', '(O)▁▁▁▁▁▁▁▁▁▁'], (c, i, j) => ({ color: '(O)'.includes(c) ? '#d0a468' : '#3a2a18', bg: c === '¬' ? undefined : '#6a4c2c' })),
      thing('a mine cart', 'A cart for the digging. It has square wheels, so it stays where it\'s put.', ['¬¬▗▄▟▙▄▄▖¬¬¬', '▜¬¬¬¬¬¬¬¬¬¬▛', '¬▜══════════', '¬¬[■]¬¬¬[■]¬'], (c, i, j) => ({ color: j === 0 ? '#8a7a64' : j === 3 ? '#a8a4b4' : c === '═' ? '#8c8898' : '#a8713e', bg: j === 1 && i && i < 11 ? '#5a3a1e' : j === 2 && i > 1 && i < 11 ? '#3e2815' : undefined })),
      thing('a big clay pot', 'A clay pot as tall as you are, painted with zigzags.', ['¬¬▗▄▄▄▄▖¬¬', '¬¬▝▙▄▄▟▘¬¬', '¬▟¬¬¬¬¬¬▙¬', '▐/\\/\\/\\/\\▌', '¬▜¬¬¬¬¬¬▛¬', '¬¬▀▀▀▀▀▀¬¬'], (c, i, j) => ({ color: '/\\'.includes(c) ? '#f0d8a8' : i < 5 ? '#d08a58' : '#9a5c38', bg: j > 1 && j < 5 && i > 0 && i < 9 && !(j !== 3 && (i < 2 || i > 7)) ? (i < 5 ? '#a8663c' : '#7c4628') : undefined })),
      thing('a drawing on the wall', 'A drawing of a cow, done in red mud, with two people running away from it.', ['¬¬¬¬¬¬¬¬¬¬¬¬¬¬¬', '¬\\/¬¬____¬¬o¬¬o', '¬(°▟████▙~/|\\/|', '¬¬¬▌▌¬¬▐▐¬/¬\\/¬'], (c, i, j) => ({ color: i > 9 ? '#d8b078' : c === '°' ? '#f0e0c0' : '#c05a38', bg: j ? '#3a3024' : '#2c241a' }), true),
      thing('a tent', 'A small tent that one of the diggers sleeps in.', ['¬¬¬¬¬¬╱╲¬¬¬¬¬¬', '¬¬¬¬▗▟¬¬▙▖¬¬¬¬', '¬¬▗▟¬¬╱╲¬¬▙▖¬¬', '▗▟¬¬¬╱¬¬╲¬¬¬▙▖', '▀▀▀▀▀▀▀▀▀▀▀▀▀▀'], (c, i, j) => ({ color: j === 4 ? '#3a3020' : '╱╲'.includes(c) ? '#e8d8a8' : i < 7 ? '#a89a5c' : '#7e7344', bg: j === 0 || j === 4 || '▗▟▙▖'.includes(c) ? undefined : j === 3 && i > 5 && i < 8 ? '#0c0a07' : c === '¬' && (i < 7 - j * 2 || i > 6 + j * 2) ? undefined : i < 7 ? '#8a7c48' : '#665c34' }))],
  ];

  // ================================================================ a plain room: how it was built, and one simple thing in it or nothing
  const floorAt = (A, y) => (A.floorOf ? A.floorOf(y) : A.seed % 3);
  function dress(A, q) {
    const { r, cells, own, used } = A, W = A.W, F = floorAt(A, q.y), k = r(), ri = (a, b) => a + Math.floor(r() * (b - a + 1)), kind = q.id.slice(5);
    const way = (x, y, w, h) => { for (let j = -1; j <= h; j++) for (let i = -2; i < w + 2; i++) if (used[(y + j) * W + x + i]) return true; return false; }, mine = (x, y) => own[y * W + x] === q.n && cells[y * W + x] === 'floor';
    const stand = (x, y, w, h, t) => { for (let j = -1; j <= h; j++) for (let i = -2; i < w + 2; i++) if (!mine(x + i, y + j)) return; if (!way(x, y, w, h)) A.P.rect(x, y, w, h, t); };
    if (kind === 'vault' || (kind === 'hall' && k < 0.45)) {   // piers in pairs down both sides; a hall's stand against its walls
      const n = Math.max(2, Math.floor((q.w - 8) / 12)), gap = q.w / n; for (let i = 0; i < n; i++) { const x = Math.round(q.x + gap * (i + 0.5) - 2.5); if (kind === 'vault') { stand(x, q.y + 2, 5, 3, 'wall'); stand(x, q.y + q.h - 5, 5, 3, 'wall'); } else if (!way(x, q.y, 5, 2) && !way(x, q.y + q.h - 1, 5, 1)) { A.P.rect(x, q.y, 5, 2, 'wall'); A.P.rect(x, q.y + q.h - 1, 5, 1, 'wall'); } } return; }
    // a patch with a ragged edge
    const ragged = (t, w, h, x, y) => { for (let v = -h; v <= h; v++) for (let u = -w; u <= w; u++) if ((u / w) ** 2 + (v / h) ** 2 < 0.55 + hash(x + (u >> 1), y + v, 16) * 0.5 && mine(x + u, y + v)) cells[(y + v) * W + x + u] = t; }, cx = q.x + (q.w >> 1), cy = q.y + (q.h >> 1);
    const thing = (o) => { const w = o.rows[0].length, h = o.rows.length; for (let n = 0; n < 24; n++) { const x = q.x + ri(2, Math.max(2, q.w - w - 2)), y = q.y + (o.wall ? 0 : ri(1, Math.max(1, q.h - h - 1))); let ok = !way(x, y, w, h); for (let j = o.wall ? 0 : -1; j <= h && ok; j++) for (let i = -2; i < w + 2 && ok; i++) if (!mine(x + i, y + j)) ok = false; if (ok && o.wall) for (let i = 0; i < w; i++) if (cells[(y - 1) * W + x + i] !== 'wall') ok = false; if (ok) { A.P.art(x, y, o.rows, o.t); return true; } } return false; };
    if (k < 0.62) { const l = THINGS[F], n = Math.floor(r() * l.length); if (thing(l[n]) && r() < 0.4) thing(l[(n + 1) % l.length]); if (F === 1 && r() < 0.5) ragged('rough', ri(6, 10), ri(2, 3), cx, cy); }
    else if (k < 0.74 && F === 0) { const w = ri(8, 11) * 2, h = Math.min(q.h - 4, 7), x = cx - (w >> 1), y = cy - (h >> 1); let ok = h > 4 && !way(x, y, w, h); for (let j = 0; j < h && ok; j++) for (let i = 0; i < w && ok; i++) if (!mine(x + i, y + j)) ok = false; if (ok) { A.P.rect(x, y, w, h, 'rugedge'); A.P.rect(x + 1, y + 1, w - 2, h - 2, 'rug'); } }
    else if (k < 0.8 && F === 2) ragged('moss', ri(6, 11), ri(2, 3), cx + ri(-4, 4), cy);
    else if (k < 0.9 && F === 2) { const w = ri(5, 8), h = ri(2, 3); if (!way(cx - w, cy - h, 2 * w + 1, 2 * h + 1)) ragged('water', w, h, cx, cy); }
    else if (k < 0.92) for (let n = ri(1, 2); n > 0; n--) { const w = ri(1, 2) * 5; stand(q.x + ri(2, Math.max(2, q.w - w - 3)), q.y + ri(1, Math.max(1, q.h - 4)), w, 2, 'box'); }
  }
  const passages = [{ floor: 'floor', w: [3, 4.9], h: [1, 2.4] }, { floor: 'path', w: [4, 4.9], h: [2, 2.4], over: true }];

  // ================================================================ over the whole area: square rooms round round plots, carpet that goes on through a room, and where the candle stands go
  function scatter(A) {
    const { r, W, H, cells, own, used, places } = A, at = (x, y) => y * W + x, near = (x, y, f) => { for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (f(at(x + u, y + v))) return true; return false; };
    // the shared one-offs stand on round plots: down here the room round one is square
    for (const q of places) if (q.kind === 'one') for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) if (cells[at(x, y)] === 'wall') { cells[at(x, y)] = 'floor'; own[at(x, y)] = q.n; }
    // no slivers: a wall too thin to be one is taken out, unless somebody drew it
    const drawn = new Uint8Array(W * H); for (const q of places) if (q.kind !== 'room' && q.kind !== 'start') for (let y = q.y - 1; y <= q.y + q.h; y++) drawn.fill(1, at(q.x - 1, y), at(q.x + q.w + 1, y));
    for (const [d, most] of [[1, 3], [W, 2], [1, 3]]) for (let i = W * 4; i < W * (H - 4); i++) { if (cells[i] !== 'wall' || cells[i - d] === 'wall') continue; let n = 1; while (n <= most && cells[i + d * n] === 'wall') n++; if (n > most || A.solid(cells[i - d]) || A.solid(cells[i + d * n])) continue; let ok = true; for (let k = 0; k < n; k++) if (drawn[i + d * k]) ok = false; if (ok) for (let k = 0; k < n; k++) cells[i + d * k] = 'floor'; }
    // a way with carpet on it goes on through the rooms it comes to, as far as the next door
    const Q = [], on = new Set(); for (let i = W; i < W * (H - 1); i++) if (used[i] === 2 && own[i] < 0 && cells[i] === 'path' && floorAt(A, Math.floor(i / W)) === 0) Q.push(i);
    for (let n = 0; n < Q.length; n++) for (const k of [Q[n] + 1, Q[n] - 1, Q[n] + W, Q[n] - W]) if (!on.has(k) && used[k] === 2 && own[k] >= 0 && places[own[k]].p.plain) { on.add(k); Q.push(k); }
    for (const i of on) for (let v = -1; v <= 1; v++) for (let u = -3; u <= 3; u++) { const k = i + v * W + u; if (own[k] === own[i] && cells[k] === 'floor') cells[k] = 'path'; }
    // carpet and boards run down the middle of a passage and not from wall to wall
    const was = cells.slice(); for (let y = 4; y < H - 4; y++) for (let x = 5; x < W - 5; x++) { const i = at(x, y); if (was[i] === 'path' && own[i] < 0 && floorAt(A, y) !== 1 && near(x, y, (k) => was[k] === 'wall')) cells[i] = 'floor'; }
    // what's left of it anywhere narrower than five by three, or too short to be going anywhere, is taken up again
    { const keep = new Uint8Array(W * H), seen = new Uint8Array(W * H); for (let y = 4; y < H - 6; y++) for (let x = 5; x < W - 9; x++) { let ok = true; for (let v = 0; v < 3 && ok; v++) for (let u = 0; u < 5 && ok; u++) if (cells[at(x + u, y + v)] !== 'path') ok = false; if (ok) for (let v = 0; v < 3; v++) keep.fill(1, at(x, y + v), at(x + 5, y + v)); }
      const mine = (i) => cells[i] === 'path' && (own[i] < 0 || places[own[i]].p.plain); for (let i = 0; i < W * H; i++) { if (seen[i] || !keep[i] || !mine(i)) continue; const l = [i]; seen[i] = 1; for (const k of l) for (const d of [1, -1, W, -W]) if (!seen[k + d] && keep[k + d] && mine(k + d)) { seen[k + d] = 1; l.push(k + d); } if (l.length < 100) for (const k of l) keep[k] = 0; }
      for (let i = 0; i < W * H; i++) if (mine(i) && !keep[i]) cells[i] = 'floor'; }
    // stands: in the middle of a room, on paving of its own, or by the wall of it: about one plain room in five, more often further down, and in some features (always where `lit` says so)
    A.stands = []; const stand = (x, y) => { if (near(x, y, (i) => A.solid(cells[i]) || used[i] === 2 || cells[i] === 'water')) return false; near(x, y, (i) => { used[i] = 2; });   /* 2: nothing else is stood on it */ A.stands.push({ x, y }); return true; };
    for (const q of places) { const F = floorAt(A, q.y); if (q.kind === 'feature' && q.marks.length) { if (q.p.lit || r() < 0.35) { let ok = stand(q.marks[0].x, q.marks[0].y); for (let k = 0; k < 200 && !ok && q.p.lit; k++) ok = cells[at(q.x + 1 + k % (q.w - 2), q.y + q.h - 2 - Math.floor(k / (q.w - 2)))] === 'floor' && stand(q.x + 1 + k % (q.w - 2), q.y + q.h - 2 - Math.floor(k / (q.w - 2))); } } else if (q.kind === 'room' && r() < [0.24, 0.26, 0.42][F]) { const x = Math.round(q.cx), y = Math.round(q.cy); let bare = true; for (let v = -2; v <= 2; v++) for (let u = -5; u <= 5; u++) if (cells[at(x + u, y + v)] !== 'floor' || own[at(x + u, y + v)] !== q.n) bare = false; if (bare && stand(x, y)) { for (let v = -2; v <= 2; v++) for (let u = -5; u <= 5; u++) cells[at(x + u, y + v)] = Math.abs(v) === 2 || Math.abs(u) === 5 ? 'kerb' : 'pave'; continue; } for (let k = 0; k < 30; k++) { const x = q.x + 1 + Math.floor(r() * (q.w - 2)), y = q.y + 1 + Math.floor(r() * (q.h - 2)); if (own[at(x, y)] === q.n && [2, -2].some((d) => cells[at(x, y + d)] === 'wall') && stand(x, y)) break; } } }
  }

  // ================================================================ the look: every cell in the dress of its floor. Nothing that can be walked into, or can't, is changed
  function finish(A) {
    const { W, H, cells, arts, own } = A, was = A.was = cells.slice(), wall = (x, y) => x < 0 || y < 0 || x >= W || y >= H || was[y * W + x] === 'wall'; A.roots = A.noise(21, 9); A.damp = A.noise(22, 22); A.under = new Map(); const extra = new Set(['floor', 'glass', 'spill', 'ash', 'bars', 'silt']);
    const put = (F, name, t) => { const k = '~' + F + name; if (!arts[k]) arts[k] = t; return k; }, number = (n, s) => (n < 0 ? 0 : Math.floor(hash(n, A.seed, s) * 60));
    // the ground at a cell, called k; dark: it lies in the shadow of the wall above it
    const lay = (x, y, k, F, dark) => { const i = y * W + x, n = own[i], q = n >= 0 && A.places[n], g = FLOORS[F].ground[k === 'board' ? 'path' : k] || (k === 'board' ? OLD.ground.path : tiles[k]); let [key, t] = typeof g === 'function' ? g(x, y, number(n, 0), !!(q && q.p && q.p.plain), A, i, k) : ['', g]; key = k + ':' + key;
      if (dark) { key += '!'; t = Object.assign({}, t, { color: t.color.map((c) => mul(c, 0.6)), bg: t.bg.map((c) => mul(c, 0.55)) }); } return put(F, key, t); };
    const run = (i, d, k) => { let n = 0; while (was[i - d * (n + 1)] === k) n++; return n; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, k = was[i]; if (k === 'wall') continue; const F = floorAt(A, y), dark = wall(x, y - 1), t = arts[k] || tiles[k];
      if (SOFT.has(k)) cells[i] = lay(x, y, k, F, dark);
      else if (k === 'box') { const u = run(i, 1, 'box') % 5, v = run(i, W, 'box') % 2; cells[i] = put(F, 'box' + u + v, Object.assign({}, tiles.box, u === 4 ? { glyphs: '│', color: ['#6a5032'], bg: ['#1c140c'] } : { glyphs: (v ? '└──┘' : '┌╳╳┐')[u], color: [v ? '#a07c50' : '#c89c66'], bg: [v ? '#2e2114' : '#4a3620'] })); }
      else if (k === 'coal') { let d = 0, e = 0; while (d < 6 && was[i + W * (d + 1)] === 'coal') d++; while (e < 3 && was[i - e - 1] === 'coal' && was[i + e + 1] === 'coal') e++; const h = hash(x, y, 14), up = Math.min(d, e * 2), g = !up ? '▴' : h > 0.95 ? '◆' : h > 0.6 ? '▞' : h > 0.3 ? '▚' : ' '; cells[i] = put(F, 'coal' + up + g, Object.assign({}, tiles.coal, { glyphs: g.replace(' ', '\u00a0'), color: [g === '◆' ? '#b4b2c8' : mul('#34323e', 0.8 + up * 0.09)], bg: [mul('#141319', 0.7 + up * 0.14)] })); }   // a black heap, lighter towards the top of it
      else if (k === 'sheet') { const u = mod(x, 10), v = was[i - W] !== 'sheet' ? 0 : 1, c = Math.floor(hash(Math.floor(x / 10), y - v, 15) * 3), g = u === 9 ? '▐' : v ? (u % 3 === 1 ? '┊' : '▁') : u % 3 === 1 ? '╵' : '▔'; cells[i] = put(F, 'sheet' + v + c + g, Object.assign({}, tiles.sheet, { glyphs: g, color: [u === 9 ? '#3a3548' : v ? '#7a7690' : '#e8e4f0'], bg: [mul(['#b4b0c4', '#a8a2ba', '#b8b0b4'][c], v ? 0.82 : 1)] })); }   // one sheet after another, with a fold every so often
      if (t && t.on && SOFT.has(t.on)) { const u = lay(x, y, t.on, F, dark), b = arts[u].bg[0]; cells[i] = put(F, k + '@' + b, Object.assign({}, t, { bg: [b] })); }   // a drawing with no ground of its own stands on this floor's
      if (t && OVER.has(t.name)) arts[cells[i]].air = true;
      if (t && MOVES.has(t.name)) { const g = lay(x, y, 'floor', F, dark); A.under.set(i, g); extra.add(g); }
    }
    // a wall: its front, lit at the top, with a post either side of every opening; then its top, which shows as a band all the way round a room. A straight wall is all built of one thing
    const TOP = ['the top of a wall', 'Solid ground, where nobody has dug.'], edge = (c, bg, g) => T('#', g, c, bg, ...TOP), foot = new Map();
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
      if (was[y * W + x] !== 'wall') continue; let e = y; while (e + 1 < H && was[(e + 1) * W + x] === 'wall') e++; const open = e + 1 < H, f = open ? Math.min(3, Math.max(1, e - y)) : 0, l = foot.get(e), n = !open ? 0 : l && l.x === x - 1 ? l.n : number(own[(e + 1) * W + x], 7); if (open) foot.set(e, { x, n });
      const gap = (d) => !wall(x + d, e) && !wall(x + d, e - f), post = open && f > 1 && ([-2, -1, 1, 2].some(gap) || gap(-3) && gap(3));   // open the whole height of the wall: a step in a curved one is no opening
      for (let Y = y; Y <= e; Y++) { const F = floorAt(A, Y), D = FLOORS[F], d = e - Y + 1, side = !wall(x - 1, Y) || !wall(x + 1, Y) || !wall(x - 2, Y) || !wall(x + 2, Y); let key, t;
        if (d <= f) { [key, t] = post ? ['post' + d + (d === f), T('#', d === f ? '▀' : ' ', D.jamb[0], mul(D.jamb[1], FOOT[d]), D.jamb[2], D.jamb[3])] : D.front(x, d, f, n, A); key = 'front' + key; } else if (open && d === f + 1) [key, t] = ['cope', T('#', '▔', D.cope[0], D.cope[1], ...TOP)];
        else if (Y === y && Y > 0) [key, t] = ['lip', edge(D.side[0], D.side[1], '▔')]; else if (side) { const g = !wall(x - 1, Y) ? '▏' : !wall(x + 1, Y) ? '▕' : ' '; [key, t] = ['side' + g, edge(D.side[0], D.side[1], g)]; }
        else { const s = hash(x, Y, 11) > 0.93; [key, t] = ['mass' + s, edge(D.mass[1], D.mass[0], s ? '·' : ' ')]; } cells[Y * W + x] = put(F, key, t); }
      y = e;
    }
    A.extra = [...extra]; if (!A.stands) return;
    // no stand on top of anything; where there is always one (`lit`), it moves over instead
    const taken = [...A.chests, ...A.finds, ...A.targets, ...A.foes, ...(A.out ? [A.out] : []), A.spawn], clear = (x, y) => A.reach[y * W + x] && !taken.some((c) => Math.abs(c.x - x) < 3 && Math.abs(c.y - y) < 2); A.stands = A.stands.filter((c) => clear(c.x, c.y));
    for (const q of A.places) if (q.p.lit && !A.stands.some((c) => own[c.y * W + c.x] === q.n)) find: for (let y = q.y + q.h - 2; y > q.y; y--) for (let x = q.x + 2; x < q.x + q.w - 2; x++) { let ok = clear(x, y); for (let v = -1; v <= 1 && ok; v++) for (let u = -2; u <= 2 && ok; u++) { const i = (y + v) * W + x + u; if (was[i] !== 'floor' || A.used[i] === 2) ok = false; } if (ok) { A.stands.push({ x, y }); break find; } }
  }

  const T1 = FAR.theme({ key: 'cellars', name: 'the far cellars', after: 'twLichDead', tiles, straight: true, room, stairs, steps, put: 3.7, dress, scatter, finish, features, spots, passages, size: [640, 220], bigs: [1, 6], tall: { rooms: [1, 3], run: [80, 190], half: [13, 20, 28.5] }, share: 0.57,
    floors: [{ name: 'the house cellars', ambient: 0.5, hard: 0.92, says: 'You\'re in the house cellars.' }, { name: 'the bone cellars', ambient: 0.36, hard: 1, says: 'You\'re in the bone cellars, and there\'s less light down here.' }, { name: 'the old cellars', ambient: 0.24, hard: 1.1, says: 'You\'re in the old cellars, as deep as it goes.' }],
    ones: Array.from({ length: 12 }, (_, k) => plain('cellarplain' + k, 31, 13)) });
  T1.sheet = null;
})();
