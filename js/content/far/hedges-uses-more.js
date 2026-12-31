// EIGHT MORE ONE-OFFS OF THE FAR HEDGES: how each is drawn, and what you can do there (docs/wiki/74-far-ground.md, "What each place does").
// Drawings go on the theme's own list (T.ones); the rules use FAR.use (uses.js). One simple rule each, once a trip.
//   wateringcan  tip it over the bed: a hedge, a pear tree or a plant that bites whatever comes near it grows there, and stays
//   ants         a line of ants walks off with the picnic. Their hill is in another place; what's in it is yours
//   magpie       up to N.magpie.most of one of your finds for what's under its wing: nothing, as much, or twice as much. Worth the same on average
//   snail        carries you at a walk, and nothing can hurt you. It stops short of the job, a boss, a rare place and the ways out
//   mole         comes up out of one hill after another; hit it N.mole.hits times
//   kite         over one hedge, the way the wind blows; you see something from up there
//   gnomes       four look up and one looks at the heap to dig
//   egg          carry it far enough without breaking it, and what hatches walks with you and finds things in places you haven't been with it
// What has to outlast a reload is in trip.hed[place number] (mem).
(function () {
  const FAR = G.farground, W = G.world, RL = G.realm, fx = W.fx, AS = W.CELL_ASPECT, L = G.twilight.life, T = FAR.themes.hedges, BUG = 'gloambeetle';
  const N = T.MORE = {
    can: { pour: 1.4, wide: 25, pears: 5, pear: 45, bite: 60, reach: 13, every: 1.5, tell: 0.75, share: 0.4, boss: 0.05 },
    ants: { near: 60, far: 300, bite: 30 },
    magpie: { most: 4, none: 0.25, twice: 0.25 },
    snail: { speed: 12, most: 240, least: 45, short: 13, stick: 9, stuck: 5 },
    mole: { hits: 3, up: [1.05, 0.85, 0.7], under: 0.6 },
    kite: { least: 24, most: 100, saves: 30, speed: 24, high: 9 },
    egg: { far: [420, 280], shells: 3, hard: 0.04, atk: 0.5, finds: 4, chance: 0.25 },
  };
  const say = (t, c) => W.log(t, c || 'c-acc'), sd = L.sd, pickOf = (r, l) => l[Math.floor(r() * l.length)], num = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n] || String(n);
  const mem = (q) => { const t = FAR.trip(), m = (t.hed = t.hed || {}); return (m[q.n] = m[q.n] || {}); }, spend = (q) => { FAR.trip().used['u' + q.n] = true; };
  const X = (q, x, w = 1) => q.x + (q.flip ? q.w - x - w : x), Y = (q, y) => q.y + y;   // a cell of the drawing (or the left end of w of them) in the zone, whichever way round it was put down
  const inside = (q, o, m = 0) => o.x >= q.x - m && o.x < q.x + q.w + m && o.y >= q.y - m && o.y < q.y + q.h + m;
  const kindAt = (z, x, y) => { const A = z.far, i = A.own[y * z.w + x], q = i >= 0 && A.places[i]; return q ? q.kind : ''; }, closed = (z, x, y) => ['spot', 'rare'].includes(kindAt(z, x, y));   // where the job's big thing is, or a rare place
  const clear = (z, q, name, code) => { for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) if (z.tileAt(x, y).name === name) { z.setTile(x, y, z.far.codeOf(code)); z.far.reach[y * z.w + x] = 1; } z.dmapKey = ''; };

  // Pictures that move or change. `¬` is a blank that covers what's under it (an en space: the engine lets the floor show through a hard one and drops a plain one at the edge)
  const BLANK = '\u2002', FLIP = { '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<', '◖': '◗', '◗': '◖' }, turned = (rows) => { const w = Math.max(...rows.map((r) => Array.from(r).length)); return rows.map((r) => Array.from(r.padEnd(w)).reverse().map((c) => FLIP[c] || c).join('')); };
  const look = (rows, paint, flip) => { const w = Math.max(...rows.map((r) => Array.from(r).length)), at = (c, i, j) => paint(c === BLANK ? '¬' : c, flip ? w - 1 - i : i, j) || {}; return { sprite: (flip ? turned(rows) : rows).map((r) => r.replace(/¬/g, BLANK)), spriteColor: (c, i, j) => at(c, i, j).color, spriteBg: (c, i, j) => (c === ' ' ? null : at(c, i, j).bg || null) }; };
  G.registerEntityKind('hedprop', { layer: 2, remember: true, verb: () => null, defaults: { solid: false, glyph: '\u00a0', color: '#ffffff', name: '' } });
  const prop = (z, id, x, y, rows, paint, o) => { const old = z.find(id); if (old) z.remove(old); return z.spawn(Object.assign({ kind: 'hedprop', id, x, y, spriteAnchor: { x: 0, y: 0 }, spriteWhole: true }, look(rows, paint), o)); };

  // ================================================================ the drawings
  const S = (name, desc, paint, o) => Object.assign({ name, desc, solid: true, paint }, o), round4 = (w, h) => [[0, h >> 1], [w - 1, h >> 1], [w >> 1, 0], [w >> 1, h - 1]];
  const plot = (P, tile, rim) => { const cx = (P.w - 1) / 2, cy = (P.h - 1) / 2; if (rim) P.oval(cx, cy, P.w / 2, P.h / 2, rim); P.oval(cx, cy, P.w / 2 - (rim ? 1.6 : 0), P.h / 2 - (rim ? 0.9 : 0), tile); };
  const HILLS = [[5, 5], [20, 2], [36, 4], [45, 9], [31, 9], [14, 10], [26, 14]], HEAPS = 5, GAP = 12, EYES = 4;
  T.ones.push(
    { id: 'wateringcan', w: 61, h: 19, doors: round4(61, 19), slots: [{ x: 6, y: 13, w: 13, h: 4, takes: ['small', 'nothing'] }], draw(P) { plot(P, 'rough'); P.oval(17, 12, 13, 2.2, 'shade'); P.oval(42, 12, 14.5, 3.7, 'kerb'); P.oval(42, 12, 13, 2.8, 'soil');
      P.art(5, 1, [
        '      .-=======-.                      ',
        '     //         \\\\              .--.  ',
        '  .-.||_________||            _/¬¬¬\\ ',
        ' //  (¬¬¬¬¬¬¬¬¬¬¬¬¬)       _.-\'¬\\¬:¬:\\',
        '||   |¬¬¬¬¬¬¬¬¬¬¬¬¬|    _.-\'¬¬¬.-\'\\¬:¬/',
        '||   |¬¬¬¬¬¬¬¬¬¬¬¬¬| _.-\'¬¬¬.-\'    \'-\' ',
        '||   |=============|\'¬¬¬¬.-\'          ',
        ' \\\\  |¬¬¬¬¬¬¬¬¬¬¬¬¬|¬¬.-\'             ',
        '  \'-.|¬¬¬¬¬¬¬¬¬¬¬¬¬|-\'                ',
        '     |¬¬¬¬¬¬¬¬¬¬¬¬¬|                  ',
        '     \'-------------\'                  '], S('a giant watering can', 'A watering can as big as a garden shed.', (c, i, j) => { const body = i > 4 && i < 20 && j > 1, k = body ? (i < 8 ? 0 : i < 14 ? 1 : 2) : i > 19 ? (j < 4 ? 0 : 1) : 1; return { color: c === ':' ? '#0e2430' : j === 6 && c === '=' ? '#f0cc70' : ['#c8ecf0', '#8cc8d4', '#5a94a8'][k], bg: body || i > 19 ? ['#3a7a8c', '#2a6074', '#1b4356'][k] : undefined }; })); } },
    { id: 'ants', w: 49, h: 17, doors: round4(49, 17), slots: [{ x: 2, y: 5, w: 7, h: 5, takes: ['foes', 'small', 'nothing'] }], draw(P) { plot(P, 'rough'); const cloth = (c, i, j) => { const on = (Math.floor(i / 4) + Math.floor(j / 2)) % 2; return { color: '#ffffff', bg: on ? '#9a3040' : '#cfc4b8' }; };
      P.art(11, 3, Array.from({ length: 11 }, (_, j) => (j ? '' : ' ') + '¬'.repeat(j && j < 10 ? 29 : 27)), { name: 'a picnic blanket', desc: 'A checked picnic blanket. Ants have carried most of the picnic off into the hedges.', paint: (c, i, j) => cloth(c, i, j) });
      P.art(12, 4, ['   .-"""-.   ', '  /¬¬¬¬¬¬¬\\  ', '.===========.', '|#|#|#|#|#|#|', '|#|#|#|#|#|#|', '\'===========\''], S('a picnic basket', 'An empty picnic basket.', (c, i, j) => ({ color: j < 2 ? '#c89850' : c === '=' ? '#f0c878' : c === '#' ? '#a87838' : '#d8a858', bg: j < 2 ? (c === '¬' ? '#7a2834' : undefined) : '#4a3214' })));
      P.art(27, 4, ['   _.o._   ', ' .\'~~~~~\'. ', '(~~~~~~¬/  ', '|=====¬/   ', '|~~~~~|    ', '\'-----\'    '], S('a cake', 'A big pink cake with a cherry on top.', (c, i, j) => ({ color: c === 'o' ? '#ff5a5a' : j < 2 ? '#ffd8e8' : c === '=' ? '#fff0c8' : '#e8a878', bg: j < 3 ? '#a8587c' : '#7a4a30' })));
      P.art(15, 11, ['/^\\ /^\\', '\'-\' \'-\''], S('some sandwiches', 'Two cucumber sandwiches, which the ants are leaving till last.', (c) => ({ color: '#fff0d0', bg: '#5a7a40' })));
      P.art(28, 11, [' ._. ', '(___)>'], S('a teapot', 'A teapot full of cold tea.', () => ({ color: '#dfe8ff', bg: '#46568a' }))); } },
    { id: 'magpie', w: 47, h: 19, doors: round4(47, 19), slots: [{ x: 3, y: 12, w: 9, h: 4, takes: ['small', 'nothing'] }], draw(P) { plot(P, 'lawn'); P.oval(23, 15, 13, 2, 'shade');
      P.art(9, 1, [
        '                 .-""-.       ',
        '                /¬¬¬°¬¬\\___   ',
        '                |¬¬¬¬¬¬.__¬>  ',
        '               _/¬¬¬¬¬¬|      ',
        '          _.-\'¬¬¬¬¬¬¬¬/       ',
        '      _.-\'¬¬¬¬¬¬¬¬¬%%%%|      ',
        '  _.-\'¬¬¬¬¬¬¬¬¬¬¬%%%%%/       ',
        '-\'¬¬¬¬¬¬¬.-\'\'-.%%%%%/        ',
        '\'-.._.-\'       ||  ||          '], S('a magpie', 'A giant magpie with something tucked under one wing.', (c, i, j) => ({ color: c === '°' ? '#ffffff' : c === '%' ? '#ffffff' : i > 23 && j < 3 ? '#e8c050' : c === '|' && j === 8 ? '#a89070' : '#9ab0e8', bg: j === 8 ? undefined : c === '%' ? '#c8ccdc' : i > 23 && j < 3 ? '#5a4814' : i < 14 && j > 3 ? '#1e3a78' : '#161a34' })));
      P.art(11, 10, ['   _,-~\\-/~-/~\\~-/~-,_   ', ' /~\\/-~\\~/-\\~-/~\\-/~\\/~\\ ', '(\\~/-\\/~-\\/~/-\\~/\\-~/\\~/)', ' \'-\\~/-~\\/-~\\~/-/~\\-/~-\' '], S('a nest', 'The magpie\'s nest, with about a hundred teaspoons woven into it.', (c, i, j) => ({ color: (i * 7 + j * 5) % 11 === 0 ? '#f8fbff' : (i + j) % 3 ? '#a8845a' : '#7a5c3a', bg: j < 2 ? '#33230f' : '#22170a' }))); } },
    { id: 'snail', w: 51, h: 17, doors: round4(51, 17), slots: [], draw(P) { plot(P, 'lawn'); const lettuce = (x, y) => P.art(x, y, [' .~~. ', '(~{}~)', ' \'--\' '], S('a lettuce', 'A lettuce with some very big bites out of it.', (c, i, j) => ({ color: j ? '#8ad070' : '#c8f0a0', bg: '#24502a' })));
      for (let k = 0; k < 6; k++) lettuce(4 + k * 8, k % 2 ? 13 : 1 + (k === 0 || k === 5 ? 3 : 0)); P.art(2, 9, ['  ~·~~·~  ~~·~  '], { name: 'a trail of slime', desc: 'A trail of slime, still wet.', color: '#a8d8d0', bg: '#1c3a34' }); } },
    { id: 'mole', w: 57, h: 19, doors: round4(57, 19), slots: [], draw(P) { plot(P, 'lawn2', 'kerb'); for (const [x, y] of HILLS) P.art(x, y, ['   .---.   ', ' .\'~-~-~\'. ', '(~-~~-~~-~)'], S('a molehill', 'A molehill, in the middle of what used to be a good lawn.', (c, i, j) => ({ color: j === 0 ? '#c8a070' : i < 6 ? '#a88050' : '#7a5834', bg: j === 0 ? undefined : i < 6 ? '#4a3218' : '#33210f' }))); } },
    { id: 'kite', w: 49, h: 21, doors: round4(49, 21), slots: [{ x: 4, y: 13, w: 11, h: 5, takes: ['foes', 'small'] }], draw(P) { plot(P, 'lawn'); kiteArt(P, 13, 1);
      P.art(23, 12, [' \'-.∞.   ', '      \'. ', '       ∞ ', '     .\'  ', '   ∞\'    ', '   \'-.   '], { name: 'a kite', desc: 'A huge red and yellow kite, tied to a post and pulling hard.', solid: true, paint: (c) => ({ color: c === '∞' ? '#ffd860' : '#c8c0d8' }) });
      P.art(29, 17, ['[=]', '|¬|'], S('a post', 'A wooden post for tying a kite to.', (c, i, j) => ({ color: j ? '#a87848' : '#d8c8a0', bg: '#33220f' }))); } },
    { id: 'gnomes', w: 63, h: 19, doors: [[0, 11], [62, 11], [31, 18]], slots: [], draw(P) { P.rect(0, 0, 63, 19, 'lawn'); P.frame(0, 0, 63, 19, 'rough', 2, 1); P.rect(2, 1, 59, 2, 'box');
      for (let g = 0; g < HEAPS; g++) { const x = 3 + g * GAP, hue = [['#f07060', '#7a2220'], ['#70a8f0', '#20407a'], ['#f0c860', '#6a4c14'], ['#90d070', '#2c5a24'], ['#c890e8', '#4a2a6a']][g];
        P.art(x, 0, ['    .    ', '   /¬\\   ', '  /¬¬¬\\  ', ' /_____\\ ', ' |¬¬¬¬¬| ', '(|¬¬o¬¬|)', ' \\#####/ ', ' /\\###/\\ ', ' |=[#]=| ', ' (__|__) '], S('a garden gnome', 'A garden gnome in a pointed hat.', (c, i, j) => ({ color: j < 4 ? hue[0] : c === '#' ? '#f4f0f8' : c === 'o' ? '#ff9a80' : j < 6 ? '#e8b890' : c === '=' ? '#f0d070' : hue[0], bg: j === 0 ? undefined : j < 4 ? hue[1] : c === '#' ? '#a8a4b8' : j < 6 ? '#c08a64' : j === 9 ? '#2a1c12' : hue[1] })));
        P.art(x + 1, 13, [' .-~-. ', '(~-~-~)'], S('a heap of earth', 'A heap of freshly dug earth.', (c, i, j) => ({ color: j ? '#b08a5c' : '#d0a874', bg: j ? '#3e2a14' : undefined }))); } } },
    { id: 'egg', w: 45, h: 19, doors: round4(45, 19), slots: [{ x: 3, y: 11, w: 7, h: 4, takes: ['small', 'nothing'] }], draw(P) { plot(P, 'rough'); P.oval(22, 14, 15, 3, 'hay'); P.oval(22, 9, 9, 4, 'hay');
      P.art(15, 2, ['     .--.     ', '   .\'¬¬¬¬\'.   ', '  /¬¬.¬¬¬¬°\\  ', ' /¬¬¬¬¬°¬¬¬¬\\ ', ' |¬°¬¬¬¬¬¬.¬| ', ' |¬¬¬.¬¬¬¬¬¬| ', ' \\¬¬¬¬¬¬°¬¬¬/ ', '  \\¬°¬¬¬¬¬¬/  ', '   \'-.__.-\'   '], S('a giant egg', 'A blue egg as tall as you are.', (c, i, j) => { const l = (i - 4) / 9 + j / 8; return { color: '°.'.includes(c) && i > 2 && i < 11 && j > 1 && j < 8 ? '#3a5a70' : l < 0.9 ? '#ffffff' : '#c8e4f0', bg: (l < 0.5 ? '#b4dcec' : l < 1.1 ? '#8cbcd4' : '#5c8ca8') }; }));
      P.art(8, 11, ['_/\\-~/\\_-~\\/~-_/\\~-/\\-~/\\_/\\_', '\\~/-\\/~-/\\~\\-/~\\/-~\\/~-/\\~-/\\', ' \'-~\\/-~\\/~-/\\~/\\-~/\\-~/-~-\' '], S('a nest', 'A nest made out of whole branches.', (c, i, j) => ({ color: (i + j) % 3 ? '#b08a5a' : '#7e5e3a', bg: j === 1 ? '#33230f' : '#22170a' }))); } },
  );
  function kiteArt(P, x, y) { P.art(x, y, ['          .^.          ', '        ./¬|¬\\.        ', '      ./¬¬¬|¬¬¬\\.      ', '    ./¬¬¬¬¬|¬¬¬¬¬\\.    ', '  ./¬¬¬¬¬¬¬|¬¬¬¬¬¬¬\\.  ', ' <=========+=========> ', '   \'\\¬¬¬¬¬¬|¬¬¬¬¬¬/\'   ', '      \'\\¬¬¬|¬¬¬/\'      ', '        \'\\¬|¬/\'        ', '           V           ', '           |           '], S('a kite', 'A huge red and yellow kite, tied to a post and pulling hard.', kitePaint)); }
  function kitePaint(c, i, j) { const l = i < 11, u = j < 5, out = '.\''.includes(c); return { color: '|+='.includes(c) ? '#f8f0d8' : l === u ? '#ffb0a0' : '#ffe8a0', bg: j > 8 || j === 0 || out ? undefined : l === u ? '#a83a34' : '#b8882a' }; }

  // ================================================================ THE WATERING CAN
  const CROWN = ['   .-~~-.   ', ' .(♣♣♣♣♣♣). ', '(♣♣♣♣♣♣♣♣♣♣)', '(♣♣♣♣♣♣♣♣♣♣)', ' \'(♣♣♣♣♣♣)\' ', '    ¬||¬    ', '    _||_    '], MAW = { shut: [' .vVVVv. ', '(¬¬¬¬¬¬¬)', ' \'^ΛΛΛ^\' ', '   \\|    ', '  ~\\|/~  '], open: ['\\VVVVVVV/', ' \\¬¬¬¬¬/ ', ' /ΛΛΛΛΛ\\ ', '    |/   ', '  ~\\|/~  '] };
  const mawPaint = (c, i, j) => ({ color: 'vVΛ^'.includes(c) ? '#fff8e0' : j > 2 ? '#7cc874' : '#ff8a9a', bg: j > 2 ? undefined : c === '¬' ? '#6a1428' : '#a8304a' });
  const bed = (q) => ({ x: X(q, 42), y: Y(q, 12) });
  function grow(z, q, k) {
    const c = bed(q), m = mem(q);
    if (k === 'wall') { const h = N.can.wide >> 1; for (let y = c.y - 1; y <= c.y + 1; y++) for (let x = c.x - h; x <= c.x + h; x++) { z.setTile(x, y, z.far.codes.wall); z.far.reach[y * z.w + x] = 0; } z.dmapKey = '';
      const out = (o) => (Math.abs(o.x - c.x) <= h && Math.abs(o.y - c.y) <= 1 ? FAR.ground(z, { x: o.x, y: c.y + (o.y < c.y ? -2 : 2) }, 0) : null); for (const o of z.entities) { const g = out(o); if (g) { o.x = g.x; o.y = g.y; } } const g = out(z.player); if (g) W.teleport(g.x, g.y); }   // whoever stood in the bed is pushed out in front of it or behind it
    else if (k === 'fruit') { prop(z, 'hed_tree' + q.n, c.x, c.y + 1, CROWN, (ch, i, j) => (j > 4 ? { color: '#a87848', bg: ch === '|' ? '#33220f' : undefined } : { color: (i * 7 + j * 5) % 11 === 3 ? '#e8e070' : i + j * 2 < 7 ? '#94d07c' : '#5a9a58', bg: i + j * 2 < 7 ? '#28502c' : '#193520' }), { spriteAnchor: { x: 5, y: 6 }, solid: true, name: 'a pear tree', desc: 'A pear tree that\'s about a minute old.' });
      m.ate = m.ate || []; for (let i = 0; i < N.can.pears; i++) if (!m.ate.includes(i)) { const g = FAR.ground(z, { x: c.x - 10 + i * 5, y: c.y + 2 + (i % 2) }, 0); if (!z.find('hed_pear' + q.n + i)) z.spawn({ kind: 'hedpear', id: 'hed_pear' + q.n + i, x: g.x, y: g.y, q, i }); } }
    else z.spawn({ kind: 'hedmaw', id: 'hed_maw' + q.n, x: c.x, y: c.y });
  }
  G.registerEntityKind('hedpear', { layer: 2, remember: true, verb: () => 'eat it', defaults: { solid: false, glyph: 'ó', color: '#e8e070', name: 'a pear', desc: 'A ripe pear.' }, onStep(e, z) { const m = mem(e.q); if (m.ate.includes(e.i)) return; m.ate.push(e.i); z.remove(e); G.heal(N.can.pear); z.float(e.x, e.y - 1, 'crunch', '#e8e070', 0.7); W.logOnce('hedpear', 'You eat the pear and feel better.', 'c-good'); } });
  // rooted where it grew. It bites whatever is nearest: you, or a creature
  G.registerEntityKind('hedmaw', { layer: 3, remember: true, verb: () => null, defaults: { solid: true, glyph: 'W', color: '#ff8a9a', name: 'a plant with teeth', desc: 'A plant with teeth. It bites anything that comes near it, and it can\'t tell you from a spider.' },
    init(e) { Object.assign(e, look(MAW.shut, mawPaint), { spriteAnchor: { x: 4, y: 4 }, spriteWhole: true, cd: 1.2 }); },
    onTick(e, dt, z) { const p = z.player; if (z.dying) return; if ((e.shutT = (e.shutT || 0) - dt) <= 0 && e.wide) { e.wide = false; Object.assign(e, look(MAW.shut, mawPaint)); } e.cd -= dt; if (e.cd > 0) return;
      const near = FAR.foes(z).filter((o) => !o.hidden).concat(z.rlCarry ? [] : [p]).map((o) => [o, sd(o, e)]).filter(([, d]) => d <= N.can.reach).sort((a, b) => a[1] - b[1])[0]; if (!near) return;
      const c = { x: near[0].x, y: near[0].y }, cells = L.patch(z, c, 4, 1); if (!cells.length) return; e.cd = N.can.every + N.can.tell; e.wide = true; e.shutT = N.can.tell + 0.2; Object.assign(e, look(MAW.open, mawPaint));
      z.telegraph(cells, N.can.tell, () => { fx.add(z, { life: 0.28, layer: 'air', draw(pen, t, k) { const f = k < 0.5 ? 1 : 2 - k * 2, x = e.x + (c.x - e.x) * f, y = e.y - 3 + (c.y - e.y + 3) * f; for (let i = 0; i <= 8; i++) { const u = i / 8; pen.put(e.x + (x - e.x) * u, e.y - 1 + (y - e.y + 1) * u, '●', [90, 170, 90], [20, 60, 30]); } MAW.shut.slice(0, 3).forEach((r, j) => Array.from(r).forEach((ch, i) => { if (ch !== ' ') pen.put(x - 4 + i, y - 1 + j, ch === '¬' ? '\u00a0' : ch, [255, 240, 220], [168, 48, 74]); })); } });
        for (const o of FAR.foes(z)) if ((o.sprite ? W.spriteCells(o) : [o]).some((s) => cells.some((v) => v.x === s.x && v.y === s.y))) W.damageEnemy(o, Math.max(1, Math.round(o.maxHp * (o.boss ? N.can.boss : N.can.share))), { src: 'plant' });
        if (!z.rlCarry && L.onYou(z, cells)) L.hurt(N.can.bite * FAR.hard(), 'the plant with teeth'); }, '#e8506a', { style: 'shadow', full: true }); } });
  const GREW = { wall: ['A hedge grows straight up out of the bed.', 'c-acc'], fruit: ['A pear tree grows out of the bed and drops ' + num(N.can.pears) + ' ripe pears.', 'c-good'], bite: ['A plant with teeth grows out of the bed, and it\'s hungry.', 'c-bad'] };
  FAR.use('wateringcan', { part: 'a giant watering can', name: 'the watering can', verb: 'tip it over', ask: 'The watering can is full to the brim. If you tip it over, the flower bed gets watered, and something will grow there.', roll: (r) => pickOf(r, ['fruit', 'fruit', 'wall', 'bite']),
    go(z, q, k) { q.pour = N.can.pour; const a = { x: X(q, 40), y: Y(q, 5) }, b = bed(q); say('You lean on the watering can until it tips, and water pours all over the bed.'); fx.shake(z, 2, 0.3); fx.add(z, { life: N.can.pour, layer: 'air', draw(pen, t) { for (let i = 0; i < 46; i++) { const u = (fx.hash(i, 1, 2) + t * 1.7) % 1, s = fx.hash(i, 3, 4) * 2 - 1, x = a.x + (b.x - a.x) * u + s * (2 + 11 * u), y = a.y + (b.y - a.y) * u * (0.45 + 0.55 * u); if (t > u * 0.5) pen.put(x, y, u > 0.93 ? '°' : i % 3 ? '\'' : '|', [150, 210, 255], u > 0.93 ? [30, 60, 100] : null); } } }); },
    enter(z, q, k, used) { if (used) grow(z, q, k); },
    frame(z, q, k, dt) { if (!(q.pour > 0)) return; q.pour -= dt; if (q.pour > 0) return; const c = bed(q); grow(z, q, k); fx.shake(z, 3, 0.5); fx.bits(z, c.x, c.y, { n: 40, glyphs: ',;\'♣.', colors: ['#7cc874', '#4e9458', '#8a6a44'], speed: 26, life: 0.9, up: 8, w: 18 }); say(...GREW[k]); } });

  // ================================================================ THE ANTS
  const HILL = ['       .^.       ', '     .\'~-~\'.     ', '   .\'~-~O~-~\'.   ', ' .\'~-~~-~-~~-~\'. ', '(~-~~-~-~~-~-~~-)'], CRUMB = [[255, 170, 200], [150, 220, 110], [255, 225, 120], [240, 235, 225]];
  // the first place far enough off, by a way that doesn't cross the job's big thing or a rare place: worked out once, and kept
  function hillFor(z, q) {
    const from = FAR.ground(z, { x: X(q, 44), y: Y(q, 12) }, 0), d = FAR.flow(z, [from]), busy = z.far.chests.concat(z.far.targets, z.far.foes, z.far.out || []), r = G.mapkit.rng((FAR.trip().seed + q.n * 131) >>> 0); const l = z.far.places.filter((o) => ['room', 'one', 'feature'].includes(o.kind) && o !== q && o.depth >= 0).map((o) => [o, r()]).sort((a, b) => a[1] - b[1]);
    // with open ground all round it; failing that, with its back in the hedge
    for (const [near, top] of [[N.ants.near, -5], [N.ants.near / 2, 1]]) for (const [o] of l) for (let k = 0; k < 24; k++) { const x = o.x + 11 + Math.floor(r() * (o.w - 22)), y = o.y + 6 + Math.floor(r() * (o.h - 8)); if (o.w < 23 || o.h < 9) break; const at = d[y * z.w + x]; if (at < near || at > N.ants.far) continue; let ok = !busy.some((c) => Math.abs(c.x - x) < 12 && Math.abs(c.y - y) < 5); for (let j = top; j <= 2 && ok; j++) for (let i = -10; i <= 10 && ok; i++) if (z.blocked(x + i, y + j) || !z.far.reach[(y + j) * z.w + x + i]) ok = false; if (!ok) continue; const way = trail(z, d, { x, y: y + 1 }).reverse(); if (way.some((c) => closed(z, c.x, c.y))) break; return { x, y, from }; }
    return null;
  }
  // down the steps of FAR.flow from c to where it was poured from. It goes on the way it was going for as long as it can, so the line has long straights
  function trail(z, d, c) { const out = [c]; let v = d[c.y * z.w + c.x], go = null; while (v > 0) { const to = (go ? [go] : []).concat([[1, 0], [-1, 0], [0, 1], [0, -1]]).find(([a, b]) => d[(c.y + b) * z.w + c.x + a] === v - 1); if (!to) break; go = to; c = { x: c.x + to[0], y: c.y + to[1] }; v--; out.push(c); } return out; }
  G.registerEntityKind('hedhill', { layer: 2, remember: true, verb: (e) => (FAR.isUsed(e.q) ? null : 'dig into it'), defaults: { solid: true, glyph: '▲', color: '#c8a070', name: 'an ant hill', desc: 'A big ant hill. This is where the picnic went.' },
    init(e) { Object.assign(e, look(HILL, (c, i, j) => ({ color: c === 'O' ? '#120a04' : i + j < 9 ? '#e0b880' : '#a07c4c', bg: i + j < 9 ? '#5a3e1e' : '#3c2812' })), { spriteAnchor: { x: 8, y: 4 }, spriteWhole: true, footprint: true }); },
    onBump(e, z) { const q = e.q, k = q.roll; if (FAR.isUsed(q)) return; spend(q); fx.bits(z, z.player.x, z.player.y - 1, { n: 22, glyphs: '.,\'∞', colors: ['#c8a070', '#8a6438', '#d87050'], speed: 24, life: 0.8, up: 6 });
      if (k.in === 'food') { G.heal(999); say('The ants have most of the picnic in here, so you sit down and eat it. You\'re back to full health, and you take ' + FAR.loot(z, e, k.a) + ' as well.', 'c-good'); return; }
      say('Inside the hill, next to the picnic, you find ' + FAR.loot(z, e, k.a) + ' and ' + FAR.loot(z, e, k.b) + '.', 'c-good'); if (k.in === 'cross') { say('Some of the ants are still at home, and they bite your hands.', 'c-bad'); W.hurtPlayer(Math.round(N.ants.bite), 'ants'); } } });
  FAR.use('ants', { roll: (r) => ({ in: pickOf(r, ['finds', 'finds', 'food', 'cross']), a: r(), b: r() }),
    enter(z, q, k, used) { const m = mem(q); if (m.hill === undefined) m.hill = hillFor(z, q); if (!m.hill) return; const h = m.hill; z.spawn({ kind: 'hedhill', id: 'hed_hill' + q.n, x: h.x, y: h.y, q });
      const d = FAR.flow(z, [{ x: h.x, y: h.y + 1 }]), way = q.way = trail(z, d, h.from); const p = z.player, near = () => way.some((c, i) => !(i % 12) && Math.abs(c.x - p.x) < 70 && Math.abs(c.y - p.y) < 24);
      fx.add(z, { life: 1e9, still: () => FAR.isUsed(q) || !near(), draw(pen, t) { if (FAR.isUsed(q)) return; const at = t * 7, n = Math.ceil(at / 5); for (let i = -n; i * 5 + at < way.length; i++) { const s = Math.floor(i * 5 + at), c = way[s], b = way[s + 1]; if (!c || !b || Math.abs(c.x - p.x) > 75 || Math.abs(c.y - p.y) > 26) continue; const g = ((i % 7) + 7) % 7; pen.put(c.x, c.y, '∞', [236, 120, 80]); if (g < 4) pen.put(b.x, b.y, '■', CRUMB[g]); } } }); } });

  // ================================================================ THE MAGPIE: worth the same on average (tools/lib/hedges-ones.js adds it up)
  const WORTH = { twcutting: 1, twsilk: 1, [BUG]: 0.5 };
  // what you get for n of id: k.a says none, as much or twice as much, k.b which thing, k.c rounds a half up or down so that nobody gains by it
  FAR.swap = (id, n, k) => { const m = N.magpie, times = k.a < m.none ? 0 : k.a > 1 - m.twice ? 2 : 1, l = Object.keys(WORTH).filter((o) => o !== id), to = l[Math.floor(k.b * l.length)], got = Math.floor(n * times * WORTH[id] / WORTH[to] + k.c); return got > 0 ? { [to]: got } : {}; };
  FAR.use('magpie', { part: 'a magpie', name: 'the magpie', verb: 'swap something', free: true, roll: (r) => ({ a: r(), b: r(), c: r() }), can: (z, q) => { if (!FAR.isUsed(q)) return true; say('The magpie has swapped once today and won\'t do it again.', 'muted'); return false; },
    go(z, q, k) { const t = FAR.trip(), l = Object.keys(WORTH).map((id) => [id, Math.min(N.magpie.most, FAR.loose(t, id))]).filter(([, n]) => n > 0); if (!l.length) return say('The magpie has something under its wing to swap, but you haven\'t found any cuttings, silk or beetles yet.');
      G.ui.dialog([{ who: 'the magpie', text: 'The magpie has something under its wing and won\'t show you what. It wants something of yours for it.' }], l.map(([id, n]) => ({ label: 'swap ' + FAR.said({ [id]: n }), fn: () => { if (FAR.isUsed(q) || FAR.loose(t, id) < n) return; spend(q); t.got[id] -= n; const b = FAR.swap(id, n, k), got = Object.entries(b); for (const [i, c] of got) FAR.find(z, i, c); fx.bits(z, z.player.x, z.player.y - 3, { n: 14, glyphs: '\'`,', colors: ['#ffffff', '#9ab0e8', '#2a3468'], speed: 18, life: 1, up: 4 }); say(got.length ? 'The magpie takes ' + FAR.said({ [id]: n }) + ' and gives you ' + FAR.said(b) + '.' : 'The magpie takes ' + FAR.said({ [id]: n }) + ' and gives you a bottle top.', got.length ? 'c-good' : 'c-bad'); } })).concat([{ label: 'keep your things', esc: true, fn: () => {} }])); } });

  // ================================================================ THE SNAIL
  const SNAIL = ['      .-~~~~-.         o   o', '    .\'¬.----.¬\'.       |   |', '   /¬¬/¬.--.¬\\¬¬\\     _|___|', '  |¬¬|¬(¬o¬¬)¬|¬¬|  .\'¬¬¬°¬\\', '   \\¬¬\\¬\'--\'¬/¬¬/.-\'¬¬¬¬¬¬_|', ' _.-\\¬¬\'----\'¬¬/¬¬¬¬¬¬¬¬¬/ ', '(¬¬¬¬\'-.____.-\'¬¬¬¬¬¬¬.-\'  ', ' \'~~~~~~~~~~~~~~~~~~~\'     '];
  const snailPaint = (c, i, j) => { const shell = i > 2 && i < 18 && j < 6 && !(j === 5 && i < 5) && !(j === 4 && i > 16); return shell ? { color: '@.-\'|/\\~'.includes(c) ? (i + j < 12 ? '#ffd0b0' : '#e0907a') : '#ffd0b0', bg: i + j < 9 ? '#a04a3c' : i + j < 15 ? '#843430' : '#622426' } : { color: c === '°' ? '#201828' : j < 3 ? '#e8e0a8' : '#d8d49a', bg: j < 2 || j === 7 ? undefined : c === '°' ? '#ffffff' : i > 14 && j < 5 ? '#8e9450' : '#727a3c' }; };
  G.registerEntityKind('hedsnail', { layer: 3, remember: true, verb: (e) => (e.st === 'here' ? 'climb on' : null), defaults: { solid: true, glyph: '@', color: '#ffd8a0', name: 'a giant snail', desc: 'A snail with a shell big enough to sit on.' },
    init(e) { e.st = 'here'; snailLook(e, 1); Object.assign(e, { spriteWhole: true, footprint: true }); },
    onBump(e, z) { if (e.st !== 'here') return; G.ui.dialog([{ who: 'a giant snail', text: 'The snail doesn\'t mind being ridden. It only goes at a walk, and it decides where to, but nothing can hurt you while you\'re up there. If you try to walk anywhere, you\'ll jump off.' }], [{ label: 'climb on', fn: () => ride(z, e) }, { label: 'leave it', esc: true, fn: () => {} }]); },
    onTick(e, dt, z) {
      if (e.st === 'off') { e.offT += dt; if ((e.mv = (e.mv || 0) + dt * N.snail.speed) >= 1) { e.mv -= 1; e.x += e.side; } if (e.offT > 5) z.remove(e); else if (e.offT > 3.5) e.fade = 1 - (e.offT - 3.5) / 1.5; return; }
      if (e.st !== 'ridden') return; const c = z.rlCarry; if (!c || !c.snail) return; const x = z.player.x, y = z.player.y; if (x !== e.x) snailLook(e, x > e.x ? 1 : -1); e.x = x; e.y = y;
      for (const o of FAR.foes(z)) if (!o.boss && !o.hidden && sd(o, e) < N.snail.stick && !(o.stun > 1)) { o.stun = N.snail.stuck; z.float(o.x, o.y - 1, 'stuck', '#a8d8d0', 0.9); W.logOnce('hedslime', W.theName(o.name) + ' has got stuck in the snail\'s slime.', 'c-good'); } } });
  const snailLook = (e, side) => { if (e.side === side) return; e.side = side; Object.assign(e, look(SNAIL, snailPaint, side < 0), { spriteAnchor: { x: side < 0 ? 17 : 10, y: 7 } }); };
  // Where it goes: near a part of the job, near a chest, or to some room. Never on into the ground of the job's big thing or of a rare place, nor up to anything that
  // ends the job or the trip (N.snail.short): you walk the last of it yourself. The longest ride is N.snail.most
  function route(z, k, start) {
    const A = z.far, t = FAR.trip(), d = FAR.flow(z, [start]), of = (c) => d[c.y * z.w + c.x], ends = [A.spawn].concat(A.out || []), r = G.mapkit.rng(Math.floor(k.b * 1e9)), rooms = A.places.filter((o) => o.kind === 'room').map((o) => FAR.ground(z, { x: Math.round(o.cx), y: Math.round(o.cy) }, 0)).sort(() => r() - 0.5);
    const to = { job: () => FAR.jobAt(z), chest: () => A.chests.filter((c, i) => !t.used['c' + i]), room: () => rooms };
    for (const what of [k.to, 'chest', 'room']) { const l = to[what]().map((c) => FAR.ground(z, c, 0)).filter((c) => of(c) >= N.snail.least); if (what !== 'room') l.sort((a, b) => of(a) - of(b));
      for (const c of l.slice(0, 12)) { const way = trail(z, d, c).reverse(), out = []; let len = 0, why = 'there'; for (let i = 0; i < way.length; i++) { const p = way[i], q = way[Math.min(way.length - 1, i + 8)]; if (closed(z, q.x, q.y)) { why = 'big'; break; } if (sd(p, c) < N.snail.short || (i > 20 && ends.some((o) => sd(o, p) < N.snail.short + 4))) break; if (i) len += p.y !== way[i - 1].y ? AS : 1; if (len > N.snail.most) { why = 'full'; break; } out.push(p); } if (len >= N.snail.least) return { way: out, len, why, what }; } }
    return null;
  }
  const STOPS = { there: 'The snail has found some leaves it likes, so you climb down.', full: 'The snail has gone as far as it wants to, so you climb down.', big: 'The snail won\'t go any nearer to what\'s in there, so you climb down.' };
  function ride(z, e) {
    const q = e.q, p = z.player, w = route(z, q.roll, { x: p.x, y: p.y }); if (e.st !== 'here') return; if (!w) return say('The snail doesn\'t want to go anywhere just now.', 'muted');
    if (!RL.carry(z, { path: w.way, secs: w.len / N.snail.speed, height: () => 7, thud: false, onBlow(zz) { say('You jump down off the snail.'); RL.endCarry(zz); }, onEnd(zz, short) { e.st = 'off'; e.offT = 0; e.solid = false; e.footprint = false; if (!short) say(STOPS[w.why]); } })) return say('You can\'t climb up just now.', 'muted');
    z.rlCarry.snail = true; e.st = 'ridden'; e.solid = false; e.footprint = false; spend(q); say('You climb up on the shell, and the snail sets off.', 'c-good'); console.log('[far] snail to', w.what, Math.round(w.len), w.why);
  }
  FAR.use('snail', { roll: (r) => ({ to: pickOf(r, ['job', 'job', 'chest', 'room']), b: r() }), enter(z, q, k, used) { if (!used) z.spawn({ kind: 'hedsnail', id: 'hed_snail' + q.n, x: X(q, 23), y: Y(q, 11), q }); } });

  // ================================================================ THE MOLE
  const MOLE = ['   .---.   ', '  /-¬¬¬-\\  ', ' (¬¬(")¬¬) ', 'www\\_U_/www'], molePaint = (c, i, j) => { const nose = j === 2 && i > 3 && i < 7, paw = j === 3 && (i < 3 || i > 7); return { color: nose ? '#5a1828' : paw ? '#fff0e8' : c === '-' && j === 1 ? '#ffffff' : c === 'U' ? '#ffffff' : '#d0c8ec', bg: j === 0 ? undefined : nose ? '#ff90a8' : paw ? '#c87888' : '#544c74' }; };
  G.registerEntityKind('hedmole', { layer: 3, remember: false, verb: (e) => (e.hidden ? null : 'hit it'), defaults: { solid: false, hidden: true, glyph: 'm', color: '#9a92b8', name: 'a mole', desc: 'A mole with big pink paws, holding on to the edge of its hill.' }, init(e) { Object.assign(e, look(MOLE, molePaint), { spriteAnchor: { x: 5, y: 3 }, spriteWhole: true, footprint: true }); },
    onBump(e, z) { if (e.hidden || FAR.isUsed(e.q)) return; const q = e.q, k = q.roll, m = mem(q); m.hits = (m.hits || 0) + 1; fx.bits(z, e.x, e.y - 2, { n: 14, glyphs: '*\'·', colors: ['#ffffff', '#ffd8a0'], speed: 26, life: 0.5, up: 4 }); fx.shake(z, 2, 0.15);
      if (m.hits < N.mole.hits) { z.float(e.x, e.y - 4, ['OW', 'OOF'][m.hits - 1] || 'OW', '#ffc0c8', 0.9); return dive(e, z); }
      spend(q); e.hidden = true; e.solid = false; z.float(e.x, e.y - 4, 'ALL RIGHT!', '#ffc0c8', 1.4); fx.bits(z, e.x, e.y, { n: 34, glyphs: '.,\'°', colors: ['#a88050', '#7a5834', '#ffe0a0'], speed: 26, life: 1, up: 9 });
      say(k.in === 'worms' ? 'The mole gives up and throws its hoard at you. Most of it is worms, but you find ' + FAR.loot(z, e, k.a) + ' in among them.' : 'The mole gives up and throws its hoard at you: ' + FAR.loot(z, e, k.a) + ' and ' + FAR.loot(z, e, k.b) + '.', 'c-good'); } });
  const hill = (q, i) => ({ x: X(q, HILLS[i][0], 11) + 5, y: Y(q, HILLS[i][1]) + 2 });
  const dive = (e, z) => { const q = e.q, a = hill(q, e.at), l = HILLS.map((_, i) => i).filter((i) => i !== e.at), b = l[Math.floor(Math.random() * l.length)], c = hill(q, b); e.hidden = true; e.solid = false; e.at = b; e.left = N.mole.under;
    fx.add(z, { life: N.mole.under + 0.15, draw(pen, t) { const u = Math.min(1, t / N.mole.under); for (let s = 0; s < 9; s++) { const v = u - s * 0.05; if (v < 0) break; const x = a.x + (c.x - a.x) * v, y = a.y + (c.y - a.y) * v; for (let i = -1; i <= 1; i++) pen.put(x + i, y, '~-^'[(s + i + 3) % 3], [200 - s * 12, 160 - s * 10, 110 - s * 8], [74, 50, 24]); } } }); };
  FAR.use('mole', { roll: (r) => ({ in: r() < 0.7 ? 'hoard' : 'worms', a: r(), b: r() }), enter(z, q, k, used) { if (!used) z.spawn({ kind: 'hedmole', id: 'hed_mole' + q.n, x: hill(q, 0).x, y: hill(q, 0).y, q, at: q.n % HILLS.length }); },
    frame(z, q, k, dt, used) { const e = used ? null : z.find('hed_mole' + q.n), p = z.player; if (!e) return; if (!inside(q, p) || z.rlCarry) { e.hidden = true; e.solid = false; e.left = 0.5; return; } e.left = (e.left || 0) - dt; if (e.left > 0) return; if (!e.hidden) return dive(e, z);
      const c = hill(q, e.at), up = W.spriteCells(Object.assign({}, e, { hidden: false, x: c.x, y: c.y })); if (up.some((s) => s.x === p.x && s.y === p.y) || FAR.foes(z).some((v) => v !== e && !v.hidden && up.some((s) => W.occupies(v, s.x, s.y)))) return dive(e, z); e.x = c.x; e.y = c.y; e.hidden = false; e.solid = true; e.left = N.mole.up[Math.min(2, mem(q).hits || 0)]; fx.bits(z, c.x, c.y - 1, { n: 12, glyphs: '.,\'', colors: ['#a88050', '#7a5834'], speed: 18, life: 0.5, up: 5 }); } });

  // ================================================================ THE KITE
  const POINTS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  // each way the wind could take you: over the first hedge outside this place to open ground you could have walked to, a good way round. Never the job's big thing's ground or a rare place's
  function winds(z, q) {
    const A = z.far, c = { x: Math.round(q.cx), y: Math.round(q.cy) }, d = FAR.flow(z, [FAR.ground(z, { x: X(q, 24), y: Y(q, 19) }, 0)]), out = [], roomy = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) if (!z.inside(x + i, y + j) || z.tileSolid(x + i, y + j) || !A.reach[(y + j) * z.w + x + i]) return false; return true; };
    for (let w = 0; w < 32; w++) { const a = w / 32 * Math.PI * 2, name = POINTS[Math.round(w / 4) % 8]; let hedge = 0; for (let s = 4; s <= N.kite.most; s++) { const x = Math.round(c.x + Math.cos(a) * s), y = Math.round(c.y + Math.sin(a) * s / AS), far = s; if (x < 8 || y < 6 || x >= z.w - 8 || y >= z.h - 6) break; if (inside(q, { x, y })) continue; if (z.tileSolid(x, y)) { hedge++; continue; } if (hedge < 2 || far < N.kite.least || !roomy(x, y)) continue; if (closed(z, x, y) || z.blocked(x, y) || A.places.some((o) => ['spot', 'rare'].includes(o.kind) && inside(o, { x, y }, 6)) || d[y * z.w + x] < far + N.kite.saves) break; out.push({ name, x, y }); break; } }
    return out;
  }
  const flying = (pen, x, y) => { const rows = ['     .^.     ', '   ./¬|¬\\.   ', ' ./¬¬¬|¬¬¬\\. ', '<=====+=====>', '  \'\\¬¬|¬¬/\'  ', '     \\V/     ', '      |      '], w = Math.round(Math.sin((W.zone || { t: 0 }).t * 5)); rows.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c === ' ') return; const o = i === 6 && j > 5 ? { color: '#c8c0d8' } : { color: '#f8f0d8', bg: '.\''.includes(c) ? null : (i < 6) === (j < 3) ? '#a83a34' : '#b8882a' }; pen.put(x - 6 + i + (j < 6 ? w : 0), y - 8 + j, c === '¬' ? '\u00a0' : c, W.rgb(o.color), o.bg ? W.rgb(o.bg) : null); })); };
  FAR.use('kite', { part: 'a kite', name: 'the kite', verb: 'hold on to it', roll: (r) => ({ a: r(), sees: pickOf(r, ['chest', 'chest', 'big', 'cow']) }), ask: (z, q) => 'The kite is pulling hard at its post, and the wind\'s blowing ' + q.wind.name + '. If you untie it and hold on, it\'ll carry you over the hedge.',
    enter(z, q, k, used) { const l = winds(z, q); q.wind = l.length ? l[Math.floor(k.a * l.length)] : null; if (used) clear(z, q, 'a kite', 'lawn'); },
    can: (z, q) => { if (q.wind && !z.blocked(q.wind.x, q.wind.y)) return true; say(q.wind ? 'You can\'t go yet, because something\'s standing where the kite would put you down.' : 'The kite has pulled the knot so tight that you can\'t untie it.', 'muted'); return false; },
    go(z, q, k) { const p = { x: z.player.x, y: z.player.y }, to = q.wind; if (!to) return; const back = () => { delete FAR.trip().used['u' + q.n]; };
      const ok = RL.carry(z, { path: [[p.x, p.y], [to.x, to.y]], secs: Math.max(1.6, sd(p, to) / N.kite.speed), height: N.kite.high, view: flying, onEnd() { if (W.zone !== z || z.dying) return; FAR.through(z, to, 'The kite puts you down on the other side of the hedge and flies off without you.'); const t = FAR.trip(), near = (l) => l.slice().sort((a, b) => sd(a, to) - sd(b, to))[0], c = k.sees === 'chest' ? near(z.far.chests.filter((o, i) => !t.used['c' + i])) : k.sees === 'big' ? near(z.far.foes.filter((f, i) => f.tier === 3 && !t.dead['f' + i])) : null;
        if (c) { FAR.known(k.sees === 'chest' ? 'a chest' : 'something big', c); say('From up there you could see ' + (k.sees === 'chest' ? 'a chest' : 'something big') + ' to the ' + FAR.toward(z.player, c) + ', ' + FAR.how(z.player, c) + '.'); } } });
      if (!ok) { back(); return say('You can\'t hold on to it just now.', 'muted'); } clear(z, q, 'a kite', 'lawn'); say('You untie the kite, and it lifts you clean off the ground.', 'c-good'); } });

  // ================================================================ THE GNOMES
  const heapX = (q, h) => X(q, 3 + h * GAP + 1, 7) + 3, gnomeX = (q, g) => X(q, 3 + g * GAP, 9) + 4;
  // two eyes of three by two cells, white, with a pupil in one of six places: along the bottom is looking at the ground
  const eyes = (z, q, g, dx, down, id = 'hed_eyes') => prop(z, id + q.n + '_' + g, gnomeX(q, g) - 3, Y(q, EYES), [0, 1].map((j) => { const e = [0, 1, 2].map((i) => (i === dx + 1 && j === (down ? 1 : 0) ? '●' : '¬')).join(''); return e + (j ? 'o' : ' ') + e; }), (c) => (c === ' ' ? {} : c === 'o' ? { color: '#ff9a80', bg: '#c08a64' } : { color: '#14101c', bg: '#f8f4ea' }), { layer: 1, name: 'a garden gnome', desc: 'A garden gnome in a pointed hat.' });
  const hole = (z, q, h) => prop(z, 'hed_hole' + q.n, heapX(q, h) - 3, Y(q, 13), ['¬.-~-.¬', '(¬¬¬¬¬)'], (c, i, j) => ({ color: '#8a6438', bg: j ? '#060403' : '#1c120a' }), { layer: 1, name: 'a hole', desc: 'The hole you dug.' });
  FAR.use('gnomes', { part: 'a heap of earth', name: 'the heaps of earth', verb: 'dig here', ask: 'You\'ve only got your hands to dig with, so you\'ll only manage one of these heaps.',
    roll: (r) => { const h = Math.floor(r() * HEAPS), l = [-1, 0, 1].filter((d) => h - d >= 0 && h - d < HEAPS), d = pickOf(r, l); return { h, g: h - d, d, up: Array.from({ length: HEAPS }, () => Math.floor(r() * 3) - 1), a: r(), b: r(), c: r(), odd: r() }; },
    enter(z, q, k, used) { for (let g = 0; g < HEAPS; g++) eyes(z, q, g, g === k.g ? (q.flip ? -k.d : k.d) : k.up[g], g === k.g); const m = mem(q); if (used && m.dug != null) hole(z, q, m.dug); },
    go(z, q, k, e) { let h = 0; for (let i = 1; i < HEAPS; i++) if (Math.abs(heapX(q, i) - e.x) < Math.abs(heapX(q, h) - e.x)) h = i; mem(q).dug = h; hole(z, q, h); fx.bits(z, heapX(q, h), Y(q, 13), { n: 24, glyphs: '.,\'°', colors: ['#b08a5c', '#7a5834'], speed: 20, life: 0.8, up: 7 });
      if (h === k.h) return say('There\'s a box under the heap, and in it you find ' + FAR.loot(z, z.player, k.a) + ', ' + FAR.loot(z, z.player, k.b) + ' and ' + FAR.loot(z, z.player, k.c) + '.', 'c-good'); say(k.odd < 0.5 ? 'There\'s nothing under this heap but a worm.' : 'You dig up a much smaller gnome, and nothing else.', 'c-bad'); } });

  // ================================================================ THE EGG
  const SHELL = [[' .-. ', '(° .)', ' \'-\' '], [' .-. ', '(°/.)', ' \'-\' '], [' ./. ', '(\\/\\)', ' \'-\\ ']], shellPaint = (c, i, j) => ({ color: '/\\'.includes(c) ? '#14202c' : '°.'.includes(c) && j === 1 ? '#3a5a70' : '#f0faff', bg: j === 1 || (i > 0 && i < 4) ? '#7cb0cc' : undefined });
  const egg = () => { const t = FAR.state().trip; return t && t.key === 'hedges' && t.egg && !t.egg.over ? t.egg : null; }, held = () => { const s = egg(); return !!(s && s.held && !s.out); };
  const BORN = { gosling: { name: 'the gosling', a: 'a gosling', color: '#fff0a0', bg: '#a8841c', rows: ['   .-. ', ' __(°)>', '(___/  ', ' " "   '], solid: (i, j) => (j === 1 ? i > 2 && i < 6 : j === 2 && i < 5) },
    crocodile: { name: 'the baby crocodile', a: 'a baby crocodile', color: '#d0ffb0', bg: '#3c7434', rows: ['      °_   ', '~≈≈^^^(vvv>', '   " "     '], solid: (i, j) => j === 1 && i > 0 },
    owl: { name: 'the owlet', a: 'an owlet', color: '#e8dcff', bg: '#5c4a80', rows: [',___,', '(O¬O)', '(\\v/)', ' " " '], solid: (i, j) => j === 1 || j === 2 } };
  const eggLook = (e, n) => Object.assign(e, look(SHELL[Math.min(2, n)], shellPaint), { spriteAnchor: { x: 2, y: 2 }, spriteWhole: true });
  const chips = (z, c, n) => fx.bits(z, c.x, c.y - 2, { n, glyphs: '\',.^', colors: ['#f0faff', '#7cb0cc'], speed: 22, life: 0.8, up: 5 });
  G.registerEntityKind('hedegg', { layer: 3, remember: true, verb: () => 'pick it up', defaults: { solid: false, glyph: '0', color: '#bfe4f4', name: 'the giant egg', desc: 'A giant blue egg with something moving about inside it.', light: { radius: 5, color: '#bfe4f4', intensity: 0.5, flicker: 0 } }, init(e) { eggLook(e, (egg() || {}).cracks || 0); }, onStep(e, z) { const s = egg(); if (!s || s.held || z.t - (z._eggDown || -9) < 0.4) return; s.held = true; z.remove(e); RL.hold('hedegg'); W.logOnce('hedeggup', 'You pick the egg up again.'); } });
  G.registerEntityKind('hedchick', { layer: 3, verb: () => null, defaults: { solid: false, glyph: 'v', color: '#f8e070', name: 'the gosling' }, init(e) { const b = BORN[e.born]; Object.assign(e, { color: b.color, name: b.name, desc: b.a.replace(/^a/, 'A') + ' that thinks you\'re its mother.' }, look(b.rows, (c, i, j) => ({ color: '°O'.includes(c) ? '#ffffff' : b.color, bg: b.solid(i, j) ? b.bg : undefined })), { spriteAnchor: { x: 3, y: b.rows.length - 1 } }); },
    onTick(e, dt, z) { const s = egg(), p = z.player; if (!s || z.rlCarry) return; if (e.dig) { FAR.follow(e, dt, z, e.dig); e.digT -= dt; if (sd(e, e.dig) < 2.5 || e.digT <= 0) { e.dig = null; s.found++; const r = G.mapkit.rng((FAR.trip().seed + s.found * 977) >>> 0), id = r() < 0.75 ? pickOf(r, T.extra) : BUG; fx.bits(z, e.x, e.y, { n: 14, glyphs: '.,\'', colors: ['#8a6438', '#7cc874'], speed: 18, life: 0.6, up: 5 }); FAR.find(z, id, 1, e); say(BORN[s.born].name.replace(/^t/, 'T') + ' has found ' + FAR.said({ [id]: 1 }) + ' and brings it to you.', 'c-good'); } return; }
      FAR.follow(e, dt, z, null); const i = z.far.own[p.y * z.w + p.x]; if (i < 0 || s.been.includes(i)) { e.inT = 0; return; } e.inT = (e.inT || 0) + dt; if (e.inT < 1.3 || sd(e, p) > 14) return; s.been.push(i); if (closed(z, p.x, p.y) || s.found >= N.egg.finds || G.mapkit.rng((FAR.trip().seed + i * 6151) >>> 0)() > N.egg.chance) return;
      e.dig = FAR.ground(z, { x: e.x + (i % 2 ? 9 : -9), y: e.y + (i % 3) - 1 }, 0); e.digT = 3; z.float(e.x, e.y - 2, '!', '#ffe0a0', 0.9); } });
  const chick = (z) => { const s = egg(), old = z.find('hed_chick'); if (old) z.remove(old); z.spawn({ kind: 'hedchick', id: 'hed_chick', born: s.born, x: z.player.x, y: z.player.y }); };
  FAR.use('egg', { part: 'a giant egg', name: 'the giant egg', verb: 'pick it up', ask: 'The egg is warm, and something inside it is knocking. If you carry it far enough, it\'ll hatch.\n\nYou\'d need both arms for it, so you\'d only hit half as hard. A hard knock will crack the shell, and ' + ['', 'the first', 'the second', 'the third', 'the fourth', 'the fifth'][N.egg.shells] + ' one will break it. You can put it down whenever you like.', roll: (r) => ({ far: N.egg.far[0] + r() * N.egg.far[1], born: pickOf(r, Object.keys(BORN)) }),
    enter(z, q, k, used) { if (used) clear(z, q, 'a giant egg', 'hay'); const s = egg(); if (s && s.n === q.n) { if (s.out) chick(z); else if (!s.held) z.spawn({ kind: 'hedegg', id: 'hed_egg', x: s.x, y: s.y }); }
      if (z._eggFx) return; z._eggFx = true; fx.add(z, { life: 1e9, layer: 'air', anywhere: true, still: () => !held(), draw(pen) { if (!held()) return; const o = z.rlCarry ? RL.drawnAt(z) : z.player, t = egg(), rock = t.rockT > z.t ? Math.round(Math.sin(z.t * 40)) : 0; SHELL[Math.min(2, t.cracks)].forEach((r, j) => Array.from(r).forEach((c, i) => { if (c === ' ' && !(j === 1)) return; const v = shellPaint(c, i, j); pen.put(o.x - 2 + i + rock, o.y - 3 + j, c === ' ' ? '\u00a0' : c, W.rgb(v.color), v.bg ? W.rgb(v.bg) : null); })); } }); },
    go(z, q, k) { const old = z.find('hed_egg') || z.find('hed_chick'); if (old) z.remove(old); clear(z, q, 'a giant egg', 'hay'); FAR.trip().egg = { n: q.n, held: true, cracks: 0, gone: 0, far: k.far, born: k.born, been: [], found: 0, x: z.player.x, y: z.player.y }; RL.hold('hedegg'); say('You pick the egg up and hold it over your head.', 'c-good'); G.save(); },
    frame(z, q, k, dt) { const s = egg(), p = z.player; if (!s || s.n !== q.n || !s.held || s.out || z.dying) return;
      const hit = z._eggHit; z._eggHit = null; if (hit && hit.amount >= G.stats().maxHp * N.egg.hard) { s.cracks++; s.rockT = z.t + 0.3; chips(z, p, 10 + s.cracks * 6); z.float(p.x, p.y - 4, 'crack', '#f0faff', 0.9); if (s.cracks >= N.egg.shells) { s.over = true; say('The egg breaks. ' + BORN[s.born].a.replace(/^a/, 'A') + ' climbs out, looks at you, and runs off into the hedge.', 'c-bad'); G.save(); return; } }
      const was = s.at; s.at = { x: p.x, y: p.y }; const d = was ? sd(was, p) : 0; if (d > 0 && d < 8) s.gone += d; const f = s.gone / s.far, n = f < 0.25 ? 0 : f < 0.5 ? 1 : f < 0.75 ? 2 : 3;   // knocks come oftener as it gets nearer
      if (n && (s.tapT = (s.tapT || 0) - dt) <= 0) { s.tapT = [0, 7, 4, 1.8][n]; s.rockT = z.t + 0.25 + n * 0.1; z.float(p.x + (n % 2 ? 3 : -3), p.y - 4, ['', 'tap', 'tap tap', 'peep'][n], '#ffe0a0', 0.8); }
      if (f >= 1) { s.out = true; s.held = false; chips(z, p, 34); chick(z); say('The egg hatches, and ' + BORN[s.born].a + ' climbs out. It\'s going to follow you.', 'c-good'); G.save(); } } });
  G.on('playerHurt', (i) => { const z = W.zone; if (i.hit && z && z.far && held()) z._eggHit = i; });   // what a ward leaves of it is seen a frame later
  G.on('stats', (st) => { if (held() && (G.state.zone === 'tw_far_hedges')) st.atk = Math.max(1, Math.round(st.atk * N.egg.atk)); });
  RL.hand({ id: 'hedegg', name: 'the giant egg', color: '#bfe4f4', verb: 'put the egg down', anywhere: true, auto: true, can: (z) => !!z.far && held(), use(z, a, b) { const s = egg(), p = z.player, c = [[a * 3, b * 2], [a, b], [-a * 3, -b * 2], [3, 0], [-3, 0], [0, 1], [0, -1]].map(([x, y]) => ({ x: p.x + x, y: p.y + y })).find((o) => (o.x !== p.x || o.y !== p.y) && !z.blocked(o.x, o.y) && z.far.reach[o.y * z.w + o.x]); if (!c) return false; s.held = false; s.at = null; s.x = c.x; s.y = c.y; z._eggDown = z.t; z.spawn({ kind: 'hedegg', id: 'hed_egg', x: c.x, y: c.y }); return true; } });
})();
