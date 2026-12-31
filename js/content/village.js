// VILLAGE: Hollowmere, the hub (zone `village`), the observatory tower (zone `observatory`) and the
// residents' houses (zones `home_pell`, `home_ida`, `home_smith`, `home_mags`, `home_tobble`,
// `home_twins`, `home_mayor`), all scale 2 (pilot redesign: docs/wiki/50-pilot-redesign.md).
// See docs/wiki/20-world.md. Shared items are registered in js/content/items-shared.js.
// Non-combat content: the twins' hide and seek (red_glass), Mags' ring (smithy bellows),
// Ida's jar, Brannoch's material rule (hatchet needs well_iron, iron sword needs heartwood).
//
// Core loop: 8 dark lamp posts, one in front of each resident's house. Lighting one (fixed escalating
// cost, any order) wakes that resident, who comes out and opens a shop or a service. Counter `lamps`
// = resident lamps lit. Lit lamps, glowing windows and (at 8) a brighter ambient transform the map.
// The well in the square: throw fireflies in; at 100 thrown a voice says STOP THAT (flag wellOpen)
// and a rope leads down to well1 (js/content/well.js).
// Exits: east -> meadow, north -> forest (always open; with light < 6 something in the dark kills you
// there, forest.js), west -> lake, south -> hills, grandma's door -> house, tower door -> observatory
// (after Wen's lamp), bell tower ladder -> belfry (the top of the tower, js/content/belfry.js; behind the tower door,
// so it needs village_key).
// Secrets: village_wish (1000 thrown in the well), village_statue (8 lamps, then the statue),
// village_gnome (lamp nine, behind the NE hedge), village_bell (ring the bell with the clapper),
// obs_wink (7th look through the telescope), obs_letters (Wen's desk drawer).
// Found gear (docs/wiki/32-gear.md): goggles (Wen, with the lens), mitts (Pell, first honeycake), smithgloves
// (the smithy hook, for regulars), livecoal (the smithy forge, heatproof only), `secret` caches bench_cobble, pell_brick,
// knitgloves (the odd glove on bench2 + its other half in the town hall's lost property box), woodenduck (the same
// box), feltboots (the bell tower).
// Items v2 (docs/wiki/33-items-v2.md section 8, "village" row): Brannoch sells the hobnails and the buckler (ironstone)
// and the burning-glass lid (crystals); Mags the tin funnel and the herb gloves (owl feathers); Old Wen (shop 'wen',
// from her talk once the lens is fitted) the hand mirror and the empty hourglass; the bell tower holds the hand bell
// and the tuning fork; the twins' beetle jar gives the pin lid once hide and seek is won (flag gotPinLid); the pond
// island (reed bed `R`, only the coil spring's long vault clears it) holds Tobble's biscuit tin (chest pond_tin).
(function () {
  const W = G.world;
  const dawn = () => G.flag('dawn');
  const VZ = 'village';
  const vdata = () => G.zoneData(VZ);
  const lampLit = (id) => !!(vdata().lit && vdata().lit[id]);
  const shards = () => G.qty('sunshard') + G.count('shardsPlaced'); // found so far

  // ======================================================================
  // notes
  // ======================================================================
  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  N('n_hollowmere', 'places', 'Hollowmere',
    () => 'This is the village: eight houses, a square, a well, an observatory tower with a telescope in it, and an old bell tower' + (G.flag('bellRung') ? ' with its bell working again.' : ' with a bell that can\'t ring.') + '\n\n'
      + (dawn() ? 'The sun is back, and the whole village is up.'
        : G.count('lamps') >= 8 ? 'Every lamp post is lit now, and everyone behind them is awake. It\'s still night.'
        : G.count('lamps') ? 'Everyone was asleep when you got here, and every lamp post was dark. Each lamp you light wakes somebody up.'
        : 'Everyone has been asleep since the clock stopped, and the lamp posts are all dark. The two things are probably connected.'));
  N('n_lamps', 'things', 'the lamp posts',
    () => 'Old iron lamps, one in front of every house. ' + (G.count('lamps') >= 8 ? 'All 8 are lit.' : G.count('lamps') ? G.count('lamps') + ' of the 8 are lit.' : 'They\'re all cold.')
      + '\n\nPut fireflies in one and it lights up, and whoever lives behind it wakes up. The grander the house, the more the lamp costs. The mayor\'s house is the grandest.');
  N('n_well', 'places', 'the well',
    'The well in the middle of the square. It\'s deep: a dropped firefly lights the shaft all the way down and takes a long time to stop falling.\n\nPeople used to throw coins in and make wishes. You don\'t have coins, but you have fireflies.');
  N('n_pell', 'people', 'Pell the baker',
    () => 'Pell is kind, round and floury, and bakes when worried, which is all the time. The buns (heal 30) are always still warm.\n\n'
      + (dawn() ? 'Pell baked all through the long night, and is delighted it\'s finally morning.' : 'Pell hasn\'t noticed it\'s still night, and nobody has the heart to say.'));
  N('n_ida', 'people', 'Ida',
    'She\'s nine years old, maybe ten, with a net taller than she is. She says she\'s the best firefly catcher in Hollowmere.\n\nShe sells her old nets. A net leaning on your jar keeps catching fireflies on its own.');
  N('n_brannoch', 'people', 'Brannoch the smith',
    () => 'A huge man who says about four words an hour. He makes pokers, hatchets, swords and aprons, and goes quiet when you thank him.\n\nEverything he sells is better than your fists.'
      + '\n\nSome things he can\'t make out of scrap: a hatchet needs a bar of good iron, and a sword needs a grip of hard living wood. You bring the material, he does the rest.');
  N('n_wen', 'people', 'Old Wen',
    () => 'She\'s the astronomer, and lives at the top of the tower with a telescope, a lot of star charts and a cushion with a cat-shaped dent in it, though there\'s no cat.\n\nShe knew your grandpa. '
      + (dawn() || G.flag('summitOpen') || G.count('wenFrag') >= WEN_FRAGS.length ? 'She has told you what she knows about the dark, and about the bird.' : 'She knows things about the dark that she hasn\'t told you yet.'));
  N('n_mags', 'people', 'Mags the apothecary',
    'She wears a ring on every finger and has a pipe she never lights. Her shop smells of mint, smoke and wet dog, and sells odd ingredients and recipes.\n\nShe has lent you a cauldron. She hasn\'t said what happened to the last person she lent it to.');
  N('n_tobble', 'people', 'Tobble the fisher',
    'He lives in the shack by the pond on the lake road. To hear him tell it, he has caught every fish in the world at least twice.\n\nHe sells fishing rods, and tells stories whether you want them or not.');
  N('n_twins', 'people', 'Nim and Pim',
    () => 'They\'re twins, and they finish each other\'s sentences. They know where things are hidden, because they hid most of them.\n\n'
      + (dawn() ? 'They say everything is too easy to find now that it\'s light, but they still give hints.' : 'Ask them for a hint and they\'ll give you one, half each.')
      + heardHints().map((t) => '\n\n- ' + t).join(''));
  N('n_mayor', 'people', 'Mayor Ambrose Toll',
    () => 'He\'s the mayor of Hollowmere, and wears a sash over his pyjamas. He has a speech ready for every occasion, including ones that haven\'t happened yet.\n\n'
      + (G.has('village_key') ? 'He gave you the key to the old bell tower, with a speech.' : 'He keeps the key to the old bell tower.'));
  N('n_statue', 'things', 'the founder',
    'A stone statue in the square: Hollis Mere, who founded the village, holding up a stone lantern.\n\nThe plaque says: *"She walked into the dark with a light, and found a good place to stop."*');
  N('n_gnome', 'people', 'Gerald',
    () => 'A garden gnome in a forgotten garden behind a hedge. ' + (dawn() ? 'He talked all through the long night. Now that the nights are ordinary, he mostly keeps quiet.' : 'When the lamp back there is on, he won\'t stop talking.'));
  N('n_observatory', 'places', 'the observatory',
    () => 'A round stone tower with a telescope at the top as long as a canoe, ' + (dawn() ? (G.sky.sunUp() ? 'pointing at a bright daytime sky.' : 'pointing at a night sky full of ordinary stars.') : 'pointing at a sky with hardly any stars left in it.'));
  N('n_telescope', 'things', 'the telescope',
    () => 'Old Wen\'s telescope, an enormous dusty brass thing.\n\n' + (G.count('shardsPlaced') >= 3 ? 'All three sun shards are in, and it\'s pointed at the summit.'
      : G.count('wenFrag') >= WEN_FRAGS.length || G.count('shardsPlaced') ? 'It needs three sun shards in the cradles round the eyepiece. ' + G.count('shardsPlaced') + ' of 3 are in' + (G.qty('sunshard') ? ', and you\'re carrying ' + G.qty('sunshard') + '.' : '.')
        : 'There are three little cradles around the eyepiece, each shaped to hold something small and warm.'));
  // The one registration of n_nightjar (summit.js used to register a second, which this one shadowed).
  // States: asleep (before the summit fight) -> awake (met on the peak: zoneData summit2.metNightjar)
  // -> it swallowed you (nightjarDown) -> dawn, by ending.
  N('n_nightjar', 'creatures', 'the Nightjar',
    () => {
      const why = 'Nightjars sing at dusk. This one liked dusk so much that it swallowed the sun to keep it.';
      if (dawn()) return 'An enormous bird made of night. ' + why + ' The fireflies were crumbs that spilled out of its beak, trying to go home.\n\n' + (G.flag('endingLullaby')
        ? 'You sang it to sleep, and it let the sun go. Now it sleeps on the peak, day and night.'
        : 'It swallowed you too, and you woke the sun up from the inside. Most of the bird was the sun, it turns out: now it\'s about the size of a loaf of bread.') + '\n\n{dim|Grandpa said: mind the bird.}';
      if (G.flag('nightjarDown')) return 'An enormous bird made of night, with the sun inside it. ' + why + '\n\nIt swallowed you too. The fireflies in your jar are the only light in here.';
      if (G.zoneData('summit2').metNightjar) return 'An enormous bird made of night, awake on the summit with the sun in its beak. ' + why + ' The fireflies are crumbs that spill out of it, trying to go home.\n\n{dim|Grandpa said: mind the bird.}';
      return 'An enormous bird made of night, asleep on the summit with the sun in its beak.\n\n' + why + ' The fireflies are crumbs that spill out while it sleeps, and they are trying to go home.\n\nThe road to the summit starts in the hills.';
    });
  N('n_wenletters', 'things', "letters in Wen's desk",
    'Letters from your grandpa to Old Wen, a long time ago.\n\n*"...we have to go up, Wen. Someone has to sing to it. I can hold a tune, mostly..."*\n\n*"...it worked. It is asleep and the sun is out. I left the notes where they would be safe. Seven of them. I hid them all over the place, like a sensible person..."*\n\n*"...if it ever wakes up hungry again, I hope someone finds them."*');

  // ======================================================================
  // cast (end credits)
  // ======================================================================
  const C = (id, name, role, line, order) => G.registerCast({ id, name, role, line, order });
  C('pell', 'Pell', 'the baker', 'Pell baked four thousand buns during the long night, and sold you most of them.', 10);
  C('ida', 'Ida', 'firefly catcher (best)', 'She asked for it to be noted in the credits that she caught more fireflies than you.', 11);
  C('brannoch', 'Brannoch', 'the smith', 'He said nine words in total, and every one was "good".', 12);
  C('wen', 'Old Wen', 'the astronomer', 'She watched it all happen through a telescope, and said "hm".', 13);
  C('mags', 'Mags', 'the apothecary', 'She has asked, nicely, for her cauldron back.', 14);
  C('tobble', 'Tobble', 'the fisher', 'He claims he caught the sun once, back when it was smaller.', 15);
  C('twins', 'Nim and Pim', 'the twins', 'They knew where everything was, and told you, eventually.', 16);
  C('mayor', 'Mayor Ambrose Toll', 'the mayor', 'He started a speech at the end and is still giving it.', 17);
  C('gerald', 'Gerald', 'a gnome (probably)', 'A garden gnome who asks you not to tell anyone he talks.', 18);
  C('hollis', 'Hollis Mere', 'the founder (stone)', 'She has held that lantern up for three hundred years.', 19);

  G.registerSecret('village_wish', 'a wish down the well');
  G.registerSecret('village_statue', "the founder's lantern");
  G.registerSecret('village_gnome', 'lamp number nine');
  G.registerSecret('village_bell', 'the bell of Hollowmere');
  G.registerSecret('obs_wink', 'a star winked');
  G.registerSecret('obs_letters', "grandpa's letters");
  G.registerSecret('village_idajar', "Ida's jar");
  G.registerSecret('village_ring', "Mags' ninth ring");

  // ======================================================================
  // helpers
  // ======================================================================
  const say = (who, text, choices, onDone) => G.ui.say(who, text, choices, onDone);
  // Equip a bought weapon/armor if it beats what is worn (G.give only fills an empty slot).
  function wearIfBetter(id) {
    const d = G.item(id), cur = G.equipped(d.slot);
    if (G.handsClash(d)) return;   // never put down a two-handed weapon (or the other hand) for a purchase
    if (cur && cur.ability) return;   // nor a piece with an ability of its own (the umbrella, the hand bell) for a bigger number
    const key = d.slot === 'weapon' ? 'atk' : 'def';
    if (!cur || ((cur.stats && cur.stats[key]) || 0) < ((d.stats && d.stats[key]) || 0)) {
      G.equip(id);
      W.log('You put on ' + d.name + '. You feel ' + G.pick(['dangerous', 'taller', 'like someone in a song', 'mostly prepared']) + '.', 'c-acc');
    }
  }
  // Jar lids that change how the flash works (shorter, a beam, a slower burning flash) are a choice, so a gift or a
  // purchase never wears one by itself: G.give fills an empty slot, and this takes it back off (it stays in the satchel).
  function keepInSatchel(id) {
    const d = G.item(id);
    if (G.state.equip[d.slot] !== id) return;
    G.state.equip[d.slot] = null; G.emit('item', id, 0);
    console.log('[village]', id, 'goes in the satchel, not on the jar (a trade-off lid is the player\'s choice)');
  }
  const bought = (shop, id) => !!(G.flag('shop_' + shop) && G.flag('shop_' + shop)[id]);

  // ======================================================================
  // buildings (scale-2 map cells). box = [x0, y0, x1, y1]; door = the front door cell in the wall
  // that faces the street (`top: true` = the door is in the top wall). What each building looks like
  // (walls, windows, roof, chimney) is its picture in FACADE below, drawn into this box.
  // Everything placed around a house (lamp, resident, interior door) is derived from this table,
  // and the map is drawn from it (buildVillageMap below).
  // ======================================================================
  const BLD = {
    wen:      { box: [6, 4, 24, 23], door: [15, 23], tower: true },
    twins:    { box: [30, 12, 50, 23], door: [40, 23] },
    mayor:    { box: [96, 8, 124, 23], door: [110, 23] },
    ida:      { box: [140, 12, 158, 23], door: [149, 23] },
    grandma:  { box: [34, 29, 54, 40], door: [44, 40] },
    brannoch: { box: [120, 29, 142, 40], door: [131, 40] },
    pell:     { box: [34, 47, 54, 58], door: [44, 47], top: true },
    mags:     { box: [120, 47, 142, 58], door: [131, 47], top: true },
    tobble:   { box: [6, 48, 22, 56], door: [14, 48], top: true },
  };
  // the street cell just outside a front door (where you arrive when you come out)
  const doorstep = (b) => ({ x: b.door[0], y: b.door[1] + (b.top ? -1 : 1) });

  // ======================================================================
  // façades. Each building is a picture the size of its BLD box, one character per map cell (the
  // owner's playtest: "houses severely lacking detail"). A picture character is a key into that
  // building's palette, which makes it a legend tile: glyph, colours, name, description. Shared keys:
  //   'w' a window (`window` entity: dark, lit while its resident is awake), 'D' the front door cell
  //   (must sit at BLD.door), ' ' leaves the ground under it (the round tower only).
  //   q p z m - | t u: window frame corners, edges and mullions; { } ~ !: door frame top and posts;
  //   J K: door frame bottom (doors in a top wall); n fanlight; x the rest of the door;
  //   b back slope, r ridge, f front slope, e eaves, c chimney, s chimney smoke (animated).
  // A building's own keys say what it is (the bakery's oven chimney, the smithy's open forge side...).
  // Glyphs follow 11-world-engine.md "Readability": no letters, none of i $ ? + < > * ☻, and none of
  // the interactables' symbols. All of it is solid, see-through scenery unless `walk: true`.
  // ======================================================================
  const VLEG = {};   // generated legend entries, merged into the village legend
  let vkey = 0xE000; // map keys from the private-use area, so they never clash with hand-written legend characters
  function vtile(d) {
    const k = String.fromCharCode(vkey++);
    VLEG[k] = Object.assign({ tile: d.walk ? '.' : '#', opaque: false, name: d.n, desc: d.d, color: d.c },
      Array.from(d.g).length > 1 ? { glyphs: d.g } : { glyph: d.g }, d.frames ? { frames: d.frames, fps: d.fps || 1 } : {});
    return k;
  }
  function facade(id, pal, art) {
    const b = BLD[id], [x0, y0, x1, y1] = b.box, keys = { w: 'w', D: 'D', ' ': ' ' };
    for (const k in pal) keys[k] = vtile(pal[k]);
    if (art.length !== y1 - y0 + 1 || art.some((row) => Array.from(row).length !== x1 - x0 + 1)) {
      throw new Error('[village] facade ' + id + ': the picture must be ' + (x1 - x0 + 1) + ' x ' + (y1 - y0 + 1) + ' cells, to fill its box');
    }
    if (Array.from(art[b.door[1] - y0])[b.door[0] - x0] !== 'D') throw new Error('[village] facade ' + id + ': the door (D) must be at BLD.door ' + b.door);
    return art.map((row, j) => Array.from(row).map((ch, i) => {
      if (!(ch in keys)) throw new Error('[village] facade ' + id + ': no palette entry for "' + ch + '" (row ' + j + ', column ' + i + ')');
      return keys[ch];
    }).join(''));
  }
  // the parts every house has, in that house's colours
  function parts(o) {
    const F = (g) => ({ g, c: o.frame, n: 'a window frame', d: o.frameDesc || 'A painted window frame.' });
    const DF = (g) => ({ g, c: o.doorFrame || '#7a5434', n: 'a door frame', d: 'A heavy wooden door frame.' });
    return {
      q: F('┌'), p: F('┐'), z: F('└'), m: F('┘'), '-': F('─'), '|': F('│'), t: F('┬'), u: F('┴'),
      '{': DF('┏'), '}': DF('┓'), '~': DF('━'), '!': DF('┃'), J: DF('┗'), K: DF('┛'),
      n: { g: '◠', c: '#c8b070', n: 'a fanlight', d: 'A little half-round window over the door.' },
      x: { g: '∏', c: '#8a6a40', n: 'a front door', d: () => (dawn() ? 'A front door.' : 'A front door, shut for the night.') },
      '#': { g: o.wallG, c: o.wall, n: o.wallN, d: o.wallD },
      b: { g: o.roofG || '^', c: o.roofBack, n: o.roofN, d: o.roofD },
      f: { g: o.roofG || '^', c: o.roof, n: o.roofN, d: o.roofD },
      r: { g: '━', c: o.ridge, n: 'the ridge of the roof', d: 'The ridge of the roof, capped with a row of tiles.' },
      e: { g: '▔', c: o.eaves, n: 'the eaves', d: 'The edge of the roof, where it overhangs the wall.' },
      c: { g: '▓', c: o.chimney || ['#8a5040', '#7e4a3a'], n: 'a chimney', d: o.chimneyD || 'A brick chimney.' },
      s: { g: '∿', frames: '∿~∿≀', fps: 1.2, c: o.smoke || '#8a8c94', n: 'chimney smoke', d: o.smokeD || 'Smoke from the chimney.' },
    };
  }
  const RED_ROOF = { roofBack: ['#5a3a30', '#603e34'], roof: ['#7e5244', '#86584a', '#7a4e40'], ridge: '#a06a56', eaves: '#4e3630', roofN: 'a roof', roofD: 'A roof of old red tiles, patched with moss.' };
  const FACADE = {
    // grandma's cottage: field stone, red tiles, green window frames, flower boxes, the hearth chimney
    grandma: facade('grandma', Object.assign(parts(Object.assign({}, RED_ROOF, {
      wallG: '#', wall: ['#8d8577', '#867e71', '#958c7d'], wallN: 'a stone wall', wallD: 'A stone wall that has kept the weather out for three hundred years.',
      frame: '#6a9a5a', frameDesc: 'A window frame, painted green.', chimneyD: 'The chimney over grandma\'s fireplace.' })), {
      o: { g: "°'°", c: ['#c87a9a', '#d8a050', '#a87ad0'], n: 'a window box', d: () => (dawn() ? 'A window box of marigolds.' : 'A window box of marigolds, closed up for the night.') },
      M: { g: '"', c: ['#5a7a44', '#4e6e3c'], n: 'moss', d: 'A fat cushion of moss on the tiles.' },
    }), [
      'bbbbbbbbbbbbbbbssbbbb',
      'bbbbbbbbbbbbbbbccbbbb',
      'bbbbbbbbbbbbbbbccbbbb',
      'rrrrrrrrrrrrrrrccrrrr',
      'ffffffMffffffffffffff',
      'fffffffffffffffffMMff',
      'ffMffffffffffffffffff',
      'eeeeeeeeeeeeeeeeeeeee',
      '###q-p#########q-p###',
      '###|w|###{~}###|w|###',
      '###z-m###!n!###z-m###',
      '###ooo###!D!###ooo###',
    ]),
    // the twins' house: everything twice and mirrored. Weatherboards, two chimneys, double windows,
    // two pairs of boots by the door
    twins: facade('twins', Object.assign(parts(Object.assign({}, RED_ROOF, {
      wallG: '┄', wall: ['#7aa89a', '#84ae96', '#74a090'], wallN: 'weatherboards', wallD: 'Painted weatherboards. The left side is a shade greener than the right, and the twins argue about it.',
      frame: '#e0e0d0', frameDesc: 'A double window, with two panes side by side.' })), {
      k: { g: '▙', c: '#6e4e38', n: 'two pairs of boots', d: 'Two identical pairs of boots, and both are muddy on the left foot.' },
    }), [
      'bbbbssbbbbbbbbbssbbbb',
      'bbbbccbbbbbbbbbccbbbb',
      'bbbbccbbbbbbbbbccbbbb',
      'rrrrccrrrrrrrrrccrrrr',
      'fffffffffffffffffffff',
      'fffffffffffffffffffff',
      'fffffffffffffffffffff',
      'eeeeeeeeeeeeeeeeeeeee',
      '##q-t-p#######q-t-p##',
      '##|w|w|##{~}##|w|w|##',
      '##z-u-m##!n!##z-u-m##',
      '#######kk!D!kk#######',
    ]),
    // the town hall: slate roof with a weathervane, a pediment over a portico of four columns, two
    // wings of tall windows, and steps down to the lane (STEPS below)
    mayor: facade('mayor', Object.assign(parts({
      wallG: '▬', wall: ['#b8b0a0', '#aea692'], wallN: 'the town hall wall', wallD: 'Dressed stone laid in neat courses, which makes it the only straight wall in the village.',
      frame: '#d8d0c0', frameDesc: 'A tall window with a stone frame.', doorFrame: '#d8d0c0',
      roofBack: ['#4a5466', '#4e586c'], roof: ['#606a80', '#68728a', '#5c6680'], ridge: '#8a94a8', eaves: '#3e4656',
      roofN: 'the town hall roof', roofD: 'The slate roof of the town hall.' }), {
      v: { g: '┼', c: '#d0b060', n: 'the weathervane', d: 'A weathervane shaped like a man giving a speech.' },
      '/': { g: '/', c: '#d8d0c0', n: 'the pediment', d: 'A stone triangle over the columns, carved with laurel leaves.' },
      '\\': { g: '\\', c: '#d8d0c0', n: 'the pediment', d: 'A stone triangle over the columns, carved with laurel leaves.' },
      P: { g: '░', c: '#b8b0a0', n: 'the pediment', d: 'A stone triangle over the columns, carved with laurel leaves.' },
      C: { g: '◉', c: '#d0b060', n: 'the village crest', d: 'The village crest, a lantern over a lake. Somebody has polished it recently.' },
      E: { g: '━', c: '#d8d0c0', n: 'the lintel', d: 'A long stone lintel across the tops of the columns.' },
      T: { g: '┳', c: '#e0d8c8', n: 'a column', d: 'A stone column. There are four, and the mayor has named them all.' },
      I: { g: '┃', c: '#e0d8c8', n: 'a column', d: 'A stone column. There are four, and the mayor has named them all.' },
      L: { g: '┻', c: '#e0d8c8', n: 'a column', d: 'A stone column. There are four, and the mayor has named them all.' },
      S: { g: '░', c: '#7a7466', n: 'the porch', d: 'The shady back wall of the porch.' },
    }), [
      'bbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbvbbbbbbbbbbbbbb',
      'rrrrrrrrrrrrr/P\\rrrrrrrrrrrrr',
      'ffffffffffff/PPP\\ffffffffffff',
      'fffffffffff/PPPPP\\fffffffffff',
      'ffffffffff/PPPCPPP\\ffffffffff',
      'fffffffff/PPPPPPPPP\\fffffffff',
      'eeeeeeeeEEEEEEEEEEEEEeeeeeeee',
      '########TSSTSSSSSTSST########',
      '#q-pq-p#ISSISSSSSISSI#q-pq-p#',
      '#|w||w|#ISSISSSSSISSI#|w||w|#',
      '#|w||w|#ISSIS{~}SISSI#|w||w|#',
      '#z-mz-m#ISSIS!n!SISSI#z-mz-m#',
      '########ISSIS!x!SISSI########',
      '########LSSLS!D!SLSSL########',
    ]),
    // Ida's house: blue planks, a dormer window in the roof (hers: the one that bangs open), butterfly
    // nets hung up to dry, and one propped by the door
    ida: facade('ida', Object.assign(parts(Object.assign({}, RED_ROOF, {
      wallG: '┆', wall: ['#7e8eb0', '#8696b6', '#7686a6'], wallN: 'a plank wall', wallD: 'Blue-painted planks with moths drawn on them in chalk.',
      frame: '#e8e0c8', frameDesc: 'A white window frame.' })), {
      d: { g: '^', c: '#8e5e4e', n: 'the dormer', d: 'A little roof over the upstairs window.' },
      '/': { g: '/', c: '#9a6a58', n: 'the dormer', d: 'A little roof over the upstairs window.' },
      '\\': { g: '\\', c: '#9a6a58', n: 'the dormer', d: 'A little roof over the upstairs window.' },
      N: { g: '╳', c: ['#e8e4d8', '#d8d4c8'], n: 'nets drying', d: 'Butterfly nets hung up to dry. Some of the mesh has been mended with hair.' },
      H: { g: '♀', c: '#e8e0c0', n: 'a butterfly net', d: 'A butterfly net propped handle-down by the door, ready to grab.' },
    }), [
      'bbbbbbbbbbbbbbssbbb',
      'bbbbbbbbbbbbbbccbbb',
      'bbbbbbbbbbbbbbccbbb',
      'rrrrrrrrrrrrrrccrrr',
      'ffffffff/d\\ffffffff',
      'ffffffff|w|ffffffff',
      'ffffffffz-mffffffff',
      'eeeeeeeeeeeeeeeeeee',
      '##q-p#NN###NN#q-p##',
      '##|w|#NN{~}NN#|w|##',
      '##z-m#NN!n!NN#z-m##',
      '#######H!D!########',
    ]),
    // the smithy: sooty stone, a fat chimney, and an open lean-to on the east end where the forge is
    // (its coals glow while Brannoch is up: entity `forge`); you can step in under the lean-to
    brannoch: facade('brannoch', Object.assign(parts({
      wallG: '▓', wall: ['#57504c', '#504a46', '#5c5450'], wallN: 'a sooty wall', wallD: 'Big stones, black with soot up to the eaves.',
      frame: '#7a7a82', frameDesc: 'An iron window frame. Brannoch made it, and it will outlast the house.',
      roofBack: ['#363232', '#3a3434'], roof: ['#4a4444', '#524a4a', '#443e3e'], ridge: '#6a6060', eaves: '#2e2a2a',
      roofN: 'the smithy roof', roofD: 'The smithy roof, black with soot from the forge chimney.',
      chimney: ['#5a5250', '#625a56'], chimneyD: 'A fat stone chimney for the forge.',
      smoke: '#9a9aa0', smokeD: 'Thick smoke from the forge chimney.' }), {
      l: { g: '┄', c: '#7a6048', n: 'the lean-to roof', d: 'A plank roof over the open side of the smithy.' },
      h: { g: '▓', c: ['#5a5250', '#625a56'], n: 'the forge hood', d: 'A stone hood over the forge, to catch the smoke.' },
      k: { g: '▚', c: '#5a5450', n: 'the forge', d: 'The stone sides of the forge.' },
      F: { g: '※', c: '#6a4a3a', n: 'the forge', d: () => (awake('brannoch') ? 'The forge, with its coals white hot.' : 'The forge, with its coals cold and grey.') },
      _: { g: '·', walk: true, c: ['#5a5048', '#524840'], n: 'cinders', d: 'Cinders and iron filings, trodden flat.' },
    }), [
      'bbbsssbbbbbbbbbbbbbbbbb',
      'bbbcccbbbbbbbbbbbbbbbbb',
      'bbbcccbbbbbbbbbbbbbbbbb',
      'rrrcccrrrrrrrrrrrrrrrrr',
      'fffffffffffffffffffffff',
      'fffffffffffffffffffffff',
      'fffffffffffffffffffffff',
      'eeeeeeeeeeeeeeeelllllll',
      '###q-p#######q-p!hhhhh!',
      '###|w|####{~}|w|!kFFFk!',
      '###z-m####!n!z-m!_____!',
      '##########!D!###!_____!',
    ]),
    // the bakery (door in the top wall, facing the road): timber frame and plaster, the shop sign
    // (entity `bakery_sign`), and a wide brick oven chimney
    pell: facade('pell', Object.assign(parts({
      wallG: '░', wall: ['#d8c8a0', '#d0c098'], wallN: 'plaster', wallD: 'Whitewashed plaster between dark beams, with flour in the cracks.',
      frame: '#8a5a34', frameDesc: 'A window frame with fingerprints in the flour on the sill.',
      roofBack: ['#7a4a2e', '#80502e'], roof: ['#a8643c', '#b06c42', '#9e5c36'], ridge: '#c07a4c', eaves: '#6a4028',
      roofN: 'the bakery roof', roofD: 'The bakery roof, in orange tiles.',
      chimney: ['#9a5a40', '#8e5038'], chimneyD: 'The oven chimney, three bricks wide, for three ovens.',
      smokeD: 'Smoke from the oven, which smells of toast.' }), {
      B: { g: '┃', c: '#6a4428', n: 'a beam', d: 'An oak beam, black with age.' },
    }), [
      'B##q-p#B#!D!#B#q-p##B',
      'B##|w|#B#!x!#B#|w|##B',
      'B##z-m#B#J~K#B#z-m##B',
      'eeeeeeeeeeeeeeeeeeeee',
      'fffffffffffffffsssfff',
      'fffffffffffffffcccfff',
      'fffffffffffffffcccfff',
      'rrrrrrrrrrrrrrrcccrrr',
      'bbbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbbb',
    ]),
    // the apothecary (door in the top wall): daub walls with ivy, herb pots either side of the door,
    // a mossy roof with herbs growing on it, and green smoke
    mags: facade('mags', Object.assign(parts({
      wallG: '∷', wall: ['#8e9e86', '#96a68c', '#88987e'], wallN: 'a daub wall', wallD: 'Mud and straw, painted pale green. It smells of mint.',
      frame: '#9a7ab8', frameDesc: 'A purple window frame, with bottles lined up along the sill inside.',
      roofBack: ['#3e5a42', '#425e46'], roof: ['#4a6a4e', '#557558', '#46644a'], ridge: '#6a8a6a', eaves: '#34483a',
      roofN: 'the apothecary roof', roofD: 'A mossy green roof with something growing on it on purpose.',
      smoke: '#8ac0a0', smokeD: 'A thread of green smoke. Something is still simmering in there.' }), {
      g: { g: '♧', c: ['#7ab070', '#a080c0'], n: 'herbs on the roof', d: 'Thyme and something purple, planted in the moss on the roof.' },
      v: { g: '♧', c: ['#4e8a48', '#5a9a50'], n: 'ivy', d: 'Ivy, cut neatly around the windows.' },
      o: { g: '♧', c: ['#6aa060', '#9a80c0', '#c0a050'], n: 'a herb pot', d: 'A pot of mint, sage, rue, and one herb she won\'t name.' },
      u: { g: '▾', c: '#b0704e', n: 'a herb pot', d: 'A chipped clay pot, one of a great many.' },
    }), [
      'v##q-p##oo!D!oo##q-p##v',
      'vv#|w|##uu!x!uu##|w|#vv',
      'v##z-m####J~K####z-m##v',
      'eeeeeeeeeeeeeeeeeeeeeee',
      'ffffffffffffffffffssfff',
      'ffgfffffffffffgfffccfff',
      'fffffffgffffffffffccfff',
      'rrrrrrrrrrrrrrrrrrccrrr',
      'bbbbbbbbbbbbbbbbbbbbbbb',
      'bbbbbgbbbbbbbbbbbgbbbbb',
      'bbbbbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbbbbb',
    ]),
    // Tobble's shack (door in the top wall): driftwood planks, thatch hung with fishing nets, and a
    // tall pole at the corner with a net hanging off it
    tobble: facade('tobble', Object.assign(parts({
      wallG: '┆╎┊│', wall: ['#9a8a70', '#8a8070', '#a09484', '#7a7060'], wallN: 'driftwood', wallD: 'Driftwood planks, every one a different length, and some still have barnacles on.',
      frame: '#8a8070', frameDesc: 'A window frame made of a bit of an old boat.',
      roofBack: ['#8a7848', '#806e42'], roof: ['#a08a50', '#94804a', '#ab9458'], roofG: '"\'"\'"', ridge: '#b8a060', eaves: '#6a5a38',
      roofN: 'a thatched roof', roofD: 'Thatch, gone grey at the edges.' }), {
      N: { g: '┼', c: ['#8a9aa0', '#7a8a90'], n: 'a fishing net', d: 'A fishing net spread over the thatch to dry.' },
      Y: { g: '┬', c: '#a08060', n: 'the pole', d: 'A tall pole with a crossbar, for drying nets. Tobble says it\'s a mast.' },
      I: { g: '┃', c: '#a08060', n: 'the pole', d: 'A tall pole with a crossbar, for drying nets. Tobble says it\'s a mast.' },
      H: { g: '┼', c: '#a0b0b8', n: 'a fishing net', d: 'A net hanging off the crossbar, with a boot caught in it.' },
    }), [
      '##q-p##!D!##q-p#Y',
      '##|w|##!x!##|w|HI',
      '##z-m##J~K##z-m#I',
      'eeeeeeeeeeeeeeeeI',
      'ffNNNfffffffNNffI',
      'fNNNffffffffNNNfI',
      'rrrrrrrrrrrrrrrrI',
      'bbbbbbbbbbbbbbbbI',
      'bbbbbbbbbbbbbbbbI',
    ]),
    // Wen's observatory: a round tower under a copper dome, the observing slot open and the telescope
    // poking out of it; the front of the tower below the dome
    wen: facade('wen', Object.assign(parts({
      wallG: '#', wall: ['#8a8aa0', '#828298', '#9090a6'], wallN: 'the tower wall', wallD: 'The round stone wall of the tower.',
      frame: '#a0a0b8', frameDesc: 'A narrow tower window.', eaves: '#7a8aa0' }), {
      Q: { g: '◠', c: ['#6a9a8a', '#72a290'], n: 'the observatory dome', d: 'The observatory dome, in green copper.' },
      O: { g: '◠', c: ['#4e7a6e', '#548276'], n: 'the observatory dome', d: 'The observatory dome, in green copper.' },
      o: { g: '┃', c: '#3a4a6a', n: 'the observing slot', d: 'A slot in the dome, open to the sky.' },
      T: { g: '/', c: '#d0a850', n: 'the telescope', d: 'The end of a brass telescope, poking out of the slot in the dome.' },
    }), [
      '     #####T###     ',
      '   ##QQQQoTOOO##   ',
      '  ##QQQQQoOOOOO##  ',
      ' ##QQQQQQoOOOOOO## ',
      ' #QQQQQQQoOOOOOOO# ',
      '##QQQQQQQoOOOOOOO##',
      '#QQQQQQQQoOOOOOOOO#',
      '#QQQQQQQQoOOOOOOOO#',
      '#QQQQQQQQQOOOOOOOO#',
      '#QQQQQQQQQOOOOOOOO#',
      '#QQQQQQQQQOOOOOOOO#',
      '##QQQQQQQQOOOOOOO##',
      ' #QQQQQQQQOOOOOOO# ',
      ' ##QQQQQQQOOOOOO## ',
      '  ##QQQQQQOOOOO##  ',
      '   eeeeeeeeeeeee   ',
      '   #q-p#####q-p#   ',
      '   #|w|#{~}#|w|#   ',
      '   #z-m#!n!#z-m#   ',
      '   #####!D!#####   ',
    ]),
  };
  // doorsteps (walkable, out on the street) and the town hall's steps, the width of its porch
  const STEP = vtile({ g: '▂', walk: true, c: ['#8a8478', '#827c70'], n: 'a doorstep', d: 'A stone step, worn hollow in the middle.' });
  const HALL_STEP = vtile({ g: '▂', walk: true, c: ['#b8b0a0', '#aea692'], n: 'the town hall steps', d: 'Wide stone steps up to the town hall doors.' });
  // fences: rails, posts at the corners, and a gate (two posts and the open gate folded back along the fence)
  const FENCE = {
    rail: vtile({ g: '─', c: ['#8a7452', '#806c4c'], n: 'a fence', d: 'A low fence of split rails.' }),
    side: vtile({ g: '│', c: ['#8a7452', '#806c4c'], n: 'a fence', d: 'A low fence of split rails.' }),
    post: vtile({ g: '┼', c: '#9a8460', n: 'a fence post', d: 'A fence post.' }),
    gatepost: vtile({ g: '╋', c: '#b09468', n: 'a gatepost', d: 'A gatepost by the open gate.' }),
    gate: vtile({ g: '╪', c: '#b09468', n: 'the gate', d: 'A five-bar gate, propped open.' }),
  };

  // ======================================================================
  // residents. One lamp each; lighting it wakes them. Costs escalate with grandeur.
  // lx, ly: the lamp post, on the street beside the house's door.
  // ======================================================================
  const RES = [
    { id: 'pell', where: 'the bakery. It smells of bread', lamp: 'lamp_pell', cost: 15, lx: 39, ly: 46,
      wake: 'A light comes on in the bakery. The door opens and a round person in a floury apron squints at the lamp, then at you.\n\n"Is it morning?"\n\nYou shake your head.\n\n"Oh. Well, I\'m up now, so I might as well bake."' },
    { id: 'ida', where: 'a house with a butterfly net propped by the door', lamp: 'lamp_ida', cost: 30, lx: 153, ly: 25,
      wake: 'An upstairs window bangs open. A girl with a net leans out.\n\n"WHO LIT THAT? That\'s MY lamp. Those are MY fireflies."\n\nShe looks you up and down.\n\n"Fine. You can stay."' },
    { id: 'brannoch', where: 'the smithy. The anvil outside is cold', lamp: 'lamp_smith', cost: 60, lx: 126, ly: 41,
      wake: 'The smithy door scrapes open. A huge man fills the doorway, blinks at the lamp, grunts once, and goes back in to light his forge.\n\nA moment later, the hammering starts.' },
    { id: 'wen', where: 'the tower. Someone up there is snoring', lamp: 'lamp_wen', cost: 100, lx: 20, ly: 25,
      wake: 'High up in the tower a window lights, and you hear a bolt slide back.\n\nA thin voice floats down: "Oh, thank goodness. I thought my eyes had gone. Come up, come up. Mind the stairs. Mind the other stairs."' },
    { id: 'mags', where: 'a shop that smells of mint and wet dog', lamp: 'lamp_mags', cost: 160, lx: 126, ly: 46,
      wake: 'The apothecary\'s shutters fold open, and out comes a smell of mint, smoke and wet dog. A woman with a ring on every finger leans on the sill.\n\n"A customer at this hour? Lovely."' },
    { id: 'tobble', where: 'a shack by the pond, hung with fishing nets', lamp: 'lamp_tobble', cost: 250, lx: 9, ly: 46,
      wake: 'The shack by the pond creaks. An old man in a hat covered in fishing flies steps out and looks at the lamp.\n\n"That reminds me of the time I caught a lamp," he says, and goes back in for his rod.' },
    { id: 'twins', where: 'a house where everything comes in pairs, even the boots', lamp: 'lamp_twins', cost: 400, lx: 45, ly: 25,
      wake: 'Two faces appear at two windows at the same moment.\n\n"A lamp," says one.\n"A lamp," says the other.\n\nThey come out holding hands.' },
    { id: 'mayor', where: 'the town hall. It\'s the grandest house in the village', lamp: 'lamp_mayor', cost: 600, lx: 115, ly: 25,
      wake: 'The doors of the town hall swing open. A man in a sash and a nightcap steps out.\n\n"I am awake," he announces to nobody. "I have been awake for some time."' },
  ];
  for (const r of RES) r.house = BLD[r.id].box;
  const RES_BY_LAMP = {}; RES.forEach((r) => (RES_BY_LAMP[r.lamp] = r));
  const awake = (rid) => dawn() || lampLit(RES.find((r) => r.id === rid).lamp);
  const lampsLit = () => RES.filter((r) => lampLit(r.lamp)).length;

  function onResidentLamp(e, z) {
    const r = RES_BY_LAMP[e.id];
    G.discover('n_lamps');
    G.state.counters.lamps = lampsLit();
    G.setFlag('lampsLit', G.count('lamps'));
    console.log('[village] lamp', e.id, 'lit; lamps =', G.count('lamps'));
    for (const spec of NPCS.concat(RES_THINGS).filter((s) => s.res === r.id)) if (!z.find(spec.id)) z.spawn(spec);
    for (const w of z.entities) if (w.kind === 'window' && w.owner === r.id) lightWindow(w, z);
    const n = G.count('lamps');
    // after dawn everyone is already up, so the wake-up scenes would be wrong
    const extra = n === 8 ? (dawn() ? '\n\nEvery lamp in Hollowmere is lit.' : '\n\nEvery lamp in Hollowmere is lit. Over at the town hall, the mayor clears his throat.') : '';
    if (n === 8) z.ambient = villageAmbient();
    G.ui.dialog([{ who: '', text: (dawn() ? (G.sky.sunUp() ? 'The lamp lights up. In the daylight you can hardly tell.' : 'The lamp lights up, and the road under it is bright.') : r.wake) + extra }]);
  }

  // ======================================================================
  // windows: glow once the house's resident is awake (grandma's: once her fire is lit)
  // ======================================================================
  const HOUSES = RES.map((r) => ({ id: r.id, box: r.house })).concat([{ id: 'grandma', box: BLD.grandma.box }]);
  function windowOwner(x, y) {
    const h = HOUSES.find((h) => x >= h.box[0] && x <= h.box[2] && y >= h.box[1] && y <= h.box[3]);
    return h ? h.id : null;
  }
  function windowLitNow(owner) {
    if (dawn()) return false; // daylight: nobody needs a candle in the window
    if (owner === 'grandma') return !!G.flag('hearthLit');
    return owner ? awake(owner) : false;
  }
  function lightWindow(w, z) {
    w.isLit = true; w.glyph = '■'; w.color = '#ffc46a'; w._rgb = W.rgb(w.color);
    w.light = W.light({ radius: 3, color: '#ffae5a', intensity: 0.75, flicker: 0.12 }); // radius scaled to the zone
    w.name = 'a lit window'; w.desc = 'A warm window. Someone in there is awake and has put the kettle on.';
  }
  G.registerEntityKind('window', {
    layer: 2, remember: true,
    defaults: { glyph: '□', color: '#4a5468', solid: true, opaque: false, name: 'a dark window',
      desc: () => (dawn() ? (G.sky.sunUp() ? 'A window with the curtains open to the daylight.' : 'A window with the curtains drawn and a candle behind them.') : 'A dark window with the curtains drawn. Somebody is snoring behind them.') },
    init(e, z) {
      e.owner = windowOwner(e.x, e.y);
      if (dawn()) e.name = 'a window';
      if (windowLitNow(e.owner)) lightWindow(e, z);
    },
  });

  // ======================================================================
  // portraits: shown on every dialog line whose `who` is that name (G.registerPortrait, js/core/ui.js),
  // so shops have no `art`. One per `who` spelling. Tobble's lives in js/content/lake.js.
  // ======================================================================
  const P = (names, art) => [].concat(names).forEach((n) => G.registerPortrait(n, art));
  P("Pell the baker", [
    "   .-~~~~~~~~-.",
    "  (  ~   ~   ~ )",
    "   '-.______.-'",
    "  /  ^    ^  \\    .--.",
    "  |  (o)  (o)  |  (    )",
    "  |  ,  \\_/  , |   '--'",
    "   \\__________/",
    " .-'|::::::::|'-.",
  ].join('\n'));
  P("Ida", [
    "    _.--._     ___",
    "   /  __  \\   / , \\",
    "  | (o  o) | | , , |",
    "  |   ^    |  \\___/",
    "   \\ \\__/ /    /",
    "  __\\____/__  /",
    " /  |    |  \\/",
  ].join('\n'));
  P("Brannoch the smith", [
    "     __________     ___",
    "    /          \\   |___|",
    "   |  __    __  |    ||",
    "   |  ()    ()  |    ||",
    "   |     /\\     |    ||",
    "   |\\/\\/\\/\\/\\/\\/|    ||",
    " __|\\/\\/\\/\\/\\/\\/|____||_",
    "/   \\/\\/\\/\\/\\/\\/       \\",
  ].join('\n'));
  P("Mags the apothecary", [
    "      .-~~~~~~-.",
    "     /  .----.  \\",
    "    |  ( o  o )  |",
    "    |     >      |",
    "     \\   '--' ===[_]",
    "    .-'\\_____/'-.",
    "   / o  o    o  o \\",
  ].join('\n'));
  P("Nim", [
    "     _,,,,_",
    "    /, ,   \\",
    "   | (o)(o) |",
    "   |    <   |",
    "    \\  \\_/  /",
    "   __\\_____/__",
    "  /  |     |  \\",
  ].join('\n'));
  P("Pim", [
    "     _,,,,_",
    "    /   , ,\\",
    "   | (o)(o) |",
    "   |   >    |",
    "    \\  \\_/  /",
    "   __\\_____/__",
    "  /  |     |  \\",
  ].join('\n'));
  P("Nim and Pim", [
    "   _,,,,_    _,,,,_",
    "  /, ,   \\  /   , ,\\",
    " | (o)(o) || (o)(o) |",
    " |    <   ||   >    |",
    "  \\  \\_/  /  \\  \\_/ /",
    " __\\_____/____\\____/__",
    "/  |     |    |     | \\",
  ].join('\n'));
  P(["Mayor Ambrose Toll", "Mayor Ambrose Toll (from below)"], [
    "          ___   o",
    "     .-''`   `'-/",
    "    /  ~~~~~~~~~ \\",
    "   |  (o)    (o)  |",
    "   |      <       |",
    "    \\  \\======/  /",
    "   /|\\___\\__/___/|\\",
    "  / |  \\ MAYOR \\ | \\",
  ].join('\n'));
  P("Old Wen", [
    "      .-\"\"\"\"\"-.     *",
    "     / .-----. \\",
    "    | (O)---(O) |  .",
    "    |     ^     |     *",
    "     \\   ---   /",
    "   .-'`-.....-'`-.",
    "  /  *    .    *  \\",
  ].join('\n'));
  P(["Gerald", "a garden gnome"], [
    "          /\\",
    "         /  \\",
    "        /    \\      |",
    "       /______\\     |",
    "       ( o  o )     |",
    "      (  \\__/  )    |",
    "       \\/\\/\\/\\/ ____|",
    "        \\/\\/\\/",
  ].join('\n'));
  P(["Hollis Mere", "the founder"], [
    "            .-.",
    "            |#|",
    "     .-.    '-'",
    "    (o o)   /",
    "     \\-/___/",
    "    /|   |",
    "   /_|___|_\\",
    "   [_______]",
  ].join('\n'));
  P("the well itself", [
    "     .___________.",
    "    /_____________\\",
    "    |  .-------.  |",
    "    | /  o   o  \\ |",
    "    | |    _    | |",
    "    |_|_________|_|",
  ].join('\n'));
  P("a voice in the well", [
    "     .___________.",
    "    /_____________\\",
    "    | |         | |",
    "    | |  O   O  | |",
    "    | | \\_____/ | |",
    "    | |~~~~~~~~~| |",
    "    |_|_________|_|",
  ].join('\n'));

  // ======================================================================
  // shops
  // ======================================================================
  // --- Pell ---
  G.registerShop({
    id: 'pell', who: 'Pell the baker',
    greet: () => {
      if (dawn()) return G.sky.sunUp() ? 'Morning! A real one! I\'ve been saying "morning" for ages and now it\'s finally TRUE. Bun?' : 'Evening! A real one, with a morning after it. I\'m baking for it already. Bun?';
      if (G.flag('gulpDead') && !bought('pell', 'honeycake')) return 'You came back up the well! I made honeycake. I make honeycake when I\'m relieved. I made a LOT.';
      return G.pick([
        'Bun? Bun. You look like a bun person. Everybody is a bun person if you catch them at the right time.',
        'I keep baking for the morning rush. There hasn\'t been a morning in ages, but when there is, the buns will be ready.',
        'These are fresh out of the oven, or one of the ovens, anyway. I have three and I lose track.',
        'Be careful in the dark. Take a bun, or take two, and if you get hurt, eat one.',
      ]);
    },
    poor: () => 'Oh, you\'re a few short. I\'d give it to you for free, but then I\'d do that for everyone, and then I\'d have no buns, and then where would we be? ' + (dawn() ? 'Hungry.' : 'Hungry, in the dark.'),
    thanks: () => G.pick(['Mind, it\'s hot. It\'s always hot. I don\'t know why.', 'Enjoy! Crumbs go in the jar, the fireflies like them.', 'There you go, love.']),
    bye: 'Pell waves a floury hand.',
    items: [
      { id: 'bun', price: 10 },
      // the fund's fourth oven (js/content/economy.js) halves the honeycake and adds the pie
      { id: 'honeycake', price: () => (G.econ.fundDone('oven') ? 30 : 60), if: () => G.flag('gulpDead') || dawn(), onBuy: () => {
        if (G.flag('pellMitts')) return;
        G.setFlag('pellMitts'); G.give('mitts');
        console.log('[village] Pell gave the mitts with the first honeycake');
      }, line: () => {
        if (G.flag('pellMittsSaid')) return G.data.shops.pell.thanks();
        G.setFlag('pellMittsSaid');
        return 'Mind, it\'s hot. Here, take my old oven mitts as well. They\'ve been in and out of my ovens for twenty years and never once let the heat through, and I\'ve got new ones now.';
      } },
      { id: 'lamppie', price: 120, if: () => G.econ.fundDone('oven'), line: 'It\'s my own recipe. The fourth oven does nothing but pies now, and I don\'t mind a bit.' },
    ],
  });

  // --- Ida ---
  const IDA_COUNT = 4212;
  G.registerShop({
    id: 'ida', who: 'Ida', // no `art`: the dialog shows her portrait (see portraits above)
    greet: () => {
      if (dawn()) return G.sky.sunUp() ? 'You can\'t catch fireflies in the daytime. You can\'t even SEE them. I\'m going to need a new hobby. Birds, maybe? No. Not birds.' : 'It\'s dark enough for fireflies again! Only at night, though. I\'ll need a hobby for the daytimes. Birds, maybe? No. Not birds.';
      const mine = G.state.totalCaught;
      if (mine > IDA_COUNT * 3) return 'You\'ve caught ' + G.fmt(mine) + '. I have caught ' + G.fmt(IDA_COUNT) + '. I don\'t want to talk about it. Buy a net.';
      if (mine > IDA_COUNT) return 'I heard you\'ve caught ' + G.fmt(mine) + ' fireflies. That\'s more than me, which is impossible. I\'m counting mine again.';
      return G.pick([
        'I\'ve caught ' + G.fmt(IDA_COUNT) + ' fireflies. How many have you caught? ' + G.fmt(mine) + '? Aw. That\'s cute.',
        'The trick is you don\'t chase them. You lean a net on something and wait. That\'s what my nets are for. They\'re for sale. Because I\'m nice.',
        'A net on your jar catches them while you\'re busy, even while you\'re asleep.' + (G.count('lamps') <= 3 ? ' Most people around here are asleep anyway.' : ''),
      ]);
    },
    poor: () => 'You can\'t afford it. I could afford it. I have ' + G.fmt(IDA_COUNT) + ' fireflies somewhere.',
    thanks: () => G.pick(['Don\'t tangle it.', 'Lean it on the jar. No, not like that, like that. Fine, either way works.', 'You\'ll never catch as many as me, though.']),
    bye: 'Ida goes back to watching the sky with her net raised.',
    items: [
      { id: 'net', price: 25, once: true, line: 'That\'s my second-best net. Lean it on your jar and it\'ll catch one a second, all by itself. Don\'t thank me. Actually, do.' },
      { id: 'bignet', price: 250, once: true, if: () => bought('ida', 'net'), line: () => 'It used to be my bedsheet. Don\'t tell my mum. ' + G.rateText(3) + ' more a second, on top of the little one.' },
      { id: 'goldnet', price: 7000, once: true, if: () => bought('ida', 'bignet') && G.flag('gulpDead'),
        line: () => 'The golden one. I\'m not telling you what it\'s made of. ' + G.rateText(10) + ' more a second, on top of the others. You\'re welcome.' },
      // the black net (51-bosses-economy.md section 5): fireflies and the Rook's feathers
      { id: 'rooknet', cost: { fireflies: 45000, items: { rookfeather: 3 } }, once: true, if: () => bought('ida', 'goldnet') && (G.flag('rookDead') || G.has('rookfeather')),
        line: () => 'The Rook\'s feathers. Nothing gets through them, which is exactly what you want in a net. ' + G.rateText(25) + ' more a second. I\'m keeping one feather for my hat.' },
    ],
  });

  // --- Brannoch ---
  const canForge = () => G.has('ironsword') && G.qty('sunshard') >= 1 && shards() >= 4;
  function smithSays() {   // the next thing he has to say about the story, or null
    if (dawn()) return G.sky.sunUp() ? '...The sun\'s back.\n\n(He nods at it, and smiles.)' : '...The sun\'s back. It\'s only gone round the other side.\n\n(He nods at where it went down, and smiles.)';
    if (canForge() && !G.has('sunblade')) return 'You\'ve got a shard, and the sword.\n\n(He holds out a hand the size of a shovel.)\n\nI can put one in the other.';
    if (G.has('ironsword') && G.qty('sunshard') >= 1 && shards() < 4) return 'That\'s a bit of the sun. Hm. Wen wants three of those for her telescope.\n\nIf you find a fourth, a spare, bring it to me with the sword. (' + shards() + ' found so far.)';
    if (!bought('brannoch', 'poker')) return '...\n\nFists won\'t do, not down there.\n\n(He points at a fire poker on the wall.)';
    // the material rule (50-pilot-redesign.md "Cross-zone contracts"): said plainly, never where
    if (!bought('brannoch', 'hatchet')) return G.has('well_iron')
      ? 'That bar is good iron. ...That\'ll make a hatchet.\n\nIt\'s five hundred, and the iron.'
      : 'A hatchet\'s next, but I can\'t make the head out of scrap.\n\nBring me a bar of good iron. Then it\'s five hundred, and it\'s yours.';
    if (G.flag('gulpDead') && !bought('brannoch', 'ironsword')) return G.has('heartwood')
      ? 'I heard about the toad. Good.\n\nThat wood is hard. It won\'t slip.\n\n(He puts a sword on the counter.)'
      : 'I heard about the toad. Good.\n\nThe sword\'s done, but the grip isn\'t. It needs hard wood that won\'t slip in a wet hand: living wood, hard as stone. Bring me a block of it.';
    if (G.count('lamps') >= 5 && !bought('brannoch', 'pickaxe')) return 'I made a pickaxe. It\'s for the rocks in the hills, down the south road, where the old mine is. ...Be careful.';
    return null;
  }
  G.registerShop({
    id: 'brannoch', who: 'Brannoch the smith',
    greet: () => {
      const news = (((G.gossip || {}).brannoch || []).find(([f]) => f()) || [])[1], work = smithSays();   // news: from other content (works-shore.js). It never hides what he has to say about the sword
      return dawn() ? news || work : [work, news].filter(Boolean).join('\n\n') || G.pick(['...', 'Hm.', 'This is good iron.', '...Sharp.', '(He hammers for a while. You wait.)']);
    },
    poor: () => '...No.\n\n(He looks at your jar, then at the price, then at your jar.)',
    thanks: () => G.pick(['Good.', 'Good.', '...good.', '(He nods. It means "good".)']),
    bye: 'The hammering starts again before you\'ve turned around.',
    items: [
      { id: 'poker', price: 80, once: true, onBuy: () => wearIfBetter('poker') },
      { id: 'apron', price: 300, once: true, onBuy: () => wearIfBetter('apron'), line: 'It\'s a thick apron. It keeps the sparks off, and teeth.' },
      // the hatchet needs a bar of well_iron (from the well), taken when you buy it
      { id: 'hatchet', price: 500, once: true, if: () => bought('brannoch', 'poker') && G.has('well_iron'),
        onBuy: () => { G.take('well_iron'); console.log('[village] hatchet made from well_iron'); wearIfBetter('hatchet'); }, line: 'Don\'t name the hatchet. ...I named it.' },
      { id: 'pickaxe', price: 1500, once: true, if: () => G.count('lamps') >= 5, line: 'It\'s for the boulder in the hills. You\'ll know it when you see it.' },
      // the iron sword needs a block of heartwood (from the Hollow Tree) for its grip
      { id: 'ironsword', price: 2500, once: true, if: () => bought('brannoch', 'hatchet') && G.flag('gulpDead') && G.has('heartwood'),
        onBuy: () => { G.take('heartwood'); console.log('[village] ironsword gripped with heartwood'); wearIfBetter('ironsword'); }, line: 'That\'s the best sword I\'ve made. ...So far.' },
      { id: 'mail', price: 4000, once: true, if: () => bought('brannoch', 'apron') && G.flag('gulpDead'), onBuy: () => wearIfBetter('mail'), line: 'That took a long time. It\'s a lot of rings. ...Wear it.' },
      { id: 'mothcloak', price: 12000, once: true, if: () => shards() >= 2 || G.flag('summitOpen'), onBuy: () => wearIfBetter('mothcloak'),
        line: 'The moth left this here for alterations. She said it\'s for you. She said the price, too. ...Twice.' },
      // the scale coat (51-bosses-economy.md section 5): fireflies, the Pike's scales and ironstone rivets
      { id: 'scalecoat', cost: { fireflies: 9000, items: { pikescale: 10, ironstone: 4 } }, once: true, if: () => G.flag('pikeDead') || G.has('pikescale'),
        onBuy: () => wearIfBetter('scalecoat'), line: 'Scales. ...I can rivet those. It\'s heavier than it looks. Wear it.' },
      // items v2 (docs/wiki/33-items-v2.md section 3): ironstone pieces once you have held ironstone, and a lid ground from crystals
      { id: 'hobnails', cost: { fireflies: 1500, items: { ironstone: 3 } }, once: true, if: () => G.flag('seenIronstone'),
        line: '(He nails a row of ironstone studs into the soles of a pair of boots, one at a time, and hands them over.)\n\n...They\'ll grip.' },
      { id: 'buckler', cost: { fireflies: 3000, items: { ironstone: 2 } }, once: true, if: () => G.flag('seenIronstone'), onBuy: () => wearIfBetter('buckler'),
        line: 'Hold it out. ...Not like that. Let it take the blow, and the blow goes round it.' },
      { id: 'burnlid', cost: { fireflies: 6000, items: { crystal: 2 } }, once: true, if: () => G.flag('mineOpen') || G.has('crystal'), onBuy: () => keepInSatchel('burnlid'),
        line: '(He grinds the two crystals into one round glass, and sets it in a lid that fits your jar.)\n\nDon\'t look through it at the forge.' },
      // (tempering, two services, is inserted here by js/content/economy.js, which loads after this file)
      { id: 'sunblade', price: 5000, once: true, if: canForge, line: 'The forge goes white. He works for a long time without a word.\n\nWhen he hands it to you, the sword is warm and lit from inside.\n\n"...Good."',
        onBuy: () => { G.take('ironsword'); G.take('sunshard'); G.econ.carryTemper('ironsword', 'sunblade'); G.equip('sunblade'); console.log('[village] sunblade forged'); } },
    ],
  });

  // --- Mags (unlocks the cauldron, see 31-cauldron.md) ---
  G.registerShop({
    id: 'mags', who: 'Mags the apothecary',
    greet: () => {
      if (dawn()) return G.sky.sunUp() ? 'Daylight! Terrible for the potions. Wonderful for the complexion. I\'m conflicted, dear.' : 'Night again, and it will be morning again after. I\'d forgotten how restful that is, dear.';
      return G.pick([
        'Glowcaps for glow, river weed for nearly everything, frog legs for hop. Mix them, heat them, stir them, and hope.',
        'The cauldron likes things in the right order, at the right heat, with the right stirring. Like me before breakfast.',
        'If it comes out as sludge, keep it. Somebody always wants sludge.',
        'The pages are from my old recipe book. I had an accident with the book.',
        ...(G.flag('magsRingBack') ? [] : ['Still no sign of my ninth ring. Brannoch swears he never had it. I swear he dropped it somewhere in that smithy.']),
        ...(G.flag('summitOpen') ? ['Your grandfather took a bottle of my smelling salts up that mountain. He said it was for the cold.'] : []),
        ...(G.has('toadstone') && !bought('mags', 'toadring') ? ['Is that a toadstone? From the old toad himself? I\'ve got nine rings, dear, and I\'ve always wanted a tenth.'] : []),
      ]);
    },
    poor: () => 'Not enough, dear. I take fireflies, not promises. I\'ve got a drawer full of promises and none of them glow.',
    thanks: () => G.pick(['Lovely.', 'Don\'t drink it raw.', 'Don\'t drink anything you haven\'t brewed. Don\'t drink most things you have.']),
    bye: 'Mags waves her pipe at you.',
    items: [
      { id: 'glowcap', price: 15 },
      { id: 'riverweed', price: 15 },
      { id: 'frogleg', price: 12 },
      // her stock grows as the wilds open (51-bosses-economy.md section 4): brewing becomes a firefly sink
      { id: 'owlfeather', price: 40, if: () => G.flag('stagDead') },
      { id: 'glowfish', price: 60, if: () => G.flag('pikeDead') },
      { id: 'crystal', price: 50, if: () => G.flag('mineOpen') },
      // items v2 (docs/wiki/33-items-v2.md section 3): a funnel for the jar, and gloves stuffed with comfrey
      { id: 'funnel', price: 1200, once: true, if: () => G.flag('gulpDead'), onBuy: () => keepInSatchel('funnel'), line: 'For pouring. You\'ll be pouring light, I suppose.' },
      { id: 'herbgloves', cost: { fireflies: 1500, items: { owlfeather: 2 } }, once: true, if: () => G.flag('gulpDead'),
        line: 'I stuff them with comfrey, and the owl feathers keep the comfrey in. Don\'t eat it.' },
      // her tenth ring, set with Old Gulp's toadstone
      { id: 'toadring', cost: { fireflies: 600, items: { toadstone: 1 } }, once: true, if: () => G.flag('gulpDead'),
        line: 'Ten! I\'ve got ten rings now. ...Oh, it\'s yours, isn\'t it. Well, it suits you better. Wear it and anything that grabs you only gets half a grip.' },
      { id: 'page1', price: 50, once: true },
      { id: 'page2', price: 150, once: true, if: () => bought('mags', 'page1') },
      { id: 'page3', price: 400, once: true, if: () => bought('mags', 'page2') },
      { id: 'page4', price: 1000, once: true, if: () => bought('mags', 'page3') },
    ],
  });
  function magsTalk() {
    G.meet('mags'); G.discover('n_mags');
    if (!G.flag('magsCauldron')) {
      G.setFlag('magsCauldron');
      G.ui.unlockTab('cauldron');
      console.log('[village] Mags lent the cauldron (cauldron tab unlocked)');
      return G.ui.dialog([
        { who: 'Mags the apothecary', text: 'Oh, it\'s you. The one with the jar. Everyone\'s been talking about you' + (dawn() ? '.' : ', in their sleep.') },
        { who: 'Mags the apothecary', text: 'Here, I\'ve got a spare cauldron, a big black thing, and I\'ll lend it to you. You\'ll find it with your things.\n\nTwo glowcaps to a bit of river weed, bring it up to warm, then stir it for a few seconds: that\'s a healing potion. Anything else, you figure out.' },
        ...(G.has('mags_ring') ? [] : [{ who: 'Mags the apothecary', text: 'And if you\'re ever in the smithy, keep an eye out for my ninth ring. Brannoch had it to fix the clasp, and now he says he never saw it. I think he\'s dropped it in the forge.' }]),
      ], null, () => (G.has('mags_ring') ? ringBack() : G.openShop('mags')));
    }
    if (G.has('mags_ring')) return ringBack();
    G.openShop('mags');
  }

  // --- Tobble ---
  G.registerShop({
    id: 'tobble', who: 'Tobble the fisher',
    greet: () => {
      if (dawn()) return G.sky.sunUp() ? 'The fish are confused. They keep coming up to look at the sun. Easiest fishing of my life. I hate it.' : 'The fish come up at night now to look for the sun. Easiest fishing of my life. I hate it.';
      if (bought('tobble', 'rod')) return G.pick([
        'Going fishing? The lake\'s west, down the road. Find a dock, cast, and wait for the bobber to say "!". Then you yank, and not before.',
        'I caught a man once, by the left boot. He was so pleased to be out of the water that he let me keep the boot.',
        'The lake gives you all sorts: fish, weed, boots, even music. I\'m not kidding. Little scraps of sheet music, inside fish.',
        'I sell tackle as well, but only for fish. Fireflies get in the tackle box.',
        ...(G.flag('pondTin') ? [] : ['I keep my savings on the island in the pond. Nobody can get out there, not even me, which is the trouble with it.']),
      ]);
      return G.pick([
        'I caught a fish so big once, it caught me back. We came to an arrangement.',
        'I fished the moon out of the lake once. I put it back, because keeping it felt rude.',
        'The rod\'s for sale. It\'s my spare, mended in eleven places, and every mend\'s a story. Want to hear them? No? Your loss.',
      ]);
    },
    poor: () => 'That\'s not enough. That reminds me of the time I didn\'t have enough. It\'s a long story, and it ends with a goose.',
    thanks: () => (G.flag('pikeDead') ? 'The lake\'s west. Mind the dark water.' : 'The lake\'s west. Mind the dark water, and mind the pike. There\'s always a pike.'),
    bye: 'Tobble goes back to untangling a line that isn\'t tangled.',
    items: [
      { id: 'rod', price: 300, once: true, line: 'There you go. The lake\'s down the west road. Wait for the "!" and then pull. Not before. Everybody pulls before.' },
      // (his tackle, paid in fish only, is appended by js/content/economy.js, which loads after this file)
    ],
  });

  // ======================================================================
  // the twins: hints (first unsolved one, rotating)
  // ======================================================================
  const sf = (id) => !!(G.state.flags.secrets && G.state.flags.secrets[id]);
  const HINTS = [
    { done: () => sf('house_trapdoor'), a: 'Your grandma\'s rug...', b: '...goes "bonk".', both: 'Rugs aren\'t supposed to go bonk.' },
    { done: () => G.has('note_re') || G.flag('gotNoteRe'), a: 'Down the well there\'s a wall...', b: '...that wiggles.', both: 'Walls shouldn\'t wiggle. Push it.' },
    { done: () => sf('attic_board'), a: 'Your attic floor has a board...', b: '...that\'s loose. You need more light to see it.', both: 'Let some fireflies go up there.' },
    { done: () => sf('house_sleeptalk'), a: 'Your grandma talks in her sleep...', b: '...if you keep her company long enough.', both: 'Like, ten whole times.' },
    { done: () => sf('village_gnome'), a: 'There\'s a garden nobody remembers...', b: '...behind the hedge, up in the corner. The north-east one.', both: 'It has a lamp. Nobody asked for that lamp.' },
    { done: () => sf('attic_clock'), a: 'Clocks don\'t like being poked.', b: 'Poke it anyway. Twelve times.', both: 'It\'s twelve. It\'s always twelve.' },
    { done: () => G.has('note_mi'), a: 'The scarecrow in the field...', b: '...wants company. Six glowcaps\' worth.', both: 'It sings when it\'s happy. Badly.' },
    { done: () => sf('village_wish'), a: 'The well grants wishes...', b: '...if you\'re VERY generous.', both: 'A thousand fireflies generous.' },
    { done: () => sf('obs_wink'), a: 'Wen\'s telescope...', b: '...look through it. And again. And again.', both: 'The seventh time, a star looks back.' },
    { done: () => G.has('note_fa'), a: 'The hermit in the woods asks a riddle.', b: 'The answer follows you around...', both: '...but only when there\'s light.' },
    { done: () => G.has('note_sol'), a: 'Fish swallow all sorts.', b: 'They swallow boots, weed, even songs.', both: 'Keep fishing.' },
    { done: () => sf('village_statue'), a: 'When every lamp is lit...', b: '...say hello to the founder.', both: 'She\'s been holding that lantern a long time. It\'s empty.' },
    { done: () => G.has('note_la'), a: 'Deep in the old mine the crystals sing...', b: '...in the right order.', both: 'The wall knows the order.' },
    { done: () => sf('attic_mirror'), a: 'Mirrors show more in a bright room.', b: 'Make the attic very, very bright.', both: 'Then look. Don\'t scream.' },
    { done: () => G.has('note_ti'), a: 'The moth sells everything...', b: '...eventually.', both: 'When you have three pieces of the sun, ask her.' },
    { done: () => sf('village_bell'), a: 'The bell in the old tower...', b: '...has lost its tongue.', get both() { return G.has('clapper') ? 'And you\'ve got it. Put it back and ring it.' : 'The lake took it, and now a fish has it, a big one.'; } },
    { done: () => sf('obs_letters'), a: 'Old Wen keeps letters in her desk.', b: 'They\'re from your grandpa.', both: 'She won\'t mind. She will a bit.' },
    { done: () => sf('village_idajar'), a: 'Ida says she\'s caught four thousand fireflies.', b: 'Have you seen her jar?', both: 'It\'s in her room. She won\'t like it.' },
    { done: () => sf('village_ring'), a: 'Mags lost a ring.', b: 'Brannoch\'s forge eats small things.', both: 'Give the fire some air and look in the back.' },
  ];
  // the hints you've been told and haven't used yet, for their field note
  function heardHints() { const k = G.flag('twinsHeard') || {}; return HINTS.filter((h, i) => k[i] && !h.done()).map((h) => h.a + ' ' + h.b.replace(/^\.\.\./, '') + ' ' + h.both.replace(/^\.\.\./, '')); }
  const NOTE_IDS = ['note_do', 'note_re', 'note_mi', 'note_fa', 'note_sol', 'note_la', 'note_ti'];
  function twinsTalk(e) {
    G.meet('twins'); G.discover('n_twins');
    const h = hideState();
    if (h) return twinsMidGame(h);
    const play = { label: 'play hide and seek', fn: () => startHide(W.zone) };
    if (G.quiet && G.quiet.on()) return G.ui.dialog([{ who: 'Nim', text: 'It\'s DARK again.' }, { who: 'Pim', text: 'Properly dark. I can\'t even see Nim.' }, { who: 'Nim', text: 'I\'m Pim.' }], [play, { label: 'bye', fn: () => {} }]);
    // One hint at a time, with "another one" in the same conversation, so nobody has to walk away and
    // talk again to hear more (a playtester found counter-rotated hints awkward). Not a menu of every
    // unsolved hint: their titles alone give the secrets away. Hints come in order, cycling.
    let cursor = G.count('twinsHint');
    const hintMenu = () => {
      const open = HINTS.filter((h) => !h.done());
      if (!open.length) return G.ui.dialog([{ who: 'Nim', text: 'You found...' }, { who: 'Pim', text: '...everything we know about.' }, { who: 'Nim and Pim', text: 'We\'re impressed, and a bit annoyed.' }]);
      const h = open[cursor % open.length];
      cursor++; G.state.counters.twinsHint = cursor;
      G.setFlag('twinsHeard', Object.assign({}, G.flag('twinsHeard') || {}, { [HINTS.indexOf(h)]: 1 }));
      console.log('[village] twins hint', HINTS.indexOf(h));
      G.ui.dialog([{ who: 'Nim', text: h.a }, { who: 'Pim', text: h.b }, { who: 'Nim and Pim', text: h.both }],
        open.length > 1 ? [{ label: 'another one', fn: hintMenu }, { label: 'bye', fn: () => {} }] : null);
    };
    if (dawn()) return G.ui.dialog([{ who: 'Nim', text: 'It\'s light...' }, { who: 'Pim', text: '...and everything we hid...' }, { who: 'Nim and Pim', text: '...is SO easy to find now. It\'s boring. We can still hide, though.' }],
      (HINTS.some((h) => !h.done()) ? [{ label: 'ask for a hint', fn: hintMenu }] : []).concat([play, { label: 'bye', fn: () => {} }]));
    const notes = NOTE_IDS.filter((n) => G.has(n)).length;
    const choices = [
      { label: 'ask for a hint', fn: hintMenu },
      { label: 'ask about the music', fn: () => G.ui.dialog([
        { who: 'Nim', text: 'Grandpa hid seven notes.' }, { who: 'Pim', text: 'Do, re, mi, fa, sol, la, ti.' },
        { who: 'Nim and Pim', text: notes ? 'You have ' + notes + ' of the seven. ' + (notes >= 7 ? 'That\'s all of them! Sing them to something big.' : 'Keep looking. There\'s one in every place, more or less.') : 'You don\'t have any, not even do. Check the attic floor.' },
      ]) },
      play,
      { label: 'bye', fn: () => {} },
    ];
    // until they've been found, they ask you to play (the way into the game, 50-pilot-redesign.md)
    const greet = !G.flag('twinsGlass') ? 'Hello. Hello. Play hide and seek with us? Nobody has ever found us both.'
      : G.pick(['We know where things are.', 'Hello. Hello.', 'We hid most of it. Some of it hid itself.', 'Ask us anything. Go on, ask us.']);
    G.ui.dialog([{ who: 'Nim and Pim', text: greet }], choices);
  }

  // ======================================================================
  // the mayor: speech + village_key at 8 lamps
  // ======================================================================
  function mayorTalk() {
    G.meet('mayor'); G.discover('n_mayor');
    if (dawn() && !G.has('village_key') && !G.flag('mayorSpeech')) {
      // the key must still be reachable after dawn (the bell tower is post-game content too)
      G.setFlag('mayorSpeech'); G.give('village_key');
      console.log('[village] mayor speech after dawn, village_key given');
      return G.ui.dialog([
        { who: 'Mayor Ambrose Toll', text: 'Citizens! The sun has returned, as I always said it would. And it was you, young citizen. Pell told me everything.' },
        { who: 'Mayor Ambrose Toll', text: 'I hereby present you with the key to Hollowmere!\n\n(It\'s a real key, and it opens the old bell tower behind his hall.)' },
      ]);
    }
    // the Hollowmere Improvement Fund (shop 'fund', js/content/economy.js): open once his speech is made
    const fundChoices = [{ label: 'the improvement fund', fn: () => G.openShop('fund') }, { label: 'bye', fn: () => {} }];
    if (G.quiet && G.quiet.on()) return say('Mayor Ambrose Toll', '(He\'s standing with his hands behind his back, looking up.)\n\nI wrote a speech for this, young citizen. It\'s eleven pages long. I find I don\'t want to give it.', fundChoices);
    if (dawn()) return say('Mayor Ambrose Toll', 'Citizens! The sun has returned, as I always said it would, in my speech, which I am now going to give again from the beginning.\n\n(He does. It takes a while.)', fundChoices);
    const n = G.count('lamps');
    if (n < 8) {
      // name roughly where the dark houses are, so the last lamps are findable
      const dark = RES.filter((r) => r.id !== 'mayor' && !awake(r.id)).map((r) => (r.lx < 60 ? 'west' : r.lx > 115 ? 'east' : 'middle') + ' (' + r.where.split('.')[0] + ')');
      const tip = dark.length ? '\n\n(He squints out the window.) "Still dark: ' + dark.join('; ') + '."' : '';
      return say('Mayor Ambrose Toll', G.pick([
      'I shall make a speech when the village is properly lit. I have standards. ' + n + ' of 8 will not do.',
      'A mayor needs an audience. An audience needs to be awake. ' + (8 - n) + ' more lamps, young citizen, and then: oratory.',
      'Ahem. No, not yet. I am saving my voice for when every lamp is lit. ' + n + ' of 8.',
    ]) + tip);
    }
    if (!G.has('village_key') && !G.flag('mayorSpeech')) {
      G.setFlag('mayorSpeech');
      console.log('[village] mayor speech, village_key given');
      G.give('village_key'); // before the speech: a reload mid-speech must not lose it
      return G.ui.dialog([
        { who: 'Mayor Ambrose Toll', text: 'Citizens of Hollowmere! (He looks around. There are eight of them, plus you, plus a cat.)' },
        { who: 'Mayor Ambrose Toll', text: 'For too long we have slept! For too long the clock has said eleven fifty-nine! For too long, frankly, I have been in my pyjamas!' },
        { who: 'Mayor Ambrose Toll', text: 'But one of us did not sleep. One of us took a jar into the dark. And look! Light! Lamps! Pell is baking! Brannoch is hammering! Ida is shouting!' },
        { who: 'Mayor Ambrose Toll', text: 'I hereby present this young citizen with the key to Hollowmere!\n\n(It\'s a real key, and it opens the old bell tower. "And other doors," he adds, "metaphorically.")' },
        { who: 'Mayor Ambrose Toll', text: 'The bell has been silent for a hundred years. Its clapper fell in the lake, in my great-grandfather\'s time. A fish ate it, they say. A very big fish.\n\nAnyway! Applause!\n\n(Pell claps. Nobody else does.)' },
      ]);
    }
    say('Mayor Ambrose Toll', G.pick([
      'Use that key well. Or at all.',
      'I am drafting my next speech. It is about you, and also about me.',
      G.flag('bellRung') ? 'I heard the bell. Everybody heard the bell. Splendid.'
        : G.has('clapper') ? 'Is that the clapper? Then ring the bell! The tower is behind my hall.'
        : 'The bell tower is behind my hall. Do not ring the bell. There is no clapper. If you find the clapper, ring the bell.',
      'The village needs improving, and improvements need fireflies. I have put a donation box in the hall. It is the box marked DONATIONS.',
      // the mayor's signet ring is in the Rook's nest (js/content/meadow.js); one rotating line, never a quest
      G.has('signet') ? 'Is that my signet ring? Keep it, young citizen. It has been inside a crow\'s nest, and a mayor has his dignity.'
        : 'I have lost my signet ring. A crow had it off my windowsill while I was rehearsing, and I have written a speech about it.',
    ]), fundChoices);
  }

  // ======================================================================
  // the well
  // ======================================================================
  function wellCount() { return G.count('wellThrown'); }
  function throwIn(n, z) {
    if (!(n > 0) || !G.spend(n)) { W.log('You don\'t have enough fireflies for that.', 'c-bad'); return; }
    const before = wellCount();
    const now = G.addCount('wellThrown', n);
    G.ui.updateCounter();
    G.discover('n_well');
    console.log('[village] threw', n, 'into the well; total', now);
    let line;
    if (!G.flag('wellOpen') && now >= 100) {
      G.setFlag('wellOpen');
      console.log('[village] wellOpen');
      return G.ui.dialog([
        { who: '', text: 'The fireflies fall and light up the wet stones all the way down. Then, from far below, comes a huge, wet voice.' },
        { who: 'a voice in the well', text: 'STOP. THAT.' },
        { who: '', text: 'Then a drip, and some grumbling that fades away.\n\nThere\'s an old rope coiled on the rim, long enough to reach the bottom. Something down there has been eating your fireflies.' },
      ], [{ label: 'climb down', fn: () => goDown() }, { label: 'not yet', fn: () => W.log('A rope hangs into the well now. Bump the well to climb down.', 'muted') }]);
    }
    if (before < 1000 && now >= 1000 && !G.flag('wellWish')) return wellWish();
    if (G.flag('gulpDead')) line = G.pick(['They drift down slowly and light up the shaft.', 'Plip. Plip. Plip. The well is quiet now.']);
    else if (G.flag('wellOpen')) line = G.pick(['Far below, something mutters "...again?"', 'A distant, wet sigh comes up the shaft.', 'You hear a gulp, a big one.']);
    else if (now >= 60) line = 'A long fall, and then something down there grumbles.';
    else if (now >= 20) line = 'They fall, lighting the stones, and go out somewhere far down. You think you hear a burp.';
    else line = 'Plip. The light falls for a long time, because the well is deeper than it looks.';
    G.ui.say('the well', line + '\n\n(' + G.fmt(now) + ' thrown in so far.)', wellChoices(z));
  }
  function wellWish() {
    G.setFlag('wellWish');
    G.findSecret('village_wish');
    console.log('[village] well wish (1000 thrown)');
    G.ui.dialog([
      { who: '', text: 'The thousandth firefly falls. The well is quiet for a moment. Then a new voice comes up from much further down, old, stony and polite.' },
      { who: 'the well itself', text: 'That is a thousand. Nobody has ever thrown in a thousand. People throw in one, and wish for a pony.\n\nWhat would you like?' },
    ], [
      { label: 'more fireflies', fn: () => { G.setFlag('wellGift', 'ff'); say('the well itself', 'That\'s sensible. A trickle, then, forever. (+' + G.rateText(2, 'flat') + ' fireflies a second.)'); } },
      { label: 'the sun back', fn: () => { G.setFlag('wellGift', 'sun'); say('the well itself', 'Ah. I am a well. That is more of a you job.\n\nBut I will keep the water warm for when it comes back. And I will tell everyone it was my idea. (+' + G.rateText(2, 'flat') + ' fireflies a second, out of guilt.)'); } },
      { label: 'nothing. just saying hello', fn: () => { G.setFlag('wellGift', 'hello'); say('the well itself', '...Hello.\n\n(A warm breeze comes up the shaft. +' + G.rateText(2, 'flat') + ' fireflies a second, out of friendship.)'); } },
    ]);
  }
  G.addRateSource('wellwish', () => (G.flag('wellGift') ? 2 : 0), 'flat');
  function wellChoices(z) {
    const n = G.ff(), c = [];
    for (const k of [1, 10, 100]) if (n >= k) c.push({ label: 'throw in ' + k, cls: 'ffbtn', fn: () => throwIn(k, z) });
    if (n >= 2 && n !== 10 && n !== 100) c.push({ label: 'throw in all ' + G.fmt(n), cls: 'ffbtn', fn: () => throwIn(G.ff(), z) });
    if (G.flag('wellOpen')) c.push({ label: 'climb down the rope', fn: () => goDown() });
    c.push({ label: 'step back', fn: () => {} });
    return c;
  }
  function wellBump(z) {
    G.discover('n_well');
    G.econ.findPenny('village_well', 'A green penny is stuck in the moss on the well\'s rim.');
    const t = wellCount();
    const text = G.flag('gulpDead') ? 'The rope hangs down the well to where Old Gulp lives, and he\'s much smaller now.'
      : G.flag('wellOpen') ? 'The well, with the rope hanging down into the dark. Something down there is breathing.'
      : t ? 'The well is deep and dark, and it seems to be hungry.'
        : 'A stone well in the middle of the square. You lean over, and it\'s dark all the way down and smells of moss.\n\nPeople used to throw coins in. You have fireflies.';
    G.ui.say('the well', text, wellChoices(z));
  }
  function goDown() {
    const d = G.data.zones.well1;
    if (!d) throw new Error('[village] zone well1 is not registered (js/content/well.js)');
    console.log('[village] climbing down the well');
    G.enterZone('well1', d.entries.top.x, d.entries.top.y);
  }
  G.registerEntityKind('well', {
    layer: 2, remember: true,
    defaults: { glyph: '◎', color: '#5a7a9a', solid: true, name: 'the well' },
    verb: () => (G.flag('wellOpen') ? 'throw in / climb down' : 'throw fireflies in'),
    init(e) { e.desc = () => (G.flag('wellOpen') ? 'The well, with a rope hanging down into it.' : 'The well is deep and dark, and smells of moss.'); },
    onBump(e, z) { wellBump(z); },
  });

  // ======================================================================
  // NPCs (spawned when their resident is awake). `res` = the resident whose lamp wakes them.
  // ======================================================================
  // People are small sprites on this scale-2 map (50-pilot-redesign.md "People"): a ☻ head in the
  // person's own colour over a body that shows what they carry (Ida's net, Tobble's rod, Mags' pipe,
  // the mayor's nightcap). `footprint: true` so bumping any cell talks. Each stands on open street with
  // at least 2 free cells around them. The detailed face is the dialog portrait.
  // person(colors): spriteColor from a {char: colour} table, defaulting to the head colour.
  const dye = (colors, head) => (ch) => colors[ch] || head;
  const PERSON = (spec, sprite, colors, anchor) => Object.assign(spec, { glyph: '☻', sprite, spriteAnchor: anchor || { x: 0, y: 0 }, footprint: true, spriteColor: dye(colors, spec.color) });
  // Where each person stands, from their house (BLD): beside the doorstep, away from the lamp.
  const NPCS = [
    PERSON({ res: 'pell', kind: 'npc', id: 'pell', x: 49, y: 45, color: '#f0d8a8', name: 'Pell the baker', desc: 'Pell, cheerfully awake and covered in flour that smells of cinnamon.',
      talk: () => { G.meet('pell'); G.discover('n_pell'); G.openShop('pell'); } },
    ['☻', '▽'], { '▽': '#f4efe4' }), // body glyphs never '█': next to a lamp it read as a wall (playtest pV)
    PERSON({ res: 'ida', kind: 'npc', id: 'ida', x: 144, y: 25, color: '#f4a261', name: 'Ida', desc: 'Ida, holding her net like a spear and watching the sky.', talk: () => idaTalk() },
      ['☻Ψ', '▲│'], { 'Ψ': '#e8e0c0', '▲': '#c8503a', '│': '#a08060' }),
    PERSON({ res: 'brannoch', kind: 'npc', id: 'brannoch', x: 136, y: 41, color: '#d0a080', name: 'Brannoch the smith', desc: 'Brannoch, huge and sooty, with a hammer over his shoulder. He doesn\'t say much.',
      talk: () => { G.meet('brannoch'); G.discover('n_brannoch'); G.openShop('brannoch'); } },
    [' ☻╕', '▐▒▌'], { '╕': '#9aa0a8', '▐': '#6a4a38', '▒': '#6a5040', '▌': '#6a4a38' }, { x: 1, y: 0 }),
    PERSON({ res: 'mags', kind: 'npc', id: 'mags', x: 136, y: 45, color: '#b48ad8', name: 'Mags the apothecary', desc: 'Mags, wrapped in shawls, with a ring on every finger and a pipe she never lights. She smells of mint.', talk: () => magsTalk() },
      ['☻¬', '▓ '], { '¬': '#c0a080', '▓': '#6a4a8a' }),
    PERSON({ res: 'tobble', kind: 'npc', id: 'tobble', x: 19, y: 45, color: '#8ab0c0', name: 'Tobble the fisher', desc: 'Tobble. His hat is covered in fishing flies, and he never puts his rod down.',
      talk: () => { G.meet('tobble'); G.discover('n_tobble'); G.openShop('tobble'); } },
    ['▄ ', '☻╱', '▒ '], { '▄': '#7a8a5a', '╱': '#a08050', '▒': '#4a6a7a' }, { x: 0, y: 1 }),
    PERSON({ res: 'twins', kind: 'npc', id: 'nim', x: 34, y: 25, color: '#9ad1c0', name: 'Nim', desc: 'Nim. Or Pim. No, Nim.', talk: (e) => twinsTalk(e),
      when: () => awake('twins') && !hiding('nim') }, ['☻', '▲'], { '▲': '#5a9a88' }),
    PERSON({ res: 'twins', kind: 'npc', id: 'pim', x: 37, y: 25, color: '#c0d19a', name: 'Pim', desc: 'Pim. Or Nim. No, Pim.', talk: (e) => twinsTalk(e),
      when: () => awake('twins') && !hiding('pim') }, ['☻', '▲'], { '▲': '#8a9a58' }),
    PERSON({ res: 'mayor', kind: 'npc', id: 'mayor', x: 105, y: 25, color: '#e9c46a', name: 'Mayor Ambrose Toll', desc: 'The mayor, in a sash and a nightcap.', talk: () => mayorTalk() },
      ['▲', '☻', '▓'], { '▲': '#e0e0f0', '▓': '#b03a3a' }, { x: 0, y: 1 }),
  ].map((s) => Object.assign({ when: () => awake(s.res) }, s));

  // ======================================================================
  // Ida's jar (her room, home_ida): she lets her catch go every night. Seeing it, then talking to
  // her, gives secret village_idajar and +1 firefly/s (rate source idajar, flag idaJarTold).
  // ======================================================================
  function idaTalk() {
    G.meet('ida'); G.discover('n_ida');
    if (G.flag('idaJarSeen') && !G.flag('idaJarTold')) {
      G.setFlag('idaJarTold'); G.findSecret('village_idajar'); // before the dialog (reload-safe)
      console.log('[village] Ida owns up about her jar; idajar rate +1/s');
      return G.ui.dialog([
        { who: 'Ida', text: 'You went in my ROOM? You looked in my JAR?' },
        { who: 'Ida', text: '...Fine. Yes, it\'s nearly empty. I let them go every night, all of them, and catch them again the next night. Catching is the fun bit.\n\nI still caught 4,212. I counted every one. Don\'t tell anyone.' },
        { who: 'Ida', text: 'Tell you what. From now on I\'ll let mine go next to your jar. They always go in yours anyway.\n\n(Ida\'s catch drifts into your jar now: +' + G.rateFF(1, false, 'flat') + ' a second.)' },
      ], [{ label: 'see her nets', fn: () => G.openShop('ida') }, { label: 'bye', fn: () => {} }]);
    }
    G.openShop('ida');
  }
  G.addRateSource('idajar', () => (G.flag('idaJarTold') ? 1 : 0), 'flat');
  function idaJarBump() {
    if (G.flag('idaJarTold')) return say("Ida's jar", 'Ida\'s jar, with the lid off. One firefly sits on the rim, not going anywhere.');
    if (!G.flag('idaJarSeen')) { G.setFlag('idaJarSeen'); console.log('[village] saw Ida\'s jar'); }
    say("Ida's jar", 'A big jar on the shelf, labelled in crayon: IDA\'S FIREFLIES. 4,212. DO NOT OPEN.\n\nThere\'s one firefly in it.\n\nOn the bottom, in smaller crayon: "Let them all go at bedtime. Catch them again tomorrow."');
  }

  // ======================================================================
  // Mags' ninth ring: Brannoch dropped it in his forge. Pump the bellows (home_smith) and the forge
  // flares and shows it in the ash; bring it to Mags for 2 healing potions and secret village_ring.
  // ======================================================================
  // found gear (docs/wiki/32-gear.md): Wen's goggles (when she fits the lens), Pell's oven mitts (with your
  // first honeycake), Brannoch's old gloves (the hook in the smithy, once you have bought two things), and
  // the live coal the mitts let you carry out of his forge (for the woodcutters' brazier in the forest)
  G.registerItem({ id: 'goggles', name: 'Wen\'s spare goggles', slot: 'head', ability: 'reveal', color: '#9ad8a8',
    does: 'hidden things stand out in your light',
    desc: 'Old Wen\'s spare goggles, with thick green lenses. She wore them for finding faint stars.' });
  // heatproof, broadened in items v2 (33-items-v2.md 3 "hands"): carry hot things, and burns (the mine's fire damp) hurt half
  G.registerItem({ id: 'mitts', name: 'a pair of oven mitts', slot: 'hands', ability: 'heatproof', color: '#e0a070',
    does: 'burns do half the harm, and you can carry hot things',
    desc: 'Pell\'s old oven mitts, thick and quilted and burnt brown at the fingers. In twenty years of ovens, she says, they never once let the heat through.' });
  G.registerItem({ id: 'smithgloves', name: 'Brannoch\'s old gloves', slot: 'hands', ability: 'quickhands', stats: { atk: 1 }, color: '#9a7a5a',
    does: 'you swing faster',
    desc: 'Big leather smith\'s gloves, worn soft. Your grip is so sure in them that you swing faster.' });
  // more to find (32-gear.md "Item rework"): an odd glove on the square's bench whose other half is in the town
  // hall's lost property box (together: a pair of knitted gloves); a wooden duck in the same box (a keepsake);
  // the bell-ringer's felt boots in the bell tower (an upgrade of the slippers: ability `quiet` and def)
  G.registerItem({ id: 'oddglove', name: 'a knitted glove', color: '#7fa0c8',
    desc: 'A blue knitted glove for a right hand, from the bench in the square. Somebody in Hollowmere is walking about with one cold hand.' });
  G.registerItem({ id: 'knitgloves', name: 'a pair of knitted gloves', slot: 'hands', stats: { hp: 15, regen: 1 }, color: '#8aa0c0',
    desc: 'Two knitted gloves that don\'t match: one blue from the bench in the square, one green from the lost property box. They\'re both very warm.' });
  G.registerItem({ id: 'woodenduck', name: 'a wooden duck', color: '#d8b060',
    desc: 'A wooden duck on wheels, from the lost property box, with a string to pull it along by. Underneath it says NIM, crossed out, and then PIM, crossed out, and then NIM again.' });
  G.registerItem({ id: 'feltboots', name: 'the bell-ringer\'s felt boots', slot: 'feet', ability: 'quiet', stats: { def: 1, hp: 15 }, color: '#a89880',
    does: 'things notice you later',
    desc: 'Thick grey felt boots that came up the bell tower every night for forty years without waking anybody. They\'re much tougher than slippers.' });
  G.registerItem({ id: 'livecoal', name: 'a live coal', hot: true, color: '#ff8a40',
    desc: 'A coal from Brannoch\'s forge, still glowing red. You can only hold it in something heatproof.' });
  G.registerItem({ id: 'mags_ring', name: 'a silver ring', color: '#c0d0c0',
    desc: 'A silver ring with a green stone, from the ash at the back of Brannoch\'s forge. It must be Mags\' ninth ring.' });
  // ---- items v2 (docs/wiki/33-items-v2.md sections 3-4): pieces sold or found in the village ----
  // Each description says what the thing is and does in general words, never which problem it answers
  // (33-items-v2.md section 5); the numbers are in `does` and the satchel's stat line.
  // Brannoch (B+F): the buckler and the hobnails once you have held ironstone, the burning-glass lid once the mine is open.
  G.registerItem({ id: 'buckler', name: 'Brannoch\'s buckler', slot: 'offhand', stats: { def: 2 }, ability: 'block', blockEvery: 2.5, color: '#9aa0a8',
    does: 'one blow every two and a half seconds does half',
    desc: 'A small round shield with a boss of dark ironstone in the middle. Brannoch tested it with his hammer, and the hammer came off worse.' });
  G.registerItem({ id: 'hobnails', name: 'a pair of hobnailed boots', slot: 'feet', stats: { def: 1 }, ability: 'sure', color: '#7a6a5a',
    does: 'loose or slippery ground and ditches don\'t slow you down',
    desc: 'Stout boots with ironstone nails hammered into the soles. They clatter on cobbles.' });
  G.registerItem({ id: 'burnlid', name: 'a lid with a burning glass', slot: 'jar', ability: 'burnflash', color: '#ffb060',
    does: 'your flash burns ordinary creatures instead of dazzling them, and takes longer to come back',
    desc: 'A jar lid with a thick round lens in it, which Brannoch ground out of two cave crystals.' });
  // Mags (after Old Gulp): the tin funnel, and the herb gloves (owl feathers)
  G.registerItem({ id: 'funnel', name: 'a tin funnel', slot: 'jar', ability: 'beam', color: '#b8bcc4',
    does: 'your flash goes out in a long beam the way you are facing, instead of all round you',
    desc: 'A tin funnel that fits in the neck of your jar. Mags says it\'s for pouring.' });
  G.registerItem({ id: 'herbgloves', name: 'Mags\' herb gloves', slot: 'hands', ability: 'poultice', color: '#7aa070',
    does: 'you heal a little every second while you are fighting',
    desc: 'Soft green gloves with comfrey stuffed into every finger. They make your hands smell like Mags\' shop.' });
  // Old Wen (shop 'wen', once the lens is fitted): two verb items (engine verbs `glint`, `slow`; 11-world-engine.md "Verbs").
  // The hourglass is sold empty; the lake's white sand bar fills it with the bucket (js/content/lake.js sets W.HOURGLASS_FLAG).
  G.registerItem({ id: 'mirror', name: 'Wen\'s hand mirror', carried: true, verb: 'glint', color: '#d8dce8',
    does: 'throw a spot of light a long way ahead for a moment',
    desc: 'A round hand mirror in a brass frame. Wen used it to bounce starlight into the eyepiece of her telescope, and she says to mind you don\'t blind anyone.' });
  G.registerItem({ id: 'hourglass', name: 'a cracked hourglass', carried: true, verb: 'slow', color: '#d8c890',
    does: () => (G.flag(W.HOURGLASS_FLAG) ? 'slow everything but you to half speed for a few seconds' : 'turn it over, though with no sand in it nothing happens'),
    get desc() {
      return G.flag(W.HOURGLASS_FLAG)
        ? 'Wen\'s cracked hourglass, full of fine white sand from the lake. While the sand runs, everything around you slows down, except you.'
        : 'Wen\'s hourglass, with a crack in the top bulb and no sand in it. It wants sand much finer than you get on a road, and something to carry the sand home in.';
    } });
  // The bell tower (behind the mayor's key): the ringers' hand bell on a hook by the door, their tuning fork up by the bell
  G.registerItem({ id: 'handbell', name: 'the ringers\' hand bell', slot: 'offhand', ability: 'ring', color: '#d9b45a',
    does: 'now and then a swing rings the bell, and dazes ordinary creatures close to you',
    desc: 'A brass hand bell with a leather strap, which the bell-ringers practised their tunes on. It rings when you swing your arm, whether you want it to or not.' });
  G.registerItem({ id: 'tuningfork', name: 'the ringers\' tuning fork', key: true, ability: 'ringlong', color: '#c0c8d0',
    does: 'make any bell you ring go on ringing for longer',
    desc: 'A steel tuning fork that the ringers tuned the big bell by. Strike it on your knee and the note hangs in the air for a very long time.' });
  // The twins (in their house, once you have won hide and seek): their beetle jar's lid
  G.registerItem({ id: 'pinlid', name: 'a jam-jar lid with holes in it', slot: 'jar', ability: 'pinhole', color: '#c0b8a0',
    does: 'your flash costs half as much and doesn\'t reach as far',
    desc: 'The lid off the twins\' beetle jar, with holes punched in it with a nail.' });

  function ringBack() {
    G.take('mags_ring'); G.give('healpotion', 2); G.setFlag('magsRingBack'); G.findSecret('village_ring'); // before the dialog
    console.log('[village] Mags got her ring back; gave 2 healpotion');
    G.ui.dialog([
      { who: 'Mags the apothecary', text: 'My ring! In the forge? Of course it was in the forge. That man.' },
      { who: 'Mags the apothecary', text: 'Here, take these, dear. Two of my good healing potions, the pink ones. Drink one when it all goes wrong. Not before.' },
    ], [{ label: 'see her shop', fn: () => G.openShop('mags') }, { label: 'bye', fn: () => {} }]);
  }

  // ======================================================================
  // the twins' hide and seek (50-pilot-redesign.md "The twins' game"). Once awake, Nim and Pim hide
  // at two of the HIDE spots (in the village and in houses) and each leaves a one-line clue. Bumping
  // the right spot finds that twin (the spot is ordinary scenery otherwise, `verb: null`, so neither
  // its glyph nor the 'nearby' list gives it away); a hiding twin within a few cells giggles in the log.
  // Both found: red_glass the first time (flag twinsGlass), a jam jar of fireflies after that.
  // State while a game runs: zoneData('village').hide = {spots: {nim, pim}, found: {nim, pim}}.
  // Going anywhere outside the village (VILLAGE_AREA) calls the game off.
  // ======================================================================
  const HIDE = {
    flour:     { zone: 'home_pell',  clue: 'I\'m hiding somewhere warm that smells of bread.' },
    boat:      { zone: VZ,           clue: 'I\'m hiding under something that\'s meant to float.' },
    barrel:    { zone: VZ,           clue: 'I\'m hiding inside something that\'s waiting for rain.' },
    appletree: { zone: VZ,           clue: 'I\'m going up the biggest apple tree.' },
    beds:      { zone: 'home_twins', clue: 'I\'m hiding at home. You\'ll never look there.' },
    scarecrow: { zone: VZ,           clue: 'I\'m going to stand very still with the cabbages.' },
    curtain:   { zone: 'home_mayor', clue: 'I\'m hiding somewhere with a lot of speeches in it.' },
    coal:      { zone: 'home_smith', clue: 'I\'m hiding somewhere sooty.' },
    haystack:  { zone: VZ,           clue: 'I\'m hiding somewhere itchy, at the edge of the village.' },
  };
  const TWIN_NAME = { nim: 'Nim', pim: 'Pim' };
  const hideState = () => vdata().hide || null;
  const hiding = (t) => { const h = hideState(); return !!(h && h.spots[t] && !h.found[t]); };
  function startHide(z) {
    // only spots you can reach now: a spot inside a house needs its resident awake (its door open)
    const open = (sp) => { const rid = Object.keys(HOME).find((k) => HOME[k] === HIDE[sp].zone); return !rid || awake(rid); };
    const keys = Object.keys(HIDE).filter(open), r = G.mapkit.rng(7919 + G.addCount('twinsRounds'));
    for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
    const h = { spots: { nim: keys[0], pim: keys[1] }, found: {} };
    vdata().hide = h;
    for (const t of ['nim', 'pim']) { const e = z.find(t); if (e) z.remove(e); }
    console.log('[village] hide and seek round', G.count('twinsRounds') + ': nim at', h.spots.nim + ', pim at', h.spots.pim);
    G.ui.dialog([
      { who: 'Nim', text: 'Hide and seek! We hide, you seek.' },
      { who: 'Pim', text: 'Close your eyes and count to a hundred. No peeking.' },
      { who: 'Nim', text: HIDE[h.spots.nim].clue },
      { who: 'Pim', text: HIDE[h.spots.pim].clue },
      { who: '', text: 'You close your eyes and count to a hundred. When you open them, the twins are gone.' },
    ]);
  }
  function hideFound(spot, e, z) {
    const h = hideState();
    const t = h && ['nim', 'pim'].find((k) => h.spots[k] === spot && !h.found[k]);
    if (!t) { W.logOnce('bump:' + e.id, W.txt(e.desc, e)); return; }
    h.found[t] = true;
    G.addCount('twinsFound_' + t);
    console.log('[village] hide and seek: found', t, 'at', spot);
    if (z.id === VZ) { const spec = NPCS.find((s) => s.id === t); if (!z.find(t)) z.spawn(spec); }
    const other = t === 'nim' ? 'pim' : 'nim';
    if (!h.found[other]) return G.ui.dialog([{ who: TWIN_NAME[t], text: G.pick(['Aw. Found me.', 'How did you know? Who told you?', 'I was going to come out anyway.']) + ' ' + TWIN_NAME[other] + '\'s still hiding.' }]);
    // both found: the game is over (state and reward settled before the dialog, reload-safe)
    vdata().hide = null;
    G.addCount('twinsGames');
    if (!G.flag('twinsGlass')) {
      G.setFlag('twinsGlass'); G.give('red_glass');
      console.log('[village] hide and seek won; gave red_glass');
      return G.ui.dialog([
        { who: TWIN_NAME[t], text: 'Found me too. That\'s both of us!' },
        { who: 'Nim and Pim', text: 'Nobody has ever found us both.' },
        { who: 'Nim', text: 'You win our best thing. It\'s a piece of red glass. We found it in the woods.' },
        { who: 'Pim', text: 'Hold it up in the dark. Through it, the eyes of things that bite look red. Things that don\'t bite just look like eyes.' },
      ]);
    }
    G.gain(15); G.ui.updateCounter();
    console.log('[village] hide and seek won again; +15 fireflies');
    const penny = G.econ.findPenny('village_twins');   // the jam jar has a penny in the bottom, the first time
    G.ui.dialog([{ who: 'Nim and Pim', text: 'Found us both again. Here, you win a jam jar with some fireflies in it.' + (penny ? ' There\'s a penny in the bottom, too. We don\'t know what it\'s for.' : '') + '\n\n(+15 fireflies)' }]);
  }
  // a spot entity: scenery until a twin is in it
  const hideSpot = (spot, spec) => Object.assign({ kind: 'thing', id: 'hide_' + spot, verb: null, onBump: (e, z) => hideFound(spot, e, z) }, spec);
  // A hiding twin giggles when you come within 3 (scale-1) cells of their spot; once per approach.
  function giggle(z) {
    const h = hideState(); if (!h) return;
    z._gig = z._gig || {};
    for (const t of ['nim', 'pim']) {
      const spot = h.spots[t]; if (h.found[t] || HIDE[spot].zone !== z.id) continue;
      const e = z.find('hide_' + spot); if (!e) continue;
      const cells = e.sprite && e.footprint ? W.spriteCells(e) : [e];
      const d = Math.min(...cells.map((c) => Math.max(Math.abs(c.x - z.player.x), Math.abs(c.y - z.player.y))));
      if (d <= W.S(3) && !z._gig[spot]) { z._gig[spot] = true; W.log(G.pick(['Someone close by is trying very hard not to giggle.', 'You hear a snort, and then a "shh".', 'Something nearby giggles, then goes quiet.']), 'c-acc'); }
      else if (d > W.S(6)) z._gig[spot] = false;
    }
  }
  function twinsMidGame(h) {
    const out = ['nim', 'pim'].find((k) => !h.found[k]);
    G.ui.dialog([{ who: TWIN_NAME[out === 'nim' ? 'pim' : 'nim'], text: TWIN_NAME[out] + '\'s still hiding. ' + TWIN_NAME[out] + ' said: "' + HIDE[h.spots[out]].clue + '"' }],
      [{ label: 'keep looking', fn: () => {} },
        { label: 'give up', fn: () => {
          vdata().hide = null; console.log('[village] hide and seek: gave up');
          const z = W.zone; if (z && z.id === VZ) for (const s of NPCS) if (s.res === 'twins' && !z.find(s.id)) z.spawn(s);
          say(TWIN_NAME[out], '(' + TWIN_NAME[out] + ' comes running back.) We win! ' + HIDE[h.spots[out]].clue.replace('I\'m', 'I was'));
        } }]);
  }

  // ======================================================================
  // the founder's statue (secret: give her lantern a firefly once all 8 lamps are lit)
  // ======================================================================
  function statueBump(e, z) {
    G.discover('n_statue');
    G.econ.findPenny('village_statue', 'Someone has left a penny on the founder\'s plinth for luck. You take it.');
    if (G.flag('statueLit') && G.gossip && G.gossip.statue && G.gossip.statue()) return;   // js/content/works-iron-world.js: a hat
    if (G.flag('statueLit')) return say('Hollis Mere', 'The founder holds up her lantern. One firefly lives in it now.');
    if (G.count('lamps') < 8) return say('the founder', 'A stone statue of Hollis Mere, who founded the village. She holds up a stone lantern.\n\nThe plaque reads: "She walked into the dark with a light, and found a good place to stop."');
    G.ui.dialog([{ who: 'the founder', text: 'With every lamp lit, you notice that the founder\'s stone lantern has a tiny glass door. It\'s empty.' }],
      [{ label: 'give her a firefly', fn: () => {
        if (!G.spend(1)) return W.log('You don\'t have a single firefly.', 'muted');
        G.setFlag('statueLit'); G.meet('hollis'); G.findSecret('village_statue');
        lightStatue(e);
        console.log('[village] statue lit');
        say('Hollis Mere', 'You open the little door and one firefly climbs in, and the stone lantern glows.\n\nIt\'s the first light that lantern has held in three hundred years.');
      } }, { label: 'leave it', fn: () => {} }]);
  }
  function lightStatue(e) {
    e.light = W.light({ radius: 5, color: '#ffe0a0', intensity: 1.1, flicker: 0.06 }); // radius scaled to the zone
    e.color = '#e8dcc0'; e._rgb = W.rgb(e.color);
  }

  // ======================================================================
  // Gerald (secret garden, lamp nine)
  // ======================================================================
  function geraldTalk() {
    G.meet('gerald'); G.discover('n_gnome');
    if (dawn()) return say('Gerald', 'The sun\'s back, so I\'m back to being an ordinary gnome. Psst. It was nice, talking. Come and stand near me sometimes. You don\'t have to say anything.');
    if (!lampLit('lamp_nine')) return say('a garden gnome', 'A garden gnome with a red hat, a white beard and a fishing rod with no line.\n\nIt\'s too dark back here to see much else.');
    // everything he knows in one sitting, then a short reminder (no rotating hints)
    const all = () => G.ui.dialog([
      'Oh! Company! Nobody comes back here. Nobody remembers the garden. Nobody remembers lamp nine. I remember lamp nine. I\'m Gerald.',
      'I used to belong to the founder, you know, before she was a statue. I didn\'t talk back then.',
      'There\'s a fourth piece of the sun, you know. Four of the biggest, greediest creatures in the old dark places swallowed one each. You only need three for the telescope. The smith knows what to do with the fourth. Don\'t tell him I told you. Don\'t tell anyone I talk.',
      'If you go up the mountain, sing. Birds like singing. Even big birds. ESPECIALLY big birds.',
    ].map((text) => ({ who: 'Gerald', text })));
    if (!G.flag('geraldTalked')) { G.setFlag('geraldTalked'); return all(); }
    G.ui.say('Gerald', 'Psst. The fourth piece of the sun goes to the smith. And sing, up the mountain. Don\'t tell anyone I talk.',
      [{ label: 'tell me all of it again', fn: all }, { label: 'bye', fn: () => {} }]);
  }

  // ======================================================================
  // the bell tower (village_key). The bell has no clapper (the Pike has it: js/content/lake.js).
  // ======================================================================
  function bellBump() {
    if (G.flag('bellRung')) return say('the bell', 'The great bell, with its clapper back in. The pigeons have moved out.');
    if (!G.has('clapper')) return say('the bell', 'A huge bronze bell, green with age. You look up inside it. There\'s no clapper.');
    G.ui.dialog([{ who: 'the bell', text: 'You heave the old clapper up and hook it back inside the bell. It fits.' }],
      [{ label: 'ring it', fn: () => {
        // the clapper is hooked into the bell now, so it leaves the satchel (it used to stay: playtest note)
        G.take('clapper'); G.setFlag('bellRung'); G.findSecret('village_bell');
        console.log('[village] bell rung, clapper taken');
        G.ui.dialog([
          { who: '', text: 'BONNNNNNNNNG.' },
          { who: '', text: 'The sound rolls out over the roofs and the roads as far as the lake and the hills. Every dog in Hollowmere barks at once, and a goose honks back.\n\n'
            + (dawn() ? 'Far away, up on the mountain, a bird sings back.' : 'Far away, up on the mountain, something enormous turns over in its sleep.') },
          { who: 'Mayor Ambrose Toll (from below)', text: 'PRESENT! I AM PRESENT! ...Oh. It\'s the bell. Splendid. Splendid! Carry on.' },
        ]);
      } }, { label: 'not now', fn: () => {} }]);
  }

  // ======================================================================
  // map: 176 x 88 cells at scale 2, drawn by buildVillageMap() from the BLD table and the layout
  // below (deterministic: the same map every load, so fog of war and entity positions stay valid).
  // Layout (x right, y down):
  //   north row (y 4-23): Wen's tower (NW), the twins' house, the orchard, the north road (x 86-89),
  //     the town hall, the bell tower, Ida's house, and the hedge garden (NE corner, lamp nine).
  //   north lane (y 24-27): the doorsteps of the north row.
  //   middle: grandma's house + the west veg patch, the square (x 62-113, y 30-57, the well at its
  //     centre), the smithy; the main road (y 42-45) runs west-east through the square.
  //   south of the road: Tobble's shack, the bakery, the apothecary; the pond (SW), the south veg
  //     patch, the south road (x 86-89), the hay field (SE).
  // Tiles: the buildings are FACADE pictures (generated legend keys, see "façades"), # the bell tower
  // walls, D front doors, w windows (entities), . cobbles, : paths, v vegetable beds, f flowerbeds,
  // a apple trees, % hedge (walk-in), g the forgotten garden, b bell tower floor, 1-4 h j O the well,
  // ~ pond, = dock. Fences and doorsteps are generated keys too (FENCE, STEP).
  // ======================================================================
  const MW = 176, MH = 88;
  const SQ = { x0: 62, y0: 30, x1: 113, y1: 57 };
  const ROAD_EW = [42, 45], ROAD_NS = [86, 89];
  const WELL = { x: 85, y: 42 }; // top-left of the 6 x 4 well
  // a fenced field: rails, corner posts, and a gate (gx0..gx1) in the top or bottom rail: a gatepost
  // each side, the path through, and the gate itself swung back along the rail east of the opening
  function fence(K, x0, y0, x1, y1, side, gx0, gx1) {
    K.rect(x0, y0, x1, y0, FENCE.rail); K.rect(x0, y1, x1, y1, FENCE.rail);
    K.rect(x0, y0, x0, y1, FENCE.side); K.rect(x1, y0, x1, y1, FENCE.side);
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) K.set(x, y, FENCE.post);
    const gy = side === 'top' ? y0 : y1;
    K.rect(gx0, gy, gx1, gy, ':');
    K.set(gx0 - 1, gy, FENCE.gatepost); K.set(gx1 + 1, gy, FENCE.gatepost);
    K.rect(gx1 + 2, gy, gx1 + 4, gy, FENCE.gate);
  }
  function buildVillageMap() {
    const K = G.mapkit.grid(MW, MH, ',', 4243), r = K.r;
    // a ragged tree line around the edge, thicker in the corners
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const d = Math.min(x, y, MW - 1 - x, MH - 1 - y);
      if (d < 3 || (d < 6 && r() < 0.45 - d * 0.06)) K.set(x, y, 'T');
      else if (r() < 0.05) K.set(x, y, '"');
    }
    // roads and lanes
    K.rect(0, ROAD_EW[0], MW - 1, ROAD_EW[1], ':');
    K.rect(ROAD_NS[0], 0, ROAD_NS[1], MH - 1, ':');
    K.rect(8, 24, 160, 27, ':');   // north lane
    K.rect(26, 28, 28, 41, ':');   // west lane down to the road
    K.rect(156, 28, 158, 41, ':'); // east lane down to the road
    // the square, cobbled; the roads run through it
    K.rect(SQ.x0, SQ.y0, SQ.x1, SQ.y1, '.');
    for (const [x, y] of [[SQ.x0, SQ.y0], [SQ.x1, SQ.y0], [SQ.x0, SQ.y1], [SQ.x1, SQ.y1]]) K.set(x, y, ',');
    // flowerbeds in the square's corners
    for (const [x, y] of [[65, 33], [104, 33], [65, 52], [104, 52]]) K.rect(x, y, x + 6, y + 2, 'f');
    // the well: a 6 x 4 stone rim around dark water
    K.stamp(WELL.x, WELL.y, ['1hhhh2', 'jOOOOj', 'jOOOOj', '3hhhh4']);
    // vegetable patches and the hay field, each fenced all round with an open gate and a path in
    // (the owner's playtest: "random fence doesn't have sides"). The west patch stops at x 25 so the
    // west lane (x 26-28) stays 3 wide; its path leads from the gate to the scarecrow.
    K.rect(6, 30, 24, 39, 'v'); fence(K, 5, 29, 25, 40, 'bottom', 15, 17); K.rect(15, 35, 17, 39, ':');
    K.rect(40, 66, 70, 77, 'v'); fence(K, 39, 65, 71, 78, 'top', 54, 56); K.rect(54, 66, 56, 69, ':');
    K.rect(112, 64, 152, 80, '"'); fence(K, 111, 63, 153, 81, 'top', 130, 133);
    // the orchard: rows of apple trees with room to walk between them
    for (let x = 56; x <= 80; x += 6) for (let y = 7; y <= 20; y += 4) K.set(x + ((y >> 2) % 2) * 2, y, 'a');
    // the pond (SW) and Tobble's dock reaching into it
    K.disc(17, 70, 12.5, 7.5, '~');
    K.rect(16, 61, 17, 66, '=');
    // the island (P) in the pond and the reed bed (R) between it and the east bank: deep water all round
    // the rest. The reeds are `low`: you can't walk them, but a vault clears them. They are 8 cells wide, so
    // a plain vault (W.VAULT 3, 6 cells at scale 2) comes down in the reeds and is refused; only the coil
    // spring's long vault (W.VAULT_SPRING 6, 12 cells) reaches the island (docs/wiki/33-items-v2.md 4b,
    // the come-back gaps). Tobble's savings are out there (chest pond_tin).
    K.rect(18, 70, 21, 72, 'P');
    K.rect(22, 70, 29, 72, 'R');
    // buildings (their FACADE pictures), a step outside each front door, and the town hall's steps
    // the width of its porch (columns 8-20 of its picture)
    for (const id in BLD) K.stamp(BLD[id].box[0], BLD[id].box[1], FACADE[id]);
    for (const id in BLD) { const st = doorstep(BLD[id]); K.set(st.x, st.y, STEP); }
    K.rect(BLD.mayor.box[0] + 8, BLD.mayor.box[3] + 1, BLD.mayor.box[0] + 20, BLD.mayor.box[3] + 1, HALL_STEP);
    // the old bell tower: a walled room with the bell at the top and a ladder up to the loft (belfry.js)
    K.rect(128, 4, 136, 23, '#'); K.rect(129, 5, 135, 22, 'b'); K.set(132, 23, 'b'); // floor under the door
    // the forgotten garden in the north-east corner, walled in by a thick hedge you can push through
    K.rect(160, 3, 172, 26, '%'); K.rect(163, 6, 170, 23, 'g');
    return K.rows();
  }
  const MAP = buildVillageMap();

  function villageAmbient() { return dawn() ? 1 : G.count('lamps') >= 8 ? 0.32 : 0.2; }

  // The north road is open (owner: no "you just can't" gates, docs/wiki/50-pilot-redesign.md "Gates"). With
  // light < 6 the wood kills you (forest.js `darkFrame`), so the road's hover text keeps the old refusal's
  // information: how far your light reaches, and who can help.
  const northDesc = () => (dawn() ? 'The road into the woods.'
    : G.stats().light >= 6 ? 'The road into the woods. It\'s very dark in there.'
      : 'The road into the woods. It\'s very dark under the trees, and your light only reaches the first trunk. You\'d want a much brighter lantern in there, and Old Wen, in the observatory, knows about lenses.');
  const toArmchair = () => { const r = G.data.zones.house.respawn; W.setRespawn('house', r.x, r.y); };
  const thing = (id, x, y, glyph, color, name, desc, extra) => Object.assign({ kind: 'thing', id, x, y, glyph, color, name, desc }, extra || {});
  const road = (id, x, y, to, at, name, desc, extra) => Object.assign({ kind: 'exit', id, x, y, glyph: '>', name, desc, to, at }, extra || {});

  // things that belong to a resident and appear when they wake (like NPCS: `res`, `when`)
  const RES_THINGS = [
    thing('forge', BLD.brannoch.box[0] + 19, BLD.brannoch.box[1] + 9, '※', '#ffa040', 'the forge', 'The forge, with its coals white hot.',
      { res: 'brannoch', when: () => awake('brannoch'), verb: null, light: { radius: 3, color: '#ff7a30', intensity: 0.9, flicker: 0.2 } }),
  ];
  const ENTITIES = [
    // the well (the rim and water tiles around it bump it too)
    { kind: 'well', id: 'well', x: WELL.x + 2, y: WELL.y + 1 },
    thing('statue', 87, 35, '♙', '#a8a090', 'the founder', 'A statue of Hollis Mere, the founder, holding up a stone lantern.',
      { verb: 'look', onBump: statueBump, sprite: ['¤ ', '♙ ', '▀▀'], spriteAnchor: { x: 0, y: 1 }, footprint: true, spriteColor: (ch) => (ch === '▀' ? '#6a665e' : null) }),
    { kind: 'sign', id: 'noticeboard', x: 76, y: 40, name: 'the notice board', desc: 'The village notice board, with notices pinned three deep.',
      text: () => 'HOLLOWMERE NOTICES\n\n'
        + (dawn() ? '- FOUND: the sun. Back in the sky. Reward to be arranged. - Mayor Toll\n- Bun sale at Pell\'s, every morning. (Mornings are back.)\n'
          : '- LOST: the sun. Last seen going over the mountain. Reward.\n- Bun sale at Pell\'s, every morning. (Mornings temporarily suspended.)\n')
        + '- Will whoever keeps throwing things in the well PLEASE STOP. - management\n- Choir practice CANCELLED until further notice. - Mayor Toll\n- Found: a boot. Ask Tobble. Tobble has the other one.' + (G.count('lamps') >= 8 ? '\n- NEW: The village is lit! Speech at the town hall! Attendance expected.' : '')
        + ((G.gossip || {}).notices || []).filter(([f]) => f()).map(([, t]) => '\n- ' + t).join('') },   // from other content (works-market.js)
    { kind: 'sign', id: 'signpost', x: 100, y: 40, name: 'a signpost', desc: 'A signpost pointing four ways.',
      text: () => 'East: the fields\nNorth: the woods' + (dawn() ? '' : ' (it is very dark in the woods)') + '\nWest: the lake\nSouth: the hills\nNorth-west: the observatory (Old Wen)\nNorth-east: the old bell tower' },
    thing('bench1', 76, 36, '=', '#8a6a4a', 'a bench', 'A bench with a little brass plate: "For Mo, who liked to sit here and complain about the weather."', { sprite: ['==='], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
    thing('bench2', 97, 36, '=', '#8a6a4a', 'a bench', () => (G.flag('gotOddGlove') ? 'A bench.' : 'A bench. Somebody has left a knitted glove on it.'), { sprite: ['==='], spriteAnchor: { x: 0, y: 0 }, footprint: true,
      verb: () => (G.flag('gotOddGlove') ? null : 'take the glove'), onBump: benchGloveBump }),
    thing('bench3', 76, 51, '=', '#8a6a4a', 'a bench', 'A bench with "P + B" carved into it, and a little heart carved over the B.', { sprite: ['==='], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
    thing('bench4', 97, 51, '=', '#8a6a4a', 'a bench', 'A bench that is always damp, and nobody knows why.', { sprite: ['==='], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
    // a secret (32-gear.md, ability `reveal`): why the bench is damp
    // Tobble's savings on the pond island (the reed bed's far side; the coil spring's vault gets you there)
    { kind: 'chest', id: 'pond_tin', x: 19, y: 71, glyph: '▣', color: '#b0a070', openGlyph: '_', name: 'a biscuit tin', fireflies: 2500, items: [{ id: 'ironstone', q: 2 }],
      onOpen: () => { G.setFlag('pondTin'); console.log('[village] opened Tobble\'s biscuit tin on the pond island'); },
      text: 'A biscuit tin with TOBBLE scratched on the lid. Inside are a jam jar of fireflies, two lumps of ironstone and a note: "Nobody will ever get out here. Not even me, probably."',
      emptyText: 'An empty biscuit tin with TOBBLE scratched on the lid.' },
    { kind: 'chest', id: 'bench_cobble', x: 98, y: 52, secret: true, glyph: '▫', color: '#8a9aa8', openGlyph: '_', name: 'a loose cobble', fireflies: 60, items: [{ id: 'riverweed', q: 2 }, { id: 'penny' }],
      revealText: 'Through the goggles, the cobble under the damp bench is wet all round its edges, as if water comes up from under it.',
      text: 'You lift the loose cobble. Underneath is a hole full of spring water, which is why the bench is always damp, and somebody has hidden a jar of fireflies, two strands of river weed and a green penny in it.', emptyText: 'A wet hole under a cobble, with a little spring in it.' },
    // on the façades (FACADE): the bakery's shop sign on the beam beside its door (front row, so you can reach it), and the forge in
    // the smithy's open lean-to, glowing while Brannoch is up (spawned when his lamp wakes him)
    { kind: 'sign', id: 'bakery_sign', x: BLD.pell.box[0] + 7, y: BLD.pell.box[1], name: 'the bakery sign', desc: 'A wooden sign shaped like a loaf, nailed to a beam.',
      text: 'PELL\'S\n\nBread, buns and cake\nOpen when the lamp is lit' },
    ...RES_THINGS,
    thing('anvil', 139, 41, '╤', '#7a8088', 'an anvil', 'An anvil, with a hammer-shaped dent worn into the top.'),
    thing('cart', 62, 47, '⊔', '#8a6a40', 'a hand cart', 'A hand cart full of turnips.'),
    // the twins' hiding spots out in the village (the rest are in houses; HIDE above)
    hideSpot('scarecrow', { x: 16, y: 34, glyph: '†', color: '#c0a060', name: 'a small scarecrow', desc: 'A small scarecrow minding the cabbages. It has heard there is a bigger scarecrow in the fields, and is quietly jealous.' }), // the owner's favourite: restored
    hideSpot('barrel', { x: 144, y: 49, glyph: '◘', color: '#8a6a40', name: 'a rain barrel', desc: 'A rain barrel, nearly empty, because it hasn\'t rained in a long time.' }),
    hideSpot('boat', { x: 26, y: 61, glyph: '▄', color: '#7a5a3a', name: 'an upturned boat', desc: 'A little rowing boat, upside down on the bank, with a hole in it the size of a fist.', sprite: ['▄▄▄▄', '▀██▀'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
    hideSpot('appletree', { x: 68, y: 13, glyph: '♣', color: '#4a8a3a', name: 'the biggest apple tree', desc: 'The oldest tree in the orchard, with the thickest branches and small, sour apples.', sprite: [' ♣♣ ', '♣♣♣♣', ' ║  '], spriteAnchor: { x: 1, y: 1 }, footprint: true, spriteColor: (ch) => (ch === '║' ? '#6a4a2a' : null) }),
    hideSpot('haystack', { x: 138, y: 72, glyph: '▲', color: '#c8a850', name: 'a haystack', desc: 'A big haystack, slumped to one side.', sprite: [' ▄▄ ', '████'], spriteAnchor: { x: 1, y: 0 }, footprint: true }),
    // grandma's front door
    { kind: 'exit', id: 'to_house', x: BLD.grandma.door[0], y: BLD.grandma.door[1], glyph: '+', color: '#b07a40', name: "grandma's front door", desc: () => (dawn() ? 'Home. Grandma is up.' : 'Home. Grandma is asleep in there.'), to: 'house', at: 'door' },
    // the observatory door (locked until Wen is awake)
    { kind: 'exit', id: 'to_tower', x: BLD.wen.door[0], y: BLD.wen.door[1], glyph: '+', color: '#9a8aa8', name: 'the observatory door', desc: 'The tower door, with a sign on it: "OBSERVING. DO NOT DISTURB."', to: 'observatory', at: 'door',
      requires: () => awake('wen'), lockedText: 'The tower door is bolted from inside, with a sign on it: "OBSERVING. DO NOT DISTURB." Someone far above is snoring.' },
    // roads out (each four cells wide)
    ...[86, 87, 88, 89].map((x, i) => road('road_n' + (i + 1), x, 0, 'forest', 'south', 'the north road', northDesc)),
    ...[86, 87, 88, 89].map((x, i) => road('road_s' + (i + 1), x, MH - 1, 'hills', 'north', 'the south road', 'The road up into the hills.')),
    ...[42, 43, 44, 45].map((y, i) => road('road_e' + (i + 1), MW - 1, y, 'meadow', 'west', 'the east road', 'The road to the fields.')),
    ...[42, 43, 44, 45].map((y, i) => road('road_w' + (i + 1), 0, y, 'lake', 'east', 'the west road', 'The road to the lake, where Tobble fishes.')),
    // the bell tower
    { kind: 'door', id: 'belltower_door', x: 132, y: 23, key: 'village_key', name: 'the bell tower door',
      desc: (e) => (e.open ? 'The old bell tower, rusted and leaning to the left. The door is open.' : 'The old bell tower, rusted and padlocked, and leaning to the left.'),
      // shown only while you lack the key; after dawn the mayor still hands it over (mayorTalk)
      lockedText: () => 'The old bell tower is padlocked, and the padlock is rusted. '
        + (G.has('village_key') ? 'You have the mayor\'s key.'
          : dawn() ? 'The mayor has the key.'
          : !awake('mayor') ? 'The mayor has the key, and he\'s asleep in the town hall.'
          : G.count('lamps') < 8 ? 'The mayor has the key. He\'s awake, but he won\'t give it out until every lamp in the village is lit.'
          : 'The mayor has the key, and every lamp is lit, so go and see him.'),
      openText: 'The mayor\'s key turns with a groan, and the door opens on dust and pigeon feathers.' },
    thing('bell', 132, 8, 'Ω', '#b09050', 'the bell', 'A huge bronze bell, green with age.', { onBump: bellBump,
      verb: () => (G.has('clapper') && !G.flag('bellRung') ? 'ring' : 'look'), sprite: ['▄Ω▄', '▀▀▀'], spriteAnchor: { x: 1, y: 0 }, footprint: true }),
    // the Hollowmere Improvement Fund's works (js/content/economy.js): a beacon in the bell tower, and a lamp on
    // each road out (on the road's edge: lit lamps can be walked past). They light themselves when built.
    { kind: 'thing', id: 'fund_beacon', x: 132, y: 8, hidden: true, solid: false, verb: null, name: 'the beacon',
      light: { radius: 14, color: '#ffd27a', intensity: 1.1, flicker: 0.08 }, when: () => G.econ.fundDone('beacon') },
    ...[['n', 86, 2], ['s', 89, MH - 4], ['w', 2, 42], ['e', MW - 3, 45]].map(([k, x, y]) => ({ kind: 'lamp', id: 'fund_lamp_' + k, x, y, lit: true, radius: 4,
      name: 'a new lamp post', desc: 'A new lamp post from the improvement fund, with the paint still tacky.', litText: 'A new lamp post. A brass plate on it says HOLLOWMERE IMPROVEMENT FUND.',
      when: () => G.econ.fundDone('roads') })),
    { kind: 'pickup', id: 'feltboots', x: 134, y: 21, item: 'feltboots', glyph: '∟', color: '#a89880', name: 'a pair of felt boots',
      text: 'A pair of big felt boots by the bell tower door, with a note tucked in one: "Bell-ringer\'s boots. Wear these on the ladder at night, or you\'ll have the whole village up."' },
    // items v2 (docs/wiki/33-items-v2.md 3 and 4a): the ringers' hand bell on a hook by the boots, their tuning fork up by the bell
    { kind: 'pickup', id: 'handbell', x: 135, y: 21, item: 'handbell', glyph: 'Ω', color: '#d9b45a', name: 'a hand bell on a hook',
      text: 'A brass hand bell hangs on a hook by the door. A label on the strap says PRACTICE BELL. NOT FOR THE TOWER.' },
    { kind: 'pickup', id: 'tuningfork', x: 135, y: 7, item: 'tuningfork', glyph: 'Ψ', color: '#c0c8d0', name: 'a tuning fork',
      text: 'A steel tuning fork sits on the beam under the big bell, where the ringers left it. When you pick it up it gives a faint note all by itself.' },
    // the ladder up to the top of the tower (js/content/belfry.js). Owner 2026-12-18: this used to be a back stair
    // straight onto the summit road, which felt like a teleport to somewhere unrelated; the summit road is the hills'.
    { kind: 'exit', id: 'belfry_ladder', x: 130, y: 5, glyph: '>', name: 'a ladder', desc: 'A ladder behind the bell, going up through a trapdoor into the top of the tower.', to: 'belfry', at: 'ladder' },
    // lamp nine + Gerald (inside the north-east hedge)
    { kind: 'lamp', id: 'lamp_nine', x: 167, y: 9, cost: 9, radius: 4, name: 'lamp number nine', desc: 'A ninth lamp post, in a garden nobody remembers.',
      prompt: 'Nobody remembers this garden.',
      litMsg: 'Lamp number nine flickers on, and in its light the garden gnome turns its head and looks at you.',
      onLit: (e, z) => { G.findSecret('village_gnome'); G.meet('gerald'); console.log('[village] lamp nine lit'); } },
    PERSON({ kind: 'npc', id: 'gerald', x: 165, y: 13, color: '#e8d8c8', name: 'a garden gnome', desc: 'A garden gnome in a red hat, with a fishing rod that has no line.', talk: geraldTalk },
      ['▲ ', '☻╱'], { '▲': '#e05a4a', '╱': '#a08050' }, { x: 0, y: 1 }),
    thing('birdbath', 166, 18, '♅', '#8a9098', 'a birdbath', 'A stone birdbath full of dead leaves.', { verb: null }),
    // a few strays to get the first lamp lit sooner
    { kind: 'pickup', id: 'v_ff1', x: 50, y: 43, fireflies: 3, text: '+3. A few fireflies were huddled in the grass.' },
    { kind: 'pickup', id: 'v_ff2', x: 30, y: 47, fireflies: 4 },
    { kind: 'pickup', id: 'v_ff3', x: 60, y: 52, fireflies: 4 },
    { kind: 'pickup', id: 'v_ff4', x: 24, y: 43, fireflies: 3 },
    { kind: 'pickup', id: 'v_ff5', x: 169, y: 15, fireflies: 12, text: '+12. A little nest of fireflies under the hedge, next to the gnome.' },
  ];
  // resident lamps
  // prompt and litMsg are plain fields, copied when the zone is built (each entry, and again at dawn,
  // which re-enters the zone), so the getters below pick the right text for that visit.
  for (const r of RES) {
    const place = r.where.split('.')[0];
    ENTITIES.push({ kind: 'lamp', id: r.lamp, x: r.lx, y: r.ly, cost: r.cost, radius: 7, intensity: 1.5,
      name: 'a lamp post',
      desc: (e) => (e.isLit ? 'A lamp post outside ' + place + '. It\'s lit.'
        : dawn() ? 'A cold lamp post outside ' + place + '.'
        : 'A cold lamp post outside ' + place + '. Lighting it wakes whoever lives there.'),
      get prompt() {
        return dawn() ? 'A cold lamp outside ' + place + '.\n' + (G.sky.sunUp() ? 'It\'s daytime, and everyone is up already.' : 'Nobody needs it to get through the night any more.') + '\nLight it anyway with ' + r.cost + ' ' + G.pl(r.cost, 'firefly', 'fireflies') + '?'
          : 'A cold lamp outside ' + r.where + '.\nWhoever lives here might wake up if it\'s lit.\nLight it with ' + r.cost + ' ' + G.pl(r.cost, 'firefly', 'fireflies') + '?';
      },
      get litMsg() { return dawn() ? 'The fireflies climb into the lamp and it lights up.' : 'The fireflies climb into the lamp and it lights up, and a house wakes up.'; },
      litText: 'The lamp is lit. Inside the house, somebody is up and about.',
      onLit: onResidentLamp });
  }
  for (const s of NPCS) ENTITIES.push(s);

  // ======================================================================
  // interiors: each resident's house (but Wen's tower, which is the observatory zone) is a small
  // scale-2 zone `home_<id>`, entered by its front door once that resident is awake. Its door leads
  // back to the village entry named after the resident (the doorstep). Each sets the armchair respawn.
  // room(w, h, door, stamps) draws the walls; stamps are [x, y, rows] of legend characters.
  // ======================================================================
  const HOME = { pell: 'home_pell', ida: 'home_ida', brannoch: 'home_smith', mags: 'home_mags', tobble: 'home_tobble', twins: 'home_twins', mayor: 'home_mayor' };
  const VILLAGE_AREA = new Set([VZ, 'house', 'observatory', 'belfry'].concat(Object.values(HOME)));
  const DOOR_NAME = { pell: 'the bakery door', ida: 'Ida\'s front door', brannoch: 'the smithy door', mags: 'the apothecary door', tobble: 'the shack door', twins: 'the twins\' front door', mayor: 'the town hall doors' };
  for (const rid in HOME) {
    ENTITIES.push({ kind: 'exit', id: 'to_' + HOME[rid], x: BLD[rid].door[0], y: BLD[rid].door[1], glyph: '+', color: '#b07a40', name: DOOR_NAME[rid],
      desc: () => (awake(rid) ? DOOR_NAME[rid] + '. It\'s open a crack, and warm light comes out.' : DOOR_NAME[rid] + ', shut for the night.'),
      to: HOME[rid], at: 'door', requires: () => awake(rid),
      lockedText: () => DOOR_NAME[rid] + ' is shut. On the other side, somebody is snoring.' });
  }
  function room(w, h, door, stamps) {
    const K = G.mapkit.grid(w, h, '_', 1);
    K.rect(0, 0, w - 1, 0, '#'); K.rect(0, h - 1, w - 1, h - 1, '#'); K.rect(0, 0, 0, h - 1, '#'); K.rect(w - 1, 0, w - 1, h - 1, '#');
    for (const [x, y, rows] of stamps || []) K.stamp(x, y, [].concat(rows));
    K.set(door.x, door.y, '+');
    return K.rows();
  }
  const ROOM_LEGEND = {
    '#': { tile: '#', name: 'a wall', color: ['#6a5a4a', '#64543f'], desc: 'A plastered wall.' },
    '_': { tile: '_', name: 'floorboards' },
    '+': { tile: '_', glyph: '+', color: '#b07a40', name: 'the door' },
    c: { tile: '#', opaque: false, name: 'a counter', glyph: '▬', color: '#8a6a4a', desc: 'A wooden counter, rubbed smooth by elbows.' },
    n: { tile: '#', opaque: false, name: 'a bench', glyph: '═', color: '#7a5a3a', desc: 'A long bench for listening to speeches on.' },
    r: { tile: '_', name: 'a rug', glyph: '%', color: ['#6a3a5a', '#74405f'], desc: 'A rug.' },
    k: { tile: '_', name: 'a red carpet', glyph: '░', color: ['#8a2a2a', '#7a2424'], desc: 'A red carpet up the middle, for mayors to walk on.' },
  };
  const candle = (id, x, y) => thing(id, x, y, '♁', '#ffd27a', 'a candle', 'A candle in a saucer.', { verb: null, light: { radius: 4, color: '#ffc070', intensity: 0.9, flicker: 0.18 } });
  function interior(rid, def) {
    const id = HOME[rid];
    let door = null;
    def.map.forEach((row, y) => { const x = row.indexOf('+'); if (x >= 0) door = { x, y }; });
    const inside = { x: door.x, y: door.y === 0 ? 1 : door.y - 1 };
    G.registerZone({
      id, name: def.name, scale: 2, map: def.map, legend: Object.assign({}, ROOM_LEGEND, def.legend || {}),
      music: [G.music.slug(def.name), 'indoors', 'hollowmere'],   // music: the house's own, then any building's, then the town's
      get ambient() { return dawn() ? 0.85 : 0.03; }, ambientColor: '#c9b59a',
      spawn: inside, entries: { door: inside },
      entities: def.entities.concat([{ kind: 'exit', id: id + '_out', x: door.x, y: door.y, glyph: '+', color: '#b07a40', name: 'the door', desc: 'Back out into the village.', to: VZ, at: rid }]),
      onEnter(z) { toArmchair(); console.log('[' + id + '] enter'); if (def.onEnter) def.onEnter(z); },
      onTick(z) { giggle(z); },
    });
  }

  // --- Pell's bakery: three ovens, the counter, the flour sacks (a hiding spot) ---
  const oven = (id, x, desc) => thing(id, x, 10, '▄', '#7a4a3a', 'an oven', desc, { verb: null, sprite: ['▄▄▄▄', '█▓▓█'], spriteAnchor: { x: 0, y: 0 }, footprint: true,
    spriteColor: (ch) => (ch === '▓' ? '#ff9a4a' : null), light: { radius: 3, color: '#ff9050', intensity: 0.9, flicker: 0.2 } });
  interior('pell', {
    name: "Pell's bakery",
    map: room(36, 13, { x: 18, y: 0 }, [[5, 5, 'cccccccccccc'], [23, 5, 'cccccc']]),
    entities: [
      oven('oven1', 4, 'The first oven, with two loaves of bread in it, nearly done.'),
      oven('oven2', 15, 'The second oven, full of buns. There are always buns in the second oven.'),
      oven('oven3', 26, () => (dawn() ? 'The third oven, with a cake in it that went in when the clock stopped. Pell says it will be ready any minute now.' : 'The third oven, with a cake in it that went in when the clock stopped. It still isn\'t done.')),
      thing('loaves', 8, 4, '∩', '#d8a860', 'the counter', 'Loaves on the counter, lined up by size.', { verb: null, sprite: ['∩∩∩∩∩∩'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
      thing('dough', 24, 4, '◒', '#e8dcc0', 'a bowl of dough', 'A huge bowl of dough under a cloth. It rises a bit more while you watch.', { verb: null }),
      { kind: 'sign', id: 'pell_board', x: 6, y: 0, name: 'a chalkboard', desc: 'A chalkboard by the door.',
        text: 'PELL\'S BAKERY\n\nBuns: 10 fireflies\nHoneycake: ask\nThe cake in oven 3: NOT FOR SALE' },
      hideSpot('flour', { x: 31, y: 2, glyph: '%', color: '#d8d0b8', name: 'sacks of flour', desc: 'Sacks of flour, stacked higher than you are.', sprite: ['%%%', '%%%'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
      thing('rack', 2, 2, '≡', '#8a6a4a', 'a bread rack', 'A rack of cooling trays that smells of cinnamon.', { verb: null, sprite: ['≡', '≡', '≡'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
      // a secret (32-gear.md, ability `reveal`): Pell's rainy-day tin behind a loose brick by the third oven
      { kind: 'chest', id: 'pell_brick', x: 32, y: 12, secret: true, glyph: '▬', color: '#a0604a', openGlyph: '_', name: 'a loose brick', fireflies: 45, items: [{ id: 'bun', q: 2 }],
        revealText: 'The goggles show one brick by the third oven with no flour dust on it, when every other brick in the bakery has some.',
        text: 'Behind the loose brick is a tin labelled RAINY DAY, with fireflies and two buns in it.', emptyText: 'An empty tin labelled RAINY DAY, behind a loose brick.' },
    ],
  });

  // --- Ida's house: her bed without a sheet, the tally wall, and THE JAR ---
  interior('ida', {
    name: "Ida's house",
    map: room(28, 12, { x: 14, y: 11 }, [[9, 4, ['rrrrrrrrr', 'rrrrrrrrr', 'rrrrrrrrr']]]),
    entities: [
      thing('ida_bed', 2, 2, '▄', '#a07a60', 'a bed', 'Ida\'s bed, with no sheet on it, because the sheet is a net now.', { verb: null, sprite: ['▄▄▄▄', '████'], spriteAnchor: { x: 0, y: 0 }, footprint: true, spriteColor: (ch) => (ch === '▄' ? '#e8e0d0' : '#8a5a40') }),
      thing('tally', 20, 0, '║', '#c8c0a0', 'tally marks', 'The wall is covered in crayon tally marks in groups of five. You stop counting at three hundred.', { verb: null,
        onBump: () => { if (!G.econ.findPenny('village_tally', 'One of the tally marks is a penny pushed into the plaster. You prise it out.')) say('tally marks', 'Crayon tally marks in groups of five, all over the wall. There\'s a little round hole where a penny was.'); } }),
      thing('drawing', 6, 0, '▫', '#e0c070', 'a drawing', 'A crayon drawing of a girl with a net, and the moon in the net.', { verb: null }),
      thing('idajar', 24, 2, '◊', '#ffd27a', "Ida's jar", 'A big jar on the shelf, with a crayon label.', { verb: () => (G.flag('idaJarSeen') ? 'look' : 'look in'), onBump: idaJarBump,
        light: { radius: 2, color: '#ffd27a', intensity: 0.5, flicker: 0.2 } }),
      thing('netrack', 2, 8, 'Ψ', '#c0b8a0', 'broken nets', 'A pile of broken nets, each with a label: "too small", "too slow", "ate by a goose".', { verb: null }),
      candle('ida_candle', 13, 3),
    ],
  });

  // --- the smithy: the forge and bellows (Mags' ring), the coal heap (a hiding spot), the orders slate ---
  function bellowsBump(e, z) {
    const forge = z.find('forge');
    if (forge) { forge.light = W.light({ radius: 9, color: '#ffb070', intensity: 1.8, flicker: 0.3 }); forge._flare = 2.5; z.invalidate(); }
    const first = !z.data.ringShown && !G.has('mags_ring') && !G.flag('magsRingBack');
    console.log('[home_smith] bellows pumped' + (first ? '; ring shows in the ash' : ''));
    if (first) {
      z.data.ringShown = true;
      const spec = SMITH_RING; if (!z.find(spec.id)) z.spawn(spec);
      return say('the bellows', 'You lean on the bellows. The forge roars up white, and for a moment you can see right into the back of it.\n\nSomething small and shiny is lying in the ash at the edge of the fire.');
    }
    W.log('You pump the bellows. The forge roars, then settles down again.', 'muted');
  }
  // the forge's coals (32-gear.md, ability `heatproof`): only something heatproof lets you take one
  function forgeBump(e, z) {
    if (!G.hasAbility('heatproof')) return W.logOnce('forge:hot', 'The coals are red hot. Even holding a hand out near them makes your fingers sting.', 'muted');
    if (G.has('livecoal')) return W.logOnce('forge:have', 'You already have a coal from here, glowing away in your hands.', 'muted');
    G.give('livecoal');
    const hands = G.equipped('hands');
    console.log('[home_smith] took a live coal from the forge (wearing ' + (hands && hands.id) + ')');
    W.log('You pick a live coal out of the edge of the forge in ' + (hands ? hands.name.replace(/^a pair of /, 'the ') : 'your hands') + '. It glows red, and you can\'t feel it at all.', 'c-acc');
  }
  // Brannoch's old gloves (32-gear.md, ability `quickhands`): on the hook by the door, for regulars
  const smithBought = () => Object.keys(G.flag('shop_brannoch') || {}).length;
  function glovesBump(e, z) {
    if (G.flag('gotSmithGloves')) return W.logOnce('gloves', 'An empty hook, and a tag that says FOR REGULARS.', 'muted');
    if (smithBought() < 2) return W.logOnce('gloves', 'A pair of big leather gloves on a hook by the door, with a tag on them: NOT FOR SALE. FOR REGULARS.', 'muted');
    G.setFlag('gotSmithGloves'); G.give('smithgloves');
    console.log('[home_smith] smithgloves taken from the hook (bought from Brannoch:', smithBought() + ')');
    G.ui.dialog([{ who: '', text: 'The tag on the gloves says FOR REGULARS. Brannoch has sold you ' + smithBought() + ' things, so you take them.' }]);
  }
  const SMITH_RING = { kind: 'pickup', id: 'mags_ring', x: 14, y: 2, item: 'mags_ring', when: () => !!G.zoneData('home_smith').ringShown,
    text: 'A silver ring with a green stone, in the ash at the edge of the forge. It\'s still warm.' };
  interior('brannoch', {
    name: 'the smithy',
    map: room(36, 14, { x: 18, y: 13 }),
    entities: [
      thing('forge', 15, 1, '▓', '#ff8a40', 'the forge', 'The forge, full of red coals. The back of it is too dark to see into.', { onBump: forgeBump,
        verb: () => (G.hasAbility('heatproof') && !G.has('livecoal') ? 'take a coal' : null),
        sprite: ['▄▄▄▄▄▄', '█▓▓▓▓█', '▀▀▀▀▀▀'], spriteAnchor: { x: 0, y: 0 }, footprint: true, spriteColor: (ch) => (ch === '▓' ? '#ff7a30' : '#5a4a44'),
        light: { radius: 4, color: '#ff8a40', intensity: 1.3, flicker: 0.25 },
        onTick: (e, dt, z) => { if (e._flare > 0 && (e._flare -= dt) <= 0) { e.light = W.light({ radius: 4, color: '#ff8a40', intensity: 1.3, flicker: 0.25 }); z.invalidate(); } } }),
      thing('bellows', 22, 2, '⌂', '#a07a50', 'the bellows', 'A big leather bellows on a frame, for blowing up the fire.', { verb: 'pump', onBump: bellowsBump }),
      SMITH_RING,
      thing('anvil_in', 17, 7, '╤', '#7a8088', 'the anvil', 'The big anvil, with a hammer lying on it that is still warm.', { verb: null }),
      thing('quench', 25, 7, '◘', '#5a6a7a', 'a quench barrel', 'A barrel of black water that hisses when you lean over it.', { verb: null }),
      thing('tools', 2, 2, '╫', '#8a8a90', 'a tool rack', 'Tongs, hammers, punches and files, every one hung in its place.', { verb: null, sprite: ['╫', '╫', '╫', '╫'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
      thing('hatchethead', 6, 9, '¬', '#9aa0a8', 'a hatchet head', 'A hatchet head roughed out of scrap, cracked down the middle. The tag on it says "NEEDS GOOD IRON."', { verb: null }),
      thing('swordblade', 10, 9, '╱', '#c0c8d0', 'a sword blade', 'A long sword blade with no grip, just a bare iron tang. The tag on it says "GRIP: HARD WOOD. WON\'T SLIP."', { verb: null }),
      { kind: 'sign', id: 'smith_slate', x: 8, y: 0, name: 'a slate', desc: 'A slate on the wall, with chalk on it.',
        text: 'ORDERS\n\nPoker - done.\nApron - done.\nHatchet - waiting on good iron (a bar of it).\nSword - waiting on hard wood for the grip.\nPickaxe - when there\'s call for it.\n\n(At the bottom, in different chalk: "MAGS RING?? - not here")' },
      thing('glovehook', 22, 13, '¶', '#9a7a5a', 'a hook by the door', () => (G.flag('gotSmithGloves') ? 'An empty hook, with a tag on it that says FOR REGULARS.' : 'A pair of big leather gloves hanging on a hook by the door, with a tag on them.'),
        { onBump: glovesBump, verb: () => (G.flag('gotSmithGloves') ? null : smithBought() >= 2 ? 'take the gloves' : 'look') }),
      hideSpot('coal', { x: 30, y: 10, glyph: '▄', color: '#3a3a40', name: 'a heap of coal', desc: 'A heap of coal, taller than a person, slumped against the wall.', sprite: [' ▄▄ ', '████'], spriteAnchor: { x: 1, y: 0 }, footprint: true }),
    ],
  });

  // --- the apothecary: shelves of jars, the ring box, the burnt recipe book, a large wet dog ---
  interior('mags', {
    name: "Mags' apothecary",
    map: room(32, 14, { x: 16, y: 0 }),
    entities: [
      thing('shelf1', 2, 11, '▥', '#7a9a7a', 'shelves of jars', 'Jars of things pickled in other things: eyes of newt (really olives), frog legs, and one labelled "DO NOT OPEN UNTIL WEDNESDAY".', { verb: null, sprite: ['▥▥▥▥▥▥▥▥'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
      thing('shelf2', 21, 11, '▥', '#9a7a9a', 'shelves of jars', 'Dried mushrooms, river weed in brine, and a big jar of buttons.', { verb: null, sprite: ['▥▥▥▥▥▥▥▥'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
      thing('herbs', 5, 3, '¥', '#6a9a5a', 'drying herbs', 'Bunches of herbs, mostly mint, hanging upside down from a beam.', { verb: null, sprite: ['¥ ¥ ¥ ¥'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
      thing('ringbox', 26, 3, '◦', '#c0d0c0', 'a ring box', () => (G.flag('magsRingBack') ? 'A little velvet box for one ring. It\'s empty, because the ring is on Mags\' finger again.' : 'A little velvet box for one ring. It\'s empty, and a note tucked in the lid says: "9th - BRANNOCH, for the clasp."'), { verb: null }),
      thing('sootring', 15, 7, '○', '#4a4440', 'a ring of soot', () => (G.flag('magsCauldron') ? 'A ring of soot on the floor, where a big black cauldron used to stand. You have the cauldron now.' : 'A big black cauldron, cold, in a ring of soot.'), { verb: null }),
      { kind: 'sign', id: 'mags_book', x: 9, y: 6, name: 'a burnt recipe book', desc: 'A recipe book, mostly burnt to charcoal.',
        text: 'Most of the pages are burnt. One is half left:\n\n"...two glowcaps to every river weed... up to warm, not hot... then stir, three seconds, four, five at most... bottle it while..."\n\nThe rest is soot.' },
      { kind: 'npc', id: 'dog', x: 6, y: 8, glyph: 'd', color: '#8a7a60', name: 'a large wet dog', desc: 'A large, sleepy dog, and it\'s wet, though it hasn\'t rained in a long time.',
        lines: () => [G.pick(['The dog thumps its tail twice and goes back to sleep.', 'The dog sniffs your jar, sneezes, and lies down again.', 'The dog is damp all over, and the ceiling isn\'t leaking.'])] },
      candle('mags_candle', 28, 8),
    ],
  });

  // --- Tobble's shack: the trophy wall of tall tales, a hammock, the tackle box ---
  interior('tobble', {
    name: "Tobble's shack",
    map: room(24, 10, { x: 12, y: 0 }),
    entities: [
      { kind: 'sign', id: 'trophy1', x: 4, y: 9, name: 'a plaque', desc: 'A plaque on the wall, under a stuffed fish.', text: 'THE ONE THAT CAUGHT ME BACK\n\n(The fish above it is about the size of a shoe.)' },
      { kind: 'sign', id: 'trophy2', x: 11, y: 9, name: 'a plaque', desc: 'A plaque on the wall, under nothing at all.', text: 'THE MOON\n\n(returned)' },
      { kind: 'sign', id: 'trophy3', x: 18, y: 9, name: 'a plaque', desc: 'A plaque on the wall, under a boot.', text: 'A BOOT. LEFT FOOT.\n\nThe right one is out there somewhere. Ask at the notice board.' },
      // the fourth plaque, bought for 40 fish (Tobble's tackle, js/content/economy.js)
      { kind: 'sign', id: 'trophy4', x: 21, y: 9, name: 'a new plaque', desc: 'A shiny new plaque on the wall, under nothing at all.', text: 'THE ONE THAT GOT AWAY\n\n(It was THIS big.)', when: () => !!(G.flag('shop_tobble') || {}).plaque },
      thing('hammock', 3, 3, '═', '#a09070', 'a hammock', 'A hammock made from an old fishing net, with a Tobble-shaped sag in it.', { verb: null, sprite: ['╘═══╛'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
      thing('stove_t', 20, 2, '▣', '#5a5a60', 'a little stove', 'A pot-bellied stove with a kettle on it, and the kettle is full of fish soup.', { verb: null, light: { radius: 3, color: '#ff9050', intensity: 0.7, flicker: 0.2 } }),
      thing('nets_t', 2, 7, '▒', '#8a8a70', 'nets', 'Nets, hung up to dry. They have been drying for years.', { verb: null }),
      { kind: 'chest', id: 'tacklebox', x: 16, y: 6, name: 'a tackle box', fireflies: 20, text: 'You open the tackle box: hooks, floats, a bit of cheese, and some fireflies Tobble was keeping as bait.', emptyText: 'Hooks, floats and a bit of cheese.' },
    ],
  });

  // --- the twins' house: everything in pairs; the beds (a hiding spot); the wall chart of who got found ---
  interior('twins', {
    name: "the twins' house",
    map: room(32, 14, { x: 16, y: 13 }, [[13, 5, ['rrrrrr', 'rrrrrr', 'rrrrrr']]]),
    entities: [
      hideSpot('beds', { x: 3, y: 2, glyph: '▄', color: '#9ad1c0', name: 'two beds', desc: 'Two beds that are exactly alike, except that Pim makes his with the blanket inside out.', sprite: ['▄▄▄ ▄▄▄', '███ ███'], spriteAnchor: { x: 0, y: 0 }, footprint: true,
        spriteColor: (ch, i) => (i < 3 ? '#5a9a88' : '#8a9a58') }),
      thing('chairs2', 23, 3, '╥', '#8a6a4a', 'two chairs', 'Two chairs, exactly the same height, because the twins measured.', { verb: null, sprite: ['╥ ╥'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
      thing('cups2', 24, 6, '∪', '#c0c8d0', 'two cups', 'Two cups on a little table, labelled NIM and PIM, and both are half full of milk.', { verb: null }),
      // their beetle jar: its lid (the pin lid, docs/wiki/33-items-v2.md 3 "jar") is yours once you have won hide and seek
      thing('beetlejar', 27, 6, '◙', '#c0b8a0', 'a beetle jar', () => (G.flag('gotPinLid') ? 'A jam jar for beetles, with a sock over the top where the lid was.' : 'A jam jar for catching beetles, with holes punched in the lid. It\'s empty.'),
        { verb: () => (G.flag('gotPinLid') ? null : 'look'), onBump: beetleJarBump }),
      thing('boots2', 5, 12, '∟', '#6a5040', 'two pairs of boots', 'Two identical pairs of boots by the door. Both are muddy on the left foot.', { verb: null, sprite: ['∟∟ ∟∟'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
      thing('painting2', 8, 0, '▫', '#d0c090', 'a painting', 'A painting of the twins, or possibly of one twin, twice.', { verb: null }),
      { kind: 'sign', id: 'twins_chart', x: 22, y: 0, name: 'a chart on the wall', desc: 'A chart on the wall, in two handwritings.',
        text: () => 'TIMES WE GOT FOUND\n\nNim: ' + (G.count('twinsFound_nim') ? '|'.repeat(Math.min(20, G.count('twinsFound_nim'))) : 'never') + '\nPim: ' + (G.count('twinsFound_pim') ? '|'.repeat(Math.min(20, G.count('twinsFound_pim'))) : 'never') + '\n\nBEST SPOTS: secret' },
      candle('twins_candle_l', 2, 8), candle('twins_candle_r', 29, 8),
    ],
  });

  // --- the town hall: rows of benches, the podium and its curtain (a hiding spot), the old map ---
  interior('mayor', {
    name: 'the town hall',
    map: room(46, 18, { x: 23, y: 17 }, [
      [21, 5, ['kkkkk', 'kkkkk', 'kkkkk', 'kkkkk', 'kkkkk', 'kkkkk', 'kkkkk', 'kkkkk', 'kkkkk', 'kkkkk', 'kkkkk']],
      [6, 7, 'nnnnnnnnnnnnnn'], [26, 7, 'nnnnnnnnnnnnnn'], [6, 10, 'nnnnnnnnnnnnnn'], [26, 10, 'nnnnnnnnnnnnnn'], [6, 13, 'nnnnnnnnnnnnnn'], [26, 13, 'nnnnnnnnnnnnnn']]),
    entities: [
      thing('podium', 23, 3, '╦', '#a07a50', 'the podium', 'The podium, with a speech open on it at page 41 of 90.', { verb: null }),
      hideSpot('curtain', { x: 18, y: 1, glyph: '▓', color: '#8a2a3a', name: 'a velvet curtain', desc: 'A heavy red curtain behind the podium, long enough to reach the floor.', sprite: ['▓▓▓▓▓▓▓▓▓▓▓'], spriteAnchor: { x: 0, y: 0 }, footprint: true }),
      { kind: 'sign', id: 'hall_map', x: 6, y: 0, name: 'an old map of Hollowmere', desc: 'An old map of the village, framed.',
        text: 'An old map of Hollowmere, drawn by hand.\n\nEvery lamp post is marked with a little star: eight of them, one by every house.\n\nThere\'s a ninth star too, drawn smaller, up in the north-east corner, inside a ring of hedge. The label says "the garden".' },
      { kind: 'sign', id: 'speeches', x: 39, y: 3, name: 'a pile of speeches', desc: 'A tall pile of speeches, all by the mayor.',
        text: 'The titles on top:\n\n"On the Occasion of a Lamp Being Lit"\n"On the Occasion of Eight Lamps Being Lit"\n"On the Occasion of the Sun Returning (draft 14)"\n"On the Occasion of a Very Large Bird (in case)"' },
      thing('portrait1', 0, 5, '▫', '#d0b060', 'a portrait', 'A portrait of "Mayor Toll the First", wearing the same sash.', { verb: null }),
      thing('portrait2', 0, 10, '▫', '#d0b060', 'a portrait', 'A portrait of "Mayor Toll the Second", in the same sash, with a beard.', { verb: null }),
      thing('portrait3', 45, 5, '▫', '#d0b060', 'a portrait', 'A portrait of "Mayor Toll the Third", in the same sash, with a bigger beard.', { verb: null }),
      thing('portrait4', 45, 10, '▫', '#d0b060', 'a portrait', 'A space on the wall with a nail in it, labelled "Mayor Ambrose Toll (pending)".', { verb: null }),
      { kind: 'chest', id: 'lostproperty', x: 41, y: 15, name: 'the lost property box', fireflies: 25, text: 'The lost property box holds one glove, three umbrellas, a wooden duck, and a jar of fireflies somebody lost. Nobody has asked for any of it in years.', emptyText: 'One glove, three umbrellas and a wooden duck.',
        // for the reading glasses (js/content/realm/lich-gear.js): the box goes on having things in it after it's been opened, until each has been taken
        holds: (e) => [e.open ? '' : G.realm.inside({ fireflies: G.income.pay(e.fireflies) }), G.flag('gotDuck') ? '' : G.item('woodenduck').name, (G.state.flags.pennies || {}).village_lostproperty != null ? '' : G.item('penny').name, G.flag('gotKnitGloves') ? '' : 'a knitted glove'].filter(Boolean).join(', '),
        onBump: lostPropertyBump },
      candle('hall_candle_l', 12, 2), candle('hall_candle_r', 34, 2),
    ],
  });

  // The twins' beetle jar: they let you have its lid once you have found them both (flag twinsGlass).
  function beetleJarBump(e, z) {
    if (G.flag('gotPinLid')) return W.logOnce('beetlejar', 'A jam jar for beetles, with a sock over the top where the lid was.', 'muted');
    if (!G.flag('twinsGlass')) return G.ui.dialog([{ who: '', text: 'A jam jar for catching beetles, with holes punched in the lid. It\'s empty, and there\'s a label on it: NIM AND PIM\'S. NO TOUCHING.' }]);
    G.setFlag('gotPinLid'); G.give('pinlid'); keepInSatchel('pinlid');   // before the dialog (reload-safe)
    console.log('[village] the twins gave the pin lid off their beetle jar');
    G.ui.dialog([
      { who: '', text: 'A jam jar for catching beetles, with holes punched in the lid. Underneath NO TOUCHING, somebody has added in smaller letters: EXCEPT THE ONE WHO FOUND US.' },
      { who: '', text: 'You unscrew the lid. It would fit your firefly jar. Taped to the inside is a note in two handwritings: "IT\'S FOR BEETLES. BEETLES DON\'T MIND."' },
    ]);
  }

  // The odd glove on the bench and its other half in the lost property box (32-gear.md: knitgloves), and the
  // wooden duck in the same box. The box is an ordinary chest the first time (fireflies); the duck and the
  // glove are kept by flags, so a save that opened the box before they existed still finds them.
  function benchGloveBump(e, z) {
    if (G.flag('gotOddGlove')) return W.logOnce('bench2', 'A bench.', 'muted');
    G.setFlag('gotOddGlove'); G.give('oddglove');
    console.log('[village] took the odd glove from the bench in the square');
    W.log('You pick up the glove. It\'s blue, knitted, for a right hand, and nobody has come back for it.', 'c-acc');
  }
  function lostPropertyBump(e, z) {
    if (!e.open) W.kinds.chest.onBump(e, z);
    if (!G.flag('gotDuck')) {
      G.setFlag('gotDuck'); G.give('woodenduck');
      console.log('[home_mayor] took the wooden duck from the lost property box');
      W.log('You take the wooden duck. Nobody is going to ask for it.', 'c-acc');
    }
    // a penny in the box's corner (51-bosses-economy.md section 3; on any bump, so saves that opened it earlier get it too)
    G.econ.findPenny('village_lostproperty', 'In the corner of the box, under the umbrellas, there\'s a green penny with a hole in it. You take that too.');
    if (G.has('oddglove') && !G.flag('gotKnitGloves')) {
      G.setFlag('gotKnitGloves'); G.take('oddglove'); G.give('knitgloves');
      console.log('[home_mayor] the odd glove found its other half: knitgloves');
      return G.ui.dialog([{ who: '', text: 'The glove in the lost property box is green and knitted, for a left hand. It doesn\'t match the blue one from the bench, but they\'re the same size and stitched the same way, and together they make a pair.' }]);
    }
    if (G.flag('gotKnitGloves')) return W.logOnce('chest:lostproperty', 'Three umbrellas, and nothing else anybody would want.', 'muted');
    W.logOnce('chest:lostproperty', 'One green knitted glove for a left hand, three umbrellas, and nothing else.', 'muted');
  }

  // Going anywhere outside the village calls the twins' game off (they get bored); you hear about it
  // on the way back in.
  G.on('zone', (id) => {
    if (!vdata().hide || VILLAGE_AREA.has(id)) return;
    vdata().hide = null; vdata().hideCalledOff = true;
    console.log('[village] hide and seek called off: the player left for', id);
  });

  const ENTRIES = {
    house: { x: BLD.grandma.door[0], y: BLD.grandma.door[1] + 1 }, tower: doorstep(BLD.wen),
    well: { x: WELL.x + 2, y: WELL.y + 5 }, square: { x: 88, y: 50 },
    east: { x: MW - 4, y: 43 }, north: { x: 87, y: 3 }, west: { x: 3, y: 43 }, south: { x: 87, y: MH - 4 },
    belfry: { x: 131, y: 6 },   // at the foot of the ladder (belfry_ladder, 130,5)
  };
  for (const rid in HOME) ENTRIES[rid] = doorstep(BLD[rid]);

  G.registerZone({
    id: VZ, name: 'hollowmere', map: MAP, scale: 2,
    get ambient() { return villageAmbient(); },
    ambientColor: '#7f8fc4',
    spawn: ENTRIES.house,
    entries: ENTRIES,
    // fast travel (11-world-engine.md "World map"); board positions agreed across the pilot zones
    travel: { name: 'Hollowmere', x: 30, y: 9, at: 'square', links: ['forest', 'meadow', 'lake', 'hills'] },
    legend: Object.assign({
      '#': { tile: '#', opaque: false, name: 'a wall', color: ['#8d8577', '#867e71', '#958c7d'], desc: 'A stone wall that has kept the weather out for three hundred years.' },
      D: { tile: '.', name: 'a front door', glyph: '∏', color: '#8a6a40', desc: () => (dawn() ? 'A front door.' : 'A front door, shut for the night.') },
      w: { entity: { kind: 'window' }, tile: '#' },
      '.': { tile: '.', name: 'cobbles', glyphs: '..,.', color: ['#6a665e', '#625e56', '#706b62'], desc: 'Cobbles, worn smooth.' },
      v: { tile: ',', name: 'a vegetable patch', glyphs: '∴∴∵;', color: ['#5a8a45', '#6a9a50', '#4f7d3f'], desc: () => (dawn() ? 'Cabbages and leeks, in rows.' : 'Cabbages and leeks, asleep in rows.') },
      f: { tile: ',', name: 'a flowerbed', glyphs: "°'°`", color: ['#c87a9a', '#d8a050', '#a87ad0', '#d05a5a'], desc: () => (dawn() && G.sky.sunUp() ? 'Flowers, open in the sun.' : 'Flowers, closed up tight for the night.') },
      a: { tile: 'T', name: 'an apple tree', glyph: '♣', color: ['#4a7a3a', '#558a42', '#427034'], opaque: false, desc: 'An apple tree with small, hard apples.' },
      g: { tile: ',', name: 'an overgrown garden', glyphs: ',"\'', color: ['#4a6a3a', '#557a44'], desc: 'A garden gone wild with roses, nettles and long grass.' },
      b: { tile: '_', name: 'the tower floor', color: ['#6a5a48', '#5e5040'], desc: 'Old boards, white with pigeon droppings.' },
      // the well's stone rim: double-line box glyphs, which nothing else in the game uses
      '1': { tile: '^', name: 'the well', glyph: '╔', color: '#8a8a94', desc: 'The stone rim of the well.', onBump: (z) => wellBump(z) },
      '2': { tile: '^', name: 'the well', glyph: '╗', color: '#8a8a94', desc: 'The stone rim of the well.', onBump: (z) => wellBump(z) },
      '3': { tile: '^', name: 'the well', glyph: '╚', color: '#8a8a94', desc: 'The stone rim of the well.', onBump: (z) => wellBump(z) },
      '4': { tile: '^', name: 'the well', glyph: '╝', color: '#8a8a94', desc: 'The stone rim of the well.', onBump: (z) => wellBump(z) },
      'h': { tile: '^', name: 'the well', glyph: '═', color: '#8a8a94', desc: 'The stone rim of the well.', onBump: (z) => wellBump(z) },
      'j': { tile: '^', name: 'the well', glyph: '║', color: '#8a8a94', desc: 'The stone rim of the well.', onBump: (z) => wellBump(z) },
      O: { tile: '^', name: 'the well', glyph: '≈', color: '#2a3a5a', desc: 'Dark water, a long way down.', onBump: (z) => wellBump(z) },
      '=': { tile: '=', name: 'a little dock', desc: 'Tobble\'s little dock, which is falling apart.' },
      P: { tile: ',', name: 'a little island', glyphs: ',\'",', color: ['#557a44', '#4a6a3a'], desc: 'A hump of grass in the middle of the pond. A heron has walked all over it.' },
      R: { tile: '^', low: true, name: 'a reed bed', glyphs: '¦¦╽¦', color: ['#8a9a5a', '#7a8a4e', '#9aa868'], bg: ['#1c3444', '#1a3040'],
        desc: 'Tall reeds standing in deep, sticky mud. You can\'t wade through them, and they\'re too thick to swim.',
        onBump: () => W.logOnce('reeds', 'The reeds are packed tight and the mud under them is deep. You\'d sink in up to your middle.', 'muted') },
    }, VLEG),
    entities: ENTITIES,
    onEnter(z) {
      G.discover('n_hollowmere');
      G.state.counters.lamps = lampsLit();
      // deaths in the village wake you in grandma's armchair (the house is the safe zone)
      toArmchair();
      if (G.flag('statueLit')) { const s = z.find('statue'); if (s) lightStatue(s); }
      if (vdata().hideCalledOff) { vdata().hideCalledOff = false; W.log('The twins got bored of hiding while you were away, and went home.', 'muted'); }
      if (!G.flag('villageIntro')) {
        G.setFlag('villageIntro');
        W.log('You\'re in Hollowmere. The whole village is asleep, and every lamp post is dark.', 'c-acc');
        W.log('There is a lamp post just across the road, outside a house that smells of bread.', 'muted');
      }
      console.log('[village] enter; lamps', G.count('lamps'), 'wellThrown', G.count('wellThrown'));
    },
    onTick(z) { giggle(z); },
  });

  // ======================================================================
  // OBSERVATORY (interior): Old Wen, the lens, the telescope and the reveal
  // ======================================================================
  const WEN_FRAGS = [
    'Long ago, before the clock stopped, your grandpa and I climbed the mountain, south past the hills. There was a bird up there, a very large one. It was asleep then.',
    'Nightjars are dusk birds, and they sing when the light goes. This one, I think, wanted the dusk to last forever, so one evening it ate the sun.',
    'The fireflies are crumbs, little bits of sun that spill out of its beak while it sleeps. That\'s why they come to your jar. They\'re trying to get home, and the jar smells like home, I suppose. It was your grandpa\'s.',
    'Your grandpa sang it to sleep, the last time. He had a terrible voice, and it worked anyway. He always said it was the notes that did it.',
    'When it swallowed the sun, pieces broke off and fell all over the valley. The biggest, greediest creatures in the old dark places will have gobbled them up. Bring me three. The telescope needs to know what to look for.',
  ];
  // Old Wen's odds and ends (docs/wiki/33-items-v2.md 4b): two verb items, once she has her lens back and fitted
  G.registerShop({
    id: 'wen', who: 'Old Wen',
    greet: () => G.pick([
      'Odds and ends. An astronomer collects a lot of things for looking at other things with.',
      'Most of this is for the telescope. Some of it is for the cat, and there is no cat.',
      'Have a look. Don\'t touch the charts. Well, touch them, but don\'t fold them.',
    ]),
    poor: () => 'Oh, dear, that isn\'t enough. Come back when your jar is brighter.',
    thanks: () => G.pick(['There you are.', 'Look after it. It\'s older than you are.', 'Hm. Good.']),
    bye: 'Wen goes back to her charts.',
    items: [
      { id: 'mirror', price: 900, once: true, if: () => G.flag('lensFitted'), line: 'For bouncing starlight into the eyepiece. Mind you don\'t blind anyone.' },
      { id: 'hourglass', price: 600, once: true, if: () => G.flag('lensFitted'),
        line: 'The sand ran out years ago. Most of it is on my floor. It wants very fine sand, much finer than road grit, if you ever want it to work again.' },
    ],
  });
  const WEN_SHOP = { label: 'look at her odds and ends', fn: () => G.openShop('wen') };
  const WEN_BYE = { label: 'thanks', fn: () => {} };
  function wenTalk() {
    G.meet('wen'); G.discover('n_wen');
    const fitLens = (when) => {
      G.setFlag('lensFitted'); // set before the dialog (reload-safe)
      G.emit('item', 'lens', 0);
      console.log('[village] Wen fitted the lens' + when + '; light', G.stats().light);
    };
    // her spare goggles (32-gear.md, ability `reveal`) come with the lens: given before the dialog (reload-safe)
    const GOGGLES_LINE = { who: 'Old Wen', text: 'And take these. They\'re my spare goggles, for finding faint stars. Put them on and look where your light falls, and anything that\'s hiding there will stand out.' };
    const giveGoggles = () => {
      if (G.flag('wenGoggles')) return [];
      G.setFlag('wenGoggles'); G.give('goggles');
      console.log('[village] Wen gave her spare goggles');
      return [Object.assign({}, GOGGLES_LINE)];   // a copy: the caller may add to its text
    };
    if (dawn() && G.has('lens') && !G.flag('lensFitted')) {
      // the lens can still be fitted after dawn (the woods need light 6 by day too)
      fitLens(' after dawn');
      return G.ui.dialog([
        { who: 'Old Wen', text: 'Is that my lens? Give me the lantern. Hold still. A twist here, a little polish... there.' },
        { who: 'Old Wen', text: 'That\'s bright enough to get into the woods.' },
      ].concat(giveGoggles()));
    }
    if (G.flag('lensFitted') && !G.flag('wenGoggles')) return G.ui.dialog([{ who: 'Old Wen', text: 'Oh, I nearly forgot. I meant to give you something when I fitted that lens.' }].concat(giveGoggles()));
    if (dawn()) return say('Old Wen', G.sky.sunUp() ? 'I\'ve been looking at the sun all morning. You\'re not supposed to do that. Look at it! LOOK at it. Oh, I\'ve missed it.' : 'Ordinary stars, and they\'re in the right places. I checked every one. The sun will be up in the morning, and I\'ll be looking at it.', G.flag('lensFitted') ? [WEN_SHOP, WEN_BYE] : undefined);
    // The whole story in one sitting (a playtester found talking to her five times awkward), told
    // straight after she fits the lens. Afterwards she gives a short reminder and offers to tell it again.
    const held = G.qty('sunshard'); // only shards you carry can go in the cradles
    const shardTip = held ? '\n\nYou have ' + held + ' with you. Put ' + (held === 1 ? 'it' : 'them') + ' in the cradles on the telescope.' : '';
    const storyLines = () => WEN_FRAGS.map((t, k) => ({ who: 'Old Wen', text: t + (k === WEN_FRAGS.length - 1 ? shardTip : '') }));
    const story = () => G.ui.dialog(storyLines());
    const storyDue = () => G.count('wenFrag') < WEN_FRAGS.length && !G.flag('summitOpen');
    const markStoryTold = () => {
      G.state.counters.wenFrag = WEN_FRAGS.length; G.discover('n_nightjar_frag'); // set before the dialog (reload-safe)
      console.log('[village] Wen tells the whole story');
    };
    // fitting the lens, then (if she hasn't told it yet) the story, all in one conversation
    const fitAndTell = (before) => {
      fitLens('');
      const lines = before.concat([
        { who: 'Old Wen', text: 'Give me the lantern. Hold still. A twist here... a little polish... there.\n\n(Your lantern\'s light jumps outward. Now you can see the far wall of the tower.)' },
        { who: 'Old Wen', text: 'Much better. You can see a good way now, far enough for the woods.' }]).concat(giveGoggles());
      if (storyDue()) { lines[lines.length - 1].text += ' Now sit down. I have some things to tell you about a bird.'; markStoryTold(); lines.push(...storyLines()); }
      return G.ui.dialog(lines);
    };
    if (!G.flag('wenMet')) {
      G.setFlag('wenMet');
      const intro = [
        { who: 'Old Wen', text: 'Oh! A visitor. And with that lantern. I know that lantern. You\'re his grandchild, aren\'t you. You have his jar.' },
        { who: 'Old Wen', text: 'I would show you the stars, but I can\'t. I dropped my lens down the well. Well, I say "dropped". Something took it. Something with a tongue.' },
      ];
      if (G.has('lens')) return fitAndTell(intro.concat([{ who: 'Old Wen', text: 'Wait. Is that my lens? You got it back already!' }]));
      return G.ui.dialog(intro.concat([
        { who: 'Old Wen', text: 'If you get it back, bring it to me. I can fit it to your lantern. You will see much further. Far enough for the woods, even. Nobody goes in the woods with a light that small.' },
        { who: 'Old Wen', text: 'Throw enough down the well and whatever is down there will complain. Then you go and have a word with it.' },
      ]));
    }
    if (G.has('lens') && !G.flag('lensFitted')) return fitAndTell([{ who: 'Old Wen', text: 'My lens! You went down there? Into the well? With the... oh, you did. You smell of toad.' }]);
    if (!G.flag('lensFitted')) return say('Old Wen', 'The lens is down the well. Throw enough in and something down there will complain. Then go and have a word with it. Mind the toad. I assume there\'s a toad.');
    if (G.flag('summitOpen')) return say('Old Wen', 'There it is. Sleeping on the summit, with the sun in its beak. The road starts in the hills, south of here, and runs off their far east end.'
      + '\n\nTake buns, potions and a scarf. It\'s windy up there, and the wind eats light.\n\nAnd your grandpa sang. Remember that, and remember it was the notes that did it.', [WEN_SHOP, WEN_BYE]);
    if (storyDue()) { markStoryTold(); return story(); }
    G.ui.say('Old Wen', 'Put three pieces of the sun in the cradles on the telescope. Then we\'ll see what we\'re dealing with.' + shardTip,
      [{ label: 'tell me the story again', fn: story }, WEN_SHOP, WEN_BYE]);
  }
  N('n_nightjar_frag', 'creatures', 'a very large bird',
    'Old Wen says your grandpa climbed the mountain once and found a very large bird up there, asleep.\n\nShe takes her spectacles off and cleans them for a long time when she talks about it.');

  // ---- telescope + the reveal ----
  const LOOKS = [
    'You see a few stars. Most of them have gone out.',
    'You think you\'ve found the moon, but it\'s a smudge on the lens. There hasn\'t been a moon for a while.',
    'There\'s a single star, faint and far away.',
    'You look at the mountain to the south. You can only tell it\'s there because there are no stars where it is.',
    'There\'s nothing but dark sky.',
    'The stars over the mountain slowly dim and brighten, as if something out there is breathing.',
  ];
  function telescopeBump(e, z) {
    G.discover('n_telescope');
    const placed = G.count('shardsPlaced');
    const text = placed >= 3 ? 'The telescope, three sun shards glowing in its cradles. It\'s pointed at the summit.'
      : placed ? 'On the telescope, ' + placed + ' of the three cradles glow. The eyepiece feels warm.'
        : 'Old Wen\'s telescope, dusty brass and as long as a canoe. Around the eyepiece are three little empty cradles, each shaped to hold something small and warm.';
    const choices = [{ label: 'look through it', fn: () => look(z) }];
    if (placed < 3 && G.has('sunshard')) choices.push({ label: 'place a sun shard', fn: () => placeShard(z) });
    choices.push({ label: 'step back', fn: () => {} });
    G.ui.say('the telescope', text, choices);
  }
  // Every look counts towards the wink, whatever the cradles hold: shards can't be taken back out,
  // so a wink that needed empty cradles was lost for good once a shard went in (playtest 2026-12-08).
  // Counts at or past 7 also cover old saves whose looks stopped counting when a shard went in.
  function look(z) {
    const placed = G.count('shardsPlaced');
    const c = G.addCount('telescopeLooks');
    if (c >= 7 && !G.flag('starWinked')) {
      G.setFlag('starWinked'); G.findSecret('obs_wink');
      console.log('[village] a star winked (look', c + ', shards placed', placed + ')');
      return say('the telescope', 'You look again. One faint star looks back at you, and winks.\n\nYou take your eye away from the eyepiece and put it back. The star is still again.');
    }
    if (placed >= 3) return reveal(z, true);
    if (placed > 0) return say('the telescope', placed === 1
      ? 'The glowing shard tugs the telescope south toward the mountain, all by itself. On the peak there is a patch of darker dark, shaped like something folded up, but one shard isn\'t enough to see it by.'
      : 'With two shards in, the telescope swings to the summit. There\'s a huge round shape up there, maybe feathered, with a thread of gold light leaking out of it. One more shard and you\'ll see it properly.');
    say('the telescope', LOOKS[(c - 1) % LOOKS.length]);
  }
  function placeShard(z) {
    if (!G.take('sunshard')) return;
    const n = G.addCount('shardsPlaced');
    G.setFlag('shardsPlaced', n);
    console.log('[village] shard placed; shardsPlaced', n);
    if (n >= 3) return reveal(z, false);
    say('the telescope', 'You set the sun shard into a cradle, where it clicks in and glows. The telescope creaks, swings a little to the south, and settles.\n\n(' + n + ' of 3.)');
  }

  // The Nightjar, asleep on the summit. Drawn in an overlay over the map (it is the first time the
  // player sees it whole), while a dialog narrates underneath (the world is frozen meanwhile).
  const NIGHTJAR = [
    '      .             *                .                 .        *     ',
    '  *          .               .               *                        ',
    '                       _.--~~~~~~~~~~~~--._              .            ',
    '         .          .-~                    ~-.                        ',
    '                  .\'                          \'.           *          ',
    '     *           /     ._____.      ._____.     \\                     ',
    '                |       \'---\'   /\\   \'---\'       |       .           ',
    '                |              (  )              |                    ',
    '        .        \\              \\/  :           /                     ',
    '                  \'.           .: :. :        .\'           .          ',
    '            _.-~~~~~\'-..__    : .:: .  __..-\'~~~~~-._                 ',
    '         .-\'  ,\'  ,\'  ,\'  \'~~--.. ..--~~\'  \',  \',  \',  \'-.             ',
    '       .\'  ,\'  ,\'  ,\'  ,\'   ,\'  ::  \',   \',  \',  \',  \',  \'.           ',
    '      /__,\'__,\'__,\'__,\'____,\'___::___\',____\',__\',__\',__\',__\\          ',
    '                     /\\      /\\  ::  /\\      /\\                       ',
    '            /\\      /  \\    /  \\ :: /  \\    /  \\       /\\             ',
    '     ______/  \\____/    \\__/    \\  /    \\__/    \\_____/  \\______      ',
    '    /                             \\/                             \\    ',
  ];
  function nightjarHtml() {
    // glow: the thread of gold leaking from the beak; stars dim; the bird a deep night blue
    return NIGHTJAR.map((row, y) => Array.from(row).map((ch, x) => {
      const e = G.esc(ch);
      if (ch === ' ') return ' ';
      const beak = x >= 30 && x <= 44 && y >= 6 && y <= 15;
      if (beak && (ch === ':' || ch === '.')) return '<span style="color:#ffd24a;text-shadow:0 0 6px #ffb84a">' + e + '</span>';
      if (y <= 1 || (y < 11 && (x < 14 || x > 52))) return '<span style="color:#6a6a80">' + e + '</span>';
      if (y >= 14) return '<span style="color:#4a4a5a">' + e + '</span>';
      return '<span style="color:#7a86c0">' + e + '</span>';
    }).join('')).join('\n');
  }
  function showOverlay() {
    const tab = G.ui.tabs.outside && G.ui.tabs.outside._el;
    if (!tab) return null;
    let ov = tab.querySelector('.nj-overlay');
    if (ov) ov.remove();
    tab.style.position = 'relative';
    ov = G.ui.el('div', { class: 'nj-overlay' });
    ov.style.cssText = 'position:absolute;left:0;top:0;right:0;min-height:100%;background:#020205;z-index:35;display:flex;flex-direction:column;align-items:center;padding-top:18px;transition:opacity 2.5s;opacity:0;';
    const pre = G.ui.el('pre', {}, nightjarHtml());
    pre.style.cssText = 'line-height:1.1;';
    const cap = G.ui.el('div', { class: 'muted' }, 'through the telescope: the summit');
    cap.style.cssText = 'margin-top:10px;';
    ov.append(pre, cap);
    tab.appendChild(ov);
    requestAnimationFrame(() => { ov.style.opacity = '1'; });
    return ov;
  }
  function reveal(z, again) {
    // after dawn the night-time picture would be wrong: no overlay, just what is there now
    if (again && dawn()) return say('the telescope', G.flag('endingFight')
      ? 'The summit. Where the Nightjar slept there\'s an empty hollow, and a bird of ordinary size sitting on a rock.'
      : 'The Nightjar is still up on the summit, asleep. Its beak is empty.');
    const ov = showOverlay();
    const close = () => { if (ov) ov.remove(); };
    if (again) return G.ui.dialog([{ who: 'the telescope', text: 'It\'s still there, asleep on the summit, with the sun leaking out of its beak in a thin gold thread. The stars dim when it breathes in.' }], null, close);
    G.setFlag('summitOpen');
    G.discover('n_nightjar');
    console.log('[village] REVEAL: the Nightjar; summitOpen');
    G.ui.dialog([
      { who: '', text: 'The third shard clicks into place and all three blaze up at once. The telescope swings south by itself, creaking, and stops dead on the summit.' },
      { who: '', text: 'You look.' },
      { who: '', text: 'It\'s a bird, the biggest thing you have ever seen. It\'s asleep, curled over the top of the mountain, and its feathers are the colour of the night.\n\nA thin thread of gold leaks from its beak.' },
      { who: 'Old Wen', text: '...That\'s the Nightjar.\n\nThere it is, and there\'s our sun, in there.' },
      { who: 'Old Wen', text: 'I\'ve seen the road it sleeps at the end of. You go south into the hills, then east, over the rope bridge across the gorge, and the road starts on the far side and goes up into the cloud.\n\nTake everything you have. Take buns.' },
    ], null, () => { close(); W.log('The summit road starts in the hills: east, over the rope bridge across the gorge.', 'c-ff'); G.ui.toast('The summit road: the hills, then east over the rope bridge.'); });
  }

  function deskBump() {
    if (G.flag('wenLetters')) return say("Wen's desk", 'Star charts, three cold teacups, and grandpa\'s letters, tied back up with string.');
    if (!G.flag('deskSeen')) { G.setFlag('deskSeen'); return say("Wen's desk", 'A desk buried in star charts and cold tea. One drawer is open a crack.'); }
    G.setFlag('wenLetters'); G.findSecret('obs_letters'); G.discover('n_wenletters');
    console.log('[village] found grandpa\'s letters');
    G.ui.dialog([
      { who: "Wen's desk", text: 'You open the drawer. Inside is a bundle of letters tied with string, in grandpa\'s handwriting.' },
      { who: 'a letter', text: '"...we have to go up, Wen. Someone has to sing to it. I can hold a tune, mostly..."' },
      { who: 'a letter', text: '"...it worked. It is asleep and the sun is out. I left the notes where they would be safe. Seven of them. I hid them all over the place, like a sensible person..."' },
      { who: 'a letter', text: '"...if it ever wakes up hungry again, I hope somebody finds them. Look after the jar."' },
    ]);
  }

  G.registerZone({
    id: 'observatory', name: 'the observatory', scale: 2, music: ['observatory', 'indoors', 'hollowmere'],
    get ambient() { return dawn() ? 1 : 0.04; },
    ambientColor: '#8a90c8',
    spawn: { x: 21, y: 21 },
    entries: { door: { x: 21, y: 21 } },
    // a round stone room under the dome (scale 2): the telescope in the middle pointing up through the
    // slot, Wen's desk, cot and candle on the west side, her charts and the cushion on the east
    map: (() => {
      const K = G.mapkit.grid(44, 24, ' ', 1);
      K.disc(21.5, 11.5, 21.5, 11.5, '#');
      K.disc(21.5, 11.5, 19.5, 10, '_');
      K.rect(20, 22, 22, 23, '#'); K.set(21, 23, '+'); K.set(20, 22, '_'); K.set(21, 22, '_'); K.set(22, 22, '_');
      K.rect(19, 1, 24, 1, 's'); // the slot in the dome
      return K.rows();
    })(),
    legend: {
      '#': { tile: '#', name: 'the tower wall', color: ['#7a7468', '#706a60'], desc: 'Thick round stone walls.' },
      s: { tile: '#', name: 'the slot in the dome', glyph: '▒', color: '#3a4060', desc: 'A slot in the dome, open to the sky.' },
      '+': { tile: '_', glyph: '+', color: '#9a8aa8', name: 'the tower door' },
    },
    entities: [
      { kind: 'thing', id: 'telescope', x: 19, y: 8, glyph: '◫', color: '#d0a850', name: 'the telescope', desc: 'A brass telescope as long as a canoe, pointing up through a slot in the dome.', onBump: telescopeBump, verb: 'look through',
        sprite: ['     ╱╱', '    ╱╱ ', '   ╱╱  ', '  ██   ', ' ▟██▙  ', ' ╨  ╨  '], spriteAnchor: { x: 2, y: 3 }, footprint: true,
        spriteColor: (ch) => (ch === '╨' ? '#7a6a50' : ch === '╱' ? '#c8a048' : null) },
      { kind: 'npc', id: 'wen', x: 26, y: 12, glyph: '☻', color: '#c0c8f0', name: 'Old Wen', desc: 'Old Wen, tiny and old, with round spectacles and a little brass spyglass.', talk: wenTalk,
        sprite: ['☻═', '▲ '], spriteAnchor: { x: 0, y: 0 }, footprint: true, spriteColor: (ch) => (ch === '═' ? '#d0a850' : ch === '▲' ? '#4a5a8a' : null),
        when: () => awake('wen') },
      { kind: 'thing', id: 'candle', x: 7, y: 9, glyph: '♁', color: '#ffd27a', name: 'a candle', desc: 'A candle in a saucer. It has been burning for a long time and has barely gone down.',
        light: { radius: 5, color: '#ffc070', intensity: 0.9, flicker: 0.18 } },
      { kind: 'thing', id: 'desk', x: 5, y: 11, glyph: '▤', color: '#8a6a4a', name: "Wen's desk", desc: 'A desk buried in star charts.', onBump: deskBump, verb: 'search',
        sprite: ['▤▤▤'], spriteAnchor: { x: 0, y: 0 }, footprint: true },
      { kind: 'thing', id: 'charts', x: 35, y: 9, glyph: '%', color: '#a0a8c0', name: 'star charts', desc: 'Star charts with most of the stars crossed out, one by one, with dates.',
        sprite: ['%%', '%%'], spriteAnchor: { x: 0, y: 0 }, footprint: true },
      { kind: 'thing', id: 'cushion', x: 33, y: 15, glyph: '◒', color: '#a05a5a', name: 'a cushion', desc: 'A cushion with a cat-shaped dent in it. There hasn\'t been a cat for years.' },
      { kind: 'thing', id: 'cot', x: 6, y: 15, glyph: '=', color: '#7a7a90', name: "Wen's cot", desc: 'A narrow cot that Wen sleeps on sometimes.', sprite: ['▄▄▄▄'], spriteAnchor: { x: 0, y: 0 }, footprint: true },
      { kind: 'exit', id: 'tower_out', x: 21, y: 23, glyph: '+', color: '#9a8aa8', name: 'the tower door', desc: 'Back out to the village.', to: 'village', at: 'tower' },
    ],
    onEnter(z) {
      G.discover('n_observatory');
      toArmchair();
    },
  });
})();
