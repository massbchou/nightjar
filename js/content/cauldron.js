// THE CAULDRON: tab 'cauldron' (alchemy). Unlocked by the apothecary (Mags) calling G.ui.unlockTab('cauldron').
// Spec, recipe list and the reasons behind the numbers: docs/wiki/31-cauldron.md ("Brewing v2").
// Brewing v2 is a real-time process, inspired by Candy Box 2's cauldron:
//   - shelf clicks put `amount` (1 / 5 / all) of an ingredient in (pot holds CAP units)
//   - the fire (off / low / high) burns fireflies every second and moves the temperature, which
//     passes through named stages (cold .. scorching); 3 s of scorching burns the brew into sludge
//   - stirring is a toggle; a stir session is logged with its whole seconds
//   - bottling judges the step log against every recipe's `steps` (see compile/match below)
// The process advances only on the cauldron tab's frames (so it pauses while the tab is hidden) and
// through the test hook G.cauldron.tick(dt). The brew lives in G.state.cauldron (v: 2), so it
// survives save/reload; v1 brews are migrated on load (migrateV1).
// Recipes are data: G.registerRecipe({ id, output, qty, steps: [...], never?, maxStage?, minStage?,
//   freeStir?, colorWord, done, hints?:[4], secret?, secretHints?:[2], note? }). They are compiled and
//   validated on boot; any problem is thrown as one uncaught '[cauldron] ...' error.
(function () {
  const E = G.esc;
  const CAP = 40;                 // pot capacity in units
  const SCORCH_BURN = 3;          // seconds of scorching in a row that burn the brew
  const TEMP_MAX = 150;           // display/safety ceiling: an empty pot on high has nothing to burn
  const WATER = '#3d6a8a', SLUDGE = '#6b6a3a', IRON = '#5a5750';

  // ---------- temperature stages ----------
  const STAGES = ['cold', 'warm', 'simmering', 'boiling', 'rolling boil', 'scorching'];
  const STAGE_MIN = [0, 10, 35, 60, 90, 110];
  const sIdx = (name) => STAGES.indexOf(name);
  const stageOf = (temp) => { let i = 0; for (let k = 0; k < STAGE_MIN.length; k++) if (temp >= STAGE_MIN[k]) i = k; return STAGES[i]; };
  // how stages read in a sentence: "while it was <ADJ>", "bring it up to <TO>"
  const ADJ = { cold: 'cold', warm: 'warm', simmering: 'simmering', boiling: 'boiling', 'rolling boil': 'at a rolling boil', scorching: 'scorching' };
  const TO = { cold: 'cold', warm: 'warm', simmering: 'a simmer', boiling: 'the boil', 'rolling boil': 'a rolling boil', scorching: 'scorching' };
  // fire settings: cost in fireflies per second, and how the temperature moves (per second)
  const FIRE = { off: { cost: 0 }, low: { cost: 1, target: 45, up: 6, down: 5 }, high: { cost: 4, up: 12 } };
  const COOL = 5; // fire off: falls this much per second toward 0

  // ---------- items: ingredients ----------
  // `ingredient: true` puts an item on the cauldron shelf. Other files may set it on their own items.
  const ING = (def) => { def.ingredient = true; return G.registerItem(def); };
  ING({ id: 'glowcap', name: 'a glowcap', color: '#b5e061', glyph: 'n', desc: 'A small mushroom that glows faintly.' });
  ING({ id: 'riverweed', name: 'some river weed', plural: 'pieces of river weed', color: '#4f9a5f', glyph: '%', desc: 'A long, damp green weed that smells of the river.' });
  ING({ id: 'glowfish', name: 'a glowfish', plural: 'glowfish', color: '#5fd0e0', glyph: '>', desc: 'A small fish with a light inside it.' });
  ING({ id: 'owlfeather', name: 'an owl feather', color: '#c2ab84', glyph: '~', desc: 'A soft, silent feather from an owl.' });
  ING({ id: 'crystal', name: 'a cave crystal', color: '#c9a7ff', glyph: '*', desc: 'It hums when it\'s lit, and louder if you hold it to your ear.' });
  ING({ id: 'frogleg', name: 'a frog leg', color: '#8db65a', glyph: 'L', desc: 'There\'s just the one. The frog has three more.' });
  // lamp wax: the only source is lit lamps (js/world/engine.js, lamp kind, "Lamp wax" in the wiki)
  ING({ id: 'lampwax', name: 'a lump of lamp wax', color: '#efe2a8', glyph: 'c', desc: 'A lump of yellow wax scraped off a lamp. It\'s still soft, and it smells of smoke.' });

  // Other files' items that are allowed on the shelf, with their pot color and glyph.
  // (Their defs live elsewhere; they only show up once they exist and you have them.)
  const GUEST = {
    mothdust: { color: '#efe2b8', glyph: ':' },
    oldboot: { color: '#6e5238', glyph: 'b' },
    fish: { color: '#8aa6b8', glyph: '>' },
    bun: { color: '#d9b27a', glyph: 'o' },
    honeycake: { color: '#e8b04a', glyph: 'o' },
    bucket: { color: '#8a8a8a', glyph: 'U' },
  };
  const ingInfo = (id) => GUEST[id] || G.data.items[id] || {};
  // short name without the article, for lists: 'a pinch of moth dust' -> 'moth dust'
  const SHORT = { mothdust: 'moth dust', riverweed: 'river weed', sleepytea: 'sleepy tea', moonjam: 'moon jam', bootsoup: 'boot soup', lampwax: 'lamp wax' };
  const bare = (id) => SHORT[id] || G.item(id).name.replace(/^(a|an|some|the) /, '');
  const isIngredient = (id) => !!(GUEST[id] || (G.data.items[id] && G.data.items[id].ingredient));
  // counted names for recipe text and the log: [one, many]
  const UNIT = {
    glowcap: ['glowcap', 'glowcaps'], riverweed: ['river weed', 'river weed'], frogleg: ['frog leg', 'frog legs'],
    glowfish: ['glowfish', 'glowfish'], owlfeather: ['owl feather', 'owl feathers'], crystal: ['cave crystal', 'cave crystals'],
    mothdust: ['pinch of moth dust', 'pinches of moth dust'], lampwax: ['lump of lamp wax', 'lumps of lamp wax'],
    honeycake: ['honeycake', 'honeycakes'], oldboot: ['old boot', 'old boots'], sludge: ['sludge', 'sludges'],
    fish: ['fish', 'fish'], bun: ['bun', 'buns'], bucket: ['bucket', 'buckets'],
  };
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
    'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const TENS = { 20: 'twenty', 30: 'thirty', 40: 'forty' };
  const word = (n) => n <= 20 ? WORDS[n] : n < 50 ? TENS[n - n % 10] + (n % 10 ? '-' + WORDS[n % 10] : '') : String(n);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const unitName = (id, n) => (UNIT[id] || [bare(id), bare(id) + 's'])[n === 1 ? 0 : 1];
  const amountPhrase = (id, n) => word(n) + ' ' + unitName(id, n);
  const andList = (xs) => xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
  const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];

  const DROP = {
    glowcap: 'Plip. The glowcap bobs about, glowing, then sinks.',
    riverweed: 'The river weed slithers in.',
    glowfish: 'The glowfish goes in, and the water lights up from inside.',
    owlfeather: 'The feather floats on top. It won\'t sink.',
    crystal: 'Plunk. The crystal sinks and hums.',
    frogleg: 'The frog leg goes in and kicks once.',
    lampwax: 'The wax melts and spreads over the top in a yellow skin.',
    mothdust: 'You drop in a pinch of moth dust, and the steam sparkles for a moment.',
    sludge: 'The sludge goes back into the cauldron.',
    oldboot: 'You drop the boot in. It sinks slowly.',
    fish: 'A whole fish goes in. It looks at you as it goes under.',
    bun: 'You put a bun in the cauldron. Pell must never find out.',
    honeycake: 'The honeycake goes into the pot. It seems a waste of a good cake.',
    bucket: 'The bucket goes in, fills up and sinks to the bottom with a clonk.',
  };

  // ---------- items: potions and outputs ----------
  G.registerItem({ id: 'healpotion', name: 'a healing potion', color: '#f07a9a', heal: 80, drink: true, desc: 'A pink, fizzy potion that tastes of strawberries and a bit of pond. (heals 80)',
    use: () => {
      if (G.state.hp >= G.stats().maxHp) return G.ui.toast('You feel fine, so you put the cork back in.');
      G.take('healpotion'); G.heal(80);
      console.log('[cauldron] drank healpotion, hp', Math.floor(G.state.hp));
      G.ui.toast(G.pick(['It fizzes. You feel better.', 'You feel patched up.', 'Glug. Your bruises fade.']));
    } });
  G.registerItem({ id: 'shinepotion', name: 'a shine potion', color: '#f4d35e', desc: 'Drink it and you glow. (+3 light for 2 minutes)',
    use: () => { G.take('shinepotion'); G.addBuff('shine', 120, { light: 3 }); G.ui.toast('You start to glow.'); } });
  G.registerItem({ id: 'strengthpotion', name: 'a strength potion', color: '#e76f51', desc: 'A thick red potion that makes you hit harder. (+5 attack for 2 minutes)',
    use: () => { G.take('strengthpotion'); G.addBuff('strength', 120, { atk: 5 }); G.ui.toast('Your arms feel enormous.'); } });
  G.registerItem({ id: 'breathpotion', name: 'a breathing potion', color: '#6fc3e8', desc: 'It lets you breathe underwater for about five minutes. (5 minutes)',
    // the wish "I could hold my breath longer" (js/content/economy.js) adds G.econ.BREATH_WISH seconds to every potion
    use: () => { G.take('breathpotion'); G.addBuff('breath', 300 + (G.econ.wished('breath') ? G.econ.BREATH_WISH : 0)); G.ui.toast('You taste salt and bubbles, and your lungs feel bigger.'); } });
  // Smelling salts (51-bosses-economy.md section 5): buff `alert` for ALERT_SECS. While it runs nothing can
  // make you drowsy, and drinking it wakes you from drowsiness at once: content that makes the player drowsy
  // (the Rook's puffballs in js/content/meadow.js, the Nightjar's song in js/content/summit.js) checks
  // G.buff('alert') before applying it and ends its drowsiness on the 'buff' event (id 'alert', 'start').
  const ALERT_SECS = 120;
  G.ALERT_SECS = ALERT_SECS;
  G.buffNames.alert = 'the smelling salts';
  G.registerItem({ id: 'smellingsalts', name: 'a bottle of smelling salts', color: '#e8e0d0',
    desc: 'A little brown bottle that makes your eyes water from across the room. One sniff and you\'re wide awake for two minutes, whatever is singing at you. (alert for 2 minutes)',
    // the `drowsy` buff (the meadow's puffballs) ends at once; content with its own drowsiness listens for the 'buff' event
    use: () => { G.take('smellingsalts'); if (G.buff('drowsy')) G.removeBuff('drowsy'); G.addBuff('alert', ALERT_SECS); console.log('[cauldron] smelling salts: alert for', ALERT_SECS, 's'); G.ui.toast('You take a sniff and your eyes water. You are very much awake.'); } });
  G.registerItem({ id: 'sleepytea', name: 'a cup of sleepy tea', color: '#b9a6d9', desc: 'Lukewarm lavender tea that smells of feathers. It\'s for when waiting takes too long.',
    use: () => drinkTea() });
  G.registerItem({ id: 'ironbark', name: 'a bottle of ironbark', color: '#9a7a4a', desc: 'A brown, woody tonic. Drink it and your skin goes as hard as bark. (+6 defense for 3 minutes)',
    use: () => { G.take('ironbark'); G.addBuff('ironbark', 180, { def: 6 }); G.ui.toast('Your skin goes stiff and brown, and you creak when you bend.'); } });
  G.registerItem({ id: 'swiftdraught', name: 'a swift draught', color: '#7fe0b0', desc: 'A thin green drink that fizzes up your nose. (+25% speed for 2 minutes)',
    use: () => { G.take('swiftdraught'); G.addBuff('swift', 120, { speed: 0.25 }); G.ui.toast('Your feet feel light, and they want to get going.'); } });
  G.registerItem({ id: 'lanternoil', name: 'a bottle of lantern oil', color: '#ffe08a', desc: 'Thick yellow oil that smells of candles. Rub it on your jar and the jar shines brighter. (+2 light for 10 minutes)',
    use: () => { G.take('lanternoil'); G.addBuff('lanternoil', 600, { light: 2 }); G.ui.toast('You rub the oil on the jar, and the fireflies inside burn brighter.'); } });
  // Jar seals: a permanent +1 firefly/s each (rate source 'jarseals'), at most MAX_SEALS on the lid.
  // The count is G.state.counters.jarSeals. A seal past the cap is refused and kept.
  const MAX_SEALS = 5;
  G.registerItem({ id: 'jarseal', name: 'a jar seal', color: '#e8d9a0',
    get desc() { return 'A ring of hard wax with a crystal set in it. Pressed onto the lid of your jar, it brings in ' + G.rateFF(1, true, 'flat') + ' every second, for good. (' + G.count('jarSeals') + ' of ' + MAX_SEALS + ' on the lid)'; },
    use: () => {
      if (G.count('jarSeals') >= MAX_SEALS) { console.log('[cauldron] jarseal refused: the lid already has', MAX_SEALS); return G.ui.toast('There\'s no room left on the lid for another seal.'); }
      G.take('jarseal');
      const n = G.addCount('jarSeals');
      console.log('[cauldron] jarseal pressed on:', n, 'of', MAX_SEALS, '(+' + n + ' fireflies/s)');
      G.ui.toast(n === MAX_SEALS ? 'You press the last seal onto the lid. That\'s all five, and the lid is full.' : 'You press the seal onto the lid of your jar, and it brings in ' + G.rateFF(1, true, 'flat') + ' every second.');
    } });
  G.addRateSource('jarseals', () => G.count('jarSeals'), 'flat');
  // Curious draught: a random one of five effects per bottle.
  const CURIOUS = [
    ['heal', () => { G.heal(40); return 'Your bruises fade, and your mouth tastes of cherries. (+40 hp)'; }],
    ['shine', () => { G.addBuff('shine', 60, { light: 3 }); return 'You start to glow. (+3 light for 1 minute)'; }],
    ['strength', () => { G.addBuff('strength', 60, { atk: 5 }); return 'It tastes of pepper, and your arms swell up. (+5 attack for 1 minute)'; }],
    ['fireflies', () => { G.gain(300); G.ui.updateCounter(); return 'It fizzes so hard the cork flies off, and 300 fireflies climb out of the bottle and into your jar.'; }],
    ['hiccups', () => 'You get the hiccups, and that\'s all it does.'],
  ];
  G.registerItem({ id: 'curiousdraught', name: 'a curious draught', color: '#c08ad8', desc: 'A purple drink that is a different shade every time you look at it. Each bottle does something different.',
    use: () => {
      G.take('curiousdraught');
      const [what, fn] = G.pick(CURIOUS);
      const line = fn();
      console.log('[cauldron] drank curiousdraught ->', what);
      G.ui.toast(line, 5000);
    } });
  G.registerItem({ id: 'sludge', name: 'some sludge', color: SLUDGE, ingredient: true, glyph: '@',
    get desc() {
      const n = G.count('sludge');
      return n <= 1 ? 'It\'s grey-green and lumpy, and it was supposed to be something else.' :
        n < 5 ? 'You\'ve made ' + n + ' of these sludges, and they aren\'t getting better.' :
        n < 12 ? 'Your sludge collection is the biggest in the land, because nobody else collects sludge.' :
        'You have plenty of sludge. People say three wrongs make a right.';
    },
    use: () => {
      const n = G.addCount('sludgeSips');
      if (n < 4) return G.ui.toast(['You think about drinking the sludge, and decide not to.', 'You lift it to your lips. It moves toward you, so you put it away quickly.', 'No.'][n - 1]);
      G.take('sludge'); G.heal(1);
      console.log('[cauldron] drank sludge');
      G.ui.toast('You drink the sludge. It tastes as bad as you thought. +1 hp, -1 dignity.');
    } });
  G.registerItem({ id: 'moonjam', name: 'a jar of moon jam', color: '#cfd6ff', desc: 'Jam made of moonlight and moth dust. (full heal, then +2 light and +2 regen for 5 minutes)',
    use: () => { G.take('moonjam'); G.state.hp = G.stats().maxHp; G.addBuff('moonjam', 300, { light: 2, regen: 2 }); G.ui.toast('It tastes sweet and cold.'); } });
  G.registerItem({ id: 'bootsoup', name: 'a bowl of boot soup', color: '#8a6a44', desc: 'Soup made from one boot. It serves three. (heals 15)',
    use: () => { G.take('bootsoup'); G.heal(15); G.ui.toast(G.pick(['It tastes of boot.', 'You find a lace, and keep eating.', 'It\'s chewy and leathery.'])); } });
  G.registerItem({ id: 'philosludge', name: "the philosopher's sludge", color: '#ffd24a', desc: 'A small bottle of something gold, boiled down out of three sludges.',
    use: () => {
      const n = Math.max(777, Math.floor(G.totalRate() * 120));
      G.take('philosludge'); G.gain(n); G.ui.updateCounter();
      console.log('[cauldron] philosludge ->', n, 'fireflies');
      G.ui.dialog([{ who: "the philosopher's sludge", text: 'You uncork it. The sludge bubbles and starts to glow.\n\nThen it turns into ' + G.fmt(n) + ' fireflies.' }]);
    } });
  // a batch line: "There's enough to <verb> six <things>." (default: fill ... bottles)
  const CONTAINER = { sleepytea: ['fill', 'cups'], moonjam: ['fill', 'jars'], bootsoup: ['fill', 'bowls'], jarseal: ['make', 'seals'] };

  // recipe pages: sold by the apothecary (Mags), page1..page4. Each owned page makes the book's hints clearer.
  const PAGES = ['page1', 'page2', 'page3', 'page4'];
  const pageUse = () => {
    if (G.tabUnlocked('cauldron')) { G.ui.switchTab('cauldron'); scrollBook(); }
    else G.ui.toast('It\'s a recipe page (' + pagesOwned() + ' of 4 so far). It would make more sense next to a cauldron.');
  };
  G.registerItem({ id: 'page1', name: 'a recipe page (smudged)', desc: 'Most of it is covered by a thumbprint.', use: pageUse, onGet: () => pageGot() });
  G.registerItem({ id: 'page2', name: 'a recipe page (dog-eared)', desc: 'Someone folded the corner of this page down, again and again.', use: pageUse, onGet: () => pageGot() });
  G.registerItem({ id: 'page3', name: 'a recipe page (annotated)', desc: 'It\'s covered in tiny notes, a lot of them in the margins.', use: pageUse, onGet: () => pageGot() });
  G.registerItem({ id: 'page4', name: 'a recipe page (the good one)', desc: 'It has neat handwriting and exact numbers, and there\'s a good doodle of a cat at the bottom.', use: pageUse, onGet: () => pageGot() });
  const pagesOwned = () => PAGES.filter(p => G.has(p)).length;
  function pageGot() {
    G.discover('n_recipebook');
    setTimeout(() => G.ui.toast('You tuck the page into the recipe book (' + pagesOwned() + ' of 4). Its hints are clearer now.'), 0);
    setTimeout(() => { if (visible()) renderPanel(); }, 0);
  }

  G.buffNames.shine = 'the shine potion';
  G.buffNames.strength = 'the strength potion';
  G.buffNames.breath = 'the breathing potion';
  G.buffNames.moonjam = 'the moon jam';
  G.buffNames.ironbark = 'the ironbark';
  G.buffNames.swift = 'the swift draught';
  G.buffNames.lanternoil = 'the lantern oil';

  function drinkTea() {
    if (!G.take('sleepytea')) return;
    const n = Math.floor(600 * G.totalRate());
    console.log('[cauldron] sleepytea: slept 600 s, +' + n + ' fireflies');
    G.ui.dialog([
      { who: '', text: 'You sip the tea, which tastes of feathers and riverbanks, and your eyes get heavy.\n\nYou sit down where you are, just for a moment.' },
      { who: '', text: 'z z z' },
      { who: '', text: 'You wake up with a crick in your neck. About ten minutes have passed, by the feel of it.\n\nThe jar is fuller: ' + G.fmt(n) + ' fireflies wandered in while you were asleep.' },
    ]);
    G.gain(n); G.ui.updateCounter();
    G.discover('n_sleepytea');
  }

  // ---------- field notes ----------
  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  N('n_cauldron', 'things', 'the cauldron', 'A black iron pot on three stubby legs, full of rainwater. There\'s a dent on one side shaped like a face.\n\n' +
    'How it works, as far as you can tell:\n1. Put things in. **How much of each** matters, and so does when they go in.\n2. Light the fire, low or high. It eats {ff|fireflies} every second it burns, and the pot heats up through warm, simmering, boiling and a rolling boil. A low fire settles at a simmer.\n3. Stir it for as many seconds as the brew wants. Press S to start and stop.\n4. Bottle it at the right moment.\n\n' +
    'Twice as much of everything makes twice as much potion. If the pot glows red for more than a moment, the brew burns.\n\nGet anything wrong and you get [[n_sludge]]. Write down what works in the [[n_recipebook]].');
  N('n_recipebook', 'things', 'the recipe book', 'A little book of recipes, with doodles in the margins. Every recipe page you find makes the hints in it a bit less vague.\n\n' +
    'Once you brew something properly, you write the whole recipe down, so you can make it again without guessing.');
  N('n_sludge', 'things', 'sludge', 'What a brew becomes when you get it wrong. It\'s grey-green, lumpy and faintly warm, and it never goes off.\n\n' +
    '{dim|Somebody once wrote that three wrongs make a right.}');
  N('n_sleepytea', 'things', 'sleepy tea', 'You drank the sleepy tea and lost ten minutes. The jar didn\'t lose them: it spent them catching {ff|fireflies}.\n\nThe faster your jar fills on its own, the more a cup is worth.');
  N('n_glowcap', 'things', 'glowcaps', 'Small mushrooms that glow in the dark. They grow wherever the ground is soft, which is most places.\n\nGood in [[n_cauldron]].');
  N('n_riverweed', 'things', 'river weed', 'Slippery green ribbons from the bottom of the river. It smells of cold water.\n\nAlchemists use it for anything to do with breathing, sleeping or feeling better.');
  N('n_glowfish', 'creatures', 'glowfish', 'A fish with a little light inside it. Maybe it swallowed a firefly once.\n\nThe dark doesn\'t bother it.');
  N('n_owlfeather', 'things', 'owl feathers', 'Owls are awake all night, but their feathers make you sleepy.');
  N('n_crystal', 'things', 'cave crystals', 'Crystals from somewhere deep and cold. They soak up light and give it back later, slowly.');
  N('n_frogleg', 'things', 'frog legs', 'Frogs can hop, swim and breathe in odd places. A bit of frog in a brew borrows some of that.\n\nThe frogs are fine. They have spares.');
  N('n_lampwax', 'things', 'lamp wax', 'A lit lamp drips wax as it burns, about a lump every five minutes, and the lump waits on the lamp until somebody scrapes it off. Stand next to the lamp to take it.\n\nOnly one lump fits on a lamp at a time, so it pays to come back. Good in [[n_cauldron]].');
  N('n_moonjam', 'secrets', 'moon jam', 'Two pinches of moth dust to a crystal, brought to a simmer and stirred for exactly thirteen seconds.\n\nThe moth won\'t say why thirteen.');
  N('n_bootsoup', 'secrets', 'boot soup', 'One old boot, a rolling boil, and some belief. It serves three, though you wouldn\'t serve it to anyone you liked.');
  N('n_philosludge', 'secrets', "the philosopher's sludge", 'Three sludges and a rolling boil, then more than twenty seconds of stirring. It\'s three failures, refined into a success.\n\nMags says this is impossible.');
  const ING_NOTE = { glowcap: 'n_glowcap', riverweed: 'n_riverweed', glowfish: 'n_glowfish', owlfeather: 'n_owlfeather', crystal: 'n_crystal', frogleg: 'n_frogleg', lampwax: 'n_lampwax' };

  G.registerSecret('cauldron_moonjam', 'moon jam');
  G.registerSecret('cauldron_bootsoup', 'boot soup');
  G.registerSecret('cauldron_philosludge', "the philosopher's sludge");

  // ---------- recipes ----------
  // steps (in order): {add: {id: ratio}} | {at: stage} | {stir: [min, max]} | {wait: [min, max]} | {bottleAt: stage | [stages]}
  //   at: the stage the pot must be in when the NEXT step starts (or at bottling, if nothing follows)
  //   wait: seconds the pot must have sat in its current stage (since the last step) when the next step starts
  //   Infinity as a max means "no upper limit". Rules: never: ['stir'], maxStage, minStage (the hottest
  //   stage reached during the brew must be <= / >= it), freeStir (stirs are ignored entirely).
  const R = (def) => G.registerRecipe(def);
  R({ id: 'healpotion', output: 'healpotion', qty: 2, steps: [{ add: { glowcap: 2, riverweed: 1 } }, { at: 'warm' }, { stir: [3, 5] }],
    colorWord: 'a hopeful pink', done: 'Two little bottles of pink that fizz when you shake them.',
    hints: ['A page with a pink thumbprint on it. Something about feeling better.',
      'For scrapes, bruises and general bad days. Something that glows, and something from the river, with more of the glowing one.',
      'Two glowcaps for every bit of river weed, all in together. It only wants to be warm.',
      'Two glowcaps to one river weed. Warm it up, and stir it while it\'s warm for a few seconds, five at the most.'] });
  R({ id: 'shinepotion', output: 'shinepotion', qty: 1, steps: [{ add: { glowcap: 2 } }, { at: 'simmering' }, { add: { mothdust: 1 } }, { stir: [6, 9] }],
    colorWord: 'a bright gold', done: 'You bottle the light. It keeps trying to get out past the cork.',
    hints: ['A page that is brighter than the others. It hurts a bit to look at.',
      'For glowing. A pair of glowing mushrooms, and a pinch of something shimmery from someone with wings.',
      'The glowcaps go in first, on their own. The moth dust waits until the pot is properly hot.',
      'Two glowcaps first. When it simmers, a pinch of moth dust, then a good long stir: more than five seconds and fewer than ten.'] });
  R({ id: 'strengthpotion', output: 'strengthpotion', qty: 1, steps: [{ add: { frogleg: 2, glowcap: 1 } }, { at: 'rolling boil' }, { stir: [12, 16] }],
    colorWord: 'a deep red', done: 'A thick red potion. It sloshes heavily in the bottle.',
    hints: ['A page with a fist drawn on it.',
      'For hitting things harder. Legs that jump, two of them, and something that glows.',
      'Two frog legs to a glowcap. It wants the fiercest boil you can give it without burning the pot.',
      'Two frog legs to one glowcap. Start stirring at a rolling boil and keep going for a dozen seconds or so, and turn the fire down before the pot scorches.'] });
  R({ id: 'breathpotion', output: 'breathpotion', qty: 2, steps: [{ add: { riverweed: 1 } }, { at: 'boiling' }, { add: { frogleg: 1, glowfish: 1 } }, { stir: [7, 9] }, { bottleAt: 'warm' }],
    colorWord: 'a clear, bubbly blue', done: 'Two blue bottles. Hold one to your ear and you can hear water.',
    hints: ['A page that crinkles, like it got wet once. Something about breathing.',
      'For breathing where you normally can\'t. It starts with weed from the river, and then something that hops and something that swims.',
      'River weed on its own first. The frog leg and the glowfish go in together once it boils. Don\'t bottle it hot.',
      'River weed first. At the boil, one frog leg and one glowfish, then stir for about eight seconds. Let it cool down to warm before you bottle it.'] });
  R({ id: 'sleepytea', output: 'sleepytea', qty: 1, steps: [{ add: { owlfeather: 1, riverweed: 1 } }, { at: 'warm' }, { wait: [8, 14] }], never: ['stir'], maxStage: 'warm',
    colorWord: 'a drowsy lavender', done: 'A cup of tea, which you put carefully in your satchel. It doesn\'t spill.',
    hints: ['A page with a yawn drawn on it.',
      'For when you\'re tired. A feather from someone who never sleeps, and something from the river.',
      'An owl feather and some river weed, kept warm and never any hotter. At the bottom someone has written DON\'T STIR IT in capitals.',
      'One owl feather to one river weed. Keep it warm, never hotter, for about ten seconds, then bottle it. Don\'t stir it at all.'] });
  R({ id: 'ironbark', output: 'ironbark', qty: 1, steps: [{ add: { crystal: 1, owlfeather: 1 } }, { at: 'boiling' }, { stir: [4, 6] }, { at: 'cold' }, { stir: [1, 2] }],
    colorWord: 'a dark, woody brown', done: 'A bottle of something brown and woody. The cork has gone hard.',
    hints: ['A page with a tree drawn on it. Somebody has drawn a helmet on the tree.',
      'For a skin as tough as bark. Something hard from under the ground, and something soft from the forest.',
      'A cave crystal and an owl feather. Stir it boiling, then let it go all the way cold and stir it once more.',
      'One crystal to one owl feather. Stir it at the boil for about five seconds. Put the fire out, wait until it\'s cold, and give it one short stir before bottling.'] });
  R({ id: 'swiftdraught', output: 'swiftdraught', qty: 2, steps: [{ add: { glowfish: 1, frogleg: 1 } }, { at: 'simmering' }, { stir: [2, 3] }, { bottleAt: 'boiling' }],
    colorWord: 'a fizzy green', done: 'Two thin green bottles that fizz when you tilt them.',
    hints: ['A page where someone has drawn a running man with lines behind him.',
      'For being quicker on your feet. Something that swims fast and something that jumps.',
      'A glowfish and a frog leg. A short stir while it simmers, and bottle it boiling.',
      'One glowfish to one frog leg. Stir it for two or three seconds at a simmer, then turn the fire up and bottle it once it boils.'] });
  R({ id: 'lanternoil', output: 'lanternoil', qty: 1, steps: [{ add: { lampwax: 2, glowcap: 1 } }, { at: 'warm' }, { wait: [5, 10] }, { stir: [3, 6] }],
    colorWord: 'a buttery yellow', done: 'A small bottle of thick yellow oil. It smells of candles.',
    hints: ['A page with a drip of old wax on it.',
      'For a brighter jar. Wax from a lamp that has been burning for a while, and something that glows.',
      'Two lumps of lamp wax to a glowcap. Let it sit warm for a while before you stir it.',
      'Two lumps of lamp wax to one glowcap. Once it\'s warm, leave it for five to ten seconds, then stir it for a few seconds.'] });
  R({ id: 'jarseal', output: 'jarseal', qty: 1, steps: [{ add: { lampwax: 3 } }, { at: 'simmering' }, { add: { crystal: 1 } }, { stir: [10, 12] }, { at: 'warm' }, { add: { mothdust: 1 } }, { stir: [2, 4] }],
    colorWord: 'a pale, waxy gold', done: 'The wax sets into a hard ring with the crystal in the middle of it.',
    hints: ['A page with a jar drawn on it. The lid is shut tight.',
      'For sealing a jar so that nothing gets out and more gets in. Lamp wax, a crystal, and something from the moth.',
      'Three lumps of wax, then a crystal once it simmers, then the moth dust once it has cooled to warm. A long stir after the crystal, and a short one after the dust.',
      'Three lumps of lamp wax. At a simmer, add a crystal and stir for ten to twelve seconds. Let it cool to warm, add a pinch of moth dust and stir it briefly.'] });
  R({ id: 'curiousdraught', output: 'curiousdraught', qty: 3, steps: [{ add: { honeycake: 1, glowcap: 1, frogleg: 1 } }, { at: 'boiling' }, { stir: [5, 8] }, { at: 'simmering' }, { stir: [5, 8] }],
    colorWord: 'purple, then orange, then purple again', done: 'Three bottles of something purple. It\'s a different shade every time you look.',
    hints: ['A page with a question mark drawn on it, and a smaller question mark next to that.',
      'Nobody knows what this one does, including whoever wrote it down. It has cake in it.',
      'A honeycake, a glowcap and a frog leg. Stir it boiling, then stir it again once it has calmed down to a simmer.',
      'One honeycake, one glowcap and one frog leg. Stir for five to eight seconds at the boil, let it drop to a simmer, and stir for five to eight seconds more.'] });
  R({ id: 'smellingsalts', output: 'smellingsalts', qty: 2, steps: [{ add: { hartshorn: 1 } }, { at: 'simmering' }, { add: { riverweed: 2 } }, { stir: [4, 6] }, { bottleAt: 'cold' }],
    colorWord: 'a cloudy white that stings your eyes', done: 'Two little bottles. Even with the corks in, they make your eyes water.',
    hints: ['A page with a sleepy face drawn on it, and the eyes have been scribbled open.',
      'For staying awake when something wants you asleep. A bit of a stag\'s horn, and something from the river.',
      'The hartshorn goes in first, and the river weed once it simmers, twice as much of it. Let it go cold before you bottle it.',
      'One piece of hartshorn. At a simmer, two river weed, then stir for four to six seconds. Put the fire out and bottle it once it\'s cold.'] });
  // secrets (not listed in the book until brewed; the margins hint at them from page 3)
  R({ id: 'moonjam', output: 'moonjam', qty: 1, steps: [{ add: { mothdust: 2, crystal: 1 } }, { at: 'simmering' }, { stir: [13, 13] }], secret: 'cauldron_moonjam', note: 'n_moonjam',
    colorWord: 'a pale, shining silver', done: 'A jar of pale, shining jam.',
    secretHints: ['Something about moths, and a lucky number.', 'Two pinches of moth dust to one crystal. At a simmer, stir for exactly thirteen seconds.'] });
  // "at rolling boil; bottleAt rolling boil (no stir rules)" in the wiki table: the boot goes in, and the
  // pot must be at a rolling boil when you bottle it; any stirring is ignored (freeStir).
  R({ id: 'bootsoup', output: 'bootsoup', qty: 3, steps: [{ add: { oldboot: 1 } }, { bottleAt: 'rolling boil' }], freeStir: true, secret: 'cauldron_bootsoup', note: 'n_bootsoup',
    colorWord: 'a deep, leathery brown', done: 'Three bowls of boot soup. The boot has dissolved.',
    secretHints: ['"Any old boot can be soup, if you believe." Underlined twice.', 'One old boot, alone. Bottle it at a rolling boil. Stir it however you like.'] });
  R({ id: 'philosludge', output: 'philosludge', qty: 1, steps: [{ add: { sludge: 3 } }, { at: 'rolling boil' }, { stir: [21, Infinity] }], secret: 'cauldron_philosludge', note: 'n_philosludge',
    colorWord: 'a deep, shining gold', done: 'The three sludges melt together into one small bottle of something gold.',
    secretHints: ['"Three wrongs make a right." Next to it, a doodle of a puddle.', 'Three sludges. Start stirring at a rolling boil and keep going for more than twenty seconds.'] });

  // ---------- compiling recipes ----------
  // A recipe's steps become { actions: [{type:'add', ratio, at, wait} | {type:'stir', range, at, wait}],
  // bottle: {at: [stages] | null, wait}, never, maxStage, minStage, freeStir }. `at` and `wait` attach to
  // the next add/stir, or to the bottling if nothing follows. Throws a list of problems.
  const STEP_KINDS = ['add', 'at', 'stir', 'wait', 'bottleAt'];
  function compile(r) {
    const errs = [], P = { actions: [], bottle: { at: null, wait: null }, never: r.never || [], maxStage: r.maxStage || null, minStage: r.minStage || null, freeStir: !!r.freeStir };
    const okRange = (v) => Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number' && v[0] >= 0 && v[0] <= v[1];
    const okStage = (v) => STAGES.includes(v);
    if (!Array.isArray(r.steps) || !r.steps.length) return { errs: ['needs steps: [...]'] };
    let pend = { at: null, wait: null };
    r.steps.forEach((s, i) => {
      const keys = s && typeof s === 'object' ? Object.keys(s) : [];
      if (keys.length !== 1 || !STEP_KINDS.includes(keys[0])) { errs.push('step ' + i + ' must have exactly one of ' + STEP_KINDS.join('/') + ': ' + JSON.stringify(s)); return; }
      const k = keys[0], v = s[k];
      if (k === 'add') {
        const ids = v && typeof v === 'object' ? Object.keys(v) : [];
        if (!ids.length || ids.some(id => !Number.isInteger(v[id]) || v[id] < 1)) errs.push('step ' + i + ' add needs {id: whole number >= 1}: ' + JSON.stringify(v));
        P.actions.push({ type: 'add', ratio: v, at: pend.at, wait: pend.wait }); pend = { at: null, wait: null };
      } else if (k === 'stir') {
        if (!okRange(v)) errs.push('step ' + i + ' stir needs [min, max] seconds: ' + JSON.stringify(v));
        P.actions.push({ type: 'stir', range: v, at: pend.at, wait: pend.wait }); pend = { at: null, wait: null };
      } else if (k === 'at') {
        if (!okStage(v)) errs.push('step ' + i + ' at: unknown stage "' + v + '" (stages: ' + STAGES.join(', ') + ')');
        if (pend.at) errs.push('step ' + i + ': two at steps in a row');
        if (pend.wait) errs.push('step ' + i + ': put at before wait, not after');
        pend.at = v;
      } else if (k === 'wait') {
        if (!okRange(v)) errs.push('step ' + i + ' wait needs [min, max] seconds: ' + JSON.stringify(v));
        if (pend.wait) errs.push('step ' + i + ': two wait steps in a row');
        pend.wait = v;
      } else { // bottleAt
        const st = Array.isArray(v) ? v : [v];
        if (i !== r.steps.length - 1) errs.push('step ' + i + ': bottleAt must be the last step');
        if (pend.at) errs.push('step ' + i + ': an at right before bottleAt is ambiguous; use bottleAt alone');
        for (const x of st) if (!okStage(x)) errs.push('step ' + i + ' bottleAt: unknown stage "' + x + '"');
        P.bottle = { at: st, wait: pend.wait }; pend = { at: null, wait: null };
      }
    });
    if (pend.at || pend.wait) P.bottle = { at: pend.at ? [pend.at] : null, wait: pend.wait };
    if (!P.actions.some(a => a.type === 'add')) errs.push('needs at least one add step');
    if (P.actions[0] && P.actions[0].type !== 'add') errs.push('the first step that does something must be an add (you can\'t stir an empty pot)');
    if (!Array.isArray(P.never) || P.never.some(x => x !== 'stir')) errs.push('never: only [\'stir\'] is supported');
    const stirs = P.actions.some(a => a.type === 'stir');
    if (P.never.includes('stir') && stirs) errs.push('never: [\'stir\'] but the steps stir');
    if (P.freeStir && stirs) errs.push('freeStir but the steps stir');
    if (P.freeStir && P.never.includes('stir')) errs.push('freeStir and never: [\'stir\'] contradict');
    for (const k of ['maxStage', 'minStage']) if (P[k] && !okStage(P[k])) errs.push(k + ': unknown stage "' + P[k] + '"');
    return { errs, P };
  }
  const recipeIds = (r) => { const s = new Set(); for (const a of r._proc.actions) if (a.type === 'add') for (const id in a.ratio) s.add(id); return s; };

  // Validate and compile once everything has loaded. Guest ingredients (owned by zones that may not be
  // written yet) are only noted; anything else unknown is a programmer error. Errors thrown inside G.emit
  // listeners are only logged, so problems are collected and re-thrown from a timer as an uncaught error
  // (a page error in playtests).
  G.on('boot', () => {
    const errs = [];
    for (const id of Object.values(ING_NOTE)) if (!G.data.notes[id]) errs.push('missing field note ' + id);
    for (const r of Object.values(G.data.recipes)) {
      const bad = (m) => errs.push('recipe ' + (r.id || '?') + ': ' + m);
      for (const k of ['id', 'output', 'colorWord', 'done']) if (!r[k]) bad('missing ' + k);
      if (!Number.isInteger(r.qty) || r.qty < 1) bad('qty must be a whole number >= 1');
      if (r.ingredients || r.heat || r.stirs || r.simmer) bad('uses the v1 shape (ingredients/heat/stirs/simmer); write steps: [...] (docs/wiki/31-cauldron.md)');
      const { errs: ce, P } = compile(r);
      ce.forEach(bad);
      if (!ce.length) r._proc = P;
      if (!G.data.items[r.output]) bad('unknown output item ' + r.output);
      if (r.note && !G.data.notes[r.note]) bad('unknown note ' + r.note);
      if (r.secret && !G.data.secrets[r.secret]) bad('unknown secret ' + r.secret);
      if (r.secret ? !(Array.isArray(r.secretHints) && r.secretHints.length === 2) : !(Array.isArray(r.hints) && r.hints.length === 4)) bad(r.secret ? 'needs secretHints: [vague, clear]' : 'needs hints: [4 strings] (0..3 pages)');
      if (!P) continue;
      for (const id of recipeIds(r)) {
        if (!G.data.items[id]) {
          if (GUEST[id]) console.log('[cauldron] recipe', r.id, 'needs', id, 'which is not registered yet (owned by another file); unbrewable until it exists');
          else bad('unknown ingredient ' + id);
        } else if (!isIngredient(id)) bad('ingredient ' + id + ' is not on the shelf: give its item def ingredient:true');
      }
    }
    if (errs.length) setTimeout(() => { throw new Error('[cauldron] ' + errs.join('; ')); });
  });

  // ---------- state ----------
  // addOpen: the last log step is an add that later clicks may join (cleared by a stage change or a stir)
  const freshBrew = () => ({ pot: {}, units: 0, log: [], peak: 0, scorchT: 0, stirring: false, stirT: 0, addOpen: false });
  // clock: seconds the process has run (only advances while it runs); stageAt / lastAct are clock times
  const freshState = () => Object.assign({ v: 2, temp: 0, stage: 'cold', fire: 'off', fireAcc: 0, clock: 0, stageAt: 0, lastAct: 0, amount: 1, known: {}, brews: 0, met: false }, freshBrew());
  function C() {
    const c = G.state.cauldron;
    if (!c) return (G.state.cauldron = freshState());
    if (c.v !== 2) return migrateV1(c);
    return c;
  }
  const clearBrew = (c) => Object.assign(c, freshBrew());

  // v1 -> v2 (wiki "Save migration"): a filling v1 pot gives its ingredients back; a v1 brew that was
  // already simmering (or done) has its result bottled at once (its ingredients went into that result,
  // so they are not returned as well). known / brews / met carry over.
  function migrateV1(old) {
    const c = Object.assign(freshState(), { known: old.known || {}, brews: old.brews || 0, met: !!old.met });
    G.state.cauldron = c;
    let what;
    if (old.phase === 'simmer' || old.phase === 'ready') {
      const r = old.result && old.result !== 'sludge' ? G.data.recipes[old.result] : null;
      if (r) {
        G.give(r.output, r.qty, true); what = 'bottled ' + r.output + ' x' + r.qty;
        if (!c.known[r.id]) { // first time: the same awards as bottling it (a secret must not be lost)
          c.known[r.id] = Date.now();
          setTimeout(() => { G.discover('n_recipebook'); if (r.note) G.discover(r.note); if (r.secret) G.findSecret(r.secret); }, 0); // after the UI is built (startup)
        }
      } else { G.give('sludge', 1, true); G.addCount('sludge'); what = 'bottled sludge (v1 result ' + old.result + ')'; }
    } else {
      const back = {};
      for (const id of Array.isArray(old.pot) ? old.pot : []) { G.give(id, 1, true); back[id] = (back[id] || 0) + 1; }
      what = 'returned ' + (Object.keys(back).length ? JSON.stringify(back) : 'nothing (empty pot)');
    }
    console.log('[cauldron] migrated a v1 brew (phase ' + old.phase + '): ' + what);
    if (what !== 'returned nothing (empty pot)') setTimeout(() => G.ui && G.ui.toast(old.phase === 'fill' ? 'The things you left in the cauldron are back in your satchel.' : 'The brew you left in the cauldron has been bottled for you.', 5000), 600);
    return c;
  }
  const onLoad = () => {
    const c = C();
    if (c.stirring) endStir(true); // stirring needs you there; a saved stir ends where it was
    c.stage = stageOf(c.temp);
  };
  G.on('boot', onLoad); G.on('load', onLoad);

  // ---------- judging ----------
  // The log: {at: stage, held: seconds in that stage since the last step} before every add/stir,
  // {add: {id: qty}} (consecutive clicks at the same stage merge), {stir: whole seconds, stage: at stop}.
  function playerActions(log) {
    const acts = []; let at = { at: 'cold', held: 0 };
    for (const e of log) {
      if ('at' in e) at = e;
      else if (e.add) acts.push({ type: 'add', items: e.add, at: at.at, held: at.held });
      else if ('stir' in e) acts.push({ type: 'stir', secs: e.stir, at: at.at, held: at.held, end: e.stage });
    }
    return acts;
  }
  // Compare a player's actions + bottling moment + hottest stage with one recipe.
  // -> {ok: true, recipe, k} or {ok: false, recipe, kind, i, depth, ra?, pa?}
  function match(r, acts, end, peak) {
    const P = r._proc;
    const fail = (kind, i, extra) => Object.assign({ ok: false, recipe: r, kind, i, depth: i }, extra);
    if (P.never.includes('stir')) { const j = acts.findIndex(a => a.type === 'stir'); if (j >= 0) return fail('stirred', j); }
    const A = P.freeStir ? acts.filter(a => a.type !== 'stir') : acts.slice();
    if (P.maxStage && peak > sIdx(P.maxStage)) return fail('tooHotOverall', 0);
    if (P.minStage && peak < sIdx(P.minStage)) return fail('neverHot', 0);
    let k = null;
    for (let i = 0; i < Math.max(A.length, P.actions.length); i++) {
      const ra = P.actions[i], pa = A[i];
      if (!ra) return fail('extra', i, { pa });
      if (!pa) return fail('missing', i, { ra });
      if (ra.type !== pa.type) return fail('order', i, { ra, pa });
      if (ra.type === 'add') {
        const rk = Object.keys(ra.ratio), pk = Object.keys(pa.items);
        // Clicks at one stage merge into one add, so a player who was already at the stage the recipe's
        // next add wants (e.g. simmering before the glowcaps went in) has one add where the recipe has two.
        // If the add is exactly the union of this and the following recipe adds, split it to match; the
        // split parts keep the player's stage, so `at` still has to fit ("too cold when you put in X").
        if (pk.length > rk.length && rk.every(id => id in pa.items)) {
          const parts = []; let j = i, left = new Set(pk);
          while (left.size && P.actions[j] && P.actions[j].type === 'add' && Object.keys(P.actions[j].ratio).every(id => left.has(id))) {
            const ids = Object.keys(P.actions[j].ratio); ids.forEach(id => left.delete(id));
            parts.push(Object.assign({}, pa, { items: Object.fromEntries(ids.map(id => [id, pa.items[id]])), held: j === i ? pa.held : 0 }));
            j++;
          }
          if (!left.size && parts.length > 1) { A.splice(i, 1, ...parts); i--; continue; }
        }
        if (rk.length !== pk.length || rk.some(id => !(id in pa.items))) {
          const sub = pk.every(id => id in ra.ratio), sup = rk.every(id => id in pa.items);
          return fail(sub ? 'together' : sup ? 'early' : 'wrongAdd', i, { ra, pa });
        }
        const ks = rk.map(id => pa.items[id] / ra.ratio[id]);
        if (!ks.every(x => x === ks[0] && Number.isInteger(x))) return fail('ratio', i, { ra, pa });
        if (k !== null && ks[0] !== k) return fail('batch', i, { ra, pa });
        k = ks[0];
      }
      if (ra.at && pa.at !== ra.at) return fail(sIdx(pa.at) > sIdx(ra.at) ? 'hot' : 'cold', i, { ra, pa });
      if (ra.wait && pa.held < ra.wait[0]) return fail('waitShort', i, { ra, pa });
      if (ra.wait && pa.held > ra.wait[1]) return fail('waitLong', i, { ra, pa });
      if (ra.type === 'stir' && pa.secs < ra.range[0]) return fail('stirShort', i, { ra, pa });
      if (ra.type === 'stir' && pa.secs > ra.range[1]) return fail('stirLong', i, { ra, pa });
    }
    const b = P.bottle, n = A.length + 0.5;
    if (b.at && !b.at.includes(end.stage)) return fail(sIdx(end.stage) > Math.max(...b.at.map(sIdx)) ? 'bottleHot' : 'bottleCold', n);
    if (b.wait && end.held < b.wait[0]) return fail('waitShort', n, { bottle: true });
    if (b.wait && end.held > b.wait[1]) return fail('waitLong', n, { bottle: true });
    return { ok: true, recipe: r, k };
  }
  // First recipe that matches wins. Otherwise the near miss comes from the recipe whose ingredients are
  // exactly the ones the player used and that matched furthest; with no such recipe there is no hint.
  function judgeLog(log, end, peak) {
    const acts = playerActions(log), used = new Set();
    for (const a of acts) if (a.type === 'add') for (const id in a.items) used.add(id);
    let best = null;
    for (const r of Object.values(G.data.recipes)) {
      if (!r._proc) continue;
      const m = match(r, acts, end, peak);
      if (m.ok) return m;
      const ids = recipeIds(r);
      if (ids.size === used.size && [...used].every(id => ids.has(id)) && (!best || m.depth > best.depth)) best = m;
    }
    if (best) best.text = missText(best);
    return { ok: false, miss: best };
  }

  // ---------- narration ----------
  let msgEl = null, lastMsg = '';
  function say(text) {
    lastMsg = text;
    if (!msgEl) return;
    msgEl.textContent = text; msgEl.classList.remove('fresh'); void msgEl.offsetWidth; msgEl.classList.add('fresh');
  }
  // "the glowcaps and the river weed" (the player's own add step, for near-miss lines)
  const itemsPhrase = (items) => andList(Object.keys(items).map(id => 'the ' + unitName(id, items[id]).replace(/^(pinch|pinches|lump|lumps) of /, '')));
  function missText(m) {
    const P = m.recipe._proc, nStirs = P.actions.filter(a => a.type === 'stir').length;
    const stirName = (i) => nStirs > 1 ? 'the ' + ORD[P.actions.slice(0, i).filter(a => a.type === 'stir').length] + ' stir' : 'the stir';
    const addOrd = (i) => ORD[P.actions.slice(0, i).filter(a => a.type === 'add').length];
    // what the player did at the mismatching step, for "when you <did>"; no player action = the bottling
    const did = () => {
      if (m.bottle || !m.pa) return 'bottled it';
      if (m.pa.type === 'add') return 'put in ' + itemsPhrase(m.pa.items);
      return nStirs > 1 ? 'started ' + stirName(m.i) : 'started stirring';
    };
    switch (m.kind) {
      case 'stirred': return '(It smelled nearly right, but the stirring spoiled it.)';
      case 'tooHotOverall': return '(It smelled nearly right, but at some point it got too hot.)';
      case 'neverHot': return '(It smelled nearly right, but it never got hot enough.)';
      case 'extra': return m.pa.type === 'stir' ? '(That was nearly right, until the extra stir.)' : '(That was nearly right, until you put in ' + itemsPhrase(m.pa.items) + '.)';
      case 'missing': return m.ra.type === 'stir' ? '(It was going well, but it wanted another stir before you bottled it.)' : '(It was going well, but something else needed to go in.)';
      case 'order': return m.pa.type === 'stir' ? '(The right things, but you started stirring before everything was in.)' : '(The right things, but ' + itemsPhrase(m.pa.items) + ' went in before it had been stirred.)';
      case 'together': return '(The right things, but some of them wanted to go in together.)';
      case 'early': return '(The right things, but you put something in too early.)';
      case 'wrongAdd': return '(The right things, you think, but not in the right order.)';
      case 'ratio': return '(The right things, but not in the right amounts.)';
      case 'batch': return '(The right things, but the amounts in the ' + addOrd(m.i) + ' lot didn\'t match the first.)';
      case 'hot': return '(It was too hot when you ' + did() + '.)';
      case 'cold': return '(It was too cold when you ' + did() + '.)';
      case 'waitShort': return '(It needed to sit longer before you ' + did() + '.)';
      case 'waitLong': return '(It sat for too long before you ' + did() + '.)';
      case 'stirShort': return nStirs > 1 ? '(That was close, but you stopped ' + stirName(m.i) + ' too soon.)' : '(That was close, but you stopped stirring too soon.)';
      case 'stirLong': return nStirs > 1 ? '(That was close, but ' + stirName(m.i) + ' went on too long.)' : '(That was close, but you stirred it for too long.)';
      case 'bottleHot': return '(It smelled right, but it was too hot when you bottled it.)';
      case 'bottleCold': return '(It smelled right, but it was too cold when you bottled it.)';
    }
    throw new Error('[cauldron] no near-miss text for ' + m.kind);
  }

  // A recipe's exact procedure in plain words, generated from its steps (the book with 4 pages, and
  // every brewed recipe). e.g. "Two glowcaps to one river weed. Bring it up to warm, then stir for three to five seconds. Bottle it."
  function procText(r) {
    const P = r._proc, out = [];
    let prev = 'cold';
    const range = (v) => v[0] === v[1] ? 'exactly ' + word(v[0]) : v[1] === Infinity ? 'at least ' + word(v[0]) : word(v[0]) + ' to ' + word(v[1]);
    const lead = (at, wait) => {
      let s = '';
      if (at) {
        s = sIdx(at) > sIdx(prev) ? 'bring it up to ' + TO[at] : sIdx(at) < sIdx(prev) ? (at === 'cold' ? 'let it go cold' : 'let it cool to ' + TO[at]) : 'keep it ' + ADJ[at];
        prev = at;
      }
      if (wait) s += (s ? ' and leave it there for ' : 'leave it for ') + range(wait) + ' seconds';
      return s;
    };
    P.actions.forEach((a, i) => {
      const l = lead(a.at, a.wait);
      const ids = a.type === 'add' ? Object.keys(a.ratio) : [];
      let body;
      if (a.type === 'add' && i === 0 && !l) { out.push(cap(ids.length === 2 ? amountPhrase(ids[0], a.ratio[ids[0]]) + ' to ' + amountPhrase(ids[1], a.ratio[ids[1]]) : andList(ids.map(id => amountPhrase(id, a.ratio[id])))) + '.'); return; }
      if (a.type === 'add') body = 'add ' + andList(ids.map(id => amountPhrase(id, a.ratio[id])));
      else body = 'stir for ' + range(a.range) + ' ' + (a.range[0] === 1 && a.range[1] === 1 ? 'second' : 'seconds');
      out.push(cap(l ? l + ', then ' + body : body) + '.');
    });
    const b = P.bottle;
    if (b.at && b.at.length > 1) out.push(cap((b.wait ? lead(null, b.wait) + ', then b' : 'B') + 'ottle it while it is ' + b.at.map(x => ADJ[x]).join(' or ') + '.'));
    else { const l = lead(b.at && b.at[0], b.wait); out.push(l ? cap(l) + ', then bottle it.' : 'Bottle it.'); }
    if (P.never.includes('stir')) out.push('Don\'t stir it at all.');
    if (P.freeStir) out.push('Stir it or don\'t, as you like.');
    if (P.maxStage) out.push('Never let it get hotter than ' + ADJ[P.maxStage] + '.');
    if (P.minStage) out.push('It has to reach ' + TO[P.minStage] + ' at some point.');
    return out.join(' ');
  }

  const SLUDGE_LINES = [
    'It turns grey, then a darker grey. You have made sludge.',
    'It\'s sludge again, and this one burps.',
    'You\'ve made more sludge, and it smells worse than the last one.',
    'It\'s sludge. You\'re starting to tell your sludges apart, and this one has a lump like a nose.',
    'The sludge sets into a small hill.',
    'It\'s sludge. Mags would say she told you so.',
    'It\'s sludge, but it\'s your sludge.',
    'Two of the bubbles in this sludge look like eyes.',
    'That\'s your ninth sludge. You could open a sludge shop, if anyone wanted sludge.',
    'That makes ten sludges. The recipe book might help.',
    'This is sludge number eleven, and it has the same face as the dent on the cauldron.',
    'This is sludge number twelve, and your satchel is starting to smell.',
  ];
  const SLUDGE_MORE = ['It\'s sludge, as usual.', 'It\'s more sludge.', 'That\'s sludge again.', 'It\'s sludge.', 'It\'s sludge. People say three wrongs make a right.'];
  const RISE = {
    warm: 'The water starts to steam.',
    simmering: 'Small bubbles come up, and it starts to simmer.',
    boiling: 'It\'s boiling now.',
    'rolling boil': 'It\'s at a rolling boil, and it splashes over the rim.',
    scorching: 'The bottom of the pot is glowing red. The brew will burn if you leave it like this.',
  };
  const FALL = {
    'rolling boil': 'The pot stops glowing.',
    boiling: 'It settles down to an ordinary boil.',
    simmering: 'It calms down to a simmer.',
    warm: 'The bubbling stops. It\'s just warm now.',
    cold: 'It has gone cold.',
  };

  // ---------- actions (also exposed as G.cauldron for playtests) ----------
  let anim = { drops: [], splash: 0, flare: 0, face: null, faceT: 0 };
  function changed() { if (visible()) renderPanel(); }
  const held = (c) => Math.round((c.clock - Math.max(c.stageAt, c.lastAct)) * 100) / 100;
  const atEntry = (c) => ({ at: c.stage, held: held(c) });

  function add(id, n) {
    const c = C();
    if (!isIngredient(id)) throw new Error('[cauldron] ' + id + ' is not a cauldron ingredient');
    if (n != null && !(Number.isInteger(n) && n >= 1)) throw new Error('[cauldron] add(' + id + ', n): n must be a whole number >= 1, got ' + n);
    const have = G.qty(id);
    if (!have) return say('You reach for ' + G.item(id).name + ' and find you have none left.');
    const room = CAP - c.units;
    if (room <= 0) return say('The cauldron is full to the brim. It holds forty things at most.');
    const want = n != null ? n : c.amount === 'all' ? have : c.amount;
    const q = Math.min(want, have, room);
    if (c.stirring) endStir(true);
    const last = c.log[c.log.length - 1];
    if (c.addOpen && last && last.add) last.add[id] = (last.add[id] || 0) + q; // same lot: no stage change or stir since it began
    else { c.log.push(atEntry(c)); c.log.push({ add: { [id]: q } }); c.addOpen = true; }
    if (!c.units) c.peak = sIdx(c.stage); // the brew starts now
    G.take(id, q);
    c.pot[id] = (c.pot[id] || 0) + q; c.units += q; c.lastAct = c.clock;
    for (let i = 0; i < Math.min(q, 4); i++) anim.drops.push({ glyph: ingInfo(id).glyph || 'o', color: ingInfo(id).color || '#999', y: -i * 0.8, x: 18 + Math.floor(Math.random() * 10) });
    console.log('[cauldron] add', id, 'x' + q, 'at', c.stage, '(' + c.temp.toFixed(1) + ') -> pot', JSON.stringify(c.pot), c.units + '/' + CAP);
    say((q === 1 ? DROP[id] || 'In it goes. Plop.' : 'In go ' + amountPhrase(id, q) + '.') + (q < want && q === room ? ' That fills the cauldron to the brim.' : ''));
    changed();
  }
  function setAmount(a) {
    if (![1, 5, 'all'].includes(a)) throw new Error('[cauldron] amount must be 1, 5 or "all", got ' + a);
    C().amount = a; changed();
  }
  function tipOut() {
    const c = C();
    if (c.stirring) endStir(true);
    if (!c.units) return say('There\'s only rainwater in it.');
    console.log('[cauldron] tipped out', JSON.stringify(c.pot), 'log', JSON.stringify(c.log));
    clearBrew(c); c.lastAct = c.clock;
    say('You tip the brew out on the ground and fill the cauldron up again with rainwater.');
    changed();
  }
  function fire(level) {
    const c = C();
    if (!FIRE[level]) throw new Error('[cauldron] fire must be off, low or high, got ' + level);
    if (c.fire === level) return;
    const from = c.fire;
    if (level !== 'off' && from === 'off') {
      if (!G.spend(FIRE[level].cost)) { console.log('[cauldron] fire', level, 'refused: cannot pay', FIRE[level].cost); return say('You don\'t have enough fireflies to keep a fire going.'); }
      G.ui.updateCounter(); c.fireAcc = 0; anim.flare = 0.6;
    }
    c.fire = level;
    console.log('[cauldron] fire', from, '->', level, 'at temp', c.temp.toFixed(1));
    say(level === 'off' ? 'You put the fire out.' : level === 'low' ? (from === 'high' ? 'You let the fire die down to a small one.' : 'You light a small fire under the pot. It eats one firefly a second.') : 'You build the fire up high. It eats four fireflies a second.');
    changed();
  }
  function stir() {
    const c = C();
    if (c.stirring) return endStir(false);
    if (!c.units) return say('There\'s only rainwater in it. Put something in first.');
    c.log.push(atEntry(c));
    c.stirring = true; c.stirT = 0; c.addOpen = false;
    console.log('[cauldron] stir start at', c.stage);
    say('You start stirring.');
    changed();
  }
  function endStir(quiet) {
    const c = C();
    if (!c.stirring) return;
    const secs = Math.floor(c.stirT + 1e-6);
    c.stirring = false; c.stirT = 0;
    c.log.push({ stir: secs, stage: c.stage }); c.lastAct = c.clock;
    console.log('[cauldron] stir stop:', secs, 's, now', c.stage);
    if (!quiet) say('You stop stirring after ' + secs + ' ' + G.pl(secs, 'second', 'seconds') + '.');
    changed();
  }
  function makeSludge(units, extra, why) {
    const q = Math.max(1, Math.floor(units / 3));
    const n = G.addCount('sludge');
    G.give('sludge', q, true);
    G.discover('n_sludge');
    console.log('[cauldron] result: sludge x' + q + ' (' + why + '; sludge brew #' + n + ')');
    anim.face = 'sludge'; anim.faceT = 2.5;
    G.ui.toast('+ ' + (q > 1 ? q + ' x sludge' : 'some sludge'));
    return n;
  }
  function burn() {
    const c = C(), units = c.units;
    console.log('[cauldron] scorched for', SCORCH_BURN, 's: the brew burns. pot', JSON.stringify(c.pot), 'log', JSON.stringify(c.log));
    clearBrew(c); c.lastAct = c.clock;
    makeSludge(units, '', 'burned');
    say('The brew catches on the bottom of the pot and burns. What\'s left is sludge.');
    changed();
  }
  function bottle() {
    const c = C();
    if (c.stirring) endStir(true);
    if (!c.units) return say('There\'s nothing in it but rainwater, so there\'s nothing to bottle.');
    const end = { stage: c.stage, held: held(c) }, units = c.units;
    const j = judgeLog(c.log, end, c.peak);
    console.log('[cauldron] bottle: log ' + JSON.stringify(c.log) + ', bottled at ' + end.stage + ' after ' + end.held + ' s there, hottest ' + STAGES[c.peak] +
      ' -> ' + (j.ok ? 'matches ' + j.recipe.id + ' (batch ' + j.k + ')' : 'no recipe' + (j.miss ? '; closest ' + j.miss.recipe.id + ', first mismatch: ' + j.miss.kind + ' at step ' + j.miss.i : '; no recipe uses exactly these ingredients')));
    c.brews = (c.brews || 0) + 1;
    clearBrew(c); c.lastAct = c.clock;
    if (j.ok) bottled(j.recipe, j.k);
    else {
      const n = makeSludge(units, j.miss && j.miss.text, j.miss ? 'near miss ' + j.miss.recipe.id + ': ' + j.miss.kind : 'no match');
      say((SLUDGE_LINES[n - 1] || G.pick(SLUDGE_MORE)) + (j.miss ? '\n' + j.miss.text : ''));
    }
    changed();
  }
  function bottled(r, k) {
    const c = C(), q = r.qty * k;
    G.give(r.output, q, true);
    const isNew = !c.known[r.id];
    if (isNew) c.known[r.id] = Date.now();
    console.log('[cauldron] result: ' + r.output + ' x' + q + ' (recipe ' + r.id + ', batch ' + k + ')' + (isNew ? ', new recipe written down' : ''));
    anim.face = 'happy'; anim.faceT = 2.5;
    say('The brew turns ' + r.colorWord + '. ' + (k === 1 ? r.done : 'There\'s enough to ' + (CONTAINER[r.output] || ['fill', 'bottles'])[0] + ' ' + word(q) + ' ' + (CONTAINER[r.output] || ['fill', 'bottles'])[1] + '.'));
    G.ui.toast('+ ' + (q > 1 ? q + ' x ' + bare(r.output) : G.item(r.output).name));
    if (isNew) {
      setTimeout(() => G.ui.toast('You write the recipe in your book.'), 300);
      G.discover('n_recipebook');
      if (r.note) G.discover(r.note);
      if (r.secret) G.findSecret(r.secret);
    }
  }

  // ---------- the process (runs only while the tab is visible, or via G.cauldron.tick) ----------
  function advance(dt) {
    const c = C(), f = FIRE[c.fire];
    if (c.fire === 'off') c.temp = Math.max(0, c.temp - COOL * dt);
    else if (c.fire === 'low') c.temp = c.temp > f.target ? Math.max(f.target, c.temp - f.down * dt) : Math.min(f.target, c.temp + f.up * dt);
    else c.temp = Math.min(TEMP_MAX, c.temp + f.up * dt);
    c.clock += dt;
    if (c.fire !== 'off') {
      c.fireAcc += dt;
      if (c.fireAcc >= 1 - 1e-6) {
        c.fireAcc = Math.max(0, c.fireAcc - 1);
        if (!G.spend(f.cost)) {
          console.log('[cauldron] fire', c.fire, 'went out: could not pay', f.cost, 'fireflies');
          c.fire = 'off'; c.fireAcc = 0;
          say('The fire goes out. You\'ve run out of fireflies to feed it.');
          changed();
        }
        G.ui.updateCounter();
      }
    }
    const st = stageOf(c.temp);
    if (st !== c.stage) {
      const up = sIdx(st) > sIdx(c.stage);
      c.stage = st; c.stageAt = c.clock; c.addOpen = false;
      if (c.units) { c.peak = Math.max(c.peak, sIdx(st)); say((up ? RISE : FALL)[st]); }
    }
    if (c.stirring) c.stirT += dt;
    if (c.units && st === 'scorching') { c.scorchT += dt; if (c.scorchT >= SCORCH_BURN - 1e-6) burn(); }
    else c.scorchT = 0;
  }
  function tick(dt) {
    if (!(dt >= 0)) throw new Error('[cauldron] tick(dt) needs seconds >= 0, got ' + dt);
    let left = dt;
    while (left > 1e-9) { const d = Math.min(0.1, left); advance(d); left -= d; }
  }

  function judgeNow() {
    const c = C();
    const j = judgeLog(c.log, { stage: c.stage, held: held(c) }, c.peak);
    return { ok: j.ok, recipe: j.ok ? j.recipe.id : null, k: j.ok ? j.k : 0, miss: j.miss ? { recipe: j.miss.recipe.id, kind: j.miss.kind, step: j.miss.i, text: j.miss.text } : null };
  }
  G.cauldron = {
    add, amount: setAmount, tipOut, fire, stir, bottle, tick, say,
    judge: judgeNow,
    state: () => JSON.parse(JSON.stringify(C())),
    message: () => lastMsg,
    procText: (id) => procText(G.data.recipes[id]),
  };

  G.on('item', (id, q) => {
    if (q > 0 && ING_NOTE[id]) G.discover(ING_NOTE[id]);
    if (visible()) renderPanel();
  });
  G.on('buff', () => { if (visible()) renderBuffs(); });
  G.on('tick', () => { if (visible()) renderBuffs(); });

  // ---------- the art ----------
  const W = 47, STEAM = 6;
  // pot rows: [startX, string]. '#' = liquid surface cells.
  const POT = [
    [8, '.-' + '~'.repeat(26) + '-.'],
    [6, ".'" + '#'.repeat(30) + "'."],
    [5, '(' + '#'.repeat(34) + ')'],
    [5, "|'-." + '_'.repeat(28) + ".-'|"],
    [5, '|' + ' '.repeat(34) + '|'],
    [4, '/' + ' '.repeat(36) + '\\'],
    [3, '|' + ' '.repeat(38) + '|'],
    [3, '|' + ' '.repeat(38) + '|'],
    [3, '|' + ' '.repeat(38) + '|'],
    [4, '\\' + ' '.repeat(36) + '/'],
    [5, "'." + ' '.repeat(32) + ".'"],
    [7, "'-." + '_'.repeat(24) + ".-'"],
  ];
  const H = STEAM + POT.length + 5; // + legs/fire (3) + logs + ground
  const FIRE_TOP = STEAM + POT.length; // first fire row
  const LOG_ROW = FIRE_TOP + 3, GROUND = LOG_ROW + 1;

  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgb = (a) => 'rgb(' + a.map(v => Math.round(G.clamp(v, 0, 255))).join(',') + ')';
  const mix = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
  let shown = hex(WATER); // displayed brew color, eased toward the target

  function targetColor() {
    const c = C();
    if (anim.face === 'sludge' && anim.faceT > 0) return hex(SLUDGE);
    if (!c.units) return hex(WATER);
    // water counts as 3 units, so a pinch of something tints the pot without turning it
    const acc = hex(WATER).map(v => v * 3); let w = 3;
    for (const id in c.pot) { const h = hex(ingInfo(id).color || '#888888'); for (let i = 0; i < 3; i++) acc[i] += h[i] * c.pot[id]; w += c.pot[id]; }
    const col = acc.map(v => v / w);
    return c.stage === 'scorching' ? mix(col, [60, 40, 20], 0.5) : col;
  }
  // flame size: the fire setting, plus a little more as the pot gets very hot
  const fireLevel = () => { const c = C(); if (c.fire === 'off') return 0; return Math.min(6, (c.fire === 'low' ? 2 : 4) + Math.max(0, sIdx(c.stage) - 3)); };
  // pseudo-noise for flames
  const noise = (x, t) => Math.sin(x * 1.7 + t * 9.1) * 0.5 + Math.sin(x * 0.63 - t * 5.3) * 0.5;

  let steam = []; // {x, y, vx, life, max}
  let t = 0, acc = 0;
  function step(dt) {
    t += dt;
    const c = C(), si = sIdx(c.stage);
    shown = mix(shown, targetColor(), Math.min(1, dt * 2.5));
    const rate = si * 2.2 + 0.3;
    if (Math.random() < rate * dt) steam.push({ x: G.rand(10, 36), y: STEAM - 0.5, vx: G.rand(-0.8, 0.8), life: 0, max: G.rand(1.6, 3.4) });
    for (const s of steam) { s.life += dt; s.y -= dt * (1.6 + si * 0.3); s.x += (s.vx + Math.sin(t * 2 + s.max * 3) * 0.6) * dt; }
    steam = steam.filter(s => s.life < s.max && s.y > -1);
    for (const d of anim.drops) d.y += dt * 14;
    if (anim.drops.some(d => d.y >= STEAM + 1)) anim.splash = 0.5;
    anim.drops = anim.drops.filter(d => d.y < STEAM + 1);
    anim.splash = Math.max(0, anim.splash - dt);
    anim.flare = Math.max(0, anim.flare - dt);
    anim.faceT = Math.max(0, anim.faceT - dt);
  }

  function draw() {
    const c = C(), lvl = fireLevel(), si = sIdx(c.stage);
    const ch = [], col = [];
    for (let y = 0; y < H; y++) { ch.push(new Array(W).fill(' ')); col.push(new Array(W).fill(null)); }
    const put = (x, y, s, color) => { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= H) return; for (let i = 0; i < s.length; i++) { if (x + i < 0 || x + i >= W) continue; ch[y][x + i] = s[i]; col[y][x + i] = color; } };
    const brew = rgb(shown), brewHi = rgb(mix(shown, [255, 255, 255], 0.35)), brewLo = rgb(mix(shown, [5, 5, 7], 0.35));
    const hot = G.clamp((c.temp - 80) / 40, 0, 1); // the belly glows red as it nears scorching
    const iron = rgb(mix(hex(IRON), [170, 60, 40], hot * 0.8 + (anim.flare > 0 ? 0.1 : 0)));
    const rim = rgb(mix(hex('#7d796f'), shown, 0.15));
    const bub = [0.01, 0.04, 0.12, 0.24, 0.38, 0.45][si];
    const sludgy = anim.face === 'sludge' && anim.faceT > 0;
    // pot
    POT.forEach(([sx, s], j) => {
      const y = STEAM + j;
      for (let i = 0; i < s.length; i++) {
        const x = sx + i, k = s[i];
        if (k === '#') {
          // liquid surface
          let g;
          const r = Math.random();
          if (sludgy) g = r < 0.2 ? G.pick(['@', 'O', '%']) : r < 0.55 ? '~' : '-';
          else if (si === 0) g = Math.sin(x * 0.5 + t * 0.6 + j) > 0.6 ? '~' : '-';
          else g = r < bub * 0.3 ? 'O' : r < bub ? 'o' : r < bub + 0.08 ? '.' : (Math.sin(x * 0.9 + t * 2 + j * 2) > 0.2 ? '~' : '-');
          if (c.stirring && Math.sin(x * 0.7 - t * 8 + j) > 0.75) g = j === 1 ? '(' : ')'; // a swirl going round
          if (anim.splash > 0 && Math.abs(x - 23) < 6 && r < 0.5) g = G.pick(['*', "'", '^', '.']);
          put(x, y, g, g === '*' ? brewHi : (g === '-' ? brewLo : brew));
        } else if (k !== ' ') {
          put(x, y, k, j <= 3 ? rim : iron);
        }
      }
    });
    // the dent on the belly that looks like a face; its expression follows the brew
    const faceCol = rgb(mix(hex(IRON), [190, 180, 160], 0.35));
    let eyes = ['-', '-'], mouth = '___';
    if (anim.faceT > 0 && anim.face === 'happy') { eyes = ['*', '*']; mouth = '\\_/'; }
    else if (anim.faceT > 0 && anim.face === 'sludge') { eyes = ['o', 'O']; mouth = '~~~'; }
    else if (si >= 5) { eyes = ['>', '<']; mouth = '/^\\'; }
    else if (c.stirring) { eyes = ['@', '@']; mouth = ' o '; }
    else if (si >= 4) { eyes = ['O', 'O']; mouth = ' o '; }
    else if (c.units) { eyes = ['o', 'o']; mouth = '___'; }
    if (Math.sin(t * 0.9) > 0.985) eyes = ['-', '-']; // blink
    put(19, STEAM + 6, eyes[0], faceCol); put(26, STEAM + 6, eyes[1], faceCol);
    put(21, STEAM + 7, mouth, faceCol);
    // ingredient glyphs bobbing on the surface (everything, briefly; owl feathers forever)
    Object.keys(c.pot).forEach((id, i) => {
      const x = 10 + ((i * 7 + Math.floor(t * (c.stirring ? 6 : 1.5) + i * 3)) % 26), y = STEAM + 1 + (i % 2);
      if (id === 'owlfeather' || Math.sin(t * 1.3 + i * 2.1) > 0.55) put(x, y, ingInfo(id).glyph || 'o', ingInfo(id).color || '#999');
    });
    // falling ingredients
    for (const d of anim.drops) put(d.x, d.y, d.glyph, d.color);
    // ladle: idle leaning on the right; while stirring it sweeps round and round
    let lx, lean;
    if (c.stirring) { const p = (t * 1.3) % 1; lx = 23 + Math.cos(p * Math.PI * 2) * 11; lean = Math.sin(p * Math.PI * 2) > 0 ? '/' : '\\'; }
    else { lx = 31; lean = '/'; }
    const wood = '#a07850';
    const dx = lean === '/' ? 1 : -1;
    put(lx, STEAM + 1, '|', wood);
    put(lx + dx, STEAM, lean, wood); put(lx + 2 * dx, STEAM - 1, lean, wood); put(lx + 3 * dx, STEAM - 2, lean, wood);
    if (c.stirring) put(lx - 2, STEAM + 2, '@', brewHi);
    // steam
    const steamCol = (s) => rgb(mix(mix(shown, [200, 200, 200], 0.4), [5, 5, 7], G.clamp(s.life / s.max, 0, 1) * 0.85));
    for (const s of steam) {
      const a = s.life / s.max;
      const g = a < 0.3 ? '(' : a < 0.6 ? G.pick([')', '(', '~']) : G.pick(['.', "'", '`']);
      if (ch[Math.round(s.y)] && ch[Math.round(s.y)][Math.round(s.x)] === ' ') put(s.x, s.y, g, steamCol(s));
    }
    // legs
    put(9, FIRE_TOP, '//', iron); put(35, FIRE_TOP, '\\\\', iron);
    put(8, FIRE_TOP + 1, '//', iron); put(36, FIRE_TOP + 1, '\\\\', iron);
    put(6, FIRE_TOP + 2, '_//', iron); put(37, FIRE_TOP + 2, '\\\\_', iron);
    // fire: width and height grow with the setting and the heat
    const L = Math.min(6, lvl + (anim.flare > 0 && lvl ? 1 : 0));
    if (L > 0) {
      const half = [0, 2, 4, 6, 8, 10, 11][L];
      const maxH = [0, 0.6, 1.2, 1.8, 2.5, 3.2, 3.6][L];
      for (let x = 23 - half; x <= 23 + half; x++) {
        const edge = 1 - Math.abs(x - 23) / (half + 1);
        const h = maxH * (0.45 + 0.55 * edge) * (0.75 + 0.35 * noise(x, t));
        for (let k = 0; k < 3; k++) {
          const y = LOG_ROW - 1 - k; // bottom fire row is just above the logs
          const f = h - k;
          if (f <= 0) break;
          const tip = f < 0.8;
          const g = tip ? G.pick(["'", '.', ',', '`']) : k === 0 ? G.pick(['(', ')', 'W', 'M']) : G.pick(['(', ')', '^', '{', '}']);
          put(x, y, g, tip ? '#f4d35e' : k === 0 ? '#e76f51' : '#f4a261');
        }
      }
      // scorching: flames lick up the sides of the pot and sparks fly
      if (si >= 5) {
        for (const [x, y] of [[4, STEAM + 10], [41, STEAM + 10], [3, STEAM + 9], [42, STEAM + 9], [2, STEAM + 8], [43, STEAM + 8]]) if (Math.random() < 0.6) put(x, y, G.pick(['(', ')', "'"]), G.pick(['#f4a261', '#f4d35e']));
      }
      if (L >= 5 && Math.random() < 0.5) put(G.rand(12, 34), G.rand(FIRE_TOP - 1, LOG_ROW - 2), '.', '#f4d35e');
    }
    // logs + ground
    const embers = L > 0 ? '#c0603a' : c.temp > 10 ? '#8a5034' : '#6a4a30';
    put(12, LOG_ROW, '=====:=====:=====:====', embers);
    for (let x = 0; x < W; x++) put(x, GROUND, x % 3 ? '.' : ' ', '#2a2925');
    // merge into spans
    let html = '', run = '', rc;
    const flush = () => { if (!run) return; html += rc ? '<span style="color:' + rc + '">' + E(run) + '</span>' : E(run); run = ''; };
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let k = ch[y][x], cl = col[y][x];
        if (k === ' ') cl = rc;
        if (cl !== rc) { flush(); rc = cl; }
        run += k;
      }
      run += '\n';
    }
    flush();
    return html;
  }

  // ---------- panel (DOM) ----------
  // renderPanel rebuilds the buttons, so it only runs on discrete changes (an action, an item change);
  // the thermometer and stir counter are updated in place every frame (liveUpdate), so a button is
  // never replaced under a mouse press.
  let el = null, preEl, sideEl, shelfEl, bookEl, buffEl, thermoEl, stirEl;
  // Shelf ingredient keys, in shelf order: the top letter row, then the bottom one, skipping the
  // letters the cauldron already uses (A amount, S stir, B bottle, T tip out). shelfKeys: key -> item id.
  const SHELF_KEYS = 'qweryuiopzxcvnm';
  let shelfKeys = {};
  const visible = () => !!el && G.state.tab === 'cauldron';
  const STAGE_COL = { cold: '#7a8a9a', warm: '#c9b26a', simmering: '#e0a050', boiling: '#e77a40', 'rolling boil': '#e85030', scorching: '#ff3b2a' };

  function thermoHtml(c) {
    const w = 30, n = Math.round(G.clamp(c.temp / 120, 0, 1) * w);
    let bar = '';
    for (let i = 0; i < w; i++) {
      const edge = STAGE_MIN.some(m => m > 0 && Math.round(m / 120 * w) === i);
      bar += i < n ? '#' : edge ? '|' : '.';
    }
    const secs = Math.floor(held(c) + 1e-6);
    return '<span style="color:' + STAGE_COL[c.stage] + '">' + E(c.stage) + '</span> <span class="muted">for ' + secs + ' s</span>\n' +
      '<span style="color:' + STAGE_COL[c.stage] + '">[' + E(bar.slice(0, n)) + '</span><span class="muted">' + E(bar.slice(n)) + ']</span>' +
      (c.units && c.stage === 'scorching' ? ' <span class="c-bad">burning!</span>' : '');
  }
  function liveUpdate() {
    if (!el) return;
    const c = C();
    if (thermoEl) thermoEl.innerHTML = thermoHtml(c);
    if (stirEl) stirEl.textContent = c.stirring ? 'Stirring: ' + Math.floor(c.stirT + 1e-6) + ' s' : '';
  }
  const logLine = (e, at) => e.add
    ? 'Put in ' + andList(Object.keys(e.add).map(id => amountPhrase(id, e.add[id]))) + ' while it was ' + ADJ[at.at] + (at.held >= 1 ? ' (it had been ' + ADJ[at.at] + ' for ' + Math.floor(at.held) + ' s)' : '') + '.'
    : 'Stirred for ' + e.stir + ' ' + G.pl(e.stir, 'second', 'seconds') + ', starting ' + ADJ[at.at] + (at.held >= 1 ? ' (it had been ' + ADJ[at.at] + ' for ' + Math.floor(at.held) + ' s)' : '') + '.';

  function renderPanel() {
    if (!el) return;
    const c = C();
    sideEl.innerHTML = '';
    const ap = (n) => { sideEl.appendChild(n); return n; };
    const div = (cls, html) => ap(G.ui.el('div', { class: cls }, html));
    const row = () => ap(G.ui.el('div', { class: 'cd-row' }));
    const opt = (r, label, on, fn) => { const b = r.appendChild(G.ui.btn(label, fn)); if (on) b.classList.add('cd-on'); return b; };

    div('cd-h', '-- the fire --');
    const fr = row();
    // Each button shows its key (G.ui.hotkey); the keys themselves are read by the keydown handler at the bottom.
    G.ui.hotkey(opt(fr, 'fire off', c.fire === 'off', () => fire('off')), '1');
    G.ui.hotkey(opt(fr, 'low fire (1 firefly/s)', c.fire === 'low', () => fire('low')), '2');
    G.ui.hotkey(opt(fr, 'high fire (4 fireflies/s)', c.fire === 'high', () => fire('high')), '3');
    thermoEl = ap(G.ui.el('pre', { class: 'cd-thermo' }));

    div('cd-h', '-- stirring --');
    const sr = row();
    G.ui.hotkey(sr.appendChild(G.ui.btn(c.stirring ? 'stop stirring' : 'stir', stir, c.stirring ? 'cd-on' : '')), 'S');
    stirEl = sr.appendChild(G.ui.el('span', { class: 'c-acc cd-stir' }));

    div('cd-h', '-- in the pot -- <span class="muted">' + c.units + ' of ' + CAP + '</span>');
    const ids = Object.keys(c.pot);
    div('cd-pot', ids.length ? ids.map(id => '<span style="color:' + (ingInfo(id).color || 'inherit') + '">' + E(bare(id)) + '</span> <span class="muted">x' + c.pot[id] + '</span>').join('<span class="muted">, </span>') : '<span class="muted">There\'s just rainwater and a leaf.</span>');
    if (c.log.length) {
      const lines = []; let at = null;
      for (const e of c.log) { if ('at' in e) at = e; else lines.push(logLine(e, at)); }
      div('cd-log', lines.map((l, i) => '<span class="muted">' + (i + 1) + '.</span> ' + E(l)).join('<br>'));
    }
    const br = row();
    const b = G.ui.hotkey(br.appendChild(G.ui.btn('bottle it', bottle, 'ffbtn cd-big')), 'B');
    if (!c.units) b.classList.add('cd-weak');
    if (c.units) G.ui.hotkey(br.appendChild(G.ui.btn('tip it out', tipOut)), 'T'); // a click tips at once; the T key asks first

    // shelf
    shelfEl.innerHTML = '';
    shelfEl.appendChild(G.ui.el('div', { class: 'cd-h' }, '-- your shelf -- <span class="muted">(click to put some in)</span>'));
    const ar = shelfEl.appendChild(G.ui.el('div', { class: 'cd-row' }));
    for (const a of [1, 5, 'all']) opt(ar, 'add ' + a, c.amount === a, () => setAmount(a));
    ar.appendChild(G.ui.el('span', { class: 'muted cd-key hk-hint' }, '(A to switch)'));
    const have = Object.keys(G.state.inv).filter(id => G.state.inv[id] > 0 && G.data.items[id] && isIngredient(id));
    if (!have.length) shelfEl.appendChild(G.ui.el('div', { class: 'muted' }, 'Nothing yet.'));
    have.sort((a, b) => bare(a).localeCompare(bare(b)));
    shelfKeys = {};
    have.forEach((id, i) => { if (SHELF_KEYS[i]) shelfKeys[SHELF_KEYS[i]] = id; });
    for (const id of have) {
      const d = G.item(id), info = ingInfo(id);
      const btn = G.ui.btn((info.glyph || 'o') + '  ' + d.name + (G.qty(id) > 1 ? '  x' + G.qty(id) : ''), () => add(id));
      btn.title = (typeof d.desc === 'function' ? d.desc() : d.desc) || '';
      btn.style.color = info.color || '';
      btn.classList.add('cd-ing');
      if (c.units >= CAP) btn.disabled = true;
      const k = SHELF_KEYS[have.indexOf(id)];
      if (k) G.ui.hotkey(btn, k.toUpperCase());
      shelfEl.appendChild(btn);
    }
    renderBuffs();
    renderBook();
    liveUpdate();
    if (msgEl && msgEl.textContent !== lastMsg) msgEl.textContent = lastMsg;
  }

  const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const BUFF_FEEL = { shine: 'shiny', strength: 'strong', breath: 'like a fish', moonjam: 'moonlit', ironbark: 'barky', swift: 'quick', lanternoil: 'bright' };
  function renderBuffs() {
    if (!buffEl) return;
    const bs = G.activeBuffs();
    buffEl.innerHTML = bs.length ? '<span class="muted">You feel: </span>' + bs.map(b => '<span class="c-acc">' + E(BUFF_FEEL[b.id] || b.id) + '</span> <span class="muted">' + mmss(b.left) + '</span>').join('<span class="muted">, </span>') : '';
  }

  function renderBook() {
    if (!bookEl) return;
    const c = C(), lvl = pagesOwned();
    const rs = Object.values(G.data.recipes).filter(r => r._proc);
    const n = Object.keys(c.known).length;
    let h = '<div class="cd-h">-- recipe book --</div>';
    h += '<div class="muted cd-sub">' + (lvl ? lvl + ' of 4 recipe pages tucked in.' : 'No recipe pages yet, so it\'s mostly doodles of cauldrons.') + ' ' + n + ' ' + G.pl(n, 'recipe', 'recipes') + ' written down.</div>';
    for (const r of rs.filter(r => !r.secret)) {
      if (c.known[r.id]) {
        const d = G.item(r.output);
        h += '<div class="cd-rec"><span style="color:' + (d.color || 'inherit') + '">* ' + E(d.name) + '</span> <span class="muted">(makes ' + r.qty + ' a batch)</span><br><span class="cd-how">' + E(procText(r)) + '</span></div>';
      } else {
        const hint = lvl >= 4 ? procText(r) : r.hints[lvl];
        h += '<div class="cd-rec"><span class="muted">? an unwritten recipe</span><br><span class="cd-how cd-hint">' + E(hint) + '</span></div>';
      }
    }
    const secrets = rs.filter(r => r.secret);
    const known = secrets.filter(r => c.known[r.id]);
    const hinted = lvl >= 3 ? secrets.filter(r => !c.known[r.id]) : [];
    if (known.length || hinted.length) {
      h += '<div class="cd-h">-- scribbled in the margins --</div>';
      for (const r of known) { const d = G.item(r.output); h += '<div class="cd-rec"><span style="color:' + (d.color || 'inherit') + '">* ' + E(d.name) + '</span><br><span class="cd-how">' + E(procText(r)) + '</span></div>'; }
      for (const r of hinted) h += '<div class="cd-rec"><span class="cd-how cd-hint">' + E(r.secretHints[lvl >= 4 ? 1 : 0]) + '</span></div>';
    }
    bookEl.innerHTML = h;
  }
  function scrollBook() { if (bookEl) setTimeout(() => bookEl.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); }

  const CSS = `
#tab-cauldron .cd-wrap{display:flex;gap:22px;flex-wrap:wrap;align-items:flex-start;}
#tab-cauldron .cd-art{flex:none;}
#tab-cauldron .cd-side{flex:1;min-width:280px;max-width:470px;}
#tab-cauldron .cd-h{color:var(--dim);margin:10px 0 3px;}
#tab-cauldron .cd-row{margin:2px 0;display:flex;flex-wrap:wrap;align-items:baseline;gap:2px;}
#tab-cauldron .cd-key{font-size:12px;margin-left:4px;}
#tab-cauldron .cd-stir{margin-left:10px;}
#tab-cauldron .cd-thermo{margin:4px 0 0;}
#tab-cauldron .cd-log{margin:4px 0;font-size:13px;}
#tab-cauldron .btn.cd-on{color:var(--accent);text-decoration:underline;}
#tab-cauldron .btn.cd-weak{color:var(--dim);}
#tab-cauldron .btn.cd-big{font-size:15px;}
#tab-cauldron .cd-msg{min-height:3.2em;margin:10px 0 4px;white-space:pre-wrap;max-width:760px;}
#tab-cauldron .cd-msg.fresh{animation:cdfade 1.2s ease-out;}
@keyframes cdfade{from{opacity:0;}to{opacity:1;}}
#tab-cauldron .cd-buffs{min-height:1.3em;}
#tab-cauldron .cd-shelf .btn.cd-ing{display:block;text-align:left;margin:1px 0;}
#tab-cauldron .cd-shelf .btn.cd-ing:disabled{opacity:.45;}
#tab-cauldron .cd-lower{display:flex;gap:22px;flex-wrap:wrap;align-items:flex-start;}
#tab-cauldron .cd-shelf{min-width:260px;}
#tab-cauldron .cd-book{flex:1;min-width:300px;max-width:560px;}
#tab-cauldron .cd-sub{margin-bottom:6px;}
#tab-cauldron .cd-rec{margin:5px 0;}
#tab-cauldron .cd-how{padding-left:2ch;display:inline-block;}
#tab-cauldron .cd-hint{color:var(--fg);opacity:.75;font-style:italic;}
`;
  // Styles are injected (not in css/style.css) so this file is self-contained.
  function injectCss() {
    if (document.getElementById('cauldron-css')) return;
    const s = document.createElement('style'); s.id = 'cauldron-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  const INTRO = 'A big black cauldron on three stubby legs, full of rainwater. There\'s a dent on one side shaped a bit like a face.\n\nPut things in, light the fire under it, stir, and bottle it when it\'s ready.';

  G.registerTab({
    id: 'cauldron', label: 'cauldron', order: 25,
    init(e) {
      el = e; injectCss();
      el.innerHTML = '';
      const wrap = G.ui.el('div', { class: 'cd-wrap' });
      preEl = G.ui.el('pre', { class: 'cd-art' });
      sideEl = G.ui.el('div', { class: 'cd-side' });
      wrap.append(preEl, sideEl);
      msgEl = G.ui.el('div', { class: 'cd-msg' });
      buffEl = G.ui.el('div', { class: 'cd-buffs' });
      const lower = G.ui.el('div', { class: 'cd-lower' });
      shelfEl = G.ui.el('div', { class: 'cd-shelf' });
      bookEl = G.ui.el('div', { class: 'cd-book panel' });
      lower.append(shelfEl, bookEl);
      el.append(wrap, msgEl, buffEl, lower);
    },
    show() {
      const c = C();
      if (!c.met) { c.met = true; G.discover('n_cauldron'); say(INTRO); console.log('[cauldron] first visit'); }
      else if (!lastMsg) say(c.units ? 'Your brew is still in the pot.' : 'The cauldron is ready for a new brew.');
      renderPanel();
      preEl.innerHTML = draw();
    },
    // Leaving the tab pauses the process (frames stop); a stir needs you there, so it ends here.
    hide() { const c = C(); if (c.stirring) { endStir(true); console.log('[cauldron] tab hidden: stirring stopped'); } },
    frame(dt) {
      advance(dt);
      step(dt);
      acc += dt;
      if (acc >= 1 / 12) { acc = 0; preEl.innerHTML = draw(); liveUpdate(); }
    },
  });

  document.addEventListener('keydown', (e) => {
    // defaultPrevented: ui.js's dialog handler (registered first) already used this key to answer a dialog
    // and closed it, so dialogOpen() is false by now; without this, the '2' that answers 'keep it' lit the fire.
    if (e.defaultPrevented || !visible() || G.ui.dialogOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.repeat) return;
    const k = e.key.toLowerCase(), c = C();
    const act = {
      '1': () => fire('off'), '2': () => fire('low'), '3': () => fire('high'),
      s: stir, b: bottle,
      a: () => setAmount(c.amount === 1 ? 5 : c.amount === 5 ? 'all' : 1),
      // a stray T would throw the whole brew away, so the key asks first (the button, a deliberate click, doesn't)
      t: () => c.units ? G.ui.say(null, 'Tip the whole brew out on the ground?', [{ label: 'tip it out', fn: tipOut }, { label: 'keep it' }]) : tipOut(),
    }[k] || (shelfKeys[k] && (() => add(shelfKeys[k])));
    if (!act) return;
    e.preventDefault();
    console.log('[cauldron] key', k);
    act();
  });
  G.on('reset', () => { shelfKeys = {}; el = null; msgEl = null; thermoEl = null; stirEl = null; lastMsg = ''; steam = []; anim = { drops: [], splash: 0, flare: 0, face: null, faceT: 0 }; shown = hex(WATER); });
})();
