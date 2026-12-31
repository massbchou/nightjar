// BOTTLES FROM THE LONG LOG: small beer, family likeness (twkin; it was "cousin's scent" until the owner called that weird, 2026-12-29), hotfoot, pike oil. docs/wiki/47-long-log.md 6; numbers:
// REALM_TUNING.BREW. Each is a thing you do for a short while, not a heal. They're drunk from the satchel or with [q].
// Refused wherever a place takes you as you are: the knot garden, the green, a race (TWL.noBottle).
(function () {
  const W = G.world, fx = W.fx, TWL = G.twilight, B = window.REALM_TUNING.BREW, rgb = W.rgb, I = G.registerItem, AS = W.CELL_ASPECT;
  const small = () => G.buff('small') > 0, kin = () => G.buff('kin') > 0, hot = () => G.buff('hotfoot') > 0;
  Object.assign(G.buffNames, { small: 'the small beer', kin: 'the family likeness', hotfoot: 'the hotfoot' });
  const ZM = window.TWILIGHT_MAZE, no = TWL.noBottle = [   // (zone) => why not, or null
    (z) => (z.id === 'tw_knot' ? 'The cork won\'t come out. The knot garden wants you just as you are.' : null),
    (z) => (z.id === 'tw_gallery' ? 'Thole doesn\'t allow bottles in the race, and he has asked everybody nicely.' : null),
    (z) => (z.id === 'tw_maze' && z.player.x - 16 >= ZM.GREEN.x && z.player.y >= ZM.GREEN.y ? 'You can\'t drink that on the green. It would be cheating, and the hare\'s watching.' : null)];
  const why = () => { const z = W.zone; if (!z || z.dying) return 'You can\'t drink that just now.'; for (const f of no) { const t = f(z); if (t) return t; } return null; };
  const drink = (id, fn) => () => {
    const t = why(); if (t) return G.ui.toast(t); if (!G.take(id, 1)) return; if (G.ui.activeTab !== 'outside' && G.ui.switchTab) G.ui.switchTab('outside');
    const z = W.zone; console.log('[brew] drank', id, 'in', z.id); fn(z, z.player); G.emit('bottle', id, z);
  };
  const swallow = (z, color, glyphs) => { const p = z.player; fx.wave(z, p.x, p.y, { r: 12, t: 0.45, glyphs: '·°', color, thick: 2 }); fx.bits(z, p.x, p.y, { n: 24, glyphs: glyphs || '°o·', colors: [color, '#fff4d8'], speed: 16, life: 0.9, up: 9 }); };
  const art = (s) => ({ cat: 'food', art: s.replace(/^\n/, '') });

  I({ id: 'twsmall', name: 'a bottle of small beer', plural: 'bottles of small beer', color: '#e8c060', use: drink('twsmall', (z) => { G.addBuff('small', B.small); swallow(z, '#ffd870', '°o'); W.log('Everything gets bigger and bigger, until you\'re about the size of a beetle.', 'c-acc'); }), meta: art(String.raw`
      ._.
      |_|
     /   \
    |small|
    |beer |
    '-----'`), desc: 'A bottle of beer no bigger than your thumb. (use it: for ' + B.small + ' seconds you\'re as small as a beetle: you fit through beetle holes, creatures hardly see you, and your blows do a third)' });
  I({ id: 'twkin', name: 'a bottle of family likeness', plural: 'bottles of family likeness', color: '#a8d890', use: drink('twkin', (z) => { G.addBuff('kin', B.kin); swallow(z, '#b0f090', '~\''); W.log('Your face goes a bit like everybody else\'s round here.', 'c-acc'); }), meta: art(String.raw`
       _
      (_)
     .-|-.
    ( ~~~ )
    (family)
     '---'`), desc: 'A bottle of something cloudy. The recipe belongs to Tansy\'s family, and Junior hasn\'t told them he\'s using it. (use it: for ' + B.kin + ' seconds ordinary creatures take you for one of their own, until you attack or break something)' });
  I({ id: 'twhotfoot', name: 'a jar of hotfoot', plural: 'jars of hotfoot', color: '#ff9048', use: drink('twhotfoot', (z) => { G.addBuff('hotfoot', B.hotfoot); swallow(z, '#ff8838', '^*'); W.log('Your boots catch fire. It doesn\'t hurt, but you\'d better keep moving.', 'c-acc'); }), meta: art(String.raw`
     .---.
     |___|
    /  ^  \
   | (%^%) |
   | HOT   |
    '-----'`), desc: 'A jar of something red and very hot. (use it: for ' + B.hotfoot + ' seconds the ground burns behind you)' });
  I({ id: 'twpikeoil', name: 'a jar of pike oil', plural: 'jars of pike oil', color: '#98c8d0', use: drink('twpikeoil', (z) => { G.state.flags.pikeOil = B.pike; swallow(z, '#a8f0ff', '.,'); W.log('You rub the oil on your weapon, and it catches fire by itself.', 'c-acc'); }), meta: art(String.raw`
     .---.
     '---'
    /     \
   | ><((*>|
   |  OIL  |
    '-----'`), desc: 'Lamp oil that came out of the Pike. (use it: your next ' + B.pike + ' blows set fire to what they hit)' });
  // ---------------------------------------------------------------- from Oswin's shelf (owner, 2026-12-28: "Give oswin cooler and better consumables"); numbers: TWILIGHT_TUNING.SHELF
  const SH = window.TWILIGHT_TUNING.SHELF, tw = (z) => !!z && (z.id === 'twilight' || /^tw_/.test(z.id));
  Object.assign(G.buffNames, { twbark: 'the evening bark', twtea: 'the night tea', twloan: 'the bones on loan' });
  I({ id: 'twbark', name: 'a bottle of evening bark', plural: 'bottles of evening bark', color: '#b08a9a', use: drink('twbark', (z) => { G.addBuff('twbark', SH.bark[1]); swallow(z, '#c8a0a8', '#=%'); W.log('Your skin goes grey and ridged like bark, and a moth settles on you.', 'c-acc'); }), meta: art(String.raw`
      ._.
      |=|
     /#%#\
    |#%%#%|
    |%#%#%|
    '-----'`), desc: 'A bottle of boiled bark. It comes from the trees behind the house, and they\'re used to being hit. (use it: for ' + SH.bark[1] / 60 + ' minutes every blow does a quarter less to you)' });
  I({ id: 'twtea', name: 'a flask of night tea', plural: 'flasks of night tea', color: '#88b8a8', use: drink('twtea', (z) => { G.addBuff('twtea', SH.tea[1]); swallow(z, '#a8f0d8', '\'"~'); W.log('You\'re wide awake, and your hands have started without you.', 'c-acc'); }), meta: art(String.raw`
      ) )
     .---.
     |___|
     |TEA|\
     |   |/
     '---'`), desc: 'Strong black tea, which Oswin makes for when the counting runs late. The spoon stands up in it. (use it: for ' + SH.tea[1] + ' seconds you strike a third faster)' });
  I({ id: 'twloan', name: 'a bone on loan', plural: 'bones on loan', color: '#e8e0c8', use: drink('twloan', (z) => { G.addBuff('twloan', SH.loan[2]); lend(z); W.log('You put the bone down, and a whole skeleton gets up round it.', 'c-acc'); }), meta: art(String.raw`
     _       _
    ( \_____/ )
     > _____ <
    (_/  |  \_)
       [No 12]`), desc: 'A bone with a paper tag on it. The tag says whose it is and when it\'s due back. (use it: a bone warrior fights on your side for ' + SH.loan[2] + ' seconds)' });
  I({ id: 'twstay', name: 'a form for not dying', plural: 'forms for not dying', color: '#e8dcc0', use: () => { const t = why(); if (t) return G.ui.toast(t); if (G.flag('twStay')) return G.ui.toast('You\'ve already got one filed.'); if (!G.take('twstay', 1)) return; G.setFlag('twStay'); console.log('[brew] filed a stay'); W.log('You sign the form at the bottom, and it folds itself up and goes off to be filed.', 'c-acc'); }, meta: art(String.raw`
     ._________.
     |FORM 9   |
     | ~~~ ~~  |
     | ~~ ~~~~ |
     | x______ |
     '---------'`), desc: 'A form that asks for your name and the date you would like not to die on. Oswin has already stamped it. (use it: the next blow that would finish you leaves you with half your health instead. It waits until it\'s needed)' });
  const lend = (z) => { const o = z.find('tw_loan'); if (o) z.remove(o); const p = z.player; z.spawn({ kind: 'twloaned', id: 'tw_loan', x: p.x, y: p.y }); fx.bits(z, p.x, p.y, { n: 22, glyphs: 'o/|\\-', colors: ['#f4efe0', '#c8d0e0'], speed: 18, life: 0.6, up: 7 }); };
  const STAND = [' o ', '/H|', '/ \\'], CUT = [' o─', '/H ', '/ \\'];
  G.registerEntityKind('twloaned', { layer: 2, verb: () => null, defaults: { solid: false, glyph: 'k', color: '#d8f0d0', name: 'a bone warrior, on loan', desc: 'A bone warrior with a paper tag round its neck. It holds your elbow when you go past anything sharp.', sprite: STAND, spriteAnchor: { x: 1, y: 1 }, spriteColor: (c) => (c === 'o' ? '#e8fff0' : '#7fe8a0'), light: { radius: 4, color: '#7fe8a0', intensity: 0.8 } },   // green, so that you can tell yours from theirs
    onTick(e, dt, z) {
      const far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), foe = z.entities.filter((o) => o.kind === 'enemy' && !o.dead && !o.gone && !o.hidden && o.engaged && far(o, z.player) < 34).sort((a, b) => far(a, e) - far(b, e))[0];
      e.cd = Math.max(0, (e.cd || 0) - dt); e.sprite = e.cd > SH.loan[1] - 0.3 ? CUT : STAND;
      // it doesn't stand on top of what it is fighting, or on you
      const on = [foe, z.player].find((o) => o && Math.abs(o.x - e.x) < 4 && Math.abs(o.y - e.y) < 3); if (on && (e.off = (e.off || 0) - dt) <= 0) { e.off = 0.08; const away = on.x > e.x || (on.x === e.x && foe && foe.x > e.x) ? -1 : 1, to = [[away, 0], [0, 1], [0, -1], [-away, 0]].find(([a, b]) => z.inside(e.x + a, e.y + b) && !z.tileSolid(e.x + a, e.y + b)); if (to) { e.x += to[0]; e.y += to[1]; } }
      if (foe && far(foe, e) < 9) { if (e.cd <= 0) { e.cd = SH.loan[1]; fx.jag(z, [[e.x, e.y], [foe.x, foe.y]], { t: 0.18, color: '#e8f0ff' }); W.damageEnemy(foe, Math.max(8, Math.round(G.stats().atk * SH.loan[0])), { src: 'ally' }); } return; }
      G.farground.follow(e, dt, z, foe && far(foe, e) < 26 ? foe : null);
    } });
  G.on('zone', (id, z) => { if (G.buff('twloan') > 0 && tw(z) && !why()) lend(z); });   // it comes with you
  G.on('buff', (id, how) => { const z = W.zone, e = id === 'twloan' && how === 'end' && z && z.find('tw_loan'); if (e) { fx.bits(z, e.x, e.y, { n: 18, glyphs: 'o/|\\-', colors: ['#f4efe0'], speed: 12, life: 0.7, up: 3 }); z.remove(e); W.log('The bone warrior looks at its tag, shakes your hand, and falls to bits.', 'c-acc'); } });
  G.addTune('attackTime', (v) => (G.buff('twtea') > 0 ? v * SH.tea[0] : v));
  G.on('playerHurt', (i) => { if (i.hit && i.amount > 0 && tw(W.zone)) i.amount = Math.round(G.realm.threat(W.zone, i.amount * window.TWILIGHT_TUNING.BLOWS, i.by) * (G.buff('twbark') > 0 ? SH.bark[0] : 1)); else if (i.hit && G.buff('twbark') > 0) i.amount = Math.round(i.amount * SH.bark[0]); });
  // last of all, so that it isn't spent on a blow that something else would have stopped
  G.on('boot', () => setTimeout(() => G.on('playerHurt', (i) => { const z = W.zone; if (!G.flag('twStay') || !z || i.amount < G.state.hp || G.market.safe(z)) return; G.state.flags.twStay = false; i.amount = 0; G.state.hp = Math.max(1, Math.round(G.stats().maxHp * SH.stay)); const p = z.player; fx.wave(z, p.x, p.y, { r: 22, t: 0.8, glyphs: '~=·', color: '#fff0c8', thick: 3 }); z.float(p.x, p.y - 2, 'NOT TODAY', '#ffe8a8', 1.6); W.log('That would have killed you, but you\'ve got a form for it.', 'c-good'); console.log('[brew] the stay is spent in', z.id); G.save(); }), 0));

  TWL.brews = ['twsmall', 'twkin', 'twhotfoot', 'twpikeoil', 'twbark', 'twtea', 'twloan', 'twstay'];

  // [q]: what bottles you have, without going to the satchel
  W.KEYS.q = () => {
    const have = TWL.brews.filter((id) => G.qty(id) > 0); if (!have.length) { if (TWL.brews.some((id) => (G.state.everHad || {})[id])) G.ui.toast('You haven\'t got any bottles left.'); return; }
    const t = why(); if (t) return G.ui.toast(t);
    G.ui.dialog([{ who: 'your bottles', text: 'Which one?' }], have.map((id) => ({ ware: { name: G.item(id).name, price: 'you have ' + G.qty(id), act: 'use it', detail: () => G.item(id).desc }, label: G.item(id).name, fn: () => G.item(id).use() })).concat({ label: 'none of them', esc: true, fn: () => {} }));
  };

  // ---------------------------------------------------------------- what they do
  G.addTune('seen', (v) => (small() ? v * 0.3 : v)); G.addTune('kin', (v) => (kin() ? 1 : v));
  G.on('stats', (st) => { if (small()) st.atk = Math.max(1, Math.round((st.atk || 0) / 3)); });
  const glyph0 = W.playerGlyph; W.playerGlyph = () => (small() ? '·' : glyph0());
  G.on('enemyHurt', () => { if (kin()) { G.removeBuff('kin'); W.log('They\'ve noticed that you\'re not family.', 'c-bad'); } });
  G.on('cast', (id) => { if (id === 'spark' && kin()) { G.removeBuff('kin'); W.log('None of their cousins can throw sparks, so now they know you\'re not family.', 'c-bad'); } });
  G.on('buff', (id, how) => { const z = W.zone; if (how !== 'end' || !z) return; const p = z.player; if (id === 'small') { fx.wave(z, p.x, p.y, { r: 9, t: 0.35, glyphs: '·°', color: '#ffd870', thick: 1 }); W.log('Everything shrinks back to the size it was.', 'muted'); } });
  const SIZES = ['You walk round a splinter the way you\'d walk round a fence post.', 'There\'s a crumb here that you\'d need both arms to carry.', 'You can hear a beetle breathing.', 'Your own lantern towers over you.'];
  G.on('zone', () => { ground.length = 0; });

  // burning: the ground behind you, and what the oil has been put to
  const ground = [], alight = new Map(), foe = (e) => e.kind === 'enemy' && !e.dead && !e.gone;
  let sizeT = 0;
  G.on('step', (z, x, y) => {
    if (small() && z.t - sizeT > 9) { sizeT = z.t; W.log(SIZES[Math.floor(Math.random() * SIZES.length)], 'muted'); }
    const h = TWL.stepWas; TWL.stepWas = { x, y, z }; if (!hot() || !h || h.z !== z || Math.abs(h.x - x) + Math.abs(h.y - y) > 3) return;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = h.x + i, b = h.y + j; if ((i && j) || (a === x && b === y) || !z.inside(a, b) || z.tileSolid(a, b)) continue; const g = ground.find((q) => q.x === a && q.y === b); if (g) g.until = z.t + B.ground; else ground.push({ x: a, y: b, until: z.t + B.ground }); }
  });
  G.on('meleeDealt', ({ e, z, dealt }) => {
    const n = G.state.flags.pikeOil || 0; if (!(n > 0) || !(dealt > 0) || e.dead) return; G.state.flags.pikeOil = n - 1; if (n === 1) W.log('That\'s the last of the oil on your blade.', 'muted');
    const c = alight.get(e); if (c) c.left = 3; else alight.set(e, { left: 3, t: 0.5 }); fx.bits(z, e.x, e.y, { n: 10, glyphs: '^*\'', colors: ['#ffb048', '#a8f0ff'], speed: 18, life: 0.5, up: 6 });
  });
  const scorch = (e, n, z) => { const c = W.spriteCells(e)[0] || e; W.damageEnemy(e, n, { src: 'fire', at: { x: c.x, y: c.y } }); };
  let tick = 0;
  G.on('worldframe', (z, dt) => {
    for (const [e, c] of alight) { if (e.dead || !z.entities.includes(e)) { alight.delete(e); continue; } c.left -= dt; if ((c.t -= dt) <= 0) { c.t = 0.5; scorch(e, Math.round(4 + G.stats().atk * (small() ? 0.6 : 0.2)), z); } if (c.left <= 0) alight.delete(e); }
    if (!ground.length) return; for (let i = ground.length; i--;) if (ground[i].until < z.t) ground.splice(i, 1); if ((tick -= dt) > 0) return; tick = 0.4;
    const on = new Set(ground.map((q) => q.x + ',' + q.y)); for (const e of z.entities.slice()) if (foe(e) && (e.sprite ? W.spriteCells(e) : [e]).some((c) => on.has(c.x + ',' + c.y))) { if (kin()) G.removeBuff('kin'); scorch(e, Math.round(8 + G.stats().atk * (small() ? 1.2 : 0.4)), z); }
  });
  TWL.gearDraw.push((pen, t, z, p) => {
    for (const q of ground) { const u = (q.until - z.t) / B.ground; if (u > 0) { fx.fire(pen, q.x, q.y, t + q.x * 0.1, 0.35 + 0.75 * u); pen.glow(q.x, q.y, [255, 130, 40], 0.12 * u); } }
    if (hot()) { fx.fire(pen, p.x - 1, p.y, t, 0.8); fx.fire(pen, p.x + 1, p.y, t + 3, 0.8); }
    if (kin()) { let c = '#a8e090', bd = 60; for (const e of z.entities) if (foe(e)) { const d = Math.hypot(e.x - p.x, (e.y - p.y) * AS); if (d < bd) { bd = d; c = e.color || c; } } const h = rgb(c); for (let i = 0; i < 9; i++) { const a = i * 0.7 + t * 0.9, r = 2.2 + 1.2 * Math.sin(t * 1.7 + i * 2); pen.put(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r / AS, '~\'°'[i % 3], fx.fade(h, 0.35 + 0.3 * Math.sin(t * 3 + i))); } pen.glow(p.x, p.y, h, 0.25); }
    if (small()) { const c = rgb('#ffe8a0'); pen.glow(p.x, p.y, c, 0.35 + 0.1 * Math.sin(t * 6)); if (G.buff('small') < 4 && Math.floor(t * 4) % 2) pen.put(p.x, p.y - 1, '\'', c); }
    if (G.state.flags.pikeOil > 0) { const [a, b] = W.facing(), q = t * 1.4 % 1; pen.put(p.x + (a || 1), p.y + b, a < 0 ? '\\' : '/', fx.mix(rgb('#a8f0ff'), rgb('#ffc060'), 0.5 + 0.5 * Math.sin(t * 9))); pen.put(p.x + (a || 1), p.y + b + (q > 0.5 ? 1 : 0), q > 0.5 ? '.' : ',', fx.fade(rgb('#ffb860'), 1 - q)); pen.glow(p.x + (a || 1), p.y + b, [255, 170, 80], 0.3); }
    for (const [e] of alight) { const cs = W.spriteCells(e); cs.forEach((c, i) => { if ((i + Math.floor(t * 9)) % 3 === 0) fx.fire(pen, c.x, c.y, t + i, 0.7); }); }
  });
  TWL.bottle = { small, kin, hot, why, ground, alight };
})();
