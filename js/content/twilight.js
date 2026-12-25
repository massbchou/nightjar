// THE TWILIGHT GLADE: the way into the twilight realm, reached after the ending through the fairy ring in Glimmerfield
// at sunset (meadow.js ringTick; the sky is js/content/sky.js). Spec: docs/wiki/42-twilight.md.
// Owner, 2026-12-09: the mechanism first. This is one placeholder clearing; the realm's content comes later and grows
// out from here. It is always just after sunset in the glade (`sky: false`: the post-game daylight and the day's
// clock leave its light alone). Its own ring takes you back to Glimmerfield at any hour, and after the first visit it
// is on the world map (travel), so you can come straight back in.
(function () {
  const W = G.world;
  // Scale 3 (owner, 2026-12-18: the realm was cramped and its creatures single letters; "a level redesign, not a
  // simple scale up"). Every twilight place is at least as big as the 133 x 47 view, so it fills the screen.
  const ZID = 'twilight', MW = 150, MH = 58;
  const RC = { x: 75, y: 30 };                  // the middle of the glade's ring
  const ARRIVE = { x: RC.x + 4, y: RC.y };       // beside the middle, not on it (standing on it takes you back)
  // twelve caps round an ellipse 7 world units across (21 columns, 11 rows: rows are 1.86x taller than columns)
  const RING = [];
  // offsets rounded by size and mirrored (rounding each signed value put some caps a cell off their partners)
  const rnd = (v) => Math.sign(v) * Math.round(Math.abs(v));
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; RING.push({ x: RC.x + rnd(21 * Math.cos(a)), y: RC.y + rnd(11 * Math.sin(a)) }); }
  const PATH = { x0: 73, x1: 77 };               // the way north (5 columns), from the ring to the top edge
  const POND = { x: 34, y: 40 };                 // a pond in the south-west that holds the pink side of the sky
  const LOG = { x0: 106, x1: 121, y: 41 };       // a fallen tree in the south-east
  const STONES = [{ x: 112, y: 16 }, { x: 120, y: 19 }, { x: 116, y: 24 }];   // three standing stones in the north-east

  // standing stones as drawings, not 2x2 blocks (owner 2026-12-19: blocks "just appear as blobs"): a tall stone with
  // the worn ring round its middle that its description talks about
  const STONE = { tile: '^', color: ['#7a7488', '#6e687c'], name: 'a standing stone', desc: 'A tall grey stone with a ring worn round its middle, as if something has been tied to it.' };
  const STONE_ART = [' ▄ ', '▐█▌', '╞═╡', '▐█▌'];
  const ART = {};   // legend keys K.art made for the drawings, merged into the legend below
  const map = (() => {
    const K = G.mapkit.grid(MW, MH, 'Y', 2026);
    // the clearing: a wide ragged ellipse, its edge pushed in and out a little all the way round
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
      const a = Math.atan2((y - RC.y) * 1.86, x - RC.x), rag = 1 + 0.08 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 11);
      if (Math.hypot((x - RC.x) / 70, (y - RC.y) / 26) < 0.93 * rag) K.set(x, y, ',');
    }
    // lone trees standing in the clearing (3 x 2 clumps), never near the ring, the path or the features
    const clear = (x, y, r) => Math.hypot((x - RC.x) / 34, (y - RC.y) / 16) > 1 && Math.abs(x - 75) > 6 + r && Math.hypot((x - POND.x) / 16, (y - POND.y) / 8) > 1
      && !(x > LOG.x0 - 4 && x < LOG.x1 + 4 && Math.abs(y - LOG.y) < 4) && !STONES.some((q) => Math.abs(q.x - x) < 6 && Math.abs(q.y - y) < 4);
    for (let i = 0; i < 260 && K.r; i++) {
      const x = 4 + Math.floor(K.r() * (MW - 8)), y = 3 + Math.floor(K.r() * (MH - 6));
      if (K.get(x, y) !== ',' || !clear(x, y, 2)) continue;
      const r = K.r();
      if (r < 0.06) { K.rect(x, y, x + 2, y + 1, 'Y'); continue; }
      if (r < 0.5) { for (let k = 0; k < 6; k++) { const bx = x + Math.floor(K.r() * 5) - 2, by = y + Math.floor(K.r() * 3) - 1; if (K.get(bx, by) === ',') K.set(bx, by, 'b'); } continue; }   // a drift of bluebells
      if (r < 0.62) K.set(x, y, '"');
    }
    // the pond: an ellipse of water with a reedy edge
    for (let y = POND.y - 6; y <= POND.y + 6; y++) for (let x = POND.x - 14; x <= POND.x + 14; x++) {
      const d = Math.hypot((x - POND.x) / 12, (y - POND.y) / 5);
      if (d < 1) K.set(x, y, '~'); else if (d < 1.25 && K.get(x, y) === ',') K.set(x, y, 'r');
    }
    K.rect(LOG.x0, LOG.y, LOG.x1, LOG.y, 'l'); K.set(LOG.x1 + 1, LOG.y, 'o');   // the log and its root plate
    for (const q of STONES) K.art(q.x - 1, q.y - 2, STONE_ART, STONE, ART);
    // the way north: a five-wide path from the ring's north edge to the top of the map
    K.rect(PATH.x0, 0, PATH.x1, RC.y - 12, ':');
    for (const c of RING.concat([RC, ARRIVE])) for (let dx = -1; dx <= 1; dx++) K.set(c.x + dx, c.y, ',');
    return K.rows();
  })();

  // the glade's ring: like Glimmerfield's caps (meadow.js 'ringcap'), but always glowing
  // a cap: a pink mushroom two rows tall (the anchor is its stem). The stem is '┃', centred under the cap ('▌', the left
  // half of a cell, stood every stem left of its cap: owner 2026-12-19 "the mushrooms are off center")
  const CAP = ['▗▆▖', ' ┃ '];
  G.registerEntityKind('twilightcap', {
    layer: 1, verb: () => null,
    defaults: { glyph: '♤', solid: false },
    onStep() { W.logOnce('twilightcap', 'You step carefully over a glowing mushroom.', 'muted'); },
  });
  G.registerNote({ id: 'n_twilight', cat: 'places', title: 'the twilight glade',
    text: 'A clearing on the other side of the fairy ring, where it\'s always just after sunset. The ring in the middle takes me back to Glimmerfield, and I can come back here from the map.' });

  // named cells for tests and tools (tools/playtest.js wood, twilight-fights.js, twilight-e2e.js): they read these, never raw
  // numbers, so a rebuilt map moves its tests with it
  G.twilight = G.twilight || {}; G.twilight.SPOTS = G.twilight.SPOTS || {};
  G.twilight.SPOTS.glade = { ring: RC, arrive: ARRIVE, north: { x: 75, y: 1 } };   // north: press w here to take the path north
  G.registerZone({
    id: ZID, name: 'the twilight glade', scale: 3, map,
    ambient: 0.5, ambientColor: '#c49ae0', sky: false,
    spawn: ARRIVE,
    entries: { ring: ARRIVE, path: { x: 75, y: 2 } },
    travel: { name: 'the twilight glade', x: 55, y: 4, at: 'ring', links: ['meadow'] },   // the path shows it lies past Glimmerfield
    legend: Object.assign(ART, {
      Y: { tile: 'T', glyph: '♣', color: ['#3a3a6a', '#34346a', '#40406e'], name: 'a tree', desc: 'A tree with dark blue leaves. You can see the pink part of the sky through its branches.' },
      ',': { tile: '.', glyphs: ',.\'.', color: ['#5a5a8a', '#545484'], name: 'grass', desc: 'Long grass, wet with dew that never dries off.' },
      ':': { tile: ':', color: ['#7a7a9a'], name: 'a path', desc: 'A narrow path going north between the trees. Somebody has walked it often.' },
      b: { tile: '.', glyph: '♣', color: ['#8a8ae8', '#9a8ae0'], name: 'bluebells', desc: 'Bluebells, all facing the pink side of the sky.' },
      '"': { tile: '"', color: ['#5a6a8a', '#52627e'], name: 'long grass', desc: 'Grass up to your knees, grey-blue in this light.' },
      '~': { tile: '~', color: ['#c070a8', '#a8609a', '#6a5aa0'], name: 'a pond', desc: 'A still pond. The pink side of the sky is in it, and so are you, upside down.' },
      r: { tile: '"', glyph: '|', color: ['#5a7a6a', '#4e6e60'], name: 'reeds', desc: 'Reeds round the edge of the pond.' },
      l: { tile: '^', glyph: '═', color: ['#6a5a4a', '#5e5042'], name: 'a fallen tree', desc: 'A tree that came down a long time ago. Moss has grown all along the top of it.' },
      o: { tile: '^', glyph: '¥', color: ['#7a6a52'], name: 'roots', desc: 'The root plate of the fallen tree, stood up on end and full of old earth.' },
    }),
    entities: [
      // the old ids first (tw_to_path, tw_to_path_2), so nothing that names them changes
      ...[0, 1, 2, 3, 4].map((k) => ({ kind: 'exit', id: 'tw_to_path' + (k === 1 ? '_2' : k ? '_' + (k + 1) : ''), x: PATH.x0 + k, y: 0, to: 'tw_path', at: 'glade', glyph: '^', color: '#9a9ac0', name: 'the path north' })),
    ].concat(RING.map((c, k) => ({ kind: 'twilightcap', id: 'tw_cap' + k, x: c.x, y: c.y, color: '#d02c90', name: 'a glowing mushroom', sprite: CAP, spriteAnchor: { x: 1, y: 1 },
      desc: 'A pale mushroom, one of a ring of them, glowing pink.', light: { radius: 1.5, color: '#ff60b8', intensity: 0.3, flicker: 0.1 } }))),
    onEnter(z) {
      G.discover('n_twilight');
      if (!G.flag('twilightFound')) {
        G.setFlag('twilightFound');
        console.log('[twilight] first arrival in the glade at', G.sky.clockText());
        W.log('A clearing where it\'s always just after sunset. The sky is pink at one edge and dark blue at the other, and the ring you came through is glowing in the grass.', 'muted');
      }
      z.backT = 0;
    },
    onTick(z) {
      const p = z.player;
      if (p.x !== RC.x || p.y !== RC.y) { z.backT = 0; return; }
      z.backT = (z.backT || 0) + 1;
      if (z.backT === 1) W.log('You stand in the middle of the ring, and the ground goes soft under your feet.', 'muted');
      if (z.backT >= 2) {
        z.backT = 0;
        const to = G.data.zones.meadow.entries.ring;
        console.log('[twilight] back through the ring to Glimmerfield');
        G.ringFx.through();
        W.goto('meadow', to.x, to.y);
      }
    },
    onFrame(z, dt) {
      // the same sparks and tint as Glimmerfield's ring while you stand in the middle (ring-fx.js)
      const caps = z.entities.filter((e) => e.kind === 'twilightcap');
      if (z.player.x === RC.x && z.player.y === RC.y) { z.rfxStood = (z.rfxStood || 0) + dt; G.ringFx.frame(z, caps, z.rfxStood, dt); }
      else if (z.rfxStood != null) { z.rfxStood = null; G.ringFx.idle(z, caps, 0.3); }
    },
  });
})();
