// WHO LIVES IN THE LONG LOG, what they want, and what is for sale because of it. docs/wiki/47-long-log.md 4 and 7.
// A want is asked for in the person's talk (askFor) and hangs on the board in the square. A first want met opens that
// person's stall (OPEN below), and the street fills up: lanterns, beetles in the walls. People at home get their wants
// through the same askFor, put in front of the talk they already have (HOME).
// Saved: G.state.wants; flags twRaced (the first race has been run), twStairs, twBedding; zoneData('tw_log') = { visits,
// tiles, lots: [3 ids], sold: {id: n}, lotsAt, cutAt }.
(function () {
  const W = G.world, fx = W.fx, TWL = G.twilight, RFX = TWL.rfx, L = TWL.log, P = window.REALM_TUNING.PRICE, rgb = W.rgb, M1 = 1e6;
  const met = (id) => G.wants.met(id) > 0, flag = (f) => !!G.flag(f), raced = () => flag('twRaced'), log = () => G.zoneData('tw_log'), wakings = () => TWL.wild.wakings();
  const REPEAT = () => wakings(), arts = {};   // one swap for each time you have woken the maze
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
      if (!G.wants.canMeet(w)) return { label: w.asking || 'ask what they want', cls: 'cant', fn: () => G.ui.dialog(said(w, 'ask').concat({ who: '', text: 'You\'d need ' + G.costText(costOf(w)) + '.' })) };
      const done = (pick) => { const opt = w.choose ? w.choose()[pick] : null; if (!G.wants.meet(w.id, pick)) return; given(w, opt); G.ui.dialog(said(w, 'thanks').concat(opt ? nar('You get ' + (opt.q > 1 ? opt.q + ' ' + (G.item(opt.id).plural || G.item(opt.id).name) : G.item(opt.id).name) + '.') : []), null, then); };
      return { label: w.label + HOWTO(w), cls: 'ffbtn', fn: () => {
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
    ask: ['Kneading? No, nobody\'s been kneading. That\'s the trouble. We\'ve had nothing out of an oven since I shut that door.', 'I\'d a bun once, with currants in it. I think about it on most days, round about eleven.'],
    thanks: ['Is that a currant? That\'s a currant.', nar('He eats it from the outside in, going round and round it, and saves the middle in his cap.'), 'You\'ll be wanting something for that. Here, have my spare. I\'ve three of them, and only the two sides to my head.'], give: [{ id: 'eartrumpet', q: 1 }] });
  want({ id: 'tolliver1', plain: true, who: 'tolliver', order: 2, need: { items: { crystal: 5 } }, label: 'give him five crystals', asking: 'ask what he\'s after', short: 'five of something that glitters', onMet: () => G.setFlag('twStairs'),
    ask: ['What I\'m after? Nothing. I\'ve everything I need, all paid for, and there\'s receipts.', 'But if a person did happen to have something about them that glittered, say five of it, I could happen to have the key to those stairs. They\'ve been shut since the door was. There used to be racing down there.'],
    thanks: ['Oh, look at that. Look at that go. I\'m putting these in the barrow, under the cloth, and you never saw me do it.', nar('He hops to the top of the stairs, looks both ways, and turns the key with his beak.'), 'That\'s the Gallery. It\'s beetles. You run behind your beetle, and everybody else runs behind theirs. Your first go is on the house, and don\'t let Thole tell you I still owe him for the last one.'] });
  want({ id: 'tansy1', who: 'tansy', order: 3, if: raced, need: { items: { twsilk: 2 } }, label: 'give her the silk', asking: 'ask what she\'d need to open up', short: 'two skeins of hedge silk',
    ask: ['Stand still, dear, you\'re about a thirty-six. I\'d open tomorrow if I had anything to sew with.', 'I\'m past making my own. You get to an age and it comes out in lumps. The family have plenty, they leave it lying about all over that maze, but do they ever think to bring me any?', 'Two skeins and I could get the shutters up.'],
    thanks: ['Oh, that\'s our Edwin\'s. I\'d know that knot anywhere. He never did learn to finish off.', nar('She winds the silk round two of her feet, faster than you can see, and measures you with the others.'), 'Thirty-six. I said so. Now then, what are we making you?'] });
  want({ id: 'junior1', plain: true, who: 'junior', order: 4, if: raced, need: { items: { honeycake: 3 } }, label: 'give him three honeycakes', asking: 'ask why he\'s shut', short: 'three honeycakes', give: [{ id: 'twsmall', q: 2 }],
    ask: ['You are standing in my light. Thank you. I am shut because I cannot be expected to measure anything on an empty stomach, and mine has been empty since the door was shut.', 'I require honeycake. Three, of the same size. If they are not the same size I shall know.'],
    thanks: [nar('He weighs them one at a time on a brass scale, turns the second one round so that it matches, and eats all three.'), 'Acceptable. The shutters may go up, starting with the left one. Thank you.', 'You will have two of the small beer for that. The cork comes out anticlockwise. I have written it on the label.'] });
  want({ id: 'clement1', who: 'clement', order: 5, if: raced, show: true, need: { items: { twshears: 1 } }, label: 'show him the shears', asking: 'ask him about the crown', short: 'to know what became of a pair of shears', give: [{ id: 'twcutting', q: 1 }], onMet: () => { G.discover('n_twcrown'); },
    ask: ['It was a good crown, this. It had a yew grafted on one side and a may on the other, and they got on. Now look at it.', 'I could do something with it if I had my shears. I left them in the maze when we all ran for the door.'],
    thanks: ['Those are mine. Give them here a minute.', nar('He tries the edge on his sleeve, nods, and gives them back.'), 'You\'d better hang on to them. You\'re the one who\'s going in there.', nar('He looks along the street to see where Thole is, and lowers his voice.'), 'I\'ve been getting out by the hole at the top there, every night, and doing a bit of clipping. I couldn\'t leave it in that state. I put that edge on them on Tuesday, and then the big spider had them off me. You\'re not to tell Barnaby.', 'Here\'s a cutting. Hold it against the end of any of these three boughs and it\'ll take. The first one\'s my treat.'] });
  want({ id: 'oswin1', who: 'oswin', order: 6, if: () => flag('twLogOpen') && !!G.zoneData('tw_house').said_beetles, free: true, need: {}, label: 'tell him where the beetles go', short: 'to know where the beetles were all going', name: 'Oswin',
    ask: ['Where do they go?'], thanks: ['A door. And it\'s open?', nar('He looks at his ledger for a while, and then turns back a great many pages and writes one word at the top of a column that never had a heading.'), 'I\'ve four hundred and something of them down here as "gone, wood". I shall have to go and count them again. In their own house, you say.', 'And if they\'re all at home, then I needn\'t be so careful with the good things. I\'ve started a second page.'] });
  const cheap = () => lots().filter((id) => LOTS[id] <= window.REALM_TUNING.lotSwap).map((id) => ({ id, q: 1 }));   // what he'll swap: not the dear ones, nor a crate
  // the ones who want things again: realm things only, once for each time the maze has been woken, and you say what for
  want({ id: 'tolliver2', who: 'tolliver', order: 12, again: 'tolliver1', token: REPEAT, if: () => raced() && wakings() > 0 && cheap().length > 0, need: { items: { twcutting: 1, twsilk: 1 } }, label: 'offer him a swap', asking: 'ask what he\'d swap for', short: 'a cutting and a skein, for one of his odd lots', choose: cheap,
    ask: ['A cutting and a skein, and you can have your pick off the barrow. I don\'t want to know where you got them, and you\'ll have noticed I haven\'t said where I got these.'], thanks: ['Done, and nobody owes anybody. That makes a change. I\'ll write it down.'] });
  want({ id: 'tansy2', plain: true, who: 'tansy', order: 13, again: 'tansy1', token: REPEAT, if: () => wakings() > 0 && dyesLeft().length > 0, need: { items: { twsilk: 2 } }, label: 'swap two skeins for a colour', asking: 'ask about colours', short: 'two skeins of silk, for a coloured thread', choose: () => dyesLeft().map((id) => ({ id, q: 1 })),
    ask: ['I\'ve six colours, and nobody to put them on since Mr Box went over to brown. Two skeins and you can pick.'], thanks: ['Ooh, yes. That\'ll bring your eyes out. How many have you got, just the two?'] });
  want({ id: 'junior2', who: 'junior', order: 14, again: 'junior1', token: REPEAT, if: () => wakings() > 0, need: { items: { twsilk: 1, twcutting: 1 } }, label: 'swap for two bottles', asking: 'ask what he\'s short of', short: 'a cutting and a skein, for two bottles', choose: () => TWL.bottles().map((id) => ({ id, q: 2 })),
    ask: ['I find I am one cutting and one skein short, which is not my error. If you make up the difference you may have two of anything on that shelf, from the back.'], thanks: ['Correct. Please do not shake them.'] });

  // at home
  want({ id: 'brannoch1', plain: true, who: 'brannoch', order: 20, if: () => G.qty('nagascale') > 0, need: { items: { nagascale: 1 } }, label: 'let him hit a naga scale with a hammer', asking: 'show him a scale', short: 'a naga scale, to hit with a hammer', name: 'Brannoch the smith',
    ask: ['...What\'s that?'], thanks: [nar('He puts the scale on the anvil and hits it. He looks at the hammer, gets a bigger one, and hits it again. There\'s a dent in the anvil.'), '...Good.', 'I can use that. If you\'ve got something old that you\'re fond of, and more of those, bring me both. ...And its teeth, if you kept them. A tooth will take an edge.'] });
  want({ id: 'dree1', plain: true, who: 'dree', order: 21, if: () => flag('twLogOpen') && G.qty('twsilk') > 0, need: { items: { twsilk: 3 } }, label: 'give her three skeins of silk', asking: 'show her the silk', short: 'three skeins of silk, for a line that won\'t break', name: 'Dree', give: [{ id: 'twpikeoil', q: 3 }],
    ask: ['Is that line? It doesn\'t weigh anything. I\'ve lost eleven hooks and a kettle in this lake because the line went. Three skeins of that and I\'d get the kettle back.'], thanks: [nar('She ties a hook on, lowers it over the side without standing up, and after a while brings up a kettle.'), 'There it is. It\'s still got tea in it.', 'Have these. It\'s oil off the Pike, and I got nine jars out of him. I use it for the lamp. If you put it on anything you\'re holding, don\'t hold it near me.'] });
  want({ id: 'dree2', plain: true, who: 'dree', order: 22, again: 'dree1', token: REPEAT, if: () => wakings() > 0, need: { items: { twsilk: 2 } }, label: 'swap two skeins for two jars of oil', asking: 'ask about more oil', short: 'two skeins of silk, for two jars of oil', name: 'Dree', give: [{ id: 'twpikeoil', q: 2 }], ask: ['I could do with a spare line. Two skeins, and you can have two more jars.'], thanks: ['Thanks. I won\'t be needing it. I just like to know it\'s there, under the seat.'] });
  const HEDGE = [{ fireflies: 1 * M1, items: { twcutting: 3 } }, { fireflies: 5 * M1, items: { twcutting: 4 } }, { fireflies: 15 * M1, items: { twcutting: 5 } }], MAYOR = 'Mayor Ambrose Toll';
  want({ id: 'mayor1', who: 'mayor', order: 23, if: () => met('clement1') && G.qty('twcutting') > 0, need: HEDGE[0], label: 'pay for the mayor\'s hedge', asking: 'show him a cutting', short: 'a hedge in the square, clipped to look like him', name: MAYOR,
    ask: ['Is that a hedge? In your pocket? Citizen, do you know what this square has never had? It has never had a hedge in it clipped to look like me.', 'There would be a small subscription. I would open it with a speech.'], thanks: ['It\'s perfect! It\'s a little short, but so was I, at that age. People will come from miles around, and they\'ll need lamps to see it by!'] });
  want({ id: 'mayor2', who: 'mayor', order: 24, again: 'mayor1', token: () => 1, need: HEDGE[1], label: 'pay for the second size', asking: 'ask how he likes his hedge', short: 'the hedge, up to his own height', name: MAYOR, ask: ['I like it very much. I walk past it on the hour. But I can\'t help noticing, citizen, that I can see over it.'], thanks: ['There! Eye to eye! I said good evening to it by mistake.'] });
  want({ id: 'mayor3', who: 'mayor', order: 25, again: 'mayor2', token: () => 1, need: HEDGE[2], label: 'pay for the largest size', asking: 'ask how he likes his hedge now', short: 'the hedge, as large as hedges go', name: MAYOR, ask: ['My fellow citizen. Let us not be modest. I have asked your Mr Box what the largest size is, and he went quiet and said that he would have to do it from memory.'], thanks: [nar('Clement comes and does it himself, at night, and is gone by the time anybody\'s up.'), 'It\'s magnificent. It\'s enormous! I don\'t remember having quite so many coils.'] });
  want({ id: 'marjoram1', plain: true, offBoard: true, who: 'marjoram', order: 26, if: () => G.has('twhat'), need: { items: { twhat: 1 } }, label: 'give her the hat', short: 'nothing, but there is a hat', name: 'Marjoram', ask: ['Wait. I\'m still looking at it.'], thanks: ['Is that a hat? I had one with a brim like that, before the shell got so wide. I put it down for a moment.', 'It is the same one. I was just going back for it.', nar('She takes so long putting her head into it that you hold the brim for her.'), 'I\'m still clapping, so I\'ll keep it on until I\'ve finished.', 'There\'s a leaf behind my front foot that I was saving for later. You have it. I haven\'t finished this one.'], give: [{ id: 'twleaf', q: 1 }] });
  const villageHedge = () => (met('mayor3') ? 3 : met('mayor2') ? 2 : met('mayor1') ? 1 : 0);
  G.addRateSource('mayorhedge', () => [0, 5, 25, 80][villageHedge()]);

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
    init(e) { dressStall(e); }, descExtra: (e) => (e.who ? (isOpen(e.who) ? 'The shutters are up.' : 'The shutters are down. Somebody\'s looking at you through the gap in them.') : 'The shutters are down. There\'s a card on them that says BACK DIRECTLY, and the ink has gone brown.'),
    onBump(e) { if (e.who) return PEOPLE[e.who](); G.ui.say('a card on the shutter', e.k ? 'BACK DIRECTLY. Please leave boots with Tansy.' : 'BACK DIRECTLY. If it\'s about the piano, no.'); } });
  function dressStall(e) { const s = e.who && STALL[e.who], on = s && isOpen(e.who); e.sprite = on ? s.open : SHUT(s ? s.face : '   '); e.spriteAnchor = { x: 11, y: 1 }; e.footprint = e.footprintBox = true; e.color = on ? s.color : s ? '#a08060' : '#6a5440'; e._rgb = W.rgb(e.color); e.spriteBg = on ? '#2e2016' : '#20160e'; e.name = s ? s.name : 'a shut stall'; e.light = on ? W.prepLight({ radius: 9, color: '#ffc880', intensity: 1.1, flicker: 0.08 }) : null; }
  function rollUp(z, who) {   // the shutter goes up a row at a time, and light comes out over the street
    const e = z.find('tw_stall_' + who); if (!e) return; const s = STALL[who], shut = SHUT(s.face); [1, 2, 3].forEach((n) => RFX.later(z, 0.25 + n * 0.22, () => { e.sprite = s.open.map((r, i) => ((who === 'junior' ? i < n : i >= 3 - n) ? r : shut[i])); fx.shake(z, 2, 0.1); z.float(e.x - 8 + n * 5, e.y, 'clack', '#c8a880', 0.5); if (n === 3) { dressStall(e); z.invalidate(); RFX.light(z, e.x, e.y + (who === 'junior' ? -4 : 4), s.color, 26, 2.2); fx.bits(z, e.x, e.y, { n: 24, glyphs: '·*°', colors: [s.color, '#fff0c8'], speed: 26, life: 0.9, up: 4 }); W.log(s.name + ' is open.', 'c-ff'); } }));
  }
  const NPC = (id, o) => Object.assign({ kind: 'npc', id: 'tw_' + id, x: SPOT[id].x, y: SPOT[id].y, glyph: '☻', footprint: true, footprintBox: true, talk: () => PEOPLE[id]() }, o);
  const human = { sprite: [' ☻ ', '/█\\', '/ \\'], spriteAnchor: { x: 1, y: 1 } };
  TWL.logEnter.push(() => { if ((log().tiles || 0) >= P.tilesAll && !G.has('twdeed')) G.give('twdeed', 1); });
  TWL.logEnter.push((z) => {
    z.spawn(NPC('thole', { name: 'Barnaby Thole', color: '#b8b0c8', sprite: ['   _n_____ ', ' (o)))))))\\', '  "" "" "" '], spriteAnchor: { x: 5, y: 1 }, desc: 'A woodlouse about the size of a dog, in a porter\'s cap. He has an ear trumpet in each hand, and he has more hands.' }));
    z.spawn({ kind: 'thing', id: 'tw_tholebox', x: SPOT.thole.x + 9, y: SPOT.thole.y, solid: true, glyph: '#', color: '#8a6a4a', sprite: ['.---.', '|[ ]|', '|___|'], spriteAnchor: { x: 2, y: 1 }, footprint: true, footprintBox: true, name: 'the doorkeeper\'s box', desc: 'A box with a stool in it and a window to hand tickets through. There\'s a list pinned up inside of everybody who has ever knocked. It has your knock on it, with the time.' });
    z.spawn(NPC('tolliver', { name: 'Tolliver Pye', color: '#d0d8f0', sprite: [' <(o)__   ____ ', '   \\##\\\\ [_$&%_]', '    ^ ^   o   o '], spriteAnchor: { x: 7, y: 1 }, desc: 'A magpie with a barrow. He\'s standing between you and it.' }));
    for (const k of ['tansy', 'junior']) z.spawn({ kind: 'twstall', id: 'tw_stall_' + k, who: k, x: SPOT[k].x, y: SPOT[k].y });
    S0.slice(2).forEach((s, k) => z.spawn({ kind: 'twstall', id: 'tw_stall_shut' + k, k, x: s.x, y: s.top ? Math.round(L.MY - L.half(s.x)) - 1 : Math.round(L.MY + L.half(s.x)) + 1 }));
    if (raced()) z.spawn(NPC('clement', Object.assign({ name: 'Clement Box', color: '#a8d098', desc: 'The gardener, in a brown coat with a great many pockets. There are clippings in the turn-ups of his trousers.' }, human)));
    if (met('oswin1')) z.spawn(NPC('oswin', Object.assign({ name: 'Oswin', color: '#e0c890', desc: 'Oswin, on the end of a bench, with his ledger open on his knee.' }, human)));
    z.spawn({ kind: 'thing', id: 'tw_board', x: L.SQ.x - 12, y: L.SQ.y - 9, solid: true, glyph: '#', color: '#c8a070', sprite: ['.-----------.', '| ' + pegs() + ' |', '\'--|-----|--\''], spriteAnchor: { x: 6, y: 1 }, footprint: true, footprintBox: true, name: 'a board with pegs on it', verb: 'read it', desc: 'A board with pegs on it. People hang up what they\'re short of.', onBump: () => board() });
    z.spawn({ kind: 'thing', id: 'tw_ladder', x: L.SQ.x + 12, y: L.SQ.y - 9, solid: true, glyph: 'H', color: '#c8a878', sprite: ['|-|', '|-|', '|-|'], spriteAnchor: { x: 1, y: 1 }, footprint: true, footprintBox: true, name: 'a ladder', verb: 'climb it', desc: 'A ladder up to the hole in the roof, with a hammer hung on the third rung.', onBump: () => ladder(z) });
    if ((log().tiles || 0) > 0) roof(z);
    if (flag('twStakesCup')) z.spawn({ kind: 'thing', id: 'tw_cup', x: L.SQ.x, y: L.SQ.y - 6, solid: true, glyph: 'Y', color: '#ffd860', sprite: [' .___. ', '(|   |)', ' \\   / ', '  \'-\'  ', ' [===] '], spriteAnchor: { x: 3, y: 4 }, footprint: true, name: 'the Gallery Stakes cup', desc: 'A gold cup on a cotton reel, with your name scratched on it. It\'s spelled the way it sounds. Somebody has been keeping corks in it.', light: { radius: 6, color: '#ffd860', intensity: 0.9 } });
  });
  TWL.logLife = () => (['thole1', 'tolliver1', 'tansy1', 'junior1', 'clement1', 'oswin1'].filter(met).length + (raced() ? 1 : 0) + (log().tiles >= P.tilesAll ? 1 : 0)) / 8;

  // ---------------------------------------------------------------- the board
  const BOARD = () => G.wants.all().filter((w) => (!w.again || w.token === REPEAT ? true : met(w.again))).filter((w) => met(w.id) || G.wants.open(w));
  const pegs = () => { const n = G.wants.all().filter((w) => !w.again), o = n.filter((w) => met(w.id)).length; return ('♥'.repeat(Math.min(9, o)) + 'ı'.repeat(9)).slice(0, 9); };
  function board() {
    const L1 = BOARD().filter((w) => !w.offBoard), rows = L1.filter((w) => G.wants.open(w)).concat(L1.filter((w) => !G.wants.open(w) && !w.again));
    if (!rows.length) return G.ui.say('the board', 'There\'s nothing on it but pegs.');
    G.ui.dialog([{ who: 'the board in the square', text: 'People have hung up what they\'re short of. The ones that have been seen to have a ribbon tied on.' }], rows.map((w) => { const on = G.wants.open(w), who = w.name || (T[w.who] ? T[w.who]('').who : w.who); return { ware: { name: who, price: on ? (Object.keys(costOf(w).items).length || costOf(w).fireflies ? (w.show ? 'to see' : G.costText(costOf(w))) : 'an answer') : 'a ribbon', act: 'put it back', detail: () => w.short[0].toUpperCase() + w.short.slice(1) + '.' }, label: who, fn: () => {} }; }).concat({ label: 'leave it', esc: true, fn: () => {} }));
  }

  // ---------------------------------------------------------------- the roof over the square: scales for tiles
  function ladder(z) {
    const n = log().tiles || 0, all = P.tilesAll; if (n >= all) return G.ui.say('the roof', 'Twenty naga scales, two deep, right round the hole. The evening comes in green on one side of the square and gold on the other, and the rain goes round the outside.');
    const c = { fireflies: P.tiles, items: { nagascale: 2 } }; G.ui.dialog([{ who: '', text: (n ? n + ' of the twenty tiles round the hole are up.' : 'The hole in the roof has lost all its tiles, and it drips on the benches. There are nails for twenty.') + ' A naga scale would do for a tile.' }],
      [{ label: 'nail up two scales (' + G.costText(c) + ')', cls: G.canPay(c) ? 'ffbtn' : 'cant', fn: () => { if (!G.pay(c)) return G.ui.say('', 'You\'d need ' + G.costText(c) + '.'); log().tiles = n + 2; if (!z.roofed) roof(z); z.tileT = z.t; [0, 0.5].forEach((s, i) => RFX.later(z, s, () => { const q = tileAt(n + i); fx.bits(z, q.x, q.y, { n: 12, glyphs: '*·', colors: ['#a0f0b0', '#ffe080'], speed: 20, life: 0.6 }); fx.shake(z, 2, 0.1); z.float(q.x, q.y, 'tock', '#d8e8c0', 0.6); })); console.log('[log] tiles', n + 2);
        W.log(n + 2 >= all ? 'That\'s the last of them. The dripping stops, and everybody in the square looks up.' : 'You nail up two scales. That\'s ' + (n + 2) + ' of twenty.', 'c-good'); if (n + 2 >= all) G.give('twdeed', 1); if (n + 2 >= all) RFX.later(z, 1.5, () => { RFX.light(z, L.SQ.x, L.SQ.y, '#a0f0a0', 44, 5); W.log('Thole comes down the street with a very small envelope. "They\'ve voted," he says. "You\'re to have number nine."', 'c-ff'); TWL.logLamps(z); }); } }, { label: 'leave it', esc: true, fn: () => {} }]);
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
  function lots() {   // new ones after every race and every waking
    const d = log(), at = wakings() + ':' + G.count('twraces'); if (d.lots && d.lotsAt === at) return d.lots.filter((id) => id === CRATE || !owned(id));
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
    |_____|`), desc: 'A tin with something loose in it. Tolliver says it only rattles near things that are hidden, and that it rattled the whole way here.' });
  const inRealm = (id) => id === 'twilight' || /^tw_/.test(id || '');
  I({ id: 'twboot', name: 'a boot that goes home', carried: true, color: '#a87850', use: () => { const z = W.zone; if (!z || !inRealm(z.id) || z.dying || z.id === 'tw_log') return G.ui.toast(z && z.id === 'tw_log' ? 'It\'s home already.' : 'It doesn\'t know the way from here.'); if (G.inCombat || z.fight) return G.ui.toast('It won\'t set off while there\'s something after you.'); console.log('[gear] boot home from', z.id); G.ui.switchTab('outside'); W.goto('tw_log', L.LOG_IN.x, L.LOG_IN.y); W.log('The boot sets off, and you go with it.', 'c-acc'); }, meta: A('carried', String.raw`
     ____
    |____|
    |    |
    |    '---.
    |________|
    |_|   |__|`), desc: 'One boot. If you put your foot in it anywhere in the twilight, it walks back to the log, whether you\'re ready or not. (use it to go to the long log)' });
  I({ id: 'twapplause', name: 'a jar of somebody\'s applause', carried: true, color: '#ffe0a0', use: () => { const z = W.zone; if (!z) return; G.ui.switchTab('outside'); const p = z.player; for (let i = 0; i < 16; i++) RFX.later(z, 0.2 + i * 0.12, () => z.float(p.x + Math.round((Math.random() - 0.5) * 34), p.y + Math.round((Math.random() - 0.5) * 10), 'clap', '#ffe8b0', 0.7)); W.log('You take the lid off for a moment. It\'s a big crowd, and one person who starts late.', 'c-acc'); }, meta: A('carried', String.raw`
     .---.
     |___|
    /clap \
   | clap  |
   |  clap |
    '-----'`), desc: 'The label says it was collected at the third Gallery Stakes and that it\'s not to be opened near a race. (use it)' });
  I({ id: 'twhat', name: 'a very wide hat', color: '#c8b070', meta: A('keepsakes', String.raw`
       .----.
      /      \
  ___/________\___
 (________________)
   '-..______..-'`), desc: 'A straw hat a yard across. There\'s a name inked inside the brim, but it was written so slowly that the ink dried between the letters. It begins with an M.' });
  I({ id: 'twleaf', name: 'a leaf Marjoram was saving', carried: true, stats: { hp: 20 }, color: '#a0d080', meta: A('carried', String.raw`
      .-.
    .'\|/'.
   (  \|/  )
    '. | .'
      '|'
       |`), desc: 'A lettuce leaf, three hundred years old and still crisp. You feel better for having it on you. (max hp +20)' });
  I({ id: 'twpicture', name: 'a picture of the long log', carried: true, stats: { hp: 5 }, color: '#c8a0d0', meta: A('carried', String.raw`
  .----------------.
  |\__________|/_  |
  |_)=o==o==o=__/  |
  |"""""""""""|\   |
  |________T.Pye___|`), desc: 'The log on the day the door was shut. Everybody\'s in it, very small, and they\'re all looking at the person with the brush. (max hp +5)' });
  I({ id: 'twnomap', name: 'a map of a place that isn\'t there', carried: true, color: '#d8d0a8', use: () => G.ui.say('a map of a place that isn\'t there', nomap()), meta: A('carried', String.raw`
   ._________.
   |  x   ,  |
   | ,--.  x |
   | '--'  , |
   |___x_____|`), desc: 'A map of the inside of a hedge. Three little rooms are marked in it, and none of them has a door you could get more than a finger through. (use it to read it)' });
  const nomap = () => (TWL.holes ? TWL.holes.where() : 'Three little rooms, somewhere inside a hedge.');
  I({ id: 'twbox', name: 'a beetle box', carried: true, ability: 'twobeetles', does: 'sometimes catch two gloaming beetles at once', color: '#9ab8ff', meta: A('carried', String.raw`
    .-------.
   /_______/|
   |  o o  ||
   | [===] ||
   |_______|/`), desc: 'A box with a small brass door in it and a bed inside, made up. Now and then a second beetle follows the first one in to see.' });
  I({ id: CRATE, name: 'a crate off the barrow', plural: 'crates off the barrow', color: '#c09860', use: () => { G.take(CRATE, 1); G.give('twcutting', 2); G.give('twsilk', 2); G.ui.toast('Two cuttings and two skeins of silk, packed in straw.'); }, meta: A('ingredients', String.raw`
   .________.
   |\______/|
   | |    | |
   | | ?! | |
   |/______\|`), desc: 'It says TURNIPS on the side. (use it to open it)' });
  I({ id: 'twdeed', name: 'the deed to number nine', carried: true, stats: { hp: 20 }, color: '#e8d8a0', meta: A('carried', String.raw`
    ._______.
    | No. 9 |
    | ===== |
    |  == ( )
    '------'`), desc: 'The deed to a very small house in the wall of the long log. You\'d have to be the size of a beetle to live in it, but it\'s yours, and there\'s no rent. (max hp +20)' });
  // what code gives out of sight (tools/loop-check.js)
  G.registerFlow({ id: 'a crate opened', in: [CRATE], out: ['twcutting', 'twsilk'] }); G.registerFlow({ id: 'the roof finished', in: ['nagascale'], out: ['twdeed'], once: true });
  G.registerShop({ id: 'tolliver', who: 'Tolliver Pye', art: arts.tolliver, greet: () => G.pick(['All of this is mine. I\'m saying so because you were about to ask.', 'I didn\'t find them and I didn\'t borrow them. That\'s two things you can stop wondering about.', 'Three lots, and they\'re gone when they\'re gone. Tansy still owes me for the last three, from before the door.']), poor: 'You\'re a bit light. I don\'t lend. I lent Junior a cork once.', thanks: () => G.pick(['Sold. If anybody asks, you\'ve always had it.', 'That\'s yours now, and it was mine before that, and that\'s as far back as it goes.']),
    items: Object.keys(LOTS).map((id) => ({ id, price: LOTS[id] * M1, if: () => lots().includes(id) })).concat({ id: CRATE, cost: TWL.makeCost('crate'), if: () => lots().includes(CRATE) }) });
  let ratT = 0;
  G.on('step', (z, x, y) => { if (!G.hasAbility('rattle') || z.t - ratT < 6 && z.t > ratT) return; const s = z.entities.find((e) => (e.secret || e.small) && !e.found && !e.open && Math.hypot(e.x - x, (e.y - y) * W.CELL_ASPECT) < W.S(8) && Math.hypot(e.x - x, (e.y - y) * W.CELL_ASPECT) > 3); if (s) { ratT = z.t; z.float(x, y, 'rattle', '#d0d8e0', 0.9); W.logOnce('tin:' + z.id, 'Something loose rattles in the tin.', 'c-acc'); } });

  // ---------------------------------------------------------------- the shops
  const D = () => TWL.gear.DYES, dyesLeft = () => Object.keys(D()).filter((id) => !G.has(id));
  const make = (id, when) => ({ id, once: true, verb: 'have made', if: when, cost: TWL.makeCost(id), onBuy: () => sewn(id) });
  G.registerShop({ id: 'tansy', who: 'Aunt Tansy', art: arts.tansy, greet: () => G.pick(['Mind the pins. Was it Edwin who frightened you, by the lamp? He\'s not a bad boy. He\'s just never been told no.', 'You\'ve lost weight, or else that\'s blood. Come here to the light.', 'Our Pearl had the big room in the corner of the maze. I hear that was you. Well, she never did give me my good scissors back.', 'I can do you anything as long as it\'s silk, scales or hedge. I don\'t do buttons. Six of my feet stick to buttons.']), poor: 'I\'d need all of it before I start, dear. I\'ve been caught like that before, by a wasp.',
    thanks: 'There. Turn round. Oh, you look like somebody.', items: [
      make('nagalegs'), make('nagashield'), make('nagafang', () => G.has('nagavenom') || !!(G.state.everHad || {}).nagavenom), make('twline'), make('twhedgecoat'), ...TWL.gradeStock('nagacoat', 'nagalegs', 'nagashield'),
      { id: 'naglure', verb: 'have tied up', if: () => TWL.court && TWL.courtWhole() && !G.has('naglure') && !G.rematch.called('naga'), cost: () => window.REALM_TUNING.LURE(G.rematch.wins('naga')), line: 'I\'d rather not know what it\'s for. I\'ve put a bit of leaf in for them to look at. I hope they\'re not going far.' }] });
  function sewn(id) { const z = W.zone; if (!z || z.id !== 'tw_log') return; const a = SPOT.tansy, c = rgb(G.item(id).color || '#ffffff'), p = z.player; fx.add(z, { life: 1.6, layer: 'air', draw(pen, t) { const n = 26, off = Math.floor(t * 40); for (let j = 0; j < 3; j++) for (let i = 0; i <= n; i++) { const u = i / n, on = t < 1.1 ? (i + off + j * 5) % 7 < 3 : u > (t - 1.1) * 2; if (on) pen.put(a.x + (p.x - a.x) * u + Math.sin(u * 6 + j * 2 + t * 9) * 2 * (1 - Math.min(1, t)), a.y + 1 + (p.y - a.y - 1) * u, '─~-'[j], fx.fade(c, 0.6 + 0.4 * Math.sin(i + t * 20))); } } }); RFX.later(z, 1.15, () => RFX.done(z, p.x, p.y, G.item(id).color || '#ffffff')); }
  TWL.bottles = () => ['twsmall', 'twkin'].concat(flag('twHotfootSold') ? ['twhotfoot'] : []);
  const bottle = (id, items) => { const on = () => TWL.bottles().includes(id); return [{ id, verb: 'have made up', if: on, cost: { fireflies: P.bottle, items } }, { service: true, key: id + '_ready', verb: 'buy', if: on, name: () => G.item(id).name + ', ready made', desc: () => G.item(id).desc, cost: { fireflies: P.bottleReady[0], items: { gloambeetle: P.bottleReady[1] } }, onBuy: () => G.give(id, 1) }]; };
  G.registerShop({ id: 'junior', who: 'Junior', art: arts.junior, greet: () => G.pick(['Please do not lean on the counter. It has been levelled.', 'I shall need to know what to call you, for the label. You are not a young man or a young lady that I can see. I have put "Customer".', 'Somebody has moved the third bottle from the left. I have also made a note of who was here.', 'I am sixty. Everybody else my age has turned into a beetle, and they have no conversation at all.']), poor: 'That is not the price. The price is on the label, and I wrote the label.', thanks: () => G.pick(['Keep it upright.', 'The lid goes on that way round, please.', 'It is to be taken all at once or not at all.']),
    items: [...bottle('twsmall', { twcutting: 1 }), ...bottle('twkin', { twsilk: 1 }), ...bottle('twhotfoot', { twcutting: 1, twsilk: 1 })] });
  // Clement: one cutting a visit, so nobody is ever stuck, and bedding for the maze's lantern posts
  G.registerShop({ id: 'clement', who: 'Clement Box', art: arts.clement, greet: 'I\'ve a few things under glass.', poor: 'You can\'t have it for that. I\'ve been a year bringing it on.', thanks: 'Water it when you get in, and don\'t let it stand in the wet.', items: [
    { id: 'twcutting', price: P.cutting, if: () => log().cutAt !== log().visits, onBuy: () => { log().cutAt = log().visits; }, line: 'That\'s the only one ready. There\'ll be another next time you\'re up.' },
    { service: true, key: 'bedding', once: true, verb: 'have done', if: () => TWL.wild.wakings() > 0, name: 'bedding for the maze\'s lantern posts', desc: 'He digs in round every post on the evening round that you\'ve lit. When a part of the maze is awake, each lit post in it has one more shoot near it.', price: P.bedding, onBuy: () => G.setFlag('twBedding'), line: 'I\'ll do it tonight, when Barnaby\'s gone to bed.' }] });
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
      '---------'`), desc: 'Oswin\'s felt slippers, with a crescent moon on the toes. The bones never once heard him coming.' });
  G.addStock('brannoch', G.upgradeStock('brannoch').concat(TWL.gradeStock('nagamattock', 'scalesword')).map((r) => Object.assign(r, { if: ((f) => () => met('brannoch1') && f())(r.if) })));

  // ---------------------------------------------------------------- talking to them
  const bye = { label: 'goodbye', esc: true, fn: () => {} }, idle = {};
  const line = (k, a) => { idle[k] = ((idle[k] == null ? Math.floor(Math.random() * a.length) : idle[k]) + 1) % a.length; return a[idle[k]]; };
  const first = (k, ls) => { const d = log(); d.said = d.said || {}; if (d.said[k]) return null; d.said[k] = 1; return ls; };
  const news = () => (log().four && first('four', ['There\'s a lady at number four tells me you\'ve taken seven of the grandchildren. She says it\'s very quiet. I said it always is.'])) || (log().tiles >= P.tilesAll && first('roof', ['Proof? Of what? Oh, the roof. It\'s dry! I\'ve had a bucket on that bench since I was a boy, and I don\'t know what to do with it now.'])) || (TWL.courtWhole && TWL.courtWhole() && first('court', ['They tell me the court\'s been put back the way it was, fountain and all. Mended by you and a ghost, Clement says. I think he said a ghost. He went rather red.'])) || (G.rematch.wins('naga') > 1 && first('again', ['It\'s dead AGAIN? You do know that once is the usual number?'])) || (met('oswin1') && first('oswin', ['There\'s a clerk come in and sat down, and he\'s counting us. I told him I\'m only the one. He wrote it down.']));
  const PEOPLE = {
    thole() {
      G.meet('thole'); G.discover('n_thole'); const t = T.thole, open = first('hello', ['Come in, come in, and shut the... no, leave it. I\'ve had it shut for years. Let\'s have it open.', 'Barnaby Thole. I do the door. The snake came one evening and ate two hundred of the beetles off the step, and I got the rest of us in and the bolts across, and that was that. Then the beetles who\'d been out for the day came home, and I couldn\'t let them in, because every one of them sounded like a snake to me.', 'You\'ll have to speak up. It\'s all "ssss" at my age.']);
      const n = open || news(); G.ui.dialog((n || [line('thole', ['Yes, thank you, and how\'s yours?', 'If you\'re looking for the crown, keep walking until it stops being a street.', 'Late? No, you\'re all right. It\'s been evening for a good while now.', 'I\'ve counted forty in through the door since tea. I think they were all the same one.'])]).map(t), askFor('thole').concat([
        { label: 'ask who lives here', fn: () => G.ui.dialog(['Who gives beer? That would be Junior, in the barrel, on your right as you go up. He does it by the thimble, and you\'re not to call him a grub.', 'Tansy sews, on the left, opposite. She\'ll measure you whether you want it or not. Mr Box does the garden, only there\'s been no garden, so he stands about up at the crown and looks at it.', 'And Pye\'s the one with the barrow. If you\'re missing anything, it\'s in the barrow.', raced() ? 'They\'re all about again, now they\'ve heard the racing\'s on.' : 'They\'ve got their shutters down. They\'ll want to hear a bit of noise before they believe it. There used to be racing, in the Gallery, and Pye has got the key.'].map(t)) }, bye]));
    },
    tolliver() {
      G.meet('tolliver'); G.discover('n_tolliver'); const t = T.tolliver, hi = first('pye', ['That\'s my barrow. I\'ve had it for years. I only mention it.', 'Tolliver Pye. And you\'re the one who did for the snake. There\'s people in here who owe me money from before that door was shut, and now they\'ll have to go out and earn it, so I\'m obliged to you.']);
      G.ui.dialog((hi || [line('pye', ['Junior\'s three and six behind on a cork. I\'ve got it all written down.', 'You\'ll have heard there was a spoon missing. I heard that too.', 'Come to look, or come to look and then ask questions?'])]).map(t), askFor('tolliver').concat(met('tolliver1') ? [{ label: 'look in the barrow', cls: 'ffbtn', fn: () => G.openShop('tolliver') }, { label: 'ask about the racing', fn: () => (TWL.race && TWL.race.ask ? TWL.race.ask(W.zone) : 0) }] : [], bye));
    },
    tansy() {
      const t = T.tansy; if (!raced()) { W.logOnce('tansy:shut', 'Something behind the shutter goes "tsk" and moves back from the gap.', 'muted'); return; } G.meet('tansy'); G.discover('n_tansy');
      if (isOpen('tansy')) { const w = askFor('tansy'), n = G.zoneData('tw_pk_edwin').seen && first('edwin', ['You\'ve been in his room. I hope he\'d made the bed.', 'Is the fly still there? I knitted that. He says he doesn\'t have it any more.']); return G.ui.dialog(n ? n.map(t) : [t(line('tansy', ['Come in out of that evening. What are we doing?', 'You\'ve a thread loose at the back there. Stand still.', 'Edwin sends his regards. He didn\'t, but he should have.']))], [{ label: 'see what she makes', cls: 'ffbtn', fn: () => G.openShop('tansy') }].concat(w, bye)); }
      G.ui.dialog((first('tansy', ['I heard the racing. I thought, well, if Barnaby Thole\'s got the door open then I\'d better get dressed.', 'I\'m Tansy. Everybody says Aunt. You\'ll have met my family, out in the hedge, and I\'m sorry. They were brought up in a hedge.']) || ['Two skeins, dear, and I\'ll have these shutters up.']).map(t), askFor('tansy').concat(bye));
    },
    junior() {
      const t = T.junior; if (!raced()) { W.logOnce('junior:shut', '"We are closed," says somebody behind the shutter. "It says so on the shutter."', 'muted'); return; } G.meet('junior'); G.discover('n_junior');
      if (isOpen('junior')) return G.ui.dialog([t(line('junior', ['Yes. One at a time. You are one. Very well.', 'You have not brought the last bottle back. I have made a note of it.', 'Wipe your feet. I know there is no mat. There will be a mat.']))], [{ label: 'see what\'s on the shelf', cls: 'ffbtn', fn: () => G.openShop('junior') }].concat(askFor('junior'), bye));
      G.ui.dialog((first('junior', ['There is a queue. You are it. One moment.', nar('He turns a bottle until its label faces the front, and then turns it a very small amount back.'), 'I am called Junior. My father was also called Junior. I put things up in bottles, correctly.']) || ['We are still closed.']).map((x) => (typeof x === 'string' ? t(x) : x)), askFor('junior').concat(bye));
    },
    clement() {
      G.meet('clement'); G.discover('n_clement'); const t = T.clement, hi = first('clement', ['You came through my maze. I saw what you did to the box in the second walk. It\'ll take me a month to get the shape back.', 'Clement Box. I planted it. I did the grafting on this crown as well, when there was something on it.']), court = TWL.courtWhole && TWL.courtWhole() && first('ccourt', ['I went and stood in it for an hour. I\'d forgotten that the third column\'s a foot shorter than the rest. I did that. I was twenty-two.']);
      const lawn = !court && G.zoneData('tw_pk_you').seen && first('lawn', ['Ah. You\'ve found that. I needed somebody to practise on, and you\'re the only one who comes by.', 'I couldn\'t get the nose right. Turn to the left a minute.']);
      G.ui.dialog((hi || court || lawn || [line('clement', ['There\'s a yew by the web that was a swan when I last did it. I don\'t know what it is now.', 'You want to cut the top of a hedge last. People do the top first because they can see it.', 'Stand back a bit. You\'ve got your elbow in the quince.', 'I was out till all hours. I mean I was up. I was up here, till all hours.'])]).map(t), askFor('clement').concat(met('clement1') ? [{ label: 'graft something on to the crown', cls: 'ffbtn', fn: () => TWL.crown.open() }, { label: 'see what he has to spare', fn: () => G.openShop('clement') }, { label: 'ask what cuttings do', fn: () => G.ui.dialog(['You set one in the end of a bough and it takes, and some of it goes into you by way of the hand. My father grafted a willow, and he could jump a gate until he was ninety.', 'The top bough\'s for the arm, the middle one\'s for your lamp, and the bottom one\'s for the leg. I can prune one back if you change your mind, but it\'s hard on the tree, so it costs.'].map(t)) }] : [], bye));
    },
    oswin() { G.ui.dialog([{ who: 'Oswin', text: line('oswinlog', ['A hundred and eleven. A hundred and twelve. That one\'s moved. Start again.', 'They\'ve little doors, did you see? With numbers on. I never thought to ask what number they lived at.', 'I came out by my own back gate and it only took four turnings. I\'d like it put down somewhere that I wasn\'t lost.', 'Mr Thole and I have had a very long talk. I believe it was about herrings.']) }], [{ label: 'trade', fn: () => G.openShop('oswin') }, bye]); },
  };
  // people who live somewhere else already have a talk of their own: what they want goes in front of it
  const HOME = { brannoch: ['Brannoch the smith', '...'], dree: ['Dree', 'Careful. You\'re rocking it.'], mayor: ['Mayor Ambrose Toll', 'Ah! Citizen! Just the citizen!'], tw_oswin: ['Oswin', 'Yes? I\'ve nearly finished this page.', 'oswin'], tw_marjoram: ['Marjoram', 'Hello. I\'m turning my head round. You can start without me.', 'marjoram'] };
  const wrap = (e) => { const h = e && HOME[e.id]; if (!h || e.asked || !e.talk) return; e.asked = true; const own = e.talk; e.talk = (...a) => { const c = askFor(h[2] || e.id); if (!c.length) return own(...a); G.ui.dialog([{ who: h[0], text: h[1] }], c.concat({ label: 'talk', fn: () => own(...a) }, { label: 'goodbye', esc: true, fn: () => {} })); }; };
  G.on('zone', (id, z) => { if (id !== 'tw_log') for (const e of z.entities) wrap(e); if (id === 'village') hedgeIn(z); if (id === 'tw_tortoise' || z.find('tw_marjoram')) hatOn(z); });
  function hatOn(z) { const m = z.find('tw_marjoram'); if (!m || !met('marjoram1')) return; fx.add(z, { life: 1e9, still: true, layer: 'air', draw(pen) { const c = rgb('#e0c878'); [['.--.', 1], ['=======', 2]].forEach(([s, r]) => Array.from(s).forEach((g, i) => pen.put(m.x - 13 + i + (r === 1 ? 1.5 : 0), m.y - 5 + r, g, c))); } }); }
  // the mayor's hedge
  const HED = [[' ,;, ', ' ;%; ', ' ;%; '], ['  ,%%, ', '  (%%) ', ' /;%%;\\', '  ;%%; ', '  ;;;; '], ['     ,^^^,     ', '    (%%o o)    ', '     \\%%V/     ', '   .-%%%\'-.    ', '  (%%%%%%%%).  ', ' (%%%%%%%%%%%) ', '  \'%%%%%%%%%\'  ']];
  function hedgeIn(z) { const n = villageHedge(); if (!n) return; const s = HED[n - 1], m = z.find('mayor'); if (!m) return; const w = s[0].length; for (let r = 6; r < 26; r++) for (const [i, j] of [[-r, 0], [r, 0], [-r, 3], [r, 3], [-r, -3], [r, -3]]) { const x = m.x + i, y = m.y + j; let ok = true; for (let b = -s.length - 1; b <= 1 && ok; b++) for (let a = -(w >> 1) - 1; a <= (w >> 1) + 1 && ok; a++) if (!z.inside(x + a, y + b) || z.blocked(x + a, y + b)) ok = false; if (!ok) continue;
    z.spawn({ kind: 'thing', id: 'tw_mayorhedge', x, y, solid: true, glyph: '%', color: '#6ab868', sprite: s, spriteAnchor: { x: w >> 1, y: s.length - 1 }, footprint: true, name: n > 2 ? 'the mayor, in hedge' : 'a hedge of the mayor', desc: ['A hedge about as high as your knee, clipped to look like the mayor. The sash is very good.', 'A hedge the height of the mayor, in the shape of the mayor. A bird has moved into the hat.', 'A hedge as big as a house. It has a crest and a great many coils, and Clement has given it the mayor\'s sash, to be polite.'][n - 1], light: { radius: 3 + n, color: '#ffd890', intensity: 0.8 } }); return; } console.log('[log] no room for the mayor\'s hedge'); }
  G.on('want', (id) => { const z = W.zone; if (/^mayor/.test(id) && z && z.id === 'village') { const o = z.find('tw_mayorhedge'); if (o) z.remove(o); hedgeIn(z); const e = z.find('tw_mayorhedge'); if (e) { fx.bits(z, e.x, e.y - 2, { n: 40, glyphs: ',;\'%', colors: ['#8ae070', '#5ab050'], speed: 34, life: 1, up: 8 }); RFX.light(z, e.x, e.y, '#ffe0a0', 20, 2); } } if (id === 'marjoram1' && z) hatOn(z); });

  // ---------------------------------------------------------------- notes, cast
  const N = (id, title, text) => G.registerNote({ id, cat: 'people', title, text });
  N('n_thole', 'Barnaby Thole', 'The doorkeeper of the long log, a woodlouse. He shut the door when the naga came. He\'s deaf, but he usually gets nearly the right end of it.');
  N('n_tansy', 'Aunt Tansy', 'A hedge spider who sews. She needs hedge silk, and will make things out of silk, scales and cuttings. The spiders in the maze are all relations of hers.');
  N('n_junior', 'Junior', 'A beetle grub in a barrel, sixty years old, who has decided against being a beetle. He puts up potions. A bottle costs much less if I bring what goes in it.');
  N('n_clement', 'Clement Box', 'The gardener of the hedge maze. He grafts cuttings on to the dead crown of the log. He slips out at night to clip the maze, and Thole isn\'t to know.');
  N('n_tolliver', 'Tolliver Pye', 'A magpie with a barrow. He has three odd things to sell at a time, and changes them after a race or after I\'ve woken the maze. He runs the racing in the Gallery.');
  [['thole', 'Barnaby Thole', 'doorkeeper', 'He has left it open.', 49], ['tansy', 'Aunt Tansy', 'dressmaker', 'Edwin has been told no.', 50], ['junior', 'Junior', 'bottles, correctly labelled', 'There is a mat now.', 51], ['clement', 'Clement Box', 'gardener', 'He has asked for his mug back.', 52], ['tolliver', 'Tolliver Pye', 'dealer', 'He\'d like it known that he paid for it.', 53]].forEach(([id, name, role, l, order]) => G.registerCast({ id, name, role, line: l, order }));
  TWL.people = { PEOPLE, SPOT, lots, LOTS, met, board, ladder, villageHedge, BOARD };
})();
