// THE SUNKEN BELL (zones `bell1`, `bell2`, both scale 2): dungeon 3, under the island in Stillwater.
// Phase-2 redesign (docs/wiki/50-pilot-redesign.md "Phase 2"; design record docs/wiki/20-world.md
// "lake + bell1-bell2", par and bot results in 50-pilot-redesign.md).
// - Underwater: you breathe with the `breath` buff (cauldron breathpotion, 300 s). The way down from the
//   island is open: arriving from the lake without it, you hold your breath (HELD_BREATH s) and then
//   drown like anyone out of air (owner: no "you just can't" gates, 50-pilot-redesign.md "Gates"). The
//   buff ticks down as usual; down here the zone name in the HUD shows it as bubbles. At 0 you drown,
//   faster every second (DROWN_BASE, DROWN_GROW), so healing can't hold it off. Hits knock air out of you (knockAir; the diving helmet stops that). The water
//   swallows light: your light is UNDERWATER_LIGHT lower down here. A hidden air pocket in bell1 tops
//   you up (only to HELD_BREATH on a held breath).
// - bell1, the nave: eels lunge out of holes in the columns, glow jellies drift to the brightest light
//   and pulse, anglers pretend to be candle flames. Currents (tiles N E S W) push you unless you carry
//   the flippers (lake.js); one leads up to the bell-ringers' loft and the diving helmet.
// - bell2, the crypt: the Pike. Its scales turn every blow until the drowned bell rings near it: it
//   swallowed the village bell's clapper, which rings along and leaves it rigid and open. It sucks you
//   towards its mouth, worries lit lure lanterns, and from 60% keeps away from the bell unless a lure
//   draws it there. Pillars break the suck.
// - The drowned chapel bell (bell2, south) has its own clapper: push it and it rings (BLOOMP). Secrets
//   for the first stroke and for twelve. The Pike drops the *village* bell's clapper (js/content/village.js
//   owns that bell and the flag bellRung); bumping the drowned bell while carrying it points the player there.
(function () {
  const W = G.world, W2 = G.w2;
  const ISLAND = Object.assign({ zone: 'lake' }, G.data.zones.lake.entries.island);
  // a creature's blow: armour with its floor (W.afterDef, docs/wiki/33-items-v2.md 1b), marked a hit so the pot lid can block it
  // `extra`: what the hit costs besides hp (52-enemy-behaviour.md 2c: knock, down, dark), passed to W.hurtPlayer
  const hurt = (raw, src, extra) => W.hurtPlayer(Math.max(1, Math.round(W.afterDef(raw))), src, Object.assign({ hit: true }, extra || {}));
  const man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const UNDERWATER_LIGHT = 2;

  // ---------------------------------------------------------------- items, notes, secrets, cast
  G.registerItem({ id: 'clapper', name: 'the bell clapper', desc: () => (G.flag('bellRung')
    ? 'A bronze clapper the size of your arm, slimy from the Pike\'s stomach. It fits the village bell, up in the tower, and you\'ve rung it.'
    : 'A bronze clapper the size of your arm, slimy from the Pike\'s stomach. It belongs inside a bell, a dry one up a tower somewhere.') });
  // Found gear (docs/wiki/32-gear.md): in the bell-ringers' loft, up the current (flippers).
  G.ABILITIES.brass = 'a hit under water does not knock the air out of you (js/content/bell.js knockAir), and nothing knocks you back or pins you: content multiplies knockback by G.knockScale() (0 with it) (the diving helmet)';
  G.registerItem({ id: 'divinghelm', name: 'a cracked diving helmet', slot: 'head', stats: { def: 1 }, ability: 'brass', color: '#c89a50',
    does: 'a blow under water doesn\'t knock the air out of you, and nothing knocks you back or pins you down',
    desc: 'A brass diving helmet with a crack across the glass, so it\'s full of lake and no help at all with breathing. Nothing knocks the wind out of you through an inch of brass, or knocks you over.' });

  // Found gear (docs/wiki/32-gear.md "Built: meadow, lake, bell, hills finds"): the sanctuary lamp (light slot).
  // Items v2 (docs/wiki/33-items-v2.md, light table): light 3 and `steadylight` (registered in js/core/player.js):
  // the water dims it half as much (the 'stats' listener below: -1 under water instead of UNDERWATER_LIGHT 2),
  // and in the Pike's silt it drops to SILT.deep instead of SILT.light. (It replaced `deeplight`, which added 3.)
  // It comes back to its chain in the chancel when all six drowned candles are lit (candleLit, sanctuaryLamp).
  G.registerItem({ id: 'sanctuarylamp', name: 'the sanctuary lamp', slot: 'lantern', stats: { light: 3 }, ability: 'steadylight', color: '#a8f0e0', lightColor: '#bff4e8',
    does: 'water, silt and song dim your light half as much',
    desc: 'A small green glass lamp from over the altar of the drowned chapel. It burns on the same cold green flame as the candles, and it takes a lot to put it out.' });

  // Found gear (docs/wiki/51-bosses-economy.md section 5, 32-gear.md): the sexton's boathook, on the vestry
  // wall over the chest (bell1_boathook). Ability `reach` is the engine's (W.REACH): a blow reaches 2
  // scale-1 cells (4 fine cells here) along your facing, so the rigid Pike can be hit from outside its head bite.
  G.registerItem({ id: 'boathook', name: 'the sexton\'s boathook', slot: 'weapon', stats: { atk: 13 }, ability: 'reach', color: '#b0a080',
    does: 'your blow reaches two steps along the way you face',
    desc: 'A long ash pole with an iron hook on the end, for pulling things out of the lake. SEXTON is burnt into the wood. It hits softer than a sword, and from twice as far away.' });
  // Items v2 new pieces (docs/wiki/33-items-v2.md section 3):
  // - an angler's lure (other hand, `lure`: the engine's light ahead of you, W.brightestNear): anglers drop it,
  //   LURE_DROP a kill (x W.LUCKY with `lucky`), and the LURE_SURE-th angler you kill always does (counter
  //   anglersKilled; the angler def's onDeath, because js/content/economy.js sets the angler's `drops`).
  // - a drowned ring (ring, `leech`): the Pike's drop. Saves that beat the Pike before it existed get it once on
  //   load (flag pikeRingBackfilled).
  G.registerItem({ id: 'anglerlure', name: 'an angler\'s lure', slot: 'offhand', ability: 'lure', color: '#9ff0d0',
    does: 'a small light bobs along ahead of you, and anything that goes for the brightest light goes for it first (once taken, it takes a while to glow again)',
    desc: 'The glowing bulb off an angler\'s head, tied to a stick. Held out, it bobs along in front of you in the dark, the way it did for the angler.' });
  G.registerItem({ id: 'drownedring', name: 'a drowned ring', slot: 'ring', ability: 'leech', color: '#8fb8a8',
    does: 'every blow you land heals you a little',
    desc: 'A ring of green bronze that came out of the Pike along with the clapper. It\'s cold on your finger, and it goes warm whenever you hit something.' });
  // The Pike's scales (51-bosses-economy.md section 1.4): one knocked loose by every SCALE_EVERY-th bell stroke
  // that makes it rigid (straight into the satchel: dropScale), 8 more when it dies. Brannoch's scale coat needs
  // 10. A win rings it rigid ~22 times, so ~7 + 8 = ~15 (was one every stroke: ~30, three coats' worth).
  G.registerItem({ id: 'pikescale', name: 'a pike scale', plural: 'pike scales', color: '#a8c0b8',
    desc: 'A scale off the Pike, the size of your hand and as hard as a roof slate. Nothing gets through one. A smith could do something with a stack of them.' });

  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  const CANDLE_IDS = ['bell1_c1', 'bell1_c2', 'bell1_c3', 'bell1_c4', 'bell1_c5', 'bell1_c6'];
  const allCandlesLit = () => { const lit = G.zoneData('bell1').lit || {}; return CANDLE_IDS.every((id) => lit[id]); };
  N('n_bell', 'places', 'the Sunken Bell', () => 'The drowned chapel of Stillwater, under the island. The pews are still in rows and the hymn numbers are still on the board, all of it underwater.\n\nThe candles down here never quite went out. ' + (allCandlesLit() ? 'You\'ve lit them all again.' : 'You can light them again.') + '\n\nThe water swallows most of your lantern light. Your breath is shown as bubbles; getting hit knocks some out of you. {dim|When they run out, you start to drown.}');
  N('n_eel', 'creatures', 'eels', 'Eels live in holes in the columns. When you stand in line with a hole, two eyes show in it and the water goes pale along the line they look down, and a moment later the eel shoots out along it and bites.\n\nIt stays out for a moment afterwards, and that is when you can hit it. Inside its hole it\'s safe.');
  N('n_jelly', 'creatures', 'glow jelly', () => 'A drifting jelly with a light in it. It drifts towards whatever is brightest nearby, which is usually you.\n\nWhen you are close it swells up and glows brighter, and then it stings everything around it. The sting leaves you numb and slow for a few seconds. {dim|Step back when it swells.}' +
    (G.flag('jellySpat') || G.count('pikeJellies') ? '\n\nFish that eat them regret it.' : ''));
  N('n_angler', 'creatures', 'angler', () => 'A small light in the dark, bobbing on a string, waiting for you to come closer.\n\n{dim|The light is on a fish, and the fish is mostly teeth.}' +
    (G.count('anglerBit') ? '\n\nThe mouth isn\'t under the light. It sits in the dark at the other end of the string and comes at you from there, and its bite takes some of your light with it.' : ''));
  N('n_current', 'things', 'the currents', 'Water rushes through parts of the church as if something were pulling it. With bare feet you can\'t swim against it; it just carries you off.\n\nGoing with it is quick, though.');
  N('n_pike', 'creatures', 'the Pike', () => 'The biggest fish in Stillwater. A hundred years ago it swallowed the clapper of the village bell.\n\n' +
    '- Its scales turn every blow, and every spell too.\n' +
    '- It stops side-on to you, flares its gills and **sucks**: everything in front of its mouth is dragged in. Stone between you and it breaks the pull.\n' +
    '- It can\'t resist a lit lantern.' +
    (G.count('pikeRung') ? '\n- When the drowned bell rang close by, the clapper inside it rang too, and it went rigid. Your blows landed then.' : G.count('pikeShudder') ? '\n- When the drowned bell rang, it shuddered all over, far away as it was, and something inside it rang back.' : '') +
    (G.count('pikeClank') ? '\n- When the bell was jammed against stone it only clanked, and the Pike shook it off much sooner.' : '') +
    (G.count('pikeMuffled') ? '\n- With an eel wrapped round the bell it only clunked, and nothing answered. Knocking the eel off, or killing it, let it ring again.' : '') +
    (G.count('pikeSiltHide') ? '\n- It thrashes the silt up round itself before it sucks, and then only its eyes show.' : '') +
    (G.count('pikeNosed') ? '\n- Once it was frantic it pushed the bell toward the wall with its snout.' : '') +
    (G.count('pikeJellies') ? '\n- It sucked down a glow jelly once, lit up violet from the inside and fled.' : '') +
    (G.count('pikeKnock') && !G.count('pikeRung') ? '\n- When the current knocked the drowned bell, it jerked stiff for a moment, and something inside it rang.' : '') +
    (G.flag('pikeDead') ? '\n\nYou beat it, and the clapper came loose from its jaw.' : ''));
  N('n_airpocket', 'places', 'the air pocket', 'A bubble of old air, trapped behind the kelp in the side chapel since the chapel sank. It smells of hymn books.\n\nIt gives you a little more breath each time you come back to it.');
  N('n_greatbell', 'things', 'the bell of Stillwater', () => 'The chapel bell, lying on its side at the bottom of the crypt. ' + (G.flag('dawn') ? 'It rang the hours, before they stopped. They\'ve started again, but the bell is still down here.' : 'It rang the hours, back when there were hours.') + '\n\nUnderwater it makes a **bloomp** instead of a ring, and it swings for a while after each push. It\'s lying on its side, so every push rolls it along the floor, away from you.');

  G.registerSecret('bell_air', 'a pocket of old air');
  G.registerSecret('bell_bloomp', 'the drowned bell speaks');
  G.registerSecret('bell_twelve', 'twelve strokes');

  G.registerCast({ id: 'pike', name: 'the Pike', role: 'the biggest fish', line: 'It swallowed the village bell\'s clapper a hundred years ago.' });

  // ---------------------------------------------------------------- breath
  const breathLeft = () => G.buff('breath');
  W2.loseBreath = (s) => { const b = G.state.buffs && G.state.buffs.breath; if (b) b.left = Math.max(1, b.left - s); };
  // a hit under water knocks air out of you, unless you wear something brass on your head
  function knockAir(z, s, what) {
    if (G.hasAbility('brass')) { W.logOnce('brass', 'The blow rings off the diving helmet, and you keep your breath.', 'c-good'); return; }
    W2.loseBreath(s);
    z.name = airName(z.def.name);
    if (what) W.log(what + ' (-' + s + ' s of air)', 'c-bad');
  }
  function airName(base) {
    const left = breathLeft();
    if (left <= 0) return base + ' (no air!)';
    if (left < 60) return base + ' (air ' + Math.ceil(left) + 's)';
    const n = Math.min(5, Math.ceil(left / 60)); // one bubble per (started) minute
    return base + ' (air ' + 'o'.repeat(n) + '.'.repeat(5 - n) + (left >= 360 ? '+' : '') + ')';
  }
  function breathTick(z) {
    const left = breathLeft();
    z.name = airName(z.def.name);
    const warn = (k, msg, cls) => { if (!z.data['warn' + k] && left <= k && left > 0) { z.data['warn' + k] = true; W.log(msg, cls); } };
    if (left > 60) { z.data.warn60 = z.data.warn30 = z.data.warn10 = false; }
    warn(60, 'Your breath is getting thin: about a minute of air left.', 'c-acc');
    warn(30, 'You have thirty seconds of air left.', 'c-bad');
    warn(10, 'You have ten seconds of air left. Go UP.', 'c-bad');
    // Out of air: the water takes a growing share of your max hp every second, so no amount of healing
    // keeps you down here (owner's gate rule: a danger that could be out-healed must escalate).
    if (left > 0) z.data.drownS = 0;
    else if (!z.dying) {
      z.data.drownS = (z.data.drownS || 0) + 1;
      const dmg = Math.ceil(G.stats().maxHp * (DROWN_BASE + DROWN_GROW * (z.data.drownS - 1)));
      W.hurtPlayer(dmg, 'the water');
      W.logOnce('drown', 'You\'re out of air and breathing water. Get back up the steps!', 'c-bad');
      if (z.data.drownS === 4) W.log('The water is in your chest now, and it gets worse every second.', 'c-bad');
    }
  }
  const DROWN_BASE = 0.06, DROWN_GROW = 0.03;   // share of max hp lost in the first second without air, and added each second after
  // Down the island steps with no potion: a held breath. Given on arrival in bell1 from the lake (the
  // 'zone' event runs after bell1's onEnter and before its first tick, so no drowning tick comes first).
  // The 60 s and 30 s warnings would be wrong for a 15 s breath, so they are marked as said.
  const HELD_BREATH = 15;
  let lastZone = null;
  G.on('zone', (id, z) => {
    const from = lastZone; lastZone = id;
    // back up at the lake on a held breath: you breathe again, so the next dive starts with a fresh one
    if (id === 'lake' && from === 'bell1') { const hb = G.state.buffs && G.state.buffs.breath; if (hb && hb.total <= HELD_BREATH) { G.removeBuff('breath'); console.log('[bell] surfaced: held breath reset'); } }
    if (id !== 'bell1' || from !== 'lake' || breathLeft() > 0) return;
    const top = G.data.zones.bell1.entries.top;
    if (z.player.x !== top.x || z.player.y !== top.y) return;
    G.addBuff('breath', HELD_BREATH);
    G.state.buffs.breath.endText = '';   // not a potion: the out-of-air lines say it
    z.data.warn60 = z.data.warn30 = true; z.data.warn10 = false;
    z.name = airName(z.def.name);
    W.log('You take the deepest breath you can and go down the steps into the black water. You can hold it for about fifteen seconds.', 'c-acc');
    console.log('[bell] dived without the breathing potion: holding breath for', HELD_BREATH, 's');
  });
  // the water swallows light: your lantern reaches less far down here
  const UNDERWATER = { bell1: true, bell2: true };
  // (the sanctuary lamp's `steadylight`: the water takes half, rounded up)
  G.on('stats', (st) => { const z = W.zone; if (z && UNDERWATER[z.id]) st.light = (st.light || 0) - (G.state && G.hasAbility('steadylight') ? Math.ceil(UNDERWATER_LIGHT / 2) : UNDERWATER_LIGHT); });

  // bubbles: you breathe out every so often; vents in the floor burble
  function bubbleFrame(z, dt) {
    z._bub = z._bub || [];
    z._exhale = (z._exhale || 0) - dt;
    if (z._exhale <= 0 && breathLeft() > 0) { z._exhale = G.rand(1.6, 2.6); z._bub.push({ x: z.player.x, y: z.player.y - 1, t: 0, g: 0 }); }
    z._ventT = (z._ventT || 0) - dt;
    if (z._ventT <= 0) {
      z._ventT = 0.35;
      for (const v of z._vents || []) if (Math.random() < 0.3 && z.canSee(v.x, v.y)) z._bub.push({ x: v.x, y: v.y, t: 0, g: 0 });
    }
    for (const b of z._bub) {
      b.t += dt;
      if (b.t >= 0.2) { b.t = 0; b.y -= 1; b.g++; if (Math.random() < 0.25) b.x += Math.random() < 0.5 ? -1 : 1; }
      if (b.g > 6 || !z.inside(b.x, b.y) || z.opaqueAt(b.x, b.y)) { b.dead = true; continue; }
      if (G.flag('reduceFlicker')) continue;
      if (W2.occupied(z, b.x, b.y)) continue;
      z.float(b.x, b.y, ['o', 'o', '°', '°', '.', '.', '.'][b.g], '#a8d8f0', dt * 1.5, true);
    }
    z._bub = z._bub.filter((b) => !b.dead);
  }
  // pale caustic dapples on the floor inside your light
  const floorish = (z, x, y) => { const c = z.tileAt(x, y).ch; return c === '.' || c === 'a'; };
  // `underwater: true`: the engine reads it (the hand bell doesn't ring under water)
  const underwater = (extra) => Object.assign({
    scale: 2, ambient: 0.035, ambientColor: '#4a8a9a', respawn: ISLAND, underwater: true,
    onTick(z) { breathTick(z); },
  }, extra);
  function waterFrame(z, dt) {
    bubbleFrame(z, dt);
    currentFrame(z, dt);
    W2.shimmer(z, dt, { isWater: floorish, reflect: false, samples: 18, min: 0.35, rate: 0.35, glyphs: ['·', '·', '.', '˙'] });
  }
  function enterWater(z) {
    if (G.flag('dawn')) z.ambient = 0.6;
    z._vents = [];
    for (let y = 0; y < z.h; y++) for (let x = 0; x < z.w; x++) if (z.tileAt(x, y).ch === 'v') z._vents.push({ x, y });
    z.name = airName(z.def.name);
    G.discover('n_bell');
    W.logOnce('dimwater', 'The water swallows most of your lantern\'s light. It only reaches a few steps.', 'muted');
    // a save from the old scale-1 bell keeps an old position: start this floor at its top entry (`oldMap` is set at load, below)
    if (z.data.oldMap) {
      const E = z.def.entries, onEntry = Object.keys(E).some((n) => E[n].x === z.player.x && E[n].y === z.player.y);
      if (!onEntry) { console.log('[bell] old (scale-1) save in', z.id, 'at', z.player.x + ',' + z.player.y, '-> top'); W.teleport(E.top.x, E.top.y); }
      delete z.data.oldMap;
    }
  }
  // Saves from before the scale-2 rebuild: the zone memory still has the old map's width at load, before the
  // engine re-enters the zone and forgets the old fog.
  G.on('load', () => {
    for (const id of ['bell1', 'bell2']) {
      const m = G.state.zoneMemory && G.state.zoneMemory[id], def = G.data.zones[id];
      if (m && m.w && def && m.w !== def.map[0].length) { G.zoneData(id).oldMap = true; console.log('[bell] save from the old map of', id, '(width ' + m.w + ')'); }
    }
  });

  // ---------------------------------------------------------------- currents (tiles N E S W)
  // A current pushes you one cell along its flow every CURRENT_EVERY s, unless you carry the flippers (`strongswim`).
  const FLOW = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const CURRENT_EVERY = 0.045;   // faster than you can walk either way (0.059 s a step sideways at scale 2)
  function currentFrame(z, dt) {
    const p = z.player, t = z.tileAt(p.x, p.y), f = t.flow;
    if (!f || z.dying) { z._curT = 0; return; }
    if (G.hasAbility('strongswim')) { W.logOnce('flipcurrent', 'You kick against the current in the flippers, and it hardly moves you.', 'c-good'); return; }
    z._curT = (z._curT || 0) + dt;
    if (!z._curMsg) { z._curMsg = true; G.discover('n_current'); W.logOnce('current', 'A strong current grabs you and carries you along. You can\'t swim against it with bare feet.', 'c-acc'); }
    while (z._curT >= CURRENT_EVERY) {
      z._curT -= CURRENT_EVERY;
      const [dx, dy] = FLOW[f];
      if (z.blocked(p.x + dx, p.y + dy)) break;
      W.teleport(p.x + dx, p.y + dy);
      if (!z.tileAt(p.x, p.y).flow) break;
    }
  }
  const currentTile = (dir, frames) => ({ tile: '.', name: 'a strong current', flow: dir, frames, fps: 3, color: ['#7fb8c8', '#6aa8b8'],
    desc: 'Water rushing past, full of silt and bits of hymn book.' });

  // ---------------------------------------------------------------- tiles shared by both floors
  const LEGEND = {
    '#': { tile: '#', name: 'drowned stone', color: ['#7d9ca4', '#728f98', '#86a5aa'], desc: 'Chapel stone, furred with weed.' },
    '.': { tile: '.', name: 'silt', color: ['#8fa39a', '#859890', '#97aaa0'], desc: 'Soft grey silt. Every step puts up a little cloud of it.' },
    '%': { tile: '%', name: 'kelp', color: ['#4f9a5a', '#5aa562', '#458e52'], bg: null, desc: 'Tall kelp. You can push through it, but you can\'t see through it.' },
    '=': { tile: '=', name: 'a drowned pew', solid: true, color: ['#9a7c5a', '#8c7050'], desc: 'A pew. The hymn books are still here, swollen to the size of loaves.' },
    'v': { tile: '.', name: 'a vent', glyph: '°', color: '#7a9aa8', desc: 'A crack in the floor that lets out bubbles.' },
    'a': { tile: '.', name: 'trapped air', glyph: '·', color: '#bfe8ff', desc: 'A silvery pocket of old air under the vaulting.',
      onStep(z) { airPocket(z); } },
    'r': { tile: '^', name: 'fallen masonry', glyphs: '^▲^', color: ['#7d8c88', '#6a7a76'], desc: 'Half the roof, three pews and a chandelier, in a heap. You can\'t get over it.',
      onBump(z) { feelMasonry(z); } },
    'o': { tile: '#', name: 'a hole in the stone', glyph: '●', color: '#56686e', desc: 'A dark hole in the column, big enough for an arm. Don\'t put your arm in it.' },
    'm': { tile: '#', name: 'a silt bank', glyphs: '▒▒░', color: ['#5a6e68', '#62766e', '#52665e'], desc: 'A bank of soft grey silt, piled up against the walls over a hundred years. Anything that runs into it just sinks in.' },
    'N': currentTile('N', '↑·↑:'), 'E': currentTile('E', '→·→~'), 'S': currentTile('S', '↓·↓:'), 'W': currentTile('W', '←·←~'),
  };
  // bell1's fallen roof blocks the nave from the west aisle to the east colonnade, and in the dark a cold
  // playtester spent most of their moves feeling along it (2026-11-28). The first bump maps the whole heap
  // (its cells go into the zone's remembered cells) and says where the water gets round it: the east aisle.
  function feelMasonry(z) {
    if (z.data.masonryFelt) return W.logOnce('wall:masonry', 'Fallen masonry: half the roof, three pews and a chandelier, in a heap. The way round is the east aisle.', 'muted');
    z.data.masonryFelt = true;
    for (let i = 0; i < z.w * z.h; i++) if (z.cells[i].name === 'fallen masonry') z.seen[i] = 1;
    z.seenDirty = true;
    W.log('Half the roof came down here, with three pews and a chandelier. You feel your way along the heap: it runs right across the nave, from the west aisle to the columns on the east side. Past those columns the east aisle runs on south, round the end of the heap.', 'c-acc');
    console.log('[bell] felt along the fallen masonry: heap mapped');
  }
  function airPocket(z) {
    if (!G.flag('bellAir')) { G.setFlag('bellAir'); G.findSecret('bell_air'); G.discover('n_airpocket'); }
    if (z.t - (z._airT || -99) < 20) return;
    z._airT = z.t;
    // On a held breath (no potion: the buff's total never went past HELD_BREATH) the pocket only gives
    // you another lungful, so it can't stand in for the potion (the dive gate: open, but deadly unprepared).
    const b = G.state.buffs && G.state.buffs.breath;
    if (!b || b.total <= HELD_BREATH) {
      const top = Math.max(0, HELD_BREATH - breathLeft());
      if (top > 0) G.addBuff('breath', top);
      z.name = airName(z.def.name);
      W.log('You gulp a lungful of stale air from the pocket. It\'s another fifteen seconds, and no more than that.', 'c-acc');
      console.log('[bell] air pocket on a held breath: refilled to', HELD_BREATH, 's');
      return;
    }
    const first = !G.flag('bellAirBonus');   // the +90 is paid once, on a potion breath (a held-breath visit doesn't use it up)
    if (first) G.setFlag('bellAirBonus');
    G.addBuff('breath', first ? 90 : 30);
    z.name = airName(z.def.name);
    console.log('[bell] air pocket: +' + (first ? 90 : 30) + ' s');
    W.log(first ? 'Your head comes up into a pocket of trapped air, and you can breathe. It\'s stale and smells of hymn books from 1890. (+90 s of air)' : 'You gulp some old air. (+30 s)', 'c-good');
  }
  const candle = (id, x, y) => ({ kind: 'lamp', id, x, y, cost: 10, name: 'a drowned candle', glyph: 'i', color: '#4a6a68', litColor: '#a8f0e0', lightColor: '#7fe0d0',
    radius: 4, intensity: 1.1, desc: 'A candle at the bottom of a lake. It never quite went out.',
    prompt: 'A drowned candle. Its wick is still faintly warm.\nLight it with 10 fireflies?', litMsg: 'The fireflies swim into the wick, and a small green flame burns underwater.', onLit: candleLit });
  // the sanctuary lamp: lit from the candles of this church and nothing else (the plate by its chain).
  // When the sixth candle is lit it relights on its chain in the chancel, and stays until you take it.
  const SANCTUARY = { x: 47, y: 50 };
  const sanctuarySpec = () => ({ kind: 'pickup', id: 'bell1_sanctuary', x: SANCTUARY.x, y: SANCTUARY.y, item: 'sanctuarylamp', glyph: '¤', color: '#a8f0e0', name: 'the sanctuary lamp',
    light: { radius: 3, color: '#7fe0d0', intensity: 1.1, flicker: 0.06 },
    when: () => allCandlesLit(),
    text: 'The sanctuary lamp burns on its chain with a cold green flame. You unhook it, and it goes on burning in your hand.',
    onTake: () => console.log('[bell] took the sanctuary lamp') });
  function candleLit(e, z) {
    if (!allCandlesLit() || z.find('bell1_sanctuary') || (z.data.taken || {}).bell1_sanctuary) return;
    z.spawn(sanctuarySpec());
    W.log('As the sixth candle catches, a green light comes on in the chancel, on the chain where the sanctuary lamp used to hang.', 'c-ff');
    console.log('[bell] all six candles lit: the sanctuary lamp relit in the chancel');
  }

  // Every entity spec on ground it can stand on (all sprite cells for footprints), checked on load.
  function checkPlaced(zoneId, map, ents) {
    for (const s of ents) {
      const def = s.kind === 'enemy' ? Object.assign({}, G.data.enemies[s.enemy], s) : s;
      const cells = def.sprite && def.footprint ? W.spriteCells(def) : [{ x: s.x, y: s.y }];
      for (const c of cells) {
        const ch = (map[c.y] || '')[c.x];
        const ok = ch != null && ch !== '#' && ch !== 'm' && ch !== '=' && ch !== 'r' && ch !== ' ' && (ch !== 'o' || s.enemy === 'eel');
        if (!ok) throw new Error('[' + zoneId + '] entity ' + (s.id || s.kind) + ' cell ' + c.x + ',' + c.y + ' is on "' + ch + '"');
      }
    }
  }

  // ======================================================================
  // bell1 creatures
  // ======================================================================
  // --- eels: live in a hole ('o' tile) in a column, facing out along `dir`. When you are in line with
  // the hole within EEL_REACH, its eyes show (the tell) and the strike line is telegraphed; then it
  // shoots out along it, bites whatever is there, stays out (hittable), and pulls back in.
  const EEL_REACH = 8;   // fine cells
  function eelSprite(e, n) {
    const [dx, dy] = e.dir;
    const body = '●' + '~'.repeat(Math.max(0, n - 1)) + (n > 0 ? 'S' : '');
    if (dx > 0) return { sprite: [body], anchor: { x: 0, y: 0 } };
    if (dx < 0) return { sprite: [[...body].reverse().join('')], anchor: { x: body.length - 1, y: 0 } };
    const col = [...body].map((c) => (c === '~' ? '¦' : c));
    if (dy > 0) return { sprite: col, anchor: { x: 0, y: 0 } };
    return { sprite: col.slice().reverse(), anchor: { x: 0, y: col.length - 1 } };
  }
  function eelShape(e, n) { const s = eelSprite(e, n); e.sprite = s.sprite; e.spriteAnchor = s.anchor; e.out = n; }
  function eelLane(e, z) {
    const [dx, dy] = e.dir, cells = [];
    for (let i = 1; i <= EEL_REACH; i++) {
      const x = e.x + dx * i, y = e.y + dy * i;
      if (!z.inside(x, y) || z.tileSolid(x, y, e) || z.entitiesAt(x, y).some((o) => o !== e && o.solid && o.kind !== 'enemy')) break;
      cells.push({ x, y });
    }
    return cells;
  }
  function eelAI(e, z, dt) {
    if (e.shield) return shieldEelAI(e, z, dt);   // the Pike's shielders (bell2, from 60%)
    if (!e.dir) return W.ai.chase(e, z, dt);   // a free eel: chases like any eel would
    const p = z.player;
    if (e.st === 'out') {
      e.stT -= dt;
      if (e.stT <= 0) { eelShape(e, 0); e.st = 'in'; e.stT = 1.2; }
      return;
    }
    if (e.st === 'tell') {
      e.stT -= dt;
      if (e.stT > 0) return;
      // strike along the lane: as far as it is open
      const lane = eelLane(e, z);
      let n = lane.length;
      const hitAt = lane.findIndex((c) => c.x === p.x && c.y === p.y);
      if (hitAt >= 0) { n = hitAt; hurt(e.atk, 'an eel'); knockAir(z, 5, 'An eel shoots out of its hole and bites you.'); }
      // point blank (you are right at the hole) it bites from inside and never comes out over you
      if (n > 0) { eelShape(e, n); e.st = 'out'; e.stT = 1.6; } else { eelShape(e, 0); e.st = 'in'; e.stT = 1.2; }
      return;
    }
    if (e.stT > 0) { e.stT -= dt; return; }
    const lane = eelLane(e, z);
    if (lane.some((c) => c.x === p.x && c.y === p.y)) {
      e.st = 'tell'; e.stT = 0.45; e.engaged = true;
      eelShape(e, 0); e.sprite = ['ö'];
      // an eyeline, not squares (52-enemy-behaviour.md 3.4): its eyes in the hole and a pale tint along the lane
      W2.telegraph(z, lane, 0.45, () => {}, '#b8e8c8', { style: 'lane', tag: 'eel' });
      if (!z.data.eelSeen) { z.data.eelSeen = true; G.discover('n_eel'); W.log('Two small eyes open in a hole in the column, right in line with you.', 'c-bad'); }
    } else { eelShape(e, 0); e.engaged = false; }
  }
  // Ordinary drops (51-bosses-economy.md section 2) are set by js/content/economy.js over these defs; the
  // Pike's adds (phase-2 eels, the crypt's jellies) pay a tenth (ADD_DROPS), set on their specs here.
  // atk 19: T3 bite (52-enemy-behaviour.md 2a; was 16)
  G.registerEnemy({ id: 'eel', name: 'eel', glyph: 'S', color: '#7aa08a', hp: 30, atk: 19, def: 2, speed: 3.2, attackSpeed: 1.2, sight: 7, swims: true,
    footprint: true, sprite: ['●'], spriteAnchor: { x: 0, y: 0 },
    spriteColor: (ch) => (ch === '●' ? '#56686e' : ch === 'ö' ? '#e8f0a0' : ch === 'S' ? '#a0c8a8' : '#6a907a'),
    drops: { fireflies: [8, 14] }, desc: 'A long, angry eel that lives in a hole in a column. It shoots out to bite anything lined up with its hole, and only stays out for a moment before it goes back in.', ai: eelAI,
    // inside its hole it can't be reached
    onDamage(e, amount, opts, z) {
      if (e.dir && !(e.out > 0)) { W.logOnce('eelin', 'The eel is back in its hole, out of reach.', 'muted'); return 0; }
      // a blow on a shield eel coiled round the bell knocks it off: it comes for you (shieldEelAI)
      if (e.shield && e.st === 'coil') { e.st = 'hunt'; e.stT = EEL_HUNT; G.addCount('pikeEelKnocked'); W.log('You knock the eel off the bell, and it comes for you.', 'c-good'); }
      return amount;
    } });
  // The Pike's shield eels (52-enemy-behaviour.md 4.4 point 2). 'swim': from the silt bank to its side of the bell;
  // 'coil': on the cell beside the bell's middle (side -1 west, 1 east), moving with it as it rolls; 'hunt': knocked
  // off, it chases you EEL_HUNT s; 'dive': into the silt, back on the bell EEL_DIVE s later (hidden and not solid meanwhile).
  function coilSpot(z, e) { const b = bellEnt(z); return b ? { x: b.x + e.side * 4, y: b.y - 1 } : null; }
  function shieldEelAI(e, z, dt) {
    const spot = coilSpot(z, e); if (!spot) return;
    if (e.st === 'coil') {
      if (e.x !== spot.x || e.y !== spot.y) {
        if (!z.blocked(spot.x, spot.y) && !(spot.x === z.player.x && spot.y === z.player.y)) { e.x = spot.x; e.y = spot.y; }
        else if (Math.abs(e.x - spot.x) + Math.abs(e.y - spot.y) > 2) { e.st = 'dive'; e.stT = EEL_DIVE; e.hidden = true; e.solid = false; }   // the bell rolled off without it
      }
      return;
    }
    if (e.st === 'hunt') {
      if ((e.stT -= dt) <= 0) { e.st = 'dive'; e.stT = EEL_DIVE; e.hidden = true; e.solid = false; z.float(e.x, e.y, '~', '#7aa08a', 0.6); W.logOnce('eeldive', 'The eel dives into the silt.', 'muted'); return; }
      return W.ai.chase(e, z, dt);
    }
    if (e.st === 'dive') {
      if ((e.stT -= dt) > 0) return;
      if (z.blocked(spot.x, spot.y) || (spot.x === z.player.x && spot.y === z.player.y)) { e.stT = 0.3; return; }
      e.x = spot.x; e.y = spot.y; e.hidden = false; e.solid = true; e.st = 'coil';
      z.float(e.x, e.y - 1, '~', '#7aa08a', 0.6);
      W.logOnce('eelcoil', 'An eel comes up out of the silt and wraps itself round the bell.', 'c-bad');
      return;
    }
    // 'swim': to the bell
    e.stT -= dt;
    const d = Math.abs(e.x - spot.x) + Math.abs(e.y - spot.y);
    if (d === 0) { e.st = 'coil'; W.logOnce('eelcoil', 'An eel comes up out of the silt and wraps itself round the bell.', 'c-bad'); return; }
    if (e.stT <= 0) { e.st = 'dive'; e.stT = 0.5; e.hidden = true; e.solid = false; return; }
    if (e.moveCd > 0) return;
    const dx = Math.sign(spot.x - e.x), dy = Math.sign(spot.y - e.y);
    if (!W.ai.step(e, z, dx, dy) && !W.ai.step(e, z, dx, 0)) W.ai.step(e, z, 0, dy);
  }
  const coiledEels = (z) => z.entities.filter((q) => q.shield && !q.dead && q.st === 'coil');

  // --- glow jellies: 3x2. Drift towards the brightest light near them; swell and sting around themselves.
  const JELLY = ['(ö)', "'''"], JELLY_SWELL = ['(Ö)', "\\|/"];
  const JELLY_SLOW = 3;   // s `slowed` from a sting
  function jellyAI(e, z, dt) {
    const p = z.player;
    if (e.swellT > 0) {
      e.swellT -= dt;
      if (e.swellT <= 0) {
        e.sprite = JELLY;
        if (e.ring.some((c) => c.x === p.x && c.y === p.y)) {
          hurt(e.atk, 'a glow jelly');
          W.status.add('slowed', { s: JELLY_SLOW });   // the sting numbs you (52 section 3.4)
          W.log(G.count('jellyStung') ? 'The jelly stings you.' : 'The jelly stings you, and your arms and legs go numb and slow.', 'c-bad');
          G.addCount('jellyStung');
        }
        e.swellCd = 2.2;
      }
      return;
    }
    if (e.swellCd > 0) e.swellCd -= dt;
    const body = W.spriteCells(e);
    const close = body.some((c) => Math.abs(c.x - p.x) <= 2 && Math.abs(c.y - p.y) <= 1);
    if (close && !(e.swellCd > 0)) {
      const own = new Set(body.map((c) => c.x + ',' + c.y)), ring = [];
      for (const c of body) for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
        const x = c.x + dx, y = c.y + dy, k = x + ',' + y;
        if (own.has(k) || !z.inside(x, y) || z.tileSolid(x, y, e)) continue;
        own.add(k); ring.push({ x, y });
      }
      e.ring = ring; e.swellT = 0.6; e.sprite = JELLY_SWELL; e.engaged = true;
      G.discover('n_jelly');
      // its own swelling glow, not squares (52 section 3.4): real light on the ring that brightens over the swell
      W2.telegraph(z, ring, 0.6, () => {}, '#c89af0', { style: 'light', light: { color: '#d8a8ff', intensity: 0.9, ramp: true }, tag: 'jelly' });
      W.logOnce('jellyswell', 'The jelly swells up and goes bright.', 'c-bad');
      return;
    }
    if (e.moveCd > 0) return;
    // the brightest light nearby: an angler's lure or a mirror's glint (W.brightestNear, Items v2), then a lit
    // candle, then your lantern
    let tx = p.x, ty = p.y, best = man(e, p) <= W.S(7) ? 1 : 0;
    for (const q of z.entities) if (q.kind === 'lamp' && q.isLit && man(q, e) <= W.S(6) && 1.2 > best) { best = 1.2; tx = q.x; ty = q.y; }
    const bn = W.brightestNear(e.x, e.y, W.S(6));
    // a jelly that drifts onto an angler's lure takes it (dark for a while)
    if (bn.kind === 'lure' && W.spriteCells(e).some((c) => Math.abs(c.x - bn.x) + Math.abs(c.y - bn.y) <= 1)) W.takeLure(e);
    else if (bn.kind !== 'player') { best = 2; tx = bn.x; ty = bn.y; if (!e._brightLog) { e._brightLog = true; console.log('[bell] jelly', e.id, 'drifts to the', bn.kind, 'at', bn.x + ',' + bn.y); } }
    if (!best) { e.moveCd = 0.5; const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][G.irand(0, 3)]; if (man({ x: e.x + d[0], y: e.y + d[1] }, e.home) <= W.S(4)) W.ai.step(e, z, d[0], d[1]); return; }
    const dx = Math.sign(tx - e.x), dy = Math.sign(ty - e.y);
    if (!W.ai.step(e, z, dx, dy) && !W.ai.step(e, z, dx, 0)) W.ai.step(e, z, 0, dy);
  }
  // spriteAlways (while any of it is in your line of sight: the engine's spriteAlways alone ignores line of
  // sight): a jelly is a light in the dark (a cold playtest couldn't make out the crypt's jellies)
  const inSight = (e, z) => W.spriteCells(e).some((c) => z.inside(c.x, c.y) && z.los[c.y * z.w + c.x] === 1);
  // hp 28 (Items v2 1c, was 22: at the T3 ceiling an iron sword killed one in a single blow)
  // atk 19: T3 bite (52-enemy-behaviour.md 3.4; was 13), and the sting slows you
  G.registerEnemy({ id: 'jelly', name: 'glow jelly', glyph: 'ö', color: '#d0a0f0', hp: 28, atk: 19, def: 0, speed: 0.8, attackSpeed: 0.8, sight: 4, swims: true,
    sprite: JELLY, spriteAnchor: { x: 1, y: 0 }, footprint: true, spriteAlways: true,
    spriteColor: (ch, i, j, e) => (e.swellT > 0 ? '#f4d8ff' : j === 1 ? '#a07ac0' : '#d0a0f0'),
    light: { radius: 3, color: '#c89af0', intensity: 0.75, flicker: 0.2 },
    drops: { fireflies: [6, 10] }, desc: 'A jelly with a light in it. It stings.', ai: jellyAI,
    onTick(e, dt, z) { e.spriteAlways = inSight(e, z); } });

  // --- anglers (52-enemy-behaviour.md 3.4: a decoy light; the bait is not where the mouth is). The bait (kind
  // `anglerbait`, a small light named like a candle flame, not solid) bobs in a slow arc on a string ANGLER.reach
  // fine cells out from the body, which sits dark against the stone (no light of its own, drawn only where light
  // falls). A faint string shows from the bait toward the dark end. Come within ANGLER.notice scale-1 cells of the
  // bait and the dark shape beside it shifts (ANGLER.tell s: a float on its body, a sound word), then the mouth comes
  // at you out of the dark along the string and bites: ANGLER.bite raw (T3 heavy) and it swallows some of your light
  // (`dark` -2 for 5 s). Then it backs off home. Up close it bites like any fish (atk, T3 bite). A flash dazzles it
  // (the engine's daze) and shows its body for a moment. It guards its spot: it never leaves ANGLER.leash of home.
  const ANGLER_BODY = ['.-.', 'VVV'], ANGLER_OPEN = ['/-\\', 'VVV'], ANGLER_A = { x: 1, y: 0 };
  const ANGLER = { reach: 10, notice: 3, tell: 0.5, lungeSpeed: 30, backSpeed: 8, bite: 36, dark: { n: 2, s: 5 }, cd: 2.5, leash: 16 };
  const LURE_DROP = 0.15, LURE_SURE = 4;
  const anglerFits = (z, e, x, y) => W.spriteCells({ x, y, sprite: ANGLER_BODY, spriteAnchor: ANGLER_A }).every((c) => z.inside(c.x, c.y) && !z.tileSolid(c.x, c.y, e) && !(c.x === z.player.x && c.y === z.player.y) && !z.entitiesAt(c.x, c.y).some((o) => o !== e && o.solid));
  // one step at a time along a short breadth-first route for its whole body (round the columns), within its leash;
  // `goal(x, y)` says where it wants its anchor. True once there.
  function anglerRoute(e, z, goal) {
    const key = (x, y) => x + ',' + y, from = new Map([[key(e.x, e.y), null]]), q = [[e.x, e.y]];
    for (let h = 0; h < q.length && h < 600; h++) {
      const [x, y] = q[h];
      if (goal(x, y)) {
        const path = [];
        for (let cur = [x, y]; cur && (cur[0] !== e.x || cur[1] !== e.y); cur = from.get(key(cur[0], cur[1]))) path.unshift(cur);
        return path.length ? path : null;
      }
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + ax, ny = y + ay, k = key(nx, ny);
        if (from.has(k) || Math.abs(nx - e.home.x) + Math.abs(ny - e.home.y) > ANGLER.leash || !anglerFits(z, e, nx, ny)) continue;
        from.set(k, [x, y]); q.push([nx, ny]);
      }
    }
    return null;
  }
  function anglerMove(e, z, goal, dt, speed) {
    if (goal(e.x, e.y)) return true;
    e.mv = (e.mv || 0) + dt * speed;
    while (e.mv >= 1) {
      e.mv -= 1;
      // the route is worked out again only when it runs out, is blocked, or is 0.3 s old (you move): a breadth-first
      // search every step was ~30 a second per lunging angler (review)
      let next = e.path && e.path[0];
      if (!next || z.t > e.pathT + 0.3 || Math.abs(next[0] - e.x) + Math.abs(next[1] - e.y) !== 1 || !anglerFits(z, e, next[0], next[1])) {
        e.path = anglerRoute(e, z, goal); e.pathT = z.t; next = e.path && e.path[0];
      }
      if (!next) { e.mv = 0; return false; }
      e.path.shift(); e.x = next[0]; e.y = next[1];
      if (goal(e.x, e.y)) return true;
    }
    return false;
  }
  // a body position with a cell next to you
  const besideYou = (z) => (x, y) => W.spriteCells({ x, y, sprite: ANGLER_BODY, spriteAnchor: ANGLER_A }).some((c) => Math.abs(c.x - z.player.x) + Math.abs(c.y - z.player.y) === 1);
  // where its string goes: the direction from home with the most open water, out to ANGLER.reach
  function anglerString(e, z) {
    let best = null;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a) / 2;
      let n = 0;
      for (let d = 1; d <= ANGLER.reach; d++) { const x = Math.round(e.x + dx * d), y = Math.round(e.y + dy * d); if (!z.inside(x, y) || z.tileSolid(x, y, e)) break; n = d; }
      if (!best || n > best.n) best = { a, n };
    }
    e.stringA = best.a; e.stringN = Math.max(4, best.n);
  }
  function baitOf(e, z) {
    if (e.bait && !e.bait.dead && z.entities.includes(e.bait)) return e.bait;
    if (e.dead) return null;
    if (e.stringA == null) anglerString(e, z);
    e.bait = z.spawn({ kind: 'anglerbait', id: (e.id || 'angler') + '_bait', x: e.x, y: e.y, owner: e.id });
    placeBait(e, z);
    return e.bait;
  }
  // the bait bobs in a slow arc at the end of its string (an honest candle doesn't move)
  function placeBait(e, z) {
    const b = e.bait; if (!b) return;
    const t = z.t * 0.8 + (e._ph || (e._ph = Math.random() * 6));
    const a = e.stringA + Math.sin(t) * 0.35, d = e.stringN * (0.85 + 0.15 * Math.cos(t * 1.3));
    const hx = e.st === 'lunge' || e.st === 'back' ? e.x : e.home.x, hy = e.st === 'lunge' || e.st === 'back' ? e.y : e.home.y;
    let x = Math.round(hx + Math.cos(a) * d), y = Math.round(hy + Math.sin(a) * d / 2);
    if (!z.inside(x, y) || z.tileSolid(x, y)) { x = b.x; y = b.y; }
    b.x = x; b.y = y;
  }
  function anglerAI(e, z, dt) {
    const p = z.player, bait = baitOf(e, z);
    if (!bait) return;
    placeBait(e, z);
    e.lungeCd = (e.lungeCd || 0) - dt; e.atkCd2 = (e.atkCd2 || 0) - dt;
    if (e.shownT > 0) e.shownT -= dt;
    e.spriteAlways = e.shownT > 0;
    const adj = W.spriteCells(e).some((c) => Math.abs(c.x - p.x) + Math.abs(c.y - p.y) === 1);
    if (e.st === 'tell') {
      if ((e.tellT -= dt) <= 0) { e.st = 'lunge'; e.lungeT = 1.2; e.sprite = ANGLER_OPEN; }
      return;
    }
    if (e.st === 'lunge') {
      e.lungeT -= dt;
      if (adj) {
        hurt(ANGLER.bite, 'an angler', { dark: ANGLER.dark });
        z.float(p.x, p.y - 1, 'GULP', '#9ff0d0', 0.8);
        W.log(G.count('anglerBit') ? 'The angler bites you and gulps down some of your light.' : 'A mouth full of teeth comes at you out of the dark beside the little light. It bites, and gulps down some of your light with it.', 'c-bad');
        G.addCount('anglerBit');
        e.st = 'back'; e.sprite = ANGLER_BODY; e.lungeCd = ANGLER.cd;
        return;
      }
      if (e.lungeT <= 0) { e.st = 'back'; e.sprite = ANGLER_BODY; e.lungeCd = ANGLER.cd; W.logOnce('anglermiss', 'Something big snaps shut in the dark where you were.', 'muted'); return; }
      anglerMove(e, z, besideYou(z), dt, ANGLER.lungeSpeed);
      return;
    }
    // up close it bites like any fish
    if (adj && e.atkCd2 <= 0) { e.atkCd2 = 1.1; hurt(e.atk, 'an angler'); e.engaged = true; return; }
    if (e.st === 'back') {
      if (anglerMove(e, z, (x, y) => x === e.home.x && y === e.home.y, dt, ANGLER.backSpeed) || (e.backT = (e.backT || 0) + dt) > 6) { e.st = null; e.backT = 0; }
      return;
    }
    // waiting in the dark: you come near the light
    const nearBait = W.screenDist(p.x - bait.x, p.y - bait.y) <= W.screenDist(W.S(ANGLER.notice), 0);
    if (nearBait && e.lungeCd <= 0 && z.los[p.y * z.w + p.x] === 1) {
      e.st = 'tell'; e.tellT = ANGLER.tell; e.engaged = true;
      for (const c of W.spriteCells(e)) if (!W2.occupied(z, c.x, c.y)) z.float(c.x, c.y, '~', '#3e5a56', ANGLER.tell, true);   // a dark shape shifts beside the light
      z.float(e.x, e.y - 1, 'glk', '#6a8a80', 0.6);
      G.discover('n_angler');
      W.logOnce('anglertell', 'A dark shape moves in the water beside the little light.', 'c-bad');
    }
  }
  G.registerEntityKind('anglerbait', {
    layer: 1,
    verb: () => null,
    defaults: { solid: false, glyph: '·', color: '#9ff0d0', name: 'a small light', desc: 'A small light, down in the dark.',
      light: { radius: 2.5, color: '#9ff0d0', intensity: 0.9, flicker: 0.15 } },
    onTick(b, dt, z) {
      const e = z.find(b.owner);
      if (!e || e.dead) { z.remove(b); return; }
      // the string: a few faint specks from the light back toward the dark end, where your light reaches
      if ((b._strT = (b._strT || 0) - dt) > 0) return;
      b._strT = 0.25;
      const n = Math.max(Math.abs(e.x - b.x), Math.abs(e.y - b.y));
      for (let i = 1; i < Math.min(n, 5); i++) {
        const x = Math.round(b.x + (e.x - b.x) * i / n), y = Math.round(b.y + (e.y - b.y) * i / n);
        if (z.canSee(x, y) && !W2.occupied(z, x, y)) z.float(x, y, '\'', '#4a7068', 0.3, true);
      }
    },
  });
  G.registerEnemy({ id: 'angler', name: 'angler', glyph: 'V', color: '#3e5a56', hp: 48, atk: 19, def: 3, speed: 2, attackSpeed: 0.9, sight: 3, swims: true,
    sprite: ANGLER_BODY, spriteAnchor: ANGLER_A, footprint: true,
    spriteColor: (ch, i, j, e) => (ch === 'V' ? (e.st === 'lunge' || e.st === 'tell' ? '#e8e0d0' : '#6a7a70') : '#3e5a56'),
    drops: { fireflies: [16, 24] }, desc: 'A fish that is mostly mouth and teeth, sitting dark against the stone at the end of its own little light.', ai: anglerAI,
    onFlash(e, z) {
      e.stun = Math.max(e.stun || 0, 1.2); e.shownT = 1.5; e.st = e.st === 'lunge' || e.st === 'tell' ? 'back' : e.st; e.sprite = ANGLER_BODY;
      W.logOnce('anglerflash', 'The flash shows a big dark fish with a mouth full of teeth at the other end of the little light\'s string.', 'c-acc');
    },
    // the angler's lure (Items v2): LURE_DROP a kill (x W.LUCKY with `lucky`), always on the LURE_SURE-th kill
    onDeath(e, z) {
      if (e.bait) z.remove(e.bait);
      const n = G.addCount('anglersKilled');
      if (G.has('anglerlure')) return;
      const chance = Math.min(1, LURE_DROP * (G.hasAbility('lucky') ? W.LUCKY : 1)), roll = Math.random();
      if (n < LURE_SURE && roll >= chance) return;
      G.give('anglerlure');
      W.log('The light on the angler\'s string is still glowing. You snap it off and tie it to a stick.', 'c-acc');
      console.log('[bell] angler', e.id, 'gave its lure (angler kill #' + n + (n >= LURE_SURE ? ', sure' : ', roll ' + roll.toFixed(2) + ' < ' + chance) + ')');
    } });

  // ======================================================================
  // bell1: the drowned nave (104 x 60)
  // ======================================================================
  function buildNave() {
    const K = G.mapkit.grid(104, 60, '#', 31);
    K.rect(50, 1, 54, 2, '.');                    // the steps' landing
    K.rect(30, 3, 66, 9, '.');                    // the narthex
    K.rect(47, 10, 57, 10, '.');                  // doorway into the nave
    K.rect(30, 11, 74, 46, '.');                  // the nave and its aisles
    // colonnades: 2x2 columns between the nave and the side aisles
    for (const cx of [36, 67]) for (let y = 13; y <= 43; y += 6) K.rect(cx, y, cx + 1, y + 1, '#');
    // pews: two blocks either side of a 7-wide central aisle
    for (let y = 14; y <= 41; y += 3) { K.rect(41, y, 47, y, '='); K.rect(57, y, 63, y, '='); }
    // a few pews broke and floated off
    for (const [x0, x1, y] of [[40, 44, 26], [60, 64, 32], [57, 61, 17], [43, 47, 38]]) K.rect(x0, y, x1, y, '.');
    // the west aisle current flows north to the narthex
    K.rect(30, 12, 33, 46, 'N'); K.rect(34, 3, 37, 9, '.'); K.rect(30, 10, 33, 11, 'N'); K.rect(34, 10, 37, 11, '.');
    K.rect(30, 20, 33, 24, '.');   // still water in front of the vestry door, so the vestry is open without flippers
    // the vestry (west)
    K.rect(8, 16, 26, 28, '.'); K.rect(27, 21, 29, 23, '.');
    K.rect(10, 18, 13, 19, '='); K.rect(20, 26, 24, 26, '=');
    // the east side chapel: kelp in front, the air pocket under the vaulting at the back
    K.rect(80, 17, 98, 35, '.'); K.rect(75, 25, 79, 27, '.');
    K.disc(86, 26, 6.5, 8.5, '%'); K.rect(93, 21, 97, 31, '%'); K.rect(94, 23, 97, 29, 'a');
    // the bell-ringers' loft (north-east), up a current that flows out west
    K.rect(67, 4, 89, 6, 'W'); K.rect(90, 2, 100, 12, '.'); K.rect(96, 10, 99, 11, '=');
    // the chancel (south) and the steps down
    K.rect(38, 47, 66, 55, '.'); K.rect(50, 56, 54, 58, '.');
    // kelp beds in the nave and aisles
    K.disc(72, 20, 2, 5, '%'); K.disc(44, 30, 3, 1.4, '%'); K.disc(61, 23, 3, 1.4, '%'); K.disc(58, 50, 4, 2, '%'); K.disc(16, 25, 3, 2, '%');
    // the roof fell in across the nave: a bank of masonry and broken pews from the west aisle to the east
    // colonnade, so the way south is the east aisle (or, with flippers, down the west current)
    K.rect(34, 27, 66, 29, 'r'); for (const [x, y] of [[40, 26], [47, 26], [55, 30], [61, 26], [44, 30], [36, 30]]) K.set(x, y, 'r');
    K.rect(67, 27, 68, 29, 'r');
    // eel holes in the columns (each faces into an aisle)
    for (const h of EEL_HOLES) K.set(h.x, h.y, 'o');
    // vents
    for (const [x, y] of [[52, 20], [52, 33], [45, 50], [22, 20], [71, 40], [95, 6], [86, 33]]) K.set(x, y, 'v');
    for (let x = 0; x < 104; x++) { K.set(x, 0, '#'); K.set(x, 59, '#'); }
    for (let y = 0; y < 60; y++) { K.set(0, y, '#'); K.set(103, y, '#'); }
    return K.rows();
  }
  // holes on the aisle faces of the columns: x/y of the hole cell, dir = the way the eel strikes
  // The east aisle is the way south, so two eels live at its ends and strike along it.
  const EEL_HOLES = [
    { id: 'bell1_eel1', x: 37, y: 19, dir: [1, 0] }, { id: 'bell1_eel2', x: 67, y: 25, dir: [-1, 0] },
    { id: 'bell1_eel3', x: 72, y: 10, dir: [0, 1] }, { id: 'bell1_eel4', x: 68, y: 37, dir: [1, 0] },
    { id: 'bell1_eel5', x: 37, y: 43, dir: [1, 0] }, { id: 'bell1_eel6', x: 71, y: 47, dir: [0, -1] },
    { id: 'bell1_eel7', x: 75, y: 31, dir: [-1, 0] },
  ];
  const NAVE = buildNave();
  const BELL1_ENTS = [
    { kind: 'exit', id: 'bell1_up', x: 52, y: 1, to: 'lake', at: 'island', glyph: '<', color: '#cfe8ff', name: 'the steps up', desc: 'Steps up to the island and the air.' },
    { kind: 'exit', id: 'bell1_down', x: 52, y: 58, to: 'bell2', at: 'top', glyph: '>', color: '#6fc3e8', name: 'the steps down to the crypt', desc: () => (G.flag('dawn') ? 'Steps going further down, where the water is cold and still.' : 'Steps going further down, where the water is dark and still.'),
      text: 'You go down, and the water gets colder. Something large moves a long way off, then goes still.' },
    { kind: 'sign', id: 'bell1_hymns', x: 41, y: 48, name: 'the hymn board', color: '#8a7050', desc: 'A hymn board with the numbers still up.',
      text: 'HYMNS FOR THE DAY\n\n   12\n   12\n   12\n   12\n\n(The vicar always picked hymn twelve, for noon.)' },
    // the sanctuary lamp's plate and chain (the lamp comes back when all six candles are lit: candleLit)
    { kind: 'sign', id: 'bell1_sanctuary_plate', x: SANCTUARY.x, y: SANCTUARY.y - 2, name: 'a brass plate', color: '#b09050', desc: 'A brass plate on the chancel wall, with a chain hanging under it.',
      text: () => 'THE SANCTUARY LAMP\nis lit from the candles of this church,\nand from nothing else.\n\n' + (G.has('sanctuarylamp') ? '(You have the lamp. The chain is empty.)' : allCandlesLit() ? '(The lamp is back on its chain, burning green.)' : '(The chain under the plate is empty, and the lamp is nowhere to be seen.)') },
    sanctuarySpec(),
    { kind: 'chest', id: 'bell1_vestry', x: 11, y: 22, fireflies: 120, items: [{ id: 'healpotion', q: 1 }],
      text: 'You open the vestry chest. Inside are a moth-eaten cassock, a healing potion and a huddle of fireflies that have been hiding here since the flood.' },
    // the sexton's boathook, on two nails over the vestry chest
    { kind: 'pickup', id: 'bell1_boathook', x: 11, y: 20, item: 'boathook', glyph: '/', color: '#b0a080', name: 'a boathook',
      text: 'A long boathook hangs on two nails over the vestry chest, with SEXTON burnt into the pole. Somebody has chalked a note on the wall beside it: "For jellies. Hit them from out here, not from in there." You lift it down.',
      onTake: () => console.log('[bell] took the sexton\'s boathook') },
    // wishing pennies (51-bosses-economy.md section 3: the bell has 3; the third is under the drowned bell in bell2)
    { kind: 'pickup', id: 'bell1_penny1', x: 91, y: 11, item: 'penny', glyph: 'o', color: '#7a9a6a', name: 'a green penny',
      text: 'Under the ringers\' bench there\'s an old green penny with a hole in it. Somebody wished on it once.' },
    { kind: 'pickup', id: 'bell1_penny2', x: 97, y: 29, item: 'penny', glyph: 'o', color: '#7a9a6a', name: 'a green penny',
      text: 'In the silt under the air pocket there\'s an old green penny with a hole in it.' },
    { kind: 'pickup', id: 'bell1_helmet', x: 97, y: 5, item: 'divinghelm', name: 'a diving helmet',
      text: 'A brass diving helmet, sitting on the ringers\' bench as if somebody had just taken it off. The glass is cracked.' },
    { kind: 'thing', id: 'bell1_ropes', x: 93, y: 3, glyph: '§', color: '#a08a60', name: 'the bell ropes', verb: null, desc: 'Three bell ropes hanging from the ceiling. The bell they rang is a floor further down, and they don\'t reach.' },
    candle('bell1_c1', 40, 4), candle('bell1_c2', 64, 4), candle('bell1_c3', 35, 33), candle('bell1_c4', 70, 34), candle('bell1_c5', 14, 26), candle('bell1_c6', 62, 53),
    ...EEL_HOLES.map((h) => ({ kind: 'enemy', enemy: 'eel', id: h.id, x: h.x, y: h.y, dir: h.dir })),
    { kind: 'enemy', enemy: 'jelly', id: 'bell1_jelly1', x: 52, y: 22 },
    { kind: 'enemy', enemy: 'jelly', id: 'bell1_jelly4', x: 72, y: 39 },
    { kind: 'enemy', enemy: 'jelly', id: 'bell1_jelly2', x: 18, y: 20 },
    { kind: 'enemy', enemy: 'jelly', id: 'bell1_jelly3', x: 52, y: 44 },
    { kind: 'enemy', enemy: 'angler', id: 'bell1_angler1', x: 72, y: 44 },
    { kind: 'enemy', enemy: 'angler', id: 'bell1_angler2', x: 84, y: 34 },
  ];
  checkPlaced('bell1', NAVE, BELL1_ENTS);
  G.registerZone(underwater({
    id: 'bell1', name: 'the sunken bell', music: 'sunken-bell',
    spawn: { x: 52, y: 3 },
    entries: { top: { x: 52, y: 3 }, bottom: { x: 52, y: 56 } },
    map: NAVE,
    legend: LEGEND,
    entities: BELL1_ENTS,
    onEnter(z) {
      enterWater(z);
      // the exit's `text` is a plain string (not read through W.txt), so it is set per visit here
      if (G.flag('pikeDead')) { const d = z.find('bell1_down'); if (d) d.text = 'You go down, and the water gets colder. Nothing moves down there now.'; }
      console.log('[bell] enter bell1, breath', breathLeft());
    },
    onFrame(z, dt) { waterFrame(z, dt); anglerSpits(z); },
  }));
  // A signpost for the Pike's jellies (51-bosses-economy.md 1.4): once ever, when a jelly drifts up to an
  // angler where you can see both, the angler snaps at it and spits it out ("jellies sting from inside").
  function anglerSpits(z) {
    if (G.flag('jellySpat')) return;
    for (const a of z.entities) {
      if (a.enemy !== 'angler' || a.dead || !z.canSee(a.x, a.y)) continue;
      const j = z.entities.find((q) => q.enemy === 'jelly' && !q.dead && W.spriteCells(q).some((c) => Math.abs(c.x - a.x) <= 2 && Math.abs(c.y - a.y) <= 2));
      if (!j) continue;
      G.setFlag('jellySpat');
      a.shownT = 1.5;
      z.float(a.x, a.y - 1, 'snap', '#e8e0d0', 0.9);
      const away = Math.sign(j.y - a.y) || -1;
      for (let k = 0; k < 3; k++) { j.moveCd = 0; W.ai.step(j, z, 0, away); }
      W.hint('The angler snaps at a jelly, and spits it straight out again.');
      console.log('[bell] angler', a.id, 'spat out', j.id);
      return;
    }
  }

  // ======================================================================
  // THE PIKE (bell2). One enemy with a 12x3 sprite and a footprint. It faces left or right.
  //   circle: keeps its distance in the dark, only its eyes show.
  //   suck:   'gills' (cone telegraphed GILLS s), then 'suck' (SUCK s): pulls you towards its mouth;
  //           at the mouth it chomps (28 raw, -20 s air) and spits you out. Stone breaks the pull.
  //   lure:   a lit lure in sight draws it: it swims to it and worries it (WORRY s), then smashes it.
  //   rush:   (phase 2+) the lane along your row is telegraphed, then it swims through it.
  //   rung:   the drowned bell rang within BELL_REACH of it: rigid and open (blows land) for a while
  //           (only CLANK_OPEN s when the bell was jammed and only clanked). `helpless` is set (the felling axe).
  //   flee:   it sucked a glow jelly down (JELLY_STING, ignores the scales) and thrashes away for FLEE s.
  // Every blow that lands outside 'rung' glances off its scales (onDamage -> 0).
  // The rebuild (docs/wiki/51-bosses-economy.md 1.4, "Ring, roll and feed"): the bell ROLLS BELL_ROLL cells
  // away from you on every push (ringBell/rollFrame), so no single bell spot works; jellies are a second
  // damage route (pikeSuck pulls a jelly in the cone before you); from 30% every stroke stirs a silt cloud.
  // ======================================================================
  const PIKE_HP = 960;
  // GILLS: the suck's warning. 1.0 s since the behaviour pass (2026-11-29: the chomp went 28 -> 52 and the answer bot died in 3 of 10;
  // at 1.0 the gills are the first knob 50-pilot-redesign.md names). 0.6 s until a cold playtest (2026-11-28) said the pull "often fired before I
  // could react"; 0.8 s now that the Pike's whole body shows in the dark, so the side-on stop reads too.
  const BELL_REACH = 16, GILLS = 1.0, SUCK = 1.6, WORRY = 2.5;
  const JELLY_STING = 50, FLEE = 3, JELLY_PULL = 0.05;   // a swallowed jelly: damage, flee time; s per cell a jelly is sucked
  // After a jelly it won't open its mouth with a jelly in front of it for JELLY_WARY s, so jellies that just hang
  // round a player who stands still don't feed it by themselves (a pillar-hiding bot won on 14 jellies at 70 each; at 25 s it still took the Pike to 60 hp before drowning).
  const JELLY_WARY = 45;
  const CLANK_OPEN = 1;   // s rigid after a jammed bell's clank (a camper bot won on 62 clanks at half the window)
  const RING_LONG_BELL = 1.25;   // the tuning fork (`ringlong`, Items v2 4a): the rigid window, and a clank's, x this
  const ADD_DROPS = { eel: { fireflies: [16, 21] }, jelly: { fireflies: [12, 16] } };   // the fight's adds pay a tenth (section 2)
  // T3 bands (52-enemy-behaviour.md 2a, 4.4): chomp 52 punish (and -20 s air), rush 36 heavy (and -20 s air), head bite
  // 19, tail 11 + a shove of 1.5 scale-1 cells (x G.knockScale()). Were 28 / 24 / 18 / 10.
  const PIKE_DMG = { chomp: 52, rush: 36, bite: 19, tail: 11, tailKnock: 1.5 };
  // From 60%: it hides in silt (52 section 4.4 point 3): when it flares its gills it may first thrash its tail and raise
  // a cloud round itself (SILT size, SILT_HIDE.secs), so the gills come out of the cloud with only its eyes showing.
  const SILT_HIDE = { chance: 0.5, every: 9, swish: 0.35 };
  // From 30%: it moves the bell (52 section 4.4 point 1): when it is nearer the bell than you are, it noses it NOSE_ROLL
  // fine cells toward the nearer side wall, at most once every NOSE_EVERY s. NOSE_TIME: snout on the bell before it shoves.
  const NOSE_EVERY = 10, NOSE_TIME = 0.6, NOSE_SWIM = 4;
  // From 60%: two eels come out of the silt and coil round the bell (shielders, 52 section 4.4 point 2): a wrapped bell
  // only clanks (the Pike isn't rigid at all). A blow that lands on a coiled eel knocks it off: it hunts you EEL_HUNT s,
  // then dives into the silt and comes back to the bell EEL_DIVE s later. Killing it ends it for the fight.
  const EEL_HUNT = 8, EEL_DIVE = 2;
  const PIKE_L = ['  ,-~~~~-,_ ,', '◄(o )))))) ={', "  `-vvvv-'¯ `"];
  const PIKE_R = [', _,-~~~~-,  ', '}= (((((( o)►', "` ¯'-vvvv-`  "];
  const PIKE_LO = ['  ,-~~~~-,_ ,', '{(o )))))) ={', "  `-vvvv-'¯ `"];   // mouth open (left)
  const PIKE_RO = [', _,-~~~~-,  ', '}= (((((( o)}', "` ¯'-vvvv-`  "];
  const PIKE_RUNG = { L: ['  ,-~~~~-,_ ,', '◄(x )))))) ={', "  `-vvvv-'¯ `"], R: [', _,-~~~~-,  ', '}= (((((( x)►', "` ¯'-vvvv-`  "] };
  const PA = { x: 6, y: 1 };
  const LURE_IDS = ['bell2_lure1', 'bell2_lure2', 'bell2_lure3', 'bell2_lure4'];
  const face = (e) => (e.facing < 0 ? -1 : 1);
  const mouth = (e) => ({ x: e.x + (face(e) < 0 ? -PA.x : 12 - PA.x), y: e.y });
  function setPose(e) {
    const L = face(e) < 0;
    e.sprite = e.st === 'rung' ? PIKE_RUNG[L ? 'L' : 'R'] : (e.st === 'gills' || e.st === 'suck' || e.st === 'worry') ? (L ? PIKE_LO : PIKE_RO) : (L ? PIKE_L : PIKE_R);
  }
  // free to stand at (x, y) facing f: every body cell inside, not stone, not a solid thing, not you
  function fits(z, e, x, y, f) {
    const sprite = f < 0 ? PIKE_L : PIKE_R;
    for (const c of W.spriteCells({ x, y, sprite, spriteAnchor: PA })) {
      if (!z.inside(c.x, c.y) || z.tileSolid(c.x, c.y, e)) return false;
      if (c.x === z.player.x && c.y === z.player.y) return false;
      // (it swims under the hanging lure lanterns: with them solid, the bell where it starts, lure 1 and the
      // south-west silt boxed it into a 7-cell pocket, where a bot found it parked for 200 s, 2026-11-29)
      if (z.entitiesAt(c.x, c.y).some((o) => o !== e && o.solid && o.enemy !== 'jelly' && !o.lure)) return false;
    }
    return true;
  }
  // Jellies don't block the Pike (fits ignores them): a jelly its body swims into bobs out of the way, up or
  // down by up to 4 cells, whichever side is free first.
  function shoveJellies(e, z) {
    for (const j of z.entities) {
      if (j.enemy !== 'jelly' || j.dead || !W.spriteCells(j).some((c) => W.occupies(e, c.x, c.y))) continue;
      const first = j.y < e.y ? -1 : 1;
      out: for (const dy of [first, -first]) for (let k = 1; k <= 4; k++) if (jellyFree(z, j, j.x, j.y + dy * k)) { j.y += dy * k; break out; }
    }
  }
  function jellyFree(z, j, x, y) {
    return W.spriteCells({ x, y, sprite: j.sprite, spriteAnchor: j.spriteAnchor }).every((c) => z.inside(c.x, c.y) && !z.blocked(c.x, c.y, j));
  }
  const ROUTE_COMMIT = 8;
  function swimTo(e, z, tx, ty, dt, speed) {
    e.mv = (e.mv || 0) + dt * speed;
    let moved = false;
    while (e.mv >= 1) {
      e.mv -= 1;
      const dx = Math.sign(tx - e.x), dy = Math.sign(ty - e.y);
      if (!dx && !dy) return true;
      let ok = false;
      // on a detour (routeStep below), keep following it for ROUTE_COMMIT steps: going straight back to the
      // greedy step undid the detour's first step every time (it bobbed 37,28 <-> 38,28 beside a pillar for
      // 30 s on its way to a lure, 2026-11-28)
      if (e.routeN > 0) {
        e.routeN--;
        const st = routeStep(e, z, tx, ty);
        if (st) { e.x += st[0]; e.y += st[1]; moved = true; continue; }
      }
      // only steps that bring it nearer: the old sideways fallbacks let it bob up and down forever under a
      // pillar (one step away, one step back), which looked exactly like being stuck
      const before = Math.abs(tx - e.x) + Math.abs(ty - e.y);
      for (const [ax, ay] of [[dx, dy], [dx, 0], [0, dy]]) {
        if (!(ax || ay)) continue;
        if (Math.abs(tx - e.x - ax) + Math.abs(ty - e.y - ay) >= before) continue;
        if (fits(z, e, e.x + ax, e.y + ay, face(e))) { e.x += ax; e.y += ay; ok = true; moved = true; break; }
      }
      if (!ok) {
        // the straight moves are blocked (owner: the Pike sat under a pillar 'trying to escape the bell and
        // couldn't do anything'): find a way round for its whole body and take the first step of it
        const st = routeStep(e, z, tx, ty);
        if (st) { e.x += st[0]; e.y += st[1]; moved = true; e.routeN = ROUTE_COMMIT; continue; }
        e.stuckT = (e.stuckT || 0) + 0.2; break;
      }
    }
    return moved && e.x === tx && e.y === ty;
  }
  // Breadth-first over the positions the Pike's body fits (facing as now), within 32 x 16 cells; heads for
  // the reachable position nearest the target. Returns the first step [dx, dy], or null if it can't move.
  function routeStep(e, z, tx, ty) {
    const f = face(e), key = (x, y) => x + ',' + y, from = new Map([[key(e.x, e.y), null]]);
    const q = [[e.x, e.y]];
    let best = null, bestD = Math.abs(tx - e.x) + Math.abs(ty - e.y);
    for (let h = 0; h < q.length && q.length < 4000; h++) {
      const [x, y] = q[h];
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + ax, ny = y + ay, k = key(nx, ny);
        if (from.has(k) || Math.abs(nx - e.x) > 32 || Math.abs(ny - e.y) > 16 || !fits(z, e, nx, ny, f)) continue;
        from.set(k, [x, y]); q.push([nx, ny]);
        const d = Math.abs(tx - nx) + Math.abs(ty - ny);
        if (d < bestD) { bestD = d; best = [nx, ny]; }
      }
    }
    if (!best) return null;
    let cur = best, prev = from.get(key(cur[0], cur[1]));
    while (prev && (prev[0] !== e.x || prev[1] !== e.y)) { cur = prev; prev = from.get(key(cur[0], cur[1])); }
    return [cur[0] - e.x, cur[1] - e.y];
  }
  function turnToward(e, z, px) {
    const want = px < e.x ? -1 : 1;
    if (want === face(e)) return;
    if (fits(z, e, e.x, e.y, want)) { e.facing = want; setPose(e); }
  }
  // the cone in front of its mouth, as far as open water goes
  function cone(e, z) {
    const m = mouth(e), f = face(e), cells = [];
    for (let d = 1; d <= 16; d++) {
      const half = 1 + Math.floor(d / 5);
      for (let dy = -half; dy <= half; dy++) {
        const x = m.x + f * d, y = m.y + dy;
        if (z.inside(x, y) && !z.tileSolid(x, y, e)) cells.push({ x, y });
      }
    }
    return cells;
  }
  // stone (or a solid thing) on the line between its mouth and you breaks the pull
  function clearLine(z, a, b) {
    const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    for (let i = 1; i < n; i++) {
      const x = Math.round(a.x + (b.x - a.x) * i / n), y = Math.round(a.y + (b.y - a.y) * i / n);
      if (z.tileSolid(x, y, { swims: true }) || z.entitiesAt(x, y).some((o) => o.solid && o.kind !== 'enemy')) return false;
    }
    return true;
  }
  // its telegraphs are marked, so a bell stroke or a flash can wipe them when it calls the move off
  function pikeTele(z, cells, delay, color) { W2.telegraph(z, cells, delay, () => {}, color); z.telegraphs[z.telegraphs.length - 1]._pike = true; }
  const clearPikeTele = (z) => { z.telegraphs = z.telegraphs.filter((t) => !t._pike); };
  const litLures = (z) => z.entities.filter((q) => q.lure && q.isLit && !q.dead);
  const bellEnt = (z) => z.find('greatbell');
  // from 60% it keeps away from the bell
  const wary = (e, ph) => ph >= 1;
  function bellDistAt(z, x, y, f) {
    const b = bellEnt(z); if (!b) return 999;
    const bc = W.spriteCells(b);
    let best = 999;
    for (const c of W.spriteCells({ x, y, sprite: f < 0 ? PIKE_L : PIKE_R, spriteAnchor: PA })) for (const d of bc) best = Math.min(best, Math.max(Math.abs(c.x - d.x), Math.abs(c.y - d.y) * 2));
    return best;
  }
  function bellDist(e, z) {
    const b = bellEnt(z); if (!b) return 999;
    const bc = W.spriteCells(b);
    let best = 999;
    for (const c of W.spriteCells(e)) for (const d of bc) best = Math.min(best, Math.max(Math.abs(c.x - d.x), Math.abs(c.y - d.y) * 2));
    return best;
  }
  function smashLure(z, lamp) {
    lamp.isLit = false; lamp.light = null; lamp.solid = true; lamp.color = lamp.unlitColor; lamp._rgb = W.rgb(lamp.unlitColor);
    if (z.data.lit) delete z.data.lit[lamp.id];
    z.float(lamp.x, lamp.y - 1, 'CRUNCH', '#c8f0e0', 1.1);
  }
  function glowUp(e) {
    e.glow = (e.glow || 0) + 1;
    e.light = W.light({ radius: 2 + e.glow * 0.8, color: '#a8f0e0', intensity: 0.5 + e.glow * 0.15, flicker: 0.25 });
  }
  function pikeAI(e, z, dt) {
    const p = z.player, ph = e.phase || 0;
    e.atkCdB = (e.atkCdB || 0) - dt; e.flickCd = (e.flickCd || 0) - dt; e.brightCd = (e.brightCd || 0) - dt;
    if (!e.st) e.st = 'idle';
    if (e.st === 'idle') {
      if (e.knockT > 0 && !e.engaged) return;   // stiff for a moment when the current knocks the bell (currentKnock)
      // before it notices you it swims slow laps over the bell
      e.lapA = (e.lapA || 0) + dt * 0.35;
      const b = bellEnt(z), cx = b ? b.x : e.home.x, cy = b ? b.y - 9 : e.home.y;
      const tx = Math.round(cx + Math.cos(e.lapA) * 22), ty = Math.round(cy + Math.sin(e.lapA) * 4);
      turnToward(e, z, tx);
      swimTo(e, z, tx, ty, dt, 6);
      if (e.engaged) {
        e.st = 'circle'; e.stT = 2.5; e.angry = 5;
        G.meet('pike'); G.discover('n_pike');
        W.log('Two pale eyes turn away from the bell and come towards you. Something inside the fish clanks as it turns. It\'s the Pike.', 'c-bad');
        console.log('[bell2] the Pike noticed the player');
      }
      return;
    }
    e.engaged = true; e.angry = 5;
    if (e.st === 'rung') {
      e.stT -= dt;
      if (e.stT <= 0) {
        e.st = 'circle'; e.stT = G.rand(1.2, 2); e.helpless = false; setPose(e); e.rungEndT = z.t;
        W.log('The ringing in its belly stops, and the Pike shakes itself and swims off.', 'c-bad');
      }
      return;
    }
    if (e.st === 'flee') {
      // stung from inside: it thrashes away from you, no bites, no sucks
      e.stT -= dt;
      const tx = e.x + (e.x < p.x ? -20 : 20), ty = e.y + (e.y < p.y ? -6 : 6);
      turnToward(e, z, tx);
      swimTo(e, z, tx, ty, dt, 13);
      if (e.stT <= 0) { e.st = 'circle'; e.stT = G.rand(1, 1.8); e.light = e._lightBefore || e.light; e._lightBefore = null; setPose(e); }
      return;
    }
    // close-quarters: a bite at its head, a flick of its tail
    const m = mouth(e);
    if (Math.abs(p.x - (m.x + face(e))) <= 1 && Math.abs(p.y - m.y) <= 1 && e.atkCdB <= 0 && e.st !== 'suck') {
      e.atkCdB = 1.2; hurt(PIKE_DMG.bite, 'the Pike');
      // caught at its jaws as it comes round from the bell: points at the boathook (`reach`, a blow from twice as far)
      if (z.t - (e.rungEndT == null ? -99 : e.rungEndT) < 1.2 && !G.hasAbility('reach')) W.logOnce('pikecomesto', 'The Pike comes round with you right at its jaws, and snaps. You had to stand that close to hit it.', 'c-bad');
      else W.log('The Pike snaps at you.', 'c-bad');
    }
    const tail = { x: e.x - face(e) * (12 - PA.x), y: e.y };
    if (Math.abs(p.x - tail.x) <= 2 && Math.abs(p.y - tail.y) <= 1 && e.flickCd <= 0) {
      e.flickCd = 1.5;
      const kx = Math.sign(p.x - e.x) || 1;
      hurt(PIKE_DMG.tail, 'the Pike\'s tail', { knock: { dx: kx, dy: 0, n: PIKE_DMG.tailKnock } });
      W.logOnce('pikeflick', G.knockScale() ? 'The Pike flicks its tail and knocks you away.' : 'The Pike flicks its tail at you, and you stay where you are.', 'c-bad');
    }
    if (e.st === 'circle') return pikeCircle(e, z, dt, ph);
    if (e.st === 'toLure') return pikeToLure(e, z, dt, ph);
    if (e.st === 'toBright') return pikeToBright(e, z, dt);
    if (e.st === 'toNose' || e.st === 'nose') return pikeNose(e, z, dt);
    if (e.st === 'worry') {
      e.stT -= dt;
      if (e.stT <= 0) {
        if (e.lure && e.lure.isLit) { smashLure(z, e.lure); glowUp(e); W.log('The Pike bites the lantern off its chain and swallows it. It glows a little brighter inside.', 'c-acc'); console.log('[bell2] the Pike swallowed', e.lure.id, 'glow', e.glow); }
        if (e.bright && e.bright.kind === 'lure') W.takeLure(e);
        e.lure = null; e.bright = null; e.st = 'circle'; e.stT = G.rand(1, 2); setPose(e);
      }
      return;
    }
    if (e.st === 'lineup') return pikeLineup(e, z, dt, ph);
    if (e.st === 'gills') {
      e.stT -= dt;
      if (e.stT <= 0) { e.st = 'suck'; e.stT = ph >= 2 ? 2.2 : SUCK; e.pullT = 0; e.pullY = 0; setPose(e); W.logOnce('pikesuck', 'The Pike opens its mouth, and the water rushes into it, and you with it.', 'c-bad'); }
      return;
    }
    if (e.st === 'suck') return pikeSuck(e, z, dt, ph);
    if (e.st === 'rushAim') {
      e.stT -= dt;
      if (e.stT <= 0) { e.st = 'rush'; e.mv = 0; e.rushHit = false; }
      return;
    }
    if (e.st === 'rush') {
      e.mv = (e.mv || 0) + dt * 40;
      while (e.mv >= 1 && e.st === 'rush') {
        e.mv -= 1;
        const f = face(e), nx = e.x + f;
        const front = W.spriteCells({ x: nx, y: e.y, sprite: e.sprite, spriteAnchor: PA });
        if (!e.rushHit && front.some((c) => c.x === p.x && c.y === p.y)) {
          e.rushHit = true;
          const ky = p.y <= e.y ? -1 : 1;
          hurt(PIKE_DMG.rush, 'the Pike\'s rush', { knock: { dx: 0, dy: ky, n: 1.5 } });   // brass: no knockback (W.knock)
          knockAir(z, 20, 'The Pike rams straight into you.');
        }
        if (e.rushLeft-- <= 0 || !fits(z, e, nx, e.y, f)) { e.st = 'circle'; e.stT = G.rand(1.2, 2.2); break; }
        e.x = nx;
        if (ph >= 2) snuffPassing(e, z);
      }
      return;
    }
  }
  // Items v2: something brighter than you within BRIGHT_RANGE of its mouth (an angler's lure, a mirror's glint:
  // W.brightestNear) pulls it the way a lit lantern does. It swims its mouth up to the light and worries it for
  // WORRY s (no suck meanwhile); a lure it worries is taken (W.takeLure: dark for a while). Checked while it
  // circles and while it lines up on you, so a lure held out in front of you can turn a suck into a bite at it.
  const BRIGHT_RANGE = 6;   // scale-1 cells (x W.S), screen distance from its mouth
  function brightFor(e, z) {
    if (e.brightCd > 0) return null;
    const m = mouth(e), bn = W.brightestNear(m.x, m.y, W.S(BRIGHT_RANGE));
    return bn.kind === 'player' ? null : bn;
  }
  function startBright(e, z, bn) {
    e.bright = { kind: bn.kind, e: bn.e }; e.st = 'toBright'; e.brightT = 3; e.lure = null; e.lureSpot = null;
    clearPikeTele(z); setPose(e);
    W.logOnce('pikebright:' + bn.kind, bn.kind === 'lure' ? 'The Pike turns away from you towards the little light on your stick.' : 'The Pike turns towards the spot of light.', 'c-acc');
    console.log('[bell2] the Pike goes for the', bn.kind, 'at', bn.x + ',' + bn.y);
  }
  function pikeToBright(e, z, dt) {
    const b = e.bright, L = b && b.e;
    e.brightT -= dt;
    // a held lure it went for but never reached still counts as taken (it snapped at it), so a lure can't stop
    // its sucks over and over (fresh-context review, 2026-11-29)
    if (L && !L.dead && b.kind === 'lure' && e.brightT <= 0) W.takeLure(e);
    if (!L || L.dead || !z.entities.includes(L) || e.brightT <= 0) { e.bright = null; e.st = 'circle'; e.stT = G.rand(1, 1.6); e.brightCd = 4; setPose(e); return; }
    const f = L.x < mouth(e).x ? -1 : 1;
    turnToward(e, z, f < 0 ? e.x - 1 : e.x + 1);
    const tx = L.x - f - (f < 0 ? -PA.x : 12 - PA.x);   // its mouth one cell short of the light
    swimTo(e, z, tx, L.y, dt, 11);
    const m = mouth(e);
    if (Math.abs(m.x - L.x) <= 2 && Math.abs(m.y - L.y) <= 1 && face(e) === f) {
      e.st = 'worry'; e.stT = WORRY; setPose(e); e.brightCd = 3;
      z.float(L.x, L.y - 1, 'chomp', '#c8f0e0', 0.8);
      console.log('[bell2] the Pike worries the', b.kind, 'bell distance', bellDist(e, z));
    }
  }
  function pikeCircle(e, z, dt, ph) {
    const p = z.player;
    e.stT -= dt;
    { const bn = brightFor(e, z); if (bn) return startBright(e, z, bn); }
    if (ph >= 2 && z.t >= (e.noseCd || 0) && !z.roll && startNose(e, z)) return;
    // a lit lure it can see pulls it (from 60% it only goes to the bell for a lure)
    const lures = litLures(z).filter((l) => man(l, e) < W.S(30));
    if (lures.length && e.stT <= 0.8 && !(e.lureCd > 0)) {
      e.lure = lures.sort((a, b) => man(a, e) - man(b, e))[0];
      e.st = 'toLure';
      W.logOnce('pikelure', 'The Pike turns towards the lit lantern. It can\'t leave a light alone.', 'c-acc');
      return;
    }
    if (e.lureCd > 0) e.lureCd -= dt;
    // keep its distance: aim for a spot on a ring round you, away from the bell if it has learned to avoid it
    e.ang = (e.ang == null ? Math.atan2(e.y - p.y, (e.x - p.x) / 2) : e.ang) + dt * (ph >= 1 ? 0.9 : 0.6) * (e.dir || 1);
    const R = ph >= 2 ? 15 : 19;
    let tx = Math.round(p.x + Math.cos(e.ang) * R), ty = Math.round(p.y + Math.sin(e.ang) * R / 2.2);
    // too close to the bell once it has learned it: get out to the side and up, away from the bell (straight
    // up ran it into the pillar over the bell, where it stayed: owner screenshot, 2026-11-28)
    // (escK: when one way out is blocked, the re-plan below tries the next: a bot found it wedged 25 s between the
    // bell, the east bank and a pillar, 2026-11-29)
    if (wary(e, ph) && bellDist(e, z) <= BELL_REACH + 4) { const b = bellEnt(z), away = b && e.x < b.x ? -1 : 1, k = (e.escK || 0) % ESCAPES.length; const [ex, ey] = ESCAPES[k]; tx = e.x + away * ex; ty = e.y + ey; }
    else if (wary(e, ph)) {
      // it has learned the bell: it keeps well out of its reach (a lure beside the bell is the only thing that brings it in)
      const b = bellEnt(z);
      let guard = 0;
      while (b && bellDistAt(z, tx, ty, face(e)) <= BELL_REACH + 5 && guard++ < 30) ty -= 1;
    }
    turnToward(e, z, tx);
    if (!swimTo(e, z, tx, ty, dt, 9) && (e.stuckT || 0) > 1) { e.stuckT = 0; e.dir = -(e.dir || 1); }
    if (e.stT <= 0) {
      e.stT = 0;
      const b = bellEnt(z);
      if (ph >= 1 && Math.random() < 0.4 && !(b && Math.abs(p.y - b.y) < 14)) startRush(e, z, ph); else { e.st = 'lineup'; e.lineT = 3; }
    }
  }
  // From 30% it noses the bell toward the nearer side wall when it is nearer the bell than you (it breaks your tool).
  function startNose(e, z) {
    const b = bellEnt(z), p = z.player; if (!b) return false;
    const dp = Math.max(Math.abs(p.x - b.x), Math.abs(p.y - b.y) * 2), de = bellDist(e, z);
    if (de >= dp || dp < 14) return false;
    const first = b.x < 58 ? -1 : 1;
    for (const d of [first, -first]) {
      if (G.bell.rollRoom(d, 0).n === 0) continue;
      const mx = d > 0 ? b.x - 4 : b.x + 4, x = d > 0 ? mx - (12 - PA.x) : mx + PA.x, y = b.y - 1;
      if (!fits(z, e, x, y, d)) continue;
      e.st = 'toNose'; e.nose = { x, y, d }; e.noseT = NOSE_SWIM; e.noseCd = z.t + NOSE_EVERY;
      console.log('[bell2] the Pike heads for the bell to nose it', d > 0 ? 'east' : 'west', 'from', x + ',' + y);
      return true;
    }
    e.noseCd = z.t + 3;
    return false;
  }
  function pikeNose(e, z, dt) {
    const n = e.nose, b = bellEnt(z);
    if (!n || !b) { e.st = 'circle'; e.stT = 1; return; }
    if (e.st === 'toNose') {
      e.noseT -= dt;
      turnToward(e, z, n.d < 0 ? e.x - 1 : e.x + 1);
      const there = swimTo(e, z, n.x, n.y, dt, 11) || (Math.abs(e.x - n.x) <= 1 && Math.abs(e.y - n.y) <= 1 && face(e) === n.d);
      if (there) { e.st = 'nose'; e.stT = NOSE_TIME; setPose(e); z.float(b.x, b.y - 4, 'bloomp', '#d9a441', 0.8); return; }
      if (e.noseT <= 0) { e.st = 'circle'; e.stT = G.rand(0.8, 1.4); e.nose = null; console.log('[bell2] the Pike gave up on nosing the bell'); }
      return;
    }
    // 'nose': snout on the bell, then the shove
    e.stT -= dt;
    if (e.stT > 0) return;
    const room = G.bell.rollRoom(n.d, 0);
    if (room.n > 0 && !z.roll) {
      z.roll = { dx: n.d, dy: 0, left: Math.min(room.n, BELL_ROLL), t: 0 };
      G.addCount('pikeNosed');
      if (G.count('pikeNosed') === 1) W.hint('The Pike puts its snout to the bell and shoves it along the silt toward the wall.');
      else W.log('The Pike shoves the bell toward the wall again.', 'c-bad');
      console.log('[bell2] the Pike nosed the bell', n.d > 0 ? 'east' : 'west', room.n, 'cells');
    }
    e.st = 'circle'; e.stT = G.rand(1, 1.6); e.nose = null; setPose(e);
  }
  // From 60%: before the gills it may thrash its tail and raise a silt cloud round itself (only its eyes and the cone show)
  function siltHide(e, z) {
    e.siltCd = z.t + SILT_HIDE.every;
    z.silt = { x0: e.x - SILT.w / 2, x1: e.x + SILT.w / 2 - 1, y0: e.y - SILT.h / 2, y1: e.y + SILT.h / 2 - 1, t: SILT.secs, pike: true };
    e.stT += SILT_HIDE.swish;
    const tail = { x: e.x - face(e) * (12 - PA.x), y: e.y };
    z.float(tail.x, tail.y - 1, 'swish', '#8fa39a', 0.6);
    G.addCount('pikeSiltHide');
    W.hint('The Pike thrashes its tail, and the silt comes up round it in a cloud. Only its eyes show.', 'pikesilthide');
  }
  // where it parks to worry a lure: its mouth next to the lantern, from either side (whichever fits)
  function lureSpot(e, z, l) {
    const sides = (l.x < e.x ? [-1, 1] : [1, -1]);
    for (const f of sides) {
      const x = f < 0 ? l.x + 1 + PA.x : l.x - 1 - (12 - PA.x);
      if (fits(z, e, x, l.y, f)) return { x, y: l.y, f };
    }
    return null;
  }
  function pikeToLure(e, z, dt, ph) {
    const l = e.lure;
    if (!l || !l.isLit) { e.lure = null; e.st = 'circle'; e.stT = 1; return; }
    const spot = e.lureSpot || (e.lureSpot = lureSpot(e, z, l));
    if (!spot) { console.log('[bell2] no room to worry', l.id); e.lure = null; e.st = 'circle'; e.stT = 1.5; e.lureCd = 4; return; }
    if (ph >= 2) snuffPassing(e, z, l);
    turnToward(e, z, spot.f < 0 ? e.x - 1 : e.x + 1);
    const there = swimTo(e, z, spot.x, spot.y, dt, 11);
    if (there || (Math.abs(e.x - spot.x) <= 1 && Math.abs(e.y - spot.y) <= 1 && face(e) === spot.f)) {
      e.st = 'worry'; e.stT = WORRY; setPose(e); e.lureCd = 3; e.lureSpot = null;
      z.float(l.x, l.y - 1, 'chomp', '#c8f0e0', 0.8);
      console.log('[bell2] the Pike worries', l.id, 'bell distance', bellDist(e, z));
    } else if ((e.stuckT || 0) > 2.5) { e.stuckT = 0; e.st = 'circle'; e.stT = 1.5; e.lureCd = 4; e.lureSpot = null; }
  }
  // phase 3: a lit lure it passes close to goes out
  function snuffPassing(e, z, except) {
    for (const l of litLures(z)) {
      if (l === except) continue;
      if (W.spriteCells(e).some((c) => Math.abs(c.x - l.x) <= 3 && Math.abs(c.y - l.y) <= 2)) {
        smashLure(z, l); W.log('The Pike snaps a lantern off its chain as it goes past.', 'c-bad');
      }
    }
  }
  function pikeLineup(e, z, dt, ph) {
    const p = z.player;
    e.lineT -= dt;
    { const bn = brightFor(e, z); if (bn) return startBright(e, z, bn); }
    // side-on to you, 10-16 cells off, on the side it is already on; if its body can't fit there (the bell, a
    // pillar or the silt is in the way), from the other side
    let f = p.x < e.x ? -1 : 1;
    let want = p.x - f * (12 + (12 - PA.x));
    const wy = p.y;
    if (!fits(z, e, want, wy, f) && fits(z, e, p.x + f * (12 + (12 - PA.x)), wy, -f)) { f = -f; want = p.x - f * (12 + (12 - PA.x)); }
    if (wary(e, ph) && bellDistAt(z, want, wy, f) <= BELL_REACH + 5) {
      e.st = 'circle'; e.stT = G.rand(1.2, 2);
      W.logOnce('pikewary', 'The Pike circles, but it won\'t come anywhere near the bell now.', 'c-acc');
      return;
    }
    turnToward(e, z, p.x);
    const there = swimTo(e, z, want, wy, dt, 12);
    const d = Math.abs(mouth(e).x - p.x);
    if (there || (Math.abs(e.y - p.y) <= 1 && d >= 6 && d <= 16 && face(e) === f) || e.lineT <= 0) {
      // timed out somewhere it can't suck you from (you're not in front of its mouth, or right over it): it swims
      // on round you the other way instead. (It used to flare its gills anyway: a bot found it parked under the bell
      // for 200 s, sucking at nothing two rows below you every few seconds.)
      const ahead = (p.x - mouth(e).x) * face(e);
      if (Math.abs(e.y - p.y) > 4 || d > 18 || ahead < 4) {
        e.st = 'circle'; e.stT = G.rand(0.8, 1.4);
        if (ahead < 4) { e.dir = -(e.dir || 1); e.ang = null; console.log('[bell2] the Pike could not line up on the player (mouth ' + ahead + ' cells short, ' + Math.abs(e.y - p.y) + ' rows off); circling the other way'); }
        return;
      }
      const cs = cone(e, z);
      if (z.t < (e.jellyWaryT || 0) && jellyInCone(z, cs)) {
        e.st = 'circle'; e.stT = G.rand(0.8, 1.4);
        W.logOnce('pikejellywary', 'The Pike sees the jelly in front of it and keeps its mouth shut.', 'c-acc');
        return;
      }
      e.st = 'gills'; e.stT = GILLS; setPose(e);
      if (ph >= 1 && z.t >= (e.siltCd || 0) && Math.random() < SILT_HIDE.chance) siltHide(e, z);
      pikeTele(z, cs, e.stT, '#7fc8e0');
      z.float(mouth(e).x, e.y - 2, 'fwoosh', '#a8d8f0', 0.6);
      W.logOnce('pikegills', 'The Pike stops side-on to you, and its gills flare open.', 'c-bad');
    }
  }
  function pikeSuck(e, z, dt, ph) {
    const p = z.player;
    e.stT -= dt;
    const m = mouth(e), f = face(e);
    const cs = new Set(cone(e, z).map((c) => c.x + ',' + c.y));
    const inCone = cs.has(p.x + ',' + p.y);
    if (!G.flag('reduceFlicker')) for (let k = 0; k < 6; k++) { const d = 2 + G.irand(0, 13), y = m.y + G.irand(-2, 2); const x = m.x + f * d; if (z.inside(x, y) && !W2.occupied(z, x, y) && !z.tileSolid(x, y)) z.float(x, y, f < 0 ? '«' : '»', '#8fc8d8', 0.2, true); }
    // A jelly in the cone (stone between breaks it, as for you) is lighter than you and goes in first; while
    // the water is pulling a jelly it isn't pulling you, the way a pillar shelters you.
    // (only a jelly nearer the mouth than you: one behind you can't get past you, so it shelters nothing)
    const youAt = (p.x - m.x) * f;
    const jellies = z.entities.filter((q) => q.enemy === 'jelly' && !q.dead && W.spriteCells(q).some((c) => cs.has(c.x + ',' + c.y) && (!inCone || (c.x - m.x) * f < youAt)) && clearLine(z, m, q));
    if (jellies.length) {
      e.jPullT = (e.jPullT || 0) + dt;
      while (e.jPullT >= JELLY_PULL) {
        e.jPullT -= JELLY_PULL;
        for (const j of jellies) if (!j.dead && pullJelly(e, z, j)) { swallowJelly(e, z, j); return; }
      }
    } else if (inCone && clearLine(z, m, p)) {
      // the toad ring (`slippery`): the water drags you half as fast
      const every = 0.1 / G.pullScale();
      e.pullT += dt; e.pullY += dt;
      while (e.pullT >= every) {
        e.pullT -= every;
        const nx = p.x - f;
        if ((nx - m.x) * f <= 0 || W.occupies(e, nx, p.y)) { chomp(e, z); return; }
        if (!z.blocked(nx, p.y)) W.teleport(nx, p.y);
      }
      if (e.pullY >= 0.28 / G.pullScale()) { e.pullY = 0; const dy = Math.sign(m.y - p.y); if (dy && !z.blocked(p.x, p.y + dy) && !W.occupies(e, p.x, p.y + dy)) W.teleport(p.x, p.y + dy); }
      if (Math.abs(p.x - m.x) <= 1 && Math.abs(p.y - m.y) <= 1) { chomp(e, z); return; }
    }
    if (e.stT <= 0) {
      e.st = 'circle'; e.stT = ph >= 2 && !e.doubled ? 0.3 : G.rand(1.8, 3); e.doubled = ph >= 2 && !e.doubled; setPose(e);
    }
  }
  // one cell of suction on a jelly: towards the mouth (and its row). True once it is at the mouth.
  function pullJelly(e, z, j) {
    const m = mouth(e), f = face(e);
    if (W.spriteCells(j).some((c) => (c.x - m.x) * f <= 2 && Math.abs(c.y - m.y) <= 1)) return true;
    const dx = -f, dy = m.y < j.y ? -1 : m.y > j.y + 1 ? 1 : 0;
    for (const [ax, ay] of [[dx, dy], [dx, 0], [0, dy]]) {
      if (!(ax || ay)) continue;
      if (jellyFree(z, j, j.x + ax, j.y + ay)) { j.x += ax; j.y += ay; break; }
    }
    return false;
  }
  const jellyInCone = (z, cells) => { const cs = new Set(cells.map((c) => c.x + ',' + c.y)); return z.entities.some((q) => q.enemy === 'jelly' && !q.dead && W.spriteCells(q).some((c) => cs.has(c.x + ',' + c.y))); };
  function swallowJelly(e, z, j) {
    const m = mouth(e);
    z.remove(j); clearPikeTele(z);
    const n = G.addCount('pikeJellies');
    G.discover('n_jelly');
    z.float(m.x, m.y - 1, 'zzzT', '#e0b0ff', 1.1);
    W.hint('The Pike sucks the jelly down, and its whole body lights up violet. It spits and thrashes away.');
    const dealt = W.damageEnemy(e, JELLY_STING, { src: 'jelly', at: m });
    console.log('[bell2] the Pike swallowed', j.id, '(jelly #' + n + '):', dealt, 'damage, hp', e.hp);
    if (e.dead) return;
    e.st = 'flee'; e.stT = FLEE; e.helpless = false; e.jellyWaryT = z.t + JELLY_WARY; setPose(e);
    if (!e._lightBefore) e._lightBefore = e._siltLight || e.light;   // (its own glow, even if the silt has it stashed)
    e._siltLight = null;
    e.light = W.light({ radius: 3, color: '#c89af0', intensity: 0.9, flicker: 0.3 });
  }
  // push the player up to n cells along (dx, dy), stopping at the first cell that is stone, a thing or the Pike
  function knock(z, e, dx, dy, n) {
    const p = z.player; let x = p.x, y = p.y;
    for (let k = 1; k <= n; k++) { const nx = x + dx, ny = y + dy; if (!z.inside(nx, ny) || z.blocked(nx, ny) || W.occupies(e, nx, ny)) break; x = nx; y = ny; }
    if (x !== p.x || y !== p.y) W.teleport(x, y);
  }
  function chomp(e, z) {
    const p = z.player, f = face(e);
    hurt(PIKE_DMG.chomp, 'the Pike\'s jaws');
    knockAir(z, 20, 'CHOMP. The Pike gets you in its mouth, chews once, and spits you out.');
    // spat out: thrown back along the cone
    knock(z, e, f, 0, 8);
    e.st = 'circle'; e.stT = G.rand(2, 3); setPose(e);
    console.log('[bell2] the Pike chomped the player');
  }
  function startRush(e, z, ph) {
    const p = z.player;
    // line up on your row from whichever side has room, swim there in the dark, then run the lane
    for (const f of (p.x < 58 ? [1, -1] : [-1, 1])) {
      const sx = p.x - f * 26;
      if (fits(z, e, sx, p.y, f)) { e.rushStart = { x: sx, f }; e.st = 'rushSwim'; e.rushSwimT = 2.5; return; }
    }
    e.st = 'lineup'; e.lineT = 3;
  }
  // the swim to a rush start runs inside the AI below (kept separate for readability)
  const baseAI = pikeAI;
  // Never stuck (52-enemy-behaviour.md 4.4, the owner's own example): in any state where it should be swimming, if its
  // anchor hasn't moved for REPLAN s it gives that plan up and circles the other way, trying the next way out from the
  // bell. It re-plans; it never teleports.
  const REPLAN = 1, ESCAPES = [[16, -6], [16, 6], [-16, -8], [-16, 8], [4, -10], [4, 10]];
  const SWIMS = { circle: 1, toBright: 1, toLure: 1, lineup: 1, toNose: 1, rushSwim: 1 };
  function replanIfStill(e, z, dt) {
    if (!SWIMS[e.st] || e.x !== e._lx || e.y !== e._ly) { e._lx = e.x; e._ly = e.y; e._stillT = 0; return; }
    if ((e._stillT = (e._stillT || 0) + dt) < REPLAN) return;
    console.log('[bell2] the Pike was still for', REPLAN, 's in', e.st, 'at', e.x + ',' + e.y, ': re-planning');
    if (e.st === 'toBright') { e.bright = null; e.brightCd = 4; }
    if (e.st === 'toLure') { e.lure = null; e.lureSpot = null; e.lureCd = 4; }
    if (e.st === 'toNose') e.nose = null;
    e.st = 'circle'; e.stT = G.rand(0.8, 1.4); e.dir = -(e.dir || 1); e.ang = null; e.escK = (e.escK || 0) + 1; e._stillT = 0; e.stuckT = 0;
    // and shake loose: one step to whichever free side is furthest from you (a player standing against it in a corner
    // pinned it 2.6 s, 2026-11-29)
    const p = z.player, steps = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => fits(z, e, e.x + dx, e.y + dy, face(e)))
      .sort((a, b) => (Math.abs(e.x + b[0] - p.x) + Math.abs(e.y + b[1] - p.y)) - (Math.abs(e.x + a[0] - p.x) + Math.abs(e.y + a[1] - p.y)));
    if (steps.length) { e.x += steps[0][0]; e.y += steps[0][1]; }
    setPose(e);
  }
  function pikeAI2(e, z, dt) {
    replanIfStill(e, z, dt);
    if (e.st === 'rushSwim') {
      const r = e.rushStart, p = z.player;
      e.rushSwimT -= dt;
      turnToward(e, z, r.f < 0 ? e.x - 1 : e.x + 1);
      const there = swimTo(e, z, r.x, p.y, dt, 16);
      if (there || e.rushSwimT <= 0) {
        if (Math.abs(e.y - p.y) > 2) { e.st = 'circle'; e.stT = 1; return; }
        turnToward(e, z, p.x);
        const lane = [];
        let n = 0;
        for (let k = 1; k <= 52; k++) {
          if (!fits(z, e, e.x + face(e) * k, e.y, face(e)) && !(W.spriteCells({ x: e.x + face(e) * k, y: e.y, sprite: e.sprite, spriteAnchor: PA }).some((c) => c.x === p.x && c.y === p.y))) break;
          n = k;
          for (const c of W.spriteCells({ x: e.x + face(e) * k, y: e.y, sprite: e.sprite, spriteAnchor: PA })) lane.push(c);
        }
        if (n < 8) { e.st = 'circle'; e.stT = 1; return; }
        e.rushLeft = n; e.st = 'rushAim'; e.stT = (e.phase || 0) >= 2 ? 0.65 : 0.8;
        pikeTele(z, lane.filter((c, i, a) => a.findIndex((q) => q.x === c.x && q.y === c.y) === i), e.stT, '#e76f51');
        W.logOnce('pikerush', 'The Pike lines up on you from the dark and comes straight along the row.', 'c-bad');
      }
      return;
    }
    return baseAI(e, z, dt);
  }
  function pikeTimers(e, dt, z) {
    // Its whole body shows dimly in the dark (spriteAlways), so its facing and its side-on stop read: a cold
    // playtest (2026-11-28) "couldn't see the pike's facing". Not from inside the silt cloud (phase 3), where
    // the point is that you ring blind and step out to see it come; there only its eyes show.
    if (e.dead) return;
    // in a silt cloud (its own, from 60%, or a bell stroke's) its body is hidden and its own glow goes: only its eyes show
    const hid = inSilt(z, e.x, e.y);
    if (hid && e.light && e.st !== 'flee') { e._siltLight = e.light; e.light = null; }
    else if (!hid && e._siltLight) { if (!e.light) e.light = e._siltLight; e._siltLight = null; }
    e.spriteAlways = !hid && !inSilt(z, z.player.x, z.player.y) && inSight(e, z);
    if (e.knockT > 0) { e.knockT -= dt; if (e.knockT <= 0) setPose(e); }
    shoveJellies(e, z);
    e.eyeT = (e.eyeT || 0) - dt;
    if (e.eyeT <= 0 && e.st !== 'rung') {
      e.eyeT = 0.12;
      const m = mouth(e), ex = m.x - face(e) * 2;
      if (z.los[e.y * z.w + ex] === 1 && !W2.occupied(z, ex, e.y - 1)) z.float(ex, e.y - 1, '°', e.glow ? '#c8fff0' : '#cfe8e0', 0.14, true);
    }
  }
  G.registerEnemy({
    id: 'pike', name: 'Pike', glyph: '◄', color: '#7a9a90', hp: PIKE_HP, atk: 18, def: 8, speed: 4.2, attackSpeed: 0.7,
    sight: 14, boss: true, swims: true, ai: pikeAI2, onTick: pikeTimers, spriteAlways: true,
    sprite: PIKE_L, spriteAnchor: PA, footprint: true, facing: -1, spriteBg: '#0c1a1a',
    spriteColor: (ch, i, j, e) => {
      if (e.st === 'rung') return ch === 'x' ? '#ffe8b0' : '#c8b890';
      if (e.st === 'flee') return ch === 'o' ? '#ffffff' : '#c89af0';
      if (ch === 'o' || ch === '°') return '#e8fff8';
      if (ch === '{' || ch === '}' || ch === 'v') return (e.st === 'suck' || e.st === 'gills') ? '#e07a8a' : '#9ab8b0';
      if (ch === ')' || ch === '(') return e.glow ? '#8fe0c8' : '#6a8a80';
      return e.glow ? '#8ab8a8' : '#7a9a90';
    },
    light: { radius: 1.5, color: '#cfe8e0', intensity: 0.4, flicker: 0.3 },
    // 8000 ff (~4.5 min of the bell's ~31 ff/s) and 8 scales, on top of one every third bell stroke that caught it (dropScale)
    drops: { fireflies: 8000, items: [{ id: 'sunshard', chance: 1 }, { id: 'clapper', chance: 1 }, { id: 'pikescale', q: 8 }, { id: 'drownedring', chance: 1 }] },
    desc: 'A fish the size of a rowing boat, with two pale eyes and scales like roof slates.',
    deathText: 'The Pike rolls over slowly and sinks into the silt. Something bronze rattles loose from its jaw.',
    onDamage(e, amount, opts, z) {
      if (e.st === 'rung' || opts.src === 'jelly') return amount;
      const at = opts.at || { x: e.x, y: e.y };
      z.float(at.x, at.y, 'tink', '#c8d8d0', 0.6);
      e.glances = (e.glances || 0) + 1;
      // Failure points at the answer (51-bosses-economy.md rule 5): the swallowed clapper clanks when it's hit.
      if (e.glances === 1) W.hint('Your blow glances off its scales, which are as hard as roof slates, and deep inside it something clanks.');
      else if (e.glances % 14 === 0) W.log(G.pick(['Nothing gets through those scales, but something inside it clanks, like a clapper with no bell round it.', 'Your blow skids off its scales again. Something in its belly goes clank.', 'It doesn\'t even notice. Only the thing in its belly clanks.']), 'muted');
      if (e.glances % 3 === 1) z.float(e.x, e.y - 2, 'clank', '#b8a070', 0.6);
      return 0;
    },
    onFlash(e, z) {
      if (e.st === 'gills' || e.st === 'suck') {
        e.st = 'circle'; e.stT = G.rand(1.5, 2.5); setPose(e); e.stun = 0.8;
        clearPikeTele(z);
        W.log('The flash goes into its open mouth, and the Pike snaps it shut and turns away.', 'c-good');
      } else { e.stun = 0; W.logOnce('pikeflash', 'The Pike blinks at the flash. It doesn\'t seem to mind.', 'muted'); }   // the engine's flash daze would freeze its clocks (and a 'rung' window)
    },
    phases: [
      { at: 0.6, text: 'The Pike is angry now, and it keeps well away from the bell.', onEnter(e, z) {
        // the shielders (shieldEelAI): out of the silt banks and round the bell
        [[10, 24, -1], [106, 24, 1]].forEach(([x, y, side], k) => {
          const c = [[0, 0], [0, 2], [0, -2], [2, 0], [-2, 0]].map(([dx, dy]) => ({ x: x + dx, y: y + dy })).find((q) => !z.blocked(q.x, q.y));
          if (!c) throw new Error('[bell2] no room for the shield eel at ' + x + ',' + y);
          const q = z.spawn({ kind: 'enemy', enemy: 'eel', id: 'bell2_shield' + (k + 1), x: c.x, y: c.y, engaged: true, sprite: null, footprint: false, glyph: 'S', shield: true, side, st: 'swim', stT: 5, drops: ADD_DROPS.eel });
          if (!q) throw new Error('[bell2] could not spawn the shield eel ' + k);
        });
        W.log('Two eels wriggle out of the silt banks and swim for the bell.', 'c-bad');
      } },
      { at: 0.3, text: 'The Pike is frantic now. It sucks harder, and it snaps at every lantern it passes.' },
    ],
    onDeath(e, z) {
      // its shield eels go back into the silt with it (otherwise they keep the bell muffled)
      for (const q of z.entities.slice()) if (q.shield && !q.dead) z.remove(q);
      G.setFlag('pikeDead');
      G.setFlag('pikeScalesBackfilled');   // this win paid its scales (see the load backfill below)
      G.setFlag('pikeRingBackfilled');     // and its drowned ring
      G.meet('pike');
      console.log('[bell2] the Pike is dead (bell strokes that caught it:', G.count('pikeRung') + ')');
      calmLures(z);
      W.log('Nothing is circling you any more, and up above, Dree has stopped rowing to look over the side.', 'c-ff');
    },
  });

  // ---------------------------------------------------------------- the great bell
  // It lies on its side, so every push (a bump: the player's facing is the push direction) rolls it BELL_ROLL
  // fine cells away from you (rollFrame animates it a cell every ROLL_STEP s). It can't roll through stone or
  // anything solid. A bell that can't move at all in that direction is jammed: it only clanks, and a Pike in
  // reach is rigid for only CLANK_OPEN s (no scale comes loose). From 30% every stroke stirs a silt cloud over it.
  const BELL_SPR = ['  _n_  ', ' /   \\ ', '|     |', '`--o--\''];
  const BELL_WRAP = ['  _n_  ', ' /S~S\\ ', '|~S~S~|', '`--o--\''];   // an eel coiled round it (same outline: the same footprint)
  function bellWrapFrame(z) {
    const b = bellEnt(z); if (!b) return;
    const want = coiledEels(z).length ? BELL_WRAP : BELL_SPR;
    if (b.sprite !== want) b.sprite = want;
  }
  const BELL_SWING = 6, CLANK_WAIT = 1.5;   // s before the next push: after a ring, after a jammed clank
  const BELL_ROLL = 8, ROLL_STEP = 0.06;
  const STAIR_Y = 9;   // no bell cell at y <= this: the stairwell (55-61, 1-7) and a row of floor in front of it   // 8 fine cells = 4 scale-1 cells (the design's "rolls 4 cells")
  const SILT = { w: 12, h: 8, secs: 4, light: 1, deep: 3 };   // the cloud: size, life, your light radius in it (`deep` with `steadylight`)
  const BELL_PENNY = { x: 58, y: 41 };   // under the bell where it starts (bell2_penny shows when the bell first rolls off it)
  const bellCellsAt = (b, x, y) => W.spriteCells({ x, y, sprite: b.sprite, spriteAnchor: b.spriteAnchor });
  // what stops the bell at (x, y), or null: a tile name or an entity. It also stops one cell short of the silt
  // banks (the silt shelves up there), so there is always floor to stand on beside it and it can't be rolled
  // into a corner nobody can push it out of (a bot left it at 66,45 against the south-east bank, unpushable).
  const nearBank = (z, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !z.inside(x + dx, y + dy) || z.tileAt(x + dx, y + dy).ch === 'm');
  function bellBlock(z, b, x, y) {
    for (const c of bellCellsAt(b, x, y)) {
      if (!z.inside(c.x, c.y) || z.tileSolid(c.x, c.y)) return z.inside(c.x, c.y) ? z.tileAt(c.x, c.y).name : 'the wall';
      if (nearBank(z, c.x, c.y)) return 'a silt bank';
      if (c.y <= STAIR_Y) return 'the steps';   // never into the stairwell: it would seal the only way up (review, 2026-11-28)
      if (c.x === z.player.x && c.y === z.player.y) return 'you';
      const o = z.entitiesAt(c.x, c.y).find((q) => q !== b && q.solid);
      if (o) return o.name || o.kind;
    }
    return null;
  }
  // how far it can roll along (dx, dy) from where it is now, up to BELL_ROLL, and what stops it short
  function rollRoom(z, b, dx, dy) {
    let n = 0, stop = null;
    while (n < BELL_ROLL) { stop = bellBlock(z, b, b.x + dx * (n + 1), b.y + dy * (n + 1)); if (stop) break; n++; }
    return { n, stop };
  }
  function rollFrame(z, dt) {
    const r = z.roll; if (!r) return;
    const b = bellEnt(z); if (!b) { z.roll = null; return; }
    r.t += dt;
    while (r.t >= ROLL_STEP && r.left > 0) {
      r.t -= ROLL_STEP;
      if (bellBlock(z, b, b.x + r.dx, b.y + r.dy)) { r.left = 0; break; }
      b.x += r.dx; b.y += r.dy; r.left--;
      if (!G.flag('reduceFlicker')) z.float(b.x - r.dx * 4, b.y, '~', '#8fa39a', 0.5, true);   // silt kicked up behind it
    }
    if (r.left > 0) return;
    z.roll = null;
    console.log('[bell2] the bell rolled to', b.x + ',' + b.y);
    // the penny under the bell's starting place shows once the bell has rolled off it
    if (!(z.data.taken || {}).bell2_penny && !z.find('bell2_penny') && !W.occupies(b, BELL_PENNY.x, BELL_PENNY.y)) {
      z.spawn({ kind: 'pickup', id: 'bell2_penny', x: BELL_PENNY.x, y: BELL_PENNY.y, item: 'penny', glyph: 'o', color: '#7a9a6a', name: 'a green penny',
        text: 'Where the bell lay, there\'s an old green penny pressed into the silt. Somebody wished on it.' });
      W.log('Where the bell lay, something small and green glints in the silt.', 'c-acc');
    }
  }
  function ringBell(e, z) {
    G.discover('n_greatbell');
    if (z.roll) return;   // still rolling from the last push
    if (z.ring && z.t - z.ring.t0 < (z.ring.small ? CLANK_WAIT : BELL_SWING)) { W.logOnce('bellswing', 'The bell is still swinging, and it won\'t take another push yet.', 'muted'); return; }
    const p = z.player, dx = p.dx || 0, dy = p.dy || 0;
    // an eel coiled round it muffles it: a dull clunk, no roll, and the clapper in the Pike doesn't answer at all
    if (coiledEels(z).length) {
      z.ring = { t0: z.t, x: e.x, y: e.y - 1, small: true };
      z.float(e.x, e.y - 4, 'clunk', '#8a9a80', 0.9);
      G.addCount('pikeMuffled');
      if (G.count('pikeMuffled') === 1) W.hint('The eel round the bell muffles it. It only clunks, and nothing answers it.');
      else W.log('Clunk. The eel round the bell muffles it.', 'muted');
      console.log('[bell2] the bell is muffled by', coiledEels(z).length, 'coiled eel(s)');
      return;
    }
    const room = rollRoom(z, e, dx, dy), jammed = room.n === 0;
    // from 30% the stroke stirs up silt, and the bell's glow (W.modLight) would light the cloud back up
    const pk0 = z.find('the_pike'), silty = !!(pk0 && !pk0.dead && (pk0.phase || 0) >= 2 && pk0.st !== 'idle');
    z.ring = { t0: z.t, x: e.x, y: e.y - 1, small: jammed };
    if (jammed) {
      // jammed against stone (or a lantern): no swing, a dull clank, half the effect on the Pike
      if (!silty) W.modLight(1, 2);
      z.float(e.x, e.y - 4, 'clonk', '#b8a070', 0.9);
      const where = room.stop === 'you' ? 'you' : 'the ' + String(room.stop).replace(/^(a|an|the|some)\s+/i, '');
      if (!z.data.clanked) { z.data.clanked = true; W.hint('The bell is jammed against ' + where + ', and it only clanks.'); }
      else W.log('Clonk. The bell is jammed against ' + where + '.', 'muted');
      console.log('[bell] drowned bell jammed against', room.stop, 'at', e.x + ',' + e.y);
    } else {
      const n = G.addCount('bell.bloomps');
      if (!silty) W.modLight(2, 4);
      z.flash = { x: e.x, y: e.y - 1, t: 0, life: 1.0, light: W.prepLight({ radius: 24, color: '#ffe8b0', flicker: 0 }) };
      z.roll = { dx, dy, left: room.n, t: 0 };
      if (!z.data.rolled) { z.data.rolled = true; W.hint('The bell rolls away from you along the silt as it rings, leaving a furrow.'); }
      console.log('[bell] drowned bell, stroke', n, 'rolling', room.n, 'cells', dx + ',' + dy, room.stop ? '(stops at ' + room.stop + ')' : '');
      const word = ['Twelve.', 'One.', 'Two.', 'Three.', 'Four.', 'Five.', 'Six.', 'Seven.', 'Eight.', 'Nine.', 'Ten.', 'Eleven.'][n % 12];
      if (n === 1) {
        G.findSecret('bell_bloomp');
        W.log('You put your shoulder to the drowned bell and shove. It swings slowly, and its old clapper hits the bronze: BLOOMP.', 'c-ff');
        W.log('Every candle down here leans towards the sound and lights up.', 'c-ff');
        for (const q of z.entities) if (q.kind === 'lamp' && !q.isLit) W._lightLamp(q, z, true);
        z.data.bloomped = true;
      } else if (n === 12) {
        G.findSecret('bell_twelve');
        W.log('BLOOMP. Twelve.', 'c-ff');
        W.log('On the twelfth stroke the water goes perfectly still, and every candle flame points straight up at the surface.', 'c-ff');
      } else W.log('BLOOMP: ' + word, 'c-ff');
    }
    // the Pike: the clapper in its belly rings along
    const pk = z.find('the_pike');
    if (pk && !pk.dead) {
      const d = bellDist(pk, z);
      if (d <= BELL_REACH && pk.st !== 'idle') {
        const k = G.addCount('pikeRung');
        if (pk.st === 'worry' && pk.lure && pk.lure.isLit) { smashLure(z, pk.lure); glowUp(pk); }
        if (pk.st === 'worry' && pk.bright && pk.bright.kind === 'lure') W.takeLure(pk);
        pk.bright = null;
        if (pk.st === 'flee') { pk.light = pk._lightBefore || pk.light; pk._lightBefore = null; }
        pk.lure = null; pk.lureSpot = null;
        // the tuning fork (`ringlong`): bells ring longer for you, so it stays rigid RING_LONG_BELL x as long
        const long = G.hasAbility('ringlong');
        const open = (jammed ? CLANK_OPEN : Math.max(2.5, 4 - 0.5 * (pk.rungN || 0))) * (long ? RING_LONG_BELL : 1);
        if (long) W.logOnce('bell:ringlong', 'The bell rings on and on, and the Pike\'s belly rings along with it.', 'c-good');
        pk.st = 'rung'; pk.stT = open; pk.rungN = (pk.rungN || 0) + 1; pk.helpless = 'rigid';
        clearPikeTele(z); setPose(pk);
        if (jammed) {
          G.addCount('pikeClank');
          z.float(pk.x, pk.y - 2, 'bonk', '#c8b890', 1.0);
          W.log('Inside the Pike something clanks back, and it stiffens, but only for a moment.', 'c-acc');
        } else {
          z.float(pk.x, pk.y - 2, 'BWANGGG', '#ffe8b0', 1.4);
          W.log('Inside the Pike something answers the bell: BWANGGG. The whole fish goes rigid, and its scales stand open.', 'c-good');
          dropScale(pk, z);
        }
        console.log('[bell2] bell caught the Pike at distance', d, 'open for', open.toFixed(2), 's (stroke #' + k + (jammed ? ', jammed' : '') + ')');
      } else if (pk.st !== 'idle') {
        G.addCount('pikeShudder');
        z.float(pk.x, pk.y - 2, 'bwang', '#c8b890', 0.9);
        W.hint('Far off, the Pike shudders all over, and something inside it rings back.');
        console.log('[bell2] bell rang with the Pike at distance', d, '(too far)');
      }
      // from 30% every stroke stirs the silt up over the bell
      if (silty) {
        const bx = e.x + dx * room.n, by = e.y + dy * room.n;   // over where the bell comes to rest
        z.silt = { x0: bx - SILT.w / 2, x1: bx + SILT.w / 2 - 1, y0: by - SILT.h + 3, y1: by + 2, t: SILT.secs };
        W.logOnce('silt', 'The stroke stirs up the silt round the bell, and your light shrinks to nothing in the cloud.', 'c-bad');
      }
    }
    if (G.has('clapper') && !G.flag('clapperHint')) {
      G.setFlag('clapperHint');
      W.log('You hold the Pike\'s clapper up against the drowned bell. It\'s far too small, and this bell has its own, so the one you\'re carrying must belong to a dry bell up in a tower.', 'c-acc');
    }
  }
  // A stroke knocks a scale loose and you catch it as it drifts past: straight into the satchel, because a
  // runtime pickup is lost if you leave or drown before taking it, and the Pike can't be fought again (review).
  const SCALE_EVERY = 3;
  function dropScale(pk, z) {
    // counted per save (not per attempt), so retrying the fight doesn't restart the count
    G.addCount('pikeRigidStrokes');
    if (G.count('pikeRigidStrokes') % SCALE_EVERY !== 1) return;   // the 1st, 4th, 7th ... rigid stroke
    G.addCount('pikeScalesKnocked');
    G.give('pikescale', 1);
    z.float(pk.x, pk.y + 2, '◊', '#c8d8d0', 0.9, true);
    W.logOnce('pikescale', 'A scale the size of your hand comes loose and drifts past, and you catch it.', 'c-acc');
  }
  // the silt cloud: your light is SILT.light (SILT.deep with the sanctuary lamp) while you are in it
  const inSilt = (z, x, y) => !!(z && z.silt && z.silt.t > 0 && x >= z.silt.x0 && x <= z.silt.x1 && y >= z.silt.y0 && y <= z.silt.y1);
  G.on('stats', (st) => {
    const z = W.zone;
    if (!z || z.id !== 'bell2' || !G.state || !inSilt(z, z.player.x, z.player.y)) return;
    st.light = (G.hasAbility('steadylight') ? SILT.deep : SILT.light) - W.BASE_LIGHT;
  });
  function siltFrame(z, dt) {
    const s = z.silt; if (!s) return;
    s.t -= dt;
    if (s.t <= 0) { z.silt = null; return; }
    if (G.flag('reduceFlicker')) return;
    for (let k = 0; k < 10; k++) {
      const x = G.irand(s.x0, s.x1), y = G.irand(s.y0, s.y1);
      if (!z.inside(x, y) || z.tileSolid(x, y) || W2.occupied(z, x, y)) continue;
      z.float(x, y, G.pick(['░', '▒', '░', '·']), '#7a8a80', 0.35, true);
    }
  }
  function ringFrame(z) {
    const r = z.ring; if (!r) return;
    const t = z.t - r.t0;
    if (t > (r.small ? 0.8 : 2.4)) return;
    if (G.flag('reduceFlicker')) return;
    for (const rad of [t * 14, t * 14 - 5]) {
      if (rad < 1) continue;
      for (let a = 0; a < 360; a += 3) {
        const ar = a * Math.PI / 180, x = Math.round(r.x + Math.cos(ar) * rad * 2), y = Math.round(r.y + Math.sin(ar) * rad);
        if (!z.inside(x, y) || z.opaqueAt(x, y) || W2.occupied(z, x, y)) continue;
        z.float(x, y, rad > 20 ? '.' : 'o', W.hex(255 * (1 - t / 2.6), 220 * (1 - t / 2.6), 150 * (1 - t / 2.6)), 0.07, true);
      }
    }
  }
  // jellies drift up out of the vents during the fight: one every JELLY_VENT s while fewer than JELLY_MAX are about
  const JELLY_VENT = 20, JELLY_MAX = 4;
  function jellyVents(z, dt) {
    const pk = z.find('the_pike');
    if (!pk || pk.dead || pk.st === 'idle') return;
    z._ventJ = (z._ventJ || 0) + dt;
    if (z._ventJ < JELLY_VENT) return;
    z._ventJ = 0;
    if (z.entities.filter((q) => q.enemy === 'jelly' && !q.dead).length >= JELLY_MAX) return;
    const p = z.player, vents = (z._vents || []).filter((v) => man(v, p) >= 20).sort(() => Math.random() - 0.5);
    for (const v of vents) {
      if (!jellyFree(z, { sprite: JELLY, spriteAnchor: { x: 1, y: 0 } }, v.x, v.y)) continue;
      z.spawn({ kind: 'enemy', enemy: 'jelly', id: 'bell2_ventjelly@' + Math.round(z.t), x: v.x, y: v.y, drops: ADD_DROPS.jelly });
      W.logOnce('ventjelly', 'A glow jelly drifts up out of a vent in the floor.', 'muted');
      console.log('[bell2] a jelly came out of the vent at', v.x + ',' + v.y);
      return;
    }
  }
  const lure = (id, x, y) => Object.assign(candle(id, x, y), { cost: 25, lure: true, fightLight: true, staySolid: true, name: 'a drowned lantern', glyph: 'î', unlitColor: '#4a6a68', radius: 5, intensity: 1.3,
    desc: () => (G.flag('pikeDead') ? 'An iron lantern on a chain, at the bottom of the lake. The frame is covered in tooth marks.' : 'An iron lantern on a chain, at the bottom of the lake. Something big keeps coming back to it, judging by the tooth marks.'),
    prompt: 'A drowned lantern on a chain. Something big has bitten the frame more than once.\nLight it with 25 fireflies?', litMsg: 'The lantern lights. Far off in the dark, two pale eyes turn towards it.' });

  // once the Pike is dead, nothing turns towards a newly lit lure (litMsg is a plain string, so it is
  // swapped on the live entities: on entering bell2 and when the Pike dies)
  function calmLures(z) { for (const q of z.entities) if (q.lure) q.litMsg = 'The lantern lights up.'; }

  // The crypt has to read in the dark (a cold playtest: "dark crypt, so I couldn't see jellies, stone or the
  // pike's facing"). Its stone (the six pillars, the edge of the silt banks) and the four lures are marked as
  // seen on entry, so they show in the dim remembered colours wherever your light doesn't reach: you always
  // know where cover is. The Pike, the jellies and the bell draw their sprites in the dark (spriteAlways).
  function knowCrypt(z) {
    const floor = (x, y) => z.inside(x, y) && !z.tileSolid(x, y);
    for (let y = 0; y < z.h; y++) for (let x = 0; x < z.w; x++) {
      const i = y * z.w + x, ch = z.cells[i].ch;
      if (ch === '#' || (ch === 'm' && (floor(x + 1, y) || floor(x - 1, y) || floor(x, y + 1) || floor(x, y - 1)))) z.seen[i] = 1;
    }
    for (const q of z.entities) if (q.lure) z.seen[q.y * z.w + q.x] = 1;
    z.seenDirty = true;
  }
  // A signpost for the bell (51-bosses-economy.md 1.4; the cold playtester never found it): until the Pike
  // notices you, the current rocks the drowned bell every KNOCK_EVERY s. You hear it from anywhere in the
  // crypt; if the Pike is in the bell's reach as it laps, it jerks stiff for a moment (no game effect: it is
  // idle) and its belly rings back. Counter `pikeKnock` adds a line to n_pike.
  const KNOCK_FIRST = 2.5, KNOCK_EVERY = 9;
  function currentKnock(z, dt) {
    const pk = z.find('the_pike'), b = bellEnt(z);
    if (!pk || pk.dead || pk.st !== 'idle' || !b || z.roll) return;
    z._knockT = (z._knockT == null ? KNOCK_FIRST : z._knockT) - dt;
    if (z._knockT > 0) return;
    z._knockT = KNOCK_EVERY;
    z.float(b.x, b.y - 4, 'bloomp', '#d9a441', 1.0);
    const near = bellDist(pk, z) <= BELL_REACH;
    if (near) {
      G.addCount('pikeKnock');
      pk.sprite = PIKE_RUNG[face(pk) < 0 ? 'L' : 'R']; pk.knockT = 0.6;
      z.float(pk.x, pk.y - 2, 'bwang', '#c8b890', 0.9);
    }
    if (!z._knockSaid) { z._knockSaid = true; W.log('From the south comes a soft BLOOMP, as the current rocks something big and bronze.', 'c-acc'); }
    if (near && !z._knockNear) { z._knockNear = true; W.log('A big fish down by the bell goes stiff for a moment, and inside it, something rings back.', 'c-acc'); }
    console.log('[bell2] the current knocked the bell; the Pike', near ? 'jerked (in reach)' : 'is out of reach', 'distance', bellDist(pk, z));
  }

  // ======================================================================
  // bell2: the drowned crypt (116 x 48). Silt banks all round, six stone pillars, four lures, the bell.
  // ======================================================================
  const PILLARS = [[30, 15], [58, 14], [86, 15], [30, 31], [58, 30], [86, 31]];
  function buildCrypt() {
    const K = G.mapkit.grid(116, 48, 'm', 47);
    K.disc(58, 25, 54, 20.5, '.');
    for (const [x, y, rx, ry] of [[6, 14, 6, 3], [6, 35, 6, 3], [110, 14, 6, 3], [110, 35, 6, 3], [20, 7, 6, 2.5], [96, 7, 6, 2.5], [18, 43, 7, 2.5], [98, 43, 7, 2.5]]) K.disc(x, y, rx, ry, 'm');
    K.rect(55, 1, 61, 7, '.');
    for (const [cx, cy] of PILLARS) K.rect(cx - 3, cy - 1, cx + 2, cy + 1, '#');
    for (const [x, y] of [[20, 24], [96, 24], [44, 22], [72, 22], [58, 22]]) K.set(x, y, 'v');
    for (let x = 0; x < 116; x++) { K.set(x, 0, 'm'); K.set(x, 47, 'm'); }
    for (let y = 0; y < 48; y++) { K.set(0, y, 'm'); K.set(115, y, 'm'); }
    return K.rows();
  }
  const CRYPT = buildCrypt();
  const BELL2_ENTS = [
    { kind: 'exit', id: 'bell2_up', x: 58, y: 1, to: 'bell1', at: 'bottom', glyph: '<', color: '#cfe8ff', name: 'the steps up', desc: 'Steps back up to the nave.' },
    lure('bell2_lure1', 44, 40), lure('bell2_lure2', 72, 40), lure('bell2_lure3', 38, 8), lure('bell2_lure4', 78, 8),
    { kind: 'enemy', enemy: 'pike', id: 'the_pike', x: 58, y: 34 },
    // three glow jellies drift in the crypt from the start (more come out of the vents: jellyVents)
    { kind: 'enemy', enemy: 'jelly', id: 'bell2_jelly1', x: 36, y: 22, drops: ADD_DROPS.jelly },
    { kind: 'enemy', enemy: 'jelly', id: 'bell2_jelly2', x: 80, y: 22, drops: ADD_DROPS.jelly },
    { kind: 'enemy', enemy: 'jelly', id: 'bell2_jelly3', x: 58, y: 24, drops: ADD_DROPS.jelly },
    { kind: 'thing', id: 'greatbell', x: 58, y: 42, glyph: 'Ω', color: '#d9a441', name: 'the bell of stillwater', verb: 'ring',
      sprite: BELL_SPR, spriteAnchor: { x: 3, y: 3 }, footprint: true, spriteAlways: true, spriteColor: (ch) => (ch === 'o' ? '#f0c060' : ch === 'S' || ch === '~' ? '#7aa08a' : '#d9a441'),
      desc: 'The bell of Stillwater, lying on its side in the silt with its mouth open. Its own clapper is still in it, so it might ring if you pushed it. The furrow behind it says it has rolled a long way, and the green on its sides is rubbed off in rings, as if something has wrapped itself round it.',
      light: { radius: 2, color: '#d9a441', intensity: 0.35, flicker: 0.05 }, onBump: ringBell },
  ];
  checkPlaced('bell2', CRYPT, BELL2_ENTS);
  G.registerZone(underwater({
    id: 'bell2', name: 'the drowned crypt', music: ['drowned-crypt', 'sunken-bell'],
    spawn: { x: 58, y: 4 },
    entries: { top: { x: 58, y: 4 } },
    map: CRYPT,
    legend: LEGEND,
    entities: BELL2_ENTS,
    onEnter(z) {
      enterWater(z);
      knowCrypt(z);
      if (G.flag('pikeDead')) calmLures(z);
      console.log('[bell] enter bell2, breath', breathLeft(), 'pike dead', !!G.flag('pikeDead'));
    },
    onFrame(z, dt) { waterFrame(z, dt); ringFrame(z); rollFrame(z, dt); siltFrame(z, dt); jellyVents(z, dt); currentKnock(z, dt); bellWrapFrame(z); },
  }));

  // Saves that beat the Pike before the rebuild (51-bosses-economy.md 1.4) never got its scales, which Brannoch's
  // scale coat needs (10). Once, on load: PIKE_BACKFILL scales (the scale coat's 10; a new win gives
  // ~15: 8 on death plus one every third rigid stroke), recorded in flag `pikeScalesBackfilled` so it never repeats. The pennies and
  // the boathook are placed pickups and are still where they were, so they need nothing.
  const PIKE_BACKFILL = 10;
  G.on('load', () => {
    // Items v2: the drowned ring is the Pike's drop; a save that beat it before then gets the ring once
    if (G.flag('pikeDead') && !G.flag('pikeRingBackfilled')) {
      G.setFlag('pikeRingBackfilled');
      if (!G.has('drownedring')) {
        G.give('drownedring', 1, true);
        console.log('[bell] old save beat the Pike before it dropped the drowned ring: gave it');
        setTimeout(() => { if (W.log) W.log('At the bottom of your satchel there\'s a ring of green bronze that came out of the Pike with the clapper. You never noticed it.', 'c-acc'); });
      }
    }
    if (!G.flag('pikeDead') || G.flag('pikeScalesBackfilled')) return;
    G.setFlag('pikeScalesBackfilled');
    if (G.count('pikeScalesKnocked') || G.has('pikescale')) { console.log('[bell] pike scales already received: no backfill'); return; }
    G.give('pikescale', PIKE_BACKFILL, true);
    console.log('[bell] old save beat the Pike before it dropped scales: gave', PIKE_BACKFILL, 'pike scales');
    setTimeout(() => { if (W.log) W.log('Somewhere in your satchel are ' + PIKE_BACKFILL + ' scales off the Pike that you never noticed you\'d picked up.', 'c-acc'); });
  });

  // test hooks (scratch bots and tools/playtest.js)
  G.bell = { pike: () => { const z = W.zone, e = z && z.find('the_pike'); return e ? { st: e.st, hp: e.hp, x: e.x, y: e.y, facing: face(e), phase: e.phase || 0, glow: e.glow || 0, bellDist: bellDist(e, z) } : null; },
    // where the bell would end up pushed along (dx, dy) now: {n, stop}
    rollRoom: (dx, dy) => { const z = W.zone, b = z && bellEnt(z); return b ? rollRoom(z, b, dx, dy) : null; },
    bellDistAt: (x, y, f) => bellDistAt(W.zone, x, y, f), inSilt: (x, y) => inSilt(W.zone, x, y),
    BELL_REACH, BELL_ROLL, PILLARS, LURE_IDS, JELLY_STING };
})();
