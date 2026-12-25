// THE CASTLE: seven o'clock and after (docs/wiki/69-castle.md 4), and what you come away with.
//   RL.seven(z)   the dragon's last minute calls it when the clock has struck: the sky goes to night, and there is dinner.
// Flags: twSeven (it has struck), twLordFollows (the lord has been found, and is walking home behind you), twLordHome,
// twLedgerIn (Oswin has handed his ledger in). Below: the set, the plate, the bedroom, the wants, the log, and the evening after.
(function () {
  const W = G.world, RL = G.realm, CA = RL.castle, KP = CA.keep, fx = W.fx, D5 = CA.D5, cx = D5.cx;
  const say = (who, ...t) => G.ui.dialog(t.map((text) => ({ who, text })));

  RL.seven = (z) => {
    const first = !G.flag('twSeven'); G.setFlag('twSeven'); CA.since(); console.log('[castle] seven o\'clock', first ? 'for the first time' : 'again');
    W.goto('tw_castle5', cx, 76); if (first) { W.log('It gets dark. It takes about as long as it takes to look up.', 'c-ff'); CA.dusk0 = true; }
  };

  // ================================================================ who has come
  // Two hundred places. Somebody you know has a body and something to say; the rest are heads at a table, drawn, and turn to
  // look at you as you go by.
  const MAN = { sprite: [' ☻ ', '/█\\', '/ \\'], spriteAnchor: { x: 1, y: 1 } }, SITS = { sprite: [' ☻ ', '/█\\'], spriteAnchor: { x: 1, y: 0 } };
  const WHO = [
    ['oswin', 'Oswin', '#e0c890', cx - 12, 70, MAN, 'He has a lantern in each hand and one on his head.', ['They\'re all in. Every one. The beetles brought them up the back path in lines, and I ticked them off.', 'Back by seven, I wrote. It\'s four minutes past. I shall have to put that in as well.']],
    ['thole', 'Barnaby Thole', '#b8b0c8', cx - 40, 33, { sprite: ['   _n_____ ', ' (o)))))))\\', '  "" "" "" '], spriteAnchor: { x: 5, y: 1 }, spriteBg: '#3a3550' }, 'He has an ear trumpet for each of his neighbours, and they each have one for him.', ['I\'ve let them all in myself. Two hundred knocks! I had to write very small.']],
    ['tansy', 'Aunt Tansy', '#d8c0ff', cx - 40, 45, { sprite: [' /\\ .--. /\\ ', '/  (o-o)  \\', ' /| /  \\ |\\ '], spriteAnchor: { x: 5, y: 1 }, spriteBg: '#40345c' }, 'She has a napkin tucked in and she\'s turning up the hem of the tablecloth.', ['Two hundred napkins and not one of them hemmed, dear. I\'ve done as far as the salt.']],
    ['junior', 'Junior', '#ffd890', cx + 40, 34, { sprite: [' (u u) ', ' |===| ', ' |___| '], spriteAnchor: { x: 3, y: 1 }, spriteBg: '#5a4020' }, 'He has been carried in, barrel and all.', ['The soup is not labelled. I asked which soup it was and I was told "soup."', 'I shall have some. I shall not enjoy it until I know.']],
    ['tolliver', 'Tolliver Pye', '#d0d8f0', cx + 40, 46, { sprite: [' <(o)__ ', '   \\##\\\\', '    ^ ^ '], spriteAnchor: { x: 4, y: 1 }, spriteBg: '#2c3454' }, 'He\'s standing very close to the spoons.', ['I came in with forty of these. I want that understood before anybody starts counting.']],
    ['brannoch', 'Brannoch', '#e8a868', cx + 14, 31, SITS, 'He keeps picking up the spoons and looking at the backs of them.', ['Good spoons, these. Somebody has polished the same forty for a very long time.']],
    ['winnie', 'Winnie Stroud', '#a8d8f0', cx + 30, 40, SITS, 'She hasn\'t taken her coat off.', ['Two fires that size, both ends of the room, and nobody can tell me who\'s paying for the logs.']],
    ['clement', 'Clement Box', '#a8d098', cx + 30, 28, SITS, 'He has a seat by the window and he isn\'t looking at his plate.', ['There\'s a lawn. There\'s four hundred paces of lawn out there, in stripes, and somebody has left scrap iron all over it.']],
    ['bones', 'the bones', '#f0ead8', cx - 50, 46, SITS, 'He sat down where he was told to.', ['We left the swords at the door. There\'s a stand for them.']],
    ['bones2', 'the bones', '#f0ead8', cx - 50, 52, SITS, 'He has his napkin tucked in under his jaw.', ['We\'d laid for this at the other house, you know. For whoever was too late.']],
    ['kobold', 'a kobold', '#d89060', cx + 40, 58, SITS, 'He has brought his own bread.', ['It\'s good bread, this. We always bring it. You never know, with other people\'s.']],
  ];
  const KNIGHTS = ['We went in all nine together, up the stair', 'and it was as long as the castle is, longer, it went round twice', 'and he gets it by the jaw, him, the big one', 'I shut my eyes for that part', 'and somebody pushed something. I forget who that was.'];
  const SEATS = []; for (const x of [cx - 58, cx - 22, cx + 22, cx + 58]) for (let y = 26; y <= 72; y += 3) for (const s of [-1, 1]) SEATS.push([x + s * 8, y - 1]);
  const COL = ['#c8b0e0', '#e0c890', '#a8c890', '#e8a0a0', '#90b8e0', '#e0b080', '#b0d8c8', '#d8d0e8', '#c89870'];

  KP.into.tw_castle5 = (z) => {
    z.dusk = CA.dusk0 ? 0 : 1; CA.dusk0 = false; if (!G.flag('twSeven')) return;
    for (const [id, name, color, x, y, art, desc, lines] of WHO) z.spawn(Object.assign({ kind: 'npc', id: 'twd_' + id, x, y, glyph: '☻', name, color, desc, spriteAlways: true, talk: () => say(name, ...lines) }, art));
    CA.suits(z);
    z.spawn(Object.assign({ kind: 'npc', id: 'twd_captain', x: cx + 14, y: 21, glyph: '☻', name: 'the captain', color: '#ff8a7a', desc: 'He has put his plume on the back of his chair.', talk: captain }, MAN)); marjoram(z);
    if (G.flag('twLordFollows') && !G.flag('twLordHome')) { G.setFlag('twLordHome'); W.log('He goes up the middle of the hall in his slippers, and two hundred people move their chairs in.', 'c-ff'); console.log('[castle] the lord is home'); }
    if (G.flag('twLordHome')) z.spawn(Object.assign({ kind: 'npc', id: 'twd_lord', x: cx, y: 13, glyph: '☻', name: 'the lord of the castle', color: '#ffe8b0', desc: 'He has a pebble by his plate, where the salt would go.', talk: lordHome }, SITS));
    else z.spawn({ kind: 'thing', id: 'twd_chair', x: cx, y: 14, glyph: ' ', color: '#f0e8d8', sprite: ['[  ]'], spriteAnchor: { x: 2, y: 0 }, footprint: true, solid: true, name: 'the host\'s place', verb: 'look at it', desc: 'His card says HOST. There\'s nobody behind it.', onBump: () => G.ui.say('the host\'s place', 'The soup has a skin on it. Everybody is being very polite about not looking at the chair.') });
    // the dark, the stars, the candles, and everybody else
    fx.add(z, { life: 1e9, layer: 'ground', still: true, draw(pen, t) {
      z.dusk = Math.min(1, z.dusk + 0.004); const k = z.dusk;
      for (let y = 3; y <= 7; y++) for (let x = 12; x < z.w - 12; x++) { const q = z.tileAt(x, y); if (q.name !== 'a window') continue; const c = [40 - 32 * k, 30 - 18 * k, 70 - 24 * k], s = fx.hash(x, y, 5) < 0.1 && k > 0.5; pen.put(x, y, s ? '.*·'[Math.floor(fx.hash(x, y, 6) * 3)] : '\u00a0', [255, 255, 255].map((v) => v * (0.5 + 0.5 * Math.sin(t * 1.4 + x))), [lerp(164, c[0], k), lerp(86, c[1], k), lerp(110, c[2], k)]); }
      SEATS.forEach(([x, y], i) => { if (z.entityAt(x, y) || fx.hash(i, 1, 1) < 0.05) return; const c = W.rgb(COL[i % COL.length]), up = Math.sin(t * 1.3 + i * 2.1) > 0.8 ? -1 : 0; pen.put(x, y + up, '☻', c); pen.put(x - 1, y + 1, '/', c); pen.put(x, y + 1, '█', c.map((v) => v * 0.8)); pen.put(x + 1, y + 1, '\\', c); });
      for (const X of [cx - 58, cx - 22, cx + 22, cx + 58]) for (let y = 31; y < 73; y += 12) { const f = 0.85 + 0.15 * Math.sin(t * 9 + X + y); for (let j = -5; j <= 5; j++) for (let i = -10; i <= 10; i++) { const d = Math.hypot(i, j * 1.86) / 10; if (d < 1) pen.glow(X + i, y + j, [255, 170, 70], 0.3 * (1 - d) * f); } }
      for (let i = 0; i < 13; i++) { const X = cx - 42 + i * 7, f = [['▄█▄', [214, 160, 90]], ['{@}', [170, 60, 60]], ['(≈≈)', [150, 110, 60]], ['◦°◦', [120, 140, 60]]][Math.floor(fx.hash(i, 7, 1) * 4)]; Array.from(f[0]).forEach((ch, q) => { const m = z.tileAt(X + q, 17); if (m.name === 'a table' && m.glyph !== '▀') pen.put(X + q, 17, ch, f[1]); }); }
      SEATS.forEach(([x, y], i) => { const X = i % 2 ? x - 6 : x + 4; if (fx.hash(i, 3, 1) < 0.3) return; const food = [['(%)', [230, 140, 90]], ['◦◦°', [200, 220, 120]], ['▄█▄', [214, 160, 90]], ['~u~', [240, 230, 200]]][Math.floor(fx.hash(i, 4, 1) * 4)]; Array.from(food[0]).forEach((ch, q) => pen.put(X + q, y + 1, ch, food[1])); });
    } });
  };
  const lerp = (a, b, k) => a + (b - a) * k;
  const bye = { label: 'goodbye', esc: true, fn: () => {} }, met = (id) => G.wants.met(id) > 0;
  function captain() {
    G.meet('twcaptain'); const page = (text) => ({ who: 'the captain', text }), d = G.zoneData('tw_castle5'), first = !d.captain; d.captain = 1;
    const t = first ? [G.flag('twCaptainSaved') ? 'I went and looked at the place, before I came down. It\'s only a bridge.' : 'I fell off that bridge until it got dark, and then I didn\'t. I\'ve been round and looked. There isn\'t anything there.'].concat(G.flag('twLordHome') ? [] : ['You\'ll want to know the host isn\'t here. He went out before any of this, in his slippers. There\'s a light in his window, so he can see where it is.']) : [met('castlecaptain') ? 'They keep looking down at themselves. Let them.' : 'Forgive the shirts.'];
    G.ui.dialog(t.map(page), (met('castlecaptain') ? [{ label: 'see what came off the hill', cls: 'ffbtn', fn: () => G.openShop('twcaptain') }] : []).concat(G.twilight.askFor('twcaptain'), bye));
  }
  function lordHome() { G.meet('twlord'); if (pieces('the lord of the castle')) return; const d = G.zoneData('tw_castle5'), first = !d.lord; d.lord = 1; G.ui.dialog((first ? ['I only popped out.', 'You came very near me by the third stone. I put it down as four whites and a grey. I ought to have said something.'] : [met('castlelord') ? 'I\'m told there\'s breakfast as well.' : 'Is it always this loud? It\'s very nice.']).map((text) => ({ who: 'the lord of the castle', text })), G.twilight.askFor('twlord').concat(bye)); }
  // the nine, along the high table: in their shirts, or in what you paid for
  CA.suits = (z) => { const on = met('castlecaptain'); for (const e of z.entities.filter((q) => /^twd_man/.test(q.id || ''))) z.remove(e); CA.lawn.ART.slice(0, 9).forEach((a, i) => { const x = cx - 40 + i * 9 + (i > 3 ? 4 : 0); if (Math.abs(x - cx) < 4 || i === 5) return; const line = KNIGHTS[i % KNIGHTS.length]; z.spawn(Object.assign({ kind: 'npc', id: 'twd_man' + i, x, y: 12, glyph: '☻', name: a.name, color: a.crest, desc: on ? 'He has a new suit on, and he keeps knocking on it.' : 'He\'s out of his armour, and he keeps moving his shoulders about.', talk: () => say(a.name, line[0].toUpperCase() + line.slice(1).replace(/\.?$/, '.')) }, on ? { sprite: [' ^ ', '(=)', '[#]'], spriteAnchor: { x: 1, y: 1 }, spriteColor: (c) => (c === '^' || c === '#' ? a.crest : '#f4f6ff'), spriteBg: '#343c5c' } : SITS)); }); };
  // Marjoram, when they've got to the pudding: if she can walk, she does. She comes in at the door and up the middle, and everybody's glass moves
  function marjoram(z) {
    if (!RL.marjoram.whole()) return; const o = (G.data.zones.tw_grove.entities || []).find((e) => e.id === 'tw_marjoram'); if (!o) throw new Error('[castle] Marjoram isn\'t where she was');
    const e = z.spawn({ kind: 'npc', id: 'twd_marjoram', x: cx, y: 78, glyph: 'T', name: 'Marjoram', color: o.color, sprite: o.sprite, spriteAnchor: { x: 15, y: 3 }, spriteAlways: true, spriteWhole: true, spriteColor: o.spriteColor, nearBg: o.nearBg, spriteBg: (c, i, j) => (j < 5 && i < 23 ? '#33351f' : j < 6 && i > 22 && c !== ' ' ? '#4a4428' : null), hidden: true, solid: false, desc: 'She has a lettuce in front of her, and she\'s looking at it as if there\'s no hurry.', talk: () => say('Marjoram', 'Have I missed the soup? Good. It\'s always too hot.', 'I set out when I heard the bell. I heard the first stroke of it a while ago, so I had a start.') });
    let t = 0; fx.add(z, { life: 1e9, layer: 'ground', still: true, draw() {} }); z.pudding = (dt) => { t += dt; if (t < 14 && !z.data.sheCame) return; if (e.hidden) { e.hidden = false; if (z.data.sheCame) { e.y = 58; } else W.log('They\'ve got to the pudding. The doors open, and it takes a while for everything that\'s coming in to come in.', 'c-ff'); } if (e.y > 58) { e.f = (e.f || 78) - dt * 2.6; const y = Math.round(e.f); if (y !== e.y && !(Math.abs(z.player.x - e.x) < 17 && z.player.y < e.y && z.player.y > e.y - 7)) { e.y = y; fx.shake(z, 1, 0.1); } else if (y !== e.y) e.f = e.y; } else if (!z.data.sheCame) { z.data.sheCame = 1; e.solid = e.footprint = true; } else e.solid = e.footprint = true; };
  }
  KP.always.push((z, dt) => { if (z.pudding) z.pudding(dt); });

  // ================================================================ the lord, by the counting stone
  const THANKS = { lordcoat: 'My coat! There\'s a shoehorn in the pocket. There is, isn\'t there?', lordslipper: 'The left one. I came out of it at a run.', lordslipper2: 'And the right one. It\'s still cold.', lordwool: 'That\'s my dressing gown. Most of it. I felt it going and I didn\'t like to stop.', lordsash: 'Oh, there\'s a rose in it. I\'ll leave that in.' };
  // what of his you've found since: he takes it, wherever he is. True if there was anything
  function pieces(who) { const got = RL.LORD.filter((id) => G.qty(id) > 0); if (!got.length) return false; for (const id of got) G.take(id, 1); const d = G.zoneData('tw_castle5'); d.lordHas = (d.lordHas || []).concat(got); G.ui.dialog(got.map((id) => ({ who, text: THANKS[id] }))); return true; }
  function lordTalk(e, z) {
    const got = RL.LORD.filter((id) => G.qty(id) > 0), page = (text) => ({ who: 'a man in pyjamas', text });
    G.ui.dialog([page('Oh. You turned round.'), page('I\'ve been behind you. On every walk. I put down how near you came, on the stone there, white for close and grey for warm. I thought you might work it out, and then I shouldn\'t have to say anything.'), ...got.map((id) => page(THANKS[id])), page('Have they started?')]);
    for (const id of got) G.take(id, 1); G.setFlag('twLordFollows'); z.data.lordHas = got; console.log('[castle] the lord is found, and takes', got.join(' ') || 'nothing'); e.follows = true;
  }
  const lord = (z, x, y) => z.spawn(Object.assign({ kind: 'npc', id: 'twlord', x, y, glyph: '☻', solid: false, name: 'a man in pyjamas', color: '#ffe8b0', desc: 'He has a pebble in his hand and he\'s pretending to look at the gate.', follows: !!G.flag('twLordFollows'), talk: (e) => { if (!e.follows) return lordTalk(e, z); if (!pieces('a man in pyjamas')) say('a man in pyjamas', G.pick(['You go first. I\'ve got used to behind.', 'I haven\'t got my key. There was always somebody in.'])); },
    onTick(e, dt) { if (!G.flag('twLordFollows')) return; const p = z.player, d = Math.hypot(e.x - p.x, e.y - p.y); e.go = (e.go || 0) + dt * 14; while (e.go >= 1) { e.go--; if (d < 5) continue; const dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y); for (const [i, j] of [[dx, dy], [dx, 0], [0, dy]]) if ((i || j) && !z.blocked(e.x + i, e.y + j, e)) { e.x += i; e.y += j; break; } } } }, MAN));
  G.on('zone', (id, z) => {
    if (!G.flag('twSeven') || G.flag('twLordHome')) return; const st = z.find && z.find('tw_countstone'), p = z.player;
    if (G.flag('twLordFollows')) { if (z.def.realm && z.def.realm !== 'castle' || st) { const q = RL.freeNear(z, p.x - 3, p.y) || p; lord(z, q.x, q.y); } }
    else if (st) { const q = RL.freeNear(z, st.x + 6, st.y + 1); if (q) lord(z, q.x, q.y); }
  });
})();

