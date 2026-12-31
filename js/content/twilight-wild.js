// CUTTINGS AND SILK, and the three hollows on the stone snake. What the two are for: docs/wiki/47-long-log.md; where they come from: the far
// hedges (js/content/far/, docs/wiki/74-far-ground.md). Until December 2026 a hollow woke a part of the maze for one visit; now all three are a
// short way to the weighing yard (js/content/far/hedges-yard.js), where trips start. A bundle left over from those days is paid into the satchel.
(function () {
  const W = G.world, Z = window.TWILIGHT_MAZE, TWL = G.twilight, RFX = TWL.rfx, OX = 16, GREEN = '#a8f070', CH = { x: Z.CHAMBER.x + OX, y: Z.CHAMBER.y }, MATS = ['twcutting', 'twsilk'];
  G.registerItem({ id: 'twcutting', name: 'a cutting', plural: 'cuttings', color: GREEN, meta: { cat: 'ingredients', art: '\n   \\|/\n  --*--\n   /|\n    |\n   _|_' }, desc: 'A wild shoot from the hedge maze that has gone on growing since you cut it. Most people in the log will trade for one.' });
  G.registerItem({ id: 'twsilk', name: 'a skein of hedge silk', plural: 'skeins of hedge silk', color: '#d8e0f0', meta: { cat: 'ingredients', art: '\n   .--.\n  /=~=~\\\n |~=~=~=|\n  \\=~=~/\n   \'--\'~~.' }, desc: 'A skein of silk from a nest in the hedge maze. It looks green if you hold it one way. Tansy and Dree both want some.' });

  G.registerEntityKind('twhollow', { layer: 2, remember: true, verb: () => 'climb in', defaults: { solid: true, glyph: '●', color: '#ffd27a', name: 'a burning hollow', desc: 'One of the three hollows on the stone snake\'s back.', light: { radius: 3, color: '#ffc880', intensity: 0.9, flicker: 0.15 } },
    init(e) { e.sprite = ['~(*)~']; e.spriteAnchor = { x: 2, y: 0 }; e.footprint = true; e.spriteColor = (c) => (c === '~' ? '#8a8498' : null); }, onBump: () => { W.log('The hollow goes back further than your arm does, so you climb in, and you come out in a yard on the other side.', 'c-ff'); W.goto(G.farground.themes.hedges.yard.zone, G.farground.themes.hedges.yard.x, G.farground.themes.hedges.yard.y); } });
  const life = TWL.mazeLife, frame = TWL.mazeFrame;
  TWL.mazeLife = (z, m, ox) => { life(z, m, ox); if (G.flag('twnagaDead')) ['b', 'n', 's'].forEach((k, i) => z.spawn({ kind: 'twhollow', id: 'tw_hollow_' + k, x: CH.x - 5 + i * 5, y: CH.y - 5 })); };
  TWL.mazeFrame = (z, dt) => { frame(z, dt); RFX.run(z); };
  // a save from before: what was on your back, or lying in the maze, is yours
  function settle() { const m = (G.state.zoneMemory || {}).tw_maze, d = m && m.data; if (!d) return; for (const k of ['bundle', 'left']) { const b = d[k]; delete d[k]; if (b) for (const id of MATS) if (b[id] > 0) { G.give(id, b[id], true); console.log('[wild] an old bundle:', id, b[id]); } } }
  G.on('boot', settle); G.on('load', settle);
  // how often you've brought something home: wants that come round and Tolliver's barrow go by it
  TWL.homecomings = () => (G.zoneData('tw_maze').wakings || 0) + G.count('farTrips');
})();
