// The highlands, the giants and the thorns (68): what comes home from it: materials, gear, wants, stock, bough, rematch. Design: docs/wiki/60-realm-spec.md and the page in brackets; how it plugs in: 71-realm-build.md.
(function () {
  const A = (s) => s.replace(/^\n/, '');
  G.registerItem({ id: 'giantpick', name: 'the giant\'s pick', carried: true, glyph: 'T', color: '#e8d8a0', desc: 'A pick that bites a square lump out of cloud, black glass or troll stone, and lets you keep the lump. It doesn\'t work on anything else.', meta: { cat: 'carried', art: A(String.raw`
   ____.---._____
 .'    |   |     '-.
/__.---|   |--._____\
       |   |
       | @ |
       |   |
       |   |
       '---'`) } });
  G.registerItem({ id: 'highbean', name: 'a bean', carried: true, glyph: '●', color: '#8af0a0', desc: 'A green bean as big as your fist. It\'s warm, and it leans towards windows.', meta: { cat: 'carried', art: A(String.raw`
   .--~~-.
  /  .    \
 (  '   .  )
  \  __   /
   '-  '-'`) } });
  if (!G.data.items.lampcinders) G.registerItem({ id: 'lampcinders', name: 'the lamp of cinders', carried: true, glyph: '&', color: '#ff9a4a', desc: 'A black iron lamp that burns without a wick or any oil. Anything it touches burns along its whole length.', meta: { cat: 'carried', art: A(String.raw`
      .-"-.
     /     \
    '---+---'
    /  \|/  \
   |  ( * )  |
   |   )*(   |
    \_______/
    '=======' `) } });
})();

// ================================================================ grandma's front room, from the twilight on
// Three things that were always there and that nobody drew: a small table, a fender, and a mousehole. They stand where the same three
// stand in the giants' house (js/content/realm/high-boss.js, about six times the size). Nothing in the game says so, here or there.
(function () {
  const G = window.G, from = () => !!G.flag('twilightFound'), add = (e) => G.data.zones.house.entities.push(Object.assign({ kind: 'thing', when: from }, e));
  add({ id: 'gr_table', x: 37, y: 8, glyph: 'π', color: '#a8784c', sprite: ['▄▄▄▄▄', '▌   ▐'], spriteAnchor: { x: 0, y: 0 }, footprint: true, name: 'a small table', verb: null, desc: 'The small table has a crumb on it, and a ring from a cup.' });
  add({ id: 'gr_fender_l', x: 25, y: 3, glyph: '╚', color: '#d0a850', name: 'the fender', verb: null, desc: 'A brass fender that keeps the coals off the rug. Grandma polishes it with vinegar on Sundays.' });
  add({ id: 'gr_fender_r', x: 33, y: 3, glyph: '╝', color: '#d0a850', name: 'the fender', verb: null, desc: 'A brass fender that keeps the coals off the rug. Grandma polishes it with vinegar on Sundays.' });
  add({ id: 'gr_mousehole', x: 42, y: 21, glyph: '∩', color: '#a08a6a', name: 'a mousehole', verb: null, desc: 'A mousehole in the skirting board, worn smooth round the edge.' });
})();

