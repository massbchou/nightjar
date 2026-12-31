// The highlands (68): the giant with your face, and the house he lives in (zone tw_giants1, "the house").
// He is drawn out of what the player is wearing (HIGH.look): hat, coat, legs, gloves, boots, the kind of weapon, the lantern.
// Four sizes, 24 x 13, 12 x 7, 6 x 4 and one letter. The curl on his forehead is an @ at every size, and at the last one it
// is all that's left of him.
(function () {
  const W = G.world, H = G.high, rgb = W.rgb;

  // ---------------------------------------------------------------- what you have on, as he wears it
  const SKIN = '#e6c3a0', HAIR = '#9a6a42', def = (sl) => { const id = G.state.equip[sl]; return id ? G.item(id) : null; };
  const colorOf = (sl, bare) => { const d = def(sl); return (d && d.color) || bare; };
  // three shapes of weapon, not one for each item: near, two-handed, long
  H.weaponKind = (d = def('weapon')) => (!d ? 'near' : d.twoHanded ? 'two' : d.ability === 'line' || d.ability === 'reach' ? 'long' : 'near');
  H.look = () => ({
    hat: G.state.equip.head, hatC: colorOf('head', HAIR), coat: colorOf('armor', '#7a86a8'), legs: colorOf('legs', '#5a5a72'), hands: colorOf('hands', SKIN), feet: colorOf('feet', '#6a5040'),
    blade: colorOf('weapon', '#c8ccd8'), kind: H.weaponKind(), lamp: colorOf('lantern', null), off: G.state.equip.offhand, offC: colorOf('offhand', null),
  });
  // Your hat, his size. Rows that go on top of the head, over his first row; `mid` is the column of the middle of his head.
  const HATS = {
    colander: [['    .-=====-.    ', '  .\' o o o o \'.  ', '_/ o o o o o o \\_', '\'---------------\''], ['  .---.  ', ' / o o \\ ', '\'-------\'']],
    divinghelm: [['     .-"""-.     ', '   .\'  ___  \'.   ', '  (| ( o_o ) |)  '], ['  .-"-.  ', ' (|(o)|) ']],
    minerhelm: [['      _(*)_      ', '   .-\'     \'-.   ', '__/___________\\__'], ['  _(*)_  ', '_/_____\\_']],
    strawhat: [['     .~~~~~.     ', '    /xxxxxxx\\    ', '~~~\'=========\'~~~'], ['  .~~~.  ', '~\'=====\'~']],
    bobblehat: [['       (o)       ', '    .-\'::::\'-.   ', '   /::::::::::\\  '], ['   (o)   ', '  /:::\\  ']],
    fennickhat: [['     _______     ', '    |       |    ', ' ___|=======|___ '], ['   ___   ', ' _|===|_ ']],
    twcrown: [['    \\ | | | /    ', '   %%%%%%%%%%%   '], ['  \\ | /  ', ' %%%%%%% ']],
    nagahat: [['    \\\\  |  //    ', '     \\\\ | //     ', '   <=========>   '], ['  \\ | /  ', ' <=====> ']],
    goggles: [['   .-=======-.   '], [' .-===-. ']],
    eartrumpet: [['              .==', '           .=\'   '], ['       .=']],
  };
  const PLAINHAT = [['    .-------.    ', ' __/_________\\__ '], ['  .---.  ', '_/_____\\_']];

  // ---------------------------------------------------------------- him. `rows`: what each row of the drawing belongs to:
  // h hair, f face, c coat, b belt, l legs, s boots. `mid`: the middle of his head; `foot`: how many rows of him are floor
  const ART = {
    1: {
      stand: { mid: 12, art: [
        '       .-~"@"~-.        ',
        '     .\'         \'.      ',
        '    /   __   __   \\     ',
        '   |   (o ) (o )   |    ',
        '   |      ..       |    ',
        '    \\    \\___/    /     ',
        '  .--\'-._     _.-\'--.   ',
        ' /  |    \'---\'    |  \\  ',
        '|   |  o   ::   o |   | ',
        '|   |  _   ::   _ |   | ',
        '(_/)|_____[##]____|(\\_) ',
        '    |      ||      |    ',
        '   (_______)(_______)   '], rows: 'hhffffccccbls' },
      back: { mid: 12, art: [   // the arm goes back
        '       .-~"@"~-.     __ ',
        '     .\'         \'.  (  )',
        '    /   \\_   _/   \\ /  /',
        '   |   (o ) (o )   |  / ',
        '   |      ..       | /  ',
        '    \\    .___.    / /   ',
        '  .--\'-._     _.-\' /    ',
        ' /  |    \'---\'    |     ',
        '|   |  o   ::   o |     ',
        '|   |  _   ::   _ |     ',
        '(_/)|_____[##]____|     ',
        '    /      /\\      \\    ',
        '   (______)  (______)   '], rows: 'hhffffccccbls' },
      peer: { mid: 11, art: [   // down on his hands and knees, one cheek nearly on the floor
        '                      ___________         ',
        '                 _.-~\'           \'-._     ',
        '     .-~"@"~-. .\'                    \'.   ',
        '   .\'         \'.                       \\  ',
        '  /  ___   ___  \\                       | ',
        ' |  ( o ) ( o )  |______________________| ',
        ' |       ..      |   |      |    |       |',
        '  \\     .__.    /\'--.|      |    |       |',
        '   \'-._______.-\'(____)      (____)(______)'], rows: 'cchhfffff', body: 16, low: [[5, 'b'], [6, 'l'], [7, 'l'], [8, 's']] },
      bag: { mid: 12, art: [    // on his round: the bag held open, and a look inside it
        '       .-~"@"~-.        ',
        '     .\'         \'.      ',
        '    /             \\     ',
        '   |   (_o) (_o)   |    ',
        '   |      ..       |    ',
        '    \\     --      /     ',
        '  .--\'-._     _.-\'--.   ',
        ' /  |.-----------.|  \\  ',
        '(_/)(             )(\\_) ',
        '    |\\  $       $ /|    ',
        '    | \'._________.\'|    ',
        '    |      ||      |    ',
        '   (_______)(_______)   '], rows: 'hhffffcwwwwls' },
    },
    2: {
      stand: { mid: 5, art: [
        '  .-"@"-.   ',
        ' /  _ _  \\  ',
        ' | (o)(o)|  ',
        '  \\ \\__//   ',
        '.-\'|::::|\'-.',
        '(_)|_[]_|(_)',
        '  (__)(__)  '], rows: 'hfffcbs' },
      bend: { mid: 4, art: [    // among the chair legs with you, bending
        '            ',
        '      .-~~-.',
        ' .-"@"-.   |',
        '/  _ _  \\  |',
        '| (o)(o)|_/ ',
        ' \\_.__._/|| ',
        '  (_)  (__) '], rows: ' chfffs', body: 8, low: [[2, 'c'], [3, 'c'], [4, 'c'], [5, 'l']] },
    },
    3: {
      stand: { mid: 2, art: [' .@-. ', '( oo )', '/[##]\\', ' /  \\ '], rows: 'hfcl' },
      crouch: { mid: 2, art: ['      ', ' .@-. ', '( oo )', '/_\\/_\\'], rows: ' hfl' },
    },
    4: { stand: { mid: 0, art: ['@'], rows: 'h' } },
  };
  const GLOVE = { '(': 1, ')': 1, _: 1, '/': 1, '\\': 1 };
  const shade = {}; const dark = (c, k) => { const key = c + k; if (shade[key]) return shade[key]; const q = rgb(c); return (shade[key] = W.hex(q[0] * k, q[1] * k, q[2] * k)); };

  // one drawing of him: { sprite, spriteAnchor (between his feet), spriteColor, spriteBg }. size 1 to 4, a pose, and a look
  const cache = new Map();
  // drawn facing right; `flip` turns him round (the peer looks left as drawn, and flipped he looks right)
  const TURN = { '(': ')', ')': '(', '/': '\\', '\\': '/', '<': '>', '>': '<', '[': ']', ']': '[', '{': '}', '}': '{' };
  const turned = (d) => { const last = d.w - 1, bg = d.spriteBg; return Object.assign({}, d, { sprite: d.sprite.map((r) => Array.from(r).reverse().map((c) => TURN[c] || c).join('')), spriteAnchor: { x: last - d.spriteAnchor.x, y: d.spriteAnchor.y }, spriteColor: (c, i, j) => d.spriteColor(c, last - i, j), spriteBg: bg && ((c, i, j) => bg(c, last - i, j)) }); };
  H.draw = (size, pose, look, flip) => {
    const key = size + pose + (flip ? '<' : '') + JSON.stringify(look); if (cache.has(key)) return cache.get(key);
    if (flip) { const f = turned(H.draw(size, pose, look)); cache.set(key, f); return f; }
    const A = ART[size][pose], hats = size <= 2 ? (look.hat ? HATS[look.hat] || PLAINHAT : null) : null, hat = hats ? hats[size - 1] : [], topRow = A.rows.indexOf('h');
    const w = A.art[0].length, over = Math.max(0, hat.length - topRow - (size === 1 ? 1 : 0));   // a hat covers his hair, and stands up over it
    const rows = [], who = [];
    for (let k = 0; k < over; k++) { rows.push(' '.repeat(w)); who.push(new Array(w).fill(' ')); }
    A.art.forEach((r, j) => { rows.push(r); who.push(Array.from(r).map((c, i) => { if (A.body != null && i > A.body) { const lo = A.low.find((q) => q[0] === j); return lo ? lo[1] : 'c'; } return A.rows[j]; })); });
    // gloves: the two bracketed fists at the ends of a belt row, and either side of a bag
    who.forEach((r, j) => { const line = rows[j]; if (size === 1 && pose !== 'peer' && /^\(_\/\)/.test(line)) for (let i = 0; i < w; i++) if ((i < 4 || i > 18) && GLOVE[line[i]]) r[i] = 'g'; if (size === 2 && pose === 'stand' && line[0] === '(') for (let i = 0; i < w; i++) if (i < 3 || i > 8) r[i] = 'g'; if (pose === 'back' && j - over < 3) for (let i = 20; i < w; i++) r[i] = 'g'; else if (pose === 'back' && j - over < 7) for (let i = 19; i < w; i++) if (line[i] !== ' ') r[i] = 'c'; });
    if (hat.length) {
      const from = over + topRow + (size === 1 ? 1 : 0) - hat.length, x0 = A.mid - (hat[0].length >> 1);
      hat.forEach((r, j) => { const y = from + j; if (y < 0) return; const line = Array.from(rows[y]); Array.from(r).forEach((c, i) => { const x = x0 + i; if (x < 0 || x >= w) return; if (c !== ' ' || (r.slice(0, i).trim() && r.slice(i).trim())) { line[x] = c; who[y][x] = 'H'; } }); rows[y] = line.join(''); });
      const fr = over + topRow + (size === 1 ? 1 : 0), l = Array.from(rows[fr]); if (!rows.some((r, j) => j >= fr && r.includes('@'))) { l[A.mid] = '@'; for (const d of [-2, -1, 1, 2]) if (l[A.mid + d] === ' ') l[A.mid + d] = '"'; rows[fr] = l.join(''); }   // the curl comes out from under it
    }
    if (size < 4) rows.forEach((q, j) => { rows[j] = q.replace(/@/g, '~'); });   // an @ on a big one read as a second person standing there; it's an @ only once he's near your own size
    const C = { h: HAIR, H: look.hatC, f: SKIN, c: look.coat, b: '#8a6a48', g: look.hands, l: look.legs, s: look.feet, w: '#b89a68' };
    const lamp = look.lamp || '#ffd070';
    const at = (i, j) => (who[j] && who[j][i]) || 'c';
    const out = {
      sprite: rows, spriteAnchor: { x: size === 1 && pose === 'peer' ? 11 : w >> 1, y: rows.length - 1 }, w, h: rows.length,
      spriteColor: (c, i, j) => { const p = at(i, j); if (c === '@' && p !== 'H') return size < 3 ? '#d8a070' : '#ffffff';   // on the big ones it's a curl of hair; only at your own size is it you
        if (p === 'f') return c === 'o' ? '#ffffff' : SKIN; if (c === '$') return '#ffd070'; if (p === 'b' && (c === '#' || c === '[' || c === ']')) return lamp; return C[p] || '#c8c8c8'; },
      spriteBg: size === 4 ? null : (c, i, j) => { const p = at(i, j); return dark(C[p] || '#808080', p === 'f' ? 0.4 : p === 'h' || p === 'H' ? 0.3 : 0.32); },
    };
    cache.set(key, out); return out;
  };
  // what he has in his hand, by itself, so that it can swing. Anchored at the grip
  const BLADE = {
    1: { near: { art: ['  /\\  ', '  ||  ', '  ||  ', '  ||  ', '  ||  ', '  ||  ', '  ||  ', '  ||  ', '======', '  []  '], grip: [2, 9] },
      two: { art: [' .---###---. ', '/____###____\\', '     | |     ', '     | |     ', '     | |     ', '     | |     ', '     | |     ', '     | |     ', '     | |     ', '     | |     ', '     | |     ', '     |_|     '], grip: [6, 8] },
      long: { art: [' __ ', '/  |', '   |', '   |', '   |', '   |', '   |', '   |', '   |', '   |', '   |', '   |', '   |', '   |', '   |'], grip: [3, 11] } },
    2: { near: { art: [' | ', ' | ', ' | ', ' | ', '=+='], grip: [1, 4] }, two: { art: ['<##>', ' || ', ' || ', ' || ', ' || '], grip: [1, 3] }, long: { art: ['.', '|', '|', '|', '|', '|', '|'], grip: [0, 5] } },
    3: { near: { art: ['|', '|', '+'], grip: [0, 2] }, two: { art: ['T', '|', '|'], grip: [0, 2] }, long: { art: ['?', '|', '|', '|'], grip: [0, 3] } },
  };
  H.blade = (size, kind) => BLADE[size] && BLADE[size][kind];

  // a figure that stands there: `size`, `pose`, `look`. The fight's own creature and the ones on the cloud are both this
  G.registerEntityKind('highman', { layer: 3, defaults: { solid: false, glyph: '@', color: '#ffffff', name: 'a giant', size: 1, pose: 'stand', desc: 'A giant as big as a barn, with your face.' },
    init(e) { H.dress(e, e.size, e.pose); e.foot = e.y; if (e.armed) { e.arm = null; } },
    onTick(e, dt, z) { e.foot = e.y; if (e.armed && !e.arm && e.size < 4) arm(e, z); } });
  H.dress = (e, size, pose) => { e.size = size; e.pose = pose; const d = H.draw(size, pose, e.look || (e.look = H.look()), e.flip); e.sprite = d.sprite; e.spriteAnchor = d.spriteAnchor; e.spriteColor = d.spriteColor; e.spriteBg = d.spriteBg; e.glyph = size < 4 ? '_' : '@'; };   // the glyph shows where the drawing has a gap at its foot: between the boots
  const HAND = { 1: [12, -2], 2: [6, -1], 3: [3, -1] };
  function arm(e, z) {
    const b = H.blade(e.size, e.look.kind), at = HAND[e.size]; if (!b) return;
    e.arm = z.spawn({ kind: 'thing', id: e.id + '_arm', x: e.x + (e.flip ? -at[0] : at[0]), y: e.y + at[1], foot: e.y + 0.5, solid: false, sprite: b.art, spriteAnchor: { x: b.grip[0], y: b.grip[1] }, glyph: ' ', color: e.look.blade, name: 'his sword', desc: 'The same as yours, but so big that you could sleep in the scabbard.', spriteColor: (c) => (c === '=' || c === '[' || c === ']' ? '#c8a060' : e.look.blade) });
  }

  // ================================================================ the house: grandma's ground floor (js/content/house.js),
  // six times over, cell for cell. One cell of hers is S x S here, so "you know where the stairs are" is simply true.
  const S = 6, HW = 64 * S, HH = 22 * S; H.HOUSE = { S, w: HW, h: HH };
  const at6 = (x, y) => ({ x: x * S, y: y * S });
  const L = {}, mint = H.mint(L), K = G.mapkit.grid(HW, HH, ' ', 6868);
  // floorboards: four rows to a board, the length of a street, and a nail you could sit on
  const BOARDS = ['#2a1e16', '#261b14', '#2e2118'].map((bg, k) => mint({ tile: '_', glyphs: '   ·  ~    ', color: ['#6a4e36', '#5e4530'], bg: [bg], name: 'floorboards', desc: 'A floorboard as wide as a road.' }));
  const SEAM = mint({ tile: '_', glyph: '─', color: ['#4a3524', '#443022'], bg: ['#1c130e'], name: 'the gap between two boards', desc: 'The gap between two floorboards. There\'s a hairpin down there as long as a rake.' });
  const NAIL = mint({ tile: '_', glyph: '◘', color: ['#8a8078'], bg: ['#2a1e16'], name: 'a nail', desc: 'The head of a nail, worn flat.' });
  const DUSK = ['#120d0b', '#100b0a'];
  const UNDER = mint({ tile: '_', glyphs: '   ·  ~    ', color: ['#4a382a', '#42322a'], bg: DUSK, name: 'the floor, underneath', desc: 'The floor\'s dim and dusty under here.' });
  const board = (x, y) => { const n = Math.floor(y / 4), q = ((n * 37) % 61); return y % 4 === 3 ? SEAM : (x + q) % 62 === 0 && y % 4 === 1 ? NAIL : (x + q) % 62 === 1 ? SEAM : BOARDS[(n + Math.floor((x + q) / 62)) % 3]; };
  H.boardAt = board;   // the plain floor at a cell of the house, for what is broken and gone
  const WALL = mint({ tile: '#', glyphs: ' ', color: ['#5a4636'], bg: ['#17110d'], name: 'a wall', desc: 'A wall as thick as a castle\'s.' });
  const PAPER = ['  .:.  ', ' (:@:) ', "  ':'  ", '   |/  '].map((r) => Array.from(r).map((c) => mint({ tile: '#', glyph: c, color: [c === '@' ? '#d89aa8' : c === '|' || c === '/' ? '#7a9a72' : '#b08a90'], bg: ['#3a2c30'], opaque: true, name: 'the wallpaper', desc: 'The wallpaper has roses on it, each one wider than you can reach. It\'s the same as in grandma\'s front room.' })));
  const SKIRT = [mint({ tile: '#', glyph: '▀', color: ['#a89478'], bg: ['#6a5a46'], name: 'the skirting board', desc: 'The skirting board is taller than you are.' }), mint({ tile: '#', glyph: '▁', color: ['#54463a'], bg: ['#6a5a46'], name: 'the skirting board', desc: 'The skirting board is taller than you are.' })];
  // the plan, read off hers
  const plan = [   // a copy: house.js loads after this file. Checked against hers at boot
    '################################################################',
    '#ss__________#____________BBB_BBB_____________#________________#',
    '#s___________#____________kkkkkkk_____________#________________#',
    '#s___________#____________kkkkkkk_____________#________________#',
    '#_____hh_____#_________________________________________________#',
    '#_____hh_____#_________________________________________________#',
    '#_____hh_____#_________________________________________________#',
    '#_____hh_____#________________________________#________________#',
    '#_____hh_____#________________________________#________________#',
    '#_____hh______________________________________#________________#',
    '#_____hh______________________________________#________________#',
    '#_____hh_________________rrrrrrrrr____________#________________#',
    '#_____hh_____#__________rrrrrrrrrrr___________#######___########',
    '#_____hh_____#__________rrrrrrrrrrr___________#________________#',
    '#_____hh_____#__________rrrrrrrrrrr___________#________________#',
    '#_____hh_____#___________rrrrrrrrr____________#________________#',
    '#_____hh_____#________________________________#________________#',
    '#_____hh_____#________________________________#________________#',
    '#_____hh_____#________________________________#________________#',
    '#_____hh_____#________________________________#________________#',
    '#____mmmm____#________________________________#________________#',
    '######++########################################################',
  ];
  G.on('boot', () => { if (G.data.zones.house.map.join('\n') !== plan.join('\n')) throw new Error('[high] grandma\'s house has changed: copy its map into high-boss.js'); });
  const RUNNER = (x, y) => { const u = x - 36, edge = u < 1 || u > 10; return edge ? 'e' : (u + y * 2) % 8 < 2 ? 'z' : u > 3 && u < 8 ? 'p' : 'r'; };
  const RN = { e: mint({ tile: '_', glyph: '║', color: ['#c89858'], bg: ['#3e1e1c'], name: 'the hall runner', desc: 'The hall runner goes from the stairs to the front door, and it\'s about as long as the village.' }), z: mint({ tile: '_', glyph: '╳', color: ['#b06a50'], bg: ['#4a2422'], name: 'the hall runner', desc: 'The runner has a pattern you\'ve walked over ten thousand times.' }), p: mint({ tile: '_', glyphs: ' ·', color: ['#9a6a5c'], bg: ['#644038'], name: 'the hall runner', desc: 'The runner\'s worn pale down the middle.' }), r: mint({ tile: '_', glyphs: ' ·', color: ['#8a4a42'], bg: ['#4a2422'], name: 'the hall runner', desc: 'The runner\'s woven out of wool as thick as rope.' }) };
  const MAT = mint({ tile: '_', glyphs: '▒░', color: ['#4e4530', '#463e2a'], bg: ['#2a2418'], name: 'the doormat', desc: 'The doormat\'s bristles come up to your waist.' }), MATL = mint({ tile: '_', glyph: '█', color: ['#c8b070'], bg: ['#c8b070'], name: 'the doormat', desc: 'The doormat says WIPE, in letters so big that you can only read them from the stairs.' });
  const STEP = [mint({ tile: '#', opaque: false, glyph: '▄', color: ['#a07a52'], bg: ['#5a4028'], name: 'the stairs', desc: 'The stairs are all taller than you, and the third one still creaks.' }), mint({ tile: '#', opaque: false, glyphs: ' ', color: ['#7a5a3a'], bg: ['#3a2818'], name: 'the stairs', desc: 'The stairs are all taller than you, and the third one still creaks.' })];
  const HEARTH = mint({ tile: '_', glyphs: '  · ', color: ['#8a7c74'], bg: ['#3c3430', '#38302c'], name: 'the hearthstone', desc: 'A warm hearthstone, with room on it for a village.' }), HEDGE = mint({ tile: '_', glyph: '╬', color: ['#5a4e48'], bg: ['#302826'], name: 'the hearthstone', desc: 'A join in the hearthstone.' });
  const BRICK = [0, 1].map((k) => mint({ tile: '#', opaque: false, glyph: k ? '┬' : '─', color: ['#5a3e34'], bg: ['#6e4a3c', '#74503f', '#684538'], name: 'the chimney breast', desc: 'The chimney breast is made of bricks as long as a bed.' }));
  const SOOT = mint({ tile: '#', opaque: false, glyphs: ' ', color: ['#332a28'], bg: ['#0e0b0b'], name: 'the back of the fireplace', desc: 'The back of the fireplace is black, and it goes up a long way.' });
  const RUG = { x: 177, y: 81, rx: 33, ry: 15 }; H.RUG = RUG;
  const RGS = { a: ['#c86a5a', '#5a1f22', '∩'], b: ['#e0b070', '#6a2a26', '◆'], c: ['#a84a48', '#4c1a1e', '∪'], d: ['#d89080', '#6e2c2c', '~'], f: ['#b08a5a', '#2a1c16', '|'] };
  for (const k in RGS) RGS[k] = mint({ tile: '_', glyph: RGS[k][2], color: [RGS[k][0]], bg: [RGS[k][1]], name: 'the rug', desc: k === 'f' ? 'The fringe of the rug, long enough to plait.' : 'A round red rug the size of a pond. Every stitch in it is as big as your hand.' });
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const cx = (x / S) | 0, cy = (y / S) | 0, c = plan[cy][cx], u = x % S, v = y % S; let t;
    if (c === '#') t = WALL;
    else if (c === 's') t = STEP[v === 0 || v === 3 ? 0 : 1];
    else if (c === 'h') t = RN[RUNNER(x, y)];
    else if (c === 'm') t = MAT;
    else if (c === 'B') t = BRICK[(x + (y % 4 < 2 ? 0 : 4)) % 8 === 0 ? 1 : 0];
    else if (c === 'k') t = (x % 14 === 6 && y % 6 === 5) ? HEDGE : HEARTH;
    else t = board(x, y);
    K.set(x, y, t);
  }
  // the walls you see the front of: paper, and the skirting along the bottom of it
  const facing = []; for (let cx = 0; cx < 64; cx++) for (let cy = 0; cy < 21; cy++) if ('#B'.includes(plan[cy][cx]) && plan[cy][cx] === '#' && plan[cy + 1][cx] !== '#') facing.push([cx, cy]);
  for (const [cx, cy] of facing) for (let u = 0; u < S; u++) for (let v = 0; v < S; v++) { const x = cx * S + u, y = cy * S + v; K.set(x, y, v >= 4 ? SKIRT[v - 4] : PAPER[v % 4][x % 7]); }
  // WIPE
  ['█   █ ███ ████ ████', '█   █  █  █  █ █   ', '█ █ █  █  ████ ███ ', '██ ██  █  █    █   ', '█   █ ███ █    ████'].forEach((r, j) => Array.from(r).forEach((c, i) => { if (c === '█') K.set(32 + i, 121 + j, MATL); }));
  // the fireplace: the opening in the breast, and what's burning in it
  K.rect(168, 6, 185, 11, SOOT);
  // the rug
  for (let y = RUG.y - RUG.ry - 1; y <= RUG.y + RUG.ry + 1; y++) for (let x = RUG.x - RUG.rx - 3; x <= RUG.x + RUG.rx + 3; x++) { const d = Math.hypot((x - RUG.x) / RUG.rx, (y - RUG.y) / RUG.ry); if (d > 0.985) { if (d >= 1 && d < 1.06 && Math.abs(x - RUG.x) > RUG.rx * 0.8) K.set(x, y, RGS.f); continue; } const r = Math.floor(d * 11); K.set(x, y, r === 10 || r === 6 ? ((x + y) % 4 === 0 ? RGS.b : RGS.d) : r % 2 ? RGS.a : RGS.c); }
  // the skirting along the south wall is hollow: a passage one lane wide, and a hole into it behind where the table stands
  const HOLE = { x: 252, y: 126 }, PASS = { x0: 92, x1: 270, y: 128 }; H.HOLE = HOLE; H.PASS = PASS;
  const DUST = mint({ tile: '_', glyphs: '·.  , ', color: ['#7a6a58', '#6a5c4e'], bg: ['#1c1613'], name: 'behind the skirting', desc: 'A dusty passage with a big store of crumbs in it.' }), SLAT = mint({ tile: '^', glyph: '¦', color: ['#ffd890'], bg: ['#5a4426'], light: { radius: 1.4, color: '#ffc070', intensity: 0.8, flicker: 0.05 }, name: 'a crack in the boards', desc: 'There\'s light coming through the crack from outside.' });
  K.rect(PASS.x0, PASS.y, PASS.x1, PASS.y, DUST); for (let x = PASS.x0 + 6; x < PASS.x1; x += 13) K.set(x, PASS.y + 1, SLAT);
  const ARCH = mint({ tile: '#', glyph: '█', color: ['#0c0908'], bg: ['#0c0908'], name: 'a mousehole', desc: 'A mousehole.' });
  for (let y = HOLE.y; y < PASS.y; y++) K.rect(HOLE.x - 1, y, HOLE.x + 1, y, y === HOLE.y || y === HOLE.y + 1 ? DUST : DUST);

  // ---------------------------------------------------------------- what stands in it
  const E = [], put = (o) => { E.push(o); return o; };
  const solidRect = (x, y, w, h, t) => K.rect(x, y, x + w - 1, y + h - 1, t);
  // something with legs that you can walk in under: drawn from the front and above, `top` rows of top and `leg` rows of leg.
  // The ground under it is the same size as the top, `leg` rows further down, and dark. In there, or behind it, its top
  // is only a dotted line (kind highroof)
  function table(o) {
    const wood = mint({ tile: '^', glyph: '█', color: [o.legC || '#6a4a30'], bg: [o.legB || '#3a2618'], name: o.legName || 'a table leg', desc: o.legDesc || 'A table leg as thick as an oak.' }), rows = o.art.length, y0 = o.y + o.leg, g = { x: o.x + 1, y: y0, w: o.w - 2, h: rows - o.leg };
    K.rect(g.x, g.y + (o.bare || 0), g.x + g.w - 1, g.y + g.h - 1, UNDER);   // bare: rows at the back where the drawing is narrower than what stands there
    const lw = o.legW || 3; for (const lx of o.middle ? [o.x + o.middle] : [o.x + 1, o.x + o.w - 1 - lw]) { solidRect(lx, o.y + rows - 2, lw, 2, wood); if (o.back !== false) solidRect(lx, y0, lw, 2, wood); }
    put({ kind: 'highroof', id: o.id, x: o.x, y: o.y, foot: o.y + rows - 1, art: o.art, paint: o.paint, bg: o.bg, under: g, legRow: rows - o.leg, name: o.name, desc: o.desc, color: o.color }); return g;
  }
  H.under = [];
  // THE TABLE. A plate, a cup that would hold a pond, and the edge of it a cliff
  const TW = 48; const top = (() => {
    const r = []; r.push('.' + '-'.repeat(TW - 2) + '.'); for (let j = 1; j < 15; j++) r.push((j < 14 ? '/' : '|').replace('/', '|') + Array.from({ length: TW - 2 }, (_, i) => ((i * 7 + j * 23) % 41 === 0 ? '~' : (i * 5 + j * 11) % 53 === 0 ? '-' : ' ')).join('') + '|'); r.push('|' + '_'.repeat(TW - 2) + '|');
    r.push('\'' + '='.repeat(TW - 2) + '\''); for (let j = 0; j < 5; j++) r.push(' |#|' + ' '.repeat(TW - 8) + '|#| ');
    const lay = (x, y, a) => a.forEach((row, j) => { const line = Array.from(r[y + j]); Array.from(row).forEach((c, i) => { if (c !== ' ') line[x + i] = c === '`' ? ' ' : c; }); r[y + j] = line.join(''); });
    lay(6, 3, ['     _________', '   .\'````````\'.', '  (```.-""-.```)', '  (``(_()___)``)', '   \'.________.\'']);          // a plate, and what's left of a biscuit
    lay(27, 2, ['  .~~~~~~~~.', '  |\\______/|==.', '  |````````|``)', '  |````````|=\'', '   \\______/', ' (__________)']);   // the cup
    lay(24, 10, ['(__)==============--']);                                                                                  // a teaspoon's place, and one teaspoon
    return r;
  })();
  H.TABLE = table({ id: 'high_table', x: 214, y: 46, w: TW, leg: 5, art: top, color: '#a8784c', bg: '#4a3020', paint: (c, i, j) => (j === 16 ? '#7a5434' : j > 16 ? '#8a6040' : j >= 2 && j <= 8 && ((i >= 8 && i <= 22) || (i >= 27 && i <= 41)) && c !== '~' ? (i < 23 ? (c === '"' || (j === 5 && i > 10 && i < 20) || (j === 6 && '_()'.includes(c) && i > 10 && i < 20) ? '#d8a860' : '#d8d4e0') : '#c8d8e8') : j === 10 && i >= 24 && i <= 43 ? '#e0e0ea' : c === '~' && j < 5 ? '#e8d8c8' : '#8a6040'), name: 'the table', desc: 'The table\'s as high as a roof, and there\'s a dirty cup on top of it.' });
  // THE ARMCHAIR
  const CW = 34, inn = (l, mid, r) => { const w = CW - l.length - r.length, a = Math.floor((w - mid.length) / 2); return l + ' '.repeat(a) + mid + ' '.repeat(w - a - mid.length) + r; };
  const chairArt = [
    inn('       .', '------------------', '.       '), inn('     .\'', '', '\'.     '), inn('    /', '.  \'    .    \'   .', '\\    '), inn('   |', 'o      o      o', '|   '), inn('   |', '\'    .     .    \'', '|   '), inn('   |', 'o      o      o', '|   '),
    inn('.----+.', '\'     .    \'', '.+----.'), inn('(     )', '____________________', '(     )'), inn('|\'---\'|', '.-~~~~~~~~~~~~~~-.', '|\'---\'|'), inn('|  .  |', '(                )', '|  .  |'), inn('|     |', '\'-.__________.-\'', '|     |'), inn('|  \'  |', '====================', '|  \'  |'), inn('|_____|', '\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/', '|_____|'),
    inn(' |##|', '', '|##| '), inn(' |##|', '', '|##| ')];
  if (chairArt.some((r) => r.length !== CW)) throw new Error('[high] the armchair is crooked');
  H.CHAIR = table({ id: 'high_chair', x: 160, y: 29, w: CW, leg: 2, legW: 4, back: false, bare: 5, art: chairArt, color: '#a86a4a', bg: '#4c2a22', legName: 'a foot of the armchair', legDesc: 'One of the armchair\'s feet, with a brass wheel that hasn\'t turned in years.', paint: (c, i, j) => (j >= 13 ? '#7a5434' : c === 'o' ? '#e0b070' : j === 9 && c === '~' ? '#c8b0e0' : j === 12 && (c === '\\' || c === '/') ? '#d0a868' : '#c07a58'), name: 'the armchair', desc: 'The armchair has been pulled up to the fire. It\'s empty, and there\'s a dip in the cushion the size of a boat.' });
  // the side table, with a cup of tea that went cold
  table({ id: 'high_teatable', x: 141, y: 32, w: 16, leg: 3, legW: 4, middle: 6, back: false, art: ['  .----------.  ', ' /   .~~~.    \\ ', '|    |___|)    |', ' \\  (_____)   / ', '  \'----------\'  ', '      |##|      ', '      |##|      ', '    _/____\\_    '], color: '#9a7450', bg: '#3e2a1c', legName: 'a claw foot', paint: (c, i, j) => (j > 0 && j < 4 && i > 3 && i < 11 ? '#c8d8e8' : '#9a7450'), name: 'the side table', desc: 'A little round table with a cup of cold tea on it.' });
  // solid things: one drawing each, all of it in the way
  const block = (id, x, y, art, color, bg, name, desc, paint, more) => put(Object.assign({ kind: 'highblock', id, x, y, sprite: art, spriteAnchor: { x: 0, y: 0 }, foot: y + art.length - 1, color, spriteBg: bg, spriteColor: paint || null, name, desc }, more));
  block('high_shelf', 88, 4, ['.' + '-'.repeat(28) + '.', '| B B W C O N D T J F O L ┌─┐|', '| I I E O F   H H A O A A │ ││', '| R R T O     E E M U R M └─┘|', '| D D   K W N     S R G P S  |', '| S S 2     I C P         S  |', '|' + '='.repeat(28) + '|', '| P R E S E R V E S , V O L 9|', '| ▌▌▐ ▌▐▐ ▌▌▌ ▐▌ ▌▌▐ ▌▐▐▌ ▌▌ |', '| ▌▌▐ ▌▐▐ ▌▌▌ ▐▌ ▌▌▐ ▌▐▐▌ ▌▌ |', '\'' + '-'.repeat(28) + '\''], '#a8845a', '#2e2016', 'the bookshelf', 'The bookshelf\'s full of enormous books. The nearest two are "Birds of the Night Sky" and "Birds of the Night Sky, Volume Two (Bigger Birds)".', (c, i, j) => (j && j < 6 ? ['#d8b070', '#a8c088', '#c88a7a', '#8aa8c8'][(i >> 1) % 4] : '#9a7450'));
  block('high_clock', 206, 0, ['      /\\      ', '    .\'##\'.    ', '  .\' .--. \'.  ', ' /___|()|___\\ ', ' |  .----.  | ', ' | / 12   \\ | ', ' ||9  \\   3|| ', ' | \\__6\\__/ | ', ' \'----------\' ', '    |  | |    ', '    |  O |    ', '   (_)   |    ', '        (_)   '], '#b08a5a', '#33241a', 'the cuckoo clock', 'The cuckoo clock has a little door at the top, with hinges big enough for a drawbridge.', (c, i, j) => (j > 3 && j < 8 && i > 2 && i < 11 ? '#e8dcc0' : j > 8 ? '#c8a060' : '#b08a5a'));
  block('high_photo', 134, 0, ['.============.', '| .-.   .--. |', '| (")  (:::) |', '| /|\\__/\'--\' |', '\'============\''], '#d9a441', '#2a241c', 'a photograph', 'A photograph of grandpa on a mountain when he was much younger, holding up a jar. The giant has drawn a beard on him.', (c, i, j) => (j && j < 4 && i > 1 && i < 12 ? (i > 6 ? '#fff0c0' : '#c8c0b8') : '#d9a441'));
  // the mantelpiece runs over the fire, with the card on it
  block('high_mantel', 153, 1, ['   ||           .--------.            ||     ', '   ||    __     | to you |      _     ||     ', '  (##)  (__)    |  ~~~~  |     (_)   (##)    ', '================\'--------\'==================='.slice(0, 45)], '#c8b090', '#3c2c24', 'the mantelpiece', 'The mantelpiece has two candlesticks on it, a button, a thimble and a card.', (c, i, j) => (j < 4 && i > 15 && i < 26 ? '#fff4d8' : c === '|' ? '#f0e8d0' : '#c8a070'));
  // the fire
  put({ kind: 'highfire', id: 'high_fire', x: 177, y: 11, name: 'the fire', desc: 'A log fire. One of the logs has a knot in it that looks like a door-knocker.' });
  // the fender: brass, up to your chin. The way in is at the two ends
  block('high_fender', 158, 24, ['(o)' + '=====o'.repeat(5) + '====(o)', ' " ' + '"   " '.repeat(5) + '    " '], '#e0b050', '#3c2e18', 'the fender', 'A brass fender, polished until you can see yourself in it.');
  block('high_yarn', 194, 38, ['    .-""""-.     ', '  .\'//////\\\\\'.   ', ' /(((////)))) \\  ', ' \\ \\\\\\\\((((/// / ', '  \'.________.\'~~~', '              ~~ '], '#d88aaa', '#4a2434', 'a ball of wool', 'The wool\'s rolled into a ball as big as a cottage. The end of it goes off under the armchair.', null);
  // the hall: hooks, the umbrella stand, grandpa's boots by the door
  block('high_brolly', 66, 104, ['   ___  _     ', '  (   )( )  | ', '   \\ /  |   | ', ' .--V---V---+.', ' |  ~  ~  ~  |', ' |  ~  ~  ~  |', ' |   ~  ~  ~ |', ' |  ~  ~  ~  |', ' \'-----------\''], '#7a8a9a', '#242c34', 'the umbrella stand', 'The umbrella stand has a space in it, about where grandma keeps her big black one.');
  block('high_boots', 55, 117, ['  ____  ____   ', ' |    ||    |  ', ' |  ==||  ==|  ', ' |    \\|    \\_ ', ' |      \\     \\', ' \'-------\'-----\''], '#a07a5a', '#36261a', 'grandpa\'s boots', 'Grandpa\'s boots. They\'re so muddy that there\'s a tree growing on them.');
  block('high_hooks', 2, 84, ['|o====.  ', '|    / \\ ', '|   /   \\', '|  | ~~~ |', '|  |     |', '|  | ~~~ |', '|o=|     |', '|  | ~~~ |', '|   \\___/ '], '#8a6a58', '#30221e', 'coat hooks', 'A coat and a scarf, hanging on the coat hooks. The village hall would fit in one of the pockets.');
  // the kitchen
  block('high_stove', 322, 4, ['.--------------------------.', '|  (__)  (__)      .-==-.  |', '|==================\\____/==|', '| .----------------------. |', '| |  o    o    o    o    | |', '| | .------------------. | |', '| | |   ,  \'   .  , \'  | | |', '| | |  .  :  ,  .   :  | | |', '| | \'------------------\' | |', '| \'----------------------\' |', '\'--------------------------\''], '#8a8a96', '#1e1e24', 'the stove', 'A black iron stove with a kettle on top and something still going round in the oven.', (c, i, j) => (j > 5 && j < 8 && i > 4 && i < 23 ? '#ff8a40' : '#9a9aa8'));
  block('high_sink', 356, 6, ['        __      ', '       /  \\     ', '  .---|----\'--. ', '  |   \'       | ', '  | (_______) | ', '  \\           / ', '   \'-._____.-\'  ', '      |   |     ', '      |   |     '], '#a8bcc8', '#26323a', 'the sink', 'The tap over the sink is dripping. Every drop would fill a bath, and it all goes down the plughole and out through the cloud.');
  block('high_cupboard', 286, 4, ['.------------------.', '|  .-----..-----.  |', '|  |     ||     |  |', '|  |    o||o    |  |', '|  |     ||     |  |', '|  \'-----\'\'-----\'  |', '|==================|', '\'------------------\''], '#a07a50', '#2e2016', 'the kitchen cupboard', 'The handle of the kitchen cupboard is too high for you to reach.');
  table({ id: 'high_kitchentable', x: 312, y: 32, w: 32, leg: 4, art: ['.------------------------------.', '|    ________________          |', '|   | 7 . . . # . . .|   .~~.  |', '|   | N I G H T J A R|   |__|) |', '|   |________________|         |', '|______________________________|', '\'==============================\'', ' |#|                        |#| ', ' |#|                        |#| ', ' |#|                        |#| '], color: '#9a7a56', bg: '#3a2a1c', paint: (c, i, j) => (j > 0 && j < 5 && i > 3 && i < 22 ? '#e8e0d0' : j > 1 && j < 4 && i > 23 && i < 30 ? '#c8d8e8' : '#9a7a56'), name: 'the kitchen table', desc: 'There\'s a crossword on the kitchen table, filled in by a pen that was pressed much too hard.' });
  block('high_dish', 352, 58, ['  .--------------.  ', ' /  ,  . \' ,  .   \\ ', ' \\_B I S C U I T_/  '], '#c8a8d8', '#2e2436', 'a cat\'s dish', 'A cat\'s dish as big as a paddling pool, with a name on it.');
  // the pantry
  block('high_sacks', 342, 102, ['    .~~.        .~~.     ', '   (    )      (    )    ', '  .\'\'--\'\'.    .\'\'--\'\'.   ', ' /  FLOUR \\  / DO NOT \\  ', '|          ||          | ', '|          ||          | ', ' \\________/  \\________/  '], '#d8ccb0', '#453c2c', 'two sacks', 'One of the sacks says FLOUR, and has a hole in the bottom corner where it leans on the wall. The other sack says DO NOT.');
  block('high_jars', 283, 98, ['.------------------------------.', '| .==.  .==.  .==.  .========. |', '| |~~|  |~~|  |~~|  |o ◦ ● o | |', '| |JAM  |JAM  |JAM  |BUTTONS | |', '| |__|  |__|  |__|  |(SPARE)_| |', '|==============================|', '\'------------------------------\''], '#a08a60', '#2a2218', 'a shelf of jars', 'Three jars of jam, and a jar labelled "BUTTONS (SPARE)". The buttons are as big as shields.', (c, i, j) => (j > 0 && j < 5 && i < 19 ? '#d87a7a' : j > 0 && j < 5 ? '#c8d0e8' : '#a08a60'));
  block('high_dresser', 360, 84, ['.---------------.', '|(_) (__) \\_/ U |', '|===============|', '| (___) \\__/ (_)|', '|===============|', '| .----. .----. |', '| |   o| |o   | |', '| \'----\' \'----\' |', '\'---------------\''], '#a8845a', '#2e2016', 'the dresser', 'A tall dresser full of pots and pans. There\'s a clean round patch in the dust on top, where a colander used to be.');
  table({ id: 'high_stool', x: 324, y: 106, w: 15, leg: 3, legW: 1, art: [' .-----------. ', '|    _____    |', '|   (_____)   |', '\'============\' ', ' |          |  ', ' |          |  ', ' |          |  '], color: '#b08a5a', bg: '#3e2c1c', name: 'the step stool', desc: 'Grandma\'s step stool, so high that you\'d need a ladder to get on to it.' });
  // crumbs, big as your head and bigger. He can eat these to mend himself, and so can you
  H.CRUMBS = [[206, 74], [222, 62], [238, 58], [247, 66], [231, 72], [203, 58], [262, 78], [196, 70]];
  H.CRUMBS.forEach(([x, y], k) => put({ kind: 'thing', id: 'high_crumb' + k, x, y, foot: y, solid: false, glyph: 'o', color: '#e0b468', sprite: k % 3 ? ['o,'] : ['.@.', '\'o\''], spriteAnchor: { x: 0, y: 0 }, spriteColor: () => '#e0b468', name: 'a crumb', desc: 'A crumb of ginger biscuit the size of your head.' }));

  const map = K.rows();
  G.registerZone({ realm: 'high', wakes: true, id: 'tw_giants1', name: 'the house', scale: 3, sky: false, map, legend: L, ambient: 0.72, ambientColor: '#d8a880', music: 'twilight-glade',
    spawn: { x: 41, y: 119 }, entries: { door: { x: 41, y: 119 } }, respawn: { zone: 'tw_giants', x: H.DOORSTEP.x, y: H.DOORSTEP.y },
    entities: E.concat(Array.from({ length: 12 }, (_, k) => ({ kind: 'exit', id: 'high_out' + k, x: 36 + k, y: 126, to: 'tw_giants', at: 'house', glyph: '▄', color: '#ffd8a8', name: 'the gap under the front door', desc: 'The front door\'s ajar, and there\'s a gap under it.' }))),
    onEnter(z) { H.sort(z); }, onFrame(z) { H.sort(z); } });
})();

