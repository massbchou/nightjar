// THE HEDGE MAZE (zone tw_maze). Spec: docs/wiki/45-hedge-maze.md. The layout and where everything stands is the pure
// js/content/twilight-maze-core.js, drawn from the save's wood seed: a new maze for each save, the same one every visit.
// The naga's court behind the archway is twilight-naga.js, the knot garden behind the north-west corner twilight-knot.js.
(function () {
  const W = G.world, T = window.TWILIGHT_TUNING, Z = window.TWILIGHT_MAZE, TWL = G.twilight, SP = T.SPIDER, MZ = T.MAZE;
  const { LIGHT, WOOD_LEGEND } = TWL, M = Z.M;
  // a porch of wood on the west side (OX columns) in front of the maze's own cells
  const OX = 16, at = (n) => ({ x: n.x + OX, y: n.y }), CH = at(Z.CHAMBER), MY = Z.START.y;
  const ARRIVE = { x: 11, y: MY }, GAPX = 9, GAPY = MY - 4;   // GAP: the way straight to the court, north of where you arrive
  const POS = { arrive: ARRIVE, start: at(Z.START), courtDoor: { x: CH.x - Z.CHAMBER.r + 3, y: CH.y }, knotDoor: { x: Z.KNOT_AT.x + OX, y: 3 }, gap: { x: GAPX, y: GAPY + 1 } };
  const HEARTS = ['b', 'n', 's'], lit = (z) => (z.data.bowls = z.data.bowls || {}), allLit = (d) => !!d.bowls && HEARTS.every((k) => d.bowls[k]);
  const seedNow = () => { const zm = G.state && G.state.zoneMemory, b = zm && zm.tw_back; return (b && b.data && b.data.seed) || 1; };   // never draws one: this is read at load
  let cache = null;
  function build() {
    const seed = seedNow(); if (cache && cache.seed === seed) return cache;
    const m = Z.maze(seed), g = m.map.map((row) => Array.from('Y'.repeat(OX) + row));
    const fill = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c; };
    fill(1, MY - 2, OX - 2, MY + 2, ','); fill(0, MY - 1, 0, MY + 1, 'W'); fill(1, MY - 1, OX + 1, MY + 1, ',');   // the porch, and through the outer hedge
    fill(OX - 1, 0, OX - 1, MY - 2, 'h'); fill(OX - 1, MY + 2, OX - 1, M.H - 1, 'h');
    fill(GAPX - 1, GAPY, GAPX + 1, GAPY + 1, ',');
    const ax = CH.x - Z.CHAMBER.r; fill(ax - 1, CH.y - 1, ax + 1, CH.y + 1, ','); fill(ax - 1, CH.y - 1, ax - 1, CH.y + 1, 'C');   // the archway, in the chamber's west wall
    fill(POS.knotDoor.x - 1, 1, POS.knotDoor.x + 1, 1, ','); fill(POS.knotDoor.x - 1, 0, POS.knotDoor.x + 1, 0, 'K');
    // the green: beds along both long sides, and the slabs between them (twilight-maze-trials.js runs the beasts)
    const Q = Z.GREEN, N = Z.GN, b = Z.green(seed), gx = OX + Q.x + 5, gy = Q.y + 2; fill(gx, Q.y, gx + N.W * N.SX - 1, Q.y + Q.h - 1, 'f');
    for (let j = 0; j < N.H; j++) for (let i = 0; i < N.W; i++) fill(gx + i * N.SX, gy + j * N.SY, gx + i * N.SX + N.SX - 1, gy + j * N.SY + N.SY - 1, b.bush.has(j * N.W + i) ? 'b' : (i + j) % 2 ? '1' : '2');
    cache = { seed, m, map: g.map((r) => r.join('')) }; console.log('[maze] built for this save'); return cache;
  }
  TWL.MAZE = POS; TWL.mazeNow = () => build().m; TWL.PLACE_AT.maze = { zone: 'tw_maze', x: ARRIVE.x, y: ARRIVE.y };
  const HEDGE = { tile: '#', glyph: '▒', color: ['#3e6650', '#386049', '#446e56'], name: 'a hedge', desc: 'A clipped hedge, twice your height and too thick to push through.',
    onBump(z) { if (z.mz && !z.mz.hedge) { z.mz.hedge = true; W.log('The hedge is twice your height and too thick to push through.', 'muted'); } } };   // once a visit: a winding lane is all bumps

  // A maze from before 2026-12-23 starts over on load (the owner agreed to it for their save): its boxes, its creatures and
  // the short way to the court are wiped, and whoever was inside wakes at the way in. What you carry is untouched, and a
  // save that has beaten the naga keeps the short way.
  function startOver() {
    const s = G.state, zm = s && s.zoneMemory && s.zoneMemory.tw_maze; if (!zm || !zm.data || zm.data.v === 2 || !Object.keys(zm.data).length) return;
    zm.data = { v: 2 }; if (G.flag('twnagaDead')) zm.data.court = true; delete zm.seen;
    if (s.zone === 'tw_maze' || (s.zone === 'tw_court' && !zm.data.court)) { s.zone = 'tw_maze'; s.pos = { x: ARRIVE.x, y: ARRIVE.y }; }
    if (s.respawn && s.respawn.zone === 'tw_maze') s.respawn = { zone: 'tw_maze', x: ARRIVE.x, y: ARRIVE.y };
    console.log('[maze] an old maze: started over');
  }
  G.on('boot', startOver); G.on('load', startOver);

  // young growth: too thick to push through and too green to break; the gardener's shears cut it, for good
  G.registerEntityKind('twgrowth', { layer: 2, remember: true, verb: () => (G.qty('twshears') ? 'cut it' : null),
    defaults: { glyph: '♣', color: '#8cc870', solid: true, opaque: true, name: 'young growth', desc: 'Young growth in the hedge. The leaves are pale and soft, and the stems bend instead of breaking.' },
    init: (e, z) => !(z.data.cut && z.data.cut[e.patch]),
    onBump(e, z) {
      if (!G.qty('twshears')) { W.logOnce('twgrowth', 'You push at the young growth, but it springs back. You\'d have to cut it.', 'muted'); return; }
      (z.data.cut = z.data.cut || {})[e.patch] = true; for (const q of z.entities.filter((o) => o.kind === 'twgrowth' && o.patch === e.patch)) z.remove(q);
      W.log('The shears snip straight through the young growth.', 'c-good'); console.log('[maze] growth cut', e.patch);
    } });
  // the stone snake on the archway: shut until the three bowls burn. One mark along it for each
  G.registerEntityKind('twarch', { layer: 2, remember: true, verb: () => null, defaults: { solid: true, opaque: true, name: 'a stone archway' },
    init(e, z) { if (z.data.court || allLit(z.data)) return false; const on = !!lit(z)[HEARTS[e.k]]; e.glyph = on ? '●' : '○'; e.color = on ? '#ffd27a' : '#8a8498'; if (on) e.light = { radius: 2, color: '#ffc880', intensity: 0.8, flicker: 0.15 }; },
    descExtra: () => 'A snake is carved round it, with its tail in its mouth and three hollows along its back.',
    onBump(e, z) { const n = HEARTS.filter((k) => lit(z)[k]).length; W.logOnce('twarch:' + n, 'A stone snake lies across the archway with its tail in its mouth. ' + (n ? (n === 1 ? 'One' : 'Two') + ' of the three hollows along its back ' + (n === 1 ? 'is' : 'are') + ' alight.' : 'There are three hollows along its back, all of them cold.'), 'c-acc'); } });
  TWL.lightBowl = (z, k) => {
    if (lit(z)[k]) return; lit(z)[k] = true; const b = z.find('tw_bowl_' + k); if (b) { z.remove(b); z.spawn({ kind: 'twbowl', id: b.id, k, x: b.x, y: b.y }); }
    for (let i = 0; i < 3; i++) { const a = z.find('tw_arch' + i); if (a) { const q = { kind: 'twarch', id: a.id, k: a.k, x: a.x, y: a.y }; z.remove(a); z.spawn(q); } }
    W.log(allLit(z.data) ? 'The bowl lights. Somewhere in the middle of the maze you can hear stone grinding on stone for a long time.' : 'The bowl lights, and a long way off you hear something made of stone move a little.', 'c-good'); console.log('[maze] bowl lit', k);
  };
  G.registerEntityKind('twbowl', { layer: 2, remember: true, verb: () => null, defaults: { solid: true, glyph: 'U', color: '#8a8498', name: 'a stone bowl' },
    init(e, z) { if (lit(z)[e.k]) { e.color = '#ffd27a'; e.light = { radius: 6, color: '#ffc880', intensity: 1.2, flicker: 0.15 }; } },
    descExtra: (e, z) => (lit(z)[e.k] ? 'A stone bowl of fire, blue at the bottom and pink at the top.' : e.k === 'b' && z.data.herd ? TWL.bowlSays(z) : 'A wide, cold stone bowl. There are beetles carved round the rim.'),
    onBump(e, z) { if (e.touch) return e.touch(e, z); W.logOnce('twbowl:' + e.k + !!lit(z)[e.k], lit(z)[e.k] ? 'The bowl is burning.' : 'The bowl is cold. The beetles carved round the rim are all walking in.', 'muted'); } });

  const def = Object.assign({
    id: 'tw_maze', name: 'the hedge maze', scale: 3, map: null, spawn: ARRIVE, entries: { wood: ARRIVE, court: POS.courtDoor, knot: { x: POS.knotDoor.x, y: 3 } },
    forget: { walk: MZ.forget, keep: (z) => z.entities.filter((e) => e.kind === 'twround' && e.isLit).map((e) => ({ x: e.x, y: e.y, r: MZ.keep * 3 })) },
    legend: {
      Y: WOOD_LEGEND.Y, h: HEDGE,
      ',': { tile: '.', glyphs: '.,.\'', color: ['#5e6a5a', '#566252'], name: 'short grass', desc: 'Grass, cut short and rolled flat.' },
      f: { tile: '^', glyphs: '"*,', color: ['#6a5a8a', '#5a6a5a', '#8a6a90'], name: 'a flower bed', desc: 'A bed of evening flowers, too wide to step over.' },
      b: { tile: '^', glyph: '♣', color: ['#5a9a68', '#528e60'], name: 'a clipped ball', desc: 'A hedge clipped into a ball, as high as your waist.' },
      1: { tile: '_', glyph: '·', color: ['#6a6878'], name: 'a slab', desc: 'A wide square slab, worn in the middle.' }, 2: { tile: '_', glyph: ' ', color: ['#5a5868'], name: 'a dark slab', desc: 'A wide square slab, darker than the ones beside it.' },
      W: { tile: ':', glyph: '·', color: ['#6a6a9a'], name: 'the way back', desc: 'The way back into the wood.', onStep: (z) => TWL.out(z, 'back') },
      C: { tile: ':', glyph: '∙', color: ['#a8a0b8'], name: 'a stone archway', desc: 'An archway of grey stone in the hedge, with a snake carved round it.', onStep: () => W.goto('tw_court', TWL.SPOTS.court.arrive.x, TWL.SPOTS.court.arrive.y) },
      K: { tile: ':', glyph: '∙', color: ['#8ac08a'], name: 'a low arch', desc: 'A low arch cut in the hedge, with a tidy little garden on the other side.', onStep: () => TWL.toKnot && TWL.toKnot() },
    },
    entities: [
      // shut until you have been to the court: then the hedge here stands open, straight to its door
      ...[-1, 0, 1].map((k) => ({ kind: 'thing', id: 'tw_mazeshut' + (k + 1), x: GAPX + k, y: GAPY + 1, glyph: '♣', color: '#3a3a6a', solid: true, opaque: true, remember: true, name: 'a tree', verb: () => null, when: (z) => !z.data.court, desc: 'A tree with dark blue leaves.' })),
      ...[-1, 0, 1].map((k) => ({ kind: 'exit', id: 'tw_mazegap' + (k + 1), x: GAPX + k, y: GAPY, to: 'tw_maze', at: 'court', glyph: '∙', color: '#a8a0b8', name: 'a way under the hedge', when: (z) => !!z.data.court, text: 'You crawl under the hedge for longer than you\'d like, and come out by the stone archway.' })),
      ...[-1, 0, 1].map((k) => ({ kind: 'twarch', id: 'tw_arch' + (k + 1), k: k + 1, x: CH.x - Z.CHAMBER.r, y: CH.y + k })),
      ...[-1, 0, 1].map((k) => ({ kind: 'twgrowth', id: 'tw_grow_k' + k, patch: 'knot', x: POS.knotDoor.x + k, y: 1 })),
      { kind: 'twbowl', id: 'tw_bowl_b', k: 'b', x: at(Z.BOWL).x, y: Z.BOWL.y },
      { kind: 'twbowl', id: 'tw_bowl_n', k: 'n', x: at(Z.BROOD).x, y: Z.BROOD.y - 6 },
      { kind: 'twbowl', id: 'tw_bowl_s', k: 's', x: OX + Z.GREEN.x + Z.GREEN.w - 3, y: Z.GREEN.y + 9 },
    ],
    onEnter(z) {
      G.discover('n_twmaze'); const d = z.data, bk = G.zoneData('tw_back'), m = build().m; d.v = 2;
      const box = (id, c, ff, items) => z.spawn({ kind: 'chest', id, x: c.x + OX, y: c.y, glyph: '▣', color: '#b08a5a', name: 'a garden box', text: 'You lift the lid of the garden box.', emptyText: 'The garden box is empty now.', fireflies: ff, items });
      m.put.boxes.forEach((c, k) => box('tw_mzbox' + k, c, SP.box[0], [{ id: 'gloambeetle', q: MZ.boxBeetles[k] }].concat(k % 2 ? [] : [{ id: 'twbroth', q: 1 }])));
      m.alcoves.forEach((q, k) => { box('tw_mzcloset' + k, q.at, ...MZ.closets[k]); q.door.forEach((c, i) => z.spawn({ kind: 'twgrowth', id: 'tw_grow_' + k + i, patch: 'c' + k, x: c.x + OX, y: c.y })); });
      if (TWL.mazeLife) TWL.mazeLife(z, m, OX);   // twilight-maze-life.js: creatures, lanterns, beetles, the three trials
      if (bk.cameIn) {
        W.log(bk.cameIn === 'punt' ? 'You were sure that was the wrong way, but the trees stop all at once, and there\'s a hedge in front of you, clipped dead straight.' : 'The trees stop, and there\'s a hedge in front of you, clipped dead straight, with a way in.', 'c-ff');
        bk.cameIn = null;
      }
      if (d.court && !d.gapTold && z.player.x === ARRIVE.x) { d.gapTold = true; W.log('There\'s a way in under the hedge here that you hadn\'t noticed before.', 'c-ff'); }
    },
    noVault: (z, p) => (p.x >= OX + Z.GREEN.x && p.y >= Z.GREEN.y ? 'The end of the pole skids on the slabs, so you can\'t vault here.' : null),
    onFrame: (z, dt) => TWL.mazeFrame && TWL.mazeFrame(z, dt),
  }, LIGHT, { ambient: 0.6 });
  // you wake by the last round lantern you lit or touched, or at the way in
  Object.defineProperty(def, 'respawn', { enumerable: true, get: () => { const d = G.state && G.state.zoneMemory && G.state.zoneMemory.tw_maze, w = d && d.data && d.data.wake; return Object.assign({ zone: 'tw_maze' }, w || ARRIVE); } });
  TWL.wakeHere = (z, e) => { const c = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => ({ x: e.x + a, y: e.y + b })).find((q) => z.inside(q.x, q.y) && !z.tileSolid(q.x, q.y)); if (c) z.data.wake = c; };
  Object.defineProperty(def, 'map', { enumerable: true, get: () => build().map });
  G.registerZone(def);
  G.registerItem({ id: 'twshears', name: 'the gardener\'s shears', carried: true, color: '#a8c8b0', does: 'cut back whatever grows wild in the hedge maze by walking into it', desc: 'Long-handled shears with a leaf stamped on each blade. They\'re so sharp that they must have been sharpened this morning.' });
  G.registerNote({ id: 'n_twmaze', cat: 'places', title: 'the hedge maze', text: 'A maze of tall hedges out in the twilight wood. The clippings on the ground are still fresh, and I keep forgetting which way I came.' });
})();
