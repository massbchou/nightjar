// The dark forest (62, part 1): the place. Design: docs/wiki/60-realm-spec.md and the page in brackets; how it plugs in: 71-realm-build.md.
// Two zones the same size, one over the other: `tw_dark` (the ground, black) and `tw_darklid` (the top of the leaves, evening).
// Both are drawn from ONE list of trees, so a tree you walk round below is a hump you walk over above.
// plan() lays everything from a fixed seed: the same wood for everybody. Where things are has a reason, never a scatter:
//   pale ground (north-west)  old open wood, mushrooms in rings round the trees they feed on
//   the hollow (north)        a bowl; the kobolds' trodden runs go out from it to everywhere, with lit pumpkins along them
//   the avenue (west)         twenty trunks planted in rows; its middle lane points at the tower's door
//   the tower (middle)        planking that goes up out of sight, bare ground round it, then a ring of orange trees
//   the black heart (south)   dead trees grown into each other, three crooked ways in, nothing that glows
//   the ruin (north-east)     trunks shut like a fist. In only from above, until the knights are dead
//   the brambles (east)       three druids' rings, each open on another side
//   the windfall (south-east) seven giants blown flat, all lying the same way; it let the sky in
(function () {
  const W = G.world, A = W.CELL_ASPECT, TWL = G.twilight, RL = G.realm;
  const FW = 340, FH = 200;
  // the named places, in columns and rows
  const AT = {
    enter: { x: 3, y: 56 }, hollow: { x: 214, y: 32, rx: 35, ry: 17 }, camp2: { x: 279, y: 171 }, tower: { x: 240, y: 104, w: 41, h: 19 }, dark: { rx: 48, ry: 26 }, orange: { rx: 63, ry: 34 },
    ave: { xs: [36, 65, 94, 123, 152], ys: [84, 97, 111, 124], w: 11, h: 5 }, heart: { x: 112, y: 168, rx: 54, ry: 25, cx: 25, cy: 11 },
    ruin: { x: 305, y: 62, rx: 25, ry: 14 }, wall: { x: 14, y: 86 }, lastpale: { x: 36, y: 158, rx: 19, ry: 10 },
    rings: [{ x: 317, y: 94, gap: Math.PI }, { x: 306, y: 113, gap: 0 }, { x: 320, y: 131, gap: Math.PI * 0.75 }],
    thin: [{ id: 'ave', x: 170, y: 104 }, { id: 'burnt', x: 26, y: 180 }, { id: 'fall', x: 292, y: 170 }, { id: 'far', x: 314, y: 20 }],   // over the spider's door; lightning; the windfall; an old tree gone
  };
  const inE = (x, y, c, rx, ry) => { const a = (x - c.x) / rx, b = (y - c.y) / ry; return a * a + b * b; };   // under 1: inside
  // the kobolds' runs, trodden flat: from the hollow to everywhere they have business
  const RUNS = [
    [[179, 34], [150, 44], [118, 36], [84, 46], [48, 40], [22, 52], [2, 56]],
    [[208, 49], [196, 64], [176, 78], [171, 100]],
    [[118, 36], [110, 58], [108, 78]],
    [[249, 30], [276, 24], [300, 26], [314, 20]],
    [[238, 45], [258, 58], [276, 80], [290, 104], [290, 134], [276, 158], [292, 170]],
    [[20, 53], [27, 70], [27, 110], [26, 140], [32, 158]],
    [[290, 134], [250, 146], [206, 142], [176, 150], [172, 168]],
  ];
  const ROAD = [[281, 63], [258, 64], [226, 66], [196, 74], [186, 90], [196, 104], [216, 104]];   // the lit road, after the knights
  const FALLS = [[200, 157, 44], [214, 171, 58], [246, 155, 42], [252, 186, 46], [292, 152, 34], [300, 181, 30], [198, 183, 40]];   // the windfall: root plate at x, y, and how long; all of them slope the same way
  const curve = (pts, step = 1) => {   // a smooth line through the points, a cell apart
    const out = [], n = pts.length, P = (i) => pts[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) {
      const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], m = Math.ceil(Math.hypot(c[0] - b[0], (c[1] - b[1]) * A) / step);
      for (let k = 0; k < m; k++) { const t = k / m, f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); out.push([f(0), f(1)]); }
    }
    out.push(pts[n - 1].slice()); return out;
  };

  // ---------------------------------------------------------------- what things are made of
  const bark = (color, bg, name, desc) => ({ tile: 'T', glyph: '|', glyphs: null, color, bg, name, desc });
  const BARK = {
    pale: bark(['#a89a80', '#9c8e74'], ['#30281e', '#2c241a'], 'a trunk', 'A wide trunk that goes up into the leaves. You can\'t see the top.'),
    wood: bark(['#98744e', '#8c6a46'], ['#2c1e14', '#281a12'], 'a trunk', 'A trunk with bark so deep that you could lose a hand in it.'),
    ave: bark(['#b08a5c', '#a47e52'], ['#38281a', '#342416'], 'a huge trunk', 'A trunk so thick that four people couldn\'t reach round it. The trunks along here are all exactly the same distance apart.'),
    orange: bark(['#a8683c', '#b0703e'], ['#321c10', '#2e1a0e'], 'a trunk', 'A trunk whose leaves have turned orange and are falling.'),
    dead: bark(['#7c7884', '#706c78'], ['#1c1a22', '#18161e'], 'a dead tree', 'A tree that died a long time ago. It\'s still standing up because there isn\'t room to fall over.'),
    fist: bark(['#8c7a5a', '#7e6e50'], ['#2a2216', '#241e12'], 'a trunk', 'This trunk has grown into the ones on both sides, and there isn\'t a gap you could get an arm through.'),
    burnt: bark(['#5a5058', '#504650'], ['#141014', '#120e12'], 'a burnt tree', 'A burnt tree, split from top to bottom by lightning.'),
  };
  const plank = (color, bg, name, desc) => ({ tile: '#', color, bg, name, desc });
  const PLANK = plank(['#b08050', '#a47648'], ['#38220f', '#341f0d'], 'a wall of planks', 'A wall of planks, each as long as a street. They\'re nailed edge to edge and go up out of sight.');
  const IRON = plank(['#8a8a98'], ['#26262e'], 'an iron band', 'An iron band that goes all the way round the planks, with rivets as big as dinner plates.');
  const DOOR = Object.assign(plank(['#c0a070'], ['#1c120a'], 'a door', 'A door with no handle. There are four round marks on it, cold to the touch, and the draught from under it smells of sawdust.'), { onBump: (z) => G.darkwood.door(z) });
  const BOX = plank(['#a07850', '#947048'], ['#302010'], 'a burst box', 'A box as big as a shed. It fell from somewhere up above and burst open.');
  const PUMP = { tile: '^', color: ['#d8862e', '#cc7a28'], bg: ['#4a2408', '#442006'], opaque: true, name: 'a hollowed pumpkin', desc: 'A huge hollowed pumpkin, with a door cut in it and straw on the floor.' };
  // the commonest things to walk into say what they are once a visit, and after that they're only in the way
  const once = (t) => Object.assign(t, { onBump: (z) => { const k = 'dwsaid ' + t.name; if (z[k]) return; z[k] = true; G.world.log(W.nameDesc(t.name, t.desc), 'muted'); } });
  Object.values(BARK).forEach(once);
  const GROUND = {
    l: { tile: '.', glyphs: '.,.\'·.', color: ['#5e5040', '#564838', '#665644', '#4e4234'], name: 'dead leaves', desc: 'A layer of dead leaves, years deep.' },
    p: { tile: '.', glyphs: '.,\'"·.', color: ['#687260', '#5e6856', '#727a68'], name: 'moss', desc: 'Soft moss that keeps your footprints for a while.' },
    b: { tile: '.', glyphs: '..·.', color: ['#544e4a', '#4a4541'], name: 'bare ground', desc: 'Bare ground, where nothing has grown for years.' },
    o: { tile: '.', glyphs: ',\'.*,', color: ['#c87428', '#b86420', '#d88a34', '#8a5424'], name: 'orange leaves', desc: 'Orange leaves, the only ones in the wood that have fallen this year.' },
    h: { tile: '.', glyphs: '·..,', color: ['#45414e', '#3c3844'], name: 'black earth', desc: 'Dry black earth.' },
    r: { tile: ':', glyphs: ':·.·', color: ['#a89068', '#9a825c'], bg: ['#1e180f', '#1b150d'], name: 'a kobold run', desc: 'A narrow path, trodden flat by lots of small feet.' },
    m: { tile: '.', glyphs: '.,\'.', color: ['#4e5440', '#484e3a'], name: 'moss', desc: 'A line of moss that runs dead straight from this trunk to the next.' },
    // the kobolds' own cords, tied across the king spider's lanes. She comes down over one (forest-boss.js), and it's gone till your next visit
    c: { tile: '.', glyph: '¦', color: ['#b8f070', '#a8e060'], light: { radius: 1, color: '#b0e868', intensity: 0.4, flicker: 0.05 }, name: 'a cord', desc: 'A cord tied across the lane at shin height, from trunk to trunk. It\'s easy to step over with two legs, but it would be much harder with eight.' },
    t: { tile: '.', glyphs: '~/\\-', color: ['#7a5c3e', '#70543a'], name: 'a root', desc: 'A root, worn smooth by feet.' },
    x: { tile: 'T', glyphs: 'xX%*', color: ['#625c6a', '#565060', '#6c6674'], bg: ['#15131a', '#131118'], name: 'dead branches', desc: 'Dead branches that have grown through each other in a tangle.' },
    e: { tile: 'T', glyphs: '♣♠♣', color: ['#4a5a3c', '#425236', '#546444'], bg: ['#121a0e', '#10170c'], name: 'the thick of the wood', desc: 'Holly and yew, packed so close that nothing gets through.' },
    B: { tile: 'T', glyphs: '%#&%', color: ['#7a9a4a', '#6c8c40', '#88a854'], bg: ['#18240e', '#16200c'], name: 'bramble', desc: 'Bramble higher than your head, with long thorns.' },
    N: { tile: '.', glyph: '=', color: ['#c4dc8c', '#b4cc80'], light: { radius: 1.3, color: '#c4e088', intensity: 0.75, flicker: 0.04 }, name: 'a shelf of fungus', desc: 'A shelf of fungus growing out of the trunk and glowing a little. There\'s one at exactly the same height on every trunk along here.' },
    n: { tile: '&', glyph: '♠', color: ['#e4e4cc', '#d6dac8'], light: { radius: 1.1, color: '#c8d8c0', intensity: 0.42, flicker: 0.04 }, name: 'a pale mushroom', desc: 'A pale mushroom as high as your knee. It gives off just enough light to see the mushroom by.' },
    J: { tile: '^', glyph: 'ö', color: ['#ffa040'], light: { radius: 2, color: '#ff9030', intensity: 0.7, flicker: 0.2 }, name: 'a lit pumpkin', desc: 'A pumpkin with a face cut in it and a candle end inside, which the kobolds keep lit.' },
    j: { tile: '^', glyph: 'ö', color: ['#7a5a3a'], name: 'a pumpkin with a face', desc: 'A pumpkin with a face cut in it, and an unlit candle end inside.' },
    k: { tile: '_', glyphs: '=-=', color: ['#8a6a44'], name: 'a bench', desc: 'A bench made of half a log, worn smooth by a lot of small bottoms.' },
    d: { tile: '^', glyphs: '/\\~/', color: ['#7a6248', '#6e5840'], low: true, name: 'a bank', desc: 'A bank of earth with roots sticking out of it.' },
    g: { tile: '#', glyphs: '▒░▒', color: ['#8a8890', '#7c7a84'], bg: ['#26252c', '#222128'], name: 'an old wall', desc: 'An old stone wall, cold and wet. It\'s higher than you can reach, but you can follow it with your hand.' },
    s: { tile: '.', glyphs: '.,\'"', color: ['#a8885a', '#c09a60', '#8c9a58'], name: 'grass', desc: 'Pale grass, growing where some light gets down through the leaves.' },
    '>': { tile: ':', glyph: '·', color: ['#6a6a9a'], name: 'the way back', desc: 'The way back out to the twilight wood.', onStep: (z) => TWL.out(z, 'back') },
    '<': { tile: ':', glyph: '·', color: ['#c86a4a'], bg: ['#2a100a'], name: 'the way into the ruin', desc: 'The trunks have been pulled apart here, and there\'s red light behind them.', onStep: () => G.realm.go('hold') },
  };

  // ---------------------------------------------------------------- the plan
  function plan() {
    const K = G.mapkit.grid(FW, FH, 'l', 62062), art = {}, trees = [], keep = [], r = K.r;
    const clear = (x, y, d) => keep.push([x, y, d]);   // nothing grows within d columns of here
    const runs = RUNS.map((p) => curve(p)), road = curve(ROAD);
    for (const p of runs) p.forEach(([x, y], i) => { if (i % 3 === 0) clear(x, y, 5); });
    for (const c of AT.thin) clear(c.x, c.y, 13);
    const D = AT.dark, O = AT.orange, TW = AT.tower, H = AT.heart, HO = AT.hollow, R = AT.ruin, LP = AT.lastpale, AV = AT.ave;
    const inAve = (x, y) => x > AV.xs[0] - 14 && x < 180 && y > AV.ys[0] - 9 && y < AV.ys[3] + 9;
    // the ground, one kind to a part, with an uneven edge
    const wob = (x, y) => 0.09 * Math.sin(x * 0.21 + y * 0.13) + 0.07 * Math.sin(y * 0.37 - x * 0.08);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const w = wob(x, y);
      if (inE(x, y, { x: 92, y: 30 }, 92, 40) + w < 1 || inE(x, y, LP, LP.rx, LP.ry) + w < 1 || inE(x, y, HO, HO.rx, HO.ry) < 1) K.set(x, y, 'p');
      if (inE(x, y, H, H.rx, H.ry) + w < 1) K.set(x, y, 'h');
      if (inE(x, y, TW, D.rx, D.ry) + w < 1) K.set(x, y, 'b'); else if (inE(x, y, TW, O.rx, O.ry) + w < 1) K.set(x, y, 'o');
    }
    // a trunk: a rounded pillar w by h, drawn from its outline inward, with roots running out from its foot
    function trunk(x, y, w, h, kind, roots = 0, lobes = 0) {
      const rx = w / 2, ry = h / 2, x0 = Math.round(x - rx), y0 = Math.round(y - ry), ph = r() * 6.28;   // lobes: buttresses, so no two wild ones have the same outline
      const inside = (i, j) => {
        const a = (i + 0.5 - rx) / rx, b = (j + 0.5 - ry) / ry; if (i < 0 || j < 0 || i >= w || j >= h) return false;
        return lobes ? Math.hypot(a, b) <= 0.88 + 0.2 * Math.cos(Math.atan2(b, a) * lobes + ph) : Math.abs(a) ** 2.6 + Math.abs(b) ** 2.6 <= 1.02;
      };
      for (let k = 0; k < roots; k++) { const a = (k + r() * 0.7) / roots * Math.PI * 2, n = 2 + r() * w * 0.5; for (let s = 0; s < n; s++) { const b = a + Math.sin(s * 0.7 + k) * 0.25, px = Math.round(x + Math.cos(b) * (rx + s)), py = Math.round(y + Math.sin(b) * (ry + s / A)); if ('lpohbm'.includes(K.get(px, py))) K.set(px, py, 't'); } }
      const rows = [];
      for (let j = 0; j < h; j++) {
        let row = '';
        for (let i = 0; i < w; i++) {
          if (!inside(i, j)) { row += ' '; continue; }
          const L = !inside(i - 1, j), Q = !inside(i + 1, j), U = !inside(i, j - 1), N = !inside(i, j + 1);
          row += L ? (U ? '/' : N ? '\\' : '(') : Q ? (U ? '\\' : N ? '/' : ')') : U ? '"' : N ? '_' : '|:|\'|;'[(i * 5 + j * 3 + Math.floor(x)) % 6];
        }
        rows.push(row);
      }
      K.art(x0, y0, rows, BARK[kind], art);
      trees.push({ x, y, w, h, kind }); clear(x, y, w / 2 + 3);
    }
    const line = (pts, ch, wide, on) => { for (const [x, y] of pts) for (let a = -wide; a <= wide; a++) { const px = Math.round(x + a), py = Math.round(y); if (!on || on.includes(K.get(px, py))) K.set(px, py, ch); } };
    // the avenue: twenty trunks, moss from each to the next along the row
    for (const y of AV.ys) { for (let x = AV.xs[0]; x < AV.xs[4]; x++) K.set(x, y, 'm'); for (const x of AV.xs) trunk(x, y, AV.w, AV.h, 'ave'); for (const x of AV.xs) for (const d of [-1, 1]) K.set(x + d * ((AV.w >> 1) + 1), y, 'N'); }   // a shelf that glows on both sides of every trunk: from far off, lights in rows
    runs.forEach((p) => line(p, 'r', 2, 'lpohm'));
    for (const [k, y] of [90, 104, 117].entries()) for (let i = 0; i < 4; i++) { if ((i + k) % 2 && k !== 1) continue; const x = Math.round((AV.xs[i] + AV.xs[i + 1]) / 2) + 6; for (let j = -5; j <= 5; j++) if ('lpohm'.includes(K.get(x, y + j)) && y + j > AV.ys[k] && y + j < AV.ys[k + 1]) K.set(x, y + j, 'c'); }   // cords across her lanes
    // the hollow: a bank all round, broken where the runs come in; a ring of trees on the bank; six pumpkin houses; benches round a flat stone
    const gap = (x, y, n) => runs.some((p) => p.some((q) => Math.abs(q[0] - x) < n && Math.hypot(q[0] - x, (q[1] - y) * A) < n));
    for (let a = 0; a < Math.PI * 2; a += 0.004) for (let d = 0; d < 2; d++) { const x = Math.round(HO.x + Math.cos(a) * (HO.rx - d)), y = Math.round(HO.y + Math.sin(a) * (HO.ry - d)); if (!gap(x, y, 6)) K.set(x, y, 'd'); }
    for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2, x = HO.x + Math.cos(a) * (HO.rx + 6), y = HO.y + Math.sin(a) * (HO.ry + 3.4); if (!gap(x, y, 9) && y > 4) trunk(x, y, k % 2 ? 7 : 6, k % 2 ? 4 : 3, 'pale'); }
    const HOUSE = ['    _\\_    ', ' .-(|||)-. ', '(··|·|·|··)', '(__|[_]|__)'], houses = [];
    for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6 * Math.PI * 2, x = Math.round(HO.x + Math.cos(a) * 24), y = Math.round(HO.y + Math.sin(a) * 11.5); K.art(x - 5, y - 2, HOUSE, PUMP, art); houses.push({ x, y }); }
    for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; if (k % 5 !== 4) K.set(Math.round(HO.x + Math.cos(a) * 12.5), Math.round(HO.y + Math.sin(a) * 6), 'k'); }
    for (let k = 0; k < 34; k++) { const a = k / 34 * Math.PI * 2, x = Math.round(HO.x + Math.cos(a) * 31), y = Math.round(HO.y + Math.sin(a) * 14.8); if (K.get(x, y) === 'p') K.set(x, y, 'n'); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.39; K.set(Math.round(HO.x + Math.cos(a) * 17), Math.round(HO.y + Math.sin(a) * 8), 'J'); }
    K.art(HO.x - 3, HO.y - 1, ['.-----.', '|     |', "'-----'"], { tile: '_', color: ['#9a96a4'], bg: ['#24222a'], name: 'a flat stone', desc: 'A flat stone, black with old candle wax, with all the benches facing it.' }, art);
    clear(HO.x, HO.y, HO.rx + 4);
    // lit pumpkins beside the runs, each in sight of the last
    const lamps = [];
    // (in the south, where the kobolds go less, further apart). From anywhere on a run you see one on ahead and one behind: tools/realm/forest.js, `lights`
    runs.forEach((p, k) => {
      const gap = k < 5 ? 26 : 32, last = p.length - 5; for (let i = 14; i <= last; i += gap) {
        if (last - i < gap * 0.6) i = last; let q = null; const n = lamps.length;
        for (const d of [0, 2, -2, 4, -4, 6, -6]) for (const s of n % 2 ? [1, -1] : [-1, 1]) { const [x, y] = p[Math.max(0, Math.min(p.length - 4, i + d))], [x2, y2] = p[Math.max(0, Math.min(p.length - 4, i + d)) + 3], l = Math.hypot(x2 - x, y2 - y) || 1, c = { x: Math.round(x - (y2 - y) / l * 4 * s), y: Math.round(y + (x2 - x) / l * 2.4 * s) }; if (!q && 'lpo'.includes(K.get(c.x, c.y)) && inE(c.x, c.y, HO, HO.rx, HO.ry) > 1.1 && inE(c.x, c.y, TW, D.rx, D.ry) > 1.05) q = c; }
        if (q) { K.set(q.x, q.y, 'J'); lamps.push(q); }
      }
    });
    // and three close together on the way in, past the fork: the first of them is what you see somebody light (forest-life.js, the lamplighter)
    for (const at of [27, 41, 56]) { const p = runs[0], j = p.findIndex(([x]) => x <= at); let q = null; for (const [dx, dy] of [[0, -3], [0, 3], [1, -4], [-1, 4], [2, -2], [2, 2]]) { const c = { x: Math.round(p[j][0]) + dx, y: Math.round(p[j][1]) + dy }; if (!q && 'lpo'.includes(K.get(c.x, c.y)) && !lamps.some((l) => Math.hypot(l.x - c.x, (l.y - c.y) * 1.86) < 9)) q = c; } if (q) { K.set(q.x, q.y, 'J'); lamps.push(q); } }
    // the tower's foot: planks up and down, two iron bands, posts at the corners
    const tx = TW.x - (TW.w >> 1), ty = TW.y - (TW.h >> 1);
    K.art(tx, ty, Array.from({ length: TW.h }, (_, j) => Array.from({ length: TW.w }, (_, i) => ((i < 3 || i >= TW.w - 3) && (j < 2 || j >= TW.h - 2) ? '#' : j === 0 ? '_' : i % 4 === 3 ? '|' : (i + j * 3) % 11 === 0 ? '.' : (i >> 2) % 2 ? ':' : '=')).join('')), PLANK, art);
    for (const j of [5, 13]) K.art(tx, ty + j, [Array.from({ length: TW.w }, (_, i) => (i % 5 === 2 ? 'o' : '=')).join('')], IRON, art);
    K.art(tx, TW.y - 3, [',-----', '|·O·O·', '|·····', '|·O·O·', '|·····', "'-----"], DOOR, art);
    // the box that fell on the third side, burst, its boards thrown outward
    const bx = { x: TW.x + 32, y: TW.y + 1 };
    K.art(bx.x - 8, bx.y - 3, ['  _/_  ___\\_  ', ' /=|== =/==|\\ ', '|==|   \' ==|=|', '|= /       \\=|', '|==|_ .  _=|=|', ' \\=|==/ \\==|/ '], BOX, art);
    for (const [a, b, g] of [[-13, -4, '\\'], [-12, 3, '/'], [10, -5, '/'], [12, 1, '=='], [9, 5, '\\'], [-1, 6, '|'], [2, -6, '|']]) K.art(bx.x + a, bx.y + b, [g], BOX, art);
    K.art(bx.x, bx.y - 9, ['8', '8', '8', '8', '8', '8'], Object.assign({}, IRON, { bg: null, onBump: (z) => G.darkwood.chain(z), name: 'a chain', desc: 'An iron chain with huge links. It goes straight up and it\'s pulled tight, so the top must still be fastened to something.' }), art);
    // the fourth side: somebody's row of pebbles, along the ledge at knee height
    K.art(tx + 13, ty + TW.h - 1, ['.o.o.o.o.o.o.o.'], Object.assign({}, PLANK, { color: ['#f0ece0'], name: 'a row of pebbles', desc: 'White pebbles on a ledge at knee height, laid out carefully so that they\'re all the same distance apart.' }), art);
    // the orange ring: evenly spaced, but for the way in from the avenue
    for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2, rr = k % 2 ? 0.94 : 0.86, x = TW.x + Math.cos(a) * O.rx * rr, y = TW.y + Math.sin(a) * O.ry * rr; if (Math.abs(a - Math.PI) < 0.2 || gap(x, y, 7) || road.some(([p, q]) => Math.hypot(p - x, (q - y) * A) < 8)) continue; trunk(x, y, 7, 4, 'orange', 3); }
    clear(TW.x, TW.y, O.rx + 2);
    // the black heart: dead wood right across, a clearing, three crooked ways in. The dead tree in the middle has shelves up it
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (inE(x, y, H, H.rx, H.ry) + wob(x, y) * 1.4 < 0.93 && inE(x, y, H, H.cx, H.cy) + wob(y, x) > 1) K.set(x, y, 'x');
    const ways = [[[54, 160], [68, 154], [72, 168], [84, 176], [90, 168]], [[172, 168], [158, 178], [150, 164], [140, 160], [132, 166]], [[112, 136], [112, 142], [122, 149], [106, 153], [112, 160]]].map((p) => curve(p));
    ways.forEach((p) => p.forEach(([x, y], i) => { K.rect(Math.round(x) - 3, Math.round(y) - 1, Math.round(x) + 3, Math.round(y) + 1, 'h', (c) => 'lxhpr'.includes(c)); if (i % 3 === 0) clear(x, y, 5); }));
    trunk(H.x, H.y, 13, 7, 'dead', 7);
    K.art(H.x - 9, H.y - 3, ['__', ' __', '__'], Object.assign({}, BARK.dead, { color: ['#a89a78'], name: 'a shelf of fungus', desc: 'A shelf of fungus wide enough to stand on. There are more above it, one after another.' }), art);
    for (let k = 0; k < 15; k++) { const a = k / 15 * Math.PI * 2 + 0.2, x = H.x + Math.cos(a) * (H.cx + 5), y = H.y + Math.sin(a) * (H.cy + 3); if (!ways.some((p) => p.some(([q, s]) => Math.hypot(q - x, (s - y) * A) < 8))) trunk(x, y, 7, 4, 'dead'); }
    clear(H.x, H.y, H.rx);
    // the ruin: trunks shoulder to shoulder in two rows, and nothing to be seen between them
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (inE(x, y, R, R.rx - 2, R.ry - 1) < 1) K.set(x, y, ' ');
    for (const [n, k, w, h] of [[24, 0.82, 8, 5], [28, 1, 9, 5]]) for (let i = 0; i < n; i++) { const a = (i + (k < 1 ? 0.5 : 0)) / n * Math.PI * 2; trunk(R.x + Math.cos(a) * R.rx * k, R.y + Math.sin(a) * R.ry * k, w, h, 'fist', k === 1 ? 2 : 0); }
    clear(R.x, R.y, R.rx + 7); for (const [x, y] of road) clear(x, y, 3);
    // the druids' three rings of bramble, each open another way
    for (const c of AT.rings) {
      for (let y = c.y - 8; y <= c.y + 8; y++) for (let x = c.x - 15; x <= c.x + 15; x++) { const e = Math.sqrt(inE(x, y, c, 13, 7)), a = Math.abs(((Math.atan2((y - c.y) * A, x - c.x) - c.gap + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (e < 1 && e > 0.74 + 0.08 * Math.sin(x) && a > 0.55) K.set(x, y, 'B'); else if (e <= 0.74) K.set(x, y, 'p'); }
      clear(c.x, c.y, 17);
    }
    // the windfall: every giant lies the same way. Root plate at the west end, broken top at the east
    const LOG = Object.assign({}, BARK.wood, { name: 'a fallen giant', desc: 'A giant tree that came down in one night with six others, all in the same direction. Even lying down it\'s as high as your shoulder.', low: true });
    for (const [x, y, n] of FALLS) {
      for (let s = 0; s < n; s++) for (let d = -1; d <= 1; d++) { const px = Math.round(x + s), py = Math.round(y + s * 0.12) + d; K.art(px, py, [d === -1 ? '_' : d === 1 ? '"' : '=-=~'[(s * 3) % 4]], LOG, art); if (s % 3 === 0) clear(px, py, 5); }
      for (let q = -3; q <= 3; q++) for (let s = 0; s < 4 - Math.abs(q) / 2; s++) K.art(x - s, y + q, [q < 0 ? '\\' : q > 0 ? '/' : '-'], LOG, art);
      for (let q = -4; q <= 4; q++) for (let s = Math.abs(q); s < 9; s += 2) { const px = Math.round(x + n + s), py = Math.round(y + n * 0.12 + q * 0.7); if ('lr'.includes(K.get(px, py))) K.set(px, py, 't'); }
    }
    for (let y = 150; y < 192; y += 5) for (let x = 205; x < 325; x += 8) clear(x, y, 7);   // the wind left nothing standing between them
    // the old wall by the way in, and the hollow at the end of it
    for (const [x, y] of curve([[11, 61], [13, 68], [9, 74], [12, 80]])) { K.set(Math.round(x), Math.round(y), 'g'); K.set(Math.round(x) + 1, Math.round(y), 'g'); clear(x, y, 3); }
    const WH = AT.wall; for (let a = 0; a < Math.PI * 2; a += 0.02) if (Math.abs(a - Math.PI * 1.27) > 0.28) for (let d = 0; d < 2; d++) K.set(Math.round(WH.x + Math.cos(a) * (9 + d)), Math.round(WH.y + Math.sin(a) * 5), 'g');
    clear(WH.x, WH.y, 13);
    for (const c of AT.thin) K.disc(c.x, c.y, 9, 4.6, 's', (q) => 'lpohrtb'.includes(q));   // grass under every thin place
    trunk(26, 173, 9, 5, 'burnt', 5);

    // everything else: trees that keep their distance from each other. Old open wood where it's pale, closer elsewhere
    const kept = keep.slice(), near = (x, y, w) => kept.some(([a, b, d]) => Math.abs(a - x) < d + w && Math.hypot(a - x, (b - y) * A) < d + w), grown = [];
    for (let n = 0; n < 9000; n++) {
      const x = 5 + r() * (FW - 10), y = 4 + r() * (FH - 8), c = K.get(Math.round(x), Math.round(y)); if (inAve(x, y) || !'lp'.includes(c)) continue;
      const pale = c === 'p', gapTo = pale ? 23 : 15, big = r(), w = pale ? 7 + Math.floor(big * 5) : 6 + Math.floor(big * big * 8), h = Math.max(4, Math.round(w / 1.8));
      if (grown.some((t) => Math.hypot(t[0] - x, (t[1] - y) * A) < gapTo + (w + t[2]) / 4) || near(x, y, w / 2)) continue;
      grown.push([x, y, w]); trunk(x, y, w, h, pale ? 'pale' : 'wood', 3 + Math.floor(r() * 3), 3 + Math.floor(r() * 3));
    }
    // mushrooms: in rings, round the trees they feed on
    const ring = (x, y, rr, share) => { const a0 = r() * 6.28, n = Math.round(rr * 1.5); for (let k = 0; k < n * share; k++) { const a = a0 + k / n * Math.PI * 2, px = Math.round(x + Math.cos(a) * rr), py = Math.round(y + Math.sin(a) * rr / A); if (K.get(px, py) === 'p') K.set(px, py, 'n'); } };
    for (const t of trees) if (t.kind === 'pale' && inE(t.x, t.y, HO, HO.rx + 12, HO.ry + 8) > 1) ring(t.x, t.y, t.w / 2 + 4.5, 0.4 + r() * 0.45);
    ring(LP.x, LP.y, 11, 0.9);
    // the edge of the wood: thick, and ragged on the inside
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const e = Math.min(x, FW - 1 - x, y * A, (FH - 1 - y) * A), t = 3 + 1.6 * Math.sin(x * 0.17 + y * 0.09) + 1.4 * Math.sin(y * 0.41 + x * 0.05); if (e < t && !(x < 8 && Math.abs(y - AT.enter.y) < 3)) K.set(x, y, 'e'); }
    K.rect(0, AT.enter.y - 2, 7, AT.enter.y + 2, 'r'); K.rect(0, AT.enter.y - 2, 0, AT.enter.y + 2, '>');
    return { K, art, trees, runs, road, houses, lamps, ways, box: bx };
  }
  const t0 = performance.now(), P = plan();

  // ---------------------------------------------------------------- the lid: the same trees from on top
  const LEAF = (i, extra) => Object.assign({ tile: '.', glyphs: ['.:,.', ':;,:', '♣:;♣', '♣♠♣;'][i], color: [['#3c4a3a', '#364434'], ['#56683e', '#4e6038'], ['#7e8a48', '#748042'], ['#c0a85c', '#b49a54']][i], bg: [['#12180f'], ['#1a2412'], ['#263016'], ['#36381a']][i], name: 'leaves', desc: 'Leaves packed so tightly that you can walk on them, though they sink a bit at every step.' }, extra || {});
  const FISTS = 'These trees are taller than all the others, and they stand shoulder to shoulder in a ring.';
  const LID = {
    0: LEAF(0), 1: LEAF(1), 2: LEAF(2), 3: LEAF(3),
    4: LEAF(1, { color: ['#7a4a24', '#6e4220'], bg: ['#24140a'], name: 'orange leaves' }), 5: LEAF(2, { color: ['#c47a30', '#b86c28'], bg: ['#3a200c'], name: 'orange leaves' }), 6: LEAF(3, { color: ['#f0a848', '#e49a3c'], bg: ['#4c2c10'], name: 'orange leaves' }),
    7: { tile: '.', glyphs: '\\/xY', color: ['#807a8a', '#747080'], bg: ['#17151c'], name: 'bare twigs', desc: 'Bare grey twigs, as hard as wire.' },
    8: LEAF(1, { tile: '^', glyphs: '♣♠', color: ['#5c6a34', '#54622e'], bg: ['#1c2410'], name: 'the tall ones', desc: FISTS }), f: LEAF(0, { tile: '^', glyphs: '♣♠', color: ['#3a4622', '#343e1e'], bg: ['#10160a'], name: 'the tall ones', desc: FISTS }), 9: LEAF(3, { tile: '^', color: ['#d8b468', '#ccaa60'], bg: ['#40401e'], name: 'the tall ones', desc: FISTS }),
    t: { tile: '.', glyphs: '.\'.,', color: ['#5a5236', '#4e4830'], bg: ['#0c0d0a'], name: 'thin leaves', desc: 'Thin leaves that you can see right through. There\'s nothing under them but the dark.' , onStep: (z, x, y) => G.darkwood.thin(z, x, y) },
    y: { tile: '.', glyphs: '\'"\'^', color: ['#a8c860', '#98b854'], bg: ['#26340f', '#22300e'], name: 'young leaves', desc: 'New leaves, no bigger than your thumbnail. They\'re growing in a long straight trough, where something very big went down through the old ones.' },
    v: { tile: ' ', glyph: '·', color: ['#16141a'], name: 'the dark', desc: 'The dark comes right up to the edge of the leaves here.' },
    w: { tile: '.', glyphs: '.\'.', color: ['#a03a2a', '#7a3026'], bg: ['#1a0a08'], name: 'a hole in the leaves', desc: 'A hole in the leaves, with warm air and sparks coming up through it. Down below there\'s a red light with broken walls round it, and a voice shouting left, right, left.' , onStep: () => G.realm.go('hold', 'top') },
    q: { tile: '.', glyphs: '.\',', color: ['#e08a3a', '#c87830'], bg: ['#2c1808'], name: 'thin leaves', desc: 'Thin leaves with orange light coming up through them, and a smell of roast pumpkin.' },
    e: { tile: '^', glyphs: '♣', color: ['#26304a', '#222c44'], bg: ['#0c101a'], name: 'the wood outside', desc: 'The twilight wood, going off blue into the distance.' },
  };
  function lid() {
    const K = G.mapkit.grid(FW, FH, '0', 62063), art = {}, TW = AT.tower, D = AT.dark, H = AT.heart, R = AT.ruin, HO = AT.hollow;
    // crowns: the evening is in the west, so each is bright on that side. A big one lies over a small one
    for (const t of P.trees.slice().sort((a, b) => a.w - b.w)) {
      if (['fist', 'dead', 'burnt'].includes(t.kind)) continue; const rr = t.w * 0.95 + 5, ry = rr / A;
      for (let y = Math.floor(t.y - ry); y <= t.y + ry; y++) for (let x = Math.floor(t.x - rr); x <= t.x + rr; x++) {
        const a = (x - t.x) / rr, b = (y - t.y) / ry, d = a * a + b * b + 0.12 * Math.sin(x * 1.7 + y * 2.3 + t.x); if (d > 1) continue;
        const v = -a * 0.75 - b * 0.35 + (1 - d) * 0.35 + 0.1 * Math.sin(x * 2.1 + y * 3.7), s = v > 0.55 ? 2 : v > -0.05 ? 1 : 0, rim = d > 0.86;
        K.set(x, y, t.kind === 'orange' ? String(rim ? 4 : 4 + s) : String(rim ? 0 : 1 + s));
      }
    }
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const w = 0.05 * Math.sin(x * 0.4 + y * 0.7) + 0.04 * Math.sin(y * 1.3 - x * 0.2), d = inE(x, y, TW, D.rx, D.ry) + w;
      if (inE(x, y, H, H.rx, H.ry) + w * 2 < 0.95) K.set(x, y, '7');
      if (d < 0.8) K.set(x, y, 'v'); else if (d < 1.12) K.set(x, y, 't');
      if (inE(x, y, HO, 11, 5) + w < 1) K.set(x, y, 'q');
      const f = inE(x, y, R, R.rx + 4, R.ry + 2.5) + w;
      if (f < 0.24) K.set(x, y, 'w'); else if (f < 0.9) K.set(x, y, 'f');
      if (Math.min(x, FW - 1 - x, y * A, (FH - 1 - y) * A) < 4 + 1.6 * Math.sin(x * 0.23) + 1.4 * Math.sin(y * 0.5)) K.set(x, y, 'e');
    }
    // the fist: the tallest crowns in the wood, shoulder to shoulder, each lit on its west side like the rest
    for (let n = 0; n < 13; n++) {
      const a = n * 5 / 13 * Math.PI * 2, cx = R.x + Math.cos(a) * (R.rx - 4), cy = R.y + Math.sin(a) * (R.ry - 2.2);
      for (let y = Math.floor(cy - 5); y <= cy + 5; y++) for (let x = Math.floor(cx - 9); x <= cx + 9; x++) { const u = (x - cx) / 9, v = (y - cy) / 4.8, d = u * u + v * v + 0.1 * Math.sin(x * 1.7 + y * 2.3 + n); if (d > 1 || K.get(x, y) === 'w' || K.get(x, y) === 'e') continue; K.set(x, y, d > 0.84 ? 'f' : -u * 0.75 - v * 0.35 + (1 - d) * 0.3 > 0.22 ? '9' : '8'); }
    }
    K.rect(R.x - R.rx - 5, R.y - 2, R.x - 6, R.y + 2, '1', (c) => '89f'.includes(c));   // the way in to the fist: a low place on its west side
    // over the windfall: where each giant went down it left a long trough, and the young leaves in it are the palest up here
    const scar = (x, y, ch) => { x = Math.round(x); y = Math.round(y); if (/[0-3ty]/.test(K.get(x, y) || '')) K.set(x, y, ch); };
    for (const [x, y, n] of FALLS) {
      const ex = x + n + 2, ey = y + (n + 2) * 0.12;   // where its crown came down: a wide ragged patch
      for (let j = -5; j <= 5; j++) for (let i = -11; i <= 11; i++) { const d = (i / 10) ** 2 + (j / 4.4) ** 2 + 0.22 * Math.sin(i * 1.3 + j * 2.1 + x); if (d < 1) scar(ex + i, ey + j, d > 0.7 ? 't' : (i * 3 + j * 5 + 90) % 7 < 2 ? '2' : 'y'); }
      for (let q = -3; q < n - 6; q++) for (let d = -2; d <= 2; d++) { const w = Math.abs(d + 0.7 * Math.sin(q * 0.5 + x)); if (w < 1.9) scar(x + q, y + q * 0.12 + d, w > 0.95 ? 't' : 'y'); }
    }
    for (const c of AT.thin) K.disc(c.x, c.y, 8, 4, 't', (q) => /[0-7y]/.test(q));
    // the dead tree comes up through the twigs, and its last shelf is level with them
    K.art(H.x - 5, H.y - 3, ['  \\ |  /  ', '\\_ \\|_/ _/', '  \\(||)/  ', '   (||)__ '], Object.assign({}, BARK.dead, { color: ['#b0a8b8'], name: 'the top of the dead tree' }), art);
    // the tower, its slits, and the boxes hung on it
    const w = TW.w, h = TW.h + 4, x0 = TW.x - (w >> 1), y0 = TW.y - (h >> 1);
    K.art(x0, y0, Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => (i < 2 || i > w - 3 ? '#' : j === 0 ? '_' : j % 6 === 5 ? '=' : i % 4 === 2 ? '|' : ':')).join('')), PLANK, art);
    const SLIT = { tile: '#', color: ['#ff4a30'], bg: ['#5a1208'], name: 'a slit', desc: 'A slit in the planks. A red light goes up behind it, and after a while it comes down again.' };
    for (const i of [8, 16, 24, 32]) for (const j of [2, 8, 14, 20]) K.art(x0 + i, y0 + j, ['!', '!'], SLIT, art);
    for (const [a, b] of [[-32, -9], [-32, 6], [33, -7], [33, 8], [-9, -17], [11, 17]]) {
      const X = TW.x + a, Y = TW.y + b; K.art(X - 5, Y - 2, ['.---------.', '|=|=====|=|', '|=|·[·]·|=|', "'---------'"], BOX, art);
      if (Math.abs(a) > 20) K.art(a < 0 ? X + 6 : TW.x + 21, Y - 1, ['8='.repeat(8).slice(0, Math.abs(a) - 26)], IRON, art); else for (let j = 0; j < 3; j++) K.art(X, b < 0 ? Y + 2 + j : Y - 3 - j, ['8'], IRON, art);
    }
    return { K, art };
  }
  console.log('[forest] laid out in ' + Math.round(performance.now() - t0) + ' ms: ' + P.trees.length + ' trees');

  // ---------------------------------------------------------------- the zones
  const ENTER = { x: 4, y: AT.enter.y }, BESIDE = { x: AT.ruin.x - AT.ruin.rx - 8, y: AT.ruin.y };
  // the open cell nearest a point, with room round it: for posts, chests and mushrooms, which must never close a way
  const open = (x, y, ok = 'lpbomh') => { for (let r = 0; r < 40; r++) for (let j = -r; j <= r; j++) for (let i = -r * 2; i <= r * 2; i++) { if (Math.abs(j) !== r && Math.abs(i) < r * 2 - 1) continue; let free = true; for (let b = -1; b <= 1; b++) for (let a = -2; a <= 2; a++) if (!'lpbomhrs'.includes(P.K.get(x + i + a, y + j + b) || 'e')) free = false; if (free && ok.includes(P.K.get(x + i, y + j))) return [x + i, y + j]; } throw new Error('[forest] no open cell near ' + x + ',' + y); };
  // small mushrooms to pick: one here and there beside the big ones of the pale ground
  const caps = []; { let n = 0; for (let y = 4; y < 80; y++) for (let x = 6; x < 260; x++) if (P.K.get(x, y) === 'n' && ++n % 13 === 0) { const c = open(x + 2, y + 1, 'p'); if (Math.abs(c[0] - x) < 9 && !caps.some((q) => q[0] === c[0] && q[1] === c[1])) caps.push(c); } }
  const LANTERNS = [open(92, 52), open(180, 60), open(24, 104), open(166, 132), open(294, 112)];   // off the run by the first landmark; where the runs part; the avenue's west end; between the avenue and the heart; the brambles
  const RO = open(AT.ruin.x - AT.ruin.rx - 9, AT.ruin.y + 1), ROADSIDE = { x: RO[0], y: RO[1] }, TD = open(AT.tower.x - 27, AT.tower.y), DOORSTEP = { x: TD[0], y: TD[1] };   // on the lit road, just west of the trunks that open once the knights are dead: out of the ruin on foot
  ['x', 'e', 'B', 'd'].forEach((k) => once(GROUND[k]));
  const FAR = open(AT.thin[3].x - 5, AT.thin[3].y + 1, 's'), DW = () => G.darkwood;
  G.registerZone({
    id: 'tw_dark', name: 'the dark forest', scale: 3, sky: false, ambient: 0, voidBg: '#040405', realm: 'forest', lightCap: true, beetleKeep: true, wakes: true, round: LANTERNS,
    candle: { kind: 'light', hand: 18, down: 84, after: 3, width: (w, c, z) => DW().width(w, c, z), onDown: (c, z) => DW().downNow(c, z), onUp: (c, z) => DW().onUp(c, z), onTick: (c, dt, z) => DW().candleGround(c, z) }, beetleMax: 12,
    map: P.K.rows(), legend: Object.assign({}, GROUND, P.art), spawn: ENTER, entries: { wood: ENTER, road: ROADSIDE, tower: DOORSTEP }, onEnter: (z) => DW().enter(z), onFrame: (z, dt) => DW().frame(z, dt),
    entities: [
      { kind: 'chest', id: 'dw_wall', x: AT.wall.x, y: AT.wall.y, glyph: '▣', color: '#b08a5a', name: 'a crate behind the old wall', text: 'You lift the lid by feel and find a very large packed lunch.', emptyText: 'An empty crate that smells of bread.', items: ['loaf', { id: 'bun', q: 4 }] },
      { kind: 'chest', id: 'dw_far', x: FAR[0], y: FAR[1], glyph: '▣', color: '#b08a5a', name: 'a chest in the grass', text: 'You have to pull hard, with all the grass that has grown over the hinges, but there are beetles inside.', emptyText: 'An empty chest with grass growing in it.', items: [{ id: 'gloambeetle', q: 6 }, { id: 'healpotion', q: 2 }] },
      { kind: 'chest', id: 'dw_box', x: P.box.x - 11, y: P.box.y, glyph: '▣', color: '#a08a60', name: 'something in the splinters', text: 'You feel about in the splinters and find a key with a wooden tag on it.', emptyText: 'Splinters.', items: ['boxkey'] },
      ...[[-9, 2], [4, 5], [10, -2], [-3, -5]].map(([a, b], i) => { const c = open(AT.lastpale.x + a, AT.lastpale.y + b, 'p'); return { kind: 'twbeetle', id: 'tw_beetle_dark' + i, x: c[0], y: c[1] }; }),
    ],
  });
  G.registerZone(G.mapkit.late({
    id: 'tw_darklid', name: 'the top of the dark forest', scale: 3, sky: false, ambient: 0.82, ambientColor: '#ffc8b0', realm: 'forest', wakes: true,
    map: null, legend: null, entities: [], spawn: { x: AT.heart.x + 9, y: AT.heart.y }, entries: { ruin: BESIDE }, onEnter: (z) => DW().lidEnter(z),
  }, () => { const L = lid(); return { map: L.K.rows(), legend: Object.assign({}, LID, L.art) }; }));
  RL.place({ key: 'forest', name: 'the dark forest', zone: 'tw_dark', arrive: ENTER, inside: ['tw_dark', 'tw_darklid'] });
  // for forest-life.js, forest-fx.js, forest-boss.js and the tools
  G.darkwood = { AT, FW, FH, RUNS: P.runs, ROAD: P.road, trees: P.trees, houses: P.houses, lamps: P.lamps, ways: P.ways, box: P.box, ENTER, BESIDE, inE, caps, LANTERNS };
})();
