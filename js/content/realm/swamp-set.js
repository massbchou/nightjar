// The swamp (64, part 1): what comes home from it, and what lies off the way: the smudge pot, Dree's pike and the otter's race for
// it, the red plate's pond, lily broth, the rope and basket, the druids' rubbing, the notes. Its material and its grades are the
// labyrinth's (maze horn, red hide), so everything here works without them. Design: docs/wiki/64-swamp-labyrinth.md; the table is
// 71-realm-build.md section 6.
(function () {
  const G = window.G, W = G.world, RL = G.realm, F = RL.fen, TWL = G.twilight, PL = TWL.plates, AS = W.CELL_ASPECT, def = G.data.zones.tw_swamp, I = G.registerItem, mix = W.fx.mix, { hash } = F;
  const art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), D = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), mem = () => G.zoneData('tw_swamp'), got = (id) => !!mem()[id];
  const S = F.S = {
    smudge: { every: 2, secs: 3, third: 5, wide: 2.2, run: 0.35 },   // a puff every so many columns; how long it lies there, and at grade 3; half its width; how long you must have been running
    race: { from: 91, to: 152, y: 134, otter: 31, start: 0.3, loll: 0.6, slap: 9 },   // the otter's race, in columns; how fast it goes; its head start; how long it lies on its back, waiting to be caught up; how near you must be to be splashed
    broth: 120,
  };

  // ================================================================ things
  I({ id: 'swpike', name: 'a green pike', color: '#8ac070', desc: 'A green pike as long as your arm, out of the otter\'s own water. Anybody who fishes would like to see it.', meta: art('keepsakes', String.raw`
        ______
   |\.-'  .  .'--.
   |  ) ) ) ) )  o>
   |/'-.__'__.--'`) });
  const drink = () => {
    const z = W.zone; if (!z || z.dying) return void G.ui.toast('You can\'t drink that just now.'); if (!G.take('swbroth', 1)) return;
    if (G.ui.activeTab !== 'outside' && G.ui.switchTab) G.ui.switchTab('outside'); G.addBuff('hush', S.broth); W.fx.wave(z, z.player.x, z.player.y, { r: 12, t: 0.6, glyphs: '·°', color: '#a8d8a0', thick: 2 }); W.log('It tastes of ponds. When you put the jar down, it doesn\'t make a sound.', 'c-acc'); console.log('[swamp] broth');
  };
  I({ id: 'swbroth', name: 'a jar of lily broth', plural: 'jars of lily broth', color: '#a8d8a0', use: drink, desc: 'Green broth, thick enough to stand a spoon in. (use it: for two minutes your feet make no sound on rubble, water and lids)', meta: art('food', String.raw`
    .-----.
    )=====(
   / ~ o ~ \
  |  o ~ ~  |
   \_______/`) });
  G.buffNames.hush = 'the quiet';
  I({ id: 'swbasket', name: 'a rope and basket', color: '#c8a060', desc: 'A basket on a rope, which hung from the farmhouse window for eggs. (use it, once, in the labyrinth: sends up what you\'ve found so far, and it\'s yours)', use: () => {
    const z = W.zone; if (!z || z.dying || z.def.realm !== 'laby') return void G.ui.toast('It needs a hole above it to be pulled up through.'); if (!Object.keys(RL.looseNow()).length) return void G.ui.toast('You aren\'t carrying anything to send up.');
    if (G.ui.activeTab !== 'outside' && G.ui.switchTab) G.ui.switchTab('outside'); G.take('swbasket', 1); const x = z.player.x, y = z.player.y; RL.looseHome();
    W.fx.add(z, { life: 2.4, layer: 'air', draw(pen, t, k) { const top = Math.round(y - 1 - k * k * 24); for (let j = top - 1; j > y - 40; j--) pen.put(x, j, '¦', [200, 168, 110]); ['(ooo)', '\\___/'].forEach((r, i) => [...r].forEach((c, a) => pen.put(x - 2 + a, top + i, c, c === 'o' ? [240, 210, 120] : [200, 160, 96]))); } });
    W.log('You load the basket and pull the rope twice. After a moment something pulls it up, and what you sent is safe.', 'c-good');
  }, meta: art('ingredients', String.raw`
       |
      /|\
     / | \
    '-----'
    |#=#=#|
    '-----'`) });

  // ================================================================ the smudge pot: a line of smoke behind you while you run
  G.ABILITIES.smudge = 'running leaves a line of smoke that ordinary creatures can\'t see through and no shot passes (js/content/realm/swamp-set.js; the smudge pot)';
  RL.gear({ id: 'swamppot', name: 'the smudge pot', ability: 'smudge', third: 'the smoke lies there for five seconds', color: '#b0a898', does: 'running leaves smoke behind you for three seconds. Ordinary creatures can\'t see through it, and no shots pass, yours included', desc: 'A pot made from a maze horn, with a lid on top and pike oil in the bottom. Junior would like you to know that it is not a toy.', meta: art('gear', String.raw`
     ) (
    (   )
    .-^-.
   /o o o\
   \_____/
     \ /
      '`) });
  const inPuff = (z, x, y) => !!z.smudge && z.smudge.some((q) => Math.hypot(q.x - x, (q.y - y) * AS) <= S.smudge.wide);
  // does the smoke lie between a and b?
  const hidden = (z, a, b) => { const n = Math.ceil(D(a, b) / 1.5); for (let i = 1; i < n; i++) if (inPuff(z, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return true; return false; };
  function paintSmudge(z) {
    z.smudgeFx = true; W.fx.add(z, { life: Infinity, still: true, layer: 'air', anywhere: true, draw(pen, t) {
      for (const q of z.smudge || []) { const k = Math.min(1, q.left / 0.8), w = S.smudge.wide; for (let j = -2; j <= 1; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i, j * AS) / (w + 1); if (d > 1) continue; pen.glow(q.x + i, q.y + j, [150, 146, 150], 0.5 * k * (1 - d)); if (hash(Math.round(q.x) + i, Math.round(q.y) + j, Math.floor(t * 4)) < 0.5 * k * (1.2 - d)) pen.put(q.x + i, q.y + j - (1 - k), '~≈()'[(i * 3 + j + 40 + Math.floor(t * 4)) % 4], mix([120, 116, 124], [214, 210, 216], 1 - d)); } }
    } });
  }
  G.on('worldframe', (z, dt) => {
    if (z.smudge) { for (const q of z.smudge) q.left -= dt; z.smudge = z.smudge.filter((q) => q.left > 0); }
    const p = z.player, s = z.smudgeAt || (z.smudgeAt = { x: p.x, y: p.y, run: 0 });
    s.run = W._stillT > 0.25 ? 0 : s.run + dt;   // on your own feet: being carried down a river isn't running
    if (!s.run || D(s, p) > 8) { s.x = p.x; s.y = p.y; }
    else if (s.run > S.smudge.run && D(s, p) >= S.smudge.every && G.hasAbility('smudge')) { if (!z.smudgeFx) paintSmudge(z); (z.smudge = z.smudge || []).push({ x: s.x, y: s.y, left: G.grades && G.grades.of('swamppot') >= 3 ? S.smudge.third : S.smudge.secs }); s.x = p.x; s.y = p.y; }
    if (!z.smudge || (!z.smudge.length && !z.blinded)) return;
    // what can't see you stops looking for you: its sight is nothing while the smoke lies between, and its own again after
    z.blinded = false; for (const e of z.entities) if (e.kind === 'enemy' && !e.boss && !e.dead) {
      if (z.smudge.length && D(e, p) > 3 && hidden(z, e, p)) { z.blinded = true; if (e.sightWas == null) { e.sightWas = e.sight; if (e.engaged) z.float(e.x, e.y - 1, '?', '#d8d4d8', 0.8); } e.sight = 0; e.engaged = e.noticed = false; } else if (e.sightWas != null) { e.sight = e.sightWas; e.sightWas = null; }
    }
  });
  G.on('projectile', (q, z) => { if (z.smudge && z.smudge.length && inPuff(z, q.x, q.y)) { q.stop = true; z.float(q.x, q.y, '~', '#d8d4d8', 0.4); } });

  // ================================================================ people, shops
  const dree = Object.values(G.data.wants).find((w) => w.who === 'dree' && w.art), nar = (text) => ({ who: '', text });
  G.registerWant(Object.assign(dree ? { art: dree.art } : {}, { who: 'dree', name: 'Dree', id: 'dree_swamp', plain: true, order: 43, again: 'dree1', token: () => 1, if: () => G.has('swpike'), need: { items: { swpike: 1 } }, label: 'give her the green pike', asking: 'show her the green pike', short: 'a pike out of water nobody has fished',
    ask: ['Oh, that\'s a lovely pike! It isn\'t from here, though. I know everybody in this lake. Where did you find water that nobody\'s fished?'], thanks: [nar('Dree hangs the pike over the lamp with a coat round it. The smoke comes out blue and spreads along the water instead of rising. A heron walks into the boat.'), 'I\'m sorry, heron. That\'s very good smoke, and it would be a waste to use it on a fish. I\'ll tell Junior how it\'s done. He\'ll know how to put it in something with a lid.'] }));
  G.addStock('junior', [{ id: 'swamppot', once: true, verb: 'have made', if: () => G.wants.met('dree_swamp') > 0, cost: () => RL.costOf('swamppot'), line: 'It is supposed to smoke when you carry it quickly. Please do not bring it back to be mended.' }].concat(RL.gradeStock('swamppot')));

  // ================================================================ lily broth: a jar out of the pot while it boils
  const pot = W.kinds.swpot, bumpPot = pot.onBump;
  pot.verb = () => { const q = W.zone.sw && W.zone.sw.pot; return !q ? 'use the pot' : q.good && !q.dipped ? 'fill a jar' : null; };
  pot.onBump = (e, z) => { const q = z.sw.pot; if (!q || !q.good || q.dipped) return bumpPot(e, z); q.dipped = true; G.give('swbroth', 1); W.log('Under the scum it\'s only lilies. You fill a jar with them.', 'c-good'); };
  // in the labyrinth nothing under your own feet is heard while the broth lasts. A blow, digging and a cage still are
  const LB = RL.laby; if (LB && LB.noise) { const loud = LB.noise; LB.noise = (z, x, y, lanes, what, by) => (!by && G.buff('hush') && ['rubble', 'water', 'lid'].includes(what) ? undefined : loud(z, x, y, lanes, what, by)); }

  // ================================================================ the otter's raft, and the race for what's on it
  const R = S.race;
  G.registerEntityKind('swpike', { layer: 2, verb: () => (W.zone.sw && W.zone.sw.race ? null : 'take the pike'), defaults: { solid: true, footprint: true, spriteWhole: true, glyph: '%', color: '#8ac070', name: 'the otter\'s best pike', desc: 'A long green pike, laid out on the otter\'s own raft. Sixty yards down the water there\'s a post with a sock on it.', sprite: ['  __.---._  ', '>=_) ) ) o>', '=#=#=#=#=#=#'], spriteAnchor: { x: 5, y: 2 }, spriteColor: (c) => (c === '#' || c === '=' ? '#7a5a34' : c === 'o' ? '#f0e8a0' : null) },
    onBump(e, z) {
      if (z.sw.race) return; if (z.sw.tow) return W.logOnce('sw:race0', 'The otter would be sorry to miss this.', 'muted');
      z.sw.race = { t: 0, x: R.from - 2, y: R.y, won: null, loll: 0 }; z.sw.breath = F.T.smoke.breath; const o = z.find('sw_otter'); if (o) z.remove(o); W.log('The otter puts a paw on the pike, looks at you and at the post with the sock on it, and sets off without saying go.', 'c-acc'); console.log('[swamp] race');
    } });
  const otterAgain = (z) => { if (!z.find('sw_otter')) z.spawn(Object.assign({}, def.entities.find((q) => q.id === 'sw_otter'))); };
  function race(z, dt) {
    const r = z.sw.race; if (!r) return; const p = z.player; r.t += dt; if (z.dying || D(p, r) > 70 || r.t > 25) { z.sw.race = null; otterAgain(z); return; }
    if (r.won != null) { if (r.t > 1.4) { z.sw.race = null; otterAgain(z); } return; }
    if (r.loll > 0) r.loll -= dt; else if (r.t > 0.15) r.x += R.otter * dt * (r.t < R.start ? 1.5 : 1);
    if (!r.lolled && r.x - p.x > 9 && r.x > R.from + 14) { r.lolled = true; r.loll = R.loll; z.float(r.x, r.y - 2, 'z z', '#f0e8c8', 1); }
    // it cheats: come up level with it and you get its tail
    if (!r.slapped && p.x > r.x - 3 && Math.abs(p.y - r.y) * AS < R.slap && p.x > R.from + 12) { r.slapped = true; r.loll = 0; W.knock(-1, 0, 4); W.fx.wave(z, r.x, r.y, { r: 10, t: 0.5, glyphs: '~≈', color: '#c8f0e0', thick: 2, from: 1 }); W.log('The otter smacks the water with its tail and soaks you.', 'c-bad'); }
    if (p.x >= R.to && Math.abs(p.y - R.y) * AS < 26) r.won = true; else if (r.x >= R.to) r.won = false; else return; r.t = 0; console.log('[swamp] race won', r.won);
    if (r.won) { const k = z.find('sw_pike'); if (k) z.remove(k); mem().swPike = true; G.give('swpike', 1); W.log('You get to the sock first. The otter fetches the pike and gives it to you, but it won\'t look at you.', 'c-good'); }
    else W.log('The otter gets to the sock first. It puts it back for next time and swims round you twice.', 'muted');
  }

  // ================================================================ the red plate: the tree in the water (moved here from the garden, as it was)
  // Eight bare trees round the pond, no two alike. Stand at the water's edge and it shows one of them upside down with an apple in it.
  // Shake that one. A wrong one, and the apple is gone from the water until you look again, and then it's another tree.
  if (!PL.isNow('red')) RL.plate('red', { gift: 'twapple', x: F.pond.x, y: F.pond.y });
  const over = { '\\': '/', '/': '\\', _: '‾' }, wet = (i) => { const r = F.trees[i].slice().reverse().map((q) => Array.from(q).map((c) => over[c] || c)), row = r[2], at = row.findIndex((c, k) => c === ' ' && k > 0); row[at < 0 ? 2 : at] = '●'; return r.map((q) => q.join('')); };
  G.registerEntityKind('swtree', { layer: 2, verb: () => (PL.got('red') ? null : 'shake it'), defaults: { solid: true, footprint: false, glyph: '|', color: '#b0a09c', name: 'a bare tree', desc: 'A small bare tree, with nothing on it at all.' },
    onBump(e, z) {
      if (PL.got('red')) return W.logOnce('swtree', 'A bare tree.', 'muted'); const q = z.pondQ = z.pondQ || {};
      if (q.apple === e.i) return void PL.win('red', 'You shake the bare tree, and a wet red plate drops into your hands out of nowhere.');
      const was = q.apple; q.apple = null; if (was != null) q.was = was; q.look = 0; const r = z.find('sw_reflect'); if (r) z.remove(r); W.log(was != null ? 'You shake it, but nothing falls. There\'s a splash behind you, and the tree in the pond breaks up into ripples.' : 'You shake it, but nothing falls.', was != null ? 'c-water' : 'muted');
    } });
  function pond(z, dt) {
    const q = z.pondQ = z.pondQ || {}, p = z.player, P = F.pond, r = z.find('sw_reflect'); if (PL.isNow('red') || PL.got('red')) { if (r) z.remove(r); return; }
    const edge = ((p.x - P.x) / (P.rx * 0.56 + 4)) ** 2 + ((p.y - P.y) / (P.ry * 0.46 + 2.5)) ** 2 < 1; if (!edge) { q.look = 0; if (r) z.remove(r); return; }
    if ((q.look = (q.look || 0) + dt) < 0.8) return; if (q.apple == null) { const c = F.trees.map((_, i) => i).filter((i) => i !== q.was); q.apple = c[Math.floor(Math.random() * c.length)]; console.log('[swamp] apple in tree', q.apple); }
    if (!r) { z.spawn({ kind: 'thing', id: 'sw_reflect', x: P.x, y: P.y, sprite: wet(q.apple), spriteAnchor: { x: 2, y: 1 }, spriteAlways: true, spriteColor: (c) => (c === '●' ? '#f05a4a' : null), glyph: '\u00a0', color: '#8a86c0', solid: false, name: 'a tree in the water', verb: () => null, desc: 'A tree in the pond, upside down, with a red apple on it.' }); W.logOnce('sw:pond', 'The pond goes still while you stand there, and you can see an upside-down tree in it.', 'muted'); }
  }

  // ================================================================ the farm's basket, the druids' rubbing
  G.registerEntityKind('swfind', { layer: 2, verb: () => 'take it', defaults: { solid: true, footprint: true, glyph: '%' }, onBump(e, z) { mem()[e.find] = true; z.remove(e); e.take(z); } });
  const house = F.farm.roofs.find((r) => r.id === 'house');
  // the lower floor as the druids had it off the wall: his room and the landing, open on every side, and the vault, which isn't (laby.js, rooms)
  const RUBBING = (() => {
    const w = 24, h = 11, g = Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => ((i + j) % 2 ? '·' : ':')));
    const box = (x, y, a, b, open) => { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const e = j === 0 || j === b - 1, s = i === 0 || i === a - 1; g[y + j][x + i] = e && s ? (j ? (i ? '┘' : '└') : i ? '┐' : '┌') : e ? '─' : s ? '│' : ' '; } if (open) { g[y][x + (a >> 1)] = ' '; g[y + b - 1][x + (a >> 1)] = ' '; g[y + (b >> 1)][x] = ' '; g[y + (b >> 1)][x + a - 1] = ' '; } };
    box(0, 0, w, h, false); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) g[j][i] = (i + j) % 2 ? '·' : ':'; box(8, 1, 5, 3, false); box(17, 1, 5, 3, true); box(9, 5, 6, 4, true); return g.map((r) => r.join(''));
  })();
  G.registerNote({ id: 'n_swrub', cat: 'places', title: 'a rubbing of a wall', text: 'A charcoal rubbing on a sheet of birch bark. The druids took it off a wall somewhere under the hill.\n\n' + RUBBING.join('\n') + '\n\nIt shows a floor full of lanes. The big square in the middle has a way in on every side, and so has the one up in the corner, but the third one, at the top, hasn\'t got any.' });

  // ================================================================ notes
  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  N('n_swamp', 'places', 'the swamp', 'The swamp is full of midges, but they won\'t come into the candle\'s smoke. I can stand the candle on the raft at the end of the jetty, and the raft goes where the river goes.\n\nThe raft won\'t carry both of us for long. The pads beside it hold me for about as long as it takes to look for the next one.');
  N('n_swdrowned', 'creatures', 'the drowned', 'The drowned lie under the duckweed with their arms folded, and there\'s a dent in it over each face. They want the candle. I expect it\'s cold down there.\n\n**When one has the candle** and I hit it, it goes under but holds the light up out of the water, where I can follow it.');
  N('n_swotter', 'creatures', 'the otter', 'If I give the otter a fish, it takes the raft by the stalk and tows it after me, upstream if I like. It also keeps a raft of its own, with all the things on it that it thinks are good.\n\nIt cheats, and I don\'t think it\'s sorry.');
  N('n_swpot', 'places', 'the druids\' pot', 'The druids\' pot takes three things. There are things round the lake that the midges can\'t leave alone, and those are the ones that belong in it. While it\'s boiling the midges have no time for me.');

  // ================================================================ each visit, each frame
  F.setEnter = (z) => {
    G.discover('n_swamp'); if (!PL.isNow('red')) F.bare.forEach((q, i) => z.spawn({ kind: 'swtree', id: 'sw_tree' + i, i, x: q.x, y: q.y, sprite: F.trees[i], spriteAnchor: { x: 2, y: 3 } }));
    if (!got('swPike')) z.spawn({ kind: 'swpike', id: 'sw_pike', x: R.from, y: R.y - 3 });
    if (!got('swBasket')) z.spawn({ kind: 'swfind', id: 'sw_basket', find: 'swBasket', x: house.x + 12, y: house.y + 4, sprite: ['.---.', '|#=#|'], spriteAnchor: { x: 2, y: 1 }, color: '#d8b070', name: 'a rope and basket', desc: 'A rope and basket, hanging out of the farmhouse window for eggs.', take() { G.give('swbasket', 1); W.log('You pull the basket up on to the roof. There\'s one egg in it, and you leave that behind.', 'c-good'); } });
    if (!got('swRub')) z.spawn({ kind: 'swfind', id: 'sw_rub', find: 'swRub', x: 97, y: 81, sprite: ['.____.', '|▒░▒░|', "'----'"], spriteAnchor: { x: 2, y: 2 }, color: '#d8d0b8', name: 'a sheet of birch bark', desc: 'A sheet of birch bark under a stone, black with charcoal.', take() { G.discover('n_swrub'); G.ui.say('a rubbing of a wall', G.data.notes.n_swrub.text); W.log('You roll up the rubbing and put it with your notes.', 'c-acc'); } });
    W.fx.add(z, { life: Infinity, still: true, layer: 'ground', draw(pen, t) {
      ['  _', ' (_)', '  |\\', '  |', ' ~|~'].forEach((r, j) => [...r].forEach((c, i) => { if (c !== ' ') pen.put(R.to - 2 + i, R.y - 4 + j, c, c === '|' ? [150, 120, 80] : c === '~' ? [120, 180, 150] : [230, 110, 90]); }));   // the post, and the sock
      const r = z.sw.race; if (!r) return; const on = r.loll > 0 || r.won != null; (on ? ['  .-°-.', '~(_uu_)~~'] : ['     .-.', '~≈~=(__°>']).forEach((q, j) => [...q].forEach((c, i) => { if (c !== ' ') pen.put(r.x - 5 + i, r.y - 1 + j, c, c === '~' || c === '≈' ? [150, 210, 180] : c === '°' ? [244, 236, 204] : [190, 146, 96]); }));
      if (!on) for (let i = 0; i < 6; i++) pen.put(r.x - 6 - i, r.y + (hash(i, Math.floor(t * 9), 3) < 0.5 ? 0 : 1), '~', [130 - i * 14, 190 - i * 18, 160 - i * 15]);
    } });
  };
  F.setFrame = (z, dt) => { race(z, dt); pond(z, dt); const sw = z.sw; if (sw.thief) G.discover('n_swdrowned'); if (sw.tow || sw.race) G.discover('n_swotter'); if (sw.pot) G.discover('n_swpot'); };
})();
