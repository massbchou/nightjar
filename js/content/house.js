// HOUSE: grandma's house, zone `house`, scale 2. The first top-down zone (see docs/wiki/20-world.md).
// The attic door calls G.enterZone('house') with no position, so `spawn` is next to the stairs.
// Entries: stairs (from the attic; also the spawn), door (from the village).
// Respawn: the house, the village, its houses and the observatory send deaths here, to the cell beside
// grandma's armchair (ARMCHAIR below; the zone's `respawn`, which js/content/village.js reads).
// Secrets: house_trapdoor (lift the rug), house_sleeptalk (bump grandma 10 times).
// Post-dawn: grandma wakes and gives grandmas_locket.
// Gear (docs/wiki/32-gear.md): slippers (under Biscuit; lighting the hearth moves her to the fire), colander
// (on the pantry dresser: push the step stool next to it), a `secret` floorboard in the hall (Wen's goggles),
// grandpa's umbrella (the hall stand; ability `brolly`), grandpa's sketch of the wood (the stuck cookbook).
(function () {
  const W = G.world;

  G.registerItem({ id: 'grandmas_locket', name: "grandma's locket", slot: 'charm', stats: { regen: 2, hp: 50 },
    desc: 'A little silver locket. Inside is a tiny painting of grandpa, holding a jar and grinning. It\'s warm.' });
  // found gear (docs/wiki/32-gear.md): the slippers are under the cat until the fire is lit; the colander
  // is on top of the pantry dresser, reached by pushing the step stool over to it
  G.registerItem({ id: 'slippers', name: 'your slippers', slot: 'feet', ability: 'quiet', color: '#c8a8d8',
    does: 'things notice you later, because you hardly make a sound',
    desc: 'Your own slippers, still warm from the cat. They\'re so soft that you hardly make a sound in them, and things notice you later.' });
  G.registerItem({ id: 'colander', name: 'a colander', slot: 'head', stats: { def: 2 }, color: '#c0c4cc',
    desc: 'Grandma\'s old colander. It fits on your head, and the holes let your ears out.' });
  // more to find (32-gear.md "Item rework"): grandpa's umbrella in the hall stand (since items v2 an other-hand
  // piece, docs/wiki/33-items-v2.md 3 "other hand", no attack), and grandpa's sketch of the wood pressed in the
  // stuck cookbook on the bookshelf (a page that points at two forest secrets)
  G.ABILITIES.brolly = 'anything falling on you from above does G.FALL_BROLLY of its harm: content multiplies by G.fallScale() (the Rook\'s stones, the King\'s clods, the Nightjar\'s notes); a well drip does none (js/content/well.js dripFall); and the wind catches it: a hills or summit gust shoves you a cell further unless you have `grip` (hills.js, summit.js)';
  G.registerItem({ id: 'umbrella', name: 'grandpa\'s umbrella', slot: 'offhand', ability: 'brolly', color: '#6a7a9a',
    does: 'anything that falls on you from above does half its harm, and drips do none; but a strong wind catches it',
    desc: 'Grandpa\'s big black umbrella, with a hooked handle. Anything that drops on you from above slides off it. It\'s a big umbrella, and the wind likes it.' });
  G.registerItem({ id: 'grandpasketch', name: 'grandpa\'s sketch of the wood', color: '#d8c8a0',
    desc: 'A page in grandpa\'s handwriting that was stuck inside the cookbook. It\'s a map of the Whispering Wood with notes on it:\n\n"Blue light, east of the trail: honest. Follow it. Orange lights: liars."\n\nAnd by a little hollow on the west side, a drawing of two big round eyes: "Doesn\'t blink, doesn\'t bite. Shy. Likes a firefly."' });

  G.registerCast({ id: 'grandma', name: 'Grandma', role: 'asleep in the armchair', order: 1,
    line: 'She slept through the entire end of the world, and says she was "resting her eyes".' });
  G.registerCast({ id: 'biscuit', name: 'Biscuit', role: 'a cat', order: 2,
    line: 'She didn\'t help, but she was warm.' });

  G.registerNote({ id: 'n_house', cat: 'places', title: "grandma's house",
    text: () => 'Grandma\'s downstairs smells of lavender, old books and ' + (G.flag('hearthLit') ? 'woodsmoke from the fire.' : 'a fire that went out a long time ago.') + '\n\nThe front door opens onto the village. The stairs go back up to the attic, where the [[n_jar]] lives.' });
  G.registerNote({ id: 'n_grandma', cat: 'people', title: 'grandma',
    text: () => (G.flag('dawn')
      ? 'She slept in her armchair, knitting in her lap, from the moment the clock stopped until the sun came back. She\'s awake now.'
      : 'She\'s asleep in her armchair with her knitting in her lap, and has been since the clock stopped.\n\nShe snores with a little whistle on every breath in.') });
  G.registerNote({ id: 'n_trapdoor', cat: 'things', title: 'the trapdoor',
    text: 'It was under the rug. Inside was a little cash box full of fireflies, and a note:\n\n*"IOU 25 fireflies. - your grandpa"*\n\nUnderneath, in grandma\'s handwriting: *"PAID. With interest. Keep them, sweetheart."*' });

  G.registerSecret('house_trapdoor', 'under the rug');
  G.registerSecret('house_sleeptalk', 'grandma talks in her sleep');

  const dawn = () => G.flag('dawn');

  // ---------- portraits (dialog; G.registerPortrait in js/core/ui.js) ----------
  // 'grandma' is the speaker name asleep and awake, so her asleep lines pass GRANDMA_ASLEEP as `art`.
  const GRANDMA_ASLEEP = [
    "     .-~~~~~~-.     z",
    "    (  ~~~~~~  )  z",
    "    |  (-) (-)  |",
    "    |     ^     |",
    "     \\   ---   /",
    "   .-'`-.___.-'`-.",
    "  / ~~~~ /\\ ~~~~  \\",
  ].join('\n');
  G.registerPortrait('grandma (asleep)', GRANDMA_ASLEEP);
  G.registerPortrait('grandma', [
    "     .-~~~~~~-.",
    "    (  ~~~~~~  )",
    "    |  (o)-(o)  |",
    "    |     ^     |",
    "     \\   \\_/   /",
    "   .-'`-.___.-'`-.",
    "  / ~~~~ /\\ ~~~~  \\",
  ].join('\n'));
  G.registerPortrait('Biscuit the cat', [
    "   /\\_______/\\",
    "  (   -   -   )",
    "  (     ^     )~~.",
    "   \\   ---   /   )",
    "   (_)-----(_)--'",
  ].join('\n'));

  // ---------- grandma ----------
  const SNORES = [
    "She's snoring. It's a reassuring snore.",
    'Grandma mumbles something about the price of eggs, then snores again.',
    'She\'s holding her knitting, a scarf she has been working on for nine years.',
    'She gives a soft whistle on every breath in, and a soft "hm" on every breath out.',
    'You tuck the blanket back over her knees. She doesn\'t wake, but she says "thank you, dear."',
    'Her glasses have slid down her nose. You push them back up, and they slide down again.',
    'Grandma snores, and so does the cat.',
    'You whisper "Grandma?" She whispers "Five more minutes." She has been saying that for a long time.',
    'She smells of lavender and peppermint.',
  ];
  function grandmaTalk(e) {
    G.meet('grandma'); G.discover('n_grandma');
    if (dawn()) return grandmaDawn(e);
    const c = G.addCount('grandmaBumps');
    if (c === 10 && !G.flag('grandmaSleeptalk')) {
      G.setFlag('grandmaSleeptalk');
      G.findSecret('house_sleeptalk');
      console.log('[house] grandma sleep-talk secret');
      return G.ui.dialog([
        { who: 'grandma (asleep)', text: '...Don\'t you shoo it, kiddo...' },
        { who: 'grandma (asleep)', text: '...It isn\'t wicked, the poor thing, it\'s lonely. Your grandpa sang it to sleep once, a long time ago...\n\n...Seven little notes. Do, re, mi, and so on, and so on...' },
        { who: '', text: 'She settles back into a snore.' },
      ]);
    }
    const asleep = (text) => G.ui.dialog([{ who: 'grandma', text, art: GRANDMA_ASLEEP }]);
    // the house's one wishing penny (51-bosses-economy.md section 3), under her cushion: she shifts on the second visit
    if (c >= 2 && !G.econ.pennyTaken('house_armchair')) {
      G.econ.findPenny('house_armchair');
      return asleep('She shifts in her sleep, and a green penny rolls out from under her cushion onto the rug. You pick it up.');
    }
    if (G.flag('hearthLit') && c % 3 === 0) return asleep('She smiles in her sleep and turns toward the fire. "About time," she mumbles. "Who let it go out?"');
    asleep(SNORES[(c - 1) % SNORES.length]);
  }
  function grandmaDawn(e) {
    if (!G.flag('gotLocket')) {
      G.setFlag('gotLocket');
      console.log('[house] grandma woke at dawn; gave grandmas_locket');
      G.give('grandmas_locket'); // before the dialog: a reload mid-dialog must not lose it
      return G.ui.dialog([
        { who: 'grandma', text: 'Oh! Oh, my. Is that the sun? Look at it, all embarrassed.' },
        { who: 'grandma', text: 'And look at you. You went out, didn\'t you. In the dark. With grandpa\'s old lantern.\n\nHe\'d be so proud of you, and furious, but mostly proud.' },
        { who: 'grandma', text: 'Here. He gave me this when he came back from the mountain. I think it was always meant for you.' },
      ]);
    }
    G.ui.say('grandma', G.pick([
      'Did I sleep long? You look taller, or I\'ve got shorter. One of us has done something.',
      'I\'m going to make an enormous breakfast, whatever time it is. Don\'t argue with me.',
      'The cat\'s sulking because it\'s too bright. Leave her be, she\'ll come around.',
      'Grandpa always said the sun would come back if someone stubborn enough went to fetch it. I always thought he meant himself.',
      'When grandpa wanted his tea early he used to wind the cuckoo clock on to six. I let him think I didn\'t notice.',
    ]));
  }

  // ---------- the rug and the trapdoor ----------
  function rugStep(e, z) {
    if (z.data.trapdoor) return;
    if (z._rugAsked) return; // once per visit; a new visit (or a reload) asks again until it is lifted
    z._rugAsked = true; z.data.rugHeard = true;
    G.ui.dialog([{ who: '', text: 'The floor under the rug goes "bonk" instead of "creak". Floors aren\'t supposed to go "bonk".' }],
      [{ label: 'lift the rug', fn: () => liftRug(z) }, { label: 'leave it', fn: () => W.log('You leave the rug alone.', 'muted') }]);
  }
  function liftRug(z) {
    z.data.trapdoor = true;
    z.setTile(RUG.x, RUG.y, 'o');
    G.gain(25); G.ui.updateCounter();
    G.findSecret('house_trapdoor');
    G.discover('n_trapdoor');
    console.log('[house] trapdoor found: +25 fireflies');
    z.float(RUG.x, RUG.y, '+25', '#f4d35e', 1.3);
    G.ui.dialog([
      { who: '', text: 'Under the rug is a little trapdoor, and under the trapdoor is a cash box with 25 fireflies and a note inside.' },
      { who: 'a note', text: '"IOU 25 fireflies.\n - your grandpa"\n\nAnd underneath, in grandma\'s handwriting:\n\n"PAID. With interest. Keep them, sweetheart."' },
    ]);
  }

  // ---------- the slippers (under Biscuit until the fire is lit) ----------
  const CAT_COLD = { x: 31, y: 3 }, CAT_WARM = { x: 28, y: 3 };
  const SLIPPERS = { kind: 'pickup', id: 'slippers', x: CAT_COLD.x, y: CAT_COLD.y, item: 'slippers', glyph: '*', color: '#c8a8d8', name: 'your slippers',
    when: () => G.flag('hearthLit'), text: 'Your slippers, where the cat was sleeping on them. They\'re still warm.' };
  function catToFire(z) {
    const b = z.find('biscuit');
    if (b) { b.x = CAT_WARM.x; b.y = CAT_WARM.y; }
    if (!z.find('slippers')) z.spawn(Object.assign({}, SLIPPERS));
    console.log('[house] Biscuit moved to the fire; the slippers are free' + (z.find('slippers') ? '' : ' (already taken)'));
  }

  // ---------- the colander (the pantry dresser and the step stool) ----------
  // The stool slides one cell per push, away from you. It starts where grandma left it each visit, so a
  // stool shoved into a corner is fixed by going out and coming back.
  const STOOL_AT = { x: 55, y: 18 }, DRESSER = { x: 63, y: 15 };
  const stoolUnder = (z) => { const st = z.find('stool'); return !!st && Math.abs(st.x - DRESSER.x) <= 1 && Math.abs(st.y - DRESSER.y) <= 1; };
  function pushStool(e, z) {
    const p = z.player, dx = Math.sign(e.x - p.x), dy = Math.sign(e.y - p.y), tx = e.x + dx, ty = e.y + dy;
    const free = z.inside(tx, ty) && !z.tileSolid(tx, ty) && !z.entityAt(tx, ty, (q) => q.solid && q !== e) && !(p.x === tx && p.y === ty);
    if (!free) return W.logOnce('stool:stuck', 'The stool won\'t go any further that way.', 'muted');
    e.x = tx; e.y = ty; z.invalidate();
    W.logOnce('stool:push', 'You push the step stool, and it scrapes across the floorboards.', 'muted');
  }
  function dresserBump(e, z) {
    if (G.flag('gotColander')) return W.logOnce('dresser', 'A tall dresser full of grandma\'s pots and pans.', 'muted');
    if (!stoolUnder(z)) return W.logOnce('dresser', 'Something round and dented is sitting on the very top of the dresser. You can\'t reach it, even on tiptoe.', 'muted');
    G.setFlag('gotColander');
    console.log('[house] colander taken from the dresser (stool at', z.find('stool').x + ',' + z.find('stool').y + ')');
    G.give('colander');
    G.ui.dialog([{ who: '', text: 'You climb onto the step stool and feel around on top of the dresser. It\'s grandma\'s old colander, with a dent in it, and it fits on your head.' }]);
  }

  // ---------- grandpa's umbrella (the hall stand) and grandpa's sketch (the stuck cookbook) ----------
  // after the ending, what the windows show depends on the time of day (js/content/sky.js)
  function windowView() {
    const ph = G.sky.phase(); if (G.quiet && G.quiet.on()) return 'A window onto the village, with every lamp out. There are stars all the way down to the roofs.';
    return ph === 'day' ? 'A window full of sunshine.' : ph === 'sunset' ? 'A window. The sun is going down behind the roofs across the road.'
      : ph === 'dawn' ? 'A window. The sky over the roofs is going pink.' : 'A window onto the village at night. Somebody has lit the lamp post across the road.';
  }
  // grandma's cuckoo clock after the ending (owner, 2026-12-09: a way to jump in time, so sunset, when the fairy ring
  // in Glimmerfield opens, is not a long wait). Bumping it tells the time and offers to set it (owner, 2026-12-09: "have the clock be able to set it to any time").
  // An hour on or back reopens the clock, so any hour is a few presses away; the jumps go straight to a time of day.
  // Checking the time never moves it.
  const WORDS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
  function windClock(e) {
    if (!dawn()) { W.logOnce('bump:clockh', W.txt(e.desc, e)); return; }   // stopped at 11:59: just its description
    const to = (h, why) => { G.sky.set(h, 'grandma\'s cuckoo clock: ' + why); };
    const jump = (h, said) => () => {
      to(h, said);
      W.log('You wind the cuckoo clock to ' + said + ', and the cuckoo comes out ' + (h % 12 === 1 ? 'once' : h % 12 === 2 ? 'twice' : WORDS[h % 12] + ' times') + '. ' + G.sky.timeLine(), 'muted');
    };
    // to the next o'clock or the one before (9:30 -> 10:00 or 9:00), as you'd turn a clock's hands
    const step = (d) => () => { const h = G.sky.hour(); to(((d > 0 ? Math.floor(h) + 1 : Math.ceil(h) - 1) + 24) % 24, d > 0 ? 'on to the next hour' : 'back to the hour before'); windClock(e); };
    G.ui.dialog([{ who: '', text: 'The cuckoo clock says ' + G.sky.clockText() + '. ' + G.sky.timeLine() }], [
      { label: 'wind it on to the next hour', fn: step(1) },
      { label: 'wind it back to the hour before', fn: step(-1) },
      { label: 'wind it to seven in the morning', fn: jump(7, 'seven in the morning') },
      { label: 'wind it to noon', fn: jump(12, 'noon') },
      { label: 'wind it to six in the evening', fn: jump(18, 'six in the evening') },
      { label: 'wind it to midnight', fn: jump(0, 'midnight') },
      ...(G.quiet && G.quiet.everyNight() ? [{ label: 'wind it to the little moon somebody has scratched beside the one', fn: jump(1, 'one in the morning') }] : []),
      { label: 'leave it', fn: () => {} },
    ]);
  }
  function umbrellaBump(e, z) {
    if (G.flag('gotUmbrella')) return W.logOnce('umbrellas', 'Three flowery umbrellas and a walking stick, all of them grandma\'s.', 'muted');
    G.setFlag('gotUmbrella');
    console.log('[house] took grandpa\'s umbrella from the hall stand');
    G.give('umbrella');
    G.ui.dialog([{ who: '', text: 'You pull grandpa\'s big black umbrella out of the stand. It\'s heavier than it looks, with a hooked handle and an iron spike on the end, and it opens with a whump.' }]);
  }
  function cookbookBump(e, z) {
    if (G.flag('gotSketch')) return W.logOnce('bookshelf', 'The cookbook is open at the jam pages, which is why it was stuck.', 'muted');
    G.setFlag('gotSketch');
    console.log('[house] peeled the cookbook open: grandpasketch');
    G.give('grandpasketch');
    G.ui.dialog([{ who: '', text: 'You peel the cookbook open. The pages are glued together with very old jam, and in the middle, folded in half, is a page in grandpa\'s handwriting: a map of the Whispering Wood, with notes on it.' }]);
  }

  // ---------- map (scale 2: two cells across and two rows down per old tile) ----------
  // Rooms: the hall (west; the attic stairs at its top, a runner leading straight down to the front
  // door), the living room (centre; fireplace, grandma's armchair, the rug), the kitchen (north-east)
  // and the pantry (south-east). Legend: s stairs, h hall runner, m doormat, B chimney breast,
  // k hearthstone, r rug, o the open trapdoor (swapped in once found).
  //   x: 0         1         2         3         4         5         6
  //      0123456789012345678901234567890123456789012345678901234567890123
  const MAP = [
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
  const RUG = { x: 29, y: 13 };
  // Grandma's armchair faces the fire; deaths in the house, the village and its interiors wake you on
  // the cell beside it. js/content/village.js reads this through G.data.zones.house.respawn.
  const ARMCHAIR = { x: 27, y: 6 };
  const chairColor = (ch) => (ch === '☻' ? '#c8b0e0' : '#8a5a3a');

  // Saves from before the scale-2 rebuild hold the old armchair cell (house 13,5), now a wall: move it.
  const fixOldRespawn = () => { const r = G.state.respawn; if (r && r.zone === 'house' && r.x === 13 && r.y === 5) { G.state.respawn = { zone: 'house', x: ARMCHAIR.x, y: ARMCHAIR.y }; console.log('[house] old respawn moved to the armchair'); } };
  G.on('boot', fixOldRespawn); G.on('load', fixOldRespawn);

  G.registerZone({
    id: 'house', name: "grandma's house", map: MAP, scale: 2, music: ['grandmas-house', 'indoors'],
    get ambient() { return dawn() ? 1 : 0; },
    ambientColor: '#c9b59a',
    // the attic's first trip down calls G.enterZone('house') (spawn); after dawn js/scenes/attic.js
    // enters at (3, 2) directly, which is this same stairs cell
    spawn: { x: 3, y: 2 },
    respawn: { x: ARMCHAIR.x, y: ARMCHAIR.y },
    entries: { stairs: { x: 3, y: 2 }, door: { x: 6, y: 20 } },
    legend: {
      s: { tile: '#', name: 'the attic stairs', glyph: '≡', color: '#8a6a48', opaque: false, desc: 'The stairs up to the attic. The third step creaks.' },
      h: { tile: '_', name: 'the hall runner', glyph: '░', color: ['#6a3a34', '#73403a'], desc: 'A long hall runner, worn pale down the middle from the stairs to the front door.' },
      m: { tile: '_', name: 'a doormat', glyph: '▒', color: '#7a6a48', desc: 'A doormat that says WIPE, in letters that used to be green.' },
      B: { tile: '#', name: 'the chimney breast', glyph: '▓', color: ['#6a5a50', '#74645a'], desc: 'Old bricks, gone black with soot around the fireplace.' },
      k: { tile: '_', name: 'the hearthstone', glyph: '▪', color: ['#5a5250', '#625a56'], desc: () => (G.flag('hearthLit') ? 'The hearthstone, warm again now.' : 'The hearthstone, cold since the fire went out.') },
      r: { tile: '_', name: 'a rug', glyph: '%', color: ['#7a3b3b', '#8a4444', '#6e3434'], opaque: false, desc: 'A round red rug that is much older than you.' },
      o: { tile: '_', name: 'an open trapdoor', glyph: '#', color: '#5a4630', desc: 'A trapdoor with an empty cash box under it, and grandpa\'s IOU marked PAID.' },
      '+': { tile: '_', name: 'the front door', glyph: '+', color: '#b07a40', desc: 'The front door.' },
    },
    entities: [
      { kind: 'thing', id: 'stairs', x: 2, y: 2, glyph: '<', color: '#c8a070', name: 'the attic stairs', verb: 'go up',
        desc: 'Stairs up to the attic, where the jar is.',
        onBump: () => G.ui.dialog([{ who: 'the attic stairs', text: 'The stairs creak up into the attic, where the jar sits by the window.' }],
          [{ label: 'go up', fn: () => { console.log('[house] up to the attic'); G.ui.switchTab('jar'); } }, { label: 'stay down here', fn: () => {} }]) },
      { kind: 'thing', id: 'coathooks', x: 0, y: 14, glyph: '¶', color: '#8a7050', name: 'coat hooks',
        desc: 'Coat hooks with one coat, three scarves and an old hat on them.' },
      { kind: 'thing', id: 'umbrellas', x: 12, y: 18, glyph: '♠', color: '#5a6a7a', name: 'an umbrella stand', verb: () => (G.flag('gotUmbrella') ? null : 'take an umbrella'), onBump: umbrellaBump,
        desc: () => (G.flag('gotUmbrella') ? 'An umbrella stand with three flowery umbrellas and a walking stick in it.' : 'An umbrella stand with three flowery umbrellas, a walking stick and grandpa\'s big black umbrella in it.') },
      { kind: 'thing', id: 'boots', x: 10, y: 20, glyph: '∟', color: '#6a5040', name: "grandpa's boots", desc: 'Grandpa\'s boots by the front door, still muddy. Grandma says he walked up a mountain and back in them.' },
      { kind: 'thing', id: 'photo', x: 23, y: 0, glyph: '=', color: '#d9a441', name: 'a photograph',
        desc: 'A photo of a much younger grandpa on a mountain, holding up a jar so bright that most of the photo is white. He looks pleased with himself.' },
      { kind: 'thing', id: 'clockh', x: 35, y: 0, glyph: '◷', color: '#a08a60', name: 'a cuckoo clock',
        // after the ending it keeps the post-game time (js/content/sky.js) and sets any hour (windClock)
        verb: () => (dawn() ? 'check the time' : null), onBump: windClock,
        desc: () => (dawn() ? 'A cuckoo clock, going again. It says ' + G.sky.clockText() + '.' : 'A cuckoo clock, stopped at 11:59 with the cuckoo halfway out of its little door.') },
      { kind: 'thing', id: 'bookshelf', x: 15, y: 1, glyph: '▤', color: '#7a5a3a', name: 'a bookshelf', sprite: ['▤▤▤▤'], spriteAnchor: { x: 0, y: 0 }, footprint: true,
        verb: () => (G.flag('gotSketch') ? null : 'open the cookbook'), onBump: cookbookBump,
        desc: () => (G.flag('gotSketch') ? 'A shelf with "Birds of the Night Sky", "Birds of the Night Sky, Volume Two (Bigger Birds)" and a cookbook that has been peeled open at the jam pages.'
          : 'A shelf with "Birds of the Night Sky", "Birds of the Night Sky, Volume Two (Bigger Birds)" and a cookbook with every page stuck together. Something thicker than a page is stuck in the middle of it.') },
      { kind: 'lamp', id: 'hearth', x: 29, y: 1, noWax: true, glyph: 'i', color: '#4a4440', litColor: '#ff9a4a', name: 'the fireplace',
        cost: 10, radius: 7, lightColor: '#ff8a40', intensity: 1.5, flicker: 0.22,
        prompt: 'A dead fireplace with cold ashes and one log that never caught.\nPut 10 fireflies in it?',
        // a plain field, copied when the zone is built (dawn re-enters the zone)
        get litMsg() { return 'The fireflies settle into the log, it catches, and the room turns orange. ' + (dawn() ? 'Grandma says "Oh, lovely."' : 'Grandma sighs happily in her sleep.'); },
        litText: 'The fire crackles.',
        onLit: (e, z) => { G.setFlag('hearthLit'); console.log('[house] hearth lit'); catToFire(z); } },
      // grandma in her armchair: one entity, the chair drawn around her (a small sprite person, 50-pilot-redesign.md "People")
      { kind: 'npc', id: 'grandma', x: 29, y: 6, glyph: '☻', color: '#c8b0e0', name: 'grandma', sprite: ['▐☻▌', '▝▀▘'], spriteAnchor: { x: 1, y: 0 }, footprint: true,
        spriteColor: chairColor,
        desc: () => (dawn() ? 'Grandma, awake at last, in her armchair.' : 'Grandma, fast asleep in her armchair, with her knitting in her lap.'), talk: grandmaTalk },
      { kind: 'thing', id: 'yarn', x: 32, y: 7, glyph: '¤', color: '#c87a9a', name: 'a knitting basket', verb: null,
        desc: 'A basket of yarn. One ball has been stuck down the side of the armchair for years.' },
      { kind: 'thing', id: 'teatable', x: 25, y: 6, glyph: '╥', color: '#8a6a4a', name: 'a side table', verb: null,
        desc: 'A little table with a cup of tea on it that went cold a long time ago.' },
      // asleep on your slippers by the cold hearth; once the fire is lit she moves up to it (catToFire)
      { kind: 'npc', id: 'biscuit', get x() { return G.flag('hearthLit') ? CAT_WARM.x : CAT_COLD.x; }, y: CAT_COLD.y, glyph: 'c', color: '#d9a441', name: 'Biscuit the cat',
        desc: () => (G.flag('hearthLit') ? 'The cat, folded up into a loaf by the fire.' : 'The cat, folded up into a loaf on top of your slippers.'),
        lines: () => { G.meet('biscuit'); return dawn()
          ? G.quiet && G.quiet.on() ? ['Biscuit is sitting up at the window. She can see something out there that you can\'t.'] : ['Biscuit glares at the window. It\'s far too bright for her.']
          : G.flag('hearthLit') ? [G.pick(['Biscuit has moved two inches closer to the fire.', 'Biscuit is purring by the fire.'])]
          : [G.pick(['Biscuit is asleep on your slippers, which are the warmest thing left in the house now the fire is out.', 'Biscuit opens one eye, sees you are not food, and closes it. She stays on your slippers.', 'Biscuit looks at the dead fireplace, then at you, then back at the fireplace.'])]; } },
      SLIPPERS,
      { kind: 'thing', id: 'rug_spot', x: RUG.x, y: RUG.y, solid: false, hidden: true, onStep: rugStep },
      { kind: 'thing', id: 'window_l', x: 22, y: 21, glyph: '□', color: '#4a5468', name: 'a window', verb: null,
        desc: () => (dawn() ? windowView() : 'A window onto the village, which is dark.') },
      { kind: 'thing', id: 'window_r', x: 38, y: 21, glyph: '□', color: '#4a5468', name: 'a window', verb: null,
        desc: () => (dawn() ? windowView() : 'A window. You can just make out a lamp post across the road.') },
      // the kitchen
      { kind: 'chest', id: 'cupboard', x: 49, y: 1, glyph: '$', color: '#a07a50', name: 'the kitchen cupboard', fireflies: 0, items: [{ id: 'bun', q: 2 }],
        // a plain field, copied when the zone is built (dawn re-enters the zone)
        get text() { return 'In the cupboard are two sticky buns wrapped in a cloth, with a note: "For emergencies or for elevenses." ' + (dawn() ? 'Now the clocks are going again, elevenses comes round every day.' : 'It\'s 11:59, which is close enough to elevenses.'); },
        emptyText: 'The cupboard has a jar of pickles in it and nothing else.' },
      { kind: 'thing', id: 'stove', x: 55, y: 1, glyph: '▣', color: '#5a5a60', name: 'the stove', verb: null, desc: 'A black iron stove with a kettle on it, and both of them are cold.' },
      { kind: 'thing', id: 'sink', x: 61, y: 2, glyph: '∪', color: '#8aa0b0', name: 'the sink', verb: null, desc: 'A sink with a dripping tap.' },
      { kind: 'thing', id: 'table1', x: 53, y: 6, glyph: '┬', color: '#8a6a4a', name: 'the kitchen table', desc: 'The kitchen table has two chairs and one teacup.' },
      { kind: 'thing', id: 'table2', x: 54, y: 6, glyph: '┬', color: '#8a6a4a', name: 'the kitchen table', desc: 'There\'s a crossword on the table. Grandma has squeezed "NIGHTJAR" into a seven-letter space.' },
      // the pantry
      { kind: 'thing', id: 'pantry', x: 59, y: 19, glyph: '%', color: '#7a6a50', name: 'sacks of flour', desc: 'Sacks of flour and oats, and one sack labelled "DO NOT" in grandpa\'s handwriting.' },
      { kind: 'thing', id: 'jars', x: 49, y: 19, glyph: '▥', color: '#a08a60', name: 'a shelf of jars', verb: null, desc: 'Jars of jam, and one jar labelled "BUTTONS (SPARE)".' },
      { kind: 'thing', id: 'dresser', x: DRESSER.x, y: DRESSER.y, glyph: '⊞', color: '#8a6a4a', name: 'a tall dresser', verb: () => (G.flag('gotColander') ? null : stoolUnder(W.zone) ? 'climb up' : 'reach'), onBump: dresserBump,
        desc: () => (G.flag('gotColander') ? 'A tall dresser full of grandma\'s pots and pans.' : 'A tall dresser full of pots and pans. Something round and dented is sitting on the very top.') },
      { kind: 'thing', id: 'stool', x: STOOL_AT.x, y: STOOL_AT.y, glyph: 'π', color: '#b08a5a', name: 'a step stool', verb: 'push', onBump: pushStool,
        desc: 'Grandma\'s step stool, for the top shelves. It slides across the floor when you push it.' },
      // a secret (ability `reveal`, Wen's goggles): a loose board in the hall
      { kind: 'chest', id: 'house_board', x: 2, y: 17, secret: true, glyph: '=', color: '#a07a50', openGlyph: '_', name: 'a loose floorboard', fireflies: 40, items: [{ id: 'glowcap' }],
        revealText: 'Through the goggles, one of the floorboards by the hall wall has scuffed edges, as if somebody lifts it a lot.',
        text: 'You lift the loose board. Underneath is grandpa\'s old tobacco tin, with fireflies and a glowcap in it instead of tobacco.', emptyText: 'An empty tobacco tin under a loose board.' },
      // the front door, two cells wide at the foot of the hall; a little moonlight comes in under it
      ...[6, 7].map((x, k) => ({ kind: 'exit', id: k ? 'frontdoor2' : 'frontdoor', x, y: 21, glyph: '+', color: '#b07a40', name: 'the front door', to: 'village', at: 'house',
        light: k ? undefined : { radius: 3, color: '#8aa4dc', intensity: 0.55, flicker: 0.03 },
        desc: () => (dawn() ? (G.sky.isDay() ? 'The front door. The village is outside, in the sun.' : 'The front door. The village is outside.') : 'The front door. A cold draft comes in under it from the dark village outside.'),
        get text() { return dawn() ? (G.sky.isDay() ? 'You step outside into the sunshine.' : 'You step outside.') : 'You step outside into the cold.'; } })),
    ],
    onEnter(z) {
      G.discover('n_house');
      G.meet('grandma');
      if (z.data.trapdoor) z.setTile(RUG.x, RUG.y, 'o');
      // the village respawn points here too; greet a freshly dead player
      const d = G.count('deaths');
      if (z.data.deathsSeen == null) z.data.deathsSeen = d;
      if (d > z.data.deathsSeen) {
        z.data.deathsSeen = d;
        if (z.player.x === ARMCHAIR.x && z.player.y === ARMCHAIR.y) W.log("You wake up squashed into grandma's armchair, next to grandma. She hasn't noticed.", 'muted');
      }
      W.setRespawn('house', ARMCHAIR.x, ARMCHAIR.y);
      if (!G.flag('houseIntro')) {
        G.setFlag('houseIntro');
        W.log('You\'re downstairs, and your lantern lights a small circle around you. (Walk with WASD or the arrow keys, and walk into things to use them.)', 'muted');
        W.log('A cold draft comes up the hall from the front door at the bottom of the runner, which opens onto the village.', 'muted');
      }
    },
  });
})();
