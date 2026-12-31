// THE ATTIC: tab 'jar'. Act 0.
// The room is pitch black. The jar glows faintly (more fireflies = more glow), and released
// fireflies drift around as moving lights. Objects are only clickable once they have been SEEN
// (lit brightly enough once); after that they stay faintly remembered.
// Progression: mouse hole (give a firefly) -> tiny key -> trunk (broken lantern, coat, letter)
// -> open window -> moth arrives (sells lantern glass) -> lantern -> door -> outside.
(function () {
  const W = 76, H = 22;

  // ---------- items found in the attic ----------
  G.registerItem({ id: 'broom', name: 'a broom', slot: 'weapon', stats: { atk: 2 }, desc: 'An old broom. Better than nothing.' });
  G.registerItem({ id: 'coat', name: "grandpa's coat", slot: 'armor', stats: { def: 1, hp: 10 }, desc: 'A heavy, warm coat that smells of pipe smoke and peppermints. The pockets are empty.' });
  G.registerItem({ id: 'tinykey', name: 'a tiny key', desc: 'A key small enough for a mouse to carry.' });
  G.registerItem({ id: 'brokenlantern', name: 'a lantern without glass', desc: 'A lantern frame with no glass in it. Without glass, the fireflies fly straight out.' });
  G.registerItem({ id: 'lanternglass', name: 'lantern glass', desc: 'A glass chimney for a lantern, smudged with moth dust.' });
  G.registerItem({ id: 'lantern', name: 'an old lantern', slot: 'lantern', stats: { light: 3 }, desc: 'Grandpa\'s lantern, mended. A few of your fireflies live in it now.' });
  G.registerItem({ id: 'scarf', name: 'a moth-eaten scarf', slot: 'charm', stats: { regen: 0.5, hp: 10 }, desc: 'More holes than scarf, but it\'s still warm.' });
  // the moth's lid (docs/wiki/33-items-v2.md 3 "jar"): a jar-lid piece, ability `longglow` (the flash's afterglow lasts longer and brighter)
  G.registerItem({ id: 'mothlid', name: 'the moth\'s lid', slot: 'jar', ability: 'longglow', color: '#c8b8a0',
    does: 'your flash leaves a glow you can see by, and it lasts much longer',
    desc: 'A lid the moth made out of lamp wax and her own dust.' });
  G.registerItem({ id: 'mothdust', name: 'a pinch of moth dust', desc: 'Shimmery dust, which the moth says is valuable.' });
  G.registerItem({ id: 'letter', name: 'a letter', desc: 'A letter in grandpa\'s handwriting.', use: () => readLetter() });
  G.registerItem({ id: 'note_do', name: 'a scrap of sheet music ("do")', desc: 'A single note, drawn carefully, with "do" written underneath it.' });

  G.registerNote({ id: 'n_jar', cat: 'things', title: 'the jar', text: 'An old jam jar. Fireflies keep finding their way into it.' });
  G.registerNote({ id: 'n_dark', cat: 'places', title: 'the attic', text: () => G.flag('dawn') ? 'This is your room. It\'s easy to tell in the daytime.' : G.state.released >= 50 ? 'This is your room. With fireflies up in the rafters, you can see most of it now.' : 'This is probably your room. It\'s hard to tell in the dark.' });
  G.registerNote({ id: 'n_clock', cat: 'things', title: 'the stopped clock', text: () => G.flag('dawn') ? 'It\'s going again. Before the sun came back, it said 11:59 for as long as anyone could remember.' : 'It says 11:59. It has said 11:59 for as long as anyone can remember.' });
  G.registerNote({ id: 'n_mouse', cat: 'people', title: 'the mouse', text: () => G.flag('dawn') ? 'It lives in the wall and is afraid of the dark. It has a nightlight, and now that there are nights again, it uses it.' : 'It lives in the wall and is afraid of the dark, which is a bad thing to be afraid of around here. It has a nightlight now.' });
  G.registerNote({ id: 'n_moth', cat: 'people', title: 'the moth', text: () => 'A travelling merchant with big wings. She takes fireflies as payment, and stares at them while you talk.' +
    (G.flag('mothJar') ? '\n\nShe lives in your jar now. Ring her brass bell and she\'ll sell you things from in there.' : '') });
  G.registerNote({ id: 'n_letter', cat: 'things', title: "grandpa's letter", text: 'Grandpa wrote something about the sun "sleeping in", and something about a bird. He always did write in riddles.' });

  G.registerSecret('attic_board', 'under the floorboard');
  G.registerSecret('attic_clock', 'the clock ticked once');
  G.registerSecret('attic_mirror', 'something behind you');

  function readLetter() {
    G.discover('n_letter');
    G.ui.dialog([
      { who: 'a letter', text: 'Dear kiddo,\n\nIf you\'re reading this, the sun is still sleeping in. Don\'t worry.\nIt\'s only in the wrong place.' },
      { who: 'a letter', text: 'Keep the jar by the window. The little lights know the way home. They always come back to whoever keeps them warm.\n\nAnd mind the bird.\n\n- Grandpa\n\nP.S. The lantern needs new glass. The moth owes me a favour. Don\'t let her tell you otherwise.' },
    ]);
  }

  // ---------- art ----------
  function bgRows() {
    const g = [];
    for (let y = 0; y < H; y++) g.push(new Array(W).fill(' '));
    for (let x = 15; x <= 60; x++) g[0][x] = '_';
    for (let y = 1; y <= 6; y++) {
      const lx = 14 - 2 * y, rx = 61 + 2 * y;
      g[y][lx] = '/'; g[y][rx] = '\\';
      if (y < 6) { // rafters
        for (const bx of [24, 38, 52]) g[y][bx] = '|';
      }
    }
    for (let x = 3; x <= 72; x++) g[6][x] = '_';
    for (const bx of [24, 38, 52]) g[6][bx] = '|';
    for (let y = 7; y <= 16; y++) { g[y][2] = '|'; g[y][73] = '|'; }
    for (let x = 2; x <= 73; x++) g[17][x] = x === 2 || x === 73 ? '|' : '_';
    // floor boards (perspective-ish)
    for (let y = 18; y <= 20; y++) {
      const off = (y - 18) * 7;
      for (let x = 2; x <= 73; x++) g[y][x] = ((x + off) % 13 === 0) ? '|' : (y === 20 ? '_' : ' ');
    }
    g[18][1] = '/'; g[19][0] = '/'; g[18][74] = '\\'; g[19][75] = '\\';
    return g;
  }
  const BG = bgRows();

  const A = (s) => s.split('\n');
  const ART = {
    window_closed: A(".-----------.\n|     |     |\n|  .  |     |\n|-----+-----|\n|     |   . |\n'-----------'"),
    window_open: A(".-----------.\n|/         \\|\n|  .     *  |\n|      .    |\n|   *     . |\n'-----------'"),
    mirror: A("  .--.  \n /    \\ \n|      |\n|      |\n|      |\n \\    / \n  '--'  \n  _||_  "),
    broom: A(" | \n | \n | \n | \n/|\\\n|||"),
    trunk_closed: A(" ______________ \n/______________\\\n|  ___[==]___  |\n|______________|"),
    trunk_open: A(" ______________ \n|\\____________/|\n| |__________| |\n|______________|"),
    clock: A("  .---.  \n / 12  \\ \n|   \\|  |\n \\     / \n  |'-'|  \n  |   |  \n  | o |  \n  |   |  \n  |___|  "),
    clock_noon: A("  .---.  \n / 12  \\ \n|   ||  |\n \\     / \n  |'-'|  \n  |   |  \n  | o |  \n  |   |  \n  |___|  "),
    door: A(" _______ \n|  ___  |\n| |   | |\n| |___| |\n|      o|\n|  ___  |\n| |   | |\n| |___| |\n|_______|"),
    door_open: A(" _______ \n|       |\n|       |\n|  ...  |\n|       |\n|       |\n|       |\n|       |\n|_______|"),
    mousehole: A(" .-. \n_| |_"),
    board: A("=====/"),
    chair: A(".--.  \n|##|_ \n|____|\n|    |"),
    moth: A("\\(oo)/"),
  };

  function jarArt() {
    const n = G.ff();
    const fill = n <= 0 ? '   ' : n < 10 ? ' . ' : n < 50 ? '.:.' : n < 200 ? ':*:' : n < 1000 ? '*:*' : '***';
    const fill2 = n < 25 ? '   ' : n < 100 ? ' . ' : n < 500 ? '.:.' : n < 2000 ? ':*:' : '***';
    return [' _|_ ', '|' + fill2 + '|', '|' + fill + '|', "'---'"];
  }

  // ---------- objects ----------
  // each: id, x, y, art() -> lines, show() -> bool, label() -> hover text, click(), notice (brightness to notice)
  const objs = [];
  const O = (def) => { def.notice = def.notice || 0.32; objs.push(def); return def; };
  const seen = (id) => G.flag('seen_' + id);

  O({ id: 'jar', x: 35, y: 13, art: jarArt, notice: 0, label: () => 'the jar', click: () => {
    const n = G.ff();
    if (G.flag('mothJar')) return say(n === 0 ? 'No fireflies in it, only the moth, with her wings folded.' : 'The moth sits among the fireflies with her wings folded.');
    say(n === 0 ? 'An empty jar. It won\'t stay empty for long.' :
        n < 20 ? 'The fireflies bump against the glass.' :
        n < 200 ? 'The jar is warm when you pick it up.' :
        n < 2000 ? 'The jar is getting bright. You could read by it.' :
        'The jar is so bright you have to squint.');
  } });

  O({ id: 'window', x: 31, y: 7, art: () => G.flag('windowOpen') ? ART.window_open : ART.window_closed,
    label: () => G.flag('windowOpen') ? 'an open window' : 'a window',
    click: () => {
      if (!G.flag('windowOpen')) {
        G.setFlag('windowOpen');
        if (G.state.released >= 30) G.setFlag('mothDue');
        say('The window sticks, then gives, and cold air comes in. There\'s no moon, only a few stars.');
        console.log('[attic] window opened');
      } else if (G.flag('dawn')) {
        const ph = G.sky.phase();
        say(ph === 'day' ? 'The sun is out.' : ph === 'sunset' ? 'The sun is going down behind the hills.' : ph === 'dawn' ? 'The sun is coming up.' : 'It\'s night out, with a moon and plenty of stars.');
      } else {
        const lamps = G.count('lamps');
        say(G.pick([lamps >= 8 ? 'Down in the village, all eight lamps are lit.' : lamps > 0 ? 'Down in the village, ' + lamps + ' of the lamps ' + (lamps === 1 ? 'is' : 'are') + ' lit.' : 'The village is out there somewhere in the dark.', 'You count the stars. There aren\'t many.', 'A firefly comes in out of the dark and heads straight for your jar.']));
      }
    } });

  O({ id: 'moth', x: 34, y: 10, art: () => ART.moth, show: () => G.flag('mothHere'), notice: 0.1,
    label: () => 'the moth', click: () => { G.discover('n_moth'); G.openShop('moth'); } });

  O({ id: 'mirror', x: 21, y: 8, art: mirrorArt, label: () => 'a mirror', click: () => {
    const st = G.stats();
    if (G.flag('dawn')) return say('You look rested, for once.');
    if (ambient() > 0.55 && !G.flag('mirrorBehind')) { G.setFlag('mirrorBehind'); G.findSecret('attic_mirror'); return say('For a moment you see something behind you in the mirror, something with huge dark wings.\n\nYou turn around. There\'s nothing there.'); }
    const bits = [];
    if (G.equipped('armor')) bits.push('wearing ' + G.equipped('armor').name);
    if (G.equipped('weapon')) bits.push('holding ' + G.equipped('weapon').name);
    say(bits.length ? 'You look tired, ' + bits.join(' and ') + ', but ready to go.' : 'You look tired, and a bit see-through in this light.');
  } });

  O({ id: 'broom', x: 28, y: 11, art: () => ART.broom, show: () => !G.flag('tookBroom'), label: () => 'a broom', click: () => {
    G.setFlag('tookBroom'); G.give('broom');
    say('You take the broom. You could hit something with it, if you had to.');
  } });

  O({ id: 'trunk', x: 4, y: 13, art: () => G.flag('trunkOpen') ? ART.trunk_open : ART.trunk_closed,
    label: () => G.flag('trunkOpen') ? 'an open trunk' : 'a trunk', click: () => {
    if (G.flag('trunkOpen')) return say('The trunk is empty now.');
    if (!G.has('tinykey')) return say('A heavy locked trunk with a tiny keyhole, far too small for any normal key.');
    G.take('tinykey'); G.setFlag('trunkOpen');
    G.give('brokenlantern', 1, true); G.give('coat', 1, true); G.give('letter', 1, true);
    console.log('[attic] trunk opened');
    G.ui.dialog([
      { who: '', text: 'The tiny key turns with a click. Inside are an old coat, a lantern with no glass, and a letter with your name on it.' },
    ], [{ label: 'read the letter', fn: readLetter }, { label: 'later', fn: () => {} }]);
    G.ui.toast("+ grandpa's coat, a lantern without glass, a letter");
  } });

  O({ id: 'clock', x: 45, y: 8, art: () => G.flag('dawn') ? ART.clock_noon : ART.clock, label: () => 'a clock', click: () => {
    G.discover('n_clock');
    if (G.flag('dawn')) return say('It says ' + G.sky.clockText() + ' now. It was 11:59 in the morning the whole time.');
    const c = G.addCount('clockClicks');
    if (c === 12) { G.setFlag('clockTicked'); G.findSecret('attic_clock'); return say('Tick.\n\nIt ticks once, far away, and stops.'); }
    say(c < 3 ? 'The clock says 11:59. The pendulum doesn\'t move.' : c < 6 ? 'It still says 11:59. You tap the glass and nothing happens.' : c < 12 ? 'You poke the clock. ' + (12 - c) + '...' : 'The clock has gone still again.');
  } });

  // a trophy from the lich's rematches (js/content/realm/lich-candle.js)
  O({ id: 'chair', x: 28, y: 13, art: () => ART.chair, show: () => G.has('lichchair'), label: () => 'a dining chair', click: () => say('This is the lich\'s dining chair. It\'s so tall that your feet don\'t reach the floor when you sit on it.') });

  O({ id: 'mousehole', x: 56, y: 15, art: () => ART.mousehole, label: () => G.flag('mouseLit') ? 'the mouse\'s home' : 'a hole in the wall', notice: 0.28, click: () => {
    if (G.flag('mouseLit')) return say(G.pick(['A tiny light glows in the hole, and you can hear happy squeaking.', 'The mouse has hung up a tiny curtain.', '"Squeak," says the mouse.']));
    if (!G.flag('mouseMet')) { G.setFlag('mouseMet'); return say('Two little eyes blink at you from the hole, then vanish. Something in there is afraid of the dark.'); }
    if (G.ff() < 1) return say('The little eyes look at your jar. It\'s empty.');
    G.ui.say('', 'The eyes are back. They are looking at your jar.', [
      { label: 'give it a firefly', fn: () => {
        G.spend(1); G.setFlag('mouseLit'); G.discover('n_mouse');
        G.give('tinykey');
        console.log('[attic] mouse given a firefly');
        say('You let one firefly drift into the hole. It glows softly, and you hear a happy squeak. Something small and metal is pushed out onto the floor: a tiny key.');
      } },
      { label: 'not now', fn: () => say('The eyes stare at the jar a while longer, then disappear.') },
    ]);
  } });

  O({ id: 'door', x: 63, y: 8, art: () => G.flag('doorOpen') ? ART.door_open : ART.door, label: () => G.flag('doorOpen') ? 'the stairs down' : 'a door', click: () => {
    if (G.flag('doorOpen')) return goDownstairs();
    if (!G.equipped('lantern')) {
      return say(G.count('doorTries') === 0 ? (G.addCount('doorTries'), 'You open the door a crack. The stairs go down into total darkness and you\'d break your neck on them, so you close the door again.') :
        'It\'s far too dark to go down those stairs with just a jar. You need something to carry the light in.');
    }
    G.setFlag('doorOpen');
    console.log('[attic] door opened, going downstairs');
    G.ui.dialog([{ text: 'You hold up the lantern and go down the creaking stairs, one step at a time.\n\nThe house is dark, and the front door is somewhere at the bottom.' }], null, goDownstairs);
  } });

  O({ id: 'board', x: 43, y: 19, art: () => ART.board, show: () => !G.flag('boardTaken'), notice: 0.6, label: () => 'a loose floorboard', click: () => {
    G.setFlag('boardTaken'); G.give('note_do'); G.findSecret('attic_board');
    console.log('[attic] secret floorboard found');
    say('You pry up the loose board. Underneath, wrapped in wax paper, is a scrap of sheet music with a single note on it: "do". Somebody hid this on purpose.');
  } });

  function mirrorArt() {
    const L = ART.mirror.slice();
    const hat = G.flag('dawn') ? '  \\o/  ' : '  ' + (G.equipped('armor') ? '[o]' : '(o)') + '  ';
    L[3] = '|' + hat.slice(0, 6) + '|';
    L[4] = '|' + (G.equipped('weapon') ? '  /|\\ ' : '  /|  ').slice(0, 6) + '|';
    return L;
  }

  function goDownstairs() {
    G.ui.unlockTab('outside');
    if (G.enterZone && G.data.zones.house) {
      if (!G.flag('beenOutside')) { G.setFlag('beenOutside'); G.enterZone('house'); }
      // the first time down after the dawn, the stairs lead to the house (not back to wherever the
      // fight left you): grandma is awake, and the day starts at home
      else if (G.flag('dawn') && !G.flag('dawnDownstairs')) { G.setFlag('dawnDownstairs'); G.enterZone('house', 3, 2); }
      G.ui.switchTab('outside');
    } else {
      say('(The stairs lead nowhere yet. The world is still being built.)');
      console.error('[attic] zone "house" is not registered');
    }
  }

  // ---------- the moth ----------
  // Her dialog portrait (G.registerPortrait, js/core/ui.js); the shop has no `art` so it shows.
  // js/content/postgame.js passes squinting and in-the-jar versions as line `art` after dawn.
  G.registerPortrait('the moth', [
    "  .--.            .--.",
    " (    '.   \\ /  .'    )",
    "  '.    '.(oo).'    .'",
    "   .'   .'(  )'.   '.",
    "  (   .'  /\\/\\  '.   )",
    "   '-'            '-'",
  ].join('\n'));
  G.registerShop({
    id: 'moth', who: 'the moth',
    greet: () => {
      const c = G.addCount('mothTalks');
      if (c === 1) return 'Ooh, shiny. Hello.\n\nDo you want to buy something, or should I just keep staring at your jar?';
      if (G.ff() > 500) return 'You have SO many. Not that I\'m counting. ' + G.fmt(G.ff()) + '. I\'m not counting.';
      return G.pick(['Back again. Hello, jar. And hello, you.', 'Make me an offer. No, wait, I make the offers.', 'Business is slow. Nobody comes up to the attic but you.']);
    },
    poor: () => 'Ah. You don\'t have enough. I\'d give you credit, but I don\'t understand credit. Come back brighter.',
    thanks: () => G.pick(['My pleasure.', 'Lovely. Lovely lovely.', 'Come again. Bring the jar.']),
    bye: () => G.flag('mothJar') ? 'The moth settles back down in the jar.' : 'The moth watches your jar as you leave.',
    items: [
      { id: 'lanternglass', price: 40, once: true, line: () => 'This is the glass for the old man\'s lantern. He did ask me to keep it for you. I was going to give it to you for free, but then you offered me fireflies. Well, you didn\'t offer. But you will.' },
      { id: 'scarf', price: 75, once: true, if: () => G.flag('shop_moth') && G.flag('shop_moth').lanternglass },
      { id: 'mothdust', price: 150, if: () => G.flag('shop_moth') && G.flag('shop_moth').lanternglass, line: 'That\'s moth dust, freshly shed. Don\'t ask where from.' },
      // fireflies and a lump of lamp wax (lit lamps drip it, js/content/cauldron.js), once the toad down the well is beaten
      { id: 'mothlid', cost: { fireflies: 600, items: { lampwax: 1 } }, once: true, if: () => G.flag('gulpDead'),
        line: 'I made it from your wax and a little of me. Let the fireflies out through it and they glow for ages afterwards.' },
    ],
  });
  // glass + frame = lantern (whatever order you get them)
  G.on('item', (id, q) => {
    if (q > 0 && (id === 'lanternglass' || id === 'brokenlantern') && G.has('lanternglass') && G.has('brokenlantern')) {
      G.take('lanternglass'); G.take('brokenlantern'); G.give('lantern', 1, true); G.equip('lantern');
      G.setFlag('hasLantern');
      console.log('[attic] lantern assembled');
      G.ui.toast('+ an old lantern (equipped)');
      setTimeout(() => say('You fit the glass into grandpa\'s lantern. A few fireflies wander in from the jar and settle down, and the lantern glows.\n\nNow you can carry the light with you.'), 50);
    }
  });

  // ---------- light simulation ----------
  let parts = []; // released fireflies: {x,y,vx,vy,life,max,ph}
  let extraGlow = 0; // released fireflies beyond the particle cap
  const MAXP = 140;
  function ambient() { return G.clamp(extraGlow / 400 + parts.length / 900, 0, 0.8); }
  // How far the jar's glow reaches. Owner (2026-11-28): the opening had 'you sitting around for a bit too
  // long'. With 1.2 + log2(1+n)*1.15 the broom showed at ~240 fireflies and the window (needed to go on)
  // at ~640, ten minutes in. Now the broom shows at ~20 and the window at ~60-80 (measured, see the opening
  // scenario in tools/playtest.js); the far side of the room still needs other light.
  function jarRadius() { const n = G.ff(); return n <= 0 ? 0.6 : 5.6 + Math.log2(1 + n) * 1.1; }
  const ASPECT = 0.5; // chars are ~2x taller than wide

  function release(n) {
    if (n <= 0 || !G.spend(n)) return;
    G.state.released += n;
    for (let i = 0; i < n; i++) {
      if (parts.length >= MAXP) { extraGlow += 1; continue; }
      const p = { x: 37 + G.rand(-1, 1), y: 14 + G.rand(-1, 1), vx: G.rand(-3, 3), vy: G.rand(-2.5, 0.5), life: 0, max: G.rand(40, 110), ph: Math.random() * 6.28 };
      // Most released fireflies are curious about the parts of the room you haven't seen yet and drift over
      // to them (owner, 2026-11-28: the opening had you sitting around too long; at random they wandered,
      // then left through the open window, and the far side of the room needed a few hundred at once).
      // The loose floorboard is a secret and is never a target.
      const unseen = objs.filter((o) => !seen(o.id) && o.id !== 'board' && (!o.show || o.show()));
      if (unseen.length && Math.random() < 0.7) { const o = unseen[Math.floor(Math.random() * unseen.length)]; const a = o.art(); p.tx = o.x + Math.max(...a.map((l) => l.length)) / 2; p.ty = o.y + a.length / 2; }
      parts.push(p);
    }
    const r = G.state.released;
    const msg = releaseLine(r, n);
    if (msg) say(msg);
    G.ui.updateCounter(); refreshButtons();
    if (G.flag('windowOpen') && r >= 30 && !G.flag('mothHere')) G.setFlag('mothDue');
  }
  function releaseLine(r, n) {
    const lines = [[1, 'It drifts up out of the jar, blinking, and lights up a bit of the room.'], [10, 'They drift up toward the rafters. You can see more of the room.'],
      [50, () => G.flag('dawn') ? (G.sky.sunUp() ? 'They drift up into the sunlight.' : 'They drift up into the dark rafters.') : 'The attic is getting brighter. There\'s a clock over there.'], [120, 'The rafters are full of little lights now.'],
      [300, () => G.flag('dawn') ? (G.sky.sunUp() ? 'There are so many little lights now. You can hardly see them in the daylight.' : 'There are so many little lights that if you squint, it looks like morning.') : 'There are so many little lights that if you squint, it looks like morning.'], [1000, 'You\'ve set a thousand fireflies free.'],
      [5000, () => G.flag('dawn') ? 'You\'ve set five thousand fireflies free.' : 'The whole attic glows.']];
    let best = null; for (const [t, l] of lines) if (r - n < t && r >= t) best = l;
    if (typeof best === 'function') best = best();
    return best || (n >= 10 ? G.pick(['Off they go.', 'Up they go.', 'They wander off.', '']) : '');
  }
  // Spending a big jar is irreversible, so it asks first (a misclick once ate 20,000 fireflies).
  // What warming n more would add (diminishing: G.warmBonus in js/core/player.js).
  const warmGain = (n) => G.warmBonus(G.state.warmed + n) - G.warmBonus(G.state.warmed);
  function warm() {
    const n = G.ff(); if (n <= 0) return;
    const gain = warmGain(n);
    if (gain < 1) return say('You\'re as warm as fireflies can make you. They\'d do more good out in the world.');
    if (n < 100) return doWarm();
    G.ui.sheet('hold the jar close', '', [['max hp, for good', '+' + gain, 'good'], ['costs', 'all ' + G.fmt(n) + ' fireflies', 'warn'], ['each time does a little less', '', 'dim']],
      [{ label: 'hold them close', fn: doWarm }, { label: 'not now', fn: () => {} }]);
  }
  function doWarm() {
    const n = G.ff(); if (n <= 0) return;
    const gain = warmGain(n);
    G.spend(n); G.state.warmed += n;
    G.state.hp = G.stats().maxHp;
    const w = G.state.warmed;
    say((w < 20 ? 'You hold the jar close and warm your hands. The fireflies dim and go out, one by one. You feel more solid.' :
        w < 200 ? 'You warm yourself on ' + G.fmt(n) + ' fireflies. You feel sturdier.' :
        'You hug the jar until you\'re warm all through. It\'s a bit sad, because they were nice.') + ' (+' + gain + ' max hp)');
    console.log('[attic] warmed', n, 'total', w);
    G.ui.updateCounter(); refreshButtons();
  }
  function mothArrives() {
    if (G.flag('mothHere')) return;
    G.setFlag('mothHere');
    console.log('[attic] moth arrived');
    say('Something big and soft bumps against the window frame, twice, then lands on the sill. It looks at you, and then at your jar.');
  }

  let bright = new Float32Array(W * H);
  function computeLight(t) {
    bright.fill(ambient());
    const add = (cx, cy, r, inten) => {
      const x0 = Math.max(0, Math.floor(cx - r / ASPECT)), x1 = Math.min(W - 1, Math.ceil(cx + r / ASPECT));
      const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(H - 1, Math.ceil(cy + r));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) * ASPECT, dy = y - cy; const d = Math.sqrt(dx * dx + dy * dy);
        if (d < r) { const f = 1 - d / r; bright[y * W + x] += inten * f * f; }
      }
    };
    const flick = G.flag('reduceFlicker') ? 1 : 0.92 + 0.08 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
    add(37, 14.5, jarRadius() * flick, 1.0);
    for (const p of parts) {
      const tw = G.flag('reduceFlicker') ? 0.8 : 0.55 + 0.45 * Math.sin(p.ph + t * 2.2);
      const fade = Math.min(1, p.life / 2) * Math.min(1, (p.max - p.life) / 6);
      add(p.x, p.y, 3.4, 0.55 * tw * fade);
    }
    // after the ending the room is lit by the window: full by day, less at dawn and sunset, by the jar alone at night
    if (G.flag('dawn')) { const ph = G.sky.phase(), k = ph === 'day' ? 1 : ph === 'night' ? 0 : 0.6; if (k) bright.fill((G.flag('softDay') ? 0.7 : 1) * k); }
  }

  function step(dt) {
    const winOpen = G.flag('windowOpen');
    for (const p of parts) {
      p.life += dt;
      p.vx += G.rand(-4, 4) * dt; p.vy += G.rand(-4, 4) * dt - 0.15 * dt;
      p.vx *= 0.985; p.vy *= 0.985;
      // a curious one heads for its unseen thing for the first part of its life (see release)
      if (p.tx != null && p.life < p.max * 0.6) { p.vx += (p.tx - p.x) * 0.12 * dt; p.vy += (p.ty - p.y) * 0.25 * dt; }
      // some drift to the open window late in life
      if (winOpen && p.life > p.max * 0.6) { p.vx += (37 - p.x) * 0.3 * dt; p.vy += (10 - p.y) * 0.3 * dt; }
      p.x += p.vx * dt * 2; p.y += p.vy * dt;
      if (p.x < 3) { p.x = 3; p.vx = Math.abs(p.vx); } if (p.x > 72) { p.x = 72; p.vx = -Math.abs(p.vx); }
      if (p.y < 1) { p.y = 1; p.vy = Math.abs(p.vy); } if (p.y > 19) { p.y = 19; p.vy = -Math.abs(p.vy); }
    }
    parts = parts.filter(p => p.life < p.max);
    extraGlow *= Math.pow(0.5, dt / 60); // half-life one minute
    if (extraGlow < 0.5) extraGlow = 0;
  }

  // ---------- render ----------
  let preEl, labelEl, msgEl, btnEl, hpEl, hoverObj = null, cell = { w: 8.4, h: 16 };
  function colorFor(b, warmth) {
    // quantize for span merging
    const q = Math.round(G.clamp(b, 0, 1) * 12) / 12;
    if (q <= 0.04) return null;
    if (G.ui.lightPage()) {
      const k = Math.round(70 - 50 * q); return 'rgb(' + k + ',' + (k - 4) + ',' + (k - 10) + ')';
    }
    const r = Math.round(30 + 210 * q), g = Math.round(28 + (180 + warmth * 20) * q), bl = Math.round(24 + 120 * q * (1 - warmth * 0.5));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function render(t) {
    computeLight(t);
    // compose
    const ch = BG.map(r => r.slice());
    const owner = new Array(W * H).fill(null);
    for (const o of objs) {
      if (o.show && !o.show()) continue;
      const art = o.art();
      for (let j = 0; j < art.length; j++) for (let i = 0; i < art[j].length; i++) {
        const c = art[j][i], x = o.x + i, y = o.y + j;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        if (c !== ' ') { ch[y][x] = c; owner[y * W + x] = o; }
      }
      // noticing
      if (!seen(o.id)) {
        let s = 0, n = 0;
        for (let j = 0; j < art.length; j++) for (let i = 0; i < art[j].length; i++) if (art[j][i] !== ' ') { s += bright[(o.y + j) * W + o.x + i] || 0; n++; }
        if (n && s / n >= o.notice) { G.setFlag('seen_' + o.id); console.log('[attic] noticed', o.id); if (o.id !== 'jar') G.ui.toast('You notice ' + o.label()); }
      }
    }
    // fireflies on top
    const fire = new Set();
    for (const p of parts) {
      const x = Math.round(p.x), y = Math.round(p.y);
      if (x >= 0 && y >= 0 && x < W && y < H) { const tw = 0.5 + 0.5 * Math.sin(p.ph + t * 2.2); if (tw > 0.25 || G.flag('reduceFlicker')) fire.add(y * W + x); }
    }
    let html = '', run = '', runColor = undefined;
    const flush = () => { if (!run) return; html += runColor ? '<span style="color:' + runColor + '">' + G.esc(run) + '</span>' : G.esc(run); run = ''; };
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const k = y * W + x; let c = ch[y][x], col;
        if (fire.has(k)) { c = '.'; col = 'var(--ff)'; if (ch[y][x] === ' ') c = G.flag('reduceFlicker') ? '.' : (Math.sin(k + t * 9) > 0.3 ? '*' : '.'); }
        else {
          let b = bright[k];
          const o = owner[k];
          if (o && seen(o.id)) b = Math.max(b, 0.16);
          if (o && o.id === 'jar') { b = Math.max(b, G.ff() > 0 ? 0.55 : 0.12); }
          if (o && o === hoverObj) b = Math.min(1, b + 0.25);
          col = c === ' ' ? null : colorFor(b, o && o.id === 'jar' ? 1 : 0.3);
          if (!col) c = ' ';
          if (o && o.id === 'jar' && c !== ' ' && c !== '|' && c !== "'" && c !== '-' && c !== '_') col = 'var(--ff)';
          if (o && o.id === 'moth') col = colorFor(Math.max(b, 0.5), 0.1);
        }
        if (c === ' ') col = runColor; // spaces join any run
        if (col !== runColor) { flush(); runColor = col; }
        run += c;
      }
      run += '\n';
    }
    flush();
    preEl.innerHTML = html;
  }

  // ---------- narration + buttons ----------
  function say(text) { if (!msgEl) return; G.state.counters.msgAge = 0; msgEl.textContent = text; msgEl.classList.remove('fresh'); void msgEl.offsetWidth; msgEl.classList.add('fresh'); }
  G.atticSay = say;

  function refreshButtons() {
    if (!btnEl) return;
    const n = G.ff(), s = G.state;
    const specs = [];
    if (n >= 1 || s.released > 0) {
      specs.push({ label: 'let one go', fn: () => release(1), cls: 'ffbtn', disabled: n < 1 });
      if (s.released >= 5 || n >= 15) specs.push({ label: 'let ten go', fn: () => release(10), cls: 'ffbtn', disabled: n < 10 });
      if (s.released >= 100) specs.push({ label: 'let them all go', fn: () => release(G.ff()), cls: 'ffbtn', disabled: n < 1 });
    }
    if (n >= 8 || s.warmed > 0) specs.push({ label: 'hold them close', fn: warm });
    G.ui.syncButtons(btnEl, specs); // never rebuild per tick: see ui.syncButtons
    if (s.warmed > 0 && hpEl) hpEl.textContent = 'You feel warm. hp ' + Math.ceil(s.hp) + '/' + G.stats().maxHp;
    else if (hpEl) hpEl.textContent = '';
  }

  // narration on idle milestones (shown once each)
  const milestones = [
    [3, 'It\'s dark. Something small and bright has found its way into your jar.'],
    [8, 'More of them have come. They seem to like the jar, and they\'re warm if you hold them close.'],
    [20, 'The jar casts a small circle of light. There are shapes at the edge of it.'],
    [60, 'Through the window you can see a big patch of sky with no stars in it at all.'],
  ];
  function checkMilestones() {
    for (const [n, text] of milestones) {
      if (G.state.totalCaught >= n && !G.flag('ms_' + n)) { G.setFlag('ms_' + n); say(text); break; }
    }
  }

  // ---------- tab ----------
  let tabEl;
  function measure() {
    const probe = G.ui.el('pre', { style: 'position:absolute;visibility:hidden' }); probe.textContent = 'M'.repeat(50) + '\nM';
    tabEl.appendChild(probe);
    const r = probe.getBoundingClientRect(); cell = { w: r.width / 50, h: r.height / 2 };
    probe.remove();
  }
  function objAt(ev) {
    const r = preEl.getBoundingClientRect();
    const x = Math.floor((ev.clientX - r.left) / cell.w), y = Math.floor((ev.clientY - r.top) / cell.h);
    let found = null;
    for (const o of objs) {
      if (o.show && !o.show()) continue;
      if (!seen(o.id)) continue;
      const art = o.art();
      const j = y - o.y, i = x - o.x;
      if (j >= 0 && j < art.length && i >= -1 && i <= art[j].length) {
        // generous hitbox: within the art's bounding box
        found = o; // later objects (drawn on top) win
      }
    }
    return found;
  }

  G.registerTab({
    id: 'jar', order: 0, music: 'attic', label: () => G.flag('dawn') ? 'the attic' : 'the jar',
    init(el) {
      tabEl = el;
      el.innerHTML = '';
      preEl = G.ui.el('pre', { id: 'attic' });
      labelEl = G.ui.el('div', { class: 'muted', id: 'attic-label' }, '&nbsp;');
      msgEl = G.ui.el('div', { id: 'attic-msg' });
      hpEl = G.ui.el('div', { class: 'muted', id: 'attic-hp' });
      btnEl = G.ui.el('div', { id: 'attic-btns' });
      el.append(preEl, labelEl, msgEl, btnEl, hpEl);
      measure();
      preEl.addEventListener('mousemove', (ev) => {
        const o = objAt(ev); hoverObj = o;
        preEl.style.cursor = o ? 'pointer' : 'default';
        labelEl.innerHTML = o ? '&gt; ' + G.esc(o.label()) : '&nbsp;';
      });
      preEl.addEventListener('mouseleave', () => { hoverObj = null; labelEl.innerHTML = '&nbsp;'; });
      // mousedown, not click: the pre's innerHTML is rewritten every frame, so the span pressed is gone
      // by mouseup and the browser never fires `click` for a real (non-instant) press.
      preEl.addEventListener('mousedown', (ev) => { if (ev.button !== 0) return; const o = objAt(ev); if (o) { console.log('[attic] click', o.id); G.setFlag('atticClicked'); o.click(); refreshButtons(); } });
      if (G.state.playTime < 2) say('');
      refreshButtons();
    },
    show() { refreshButtons(); },
    frame(dt) { step(dt); render(performance.now() / 1000); },
  });

  // Agent/test access: list visible objects and click them by id (used by tools/play.js).
  G.attic = {
    objects: () => objs.filter(o => (!o.show || o.show()) && seen(o.id)).map(o => ({ id: o.id, label: o.label() })),
    click: (id) => { const o = objs.find(o => o.id === id && (!o.show || o.show()) && seen(o.id)); if (!o) throw new Error('attic object not visible/known: ' + id); G.setFlag('atticClicked'); o.click(); refreshButtons(); },
    release, warm,
  };

  // One nudge if objects have been noticed but nothing clicked for a while: a playtester didn't know
  // the room's things could be clicked ("none of the items are clickable").
  G.on('tick', () => {
    if (G.flag('atticClicked') || G.flag('atticNudged') || G.state.tab !== 'jar') return;
    if (!objs.some((o) => o.id !== 'jar' && seen(o.id) && (!o.show || o.show()))) return;
    if (G.addCount('atticIdle') >= 25) { G.setFlag('atticNudged'); say('There are shapes at the edge of the light. You could go and look at them. (Click on things in the room.)'); console.log('[attic] click nudge shown'); }
  });
  G.on('tick', () => { checkMilestones(); if (G.state.tab === 'jar') refreshButtons(); if (G.flag('seen_window') || G.flag('seen_broom') || G.flag('seen_mirror')) { G.discover('n_jar'); G.discover('n_dark'); }
    if (G.flag('mothDue') && !G.flag('mothHere') && G.addCount('mothWait') >= 4) mothArrives();
    if (msgEl && msgEl.textContent && G.addCount('msgAge') > 25) { msgEl.textContent = ''; } });
  G.on('reset', () => { parts = []; extraGlow = 0; });
  // If the moth was due while the page was closed
  G.on('boot', () => { if (G.flag('windowOpen') && G.state.released >= 30) G.setFlag('mothHere'); });
})();
