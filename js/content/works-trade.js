// Who writes to the works and what about (orders, callers), and everything the order book can do (`G.trade.DO`). It works from
// anywhere; building and moving are done by hand in the hall. The page itself: works-book.js. Rules: works-hall-core.js. Logs: '[book]'.
(function () {
  const H = window.HALL_CORE, T = window.HALL_TUNING, W = G.world, WQ = window.WORKS_QUESTS, fmt = G.fmt, hs = () => G.hall.state();
  const n1 = (n) => (n < 10 ? String(Math.round(n * 10) / 10) : fmt(n));
  const WHO = {
    pell: { who: 'Pell', text: 'I want the bakery window lit all night. I can\'t pay you, but I\'m up before everybody and I\'m good with wicks.', pays: 'Pell, who\'ll load the benches from now on' },
    gourdon: { who: 'Gourdon', text: 'Something keeps walking about in the pumpkins. I want a candle for each row, and I\'ll tell you how my grandmother kept hives.', pays: 'a new way to keep a hive' },
    mayor: { who: 'Mayor Toll', text: 'A village should have a proper illumination for its anniversary, and I have decided that ours is on Thursday.', pays: 'the south-west bay, lit' },
    square1: { who: 'Mayor Toll', text: 'Thursday was a great success. Three people have told me so. I now propose that we light the square itself, beginning with the side the statue faces.', pays: 'the north side of the village square, lit' },
    ida: { who: 'Ida', text: 'I\'ve got a queen bee in a jar and she\'s furious. Bring me candles to look after her by, and sand for her to sit on, and she\'s yours.', pays: 'a queen bee, who hurries machines along' },
    square2: { who: 'Mayor Toll', text: 'People have started walking about in the evening, on purpose! I want candles on both sides of the well, and sand to stand the poles in.', pays: 'the middle of the square, lit' },
    square3: { who: 'Mayor Toll', text: 'A pedlar has written to ask whether we have a night market. I have written back to say that we do. We therefore need one.', pays: 'a night market in the village square' },
  };
  WHO.ida2 = { who: 'Ida', text: 'The queen\'s had a daughter, and they can\'t stand each other. Send me brass for a second jar and you can have this one too.', pays: 'a second queen, who mustn\'t see the first' };
  WHO.pot = { who: 'Brannoch', text: 'My grandfather melted sand with charcoal from under the Hollow Tree. I\'ve got his bricks. Bring me some of that charcoal and I\'ll show you how to build a pot.', pays: 'how to build a glass pot' };
  WHO.glazier = { who: 'Old Wen', text: 'I ground every lens in my telescope, and I broke a great many first. Send me some glass to show you with, and I\'ll teach whoever does your lamps.', pays: 'how to put candles behind glass' };
  WHO.bottle = { who: 'Mags', text: 'I\'m tired of watching people stand still to drink a potion while something chews on them. I could blow a bottle you can drink from at a run.', pays: 'the big bottle' };
  WHO.beacon1 = { who: 'Dree', text: 'There\'s a beach on the north side of the lake that I can\'t see at night, and I\'ve hit it. I want a fire up there that stays lit.', pays: 'the foot of a lighthouse on Stillwater, with a fire on it' };
  WHO.beacon2 = { who: 'Dree', text: 'The fire\'s good, but the rain keeps putting it out. I want a tower with a glass room on the top. I\'ve got the ladder already.', pays: 'the lighthouse tower, with a lamp in it' };
  WHO.beacon3 = { who: 'Dree', text: 'I want it to turn by itself, and I want a colour in it, so I know it\'s mine. There\'s big sea glass on that islet, but the tide\'s quicker than I am.', pays: 'the lighthouse turning, in the colour you bring' };
  WHO.pipes = { who: 'Brannoch', text: 'That\'s gas! I could smell it from the forge. I\'ve got some pipe that my father was saving for something, and I think this is what it was.', pays: 'five lengths of gas pipe, for the floor of the hall' };
  WHO.forge = { who: 'Brannoch', text: 'Nobody\'s had ore here since my grandfather. Send me some, and charcoal, and I\'ll show you how to build a forge.', pays: 'how to build a forge, and more pipe' };
  WHO.fitter = { who: 'Mayor Toll', text: 'It has been pointed out to me that the lamp in the square is bigger than the one outside my house. I don\'t want any fuss. I want a bigger one.', pays: 'how to build a fitter\'s bench' };
  WHO.winch = { who: 'Hester', text: 'The goats keep looking up at something behind the mine. The old cage used to go to it, but the winch has seized. I\'ll need iron for a new drum.', pays: 'the mine winch, half mended' };
  WHO.spring = { who: 'Brannoch', text: 'The drum turns if I push it. It wants a big spring, and every one I make snaps. There\'s something at the bottom of the old workings that never has.', pays: 'the mine winch, working' };
  WHO.evening = { who: 'A page in your own writing', text: 'From the lookout there was one place in the whole valley with no light on it, and that was the peak.', pays: 'the evening lamp' };
  WHO.wen = { who: 'Old Wen', text: 'I haven\'t seen a star since you lit the last lamp. I would like one hour of dark. The works used to lend nights out in jars, and I\'m afraid I\'ve still got one. Send me candles to find it by, and I\'ll send you the key.', pays: 'the key to the night store' };
  WHO.cupboard = { who: 'Brannoch', text: 'That jar from the night store is colder than my anvil. I can see how they did it now. It\'s a cupboard with nothing in it, but the nothing has to be put in very carefully.', pays: 'how to build a night cupboard and a silverer, and ' + T.FIRST_NIGHT + ' nights' };
  WHO.shutters = { who: 'Mayor Toll', text: 'I am told that Old Wen can\'t see her stars because of my lamp. The lamp also hums, and I have been humming along with it in meetings. I would like shutters.', pays: 'shutters for the two biggest lamps in the valley' };
  WHO.hood = { who: 'Dree', text: 'Wen\'s been to see me about the lighthouse. I want a hood that comes down over the glass room on a rope, and nights to line it with.', pays: 'a hood for the lighthouse' };
  WHO.round = { who: 'Old Wen', get text() { return 'What\'s left is all the little ones, like the windows, and the orchard, and those turnips with the faces. I\'d like enough nights to put a bit over each of them. ' + (hs() && (hs().flags || {}).wenback ? 'You can have mine as well. I\'ve kept it long enough.' : 'I\'d also like to know that mine has been handed in.'); }, pays: 'a quiet hour, whenever anybody wants one' };
  // callers: who they are goes by what they pay with. A sight has its own person, in the order the sights come
  const CALLER = {
    level: [['Fennick', 'I can\'t sleep. I\'ll do a night\'s work on whichever machine you like.'], ['Brannoch', 'The forge is quiet. I\'ll come and put one of your machines right.']],
    brass: [['Tobble', 'I\'ve pulled a lot of brass up out of the pond. I\'d sooner have candles.'], ['Brannoch', 'I\'m clearing out the back of the forge, and there\'s a crate of brass.']],
    basket: [['Mags', 'I\'m sorting the cellar. You can have whatever I find two of.']],
    iron: [['Brannoch', 'I was saving some ironstone, and I can\'t remember what for.']],
    sight: [['Tobble', 'I want to see what the lake looks like with candles on it.'], ['Gourdon', 'The crows are getting used to me. I want lanterns along the road, with faces on. I\'ve grown the turnips.'], ['Nim and Pim', 'The statue in the square looks cold. We\'ve got a ladder. Don\'t tell the mayor.'], ['Hester', 'The goats won\'t come down the hill by the path. I think they can\'t see it.'], ['Pell', 'There\'s an apple tree older than the bakery, and nobody\'s looked at it since it got dark. I\'ll climb it myself.'], ['Fennick', 'People keep knocking to ask the way out of the wood. I want jars along the path, so that I can sleep.'], ['Old Wen', 'I haven\'t seen the Goose for years. She was nine stars. I\'d like to lay her out on my floor, so that I don\'t forget the order.'], ['Nim and Pim', 'Your grandma\'s windows are the only dark ones left. She says she doesn\'t know anything about it, and she\'s told us which candles she likes.']],
  };
  const callerOf = (c) => (c.pay === 'sight' ? CALLER.sight[c.amount] : CALLER[c.pay][(c.n + Math.floor(c.n / T.CALL.pays.length)) % CALLER[c.pay].length]);
  const paysWith = (c) => ({ level: 'a level for any machine', brass: fmt(c.amount) + ' brass', basket: 'a basket for the cauldron', iron: c.amount + ' lumps of ironstone', sight: 'something to see: ' + G.market.SIGHTS[c.amount] })[c.pay];
  const BASKET = [['glowcap', 3], ['riverweed', 2], ['frogleg', 2], ['owlfeather', 1], ['lampwax', 1]];
  const HOLDING = 'You\'re in the middle of holding that one. It has to burn on its own first.';
  const Y2 = {
    pot: (h) => 'Brannoch builds the first one with you, in the yard, so that you can see how it goes. "Keep it away from the wax," Brannoch says. "Other than that you can\'t go far wrong." You can build pots in the hall now.' + G.hall.oldGlass(h),
    glazier: 'Wen breaks two, very calmly, and the third one rings when she taps it. You can build a glazier\'s bench now. It takes new candles as they come off the benches, so there\'s nothing to carry.',
    bottle: 'Mags holds it up to the light. It\'s the size of a boot. From now on you can drink a healing potion in a fight without stopping, and nothing can knock it out of your hand.',
    beacon: (h) => (h.beacon === 1 ? 'Dree has rowed all the sand over by teatime. There\'s a stone foot on the north beach of Stillwater now, with a fire on the top.' : h.beacon === 2 ? 'The tower goes up overnight. Dree says that from the top you can see a rock in the lake with nothing written on it on any map, and that she\'s been rowing round it for thirty years. Ask her to take you.' : G.market.PUSH),
  };
  Object.assign(Y2, {
    pipes: () => 'Brannoch leaves ' + T.PIPES + ' lengths of pipe by the door. Walk into an empty square to lay one, starting beside a gas cap in the wall and going on from there. Any machine beside the pipe works twice as hard, for as long as there\'s gas to go round.',
    forge: (h) => 'Brannoch builds the first one with you, and won\'t let you hold the hammer. "It\'s the far end of the pipe that\'s hot," Brannoch says. "Don\'t ask me why. The longer, the better." You can build forges now, and ask for more pipe in the order book.' + G.hall.oldIron(h),
    fitter: 'The mayor\'s lamp goes up the same evening. It hums, and it lights the front of the house, both sides of the house, and some of the inside. You can build a fitter\'s bench now. It takes new lamps from the glaziers and puts them on gas.',
    winch: (h) => (h.winch === 1 ? 'Hester fits the new drum with a goat looking over each shoulder. It turns, but it won\'t hold. Brannoch is writing you a letter about springs.' : 'Brannoch lowers the heart into the winch with tongs. It turns over once, like something getting comfortable, and the whole shaft starts to creak. The cage in the mine goes up and down now. The mine is in the hills, south of the village.'),
    evening: 'It goes up the mountain in eleven pieces, and most of the village carries it up, puts it together and comes home for supper. Nobody has lit it. They all think it ought to be you, from up there, when it\'s dark.',
  });
  Object.assign(Y2, {
    nightkey: 'Wen gives you a key with a paper label on it, and a jar wrapped in a sock. "Hand that in for me, would you?" she says. "I can\'t face him." The night store is behind the iron door at the end of the brass galleries, under the works.',
    cup: 'Brannoch builds a cupboard, opens it to show you that there\'s nothing in it, and shuts it again quickly. You can build night cupboards and silverers in the hall now. A cupboard has to stand in the dark. A silverer has to stand just outside it, and the bigger that dark is, the more its lamps are worth. You may want to turn the whole place round, so from now on anything you take apart pays back all it cost.',
    dark: (h) => (h.darkSky === 1 ? 'The mayor shuts his own lamp first, in front of everybody, and makes a speech about it in the dark, where nobody can see who\'s clapping. The lamp on the peak has shutters as well now, on a very long string. They\'ll all be open again by supper.' : h.darkSky === 2 ? 'The hood goes up in one go, with Dree on the rope. It hangs over the glass room like a hat on a peg, and she says it can come down when somebody has asked her nicely.' : G.market.QUIET || ''),
  });
  const DO = {
    fill(id) { const r = H.fill(hs(), id); if (!r.ok) return G.ui.toast(r.why === 'rate' ? 'The works doesn\'t make enough light a minute yet.' : 'There isn\'t enough on the shelf yet.'); console.log('[book] order filled', id, r.gives); G.save(); if (W.zone && W.zone.id === G.hall.ZID) G.hall.hint(); const Y = { pell: 'Pell is in the hall before you are, sorting wicks. You won\'t need to load the benches again.', gourd: 'Gourdon draws it for you on the back of a seed packet, and gives you a gourd with a hole in it to start you off. Any hive that has reached level 5 can become a gourd hive.', queen: 'Ida hands you the jar, and stands well back. Put the queen down on any empty square of the hall. She helps every machine she can see along her row and her column, as long as it\'s standing on its own.', square: id === 'square1' ? 'By the time you look up, the mayor has candles strung along the north side of the square, and he\'s giving the statue a speech about it.' : 'The candles go up on both sides of the well. You can see the square from the edge of the village now, and so can everybody else. People will start turning up at the works to ask for things.', market: 'There are three stalls on the south side of the square, and one of them belongs to somebody you\'ve never met. They open whenever it\'s dark.', bay: 'The mayor gives you a key on a very long ribbon. The south-west bay is lit.', }; Object.assign(Y, Y2); G.ui.say(WHO[id].who, typeof Y[r.gives] === 'function' ? Y[r.gives](hs()) : Y[r.gives]); G.emit('worksOrder', id); },
    blow() { const r = H.blow(hs()); if (!r.ok) return G.ui.toast('Bellows won\'t do it just now.'); console.log('[book] Bellows blows'); G.save(); G.ui.toast('There\'s a crunching noise under the floor, and then a warm wind comes up out of the hatch.'); },
    jar() { const h = hs(); if (G.has('nightjarred')) return; if ((h.goods.night || 0) < G.quiet.JAR) return G.ui.toast('There isn\'t enough night on the shelf.'); h.goods.night -= G.quiet.JAR; G.give('nightjarred'); G.save(); console.log('[book] a night in a jar'); },
    away(id) { H.sendAway(hs(), id); console.log('[book] sent away', id); }, back(id) { H.askBack(hs(), id); },
    post(k) { if (G.dark.holding(k)) return G.ui.toast(HOLDING); const on = !H.postOn(hs(), k), r = H.setPost(hs(), k, on); if (!r.ok) G.ui.toast('There aren\'t enough candles on the shelf to start it.'); else console.log('[book] post', k, on ? 'on' : 'off'); if (W.zone && G.dark.ZONES.includes(W.zone.id)) G.dark.sync(W.zone); },
    serve() {
      const h = hs(), c = h.caller; if (!c) return; const who = callerOf(c)[0]; if (c.pay === 'level') { if (h.light < c.light) return G.ui.toast('There aren\'t enough candles on the shelf yet.'); return pickLevel(who, 'Which machine shall I work on?', (i) => { const r = H.serve(hs(), i); if (!r.ok) return G.ui.toast('That can\'t be done now.'); console.log('[book] caller', c.n, 'levelled', i); G.save(); redraw(); }); }
      const r = H.serve(h); if (!r.ok) return G.ui.toast('There aren\'t enough candles on the shelf yet.'); console.log('[book] caller', c.n, 'paid', r.pay, r.amount);
      if (r.pay === 'iron') G.give('ironstone', r.amount); if (r.pay === 'basket') for (const [id, q] of BASKET) G.give(id, q, true);
      G.save(); G.ui.toast(r.pay === 'brass' ? fmt(r.amount) + ' brass on the shelf.' : r.pay === 'basket' ? 'A basket of things for the cauldron.' : r.pay === 'iron' ? 'You have ' + r.amount + ' more lumps of ironstone.' : who.replace(/^Nim and Pim$/, 'The twins') + (who === 'Nim and Pim' ? ' have' : ' has') + ' gone off with the candles. Something to go and look at: ' + G.market.SIGHTS[r.amount] + '.'); if (W.zone && W.zone.id === G.hall.ZID) G.hall.hint();
    },
    dismiss() { const c = hs().caller; if (!c) return; const who = callerOf(c)[0]; H.dismiss(hs()); console.log('[book] said no to', who); G.ui.toast(who.replace(/^Nim and Pim$/, 'The twins') + (who === 'Nim and Pim' ? ' go' : ' goes') + ' home. Somebody else will call later.'); },
    keep(k) { const h = hs(); if (k === 'roof' && !H.setRoof(h, true).ok) return; if (k !== 'roof' && h.roof) H.setRoof(h, false); h.keep = k === 'null' ? null : 'next'; if (k !== 'next') h.rate.sold = 0; if (k !== 'roof' && h.roof) h.rate.roof = 0; console.log('[book] keep', k); },
    pipe(x) { const r = H.askPipe(hs(), x === '1'); if (r.ok) console.log('[book] pipe', x === '1' ? 'asked for' : 'not wanted'); },
    turn(x) { const [k, by] = x.split(':'); if (G.dark.holding(k)) return G.ui.toast(HOLDING); if (H.turnPost(hs(), k, Number(by)).ok) console.log('[book] post', k, 'turned', by); },
  };
  // a day's work: which machine it goes to, the best ones first
  function pickLevel(who, ask, give) {
    const h = hs();
    const L = Object.keys(h.tiles).filter((i) => H.makes(h.tiles[i]) && !H.mustChoose(h.tiles[i])), seen = new Set(), pick = L.filter((i) => { const t = h.tiles[i], k = t.t + (t.form || '') + t.lv; if (seen.has(k)) return false; seen.add(k); return true; });
    if (!pick.length) return G.ui.toast('There\'s nothing in the hall to work on. A machine that has a choice to make has to wait for you.');
    const was = G.hall.calm(h).light, would = (i) => { const k = Object.assign({}, h, { tiles: Object.assign({}, h.tiles, { [i]: Object.assign({}, h.tiles[i], { lv: h.tiles[i].lv + 1 }) }) }); return G.hall.calm(k).light; };
    const gain = new Map(pick.map((i) => [i, would(i)])); pick.sort((x, y) => gain.get(y) - gain.get(x) || h.tiles[y].lv - h.tiles[x].lv);   // the ones it does most for come first
    G.ui.sheet(who, ask, [['light a minute now', n1(was)]].concat(Object.values(h.tiles).some((t) => H.makes(t) && H.mustChoose(t)) ? [['anything with a choice to make at its next level isn\'t here', '', 'dim']] : []), pick.map((i) => { const t = h.tiles[i], n = G.hall.nameOf(t) + ', level ' + t.lv; return { label: n, fn: () => { give(i); if (hs().tiles[i]) G.ui.toast(n.replace(/, level.*/, '').replace(/^./, (a) => a.toUpperCase()) + ': level ' + hs().tiles[i].lv + ' now.'); }, row: { name: n, gain: '+' + n1(Math.max(0, would(i) - was)) + ' light', price: T.MARKS.includes(t.lv + 1) ? 'DOUBLES' : 'to level ' + (t.lv + 1) } }; }).concat([{ label: 'not now', fn() {} }]));
  }
  // ---- the quest book's own (works-quests.js): a reward taken, a level given to a machine, a quest followed
  Object.assign(DO, {
    claim(x) {
      const h = hs(), [id, p] = x.split(':'), q = WQ.BY[id], g = q.pick ? q.pick[p] : q.gives;
      const took = (r) => { if (!r.ok) return G.ui.toast('That can\'t be done now.'); console.log('[book] reward', id, JSON.stringify(r.pays)); G.save(); if (!g.level) G.ui.toast(giveText(h, g)); redraw(); G.ui.renderTabs(); };
      if (g.level) return pickLevel(q.title, 'Which machine gets the level?', (i) => took(WQ.claim(h, id, p, i))); took(WQ.claim(h, id, p));
    },
    // everything that needs no choosing, in one go (a save from before the book had quests has a lot waiting)
    claimall() { const h = hs(), sum = {}; let n = 0; for (const q of WQ.waiting(h)) { if (q.pick || q.gives.level) continue; const r = WQ.claim(h, q.id); if (!r.ok) continue; n++; for (const k in r.pays) sum[k] = (sum[k] || 0) + r.pays[k]; } console.log('[book] rewards', n, JSON.stringify(sum)); G.save(); if (n) G.ui.toast(giveText(h, sum, true)); G.ui.renderTabs(); },
    follow(id) { const h = hs(); h.follow = h.follow === id ? null : id; console.log('[book] follows', h.follow); G.save(); },
  });
  const giveText = (h, g, exact) => { const p = exact ? g : WQ.pays(h, g); return Object.keys(p).map((k) => (k === 'level' ? 'a free level for a machine' : '+' + fmt(p[k]) + ' ' + (G.hall.NAME[k === 'candles' ? 'light' : k]))).join(', '); };
  const redraw = () => { if (G.hall.refresh) G.hall.refresh(); if (G.book) G.book.render(true); };
  G.trade = { WHO, PAID: Y2, callerOf, paysWith, DO, giveText, redraw };
})();
