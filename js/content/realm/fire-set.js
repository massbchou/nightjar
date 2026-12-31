// The fire swamp and the hydra (65): what comes home from it: materials, gear, wants, stock, the belly bough (for the swamp and
// the labyrinth as well), rematch, notes, the card, chests and the orange plate. Which piece does what is decided in 71, section 6
// (it wins over 65 where they differ); numbers and prices come from REALM_ANCHORS. Loaded after fire-boss.js, whose rematch reads
// `f.extra` and `f.step` itself (fire, heads at the start, moves).
(function () {
  const W = G.world, RL = G.realm, F = RL.fire, P = F.plan, TWL = G.twilight, fx = W.fx, AS = W.CELL_ASPECT, I = G.registerItem, hash = fx.hash; if (!P) return;
  const log = (...a) => console.log('[fire]', ...a), art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), worn = (id) => Object.values(G.state.equip).includes(id), third = (id) => G.grades.of(id) >= 3, D2 = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS);
  const foe = (e) => e.kind === 'enemy' && !e.dead && !e.hidden, dead = () => RL.dead('hydra'), met = (id) => G.wants.met(id) > 0, never = (id) => !G.has(id) && !(G.state.everHad || {})[id], z0 = (id) => G.data.zones[id];

  // ================================================================ materials
  I({ id: 'firecinder', name: 'a live cinder', plural: 'live cinders', color: '#ff9a40', desc: 'A cinder that\'s been out of the fire for ages and is still glowing.', meta: art('ingredients', `
     .-~-.
   .' * . '.
  (  . * .  )
   '. * . .'
     '-.-'`) });
  I({ id: 'firescale', name: 'a blue scale', plural: 'blue scales', color: '#5a78e0', desc: 'A midnight-blue scale as big as a saucer. It had a chip in the edge yesterday, but the chip has grown back. (Tansy can use these on the breeches)', meta: art('ingredients', `
     .---.
    / . . \\
   | . . . |
    \\ . . /
     '._.'`) });
  I({ id: 'firetooth', name: 'a hydra\'s tooth', plural: 'hydra\'s teeth', color: '#f0e4d0', desc: 'A hydra\'s tooth as long as your hand, with a little smoke still coming out of the root. (Brannoch can use these on a blade)', meta: art('ingredients', `
    .---.
    |   |
     \\  |
      \\ |
       \\|`) });
  I({ id: 'firegrow', name: 'a tooth that\'s still growing', color: '#ffe8c8', desc: 'One of the hydra\'s teeth. It was as long as your thumb when you picked it up, and you\'ve already had to move it to a bigger pocket.', meta: art('keepsakes', `
    .-----.
    |  '  |
     \\  ' |
      \\   |
       \\ '|
        \\_|`) });

  // ================================================================ what you wear
  Object.assign(G.ABILITIES, { closes: 'the wound you\'ve just had closes, if nothing else touches you for three seconds (js/content/realm/fire-set.js; the scaled breeches)', ember: 'a coal is left in what you cut, and goes off when it dies (js/content/realm/fire-set.js; the ember blade)' });
  RL.gear({ id: 'firelegs', name: 'scaled breeches', ability: 'closes', color: '#5a78e0', does: 'the wound you\'ve just had closes again, if nothing else touches you for three seconds', third: 'it takes two seconds', desc: 'Quilted breeches with warm cinders sewn into them. Tansy sat on them all evening before she\'d let them go.', meta: art('gear', `
    .=======.
    |v)v|v)v|
    |)v)|)v)|
    |v)v^v)v|
    |)v| |)v|
    |v)| |v)|
    '--' '--'`) });
  RL.gear({ id: 'fireblade', name: 'the ember blade', ability: 'ember', color: '#ff8a40', does: 'whatever dies of your blows bursts, and sets fire to what\'s next to it', third: 'what it lights has a coal in it as well', desc: 'A black blade with a red line down the middle, bright enough to read by. Brannoch kept a bucket of water beside him while he was making it.', meta: art('gear', `
         /|
        /*|
       /*/
      /*/
     /*/
   _/*/_
   '-#-'
     #`) });
  RL.gear({ id: 'firelid', name: 'a stove lid', color: '#b0a498', does: 'a beetle you let go walks twice as long before it stops', desc: 'The lid off an old stove. It fits your jar better than the jar\'s own lid did.', meta: art('gear', `
      .-(o)-.
    .'       '.
   (___________)
    '---------'`) });

  const S = { cut: 0, cutT: 0, blood: null, kind: null, kindT: 0, jet: false, eat: null, good: false, brick: 0, brickT: 0, last: 0, coals: [], coalAt: -99, coalZ: null };
  G.on('load', () => Object.assign(S, { cut: 0, blood: null, kind: null, jet: false, eat: null, good: false, brick: 0, coals: [], coalAt: -99, coalZ: null }));
  G.on('rested', (why) => { S.good = false; if (why === 'woke' && G.has('firebrick') && S.last > 0) { S.brick = S.last; S.brickT = 30; W.log('The brick in your pocket has kept your last meal warm.', 'c-good'); } });

  // ================================================================ the belly: what food goes on doing
  RL.bough('belly', { name: 'the belly', color: '#e8784a', desc: 'A piece of red and orange wood, cut from a tree that leaned on a baker\'s chimney for a hundred years, and it smells of toast.', buds: ['a full stomach', 'a thick rind', 'a warm sap', 'a second stomach'],
    f1: ['second helping', 'Food goes on doing something for half a minute. After something hot, fire and hot ground do you half the harm. After something baked, your spells come back sooner. After something raw, you strike faster.'],
    f2: ['heartburn', 'After you\'ve eaten, the next spark from your wand is a jet of fire.'],
    x: ['cold plate', 'You can go on eating while you\'re being hit.'],
    y: ['one good meal', 'The first thing you eat between rests fills you right up, and whatever it does it does for twice as long.'] });
  const has = (k) => G.skills.has('belly_' + k), HOT = /stew|broth|soup|tea\b|porridge|potion|hot/i, RAW = /berr|apple|fish|mushroom|plum|pear|nut|cress|root|leaf|egg|weed|lettuce|carrot|turnip/i, COOKED = /smoked|pie|cake|bun|bread|tart|biscuit|sandwich|jam/i;
  const kindOf = (d) => (HOT.test(d.name) ? 'hot' : RAW.test(d.name) && !COOKED.test(d.name) ? 'raw' : 'baked');
  G.on('ate', (id) => {
    const d = G.data.items[id]; if (!d || !d.heal) return; S.last = d.heal; const twice = has('y') && !S.good; if (has('f2')) S.jet = true;
    if (has('f1')) { S.kind = kindOf(d); S.kindT = twice ? 60 : 30; W.log({ hot: 'You\'re warm right through, and fire won\'t hurt you so much for a bit.', baked: 'That sits nicely in your stomach, and your spells will come back sooner for a bit.', raw: 'That woke you up, and you\'ll strike faster for a bit.' }[S.kind], 'c-good'); }
    if (twice) { S.good = true; W.log('That was a proper meal.', 'c-good'); setTimeoutless(() => G.heal(G.stats().maxHp)); }
  });
  const soon = [], setTimeoutless = (f) => soon.push(f);   // done on the next frame: the engine heals after it says 'ate'
  G.addTune('attackTime', (v) => (S.kind === 'raw' ? v * 0.85 : v));

  // ================================================================ blows, both ways
  G.on('playerHurt', (info) => {
    if (!(info.amount > 0)) return; const z = W.zone; if (S.kind === 'hot' && /fire|flame|lava|hot|burn|column|ember/i.test(String(info.src || ''))) info.amount = Math.ceil(info.amount / 2);
    if (info.hit && has('x') && W._eat) { S.eat = W._eat; W._eat = null; }   // the engine would knock it out of your hand: it is put back on the next frame
    if (worn('firelegs') && info.hit) { S.cut = info.amount; S.cutT = third('firelegs') ? 2 : 3; S.cutZ = z; } else if (S.cut) S.cutT = Math.max(S.cutT, third('firelegs') ? 2 : 3);
  });
  const boom = (z, e) => {
    log('a coal goes off in', e.id); fx.wave(z, e.x, e.y, { r: 11, t: 0.35, glyphs: '*^', color: '#ffb040' }); fx.bits(z, e.x, e.y, { n: 24, speed: 30, glyphs: '*\'.', colors: ['#ffd070', '#ff8a30'] });
    for (const q of z.entities.slice()) if (q !== e && foe(q) && D2(q, e) < 14) { if (third('fireblade') && !q.boss) q.fireCoal = z.t; W.damageEnemy(q, Math.round(G.stats().atk * 0.7), { src: 'thorns', at: { x: q.x, y: q.y } }); }
  };
  G.on('meleeDealt', ({ e, z }) => {
    if (worn('fireblade') && !e.boss) e.fireCoal = z.t;
    if (S.blood && S.blood.z === z) { const p = z.player, o = z.entities.filter((q) => q !== e && foe(q) && D2(q, p) < 24 && z.canSee(q.x, q.y)).sort((a, b) => D2(a, p) - D2(b, p))[0]; S.blood.quiet = 0; S.blood.bite = { t: z.t, x: (o || e).x, y: (o || e).y }; if (o) W.damageEnemy(o, Math.round(G.stats().atk * 0.6), { src: 'thorns', at: { x: o.x, y: o.y } }); }
  });
  G.on('kill', (e, z) => {
    if (e.fireCoal != null && worn('fireblade')) boom(z, e);
    if (z.id !== 'tw_fire' || e.enemy !== 'twbaked') return; G.gain(RL.ff('fire', 'creature', 1 / 3)); if (hash(e.x, e.y, Math.floor(z.t * 10)) < 0.35) { G.give('firecinder', 1); z.float(e.x, e.y, '+ cinder', '#ff9a40', 0.9); }
  });
  // heartburn: the spark leaves as a jet
  G.on('wandSpark', (t, z) => {
    if (!S.jet || !has('f2')) return; S.jet = false; const p = z.player, l = Math.max(1, D2(t, p)), ux = (t.x - p.x) / l, uy = (t.y - p.y) * AS / l, C = []; for (let y = -12; y <= 12; y++) for (let x = -24; x <= 24; x++) { const a = x * ux + y * AS * uy, b = Math.abs(-x * uy + y * AS * ux); if (a > 1 && a < 22 && b < 1 + a * 0.2 && !z.opaqueAt(p.x + x, p.y + y)) C.push([p.x + x, p.y + y, a / 22]); }
    log('heartburn'); fx.add(z, { life: 0.6, layer: 'air', draw(pen, q, k) { for (const [x, y, a] of C) { const h = (1 - a * 0.5) * (1 - k) * (0.6 + 0.6 * hash(x, y, Math.floor(q * 24))); if (h > 0.2) pen.put(x, y, h > 0.6 ? '*' : '^', fx.heat(Math.min(1, h + 0.2)), fx.fade(fx.heat(h), 0.8)); } } });
    const on = new Set(C.map(([x, y]) => x + ',' + y)); for (const e of z.entities.slice()) if (foe(e) && W.spriteCells(e).some((c) => on.has(c.x + ',' + c.y))) W.damageEnemy(e, Math.round(G.stats().atk * 1.5), { src: 'spell', at: { x: e.x, y: e.y } });
  });

  // ================================================================ a live coal: a vent of your own
  const EVERY = 20; I({ id: 'firecoal', name: 'a live coal', carried: true, color: '#ff8a30', desc: 'A live coal that hums to itself. (in the realm, use it from your hand: set it down, and after four pops there\'s a column of fire on it. It comes back to you)', meta: art('carried', `
      .-"-.
    .' * * '.
   ( * (@) * )
    '. * * .'
      '-.-'`) });
  RL.hand({ id: 'firecoal', name: 'a live coal', glyph: '•', color: '#ff8a30', verb: 'set the coal down', auto: true, can: (z) => G.has('firecoal') && !S.coals.some((c) => c.z === z), use(z, dx, dy) {
    if (S.coalZ === z && z.t - S.coalAt < EVERY) { z.float(z.player.x, z.player.y - 1, 'not yet', '#ff9a50', 0.6); return false; }
    const p = z.player; let x = p.x, y = p.y; for (let i = 1; i <= 9; i++) { const a = p.x + dx * i, b = p.y + Math.round(dy * i / AS); if (!z.inside(a, b) || z.tileSolid(a, b)) break; x = a; y = b; } S.coals.push({ z, x, y, t: 0, n: 0 }); log('coal down at', x, y); return true;
  } });
  function coalFrame(z, dt) {
    for (const c of S.coals.slice()) {
      if (c.z !== z) { S.coals.splice(S.coals.indexOf(c), 1); continue; } c.t += dt; const n = Math.floor(c.t); if (n !== c.n && n <= 4) { c.n = n; fx.wave(z, c.x, c.y, { r: 1.6 * n, t: 0.3, glyphs: '*•', color: '#ffb040' }); }
      if (c.t >= 4) { c.hitT = (c.hitT || 0) - dt; if (c.hitT <= 0) { c.hitT = 0.75; for (const e of z.entities.slice()) if (foe(e) && W.spriteCells(e).some((q) => D2(q, c) < 6.5)) W.damageEnemy(e, Math.round(G.stats().atk * 0.8), { src: 'spell', at: { x: e.x, y: e.y } }); if (D2(z.player, c) < 6) RL.hurt(z, { raw: RL.T.raw('fire', 'chip'), name: 'a column of fire', hazard: true }); if (z.hydra && F.hydra.char) for (const s of z.hydra.stumps || []) if (Math.abs(s.x - c.x) < 14 && c.y < F.hydra.foot(c.x) + 9) F.hydra.char(z, z.hydra, s, 'your own coal'); } }
      if (c.t >= 7) { S.coals.splice(S.coals.indexOf(c), 1); S.coalAt = z.t; S.coalZ = z; z.float(z.player.x, z.player.y - 1, 'tss', '#ff9a50', 0.6); }
    }
  }
  I({ id: 'fireblood', name: 'fiery blood', plural: 'bottles of fiery blood', color: '#ff5a3a', desc: 'A bottle of fiery blood that goes round and round by itself. (use it: for one fight a second head on your shoulder bites something else each time you strike)', use() {
    const z = W.zone; if (!z || z.dying) return G.ui.toast('Not here.'); if (S.blood) return G.ui.toast('There isn\'t room on your shoulder for another.'); if (!G.take('fireblood', 1)) return; S.blood = { z, t: 0, quiet: 0 }; W.log('Your shoulder itches, and a small hydra\'s head grows out of it and looks at you.', 'c-magic'); log('a second head');
  }, meta: art('tools', `
      .=.
      | |
     /~~~\\
    ( (@) )
     '---'`) });
  I({ id: 'firebottle', name: 'a bottle that bursts', plural: 'bottles that burst', color: '#ff9a50', desc: 'A bottle with a cinder corked up inside it. Junior only carries them one at a time. (in the realm, throw it from your hand: it bursts where it lands)', meta: art('tools', `
      .=.
      |!|
     / * \\
    |*   *|
     '---'`) });
  RL.hand({ id: 'firebottle', name: 'a bottle that bursts', glyph: '!', color: '#ff9a50', verb: 'throw a bottle', auto: true, n: () => G.qty('firebottle'), can: () => G.qty('firebottle') > 0, use(z, dx, dy) {
    const p = z.player, from = [p.x, p.y]; let x = p.x, y = p.y; for (let i = 1; i <= 16; i++) { const a = p.x + dx * i, b = p.y + Math.round(dy * i / AS); if (!z.inside(a, b) || z.opaqueAt(a, b)) break; x = a; y = b; if (z.entities.some((e) => foe(e) && W.occupies(e, a, b))) break; } if (!G.take('firebottle', 1)) return false;
    fx.add(z, { life: 0.3, layer: 'air', draw(pen, t, k) { pen.put(from[0] + (x - from[0]) * k, from[1] + (y - from[1]) * k - 3 * Math.sin(k * 3.14), '!', [255, 170, 90], null); } });
    TWL.rfx.later(z, 0.3, () => { fx.wave(z, x, y, { r: 9, t: 0.35, glyphs: '*^', color: '#ffb040' }); fx.shake(z, 4, 0.2); fx.bits(z, x, y, { n: 26, speed: 30, glyphs: '*\'.', colors: ['#ffd070', '#ff8a30', '#bfe8d0'] }); for (const e of z.entities.slice()) if (foe(e) && W.spriteCells(e).some((c) => Math.hypot(c.x - x, (c.y - y) * AS) < 9)) W.damageEnemy(e, Math.round(G.stats().atk * 1.6), { src: 'spell', at: { x: e.x, y: e.y } }); }); return true;
  } });

  // ================================================================ kept, eaten, or in a pot
  I({ id: 'firechop', name: 'a hydra chop', color: '#e88a5a', heal: 900, desc: 'The smallest hydra chop there was. It hangs over both sides of the plate.', meta: art('food', `
     .--.
   .'    '.__.-.
  (   ()   __   )
   '.____.'  '-'`) });
  const pots = (n) => () => 'A clay pot with ' + (n > 1 ? 'two heads' : 'a head') + ' in it the size of ' + (n > 1 ? 'walnuts' : 'a walnut') + '. ' + ['It\'s asleep.', 'It has got as far as the rim.', 'It\'s looking over the rim.', 'It needs a bigger pot.'][Math.min(3, Math.floor((G.state.playTime || 0) / 1800) % 4)];
  for (const [id, n, name] of [['firepot1', 1, 'a head in a pot'], ['firepot2', 2, 'two heads in a pot']]) I({ id, name, color: '#6a82d6', get desc() { return pots(n)(); }, meta: art('keepsakes', n > 1 ? `
   (oo) (oo)
     \\\\ //
    .-----.
    \\     /
     '---'` : `
      (oo)
       ||
    .-----.
    \\     /
     '---'`) });
  I({ id: 'firebrick', name: 'a warm brick', carried: true, color: '#c86a4a', desc: 'A warm brick from one of the farm\'s chimneys. (when you wake up, your last meal mends you once more, over half a minute)', meta: art('carried', `
    .---------.
   /         /|
  /_________/ |
  |  .   .  | /
  |_________|/`) });
  I({ id: 'firevent', name: 'a vent stone', color: '#c89a80', desc: 'A flat ring of rock with a scorched hole in the middle. A little smoke comes out of it now and then.', meta: art('keepsakes', `
     .--===--.
   .'  .***.  '.
  (   ( *** )   )
   '.  '***'  .'
     '--===--'`) });

  // ================================================================ every frame, and what shows on you
  G.on('worldframe', (z, dt) => {
    if (z.dying) return; while (soon.length) soon.shift()(); if (S.eat) { if (!W._eat && G.has(S.eat.id)) W._eat = S.eat; S.eat = null; }
    if (S.cut && ((S.cutT -= dt) <= 0 || !worn('firelegs'))) { if (worn('firelegs') && G.state.hp > 0) { G.heal(S.cut); z.float(z.player.x, z.player.y - 1, '+' + S.cut, '#7ff0d8', 0.9); log('breeches close', S.cut); } S.cut = 0; }
    if (S.kind && (S.kindT -= dt) <= 0) { S.kind = null; } if (S.kind === 'baked') for (const k in W.cd.spells) if (W.cd.spells[k] > 0) W.cd.spells[k] -= dt / 3;
    if (S.brick > 0) { S.brickT -= dt; S.brickA = (S.brickA || 0) + S.last * dt / 30; if (S.brickA >= 1) { const n = Math.floor(S.brickA); S.brickA -= n; G.heal(n); } if (S.brickT <= 0) S.brick = 0; }
    if (S.blood) { S.blood.t += dt; S.blood.quiet += dt; if (S.blood.z !== z || (S.blood.quiet > 20 && !(z.combatT > 0))) { S.blood = null; W.log('The head on your shoulder yawns and goes back in.', 'muted'); } }
    coalFrame(z, dt); if (worn('firelid')) for (const b of RL.beetle.out(z)) { const was = b.lidG || 0; if (b.gone > was) b.gone = was + (b.gone - was) / 2; b.lidG = b.gone; }
  });
  TWL.gearDraw.push((pen, t, z, p) => {
    if (S.cut) { const k = 1 - S.cutT / (third('firelegs') ? 2 : 3); for (const s of [-1, 1]) pen.put(p.x + s * (3 - 2 * k), p.y, s < 0 ? '(' : ')', [127, 240, 216]); }
    if (S.kind) { const c = { hot: [255, 150, 80], baked: [230, 200, 130], raw: [150, 220, 120] }[S.kind], a = t * 2; pen.put(p.x + Math.cos(a) * 2.4, p.y + Math.sin(a) * 1.2, { hot: '~', baked: '°', raw: '\'' }[S.kind], c); }
    if (S.blood) { const b = S.blood.bite, k = b && z.t - b.t < 0.25 ? Math.sin((z.t - b.t) / 0.25 * 3.14) : 0, x = p.x - 2 + (b ? (b.x - p.x + 2) * k * 0.8 : 0), y = p.y - 1 + (b ? (b.y - p.y + 1) * k * 0.8 : 0); if (k) for (let i = 1; i < 8; i++) pen.put(p.x - 1 + (x - p.x + 1) * i / 8, p.y - 1 + (y - p.y + 1) * i / 8, '=', [90, 120, 224]); pen.put(x - 1, y, k ? '<' : '(', [120, 150, 240]); pen.put(x, y, 'o', [255, 74, 184], [26, 34, 88]); pen.put(x + 1, y, k ? '>' : ')', [120, 150, 240]); }
    for (const e of z.entities) if (e.fireCoal != null && !e.dead && !e.hidden && worn('fireblade')) pen.put(e.x, e.y, '•', fx.heat(0.65 + 0.3 * Math.sin(t * 6 + e.x)));
    for (const c of S.coals) if (c.z === z) { const up = c.t >= 4, R = 6; if (!up) { pen.put(c.x, c.y, '•', fx.heat(0.9)); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = c.n * R / 4; if (c.n) pen.put(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r / AS, '*', fx.heat(0.6)); } } else for (let j = 3; j >= -11; j--) for (let i = -R; i <= R; i++) { const n = fx.soft((i + c.x) * 0.45, j * 0.4 + t * 13), u = Math.abs(i) / R, h = (1.05 - u * u * 0.6 - Math.max(0, -j) / 24) * (0.6 + 0.5 * n); if (j > 0 && u * u + (j / 3.3) ** 2 > 1) continue; if (h > 0.3) pen.put(c.x + i, c.y + j, n > 0.6 ? '*' : '^', fx.heat(Math.min(1, h + 0.2)), fx.fade(fx.heat(h), 0.9)); } }
  });

  // ================================================================ the people
  const nar = (text) => ({ who: '', text }), arts = {}; for (const w of Object.values(G.data.wants)) if (w.art) arts[w.who] = { art: w.art, name: w.name };
  const want = (who, o) => { G.registerWant(Object.assign({ who, token: () => 1 }, arts[who], o)); };
  want('tansy', { id: 'tansy_fire', order: 70, again: 'tansy1', if: () => G.has('firecinder') || dead(), need: { items: { firecinder: 3 } }, label: 'give her three live cinders', asking: 'ask why she\'s sewing in gloves', short: 'something to keep her hands warm that isn\'t a cat',
    ask: ['It\'s my hands, dear. They get so cold that I can\'t thread a needle. I\'ve tried warming them on the cat, but he will keep getting up.'], thanks: [nar('She drops the cinders into an old sock, ties a knot in it, and holds it in her lap.'), 'Oh, that\'s lovely, dear, that\'s much better than the cat. I could sew some of these into a pair of breeches for you, and you\'d heal up in no time. Come and see me when you\'ve got some more.'] });
  want('mags', { id: 'mags_fire', name: 'Mags', order: 71, if: () => G.has('firevent') || dead(), need: { items: { firevent: 1 } }, label: 'give her the vent stone', asking: 'ask what the empty place in the window is for', short: 'a real vent stone for her window',
    ask: ['I want something in that window that nobody else has got, dear. I used to have a stuffed pike in it, but it frightened the children, and then it started frightening me.'], thanks: [nar('She puts it in the middle of the window. A thread of smoke comes up out of it and flattens against the glass.'), 'Oh, it looks marvellous, dear, and it\'s hardly smoking at all! I shall tell everybody that it\'s still joined up to something.'] });
  want('oswin', { id: 'oswin_fire', plain: true, order: 72, again: 'oswin1', free: true, if: dead, need: {}, label: 'tell him what time it is out there', asking: 'ask why he keeps looking at his watch', short: 'to know what time it is out there',
    ask: ['I\'d only just finished drawing that swamp, and when I came back the same way it was on fire, so I had to draw it again. My watch said five to seven both times. I\'m sorry to ask, but could you tell me what time it is out there?'], thanks: [nar('He takes his watch off, looks at the back of it, and puts it on again.'), 'So it\'s five to seven out there as well. Thank you for telling me. I\'d been hoping that my watch was broken, because then I could have had it mended.'] });
  // she isn't on the log: her asking goes in front of her own talk, in the village
  G.on('zone', (id, z) => { if (id !== 'village') return; for (const e of z.entities) if (e.id === 'mags' && e.talk && !e.fireAsk) { e.fireAsk = true; const own = e.talk; e.talk = (...a) => { const c = TWL.askFor('mags'); if (!c.length) return own(...a); G.ui.dialog([{ who: 'Mags the apothecary', text: 'Come in, dear, and shut the door. You smell of smoke.' }], c.concat({ label: 'talk', fn: () => own(...a) })); }; } });
  G.addStock('tansy', [{ id: 'firelegs', once: true, verb: 'have made', if: () => met('tansy_fire') || G.has('firelegs'), cost: () => RL.costOf('firelegs'), line: 'Breathe in, dear. I\'ve been sitting on them for you, to keep them warm.' }, ...RL.gradeStock('firelegs')]);
  G.addStock('brannoch', [{ id: 'fireblade', once: true, verb: 'have made', if: () => G.has('firecinder') || G.has('fireblade'), cost: () => RL.costOf('fireblade'), line: 'Careful, it\'s still hot. ...I put it down on my good table, and now I need a new table.' }, ...RL.gradeStock('fireblade'),
    { service: true, key: 'fire_stove', verb: 'have made', if: () => dead() && !G.flag('fireStove'), name: () => 'a stove for the square', desc: () => 'An iron stove for people to sit round, to stand in the square where the sky comes in.', cost: () => RL.costFor('fire', 'thing', { firecinder: 8 }), onBuy: () => { G.setFlag('fireStove'); }, line: 'I\'ve put your cinders in, so it won\'t go out. ...I\'ll carry it there for you.' }]);
  G.addStock('junior', [{ id: 'firebottle', if: () => G.has('firecinder') || !!(G.state.everHad || {}).firebottle, cost: () => RL.costFor('fire', 'use', { firecinder: 1 }), line: 'It will burst where it lands, so please do not drop it in here.' }]);
  // the stove, in the ring of benches under the hole in the roof
  const STOVE = [['  ▐▌  ', '  ▐▌  ', '.====.', '|(**)|', "'=--='"], ['  ▐▌  ', '  ▐▌  ', '.====.', '|(*\')|', "'=--='"]];
  TWL.logEnter.push((z) => { if (!z || z.id !== 'tw_log' || !G.flag('fireStove') || z.find('tw_firestove')) return; const at = RL.freeNear(z, 112, 25); if (!at) return; z.spawn({ kind: 'thing', id: 'tw_firestove', x: at.x, y: at.y, solid: true, footprint: true, glyph: '#', color: '#c89070', sprite: STOVE[0], spriteAnchor: { x: 3, y: 4 }, spriteBg: '#1e1614', name: 'the stove', desc: 'The stove is warm all the way round, and there\'s a pair of socks drying on the rail.', light: { radius: 11, color: '#ff9a50', intensity: 0.9, flicker: 0.2 }, onTick(e) { e.sprite = STOVE[Math.floor(z.t * 4) % 2]; } }); });

  // ================================================================ calling it back
  RL.rematch({ boss: 'hydra', key: 'fire', zone: 'tw_fire1', name: 'the hydra', tough: false, again: { first: { item: 'firecoal', at: 'tw_firecoal', how: 'Pick up the live coal, beside the heap the hydra left.' }, at: 'tw_firehearth', how: 'Put the live coal in the warm hole, in the heap the hydra left.' }, drops: { armour: 'firescale', weapon: 'firetooth', rare: 'fireblood', oneoffs: ['firechop', 'firepot1', 'firepot2'] }, rounds: { 1: { name: 'more fire in it', setup: () => {} } },
    won: (n) => 'The hydra has run out of fire again. That makes ' + n + '. The most heads you\'ve had up at once is ' + (G.state.counters.hydraMost || 0) + '.' });

  // ================================================================ lying about in both places
  const add = (id, list) => { z0(id).entities = (z0(id).entities || []).concat(list); }, onEnter = (id, f) => { const d = z0(id), was = d.onEnter; d.onEnter = (z) => { if (was) was(z); f(z); }; };
  const chest = (id, x, y, name, text, k, items) => ({ kind: 'chest', id: 'fire:' + id, x, y, glyph: '▣', color: '#ffb070', name, text, fireflies: Math.round(RL.price('fire') * k), items });
  G.registerEntityKind('twfireleft', { layer: 2, verb: () => 'take it', defaults: { solid: false, glyph: '•', color: '#ff9a40' }, onStep(e, z) { z.remove(e); G.give(e.item, e.q || 1); if (e.said) W.log(e.said, 'c-good'); log('taken:', e.item); } });
  const left = (z, id, x, y, item, sprite, color, name, desc, said) => { if (!never(item) || z.find(id)) return; const at = RL.freeNear(z, x, y); if (at) z.spawn({ kind: 'twfireleft', id, x: at.x, y: at.y, item, sprite, spriteAnchor: { x: sprite[0].length >> 1, y: sprite.length - 1 }, color, spriteBg: '#1a1010', name, desc, said, light: { radius: 6, color, intensity: 0.8, flicker: 0.2 } }); };
  const HUTPOT = { x: RL.fen.hut.x + 7, y: RL.fen.hut.y - 1 };
  onEnter('tw_fire', (z) => {
    G.discover('n_fire'); const box = (id, x, y, name, text, k, items) => { const at = RL.freeNear(z, x, y); if (at && !z.find('fire:' + id)) z.spawn(chest(id, at.x, at.y, name, text, k, items)); };
    box('mill', 334, 121, 'a flour bin', 'The flour has baked into one solid block, and there\'s something in the middle of it.', 0.03, [{ id: 'firecinder', q: 5 }]);
    box('byre', 345, 137, 'a cooker', 'There\'s nothing cooking on the hob, but you take the lid, which is a good one.', 0.02, [{ id: 'firelid' }, { id: 'firecinder', q: 2 }]);
    box('bowl', 330, 53, 'a sea chest', 'The chest must have come out here by boat, when there was still a lake. It\'s full of fish hooks, and there\'s a drawer underneath.', 0.08, [{ id: 'firecinder', q: 10 }]);
    left(z, 'tw_firevent', 322, 74, 'firevent', ['.-=-.', '(***)', "'-=-'"], '#ffb070', 'a vent stone', 'A small vent stone, all by itself on the bed of the lake and not joined to anything any more.', 'The vent comes up in your hands. It\'s only a ring of stone with a hole through it.');
    if (!z.find('tw_firepot')) { const at = RL.freeNear(z, HUTPOT.x, HUTPOT.y + 1); if (at) z.spawn({ kind: 'thing', id: 'tw_firepot', x: at.x, y: at.y, solid: true, glyph: '∪', color: '#ff9a4a', name: 'a ladle', verb: () => 'have some stew', desc: 'A ladle hooked on the edge of your pot. The stew has boiled down a good deal since you were last here.', onBump: () => { const d = G.zoneData('tw_fire'), max = G.stats().maxHp; if (d.stewZ === z) { W.logOnce('fire:stew', 'You\'ve scraped the pot clean, so there won\'t be any more for a while.', 'muted'); return; } if (G.state.hp >= max) { W.logOnce('fire:full', 'You\'re not hungry.', 'muted'); return; } stewZ = z; G.heal(max); S.last = 220; W.log('You eat the stew standing up, straight out of the ladle. It has boiled down to nearly all mushroom.', 'c-good'); z.find('tw_firepot').glyph = '·'; } }); }
  });
  let stewZ = null;
  z0('tw_fire1').entities.push(Object.assign(RL.card({ boss: 'hydra', torn: 'chewed', text: 'For the one under the hill.\n\nHow many will be coming?  -three-  -four-  -five-  -six-  -seven-' }), { x: 28, y: 31 }));
  const M = { x: 90, y: 32 };
  F.after = (z) => {   // the heap: what it leaves, and the hearth in it
    left(z, 'tw_firecoal', M.x - 12, M.y + 2, 'firecoal', ['.-.', '(@)', "'-'"], '#ff8a30', 'a live coal', 'A live coal that rolled out of the heap by itself.', 'The coal doesn\'t burn you. It pops four times and goes quiet again.');
    left(z, 'tw_firegrow', M.x + 12, M.y + 2, 'firegrow', ['|\\', '|/'], '#ffe8c8', 'a tooth', 'One of the hydra\'s teeth, standing on its root. It\'s taller than it was a minute ago.', 'You pick up the tooth, and it goes on growing in your hand.');
    if (!z.find('tw_firehearth')) z.spawn({ kind: 'thing', id: 'tw_firehearth', x: M.x, y: M.y, solid: true, footprint: true, glyph: '∩', color: '#ffb050', sprite: ['.---.', '( ∩ )', "'- -'"], spriteAnchor: { x: 2, y: 1 }, spriteBg: '#2a1410', name: 'a warm hole', verb: () => 'look in', desc: 'A warm hole going down between the stones of the heap. Slow breaths are coming up out of it.', light: { radius: 7, color: '#ff8a40', intensity: 0.7, flicker: 0.3 },
      onBump: () => { if (!G.has('firecoal')) { W.logOnce('fire:hearth', 'There\'s a round hollow in there, and it\'s hot.', 'muted'); return; } if (!RL.call('hydra', { text: 'There\'s a place in there the size of your coal. You\'d get the coal back afterwards, along with whatever is breathing in there.', label: 'put the coal in', no: 'keep hold of it', onCall: () => { W.log('The heap heaves, stones run down both sides of it, and something underneath breathes in.', 'c-magic'); G.enterZone('tw_fire1'); } })) W.logOnce('fire:hearth2', 'The hole isn\'t quite cold.', 'muted'); } });
  };
  onEnter('tw_fire1', (z) => {
    G.discover('n_hydra'); if (!RL.standing('hydra')) F.after(z);
    let sx = 2; while (z.tileSolid(sx, 28) || !z.tileAt(sx, 28).name || z.tileAt(sx, 28).name === 'nothing') sx++;   // on the rock beside the way in
    z.spawn({ kind: 'thing', id: 'tw_firescratch', x: sx + 1, y: 28, solid: true, glyph: '¦', color: '#d8b8a0', sprite: ['¦¦¦¦'], spriteAnchor: { x: 1, y: 0 }, spriteBg: '#2a1c20', name: 'scratches on the stone', get desc() { const n = G.state.counters.hydraMost || 0; return n ? 'Scratches in the stone, for keeping count. There are ' + n + ', in fives, and that\'s the most heads you\'ve had looking at you at once.' : 'Three scratches in the stone, with room for a great many more.'; } });
  });

  // ================================================================ the farm: four kitchens and one fire (65, "Light the right house")
  // Every EVERY seconds the fire comes in under the barn and goes along till it finds a chimney with its flap open: barn, byre, mill,
  // house. All four shut, and it comes out of the privy. Each flap is on one rod with the next house's, so pulling one turns two
  // (the house's own turns alone). The bell hangs over the house, in glass. The state is saved: zoneData('tw_fire').flaps, true: shut
  const FARM = { order: ['barn', 'byre', 'mill', 'house'], rod: { barn: 'byre', byre: 'mill', mill: 'house' }, every: 8, near: 85, w: 9 }, at = (id) => P.vents.find((v) => v.id === id);
  const flaps = () => { const d = G.zoneData('tw_fire'); return d.flaps || (d.flaps = {}); }, runsTo = () => FARM.order.find((id) => !flaps()[id]) || 'privy', PLATE = RL.plate('orange', { gift: 'firebrick', x: 273, y: 131, text: 'You take the orange plate out of the ash. It must have been up there with the bell.' });
  F.farm = { FARM, flaps, runsTo, pull(id) { const f = flaps(); f[id] = !f[id]; const o = FARM.rod[id]; if (o) f[o] = !f[o]; log('the flap in the', id, 'is pulled; the fire goes to the', runsTo()); W.log(o ? 'The rod goes round, and another one goes round with it in the next house.' : 'The rod goes round.', 'muted'); } };
  G.registerEntityKind('fireflap', { layer: 2, remember: true, verb: () => 'pull', defaults: { solid: true, glyph: '╪', color: '#d0c0b0', spriteBg: '#2a1712', name: 'a rod with a handle' },
    init(e) { Object.defineProperty(e, 'desc', { configurable: true, get: () => 'This rod works the flap in the chimney, and it goes on through the wall to the next house. The flap is ' + (flaps()[e.house] ? 'shut' : 'open') + '.' }); }, onBump(e, z) { F.farm.pull(e.house); fx.bits(z, e.x, e.y, { n: 6, glyphs: '\'.', colors: ['#d0c0b0'], speed: 8, life: 0.3 }); } });
  onEnter('tw_fire', (z) => {
    for (const id of FARM.order) { const v = at(id), q = RL.freeNear(z, v.x + 8, v.y - 1); if (q && !z.find('tw_flap-' + id)) z.spawn({ kind: 'fireflap', id: 'tw_flap-' + id, house: id, x: q.x, y: q.y }); }
    const S0 = z.fireVents, L = FARM.order.concat('privy').map((id) => Object.assign({}, at(id), { w: FARM.w, w0: FARM.w, st: 'rest', t: 0, n: 0, wide: false, off: true, farm: true })); S0.L.push(...L); z.farm = { t: 0, L, run: null }; if (G.zoneData('tw_fire').bell) z.spawn(Object.assign({}, PLATE));
    // the flaps in the chimneys, and the fire going along under the street
    fx.add(z, { life: 1e9, draw(pen) {
      for (const id of FARM.order) { const v = at(id), q = P.rooms.find((r) => r.id === id), cx = q.x + (q.w >> 1), shut = flaps()[id]; for (let i = -2; i <= 0; i++) pen.put(cx + i, q.y - 1, shut ? '▬' : i === -1 ? '│' : ' ', shut ? [240, 226, 208] : [150, 120, 104], [42, 23, 18]); if (!v) continue; }
      const r = z.farm.run; if (!r) return; const k = Math.min(1, r.t / 1.6), n = r.path.length - 1; for (let i = 0; i < n; i++) { const [a, b] = [r.path[i], r.path[i + 1]], m = Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))); for (let j = 0; j <= m; j++) { const u = (i + j / m) / n, d = k - u; if (d < 0 || (d > 0.5 && k < 1)) continue; const x = Math.round(a.x + (b.x - a.x) * j / m), y = Math.round(a.y + (b.y - a.y) * j / m), h = Math.max(0.25, 0.9 - d) * (k < 1 ? 1 : Math.max(0, 1 - (r.t - 1.6) / 2)); if (h > 0.1) for (const o of [0, 1]) pen.put(x, y + o, '~', fx.heat(h), fx.fade(fx.heat(h * 0.8), 0.7)); } }
    } });
  });
  const BELL = { x: 269, y: 124 };
  function lit(z, id) {
    const d = G.zoneData('tw_fire'); log('the fire comes up in the', id); if (id === 'privy') { const v = at('privy'); W.logOnce('fire:privy', 'The fire comes up through the privy, and the seat goes first.', 'c-acc'); fx.add(z, { life: 1.6, layer: 'air', draw(pen, t, k) { const x = v.x + 34 * k, y = v.y - 26 * Math.sin(k * 3.14); ['.--.', '(  )', "'--'"].forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(Math.round(x) + i, Math.round(y) + j, c, [220, 200, 170]); })); } }); }
    if (id !== 'house') return; if (!d.bell) { d.bell = 1; W.log('The glass runs off the bell, and it rings for dinner.', 'c-good'); fx.bits(z, BELL.x + 3, BELL.y + 2, { n: 40, w: 7, h: 4, speed: 12, glyphs: '\'.,', colors: ['#bfe8d0', '#a8dcc0'] }); z.spawn(Object.assign({}, PLATE)); W.log('Something orange falls out of the bell, into the ash by the wall.', 'c-acc'); }
    for (let i = 0; i < 3; i++) TWL.rfx.later(z, i * 0.9, () => { fx.wave(z, BELL.x + 3, BELL.y + 2, { r: 30, t: 0.9, glyphs: '♪·', color: '#ffd080', thick: 2 }); }); if (G.sound && G.sound.play) { /* the bell has no sound of its own yet */ }
  }
  const frame0 = z0('tw_fire').onFrame; z0('tw_fire').onFrame = (z, dt) => {
    frame0(z, dt); const f = z.farm, p = z.player; if (!f || (z.fireVents && z.fireVents.cold)) return; const on = f.L.find((v) => !v.off); if (f.run) f.run.t += dt;
    if (on) { if (on.st === 'blow' && !f.lit) { f.lit = true; lit(z, on.id); } if (f.lit && on.st === 'rest') { on.off = true; f.lit = false; f.run = null; f.t = 0; } return; }
    if (Math.hypot(p.x - 318, (p.y - 128) * AS) > FARM.near) { f.t = Math.min(f.t, 3); return; } f.t += dt; if (f.t < FARM.every && !f.run) return;
    if (!f.run) { const to = runsTo(), i = FARM.order.indexOf(to), way = (i < 0 ? FARM.order.concat('privy') : FARM.order.slice(0, i + 1)).map(at); f.run = { t: 0, to, path: [{ x: 262, y: 119 }].concat(way) }; return; }
    if (f.run.t > 1.6) { const v = f.L.find((q) => q.id === f.run.to); v.off = false; v.st = 'pop'; v.t = 0; v.n = 0; v.wide = false; }
  };

  // ================================================================ a beetle down a vent
  // Let one go into a vent that's resting and it walks out, a few seconds later, where that vent's fire would come up if you shut
  // it: the vent it's joined to; at the farm, the chimney the fire will go to next; on the hydra's floor, the next vent to blow.
  // While it's under the ground it counts as in your bag, so leaving, dying or saving can't lose it.
  const BUG = 'gloambeetle', BUGT = 2.6, purse = (n) => { const v = G.state.inv; v[BUG] = (v[BUG] || 0) + n; if (v[BUG] <= 0) delete v[BUG]; };
  const outOf = (z, v) => (v.farm ? at(runsTo()) : v.to ? z.fireVents.L.find((q) => q.id === v.to) : z.fireVents.L.filter((q) => q !== v && !q.off).sort((a, b) => (b.st === 'pop') - (a.st === 'pop') || b.t - a.t)[0]);
  F.bugs = (z, dt) => {
    const S0 = z.fireVents; if (!S0) return; const U = z.fireBugs = z.fireBugs || [];
    for (const b of RL.beetle.out(z)) { if (b.t < 0.15) continue; const v = S0.L.find((q) => Math.abs(q.x - b.x) <= 2 && Math.abs(q.y - b.y) <= 1); if (!v || b.fromVent === v.id || (v.st !== 'rest' && !v.off) || (v.farm && z.farm.L.some((q) => !q.off)) || F.vents.cover(z, v)) continue; const to = outOf(z, v); if (!to) continue;
      z.remove(b); b.dead = true; purse(1); U.push({ from: v, to, t: 0 }); z.float(v.x, v.y - 1, 'plip', '#8ab0ff', 0.7); W.logOnce('fire:bug', 'The beetle walks over the edge of the vent without looking, and its light goes off under the ground.', 'c-acc'); log('a beetle goes down', v.id, 'and will come up at', to.id); }
    for (const u of U.slice()) { u.t += dt; if (u.t < BUGT) continue; U.splice(U.indexOf(u), 1); if (!(G.qty(BUG) > 0)) continue; const s = Math.sign(z.player.x - u.to.x) || 1, q = RL.freeNear(z, u.to.x + s * 5, u.to.y); if (!q) continue; purse(-1); const b = RL.beetle.release(z, q.x, q.y, s, 0); b.fromVent = u.to.id; fx.bits(z, q.x, q.y, { n: 8, glyphs: '·\'', colors: ['#8ab0ff', '#e890c8'], speed: 10, life: 0.5 }); fx.wave(z, u.to.x, u.to.y, { r: 9, t: 0.5, glyphs: '·', color: '#8ab0ff' }); }
  };
  const bugsDrawn = (z) => fx.add(z, { life: 1e9, draw(pen) { for (const u of z.fireBugs || []) { const k = Math.min(1, u.t / BUGT); for (let i = 0; i < 9; i++) { const q = Math.max(0, k - i * 0.012), x = Math.round(u.from.x + (u.to.x - u.from.x) * q), y = Math.round(u.from.y + (u.to.y - u.from.y) * q); for (let j = -2; j <= 2; j++) pen.put(x + j, y, i ? '·' : '●', fx.fade(i % 4 === 2 ? [232, 144, 200] : [138, 176, 255], 1 - i / 10), i ? null : [40, 50, 110]); } } } });
  for (const id of ['tw_fire', 'tw_fire1']) { onEnter(id, bugsDrawn); const was = z0(id).onFrame; z0(id).onFrame = (z, dt) => { was(z, dt); if (!z.dying && !(z.fireVents && z.fireVents.cold)) F.bugs(z, dt); }; }

  // ================================================================ after her: the fen goes green
  // Each time you come back after a while (AGAIN) it has grown (zoneData.green, 1 to 3): tips in the ash; then the reeds, and
  // fireweed, which is the first thing up after a fire; then the water's back in the channels, over your boots. While she's awake again it's burnt off.
  // Gloaming beetles come to the fireweed, one to a clump, and one from each clump goes home with you each time
  const WEED = [[118, 40], [176, 52], [238, 70], [300, 88], [344, 78], [262, 100], [312, 127], [392, 118]];
  const NEW = { tip: () => ({ glyphs: '·,¸', color: ['#5f9a4a', '#77b45c'], bg: '#110e0c', name: 'green tips', desc: 'Green tips coming up through the ash, no taller than your thumb.' }), blade: () => ({ glyphs: '¸|,¦', color: ['#69a84e', '#86c463', '#578f45'], bg: '#0f120c', name: 'young reeds', desc: 'Young reeds, soft enough to bend.' }), weed: () => ({ glyphs: '♠¥', color: ['#e07ab8', '#c85a9e', '#f09ccc'], bg: '#12110e', name: 'fireweed', desc: 'Tall fireweed, pink at the top. It\'s always the first thing to grow after a fire.' }), water: () => ({ glyphs: '~ ·', color: ['#3f7f86', '#4f959a', '#356e78'], bg: '#0b1c20', name: 'shallow water', desc: 'The water\'s back in the channel. It\'s only just cold, and it comes over the tops of your boots.' }), out: () => ({ glyphs: ' .', color: ['#4a3c3a'], bg: '#070506', name: 'a dead vent', desc: 'A dead vent, with water dripping a long way down.' }) };
  const KEY = {}; ['tip', 'blade', 'weed', 'water', 'out'].forEach((k, i) => { KEY[k] = String.fromCharCode(0xF880 + i); if (F.legend[KEY[k]]) throw new Error('[fire] the green wants a letter that is taken'); F.legend[KEY[k]] = Object.assign({ tile: '.' }, NEW[k]()); });
  const AGAIN = 420;   // seconds of play between one growth and the next, and before the beetles are back. By the clock, so that walking in and out, or loading, does nothing
  onEnter('tw_fire', (z) => {
    const d = G.zoneData('tw_fire'); if (RL.standing('hydra') || !G.flag('twHydraDead')) return; {   // with no fire under it nothing would ever soften the glass again, so what stands across the straight way has come down by itself; and the holes are out
      const P0 = F.plan, gl = z.fireGlass, hit = gl.cells.filter((c) => P0.walls.some((R) => Math.hypot(c.x - P0.from.x - P0.way[0] * (R + 2), (c.y - P0.from.y - P0.way[1] * (R + 2)) * AS) < 13)); for (const c of hit) z.setTile(c.x, c.y, F.keyOf('shards')); gl.cells = gl.cells.filter((c) => !hit.includes(c));
      F.roadForGood(z);   // and the road out to the big circle has set for good, or the chest out there could never be reached again
      for (const v of P0.vents.concat(P0.big, P0.smokers)) for (let y = v.y - 5; y <= v.y + 5; y++) for (let x = v.x - 9; x <= v.x + 9; x++) if (z.inside(x, y) && z.tileAt(x, y).name === 'a vent') z.setTile(x, y, KEY.out);
    }
    const now = G.state.playTime || 0; if (d.greenAt == null) d.greenAt = now; else if (now - d.greenAt >= AGAIN) { d.greenAt = now; d.weed = {}; d.green = Math.min(3, (d.green || 0) + 1); log('the fen has grown:', d.green); } const g = d.green || 0; if (!g) return;
    const N = RL.fen, t0 = Date.now(); let n = 0; for (let y = 1; y < z.h - 1; y++) for (let x = 1; x < z.w - 1; x++) { const c = z.tileAt(x, y).name, q = N.hash(x, y, 77), s = N.soft(x / 13, y / 7, 78); let k = null; if (c === 'ash' || c === 'a drift of ash') { const m = Math.max(0, s - (0.62 - g * 0.12)) * 2; if (q < m * 0.35 * g) k = g > 1 && q < m * 0.12 * (g - 1) ? (s > 0.74 && q < m * 0.05 * g ? 'weed' : 'blade') : 'tip'; } else if (c === 'broken reeds' && q < 0.32 * g) k = g > 1 ? 'blade' : 'tip'; else if (c === 'broken glass' && q < 0.2 * g) k = 'tip'; else if (g > 2 && (c === 'red crust' || c === 'black crust')) k = 'water'; if (k) { z.setTile(x, y, KEY[k]); n++; } }
    log('green stage', g + ':', n, 'cells in', Date.now() - t0, 'ms'); W.logOnce('fire:green' + g, ['There\'s something green in the ash, and once you\'ve seen one bit you see it everywhere.', 'New reeds are coming up in between the old ones, and there\'s something tall and pink growing here too.', 'You can hear water.'][g - 1], 'c-good');
    WEED.slice(0, 2 + g * 2).forEach(([x, y], i) => { const at = RL.freeNear(z, x, y); if (at) z.spawn({ kind: 'thing', id: 'tw_fireweed' + i, x: at.x, y: at.y, solid: true, footprint: true, spriteOnly: true, glyph: '♠', color: '#e07ab8', sprite: [' ♠ ♠ ', '♠|♠|♠', ' |\\|/ '], spriteAnchor: { x: 2, y: 2 }, spriteBg: '#12160e', name: 'fireweed', verb: () => 'part', light: (d.weed || {})[i] ? null : { radius: 4, color: '#8ab0ff', intensity: 0.5, flicker: 0.25 }, get desc() { return 'Fireweed as tall as you are, and pink all the way up.' + ((G.zoneData('tw_fire').weed || {})[i] ? '' : ' Something in there is lit up blue.'); },
      onBump: (e) => { const w = G.zoneData('tw_fire'); w.weed = w.weed || {}; if (w.weed[i]) { W.logOnce('fire:weed' + i, 'There are only flowers in here now, so come back in a while.', 'muted'); return; } w.weed[i] = true; e.light = null; G.give('gloambeetle', 1); fx.bits(z, e.x, e.y - 1, { n: 10, glyphs: '·\'', colors: ['#8ab0ff', '#e890c8'], speed: 9, life: 0.7 }); W.log('A gloaming beetle walks out of the flowers and straight up your sleeve.', 'c-good'); } }); });
  });

  // ================================================================ what you write down
  const note = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  note('n_fire', 'places', 'the fire swamp', 'The same swamp, but the water has gone and there\'s a fire underneath it. **It\'s all one fire:** if I put a stone on it here, it comes up over there, and twice as wide. The lake is dry, so I can walk down the steps into it.');
  note('n_hydra', 'things', 'the hydra', 'It had three heads when I went in. Every time I cut one off it grew two more, and if I left one alone its wounds closed up. When I stopped for breath, it got some of its fire back.\n\nBy the end there were more heads than I could count, and no fire left in any of them.');
  F.set = { S, boom };
})();