// ================================================================ the set (71, section 6): what giants' thread is for, what he leaves, the hand
(function () {
  const G = window.G, W = G.world, H = G.high, RL = G.realm, TWL = G.twilight, fx = W.fx, AS = W.CELL_ASPECT, I = G.registerItem, art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), log = (...a) => console.log('[high]', ...a);
  const worn = (id) => Object.values(G.state.equip || {}).includes(id), foe = (e) => e.kind === 'enemy' && !e.dead && !e.hidden && !e.gone, far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), third = (id) => G.grades.of(id) >= 3, met = (id) => G.wants.met(id) > 0, dead = () => RL.dead('giant');
  const cells = (e) => W.spriteCells(e).length;

  // ---------------------------------------------------------------- materials and keepsakes
  I({ id: 'highthread', name: 'giants\' thread', plural: 'lengths of giants\' thread', color: '#e8dcc0', desc: 'Cotton thread as thick as a clothes line, on part of a reel. It comes off the bushes on the cloud, where the giants catch their sleeves. (Brannoch and Tansy can use this)', meta: art('ingredients', String.raw`
    .=====.
     |~~~|
     |~~~|~~.
     |~~~|   \
    '====='   ~~`) });
  I({ id: 'highbutton', name: 'a button', plural: 'buttons', color: '#d8b078', desc: 'One of the giant\'s shirt buttons. It\'s just like yours, but the size of a dinner plate. (Brannoch can use these on the needle)', meta: art('ingredients', String.raw`
     .-----.
   .'       '.
   |  ()  () |
   |  ()  () |
   '.       .'
     '-----'`) });
  I({ id: 'highcrumb', name: 'a crumb', plural: 'crumbs', color: '#e8c078', desc: 'A crumb of ginger biscuit as big as your head. (in the realm, eat it from your hand: for fifteen seconds you\'re twice your size, and your blows do half as much again and hit everything round you)', meta: art('ingredients', String.raw`
      .-~-.
    .' .  o'.
   (  o   .  )
    '. .  _.'
      '~~'`) });
  I({ id: 'highgrip', name: 'a slab with finger marks', color: '#a8a0b4', desc: 'A piece of a troll\'s slab, with holes where his four fingers and his thumb went in. It\'s worth showing to a friend who works with his hands.', meta: art('keepsakes', String.raw`
    ._________.
   /  O O O O  \
  |             |
  |    (___)    |
   \___________/`) });
  I({ id: 'highhat', name: 'your own hat, six times too big', color: '#d8c8a8', desc: 'The giant\'s copy of the hat you were wearing. It\'s big enough to keep chickens under.', meta: art('keepsakes', String.raw`
        ______
      .'      '.
     /          \
    |============|
 ___|____________|___
(____________________)`) });
  I({ id: 'highthimble', name: 'a thimble', color: '#c8d0e0', desc: 'A thimble the size of a bucket, with a small dent in it from a pin.', meta: art('keepsakes', String.raw`
     .-----.
    / . . . \
   | . . . . |
   | . . . . |
   |_________|
   '========='`) });
  I({ id: 'highphoto', name: 'a photograph of the pair of you', color: '#e8dcc8', desc: 'A photograph of you and the giant. He fills it from side to side, and you\'re at the bottom, waving.', meta: art('keepsakes', String.raw`
  .--------------.
  |   .-"""-.    |
  |  (  o o  )   |
  |   \  -  /    |
  |  /'-----'\  @|
  '--------------'`) });

  // ---------------------------------------------------------------- what you wear
  Object.assign(G.ABILITIES, {
    sewn: 'two creatures you stab one after the other share what they take (js/content/realm/high-set.js; the darning needle)',
    pocketcoat: 'the bigger what hits you, the less it does (js/content/realm/high-set.js; the coat cut from a pocket)',
    curtain: 'your first blow on anything bigger than you counts double (js/content/realm/high-set.js; the curtain ring)',
  });
  RL.gear({ id: 'highneedle', name: 'a giant\'s darning needle', ability: 'sewn', color: '#d8e0f0', third: 'they stay sewn together for ten seconds', does: 'sews the last two creatures you stabbed together for six seconds: when one is hurt, the other takes half as much (not the great ones)', desc: 'A giant\'s darning needle. Brannoch has put a grip on it and left the eye open for the thread.', meta: art('gear', String.raw`
            /
           /
          /
         /
       //
      //)~~~.
      '     '~~`) });
  RL.gear({ id: 'highcoat', name: 'a coat cut from a pocket', ability: 'pocketcoat', color: '#b89878', third: 'a great thing does a third less', does: 'big things hurt you less, by up to a quarter', desc: 'Tansy cut this coat out of the corner of one pocket. The bus ticket sewn into the lining says ADMIT ONE, and it goes round you twice.', meta: art('gear', String.raw`
     __/\__/\__
    /  |    |  \
   / /||    ||\ \
  /_/ ||  o || \_\
      ||  o ||
      ||__o_||
      '--''--'`) });
  RL.gear({ id: 'highring', name: 'a curtain ring', ability: 'curtain', color: '#e0b860', does: 'your first blow on anything bigger than you counts double', desc: 'A curtain ring from the giant\'s house. It fits your finger perfectly.', meta: art('gear', String.raw`
       _
      (_)
    .-' '-.
   /       \
  |         |
   \       /
    '-...-'`) });

  // ---------------------------------------------------------------- what they do. S: one visit's worth
  const S = { last: null, on: null, tie: null, big: null, caught: [], casts: new Set() }; let busy = false; H.gear = S;
  G.on('meleeHit', (info) => { const e = info.e; if (worn('highring') && !e.ringed && cells(e) > 1) { e.ringed = true; RL.times(info, 2); fx.wave(info.z, info.at.x, info.at.y, { r: 6, t: 0.25, glyphs: 'o°', color: '#e0b860' }); } if (S.big) info.amount = Math.round(info.amount * 1.5); });
  G.on('meleeDealt', ({ e, z, dealt }) => {
    if (busy) return;
    if (S.big && S.big.z === z) { busy = true; const p = z.player; for (const q of z.entities.slice()) if (q !== e && foe(q) && W.spriteCells(q).some((c) => far(c, p) < 8)) W.damageEnemy(q, Math.max(1, dealt), { src: 'melee', at: { x: q.x, y: q.y } }); busy = false; }
    if (!worn('highneedle')) return; if (e.boss) { if (S.on || S.tie) W.logOnce('high:slips', 'There isn\'t enough thread to go round anything that size, and it slips off.', 'muted'); S.on = null; return; }
    const a = S.on; S.on = e.dead ? null : e; if (a && a !== e && !a.dead && !e.dead && z.entities.includes(a) && far(a, e) < 70) { S.tie = { z, a, b: e, until: z.t + (third('highneedle') ? 10 : 6) }; S.on = null; fx.bits(z, e.x, e.y, { n: 8, glyphs: '~\'', colors: ['#f0e8d0'], speed: 8, life: 0.4 }); log('sews', a.name, 'to', e.name); }
  });
  G.on('enemyHurt', (e, amount, opts, z) => { const t = S.tie; if (busy || !t || t.z !== z || (e !== t.a && e !== t.b)) return; const o = e === t.a ? t.b : t.a; if (o.dead || !(amount > 0)) return; busy = true; W.damageEnemy(o, Math.max(1, Math.round(amount / 2)), { src: 'thread', at: { x: o.x, y: o.y } }); busy = false; });
  G.on('playerHurt', (info) => {
    if (!info.hit || !(info.amount > 0) || !info.by) return; if (S.big && !info.by.boss) info.rooted = true;
    if (worn('highcoat')) { const k = info.by.boss ? 1 : Math.min(1, cells(info.by) / 70); info.amount = Math.max(1, Math.round(info.amount * (1 - (third('highcoat') ? 1 / 3 : 1 / 4) * k))); }
  });
  RL.hand({ id: 'highcrumb', name: 'a crumb', color: '#e8c078', verb: 'eat a crumb', auto: true, n: () => G.qty('highcrumb'), can: () => G.qty('highcrumb') > 0 && !S.big, use(z) { if (!G.take('highcrumb', 1)) return false; const p = z.player; S.big = { z, t: z.t, until: z.t + 15, look: H.look() }; fx.wave(z, p.x, p.y, { r: 12, t: 0.4, glyphs: '°·', color: '#ffe0a0' }); fx.shake(z, 3, 0.2); W.logOnce('high:big', 'Your sleeves go tight for a moment, and then you\'re twice your size, clothes and all.', 'c-good'); log('eats a crumb'); return true; } });

  // ---------------------------------------------------------------- the hand
  RL.bough('hand', { name: 'the hand', color: '#e8c8a8', desc: 'A branch with five twigs at the end of it, holding on to the ladder.', buds: ['a thumb', 'a good grip', 'a knuckle', 'a palm'],
    f1: ['long arm', 'Whatever you throw or let go goes half as far again: sparks, beetles, anything you send back.'], f2: ['catch', 'Walk towards something that\'s been thrown at you and you catch it. You can throw it back when you like.'],
    x: ['hold on', 'When something throws you or picks you up, it\'s over in half the time.'], y: ['big hands', 'You can carry two slabs, and two of what you\'ve caught.'] });
  const has = (k) => G.skills.has('hand_' + k); H.two = () => has('y');
  G.on('projectile', (p, z) => {
    if (p.fromPlayer) { if (has('f1') && !p.longer) { p.longer = true; p.range *= 1.5; } return; }
    const q = z.player, max = has('y') ? 2 : 1; if (!has('f2') || p.hazard || S.caught.length >= max || !W.held.size || Math.hypot(p.x - q.x, (p.y - q.y) * AS) > 3.2) return; const [a, b] = W.facing(); if (a * p.dx + b * p.dy >= 0) return;
    p.stop = true; S.caught.push({ glyph: p.glyph, color: p.color, name: p.name, damage: p.damage }); RL.hold('highcaught'); z.float(q.x, q.y - 1, p.glyph, p.color || '#ffffff', 0.6); fx.bits(z, q.x, q.y, { n: 6, glyphs: '\'.', colors: ['#ffffff', '#e8c8a8'], speed: 7, life: 0.3 }); W.logOnce('high:catch', 'You\'ve caught it! It\'s in your hand, ready to throw back.', 'c-good'); log('catches', p.name);
  });
  RL.hand({ id: 'highcaught', name: 'something you caught', glyph: '*', color: '#e8c8a8', verb: 'throw it back', auto: true, n: () => S.caught.length, can: () => S.caught.length > 0, use(z, dx, dy) { const c = S.caught.shift(), p = z.player, f = dx || dy ? [dx, dy] : W.facing(); if (!c) return false; z.projectile({ x: p.x, y: p.y, dx: f[0], dy: f[1], speed: 16, range: 12, glyph: c.glyph || '*', color: c.color || '#e8c8a8', name: c.name || 'what you caught', damage: Math.round(G.stats().atk * 2) }); log('throws back', c.name); return true; } });

  const hurry = new WeakSet();
  G.on('worldframe', (z, dt) => {
    if (S.last !== z) { S.last = z; S.on = null; S.tie = null; S.caught = []; if (S.big) S.big.z = z, S.big.until = z.t + Math.max(0, S.left || 0); }
    if (S.big) { S.left = S.big.until - z.t; if (S.left <= 0) { S.big = null; fx.wave(z, z.player.x, z.player.y, { r: 8, t: 0.3, glyphs: '·', color: '#ffe0a0' }); } }
    if (S.tie && (z.t > S.tie.until || S.tie.a.dead || S.tie.b.dead)) S.tie = null;
    if (has('x')) { const c = RL.carried(z); if (c && c.o && (c.o.hurts || c.o.by || c.o.onBlow) && !hurry.has(c)) { hurry.add(c); c.o = Object.assign({}, c.o, { secs: c.o.secs / 2 }); } }
    if (has('f1')) for (const b of RL.beetle.out(z)) if (!b.longer && !b.sat) { b.longer = true; b.gone = (b.gone || 0) - 30; }
  });
  TWL.gearDraw.push((pen, t, z, p) => {
    const T = S.tie, line = (a, b, c) => { const n = Math.max(1, Math.round(far(a, b))); for (let i = 1; i < n; i++) { const u = i / n; pen.put(Math.round(a.x + (b.x - a.x) * u), Math.round(a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * 1.4), '~-'[i & 1], c); } };
    if (T && T.z === z) line(T.a, T.b, [240, 232, 208]); else if (S.on && !S.on.dead && worn('highneedle') && z.entities.includes(S.on)) line(p, S.on, [150, 144, 128]);
    if (S.big) { const left = S.big.until - t; if (left > 2 || Math.floor(t * 8) % 2) { const d = H.draw(3, 'stand', S.big.look, false), a = d.spriteAnchor; d.sprite.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c === '\u00a0' || c === ' ') return; const fg = typeof d.spriteColor === 'function' ? d.spriteColor(c, i, j) : d.spriteColor, bg = typeof d.spriteBg === 'function' ? d.spriteBg(c, i, j) : d.spriteBg; pen.put(p.x + i - a.x, p.y + j - a.y, c === '\u2007' ? ' ' : c, W.rgb(fg || '#ffffff'), bg ? W.rgb(bg) : null); })); } }
  });

  // ---------------------------------------------------------------- where it comes from. The cloud's finds are loose till you're off the cloud
  for (const id of ['tw_giants', 'tw_giants1', 'tw_highstalk']) G.data.zones[id].loose = 'high';
  G.addTune('looseFree', () => (H.st().pocket ? 1 : 0));
  H.shake = (z, k) => { const m = z.shaken || (z.shaken = {}); if (m[k]) return false; m[k] = true; const n = 1 + (Math.random() < 0.35 ? 1 : 0); RL.loose('highthread', n); log('thread off a bush', n); return true; };
  G.on('kill', (e) => { if (e.enemy === 'hightroll' && !(G.state.everHad || {}).highgrip && !G.has('highgrip')) { G.give('highgrip'); W.log('The troll\'s still holding a piece of the last slab he tore up.', 'c-good'); } });

  // ---------------------------------------------------------------- wants and stock
  const nar = (text) => ({ who: '', text }), arts = {}; for (const w of Object.values(G.data.wants)) if (w.art) arts[w.who] = { art: w.art, name: w.name };
  const want = (who, o) => G.registerWant(Object.assign({ who }, arts[who], o));
  want('tansy', { id: 'tansy_high', order: 90, again: 'tansy1', token: () => 1, if: () => G.has('highthread') || met('tansy_high'), need: { items: { highthread: 4 } }, label: 'give her a reel\'s worth of the big thread', asking: 'show her the thread', short: 'a reel of thread, to look at',
    ask: ['Hello, dear. Is that really thread? I\'ve never seen any as thick as that!', 'If you could bring me a whole reel of it, I\'d love to hold it up to the light and have a proper look.'], thanks: [nar('She winds it on to a rolling pin, holds it up to the lamp, and looks at it for a long time without saying anything.'), 'It\'s two-ply! I\'ve been squinting all these years, and up there they can see what they\'re doing. You\'d get a whole coat out of one of their pockets, dear. I\'ll cut it for you, if you can carry it.'] });
  want('brannoch', { id: 'brannoch_high', order: 91, again: 'brannoch1', token: () => 1, if: () => G.has('highgrip') || met('brannoch_high'), need: { items: { highgrip: 1 } }, label: 'give him the slab with finger marks in', asking: 'show him the slab', short: 'something torn up by hand',
    ask: ['...Those are finger marks. Could I have a look at it?'], thanks: [nar('He puts his fingers in the holes, as far as the second knuckle. Then he puts the slab up on the shelf over the anvil, where he can see it.'), 'They did that without any tools. ...Or a fire. I could make you a needle, if you bring me the thread.'] });
  G.addStock('tansy', [{ id: 'highcoat', once: true, verb: 'have made', if: () => met('tansy_high'), cost: () => RL.costOf('highcoat'), line: 'There you are, dear. Don\'t pull the ticket out, or the lining will fall down.' },
    { service: true, key: 'highpocket', verb: 'have sewn', if: () => dead() && !H.st().pocket, name: () => 'a pocket, sewn shut', desc: () => 'Tansy sews one of your pockets nearly shut with giants\' thread. In places where you have to walk out with what you find, the first thing you pick up on each visit is yours at once.', cost: () => RL.costFor('high', 'thing', { highthread: 4 }), check: () => null, onBuy: () => { H.st().pocket = true; log('the pocket is sewn shut'); }, line: 'There you are, dear. It\'s easy to put things in, but you\'ll have to use two fingers to get them out.' }, ...RL.gradeStock('highcoat')]);
  G.addStock('brannoch', [{ id: 'highneedle', once: true, verb: 'have made', if: () => met('brannoch_high'), cost: () => RL.costOf('highneedle'), line: 'It was already straight, so I only had to make the grip.' }, ...RL.gradeStock('highneedle')]);

  // ---------------------------------------------------------------- calling him back
  RL.rematch({ boss: 'giant', key: 'high', zone: 'tw_giants1', name: 'the giant with your face', again: { who: 'the giant', at: 'high_bean2', how: 'Plant the other bean beside the stalk, in the troll caves.' }, drops: { armour: 'highthread', weapon: 'highbutton', rare: 'highcrumb', oneoffs: ['highhat', 'highthimble', 'highphoto'] }, leaves: 'He leaves',
    rounds: { 1: { name: 'he has brought a second supper', setup: (e) => { e.suppers = 1; } }, 2: { name: 'he has been practising the ward', setup: (e) => { e.wardK = 0.6; } }, 3: { name: 'five sparks', setup: (e) => { e.fan = [-0.6, -0.3, 0, 0.3, 0.6]; } } } });
  G.registerEntityKind('highbean2', { layer: 2, remember: true, verb: () => 'pick it up', defaults: { solid: true, glyph: '●', color: '#8af0a0', light: { radius: 2.4, color: '#7af090', intensity: 0.9, flicker: 0.1 }, name: 'another bean', desc: 'Another bean, the same as the first one. He must have a hole in his pocket.' },
    onBump: () => RL.call('giant', { text: 'The bean\'s warm, and it leans towards the stalk. If you plant it beside the first one, the giant will come and see who\'s in the garden.', label: 'plant it', no: 'leave it where it is', onCall: (z) => { const b = z.find('high_bean2'); if (b) z.remove(b); W.log('You plant the bean beside the first one. A long way up, a front door opens.', 'c-bad'); log('the giant is called'); } }) });
  const bean = (z) => { if (z.id === 'tw_highcave' && dead() && !RL.again('giant') && !z.find('high_bean2')) z.spawn({ kind: 'highbean2', id: 'high_bean2', x: H.PATCH.x + 12, y: H.PATCH.y + 5 }); };
  // one of the giants on the round doesn't look up, and every evening there's a bag at the foot of the stalk
  const bagPays = () => Math.round(RL.price('high') * 0.3);
  RL.night('highbag', 'the bag at the foot of the stalk', bagPays, dead);
  const bag = (z) => { if (!dead()) return; if (z.id === 'tw_giants') { const e = z.find('high_man0'); if (e) e.desc = 'A giant with two bags. One of them has your name on it.'; } if (z.id === 'tw_highcave' && !z.find('high_bag')) z.spawn({ kind: 'thing', id: 'high_bag', x: H.PATCH.x - 14, y: H.PATCH.y + 4, solid: true, glyph: 'b', color: '#c8a070', sprite: ['  _)(_  ', ' / ·· \\ ', '| · @· |', ' \\____/ '], spriteAnchor: { x: 3, y: 3 }, footprint: true, spriteWhole: true, spriteBg: '#3a2a1c', spriteColor: (c) => (c === '·' ? '#ffec82' : c === '@' ? '#ffd27a' : null), light: { radius: 3, color: '#ffe27a', intensity: 0.7, flicker: 0.2, cold: true }, name: 'a bag', verb: () => null, desc: () => 'A drawstring bag as big as you are, let down on a length of thread. It has fireflies in it, and there\'s a new one every evening. (' + RL.aNight(bagPays()) + ' fireflies a second)' }); };
  // the card he was sent. It has been answered
  G.data.zones.tw_giants1.entities.push(Object.assign(RL.card({ boss: 'giant', torn: 'torn', text: 'To you.\n\nIt has been answered, in handwriting that you know: I\'ll be there, and I\'ll bring my sword.' }), { x: 206, y: 14 }));

  // ---------------------------------------------------------------- notes
  const N = (id, title, o) => G.registerNote(Object.defineProperties({ id, cat: 'places', title }, Object.getOwnPropertyDescriptors(o)));
  N('n_high', 'the high ground', { get text() { const k = G.state && H.st(); return 'A moor covered in enormous things that have fallen from high up. There are caves under it, and a garden in the caves.' + (k && (k.path || []).length ? '\n\n**The stalk** grows towards a gloaming beetle that\'s sitting still above it. It won\'t go down to one that\'s below it.' : '') + (G.state && RL.been('high') && k && k.door ? '\n\n**On top of the cloud** six giants go round and round, picking things off bushes. They\'re all the same giant. The front door opens for anybody who comes home with a full bag.' : ''); } });
  N('n_hightroll', 'trolls', { text: 'Trolls are made of the same stuff as the cave walls.\n\n**If I leave one alone for long,** he tears a slab out of the wall and throws it at me. The slab stays where it falls.\n\n**When one dies,** the berries ripen all round him and give a good light. The other trolls can see me in that light, but they can\'t see me in the dark.' });
  N('n_highgiant', 'the giant with my face', { get text() { return 'A giant the size of a barn. He\'s wearing what I\'m wearing, and he does what I\'d do. ' + (G.state && dead() ? 'Every time he\'d had enough he came back smaller, and in the end he went out through a mousehole.\n\nThere\'s another of his beans lying in the garden.' : 'I got under the table, which is where I\'d have looked too.'); } });
  N('n_highthorn', 'the thorns', { text: 'When I cut one, two more grow.\n\n**The lamp of cinders** burns the brown ones from end to end, but they\'re back in a few seconds. The green ones only hiss at it.\n\n**There are people stuck in there,** and they\'re all looking at something.' });
  G.on('zone', (id, z) => { if (/^tw_high/.test(id)) { G.discover('n_high'); bean(z); } if (/^tw_(high|giants)/.test(id)) bag(z); if (id === 'tw_highcave') G.discover('n_hightroll'); if (id === 'tw_giants1' && !dead()) G.discover('n_highgiant'); if (id === 'tw_thorn') G.discover('n_highthorn'); });
  H.setBean = bean;
})();
