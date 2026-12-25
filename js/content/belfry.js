// The top of the bell tower (zone `belfry`, scale 2): the loft under the tower's roof, up the ladder behind the bell.
// Owner, 2026-12-18: the back stair used to drop you onto the summit road, which was "kinda weird that it just
// teleports you there" and "totally not related". It now climbs into this room instead; the summit road is reached
// only through the hills. Design record: docs/wiki/20-world.md "belfry: the top of the bell tower".
// What is up here: four openings to look out of (the south one points the way to the summit road, the job the old
// stair's description used to do; the east one shows the hidden garden's unlit lamp), a knothole over the square, the
// fund's beacon once built, the ringers' old rota, the pigeons, and the ringers' tea caddy (a chest).
(function () {
  const W = G.world;
  const dawn = () => G.flag('dawn');

  // the hidden garden in the village's north-east corner (village.js, lamp nine and Gerald) can be seen from up here
  const gardenFound = () => !!(G.state.flags.secrets && G.state.flags.secrets.village_gnome);
  const VIEW = {
    north: () => (dawn() ? 'The woods to the north are green right to the far hills, and full of birds.'
      : 'The woods to the north are black. Not one light shows under the trees.'),
    east: () => (dawn() ? 'The fields go east as far as you can see, gold and green, with the big scarecrow standing in the middle of them.'
      : 'The fields go east as far as you can see. Out in the middle of them something tall stands with its arms out.')
      + (gardenFound() ? ' Nearer, in the corner of the village, lamp number nine burns inside its hedge.'
        : ' Nearer, in the north-east corner of the village, a thick hedge has a little garden inside it, and a lamp post that nobody has lit.'),
    west: () => (dawn() ? 'The lake lies to the west in the sun. Someone is out on it in a boat.'
      : 'The lake lies to the west, flat and black, with one small light on the shore where somebody is fishing.'),
    south: () => (dawn() ? 'The hills roll away to the south, and behind them the mountain stands up into a clear sky, with snow on the top. You can see the whole road now: east through the hills, over the rope bridge across the gorge, and up the far side.'
      : 'The hills roll away to the south, and behind them the mountain goes up into the cloud. A pale road winds east through the hills to a rope bridge over a gorge, and on the far side a goat track climbs the mountain until the cloud swallows it.'),
  };
  // straight down onto the square (the key comes at 8 lamps, so they are always all lit by the time you're up here)
  const downView = () => (quiet() ? 'Straight down there\'s a ring of lamps with nothing in them, and a square full of people with their heads back.' : dawn() ? 'Straight down, Hollowmere is in full sun. People are out on the square, and Pell\'s door is propped open.'
    : 'Straight down, the village lamps make a ring of light round the square, and you can see the tops of everybody\'s hats.');
  // in the quiet hour (works-quiet.js) there isn't a light from here to the hills
  const quiet = () => !!(G.quiet && G.quiet.on()), DARK = { north: 'The woods to the north are one black edge, and the stars start where it stops.', east: 'The fields go east with nothing lit in them. You can just see the big scarecrow, because there\'s a piece of the sky missing.', west: 'The lake lies to the west, and it has as many stars in it as there are over it.', south: 'The mountain is a black shape to the south, with no lamp on it. Every star behind it is out.' };
  const look = (side) => () => { console.log('[belfry] looked', side); G.ui.say('the ' + side + ' opening', quiet() ? DARK[side] : VIEW[side]()); };

  // the loft is the tower's own shape (the room below is 7 x 18, village.js): long and narrow, north to south. The
  // ladder comes up at the north end beside the gap over the bell, as it leaves the room below; slatted openings in
  // the middle of each wall, the rota and the pigeons down the south half, the caddy in the north-east corner
  const MW = 11, MH = 20;
  const map = (() => {
    const K = G.mapkit.grid(MW, MH, '#', 1);
    K.rect(1, 1, MW - 2, MH - 2, '_');
    K.rect(4, 0, 6, 0, 'N'); K.rect(4, MH - 1, 6, MH - 1, 'S');
    K.rect(0, 8, 0, 11, 'O'); K.rect(MW - 1, 8, MW - 1, 11, 'E');
    K.rect(4, 4, 6, 5, '='); // the gap over the bell
    return K.rows();
  })();
  const slats = (n, side) => ({ tile: '#', glyph: '≡', color: '#7a6a58', name: n, desc: 'Wooden slats on the ' + side + ' side, set wide apart so the sound of the bell can get out.' });

  G.registerZone({
    id: 'belfry', name: 'the top of the bell tower', scale: 2, music: ['indoors', 'hollowmere'],
    get ambient() { return dawn() ? 0.9 : 0.25; },   // moonlight through the slats
    ambientColor: '#8a90c8',
    spawn: { x: 2, y: 4 },
    entries: { ladder: { x: 2, y: 4 } },
    map,
    legend: {
      '#': { tile: '#', name: 'the tower wall', color: ['#6a6258', '#625a50'], desc: 'Old brick, leaning to the left like the rest of the tower.' },
      '_': { tile: '_', name: 'the loft floor', color: ['#6a5a48', '#5e5040'], desc: 'Bare boards that slope down to the left, with the tower.' },
      '=': { tile: '_', glyph: '▒', color: '#4a4038', name: 'a gap in the boards', desc: 'A gap in the floorboards. Through it you can see the top of the bell, green with age.' },
      N: slats('the north opening', 'north'),
      S: slats('the south opening', 'south'),
      E: slats('the east opening', 'east'),
      O: slats('the west opening', 'west'),
    },
    entities: [
      { kind: 'thing', id: 'bf_north', x: 5, y: 1, glyph: '·', color: '#9a8a70', name: 'the north opening', desc: 'A gap between the slats, looking north.', verb: 'look out', onBump: look('north') },
      { kind: 'thing', id: 'bf_south', x: 5, y: MH - 2, glyph: '·', color: '#9a8a70', name: 'the south opening', desc: 'A gap between the slats, looking south towards the mountain.', verb: 'look out', onBump: look('south') },
      { kind: 'thing', id: 'bf_east', x: MW - 2, y: 9, glyph: '·', color: '#9a8a70', name: 'the east opening', desc: 'A gap between the slats, looking east.', verb: 'look out', onBump: look('east') },
      { kind: 'thing', id: 'bf_west', x: 1, y: 9, glyph: '·', color: '#9a8a70', name: 'the west opening', desc: 'A gap between the slats, looking west.', verb: 'look out', onBump: look('west') },
      { kind: 'thing', id: 'bf_down', x: 5, y: 13, glyph: '○', color: '#8a7a60', name: 'a hole in the floor', desc: 'A hole in the floorboards where a knot fell out, right over the square.', verb: 'look down',
        onBump: () => { console.log('[belfry] looked down'); G.ui.say('a hole in the floor', downView()); } },
      // the improvement fund's beacon (economy.js, "a great lamp at the top of the tower") stands up here once built
      { kind: 'thing', id: 'bf_beacon', x: 5, y: 10, glyph: '✺', verb: 'look', color: '#ffd27a', name: 'the beacon', desc: 'The improvement fund\'s great lamp, on an iron stand in the middle of the loft. Its light goes out through all four openings at once.',
        light: { radius: 9, color: '#ffd27a', intensity: 1.0, flicker: 0.08 }, when: () => G.econ.fundDone('beacon') },
      { kind: 'sign', id: 'bf_rota', x: 1, y: 15, name: 'the ringers\' rota', desc: 'A board on the wall with a list of names chalked on it, very faded.',
        text: 'BELL-RINGERS\n\nMonday: Ambrose\nTuesday: Hollis the younger\nWednesday: Ambrose again\nThursday: whoever Ambrose can find\nFriday: nobody, Ambrose has a lie-in\n\nUnderneath, in newer chalk: "Clapper gone. No ringing until it turns up."' },
      { kind: 'thing', id: 'bf_pigeons', x: MW - 2, y: 16, glyph: 'ɞ', color: '#a8a8b0', name: 'pigeons', desc: 'A row of pigeons on a beam, fluffed up against the cold.', verb: 'shoo',
        sprite: ['ɞɞɞ'], spriteAnchor: { x: 2, y: 0 }, footprint: true,
        // after the bell is rung its pigeons move out (village.js bellBump): they come up here
        onBump: () => G.ui.say('pigeons', G.flag('bellRung') ? 'There are twice as many pigeons up here now, packed along the beam. The ones from the bell moved up when you rang it, and they glare at you.'
          : dawn() ? 'The pigeons shuffle along the beam to get into the sun, and ignore you.' : 'The pigeons shuffle along the beam and glare at you.') },
      { kind: 'chest', id: 'bf_caddy', x: MW - 2, y: 2, glyph: '▣', color: '#7a9a8a', openGlyph: '_', name: 'a tea caddy', fireflies: 1000,
        onOpen: () => console.log('[belfry] opened the ringers\' tea caddy'),
        text: 'A dented tea caddy with RINGERS\' TEA painted on the lid. There is no tea in it. Somebody has kept a jar of fireflies in it instead, with a label: "For the long winter nights. Do not tell Pell."',
        emptyText: 'An empty tea caddy that smells faintly of tea.' },
      { kind: 'exit', id: 'bf_ladder', x: 2, y: 3, glyph: '<', color: '#a08050', name: 'the ladder down', desc: 'The ladder back down to the bell.', to: 'village', at: 'belfry' },
    ],
    onEnter() { const r = G.data.zones.house.respawn; W.setRespawn('house', r.x, r.y); },
  });
})();
