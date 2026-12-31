// What the works' candles do to the valley: the square lit in three parts, the night market on it, and the sights callers
// pay with (docs/wiki/56-works-wax.md "The square", "The night market", "Callers"). Counts: G.state.hall.square and .sights;
// prices and rules: works-hall-core.js (H.marketPrice, H.buyAt). Things here are never `kind: 'lamp'` (that would count for
// the lamplighters). Logs: '[market]'.
(function () {
  const W = G.world, H = window.HALL_CORE, T = window.HALL_TUNING, M = G.market = {}, I = G.registerItem, fmt = G.fmt;
  const st = () => (G.state && G.state.hall) || null, square = () => (st() ? st().square : 0), sights = () => (st() ? st().sights : 0);
  const night = () => !G.sky.sunUp() && !(G.quiet && G.quiet.on());   // and not in the quiet hour, when they pack up and look at the sky

  // ---------------------------------------------------------------- what's sold: four trinkets that work from the satchel, one shown at a time
  G.ABILITIES.heartyspoon = 'food and potions that heal do x M.SPOON (engine eatNow; the bent spoon, js/content/works-market.js)';
  G.ABILITIES.candletin = 'you can carry M.TIN works candles instead of BAG.max (js/content/works-bag.js; the candle tin)';
  G.ABILITIES.quickbite = 'a fish takes x M.HOOK as long to come to your bobber (js/content/lake.js; the barbless hook)';
  G.ABILITIES.lastknot = 'the blow that would have killed you leaves you 1 hp, once, and nothing hurts you for M.KNOT s; the knot is gone (engine W.hurtPlayer; the lucky knot)';
  M.SPOON = 1.25; M.TIN = 10; M.HOOK = 0.5; M.KNOT = 2;
  I({ id: 'bentspoon', name: 'a bent spoon', key: true, ability: 'heartyspoon', color: '#c8ccd4', does: 'get a quarter more out of anything you eat or drink to heal', desc: 'A soup spoon, bent nearly double by somebody very hungry. Food goes further when you eat it with this.' });
  I({ id: 'candletin', name: 'a candle tin', key: true, ability: 'candletin', color: '#c89a4a', does: 'carry ten works candles to use outside, when it was five', desc: 'A long flat tin that used to have biscuits in it. Ten candles fit if you put them in head to toe.' });
  I({ id: 'barblesshook', name: 'a barbless hook', key: true, ability: 'quickbite', needs: 'rod', color: '#9ab0c0', does: 'wait half as long for a fish to come', desc: 'A fishhook with the point filed smooth. Word has got round that it doesn\'t hurt, so the fish come sooner.' });
  I({ id: 'luckyknot', name: 'a lucky knot', key: true, ability: 'lastknot', color: '#e07a5a', does: 'live through one blow that should have killed you (and then the knot comes undone)', desc: 'A knot in a piece of red string. Nobody can see how it was tied.' });
  I({ id: 'nightbun', name: 'a night bun', heal: 60, color: '#6a5a8a', desc: 'A dark bun with a candle end baked into the top. You take the candle out first. (heals 60, and halves the next blow that lands on you)' });
  G.on('ate', (id) => { if (id === 'nightbun') { G.state.flags.bunGuard = true; console.log('[market] night bun: the next blow is halved'); } });
  G.on('playerHurt', (info) => { if (!info.hit || !(info.amount > 0) || !G.flag('bunGuard')) return; G.state.flags.bunGuard = false; info.amount = Math.ceil(info.amount / 2); W.log('The bun was still sitting heavily in you, and the blow only half lands.', 'c-good'); });
  // called by W.hurtPlayer when a blow would leave you at 0: true if the knot took it
  M.saved = (z) => { if (!G.hasAbility('lastknot')) return false; G.take('luckyknot'); G.state.hp = 1; z._knotT = z.t + M.KNOT; W.log('That should have killed you. The lucky knot comes undone in your pocket, and you\'re still standing.', 'c-ff'); console.log('[market] lucky knot used in', z.id); G.save(); return true; };
  M.safe = (z) => z._knotT > z.t;
  const CHARMS = ['bentspoon', 'barblesshook', 'candletin', 'luckyknot'], EVENING = 1200;   // a new one on the table every 20 minutes of play
  const evening = () => Math.floor(G.state.playTime / EVENING);
  M.soldOut = () => !!st() && st().charmEve === evening();   // one trinket an evening: once it's sold the table's bare until the next
  M.charm = () => { if (M.soldOut()) return null; const L = CHARMS.filter((id) => !G.has(id)); return L.length ? L[evening() % L.length] : null; };

  // ---------------------------------------------------------------- Sorrel, who came because she saw the lights
  G.registerCast({ id: 'sorrel', name: 'Sorrel', role: 'a pedlar', order: 34, line: 'She only stopped because she saw the lights.' });
  const REMARKS = [
    [() => G.flag('dawn'), 'I\'ve had to start packing up when it gets light. I\'d never thought about where the table goes in the daytime.'],
    [() => G.flag('moleDead'), 'I came by the mine road. There was a mole there with no crown on, and he told me all about you.'],
    [() => G.flag('pikeDead'), 'The ferrywoman rowed me over and she whistled the whole way. She says something big has stopped bumping the boat.'],
    [() => G.flag('rookDead'), 'I walked through a field with a scarecrow in it and not one crow. He looked very pleased with himself.'],
    [() => st() && st().damper, 'I was filling my kettle at the well, and it didn\'t gurgle at me. It always used to. Have you done something to it?'],
    [() => G.flag('stagDead'), 'The wood was quiet when I came through it. I\'d been told to run the last part, and I didn\'t need to.'],
    [() => sights() > 0, 'There are candles in places I\'ve never seen candles. I got lost twice coming here, because I kept going to look at them.'],
    [() => true, 'I was going straight past, and then I came over the hill and saw all this lit up. So here I am.'],
  ];
  function stallCharm() {
    G.meet('sorrel'); const h = st(), id = M.charm(), p = H.marketPrice(h, 'charm'), n = G.count('sorrelTalk'), L = REMARKS.filter(([f]) => f()); G.addCount('sorrelTalk');
    const said = '"' + L[n % L.length][1] + '"\n\n';
    if (!id) return G.ui.say('Sorrel the pedlar', said + (M.soldOut() ? '"You bought the one thing I put out tonight. There\'ll be something else later on."' : '"You\'ve bought one of everything I have. Come back if that knot ever comes undone."'));
    const d = G.item(id);
    G.ui.say('Sorrel the pedlar', said + 'There\'s one thing on her table. "I only put out one at a time, or people can\'t decide. There\'ll be a different one later."',
      [{ label: 'buy: ' + d.name + ' (' + fmt(p) + ' candles)', cls: h.light >= p ? 'ffbtn' : 'cant', ware: { name: d.name, price: fmt(p) + ' candles', act: 'buy it', detail: d.desc + '\n\nCarry it, and you ' + d.does + '. She takes candles straight off your shelf at the works. ' + shelf() }, fn: () => buy('charm', id, stallCharm) }, { label: 'leave it', fn() {} }]);
  }
  const shelf = () => 'There are ' + fmt(Math.floor(st().light)) + ' on it.';
  function buy(k, id, again) { const r = H.buyAt(st(), k); if (!r.ok) { G.ui.toast('There aren\'t enough candles on the shelf at the works.'); return again(); } console.log('[market] bought', id || k, 'for', r.light); if (k === 'charm') st().charmEve = evening(); if (id) { G.give(id); G.ui.toast('You have ' + G.item(id).name + '.'); } G.save(); return true; }
  function stallBuns() {
    const h = st(), p = H.marketPrice(h, 'bun');
    G.ui.say('a tray of buns', 'A tray of dark buns, each with a candle end baked into the top. There\'s nobody here. Pell has left a note: "NIGHT BUNS. ' + fmt(p) + ' candles each. I trust you. - Pell"', [
      { label: 'buy: a night bun (' + fmt(p) + ' candles)', cls: h.light >= p ? 'ffbtn' : 'cant', ware: { name: 'a night bun', price: fmt(p) + ' candles', act: 'buy it', detail: G.item('nightbun').desc + '\n\nThe candles come straight off your shelf at the works. ' + shelf() }, fn: () => { buy('bun', 'nightbun', stallBuns); if (!G.ui.dialogOpen()) stallBuns(); } }, { label: 'leave them', fn() {} }]);
  }
  // something about the works you haven't tried yet, most useful first. Never the same as what the hint line says
  const some = (f) => Object.values(st().tiles).some(f), post = (k) => st().posts[k];
  const GUESSES = [
    [() => some((t) => t.t === 'bed') && !some((t) => t.form === 'giant'), 'You\'ve never let the glowcaps get big. Turn a bed into a giant-cap bed and leave the square beside it empty. The hives will know what to do.'],
    [() => post('s1') && !some((t) => t.form === 'mould'), 'You\'ve got sand and you don\'t pour any candles in it. A moulding bench gets more light out of every bit of wax.'],
    [() => st().recipes.gourd && !some((t) => t.form === 'gourd'), 'Gourdon told you how to keep a hive on its own and you haven\'t done it. It has to have reached level 5 first.'],
    [() => st().queens && !some((t) => t.t === 'queen'), 'Your queen hasn\'t got anywhere to sit. She likes to see a long way.'],
    [() => post('s1') && post('s1').max < 1, 'The first sand post can burn higher than that. You have to go down and do it by hand, and they won\'t like it.'],
    [() => !post('b1'), 'There\'s brass on the east side. We heard it clanking.'],
    [() => post('s1') && !post('s2'), 'The sand goes on past the first post. Follow the water south.'],
    [() => post('s2') && !st().tank, 'There\'s a door by the far sand post with nails in it. We went right up to it with a big light once, and we don\'t think they\'re nails.'],
    [() => st().tank && !st().damper, 'She can only eat what she can reach. The foreman put brackets on the wall for a reason. And she can\'t hold more than one mouthful for long.'],
    [() => post('b1') && !post('b2'), 'The pipes go on past the first brass post, and somebody lit the far end once.'],
    [() => st().damper && !post('s3'), 'There\'s a post with a wheel on it at the far end of the tank. It turns all the others up.'],
    [() => !st().bays.d, 'There\'s a bay in the south-east of your hall that nobody has seen the floor of. It wants brass as well as candles.'],
    [() => !G.count('candlesSet'), 'You can take candles outside with you. Shadows hate them.'],
    [() => true, 'We don\'t think there\'s anything you haven\'t tried. We looked in the book and everything.'],
  ];
  function stallGuess() {
    const h = st(), p = H.marketPrice(h, 'guess');
    G.ui.say('a crate with two letterboxes', 'A crate with a blanket over it and two slots cut in the front. Over one it says NIM AND PIM KNOW SOMETHING YOU HAVEN\'T TRIED. ' + fmt(p) + ' CANDLES. Over the other it says ANSWERS. Somebody inside is trying not to laugh.', [
      { label: 'post ' + fmt(p) + ' candles', cls: h.light >= p ? 'ffbtn' : 'cant', ware: { name: 'an answer', price: fmt(p) + ' candles', act: 'post them', detail: 'The twins will tell you one thing about the works, or what\'s under it, that you haven\'t tried yet. ' + shelf() }, fn: () => {
        const g = GUESSES.find(([f]) => f()), n = GUESSES.indexOf(g), old = h.guess === n, last = n === GUESSES.length - 1;   // the same answer, or no answer, costs nothing
        if (!old && !last && buy('guess', null, stallGuess) !== true) return; h.guess = n; console.log('[market] the twins say', n, old || last ? '(free)' : '');
        G.ui.say('a crate with two letterboxes', (last || old ? 'Your candles come straight back out of the slot, with a piece of paper round them.' : 'A piece of paper comes out of the other slot.') + '\n\n"' + (old && !last ? 'We told you already. ' : '') + g[1] + '"'); } }, { label: 'leave it', fn() {} }]);
  }

  // ---------------------------------------------------------------- what's drawn, by zone: [zone, spec, when]
  const CANDLE = '#ffd59a', ADD = [];
  const add = (zone, when, spec) => ADD.push([zone, when, Object.assign({ kind: 'thing', solid: false, verb: null, color: CANDLE }, spec)]);
  const twinkle = (ch) => (ch === 'i' ? '#fff0b8' : ch === '·' ? '#8a7a5a' : null);
  const string = (id, x, y, n, when, desc) => add('village', when, { id, x, y, sprite: ['╷' + '·i·'.repeat(n) + '╷'], spriteAnchor: { x: Math.floor((n * 3 + 2) / 2), y: 0 }, spriteColor: twinkle, glyph: 'i', name: 'a string of candles', desc, light: { radius: 9, color: CANDLE, intensity: 0.9, flicker: 0.06 } });
  const S1 = () => square() >= 1, S2 = () => square() >= 2, S3 = () => square() >= 3;
  string('sq_n1', 79, 32, 4, S1, 'Your candles, hung between two poles. The mayor has been round to straighten every one of them.'); string('sq_n2', 96, 32, 4, S1, 'Your candles, hung between two poles on the north side of the square.');
  string('sq_m1', 73, 43, 5, S2, 'More of your candles, strung out from the well.'); string('sq_m2', 103, 43, 5, S2, 'More of your candles, strung out from the well.');
  const stall = (id, x, wares, color, name, desc, fn, verb) => {
    add('village', () => S3() && night(), { id, x, y: 48, solid: true, footprint: true, footprintBox: true, verb: verb || 'look at', glyph: '▤', name, desc, sprite: ['/▔▔\\/▔▔\\/▔▔\\', '│' + wares + '│'], spriteAnchor: { x: 6, y: 1 }, spriteColor: (ch) => (ch === '/' || ch === '\\' || ch === '▔' ? color : ch === '│' ? '#7a5a3a' : ch === 'i' ? '#fff0b8' : null), light: { radius: 8, color: CANDLE, intensity: 1.1, flicker: 0.08 }, onBump: fn });
    add('village', () => S3() && !night(), { id: id + '_day', x, y: 48, solid: true, footprint: true, footprintBox: true, glyph: '▤', color: '#8a7a6a', name: 'a table with a cloth over it', desc: 'A market table, packed up. The stalls open when the sun goes down.', sprite: ['____________', '│          │'], spriteAnchor: { x: 6, y: 1 } });
  };
  stall('mk_buns', 71, '  ◠i◠i◠i   ', '#d8a868', 'Pell\'s stall', 'A stall with a tray of dark buns on it and nobody behind it.', stallBuns);
  stall('mk_charm', 87, '  i  ◊  i  ', '#c86a8a', 'the pedlar\'s stall', 'A stall with a red awning and one thing on the table.', stallCharm);
  stall('mk_guess', 104, ' i▐≡▌ ▐≡▌i', '#6aa89a', 'the twins\' stall', 'A stall made out of a crate and a blanket.', stallGuess);
  add('village', () => S3() && night(), { id: 'mk_sorrel', kind: 'npc', x: 87, y: 49, glyph: '☻', color: '#e0a0b0', name: 'Sorrel the pedlar', desc: 'A pedlar in a patched red coat, warming both hands on one of your candles.', solid: true, verb: 'talk', talk: () => stallCharm(), onBump: () => stallCharm() });
  // people out for the evening, once the middle of the square is lit
  const walker = (id, when, x, y, color, name, desc, lines) => add('village', () => when() && night(), { id, kind: 'npc', x, y, glyph: '☻', color, solid: true, verb: 'talk', name, desc, talk: () => G.ui.say(name, lines[(G.addCount('sqtalk_' + id) - 1) % lines.length]) });
  walker('sq_p1', S2, 79, 45, '#9ab0d0', 'a man with a paper bag', 'A man from the west road, walking round the well with a bag of buns.', ['I only came out to post a letter. That was an hour ago.', 'My wife\'s on the other side of the well, going the other way. We say good evening every time we pass.']);
  walker('sq_p2', S2, 96, 45, '#d0a0c0', 'a woman in a good coat', 'She\'s dressed for the theatre. Hollowmere hasn\'t got one.', ['I bought this coat eleven years ago and there was never anywhere to wear it.', 'That man with the bag is my husband. We\'re out together.']);
  walker('sq_p3', S3, 81, 50, '#c8c890', 'a girl on her father\'s shoulders', 'She\'s counting the candles out loud, and she\'s lost her place twice.', ['Forty-one, forty-two. Don\'t talk to me! Forty... One, two, three.', 'Dad says it\'s past my bedtime, but he can\'t prove it.']);
  walker('sq_p4', S3, 95, 50, '#a0c890', 'an old man on two sticks', 'He\'s looking at the lights, and he has brought his own chair and forgotten to sit in it.', ['There was a market here when I was a boy. It wasn\'t as good as this one, but don\'t tell the mayor I said so.', 'I\'ll sit down in a minute.']);
  // the eight sights, in the order they come
  const sight = (n) => () => sights() > n, find = (n) => () => { if (G.findSecret('works_sight' + n)) G.save(); };
  M.SIGHTS = ['little candle boats on Stillwater', 'turnip lanterns along Gourdon\'s road', 'a crown for the statue in the square', 'candles on the path up to Hester\'s', 'the old apple tree in the orchard', 'jars along the path into the whispering wood', 'the Goose, on Old Wen\'s floor', 'your grandma\'s windows'];
  M.SIGHTS.forEach((s, n) => G.registerSecret('works_sight' + n, s));
  [[116, 34], [122, 37], [128, 34], [119, 41], [126, 45], [133, 37], [113, 45], [131, 47], [108, 39], [136, 33]].forEach(([x, y], k) => add('lake', sight(0), { id: 'st0_' + k, x, y, glyph: 'i', sprite: ['i', '‿'], spriteAnchor: { x: 0, y: 1 }, spriteColor: (ch) => (ch === 'i' ? '#fff0b8' : '#8a6a4a'), name: 'a candle boat', desc: 'A candle on a piece of plank, going nowhere in particular.', light: { radius: 4, color: CANDLE, intensity: 1, flicker: 0.15 } }));
  for (let k = 0; k < 14; k++) add('meadow', sight(1), { id: 'st1_' + k, x: 48 + 10 * Math.floor(k / 2), y: k % 2 ? 44 : 39, glyph: 'ü', color: '#ffb050', name: 'a turnip lantern', desc: ['A turnip with a face cut in it and a candle inside. This one is meant to be a crow, so that the crows know how it feels.', 'A turnip lantern. It has Gourdon\'s smile.', 'A turnip lantern that came out looking worried.'][k % 3], light: { radius: 4, color: '#ffb050', intensity: 0.9, flicker: 0.12 } });
  add('village', sight(2), { id: 'st2_0', x: 87, y: 33, glyph: 'i', sprite: ['i i i'], spriteAnchor: { x: 2, y: 0 }, color: '#fff0b8', name: 'the founder\'s new crown', desc: 'A ring of candles on the statue\'s head. The twins got up there with a ladder, and nobody has asked them to come and take it off.', light: { radius: 7, color: CANDLE, intensity: 1.1, flicker: 0.08 } });
  [[78, 31], [82, 27], [88, 24], [95, 25], [100, 28], [103, 32], [106, 35], [70, 40], [73, 37]].forEach(([x, y], k) => add('hills', sight(3), { id: 'st3_' + k, x, y, glyph: 'i', color: '#fff0b8', name: 'a candle by the path', desc: 'A candle in a jar, so the wind can\'t get at it. Hester puts them out for the goats, who have never once used the path.', light: { radius: 4, color: CANDLE, intensity: 0.9, flicker: 0.12 } }));
  [[68, 11], [70, 12], [66, 12], [71, 13], [67, 14], [69, 14]].forEach(([x, y], k) => add('village', sight(4), { id: 'st4_' + k, x, y, glyph: 'i', color: '#fff0b8', name: 'a candle in the apple tree', desc: 'A candle in the oldest tree in the orchard. There\'s flour on the branch it\'s tied to.', light: { radius: 5, color: CANDLE, intensity: 0.9, flicker: 0.1 } }));
  [[83, 116], [87, 114], [82, 112], [88, 110], [79, 108], [87, 106], [77, 104], [86, 102], [74, 100], [86, 98]].forEach(([x, y], k) => add('forest', sight(5), { id: 'st5_' + k, x, y, glyph: 'i', color: '#fff0b8', name: 'a candle in a jar', desc: 'A candle in a jam jar. The label says THIS WAY OUT, with an arrow, and under it, "Do not knock. - F."', light: { radius: 4, color: CANDLE, intensity: 0.9, flicker: 0.12 } }));
  [[14, 17], [17, 16], [20, 17], [23, 18], [26, 17], [29, 16], [32, 17], [26, 20], [20, 20]].forEach(([x, y], k) => add('observatory', sight(6), { id: 'st6_' + k, x, y, glyph: '*', color: '#fff6d8', name: 'a star of the Goose', desc: 'A candle standing on a chalk cross. Nine of them make a goose with its wings out, if you\'re told that it\'s a goose.', light: { radius: 3.5, color: '#fff0d0', intensity: 0.8, flicker: 0.1 } }));
  [[20, 20], [24, 20], [36, 20], [40, 20]].forEach(([x, y], k) => add('house', sight(7), { id: 'st7_' + k, x, y, glyph: 'i', color: '#fff0b8', name: 'a candle by the window', desc: 'One of your own candles, on a saucer from the good set. Grandma says she can\'t think how it got there.', light: { radius: 5, color: CANDLE, intensity: 0.9, flicker: 0.1 } }));
  const SIGHT_ZONES = ['lake', 'meadow', 'village', 'hills', 'village', 'forest', 'observatory', 'house'];
  // what people say about it, for the notice board (village.js) and Gourdon (meadow.js)
  const GOS = G.gossip = G.gossip || {};
  GOS.notices = [[() => square() === 1 || square() === 2, 'The candles in the square are NOT to be taken home. - Mayor Toll'], [S3, 'NIGHT MARKET, in the square, every night. We have always had one. - Mayor Toll']];
  GOS.gourdon = [[() => sights() > 1, 'Have you seen the ROAD? They all have faces. The crows sat and looked at them for an hour, and one of them said sorry to me.']];

  // a stall going up where you stand: step to the nearest free square
  const stepOut = (z) => G.hall.stepOut(z);
  // put in and taken away as things change, also while you're standing there (an order can be sent from anywhere)
  M.sync = (z) => {
    if (!z) return; let ch = false;
    for (const [zone, when, spec] of ADD) { if (zone !== z.id) continue; const e = z.find(spec.id), on = !!when(); if (on && !e) { z.spawn(Object.assign({}, spec)); ch = true; } else if (!on && e) { z.remove(e); ch = true; } }
    if (ch) { z.invalidate(); stepOut(z); }
    SIGHT_ZONES.forEach((id, n) => { if (id !== z.id || sights() <= n || G.state.flags.secrets && G.state.flags.secrets['works_sight' + n]) return; const p = z.player; if (z.entities.some((e) => String(e.id).startsWith('st' + n + '_') && Math.abs(e.x - p.x) <= 16 && Math.abs(e.y - p.y) <= 9)) find(n)(); });
  };
  for (const id of new Set(SIGHT_ZONES)) if (!G.data.zones[id]) throw new Error('[market] zone ' + id + ' must be registered before works-market.js');
  G.on('zone', () => { if (st()) M.sync(W.zone); }); G.on('tick', () => { if (st() && W.zone) M.sync(W.zone); });
})();
