// The highlands, the giants and the thorns (68): what comes home from it: materials, gear, wants, stock, bough, rematch. Design: docs/wiki/60-realm-spec.md and the page in brackets; how it plugs in: 71-realm-build.md.
(function () {
  const A = (s) => s.replace(/^\n/, '');
  G.registerItem({ id: 'giantpick', name: 'the giant\'s pick', carried: true, glyph: 'T', color: '#e8d8a0', desc: 'It takes a square lump out of cloud, black glass and troll stone, and leaves you holding the lump. Nothing else notices it.', meta: { cat: 'carried', art: A(String.raw`
   ____.---._____
 .'    |   |     '-.
/__.---|   |--._____\
       |   |
       | @ |
       |   |
       |   |
       '---'`) } });
  G.registerItem({ id: 'highbean', name: 'a bean', carried: true, glyph: '●', color: '#8af0a0', desc: 'A green bean, as big as your fist. It\'s warm, and it leans toward windows.', meta: { cat: 'carried', art: A(String.raw`
   .--~~-.
  /  .    \
 (  '   .  )
  \  __   /
   '-  '-'`) } });
  if (!G.data.items.lampcinders) G.registerItem({ id: 'lampcinders', name: 'the lamp of cinders', carried: true, glyph: '&', color: '#ff9a4a', desc: 'A black iron lamp with no wick and no oil. What it touches burns along its whole length.', meta: { cat: 'carried', art: A(String.raw`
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
  add({ id: 'gr_table', x: 37, y: 8, glyph: 'π', color: '#a8784c', sprite: ['▄▄▄▄▄', '▌   ▐'], spriteAnchor: { x: 0, y: 0 }, footprint: true, name: 'a small table', verb: null, desc: 'The small table. There\'s a ring on it from a cup, and a crumb.' });
  add({ id: 'gr_fender_l', x: 25, y: 3, glyph: '╚', color: '#d0a850', name: 'the fender', verb: null, desc: 'A brass fender, to keep the coals off the rug. Grandma does it with vinegar on Sundays.' });
  add({ id: 'gr_fender_r', x: 33, y: 3, glyph: '╝', color: '#d0a850', name: 'the fender', verb: null, desc: 'A brass fender, to keep the coals off the rug. Grandma does it with vinegar on Sundays.' });
  add({ id: 'gr_mousehole', x: 42, y: 21, glyph: '∩', color: '#a08a6a', name: 'a mousehole', verb: null, desc: 'A mousehole in the skirting board. It\'s very clean round the edge, as if it gets used.' });
})();

// ================================================================ the set (71, section 6): what giants' thread is for, what he leaves, the hand
(function () {
  const G = window.G, W = G.world, H = G.high, RL = G.realm, TWL = G.twilight, fx = W.fx, AS = W.CELL_ASPECT, I = G.registerItem, art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), log = (...a) => console.log('[high]', ...a);
  const worn = (id) => Object.values(G.state.equip || {}).includes(id), foe = (e) => e.kind === 'enemy' && !e.dead && !e.hidden && !e.gone, far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), third = (id) => G.grades.of(id) >= 3, met = (id) => G.wants.met(id) > 0, dead = () => RL.dead('giant');
  const cells = (e) => W.spriteCells(e).length;

  // ---------------------------------------------------------------- materials and keepsakes
  I({ id: 'highthread', name: 'giants\' thread', plural: 'lengths of giants\' thread', color: '#e8dcc0', desc: 'Cotton thread, as thick as a clothes line. It comes off the bushes on the cloud, where the giants catch their sleeves. It\'s still on part of a reel. (Brannoch and Tansy can use this)', meta: art('ingredients', String.raw`
    .=====.
     |~~~|
     |~~~|~~.
     |~~~|   \
    '====='   ~~`) });
  I({ id: 'highbutton', name: 'a button', plural: 'buttons', color: '#d8b078', desc: 'One of his shirt buttons. It\'s the size of a dinner plate, and it\'s the same as one of yours. (Brannoch can use these on the needle)', meta: art('ingredients', String.raw`
     .-----.
   .'       '.
   |  ()  () |
   |  ()  () |
   '.       .'
     '-----'`) });
  I({ id: 'highcrumb', name: 'a crumb', plural: 'crumbs', color: '#e8c078', desc: 'A crumb of ginger biscuit, as big as your head. (in the realm, eat it from your hand: for fifteen seconds you\'re twice your size. Your blows are half as hard again and catch everything round you, and nothing ordinary can push you)', meta: art('ingredients', String.raw`
      .-~-.
    .' .  o'.
   (  o   .  )
    '. .  _.'
      '~~'`) });
  I({ id: 'highgrip', name: 'a slab with finger marks', color: '#a8a0b4', desc: 'A piece of a troll\'s slab. There are four holes in one side and one in the other, and your own hand goes in up to the wrist. Somebody who works with his hands would like to see this.', meta: art('keepsakes', String.raw`
    ._________.
   /  O O O O  \
  |             |
  |    (___)    |
   \___________/`) });
  I({ id: 'highhat', name: 'your own hat, six times too big', color: '#d8c8a8', desc: 'It\'s the hat you were wearing at the time. You could keep chickens under it.', meta: art('keepsakes', String.raw`
        ______
      .'      '.
     /          \
    |============|
 ___|____________|___
(____________________)`) });
  I({ id: 'highthimble', name: 'a thimble', color: '#c8d0e0', desc: 'A thimble that would do for a bucket. It has a dent in it where somebody once leant on a pin.', meta: art('keepsakes', String.raw`
     .-----.
    / . . . \
   | . . . . |
   | . . . . |
   |_________|
   '========='`) });
  I({ id: 'highphoto', name: 'a photograph of the pair of you', color: '#e8dcc8', desc: 'One of you fills the picture from side to side. The other is at the bottom, and is waving. You can\'t remember it being taken.', meta: art('keepsakes', String.raw`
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
  RL.gear({ id: 'highneedle', name: 'a giant\'s darning needle', ability: 'sewn', color: '#d8e0f0', third: 'they stay sewn together for ten seconds', does: 'what you stab is on the thread. Stab another, and the two are sewn together for six seconds, and half of what one takes, the other takes too. The thread slips off anything great', desc: 'Brannoch put a grip on it and left the eye open. The thread goes through that, and through whatever you meet.', meta: art('gear', String.raw`
            /
           /
          /
         /
       //
      //)~~~.
      '     '~~`) });
  RL.gear({ id: 'highcoat', name: 'a coat cut from a pocket', ability: 'pocketcoat', color: '#b89878', third: 'a great thing does a third less', does: 'the bigger the thing that hits you, the less it does: up to a quarter off for something great', desc: 'Tansy cut it out of the corner of one pocket. There\'s a bus ticket sewn into the lining that says ADMIT ONE and goes round you twice.', meta: art('gear', String.raw`
     __/\__/\__
    /  |    |  \
   / /||    ||\ \
  /_/ ||  o || \_\
      ||  o ||
      ||__o_||
      '--''--'`) });
  RL.gear({ id: 'highring', name: 'a curtain ring', ability: 'curtain', color: '#e0b860', does: 'your first blow on anything bigger than you counts double', desc: 'Up there it held a curtain. It fits your finger, and that\'s the only thing in the house that did.', meta: art('gear', String.raw`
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
    if (!worn('highneedle')) return; if (e.boss) { if (S.on || S.tie) W.logOnce('high:slips', 'The thread slips off. There isn\'t enough of it to go round anything that size.', 'muted'); S.on = null; return; }
    const a = S.on; S.on = e.dead ? null : e; if (a && a !== e && !a.dead && !e.dead && z.entities.includes(a) && far(a, e) < 70) { S.tie = { z, a, b: e, until: z.t + (third('highneedle') ? 10 : 6) }; S.on = null; fx.bits(z, e.x, e.y, { n: 8, glyphs: '~\'', colors: ['#f0e8d0'], speed: 8, life: 0.4 }); log('sews', a.name, 'to', e.name); }
  });
  G.on('enemyHurt', (e, amount, opts, z) => { const t = S.tie; if (busy || !t || t.z !== z || (e !== t.a && e !== t.b)) return; const o = e === t.a ? t.b : t.a; if (o.dead || !(amount > 0)) return; busy = true; W.damageEnemy(o, Math.max(1, Math.round(amount / 2)), { src: 'thread', at: { x: o.x, y: o.y } }); busy = false; });
  G.on('playerHurt', (info) => {
    if (!info.hit || !(info.amount > 0) || !info.by) return; if (S.big && !info.by.boss) info.rooted = true;
    if (worn('highcoat')) { const k = info.by.boss ? 1 : Math.min(1, cells(info.by) / 70); info.amount = Math.max(1, Math.round(info.amount * (1 - (third('highcoat') ? 1 / 3 : 1 / 4) * k))); }
  });
  RL.hand({ id: 'highcrumb', name: 'a crumb', color: '#e8c078', verb: 'eat a crumb', auto: true, n: () => G.qty('highcrumb'), can: () => G.qty('highcrumb') > 0 && !S.big, use(z) { if (!G.take('highcrumb', 1)) return false; const p = z.player; S.big = { z, t: z.t, until: z.t + 15, look: H.look() }; fx.wave(z, p.x, p.y, { r: 12, t: 0.4, glyphs: '°·', color: '#ffe0a0' }); fx.shake(z, 3, 0.2); W.logOnce('high:big', 'Your sleeves go tight, and then they don\'t. The ground\'s a bit further off than it was.', 'c-good'); log('eats a crumb'); return true; } });

  // ---------------------------------------------------------------- the hand
  RL.bough('hand', { name: 'the hand', color: '#e8c8a8', desc: 'A branch with five twigs at the end of it. It has hold of the ladder.', buds: ['a thumb', 'a good grip', 'a knuckle', 'a palm'],
    f1: ['long arm', 'Whatever you throw or let go goes half as far again: sparks, beetles, anything you send back.'], f2: ['catch', 'Walk towards something that\'s been thrown at you and it\'s in your hand, to throw back when you like.'],
    x: ['hold on', 'When something throws you or picks you up, it\'s over in half the time.'], y: ['big hands', 'You can carry two slabs, and two of what you\'ve caught.'] });
  const has = (k) => G.skills.has('hand_' + k); H.two = () => has('y');
  G.on('projectile', (p, z) => {
    if (p.fromPlayer) { if (has('f1') && !p.longer) { p.longer = true; p.range *= 1.5; } return; }
    const q = z.player, max = has('y') ? 2 : 1; if (!has('f2') || p.hazard || S.caught.length >= max || !W.held.size || Math.hypot(p.x - q.x, (p.y - q.y) * AS) > 3.2) return; const [a, b] = W.facing(); if (a * p.dx + b * p.dy >= 0) return;
    p.stop = true; S.caught.push({ glyph: p.glyph, color: p.color, name: p.name, damage: p.damage }); RL.hold('highcaught'); z.float(q.x, q.y - 1, p.glyph, p.color || '#ffffff', 0.6); fx.bits(z, q.x, q.y, { n: 6, glyphs: '\'.', colors: ['#ffffff', '#e8c8a8'], speed: 7, life: 0.3 }); W.logOnce('high:catch', 'It\'s in your hand. It\'s hard to say which of you is more surprised.', 'c-good'); log('catches', p.name);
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
  G.on('kill', (e) => { if (e.enemy === 'hightroll' && !(G.state.everHad || {}).highgrip && !G.has('highgrip')) { G.give('highgrip'); W.log('A piece of the last thing it tore up is still in its hand.', 'c-good'); } });

  // ---------------------------------------------------------------- wants and stock
  const nar = (text) => ({ who: '', text }), arts = {}; for (const w of Object.values(G.data.wants)) if (w.art) arts[w.who] = { art: w.art, name: w.name };
  const want = (who, o) => G.registerWant(Object.assign({ who }, arts[who], o));
  want('tansy', { id: 'tansy_high', order: 90, again: 'tansy1', token: () => 1, if: () => G.has('highthread') || met('tansy_high'), need: { items: { highthread: 4 } }, label: 'give her a reel\'s worth of the big thread', asking: 'show her the thread', short: 'a reel of thread, to look at',
    ask: ['Is that thread? No. Is it?', 'If you\'d a reel\'s worth, I\'d like to hold it up for a while.'], thanks: [nar('She winds it on to a rolling pin, and holds it up to the lamp, and doesn\'t say anything for some time.'), 'Two-ply. All those years I\'ve been squinting, and up there they can see what they\'re doing.', 'You\'d get a coat out of one of their pockets. I\'ll cut it, dear, if you\'ll carry it.'] });
  want('brannoch', { id: 'brannoch_high', order: 91, again: 'brannoch1', token: () => 1, if: () => G.has('highgrip') || met('brannoch_high'), need: { items: { highgrip: 1 } }, label: 'give him the slab with finger marks in', asking: 'show him the slab', short: 'something somebody tore with their hands',
    ask: ['...Somebody\'s held that.'], thanks: [nar('He puts his fingers in the holes. They go in as far as the second knuckle, and he leaves them there.'), 'No tools. ...No fire, either.', nar('He puts it up on the shelf over the anvil, where he can see it.'), 'I could do you a needle. You\'d want thread.'] });
  G.addStock('tansy', [{ id: 'highcoat', once: true, verb: 'have made', if: () => met('tansy_high'), cost: () => RL.costOf('highcoat'), line: 'Mind the ticket. It\'s holding the lining up.' },
    { service: true, key: 'highpocket', verb: 'have sewn', if: () => dead() && !H.st().pocket, name: () => 'a pocket, sewn shut', desc: () => 'She sews one of your pockets shut with giants\' thread, and leaves a gap the width of two fingers. In places where what you find isn\'t yours until you\'ve walked out with it, the first thing you pick up on each visit goes in there, and is yours at once.', cost: () => RL.costFor('high', 'thing', { highthread: 4 }), check: () => null, onBuy: () => { H.st().pocket = true; log('the pocket is sewn shut'); }, line: 'There. Things go in. Don\'t ask it to give change.' }, ...RL.gradeStock('highcoat')]);
  G.addStock('brannoch', [{ id: 'highneedle', once: true, verb: 'have made', if: () => met('brannoch_high'), cost: () => RL.costOf('highneedle'), line: 'It was straight when I got it. ...I left it straight.' }, ...RL.gradeStock('highneedle')]);

  // ---------------------------------------------------------------- calling him back
  RL.rematch({ boss: 'giant', key: 'high', zone: 'tw_giants1', name: 'the giant with your face', drops: { armour: 'highthread', weapon: 'highbutton', rare: 'highcrumb', oneoffs: ['highhat', 'highthimble', 'highphoto'] }, leaves: 'He leaves',
    rounds: { 1: { name: 'he has brought a second supper', setup: (e) => { e.suppers = 1; } }, 2: { name: 'he has been practising the ward', setup: (e) => { e.wardK = 0.6; } }, 3: { name: 'five sparks', setup: (e) => { e.fan = [-0.6, -0.3, 0, 0.3, 0.6]; } } } });
  G.registerEntityKind('highbean2', { layer: 2, remember: true, verb: () => 'pick it up', defaults: { solid: true, glyph: '●', color: '#8af0a0', light: { radius: 2.4, color: '#7af090', intensity: 0.9, flicker: 0.1 }, name: 'another bean', desc: 'It\'s the same as the first one. He must have a hole in that pocket.' },
    onBump: () => RL.call('giant', { text: 'It\'s warm, and it leans toward the stalk. If you put it in beside the first one, somebody up there will come and see who\'s in the garden.', label: 'plant it', no: 'leave it where it is', onCall: (z) => { const b = z.find('high_bean2'); if (b) z.remove(b); W.log('It goes in beside the first one. A long way up, a front door opens.', 'c-bad'); log('the giant is called'); } }) });
  const bean = (z) => { if (z.id === 'tw_highcave' && dead() && !RL.again('giant') && !z.find('high_bean2')) z.spawn({ kind: 'highbean2', id: 'high_bean2', x: H.PATCH.x + 12, y: H.PATCH.y + 5 }); };
  // one of the giants on the round doesn't look up, and every evening there's a bag at the foot of the stalk
  RL.night('highbag', 'the bag at the foot of the stalk', () => Math.round(RL.price('high') * 0.3), dead);
  const bag = (z) => { if (!dead()) return; if (z.id === 'tw_giants') { const e = z.find('high_man0'); if (e) e.desc = 'He hasn\'t looked up. He has two bags today, and one of them has your name on.'; } if (z.id === 'tw_highcave' && !z.find('high_bag')) z.spawn({ kind: 'thing', id: 'high_bag', x: H.PATCH.x - 14, y: H.PATCH.y + 4, solid: true, glyph: 'b', color: '#c8a070', sprite: ['  _)(_  ', ' / ·· \\ ', '| · @· |', ' \\____/ '], spriteAnchor: { x: 3, y: 3 }, footprint: true, spriteWhole: true, spriteBg: '#3a2a1c', spriteColor: (c) => (c === '·' ? '#ffec82' : c === '@' ? '#ffd27a' : null), light: { radius: 3, color: '#ffe27a', intensity: 0.7, flicker: 0.2, cold: true }, name: 'a bag', verb: () => null, desc: 'A drawstring bag as big as you are, let down on a length of thread. There are fireflies in it, and there\'s another one every evening.' }); };
  // the card he was sent. It has been answered
  G.data.zones.tw_giants1.entities.push(Object.assign(RL.card({ boss: 'giant', torn: 'torn', text: 'To you.\n\nIt has been answered, in handwriting you know: Will be there. Will bring the sword.' }), { x: 206, y: 14 }));

  // ---------------------------------------------------------------- notes
  const N = (id, title, o) => G.registerNote(Object.defineProperties({ id, cat: 'places', title }, Object.getOwnPropertyDescriptors(o)));
  N('n_high', 'the high ground', { get text() { const k = G.state && H.st(); return 'A moor with things lying about on it that somebody dropped from a long way up. There are caves under it, and a garden in the caves.' + (k && (k.path || []).length ? '\n\nThe stalk grows after a gloaming beetle that\'s sitting still above it. It never looks down.' : '') + (G.state && RL.been('high') && k && k.door ? '\n\nOn top of the cloud six giants go round and round, picking things off bushes. They\'re all the same giant. The door opens for anybody who comes home with a full bag.' : ''); } });
  N('n_hightroll', 'trolls', { text: 'They\'re the same stuff as the wall. Leave one alone for long and it tears a slab out and throws it, and the slab stays where it falls.\n\nWhen one of them dies the berries ripen all round it, and give a good light. They can see me in that light. In the dark they can\'t.' });
  N('n_highgiant', 'the giant with my face', { get text() { return 'He\'s the size of a barn, he\'s wearing what I\'m wearing, and he does what I\'d do. ' + (G.state && dead() ? 'Every time he\'d had enough he came back smaller. In the end he went out through a mousehole.\n\nThere\'s another of his beans lying in the garden.' : 'I got under the table. It\'s where I\'d have looked, too.'); } });
  N('n_highthorn', 'the thorns', { text: 'Cut one and there are two. The lamp of cinders burns the brown ones from end to end, and they\'re back in a few seconds. The green ones only hiss at it.\n\nThere are people in there. They\'re all looking at something.' });
  G.on('zone', (id, z) => { if (/^tw_high/.test(id)) { G.discover('n_high'); bean(z); } if (/^tw_(high|giants)/.test(id)) bag(z); if (id === 'tw_highcave') G.discover('n_hightroll'); if (id === 'tw_giants1' && !dead()) G.discover('n_highgiant'); if (id === 'tw_thorn') G.discover('n_highthorn'); });
  H.setBean = bean;
})();
