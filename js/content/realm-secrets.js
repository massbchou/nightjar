// WHAT IS BEHIND THE SMALL HOLES. docs/wiki/47-long-log.md 9. Beetle holes (kind `beetlehole`) in places you've already
// been: under the court's basin, one in each part of the maze, in the clerk's hall; and the front doors in the log's wall.
// Small beer gets you in (realm-brews.js), and it doesn't wear off while you're inside. In there everything is drawn at the
// size it is to a beetle. Each has one thing worth having, once. Saved in each room's own zoneData: { back, seen }.
(function () {
  const W = G.world, fx = W.fx, TWL = G.twilight, RFX = TWL.rfx, L = TWL.log, I = G.registerItem, rgb = W.rgb, small = () => G.buff('small') > 0;
  const HOLES = {}, MAZE = { b: 'tw_pk_lunch', n: 'tw_pk_edwin', s: 'tw_pk_you' }, NAMES = { b: 'where the bulbs are', n: 'where the nests are', s: 'where the shears were' };
  G.registerEntityKind('beetlehole', { layer: 2, remember: true, verb: () => (small() ? 'go in' : 'look'), defaults: { solid: true, opaque: false, glyph: '∩', color: '#d8a860', name: 'a beetle hole', desc: 'A round hole about as wide as your thumb, low down, and swept clean round the edge.' },
    onBump(e, z) {
      const d = G.zoneData(e.to); if (!d.found) { d.found = true; e.found = true; }
      if (z.find('tw_naga')) return W.logOnce('hole:naga', 'You can\'t crawl in there with the naga watching.', 'muted');
      if (!small()) return W.logOnce('hole:' + e.to, 'The hole is about as wide as your thumb, and there\'s a light on inside.', 'c-acc');
      d.back = { zone: z.id, x: z.player.x, y: z.player.y }; console.log('[secrets] into', e.to, 'from', z.id); W.goto(e.to, HOLES[e.to].in.x, HOLES[e.to].in.y);
    } });
  const out = (z) => { const b = z.data.back || { zone: 'tw_log', x: L.LOG_IN.x, y: L.LOG_IN.y }; W.goto(b.zone, b.x, b.y); };
  G.on('tick', () => { const z = W.zone, b = G.state.buffs && G.state.buffs.small; if (z && HOLES[z.id] && b) b.left += 1; });   // it doesn't wear off in here

  // a room: walls, a lit floor, and big things standing about in it
  const foot = (s) => { const r = s[s.length - 1], m = Math.max(...s.map((q) => q.length)) >> 1; for (let d = 0; ; d++) for (const x of [m - d, m + d]) if (r[x] && r[x] !== ' ') return x; };   // the anchor's own glyph shows through a gap in the drawing
  const thing = (id, x, y, sprite, color, name, desc, o) => Object.assign({ kind: 'thing', id, x, y, solid: true, glyph: sprite[sprite.length - 1][foot(sprite)], sprite, spriteAnchor: { x: foot(sprite), y: sprite.length - 1 }, footprint: true, color, name, desc, verb: (o && o.verb) || 'look', onBump: (o && o.onBump) || ((e) => G.ui.say(name, typeof desc === 'function' ? desc() : desc)) }, o || {});
  const once = (id, x, y, sprite, color, name, desc, text, items, after) => thing(id, x, y, sprite, color, name, desc, { verb: (e) => (G.zoneData(W.zone.id).got ? 'look' : 'take it'), onBump(e, z) { if (z.data.got) return G.ui.say(name, after || 'You\'ve already taken what was in it.'); z.data.got = true; W.log(text, 'c-good'); RFX.done(z, z.player.x, z.player.y, color); for (const [i, q] of items) G.give(i, q); console.log('[secrets] took', items.join(' '), 'in', z.id); } });
  function room(id, o) {
    const w = o.w || 78, h = 27, cy = 14, K = G.mapkit.grid(w, h, 'X', o.seed || 7), rx = w / 2 - 4, ry = 10.5;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const u = Math.pow(Math.abs(x - w / 2) / rx, 3.2) + Math.pow(Math.abs(y - cy) / ry, 3.2); if (u < 1) K.set(x, y, '.'); else if (u < 1.35) K.set(x, y, 'v'); }
    for (let x = 1; x < 8; x++) for (let y = cy - 1; y <= cy + 1; y++) K.set(x, y, '.'); for (let x = 1; x < 6; x++) { K.set(x, cy - 2, 'v'); K.set(x, cy + 2, 'v'); } for (let y = cy - 1; y <= cy + 1; y++) K.set(1, y, 'D'); if (o.floor) o.floor(K, w, cy);
    HOLES[id] = { in: { x: 4, y: cy } };
    G.registerZone(Object.assign({ id, name: o.name, scale: 3, map: K.rows(), spawn: { x: 4, y: cy }, entries: { hole: { x: 4, y: cy } }, noMap: true, legend: Object.assign({
      X: { tile: '#', glyph: ' ', color: ['#000000'], name: 'the dark', desc: 'The dark is solid here.' }, v: Object.assign({ tile: '#', glyph: '▒' }, o.wall), '.': Object.assign({ tile: '_', glyphs: '·. ·' }, o.ground), D: { tile: ':', glyph: '∙', color: ['#e8d0a0'], name: 'the way out', desc: 'The hole you came in by.', onStep: out } }, o.legend || {}),
    entities: o.things, respawn: { zone: 'tw_log', x: L.LOG_IN.x, y: L.LOG_IN.y }, onEnter(z) { if (!z.data.seen) { z.data.seen = true; W.log(o.hello, 'c-acc'); G.discover('n_twholes'); G.emit('secret', id); } if (o.enter) o.enter(z); }, onFrame() {} }, TWL.LIGHT, { ambient: 0.75, ambientColor: o.light }));
  }

  // ---------------------------------------------------------------- under the court's basin
  const ABC = { A: [' _ ', '|_|', '| |'], B: [' _ ', '|_)', '|_)'], C: [' _ ', '|  ', '|_ '], D: [' _ ', '| \\', '|_/'], E: [' _ ', '|_ ', '|_ '], F: [' _ ', '|_ ', '|  '], G: [' _ ', '| _', '|_|'], H: ['   ', '|_|', '| |'], I: [' ', '|', '|'], J: ['   ', '  |', '|_|'], K: ['   ', '|/ ', '|\\ '], L: ['  ', '| ', '|~'] };
  const abc = (s) => [0, 1, 2].map((r) => Array.from(s).map((c) => ABC[c][r]).join(' '));
  const SHELF = [['.-----------------.', '|(o) U 8 (%) U (o)|', '|=================|', '| U (&) o 8 U (o) |', '|=================|'], ['.-----------------.', '| 8 (o) & U (o) 8 |', '|=================|', '|(%) o U (o) 8  U |', '|=================|']];
  room('tw_pk_larder', { name: 'the larder', seed: 21, w: 92, light: '#a8c8c0', hello: 'You\'re in a larder. Everything in it has a label, and none of the labels are words.',
    wall: { color: ['#5e7a72', '#54706a', '#688880'], bg: ['#14201e'], name: 'cold stone', desc: 'Stone, wet on this side. The basin is just behind it.' }, ground: { color: ['#5a7068', '#506660'], bg: ['#101816', '#121b18'], name: 'a stone floor', desc: 'A stone floor, wet in the middle.' },
    legend: { g: { tile: '_', glyph: '~', color: ['#8ab0a0', '#7aa090'], bg: ['#1c2a26'], name: 'a groove', desc: 'A groove worn round and round in the floor, by a long tail that has been curled up here a lot.' } },
    floor(K, w, cy) { for (let a = 0; a < 19; a += 0.02) { const r = 2 + a * 0.75, x = Math.round(50 + Math.cos(a) * r * 1.15), y = Math.round(cy + 1 + Math.sin(a) * r / 2.3); if (K.get(x, y) === '.') K.set(x, y, 'g'); } },
    things: [thing('ld_shelf1', 24, 8, SHELF[0], '#b8a888', 'a shelf of jars', 'These are mostly pickled mushrooms. The labels are very good drawings of what\'s inside.'), thing('ld_shelf2', 47, 8, SHELF[1], '#b8a888', 'a shelf of jars', 'This looks like jam. One jar\'s label has a drawing of a knight, crossed out, and a drawing of a plum underneath.'),
      thing('ld_wall', 50, 22, abc('ABCDEFGHIJKL'), '#90d8b0', 'writing on the wall', 'Letters scratched in the plaster, each as tall as you are at this size. The naga had to hold the nail with its tail, and there\'s a whole row of As before the first good one. It has got as far as L.'),
      once('ld_case', 74, 10, ['.---------------.', '|(") (") (") (")|', '|---------------|', '|(") (") (") (")|', '\'---------------\''], '#8aa8ff', 'a glass case', 'A glass case with eight gloaming beetles asleep in it, each on its own bit of moss.', 'You lift the lid of the case and tip eight sleepy beetles into your satchel.', [['gloambeetle', 8]], 'The case is empty, but there are eight dents in the moss.'),
      thing('ld_book', 28, 17, [' ____ ____ ', '/ Aa  |~~~ \\', '| Aa  |~~~ |', '\\_____|____/'], '#f0e0a8', 'a copybook', 'A copybook, open on the floor.', { when: () => !G.has('nagaword'), verb: 'take it', onBump(e, z) { z.remove(e); RFX.done(z, e.x, e.y, '#f0e0a8'); G.give('nagaword', 1); W.log('You roll up the copybook and put it under your arm.', 'c-good'); } })] });
  G.ABILITIES.sparkback = 'sparks you cast come back off walls, twice (js/world/engine.js projectile `bounces`; the naga\'s copybook)';
  I({ id: 'nagaword', name: 'the naga\'s copybook', carried: true, ability: 'sparkback', does: 'throw sparks that come back off walls, twice', color: '#b0e8c0', meta: { cat: 'carried', art: String.raw`   ____ ____
  / A A |A A \
 |  B b | s s |
 |  c C |  S  |
 | ~~~~ | sss |
  \_____|____/` }, desc: 'The naga has been learning to write. After the letters there are pages of sparks, with arrows showing how they come back when you spit them at a wall.' });

  // ---------------------------------------------------------------- three in the maze
  const HEDGE = { color: ['#4a7a58', '#427050', '#548862'], bg: ['#12201a'], name: 'the inside of a hedge', desc: 'Twigs like tree trunks, and leaves bigger than you are.' }, EARTH = { color: ['#6a6248', '#5e583e'], bg: ['#161610', '#181812'], name: 'dry earth', desc: 'Dry earth, and dead leaves you could sleep under.' };
  room('tw_pk_lunch', { name: 'somebody\'s lunch', seed: 33, light: '#c8c0a0', hello: 'There\'s a sandwich in here as big as a barn.', wall: HEDGE, ground: EARTH,
    things: [once('ln_sandwich', 42, 13, ['     __________________________     ', '   .\'  .   \'    .    \'   .   .  \'.  ', '  (________________________________) ', '  {~%~&~~%~~&~~%~&~%~~~&~~%~&~~%~~&} ', '  (________________________________) ', '   \'._____.____\'____.____\'_____._.\'  '], '#e0c088', 'a sandwich', 'It\'s cheese and something green. It has been here for a hundred years, but it was so well wrapped that it has hardly gone off at all.', 'Six beetles have been living in the sandwich. You brush the crumbs off them and put them in your satchel.', [['gloambeetle', 6], ['twbroth', 2]], 'There\'s a lot of the sandwich left, but it\'s mostly crust.'),
      thing('ln_paper', 40, 22, ['.-----------------------------.', '| MY LUNCH. H. Pyecroft.      |', '| Lamp round, second watch.   |', '| Tobias I KNOW it was you    |', '\'-----------------------------\''], '#c8c0b0', 'greaseproof paper', 'The label says MY LUNCH. H. Pyecroft. Lamp round, second watch. Underneath, in pencil, it says Tobias I KNOW it was you.'),
      thing('ln_flask', 66, 16, ['   ____   ', '  |____|  ', '  /    \\  ', ' |      | ', ' | SOUP | ', ' |      | ', ' |______| '], '#90a8c0', 'a flask', 'A flask of soup. The lid is a cup, and you could have a bath in it.')] });
  room('tw_pk_edwin', { name: 'Edwin\'s room', seed: 44, light: '#b8b8d8', hello: 'You\'re in a bedroom. The sign on the way in says EDWINS ROOM KNOCK, and underneath, in much neater writing, it says that Edwin should try knocking himself.', wall: HEDGE, ground: { color: ['#686880', '#5e5e74'], bg: ['#14141c', '#16161e'], name: 'a web rug', desc: 'A rug made of web, with no crumbs on it at all.' },
    things: [thing('ed_bed', 24, 9, ['.~~~~~~~~~~~~~~~~~~~.', '|(    ) ~  ~  ~  ~ ~|', '|~~~~~~~~~~~~~~~~~~~|', '|§  §  §  §  §  §  §|', '\'===================\''], '#c8d0f0', 'a bed', 'A bed with four pairs of slippers under it. Only one corner of the blanket has been tucked in.'),
      thing('ed_fly', 40, 9, ['  __  __  ', ' (__\\/__) ', '  /o  o\\  ', ' ( knit ) ', '  \\_~~_/  '], '#d8a0b8', 'a knitted fly', 'A fly with one button eye, in Tansy\'s knitting. It has been sucked nearly flat.'),
      thing('ed_report', 56, 11, ['.-----------------.', '| Edwin.          |', '| Lurking:   good |', '| Leaping:   good |', '| Landing:   poor |', '| Waiting his turn|', '|        see me   |', '\'-----------------\''], '#d8d0b0', 'a school report', 'The report says that Edwin\'s lurking is good, his leaping is good and his landing is poor. Next to "waiting his turn" it only says "see me".'),
      thing('ed_draw', 32, 22, ['.--------------------.', '|  "(..)"       @    |', '|   ME     THE ONE   |', '|          I LAND ON |', '\'--------------------\''], '#a8d8b0', 'a drawing', 'A drawing of a big spider with a lot of teeth, labelled ME, and a small person with a lamp, labelled THE ONE I LAND ON. The small person is you, and Edwin has drawn you smiling.'),
      once('ed_drawers', 60, 22, ['.------------.', '|   o    o   |', '|------------|', '|   o    o   |', '|------------|', '|   o    §~~~|', '\'------------\''], '#c0a080', 'a chest of drawers', 'A chest of drawers. The bottom one doesn\'t shut, because it\'s full of silk that Edwin hasn\'t handed in.', 'You find four skeins of silk, rolled up in a sock.', [['twsilk', 4]], 'The drawers are full of socks, and they\'re all for the same foot.')] });
  room('tw_pk_you', { name: 'a small lawn', seed: 55, light: '#b0d0a0', hello: 'You\'re on a small lawn, cut very short. The thing in the middle of it looks familiar.', wall: HEDGE, ground: { color: ['#5e8a50', '#548048'], bg: ['#142014', '#162216'], glyphs: '\',.\'', name: 'a lawn', desc: 'A very small lawn, cut with nail scissors.' },
    things: [thing('yo_you', 40, 17, ['     .%%%%%%%%%%.     ', '   .%%\'        \'%%.   ', '  %%\'   .%%%%%.  \'%%  ', ' %%    %%\'  \'%%    %% ', ' %%   %%     %%    %% ', ' %%    %%.  .%%%  .%% ', '  %%.   \'%%%%\' \'%%%\'  ', '   \'%%.          .    ', '      \'%%%%%%%%%%\'    '], '#7ac868', 'you, in box', 'A hedge clipped to look like you, holding the shears. It\'s a bit taller than you are at the moment. The label on a stick at the bottom says "It would do as it was told."'),
      once('yo_trug', 62, 20, ['  .--------.  ', ' /          \\ ', '(♣,♣;♣\'♣,♣;♣♣)', ' \\==========/ ', '  \'--------\'  '], '#a8d070', 'a trug', 'A gardener\'s trug, with the bits that came off the hedge still in it.', 'You take the four best cuttings. One of them used to be your elbow.', [['twcutting', 4]], 'There are only a few clippings left, and they look like bits of your hair.'),
      thing('yo_mug', 18, 20, [' .-------. ', '(_________)_', '|         | )', '|  C.BOX  |_)', '|_________|  '], '#d8c8b0', 'a mug', 'A mug of tea, half drunk.')] });

  // ---------------------------------------------------------------- the hall, from underneath
  const LEG = ['  || ||  ', '  || ||  ', '  () ()  ', '  || ||  ', '  || ||  ', ' _||_||_ ', '(oo)_(oo)'];
  const SAYS = ['"That\'s my elbow you\'re betting."', '"It was my elbow last week."', '"Who dealt me a coaster?"', '"Has anybody got a two of anything?"', '"There\'s a draught in here. Has somebody left the hole open?"', '"I had a pair of kings, but I can\'t find the hand I was holding them in."'];
  room('tw_pk_hall', { name: 'under the table', seed: 66, w: 88, light: '#d0a878', hello: 'You\'re under a table, along with eight feet, and none of them have any skin on.', wall: { color: ['#7a5a40', '#6e5038'], bg: ['#1c130c'], name: 'the skirting board', desc: 'The back of the skirting board.' }, ground: { color: ['#7a6248', '#6e583e'], bg: ['#1a130c', '#1c150e'], glyphs: '──·─', name: 'floorboards', desc: 'Floorboards, with deep gaps between them.' },
    things: [[20, 0], [36, 1], [52, 2], [68, 3]].map(([x, k]) => thing('hl_leg' + k, x, 11, LEG, '#d8d0b8', 'a pair of feet', ['These two are crossed at the ankle.', 'One of these is tapping.', 'The left one has a sixth toe, borrowed from the chair opposite.', 'These have slippers drawn on them in ink.'][k]))
      .concat([thing('hl_card', 34, 21, ['.---------------.', '| Q     .-.     |', '| ♦   (\\o.o/)   |', '|      )=(    ♦ |', '\'------------- Q\''], '#e8b0a0', 'a playing card', 'The queen of diamonds, face up on the floor. The skeletons up there think she\'s missing from the pack.'),
        once('hl_knuckle', 60, 21, ['  .--.   .--. ', ' (    \'-\'    )', '  )  .---.  ( ', ' (__/     \\__)'], '#e8e0c8', 'a knucklebone', 'A knucklebone that rolled off the table. The skeletons each think one of the others has got it.', 'You roll it over to the hole and push it through ahead of you. Above you, one of the skeletons says "Well, who had it last?"', [['twknuckle', 1]], 'There\'s a clean round patch in the dust.')]),
    enter(z) { let i = Math.floor(Math.random() * SAYS.length); const say = () => { if (z !== W.zone) return; W.log(SAYS[i++ % SAYS.length], 'muted'); z.float([20, 36, 52, 68][i % 4], 4, 'clack', '#d8d0b8', 0.8); RFX.later(z, 7 + Math.random() * 4, say); }; RFX.later(z, 2.5, say); } });
  I({ id: 'twknuckle', name: 'a lucky knucklebone', carried: true, stats: { crit: 0.03 }, color: '#e8e0c8', meta: { cat: 'carried', art: String.raw`
    .--.   .--.
   (    '-'    )
    )  .---.  (
   (__/     \__)`.slice(1) }, desc: 'A knucklebone that belongs to one of the skeletons in Oswin\'s hall, who is still looking for it. (good hits +3%)' });

  // ---------------------------------------------------------------- where the holes are
  const place = (z, id, x, y) => { if (!z.find('hole_' + id)) z.spawn({ kind: 'beetlehole', id: 'hole_' + id, to: id, x, y, small: true, found: !!G.zoneData(id).found }); };
  // in the maze: a hole in the hedge on the north side of a lane, well in, the same one every visit
  function mazeHole(z, k) {
    const m = TWL.mazeNow(), OX = 16, CH = TWL.MAZE.courtDoor, L0 = m.nodes.filter((q) => (q.ward === 'w' ? 'b' : q.ward) === k && !q.lawn).map((q) => ({ x: q.x + OX, y: q.y })).filter((q) => Math.hypot(q.x - CH.x, (q.y - CH.y) * 2) > 40 && Math.hypot(q.x - TWL.MAZE.arrive.x, (q.y - TWL.MAZE.arrive.y) * 2) > 80); let best = null, bs = -1;
    for (const q of L0) { let y = q.y; while (y > 1 && !z.tileSolid(q.x, y)) y--; if (q.y - y > 4 || y <= 1 || z.tileSolid(q.x, y + 1) || !z.tileSolid(q.x - 1, y) || !z.tileSolid(q.x + 1, y) || z.entities.some((e) => e.kind !== 'enemy' && Math.abs(e.x - q.x) < 5 && Math.abs(e.y - y) < 4)) continue; const s = fx.hash(q.x, q.y, 91); if (s > bs) { bs = s; best = { x: q.x, y }; } }
    if (!best) return console.log('[secrets] no hedge for a hole in', k); place(z, MAZE[k], best.x, best.y); return best;
  }
  const life = TWL.mazeLife; TWL.mazeLife = (z, m, ox) => { life(z, m, ox); if (G.flag('twLogOpen')) for (const k in MAZE) mazeHole(z, k); };
  // what the map of a place that isn't there says (Tolliver's; longlog-people.js)
  TWL.holes = { HOLES, MAZE, mazeHole, where: () => { const m = TWL.mazeNow(); const say = Object.keys(MAZE).map((k) => { const z = W.zone && W.zone.id === 'tw_maze' ? W.zone : null, h = z && z.find('hole_' + MAZE[k]), p = z && z.player, at = h ? ', ' + (Math.abs(h.y - p.y) > 4 ? (h.y < p.y ? 'north' : 'south') : '') + (Math.abs(h.x - p.x) > 8 ? (h.x < p.x ? ' west' : ' east') : '') + ' of you' : ''; return 'One is ' + NAMES[k] + (at === ', of you' ? ', right beside you' : at.replace(',  ', ', ')) + (G.zoneData(MAZE[k]).seen ? ' (you\'ve been in it)' : '') + '.'; }); return 'Three little rooms are marked, with a hole on the north side of a lane for each.\n\n' + say.join('\n') + (W.zone && W.zone.id === 'tw_maze' ? '' : '\n\nThe map keeps turning itself round. It might settle down if you were in the maze.'); } };
  const courtHole = (z) => { if (!TWL.courtWhole() || z.id !== 'tw_court') return; const s = z.find('tw_courtstatue'); if (!s) return; let y = s.y + 3; while (y < z.h - 2 && z.tileSolid(s.x + 9, y)) y++; if (z.tileSolid(s.x + 9, y)) return; place(z, 'tw_pk_larder', s.x + 9, y - 1); };
  G.on('courtwhole', () => { if (W.zone) courtHole(W.zone); });
  G.on('zone', (id, z) => {
    if (id === 'tw_court') courtHole(z);
    if (id === 'tw_house' && G.zoneData('tw_house').ordeal) { for (let y = 18; y < z.h - 6; y++) if (z.tileSolid(0, y) && !z.blocked(1, y) && !z.blocked(2, y)) { place(z, 'tw_pk_hall', 0, y); break; } }
  });

  // ---------------------------------------------------------------- the front doors in the log's wall
  const DOORS = ['Nobody\'s in.', 'You knock, and the lamp inside goes out.', '"We\'ve got one, thank you."', null, 'There\'s a note on the door that says BACK WHEN IT\'S MORNING.', 'A beetle is practising the trombone in there. It stops when you knock, and starts again when it thinks you\'ve gone.', '"Is it about the rent? I\'m afraid he\'s not in, and I\'m somebody else."', 'The door\'s open, and you can see a bed, a chair and a neat row of hats.', 'NINE', '"Sorry, you\'ve got the wrong house. You\'ll be looking for number four, like all the others."', 'There\'s no answer, but you can smell toast.', '"Shh! I\'ve just got the babies to sleep, all ninety of them."'];
  function knock(n, z, e) {
    if (n === 9) { if (!G.has('twdeed')) return G.ui.say('number nine', 'The house is empty and swept, and a card in the window says TO LET, SUBJECT TO ROOF.'); const st = G.stats(); G.state.hp = st.maxHp; RFX.done(z, z.player.x, z.player.y, '#ffd890'); return G.ui.say('number nine', 'This is your house. There\'s a bed with a leaf for a blanket, and a picture of you that one of the beetles drew from memory. You have a lie down, and feel much better.'); }
    if (n !== 4) return G.ui.say('number ' + n, DOORS[n - 1]); const d = G.zoneData('tw_log'), who = 'an old beetle';
    if (d.four) return G.ui.say(who, 'Hello again! Are they all behaving? Please tell them to write to me.');
    G.ui.dialog([{ who, text: 'Oh, hello! You\'re the one with the lamp. We all walk towards it whenever you go past, you know, and it\'s very tiring. I\'ve got seven grandchildren who want to see the world, and I\'d like to see my sitting room again. Would you take them?' }, { who: '', text: 'Seven beetles come out in a line, in order of size, and each of them has packed.' }], null, () => { if (d.four) return; d.four = true; G.give('gloambeetle', 7); });
  }
  G.registerEntityKind('twdoor', { layer: 2, remember: true, verb: () => (small() ? 'knock' : 'look'), defaults: { solid: true, glyph: 'n', name: 'a very small front door' }, onBump(e, z) { if (small()) knock(e.n, z, e); else W.logOnce('door' + e.n, 'A very small front door, with a ' + e.n + ' on it. You could knock, if your hand was small enough.', 'c-acc'); } });
  TWL.logEnter.push((z) => { const C = ['#e08070', '#80a8e0', '#a0c878', '#e0c070', '#b890d8', '#d8d0c0']; for (let i = 0; i < 12; i++) { const top = i < 6, x = 74 + (i % 6) * 2; let y = L.MY; while (y > 1 && y < z.h - 2 && !z.tileSolid(x, y)) y += top ? -1 : 1; if (!z.entities.some((e) => e.x === x && e.y === y)) z.spawn({ kind: 'twdoor', id: 'tw_door' + (i + 1), n: i + 1, x, y, color: C[(i * 5) % 6], desc: 'A very small front door with a number on it: ' + (i + 1) + '.', light: i % 3 === 0 ? { radius: 1.5, color: '#ffd890', intensity: 0.5 } : null }); } });

  G.registerNote({ id: 'n_twholes', cat: 'places', title: 'beetle holes', text: 'Some of the places I\'ve been have holes in the wall about as wide as my thumb. If I drink a bottle of small beer I fit through them, and it doesn\'t wear off while I\'m inside.' });
})();