// ================================================================ what you come away with (71, section 6)
(function () {
  const W = G.world, RL = G.realm, CA = RL.castle, KP = CA.keep, TWL = G.twilight, PL = TWL.plates, fx = W.fx, AS = W.CELL_ASPECT, BEETLE = 'gloambeetle', rgb = W.rgb;
  const meta = (cat, ...rows) => ({ cat, art: rows.join('\n') }), I = G.registerItem, night = () => !!G.flag('twSeven');

  // ---------------------------------------------------------------- the tenth suit: go all the way round something and your next blow on it is a good one
  // round: for every creature near you, how far round it you have gone since you were last hurt (radians, either way)
  G.ABILITIES.castleround = 'go all the way round a creature without being hurt and your next blow on it is doubled like a good hit (js/content/realm/castle-set.js; the captain\'s tenth suit)';
  RL.gear({ id: 'castlesuit', name: 'a suit off the hill', ability: 'castleround', color: '#f0d8a0', does: 'go all the way round something without being hit, and your next blow on it can\'t be anything but a good one', meta: meta('gear',
    '     ~~^', '    .(=_).', '   /|####|\\', '  / |#++#| \\', '  | |####| |', '  ^ |_/\\_| ^', '     |  |', '    _|  |_'), desc: 'The tenth suit, made out of the best of the other nine\'s. It has never been on the lawn.' });
  const wearing = () => G.hasAbility('castleround'), round = new Map(); let where = null;
  const middle = (e) => { const s = e.sprite, a = e.spriteAnchor; return s && a ? { x: e.x - a.x + (Math.max(...s.map((q) => q.length)) - 1) / 2, y: e.y - a.y + (s.length - 1) / 2, r: Math.max(...s.map((q) => q.length)) / 2, h: s.length / 2 * AS } : { x: e.x, y: e.y, r: 1, h: 1 }; };
  const TURN = Math.PI * 2 * 0.96, GOLD = rgb('#ffe07a'), PALE = rgb('#fff6d0');
  G.on('worldframe', (z) => {
    if (z !== where) { where = z; round.clear(); fx.add(z, { life: 1e9, layer: 'ground', still: true, draw: drawRound }); } if (!wearing() || z.dying) { round.clear(); return; } const p = z.player;
    for (const e of round.keys()) if (e.dead || e.hidden || !z.entities.includes(e)) round.delete(e);
    for (const e of z.entities) {
      if (e.kind !== 'enemy' || e.dead || e.hidden) continue; const m = middle(e), dx = p.x - m.x, dy = (p.y - m.y) * AS, d = Math.hypot(dx, dy); let r = round.get(e);
      if (d > Math.max(m.r, m.h) + 26) { if (r) round.delete(e); continue; } const a = Math.atan2(dy, dx); if (!r) { round.set(e, { last: a, from: a, sum: 0, full: false }); continue; }
      const da = Math.atan2(Math.sin(a - r.last), Math.cos(a - r.last)); r.last = a; if (r.full) continue; if (Math.abs(da) > 1.4) { r.sum = 0; r.from = a; continue; }   // you were put somewhere else, or went over the top of it
      r.sum += da; if (Math.abs(r.sum) >= TURN) { r.full = true; fx.wave(z, m.x, m.y, { from: Math.max(m.r, m.h) + 5, r: Math.max(m.r, m.h) + 1, t: 0.3, glyphs: '◦·', color: '#ffe07a', thick: 2 }); console.log('[castle] all the way round', e.enemy); }
    }
  });
  function drawRound(pen, t) {
    if (!wearing()) return; let n = 0; for (const [e, r] of round) {
      if (!r.full && Math.abs(r.sum) < 0.9) continue; if (++n > 6) break; const m = middle(e), R = m.r + 3, H = (m.h + 3) / AS, k = Math.max(16, Math.round(R * 3)), to = r.full ? k : Math.round(k * Math.min(1, Math.abs(r.sum) / TURN));
      for (let i = 0; i < to; i++) { const a = r.from + Math.sign(r.sum) * i / k * Math.PI * 2, x = m.x + Math.cos(a) * R, y = m.y + Math.sin(a) * H, on = r.full && (i + Math.floor(t * 14)) % 6 === 0; pen.put(x, y, r.full ? '◦' : '·', on ? PALE : fx.fade(GOLD, r.full ? 1 : 0.75)); if (r.full) pen.glow(x, y, GOLD, on ? 0.35 : 0.16); }
    }
  }
  G.on('playerHurt', (info) => { if (!round.size || !(info.amount > 0)) return; for (const r of round.values()) { r.sum = 0; r.from = r.last; r.full = false; } });
  G.on('meleeHit', (info) => {
    const r = wearing() && round.get(info.e); if (!r || !r.full) return; round.delete(info.e); if (!info.crit) RL.times(info, 2); const m = middle(info.e);
    fx.bits(info.z, info.at.x, info.at.y, { n: 16, glyphs: '*◦·', colors: ['#fff6d0', '#ffe07a'], speed: 30, life: 0.45 }); fx.wave(info.z, m.x, m.y, { from: m.r + 2, r: m.r + 12, t: 0.35, glyphs: '◦·', color: '#ffe07a', thick: 2 }); console.log('[gear] all the way round, and a good one:', info.amount);
  });

  // ---------------------------------------------------------------- small things
  I({ id: 'castlecount', name: 'a count of pebbles', color: '#e8e0f0', desc: 'Nine thousand, one hundred and thirty-one, in bundles of five and one over. You did it twice, and it came out the same.', meta: meta('keepsakes', '  oooo  oooo', '  oooo  oooo', '  oooo  oooo', '   o     o') });
  I({ id: 'castlepebble', name: 'the last pebble', color: '#ffffff', desc: 'A white one, for close. It was going to go on the wall tonight.', meta: meta('keepsakes', '   .--.', '  /    \\', ' (      )', "  '----'") });
  I({ id: 'castlesundial', name: 'a little sundial', passive: true, color: '#f0e070', does: 'show how long there is left on anything you\'ve lit, and how long it\'ll be before there\'s a beetle again where you caught one', desc: 'A brass sundial the size of a biscuit. There isn\'t any sun here for it to tell the time by, so it tells other things.', meta: meta('carried', '     /|', '   _/ |__', "  /'  |  '\\", ' (  . | .  )', "  '._____.'") });
  RL.plate('yellow', { gift: 'castlesundial' });
  // a face filling up, over each: what's lit runs down, and a beetle's place in the grass fills until the beetle is back
  const FACE = '○◔◑◕●', face = (k) => FACE[G.clamp(Math.round(k * 4), 0, 4)], BT = window.TWILIGHT_TUNING.BEETLES;
  G.on('zone', (id, z) => {
    if (!/^(tw_|twilight$)/.test(id) || !G.has('castlesundial')) return; const long = new Map(), beds = (z.def.entities || []).filter((s) => s.kind === 'twbeetle');
    fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen) {
      for (const e of z.entities) { const left = (e.litUntil || 0) - z.t; if (!(left > 0)) { long.delete(e); continue; } if (!(long.get(e) >= left)) long.set(e, left); const h = e.sprite && e.spriteAnchor ? e.spriteAnchor.y + 1 : 1; pen.put(e.x, e.y - h, face(left / long.get(e)), GOLD, [40, 34, 12]); }
      const was = z.data.beetles || {}; for (const s of beds) { if (was[s.id] == null || z.find(s.id)) continue; const lamp = z.entities.some((o) => o.kind === 'twround' && o.isLit && Math.abs(o.x - s.x) <= 6 * z.scale && Math.abs(o.y - s.y) <= 6 * z.scale); pen.put(s.x, s.y, face((G.state.playTime - was[s.id]) / (lamp ? BT.refillLit : BT.refill)), rgb('#8ab0ff')); }
    } });
  });

  // ---------------------------------------------------------------- the yellow plate, on a stand in the room of chests, on the chests' terms
  // It goes back with the gold unless you get it over the landing's doorstep in the forty seconds (castle-boss.js, loot), or
  // let a beetle sit on it first: what comes from outside the castle isn't in the writing.
  KP.plate = (z) => {
    const C = CA.CHESTS; if (PL.got('yellow') || z.find('twyellow')) return;
    z.spawn({ kind: 'thing', id: 'twyellow', x: C.x, y: 15, solid: true, footprint: true, sprite: ['  ⬢  ', ' ___ ', '/_|_\\'], spriteAnchor: { x: 2, y: 1 }, spriteWhole: true, glyph: '⬢', color: '#d8b060', spriteColor: (c) => (c === '⬢' ? '#f0e070' : '#d8b060'), spriteBg: (c) => (c === '⬢' ? '#6a5a10' : c === ' ' ? null : '#4a3418'), light: { radius: 4, color: '#fff0a0', intensity: 0.8, flicker: 0.1 }, name: 'a yellow plate on a stand', verb: () => 'pick up', desc: () => 'A six-sided plate, yellow, on a stand with nothing else on it.' + (z.data.sat ? ' There\'s a beetle sitting on it.' : ''), onBump(e) {
      if (z.data.sat) { z.remove(e); PL.win('yellow', 'The beetle gets off the yellow plate and on to your sleeve, and you pick the plate up.'); G.give(BEETLE, 1); return; }
      const run = () => { const L = z.loot || (z.loot = { t: z.K ? z.K.t : 0, n: 0, took: {} }); L.plate = true; z.remove(e); z.float(e.x, e.y - 3, '⬢', '#f0e070', 0.9); W.log('You\'ve got the yellow plate, and the writing on the wall has started a line about it.', 'c-acc'); console.log('[castle] the yellow plate is up, at', L.t.toFixed(1)); };
      if (!G.qty(BEETLE)) return run();
      G.ui.dialog([{ who: 'a stand', text: 'There\'s a yellow plate on it, six-sided. Something moves in your matchbox.' }], [{ label: 'pick up the plate', fn: run }, { label: 'let a beetle out on to it', fn: () => { G.take(BEETLE, 1); z.data.sat = 1; W.log('The beetle walks once round the plate and sits down in the middle. On the wall, the writing goes round that bit and carries on after it.', 'c-good'); console.log('[castle] a beetle sits on the plate'); } }, { label: 'leave it', esc: true, fn: () => {} }]);
    } });
    if (z.data.sat) fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen) { if (z.find('twyellow')) pen.put(C.x, 14, '•', rgb('#8ab0ff')); } });
  };
  // the room above the landing has a unicorn in it, standing. Nobody says why, here or anywhere
  const UNI = ['  \\', '   \\ ^^', '    \\..~~', '   (o...~~', '  (_....~~~', '     )...~~.........)', '     (..............)t', '      (.............)tt', '       |.|.|  |.|.|  tt', '       |.|.|  |.|.|   t', '       |_|_|  |_|_|'];
  const uni = (blink, swish) => UNI.map((l, j) => Array.from(l.replace(/t+/, (q) => (swish ? ' ' + q.replace(/t/g, '~').slice(j === 8 ? 1 : 0) : q.replace(/t/g, '~')))).map((c) => (c === '.' ? '█' : c === 'o' && blink ? '-' : c)).join(''));
  const UF = [uni(false, false), uni(false, true), uni(true, false)];
  function unicorn(z) {
    z.spawn({ kind: 'thing', id: 'twunicorn', x: CA.LAND1.x - 8, y: 25, solid: true, footprint: true, sprite: UF[0], spriteAnchor: { x: 12, y: 10 }, spriteWhole: true, color: '#8a84a8',
      spriteColor: (c, i, j) => (c === '█' ? (j > 7 ? '#c4bed8' : j > 6 ? '#d6d0e6' : '#ece8f8') : c === '~' ? ['#c060c0', '#7868d8', '#e080a8'][(i + j) % 3] : c === '\\' && j < 3 ? '#ffe08a' : c === 'o' || c === '-' ? '#2a2038' : c === '_' && j === 10 ? '#fff0c0' : '#8a84a8'),
      spriteBg: (c, i, j) => (c === '~' ? '#fae8f8' : c === '^' || (c === '\\' && j < 3) ? null : j === 10 ? '#c8a050' : j > 7 ? '#c4bed8' : j > 6 ? '#d6d0e6' : '#ece8f8'),
      nearBg: '#ece8f8', name: 'a unicorn', desc: 'White, and rather taller than you. There\'s a clean ring in the dust round its feet.', onBump(e) { const d = W.zone.player.x - e.x; if (d > 5) W.logOnce('tw:unicorn2', 'It moves its tail to the other side.', 'muted'); else if (d > -4) W.logOnce('tw:unicorn3', 'You put a hand on its side. It\'s breathing, very slowly.', 'muted'); else W.logOnce('tw:unicorn', 'You put a hand on its neck. It\'s warm. It goes on standing there.', 'muted'); } });
  }
  KP.always.push((z) => { if (z.id !== 'tw_castle1') return; const e = z.entities.find((q) => q.id === 'twunicorn'); if (e) e.sprite = UF[z.t % 5.3 < 0.16 ? 2 : z.t % 3.7 < 0.7 ? 1 : 0]; });
  const in1 = KP.into.tw_castle1; KP.into.tw_castle1 = (z) => { if (in1) in1(z); KP.plate(z); unicorn(z);
    if (G.flag('twCastleWound') || CA.after()) return; const L = CA.LAND1, X = L.x + 19, Y = L.y - 15;
    // the last stair's chains: out of the hole it should come down by, across overhead, and down the stair to the clock. Every so often something at the other end leans on them, and they give a little
    KP.fxAdd(z, (pen, t) => {
      for (let y = Y - 2; y <= Y + 3; y++) for (let x = X - 4; x <= X + 4; x++) pen.put(x, y, '\u00a0', [8, 4, 16], [8, 4, 16]);
      const u = t % 5, tug = u < 0.5 ? u / 0.5 : u < 1.1 ? 1 : u < 1.7 ? 1 - (u - 1.1) / 0.6 : 0, s = Math.round(tug * 3);
      for (let i = -3; i <= 3; i++) if (tug > 0.2) pen.put(X + i, Y - 2, '▤', [255, 176, 220], [106, 44, 72]);   // the foot of it shows, and goes up again
      for (const [ax, bx] of [[X - 4, L.x - 5], [X + 4, L.x + 5]]) { const ay = Y + 1, by = L.y + 16, n = Math.round(Math.hypot(bx - ax, (by - ay) * 1.86)); for (let q = 0; q <= n; q++) { const k = q / n, x = ax + (bx - ax) * k, y = ay + (by - ay) * k; pen.mix(x + 2, y + 1, [0, 0, 0], 0.35, true); pen.put(x, y, (q + s) % 3 === 0 ? 'o' : (q + s) % 3 === 1 ? '=' : '-', [236, 200, 224], [70, 46, 66]); } }
    });
    if (G.flag('twCaptainSaved')) z.spawn({ kind: 'npc', id: 'twcaptain', x: L.x + 9, y: L.y - 9, glyph: 'C', solid: true, footprint: true, sprite: ['^~~  ', '(_=) ', '/##-+-', '/ \\  '], spriteAnchor: { x: 2, y: 2 }, spriteAlways: true, spriteWhole: true, name: 'the captain', nearBg: '#2c3350', color: '#e6eaf8', spriteColor: (c) => (c === '~' || c === '^' ? '#ff6a5a' : c === '#' ? '#6a9aff' : '#eef2ff'), spriteBg: (c) => (c === '#' ? '#1c3474' : c === '~' || c === '^' ? null : '#2c3350'), desc: 'He\'s looking up at the hole in the ceiling.', talk: () => G.ui.dialog([{ who: 'the captain', text: 'My post\'s the violet door, at the bottom of that stair, and there isn\'t a stair.' }, { who: 'the captain', text: 'It was always wound down from under the clock. That took three men, and they\'re all out on the lawn.' }]) }); };

  // ---------------------------------------------------------------- the bell tower, and the lord's bedroom
  const in2 = KP.into.tw_castle2; KP.into.tw_castle2 = (z) => {
    if (in2) in2(z); let rung = -9;
    // one of the bites still has a tooth in it
    z.spawn({ kind: 'thing', id: 'twtooth', x: 274, y: 67, solid: true, footprint: true, sprite: ['▗▄▄▄▖', '█████', '▜███▛', ' ███ ', ' ▜█▛ ', '  ▀  '], spriteAnchor: { x: 2, y: 5 }, spriteWhole: true, color: '#ece2c4', spriteColor: (c, i, j) => (i > 2 ? '#c4b48a' : j < 2 ? '#fff8e0' : '#ece2c4'), nearBg: '#3a5288', name: 'a tooth', desc: 'It\'s longer than you are, and it has snapped off in the brick.' });
    z.spawn({ kind: 'thing', id: 'twbellrope', x: 262, y: 68, solid: true, footprint: true, glyph: '§', color: '#ffd890', sprite: ['§', '§', 'U'], spriteAnchor: { x: 0, y: 1 }, spriteAlways: true, name: 'a bell rope', verb: 'pull it', desc: () => (night() ? 'It goes up through a hole to the bell. It\'s still swinging.' : 'It goes up through a hole to the bell. It\'s stiff, as though somebody had hold of the other end.'), onBump() {
      if (z.t - rung < 1.6) return; rung = z.t; fx.shake(z, night() ? 5 : 2, 0.4);
      if (!night()) { fx.wave(z, 262, 56, { from: 8, r: 18, t: 0.5, glyphs: '·', color: '#e8c878', thick: 2 }); z.float(262, 46, 'do', '#e8c878', 0.7); W.logOnce('tw:halfbell', 'The bell starts a stroke. It doesn\'t get to the end of it.', 'muted'); return; }
      fx.wave(z, 262, 56, { from: 8, r: 120, t: 2.2, glyphs: '♪◦·', color: '#ffe0a0', thick: 5 }); z.float(262, 46, 'DONG', '#ffe0a0', 1.4); W.logOnce('tw:wholebell', 'The bell goes all the way over, and you can feel it in the bridge.', 'c-good');
    } });
    const home = () => !!G.flag('twLordHome'), T = (o) => z.spawn(Object.assign({ kind: 'thing', solid: true, footprint: true, spriteWhole: true }, o));
    T({ id: 'twpebbles', x: 120, y: 9, glyph: 'o', color: '#e8e0f0', sprite: ['. o  oo .o ', '──═──══──═─', '═──══──═──═'], spriteAnchor: { x: 5, y: 0 }, spriteBg: '#7a4a30', nearBg: '#8a5a3a', name: 'a desk with a wall over it', verb: 'count them', desc: 'The wall over the desk is covered in small pebbles, white and grey, in rows, from the floor to the ceiling. They\'re in bundles of five.', onBump: () => { const got = G.qty('castlecount') || G.wants.met('castlelord'); G.ui.say('the wall over the desk', got ? 'Nine thousand, one hundred and thirty-one. It hasn\'t changed.' : 'There are five to a bundle, and one bundle for every five evenings. You count them twice. It\'s nine thousand, one hundred and thirty-one both times.\n\nThat\'s how late dinner is.'); if (!got) G.give('castlecount', 1); } });
    T({ id: 'twrack', x: 113, y: 22, glyph: '=', color: '#c89868', solid: false, footprint: false, sprite: [home() ? '  ∪∪   ' : '       '], spriteAnchor: { x: 3, y: 1 }, spriteBg: '#5a3a24', name: 'a slipper rack', desc: home() ? 'The slippers are on it, side by side, still wet from the grass.' : 'There\'s room on it for one pair, and there\'s nothing there.' });
    T({ id: 'twpeg', x: 149, y: 8, solid: false, footprint: false, glyph: '¡', color: '#c89868', sprite: home() ? [' ¡ ', '/#\\', '|#|'] : [' ¡ '], spriteAnchor: { x: 1, y: 0 }, spriteColor: (c) => (c === '¡' ? '#e8c878' : '#b86a8a'), name: 'a peg', desc: home() ? 'His dressing gown\'s on it, what there is of it.' : 'For a dressing gown, by the height of it.' });
  };

  // ---------------------------------------------------------------- the captain, the lord, and Clement
  const CAPT = '\n    ~~~^\n    (=_)\n   /|##|\\\n  / |##| \\\n    /  \\', LORD = '\n     ___\n    (o_o)\n   /|:::|\\\n    |:::|\n    u   u', CLEM = () => (G.data.wants.clement1 || {}).art;
  G.registerCast({ id: 'twcaptain', name: 'the captain', role: 'nine men and a lawn', order: 61, line: 'He has looked at the place, and it\'s only a bridge.' });
  G.registerCast({ id: 'twlord', name: 'the lord of the castle', role: 'host', order: 62, line: 'He only popped out.' });
  const iron = () => (G.data.items.holdiron ? { holdiron: 9 } : {});
  G.registerWant({ id: 'castlecaptain', who: 'twcaptain', order: 40, name: 'the captain', art: CAPT, if: night, need: () => RL.costFor('castle', 'thing', iron()), label: 'pay for nine new suits', asking: 'ask how his men are', short: 'nine new suits of armour',
    ask: ['There are nine of them out there tonight in their shirts. Every suit they\'ve had is on that lawn, and most of them have been on it two or three hundred times.', 'I can sort through it for the best bits. I\'d need iron for the rest, and somebody to pay the smith.'],
    thanks: ['Nine. I\'ll tell them to stop holding on to the tablecloth.', { who: '', text: 'There\'s a good deal of clanking, and nine men come back in and sit down very carefully.' }, 'There was enough left over for a tenth. Come and see me about it.'], onMet: () => { const z = W.zone; if (z && z.id === 'tw_castle5') { fx.wave(z, CA.D5.cx, 12, { r: 44, t: 0.9, glyphs: '*◦·', color: '#ffffff', thick: 3 }); CA.suits(z); } } });
  G.registerWant({ id: 'castlelord', who: 'twlord', order: 41, name: 'the lord of the castle', art: LORD, if: () => !!G.flag('twLordHome'), need: { items: { castlecount: 1 } }, plain: true, label: 'tell him how many there are', asking: 'ask about the pebbles', short: 'somebody to count his pebbles', give: [{ id: 'castlepebble', q: 1 }],
    ask: ['I put one up every evening. It was going to be so that I\'d know, and then there were too many for me to know.', 'They\'re on the wall in my room, over the desk. It\'s up over the bridges. I\'d go myself, only I\'ve just sat down.'],
    thanks: ['Nine thousand, one hundred and thirty-one.', { who: '', text: 'He says it again without making any noise.' }, 'Well, the soup will have been nice. You have this one. I shan\'t be needing to put it up.'] });
  G.registerWant({ id: 'castleclement', who: 'clement', order: 42, name: 'Clement Box', art: CLEM(), if: () => !!G.flag('twCastleIn'), need: {}, free: true, label: 'tell him about the lawn', asking: 'tell him about the lawn', short: 'to be told about a lawn', ask: [],
    thanks: ['How long? No. In stripes?', { who: '', text: 'He takes off his hat, looks into it, and puts it on again.' }, 'Scrap iron. On a lawn. I\'ve a roller in the shed at home that was my father\'s. I shall go up there of a night, when they\'ve stopped running about on it.'] });

  // what the captain has: the tenth suit, and two things for the log
  const has = (k) => !!G.zoneData('tw_log')[k], thing = (key, name, desc, line, more) => Object.assign({ service: true, key, verb: 'have it sent', if: () => !has(key), name: () => name, desc: () => desc, cost: () => RL.costFor('castle', 'thing', more), onBuy: () => { G.zoneData('tw_log')[key] = 1; console.log('[castle] sent to the log:', key); }, line });
  G.registerShop({ id: 'twcaptain', who: 'the captain', art: CAPT, greet: () => G.pick(['It\'s all off the hill. The good bits, I mean.', 'He\'s got as far as left gauntlets, out there. There are a great many left gauntlets.', 'I\'d stand up, but I\'ve been standing up all evening.']), poor: 'You\'re short. So was I, for most of it.', thanks: 'There. It\'s been hit already, so you needn\'t worry about the first dent.',
    items: [{ id: 'castlesuit', once: true, verb: 'have made', cost: () => RL.costOf('castlesuit'), line: 'Walk round them first. All the way round. I never had the room.' },
      thing('lamp7', 'a lamp for Mr Thole\'s door', 'A lamp off the gatehouse, with a clock in the glass. It\'ll hang at the street end of the long log and show what time it is, now that there is one.', 'He\'ll like that. He\'ll think it\'s for something else.'),
      thing('bell7', 'a bell for the Gallery', 'The small one off the kitchen stair. They can ring it for whoever wins the beetle race.', 'It rings by itself if it\'s near enough to a winner. We never found that out here.')] });

  // ---------------------------------------------------------------- what's new in the long log
  const since = () => { const d = G.zoneData('tw_castle5'); if (d.sevenAt == null) d.sevenAt = G.state.playTime; return Math.max(0, G.state.playTime - d.sevenAt); };
  CA.since = since; CA.clock = () => { const m = Math.floor(since() / 60), h = (6 + Math.floor(m / 60)) % 12 + 1; return h + ':' + String(m % 60).padStart(2, '0'); };   // a minute of play is a minute there, now that they pass
  TWL.logEnter.push((z) => {
    if (!night()) return; const L = TWL.log;
    if (has('lamp7')) { const x = 41, y = L.MY - 8;
      z.spawn({ kind: 'thing', id: 'castle_lamp', x, y: y + 4, solid: true, footprint: true, footprintBox: true, glyph: 'i', color: '#ffd890', sprite: [' .---. ', ' |   | ', ' \'-.-\' ', '   |   ', '  _|_  '], spriteAnchor: { x: 3, y: 4 }, spriteAlways: true, light: { radius: 9, color: '#ffe0a0', intensity: 0.9, flicker: 0.05 }, name: 'the lamp by the door', desc: () => 'It\'s ' + CA.clock() + '. There\'s a card on the post in Mr Thole\'s writing that says WHAT TIME IT IS, in case it should be taken for a lamp.' });
      fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen) { const s = CA.clock().padStart(5); for (let i = 0; i < 5; i++) pen.put(x - 2 + i, y + 1, s[i], [60, 34, 10], [255, 220, 140]); } }); }
    // the little doors have lights in them, more of them every evening since
    const some = 0.25 + Math.min(0.5, since() / 7200); fx.add(z, { life: 1e9, layer: 'ground', still: true, draw(pen, t) { for (let x = 18; x < z.w - 40; x += 5) for (const s of [-1, 1]) { if (fx.hash(x, s, 3) > some) continue; const y = Math.round(L.MY + s * (L.half(x) + 1)) + (s < 0 ? 0 : 0), f = 0.8 + 0.2 * Math.sin(t * 2 + x); pen.put(x, y, '∩', [70, 40, 14], [255, 196 * f, 100 * f]); for (let j = 1; j < 4; j++) for (let i = -j; i <= j; i++) pen.glow(x + i, y - s * j, [255, 190, 100], 0.2 * (1 - j / 4) * f); } } });
    W.logOnce('tw:logdoors', 'There are lights on behind doors in the wall that you hadn\'t noticed were doors.', 'c-ff');
  });
  const BELL = { x: 12, y: 3 };
  G.on('zone', (id, z) => { if (id !== 'tw_gallery' || !has('bell7')) return; z.spawn({ kind: 'thing', id: 'castle_bell', x: BELL.x, y: BELL.y, solid: false, glyph: '♁', color: '#ffd860', sprite: ['_|_', '/ \\', '\'o\''], spriteAnchor: { x: 1, y: 1 }, spriteAlways: true, name: 'the Gallery bell', desc: 'It\'s off a kitchen stair. It has a card tied to it that says FIRST, with a line under it.' }); });
  G.on('race', (o) => { const z = W.zone; if (o.place !== 1 || !has('bell7') || !z || z.id !== 'tw_gallery') return; const p = z.player; for (const k of [0, 0.35, 0.7]) TWL.rfx.later(z, k, () => { fx.wave(z, p.x, p.y - 4, { r: 40, t: 0.9, glyphs: '♪◦·', color: '#ffe07a', thick: 3 }); z.float(p.x + (k * 20 - 7), p.y - 6, 'DING', '#ffe07a', 0.9); }); console.log('[castle] the Gallery bell rings'); });

  // Oswin's ledger, handed in at last: so much a night for every lantern of the round you've ever lit
  const lamps = () => { let n = 0, all = 0; for (const id in G.data.zones) { const k = (G.data.zones[id].entities || []).filter((e) => e.kind === 'twround'); if (!k.length) continue; all += k.length; const d = (G.state.zoneMemory || {})[id], r = d && d.data && d.data.round; if (r) n += k.filter((e) => r[e.id]).length; } return { n, all }; };
  let memo = { at: -99, v: 0 }; RL.night('castleledger', 'Oswin\'s ledger', () => { const t = G.state.playTime; if (Math.abs(t - memo.at) > 5) { const q = lamps(); memo = { at: t, v: q.all ? RL.price('castle') * 0.12 * q.n / q.all : 0 }; } return memo.v; }, () => !!G.flag('twLedgerIn'));
  CA.lamps = lamps;

  // ---------------------------------------------------------------- the evening after
  // Oswin goes home through the ring to hand his ledger in; you meet him in the village once. And the realm has a night: small
  // lights over the grass in the places out of doors, wherever you go.
  const say = (who, ...t) => G.ui.dialog(t.map((text) => ({ who, text })));
  G.on('zone', (id, z) => {
    if (!night()) return;
    if (id === 'village' && !G.flag('twLedgerIn')) { const p = z.player, q = RL.freeNear(z, p.x + 7, p.y); if (q) z.spawn({ kind: 'npc', id: 'twhomeoswin', x: q.x, y: q.y, glyph: '☻', name: 'Oswin', color: '#e0c890', sprite: [' ☻ ', '/█\\', '/ \\'], spriteAnchor: { x: 1, y: 1 }, spriteAlways: true, desc: 'He has a ledger under his arm, and he\'s reading the signs on all the doors.', talk: () => { const q2 = lamps(); if (!G.flag('twLedgerIn')) { G.setFlag('twLedgerIn'); console.log('[castle] the ledger is in:', q2.n, 'of', q2.all, 'lanterns'); W.log('Oswin\'s ledger is in. The works will pay for every lantern of the round that you have lit, every night.', 'c-good'); } say('Oswin', 'I\'ve handed it in. The young man at the works had never heard of the evening round. He had to go and find a book, and the book had to be dusted.', 'It\'s owed, it says, for every lantern that\'s lit. It\'s owed to whoever lit them, and I\'ve put you down for ' + (q2.n === 1 ? 'one' : q2.n) + '.', 'Back by seven, I told them. They\'d kept my cup.'); } }); }
    if (/^house$/.test(id)) W.logOnce('tw:homelate', 'There\'s a plate on the table with another plate over it. You\'re very full.', 'muted');
    if (/^(twilight|tw_path|tw_grove|tw_back)$/.test(id) && CA.after()) {
      W.logOnce('tw:nightfalls', 'It\'s dark, for the first time since you\'ve been coming here, and the grass is full of small lights going home.', 'c-ff');
      fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen, t) { const p = z.player, x0 = p.x - 70, y0 = p.y - 26; for (let i = 0; i < 46; i++) { const u = fx.hash(i, 1, 4), x = x0 + ((u * 140 + t * (1.2 + u * 2) - p.x + 1400) % 140 + 140) % 140, y = y0 + ((fx.hash(i, 2, 4) * 52 - p.y + 520) % 52 + 52) % 52 + Math.sin(t * 0.8 + i) * 0.8, k = 0.45 + 0.55 * Math.sin(t * 1.9 + i * 2.3); if (k < 0.1) continue; pen.put(x, y, k > 0.7 ? '•' : '·', fx.fade(rgb(i % 3 ? '#ffe49a' : '#9ac0ff'), 0.4 + 0.6 * k)); pen.glow(x, y, i % 3 ? [255, 210, 120] : [130, 170, 255], 0.22 * k); } } });
    }
  });
})();
