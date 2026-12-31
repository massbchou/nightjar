// WHAT THE RARE PLACES GIVE THAT LASTS (docs/wiki/74-far-ground.md, "Rare places"). Everything else they give is a haul (rares.js).
//   farsand     pinches of hourglass sand: everything but you stands still for four seconds. One a fight
//   farwhistle  once a trip the champion comes and fights beside you for a minute. In the random areas only
//   fariron     a lump of star iron: Brannoch beats it into the weapon, armour or shield you're wearing, +15% of its own numbers, once a piece
//   fartwin     a cutting that takes twice: one bough, for good, may have both sides of its fork
//   farthread   the mother's own thread: a second charm may be worn (G.slotOpen, js/core/player.js)
//   farapple    a golden apple: +30 health each, two at the most
// Saved: G.state.star = { itemId: true }, G.state.twice = bough id. Nothing permanent here multiplies anything else permanent.
//   FAR.first(id, most?)   true while you have had fewer than `most` (1) of a prize that is only won that often; then the place gives a haul
(function () {
  const FAR = G.farground, W = G.world, fx = W.fx, RL = G.realm, S = () => G.state, I = G.registerItem, say = (t, c) => W.log(t, c || 'c-acc'), art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') });
  FAR.first = (id, most = 1) => { const held = ((FAR.trip() && FAR.trip().got[id]) || 0) + ((FAR.state().due || {})[id] || 0); return most > 1 ? G.qty(id) + held < most : !held && !(S().everHad || {})[id] && !G.has(id); };

  // ---------------------------------------------------------------- sand
  const SAND = 4, REST = 5; let spent = false, calm = 0;
  I({ id: 'farsand', name: 'a pinch of hourglass sand', plural: 'pinches of hourglass sand', color: '#f0dca0', desc: 'A pinch of sand from a giant hourglass, which takes about a minute to fall if you drop it. (in the realm, use it from your hand: everything but you stands still for four seconds. One a fight)', meta: art('tools', `
   _______
   \\ .:. /
    \\ : /
     ) (
    / : \\
   /_.:._\\`) });
  RL.hand({ id: 'farsand', name: 'a pinch of sand', glyph: '⁖', color: '#f0dca0', verb: 'throw the sand', anywhere: true, auto: true, n: () => G.qty('farsand'), can: (z) => G.qty('farsand') > 0 && /^tw/.test(z.id) && !z.def.walk, use(z) {
    if (W.stopT > 0) return false; if (spent) { z.float(z.player.x, z.player.y - 1, 'not twice in a fight', '#a89c80', 1); return false; } if (!G.take('farsand', 1)) return false; spent = true; calm = 0;
    fx.add(z, { life: 1e9, still: true, until: () => !(W.stopT > 0), draw(pen) { const p = z.player; for (let y = p.y - 24; y <= p.y + 24; y++) for (let x = p.x - 64; x <= p.x + 64; x++) { pen.mix(x, y, [150, 146, 170], 0.3, true); if (fx.hash(x, y, 11) > 0.985) pen.put(x, y, '·', [240, 220, 160]); } } });
    G.stopAll(SAND); say('Everything stops but you.', 'c-good'); return true;
  } });
  G.on('worldframe', (z, dt) => { if (!spent) return; calm = G.inCombat ? 0 : calm + dt; if (calm > REST) spent = false; });
  for (const ev of ['zone', 'load', 'reset']) G.on(ev, () => { spent = false; });

  // ---------------------------------------------------------------- the whistle
  const HELP = { secs: 60, hit: 0.9, every: 0.75 };
  I({ id: 'farwhistle', name: 'the champion\'s whistle', carried: true, color: '#f0c860', does: 'once a trip to a random area, the champion fights beside you for a minute', desc: 'The whistle the champion of the pit gave you. (in the realm, use it from your hand)', meta: art('carried', `
      ______
  .--'  __  |
 (  o  |__|_|
  '-.__.-'`) });
  RL.hand({ id: 'farwhistle', name: 'the whistle', color: '#f0c860', verb: 'whistle for the champion', anywhere: true, auto: true, can: (z) => G.has('farwhistle') && !!z.far && !!FAR.trip() && !FAR.trip().whistled, use(z) {
    const t = FAR.trip(), p = z.player, c = FAR.ground(z, { x: p.x + 4, y: p.y }, 3); t.whistled = true; let left = HELP.secs;
    z.spawn({ kind: 'farmate', id: 'far_champ', x: c.x, y: c.y, glyph: '@', color: '#f0d890', name: 'the champion', desc: 'The champion of the pit, who looks just like you and is on your side now.', hit: Math.max(8, Math.round(G.stats().atk * HELP.hit)), every: HELP.every,
      onTick(e, dt, zz) { left -= dt; if (left > 0) return; zz.remove(e); fx.bits(zz, e.x, e.y, { n: 16, glyphs: '·\'*', colors: ['#f0d890', '#ffffff'], speed: 20, life: 0.7, up: 5 }); say('The champion shakes your hand and leaves.'); } });
    fx.wave(z, p.x, p.y, { r: 40, t: 0.7, glyphs: '·\'', color: '#f0d890', thick: 2 }); z.float(p.x, p.y - 1, 'FWEEEEE', '#f0d890', 1); say('You blow the whistle, and the champion comes running.', 'c-good'); return true;
  } });

  // ---------------------------------------------------------------- star iron, at Brannoch's
  const MORE = 0.15, WHERE = ['weapon', 'armor', 'offhand'], LBL = { atk: 'attack', def: 'defense', hp: 'max hp', light: 'light', speed: 'speed', regen: 'healing', crit: 'crit' };
  I({ id: 'fariron', name: 'a lump of star iron', plural: 'lumps of star iron', color: '#b8d0ff', desc: 'A lump of iron from a fallen star. It\'s the size of a loaf of bread and as heavy as an anvil. (Brannoch can beat it into a weapon, armour or a shield)', meta: art('tools', `
     .  *
   _.--._
  / *  . \\
 (  .  *  )
  \\_*___.//
     '  .`) });
  const starred = (id) => !!(id && S() && S().star && S().star[id]), added = (id) => { const o = {}, s = G.data.items[id].stats || {}; for (const k in s) if (s[k] > 0) o[k] = Number.isInteger(s[k]) ? Math.max(1, Math.round(s[k] * MORE)) : s[k] * MORE; return o; };   // of its own numbers: a grade or a temper is worked out from the same numbers, so nothing compounds
  // said when one is found (FAR.find)
  FAR.useOf = { farsand: 'Throw a pinch (e) and everything but you stands still for four seconds. It works in any part of the twilight, once a fight.', farwhistle: 'Blow the whistle (e) in a random area, once a trip, and the champion fights beside you for a minute.', fariron: 'Brannoch could beat this into your weapon, your armour or your shield, and make it a good deal better.', fartwin: 'Use it from the satchel: one bough of the crown, whichever you like, can have both sides of its fork.', farthread: 'With this you can wear a second charm.', farapple: 'It\'s +30 health for good.' };
  FAR.starred = starred; G.on('pieceStats', (id, s) => { if (starred(id) && WHERE.includes(G.data.items[id].slot)) { const o = added(id); for (const k in o) s[k] = Math.round(((s[k] || 0) + o[k]) * 100) / 100; } });
  G.on('stats', (st) => { for (const sl of WHERE) { const id = S().equip[sl]; if (!starred(id) || !G.data.items[id]) continue; const o = added(id); for (const k in o) { const q = k === 'hp' ? 'maxHp' : k; st[q] = (st[q] || 0) + o[k]; } } });
  G.on('upgrade', (id, u) => { const m = S().star; if (m && m[u.from] && !G.has(u.from)) { delete m[u.from]; m[u.to] = true; } });   // it goes on into what the piece is made into, as its temper does
  G.on('boot', () => { for (const id in G.data.items) { const d = G.data.items[id]; if (!WHERE.includes(d.slot) || /^(pt-|_t_)/.test(id)) continue; const q = Object.getOwnPropertyDescriptor(d, 'name'), was = q.get || (() => q.value); Object.defineProperty(d, 'name', { configurable: true, enumerable: true, get: () => was() + (starred(id) ? ' *' : '') }); } });
  const bare = (id) => (G.data.items[id].baseName || G.item(id).name).replace(/ \*$/, ''), the = (id) => bare(id).replace(/^(a|an|the) /, 'the ');
  G.addStock('brannoch', WHERE.map((sl) => ({ service: true, key: 'star_' + sl, verb: 'beat it in', if: () => { const id = S().equip[sl]; return G.has('fariron') && !!id && !starred(id) && Object.keys(added(id)).length > 0; },
    name: () => 'star iron in ' + the(S().equip[sl]), desc: () => { const id = S().equip[sl], s = G.data.items[id].stats, o = added(id); return Object.keys(o).filter((k) => LBL[k]).map((k) => LBL[k] + ' ' + s[k] + ' to ' + Math.round((s[k] + o[k]) * 100) / 100).join(', ') + '.\n\nEach piece takes one lump, and it won\'t come out again. It\'s worked out from the piece\'s own numbers, before any upgrades.'; },
    cost: { items: { fariron: 1 } }, line: () => G.pick(['This came from the sky, didn\'t it? I\'ve always wanted to work with some.', '(He hits it once, and it rings like a bell.)', 'I\'ve never heard iron do that before. Which piece do you want it on?']),
    onBuy: () => { const id = S().equip[sl]; (S().star = S().star || {})[id] = true; console.log('[far] star iron in', id, JSON.stringify(added(id))); G.emit('item', id, 0); } })));

  // ---------------------------------------------------------------- a cutting that takes twice
  const forked = () => G.skills.boughs().filter((b) => G.skills.of(b.id).some((d) => d.fork));
  I({ id: 'fartwin', name: 'a cutting that takes twice', color: '#a8f090', desc: 'A cutting with two ends, and both of them have started to grow roots. (use it: choose a bough of the crown, and from then on it can bear both sides of its fork)', meta: art('tools', `
  \\|/   \\|/
   \\\\   //
    \\\\ //
     | |
     | |
     '~'`), use: () => {
    const l = forked(); if (S().twice) return G.ui.toast('You\'ve already used one of these, and it only works once.'); if (!l.length) return G.ui.toast('There\'s no crown to put it on yet.');
    G.ui.dialog([{ who: '', text: 'Which bough? It can bear both sides of its fork from now on, and each side is still paid for. You can only do this once, and you can\'t undo it.' }], l.map((b) => ({ label: b.name, fn: () => { if (S().twice || !G.take('fartwin', 1)) return; S().twice = b.id; console.log('[far] both sides of the fork on', b.id); G.emit('skill', b.id); G.save(); G.ui.toast('Done. ' + b.name.replace(/^./, (c) => c.toUpperCase()) + ' can bear both sides of its fork now.'); } })).concat([{ label: 'not yet', esc: true, fn: () => {} }]));
  } });

  // ---------------------------------------------------------------- the mother's own thread; the apple
  I({ id: 'farthread', name: 'the mother\'s own thread', carried: true, color: '#e8e4f8', does: 'wear a second charm', desc: 'The thread the mother spider was hanging from. It held up a spider the size of a cow, so it won\'t snap under a second charm.', meta: art('carried', `
     .---.
    /=====\\
   |=======|
   |=======|
    \\=====/
     '---'~~~.
             )`) });
  const APPLE = FAR.APPLE = { hp: 30, most: 2 };
  I({ id: 'farapple', name: 'a golden apple', plural: 'golden apples', passive: true, color: '#ffd860', desc: () => 'A golden apple that never goes bad. Carrying it makes you healthier. (+' + APPLE.hp + ' health for each, up to two)', meta: art('carried', `
       ,
      /_)
   .-'|'-.
  /   '   \\
 |  *      |
  \\       /
   '-._.-'`) });
  G.on('stats', (st) => { const n = Math.min(APPLE.most, G.qty('farapple')); if (n) st.maxHp += APPLE.hp * n; });
  G.registerFlow({ id: 'lasting things from the rare places', from: 'far', in: [], out: ['farsand', 'farwhistle', 'fariron', 'fartwin', 'farthread', 'farapple'] });
})();
