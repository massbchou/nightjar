// WHO LIVES IN THE LONG LOG, what they want, and what is for sale because of it. docs/wiki/47-long-log.md 4 and 7.
// A want is asked for in the person's talk (askFor) and hangs on the board in the square. A first want met opens that
// person's stall (OPEN below), and the street fills up: lanterns, beetles in the walls. People at home get their wants
// through the same askFor, put in front of the talk they already have (HOME).
// Saved: G.state.wants; flags twRaced (the first race has been run), twStairs, twBedding; zoneData('tw_log') = { visits,
// tiles, lots: [3 ids], sold: {id: n}, lotsAt, cutN and cutT (cuttings bought from Clement, and trips finished when that was last worked out), came: {who: 1} }.
(function () {
  const W = G.world, fx = W.fx, TWL = G.twilight, RFX = TWL.rfx, L = TWL.log, P = window.REALM_TUNING.PRICE, rgb = W.rgb, M1 = 1e6;
  const met = (id) => G.wants.met(id) > 0, flag = (f) => !!G.flag(f), raced = () => flag('twRaced'), log = () => G.zoneData('tw_log'), trips = () => TWL.homecomings();
  const REPEAT = () => trips(), arts = {};   // one swap for each trip you've finished (js/content/far/trip.js)
  const talk = (who, art) => (t) => ({ who, text: t, art });

  // ---------------------------------------------------------------- pictures of them, for talking to
  arts.thole = String.raw`
      ____
    _[____]_
   /(.) (.) \__
  |  \__/ |||||\
   \__,__|||||||)
     '' '' '' ''`.slice(1);
  arts.tansy = String.raw`
   /\  .--.  /\
  /  \/ ..  \/  \
 |  /| (O-O) |\  |
   / |  '-'  | \
  |   \_____/   |
      /|   |\ `.slice(1);
  arts.junior = String.raw`
      .---.
     ( o o )
     (  ~  )
   .=(     )=.
   |=========|
   |_________|`.slice(1);
  arts.clement = String.raw`
     .-----.
    _|_____|_
     | . . |
     |  >  |  ,;;,
     '\_=_/'  ;;;;
     /|||||\  _||_`.slice(1);
  arts.tolliver = String.raw`
      __
    <(o )___
      \  ## \\
      |  ###//=
       \_##/
     ___|_|_____`.slice(1);
  const T = { thole: talk('Barnaby Thole', arts.thole), tansy: talk('Aunt Tansy', arts.tansy), junior: talk('Junior', arts.junior), clement: talk('Clement Box', arts.clement), tolliver: talk('Tolliver Pye', arts.tolliver) };
  const nar = (t) => ({ who: '', text: t });

  // ---------------------------------------------------------------- asking and giving
  const HOWTO = (w) => (w.show || w.plain || !G.costText(costOf(w)) || w.free ? '' : ' (' + G.costText(costOf(w)) + ')'), costOf = (w) => { const c = typeof w.need === 'function' ? w.need() : w.need; return { fireflies: c.fireflies || 0, items: c.items || {} }; };
  const said = (w, k) => { const v = w[k]; return (typeof v === 'function' ? v() : [].concat(v)).map((q) => (typeof q === 'string' ? { who: w.name || '', text: q, art: w.art } : q)); };
  // what `who` wants now, as choices for a talk. After one is met: `then` (default: nothing)
  function askFor(who, then) {
    return G.wants.of(who).map((w) => {
      if (!G.wants.canMeet(w)) return { label: w.asking || 'ask what they want', cls: 'cant', fn: () => G.ui.dialog(said(w, 'ask').concat({ who: '', text: 'You\'d need ' + G.costText(costOf(w)) + '. ' + G.missingText(G.missingFor(costOf(w))) })) };
      const done = (pick) => { const opt = w.choose ? w.choose()[pick] : null; if (!G.wants.meet(w.id, pick)) return; given(w, opt); G.ui.dialog(said(w, 'thanks').concat(opt ? nar('You get ' + (opt.q > 1 ? opt.q + ' ' + (G.item(opt.id).plural || G.item(opt.id).name) : G.item(opt.id).name) + '.') : []), null, then); };
      return { label: w.label + HOWTO(w) + (w.brings ? ', for ' + w.brings() : ''), cls: 'ffbtn', fn: () => {
        if (!w.choose) return done(); const o = w.choose(); if (!o.length) return G.ui.dialog([{ who: '', text: 'There\'s nothing left to swap it for just now.' }]);
        G.ui.dialog(said(w, 'ask'), o.map((g, i) => ({ ware: { name: (g.q > 1 ? g.q + ' ' : '') + (g.q > 1 ? G.item(g.id).plural || G.item(g.id).name : G.item(g.id).name), price: G.costText(costOf(w)), act: 'take it', detail: () => { const d = G.item(g.id); return typeof d.desc === 'function' ? d.desc() : d.desc; } }, label: 'take: ' + G.item(g.id).name, fn: () => done(i) })).concat({ label: 'keep them', esc: true, fn: () => {} }));
      } };
    });
  }
  function given(w) {   // the thing goes over in an arc, and if it was their first, their place opens
    const z = W.zone; if (!z || z.id !== 'tw_log') return; const c = costOf(w), id = Object.keys(c.items)[0], d = id && G.item(id), at = SPOT[w.who]; if (!at) return; const p = { x: z.player.x, y: z.player.y - 1 };
    RFX.toss(z, p, { x: at.x, y: at.y }, (d && d.glyph) || '•', (d && d.color) || '#ffd27a', 0.55, () => { fx.bits(z, at.x, at.y, { n: 10, glyphs: '·*', colors: [(d && d.color) || '#ffd27a'], speed: 14, life: 0.5, up: 3 }); if (STALL[w.who] && w.id === STALL[w.who].first) rollUp(z, w.who); TWL.logLamps(z); });
  }
  TWL.askFor = askFor;

  // ---------------------------------------------------------------- the wants
  const want = (o) => G.registerWant(Object.assign({ name: T[o.who] ? T[o.who]('').who : '', art: arts[o.who] }, o));
  want({ id: 'thole1', plain: true, who: 'thole', order: 1, need: { items: { bun: 1 } }, label: 'give him the bun', asking: 'ask if he needs anything', short: 'something with currants in it',
    ask: ['Kneading? No, nobody\'s done any kneading since I shut the door, and we haven\'t had any bread. I\'d love a bun with currants in it. I think about one most days, at about eleven.'],
    thanks: [nar('Thole eats the bun from the outside in, going round and round it, and saves the middle in his cap.'), 'Oh, that was lovely, thank you! It had currants in it and everything. Here, have my spare ear trumpet, because I\'ve got three of them and only two ears.'], give: [{ id: 'eartrumpet', q: 1 }] });
  want({ id: 'tolliver1', plain: true, who: 'tolliver', order: 2, need: { items: { crystal: 5 } }, label: 'give him five crystals', asking: 'ask what he\'s after', short: 'five of something that glitters', onMet: () => G.setFlag('twStairs'),
    ask: ['Me? I\'m not after anything! But if you happened to have five of something that glitters, I might happen to have the key to those stairs. There used to be racing down there, before the door was shut.'],
    thanks: [nar('Tolliver hides the crystals under a cloth in the barrow, hops over to the stairs, looks both ways and turns the key with his beak.'), 'There we are, the Gallery\'s open! It\'s beetle racing. You run behind your beetle, and everybody else runs behind theirs. Your first race is free.'] });
  want({ id: 'tansy1', who: 'tansy', order: 3, if: raced, need: { items: { twsilk: 2 } }, label: 'give her the silk', asking: 'ask what she\'d need to open up', short: 'two skeins of hedge silk',
    ask: ['I\'d love to open up, dear, but I\'ve got nothing to sew with. My own silk comes out in lumps these days. The family leave theirs lying about all over that maze, and if you could bring me two skeins, I\'ll get these shutters up.'],
    thanks: [nar('Aunt Tansy winds the silk round two of her feet and measures you with the others.'), 'Thank you, dear! This is some of our Edwin\'s, he never did learn to tie a knot. Now, you\'re about a thirty-six, so what are we making you?'] });
  want({ id: 'junior1', plain: true, who: 'junior', order: 4, if: raced, need: { items: { honeycake: 3 } }, label: 'give him three honeycakes', asking: 'ask what he\'d like to eat', short: 'three honeycakes', give: [{ id: 'twsmall', q: 2 }],
    ask: ['If you\'d like a potion, please bring me three honeycakes. They need to be the same size, because I can\'t enjoy them if one is bigger than the others.'],
    thanks: [nar('Junior weighs the honeycakes one at a time on a brass scale, turns the second one round so that it matches, and eats all three.'), 'Thank you, those were exactly right. I shall put the shutters up now, starting with the left one. Please take two bottles of small beer. The cork comes out anticlockwise, and I\'ve written that on the label.'] });
  want({ id: 'clement1', who: 'clement', order: 5, if: raced, show: true, need: { items: { twshears: 1 } }, label: 'show him the shears', asking: 'ask him about the crown', short: 'to know what became of a pair of shears', give: [{ id: 'twcutting', q: 1 }], onMet: () => { G.discover('n_twcrown'); },
    ask: ['It used to be a lovely crown, with a yew grafted on one side and a may on the other. I could make something of it again if I had my shears, but they\'re still in the maze.'],
    thanks: [nar('Clement tries the edge of the shears on his sleeve, nods, and gives them back to you.'), 'Yes, those are mine, thank you. You\'re the one who\'s going back in there, though, and you\'d better keep them. Here\'s a cutting for you. Hold it against the end of one of these three boughs until it sticks. I won\'t charge you for the first one.'] });
  want({ id: 'oswin1', who: 'oswin', order: 6, if: () => flag('twLogOpen') && !!G.zoneData('tw_house').said_beetles, free: true, need: {}, label: 'tell him where the beetles go', short: 'to know where the beetles were all going', name: 'Oswin',
    ask: ['Where do they go?'], thanks: ['They\'ve got a house of their own? And the door\'s open? Oh, I am glad! I\'ve got more than four hundred of them written down here as "gone, wood", so I\'d better come over and count them again.', 'I\'ve been careful with my best things until now, but I needn\'t be if they\'re all safe at home. I\'ve started a second page for them.'] });
  const cheap = () => lots().filter((id) => LOTS[id] <= window.REALM_TUNING.lotSwap).map((id) => ({ id, q: 1 }));   // what he'll swap: not the dear ones, nor a crate
  // the ones who want things again: realm things only, once for each trip you've finished, and you say what for
  want({ id: 'tolliver2', who: 'tolliver', order: 12, again: 'tolliver1', token: REPEAT, if: () => raced() && trips() > 0 && cheap().length > 0, need: { items: { twcutting: 1, twsilk: 1 } }, label: 'offer him a swap', asking: 'ask what he\'d swap for', short: 'a cutting and a skein, for one of his odd lots', choose: cheap,
    ask: ['Bring me a cutting and a skein of silk, and you can have your pick of these off the barrow.'], thanks: ['Done! Thank you. I\'ve been after a cutting for ages.'] });
  want({ id: 'tansy2', plain: true, who: 'tansy', order: 13, again: 'tansy1', token: REPEAT, if: () => trips() > 0 && dyesLeft().length > 0, need: { items: { twsilk: 2 } }, label: 'swap two skeins for a colour', asking: 'ask about colours', short: 'two skeins of silk, for a coloured thread', choose: () => dyesLeft().map((id) => ({ id, q: 1 })),
    ask: ['I\'ve got six colours of thread, dear, and nobody to use them on now that Mr Box only wears brown. Bring me two skeins and you can pick one.'], thanks: ['Ooh, yes. That\'ll bring your eyes out. Is it just the two you\'ve got?'] });
  want({ id: 'junior2', who: 'junior', order: 14, again: 'junior1', token: REPEAT, if: () => trips() > 0, need: { items: { twsilk: 1, twcutting: 1 } }, label: 'swap for two bottles', asking: 'ask what he\'s short of', short: 'a cutting and a skein, for two bottles', choose: () => TWL.bottles().map((id) => ({ id, q: 2 })),
    ask: ['I\'m one cutting and one skein of silk short, and I\'ve counted twice. If you could bring me one of each, you may have two bottles of anything on that shelf.'], thanks: ['Thank you, that\'s the right number. Please don\'t shake the bottles.'] });

  // at home
  want({ id: 'brannoch1', plain: true, who: 'brannoch', order: 20, if: () => G.qty('nagascale') > 0, need: { items: { nagascale: 1 } }, label: 'let him hit a naga scale with a hammer', asking: 'show him a scale', short: 'a naga scale, to hit with a hammer', name: 'Brannoch the smith',
    ask: ['...What\'s that?'], thanks: [nar('Brannoch puts the scale on the anvil and hits it, then gets a bigger hammer and hits it again. The scale is fine, but there\'s a dent in the anvil.'), '...I can use that. If you\'ve got something old that you\'re fond of, bring it to me with some more of those. ...And bring its teeth, if you kept them. A tooth will take an edge. If you run out, ask Clement how to get the naga back.'] });
  want({ id: 'dree1', plain: true, who: 'dree', order: 21, if: () => flag('twLogOpen') && G.qty('twsilk') > 0, need: { items: { twsilk: 3 } }, label: 'give her three skeins of silk', asking: 'show her the silk', short: 'three skeins of silk, for a line that won\'t break', name: 'Dree', give: [{ id: 'twpikeoil', q: 3 }],
    ask: ['Is that fishing line? It doesn\'t weigh anything! Mine keeps breaking, and I\'ve lost eleven hooks and a kettle in this lake. I think I could get the kettle back with three skeins of that.'], thanks: [nar('Dree ties a hook on, lowers it over the side, and after a while she brings up a kettle with tea still in it.'), 'Thank you. I\'ve missed that kettle. Have three jars of this, it\'s oil off the Pike and I got nine out of him. I burn it in the lamp. If you put it on anything you\'re holding, please don\'t hold it near me.'] });
  want({ id: 'dree2', plain: true, who: 'dree', order: 22, again: 'dree1', token: REPEAT, if: () => trips() > 0, need: { items: { twsilk: 2 } }, label: 'swap two skeins for two jars of oil', asking: 'ask about more oil', short: 'two skeins of silk, for two jars of oil', name: 'Dree', give: [{ id: 'twpikeoil', q: 2 }], ask: ['I could do with a spare line. Bring me two skeins and you can have two more jars.'], thanks: ['Thank you. I\'ll keep it under the seat, in case the other one goes.'] });
  const HEDGE_PAYS = [0, 5, 25, 80], hedgeMore = (k) => () => G.rateText(HEDGE_PAYS[k] - HEDGE_PAYS[k - 1]) + ' more fireflies a second';   // by size
  const HEDGE = [{ fireflies: 1 * M1, items: { twcutting: 3 } }, { fireflies: 5 * M1, items: { twcutting: 4 } }, { fireflies: 15 * M1, items: { twcutting: 5 } }], MAYOR = 'Mayor Ambrose Toll';
  want({ id: 'mayor1', who: 'mayor', order: 23, if: () => met('clement1') && G.qty('twcutting') > 0, need: HEDGE[0], brings: hedgeMore(1), label: 'pay for the mayor\'s hedge', asking: 'show him a cutting', short: 'a hedge in the square, clipped to look like him', name: MAYOR,
    ask: ['Is that a piece of hedge in your pocket? Citizen, this square has never once had a hedge in it clipped to look like me! There would be a small subscription, and I would open it with a speech.'], thanks: ['It\'s perfect! It\'s a little short, but so was I, at that age. People will come from miles around, and they\'ll need lamps to see it by!'] });
  want({ id: 'mayor2', who: 'mayor', order: 24, again: 'mayor1', token: () => 1, need: HEDGE[1], brings: hedgeMore(2), label: 'pay for the second size', asking: 'ask how he likes his hedge', short: 'the hedge, up to his own height', name: MAYOR, ask: ['I like it very much, citizen, and I walk past it every hour. But I can\'t help noticing that I can see over the top.'], thanks: ['There! Eye to eye! I said good evening to it by mistake.'] });
  want({ id: 'mayor3', who: 'mayor', order: 25, again: 'mayor2', token: () => 1, need: HEDGE[2], brings: hedgeMore(3), label: 'pay for the largest size', asking: 'ask how he likes his hedge now', short: 'the hedge, as large as hedges go', name: MAYOR, ask: ['My fellow citizen, let us not be modest! I asked your Mr Box what the largest size is, and he went quiet and said he\'d have to do it from memory.'], thanks: [nar('Clement comes at night to do it himself, and he\'s gone before anybody is up.'), 'It\'s magnificent. It\'s enormous! I don\'t remember having quite so many coils.'] });
  want({ id: 'marjoram1', plain: true, offBoard: true, who: 'marjoram', order: 26, if: () => G.has('twhat'), need: { items: { twhat: 1 } }, label: 'give her the hat', short: 'nothing, but there is a hat', name: 'Marjoram', ask: ['Wait. I\'m still looking at it.'], thanks: ['Is that my hat? I put it down for a moment, before my shell got so wide, and I was just going back for it. There\'s a leaf behind my front foot that I was saving for later. You have it, because I haven\'t finished this one.', nar('She takes so long putting her head into the hat that you hold the brim for her.')], give: [{ id: 'twleaf', q: 1 }] });
  const villageHedge = () => (met('mayor3') ? 3 : met('mayor2') ? 2 : met('mayor1') ? 1 : 0);
  G.addRateSource('mayorhedge', () => HEDGE_PAYS[villageHedge()]);

  // ---------------------------------------------------------------- where they stand
  // the two stalls with somebody in them, and two that are still shut (room for later people)
  const S0 = L.STALLS, SPOT = {
    thole: { x: 24, y: L.MY - 6 }, tolliver: { x: 92, y: L.MY + 6 }, tansy: { x: S0[0].x, y: Math.round(L.MY - L.half(S0[0].x)) - 1 }, junior: { x: S0[1].x, y: Math.round(L.MY + L.half(S0[1].x)) }, clement: { x: 170, y: L.MY - 5 }, oswin: { x: 114, y: L.MY - 7 } };
  const STALL = {
    tansy: { first: 'tansy1', color: '#d8c0ff', name: 'Aunt Tansy\'s', keeper: 'tansy', open: ['/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/', '} § \\\\/(o-o)\\// {% } ', '[==%==§=====@===&==§=]'], face: 'o-o' },
    junior: { first: 'junior1', color: '#ffd890', name: 'Junior\'s', keeper: 'junior', open: ['[=ü=o=ü=ö=ü=o=ü=ö=ü==]', ' ü ö  .(u u). ö ü ü o ', '\\/\\/\\/|=====|\\/\\/\\/\\/\\'], face: 'u u' } };
  const SHUT = (f) => ['.--------------------.', '|=======[ ' + f + ' ]======|', '\'--------------------\''];
  const isOpen = (k) => met(STALL[k].first);
  G.registerEntityKind('twstall', { layer: 2, remember: true, verb: (e) => (e.who ? 'talk' : 'look'), defaults: { solid: true, glyph: '=', color: '#8a6a4a' },
    init(e) { dressStall(e); }, descExtra: (e) => (e.who ? (isOpen(e.who) ? 'The shutters are up.' : 'The shutters are down, and a pair of eyes is looking at you through the gap.') : 'The shutters are down, and there\'s an old card on them that says BACK SOON.'),
    onBump(e) { if (e.who) return PEOPLE[e.who](); G.ui.say('a card on the shutter', e.k ? 'BACK SOON. PLEASE LEAVE BOOTS WITH TANSY.' : 'BACK SOON. THE PIANO IS NOT FOR SALE.'); } });
  function dressStall(e) { const s = e.who && STALL[e.who], on = s && isOpen(e.who); e.sprite = on ? s.open : SHUT(s ? s.face : '   '); e.spriteAnchor = { x: 11, y: 1 }; e.footprint = e.footprintBox = true; e.color = on ? s.color : s ? '#a08060' : '#6a5440'; e._rgb = W.rgb(e.color); e.spriteBg = on ? '#2e2016' : '#20160e'; e.name = s ? s.name : 'a shut stall'; e.light = on ? W.prepLight({ radius: 9, color: '#ffc880', intensity: 1.1, flicker: 0.08 }) : null; }
  function rollUp(z, who) {   // the shutter goes up a row at a time, and light comes out over the street
    const e = z.find('tw_stall_' + who); if (!e) return; const s = STALL[who], shut = SHUT(s.face); [1, 2, 3].forEach((n) => RFX.later(z, 0.25 + n * 0.22, () => { e.sprite = s.open.map((r, i) => ((who === 'junior' ? i < n : i >= 3 - n) ? r : shut[i])); fx.shake(z, 2, 0.1); z.float(e.x - 8 + n * 5, e.y, 'clack', '#c8a880', 0.5); if (n === 3) { dressStall(e); z.invalidate(); RFX.light(z, e.x, e.y + (who === 'junior' ? -4 : 4), s.color, 26, 2.2); fx.bits(z, e.x, e.y, { n: 24, glyphs: '·*°', colors: [s.color, '#fff0c8'], speed: 26, life: 0.9, up: 4 }); W.log(s.name + ' is open.', 'c-ff'); } }));
  }
  const NPC = (id, o) => Object.assign({ kind: 'npc', id: 'tw_' + id, x: SPOT[id].x, y: SPOT[id].y + (TWL.LOOKS[id] ? 4 : 0) /* those two are drawn from their feet up, and need the room */, glyph: '☻', footprint: true, footprintBox: true, talk: () => PEOPLE[id]() }, o);
  TWL.logEnter.push(() => { if ((log().tiles || 0) >= P.tilesAll && !G.has('twdeed')) G.give('twdeed', 1); });
  TWL.logEnter.push((z) => {
    z.spawn(NPC('thole', { name: 'Barnaby Thole', color: '#b8b0c8', sprite: ['   _n_____ ', ' (o)))))))\\', '  "" "" "" '], spriteAnchor: { x: 5, y: 1 }, desc: 'A woodlouse about the size of a dog, in a porter\'s cap. He\'s holding two ear trumpets, and he still has twelve feet left to stand on.' }));
    z.spawn({ kind: 'thing', id: 'tw_tholebox', x: SPOT.thole.x + 9, y: SPOT.thole.y, solid: true, glyph: '#', color: '#8a6a4a', sprite: ['.---.', '|[ ]|', '|___|'], spriteAnchor: { x: 2, y: 1 }, footprint: true, footprintBox: true, name: 'the doorkeeper\'s box', desc: 'The doorkeeper\'s box, with a stool, a ticket window and a list of all the knocks there have ever been. Yours is on it, with the time.' });
    z.spawn(NPC('tolliver', { name: 'Tolliver Pye', color: '#d0d8f0', sprite: [' <(o)__   ____ ', '   \\##\\\\ [_$&%_]', '    ^ ^   o   o '], spriteAnchor: { x: 7, y: 1 }, desc: 'A magpie with a barrow full of odds and ends. He\'s taking care to stand between you and it.' }));
    for (const k of ['tansy', 'junior']) z.spawn({ kind: 'twstall', id: 'tw_stall_' + k, who: k, x: SPOT[k].x, y: SPOT[k].y });
    S0.slice(2).forEach((s, k) => z.spawn({ kind: 'twstall', id: 'tw_stall_shut' + k, k, x: s.x, y: s.top ? Math.round(L.MY - L.half(s.x)) - 1 : Math.round(L.MY + L.half(s.x)) + 1 }));
    if (raced()) z.spawn(NPC('clement', Object.assign({ name: 'Clement Box', desc: 'The gardener, in a brown coat with a lot of pockets. There are hedge clippings in the turn-ups of his trousers.' }, TWL.LOOKS.clement)));
    if (met('oswin1')) z.spawn(NPC('oswin', Object.assign({ name: 'Oswin', desc: 'Oswin has brought a lantern with him, and his ledger is under his arm.' }, TWL.LOOKS.oswin)));
    z.spawn({ kind: 'thing', id: 'tw_board', x: L.SQ.x - 12, y: L.SQ.y - 9, solid: true, glyph: '#', color: '#c8a070', sprite: ['.-----------.', '| ' + pegs() + ' |', '\'--|-----|--\''], spriteAnchor: { x: 6, y: 1 }, footprint: true, footprintBox: true, name: 'a board with pegs on it', verb: 'read it', desc: 'A board with pegs on it. People hang up what they\'re short of.', onBump: () => board() });
    z.spawn({ kind: 'thing', id: 'tw_ladder', x: L.SQ.x + 12, y: L.SQ.y - 9, solid: true, glyph: 'H', color: '#c8a878', sprite: ['|-|', '|-|', '|-|'], spriteAnchor: { x: 1, y: 1 }, footprint: true, footprintBox: true, name: 'a ladder', verb: 'climb it', desc: 'A ladder up to the hole in the roof, with a hammer hung on the third rung.', onBump: () => ladder(z) });
    if ((log().tiles || 0) > 0) roof(z);
    if (flag('twStakesCup')) z.spawn({ kind: 'thing', id: 'tw_cup', x: L.SQ.x, y: L.SQ.y - 6, solid: true, glyph: 'Y', color: '#ffd860', sprite: [' .___. ', '(|   |)', ' \\   / ', '  \'-\'  ', ' [===] '], spriteAnchor: { x: 3, y: 4 }, footprint: true, name: 'the Gallery Stakes cup', desc: 'A gold cup standing on a cotton reel, with your name scratched on it and some of Junior\'s corks inside.', light: { radius: 6, color: '#ffd860', intensity: 0.9 } });
  });
  // Clement and Oswin aren't here to begin with. The first time one of them is, you're told (owner, 2026-12-28: "I swear Clement spawned in")
  TWL.logEnter.push((z) => {
    const d = log(), came = d.came || (d.came = {}), say = { clement: 'Clement Box, the gardener, has climbed down out of the crown at the far end of the street. He has a brown coat on.', oswin: 'Oswin has come over from the clerk\'s house, and he\'s brought his ledger with him.' };
    for (const k in say) { if (came[k] || !z.find('tw_' + k)) continue; came[k] = 1; if ((d.said || {})[k] || (k === 'clement' && met('clement1'))) continue; RFX.later(z, 1.2, () => W.log(say[k], 'c-ff')); console.log('[log] come to the street:', k); }
  });
  TWL.logLife = () => (['thole1', 'tolliver1', 'tansy1', 'junior1', 'clement1', 'oswin1'].filter(met).length + (raced() ? 1 : 0) + (log().tiles >= P.tilesAll ? 1 : 0)) / 8;

  // ---------------------------------------------------------------- the board
  (G.satchelLinks = G.satchelLinks || []).push({ label: 'the board', if: () => !!G.flag('twboardSeen') || G.wants.all().some((w) => met(w.id)), fn: () => board() });   // the wants, readable from anywhere
  const BOARD = () => G.wants.all().filter((w) => (!w.again || w.token === REPEAT ? true : met(w.again))).filter((w) => met(w.id) || G.wants.open(w));
  const pegs = () => { const n = G.wants.all().filter((w) => !w.again), o = n.filter((w) => met(w.id)).length; return ('♥'.repeat(Math.min(9, o)) + 'ı'.repeat(9)).slice(0, 9); };
  function board() {
    const L1 = BOARD().filter((w) => !w.offBoard), rows = L1.filter((w) => G.wants.open(w)).concat(L1.filter((w) => !G.wants.open(w) && !w.again));
    G.setFlag('twboardSeen');
    if (!rows.length) return G.ui.dialog([TWL.town.page()]);
    // what's still wanted first, with what you have of it; under those the ones you've done, which say so
    const row = (w) => {
      const on = G.wants.open(w), who = w.name || TWL.town.called(w.who), c = costOf(w), takes = Object.keys(c.items).length || c.fireflies, ready = on && G.wants.canMeet(w), where = TWL.town.where(w), here = TWL.town.canShow(w.who);
      return { cls: on ? '' : 'done', label: who, ware: { name: who, tag: ready ? (takes ? 'you have it' : 'ready') : '', cost: on && takes && !w.show ? c : null, price: !on ? 'done' : w.show ? 'to see ' + G.qtyName(Object.keys(c.items)[0], 1) : takes ? G.costText(c) : 'an answer', act: on && here ? 'show me where' : 'close',
        detail: () => [w.short[0].toUpperCase() + w.short.slice(1) + '.', on ? (ready && takes ? 'You have it. ' : '') + 'Go and talk to ' + who + (where ? ', ' + where : '') + '.' + (TWL.town.opens(w.id) ? ' That opens the shop.' : '') + (w.brings ? ' It brings in ' + w.brings() + '.' : '') : 'You\'ve done this one.'].join('\n\n') }, fn: () => { if (on && here) { G.ui.switchTab('outside'); TWL.town.show(w.who); } } };
    };
    G.ui.dialog([{ who: 'the board in the square', text: 'These are the things people are short of. To hand one over, go and talk to them.' }], rows.map(row).concat({ label: 'who does what', fn: () => G.ui.dialog([TWL.town.page()]) }, { label: 'leave it', esc: true, fn: () => {} }));
  }

  // ---------------------------------------------------------------- the roof over the square: scales for tiles
  function ladder(z) {
    const n = log().tiles || 0, all = P.tilesAll; if (n >= all) return G.ui.say('the roof', 'Twenty naga scales, two deep, right round the hole. They keep the rain out, and the evening comes in green on one side of the square and gold on the other.');
    const c = { fireflies: P.tiles, items: { nagascale: 2 } }; G.ui.sheet('the hole in the roof', '', [['tiles', n + ' of ' + all], ['a naga scale would do for one', '', 'dim'], ['Clement knows how to get the naga back, if you need more', '', 'dim']],
      [{ label: 'nail up two scales (' + G.costText(c) + ')', row: { name: 'nail up two scales', price: G.costText(c) }, cls: G.canPay(c) ? 'ffbtn' : 'cant', fn: () => { if (!G.pay(c)) return G.ui.say('', 'You\'d need ' + G.costText(c) + '.'); log().tiles = n + 2; if (!z.roofed) roof(z); z.tileT = z.t; [0, 0.5].forEach((s, i) => RFX.later(z, s, () => { const q = tileAt(n + i); fx.bits(z, q.x, q.y, { n: 12, glyphs: '*·', colors: ['#a0f0b0', '#ffe080'], speed: 20, life: 0.6 }); fx.shake(z, 2, 0.1); z.float(q.x, q.y, 'tock', '#d8e8c0', 0.6); })); console.log('[log] tiles', n + 2);
        W.log(n + 2 >= all ? 'You nail up the last two scales. The dripping stops, and everybody in the square looks up.' : 'You nail up two scales. That\'s ' + (n + 2) + ' of twenty.', 'c-good'); if (n + 2 >= all) G.give('twdeed', 1); if (n + 2 >= all) RFX.later(z, 1.5, () => { RFX.light(z, L.SQ.x, L.SQ.y, '#a0f0a0', 44, 5); W.log('Thole comes down the street with a very small envelope. "They\'ve voted," he says. "You\'re to have number nine."', 'c-ff'); TWL.logLamps(z); }); } }, { label: 'leave it', esc: true, fn: () => {} }]);
  }
  const tileAt = (i) => { const a = -Math.PI / 2 + ((i * 7) % 20) / 20 * Math.PI * 2; return { x: Math.round(L.SQ.x + Math.cos(a) * 16.4), y: Math.round(L.SQ.y + Math.sin(a) * 9.3) }; };
  function roof(z) {
    if (z.roofed) return; z.roofed = true; const c = [rgb('#58b07a'), rgb('#d8b850')];
    fx.add(z, { life: 1e9, layer: 'ground', still: true, draw(pen) { const n = Math.min(20, log().tiles || 0), full = n >= P.tilesAll; for (let i = 0; i < n; i++) { const q = tileAt(i), k = 0.75 + 0.25 * Math.sin(z.t * 1.3 + i); for (let d = -1; d <= 1; d++) pen.put(q.x + d, q.y, ')', fx.fade(c[(i + d + 20) % 2], k)); }
      if (full) for (let y = -9; y <= 9; y++) for (let x = -17; x <= 17; x += 1) { const u = Math.hypot(x / 17, y / 9.5); if (u < 1) pen.glow(L.SQ.x + x, L.SQ.y + y, c[x + Math.sin(z.t * 0.5 + y * 0.3) * 4 < 0 ? 0 : 1], 0.13); } } });
  }

  // ---------------------------------------------------------------- Tolliver's barrow: three odd lots at a time, one trick each
  const LOTS = window.REALM_TUNING.LOTS;   // millions
  const CRATE = 'twcrate', owned = (id) => (log().sold || {})[id] || G.qty(id) > 0;
  function lots() {   // new ones after every race and every finished trip
    const d = log(), at = trips() + ':' + G.count('twraces'); if (d.lots && d.lotsAt === at) return d.lots.filter((id) => id === CRATE || !owned(id));
    const left = Object.keys(LOTS).filter((id) => !owned(id)).sort(() => Math.random() - 0.5).slice(0, 3); while (left.length < 3 && !left.includes(CRATE)) left.push(CRATE); d.lots = left; d.lotsAt = at; console.log('[log] odd lots', left.join(' ')); return left;
  }
  G.on('item', (id, q) => { if (q > 0 && LOTS[id]) { const d = log(); (d.sold = d.sold || {})[id] = 1; } });
  TWL.oddLot = () => { const left = Object.keys(LOTS).filter((id) => !owned(id)), id = left.length ? left[Math.floor(Math.random() * left.length)] : CRATE; G.give(id, 1); return id; };
  const I = G.registerItem, A = (cat, s) => ({ cat, art: s.replace(/^\n/, '') });
  G.ABILITIES.rattle = 'rattles when something hidden is near you (js/content/longlog-people.js; Tolliver\'s tin)'; G.ABILITIES.twobeetles = 'one beetle in three you catch has another behind it (js/content/longlog-people.js; the beetle box)';
  I({ id: 'twtin', name: 'a tin that rattles', carried: true, ability: 'rattle', does: 'hear it rattle when there\'s a hidden place near you', color: '#b8c0c8', meta: A('carried', String.raw`
    ._____.
    |=====|
  ( | o . | )
    |_____|`), desc: 'A tin with something loose inside. Tolliver says it rattled the whole way here.' });
  const inRealm = (id) => id === 'twilight' || /^tw_/.test(id || '');
  I({ id: 'twboot', name: 'a boot that goes home', carried: true, color: '#a87850', use: () => { const z = W.zone; if (!z || !inRealm(z.id) || z.dying || z.id === 'tw_log') return G.ui.toast(z && z.id === 'tw_log' ? 'The boot is home already.' : 'The boot doesn\'t know the way from here.'); if (G.inCombat || z.fight) return G.ui.toast('The boot won\'t set off while there\'s something after you.'); console.log('[gear] boot home from', z.id); G.ui.switchTab('outside'); W.goto('tw_log', L.LOG_IN.x, L.LOG_IN.y); W.log('The boot sets off, and you go with it.', 'c-acc'); }, meta: A('carried', String.raw`
     ____
    |____|
    |    |
    |    '---.
    |________|
    |_|   |__|`), desc: 'A single boot that only knows the way home. Put your foot in it anywhere in the twilight and it walks you back to the log. (use it to go to the long log)' });
  I({ id: 'twapplause', name: 'a jar of somebody\'s applause', carried: true, color: '#ffe0a0', use: () => { const z = W.zone; if (!z) return; G.ui.switchTab('outside'); const p = z.player; for (let i = 0; i < 16; i++) RFX.later(z, 0.2 + i * 0.12, () => z.float(p.x + Math.round((Math.random() - 0.5) * 34), p.y + Math.round((Math.random() - 0.5) * 10), 'clap', '#ffe8b0', 0.7)); W.log('You take the lid off, and a big crowd claps for you until you put it back on.', 'c-acc'); }, meta: A('carried', String.raw`
     .---.
     |___|
    /clap \
   | clap  |
   |  clap |
    '-----'`), desc: 'A jar of clapping, collected at the third Gallery Stakes. The label says not to open it near a race. (use it)' });
  I({ id: 'twhat', name: 'a very wide hat', color: '#c8b070', meta: A('keepsakes', String.raw`
       .----.
      /      \
  ___/________\___
 (________________)
   '-..______..-'`), desc: 'A straw hat a yard across, much too big for you to wear. The name inside the brim begins with an M, and it was written so slowly that the ink dried between the letters.' });
  I({ id: 'twleaf', name: 'a leaf Marjoram was saving', carried: true, stats: { hp: 20 }, color: '#a0d080', meta: A('carried', String.raw`
      .-.
    .'\|/'.
   (  \|/  )
    '. | .'
      '|'
       |`), desc: 'A lettuce leaf that\'s still crisp after three hundred years behind a tortoise\'s foot. (max hp +20)' });
  I({ id: 'twpicture', name: 'a picture of the long log', carried: true, stats: { hp: 5 }, color: '#c8a0d0', meta: A('carried', String.raw`
  .----------------.
  |\__________|/_  |
  |_)=o==o==o=__/  |
  |"""""""""""|\   |
  |________T.Pye___|`), desc: 'A small painting of the log on the day the door was shut, with everybody standing still for Tolliver. (max hp +5)' });
  I({ id: 'twnomap', name: 'a map of a place that isn\'t there', carried: true, color: '#d8d0a8', use: () => G.ui.say('a map of a place that isn\'t there', nomap()), meta: A('carried', String.raw`
   ._________.
   |  x   ,  |
   | ,--.  x |
   | '--'  , |
   |___x_____|`), desc: 'A map of the inside of a hedge, with three little rooms marked on it. You couldn\'t get more than a finger through any of the doors. (use it to read it)' });
  const nomap = () => (TWL.holes ? TWL.holes.where() : 'Three little rooms, somewhere inside a hedge.');
  I({ id: 'twbox', name: 'a beetle box', carried: true, ability: 'twobeetles', does: 'sometimes catch two gloaming beetles at once', color: '#9ab8ff', meta: A('carried', String.raw`
    .-------.
   /_______/|
   |  o o  ||
   | [===] ||
   |_______|/`), desc: 'A box with a small brass door and a neatly made bed inside. Now and then a second beetle follows the first one in to have a look.' });
  I({ id: CRATE, name: 'a crate off the barrow', plural: 'crates off the barrow', color: '#c09860', use: () => { G.take(CRATE, 1); G.give('twcutting', 2); G.give('twsilk', 2); G.ui.toast('Two cuttings and two skeins of silk, packed in straw.'); }, meta: A('ingredients', String.raw`
   .________.
   |\______/|
   | |    | |
   | | ?! | |
   |/______\|`), desc: 'A wooden crate with TURNIPS painted on the side. (use it to open it)' });
  I({ id: 'twdeed', name: 'the deed to number nine', carried: true, stats: { hp: 20 }, color: '#e8d8a0', meta: A('carried', String.raw`
    ._______.
    | No. 9 |
    | ===== |
    |  == ( )
    '------'`), desc: 'The deed to a house in the wall of the long log. It\'s all yours, but you\'d have to be the size of a beetle to get in. (max hp +20)' });
  // what code gives out of sight (tools/loop-check.js)
  G.registerFlow({ id: 'a crate opened', in: [CRATE], out: ['twcutting', 'twsilk'] }); G.registerFlow({ id: 'the roof finished', in: ['nagascale'], out: ['twdeed'], once: true });
  G.registerShop({ id: 'tolliver', who: 'Tolliver Pye', art: arts.tolliver, greet: () => G.pick(['Have a look, have a look! It\'s three lots at a time, and they\'re gone when they\'re gone.', 'I didn\'t borrow any of these, if that\'s what you\'ve heard.', 'Hello again! I\'ve had a tidy up, and now you can see what there is.']), poor: 'You haven\'t got enough for that, I\'m afraid, and I don\'t lend.', thanks: () => G.pick(['Sold! If anybody asks, you\'ve always had it.', 'It\'s all yours now. Thank you!']),
    items: Object.keys(LOTS).map((id) => ({ id, price: LOTS[id] * M1, if: () => lots().includes(id) })).concat({ id: CRATE, cost: TWL.makeCost('crate'), if: () => lots().includes(CRATE) }) });
  let ratT = 0;
  G.on('step', (z, x, y) => { if (!G.hasAbility('rattle') || z.t - ratT < 6 && z.t > ratT) return; const s = z.entities.find((e) => (e.secret || e.small) && !e.found && !e.open && Math.hypot(e.x - x, (e.y - y) * W.CELL_ASPECT) < W.S(8) && Math.hypot(e.x - x, (e.y - y) * W.CELL_ASPECT) > 3); if (s) { ratT = z.t; z.float(x, y, 'rattle', '#d0d8e0', 0.9); W.logOnce('tin:' + z.id, 'Something loose rattles in the tin.', 'c-acc'); } });

  // ---------------------------------------------------------------- the shops
  const D = () => TWL.gear.DYES, dyesLeft = () => Object.keys(D()).filter((id) => !G.has(id));
  const make = (id, when) => ({ id, once: true, verb: 'have made', if: when, cost: TWL.makeCost(id), onBuy: () => sewn(id) });
  G.registerShop({ id: 'tansy', who: 'Aunt Tansy', art: arts.tansy, greet: () => G.pick(['Mind the pins, dear. Was it Edwin who frightened you, by the lamp? He\'s not a bad boy, but he\'s never been told no.', 'Come into the light, dear, and let me look at you. Is that blood?', 'I hear you met our Pearl, who had the big room in the corner of the maze. She never did give me my good scissors back.', 'I can make you anything, as long as it\'s out of silk, scales or hedge. I don\'t do buttons, because my feet stick to them.']), poor: 'I\'d need all of it before I start. I had a wasp once who never came back to pay.',
    thanks: 'There you are, dear. Turn round and let me see the back. Oh, that does suit you!', items: [
      make('nagalegs'), make('nagashield'), make('nagafang', () => G.has('nagavenom') || !!(G.state.everHad || {}).nagavenom), make('twline'), make('twhedgecoat'), ...TWL.gradeStock('nagacoat', 'nagalegs', 'nagashield'), ...TWL.raiseStock('twline', 'twhedgecoat'),
      { id: 'naglure', verb: 'have tied up', if: () => TWL.court && TWL.courtWhole() && !TWL.firstParcel() /* Clement has that one, for nothing */ && !G.has('naglure') && !G.rematch.called('naga'), cost: () => window.REALM_TUNING.LURE(G.rematch.wins('naga')), line: 'I won\'t ask what it\'s for. I\'ve put a bit of leaf in for the beetles to look at, and I hope they\'re not going far.' }] });
  function sewn(id) { const z = W.zone; if (!z || z.id !== 'tw_log') return; const a = SPOT.tansy, c = rgb(G.item(id).color || '#ffffff'), p = z.player; fx.add(z, { life: 1.6, layer: 'air', draw(pen, t) { const n = 26, off = Math.floor(t * 40); for (let j = 0; j < 3; j++) for (let i = 0; i <= n; i++) { const u = i / n, on = t < 1.1 ? (i + off + j * 5) % 7 < 3 : u > (t - 1.1) * 2; if (on) pen.put(a.x + (p.x - a.x) * u + Math.sin(u * 6 + j * 2 + t * 9) * 2 * (1 - Math.min(1, t)), a.y + 1 + (p.y - a.y - 1) * u, '─~-'[j], fx.fade(c, 0.6 + 0.4 * Math.sin(i + t * 20))); } } }); RFX.later(z, 1.15, () => RFX.done(z, p.x, p.y, G.item(id).color || '#ffffff')); }
  TWL.bottles = () => ['twsmall', 'twkin'].concat(flag('twHotfootSold') ? ['twhotfoot'] : []);
  // a bottle is one row: made from what you bring, or, when you haven't got it, from his own at a dearer price (P.bottleReady), and the text says which
  const bottle = (id, items) => {
    const has = () => Object.keys(items).every((q) => G.qty(q) >= items[q]), stuff = G.costText({ fireflies: 0, items }).replace(', ', ' and '), own = { fireflies: P.bottle, items }, his = { fireflies: P.bottleReady[0], items: { gloambeetle: P.bottleReady[1] } };
    let had = false;   // whether the last price asked for was with your own; the shop asks just before it takes payment
    return { id, verb: 'have made up', if: () => TWL.bottles().includes(id), cost: () => ((had = has()) ? own : his),
      desc: () => G.item(id).desc + '\n\n' + (has() ? 'He\'ll make it with your ' + stuff.replace(/1 /g, '') + '. When you haven\'t got that he\'ll use his own, and it\'s ' + G.costText(his).replace(', ', ' and ') + '.' : 'You haven\'t got ' + stuff.replace(/1 /g, 'a ') + ', so he\'ll use his own and charge you for it. Bring your own and it\'s ' + G.costText({ fireflies: P.bottle, items: {} }) + '.'),
      line: () => (had && !has() ? 'That was the last of yours. The next one would come out of my own drawer, and my drawer is dearer.' : G.data.shops.junior.thanks()) };
  };
  G.registerShop({ id: 'junior', who: 'Junior', art: arts.junior, greet: () => G.pick(['Good evening. Please don\'t lean on the counter. It took me a week to get it level.', 'What name should I put on your label? I\'ve written "Customer" for now, but I can change it.', 'Have you moved the third bottle from the left? It was perfectly straight when I went to bed.', 'I\'m sixty, you know. Everybody else my age has turned into a beetle, and I find them very hard to talk to.']), poor: 'That is not enough, I am afraid. The price is written on the label.', thanks: () => G.pick(['Please keep it upright.', 'The lid only goes on that way round.', 'You should drink it all at once, or not at all.']),
    items: [bottle('twsmall', { twcutting: 1 }), bottle('twkin', { twsilk: 1 }), bottle('twhotfoot', { twcutting: 1, twsilk: 1 })] });
  // Clement: cuttings, each half as dear again as the last until you've been on a trip, so he helps out but isn't where they come from (owner,
  // 2026-12-28: "Cutting price from Clement needs to scale, prob not best to be able to buy everything from him"); and bedding for the far hedges
  const cutSteps = () => { const d = log(), t = trips(); d.cutN = Math.max(0, (d.cutN || 0) - (t - (d.cutT == null ? t : d.cutT))); d.cutT = t; return d.cutN; }, cutPrice = () => Math.round(P.cutting * Math.pow(P.cuttingUp, cutSteps()) / 1e5) * 1e5;
  G.registerShop({ id: 'clement', who: 'Clement Box', art: arts.clement, greet: 'I\'ve got a few things growing under glass, if you\'d like one.', poor: 'I can\'t let it go for that, I\'m sorry. It\'s taken me a year to grow.', thanks: 'Water it when you get in, and don\'t let it stand in the wet.', items: [
    { id: 'twcutting', price: cutPrice, desc: () => { const d = G.item('twcutting').desc; return (typeof d === 'function' ? d() : d) + '\n\nEach one you buy makes the next half as dear again. It comes back down a step every time you finish a trip to the far hedges.'; }, onBuy: () => { log().cutN = cutSteps() + 1; }, line: 'I\'ve only got so many under glass, and the next one will be dearer. You\'d do better to go and cut your own.' },
    { service: true, key: 'bedding', once: true, verb: 'have done', if: () => trips() > 0, name: 'bedding for the far hedges', desc: 'He\'ll climb over the back and dig in new plants wherever he can reach. Every trip to the far hedges that you finish pays one more cutting.', price: P.bedding, onBuy: () => G.setFlag('twBedding'), line: 'I\'ll do it tonight, when Barnaby\'s gone to bed.' }] });
  // the second page of Oswin's list
  const p2 = () => met('oswin1');
  G.addStock('oswin', [{ service: true, key: 'brothcase', verb: 'buy', if: p2, name: 'six jars of evening broth, in a case', desc: 'Six jars, packed in old ledger pages. (each heals 220)', cost: { fireflies: 2.4e6, items: { gloambeetle: 6 } }, onBuy: () => { G.give('twbroth', 6); TWL.beetles.counted(6); } },
    { id: 'twslippers', once: true, verb: 'buy', if: p2, cost: TWL.makeCost('twslippers'), onBuy: () => TWL.beetles.counted(30) }]);
  G.ABILITIES.catfoot = 'gloaming beetles don\'t run from you until you\'re very close (js/content/twilight-beetles.js; the clerk\'s slippers)';
  I({ id: 'twslippers', name: 'the clerk\'s slippers', slot: 'feet', ability: 'catfoot', stats: { def: 4, hp: 25 }, does: 'gloaming beetles hardly notice you coming', color: '#a890d0', meta: A('gear', String.raw`
     __
    (  '-.____
    |  ~~~    '.
    '-----------'
      (  '-.____
      '---------'`), desc: 'Oswin\'s felt slippers, with a crescent moon on the toes. They\'re so quiet that he keeps losing them.' });
  G.addStock('brannoch', G.upgradeStock('brannoch').concat(TWL.gradeStock('nagamattock', 'scalesword'), TWL.raiseStock('graftwand')).map((r) => Object.assign(r, { if: ((f) => () => met('brannoch1') && f())(r.if) })));
  G.addStock('brannoch', TWL.raiseStock('twsword'));   // in the village, from the day you have it

  // ---------------------------------------------------------------- talking to them
  const bye = { label: 'goodbye', esc: true, fn: () => {} }, idle = {};
  const line = (k, a) => { idle[k] = ((idle[k] == null ? Math.floor(Math.random() * a.length) : idle[k]) + 1) % a.length; return a[idle[k]]; };
  const first = (k, ls) => { const d = log(); d.said = d.said || {}; if (d.said[k]) return null; d.said[k] = 1; return ls; };
  const news = () => (log().four && first('four', ['The lady at number four tells me you\'ve taken seven of her grandchildren, and that it\'s been lovely and quiet ever since.'])) || (log().tiles >= P.tilesAll && first('roof', ['Proof? Oh, the ROOF! Thank you, it\'s lovely and dry. I\'ve had a bucket on that bench since I was a boy, and now I can sit there.'])) || (TWL.courtWhole && TWL.courtWhole() && first('court', ['They tell me you\'ve put the court back the way it was, fountain and all. Clement says a ghost helped you, and he went rather red when he said it.'])) || (G.rematch.wins('naga') > 1 && first('again', ['It\'s dead AGAIN? Well done! I didn\'t know you could do it more than once.'])) || (met('oswin1') && first('oswin', ['There\'s a clerk come in to count us all. I told him there\'s only one of me, and he wrote it down.']));
  const PEOPLE = {
    thole() {
      G.meet('thole'); G.discover('n_thole'); const t = T.thole, open = first('hello', ['Come in, come in! I\'m Barnaby Thole, I look after the door. You\'ll have to speak up, because I\'m a bit deaf.', 'The naga ate two hundred beetles off the step, so I got everyone else inside and bolted it. Then the ones who\'d been out for the day came home and knocked, and I couldn\'t let them in, because they all sounded like snakes to me.', TWL.town.page()]);
      const n = open || news(); G.ui.dialog((n || [line('thole', ['Yes, thank you, and how\'s yours?', 'If you\'re looking for the crown, just keep walking until the street stops.', 'I\'ve let forty beetles in since tea, but I think it may have been the same one forty times.', 'Are you all right? You look tired. There\'s a bench in the square if you want to sit down.'])]).map((q) => (typeof q === 'string' ? t(q) : q)), TWL.askFor('thole').concat([
        { label: 'ask who lives here', fn: () => G.ui.dialog(['Who gives beer? That\'s Junior, in the barrel on your right. Tansy\'s opposite, and she sews. Mr Box is the gardener, up at the crown, and Pye\'s the one with the barrow. ' + (raced() ? 'They\'re all about again, now that they\'ve heard the racing.' : 'They won\'t open up until they hear racing in the Gallery again, and Pye\'s got the key.')].map(t).concat(TWL.town.page())) }, bye]));
    },
    tolliver() {
      G.meet('tolliver'); G.discover('n_tolliver'); const t = T.tolliver, hi = first('pye', [(TWL.town.metPye() ? 'You found the door, then! Well done.' : 'Hello! I\'m Tolliver Pye, and you must be the one who killed the naga.') + ' Thank you ever so much! We\'ve been shut in here for years.', 'This is my barrow. Everything in it is mine and has been for years, in case you were wondering.']);
      G.ui.dialog((hi || [line('pye', ['Hello! How are you getting on out there?', 'If you hear that a spoon\'s gone missing, it wasn\'t me.', 'Good evening! I\'m just giving the wheel a drop of oil, and then I\'m going to do my accounts. Junior owes me for a cork.'])]).map(t), TWL.askFor('tolliver').concat(met('tolliver1') ? [{ label: 'look in the barrow', cls: 'ffbtn', fn: () => G.openShop('tolliver') }, { label: 'ask about the racing', fn: () => (TWL.race && TWL.race.ask ? TWL.race.ask(W.zone) : 0) }] : [], bye));
    },
    tansy() {
      const t = T.tansy; if (!raced()) { W.logOnce('tansy:shut', 'There\'s a "tsk" behind the shutter, and the eyes move back from the gap.', 'muted'); return; } G.meet('tansy'); G.discover('n_tansy');
      if (isOpen('tansy')) { const w = TWL.askFor('tansy'), n = G.zoneData('tw_pk_edwin').seen && first('edwin', ['So you\'ve seen our Edwin\'s room! I do hope he\'d made the bed.', 'Is the fly still there? I knitted that for him, and he told me he didn\'t have it any more.']); return G.ui.dialog(n ? n.map(t) : [t(line('tansy', ['Come in, dear, come in. What are we making today?', 'You\'ve got a loose thread at the back there. Hold still and I\'ll see to it.', 'I\'ve told Edwin to say sorry to you if he sees you. Let me know if he doesn\'t.', 'If you\'re short of naga scales, dear, Clement knows how to get the naga back. I only make up the parcel.']))], [{ label: 'see what she makes', cls: 'ffbtn', fn: () => G.openShop('tansy') }].concat(w, bye)); }
      G.ui.dialog((first('tansy', ['Hello, dear, I\'m Tansy, but everybody calls me Aunt. I\'m so sorry about my family in the hedge maze. I hope none of them bit you.', 'I heard the racing start! Barnaby must have got the door open at last, and I thought I\'d better get dressed.']) || ['Two skeins, dear, and I\'ll have these shutters up.']).map(t), TWL.askFor('tansy').concat(bye));
    },
    junior() {
      const t = T.junior; if (!raced()) { W.logOnce('junior:shut', '"We are closed," says a voice behind the shutter.', 'muted'); return; } G.meet('junior'); G.discover('n_junior');
      if (isOpen('junior')) return G.ui.dialog([t(line('junior', ['Good evening. Please wipe your feet. I know there isn\'t a mat, but I\'ve ordered one.', 'You have not brought back the last bottle. They come in sets, and I like to have them all back.', 'My father was called Junior as well, and he had this barrel before me. I still use up his old labels on Sundays.']))], [{ label: 'see what\'s on the shelf', cls: 'ffbtn', fn: () => G.openShop('junior') }].concat(TWL.askFor('junior'), bye));
      G.ui.dialog((first('junior', ['Good evening. I\'m afraid we\'re closed. I can\'t measure anything properly on an empty stomach, and I haven\'t eaten since they shut the door.']) || ['I\'m afraid we\'re still closed.']).map((x) => (typeof x === 'string' ? t(x) : x)), TWL.askFor('junior').concat(bye));
    },
    clement() {
      G.meet('clement'); G.discover('n_clement'); const t = T.clement, hi = first('clement', G.zoneData('tw_court').metHere ? ['Hello again! Please don\'t tell Barnaby that you saw me out in the garden, because he thinks I\'ve been up here in the crown the whole time.', 'I used to graft new branches onto this end of the log. I\'d like to start again, but I left my shears in the maze when we all ran for the door.'] : ['You\'re the one who came through my maze, aren\'t you? I\'m Clement, the gardener. I did wince when I saw what you\'d done to the hedge, but I\'d much rather have that than the naga.', 'I used to graft new branches onto this end of the log too. I\'d like to start again, but I left my shears in the maze when we all ran for the door.']), court = TWL.courtWhole && TWL.courtWhole() && first('ccourt', ['I went and stood in the court for an hour. I\'d forgotten that the third column\'s a foot shorter than the rest. I put it up myself when I was twenty-two.']);
      const lawn = !court && G.zoneData('tw_pk_you').seen && first('lawn', ['Ah, you\'ve found that. I hope you don\'t mind. I needed somebody to practise on, and you\'re the only one who comes by. I couldn\'t get the nose right, so would you turn to the left a minute?']);
      G.ui.dialog((hi || court || lawn || [line('clement', ['There\'s a yew by the web that was a swan when I last did it, and I can\'t bear to look at it now.', 'You should always cut the top of a hedge last. Most people do it first, because it\'s the bit they can see.', 'I was out until all hours last night. I mean I was up. I was up here, until all hours.', 'Would you mind standing back a bit? You\'ve got your elbow in the quince.'])]).map(t), TWL.askFor('clement').concat(met('clement1') ? [{ label: 'graft something on to the crown', cls: 'ffbtn', fn: () => TWL.crown.open() }, { label: 'see what he has to spare', fn: () => G.openShop('clement') }, { label: 'ask what cuttings do', fn: () => G.ui.dialog(['Hold a cutting against a branch until it sticks, and you\'ll get a bit of the tree in you as well. My father did it with a willow, and he was still jumping over gates when he was ninety.', 'The top branch makes you hit harder, the middle one is for your lantern, and the bottom one is for your legs. I can take one off again if you change your mind, but I\'ll have to charge you.'].map(t)) }, { label: 'ask how the shears got so sharp', fn: () => G.ui.dialog([nar('Clement looks along the street to see where Thole is, and lowers his voice.'), t('I sharpened them on Tuesday. I\'ve been climbing out through the hole at the top every night to do a bit of clipping. I just couldn\'t leave it in that state. Then the big spider took them off me. Please don\'t tell Barnaby I\'ve been out.')]) }] : [], bye));
    },
    oswin() { G.ui.dialog([{ who: 'Oswin', text: line('oswinlog', ['A hundred and eleven, a hundred and twelve. Oh dear, that one\'s moved, and I\'ll have to start again.', 'They\'ve got little doors with numbers on, did you see? I never thought to ask where they lived.', 'I came out by my own back gate and it only took me four turnings. I didn\'t get lost at all.', 'Mr Thole and I have had a very long talk. I believe it was about herrings.']) }], [{ label: 'trade', fn: () => G.openShop('oswin') }].concat(TWL.askFor('oswin'), bye)); },
  };
  // people who live somewhere else already have a talk of their own: what they want goes in front of it
  const HOME = { brannoch: ['Brannoch the smith', '...'], dree: ['Dree', 'Careful, you\'re rocking the boat.'], mayor: ['Mayor Ambrose Toll', 'Ah, citizen! Just the person I wanted to see!'], tw_oswin: ['Oswin', 'Oh, hello! I\'ve nearly finished this page.', 'oswin'], tw_marjoram: ['Marjoram', 'Hello. I\'m still turning my head round, so do start without me.', 'marjoram'] };
  const wrap = (e) => { const h = e && HOME[e.id]; if (!h || e.asked || !e.talk) return; e.asked = true; const own = e.talk; e.talk = (...a) => { const c = TWL.askFor(h[2] || e.id); if (!c.length) return own(...a); G.ui.dialog([{ who: h[0], text: h[1] }], c.concat({ label: 'talk', fn: () => own(...a) }, { label: 'goodbye', esc: true, fn: () => {} })); }; };
  G.on('zone', (id, z) => { if (id !== 'tw_log') for (const e of z.entities) wrap(e); if (id === 'village') hedgeIn(z); if (id === 'tw_tortoise' || z.find('tw_marjoram')) hatOn(z); });
  function hatOn(z) { const m = z.find('tw_marjoram'); if (!m || !met('marjoram1')) return; fx.add(z, { life: 1e9, still: true, layer: 'air', draw(pen) { const c = rgb('#e0c878'); [['.--.', 1], ['=======', 2]].forEach(([s, r]) => Array.from(s).forEach((g, i) => pen.put(m.x - 13 + i + (r === 1 ? 1.5 : 0), m.y - 5 + r, g, c))); } }); }
  // the mayor's hedge
  const HED = [[' ,;, ', ' ;%; ', ' ;%; '], ['  ,%%, ', '  (%%) ', ' /;%%;\\', '  ;%%; ', '  ;;;; '], ['     ,^^^,     ', '    (%%o o)    ', '     \\%%V/     ', '   .-%%%\'-.    ', '  (%%%%%%%%).  ', ' (%%%%%%%%%%%) ', '  \'%%%%%%%%%\'  ']];
  function hedgeIn(z) { const n = villageHedge(); if (!n) return; const s = HED[n - 1], m = z.find('mayor'); if (!m) return; const w = s[0].length; for (let r = 6; r < 26; r++) for (const [i, j] of [[-r, 0], [r, 0], [-r, 3], [r, 3], [-r, -3], [r, -3]]) { const x = m.x + i, y = m.y + j; let ok = true; for (let b = -s.length - 1; b <= 1 && ok; b++) for (let a = -(w >> 1) - 1; a <= (w >> 1) + 1 && ok; a++) if (!z.inside(x + a, y + b) || z.blocked(x + a, y + b)) ok = false; if (!ok) continue;
    z.spawn({ kind: 'thing', id: 'tw_mayorhedge', x, y, solid: true, glyph: '%', color: '#6ab868', sprite: s, spriteAnchor: { x: w >> 1, y: s.length - 1 }, footprint: true, name: n > 2 ? 'the mayor, in hedge' : 'a hedge of the mayor', desc: ['A hedge about as high as your knee, clipped to look like the mayor, sash and all.', 'A hedge the height of the mayor, in the shape of the mayor. A bird has moved into the hat.', 'A hedge as big as a house. It has a crest and a lot of coils, and Clement has given it the mayor\'s sash to be polite.'][n - 1], light: { radius: 3 + n, color: '#ffd890', intensity: 0.8 } }); return; } console.log('[log] no room for the mayor\'s hedge'); }
  G.on('want', (id) => { const z = W.zone; if (/^mayor/.test(id) && z && z.id === 'village') { const o = z.find('tw_mayorhedge'); if (o) z.remove(o); hedgeIn(z); const e = z.find('tw_mayorhedge'); if (e) { fx.bits(z, e.x, e.y - 2, { n: 40, glyphs: ',;\'%', colors: ['#8ae070', '#5ab050'], speed: 34, life: 1, up: 8 }); RFX.light(z, e.x, e.y, '#ffe0a0', 20, 2); } } if (id === 'marjoram1' && z) hatOn(z); });

  // ---------------------------------------------------------------- notes, cast
  const N = (id, title, text) => G.registerNote({ id, cat: 'people', title, text });
  N('n_thole', 'Barnaby Thole', 'The doorkeeper of the long log, a woodlouse. He shut the door when the naga came. He\'s deaf, but he usually gets nearly the right end of it.');
  N('n_tansy', 'Aunt Tansy', 'A hedge spider who sews. She needs hedge silk, and will make things out of silk, scales and cuttings. The spiders in the maze are all relations of hers.');
  N('n_junior', 'Junior', 'A beetle grub in a barrel, sixty years old, who has decided against being a beetle. He puts up potions. A bottle costs much less if I bring what goes in it.');
  N('n_clement', 'Clement Box', 'The gardener of the hedge maze. He grafts cuttings on to the dead crown of the log. He slips out at night to clip the maze, and Thole isn\'t to know.');
  N('n_tolliver', 'Tolliver Pye', 'A magpie with a barrow. He has three odd things to sell at a time, and changes them after a race or when I\'ve been somewhere and come back with something. He runs the racing in the Gallery.');
  [['thole', 'Barnaby Thole', 'doorkeeper', 'He leaves the door open these days.', 49], ['tansy', 'Aunt Tansy', 'dressmaker', 'She has finally told Edwin no.', 50], ['junior', 'Junior', 'bottles, correctly labelled', 'There is a mat now.', 51], ['clement', 'Clement Box', 'gardener', 'He has asked for his mug back.', 52], ['tolliver', 'Tolliver Pye', 'dealer', 'He\'d like it known that he paid for it.', 53]].forEach(([id, name, role, l, order]) => G.registerCast({ id, name, role, line: l, order }));
  TWL.people = { arts, PEOPLE, SPOT, lots, LOTS, met, board, ladder, villageHedge, BOARD };
})();
