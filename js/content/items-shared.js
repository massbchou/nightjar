// Shared items owned by the village agent (see docs/wiki/30-registry.md, "defined in js/content/village.js").
// They live in their own file so every zone file can load after it and use the ids.
// Loaded before house.js / village.js / well.js and any other zone.
(function () {
  const I = G.registerItem;

  // ---- food (H eats the smallest that fills the gap) ----
  I({ id: 'bun', name: 'a sticky bun', heal: 30, color: '#e0b070',
    desc: 'It\'s still warm, which Pell says is the cinnamon. (heals 30)' });
  I({ id: 'honeycake', name: 'a honeycake', heal: 100, color: '#f0c050',
    desc: 'A dense golden cake, too big for one person. (heals 100)' });

  // ---- nets: passive income, they stack (each one is another net leaning on the jar) ----
  // Numbers live in `does` (the satchel's "You can ..." line), not the prose (docs/wiki/33-items-v2.md section 5).
  const netSays = (n) => G.rateText(n);   // what each really brings (js/core/income.js)
  I({ id: 'net', name: 'a butterfly net', passive: true, does: () => { const n = netSays(1); return 'catch ' + (n === '1' ? 'a firefly' : n + ' fireflies') + ' a second without trying'; },
    desc: 'Ida\'s second-best net. Lean it on the jar and stragglers wander in.' });
  I({ id: 'bignet', name: 'a big net', passive: true, does: () => 'catch ' + netSays(3) + ' more fireflies a second',
    desc: 'A net the size of a bedsheet, because it was a bedsheet.' });
  I({ id: 'goldnet', name: 'a golden net', passive: true, does: () => 'catch ' + netSays(10) + ' more fireflies a second',
    desc: 'Woven from something that shines in the dark. Ida won\'t say what it is.' });
  // the black net: Ida makes it from the Rook's feathers (js/content/village.js, docs/wiki/51-bosses-economy.md section 5)
  I({ id: 'rooknet', name: 'the black net', passive: true, color: '#5a5a70', does: () => 'catch ' + netSays(25) + ' more fireflies a second',
    desc: 'A net knotted from the Rook\'s black feathers. Ida says nothing gets through them, which is what you want in a net.' });
  const NETS = { net: 1, bignet: 3, goldnet: 10, rooknet: 25 };
  G.NETS = NETS;   // the nets table, for tests and tools (the nets wish in js/content/economy.js reads G.rateSources.nets)
  G.addRateSource('nets', () => {
    let r = 0;
    for (const id in NETS) if (G.has(id)) r += NETS[id];
    return r;
  });

  // ---- weapons (base attack is 1, so a poker hits for 6). Honest stat sticks: the satchel prints the numbers. ----
  I({ id: 'poker', name: 'a fire poker', slot: 'weapon', stats: { atk: 5 },
    desc: 'For poking fires, and things that live in wells.' });
  I({ id: 'hatchet', name: 'a hatchet', slot: 'weapon', stats: { atk: 9 },
    desc: 'It\'s small and sharp. Brannoch named it, but he won\'t tell you the name.' });
  I({ id: 'ironsword', name: 'an iron sword', slot: 'weapon', stats: { atk: 15 },
    desc: 'A proper sword. Brannoch says it\'s the best he has made.' });
  // the top of the ladder; its old light +1 is gone (33-items-v2.md 1b "No filler light")
  I({ id: 'sunblade', name: 'the sunblade', slot: 'weapon', stats: { atk: 26 },
    desc: 'An iron sword with a piece of the sun hammered into it. It\'s warm to hold, and it hums a tune you feel you should know.' });

  // ---- armor ----
  I({ id: 'apron', name: "a smith's apron", slot: 'armor', stats: { def: 3, hp: 15 },
    desc: 'A thick leather apron, scorched in places. It smells of iron.' });
  I({ id: 'mail', name: 'a coat of mail', slot: 'armor', stats: { def: 7, hp: 20 },
    desc: 'A coat of small iron rings that jingles when you walk.' });
  // Brannoch rivets it from the Pike's scales and ironstone (js/content/village.js)
  I({ id: 'scalecoat', name: 'a coat of pike scales', slot: 'armor', stats: { def: 9, hp: 25 }, color: '#8aa0a8',
    desc: 'Brannoch riveted the Pike\'s scales onto a leather coat with ironstone rivets. It\'s heavy and it smells of the lake.' });
  // eyespots (engine updateEnemy): the first time each ordinary creature notices you, it stops dead for a second
  I({ id: 'mothcloak', name: 'a moth-wing cloak', slot: 'armor', stats: { def: 12, hp: 40 }, ability: 'eyespots',
    does: 'a creature stops for a second the first time it notices you',
    desc: 'A soft grey cloak with eye patterns on it. The moth left it with Brannoch for you.' });

  // ---- secondary currency: wishing pennies (docs/wiki/51-bosses-economy.md section 3) ----
  // Found in odd corners of every zone, in Old Gulp and the Rook's nest, and on some creatures. Only little
  // Old Gulp takes them, for wishes (shop 'wishes', js/content/economy.js).
  I({ id: 'penny', name: 'a wishing penny', plural: 'wishing pennies', color: '#7a9a6a',
    desc: 'A green old penny with a hole in it. Somebody wished on it.' });

  // ---- key items ----
  // pilot redesign materials and the twins' prize (docs/wiki/50-pilot-redesign.md "Cross-zone contracts").
  // Defined here so the zones that hand them out and the smith who needs them share one definition.
  I({ id: 'well_iron', name: 'a bar of good iron', desc: 'A grate bar from deep in the well, rusty on the outside and sound all the way through. Brannoch would know what to do with it.' });
  I({ id: 'heartwood', name: 'a block of heartwood', desc: 'Wood from the inside of the Hollow Tree, hard as stone and still faintly warm. Good for a sword grip that won\'t slip.' });
  // Permanent since items v2 (33-items-v2.md 4a): a sense you carry, not a neck piece. Ability `redeye` is read by
  // the forest, the Hollow Tree and the hills (G.hasAbility('redeye')).
  I({ id: 'red_glass', name: 'a piece of red glass', key: true, ability: 'redeye', does: 'see the eyes of anything that bites show red in your light',
    desc: 'A round of red bottle glass the twins found somewhere.' });
  I({ id: 'pickaxe', name: 'a pickaxe', carried: true, does: 'break rocks that are in your way, and chip ore out of the rock',
    desc: 'A heavy pickaxe, for breaking rocks that are in the way.' });
  // How to fish is in the desc and on [ use ]: a playtester had the rod and couldn't find out how.
  const ROD_HOW = 'Stand on a dock at the lake and walk into the water to cast, then wait. When the bobber goes under (!), walk into it to pull.';
  I({ id: 'rod', name: 'a fishing rod', carried: true, does: 'fish from a dock', desc: 'Tobble\'s spare rod. The line is mended in eleven places, and each mend has a story he\'d like to tell you.\n\n' + ROD_HOW,
    use: () => { G.ui.say('a fishing rod', ROD_HOW); } });
  I({ id: 'village_key', name: 'the key to Hollowmere', desc: 'A big iron key on a ribbon. The mayor gave a speech about it. It opens the old bell tower, and the mayor says, "Other doors, metaphorically".' });

  // The lens only does something once Old Wen has fitted it into your lantern (flag lensFitted).
  I({ id: 'lens', name: "the astronomer's lens", passive: true,
    get stats() { return G.flag('lensFitted') ? { light: 3 } : null; },
    get desc() {
      return G.flag('lensFitted')
        ? 'Old Wen\'s lens, fitted into your lantern. You can see much further now.'
        : 'A big round lens, slimy from the toad. It belongs to someone who looks at stars and could fit it properly.';
    } });

  // Stackable: four exist, one per dungeon boss. Three open the summit; the fourth can become a sword.
  I({ id: 'sunshard', name: 'a sun shard', color: '#ffd24a',
    // found = held + placed in the telescope + the one forged into the sunblade
    desc: () => 'A sliver of the sun, warm as a cup of tea.'
      + (G.qty('sunshard') + G.count('shardsPlaced') + (G.has('sunblade') ? 1 : 0) >= 4 ? '' : ' There are more of these somewhere.') });

  // ---- song notes (note_do lives in attic.js). Seven make a lullaby. ----
  const NOTE = (id, n, desc) => I({ id, name: 'a scrap of sheet music ("' + n + '")', songNote: true, desc });
  NOTE('note_re', 're', 'A soggy scrap with one note on it, "re", written small.');
  NOTE('note_mi', 'mi', 'One note, "mi", drawn in straw-coloured ink. It smells of hay.');
  NOTE('note_fa', 'fa', 'A note, "fa", that has been folded into a tiny triangle and unfolded many times.');
  NOTE('note_sol', 'sol', 'A damp note, "sol", that was inside a fish.');
  NOTE('note_la', 'la', 'A note, "la", scratched into a flake of slate. It rings if you tap it.');
  NOTE('note_ti', 'ti', 'The last note, "ti". It fell off a big bird.');
})();
