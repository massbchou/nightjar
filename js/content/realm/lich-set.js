// The lich's tower (61): what comes home from it: materials, gear, the shadow bough, wants, stock, what the rematch leaves,
// his sceptres, the wheel in the birch room and the notes. Which piece does what is decided in 71, section 6; numbers and
// prices come from REALM_ANCHORS. The call itself and what stands in his room afterwards: at the end of lich-boss.js.
(function () {
  const G = window.G, W = G.world, L = G.lich, RL = G.realm, TWL = G.twilight, RFX = TWL.rfx, fx = W.fx, FX = L.fx, AS = W.CELL_ASPECT, I = G.registerItem, { dist, unit } = L;
  const say = (...a) => console.log('[lich]', ...a), art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), worn = (id) => Object.values(G.state.equip).includes(id), foe = (e) => e.kind === 'enemy' && !e.dead && !e.hidden && !e.gone, ordinary = (e) => foe(e) && !e.boss;
  const met = (id) => G.wants.met(id) > 0, mine = () => L.mem(), dead = () => RL.dead('lich');

  // ================================================================ materials
  I({ id: 'lichcrown', name: 'the lich\'s crown', color: '#ffd870', desc: 'A thin gold crown with seven points. The lich\'s bald head has polished the inside to a shine.', meta: art('keepsakes', `
   .   .   .
   |\\ /|\\ /|
   | V | V |
   | o . o |
   '-------'`) });
  I({ id: 'lichwax', name: 'grave wax', plural: 'lumps of grave wax', color: '#e8e0c8', desc: 'Grey wax from a flame that burnt for a long time under the ground. It stays warm in your hand and smells of cupboards.', meta: art('ingredients', `
     ___
   .'   '.
  (  ~  ~ )
   \\ ~   /
    '---'`) });
  I({ id: 'lichshield', name: 'a cracked shield', plural: 'cracked shields', color: '#a8b4d8', desc: 'Half of one of the lich\'s six shields. If you leave it on a table it tries to turn round by itself. (Brannoch can use these on the candlestick, and Tansy on the footman\'s coat, the nightcap and the waxed boots)', meta: art('ingredients', `
   .---/
   |[]/
   | /_
    \\ /
     '`) });
  I({ id: 'lichgilt', name: 'a curl of gilt', plural: 'curls of gilt', color: '#ffd860', desc: 'A curl of gold leaf off the lich\'s sword, which was only iron underneath. (Brannoch can use these on the gilt sword, and on the dead man\'s ring that Oswin keeps)', meta: art('ingredients', `
     .--.
    ( .. \\
     '-' )
     __.'
    '`) });
  I({ id: 'lichspark', name: 'a violet spark', plural: 'violet sparks', color: '#c89cff', desc: 'A spark of the lich\'s flame that got left behind. (in the realm, use it from your hand: it hangs in the air, and for twenty seconds every spark you cast leaves from it as well)', meta: art('ingredients', `
      .
     /|\\
    (*|*)
     \\|/
      '`) });
  I({ id: 'lichkey', name: 'the key of the hall clock', color: '#e8c860', desc: 'A brass key with a crescent on the end, from the drawer under the coat pegs. Anybody who worries about being back by seven o\'clock would like to see it.', meta: art('keepsakes', `
    .--.
   ( () )
    '--'
     ||
     ||=
     ||==`) });

  // ================================================================ what you wear
  Object.assign(G.ABILITIES, {
    snuff: 'the first blow only knocks a small flame out of you, for you to fetch (js/content/realm/lich-set.js; the lich\'s candlestick)',
    shade: 'your shadow strikes after you, from the far side (js/content/realm/lich-set.js; the gilt sword)',
    deadring: 'the last ordinary thing you killed gets up and fights for you (js/content/realm/lich-set.js; a dead man\'s ring)',
  });
  RL.gear({ id: 'lichstick', name: 'the lich\'s candlestick', ability: 'snuff', color: '#ffd890', does: 'it blocks a blow and drops its flame; step on the flame within four seconds to block another. Three times between rests', desc: 'The lich\'s own silver candlestick. The stub of candle in it lights by itself when you pick it up.', meta: art('gear', `
      '
     (|)
     | |
     |_|
   .-' '-.  _
   '-----'-(_)`) });
  RL.gear({ id: 'lichsword', name: 'the gilt sword', ability: 'shade', color: '#ffd860', does: 'your shadow strikes after each blow, from behind, for a third of the damage; ordinary creatures turn round to look, and their next blow misses you', desc: 'Brannoch made this sword from your drawing of the lich\'s, but he made it sharp. Its shadow is longer than yours.', meta: art('gear', `
         /|
        //
       //
      //
   \\_//
    /\\\\
   /`) });
  RL.gear({ id: 'lichring', name: 'a dead man\'s ring', ability: 'deadring', color: '#c8b8e8', third: 'it fights for sixteen seconds', does: 'the last ordinary thing you killed gets up and fights for you for eight seconds, every forty', desc: 'A ring from a burial party that went out one evening. It was never signed for, and Oswin has kept it in a box.', meta: art('gear', `
     .---.
   .' (+) '.
  |  .---.  |
  | |     | |
   \\ '---' /
    '-----'`) });

  // one visit's worth, except what has been used since you last rested (snuff, lit, used)
  const S = { snuff: 3, lit: true, drop: null, deadAt: -99, body: null, hang: null, dark: 0, quiet: 0, seen: true, used: {}, shields: 0, balls: [], thread: null, hands: {} };
  let clock = 0, last = null;
  G.on('rested', () => { S.snuff = 3; S.lit = true; S.drop = null; S.used = {}; melt('a rest'); });
  G.on('load', () => { S.snuff = 3; S.lit = true; S.drop = null; S.used = {}; S.shields = 0; });
  const openAt = (z, x, y) => { x = Math.round(x); y = Math.round(y); return z.inside(x, y) && !z.tileSolid(x, y, z.player); };

  // ---- the candlestick (and a sceptre's shields, which take the blow first)
  G.on('playerHurt', (info) => {
    if (!info.hit || !(info.amount > 0)) return; const z = W.zone, p = z.player, b = info.by;
    if (S.shields > 0) { S.shields--; info.amount = 0; const a = z.t * 1.4; fx.bits(z, p.x + Math.cos(a) * 7, p.y + Math.sin(a) * 3.6, { n: 18, glyphs: '▟▙█◆/\\', colors: ['#d6e0fa', '#7e8aac', '#ffd66e'], speed: 30, life: 0.8, up: 8 }); fx.shake(z, 3, 0.15); say('a sceptre\'s shield takes a blow,', S.shields, 'left'); return; }
    if (!worn('lichstick') || !S.lit) return; info.amount = 0; S.lit = false;
    const u = b ? unit(p.x - b.x || 0.01, p.y - b.y) : { x: W.facing()[0], y: W.facing()[1] / AS }; S.drop = { z, x: p.x + u.x * 2, y: p.y + u.y * 2, vx: u.x * 24, vy: u.y * 24, until: z.t + 4 }; if (!openAt(z, S.drop.x, S.drop.y)) { S.drop.x = p.x; S.drop.y = p.y; }
    fx.wave(z, p.x, p.y, { r: 9, t: 0.3, glyphs: '°·', color: '#ffd890' }); fx.bits(z, p.x, p.y, { n: 16, glyphs: '*\'°', colors: ['#fff0c0', '#ffb050'], speed: 26, life: 0.6, up: 6 }); say('the candlestick takes a blow; fetches left', S.snuff);
  });
  function snuff(z, dt) {
    const d = S.drop, p = z.player; if (!d) return; if (d.z !== z) { S.drop = null; return; }
    const k = Math.exp(-4.5 * dt), nx = d.x + d.vx * dt, ny = d.y + d.vy * dt; if (openAt(z, nx, d.y)) d.x = nx; else d.vx *= -0.5; if (openAt(z, d.x, ny)) d.y = ny; else d.vy *= -0.5; d.vx *= k; d.vy *= k;
    if (z.t > d.until || S.snuff <= 0) { S.drop = null; fx.bits(z, d.x, d.y, { n: 8, glyphs: '.\'', colors: ['#8a8070', '#5a5048'], speed: 6, life: 0.9, up: 7 }); W.logOnce('lich:snuff', 'The little flame goes out. It\'ll light again when you\'ve had a rest.', 'muted'); return; }
    if (d.until - z.t < 3.7 && Math.abs(p.x - d.x) < 1.8 && Math.abs(p.y - d.y) < 1.1) { S.drop = null; S.snuff--; S.lit = true; fx.wave(z, p.x, p.y, { r: 7, t: 0.25, glyphs: '°·', color: '#ffd890' }); say('fetched the little flame,', S.snuff, 'left'); }
  }

  // ---- the gilt sword: your shadow, on the far side
  G.on('meleeDealt', ({ e, z, dealt }) => {
    if (!worn('lichsword') || e.dead) return; const p = z.player, u = unit(e.x - p.x || 0.01, e.y - p.y), n = Math.max(1, Math.round(dealt / 3));
    RFX.later(z, 0.2, () => {
      if (e.dead || !z.entities.includes(e)) return; const w = e.sprite ? Math.max(...Array.from(e.sprite, (r) => r.length)) / 2 : 1, h = e.sprite ? e.sprite.length : 1, at = { x: Math.round(e.x + u.x * (w + 3)), y: Math.round(e.y - (h >> 1) + u.y * AS * (h / 2 + 2)) }, s = Math.sign(e.x - at.x) || 1;
      fx.add(z, { life: 0.34, layer: 'air', draw(pen, t, k) { const c = fx.mix([210, 170, 255], [40, 26, 66], k); for (const [i, j, g] of [[0, 0, '@'], [0, 1, '▒'], [-1, 1, '░'], [1, 1, '░']]) pen.put(at.x + i, at.y + j, g, c, j ? null : [26, 16, 44]); for (let i = 1; i <= 4; i++) if (i / 4 < k * 3) pen.put(at.x + s * i, at.y + (k < 0.4 ? -1 : 0), '─', fx.mix([255, 226, 120], [120, 80, 30], k)); } });
      W.damageEnemy(e, n, { src: 'melee', at: { x: e.x, y: e.y } }); if (e.boss || e.dead || e.turnT > z.t) return; e.turnT = z.t + 8; e.turned = { until: z.t + 4, at }; e.stun = Math.max(e.stun || 0, 0.35); z.float(e.x, e.y - h, '?', '#e8d8ff', 0.7);
    });
  });
  G.on('playerHurt', (info) => { const e = info.by, z = W.zone; if (!e || !e.turned || !info.hit || !(info.amount > 0)) return; const q = e.turned; e.turned = null; if (z.t > q.until) return; info.amount = 0; info.rooted = true; const s = Math.sign(q.at.x - e.x) || 1; FX.swipe(z, q.at.x - s * 2, q.at.y, s); say('it hits out at your shadow'); });

  // ---- a dead man's ring
  G.on('kill', (e, z) => { if (e.boss || !e.maxHp) return; S.body = { z, t: z.t, x: e.x, y: e.y, rows: e.sprite ? Array.from(e.sprite) : [e.glyph], anchor: e.sprite && e.spriteAnchor ? Object.assign({}, e.spriteAnchor) : { x: 0, y: 0 }, name: e.name }; });
  G.registerEntityKind('lichrisen', { layer: 3, verb: () => null, defaults: { solid: false, glyph: '\u00a0', color: '#c8a8ff', name: 'something you killed', desc: 'Something you killed, back on its feet for a few seconds to fight for you.' },
    onTick(e, dt, z) {
      if (z.t > e.until) { FX.fold(z, e.x, e.y); z.remove(e); return; } if (z.t < e.up) return; const t = z.entities.filter((q) => foe(q) && dist(q, e) < 60).sort((a, b) => dist(a, e) - dist(b, e))[0]; if (!t) return;
      if (dist(t, e) > (t.sprite ? 8 : 4)) { L.walk(e, z, t.x, t.y + 1, dt, 20); return; } if (z.t < (e.hitAt || 0)) return; e.hitAt = z.t + 0.8; FX.swipe(z, (e.x + t.x) / 2, t.y - 1, Math.sign(t.x - e.x) || 1); W.damageEnemy(t, Math.max(1, Math.round(G.stats().atk * 0.5)), { src: 'spell', at: { x: t.x, y: t.y } });
    } });
  function ring(z) {
    const b = S.body, p = z.player; if (!worn('lichring') || !b || b.z !== z || z.t - b.t > 20 || z.t - b.t < 0.7 || clock - S.deadAt < 40) return; if (!z.entities.some((q) => foe(q) && dist(q, p) < 50 && z.canSee(q.x, q.y))) return;
    S.body = null; S.deadAt = clock; z.spawn({ kind: 'lichrisen', id: 'lichrisen', x: b.x, y: b.y, sprite: b.rows, spriteAnchor: b.anchor, spriteColor: () => '#c8a8ff', until: z.t + (G.grades.of('lichring') >= 3 ? 16 : 8), up: z.t + 0.5, light: { radius: 3, color: '#a070ff', intensity: 0.7, flicker: 0.2 } }); fx.wave(z, b.x, b.y, { r: 12, t: 0.5, glyphs: '░·', color: '#c89cff' }); fx.bits(z, b.x, b.y, { n: 20, glyphs: '-,°o', colors: ['#e8d8ff', '#8a60d0'], speed: 16, life: 0.8, up: 10 }); say('the ring raises', b.name);
  }

  // ================================================================ what you carry
  // the violet spark, hung in the air
  S.hands.lichspark = RL.hand({ id: 'lichspark', name: 'a violet spark', color: '#c89cff', verb: 'hang up a violet spark', auto: true, n: () => G.qty('lichspark'), can: () => G.qty('lichspark') > 0 && !(S.hang && S.hang.z === W.zone), use(z) { if (!G.take('lichspark', 1)) return false; S.hang = { z, x: z.player.x, y: z.player.y - 1, until: z.t + 20 }; fx.wave(z, z.player.x, z.player.y, { r: 10, t: 0.35, glyphs: '°·', color: '#c89cff' }); say('a spark is hung'); return true; } });
  G.on('cast', (id, z) => { const h = S.hang; if (id !== 'spark' || !h || h.z !== z) return; const q = z.projectiles.filter((s) => s.name === 'a spark').pop(); if (!q) return; z.projectile({ x: h.x, y: h.y, dx: q.dx, dy: q.dy, speed: 18, range: 10, glyph: '*', color: '#c89cff', name: 'a spark', damage: q.damage, pierce: true, bounces: q.bounces || 0, light: { radius: 2.5, color: '#b684ff', intensity: 0.9, flicker: 0.25 } }); FX.sparks(z, h.x, h.y, 8); });
  // his four sceptres: each once between rests, and twice once a rematch has left you a second one (lich-boss.js, `twice`)
  const staff = (id, name, color, desc, verb, picture, use, can) => {
    I({ id, name, carried: true, color, desc: desc + ' Once between rests, or twice if you have two of them)', meta: art('carried', picture) });
    S.hands[id] = RL.hand({ id, name, color, verb, auto: true, can: (z) => (S.used[id] || 0) < G.qty(id) && (!can || can(z)), use(z, a, b) { if (!use(z, a, b)) return false; S.used[id] = (S.used[id] || 0) + 1; say('used', id); return true; } });
  };
  staff('lichball', 'the sceptre with a black stone', '#9a7ad0', 'A sceptre with a black stone that\'s heavier than the rest of it. (in the realm, use it from your hand: a slow black ball that bursts on what it meets.', 'throw a black ball', `
     .-.
    (   )
     '-'
      |
      |
      |`, (z, a, b) => { S.balls.push({ z, x: z.player.x + a * 2, y: z.player.y + b, a, b: b / AS, n: 0 }); return true; });
  staff('lichthread', 'the hollow sceptre', '#c89cff', 'A hollow sceptre. You can look right through it from end to end. (in the realm, use it from your hand: it drains the nearest ordinary creature and heals you.', 'drink the nearest', `
     .-.
     | |
     | |
     | |~~
     | |
     '-'`, (z) => { const p = z.player, e = z.entities.filter((q) => ordinary(q) && dist(q, p) < 40 && z.canSee(q.x, q.y)).sort((q, r) => dist(q, p) - dist(r, p))[0]; if (!e) { z.float(p.x, p.y, 'nothing near', '#a89cc0', 0.7); return false; } S.thread = { z, e, t: z.t }; return true; });
  staff('lichward', 'the sceptre with three rings', '#d6e0fa', 'The three rings on this sceptre are loose, but they never quite touch. (in the realm, use it from your hand: three shields, and each blocks a blow.', 'three shields', `
    (---)
   (--|--)
    (-|-)
      |
      |
      |`, (z) => { S.shields = 3; fx.wave(z, z.player.x, z.player.y, { r: 16, t: 0.4, glyphs: '░▒', color: '#d6e0fa' }); return true; });
  const wake = (z) => { const w = z && RL.mem().wake; return (w && w[z.def.wakes === true ? z.def.realm : z.def.wakes]) || null; };
  staff('lichhome', 'the bent sceptre', '#ffb868', 'This bent sceptre always points the same way, however you hold it. (in the realm, use it from your hand: takes you back to the last round lantern you lit there.', 'back to the lantern', `
      __
     /  \\
     \\  '
      \\
       \\
        |`, (z) => { const w = wake(z), p = z.player; fx.bits(z, p.x, p.y, { n: 40, glyphs: '▓▒^\'', colors: ['#ffb868', '#9a5af0', '#ffe8c0'], speed: 24, life: 0.8, up: 16 }); fx.wave(z, p.x, p.y, { r: 20, t: 0.4, glyphs: '░▒', color: '#ffb868' }); RFX.later(z, 0.35, () => { if (!z.dying) W.goto(w.zone, w.x, w.y); }); return true; }, (z) => !!wake(z));
  function carriedTick(z, dt) {
    for (const q of S.balls.slice()) {
      if (q.z !== z) { S.balls.splice(S.balls.indexOf(q), 1); continue; } const s = 26 * dt; q.x += q.a * s; q.y += q.b * s; q.n += s; const X = Math.round(q.x), Y = Math.round(q.y), hit = z.entities.find((e) => foe(e) && W.occupies(e, X, Y)); if (!hit && openAt(z, X, Y) && q.n < 60) continue;
      S.balls.splice(S.balls.indexOf(q), 1); fx.wave(z, X, Y, { r: 15, t: 0.35, glyphs: '▓░', color: '#7a4ac0' }); fx.bits(z, X, Y, { n: 34, glyphs: '█▪▬.*', colors: ['#9a5af0', '#2a1c2c', '#d8b8ff'], speed: 40, life: 0.8, up: 9 }); fx.shake(z, 6, 0.3); for (const e of z.entities.slice()) if (foe(e) && W.spriteCells(e).some((c) => dist(c, q) < 13)) W.damageEnemy(e, Math.round(G.stats().atk * 2), { src: 'spell', at: { x: e.x, y: e.y } });
    }
    const T = S.thread; if (T) { if (T.z !== z || T.e.dead) S.thread = null; else { T.e.stun = Math.max(T.e.stun || 0, 0.1); if (z.t - T.t > 1.1) { S.thread = null; const n = Math.min(T.e.hp, Math.round(G.stats().atk * 3)), h = Math.min(n, Math.round(G.stats().maxHp * 0.35)); W.damageEnemy(T.e, n, { src: 'spell', at: { x: T.e.x, y: T.e.y } }); G.heal(h); z.float(z.player.x, z.player.y, '+' + h, '#c89cff', 1); } } }
    if (S.hang && (S.hang.z !== z || z.t > S.hang.until)) { if (S.hang.z === z) FX.sparks(z, S.hang.x, S.hang.y, 10); S.hang = null; }
  }
  // two things made of wax
  I({ id: 'lichstopper', name: 'a wax stopper', plural: 'wax stoppers', color: '#e8e0c8', use: () => { if (G.state.flags.lichStopper) return G.ui.toast('There\'s already a stopper waiting for your next bottle.'); if (G.take('lichstopper', 1)) { G.setFlag('lichStopper'); G.ui.toast('You keep the stopper ready for your next bottle.'); } }, desc: 'A wax stopper with HALF written on it in Junior\'s best handwriting. (use it: the next bottle you drink from can be drunk again)', meta: art('food', `
    .___.
    |   |
    '. .'
     | |
     '-'`) });
  G.on('bottle', (id) => { if (!G.state.flags.lichStopper) return; G.setFlag('lichStopper', false); G.give(id, 1, true); W.log('You push the stopper back in, with as much again left in the bottle.', 'c-good'); say('the stopper saves', id); });
  const small = () => Object.keys(G.state.inv).filter((id) => { const d = G.data.items[id]; return d && G.has(id) && (d.slot === 'charm' || d.slot === 'trinket') && !worn(id); });
  I({ id: 'lichcopy', name: 'a lump of worked wax', plural: 'lumps of worked wax', color: '#f0e4c0', use: () => {
    const o = small(); if (G.state.lichWax) return G.ui.toast('You\'re already wearing a wax copy.'); if (!o.length) return G.ui.toast('You don\'t have a charm or a trinket that you aren\'t already wearing.');
    G.ui.dialog([{ who: '', text: 'The wax takes the shape of whatever you press into it. What would you like to copy?' }], o.slice(0, 8).map((id) => ({ label: G.item(id).name, fn: () => { if (!G.take('lichcopy', 1)) return; G.state.lichWax = id; G.state.equip.wax = id; say('a wax copy of', id); G.ui.toast('Now you\'ve got two of them, and one is made of wax.'); } })).concat([{ label: 'put it away', esc: true, fn: () => {} }]));
  }, desc: 'A lump of soft wax that Tansy keeps in a tin, away from the lamp. (use it: copy a charm or a trinket, and wear the copy as well. It melts when something great falls, or when you rest)', meta: art('tools', `
    .-----.
   /  .-.  \\
  |  ( o )  |
   \\  '-'  /
    '-----'`) });
  function melt(why) { if (!G.state || !G.state.lichWax) return; const id = G.state.lichWax; G.state.lichWax = null; delete G.state.equip.wax; say('the wax copy melts:', why); W.log('The wax ' + (G.item(id).baseName || G.item(id).name).replace(/^(a|an|the) /, '') + ' melts and runs down your front.', 'muted'); }
  G.on('realmboss', () => melt('a boss is down'));
  G.on('zone', () => { if (G.state.lichWax) G.state.equip.wax = G.state.lichWax; });   // a slot of its own that the satchel doesn't show; a save that is loaded drops it, and this puts it back

  // ================================================================ the shadow bough
  RL.bough('shadow', { name: 'the shadow', color: '#b8a8d8', desc: 'A bough of white wood, from a tree that grew without any light.', buds: ['a pale shoot', 'soft bark', 'a thin place', 'a blind bud'],
    f1: ['unseen', 'Stand where no lamp reaches you for two seconds, and the next blow you strike counts for two. Your own lantern doesn\'t matter.'], f2: ['lost to sight', 'An ordinary creature that has lost you sees half as far for ten seconds.'],
    x: ['no noise', 'When you kill something that hadn\'t noticed you, whatever else hasn\'t noticed you stays that way for five seconds.'], y: ['long shadow', 'While nothing has noticed you, you walk a quarter faster.'] });
  const has = (k) => G.skills.has('shadow_' + k), dims = new Map();   // creatures whose sight is cut for a while: e -> { sight, until, z }
  const dim = (z, e, k, secs) => { const d = dims.get(e); if (d) { d.until = Math.max(d.until, z.t + secs); e.sight = Math.min(e.sight, d.sight * k); } else { dims.set(e, { sight: e.sight, until: z.t + secs, z }); e.sight *= k; } };
  G.on('meleeHit', (info) => { info.e.unawares = info.e.noticed || info.e.engaged ? null : info.z.t; if (!has('f1') || S.dark < 2) return; S.dark = 0; RL.times(info, 2); const p = info.z.player; fx.bits(info.z, info.at.x, info.at.y, { n: 14, glyphs: '░▒·', colors: ['#6a4a98', '#d8c0ff'], speed: 24, life: 0.5 }); info.z.float(p.x, p.y, 'unseen', '#b8a8d8', 0.6); });
  G.on('kill', (e, z) => { if (!has('x') || e.unawares == null || z.t - e.unawares > 0.3) return; let n = 0; for (const q of z.entities) if (ordinary(q) && !q.engaged && q !== e) { dim(z, q, 0, 5); n++; } fx.wave(z, e.x, e.y, { r: 26, t: 0.6, glyphs: '·', color: '#6a5a88' }); say('no noise:', n, 'don\'t look up'); });
  G.on('stats', (st) => { if (G.state.skills && G.state.skills.shadow_y && !S.seen) st.speed += 0.25; });
  function shadow(z, dt) {
    const p = z.player, lamp = z.envLightAt(p.x, p.y) - z.ambient * Math.max(...z.ambC); S.dark = lamp < 0.12 ? S.dark + dt : 0;
    if ((S.quiet -= dt) <= 0) { S.quiet = 0.2; S.seen = z.entities.some((e) => foe(e) && e.engaged); if (has('f2')) for (const e of z.entities) if (ordinary(e)) { if (e.wasOn && !e.engaged) { dim(z, e, 0.5, 10); z.float(e.x, e.y, '?', '#8a7aa8', 0.8); } e.wasOn = !!e.engaged; } }
    for (const [e, d] of dims) if (d.z !== z || e.dead || z.t > d.until) { e.sight = d.sight; dims.delete(e); }
  }

  // ================================================================ every frame, and what shows on you
  G.on('worldframe', (z, dt) => { clock += dt; if (last !== z) { last = z; S.body = null; S.dark = 0; S.shields = 0; dims.clear(); } if (z.dying) return; snuff(z, dt); ring(z); carriedTick(z, dt); shadow(z, dt); });
  TWL.gearDraw.push((pen, t, z, p) => {
    if (worn('lichstick') && S.lit) { const k = 0.4 + 0.2 * S.snuff; pen.put(p.x - 1, p.y - 1, fx.soft(t * 8, 2) > 0.5 ? '\'' : '˄', fx.fade([255, 216, 130], k)); pen.glow(p.x - 1, p.y - 1, [255, 200, 110], 0.3 * k); }
    const d = S.drop; if (d && d.z === z) { const k = (d.until - t) / 4; if (k > 0.25 || (t * 8) % 2 < 1.2) FX.flameAt(pen, Math.round(d.x), Math.round(d.y), t, 1, { gold: true, out: 0.5 * (1 - k) + (3 - S.snuff) * 0.08 }); }
    for (let i = 0; i < S.shields; i++) { const a = t * 1.4 + i * Math.PI * 2 / 3, x = Math.round(p.x + Math.cos(a) * 7), y = Math.round(p.y + Math.sin(a) * 3.6); pen.put(x, y, '◙', [222, 230, 252], [60, 68, 98]); pen.put(x + 1, y, '▌', [160, 172, 206]); }
    for (const q of S.balls) if (q.z === z) for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) if (Math.abs(j) + Math.abs(i) < 3) pen.put(Math.round(q.x) + i, Math.round(q.y) + j, '█', j < 0 ? [80, 46, 124] : [18, 9, 30]);
    const T = S.thread; if (T && T.z === z && !T.e.dead) { const n = Math.max(1, Math.round(dist(T.e, p))); for (let i = 1; i < n; i++) { const u = i / n; pen.put(Math.round(p.x + (T.e.x - p.x) * u), Math.round(p.y + (T.e.y - 1 - p.y) * u + Math.sin(u * 9 + t * 9) * 0.6), (i + Math.floor(t * 30)) % 6 ? '~' : '●', [206, 150, 255]); } }
    if (S.hang && S.hang.z === z) FX.flameAt(pen, S.hang.x, S.hang.y, t, 1, { out: Math.max(0, 1 - (S.hang.until - t) / 4) * 0.6 });
    if (has('f1') && S.dark >= 2) { for (const [i, j] of [[-1, 0], [1, 0], [0, 1]]) pen.put(p.x + i, p.y + j, '░', [58, 44, 84]); pen.glow(p.x, p.y, [120, 80, 190], 0.35); }
  });

  // ================================================================ where the wax comes from, and what each creature is worth
  G.on('kill', (e, z) => { if (!/^lich(kept|riser)$/.test(e.enemy) || e.niche || e.far) return; G.gain(RL.ff('lich', 'creature')); if (Math.random() < (e.enemy === 'lichriser' ? 0.6 : 0.45)) { G.give('lichwax', 1); z.float(e.x, e.y, '+ wax', '#e8e0c8', 0.9); } });

  // ================================================================ people, shops
  const nar = (text) => ({ who: '', text }), arts = {}; for (const w of Object.values(G.data.wants)) if (w.art) arts[w.who] = { art: w.art, name: w.name };
  const want = (who, o) => G.registerWant(Object.assign({ who }, arts[who], o));
  want('thole', { id: 'thole_lich', plain: true, order: 40, again: 'thole1', token: () => 1, if: () => G.has('lichwax') || dead(), need: { items: { lichwax: 3 } }, label: 'give him three lumps of wax for a lamp', asking: 'ask how he sees who\'s knocking', short: 'a light over his door',
    ask: ['Is somebody knocking? Oh, how do I see who it is! I can\'t, that\'s the trouble. I ask who\'s there, and they say something that might be a name, and I let them in.', 'If I had a light over the door, I could watch their mouths move.'], thanks: ['Oh, that\'s bright! Thank you! I\'d forgotten we had a far end, and there it is!', 'And now I can see you properly! It\'s a good face, that. I\'d been picturing you in a hat all this time.'], onMet: () => street(W.zone) });
  want('junior', { id: 'junior_lich', order: 41, again: 'junior1', token: () => 1, if: () => G.has('lichwax'), need: { items: { lichwax: 2 } }, label: 'give him two lumps of wax', asking: 'show him the wax', short: 'some wax, so that he can tell you what grade it is',
    ask: ['Is that wax? Please do not squeeze it. Wax takes fingerprints. I would need two lumps, about the same size, to be sure of the grade.'], thanks: [nar('He cuts a corner off with a wire, weighs it, and writes the weight on the rest of it.'), 'It is grave wax, second pressing, and there is no better grade. Thank you. I can use it to make you a stopper that goes back in, for when you only want half of the bottle.'] });
  want('oswin', { id: 'oswin_lich', order: 42, again: 'oswin1', token: () => 1, if: () => G.has('lichkey'), need: { items: { lichkey: 1 } }, label: 'give him the key of the hall clock', asking: 'show him the clock key', short: 'the key of a clock that has stopped', name: 'Oswin',
    ask: ['Oh! That\'s the key of a clock, isn\'t it? Might I have it, if you don\'t need it? I do worry about the time.'], thanks: ['Thank you so much! And what time did the clock say, when you were there? Seven minutes to? My watch says five to, but it\'s nice to have a second opinion.', 'I might have something for you, too. When a burial party went out that way once, I had to list their things, and nobody ever signed for the ring. You could have it, if you\'d bring me something to seal the page with.'] });
  const shopIf = (rows, f) => rows.map((r) => Object.assign(r, { if: r.if ? ((g) => () => f() && g())(r.if) : f }));
  G.addStock('brannoch', shopIf([{ id: 'lichsword', once: true, verb: 'have made', cost: () => RL.costOf('lichsword'), line: 'It\'s iron underneath. ...You\'d drawn the gold very carefully, and I didn\'t like to leave it off.' }, ...RL.gradeStock('lichstick', 'lichsword', 'lichring')], dead));
  G.addStock('oswin', [{ id: 'lichring', once: true, verb: 'sign for', if: () => met('oswin_lich'), cost: () => RL.costOf('lichring'), line: 'Would you sign on the second line, please? The first line is for the owner, and I\'d hate to use it up.' }]);
  G.addStock('junior', [{ id: 'lichstopper', verb: 'have made', if: () => met('junior_lich'), cost: () => RL.costFor('lich', 'use', { lichwax: 2 }), line: 'Please drink exactly half and then put the stopper back in. I have written it on the top, so that you will not forget.' }]);
  G.addStock('tansy', [{ id: 'lichcopy', verb: 'have made up', if: dead, cost: () => RL.costFor('lich', 'use', { lichwax: 3 }), line: 'Press it in while it\'s warm, dear, and don\'t stand near the fire.' }]);
  // the light over Thole's door, and what you can see by it
  function street(z) {
    if (!z || z.id !== 'tw_log' || !met('thole_lich') || z.find('tw_doorlight')) return; const Q = TWL.log, lamp = (radius) => ({ radius, color: '#ffe0a0', intensity: 1.1, flicker: 0.08 });
    z.spawn({ kind: 'thing', id: 'tw_doorlight', x: 15, y: Q.MY - 6, solid: true, glyph: 'i', color: '#ffe8b0', sprite: [' \' ', '(i)', '=^='], spriteAnchor: { x: 1, y: 1 }, name: 'the light over the door', desc: 'The light over the door is a fat grey candle on a bracket. It hasn\'t burnt down at all.', light: lamp(13) });
    for (const s of Q.STALLS.slice(2)) z.spawn({ kind: 'thing', id: 'tw_shutlight' + (s.top ? 1 : 2), x: s.x - 14, y: s.top ? Q.MY - 6 : Q.MY + 6, solid: true, glyph: 'i', color: '#ffe8b0', name: 'a candle end', desc: 'A candle end, left over from the one at the door. By the light of it you can see the shut stalls and the clean floor in front of them.', light: lamp(9) });
  }
  TWL.logEnter.push(street);

  // ================================================================ the wheel in the birch room: twenty candles, and what comes to them by night
  const WH = { x: 43, y: 45, rx: 14, ry: 5.2 }, lit = () => mine().wheelLit || 0;
  const wheelPays = (n) => Math.round(RL.price('lich') * 0.5 * n / 20), brings = (n) => RL.aNight(wheelPays(n)) + ' fireflies a second';
  RL.night('lichwheel', 'the wheel in the birch room', () => wheelPays(lit()), () => !!mine().wheel);   // all twenty: half of what a main piece costs here, a night
  // It goes up in four steps of five candles, each dearer (RL.T.WHEEL; owner, 2026-12-29). In a save from when it was hung once and lit a candle at a time, the five
  // you were in the middle of cost only their wax. What the next step costs:
  const NUM = [0, 'One', 'Two', 'Three', 'Four', 'Five'], nextFive = () => { const n = lit(), begun = mine().wheel && (n % 5 > 0 || !n); return { fireflies: begun ? 0 : Math.round(RL.price('lich') * RL.T.WHEEL[Math.floor(n / 5)]), items: { lichwax: 5 - n % 5 } }; };
  L.birchWheel = (z) => {
    const sway = () => Math.sin(z.t * 0.5) * 0.7, at = (i) => { const a = (i + 0.5) / 20 * Math.PI * 2; return [Math.round(WH.x + Math.cos(a) * WH.rx + sway()), Math.round(WH.y + Math.sin(a) * WH.ry)]; };
    L.bit(z, 'lich_winch', 27, 37, 5, 3, { sprite: ['.---.', '|(o)|', '\'===\''], spriteColor: () => '#c8a070', does: () => (!mine().wheel ? 'look' : lit() < 20 ? 'light candles' : null), name: 'a winch', desc: () => (mine().wheel ? 'The winch that lets the wheel down. ' + lit() + ' of its twenty candles are lit' + (lit() ? ', and they bring in ' + brings(lit()) : '') + '.' : 'The chain on this winch goes up into the dark. There\'s a wheel leaning on the wall behind it, with twenty sockets round the rim.'), onBump: () => {
      const n = lit(), hung = !!mine().wheel; if (n >= 20) return W.log('All twenty candles are lit.', 'muted'); const c = nextFive(), k = c.items.lichwax;
      G.ui.dialog([{ who: '', text: hung ? n + ' of the twenty candles are lit. ' + (k === 1 ? 'One more' : NUM[k] + ' more') + ' would bring in another ' + brings(k) + (c.fireflies ? ', but the wheel gets heavier every time and needs a stronger rope.' : '.') : 'There\'s a spare wheel here, like the big one but smaller, with sockets for twenty candles. The chain would hold it, but it needs new rope. The first five candles would bring in ' + brings(k) + ', and you can add more later.' }],
        [{ label: (hung ? 'light ' + NUM[k].toLowerCase() + ' more' : 'hang it and light five candles') + ' (' + G.costText(c) + ')', cls: G.canPay(c) ? 'ffbtn' : 'cant', fn: () => {
          if (!G.pay(c)) return W.log(G.missingText(G.missingFor(c)), 'c-bad'); const m = mine(); m.wheel = true; m.wheelLit = n + k; if (!hung) { fx.shake(z, 5, 0.4); W.log('The wheel goes up and hangs there, turning a little.', 'c-good'); }
          for (let i = n; i < n + k; i++) { const [x, y] = at(i); fx.bits(z, x, y, { n: 8, glyphs: '*·', colors: ['#ffe8b0', '#ffc860'], speed: 10, life: 0.8, up: 6 }); } say('candles lit', lit(), 'paid', c.fireflies); G.discover('n_lichwheel');
        } }, { label: 'leave it', esc: true, fn: () => {} }]);
    } });
    fx.add(z, { life: 1e9, still: true, layer: 'air', draw(pen) {
      if (!mine().wheel) { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; pen.put(Math.round(25 + Math.cos(a) * 2), Math.round(33 + Math.sin(a) * 3), '○', [138, 122, 152]); } return; }
      const s = sway(); for (const k of [0.25, 0.75, 1.25, 1.75]) for (let j = 1; j < 9; j++) pen.put(Math.round(WH.x + s + Math.cos(k * Math.PI) * WH.rx * (1 - j / 9)), Math.round(WH.y + Math.sin(k * Math.PI) * WH.ry * (1 - j / 9) - j * 1.6), j & 1 ? '°' : '¦', [150, 156, 178]);
      for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2; pen.put(Math.round(WH.x + Math.cos(a) * WH.rx + s), Math.round(WH.y + Math.sin(a) * WH.ry), '═', [138, 134, 160], [44, 40, 56]); }
      for (let i = 0; i < 20; i++) { const [x, y] = at(i); FX.candle(pen, x, y, z.t, i < lit() ? 1 : 3); }
      for (let i = 0; i < lit(); i++) { const a = z.t * (0.3 + fx.hash(i, 1, 1) * 0.5) + i * 2.1, r = 1.2 + fx.hash(i, 2, 1) * 0.7; pen.put(Math.round(WH.x + Math.cos(a) * WH.rx * r), Math.round(WH.y - 3 + Math.sin(a * 1.3) * WH.ry * r), '·', [255, 236, 130]); }
    } });
  };

  // ================================================================ the white plate: the lamplighter's hooks in the hall
  // Five hooks, five lanterns, and four remarks in the book on the hall table (the rules: TWILIGHT_MAZE.HOOK_RULES)
  const Z = window.TWILIGHT_MAZE, LN = { copper: ['the copper lantern', '#d08a50'], green: ['the green lantern', '#6ab06a'], cracked: ['the cracked lantern', '#a0a0b0'], tall: ['the tall lantern', '#d0c080'], tin: ['the tin lantern', '#c8d0d8'] };
  const hooks = () => mine().hooks || (mine().hooks = [null, null, null, null, null]), HOOKS = [92, 98, 104, 110, 116].map((x) => ({ x, y: Math.ceil(38 - 32 * Math.sqrt(1 - ((x - 80) / 67) ** 2)) - 1 })), done = () => Z.hooksRight(hooks()), TRUNK = { x: 104, y: 19 };
  G.registerEntityKind('twhook', { layer: 2, remember: true, verb: (e) => (done() ? null : hooks()[e.k] ? 'take it down' : 'hang a lantern'), defaults: { solid: true, footprint: true, glyph: ' ', color: '#8a8078', spriteAnchor: { x: 1, y: 2 } },
    init(e) { e.spriteColor = (c) => (c === '¬' ? '#b8a890' : (LN[hooks()[e.k]] || [])[1] || '#8a8078'); hang(e); }, descExtra: (e) => (hooks()[e.k] ? 'You\'ve hung up ' + LN[hooks()[e.k]][0] + '.' : 'There\'s nothing on it.'),
    onBump(e, z) {
      const h = hooks(); if (done()) return W.logOnce('twhook', 'The lanterns are all on the right hooks. You leave them alone.', 'muted');
      if (h[e.k]) { W.log('You take down ' + LN[h[e.k]][0] + '.', 'muted'); h[e.k] = null; hang(e); return; }
      const left = Z.LANTERNS.filter((l) => !h.includes(l)), seen = z.hooksRead; z.hooksRead = true;
      G.ui.dialog([{ who: 'hook ' + (e.k + 1), text: seen ? 'Which lantern goes on this one?' : 'Five iron hooks in a row, numbered one to five, under a brass plate that says THE EVENING ROUND. The lanterns that go on them are on the floor.' }],
        left.map((l) => ({ label: LN[l][0].replace('the ', ''), fn: () => { h[e.k] = l; hang(e); say('hook', e.k + 1, l); if (h.every(Boolean)) round(z); } })).concat([{ label: 'none', esc: true, fn: () => {} }]));
    } });
  const hang = (e) => { const l = hooks()[e.k]; e.sprite = ['\u00a0¬\u00a0'].concat(l ? ['(*)', '\'-\''] : ['\u00a0\u00a0\u00a0', '\u00a0\u00a0\u00a0']); };
  const plate = RL.plate('white', { gift: 'twbutton', x: TRUNK.x, y: TRUNK.y + 1, text: 'You take the white plate out of the trunk. The lamplighter used to stand it behind a lamp, to make the light go further.' });
  const PLT = TWL.plates;
  function round(z) {
    if (!done()) return W.log('All five lanterns are up, but nothing happens to the trunk they\'re wired to.', 'muted');
    W.log('All five lanterns are up. The wire pulls tight, and the trunk with NOW on the label comes open.', 'c-good'); say('the evening round is hung right'); fx.bits(z, TRUNK.x, TRUNK.y, { n: 20, glyphs: '·*°', colors: ['#ffffff', '#ffe8b0'], speed: 16, life: 0.9, up: 7 }); fx.shake(z, 2, 0.15); put(z);
  }
  const put = (z) => { if (done() && !PLT.got('white') && !z.find(plate.id)) z.spawn(Object.assign({}, plate)); };
  L.hallHooks = (z) => {
    HOOKS.forEach((q, k) => z.spawn({ kind: 'twhook', id: 'tw_hook' + k, k, x: q.x, y: q.y, name: 'hook ' + (k + 1), desc: 'An iron hook with a ' + (k + 1) + ' painted over it, one of five under a brass plate that says THE EVENING ROUND.' }));
    // the ones that aren't hung stand in a row on the floor
    fx.add(z, { life: 1e9, still: true, layer: 'ground', draw(pen) { Z.LANTERNS.forEach((l, k) => { if (hooks().includes(l)) return; const x = 95 + k * 4; ['(*)', '\'-\''].forEach((row, j) => [...row].forEach((c, i) => pen.put(x + i - 1, 13 + j, c, W.rgb(LN[l][1])))); }); } });
    L.bit(z, 'tw_lampcupboard', TRUNK.x - 4, TRUNK.y - 3, 9, 3, { does: () => (done() ? null : 'try it'), name: 'a trunk', desc: () => (done() ? 'The trunk is open.' : 'A strapped trunk like the others, except that the label says NOW. A wire runs out of the back of it, up the wall and along behind five hooks.'), onBump: () => W.logOnce('lich:trunk', done() ? 'The trunk is empty now, except for a candle end.' : 'The trunk is locked, and there\'s no keyhole.', 'muted') });
    L.bit(z, 'tw_ledger', 42, 56, 9, 4, { does: 'read it', name: 'the lamplighter\'s book', desc: 'A big book, open on the hall table. There are remarks down the margin.', onBump: () => { say('read the book'); G.ui.dialog([{ who: 'the lamplighter\'s book', text: 'Every line says "out by six, back by seven", and the last one isn\'t ticked. Down the margin there are remarks about the five calls on the evening round.' }, { who: 'the lamplighter\'s book', text: Z.HOOK_RULES.map((r) => r.say).join('\n') }]); } }); put(z);
  };

  // ================================================================ the notes
  const N = (id, title, o) => G.registerNote(Object.defineProperties({ id, cat: 'places', title }, Object.getOwnPropertyDescriptors(o)));
  N('n_lich', 'the tower with the graveyard', { get text() { return 'A tower on the edge of the wood. The front door has fallen in, so the way in is up a rope and through a window, if I can find something strong enough to be the rope.' + (G.state && dead() ? '\n\nThe lich kept a flame up there and gave a piece of it to everybody in the house, and after that none of them could ever leave. It\'s in my candle now, and it has turned gold.' : '\n\nThere\'s a light on in the top window, and someone up there has seen me.'); } });
  N('n_lichkept', 'the household', { text: 'The lich\'s servants, who\'ve been kept in the tower for years. Each of them has a small flame under the ribs, and nothing can hurt them while it\'s in there. If I knock it out, they run after it and forget about me.\n\n**The ones in bed:** if I bring one of them a flame, he gets up and goes back to work.' });
  N('n_lichwheel', 'the wheel in the birch room', { text: 'A wheel with twenty candles, hanging beside the white tree at the bottom of the tower\'s well. Every candle I light brings in more fireflies at night.' });
  G.on('zone', (id, z) => { if (/^tw_lich/.test(id)) { G.discover('n_lich'); if (z.entities.some((e) => e.enemy === 'lichkept')) G.discover('n_lichkept'); } });
  Object.assign(L, { gearState: S });
})();
