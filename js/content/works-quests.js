// The quest book's quests: what each asks for, why, and what it pays (docs/wiki/73-works-quests.md). Rules and words only, no drawing
// (works-book.js draws it) and no `G`, so tools/works-hall-model.js can run them. Built after the quest books of Minecraft modpacks
// (owner, 2026-12-26: "guides you thru the progression (plus why you do stuff), provides small reward incentives").
//
// A quest: { id, ch: chapter, x, y: its place on the board, icon, title, after: [quests that show it], goal: words, at(h) -> how far,
//   of: how much (1), why: one or two sentences, gives: {candles: half minutes of the works' best, sand, brass, ..., level: a free level},
//   pick: [gives, ...] to choose one from, order: an order's id (then the order pays, and `goal`, `at` and `gives` aren't needed) }
// A quest ticks itself off anywhere, whatever order things are done in. `after` only says what the board shows by name.
// State: h.quests = { id: 1 (done, reward waiting) | 2 (done with) }.
(function (root) {
  const H = root.HALL_CORE, T = root.HALL_TUNING, Q = [], WQ = root.WORKS_QUESTS = { Q };
  // chapter: [id, name, is it open]
  WQ.CH = [['wax', 'wax', () => true], ['glass', 'glass', (h) => !!h.two], ['iron', 'iron', (h) => !!h.three], ['night', 'night', (h) => !!h.four], ['round', 'the round', (h) => !!h.five]];
  const n = (t) => (h) => H.count(h, t), post = (k) => (h) => (h.posts[k] ? 1 : 0), flag = (k) => (h) => ((h.flags || {})[k] ? 1 : 0), is = (f) => (h) => (f(h) ? 1 : 0);
  const top = (h) => Object.values(h.tiles).reduce((m, t) => Math.max(m, t.lv || 0), 0), dark = (h) => { const D = H.darks(h); return D.size.reduce((m, s, k) => (D.cups[k] ? Math.max(m, s) : m), 0); };
  const run = (h) => { const P = H.piped(h); return Object.keys(h.tiles).reduce((m, i) => (h.tiles[i].t === 'forge' && P.run ? Math.max(m, P.run[i] || 0) : m), 0); };
  const ch = (id, L) => { for (const q of L) Q.push(Object.assign({ ch: id, of: 1, after: [] }, q)); };

  ch('wax', [
    { id: 'bed', x: 0, y: 1, icon: 'n', title: 'A glowcap bed', goal: 'a bed on the floor', at: n('bed'), why: 'It grows glowcaps, and hives eat them.', gives: { candles: 0.5 } },
    { id: 'hive', x: 1, y: 1, icon: '∷', title: 'A hive', after: ['bed'], goal: 'a hive on the floor', at: n('hive'), why: 'Two glowcaps make one wax. A bed grows 40% more with a hive beside it.', gives: { candles: 0.5 } },
    { id: 'bench', x: 2, y: 1, icon: 'i', title: 'A chandler\'s bench', after: ['hive'], goal: 'a bench on the floor', at: n('bench'), why: 'Wax goes in and candles come out. Walk into it again to load it with wicks. A bench beside a pillar makes 50% more.', gives: { candles: 1 } },
    { id: 'pell', x: 3, y: 1, icon: '☻', title: 'Pell', after: ['bench'], order: 'pell' },
    { id: 'mayor', x: 4, y: 1, icon: '☻', title: 'An illumination', after: ['pell'], order: 'mayor' },
    { id: 'square1', x: 5, y: 1, icon: '♦', title: 'The north side', after: ['mayor'], order: 'square1' },
    { id: 'ida', x: 6, y: 1, icon: '☻', title: 'Ida\'s queen', after: ['square1'], order: 'ida' },
    { id: 'square2', x: 7, y: 1, icon: '♦', title: 'The middle of the square', after: ['ida'], order: 'square2' },
    { id: 'square3', x: 8, y: 1, icon: '♦', title: 'The night market', after: ['square2'], order: 'square3' },
    { id: 'bay', x: 3, y: 0, icon: '□', title: 'More floor', after: ['bench'], goal: 'the bay to the east, lit', at: is((h) => h.bays.b), why: 'It takes 80 candles to hang the lamps, and there\'s room for as many machines again.', gives: { sand: 20 } },
    { id: 'gourdon', x: 4, y: 0, icon: '☻', title: 'Gourdon\'s hive', after: ['pell'], order: 'gourdon' },
    { id: 'best100', x: 5, y: 2, icon: '↑', title: 'A hundred a minute', after: ['mayor'], goal: 'light a minute, kept up', at: (h) => h.best, of: 100, why: 'Ida sells whatever you don\'t use, so this is also what the works earns.', pick: [{ sand: 60 }, { brass: 15 }, { candles: 4 }] },
    { id: 'queen', x: 7, y: 0, icon: '♛', title: 'A place for the queen', after: ['ida'], goal: 'machines she\'s hurrying on', at: (h) => { const S = H.queenSees(h); return [...S].filter((i) => h.tiles[i] && H.makes(h.tiles[i]) && H.fit(h, i, h.tiles[i], null, S).alone).length; }, of: 3, why: 'She more than doubles a machine that stands alone, along her row and her column.', gives: { level: 1 } },
    { id: 'ida2', x: 9, y: 1, icon: '☻', title: 'Another queen', after: ['square3'], order: 'ida2' },
    { id: 'charm', x: 9, y: 0, icon: '¤', title: 'A thousand a minute', after: ['square3'], goal: 'light a minute, kept up', at: (h) => h.best, of: 1000, why: 'Each level from 4 on costs more than twice the candles of the one before, so sooner or later another machine is the cheaper way up.', gives: { level: 1 } },
    { id: 's1', x: 0, y: 3, icon: '║', title: 'The first sand post', goal: 'the post west of the hatch, lit', at: post('s1'), why: 'It sends sand up to the hall. A moulding bench gets two and a half times the light out of wax with sand in the mould.', gives: { sand: 30 } },
    { id: 'b1', x: 1, y: 3, icon: '║', title: 'The first brass post', after: ['s1'], goal: 'the post east of the hatch, lit', at: post('b1'), why: 'Machines need brass from level 6 on, and this sends it up to the hall.', gives: { brass: 10 } },
    { id: 'five', x: 2, y: 2, icon: '5', title: 'Level five', after: ['b1', 'bench'], goal: 'the highest level in the hall', at: top, of: 5, why: 'Level 5 doubles a machine, and most of them turn into one of two things, whichever you pick. Levels 10, 15 and 20 double it again.', pick: [{ brass: 15 }, { sand: 60 }, { candles: 3 }] },
    { id: 's2', x: 2, y: 3, icon: '║', title: 'The far sand post', after: ['b1'], goal: 'the far sand post, lit', at: post('s2'), why: 'It sends 80 sand a minute, and the first one sends 10.', gives: { sand: 100 } },
    { id: 'b2', x: 3, y: 3, icon: '║', title: 'The far brass post', after: ['s2'], goal: 'the far brass post, lit', at: post('b2'), why: 'Brass runs short once a few machines are past level 6. This sends 14 a minute, and the first one sends 2.', gives: { brass: 40 } },
    { id: 'turn', x: 4, y: 3, icon: '↑', title: 'Turned up', after: ['b2'], goal: 'a post turned up', at: is((h) => Object.values(h.posts).some((q) => q.max >= 1)), why: 'It sends twice as much and burns twice as much. You can turn it back down from the book.', gives: { brass: 30 } },
    { id: 's3', x: 5, y: 3, icon: '║', title: 'The settling tank', after: ['turn'], goal: 'the pump post, lit', at: post('s3'), why: 'The door by the far sand post looks nailed shut. Turn that post up to see it properly. The pump behind it doubles what all the other posts send.', gives: { level: 1 } },
    { id: 'took', x: 4, y: 2, icon: 'i', title: 'Candles to go', after: ['pell'], goal: 'candles taken from the shelf by the hatch', at: is((h) => h.took), why: 'Press C outside to set one down. A shadow standing near it can be hurt.', gives: { candles: 1 } },
  ]);
  ch('glass', [
    { id: 'c1', x: 0, y: 1, icon: '║', title: 'Charcoal', goal: 'the first charcoal post, lit', at: post('c1'), why: 'It\'s through the cellar north of the hatch. Pots burn charcoal to melt sand.', gives: { coal: 30 } },
    { id: 'pot', x: 1, y: 1, icon: '☻', title: 'Brannoch\'s bricks', after: ['c1'], order: 'pot' },
    { id: 'potup', x: 2, y: 1, icon: '▓', title: 'A glass pot', after: ['pot'], goal: 'a pot on the floor', at: n('pot'), why: 'It melts sand into glass. Wax melts too, so hives and benches beside it stop. Beds like the warmth.', gives: { sand: 100, coal: 30 } },
    { id: 'glazier', x: 3, y: 1, icon: '☻', title: 'Wen\'s lesson', after: ['potup'], order: 'glazier' },
    { id: 'glazup', x: 4, y: 1, icon: 'Å', title: 'A glazier\'s bench', after: ['glazier'], goal: 'a glazier on the floor', at: n('glazier'), why: 'Eight candles behind one glass make a lamp that\'s worth a hundred. The bench stops right beside a pot, and works twice as fast one square further out.', gives: { glass: 40 } },
    { id: 'bottle', x: 5, y: 1, icon: '☻', title: 'A bigger bottle', after: ['glazup'], order: 'bottle' },
    { id: 'beacon1', x: 6, y: 1, icon: '☻', title: 'A fire on the beach', after: ['bottle'], order: 'beacon1' },
    { id: 'beacon2', x: 7, y: 1, icon: '☻', title: 'The lighthouse', after: ['beacon1'], order: 'beacon2' },
    { id: 'beacon3', x: 8, y: 1, icon: '☻', title: 'A light that turns', after: ['beacon2'], order: 'beacon3' },
    { id: 'form', x: 3, y: 0, icon: '5', title: 'A better pot', after: ['potup'], goal: 'a pot at level 5', at: (h) => Object.values(h.tiles).reduce((m, t) => (t.t === 'pot' ? Math.max(m, t.lv) : m), 0), of: 5, why: 'You can choose between two fires. The big one makes twice as much glass, and the slow one only uses a third of the charcoal.', pick: [{ sand: 200 }, { coal: 80 }, { brass: 60 }] },
    { id: 'best5k', x: 5, y: 0, icon: '↑', title: 'Five thousand a minute', after: ['glazup'], goal: 'light a minute, kept up', at: (h) => h.best, of: 5000, why: 'Lamps are worth so much more than candles that one more pot can beat ten more benches.', gives: { level: 1 } },
    { id: 'islet', x: 8, y: 0, icon: '◇', title: 'Sea glass', after: ['beacon2'], goal: 'a big piece of coloured glass from the islet', at: is((h) => Object.keys(h.sea || {}).length), why: 'Dree rows people over. You get to keep it, and it colours whatever light it\'s put in.', gives: { glass: 80 } },
    { id: 'c2', x: 1, y: 3, icon: '║', title: 'The far charcoal post', after: ['c1'], goal: 'the far charcoal post, lit', at: post('c2'), why: 'It\'s across the gap. It sends 120 charcoal a minute, and the first one sends 20.', gives: { coal: 100 } },
    { id: 'c3', x: 2, y: 3, icon: '║', title: 'In the middle of the roots', after: ['c2'], goal: 'the bellows post, lit', at: post('c3'), why: 'Both charcoal posts send twice as much while it burns. Somebody lives there.', gives: { level: 1 } },
    { id: 'blow', x: 3, y: 3, icon: '~', title: 'A warm wind', after: ['c3'], goal: 'Bellows fed', at: is((h) => h.blowTill), why: 'For a hundred charcoal the whole hall works twice as fast for ten minutes. It\'s hungry again an hour after you feed it.', gives: { coal: 100 } },
  ]);
  ch('iron', [
    { id: 'gulp', x: 0, y: 1, icon: '≈', title: 'Something in the tap', goal: 'gas in the works\' pipe', at: is((h) => H.gas(h) > 0), why: 'The iron door in the waterworks won\'t open without it. Old Gulp has always had plenty.', gives: { candles: 1 } },
    { id: 'pipes', x: 1, y: 1, icon: '☻', title: 'Brannoch\'s pipe', after: ['gulp'], order: 'pipes' },
    { id: 'laid', x: 2, y: 1, icon: '═', title: 'On the gas', after: ['pipes'], goal: 'machines beside a joined pipe', at: (h) => H.piped(h).users, of: 2, why: 'Gas doubles a machine. The pipe starts at the brass cap in the west wall.', gives: { brass: 100 } },
    { id: 'e1', x: 3, y: 1, icon: '║', title: 'Ore', after: ['laid'], goal: 'the ore post, lit', at: post('e1'), why: 'It\'s in the old workings, past the four air doors. Lamps go out where the air is still.', gives: { coal: 200 } },
    { id: 'forge', x: 4, y: 1, icon: '☻', title: 'How to build a forge', after: ['e1'], order: 'forge' },
    { id: 'forgeup', x: 5, y: 1, icon: '█', title: 'A forge', after: ['forge'], goal: 'a forge working', at: (h) => Object.keys(h.tiles).filter((i) => h.tiles[i].t === 'forge' && !H.fit(h, i, h.tiles[i]).stop).length, why: 'It has to stand at the very end of a pipe.', gives: { ore: 60 } },
    { id: 'fitter', x: 6, y: 1, icon: '☻', title: 'The mayor\'s lamp', after: ['forgeup'], order: 'fitter' },
    { id: 'fitup', x: 7, y: 1, icon: 'Ω', title: 'A fitter\'s bench', after: ['fitter'], goal: 'a fitter on the floor', at: n('fitter'), why: 'It puts glass lamps on gas, and a gas lamp is worth ten times what went into it.', gives: { iron: 40 } },
    { id: 'long', x: 6, y: 0, icon: '═', title: 'A long pipe', after: ['forgeup'], goal: 'lengths of pipe behind a forge', at: run, of: 6, why: 'Every length makes the end hotter, and gets 40% more iron out of the same ore. Brannoch will make more pipe if you ask on the works page.', pick: [{ iron: 40 }, { ore: 150 }, { coal: 200 }] },
    { id: 'pairs', x: 7, y: 0, icon: '=', title: 'Two that get on', after: ['fitup'], goal: 'machines working as pairs', at: (h) => H.paired(h, 'forge', 'fitter'), of: 2, why: 'A street lamp bench and a covered one, side by side, each make lamps worth 50% more. A drop hammer and a gas hearth do the same for iron: one at the end of the long pipe, the other on a stub. The queen won\'t hurry a bench with another beside it.', pick: [{ iron: 80 }, { glass: 150 }, { coal: 300 }] },
    { id: 'best200k', x: 8, y: 0, icon: '↑', title: 'Two hundred thousand', after: ['fitup'], goal: 'light a minute, kept up', at: (h) => h.best, of: 200000, why: 'That\'s more light than the valley can use, which Old Wen has started to notice.', gives: { level: 1 } },
    { id: 'rooms', x: 4, y: 2, icon: '*', title: 'Yellow air', after: ['e1'], goal: 'rooms in the pillars burning', at: (h) => h.gasRooms || 0, of: 3, why: 'Each room gives gas for ' + T.GAS.room + ' more machines, and three of them lift the casting floor\'s gate. Lit while it\'s thin, the air goes on burning for good.', gives: { candles: 1 } },
    { id: 'bloom', x: 5, y: 2, icon: '●', title: 'The casting floor', after: ['rooms'], goal: 'the thing in the mould, dealt with', at: is((h) => h.bloom), why: 'The foreman left it in too long. What it has for a heart would do for a spring.', gives: { level: 1 } },
    { id: 'e2', x: 6, y: 2, icon: '║', title: 'The gas main', after: ['bloom'], goal: 'the casting floor\'s post, lit', at: post('e2'), why: 'It\'s gas for ' + T.GAS.cast + ' more machines, and twice the ore.', gives: { iron: 60 } },
    { id: 'winch', x: 7, y: 2, icon: '☻', title: 'The mine winch', after: ['fitter'], order: 'winch' },
    { id: 'spring', x: 8, y: 2, icon: '☻', title: 'A spring that won\'t snap', after: ['winch', 'bloom'], order: 'spring' },
    { id: 'saw', x: 9, y: 2, icon: '^', title: 'The lookout', after: ['spring'], goal: 'the peak, through the spyglass, after dark', at: flag('sawPeak'), why: 'The cage in the mine goes up now, and there\'s a spyglass at the top.', gives: { candles: 1 } },
    { id: 'evening', x: 9, y: 1, icon: '☻', title: 'One dark place', after: ['saw'], order: 'evening' },
    { id: 'evelit', x: 9, y: 0, icon: '☼', title: 'The evening lamp', after: ['evening'], goal: 'the lamp on the peak, lit', at: is((h) => h.eveLit), why: 'Somebody has to light it from up there, after dark.', gives: { level: 1 } },
  ]);
  ch('night', [
    { id: 'wen', x: 0, y: 1, icon: '☻', title: 'A letter from Old Wen', order: 'wen' },
    { id: 'jar', x: 1, y: 1, icon: 'U', title: 'The night store', after: ['wen'], goal: 'an empty jar from the counter', at: flag('jar'), why: 'It\'s behind the iron door past the brass galleries. Brannoch can copy a jar if there\'s one to look at.', gives: { candles: 1 } },
    { id: 'cupboard', x: 2, y: 1, icon: '☻', title: 'A cupboard with nothing in it', after: ['jar'], order: 'cupboard' },
    { id: 'cupup', x: 3, y: 1, icon: '│', title: 'A night cupboard', after: ['cupboard'], goal: 'a cupboard standing in the dark', at: (h) => Object.keys(h.tiles).filter((i) => h.tiles[i].t === 'cup' && !H.fit(h, i, h.tiles[i]).stop).length, why: 'It makes nights. A square is dark when nothing that glows stands on it or beside it.', gives: { iron: 80 } },
    { id: 'silup', x: 4, y: 1, icon: '░', title: 'A silverer', after: ['cupup'], goal: 'a silverer beside the dark', at: (h) => Object.keys(h.tiles).filter((i) => h.tiles[i].t === 'sil' && !H.fit(h, i, h.tiles[i]).stop).length, why: 'It puts a night behind a gas lamp, the way you\'d silver a mirror. The bigger the dark, the brighter the lamp.', gives: { night: 20 } },
    { id: 'shutters', x: 5, y: 1, icon: '☻', title: 'Shutters', after: ['silup'], order: 'shutters' },
    { id: 'hood', x: 6, y: 1, icon: '☻', title: 'A hood for the lighthouse', after: ['shutters'], order: 'hood' },
    { id: 'round', x: 7, y: 1, icon: '☻', title: 'All the little ones', after: ['hood', 'keeper'], order: 'round' },
    { id: 'quiet', x: 8, y: 1, icon: '☾', title: 'The quiet hour', after: ['round'], goal: 'the figure Old Wen can\'t make out, drawn', at: is((h) => h.figure), why: 'Put a night in a jar, uncork it out of doors, and look through Wen\'s telescope while every light is out.', gives: { level: 1 } },
    { id: 'pairs2', x: 4, y: 0, icon: '=', title: 'Pairs in the dark', after: ['silup'], goal: 'machines working as pairs', at: (h) => H.paired(h, 'cup', 'sil'), of: 4, why: 'A deep cupboard and a curtained one help each other in the same dark, and so do a mirror silverer and a black glass one on the edge of it.', gives: { level: 1 } },
    { id: 'dark10', x: 5, y: 0, icon: '☾', title: 'A big dark', after: ['silup'], goal: 'squares in one dark', at: dark, of: 10, why: 'A lamp gets 50% brighter for every square of it. The stars come out at ten.', pick: [{ night: 40 }, { iron: 200 }, { glass: 200 }] },
    { id: 'keeper', x: 2, y: 2, icon: '☻', title: 'Handing Wen\'s jar in', after: ['jar'], goal: 'Wen\'s night, stamped', at: is((h) => h.keeper), why: 'It\'s forty years late, and the Keeper is at the bottom of the store.', gives: { level: 1 } },
  ]);

  // section 5 (docs/wiki/72-works-twilight.md)
  const calls = (h) => (h.walk ? H.round(h).n : 0);
  ch('round', [
    { id: 'board', x: 0, y: 1, icon: '◎', title: 'Behind the coats', goal: 'the round board, hung up', at: is((h) => h.walk), why: 'It\'s beside the works door. There are hooks on it for lamps.', gives: { candles: 1 } },
    { id: 'call3', x: 1, y: 1, icon: '·', title: 'Room to walk', after: ['board'], goal: 'kinds of machine the round calls on', at: calls, of: 3, why: 'The beetles walk any empty, lit square they can get to from the walkway. Each kind of machine they pass adds 30% to the light.', gives: { night: 60 } },
    { id: 'call6', x: 2, y: 1, icon: '·', title: 'A better way round', after: ['call3'], goal: 'kinds of machine the round calls on', at: calls, of: 6, why: 'What counts is how many different kinds they pass. They\'ll go in at every gap along the walkway, so the machines needn\'t all be round the same one.', gives: { level: 1 } },
    { id: 'call9', x: 3, y: 1, icon: '☼', title: 'Everybody', after: ['call6'], goal: 'kinds of machine the round calls on', at: calls, of: 9, why: 'That\'s one of everything you know how to build, all beside the same path. A bigger dark and a longer walk want the same floor.', gives: { level: 1 } },
    { id: 'seeoff', x: 1, y: 2, icon: '☼', title: 'Out by six', after: ['board'], goal: 'the round, followed as far as it goes', at: flag('sawOff'), why: 'It leaves by the front door at six every evening.', pick: [{ night: 80 }, { iron: 300 }, { glass: 300 }] },
    { id: 'bright1', x: 2, y: 0, icon: '↑', title: 'Brighter', after: ['call3'], goal: 'light a minute, kept up', at: (h) => h.best, of: 50e6, why: 'Old Wen has started leaving the lid off the telescope on purpose.', gives: { candles: 1 } },
    { id: 'bright2', x: 3, y: 0, icon: '↑', title: 'Brighter than that', after: ['bright1'], goal: 'light a minute, kept up', at: (h) => h.best, of: 100e6, why: 'There are more lamps on the shelf now than there are beetles to carry them.', gives: { level: 1 } },
    { id: 'bright3', x: 4, y: 0, icon: '↑', title: 'Brighter still', after: ['bright2'], goal: 'light a minute, kept up', at: (h) => h.best, of: 200e6, why: 'Pell has started wearing a hat indoors, with a brim.', gives: { level: 1 } },
    // the wood's half (works-far.js, works-hedgehog.js, works-farshop.js)
    { id: 'farroad', x: 2, y: 2, icon: '.', title: 'Where they go', after: ['seeoff'], goal: 'the round, followed to the end of its road', at: (h) => ((h.far || {}).road ? 1 : 0), why: 'Old Wen\'s Hand points at the twilight wood, and that\'s the way the lamps were going.', gives: { level: 1 } },
    { id: 'farhog', x: 3, y: 2, icon: 'n', title: 'Something lying in the road', after: ['farroad'], goal: 'the way past it', at: (h) => ((h.far || {}).hog ? 1 : 0), why: 'It eats beetles. It won\'t cross a line of lights, but it does eat them, and its nose is the only part without any spines.', gives: { level: 1, candles: 2 } },
    { id: 'farlit', x: 4, y: 2, icon: '☼', title: 'The dark roof', after: ['farhog'], goal: 'the far workshop, lit', at: (h) => ((h.far || {}).shop ? 1 : 0), why: 'It\'s past the meadow, and the door isn\'t locked.', gives: { candles: 2 } },
    { id: 'twice3', x: 5, y: 1, icon: '=', title: 'Another of the same', after: ['farlit'], goal: 'kinds of machine called on twice', at: (h) => (h.walk ? H.round(h).twice : 0), of: 3, why: 'A second bed on the round\'s way used to add nothing. It adds 20% now, and more for every hook after the first in the far workshop.', gives: { night: 100 } },
    { id: 'twice6', x: 6, y: 1, icon: '=', title: 'Two of nearly everything', after: ['twice3'], goal: 'kinds of machine called on twice', at: (h) => (h.walk ? H.round(h).twice : 0), of: 6, why: 'The more places in the realm you\'ve finished with, the more room this deserves.', gives: { level: 1, night: 200 } },
    { id: 'thole', x: 5, y: 2, icon: '☻', title: 'A lamp for every step', after: ['farlit'], order: 'thole' },
    { id: 'corks', x: 6, y: 2, icon: '☻', title: 'To be sent upright', after: ['thole'], order: 'corks' },
  ]);

  const BY = WQ.BY = {}; for (const q of Q) { if (BY[q.id]) throw new Error('[quests] two called ' + q.id); BY[q.id] = q; }
  for (const q of Q) { for (const a of q.after) if (!BY[a] || BY[a].ch !== q.ch) throw new Error('[quests] ' + q.id + ' comes after ' + a); if (q.order && !T.ORDERS.some((o) => o.id === q.order)) throw new Error('[quests] no order ' + q.order); if (!q.order && !(q.gives || q.pick)) throw new Error('[quests] ' + q.id + ' pays nothing'); }
  for (const q of Q) for (const g of [q.gives].concat(q.pick || [])) if (g && g.level > 1) throw new Error('[quests] ' + q.id + ' gives ' + g.level + ' levels, and a reward raises one machine by one (WQ.claim)');
  for (const o of T.ORDERS) if (!Q.some((q) => q.order === o.id)) throw new Error('[quests] the order ' + o.id + ' isn\'t on the board');

  const open = (h, c) => WQ.CH.find((x) => x[0] === c)[2](h);
  WQ.open = open; WQ.of = (h, q) => (typeof q.of === 'function' ? q.of(h) : q.of); WQ.at = (h, q) => (q.order ? (h.orders[q.order] ? 1 : 0) : Math.min(WQ.of(h, q), Math.floor(q.at(h) || 0)));
  // 'done' (reward taken), 'ready' (reward waiting), 'open' (can be worked on), 'later' (an order nobody has sent yet, though what comes
  // before it is done), 'away' (an order told "not now"), 'hidden' (the board shows a ?)
  WQ.state = (h, q) => {
    const S = h.quests || {}, s = S[q.id]; if (s) return s === 2 ? 'done' : 'ready'; if (!open(h, q.ch)) return 'hidden';
    const shown = q.after.every((a) => S[a]); if (!q.order) return shown ? 'open' : 'hidden';
    const o = H.order(h); return h.sentAway.includes(q.order) ? 'away' : o && o.id === q.order ? 'open' : shown ? 'later' : 'hidden';
  };
  // tick off whatever is finished; returns the ones that have just been
  WQ.check = (h) => { if (h.held) return []; /* a machine in your hands has left a gap that may not be there in a minute */ const S = h.quests || (h.quests = {}), out = []; for (const q of Q) { if (S[q.id] || !open(h, q.ch)) continue; if (WQ.at(h, q) >= WQ.of(h, q)) { S[q.id] = q.order ? 2 : 1; out.push(q); } } return out; };
  // what it comes to now: half a minute of the best the works has made for each `candles`, and at least 10
  WQ.pays = (h, g) => { const o = Object.assign({}, g); if (g.candles) o.candles = Math.max(10 * g.candles, Math.round(g.candles * h.best / 2)); return o; };
  WQ.waiting = (h) => Q.filter((q) => (h.quests || {})[q.id] === 1);
  // take the reward. pick: which of `pick`; i: the machine a level goes to. More than the shelf holds is allowed, as it is for callers
  WQ.claim = (h, id, pick, i) => {
    const q = BY[id]; if (!q || (h.quests || {})[id] !== 1) return { ok: false, why: 'done' };
    const g = q.pick ? q.pick[pick] : q.gives; if (!g) return { ok: false, why: 'choose' };
    if (g.level) { const t = h.tiles[i]; if (!t || H.STOCK[t.t] || H.mustChoose(t)) return { ok: false, why: 'machine' }; t.lv++; }
    const p = WQ.pays(h, g); for (const k in p) if (k === 'candles') { h.light += p[k]; h.gift = (h.gift || 0) + p[k]; } else if (k !== 'level') h.goods[k] = (h.goods[k] || 0) + p[k];
    h.quests[id] = 2; return { ok: true, pays: p };
  };
  // the one the side panel names: the one being followed; or, in the newest chapter with something open, the first on the list. An order
  // that wants something nobody is sending yet gives way to the quest for sending it.
  const SOURCE = { sand: 's1', brass: 'b1', coal: 'c1', glass: 'potup', ore: 'e1', iron: 'forgeup', night: 'cupup', heart: 'bloom', sea: 'islet', keeper: 'keeper' };
  WQ.source = (h, o) => { const n = H.need(h, o); for (const k in SOURCE) if (n[k] && (k === 'heart' || k === 'keeper' ? !h[k] : k === 'sea' ? !Object.keys(h.sea || {}).length : (h.goods[k] || 0) < n[k]) && WQ.state(h, BY[SOURCE[k]]) === 'open') return BY[SOURCE[k]]; return null; };
  WQ.now = (h) => {
    const f = h.follow && BY[h.follow]; if (f && WQ.state(h, f) === 'open') return f;
    const o = H.order(h); if (o && !H.orderLacks(h, o)) return Q.find((q) => q.order === o.id);   // everything somebody asked for is on the shelf
    if (h.walk && WQ.state(h, BY.quiet) === 'open') return BY.quiet;   // the end of section 4: the board turns up just before it, and mustn't hide it
    for (const [c] of WQ.CH.slice().reverse()) { const q = Q.find((x) => x.ch === c && WQ.state(h, x) === 'open'); if (q) return (q.order && WQ.source(h, H.order(h))) || q; }
    return null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
