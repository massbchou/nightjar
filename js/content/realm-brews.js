// BOTTLES FROM THE LONG LOG: small beer, cousin's scent, hotfoot, pike oil. docs/wiki/47-long-log.md 6; numbers:
// REALM_TUNING.BREW. Each is a thing you do for a short while, not a heal. They're drunk from the satchel or with [q].
// Refused wherever a place takes you as you are: the knot garden, the green, a race (TWL.noBottle).
(function () {
  const W = G.world, fx = W.fx, TWL = G.twilight, B = window.REALM_TUNING.BREW, rgb = W.rgb, I = G.registerItem, AS = W.CELL_ASPECT;
  const small = () => G.buff('small') > 0, kin = () => G.buff('kin') > 0, hot = () => G.buff('hotfoot') > 0;
  Object.assign(G.buffNames, { small: 'the small beer', kin: 'the cousin\'s scent', hotfoot: 'the hotfoot' });
  const ZM = window.TWILIGHT_MAZE, no = TWL.noBottle = [   // (zone) => why not, or null
    (z) => (z.id === 'tw_knot' ? 'The knot garden wants you as you are. The cork won\'t come out.' : null),
    (z) => (z.id === 'tw_gallery' ? 'Thole has had a word with everybody about bottles and racing.' : null),
    (z) => (z.id === 'tw_maze' && z.player.x - 16 >= ZM.GREEN.x && z.player.y >= ZM.GREEN.y ? 'Not on the green. It would be cheating, and the hare\'s watching.' : null)];
  const why = () => { const z = W.zone; if (!z || z.dying) return 'You can\'t drink that just now.'; for (const f of no) { const t = f(z); if (t) return t; } return null; };
  const drink = (id, fn) => () => {
    const t = why(); if (t) return G.ui.toast(t); if (!G.take(id, 1)) return; if (G.ui.activeTab !== 'outside' && G.ui.switchTab) G.ui.switchTab('outside');
    const z = W.zone; console.log('[brew] drank', id, 'in', z.id); fn(z, z.player); G.emit('bottle', id, z);
  };
  const swallow = (z, color, glyphs) => { const p = z.player; fx.wave(z, p.x, p.y, { r: 12, t: 0.45, glyphs: '·°', color, thick: 2 }); fx.bits(z, p.x, p.y, { n: 24, glyphs: glyphs || '°o·', colors: [color, '#fff4d8'], speed: 16, life: 0.9, up: 9 }); };
  const art = (s) => ({ cat: 'food', art: s.replace(/^\n/, '') });

  I({ id: 'twsmall', name: 'a bottle of small beer', plural: 'bottles of small beer', color: '#e8c060', use: drink('twsmall', (z) => { G.addBuff('small', B.small); swallow(z, '#ffd870', '°o'); W.log('Everything goes up a very long way. You\'re about as big as a beetle.', 'c-acc'); }), meta: art(String.raw`
      ._.
      |_|
     /   \
    |small|
    |beer |
    '-----'`), desc: 'A bottle of beer the size of your thumb. (use it: for ' + B.small + ' seconds you\'re as small as a beetle. You fit through beetle holes, creatures don\'t see you until you\'re almost underneath them, and your blows do a third)' });
  I({ id: 'twkin', name: 'a bottle of cousin\'s scent', plural: 'bottles of cousin\'s scent', color: '#a8d890', use: drink('twkin', (z) => { G.addBuff('kin', B.kin); swallow(z, '#b0f090', '~\''); W.log('You smell of hedge, and faintly of somebody\'s cousin.', 'c-acc'); }), meta: art(String.raw`
       _
      (_)
     .-|-.
    ( ~~~ )
    (cousin)
     '---'`), desc: 'Junior says the recipe is Tansy\'s family\'s, and that they don\'t know. (use it: for ' + B.kin + ' seconds ordinary creatures take you for one of their own, until you hit one, throw a spark, or cut or break something)' });
  I({ id: 'twhotfoot', name: 'a jar of hotfoot', plural: 'jars of hotfoot', color: '#ff9048', use: drink('twhotfoot', (z) => { G.addBuff('hotfoot', B.hotfoot); swallow(z, '#ff8838', '^*'); W.log('Your boots catch fire. It doesn\'t hurt, but you\'d better not stand about.', 'c-acc'); }), meta: art(String.raw`
     .---.
     |___|
    /  ^  \
   | (%^%) |
   | HOT   |
    '-----'`), desc: 'It\'s warm through the glass. (use it: for ' + B.hotfoot + ' seconds the ground you leave burns behind you, and so does anything that walks on it)' });
  I({ id: 'twpikeoil', name: 'a jar of pike oil', plural: 'jars of pike oil', color: '#98c8d0', use: drink('twpikeoil', (z) => { G.state.flags.pikeOil = B.pike; swallow(z, '#a8f0ff', '.,'); W.log('You rub the oil on what you\'re holding. It catches light by itself.', 'c-acc'); }), meta: art(String.raw`
     .---.
     '---'
    /     \
   | ><((*>|
   |  OIL  |
    '-----'`), desc: 'Lamp oil that came out of the Pike. (use it: your next ' + B.pike + ' blows set fire to what they hit)' });
  TWL.brews = ['twsmall', 'twkin', 'twhotfoot', 'twpikeoil'];

  // [q]: what bottles you have, without going to the satchel
  W.KEYS.q = () => {
    const have = TWL.brews.filter((id) => G.qty(id) > 0); if (!have.length) { if (TWL.brews.some((id) => (G.state.everHad || {})[id])) G.ui.toast('You haven\'t a bottle left.'); return; }
    const t = why(); if (t) return G.ui.toast(t);
    G.ui.dialog([{ who: 'your bottles', text: 'Which one?' }], have.map((id) => ({ ware: { name: G.item(id).name, price: 'you have ' + G.qty(id), act: 'use it', detail: () => G.item(id).desc }, label: G.item(id).name, fn: () => G.item(id).use() })).concat({ label: 'none of them', esc: true, fn: () => {} }));
  };

  // ---------------------------------------------------------------- what they do
  G.addTune('seen', (v) => (small() ? v * 0.3 : v)); G.addTune('kin', (v) => (kin() ? 1 : v));
  G.on('stats', (st) => { if (small()) st.atk = Math.max(1, Math.round((st.atk || 0) / 3)); });
  const glyph0 = W.playerGlyph; W.playerGlyph = () => (small() ? '·' : glyph0());
  G.on('enemyHurt', () => { if (kin()) { G.removeBuff('kin'); W.log('Now they know you\'re not family.', 'c-bad'); } });
  G.on('cast', (id) => { if (id === 'spark' && kin()) { G.removeBuff('kin'); W.log('Cousins don\'t throw sparks. Now they know you\'re not family.', 'c-bad'); } });
  G.on('buff', (id, how) => { const z = W.zone; if (how !== 'end' || !z) return; const p = z.player; if (id === 'small') { fx.wave(z, p.x, p.y, { r: 9, t: 0.35, glyphs: '·°', color: '#ffd870', thick: 1 }); W.log('Everything comes down again to where it was.', 'muted'); } });
  const SIZES = ['A splinter goes past like a fence post.', 'There\'s a crumb here that you\'d need both arms for.', 'You can hear a beetle breathing.', 'Your own lantern looks like somebody else\'s house.'];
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
