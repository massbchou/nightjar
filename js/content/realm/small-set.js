// The hollow hill and the well (60, "Two small places"): what comes home from them, what the ore is for, and the
// signs of both in the older places.
(function () {
  const art = (cat, ...rows) => ({ cat, art: rows.join('\n') });
  const TWL = G.twilight, PL = TWL.plates, I = G.registerItem;
  I({ id: 'twcapore', name: 'a lump of redcap ore', plural: 'lumps of redcap ore', color: '#e8b848', desc: 'A lump of ore from inside the hollow hill, half yellow and half blue-green. The redcaps play skittles for it.', meta: art('ingredients', '   __', '  /*°\\_', ' /°*°* \\', ' \\_*_°_/') });
  // Marjoram's two. She only speaks of a plate once you've been where it is, or come across a sign of it (`heard`)
  const heard = (id, place, zone) => { G.realm.plate(id, { gift: id === 'magenta' ? 'twsmallboots' : 'twbackcoin' }); PL.PLATES.find((p) => p.id === id).heard = () => G.realm.been(place) || !!G.zoneData(zone).heard; };
  heard('magenta', 'hill', 'tw_hill1'); heard('lime', 'well', 'tw_well1');
  I({ id: 'twsmallboots', name: 'a very small pair of boots', color: '#ffc84a', desc: 'A pair of boots as long as your thumb. They\'d fit somebody very small who hasn\'t got any.', meta: art('keepsakes', ' _   _', '| | | |', '| |_| |_', '|__)|__)') });
  I({ id: 'twbackcoin', name: 'a coin that comes back', passive: true, color: '#c8f04a', desc: 'A green coin with the same face on both sides. You can leave it anywhere you like, and it\'ll come back.', meta: art('carried', '  .--.', ' / :) \\', ' \\ (: /', "  '--'") });

  // ---------------------------------------------------------------- back in the older places (look-backs; each is a hook, and nothing there needs them)
  const W = G.world, fx = W.fx, RL = G.realm, hill = () => G.zoneData('tw_hill1'), now = () => G.state.playTime;

  // the coin that comes back: one thing a visit from any stall in the log costs nothing, up to the table's limit (71, section 6)
  const pay = G.pay, most = () => RL.price('small') * RL.T.SET.coin; let used = false;
  G.on('zone', (id) => { if (id === 'tw_log') used = false; });
  G.pay = (cost) => {
    const ok = pay(cost), n = (ok && cost && cost.fireflies) || 0;
    if (n > 0 && n <= most() && !used && W.zone && W.zone.id === 'tw_log' && G.qty('twbackcoin')) { used = true; G.state.fireflies += n; G.emit('fireflies', n); W.log('The green coin is back in your pocket, and ' + G.fmt(n) + ' fireflies have come home with it.', 'c-ff'); console.log('[small] the coin brought back', n); }   // money coming back, not caught
    return ok;
  };

  // THE YOUNG REDCAP in the long log: once you've had the plate out of the hill, it comes after you to the street, barefoot.
  // Marjoram's very small boots fit it. In boots it has an idea like anybody else: it digs a hole in the wall of the
  // street, and marches up and down with two beetles in step. After that there's a lump of ore in the hole now and then.
  const HOLE = { x: 128, w: 3, h: 2, secs: 3.2 }, BEAT = { x0: 134, x1: 160, y: 28, speed: 7 }, LUMP = 1200;   // LUMP: seconds of play between two lumps
  const cap = (e, bare) => [' ▲ ', '(ö)', bare ? ' " ' : e.step ? '▙ ▟' : '▟ ▙'];
  const say = (...t) => t.map((l) => ({ who: 'a young redcap', text: l }));
  G.registerEntityKind('smallyoung', { layer: 3, verb: () => 'talk', defaults: { solid: true, glyph: 'ö', color: '#e0d8c8', name: 'a young redcap', spriteOnly: true, footprint: true, footprintBox: true },
    init(e) { e.fx = e.x; e.spriteAnchor = { x: 1, y: 2 }; e.sprite = cap(e, !hill().booted); e.spriteColor = (c) => (c === '▲' ? '#ff5040' : '▙▟'.includes(c) ? '#ffc84a' : null); },
    descExtra: () => (hill().booted ? 'It has boots on, and it only looks down to check on them about twice a minute.' : 'It only comes up to your boot, and it has walked all the way from the hill in its bare feet.'),
    onBump(e, z) {
      const d = hill(); if (d.booted) { const w = z.yg.act ? [] : TWL.askFor('smallyoung'); return G.ui.dialog(say(z.yg.act ? 'I\'ve had an idea.' : d.lump ? 'I found another lump for you! I\'ve left it in the hole.' : d.said ? 'Hello again! You can march behind me if you like, the same as the beetles do.' : 'Hello! I\'m in charge of this end of the log now. I asked all the way down the street, and nobody else wanted it.', ...(d.said || z.yg.act ? [] : ['I\'ve only got two beetles so far, but they\'re very keen.'])), w.length ? w.concat({ label: 'goodbye', esc: true, fn: () => {} }) : undefined) || (d.said = true); }
      if (!G.qty('twsmallboots')) { const n = d.asked = (d.asked || 0) + 1; return G.ui.dialog(say(n % 2 ? 'Hello. We\'ve only got one pair of boots at home, and there are forty of us, and I\'m fortieth.' : 'I\'m sure I\'d have an idea straight away if I had some boots. I can feel where it would go.')); }
      G.ui.dialog(say('Oh! Do those boots belong to anybody?'), [{ label: 'give it the boots', fn: () => { G.take('twsmallboots', 1); d.booted = true; z.yg.act = 'go'; z.float(e.x, e.y - 3, '!', '#ffc84a', 0.9); fx.bits(z, e.x, e.y, { n: 14, glyphs: '*·', colors: ['#ffc84a', '#fff0c0'], speed: 14, life: 0.6, up: 4 }); W.log('The young redcap has the boots on before you\'ve finished letting go, and it has an idea.', 'c-good'); console.log('[small] the young redcap has boots'); } }, { label: 'keep them', esc: true, fn: () => {} }]);
    } });
  G.registerEntityKind('smalllump', { layer: 1, verb: () => null, defaults: { solid: false, glyph: '*', color: '#ffc84a', name: 'a lump of ore', desc: 'A lump of ore that a redcap has polished on its cap.' }, init(e) { e.light = W.light({ radius: 3, color: '#ffc84a', intensity: 0.9, flicker: 0.2 }); },
    onStep(e, z) { z.remove(e); const d = hill(); G.give('twcapore', e.n || 1); if (e.first) { const n = RL.ff('small', 'find', 1 / 4); G.gain(n); z.float(z.player.x, z.player.y - 2, '+' + G.fmt(n), '#f4d35e', 1.2); } d.lump = false; d.lumpAt = now(); } });
  const GOLD = W.rgb('#ffe0a0'), RED = W.rgb('#ff5040'), PALE = W.rgb('#f0e8d8');
  const wallY = () => { const L = TWL.log; return Math.round(L.MY + L.half(HOLE.x)) + 1; };
  function open(z, k) { const y0 = wallY(), floor = z.resolveTile('.'), n = Math.ceil(k * HOLE.h); let any = false; for (let y = y0; y < y0 + n; y++) for (let x = HOLE.x - HOLE.w; x <= HOLE.x + HOLE.w; x++) if (y < y0 + 1 || Math.abs(x - HOLE.x) < HOLE.w) { const i = y * z.w + x; if (z.cells[i] !== floor) { z.cells[i] = floor; any = true; } } if (any) z.invalidate(); }
  TWL.logEnter.push((z) => {
    const d = hill(); if (!(d.took || {}).small_plate) return; z.yg = { trail: [], act: d.booted && !d.holed ? 'go' : null, t: 0 };
    if (d.holed) { open(z, 1); if (!d.lump && now() - (d.lumpAt || 0) > LUMP) d.lump = true; if (d.lump) z.spawn({ kind: 'smalllump', id: 'small_lump', x: HOLE.x, y: wallY(), n: d.first ? 1 + (gang() ? 1 : 0) : 3, first: !d.first }); }
    const e = z.spawn({ kind: 'smallyoung', id: 'small_young', x: d.booted ? 140 : 147, y: BEAT.y });
    fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen) { if (!hill().booted) return; for (const k of [9, 15]) { const q = z.yg.trail[k]; if (q) { pen.put(q.x, q.y, z.yg.trail.length % 2 ? 'ö' : 'o', GOLD); pen.glow(q.x, q.y, GOLD, 0.35); } } for (let i = 0; i < gang(); i++) { const q = z.yg.trail[21 + i * 5]; if (!q) continue; const s2 = z.yg.trail.length + q.x & 1; pen.put(q.x, q.y - 1, '▲', RED); pen.put(q.x - 1, q.y, '(', GOLD); pen.put(q.x, q.y, 'ö', PALE); pen.put(q.x + 1, q.y, s2 ? '/' : ')', GOLD); } } });
    z.yg.e = e;
  });
  TWL.logFrame.push((z, dt) => { if (z.yg && !z.dying) young(z, dt); });
  function young(z, dt) {
    const S = z.yg, e = S.e, d = hill(), p = z.player; if (!d.booted) { e.sprite = cap(e, true); return; } let tx, ty = BEAT.y;
    if (S.act === 'dig') { S.t += dt; const k = S.t / HOLE.secs; open(z, Math.min(1, k)); if (Math.floor(S.t * 8) !== S.n) { S.n = Math.floor(S.t * 8); e.step = !e.step; fx.bits(z, HOLE.x, wallY(), { n: 5, glyphs: ',.▪', colors: ['#8a6a4a', '#947250'], speed: 16, life: 0.5, up: 6 }); if (!(S.n % 3)) fx.shake(z, 2, 0.1); }
      e.sprite = cap(e); if (k >= 1) { S.act = null; d.holed = d.lump = d.first = true; z.spawn({ kind: 'smalllump', id: 'small_lump', x: HOLE.x, y: wallY(), n: 3, first: true }); W.log('The young redcap stands back from the hole, and there\'s something shining in it.', 'c-good'); } return; }
    if (S.act === 'go') { tx = HOLE.x; ty = wallY() - 1; if (Math.abs(e.fx - tx) < 1 && e.y === ty) { S.act = 'dig'; S.t = 0; return; } }
    else { if (Math.hypot(p.x - e.x, (p.y - e.y) * 1.86) < 7) { e.sprite = cap(e); return; } S.dir = S.dir || 1; if (e.fx >= BEAT.x1) S.dir = -1; if (e.fx <= BEAT.x0) S.dir = 1; tx = e.fx + S.dir * 4; }
    const v = (S.act ? 14 : BEAT.speed) * dt, dx = tx - e.fx; e.fx += Math.sign(dx) * Math.min(v, Math.abs(dx)); const x = Math.round(e.fx); if (x !== e.x || (S.act && Math.abs(dx) < 1 && e.y !== ty)) { let y = e.y; if (S.act || y !== BEAT.y) { S.yt = (S.yt || 0) + 1; if (S.yt % 4 === 0 || Math.abs(dx) < 1) y += Math.sign(ty - y); } if (!S.act && Math.abs(x - p.x) <= 1 && p.y <= y && p.y >= y - 2) { e.fx = e.x; return; } if (z.tileSolid(x, y, e)) { if (!S.act) S.dir = -S.dir; else { e.y = ty; e.x = x; } return; } S.trail.unshift({ x: e.x, y: e.y }); S.trail.length = Math.min(S.trail.length, 40); e.x = x; e.y = y; if (x % 2) e.step = !e.step; }
    e.sprite = cap(e);
  }

  // ---------------------------------------------------------------- what the ore is for: somebody to pay, something to wear, and a lace
  // The young redcap's want. When it's met three more of them come to the log, and there are two lumps at a time in the hole.
  G.registerWant({ id: 'smallyoung1', who: 'smallyoung', order: 30, name: 'a young redcap', art: '\n     ▲\n    /█\\\n   ( ö )\n    ▙ ▟', if: () => !!(hill().booted && hill().holed), need: { items: { twcapore: 10 } }, label: 'pay them', asking: 'ask how the digging\'s going', short: 'ten lumps of redcap ore, for wages', give: [{ id: 'twsmall', q: 2 }],
    ask: ['It\'s going quite well, thank you, but the beetles can\'t hold a pick.', 'I could get three helpers from home, but they\'d want ten lumps of ore for wages. I gave you all the ones I found.'],
    thanks: [{ who: '', text: 'The young redcap counts the ore, puts two fingers in its mouth and whistles. Three redcaps climb out of the hole in the wall, one after the other, and stare at its boots.' }, 'Thank you! They\'re asking when it\'s their turn with the boots, and I\'ve said we\'ll see. They brought you some beer, but I think they\'ve had most of it.'],
    onMet: () => { const z = W.zone; if (z && z.yg) fx.bits(z, HOLE.x, wallY(), { n: 22, glyphs: ',.▪', colors: ['#8a6a4a', '#ff5040'], speed: 20, life: 0.7, up: 8 }); console.log('[small] three more in the log'); } });
  const gang = () => (G.wants.met('smallyoung1') ? 3 : 0);

  // ---------------------------------------------------------------- signs of the two places, from the naga's death on
  const after = () => !!G.flag('twnagaDead');
  // Across the bramble path: eighty small bare feet, and one pair of boots in front. They come out of the thorns and go back in.
  const PRINTS = { x0: 44, x1: 76, y: 116 };
  // In the glade: a bucket on the end of the well's rope. It minds you as everything up there does: reach for it and it swings away, leave and it comes
  const BUCKET = { x: 104, y: 33, off: 24 };
  G.registerEntityKind('smallbucket', { layer: 3, verb: () => null, defaults: { solid: false, spriteOnly: true, glyph: 'u', color: '#c8a878', name: 'a bucket on a rope', desc: 'A bucket hanging a foot off the grass. The rope goes straight up, and you can\'t see what it\'s tied to.' },
    init(e) { e.sprite = ['|¯¯|', '\\__/']; e.spriteAnchor = { x: 1, y: 1 }; e.fx = e.x; e.fy = e.y; },
    onTick(e, dt, z) {
      const p = z.player, AS = W.CELL_ASPECT, d = Math.hypot(e.fx - p.x, (e.fy - p.y) * AS), was = e.px == null ? d : Math.hypot(e.fx - e.px, (e.fy - e.py) * AS); e.px = p.x; e.py = p.y;   // your steps only, not its own
      if (d > 40) return; const dir = d < was - 0.05 && d < 9 ? -1 : d > was + 0.05 && d > 3 ? 1 : 0; if (dir) e.mind = dir < 0 ? -0.3 : 1.5; if (!e.mind) return;
      const s = Math.sign(e.mind), v = (s > 0 ? 34 + d * 2 : 30) * dt, m = d || 1, X = e.fx + (p.x - e.fx) / m * v * s, Y = e.fy + (p.y - e.fy) / m * v * s; e.mind = s * Math.max(0, Math.abs(e.mind) - dt); if (s > 0 && d < 2.6) { e.mind = 0; return full(e, z); }
      if (Math.hypot(X - BUCKET.x, (Y - BUCKET.y) * AS) < BUCKET.off && !z.tileSolid(Math.round(X), Math.round(Y))) { e.fx = X; e.fy = Y; e.x = Math.round(X); e.y = Math.round(Y); }
      if (s < 0) { e.fled = (e.fled || 0) + dt; if (e.fled > 0.2 && !G.zoneData('tw_well1').heard) { G.zoneData('tw_well1').heard = true; W.log('You reach for the bucket, and it swings away from you on its rope.', 'c-acc'); } }
    } });
  function full(e, z) { const d = G.zoneData('tw_well1'); if (d.bucket || !e.fled) return; d.bucket = d.heard = true; const n = RL.ff('small', 'creature', 5); G.gain(n); z.float(z.player.x, z.player.y - 2, '+' + G.fmt(n), '#f4d35e', 1.2); W.log('The bucket bumps you in the back, and there are fireflies in the bottom of it.', 'c-good'); }

  // On the raven's way, by the nest: a smaller raven, with a bootlace. It keeps the boots on you longer
  G.registerItem({ id: 'twbootlace', name: 'a gold bootlace', carried: true, color: '#ffc84a', does: 'keep the redcaps\' boots on for ten seconds longer', desc: 'One long gold bootlace, with a peck mark at each end.', meta: art('carried', '   __   __', '  /  \\ /  \\', '  \\__ X __/', '     / \\', '    /   \\', '   \'     \'') });
  const LACE = 3, NEST = { x: 113, y: 12 };
  G.registerEntityKind('smallraven', { layer: 3, verb: () => 'look', defaults: { solid: true, glyph: 'v', color: '#8a80a8', name: 'a small raven', spriteOnly: true, footprint: true, footprintBox: true },
    init(e) { e.sprite = [' __ ', '(° >', '/_) ', ' "" ']; e.spriteAnchor = { x: 1, y: 3 }; e.spriteColor = (c) => (c === '~' ? '#ffc84a' : c === '°' ? '#f0a0c0' : null); },
    descExtra: () => (G.has('twbootlace') ? 'The raven has a lump of ore under each foot and one to spare.' : 'The raven has a gold bootlace in its beak, and it can\'t say anything without dropping it.'),
    onBump() {
      if (G.has('twbootlace')) return W.logOnce('small:raven2', 'The raven moves its ore a bit further behind it.', 'muted'); const ok = G.qty('twcapore') >= LACE;
      G.ui.dialog([{ who: '', text: 'The raven has a gold bootlace in its beak, and both ends of it are trailing in the grass. It looks at your satchel.' + (ok ? '' : ' It would want more than one shiny thing for it.') }], (ok ? [{ label: 'hold out three lumps of ore', cls: 'ffbtn', fn: () => { G.take('twcapore', LACE); G.give('twbootlace', 1); W.log('The raven puts the bootlace down on your foot and takes the ore, one lump at a time.', 'c-good'); } }] : []).concat({ label: 'leave it', esc: true, fn: () => {} }));
    } });
  G.on('zone', (id, z) => {
    if (!after()) return;
    if (id === 'twilight') { if (!z.find('small_bucket')) { const e = z.spawn({ kind: 'smallbucket', id: 'small_bucket', x: BUCKET.x, y: BUCKET.y }), c = W.rgb('#e8d0a0'); fx.add(z, { life: 1e9, layer: 'air', draw(pen, t) { for (let i = 2; i < 17; i++) pen.put(e.x + 0.5 + Math.sin(t * 1.3 - i * 0.28) * i * 0.06, e.y - i, i % 2 ? '¦' : '|', fx.fade(c, 1 - 0.8 * i / 17)); } }); } }
    if (id === 'tw_roostway' && G.flag('twravenDead') && RL.been('hill') && !z.find('small_raven')) { const q = RL.freeNear(z, NEST.x, NEST.y + 2); z.spawn({ kind: 'smallraven', id: 'small_raven', x: q.x, y: q.y }); if (!G.has('twbootlace')) fx.add(z, { life: 1e9, layer: 'air', until: () => G.has('twbootlace'), draw(pen, t) { const c = W.rgb('#ffc84a'); for (let i = 0; i < 7; i++) pen.put(q.x + 3 + (i > 3 ? 1 : 0) + Math.round(Math.sin(t * 2 + i) * 0.6), q.y - 2 + i * 0.5, i % 2 ? '~' : '\'', c); pen.glow(q.x + 3, q.y - 1, c, 0.2); } }); }
    if (id === 'tw_path') { const small = W.rgb('#b0a0c8'), big = W.rgb('#ffc84a'); fx.add(z, { life: 1e9, layer: 'ground', still: true, draw(pen) { for (let x = PRINTS.x0; x <= PRINTS.x1; x++) for (let j = -2; j <= 2; j++) { const y = PRINTS.y + j; if (z.tileSolid(x, y)) continue; if ((x + j * 2) % 4 === 0 && x < PRINTS.x1 - 3) pen.put(x, y, x % 8 < 4 ? '"' : '\'', small); } for (const [x, j] of [[PRINTS.x1 - 1, 0], [PRINTS.x1, 1]]) if (!z.tileSolid(x, PRINTS.y + j)) pen.put(x, PRINTS.y + j, '▖', big); } }); }
  });
  G.on('step', (z, x, y) => { if (z.id !== 'tw_path' || Math.abs(y - PRINTS.y) > 3 || x < PRINTS.x0 || x > PRINTS.x1 || !after() || G.zoneData('tw_hill1').heard) return; G.zoneData('tw_hill1').heard = true; W.log('Something has crossed the path here. There are prints of eighty tiny bare feet, all in step, and one pair of boots in front.', 'c-acc'); });

  // ---------------------------------------------------------------- notes
  const N = (id, cat, title, text) => G.registerNote(typeof text === 'function' ? { id, cat, title, get text() { return text(); } } : { id, cat, title, text });
  N('n_twhill', 'places', 'the hollow hill', () => 'A round green hill that hums, which I can only find by getting lost. The door\'s the size of a cat flap, but there\'s a loose slab round the back.' + (hill().crown ? ' There was a chest on top.' : ''));
  N('n_redcaps', 'people', 'the redcaps', () => 'There are forty redcaps, no higher than my boot, with one good pair of boots between them. Whoever has the boots on has the ideas, and the rest do what the boots do.' + (hill().booted ? ' The young one in the long log has a pair of its own now.' : ''));
  N('n_twwell', 'places', 'the well', () => 'A wishing well with the rope hanging up instead of down. If I climb it, I come out of the same well in the same wood' + (G.zoneData('tw_well1').open && Object.keys(G.zoneData('tw_well1').open).length ? ', except that there I get whatever I\'m walking away from.' : '.'));
  G.on('zone', (id) => { if (id === 'tw_hill') G.discover('n_twhill'); if (id === 'tw_hill1') { G.discover('n_twhill'); G.discover('n_redcaps'); } if (id === 'tw_well' || id === 'tw_well1') G.discover('n_twwell'); });
})();
