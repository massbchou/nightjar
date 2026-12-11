// THE TWILIGHT GLADE: the way into the twilight realm, reached after the ending through the fairy ring in Glimmerfield
// at sunset (meadow.js ringTick; the sky is js/content/sky.js). Spec: docs/wiki/42-twilight.md.
// Owner, 2026-12-09: the mechanism first. This is one placeholder clearing; the realm's content comes later and grows
// out from here. It is always just after sunset in the glade (`sky: false`: the post-game daylight and the day's
// clock leave its light alone). Its own ring takes you back to Glimmerfield at any hour, and after the first visit it
// is on the world map (travel), so you can come straight back in.
(function () {
  const W = G.world;
  const ZID = 'twilight', MW = 48, MH = 24;
  const RC = { x: 24, y: 12 };                  // the middle of the glade's ring
  const ARRIVE = { x: RC.x + 2, y: RC.y };       // beside the middle, not on it (standing on it takes you back)
  const RING = [];
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; RING.push({ x: RC.x + Math.round(6 * Math.cos(a)), y: RC.y + Math.round(3 * Math.sin(a)) }); }

  const map = (() => {
    const K = G.mapkit.grid(MW, MH, 'Y', 2026);
    K.disc(23.5, 11.5, 21, 10, ',');
    // a ragged edge, and bluebells in the grass
    for (let i = 0; i < 70; i++) { const x = 1 + Math.floor(K.r() * (MW - 2)), y = 1 + Math.floor(K.r() * (MH - 2)); if (K.get(x, y) === ',' && Math.hypot((x - RC.x) / 8, (y - RC.y) / 4) > 1.2) K.set(x, y, K.r() < 0.35 ? 'Y' : 'b'); }
    for (const c of RING.concat([RC, ARRIVE])) K.set(c.x, c.y, ',');
    return K.rows();
  })();

  // the glade's ring: like Glimmerfield's caps (meadow.js 'ringcap'), but always glowing
  G.registerEntityKind('twilightcap', {
    layer: 1, verb: () => null,
    defaults: { glyph: '♤', solid: false },
    onStep() { W.logOnce('twilightcap', 'You step carefully over a glowing mushroom.', 'muted'); },
  });
  G.registerNote({ id: 'n_twilight', cat: 'places', title: 'the twilight glade',
    text: 'A clearing on the other side of the fairy ring, where it\'s always just after sunset. The ring in the middle takes me back to Glimmerfield, and I can come back here from the map.' });

  G.registerZone({
    id: ZID, name: 'the twilight glade', scale: 2, map,
    ambient: 0.5, ambientColor: '#c49ae0', sky: false,
    spawn: ARRIVE,
    entries: { ring: ARRIVE },
    travel: { name: 'the twilight glade', x: 55, y: 4, at: 'ring', links: ['meadow'] },   // the path shows it lies past Glimmerfield
    legend: {
      Y: { tile: 'T', glyph: '♣', color: ['#3a3a6a', '#34346a', '#40406e'], name: 'a tree', desc: 'A tree with dark blue leaves. You can see the pink part of the sky through its branches.' },
      ',': { tile: '.', glyphs: ',.\'.', color: ['#5a5a8a', '#545484'], name: 'grass', desc: 'Long grass, wet with dew that never dries off.' },
      b: { tile: '.', glyph: '♣', color: ['#8a8ae8', '#9a8ae0'], name: 'bluebells', desc: 'Bluebells, all facing the pink side of the sky.' },
    },
    entities: RING.map((c, k) => ({ kind: 'twilightcap', id: 'tw_cap' + k, x: c.x, y: c.y, color: '#d02c90', name: 'a glowing mushroom',
      desc: 'A pale mushroom, one of a ring of them, glowing pink.', light: { radius: 1.5, color: '#ff60b8', intensity: 0.3, flicker: 0.1 } })),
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
        W.goto('meadow', to.x, to.y);
      }
    },
  });
})();
