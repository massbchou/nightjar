// What section 3 of the works puts in the world (docs/wiki/58-works-iron.md "The world", "For you"): Old Gulp's gas, the painted
// door in the larder with the flask behind it, the gas lamp you carry, the mayor's lamp, Brannoch's second anvil, the cage in
// the mine, the lookout (zone `lookout`) with its spyglass, and the evening lamp on the peak.
// State (G.state.hall): gulpGas; gotLamp (and gasMade); flask (playTime of the last swig, -1 never); flags.anvil, flags.sawPeak; winch (0 to 2);
// viewed {id: true} for what the glass has found; evening (the order's filled), eveLit; hatOn. Logs: '[iron]'.
(function () {
  const W = G.world, st = () => (G.state && G.state.hall) || null, on = (f) => { const h = st(); return !!h && !!f(h); }, flags = () => st().flags || (st().flags = {});
  const once = (key, msg, cls) => { const h = st(); h.said = h.said || {}; if (h.said[key]) return; h.said[key] = true; W.log(msg, cls); };
  const night = () => !G.sky.sunUp(), zoneDef = (id) => { const z = G.data.zones[id]; if (!z) throw new Error('[iron] zone ' + id + ' must be registered before works-iron-world.js'); return z; }, ent = (zid, id) => { const e = zoneDef(zid).entities.find((q) => q.id === id); if (!e) throw new Error('[iron] no ' + id + ' in ' + zid); return e; };

  // ---------------------------------------------------------------- Old Gulp, who has had plenty all along
  const GOS = G.gossip = G.gossip || {};
  (GOS.gulpAsk = GOS.gulpAsk || []).push([() => on((h) => h.three && !h.gulpGas), { label: 'ask him about gas', fn: askGulp }]);
  function askGulp() {
    const food = G.has('fish');
    G.ui.say('Old Gulp', 'Gas? I\'ve got nothing BUT gas. It\'s all the things I swallowed.\n\nThere\'s a pipe at the back of my pool that goes up to your works. I could do it down that. I\'d have to eat something first, though, to push it along. A fish would do.\n\nMind the rats on your way down with it. They like fish as well.', [
      { label: food ? 'give him a fish' : 'give him a fish (you haven\'t got one)', cls: food ? 'ffbtn' : 'cant', fn: () => {
        if (!G.has('fish')) return W.log('You haven\'t got a fish. They bite at Stillwater, off the end of the pier.', 'muted');
        G.take('fish'); st().gulpGas = true; G.save(); console.log('[iron] Old Gulp has done it'); const z = W.zone; W.fx.shake(z, 5, 1.2);
        W.fx.add(z, { life: 3, layer: 'air', draw(pen, t, k) { const p = z.player, y = p.y - 9; for (let i = -4; i <= 4; i++) { const x = Math.round(p.x - 50 + k * 100 + i); pen.put(x, y - (Math.abs(i) < 3 ? 1 : 0), '▒', [150, 170, 120]); pen.put(x, y + 1, '▄', [120, 140, 100]); } } });
        G.ui.dialog([{ who: 'Old Gulp', text: 'Thank you. Stand over there, please.\n\n(He goes under. Nothing happens for a moment, and then there\'s a noise in the wall. It goes up the wall, across the roof and away towards the waterworks, and it takes a long time to get there.)' }, { who: 'Old Gulp', text: 'Oh, that\'s MUCH better.\n\nThat was the lamp and the anchor and the wedding cake. I\'ll keep it coming. I\'ve got years of it.' }]);
        W.log('Somewhere under the works, a tap lights with a pop. There\'s gas in the pipes, enough for two machines.', 'c-good');
      } }, { label: 'not now', fn() {} }]);
  }

  // ---------------------------------------------------------------- the gas lamp you carry, and the door that wanted one
  G.registerItem({ id: 'gaslamp', name: 'a gas lamp', slot: 'offhand', ability: 'steadylight', stats: { light: 5 }, color: '#ffe6b8', lightColor: '#ffeccc', does: 'carry a bright light that wind and water can\'t do much to', desc: 'The first one off the fitter\'s bench. It has a little brass tap and a number stamped on the bottom, and the number is 1.' });
  G.on('tick', () => {
    const h = st(); if (!h || h.gotLamp || !h.gasMade) return;   // gasMade: works-hall-core.js, the first lamp a fitter finishes
    h.gotLamp = true; G.give('gaslamp'); G.save(); console.log('[iron] the first gas lamp'); W.log('The first gas lamp has come off the fitter\'s bench. Pell has stamped a number on it and put it by for you. The colliers under the roots had a door with a flame painted on it, and a nozzle where the keyhole should be.', 'c-ff');
  });
  const FLASK = { secs: 20, mul: 4 / 3, wait: 600 };
  G.buffNames.flask = 'warm from the flask';
  G.registerItem({ id: 'colliersflask', name: 'the colliers\' flask', carried: true, color: '#b07a50', does: 'hit a third harder for twenty seconds after a swig, once every ten minutes',
    desc: 'A dented flask with a stopper on a chain. It fills itself up again, and none of the colliers ever wanted to talk about how.',
    use: () => {
      const h = st(), left = h && h.flask != null ? Math.ceil(h.flask + FLASK.wait - G.state.playTime) : 0; if (left > 0) return G.ui.toast('You tip it up and get one drop. It wants another ' + (left > 90 ? Math.ceil(left / 60) + ' minutes.' : left + ' seconds.'));
      if (h) h.flask = G.state.playTime; G.addBuff('flask', FLASK.secs); console.log('[iron] a swig'); G.ui.toast('It tastes of smoke and apples, and it goes all the way down to your boots.');
    } });
  W.BLOW_MULS.push(() => (G.buff('flask') > 0 ? FLASK.mul : 1));
  const flame = ent('roots', 'roots_flame'), flameOpen = () => on((h) => h.flask != null || G.has('colliersflask'));
  Object.assign(flame, { name: 'a door with a flame on it', verb: () => (flameOpen() ? 'look in' : 'try'), desc: () => (flameOpen() ? 'The door with the flame on it, standing open. There\'s a barrel behind it, and one empty hook.' : 'An iron door with a flame painted on it.'),
    onBump: () => {
      if (flameOpen()) return W.log('The barrel is still nearly full. You tap it, and Bellows shifts about in its sleep on the other side of the wall.', 'muted');
      if (!G.has('gaslamp')) return W.log('The door has a flame painted on it and a brass nozzle where the keyhole should be. It smells of gas, a very long time ago.', 'muted');
      G.give('colliersflask'); G.findSecret('works_flame'); G.save(); console.log('[iron] the painted door is open');
      G.ui.dialog([{ who: 'the door', text: 'You put the nozzle to the tap on your lamp and turn it. The painted flame lights up from behind, and there\'s a click.\n\nThere\'s a cupboard behind the door with a barrel in it. A note on the barrel says: "NOT FOR BELLOWS. Last time it was hiccups till Whitsun."' }, { who: 'the door', text: 'A flask hangs on a hook next to it, already full.' }]);
    } });
  G.registerSecret('works_flame', 'not for Bellows');

  // ---------------------------------------------------------------- the village: a lamp, an anvil and a hat
  const V = zoneDef('village');
  V.entities.push(
    { kind: 'thing', id: 'works_mayorlamp', x: 101, y: 27, glyph: '║', color: '#7a8490', name: 'the mayor\'s new lamp', verb: null, solid: true, when: () => on((h) => h.recipes && h.recipes.fitter), sprite: ['╭─▒▒▒─╮', '│▒███▒│', '╰─▒▒▒─╯', '   ║   ', '   ║   ', '  ▄╨▄  '], spriteAnchor: { x: 3, y: 5 }, footprint: true, footprintBox: false,
      spriteColor: (ch) => (ch === '█' ? '#fffbe8' : ch === '▒' ? '#ffe6a0' : null), light: { radius: 13, color: '#fff0c8', intensity: 1.3, flicker: 0.02 }, desc: 'A gas lamp as tall as the town hall\'s front door. The mayor has had all the curtains on this side lined.' },
    { kind: 'thing', id: 'works_anvil', x: 143, y: 42, glyph: '╤', color: '#a8b0bc', name: 'the other anvil', verb: 'tap', solid: true, when: () => on((h) => h.flags && h.flags.anvil), sprite: ['▄▄▄▄', ' ▐▌ '], spriteAnchor: { x: 1, y: 1 }, footprint: true, desc: 'The anvil that used to be the Bloom, set down next to Brannoch\'s old one. Brannoch won\'t say which is better, because they might hear.',
      onBump(e, z) { z.float(e.x + 1, e.y - 2, 'ting', '#ffe0a0', 0.9); once('anvil', 'It rings, and a moment later the old one next to it rings back.', 'c-good'); } });
  // the very small hat, on the founder or on you
  GOS.statue = () => {
    const h = st(); if (!h || !(h.hatOn || G.has('smallhat'))) return false;
    if (h.hatOn) G.ui.say('Hollis Mere', 'The founder holds up her lantern, and she has a very small hat on. The mayor has written to ask who is responsible, and hasn\'t said who the letter is to.', [{ label: 'take the hat back', fn: () => { h.hatOn = false; G.give('smallhat'); hat(); G.save(); } }, { label: 'leave it', fn() {} }]);
    else G.ui.say('Hollis Mere', 'The founder holds up her lantern. One firefly lives in it now.\n\nThe very small hat would fit her.', [{ label: 'put the hat on her', fn: () => { G.take('smallhat'); h.hatOn = true; hat(); G.save(); console.log('[iron] the founder has a hat'); W.log('You reach up and put the hat on the founder. It suits her.', 'c-good'); } }, { label: 'leave it', fn() {} }]);
    return true;
  };
  function hat() { const z = W.zone; if (!z || z.id !== 'village') return; const s = z.find('statue'), o = z.find('works_hat'); if (o) z.remove(o); if (!s || !on((h) => h.hatOn)) return; const top = s.y - (s.spriteAnchor ? s.spriteAnchor.y : 0) - 1; z.spawn({ kind: 'thing', id: 'works_hat', x: s.x, y: top, glyph: '▴', color: '#c86a4a', solid: false, verb: null, name: 'a very small hat', desc: 'The founder is wearing a very small hat.' }); z.invalidate(); }
  G.on('zone', (id) => { if (id === 'village') hat(); });
  (GOS.brannoch = GOS.brannoch || []).unshift(
    [() => on((h) => h.heart), 'What\'s in your pocket? ...It\'s beating.\n\n(He holds out a hand and then thinks better of it.)\n\nThat would do for a spring. I\'ve written it in your order book.'],
    [() => on((h) => h.flags && h.flags.anvil && !h.flags.anvilTold) && (st().flags.anvilTold = true), 'So that\'s the one my grandfather left in.\n\n(He taps it with one knuckle and listens.)\n\nIt\'s a good anvil.']);
  (GOS.notices = GOS.notices || []).push([() => on((h) => h.recipes && h.recipes.fitter), 'The new lamp outside the Town Hall is NOT too big. - Mayor Toll'], [() => on((h) => h.eveLit), 'The light on the peak is ours. There\'s no need to get up. - Mayor Toll']);

  // ---------------------------------------------------------------- the winch and the cage
  const winch = ent('mine1', 'm1_winch'), was = { bump: winch.onBump, verb: winch.verb, desc: winch.desc }, stage = () => (st() ? st().winch || 0 : 0);
  Object.assign(winch, {
    verb: (e, z) => (stage() >= 2 ? 'get in the cage' : stage() === 1 ? null : was.verb(e, z)),
    desc: (e) => (stage() >= 2 ? 'The cage winch at the head of the shaft, with something red going round and round inside it. The cage is waiting.' : stage() === 1 ? 'The cage winch at the head of the shaft, with a new iron drum in it. It turns if you push it, and then it turns back again.' : was.desc(e)),
    onBump: (e, z) => (stage() >= 2 ? cage() : stage() === 1 ? W.logOnce('iron:winch', 'You push the drum round, and it comes slowly back again. It wants a spring to hold it.', 'muted') : was.bump(e, z)),
  });
  const RIDE = [['mine2', 'down to the crystal caverns', 'top'], ['mine3', 'down to the king\'s hall', 'top']];
  for (const [id] of RIDE) G.on('zone', (z) => { if (z === id && !G.flag('been.' + id)) G.setFlag('been.' + id); });
  function ride(id, at) { const e = zoneDef(id).entries[at]; G.hall.stepOut(W.zone); W.log(id === 'lookout' ? 'The cage goes up past the top of the mine, and keeps going.' : 'The cage goes down in the dark with its lamp swinging.', 'muted'); console.log('[iron] the cage to', id); G.enterZone(id, e.x, e.y); }
  // a save from before the cage worked: it has been down there if the engine remembers anything about the place
  const went = (id) => G.flag('been.' + id) || Object.keys(G.zoneData(id)).length > 0;
  function cage() { G.ui.say('the cage', 'An iron cage, big enough for four miners or one miner and a pony. The lever has ' + (RIDE.some(([id]) => went(id)) ? 'more than one stop on it.' : 'one stop on it that isn\'t rusted over.'), [{ label: 'up to the top', cls: 'ffbtn', fn: () => ride('lookout', 'cage') }, ...RIDE.filter(([id]) => went(id)).map(([id, label, at]) => ({ label, fn: () => ride(id, at) })), { label: 'stay here', fn() {} }]); }
  G.on('worksOrder', (id) => {
    if (id === 'winch' && !G.has('coilspring')) {   // the old spring was still in it
      const d = G.zoneData('mine1'); if (!d.springTaken) { d.springTaken = true; G.give('coilspring'); W.log('Hester had to take the old spring out to get the drum in. It\'s too rusty to go back, so you can have it.' + (G.has('vaultpole') ? ' It goes on the foot of your vaulting pole, and the pole throws you twice as far.' : ' It would go well on the foot of a pole.'), 'c-good'); G.save(); } }
    if (id === 'evening') { const z = W.zone; if (z && z.id === 'summit2' && !z.find('eve_plinth')) z.spawn(plinth()); }
  });
  // the hut on the crags, from the moment somebody has to go up there
  zoneDef('hills').entities.push({ kind: 'thing', id: 'hills_hut', x: 31, y: 5, glyph: '⌂', color: '#a89a80', name: 'a hut on the crags', verb: null, solid: false, sprite: ['  _▪_ ', ' /___\\', ' |▫ |┐'], spriteAnchor: { x: 2, y: 2 }, footprint: true, spriteColor: (ch) => (ch === '▫' && stage() >= 2 ? '#ffd98a' : null),
    when: () => on((h) => h.three), light: { radius: 3, color: '#ffd9a0', intensity: 0.5, flicker: 0.05 }, desc: () => (stage() >= 2 ? 'The signalman\'s hut, up on the crags, with a light in its window. You left that on.' : 'There\'s a hut up on the crags above the mine, with no path to it. Two goats are looking at it.') });

  // ---------------------------------------------------------------- the lookout. The top of the screen is the valley and the bottom is the ledge
  const LW = 88, LH = 31, SKY = 23, POST = { x: 44, y: 26 };
  const ridge = (x, n) => (n === 0 ? 8 + 2.2 * Math.sin(x * 0.09 + 1) + 1.3 * Math.sin(x * 0.23) - 6.5 * Math.exp(-(((x - 73) / 7) ** 2)) : n === 1 ? 12 + 1.6 * Math.sin(x * 0.12 + 4) + 0.8 * Math.sin(x * 0.31) : 16.5 + 1.2 * Math.sin(x * 0.07 + 2) + 0.6 * Math.sin(x * 0.27));
  const PEAK = { x: 73, y: Math.round(ridge(73, 0)) };
  // what there is to find (`day`: it can be made out by day too; the rest want the dark): [id, x, y, when it's there, colour, what the glass shows (a small picture, a frame at a time), what you see the first time, what it is after that]
  const lit = (rid) => G.flag('dawn') || (G.zoneData('village').lit || {})[rid], B = () => (st() || {}).beam, BEAM = { red: [255, 122, 106], green: [122, 234, 160], blue: [122, 184, 255] };
  const FIND = [
    { id: 'lighthouse', x: 13, y: 14, when: (h) => (h.beacon || 0) >= 2, c: () => BEAM[B()] || [255, 230, 176], turn: true, art: (t) => [' _ ', '/▒\\', '▐█▌', '▐█▌'], say: 'There\'s the lighthouse, going round. A very small person comes out of the bottom, looks up at it and goes back in.', name: 'the lighthouse' },
    { id: 'boat', x: 22, y: 18, when: () => true, c: () => [200, 170, 110], art: (t) => (W.fx.beat(t, 1) % 2 ? ['   .', '\\☻_/'] : ['  . ', '\\_☻/']), say: 'Dree is out in the boat with a lantern on a stick. As far as you can tell she isn\'t fishing or going anywhere.', name: 'Dree, out late' },
    { id: 'square', x: 46, y: 19, when: (h) => h.square > 0, c: () => [255, 208, 130], big: 3, art: (t) => ['. * . * .', ' ▲ ○ ▲ ▲ ', W.fx.beat(t, 2) % 2 ? ' o  o o  ' : '  o o  o '], say: 'You can see the whole square, with your candles round it and people going round and round the well.', name: 'the square' },
    { id: 'works', day: true, x: 57, y: 19, when: (h) => true, c: () => [255, 160, 80], smoke: true, art: (t) => ['  ▐▌ ▒', '▄▄██▄▄', '█▒█▒█▒'], say: 'That\'s the works. Pell goes past one window, and then past the next one, and then past the first one again.', name: 'the works' },
    { id: 'mayor', x: 52, y: 16, when: (h) => h.recipes && h.recipes.fitter, c: () => [255, 250, 220], big: 2, art: () => ['╭███╮', '╰───╯', '  ║  '], say: 'The mayor\'s lamp is the brightest thing in the valley. Next to it a curtain opens, somebody holds up a hand against the light, and the curtain shuts.', name: 'the mayor\'s lamp' },
    { id: 'tree', x: 35, y: 14, when: (h) => !!h.bellows, c: () => [220, 130, 90], art: (t) => [' .@@@. ', '@@@@@@@', '  \\|/  ', W.fx.beat(t, 1) % 3 ? '  |o|  ' : '  |O|  '], say: 'The Hollow Tree is glowing a little round the roots, in and out, as slowly as something breathing.', name: 'the Hollow Tree' },
    { id: 'road', x: 30, y: 20, when: (h) => (h.sights || 0) > 0, c: () => [255, 220, 150], walk: true, art: (t) => (W.fx.beat(t, 3) % 2 ? [' ☻¡', '/| '] : [' ☻¡', ' |\\']), say: 'Somebody is walking home along the west road with one of your candles. They stop to look at it, and then they hold it further out in front.', name: 'somebody going home' },
    { id: 'goat', day: true, x: 78, y: 14, when: () => true, c: () => [220, 214, 200], art: (t) => (W.fx.beat(t, 1) % 4 === 0 ? ['/\\__  ', 'oo  )~', '||  ||'] : [' /\\__ ', ' oo  )', ' || ||']), say: () => (goatAt() ? 'One of Hester\'s goats is standing on the roof of Hester\'s hut. Hester is standing underneath it.' : 'One of Hester\'s goats is on a ledge that nothing could possibly get to.'), name: 'a goat' },
    { id: 'farm', day: true, x: 66, y: 19, when: () => true, c: () => [240, 200, 120], art: () => ['  _o_ ', ' /~|~\\', '   |  '], say: 'Gourdon is standing in the pumpkin field with one arm up. It takes a while to be sure he\'s waving at you.', name: 'Gourdon' },
  ], goatAt = () => Math.floor(G.state.playTime / 1200) % 2 === 0;
  const there = () => { const h = st(); return h ? FIND.filter((f) => f.when(h)) : []; }, seen = () => st().viewed || (st().viewed = {});
  const WIN = Array.from({ length: 46 }, (_, i) => { const a = W.fx.hash(i, 3, 1), b = W.fx.hash(i, 5, 2), x = i < 26 ? 40 + Math.floor(a * 22) : Math.floor(a * 86) + 1; return { x, y: Math.min(SKY - 1, Math.round(ridge(x, 2) + 0.6 + b * 4)), n: i }; }).filter((q) => !(q.x < 27 && q.y > 16)).concat({ x: 19, y: 19, n: 40 });   // none on the lake but Dree's
  const halo = (pen, x, y, c, r, a) => { x = Math.round(x); for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r * 2); i <= r * 2; i++) { const d = Math.hypot(i / 2, j) / r; if (d < 1 && y + j >= 0 && y + j < SKY && x + i >= 0 && x + i < LW) pen.glow(x + i, y + j, c, a * (1 - d) * (1 - d)); } };
  const R = { x: 11, y: 5.4 }, inGlass = (g, x, y) => ((x - g.x) / R.x) ** 2 + ((y - g.y) / R.y) ** 2 <= 1;
  const day01 = () => { if (!G.flag('dawn')) return 0; const l = G.sky.light(); return Math.max(0, Math.min(1, ((l[0] + l[1] + l[2]) / 3 - 0.11) / 0.85)); };   // 0 at night, 1 by day, and in between at either end of it
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  function valley(z) {
    W.fx.add(z, { life: 1e9, layer: 'air', draw(pen, t, k, zz) {
      const h = st(); if (!h) return; const lum = day01(), day = lum > 0.55, dusk = 4 * lum * (1 - lum), g = zz._glass, T = zz.t, hush = !!(G.quiet && G.quiet.on()), eve = h.eveLit && !hush, w0 = zz._eveT ? T - zz._eveT : 1e9, L = hush ? [] : there();
      const spots = [];   // every light there is, for the glass to show as well
      const at = (x, y) => {   // one cell of the view: [glyph, colour, background]
        const n = y >= ridge(x, 2) ? 2 : y >= ridge(x, 1) ? 1 : y >= ridge(x, 0) ? 0 : -1;
        if (n < 0) { const s = W.fx.hash(x, y, 9); const b = mix(mix([10 + y, 11 + y, 30 + y * 3], [118 - y * 2, 150 - y * 2, 178], lum), [150 + y * 5, 84 + y * 3, 84], dusk * 0.55); return day ? [s > 0.985 ? '~' : ' ', [230, 236, 240], b] : [hush && s > 0.9 ? (s > 0.94 ? '.' : s > 0.915 ? '*' : '+') : s > 0.975 ? '.' : s > 0.97 ? '*' : ' ', mix([150 + 60 * s, 156 + 60 * s, 200], b, lum), b]; }
        const e = y - ridge(x, n) < 1, C = mix([[84, 84, 122], [56, 72, 84], [52, 62, 56]][n], [[118, 122, 134], [96, 116, 88], [104, 126, 74]][n], lum), BG = mix(mix([[30, 30, 52], [18, 24, 36], [9, 13, 17]][n], [[92, 96, 110], [70, 90, 66], [80, 100, 58]][n], lum), [110, 60, 50], dusk * 0.25); if (x < 27 && n === 2 && y > 16) return [W.fx.hash(x, y, W.fx.beat(T, 1)) > 0.7 ? '~' : ' ', mix([70, 100, 140], [150, 180, 200], lum), mix(mix([12, 22, 42], [70, 104, 130], lum), [150, 90, 80], dusk * 0.4)];
        const s = W.fx.hash(x, y, n); return [e ? (n === 0 ? '^' : '▴') : s > 0.72 ? (n === 0 ? '.' : n === 1 ? '^' : '"') : ' ', C, BG];
      };
      for (let y = 0; y < SKY; y++) for (let x = 0; x < LW; x++) { const [ch, c, b] = at(x, y); pen.put(x, y, ch, c, b); }
      if (day) { for (const f of L) if (f.smoke || f.id === 'farm') for (let i = 0; i < 6; i++) pen.put(f.x + Math.round(Math.sin(T * 0.6 + i) * 0.8 + i * 0.4), f.y - 1 - i, i < 3 ? '▒' : '░', [170, 170, 172]); }
      else {
        const fade = 1 - lum, dots = hush ? 0 : Math.min(WIN.length, 6 + Math.floor((G.count('lamps') || 0) * 1.5) + Math.floor((h.square || 0) * 3)); for (const q of WIN) { if (!(q.n < dots || eve && q.n * 0.16 < w0)) continue; const a = (0.7 + 0.3 * W.fx.hash(q.n, W.fx.beat(T, 2), 1)) * fade; pen.put(q.x, q.y, '▪', [250 * a, 200 * a, 110 * a]); spots.push([q.x, q.y, '▪', [250 * a, 200 * a, 110 * a]]); pen.glow(q.x, q.y, [255, 200, 110], 0.12); if (eve && w0 < 60 && w0 - q.n * 0.16 < 0.7) for (let i = -1; i <= 1; i++) pen.glow(q.x + i, q.y, [255, 230, 150], 0.5); }
        for (const f of L) { const c = f.c(), x = f.walk ? 26 + (T * 0.35) % 12 : f.x, r = f.big || 1; pen.put(x, f.y, f.big ? '✶' : '•', c); if (f !== zz._at) spots.push([x, f.y, f.big ? '✶' : '•', c]); halo(pen, x, f.y, c, 1.6 + r, 0.3);
          if (f.turn && (h.beacon || 0) >= 3) { const a = T / 12 * Math.PI * 2, cs = Math.cos(a); for (let i = 1; i < 20; i++) for (let w = -Math.floor(i / 8); w <= Math.floor(i / 8); w++) pen.glow(Math.round(f.x + cs * i), Math.round(f.y + Math.abs(Math.sin(a)) * i * 0.18) + w, c, 0.4 * (1 - i / 20) * (w ? 0.5 : 1)); } }
        if (eve) { const p = 0.85 + 0.15 * Math.sin(T * 1.3); pen.put(PEAK.x, PEAK.y - 1, '☼', [255, 240, 180]); halo(pen, PEAK.x, PEAK.y - 1, [255, 226, 140], 6, p * 0.8); }
      }
      if (!g) return;
      // inside the glass: the same place, twice as big, and whatever is going on there
      for (let y = Math.ceil(g.y - R.y); y <= g.y + R.y; y++) for (let x = Math.ceil(g.x - R.x); x <= g.x + R.x; x++) { if (y < 0 || y >= SKY || x < 0 || x >= LW || !inGlass(g, x, y)) continue; const X = Math.round(g.x + (x - g.x) / 2), Y = Math.round(g.y + (y - g.y) / 2), [ch, c, b] = at(X, Y); pen.put(x, y, ch, c.map((v) => Math.min(255, v * 1.7 + 6)), b.map((v) => Math.min(255, v * 1.5 + 5))); }
      for (const [x, y, ch, c] of spots) { const X = Math.round(g.x + (x - g.x) * 2), Y = Math.round(g.y + (y - g.y) * 2); if (Y >= 0 && Y < SKY && inGlass(g, X, Y)) { pen.put(X, Y, ch, c); pen.glow(X, Y, c, 0.25); } }
      const f = zz._at; if (f) {
        const lamp = f.peak && eve, c = lamp ? [255, 236, 170] : f.c ? f.c() : [70, 66, 110], A = lamp ? ['╭▒█▒╮', '╰─┬─╯', ' ▄╨▄ '] : f.art ? f.art(T) : []; if (lamp) for (let j = -5; j <= 5; j++) for (let i = -11; i <= 11; i++) { const X = Math.round(g.x + i), Y = Math.round(g.y + j), d = Math.hypot(i / 2, j) / 5.4; if (d < 1 && Y >= 0 && Y < SKY && X >= 0 && X < LW && inGlass(g, X, Y)) pen.glow(X, Y, [255, 222, 130], (day ? 0.35 : 0.85) * (1 - d)); } A.forEach((row, j) => Array.from(row).forEach((ch, i) => { const x = Math.round((lamp ? g.x + (PEAK.x - g.x) * 2 : g.x) - A[0].length / 2 + i), y = lamp ? Math.max(0, Math.round(g.y + (PEAK.y - g.y) * 2) - A.length) + j : Math.round(g.y - A.length / 2 + j); if (ch !== ' ' && inGlass(g, x, y)) pen.put(x, y, ch, day ? c.map((v) => v * 0.8) : c); }));
      }
      for (let a = 0; a < 80; a++) { const x = Math.round(g.x + Math.cos(a / 80 * Math.PI * 2) * (R.x + 0.6)), y = Math.round(g.y + Math.sin(a / 80 * Math.PI * 2) * (R.y + 0.5)); if (y >= 0 && y < SKY && x >= 0 && x < LW) pen.put(x, y, '▒', [176, 140, 74], [48, 36, 20]); }
    } });
  }
  function look(z) {   // what's in the middle of the glass
    if (G.quiet && G.quiet.on()) { z._at = null; if (z._glass) W.logOnce('quiet:glass', 'There isn\'t a light anywhere down there. Every way you turn the glass, it\'s full of stars.', 'c-acc'); return; } const g = z._glass, near = (x, y, m = 3) => Math.abs(g.x - x) <= m && Math.abs(g.y - y) <= 1.5, was = z._at; z._at = null; if (!g) return;
    const f = there().find((q) => near(q.walk ? 26 + (z.t * 0.35) % 12 : q.x, q.y)); if (near(PEAK.x, PEAK.y - 0.5)) return peak(z, was); if (!f) return; z._at = f; if (was === f) return; if (!night() && !f.day && !seen()[f.id]) return W.logOnce('iron:byday', 'There\'s something going on down there, but in this light you can\'t make out what. It would show up after dark.', 'muted');
    if (!seen()[f.id]) { seen()[f.id] = true; W.log(typeof f.say === 'function' ? f.say() : f.say, 'c-acc'); console.log('[iron] through the glass:', f.id); if (FIND.every((q) => seen()[q.id])) { G.findSecret('works_view'); W.log('You think that\'s everybody.', 'c-good'); } G.save(); }
  }
  function peak(z, was) {
    z._at = { peak: true }; if (was && was.peak) return; const h = st();
    if (h.eveLit) return W.logOnce('iron:eve', 'The evening lamp fills the whole glass. When you look away you can still see it.', 'c-ff');
    if (!G.flag('dawn')) return W.logOnce('iron:bird', 'There\'s no light on the peak at all. Then some of the dark up there turns over and settles down again.', 'c-acc');
    if (!night()) return W.logOnce('iron:daypeak', 'The peak, against the sky. Come back when it\'s dark and see what the valley looks like then.', 'muted');
    if (flags().sawPeak) return W.logOnce('iron:peak', 'The peak is still dark.', 'muted');
    flags().sawPeak = true; G.save(); console.log('[iron] saw the dark on the peak'); W.log('Everywhere else in the valley there\'s a light of some kind. On the peak, where the Nightjar used to sit, there isn\'t one.', 'c-ff'); W.log(stage() >= 2 ? 'You write that down in the order book.' : 'You\'ll have to remember that.', 'c-acc');
  }
  function leaveGlass(z) { if (!z._glass) return; z._glass = null; z._at = null; z.invalidate(); W.log('You step back from the spyglass.', 'muted'); }
  // while you're at the glass, the keys you walk with move it. Down, off the bottom of the view, steps you back
  const move = W.move; W.move = (dx, dy) => { const z = W.zone; if (!z || z.id !== 'lookout' || !z._glass) return move(dx, dy); const g = z._glass; if (dy > 0 && g.y >= SKY - 2) { leaveGlass(z); return 0.2; } g.x = Math.max(2, Math.min(LW - 3, g.x + dx * 2)); g.y = Math.max(1, Math.min(SKY - 2, g.y + dy)); look(z); return 0.07; };
  const map = []; for (let y = 0; y < LH; y++) { let r = ''; for (let x = 0; x < LW; x++) { const lip = SKY + 1 + Math.round(0.6 * Math.sin(x * 0.4) + 0.4 * Math.sin(x * 0.17)), a = 12 + 2 * Math.sin(y), b = 76 - 2 * Math.sin(y * 1.3); r += y < SKY ? 'v' : y === LH - 1 || x < a || x > b ? '#' : y < lip ? 'e' : y === lip ? 'e' : W.fx.hash(x, y, 4) > 0.86 ? ',' : '.'; } map.push(r); }
  // it changes the time of day and nothing else, like grandma's cuckoo clock (house.js)
  function bench() {
    if (!G.flag('dawn')) return W.logOnce('iron:bench', 'You sit down for a minute. The goat looks at the space beside you.', 'muted');
    const to = (h, why, msg) => { G.sky.set(h, 'the bench at the lookout: ' + why); W.log(msg, 'c-acc'); W.zone.invalidate(); };
    G.ui.say('a bench', 'It faces the view. One end is worn and the other end has been chewed.', [night() ? { label: 'sit until the sun comes up', fn: () => { G.quiet.stop('morning'); to(7, 'morning', 'You sit until the sun comes up. The lights go out one at a time, and the smoke starts.'); } } : { label: 'sit until it\'s dark', cls: 'ffbtn', fn: () => to(20.6, 'dark', 'You sit until it\'s dark. The lights come on along the lake first, and then in the village. The goat has moved an inch closer.') }, { label: 'get up', fn() {} }]);
  }
  G.registerZone({
    id: 'lookout', name: 'the lookout', scale: 2, map, ambient: 0.35, ambientColor: '#a8b0d0', outdoors: true, music: 'grey-hills', spawn: { x: 24, y: 27 }, entries: { cage: { x: 24, y: 27 } }, respawn: { zone: 'hills', x: zoneDef('hills').entries.mine.x, y: zoneDef('hills').entries.mine.y },
    travel: { name: 'the lookout', x: 22, y: 13, at: 'cage', links: ['hills'] },
    hudLine: (z) => (z._glass ? ['the glass', z._at ? (z._at.peak ? 'the peak' : z._at.name) : 'move it with the keys you walk with. down, off the bottom, to stop'] : null),
    legend: {
      v: { tile: '#', opaque: false, solid: true, name: 'the valley', glyph: ' ', color: '#20242c', bg: ['#0a0c14', '#0a0c14'], desc: 'The whole valley, a long way down.' }, e: { tile: '#', opaque: false, solid: true, name: 'the edge', glyph: '▀', color: ['#8a8a94', '#7c7c88'], bg: ['#4c4c56', '#484852'], desc: 'The edge. The next thing under it is the top of a tree.' },
      '#': { tile: '#', opaque: false, name: 'the crags', glyph: '▒', color: ['#6a6a76', '#60606c'], bg: ['#3c3c46', '#383842'], desc: 'Bare rock. Only a goat could get up it.' }, '.': { tile: '.', name: 'the ledge', glyph: '.', color: ['#8a8a92', '#7c7c86'], bg: ['#54545c', '#505058'], desc: 'Flat rock, swept clean by the wind.' }, ',': { tile: '.', name: 'thin grass', glyph: ',', color: ['#90a870', '#829a64'], bg: ['#4e5648', '#4a5244'], desc: 'Thin grass, eaten very short.' },
    },
    entities: [
      { kind: 'exit', id: 'look_cage', x: 20, y: 26, glyph: '▥', color: '#a89a80', name: 'the cage', to: 'mine1', at: 'top', desc: 'The cage, back down to the mine.' },
      { kind: 'thing', id: 'look_hut', x: 31, y: 26, glyph: '█', color: '#a08a6a', solid: true, footprint: true, footprintBox: false, verb: null, sprite: ['  ____▪_', ' /______\\', ' | ▫ |▒||', ' |___|▒||'], spriteAnchor: { x: 3, y: 3 }, spriteColor: (ch) => (ch === '▫' ? '#ffd98a' : null), light: { radius: 6, color: '#ffd9a0', intensity: 0.9, flicker: 0.04 }, name: 'the signalman\'s hut', desc: 'A hut with one chair in it. A list of signals is pinned inside the door: one lamp for "all well", two for "send bread".' },
      { kind: 'thing', id: 'look_bench', x: 56, y: 27, glyph: '╥', sprite: ['╥══╥'], footprint: true, solid: true, color: '#8a7050', name: 'a bench', verb: () => (G.flag('dawn') ? 'sit' : null), onBump: () => bench(), desc: 'A bench, facing the view. One end is worn and the other end has been chewed.' },
      { kind: 'npc', id: 'look_goat', x: 63, y: 27, glyph: 'g', color: '#dcd6c8', name: 'one of Hester\'s goats', sprite: ['/\\__ ', 'oo  )', '||  |'], spriteAnchor: { x: 1, y: 2 }, footprint: true, desc: 'One of Hester\'s goats, lying down beside the bench as if it had paid for it.', talk: () => G.ui.say('the goat', G.quiet.on() ? 'The goat has stopped chewing. It\'s looking up.' : G.pick(['The goat looks at the view, and then at you, and then moves over about an inch.', 'The goat is chewing very slowly and watching the lighthouse go round.', 'It has been coming up here for years. There\'s a dent in the grass exactly its size.'])) },
      { kind: 'thing', id: 'look_glass', x: POST.x, y: POST.y, glyph: '╿', color: '#d8a850', name: 'a brass spyglass', verb: 'look through', solid: true, sprite: ['▗▄▟', ' ║ '], spriteAnchor: { x: 1, y: 1 }, footprint: true, light: { radius: 3, color: '#ffe0a0', intensity: 0.5, flicker: 0 }, desc: 'A brass spyglass on a post, pointing at the valley. The brass is green everywhere except where people put their hands.',
        onBump: (e, z) => { z._glass = { x: 44, y: 14 }; look(z); z.invalidate(); W.held.clear(); once('glass', 'You put your eye to it, and the valley jumps up close. You can move it with the keys you walk with.', 'c-acc'); } },
    ],
    onEnter(z) {
      if (G.flag('dawn')) z.ambient = 1; z._glass = null; z._at = null; z._eveT = 0; W.fx.clear(z); valley(z); G.discover('n_lookout'); const h = st();
      if (h && h.eveLit && !(h.said || {}).eveSeen && night() && !(G.quiet && G.quiet.on())) { z._eveT = z.t + 1.5; once('eveSeen', 'The lamp on the peak is lit, and down in the valley the windows are coming on one after another to answer it.', 'c-ff'); }
      else if (G.quiet && G.quiet.on()) W.logOnce('quiet:look', 'There isn\'t a light in the whole valley. The sky comes all the way down to the hills, and the lake has the rest of it.', 'c-ff');
      else if (night()) once('look1', 'You step out of the cage, and the whole valley is underneath you in the dark. Most of the lights in it are yours.', 'c-ff');
      else once('lookday', 'You step out of the cage, and the whole valley is underneath you with the sun on it. It would be worth seeing after dark, and there\'s a bench to wait on.', 'c-ff');
      // a save whose old works lit the evening lamp: the new one goes on for nothing
      if (h && oldLit() && !h.eveLit) {
        const dark = night(); h.evening = h.eveLit = true; h.orders.evening = h.secs || 1; if (dark) { z._eveT = z.t + 1.5; (h.said = h.said || {}).eveSeen = true; } G.save(); console.log('[iron] the old evening lamp is on gas');
        W.log('You lit the evening lamp on the peak a long time ago. Brannoch has been up there and put it on gas.' + (dark ? ' As you watch, every window in the valley comes on to answer it.' : ' You\'ll see it from here when it\'s dark.'), 'c-ff');
      }
      console.log('[iron] the lookout; lights', there().map((f) => f.id).join(','));
    },
    onFrame(z) { if (z._glass && z._at && z._at.walk) look(z); },
  });
  G.registerSecret('works_view', 'everybody, from above');
  G.registerNote({ id: 'n_lookout', cat: 'places', title: 'the lookout', text: () => 'A ledge in the crags above the old mine, where a signalman used to sit. The cage in the mine goes up to it.\n\nThere\'s a **spyglass**, and so far you\'ve found ' + Object.keys((st() || {}).viewed || {}).length + ' things through it out of ' + FIND.length + '. ' + (there().length < FIND.length ? there().length + ' of them are out there to be seen at the moment, and the others will turn up as the works does more for the valley.' : 'All of them are out there to be seen now. Try the lights that are close together.') + (on((h) => h.flags && h.flags.sawPeak && !h.eveLit) ? '\n\nThere\'s no light on **the peak**.' : '') });

  // ---------------------------------------------------------------- the evening lamp
  const oldLit = () => !!(G.flag('dawn') && G.state.works && G.state.works.eve && G.state.works.eve.evening), LAMP = ['╭───╮', '│▒█▒│', '╰─┬─╯', '  ║  ', ' ▄╨▄ '];
  const eveLight = () => W.light({ radius: 14, color: '#ffe9a0', intensity: 1.5, flicker: 0.03 });
  const eveIsLit = () => on((h) => h.eveLit) || oldLit();
  G.registerEntityKind('evelamp', { layer: 2, remember: true, verb: () => (eveIsLit() ? null : 'light'), defaults: {}, init(e) { if (eveIsLit()) e.light = eveLight(); }, onBump(e, z) { if (eveIsLit() && G.quiet.dark(z)) return W.logOnce('quiet:lamp', 'It\'s out, and the glass is still warm. Without it you can see every star there is, and somebody sitting on a rock a little way off, looking at them.', 'muted'); if (eveIsLit()) return W.logOnce('iron:lamp', 'It\'s warm, and it\'s too bright to look at.', 'muted'); lightIt(e, z); } });   // a kind of its own: the engine only calls a kind's init
  function plinth() {
    return { kind: 'evelamp', id: 'eve_plinth', x: 52, y: 13, glyph: '║', color: '#c8b078', solid: true, footprint: true, footprintBox: false, sprite: LAMP, spriteAnchor: { x: 2, y: 4 }, spriteColor: (ch) => (ch === '█' ? (eveIsLit() && !(G.quiet && G.quiet.on()) ? '#fffbe0' : '#4a4a58') : ch === '▒' ? (eveIsLit() && !(G.quiet && G.quiet.on()) ? '#ffe49a' : '#3a3a46') : null), name: 'the evening lamp', when: () => G.flag('dawn') && (on((h) => h.evening) || oldLit()),
      desc: () => (eveIsLit() ? G.quiet.on() ? 'The evening lamp, on the peak by the Nightjar\'s rock. It\'s out for now.' : 'The evening lamp, on the peak by the Nightjar\'s rock. You can see it from everywhere in the valley.' : 'The evening lamp, all eleven pieces of it put together again. Nobody has lit it, and they\'re all looking at you.') };
  }
  function lightIt(e, z) {
    const h = st(); if (!h || !h.evening) return;
    if (!night()) return W.log('In the sunshine you wouldn\'t be able to tell whether it was lit. It ought to be done in the evening.', 'c-acc');
    h.eveLit = true; h.eveAt = G.state.playTime; e.light = eveLight(); G.findSecret('works_evening'); G.discover('n_evening'); G.save(); z.invalidate(); console.log('[iron] the evening lamp is lit');
    // the valley answers: windows a long way below, past the edge of the peak
    const P = []; for (let n = 0; n < 900 && P.length < 70; n++) { const x = Math.floor(W.fx.hash(n, 1, 7) * z.w), y = Math.floor(W.fx.hash(n, 2, 7) * z.h); if (z.tileSolid(x, y) && Math.hypot(x - e.x, (y - e.y) * 1.8) > 14) P.push([x, y, Math.hypot(x - e.x, (y - e.y) * 1.8)]); } P.sort((a, b) => a[2] - b[2]);
    W.fx.add(z, { life: 40, layer: 'air', draw(pen, t, k) { P.forEach(([x, y], n) => { const s = t - 1.6 - n * 0.12; if (s < 0) return; const f = Math.min(1, s * 2) * (k > 0.85 ? (1 - k) / 0.15 : 1); pen.put(x, y, '▪', [255 * f, 210 * f, 120 * f]); if (s < 0.6) pen.glow(x + 1, y, [255, 220, 140], 0.5); }); } });
    G.ui.dialog([{ who: 'the evening lamp', text: 'It catches with a soft thump, and the light goes out over the edge in every direction.\n\nFor a moment nothing else happens. Then, a long way down, somebody lights a window.' }, { who: 'the evening lamp', text: 'Somebody else lights one, and then it\'s most of the village, and the farm, and a small one out in the middle of the lake that can only be Dree.\n\nYou could watch this from the lookout.' }]);
  }
  // from then on the village has its windows lit after dark. (The windows are village.js's; this is all that touches them after the ending.)
  function windows() {
    const z = W.zone; if (!z || z.id !== 'village' || !G.flag('dawn')) return; const on1 = eveIsLit() && night() && !(G.quiet && G.quiet.on()); let ch = false;
    for (const w of z.entities) if (w.kind === 'window' && !!w._eve !== on1) { ch = true; w._eve = on1; w.glyph = on1 ? '■' : '□'; w.color = on1 ? '#ffc46a' : '#4a5468'; w._rgb = W.rgb(w.color); w.light = on1 ? W.light({ radius: 3, color: '#ffae5a', intensity: 0.75, flicker: 0.12 }) : null; }
    if (ch) z.invalidate();
  }
  G.on('zone', (id) => { if (id === 'village') windows(); }); G.on('tick', windows);
  { const S = zoneDef('summit2'), i = S.entities.findIndex((e) => e.id === 'eve_plinth'); if (i >= 0) S.entities.splice(i, 1); S.entities.push(plinth()); }
  G.registerSecret('works_evening', 'the evening lamp');
  G.registerNote({ id: 'n_evening', cat: 'places', title: 'the evening lamp', text: 'It stands on the peak where the Nightjar used to sit. Your works made every part of it, and when it was lit **every window in the valley** answered.' });
})();
