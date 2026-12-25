// THINGS FOR YOUR LEGS found before the twilight (the slot: G.SLOTS 'legs'). docs/wiki/32-gear.md "Legs".
// Where: Gourdon gives the farmer's trousers once you have her straw hat (js/content/meadow.js gourdon); Tobble's tackle
// sells the oilskins (here); the knee pads hang in the miners' dry (js/content/mine.js, pickup m1_kneepads).
(function () {
  const W = G.world, fx = W.fx, I = G.registerItem, art = (s) => ({ cat: 'gear', art: s.replace(/^\n/, '') });
  const BOLT = 3, FASTER = 0.33;   // seconds, and how much faster
  Object.assign(G.ABILITIES, {
    bolt: 'after you beat a creature you are a third faster for 3 s (js/content/legwear.js; the farmer\'s trousers)',
    oilskin: 'what is thrown, spat or dropped on you does a third less (engine W.hostileHit; Tobble\'s oilskin trousers)',
    kneepads: 'shoves move you half as far and you are knocked down for half as long (G.knockScale 0.5, js/core/player.js; the miner\'s knee pads)',
  });
  I({ id: 'farmtrousers', name: 'the farmer\'s trousers', slot: 'legs', ability: 'bolt', stats: { hp: 15 }, color: '#8a94b8', does: 'when you beat a creature, you run a third faster for three seconds', meta: art(String.raw`
    .=======.
    |  _|_  |
    | [ | ] |
    |   ^   |
    |  | |#%|
    |%#| |  |
    |__| |__|`), desc: 'Blue work trousers with a corn-coloured patch on each knee. There\'s a peck mark in the seat.' });
  I({ id: 'oilskins', name: 'Tobble\'s oilskin trousers', slot: 'legs', ability: 'oilskin', stats: { def: 2, hp: 10 }, color: '#d8c050', does: 'anything thrown, spat or dropped on you does a third less harm', meta: art(String.raw`
     |     |
    .|=====|.
    |   |   |
    |  .^.  |
    |  | |  |
    |  | |  |
    '=='  '=='`), desc: 'Yellow oilskin trousers that come up to your armpits. Water rolls off them, and so does most of what a gull drops.' });
  I({ id: 'kneepads', name: 'a pair of miner\'s knee pads', slot: 'legs', ability: 'kneepads', stats: { def: 4, hp: 20 }, color: '#a87850', does: 'a shove moves you half as far, and if you\'re knocked down you\'re up again in half the time', meta: art(String.raw`
    .--.   .--.
    )==(   )==(
   / __ \ / __ \
  | (__) | (__) |
   \    / \    /
    )==(   )==(
    '--'   '--'`), desc: 'Thick leather pads stuffed with horsehair, for a trade that\'s mostly kneeling down. JORY is burnt into the left one and SPARE into the right.' });
  G.addStock('tobble', [{ id: 'oilskins', once: true, cost: { items: { fish: 20 } }, if: () => !!(G.flag('shop_tobble') || {}).rod, line: 'I\'ve gone up a size. I blame the pies. You\'ll be dry in those up to here, and I once sat in the lake a whole morning before I noticed.' }]);

  let until = -1, at = null;   // the run in hand: zone time it ends
  G.on('kill', (e, z) => { if (z && z === W.zone && G.hasAbility('bolt')) { until = z.t + BOLT; at = z; fx.bits(z, z.player.x, z.player.y, { n: 8, glyphs: '.,', colors: ['#c8b890'], speed: 14, life: 0.35 }); } });
  G.on('stats', (st) => { const z = W.zone; if (z && z === at && z.t < until && G.hasAbility('bolt')) st.speed += FASTER; });
})();