// ================================================================ THE DUEL (68, "The one with your face").
// He has your moves: strike, vault, ward, sparks, mend, and he looks for you. They never change. What changes is his size: every
// quarter of his health he is much smaller, and gets into one more of your hiding places. He's open all the time; the marked
// strip is only ever straight ahead of him, so his corners are the place to be.
//   e       the enemy 'highgiant': only his feet (a blank footprint you bump into and hit), solid
//   e.fig   the drawing of him (kind 'highman'), with e.fig.arm, what he's holding
//   e.S     the row of SIZE he is at now; e.size 1 to 4
(function () {
  const W = G.world, H = G.high, P = H.fx, RL = G.realm, T = RL.T, AS = W.CELL_ASPECT, log = (...a) => console.log('[high]', ...a);
  // draw: width of the drawing; tall: its rows; w, h: his feet; v: columns a second; strip: how wide a blow is, in columns;
  // reach: how far, in columns; tell: seconds it is marked; how: how hard; rest: seconds before the next; blows in one go
  const SIZE = H.SIZE = [null,
    { draw: 24, tall: 13, w: 18, h: 3, v: 17, strip: 24, reach: 42, tell: 1.2, how: 'heavy', rest: 1.5, blows: 1, vault: 1.25, vaultFar: 60 },
    { draw: 12, tall: 7, w: 8, h: 2, v: 21, strip: 15, reach: 24, tell: 0.95, how: 'heavy', rest: 1.05, blows: 2, vault: 0.95, vaultFar: 44 },
    { draw: 6, tall: 4, w: 5, h: 1, v: 24, strip: 9, reach: 14, tell: 0.7, how: 'medium', rest: 0.8, blows: 3, vault: 0.75, vaultFar: 30 },
    { draw: 1, tall: 1, w: 1, h: 1, v: 24, strip: 1, reach: 5, tell: 0.55, how: 'light', rest: 0.75, blows: 2, vault: 0.6, vaultFar: 11 }];
  const BLOWS = 68;   // more than the usual 28 of a boss, because he's never shut: it's about two minutes of a careful player's blows
  const WARD = { every: 7, secs: 1.3, sit: 0.9 }, VAULT = 1.5, MEND = { secs: 3, gives: 0.6 }, SPARK = { every: 9, v: 30, r: [0, 4.5, 3, 2, 1.2] };
  // where he can't get, by size: `to` is the biggest number of quarters he has lost and still can't
  const PASS = H.PASS, HOLE = H.HOLE, ROOM = { x0: 84, x1: 274, y0: 12, y1: 125 };
  const SHELTER = H.SHELTER = [
    { id: 'high_table', name: 'the table', r: H.TABLE, upTo: 1 }, { id: 'high_chair', name: 'the armchair', r: H.CHAIR, upTo: 2 },
    { id: 'high_fender', name: 'the fender', r: { x: 156, y: 8, w: 43, h: 18 }, upTo: 2 }, { id: 'hole', name: 'the skirting', r: { x: PASS.x0, y: 126, w: PASS.x1 - PASS.x0 + 1, h: 3 }, upTo: 3 }];
  const inR = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  const shelterAt = (z, x, y, size) => SHELTER.find((s) => size <= s.upTo && !(z.data.wreck || {})[s.id] && inR(s.r, x, y)) || null;
  H.shelterAt = shelterAt;
  const BLANK = {}; const blank = (w, h) => BLANK[w + ',' + h] || (BLANK[w + ',' + h] = Array.from({ length: h }, () => '\u00a0'.repeat(w)));
  const raw = (e, how) => T.raw('high', how) * e.F.atk * (e.two || e.twin ? 0.85 : 1);   // each of two hits less hard than he does alone

  G.registerEnemy({ id: 'highgiant', name: 'the giant with your face', glyph: '@', color: '#ffffff', boss: true, unique: false, dayOk: true, hp: 100, atk: 0, def: 0, speed: 12, ai: brain,
    desc: 'A giant with your face, and your way of standing with one foot on the other. He\'s got your sword as well, and his is longer than your street.',
    deathText: 'He falls over, and when he gets up he\'s as small as a full stop.', onDamage: hurt,
    onFlash(e) { if (e.dazzled > 0) { e.stun = 0; return 'seen'; } e.dazzled = 8; return 'dazed'; }, onDeath: end });

  // ---- two of him, at his two middle sizes. The other one has the same hands (brain) and half of what this quarter has left; the bar is
  // always his, for both. Whichever is cut down first goes out, and he's the one who's left (swapped)
  G.registerEnemy({ id: 'hightwin', name: 'the other one of him', glyph: '@', color: '#ffffff', unique: false, dayOk: true, hp: 100, atk: 0, def: 0, speed: 12, ai: brain,
    desc: 'Another giant with your face.', deathText: 'One of him goes out like a lamp, and the other one turns to look at you.', onDamage: hurt,
    onFlash(e) { if (e.dazzled > 0) { e.stun = 0; return 'seen'; } e.dazzled = 8; return 'dazed'; }, onDeath(t, z) { const e = t.main; tidy(t, z); if (!e || e.two !== t) return; e.hp = Math.max(floor(e) + 1, Math.round(e.hp - t.was)); e.two = null; log('the other one goes out', e.size); } });
  const other = (e) => (e.twin ? e.main : e.two) || null;
  function tidy(t, z) { if (z.rlBlows) for (const b of z.rlBlows) if (b.by === t && !b.o.keep) b.cancel(); if (t.fig) { P.dust(z, t.x, t.y, 3); W.fx.bits(z, t.x, t.y - 2, { n: 22, w: t.S.draw, h: t.S.tall, glyphs: '*\'.@', colors: ['#fff4d8', '#e6c3a0'], speed: 9, life: 0.7, up: 5 }); z.remove(t.fig); } if (t.arm) z.remove(t.arm); t.fig = t.arm = null; }
  function split(e, z) {
    const S = e.S, share = Math.round((e.hp - floor(e)) / 2), away = e.x > (ROOM.x0 + ROOM.x1) / 2 ? -1 : 1; let at = null;
    for (const f of [S.draw + 6, S.draw + 12, S.draw + 20]) for (const a of [away, -away]) for (const dy of [0, 6, -6]) if (!at && fits(e, z, e.x + a * f, e.y + dy)) at = { x: e.x + a * f, y: e.y + dy }; if (!at) return log('no room for two of him');
    const t = z.spawn({ kind: 'enemy', enemy: 'hightwin', id: 'high_twin', x: at.x, y: at.y }); Object.assign(t, { twin: true, main: e, F: e.F, look: e.look, wardK: e.wardK, fan: e.fan, mends: 0, dir: [1, 0], lift: 0, engaged: true, cd: { ward: 5, vault: 3, spark: 7, mend: 0, look: 0 } }); resize(t, e.size); t.hp = t.maxHp = t.full = t.was = share; e.two = t;
    t.fig = z.spawn({ kind: 'highman', id: 'high_twin_fig', x: at.x, y: at.y, size: e.size, pose: 'stand', look: e.look, armed: false, spriteWhole: true, flip: z.player.x < at.x, name: 'the giant with your face', desc: 'Another giant with your face, and he\'s wearing everything you\'re wearing.' }); t.flip = z.player.x < at.x; set(t, 'shrink', 1.9); P.dust(z, at.x, at.y, 3); log('two of him', e.size, share);
  }
  // he was the one cut down: he goes on in the other one's shoes
  function swapped(e, z) {
    const t = e.two, q = t.lift > 0 && t.leap ? { x: t.leap.x1, y: t.leap.y1 } : { x: t.x, y: t.y }, left = Math.max(1, t.hp), fig = e.fig; e.out = false; e.two = null; tidy(e, z); void fig; t.main = null; z.remove(t); if (t.arm) z.remove(t.arm); if (z.rlBlows) for (const b of z.rlBlows) if (b.by === t && !b.o.keep) b.cancel();
    e.x = q.x; e.y = q.y; e.lift = 0; e.solid = true; e.raise = false; e.around = null; e.leap = null; e.hp = floor(e) + left; e.fig = t.fig; e.flip = t.flip; e.cd = Object.assign({}, t.cd, { look: 2 }); e.run = 0; e.fedUp = false; e.arm = null; if (e.fig) e.fig.size = 0; pose(e, 'stand'); set(e, 'rest', 0.7);
    if (W.occupies(e, z.player.x, z.player.y)) { const c = RL.freeNear(z, z.player.x, z.player.y); if (c) W.teleport(c.x, c.y); } W.log('One of him goes out like a lamp, and the other one turns to look at you.', 'c-good'); log('one of him goes out', e.size);
  }
  function both(e, z) { const t = e.two; if (!t) return; const d = t.was - t.hp; if (d) { e.hp = Math.max(floor(e) + t.hp + 1, Math.round(e.hp - d)); t.was = t.hp; } }
  // one after the other, never the two at one instant: a second between them, and then it's whoever is ready
  const turn = (e, z) => !other(e) || z.hTurnBy === e || z.t - (z.hTurn || -9) > 1, took = (e, z) => { z.hTurn = z.t; z.hTurnBy = e; };

  function resize(e, size) {
    e.size = size; e.S = SIZE[size]; e.sprite = blank(e.S.w, e.S.h); e.spriteAnchor = { x: e.S.w >> 1, y: e.S.h - 1 }; e.footprint = true; e.footprintBox = true; e.speed = e.S.v;
  }
  function start(z, at) {
    const e = z.spawn({ kind: 'enemy', enemy: 'highgiant', id: 'high_giant', x: at.x, y: at.y }); resize(e, 1);
    e.F = RL.fight('giant', e, z); e.maxHp = e.hp = Math.round(T.hp('high', BLOWS) * e.F.hp); e.look = H.look(); e.cd = { ward: 5, vault: 4, spark: 8, mend: 0, look: 0 }; e.mends = 1 + (e.suppers || 0); e.dir = [1, 0]; e.lift = 0; e.engaged = true;
    e.fig = z.spawn({ kind: 'highman', id: 'high_giant_fig', x: at.x, y: at.y, size: 1, pose: 'peer', look: e.look, armed: false, spriteWhole: true, flip: true, name: 'the giant with your face', desc: 'A giant with your face, wearing everything you\'re wearing.' });
    set(e, 'in', 2.4); z.duel = e; log('the giant comes in', JSON.stringify({ hp: e.hp, wearing: e.look.hat, weapon: e.look.kind }));
    W.log('Somebody enormous steps into the front door, and the room goes dark.', 'c-bad'); return e;
  }
  H.duel = { start, strike, ward, vault, sparks, mend, look, shrink, tableFalls, liftChair, hide, set, SHELTER };   // for the pictures (tools/realm/high.js)
  function set(e, st, secs) { e.st = st; e.t = 0; e.secs = secs == null ? 1e9 : secs; }
  const pose = (e, p) => { const f = e.fig; if (!f) return; const flip = e.flip; if (f.size === e.size && f.pose === p && f.flip === flip) return; f.flip = flip; H.dress(f, e.size, p); };

  // ---- where he can stand
  function fits(e, z, x, y) {
    const S = e.S, x0 = x - (S.w >> 1), y0 = y - S.h + 1;
    for (let j = 0; j < S.h; j++) for (let i = 0; i < S.w; i++) { const a = x0 + i, b = y0 + j; if (z.tileSolid(a, b) || (z.player.x === a && z.player.y === b) || shelterAt(z, a, b, e.size)) return false; }
    for (const o of z.entities) if (o.solid && !o.dead && o !== e) { if (!(o.sprite && o.footprint)) { if (o.x >= x0 && o.x < x0 + S.w && o.y >= y0 && o.y <= y) return false; } else { const q = W.spriteCells(o); if (q.some((c) => c.x >= x0 && c.x < x0 + S.w && c.y >= y0 && c.y <= y)) return false; } }
    return true;
  }
  const centre = (e) => ({ x: e.x, y: e.y - (e.S.h - 1) / 2 });
  // one step toward a cell. If the straight way is shut he goes along the obstacle, one way, until it ends
  function toward(e, z, tx, ty, v) {
    if (e.moveCd > 0) return true;
    const dx = Math.sign(Math.round(tx) - e.x), dy = Math.sign(Math.round(ty) - e.y); if (!dx && !dy) return false;
    const go = (a, b) => { if ((!a && !b) || !fits(e, z, e.x + a, e.y + b)) return false; e.x += a; e.y += b; e.moveCd = W.stepMul(a, b) / v; return true; };
    if (e.around && z.t < e.around.until) { const [a, b] = e.around.d; const [fx, fy] = e.around.want; if (go(fx, fy)) { e.around = null; return true; } if (go(a, b)) return true; e.around = { d: [-a, -b], want: [fx, fy], until: z.t + 2.5 }; return false; }
    const ax = Math.abs(tx - e.x), ay = Math.abs(ty - e.y) * AS;
    if (dx && dy && Math.min(ax, ay) > 1.5 && go(dx, dy)) return true;
    const first = ax >= ay ? [dx, 0] : [0, dy], second = ax >= ay ? [0, dy] : [dx, 0];
    if (go(...first) || go(...second)) return true;
    const w = first[0] || first[1] ? first : second; const side = w[0] ? [0, ty >= e.y ? 1 : -1] : [tx >= e.x ? 1 : -1, 0]; e.around = { d: side, want: w, until: z.t + 2.5 }; return false;
  }
  const face = (e, dx, dy) => { e.dir = [dx, dy]; if (dx) e.flip = dx < 0; };

  // ---- the strip straight ahead: from his front edge out. { x, y, w, h }
  function strip(e, d) {
    const S = e.S, c = centre(e), rows = Math.max(1, Math.round(S.strip / AS)), far = d[0] ? S.reach : Math.round(S.reach / AS);
    if (d[0]) return { x: d[0] > 0 ? e.x - (S.w >> 1) + S.w : e.x - (S.w >> 1) - far, y: Math.round(c.y - (rows - 1) / 2), w: far, h: rows };
    return { x: e.x - (S.strip >> 1), y: d[1] > 0 ? e.y + 1 : e.y - S.h + 1 - far, w: S.strip, h: far };
  }
  // the way to face to have somebody in that strip; null if there's none
  function aim(e, z) { const p = z.player; for (const d of Math.abs(p.x - e.x) >= Math.abs(p.y - e.y) * AS ? [[Math.sign(p.x - e.x) || 1, 0], [0, Math.sign(p.y - e.y) || 1]] : [[0, Math.sign(p.y - e.y) || 1], [Math.sign(p.x - e.x) || 1, 0]]) { const r = strip(e, d); if (inR(r, p.x, p.y) && (d[0] ? r.h < 3 || Math.abs(p.y - (r.y + (r.h - 1) / 2)) < r.h * 0.42 : r.w < 3 || Math.abs(p.x - (r.x + r.w / 2)) < r.w * 0.42) && Math.max(Math.abs(p.x - e.x) - e.S.w / 2, (Math.abs(p.y - e.y) - e.S.h) * AS) < e.S.reach * 0.75) return d; } return null; }
  function strike(e, z, n) {
    const d = aim(e, z) || e.dir; face(e, d[0], d[1]); const r = strip(e, d), quick = n > 1 ? 0.8 : 1;
    // nothing of his lands under what he can't reach under: it lands on top of it
    const cells = RL.rect(r.x, r.y, r.w, r.h).filter((c) => !shelterAt(z, c.x, c.y, e.size)), on = SHELTER.find((s) => s.id !== 'hole' && e.size <= s.upTo && !(z.data.wreck || {})[s.id] && inR(s.r, z.player.x, z.player.y));
    set(e, 'strike'); e.n = n; pose(e, e.size === 1 ? 'back' : 'stand'); e.raise = true;
    const tell = Math.max(e.size < 3 ? T.MARK : 0, e.S.tell * quick);
    e.blow = RL.blow(z, { cells, tell, raw: raw(e, e.S.how), by: e, name: 'your own ' + (e.look.kind === 'two' ? 'hammer' : 'sword') + (e.size < 4 ? ', much bigger' : ''), knock: e.size < 3 ? { dx: d[0], dy: d[1], n: 2 } : undefined, heavy: e.size < 3, color: e.size < 3 ? undefined : '#5a9ad8',   // blue at his small sizes: the ordinary shade goes to mud on the rug
     
      onLand(zz, how) { e.raise = false; pose(e, 'stand'); P.slash(zz, r, d, e.size, e.look.blade); if (on) { W.fx.bits(zz, on.r.x + on.r.w / 2, on.r.y + 2, { n: 26, w: on.r.w, h: 3, glyphs: 'o.\',', colors: ['#e0b468', '#d8c8a8'], speed: 9, life: 0.7, up: 7 }); W.logOnce('high:thud', 'He hits ' + on.name + ' right over your head, and all the cups jump.', 'c-acc'); }
        log('strike', e.size, how); if (n > 1) set(e, 'again', 0.22); else set(e, 'rest', e.S.rest); } });
  }
  function ward(e, z) { set(e, 'ward', WARD.secs); e.cd.ward = WARD.every * (e.wardK || 1) + WARD.secs; pose(e, 'stand'); P.ward(z, e, WARD.secs); }
  // over you, and down behind you. The place he comes down on is marked; being under him hurts
  function vault(e, z, to) {
    const p = z.player, S = e.S; let best = to || null;
    if (!best) { const c = centre(e), dx = p.x - c.x, dy = (p.y - c.y) * AS, m = Math.hypot(dx, dy) || 1; for (const far of [S.w * 0.5 + 6, S.w * 0.5 + 12, S.w * 0.5 + 2, S.w + 14]) { const x = Math.round(p.x + dx / m * far), y = Math.round(p.y + dy / m * far / AS + S.h / 2); if (Math.hypot(x - e.x, (y - e.y) * AS) < S.vaultFar && z.inside(x, y) && fits(e, z, x, y)) { best = { x, y }; break; } } }
    if (!best) { e.cd.vault = 1; return false; }
    set(e, 'crouch', 0.35); e.cd.vault = VAULT + S.vault + 0.35 + (e.size === 1 ? 5 : 3.5); e.leap = { x0: e.x, y0: e.y, x1: best.x, y1: best.y }; pose(e, e.size === 2 ? 'bend' : e.size === 3 ? 'crouch' : 'stand'); return true;
  }
  function leap(e, z) {
    const S = e.S, q = e.leap, air = q.secs || S.vault; set(e, 'vault', air); e.flip = q.x1 < q.x0; pose(e, 'stand'); e.lift = 0.1; P.shadow(z, e); P.dust(z, e.x, e.y, Math.min(4, e.size + 1)); e.solid = false;
    RL.blow(z, { cells: RL.rect(q.x1 - (S.w >> 1), q.y1 - S.h + 1, S.w, S.h), tell: Math.max(e.size < 3 ? T.MARK : 0.3, air), raw: raw(e, e.size < 3 ? 'heavy' : 'light'), by: e, name: 'somebody your shape, landing', color: e.size < 3 ? undefined : '#5a9ad8', knock: 3, until: () => e.dead || e.st !== 'vault' });
  }
  // sparks: three, his size, and they stop at anything solid. Furniture legs, walls
  function sparks(e, z) {
    set(e, 'spark', 0.95); e.cd.spark = SPARK.every; pose(e, e.size === 1 ? 'back' : 'stand'); e.fired = false;
  }
  function fire(e, z) {
    const p = z.player, c = { x: e.x, y: e.y - Math.min(2, e.S.tall - 1) }, a0 = Math.atan2((p.y - c.y) * AS, p.x - c.x), lane = p.y === PASS.y;
    for (const k of lane ? [0] : e.fan || [-0.36, 0, 0.36]) { const a = a0 + k, q = { x: c.x, y: c.y, dx: Math.cos(a), dy: Math.sin(a) / AS, r: SPARK.r[e.size], go: 0, by: e }; P.spark(z, q); (z.hsparks = z.hsparks || []).push(q); }
    log('sparks', e.size);
  }
  function sparkFrame(z, dt) {
    for (const q of z.hsparks || []) {
      const n = Math.max(1, Math.ceil(SPARK.v * dt)); for (let k = 0; k < n && !q.gone; k++) { const s = SPARK.v * dt / n; q.x += q.dx * s; q.y += q.dy * s; q.go += s; const X = Math.round(q.x), Y = Math.round(q.y);
        if (!z.inside(X, Y) || q.go > 90 || (q.go > 4 && z.blocked(X, Y, q.by) && !(X === z.player.x && Y === z.player.y))) { q.gone = true; if (z.inside(X, Y)) P.sparkOut(z, q); break; }
        if (!q.hit && Math.hypot(z.player.x - q.x, (z.player.y - q.y) * AS) < q.r) { q.hit = q.gone = true; P.sparkOut(z, q); RL.hurt(z, { raw: raw(q.by, 'light'), by: q.by, name: 'a spark, one of yours', from: q }); } }
    }
    if (z.hsparks && z.hsparks.length) z.hsparks = z.hsparks.filter((q) => !q.gone);
  }
  // he backs off and mends. Any blow stops it. Never past the quarter he's in
  function mend(e, z) { set(e, 'mend', MEND.secs); e.mends--; pose(e, e.size === 2 ? 'bend' : e.size === 3 ? 'crouch' : 'stand'); P.mend(z, e, MEND.secs); W.logOnce('high:mend' + e.size, 'He takes some food out of his pocket and starts eating, just as you do when you\'re hurt.', 'c-bad'); }
  const top = (e) => (e.twin ? e.full : e.maxHp * (5 - e.size) / 4), floor = (e) => (e.twin ? 0 : e.maxHp * (4 - e.size) / 4);

  // ---- he looks for you: down on his hands and knees, an eye at the gap, then an arm
  function look(e, z, s) {
    const p = z.player, r = s.r; set(e, 'look', 0.55); e.under = s; e.looked = (e.looked || {}); e.looked[s.id] = (e.looked[s.id] || 0) + 1;
    e.side = p.x < r.x + r.w / 2 ? -1 : 1; if (e.y > r.y + r.h - 1) e.side = 2; e.flip = e.side === 2 ? p.x > e.x : e.side < 0; pose(e, e.size === 1 ? 'peer' : e.size === 2 ? 'bend' : 'crouch'); log('looks under', s.id, e.looked[s.id]);
  }
  function reachIn(e, z) {
    const p = z.player, s = e.under, r = s.r; let q;
    if (e.side === 2) q = { x: G.clamp(p.x - 5, r.x, r.x + r.w - 11), y: r.y, w: 11, h: r.h }; else { const h = Math.min(6, r.h), w = Math.round(r.w * 0.62); q = { x: e.side < 0 ? r.x : r.x + r.w - w, y: G.clamp(p.y - 3, r.y, r.y + r.h - h), w, h }; }
    set(e, 'arm'); e.blow = RL.blow(z, { cells: RL.rect(q.x, q.y, q.w, q.h), tell: 1.1, raw: raw(e, 'medium'), by: e, name: 'a hand your shape, feeling about', knock: 2, onLand() { P.arm(z, q, e.side, e.look); set(e, 'feel', 1.7); } });
  }
  // he uses the places you used: away over your head, and under something you'd have gone under. He eats in there, and throws a spark out now and
  // then, and there's nothing to see of him from outside but his eyes. Go in after him (or hit him from the edge) and he's caught with his mouth full
  const HIDE = { secs: 10, at: [null, null, [0.55, 0.22], [0.55, 0.22]], bite: 1.7, gives: 0.012, spark: 2.8 };
  function hide(e, z) {
    const p = z.player, wr = z.data.wreck || {}, fit = (s) => { for (let k = 0; k < 40; k++) { const x = Math.round(s.r.x + 4 + Math.random() * (s.r.w - 8)), y = Math.round(s.r.y + e.S.tall - 1 + Math.random() * (s.r.h - e.S.tall)); if (inR(s.r, x, y) && fits(e, z, x, y)) return { x, y }; } return null; };
    const all = SHELTER.filter((s) => s.id !== 'hole' && e.size > s.upTo && !wr[s.id]).map((s) => ({ s, d: Math.hypot(p.x - s.r.x - s.r.w / 2, (p.y - s.r.y - s.r.h / 2) * AS), c: fit(s) })).filter((q) => q.c && !inR(q.s.r, p.x, p.y)); if (!all.length) return false;
    const been = e.been = e.been || {}, n = (a) => been[a.s.id] || 0;
    all.sort((a, b) => n(a) - n(b) || (a.s.id === 'high_fender') - (b.s.id === 'high_fender') || b.d - a.d); const q = all[0]; e.lair = q.s.id; been[q.s.id] = n(q) + 1;   // each place once before any of them twice, and the fender last, where he's in plain sight
    e.leap = { x0: e.x, y0: e.y, x1: q.c.x, y1: q.c.y, secs: G.clamp(Math.hypot(q.c.x - e.x, (q.c.y - e.y) * AS) / 60, 0.9, 1.7) }; set(e, 'crouch', 0.45); pose(e, e.size === 2 ? 'bend' : 'crouch');
    W.log(been[q.s.id] > 1 ? { high_table: 'He\'s under the table again.', high_chair: 'He\'s back under the armchair.', high_fender: 'He\'s behind the fender again.' }[q.s.id]
      : { high_table: 'He vaults over your head and hides under the table, where you\'ve been hiding.', high_chair: 'He vaults away and hides under the armchair.', high_fender: 'He hides behind the fender, where it\'s nice and warm.' }[q.s.id], 'c-acc'); log('hides', q.s.id); return true;
  }
  function eyes(e, z) { W.fx.add(z, { life: HIDE.secs, layer: 'air', until: () => e.dead || e.st !== 'hid', draw(pen, t) { if (t % 2.3 < 0.12 || !e.fig) return; const f = e.fig, hot = e.glow > 0, j = f.sprite.findIndex((r) => (r.match(/o/g) || []).length === 2); if (j < 0) return;
    Array.from(f.sprite[j]).forEach((c, i) => { if (c === 'o') pen.put(f.x - f.spriteAnchor.x + i, f.y - f.spriteAnchor.y + j, 'o', hot ? [255, 240, 150] : [230, 220, 190], hot ? [150, 100, 30] : [20, 16, 14]); }); } }); }
  function hidden(e, z, dt, done) {
    const p = z.player, d = Math.hypot(p.x - e.x, (p.y - e.y) * AS), hit = (e.lastHit || -9) > z.t - e.t;
    if (hit || d < e.S.draw * 0.5 + 6) { e.lair = null; z.float(e.x, e.y - e.S.tall, '!', '#ffffff', 0.8); const first = !e.slipped && SHELTER.filter((q) => q.id !== 'hole' && e.size > q.upTo && !(z.data.wreck || {})[q.id]).length > 1; e.slipped = e.again = first;   // the first time he's off to another of your places at once; the second time he's caught
      if (first) W.logOnce('high:slips', 'He sees you looking in, and runs off with his pockets full.', 'c-acc'); else W.logOnce('high:found', 'You\'ve caught him with his mouth full.', 'c-good'); log(first ? 'slips away' : 'found'); pose(e, 'stand'); e.cd.ward = Math.max(e.cd.ward, 2); return set(e, 'rest', first ? 0.35 : 1.3); }
    if (e.t > (e.bites + 1) * HIDE.bite && e.bites < 5) { e.bites++; const g = Math.min(top(e) - e.hp, Math.round(e.maxHp * HIDE.gives)); if (g > 0) { e.hp += g; z.float(e.x, e.y - e.S.tall, '+' + g, '#8ad17d', 0.8); } }
    e.glow = (e.glow || 0) - dt; const n = Math.floor((e.t + 0.7) / HIDE.spark); if (n > (e.lairSpark || 0)) { e.lairSpark = n; e.glow = 0.7; e.toThrow = true; } if (e.toThrow && e.glow <= 0) { e.toThrow = false; const a = Math.atan2((p.y - e.y) * AS, p.x - e.x), q = { x: e.x, y: e.y, dx: Math.cos(a), dy: Math.sin(a) / AS, r: SPARK.r[e.size], go: 0, by: e }; P.spark(z, q); (z.hsparks = z.hsparks || []).push(q); }
    if (done) { e.lair = null; pose(e, 'stand'); set(e, 'walk'); }
  }
  // your size, in the passage: twice he's off along it, over your head first if you're in the way of the long end
  const RUNS = [0.17, 0.08];   // of all his health: he has a quarter when he gets there
  function runs(e, z) {
    const p = z.player, far = e.x - PASS.x0 > PASS.x1 - e.x ? Math.max(PASS.x0 + 6, e.x - 70) : Math.min(PASS.x1 - 6, e.x + 70), over = Math.sign(p.x - e.x) === Math.sign(far - e.x) && p.y === PASS.y; e.ran = (e.ran || 0) + 1;
    W.log(e.ran === 1 ? '"Not the face!" he says, and runs for the other end of the passage.' : '"It\'s your face too!" he says, and runs off again.', 'c-acc'); log('runs along the passage'); if (over) { const x = p.x + Math.sign(far - e.x) * 5; W.fx.bits(z, p.x, p.y - 1, { n: 6, glyphs: '\'.', colors: ['#d8c8a8'], speed: 5, life: 0.4, up: 3 }); if (z.inside(x, PASS.y) && !z.tileSolid(x, PASS.y)) e.x = x; }
    e.path = []; for (let x = e.x, d = Math.sign(far - e.x); x !== far; ) { x += d; if (z.tileSolid(x, PASS.y)) break; e.path.push([x, PASS.y]); } set(e, 'bolt', 6);
  }
  // the chair is picked up, and thrown where you were
  function wreck(z, id, how) {
    const s = SHELTER.find((q) => q.id === id), o = z.find(id); (z.data.wreck = z.data.wreck || {})[id] = true; const legs = [];
    const r = o ? { x: o.x, y: o.y, w: o.w, h: o.h } : s.r; for (let j = -1; j <= r.h; j++) for (let i = -1; i <= r.w; i++) { const x = r.x + i, y = r.y + j, t = z.tileAt(x, y); if (/leg|foot of the armchair|the floor, underneath/.test(t.name || '')) { z.setTile(x, y, H.boardAt(x, y)); if (t.solid || z.tileSolid(x, y)) legs.push([x, y]); } }
    if (o) z.remove(o); log(id, how); return { r, o };
  }
  H.wreck = wreck;
  function liftChair(e, z) {
    const { r, o } = wreck(z, 'high_chair', 'picked up'), p = z.player; set(e, 'lifted', 1.5); pose(e, e.size === 1 ? 'back' : 'stand'); W.log('He picks up the armchair and looks at you.', 'c-bad');
    const x = G.clamp(p.x - 17, ROOM.x0 + 1, ROOM.x1 - 36), y = G.clamp(p.y - 5, 14, 108), art = o ? o.full.slice() : [], paint = o && o.paint;
    W.fx.add(z, { life: 1.5, layer: 'air', draw(pen, t, k) { const hx = e.x - 17, hy = e.y - e.S.tall - 12, g = Math.min(1, k / 0.25), q = k < 0.62 ? 0 : (k - 0.62) / 0.38, X = k < 0.62 ? r.x + (hx - r.x) * g : hx + (x - hx) * q, Y = (k < 0.62 ? r.y + (hy - r.y) * g : hy + (y - hy) * q) - Math.sin(q * Math.PI) * 5 + (k > 0.25 && k < 0.62 ? Math.round(Math.sin(t * 22)) * 0.5 : 0); art.forEach((row, j) => Array.from(row).forEach((c, i) => { if (c !== ' ') pen.put(X + i, Y + j, c === '\u2007' ? ' ' : c, W.rgb((paint && paint(c, i, j)) || '#c07a58'), [76, 42, 34]); })); } });
    RL.blow(z, { cells: RL.rect(x, y + 2, 34, 11), tell: 1.5, raw: raw(e, 'heavy'), by: e, name: 'the armchair', knock: 4, keep: true, onLand(zz) { P.slabDown(zz, x + 17, y + 7, 34); splinters(zz, x, y + 2, 34, 11, '#c07a58', ['\\|/', '_=_', '(o)', '~~', '/_']); } });
  }
  const splinters = (z, x, y, w, h, color, bits) => W.fx.add(z, { life: 1e6, layer: 'ground', clearOf: true, still: true, until: () => z !== W.zone, draw(pen) { const c = W.rgb(color); for (let k = 0; k < w * h / 9; k++) { const i = Math.floor(W.fx.hash(k, 1, 5) * w), j = Math.floor(W.fx.hash(k, 2, 5) * h), b = bits[k % bits.length]; Array.from(b).forEach((g, a) => pen.put(x + i + a, y + j, g, c, W.fx.fade(c, 0.25))); } } });
  // the table comes down once he has been hitting about underneath it
  function tableFalls(e, z) {
    const s = SHELTER[0], r = s.r; e.legs = -99; W.log('One of the table\'s legs cracks from top to bottom.', 'c-bad');
    RL.blow(z, { cells: RL.rect(r.x, r.y, r.w, r.h), tell: 1.7, raw: raw(e, 'heavy'), by: e, name: 'the table', keep: true, hazard: true, onLand(zz) { wreck(zz, 'high_table', 'comes down'); P.slabDown(zz, r.x + r.w / 2, r.y + r.h / 2, r.w); splinters(zz, r.x, r.y - 3, r.w, r.h + 3, '#a8784c', ['====', '|#|', '--', '/_', '(__)', '~']); } });
  }

  // ---- what a blow does to him
  function hurt(e, amount, opts, z) {
    if (['in', 'shrink', 'bolt', 'gone'].includes(e.st) || e.lift > 0) return 0;
    if (e.st === 'ward') { P.warded(z, e); if (opts.src === 'melee' && z.t > (e.satYou || 0)) { e.satYou = z.t + 1.6; W.status.add('down', { s: WARD.sit }); W.logOnce('high:ward', 'Your blow bounces off his ward and knocks you over.', 'c-bad'); } return 0; }
    if (e.st === 'mend') { set(e, 'rest', 0.9); pose(e, 'stand'); z.float(e.x, e.y - e.S.tall, '!', '#ffffff', 0.7); W.logOnce('high:stopped', 'You make him drop his food.', 'c-good'); log('mend stopped'); }
    if (e.fig) e.fig.hitT = 0.12; if (e.fig && e.size === 1) W.fx.bits(z, (opts.at || e).x, (opts.at || e).y, { n: 4, glyphs: '\'.', colors: ['#e6c3a0', '#ffffff'], speed: 8, life: 0.3, up: 2 });
    e.run = z.t - (e.lastHit || -9) < 1.5 ? (e.run || 0) + 1 : 1; e.lastHit = z.t; if (e.run >= 3 && ['walk', 'rest', 'spark'].includes(e.st)) e.fedUp = true; const f = floor(e) + (e.two ? e.two.hp : 0); if (!e.twin && e.size < 4 && e.hp - amount <= f) { if (e.two) e.out = true; else e.due = true; return Math.max(1, Math.ceil(e.hp - f)); }
    return amount;
  }
  function shrink(e, z) {
    const old = H.draw(e.size, e.fig.pose, e.look, e.flip), n = e.size + 1; if (e.two) { const t = e.two; e.two = null; t.main = null; tidy(t, z); z.remove(t); } e.out = false; e.hides = 0; e.again = e.slipped = false; e.lair = null; if (e.blow && e.blow.cancel) e.blow.cancel(); e.due = false; e.raise = false; e.lift = 0; e.solid = true;
    P.shrink(z, e, old, e.x, e.y); e.hp = Math.min(e.hp, Math.max(1, Math.round(e.maxHp * (5 - n) / 4))); resize(e, n); e.mends = 1 + (e.suppers || 0); e.flip = z.player.x < e.x; e.fig.size = 0; pose(e, 'stand'); set(e, 'shrink', 1.4); e.around = null; e.cd.ward = 3; e.cd.vault = 1.5; e.cd.spark = 5; e.shelterT = 0;
    if (z.rlBlows) for (const b of z.rlBlows) if (b.by === e && !b.o.keep) b.cancel();
    if (n === 4) small(e, z);
    log('phase', n); W.log(['', '', 'He\'s half the size he was, but now there are two of him, and they share one life between them.', 'There are two of him again, each as big as a tall man. One of them is looking at the armchair.', 'Now he\'s exactly the same size as you.'][n], 'c-acc'); if (n < 4) split(e, z);
  }
  // at one letter he runs for the hole in the skirting
  function route(z, x0, y0, x1, y1) { const w = z.w, from = new Int32Array(w * z.h).fill(-1), q = [y0 * w + x0], goal = y1 * w + x1; from[q[0]] = q[0]; for (let k = 0; k < q.length; k++) { const i = q[k]; if (i === goal) break; const x = i % w, y = (i - x) / w; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + b) * w + x + a; if (z.inside(x + a, y + b) && from[j] < 0 && !z.tileSolid(x + a, y + b) && !z.entityAt(x + a, y + b, (o) => o.solid && o.kind !== 'enemy')) { from[j] = i; q.push(j); } } } if (from[goal] < 0) return []; const out = []; for (let i = goal; i !== q[0]; i = from[i]) out.push([i % w, Math.floor(i / w)]); return out.reverse(); }

  // ---- what he does next
  // at his two big sizes: whoever stays beside his feet for a moment is where he puts one of them next
  const TOE = { stay: 0.5, every: 2.6, tell: [0, 0.8, 0.7] };
  function stamp(e, z, dt) {
    if (e.size > 2) return; const p = z.player, S = e.S, x0 = e.x - (S.w >> 1), by = p.x >= x0 - 2 && p.x < x0 + S.w + 2 && p.y >= e.y - S.h && p.y <= e.y + 1 && !shelterAt(z, p.x, p.y, e.size);
    e.toe = by ? (e.toe || 0) + dt : Math.max(0, (e.toe || 0) - dt * 2); if (e.toe < TOE.stay || z.t < (e.toeAt || 0) || e.lift > 0) return; e.toe = 0; e.toeAt = z.t + TOE.every;
    const w = e.size === 1 ? 13 : 9, h = e.size === 1 ? 5 : 4, x = Math.round(p.x - w / 2), y = p.y - (h >> 1); P.lift && P.lift(z, e);
    RL.blow(z, { cells: RL.rect(x, y, w, h).filter((c) => !shelterAt(z, c.x, c.y, e.size)), tell: TOE.tell[e.size], raw: raw(e, 'medium'), by: e, name: 'your own foot', knock: 6, until: () => e.dead || e.lift > 0 || e.st === 'shrink', onLand(zz, how) { P.dust(zz, x + (w >> 1), y + h - 1, 3); W.logOnce('high:toe', 'He puts his foot down without looking to see if you\'re under it.', 'c-bad'); log('foot', e.size, how); } });
  }
  // which way he went: the crumbs he dropped as he ran, and his light on in the hole, till you're in there with him
  function wayIn(e, z) {
    const gone = () => e.dead || z.player.y === PASS.y;
    W.fx.add(z, { life: 1e9, layer: 'ground', until: gone, draw(pen, t) {
      e.crumbs.forEach(([x, y], i) => { if (y < HOLE.y) pen.put(x, y, i % 3 ? '.' : 'o', [240, 200, 120]); });
      if (e.st === 'bolt' && e.y < HOLE.y) return; const k = 0.8 + 0.2 * Math.sin(t * 4);
      for (let y = HOLE.y - 7; y < PASS.y; y++) { const up = Math.max(0, HOLE.y - y), w = 1 + Math.round(up * 0.9), f = k * (1 - up / 9); for (let x = HOLE.x - w; x <= HOLE.x + w; x++) pen.put(x, y, up ? '·' : '▒', [255 * f, 205 * f, 110 * f], [120 * f, 78 * f, 26 * f]); }
      pen.glow(HOLE.x, HOLE.y - 2, [255, 190, 90], 0.5 * k); } });
  }
  // at your size he's one letter, and what you carry in front of you is drawn just there: so he goes on top of it, in his coat, with his sword
  function small(e, z) {
    if (e.smallFx) return; e.smallFx = true; const coat = W.rgb(e.look.coat), steel = W.rgb(e.look.blade);
    W.fx.add(z, { life: 1e9, layer: 'air', until: () => e.dead || e.st === 'gone', draw(pen) { if (e.st === 'shrink') return; const y = e.y - Math.round(e.lift), p = z.player, a = p.x < e.x ? 1 : -1; pen.put(e.x, y, '@', z.t - (e.lastHit || -9) < 0.12 ? [255, 120, 100] : [255, 255, 255], coat.map((v) => v * 0.6)); if (p.x !== e.x + a || p.y !== y) pen.put(e.x + a, y, a > 0 ? '/' : '\\', steel); } });
  }
  function brain(e, z, dt) {
    if (z.dying) return; const p = z.player, S = e.S; e.t += dt; for (const k in e.cd) e.cd[k] -= dt; e.dazzled -= dt; const done = e.t >= e.secs;
    if (e.out && e.two) return swapped(e, z); if (e.out) { e.out = false; if (e.hp <= floor(e) + 1) e.due = true; }
    if (e.due && e.st !== 'shrink') return shrink(e, z);
    // three blows running are as many as he stands still for, and you'd do the same: the ward if it's ready, or over your head
    if (e.fedUp) { e.fedUp = false; e.run = 0; if (['walk', 'rest', 'spark'].includes(e.st)) { if (e.cd.ward <= 0 && Math.random() < 0.5) return ward(e, z); const px = p.x, away = Math.sign(e.x - px) || 1; for (const f of [S.vaultFar * 0.7, S.vaultFar * 0.45]) for (const sx of [away, -away]) { const x = Math.round(e.x + sx * f), y = e.y; if (x > ROOM.x0 + S.w && x < ROOM.x1 - S.w && fits(e, z, x, y)) return vault(e, z, { x, y }); } if (vault(e, z)) return; if (e.cd.ward <= 0) return ward(e, z); } }
    if (e.st === 'in') { if (e.t > 1.2 && e.fig.pose === 'peer') { pose(e, 'stand'); P.dust(z, e.x, e.y, 1); } if (done) { set(e, 'walk'); const a = Math.sign(p.x - e.x) || 1;   // one stride from the door, and he's in the room with you
        for (const off of [40, 52, 64, 30]) for (const dy of [0, 8, -8, 16]) { const x = Math.round(p.x - a * off), y = G.clamp(p.y + dy, ROOM.y0 + 14, ROOM.y1 - 4); if ((x - e.x) * a > 20 && fits(e, z, x, y)) { vault(e, z, { x, y }); e.leap.secs = 1.3; return; } } } return; }
    if (e.st === 'shrink') { if (done) { if (e.size === 4 && p.y !== PASS.y) { e.path = route(z, e.x, e.y, HOLE.x - 34, PASS.y); e.crumbs = []; e.crumbN = 0; wayIn(e, z); set(e, 'bolt', 9); } else set(e, 'walk'); } return; }
    if (e.st === 'bolt') { e.moveCd -= 0; e.step = (e.step || 0) + dt * 55; while (e.step >= 1 && e.path.length) { e.step -= W.stepMul(0, 1) && 1; const c = e.path[0]; if (c[0] === p.x && c[1] === p.y) { e.path.shift(); if (!e.path.length) break; W.fx.bits(z, p.x, p.y - 1, { n: 6, glyphs: '\'.', colors: ['#d8c8a8'], speed: 5, life: 0.4, up: 3 }); continue; }   // over your head: he can't be hurt while he runs, so nobody may hold him there
      e.path.shift(); e.x = c[0]; e.y = c[1]; if (e.crumbs && ++e.crumbN % 5 === 0) e.crumbs.push(c); } if (!e.path.length || done) { set(e, 'wait', 14); if (!e.ran) W.logOnce('high:hole', 'He\'s gone in through the hole in the skirting, dropping crumbs all the way, and he\'s left the light on.', 'c-acc'); } return; }
    if (e.st === 'wait') { if (p.y === PASS.y) set(e, 'walk'); else if (e.mends > 0 && e.t > 6 && e.hp < top(e)) mend(e, z); return; }
    if (e.st === 'strike' || e.st === 'arm') { if (e.blow && e.blow.left() <= 0 && e.t > 4) set(e, 'rest', 0.5); return; }
    if (e.st === 'again') { if (done) { if (aim(e, z)) strike(e, z, e.n - 1); else set(e, 'rest', S.rest * 0.7); } return; }
    if (e.st === 'crouch') { if (done) leap(e, z); return; }
    if (e.st === 'vault') { const q = e.leap, k = Math.min(1, e.t / (q.secs || S.vault)); e.x = Math.round(q.x0 + (q.x1 - q.x0) * k); e.y = Math.round(q.y0 + (q.y1 - q.y0) * k); e.lift = Math.max(0.1, Math.sin(k * Math.PI) * (S.tall * 0.9 + 3)); if (k >= 1) { e.lift = 0; e.x = q.x1; e.y = q.y1; e.solid = true; if (W.occupies(e, p.x, p.y)) { const c = RL.freeNear(z, p.x, p.y); if (c) W.teleport(c.x, c.y); } P.dust(z, e.x, e.y, e.size); P.dent(z, e.x, e.y, S.draw); if (e.lair) { set(e, 'hid', HIDE.secs); e.bites = 0; pose(e, e.size === 2 ? 'bend' : 'crouch'); eyes(e, z); } else set(e, 'rest', S.rest * 0.8); } return; }
    if (e.st === 'spark') { if (!e.fired && e.t > 0.7) { e.fired = true; fire(e, z); pose(e, 'stand'); } if (done) set(e, 'rest', S.rest * 0.7); return; }
    if (e.st === 'ward') { if (done) set(e, 'walk'); return; }
    if (e.st === 'hid') return hidden(e, z, dt, done);
    if (e.st === 'mend') { if (done) { const g = Math.round((top(e) - e.hp) * MEND.gives); e.hp = Math.min(top(e), e.hp + g); z.float(e.x, e.y - S.tall, '+' + g, '#8ad17d', 1.2); log('mends', g); pose(e, 'stand'); set(e, 'walk'); } return; }
    if (e.st === 'look') { if (done) reachIn(e, z); return; }
    if (e.st === 'feel') { if (done) { pose(e, 'stand'); set(e, 'walk'); } return; }
    if (e.st === 'lifted') { if (done) { pose(e, 'stand'); set(e, 'rest', S.rest); } return; }
    if (e.st === 'crumb') { if (done) { const c = e.crumb && z.find(e.crumb); if (c && !c.eaten) { eatCrumb(z, c); const g = Math.round(e.maxHp * 0.03); e.hp = Math.min(top(e), e.hp + g); z.float(e.x, e.y - S.tall, '+' + g, '#8ad17d', 1); } set(e, 'walk'); } return; }
    if (!other(e) && !e.twin && HIDE.at[e.size] && (e.again || ((e.hides || 0) < HIDE.at[e.size].length && (e.hp - floor(e)) / (top(e) - floor(e)) < HIDE.at[e.size][e.hides || 0]))) { if (!e.again) { e.hides = (e.hides || 0) + 1; e.slipped = false; } e.again = false; e.lairSpark = 0; if (hide(e, z)) return; }
    if (e.size === 4 && e.y === PASS.y && (e.ran || 0) < RUNS.length && e.hp < e.maxHp * RUNS[e.ran || 0]) return runs(e, z);
    stamp(e, z, dt);
    if (e.st === 'rest' && !done) { return; }
    if (e.size === 4 && e.y === PASS.y && p.y !== PASS.y) return set(e, 'wait');   // he's in the wall, where you'd be, and stays there
    // walking: get somebody straight ahead
    const s = shelterAt(z, p.x, p.y, e.size), far = Math.hypot(p.x - e.x, (p.y - e.y) * AS), close = far < S.w * 0.5 + 12; e.st = 'walk'; e.shelterT = s ? (e.shelterT || 0) + dt : 0;
    if (e.hp < floor(e) + (top(e) - floor(e)) * 0.4 && e.mends > 0 && far > S.draw * 0.6 + 7 && z.t - (e.lastHit || 0) > 1.2) return mend(e, z);
    if (e.hp < floor(e) + (top(e) - floor(e)) * 0.4 && e.mends > 0 && e.cd.vault <= 0 && !s) { const x = G.clamp(e.x + (e.x > p.x ? 1 : -1) * Math.round(S.vaultFar * 0.6), 90, 268); if (e.size < 4 && fits(e, z, x, e.y)) { vault(e, z, { x, y: e.y }); return; } }
    if (close && e.cd.ward <= 0 && z.t - (e.lastHit || -9) < 1.1 && Math.random() < dt * 1.6) return ward(e, z);
    if (s) {   // you're somewhere he can't get
      const r = s.r; if (e.cd.spark <= 0 && e.size === 3 && s.id === 'hole') { e.cd.spark = SPARK.every; }
      const gx = s.id === 'hole' ? G.clamp(p.x, ROOM.x0 + 10, ROOM.x1 - 10) : G.clamp(p.x, r.x + 4, r.x + r.w - 5), gy = s.id === 'hole' ? 124 : r.y + r.h + S.h - 1;
      const there = Math.abs(e.x - gx) < 3 && Math.abs(e.y - gy) < 2;
      if (there || e.shelterT > 9) {
        if (e.cd.look <= 0 && s.id !== 'hole' && !e.twin) { e.cd.look = 5.2; if (s.id === 'high_table' && (e.looked || {}).high_table >= 5) { e.cd.look = 9; set(e, 'feel', 1.9); W.logOnce('high:leg', 'He\'s got hold of one of the table\'s legs.', 'c-bad'); return tableFalls(e, z); } if (s.id === 'high_chair' && (e.looked || {}).high_chair >= 1) return liftChair(e, z); return look(e, z, s); }
        if (Math.random() < dt * 1.4 && turn(e, z)) { took(e, z); face(e, 0, s.id === 'hole' ? 1 : -1); return strike(e, z, 1); }
      } else toward(e, z, gx, gy, S.v);
      if (e.moveCd <= 0 || !there) toward(e, z, gx, gy, S.v); return;
    }
    if (e.size === 3 && e.hp < top(e) * 0.96 && far > 24 && !(z.t < (e.crumbAt || 0))) { const c = z.entities.filter((q) => /^high_crumb/.test(q.id) && !q.eaten).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0]; if (c && Math.hypot(c.x - e.x, (c.y - e.y) * AS) < 40) { if (Math.abs(c.x - e.x) < 4 && Math.abs(c.y - e.y) < 2) { e.crumb = c.id; e.crumbAt = z.t + 7; set(e, 'crumb', 1.1); pose(e, 'crouch'); return; } toward(e, z, c.x, c.y, S.v); return; } }
    const d = aim(e, z), go = turn(e, z);
    if (d && !go) return;
    if (d) { took(e, z); if (e.cd.spark <= 0 && far > S.draw + 8) return sparks(e, z); if (e.size === 2 && !e.twin && inR(SHELTER[0].r, p.x, p.y) && !(z.data.wreck || {}).high_table) { e.legs = (e.legs || 0) + 1; if (e.legs === 3) tableFalls(e, z); } return strike(e, z, other(e) ? 1 : S.blows); }
    if (go && e.cd.vault <= 0 && far < S.vaultFar * 0.6 && !(e.size === 4 && Math.random() > dt * 2) && vault(e, z)) return took(e, z);
    if (go && e.cd.spark <= 0 && far > 30 && W.lineClear(z, e.x, e.y, p.x, p.y)) return sparks(e, z);
    // line up: whichever axis is nearer to being straight, close that one first
    const c = centre(e), ox = p.x - c.x, oy = p.y - c.y; if (e.size === 4 && e.y === PASS.y && p.y === PASS.y && Math.abs(ox) > 2) return void toward(e, z, p.x, PASS.y, S.v); if (e.size === 4) { const m = W.ai.mapFor(e, z); let b = null, bv = Infinity; for (const [a, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = m[(e.y + q) * z.w + e.x + a]; if (v >= 0 && v < bv) { bv = v; b = [a, q]; } } if (b) W.ai.step(e, z, b[0], b[1]); return; }
    // the other one comes the other way, so that one's beside you and one's over you
    if ((Math.abs(ox) < Math.abs(oy) * AS) !== !!e.twin) toward(e, z, p.x, Math.abs(oy) * AS > S.reach * 0.6 ? p.y : e.y, S.v); else toward(e, z, Math.abs(ox) > S.reach * 0.6 ? p.x : e.x, p.y + (S.h >> 1), S.v);
  }
  function eatCrumb(z, c) { c.eaten = true; z.remove(c); W.fx.bits(z, c.x, c.y, { n: 6, glyphs: '.,', colors: ['#e0b468'], speed: 5, life: 0.4, up: 2 }); }

  // ---- the drawing follows his feet
  const HAND = { stand: [null, [12, -2], [6, -1], [3, -1]], up: [null, [11, -11], [6, -4], [3, -3]] };
  function draw(e, z) {
    const f = e.fig; if (!f) return; const shuffle = e.st === 'walk' && e.moveCd > 0 && e.size < 4 ? (Math.floor(z.t * 5) % 2 ? 1 : 0) : 0, crouch = e.st === 'crouch' ? 1 : 0;
    f.x = e.x; f.y = e.y - Math.round(e.lift) ; f.foot = e.y + (crouch ? 0.1 : 0); f.hidden = false; f.bob = shuffle; e.glyph = '\u00a0'; e.spriteOnly = true;
    const b = H.blade(e.size, e.look.kind), show = b && e.fig.pose !== 'peer' && e.st !== 'lifted' && e.st !== 'gone'; let a = e.arm;
    if (!show) { if (a) { z.remove(a); e.arm = null; } return; }
    if (!a || a.of !== e.size) { if (a) z.remove(a); a = e.arm = z.spawn({ kind: 'thing', id: e.twin ? 'high_twin_arm' : 'high_giant_arm', of: e.size, x: e.x, y: e.y, solid: false, spriteWhole: true, sprite: b.art, spriteAnchor: { x: b.grip[0], y: b.grip[1] }, glyph: '\u00a0', spriteOnly: true, color: e.look.blade, name: 'what he\'s holding', desc: 'The same as yours, but so big that you could sleep in the scabbard.', spriteColor: (c) => (c === '=' || c === '[' || c === ']' ? '#c8a060' : e.look.blade) }); }
    const at = (e.raise || e.st === 'spark' ? HAND.up : HAND.stand)[e.size]; a.x = f.x + (e.flip ? -at[0] : at[0]); a.y = f.y + at[1] - shuffle; a.foot = f.foot + 0.5;
  }

  // ---- the end
  function end(e, z) {
    if (e.two) { const t = e.two; e.two = t.main = null; tidy(t, z); z.remove(t); } e.st = 'gone'; e.engaged = false; z.combatT = 0; z.fightOver = z.t + 0.5; if (e.arm) z.remove(e.arm); if (e.fig) z.remove(e.fig); z.duel = null; if (z.rlBlows) for (const b of z.rlBlows) if (b.by === e) b.cancel(); z.hsparks = [];
    const x1 = e.x > (PASS.x0 + PASS.x1) / 2 ? PASS.x1 : PASS.x0; if (e.y === PASS.y) P.fullStop(z, e.x, e.y, x1); else P.fullStop(z, e.x, e.y, e.x + 24);
    const got = RL.beaten('giant', { x: e.x, y: e.y }); log('the giant is beaten', got.first ? 'for the first time' : 'again');
    if (got.first) { G.give('highring'); G.give('highthread', 8); W.log('He\'s left a curtain ring behind, and a lot of thread.', 'c-good'); } else H.thinRug(z);
    if (got.first) { G.gain(RL.ff('high', 'boss')); W.log('+' + G.fmt(RL.ff('high', 'boss')) + ' fireflies come out of the skirting board after him.', 'c-ff'); }
    if (!G.has('giantpick')) { const c = RL.freeNear(z, e.x, e.y) || e; z.spawn({ kind: 'highpick', id: 'high_pick', x: c.x, y: c.y }); }
  }
  G.registerEntityKind('highpick', { layer: 2, remember: true, verb: () => 'take it', defaults: { solid: true, glyph: 'T', color: '#e8d8a0', light: { radius: 2.5, color: '#ffe0a0', intensity: 0.8 }, name: 'the giant\'s pick', desc: 'The giant\'s pick. It was his size when you first looked, and now it\'s yours.' },
    onBump(e, z) { z.remove(e); G.give('giantpick'); H.thinRug(z); W.log('You take the giant\'s pick, and it bites a square lump out of the air to show you how it works.', 'c-good'); log('has the pick'); } });

  // ---- the house while it goes on
  const def = G.data.zones.tw_giants1, enter0 = def.onEnter, frame0 = def.onFrame;
  def.onEnter = (z) => { z.duel = null; z.data.wreck = null; z.hsparks = []; enter0(z); if (RL.standing('giant')) RL.wakeAt(z, 41, 119); if (!RL.standing('giant')) H.thinRug(z); if (RL.dead('giant') && !G.has('giantpick')) z.spawn({ kind: 'highpick', id: 'high_pick', x: HOLE.x, y: PASS.y }); };
  def.onFrame = (z, dt) => {
    const p = z.player; if (!z.duel && !z.dying && RL.standing('giant') && !z.find('high_giant') && p.x > 128 && p.x < 275) start(z, { x: 70, y: 66 });
    if (z.fightOver) { z.combatT = 0; if (z.t > z.fightOver) z.fightOver = 0; }
    const e = z.duel; if (e && !e.dead) { both(e, z); draw(e, z); if (e.two) draw(e.two, z); W.CELL_ASPECT && sparkFrame(z, dt); }
    for (const c of z.entities) if (/^high_crumb/.test(c.id) && !c.eaten && Math.abs(c.x - p.x) < 2 && c.y === p.y && G.state.hp < G.stats().maxHp && e) { eatCrumb(z, c); G.heal(Math.round(G.stats().maxHp * 0.06)); z.float(p.x, p.y, '+' + Math.round(G.stats().maxHp * 0.06), '#8ab17d', 0.8); break; }
    frame0(z, dt); H.frame(z, dt);
  };
})();
