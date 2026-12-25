// STILLWATER (zone `lake`, scale 2): Act 3. Wide, calm, reflective. Phase-2 redesign
// (docs/wiki/50-pilot-redesign.md "Phase 2"; design record docs/wiki/20-world.md "lake + bell1-bell2").
// - Lit water shimmers and reflects every light near it (lamps, Dree's lantern, yours): G.w2.shimmer.
// - Fishing: stand on any dock plank with the `rod`, walk into the water to cast, wait, and when the
//   bobber shows `!` walk into it. Nibbles (the bobber twitches) are fake-outs: pulling then spooks it.
//   The reaction window is real-time; in agent mode (G.debug.agentMode) it is 4x longer (min 3 s).
//   The zone's challenge: glowfish (the breathing potion needs one) only bite where the bobber floats in
//   lamplight. Test hooks: G.lake.fishing() / G.lake.forceBite().
// - Dree ferries you to the island (200 fireflies once, or 5 fish). The island has the Sunken Bell
//   entrance (always open; without the `breath` buff you go down on a held breath of ~15 s and then
//   drown: js/content/bell.js `HELD_BREATH`).
// - Creatures: geese guard their nest by the wreck on the north beach (hiss, then charge a straight
//   telegraphed line and knock you back); crayfish in the west reeds only walk and pinch sideways.
// - Found key item: the flippers (carried, ability `strongswim`) in the diver's locker behind the geese.
// The map is built by buildMap() from a fixed seed with G.mapkit; checkPlaced() throws on load if an
// entity (every footprint cell) sits on a cell it can't stand on.
// Shared ids: docs/wiki/30-registry.md.
(function () {
  const W = G.world;
  const W2 = G.w2 = G.w2 || {};
  W2.agent = () => !!(G.debug && G.debug.agentMode);
  // a creature's blow: armour with its floor (W.afterDef, docs/wiki/33-items-v2.md 1b), marked a hit so the pot lid can block it
  // `extra`: what the hit costs besides hp (52-enemy-behaviour.md 2c: knock, down, dark), passed to W.hurtPlayer
  const hurt = (raw, src, extra) => W.hurtPlayer(Math.max(1, Math.round(W.afterDef(raw))), src, Object.assign({ hit: true }, extra || {}));

  // ---------------------------------------------------------------- items
  G.registerItem({ id: 'fish', name: 'a fish', plural: 'fish', heal: 25, desc: 'A cold, wet fish. You can eat it. (heals 25)' });
  G.registerItem({ id: 'oldboot', name: 'an old boot', desc: 'A left boot, full of lake water. Somebody must be missing it.' });
  // Items v2 (docs/wiki/33-items-v2.md section 4a): the lampfish is permanent now (carried; its light +1 went,
  // `lampsale` stays). So are Tobble's grippy gloves (`firmgrip`, `needs` the rod) and the flattest stone
  // (`carried`: no ability, skipStone reads G.has). Numbers live in the stat and `does` lines, not the prose.
  G.registerItem({ id: 'lampfish', name: 'a lampfish', key: true, ability: 'lampsale', color: '#ffe9a0',
    does: 'light lamps for half the fireflies',
    desc: 'A fish with a lamp in it, swimming round and round a jar of lake water in your satchel. Wicks seem to catch more easily when it\'s near.' });
  // Found key item (docs/wiki/32-gear.md "Key items"): works while carried, never worn. The underwater speed
  // is applied by the 'stats' listener below. (As worn gear it also slowed you on land; a key item is always
  // on, so that cost went with the slot.)
  G.ABILITIES.strongswim = 'under water (bell1, bell2) currents do not push you and you swim faster (js/content/lake.js stats listener, js/content/bell.js currentFrame)';
  G.registerItem({ id: 'flippers', name: 'a pair of flippers', key: true, ability: 'strongswim', color: '#5fa08a',
    does: 'kick against a current and swim faster under water',
    desc: 'Green rubber flippers, a size too big. You put them on when you go under water, where you can kick against a current and swim faster. On land you take them off again, because in them you slap along like a duck.' });
  // Found things (docs/wiki/32-gear.md "Built: meadow, lake, bell, hills finds"):
  // - Tobble's grippy gloves (hands, ability `firmgrip`, read by fishFrame/strike below): in the north-shore
  //   reeds near the heron; the dock board says he lost them there.
  // - the right boot (keepsake, south-east reeds; the heron mentions it once it has its own boot): `use` it
  //   with any old boot (every boot the lake gives up is a left one) to make the odd boots (feet).
  // - the flattest stone (keepsake, the west pebble beach): while you carry it, skipped stones go further.
  G.ABILITIES.firmgrip = 'fishing: a bite stays on the hook FIRMGRIP_WINDOW x longer, and pulling on a nibble doesn\'t scare the fish off (js/content/lake.js fishFrame, strike)';
  G.registerItem({ id: 'fishgloves', name: 'Tobble\'s grippy gloves', key: true, ability: 'firmgrip', needs: 'rod', color: '#c0784a',
    does: () => (G.has('rod') ? 'keep a biting fish on the hook twice as long, and tell a nibble from a bite through the gloves' : 'keep a biting fish on the hook twice as long, once you have a rod to fish with'),
    desc: () => 'Fishing gloves with little rubber bumps all over the palms and a T. inked inside each cuff. ' + (G.has('rod') ? 'With these on, the rod doesn\'t slip at all.' : 'They\'re no use without a rod in them.') });
  G.registerItem({ id: 'rightboot', name: 'a right boot', color: '#8a6a44',
    desc: () => 'A right boot, the only one anybody has ever found at Stillwater. It\'s in good shape apart from the water.' + (G.has('oldboot') ? ' You have a left one that would go with it.' : ' If you had a left one, you\'d have a pair.'),
    use() {
      if (!G.has('oldboot')) { G.ui.toast('You need a left boot to go with it. The lake is full of those.'); return; }
      G.take('rightboot'); G.take('oldboot'); G.give('lakeboots');
      console.log('[lake] paired the right boot with an old boot: odd boots');
      G.ui.dialog([{ who: 'a pair of odd boots', text: 'You tip the lake out of the old boot and stand the two side by side. They don\'t match at all, but one is a left and one is a right, and that makes them a pair.' }]);
    } });
  G.registerItem({ id: 'lakeboots', name: 'a pair of odd boots', slot: 'feet', stats: { def: 2, hp: 20 }, color: '#8a6a44',
    desc: 'A right boot from the reeds and a left one from the lake. They don\'t match and they squelch, but they fit, and the leather is thick enough to turn a pinch.' });
  G.registerItem({ id: 'skimstone', name: 'the flattest stone', carried: true, color: '#c8c8c4',
    desc: 'The flattest stone on the beach, worn as smooth as soap. It\'s far too good to throw, so you keep it in your pocket, and the stones you do throw skip further for it.' });
  // Items v2 verb item (docs/wiki/33-items-v2.md 4b): the ship's flare (`flare`, key 9, registered by the
  // engine: once per zone visit everything in sight is lit as bright as day). In the wreck's sea chest
  // (lake_wreck_chest); saves that opened the chest before it was there get it once on entering (lakeFlareBackfill).
  G.registerItem({ id: 'flare', name: 'a ship\'s flare', carried: true, verb: 'flare', color: '#e8704a',
    desc: 'A red ship\'s flare in a dry tin, from a lake that has never had a ship on it. There\'s a striker taped to the side.' });

  // ---------------------------------------------------------------- notes, secrets, cast
  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  N('n_lake', 'places', 'Stillwater', () => (G.flag('dawn') ? 'A lake so calm the sky shows in it.' : 'A lake so calm the stars show in it.') + '\n\nWhere a light stands near the water, the water reflects it.\n\nThere\'s an island in the middle, with something on it that used to ring.');
  N('n_fishing', 'things', 'fishing', 'Stand on a dock with a rod. Walk into the water to cast, then wait.\n\nWhen the bobber **goes under** {ff|(!)}, walk into it, fast.\n\nIf it only *twitches*, a fish is thinking about it. Pull then and you scare it off.\n\nTobble says fish like a light, and glowfish won\'t come near a bobber in the dark at all.');
  N('n_fish', 'creatures', 'fish', 'A cold, wet fish you can eat. {dim|(H eats one: +25 hp)}');
  N('n_oldboot', 'things', 'the old boot', () => 'A left boot. The lake is full of them, and every one is a left.\n\n' +
    (G.flag('heronBooted') ? 'The heron by the reeds has one now.' : '{dim|Someone tall and grumpy in the shallows would like a word about boots.}'));
  N('n_lampfish', 'creatures', 'the lampfish', 'A very rare fish with a lamp in it.\n\nIt lights the water around it. You keep yours in a jar, and while you carry it lamps light for half the fireflies.');
  N('n_dree', 'people', 'Dree', 'The ferrywoman. She rows a flat black boat between the shore and the island, with a lantern on a pole.\n\nShe has never once fallen in, and she wants that on her headstone.');
  N('n_heron', 'people', 'the heron', () => (G.flag('heronBooted')
    ? 'A tall grey heron in the shallows. It stood on one leg for years because it had lost a boot. You gave it an old one, and now it stands on two.\n\nHerons don\'t wear boots, but don\'t say that to the heron.'
    : 'A tall grey heron, standing on one leg in the shallows. It isn\'t doing that by choice.\n\nIt lost a boot. Herons don\'t wear boots, but don\'t say that to the heron.'));
  N('n_island', 'places', 'the drowned chapel', 'A ruined chapel on the island. Steps go down from the altar into black water.\n\nThe bell of Stillwater used to hang here and ring the hours. Then the hours stopped, the chapel sank, and the bell went down with it.\n\nYou\'d need to breathe water to follow it. {dim|You can\'t do that on your own.}');
  N('n_goose', 'creatures', 'geese', 'Four geese nest on the north beach, round the diver\'s locker, and they think the whole beach is theirs.\n\nWhen one puts its wings up and hisses, it is about to run at you in a straight line, and it hits like a door. Step out of the line. They never chase you far from their nest.');
  N('n_crayfish', 'creatures', 'crayfish', () => 'Big crayfish that live in the west reeds. They only ever walk sideways, and their claws only reach sideways.\n\nStand above or below one and it can\'t touch you.' +
    (G.count('crayHeld') ? '\n\nOne that gets you hangs on and squeezes. Wriggling hard gets you loose, and so does hitting it.' : ''));
  N('n_flippers', 'things', 'the diver\'s locker', 'A wooden locker on the north beach, painted DIVER. Years ago somebody went down after the bell of Stillwater in a brass helmet, and left his flippers in here for next time.\n\nHis note said he would be back by noon.');

  G.registerSecret('lake_heron', 'a boot for the heron');
  G.registerSecret('lake_skip', 'seven skips');
  G.registerSecret('lake_sun', 'the sun in the lake');

  G.registerCast({ id: 'dree', name: 'Dree', role: 'the ferrywoman', line: 'I\'ve never fallen in, not once. Write that down.' });
  G.registerCast({ id: 'heron', name: 'the heron', role: 'a bird with one boot', line: 'It was the left one. It\'s always the left one.' });

  // ---------------------------------------------------------------- portraits (dialog)
  // Shown for every dialog line with this `who` (G.registerPortrait, js/core/ui.js).
  // Dree: hooded, frowning with concentration, in her flat boat with the lantern on its pole.
  G.registerPortrait('Dree', [
    '              _|_',
    '    .---.     |*|',
    '   /  _  \\    "|"',
    '   | \\ / |     |',
    '   | o o |     |',
    '   \\  =  /     |',
    ' ___\\___/______|___',
    ' \\________________/',
  ].join('\n'));
  // the heron: long beak, one eye, S-neck, standing on its one leg.
  G.registerPortrait('the heron', [
    '           ___',
    '  ========( o \\',
    '           \\  |',
    '            ) )',
    '           / /___',
    '          (  ~~~ \\_',
    '           \\______/',
    '              |',
  ].join('\n'));
  // Tobble the fisher: a hat covered in fishing flies, a rod, a fish on the line. His shop is in
  // js/content/village.js (who: 'Tobble the fisher'); the portrait lives here with the fishing.
  G.registerPortrait('Tobble the fisher', [
    '  ,*~*,*~*,*~*,      /|',
    '  |___________|     / |',
    ' (_____________)   /  |',
    '    | o   o |     /   |',
    '    |   >   |    /    |',
    '    |\'\\___/\'|   /    ><>',
    '   _|_______|__/',
  ].join('\n'));

  // ---------------------------------------------------------------- shimmer + reflections
  // Lit water shimmers: glints on visible water cells, colored by the light that reaches them, and
  // a wobbling column of reflection under every light source near the water (lamps, lanterns, you).
  // Drawn as on-cell floats, so nothing is added to the map or the entity list.
  W2.viewOrigin = (z) => {
    const VW = W.VIEW_W, VH = W.VIEW_H;
    const ox = z.w <= VW ? -Math.floor((VW - z.w) / 2) : G.clamp(z.player.x - (VW >> 1), 0, z.w - VW);
    const oy = z.h <= VH ? -Math.floor((VH - z.h) / 2) : G.clamp(z.player.y - (VH >> 1), 0, z.h - VH);
    return [ox, oy];
  };
  // only wave shapes, and few of them: punctuation glints and per-cell flicker read as noise (owner,
  // 2026-11-28: 'ocean still looks weird'); reflection columns are off by default for the same reason
  const GLINT = ['~', '≈'];
  const REFL_NEAR = ['|', '¦', ':', '|'], REFL_FAR = [':', "'", '.', '`', ','];
  W2.isWater = (z, x, y) => z.tileAt(x, y).ch === '~';
  W2.lightRgb = (z, x, y) => {
    const i = y * z.w + x, a = G.world.drawAmb(z);   // soft daylight and the time of day, as in engine.js compose
    return [z.LR[i] + a[0], z.LG[i] + a[1], z.LB[i] + a[2]];
  };
  // cells where decoration must not be drawn: you, entities, and telegraphed (red !) attack cells
  W2.telegraphed = (z, x, y) => z.telegraphs.some((t) => t.cells.some((c) => c.x === x && c.y === y));
  // start a telegraph and wipe any decoration floats already sitting on its cells; `opts` is z.telegraph's (H3 style, tag)
  W2.telegraph = (z, cells, delay, fn, color, opts) => {
    const k = new Set(cells.map((c) => c.x + ',' + c.y));
    z.floats = z.floats.filter((f) => !k.has(f.x + ',' + f.y));
    return z.telegraph(cells, delay, fn, color, opts);
  };
  W2.occupied = (z, x, y) => (x === z.player.x && y === z.player.y) || !!z.entityAt(x, y) || (z.telegraphs.length > 0 && W2.telegraphed(z, x, y));
  W2.shimmer = (z, dt, opts = {}) => {
    if (G.flag('reduceFlicker')) return;
    z._shAcc = (z._shAcc || 0) + dt;
    if (z._shAcc < 0.07) return;
    z._shAcc = 0;
    const isW = opts.isWater || W2.isWater;
    const [ox, oy] = W2.viewOrigin(z);
    // random glints across lit water in view
    for (let k = 0; k < (opts.samples || 10) * z.scale; k++) {
      const x = ox + ((Math.random() * W.VIEW_W) | 0), y = oy + ((Math.random() * W.VIEW_H) | 0);
      if (!z.inside(x, y) || !isW(z, x, y) || !z.canSee(x, y) || W2.occupied(z, x, y)) continue;
      const L = W2.lightRgb(z, x, y), lum = Math.max(L[0], L[1], L[2]);
      if (lum < (opts.min || 0.22) || Math.random() > (lum - 0.15) * (opts.rate || 0.9)) continue;
      const k2 = 0.55 + Math.random() * 0.5;
      z.float(x, y, G.pick(opts.glyphs || GLINT), W.hex(60 + L[0] * 200 * k2, 70 + L[1] * 200 * k2, 95 + L[2] * 190 * k2), G.rand(0.3, 0.8), true);
    }
    if (opts.reflect !== true) return;
    // reflection columns under light sources standing at (or near) the water's edge
    const srcs = [];
    for (const e of z.entities) if (e.light && !e.dead && !e.noReflect) srcs.push([e.x, e.y, e.light._c, e.light.intensity]);
    const lan = G.equipped('lantern');
    srcs.push([z.player.x, z.player.y, lan ? [1, 0.84, 0.6] : [0.95, 0.9, 0.55], 0.8]);
    const S = z.scale;
    for (const [sx, sy, c, inten] of srcs) {
      if (Math.abs(sx - z.player.x) > 40 * S || Math.abs(sy - z.player.y) > 20 * S) continue;
      for (let d = 1; d <= 5 * S; d++) {
        const wob = d >= 3 * S && Math.random() < 0.35 ? (Math.random() < 0.5 ? -1 : 1) : 0;
        const x = sx + wob, y = sy + d;
        if (!z.inside(x, y) || !isW(z, x, y) || !z.canSee(x, y) || W2.occupied(z, x, y)) continue;
        if (Math.random() > 0.55 - (d / S) * 0.06) continue;
        const f = Math.min(1.2, inten) * (1.15 - (d / S) * 0.17) * G.rand(0.7, 1.05);
        z.float(x, y, G.pick(d <= 2 * S ? REFL_NEAR : REFL_FAR), W.hex(40 + 215 * c[0] * f, 35 + 205 * c[1] * f, 30 + 170 * c[2] * f), G.rand(0.18, 0.4), true);
      }
    }
  };

  // ---------------------------------------------------------------- fishing
  // The bobber is a solid entity on the water cell you cast into; walking into it is "pull".
  G.registerEntityKind('bobber', {
    layer: 2,
    // Glyphs: • and ◦ while it floats, ! and ● when something bites. Not 'o'/'O': letters mean creatures.
    defaults: { glyph: '◦', color: '#e8dcc0', solid: true, name: 'your bobber', desc: 'It was red and white once. Now it\'s mostly grey.' },
    verb: () => 'pull',
    onBump(e, z) { strike(z); },
  });
  // Catch table. w = weight, win = reaction window in real seconds. `lit`: only bites where the bobber
  // floats in lamplight (the zone's challenge: the breathing potion needs a glowfish).
  const CATCH = {
    fish: { w: 46, win: 0.95, glyph: '>', color: '#9ab8c8' },
    riverweed: { w: 17, win: 1.2, glyph: '%', color: '#4f9a5f' },
    oldboot: { w: 11, win: 1.5, glyph: 'b', color: '#8a6a44' },
    glowfish: { w: 14, win: 0.6, glyph: '>', color: '#5fd0e0', lit: true },
    tiny: { w: 10, win: 0.85, glyph: '.', color: '#c8d8e0' },
    note_sol: { w: 3.2, win: 1.0, glyph: '♪', color: '#f4d35e' },
    lampfish: { w: 0.9, win: 0.5, glyph: '>', color: '#ffe9a0' },
  };
  // lamplight on the bobber: the lighthouse's beam has just been over it (G.market.beam, js/content/works-shore.js), or it's
  // within the pool of a lit lamp (not your lantern, not Dree's), measured on screen
  // (rows count double: a cell is about twice as tall as it is wide)
  const lampLit = (z, x, y) => (!!G.market && G.market.beam(z, x, y)) || z.entities.some((e) => e.kind === 'lamp' && e.isLit && e.light && Math.hypot(x - e.x, (y - e.y) * 2) <= e.light.radius * 0.6);
  const CATCH_LINES = {
    fish: ['A fish!', 'A fish. It flaps once in your hands.', 'A fish, and a good size, too.', 'A cold, slippery fish.'],
    riverweed: ['A clump of river weed.', 'River weed. It sticks to your hands.'],
    oldboot: ['An old boot, a left one.', 'A boot. You check it for fish, but it\'s only full of lake.'],
    glowfish: ['A glowfish! It lights up your hands.', 'A glowfish. It wriggles in your hands.'],
    tiny: ['A tiny fish. You throw it back, and it spits out a firefly on the way down.', 'A fish the size of your thumb. You throw it back, and it leaves a firefly behind.'],
    note_sol: ['A soggy scrap of sheet music, wrapped around a fish. It has one note on it: "sol".'],
    lampfish: ['A LAMPFISH, a fish with a lamp in it. It lights up the whole dock.'],
  };
  const NOTE_FOR = { fish: 'n_fish', oldboot: 'n_oldboot', lampfish: 'n_lampfish' };
  function rollCatch(z, bx, by) {
    const w = {};
    for (const id in CATCH) w[id] = CATCH[id].w;
    if (G.has('note_sol') || G.flag('caughtSol')) delete w.note_sol;
    if (G.flag('caughtLampfish')) delete w.lampfish;
    else w.lampfish += Math.min(4, G.count('fish.caught') * 0.06); // the lake warms to regulars
    // the glow bobber (ability `glowbob`, Tobble's tackle) carries its own light, so it counts as lit anywhere
    const lit = lampLit(z, bx, by) || G.hasAbility('glowbob');
    for (const id in w) if (CATCH[id].lit && !lit) delete w[id];
    if (G.market && G.market.clearWater(z, bx, by)) { delete w.oldboot; delete w.riverweed; delete w.tiny; }   // you can see what you're fishing for
    let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0);
    for (const id in w) { r -= w[id]; if (r <= 0) return id; }
    return 'fish';
  }
  const TINY_PENNY = 0.2;
  // Tobble's grippy gloves (ability `firmgrip`) hold a bite this many times longer
  const FIRMGRIP_WINDOW = 2;
  const fishWindow = (id) => (W2.agent() ? Math.max(3, CATCH[id].win * 4) : CATCH[id].win) * (G.hasAbility('firmgrip') ? FIRMGRIP_WINDOW : 1);

  // Tobble's lamp is a village resident lamp (js/content/village.js records lit lamps in zoneData('village').lit).
  const tobbleUp = () => G.flag('dawn') || !!(G.zoneData('village').lit || {}).lamp_tobble;
  // Called by the lake water's onBump: cast if standing on a dock with a rod.
  function castAt(z, wx, wy) {
    const px = z.player.x, py = z.player.y;
    if (z.fish || z.ride) return true;
    if (z.tileAt(px, py).ch !== '=') return false;
    if (!G.has('rod')) {
      W.logOnce('norod', G.pick(['The fish are right there, but you have no rod.', 'You could fish here, if you had a rod.']) + ((G.state.flags.met || {}).tobble ? ' (Tobble sells rods, in his shack by the village pond.)' : tobbleUp() ? ' (Whoever lives in the shack hung with nets, by the village pond, must fish.)' : ' (Whoever lives in the shack hung with nets, by the village pond, must fish. Their lamp is dark.)'), 'muted');
      return true;
    }
    const bob = z.spawn({ kind: 'bobber', x: wx, y: wy, id: 'bobber' });
    z.fish = { phase: 'wait', t: G.rand(2.2, 5.5) * (G.hasAbility('quickbite') ? G.market.HOOK : 1), px, py, bob, nibbles: G.irand(0, 3), spook: 0, bobT: 0 };
    if (G.addCount('fish.casts') === 1) W.log('(You are fishing now. Wait for the bobber to go under, then walk into it. Walk away to reel in.)', 'muted');
    G.discover('n_fishing');
    W.log(G.pick(['You cast, and the bobber lands on the water with a plip.', 'You cast. The line goes out and the bobber settles, and now you wait.', 'Plip. Rings spread out across the water.']), 'muted');
    console.log('[lake] cast at', wx + ',' + wy, 'lamplight', lampLit(z, wx, wy));
    return true;
  }
  function endFishing(z, msg, cls) {
    if (!z.fish) return;
    if (z.fish.bob && !z.fish.bob.dead) z.remove(z.fish.bob);
    z.fish = null;
    if (msg) W.log(msg, cls || 'muted');
  }
  function strike(z) {
    const f = z.fish; if (!f) return;
    const b = f.bob;
    if (f.phase === 'bite') {
      const id = f.catchId;
      endFishing(z);
      landCatch(z, id, b.x, b.y);
      return;
    }
    if (f.spook > 0 && G.hasAbility('firmgrip')) {
      // the grippy gloves: you feel it's only a nibble, so you don't pull, and the fish stays
      W.log(G.pick(['Through the gloves the line feels like a nibble, not a bite, so you leave it.', 'You feel the fish mouthing the worm through the gloves, and you wait.']), 'muted');
      return;
    }
    if (f.spook > 0) {
      f.spook = 0; f.phase = 'wait'; f.t = G.rand(4, 7); f.nibbles = G.irand(0, 2);
      W.log(G.pick(['You yank too early. The fish was only nibbling, and now it\'s gone.', 'You pull too early, and the fish swims off.']), 'c-bad');
      return;
    }
    W.log(G.pick(['You pull, but nothing\'s there.', 'You reel in a bit, but there\'s nothing on it, so you let it back out.']), 'muted');
    f.t = Math.max(f.t, G.rand(1.5, 3));
  }
  function landCatch(z, id, x, y) {
    const c = CATCH[id];
    G.addCount('fish.caught');
    G.addCount('fish.' + id);
    z.float(x, y, c.glyph, c.color, 1.4);
    W.log(G.pick(CATCH_LINES[id]), id === 'lampfish' || id === 'note_sol' ? 'c-ff' : 'c-good');
    if (id === 'tiny') {
      G.gain(G.irand(1, 3));
      // a penny now and then (51-bosses-economy.md section 3: about 2% of bites, tiny fish are ~10% of them)
      if (Math.random() < TINY_PENNY) { G.give('penny', 1); W.log('It coughs up a green penny as it goes.', 'c-acc'); console.log('[lake] a tiny fish gave a penny'); }
    }
    else G.give(id, 1);
    if (id === 'note_sol') G.setFlag('caughtSol');
    if (id === 'lampfish') G.setFlag('caughtLampfish');
    if (NOTE_FOR[id]) G.discover(NOTE_FOR[id]);
    console.log('[lake] caught', id, '(catch #' + G.count('fish.caught') + ')');
  }
  function fishFrame(z, dt) {
    const f = z.fish; if (!f) return;
    if (z.player.x !== f.px || z.player.y !== f.py) return endFishing(z, 'You reel in and walk off.');
    const b = f.bob;
    f.t -= dt; f.bobT += dt;
    if (f.spook > 0) f.spook -= dt;
    if (f.phase === 'wait') {
      b.glyph = '◦'; b._rgb = W.rgb('#e8dcc0');
      if (f.t > 0) return;
      if (f.nibbles > 0) {
        f.nibbles--; f.t = G.rand(1.3, 2.8); f.spook = W2.agent() ? 1.0 : 0.6;
        z.float(b.x, b.y, '.', '#9ab8d0', 0.5);
        W.log(G.pick(['The bobber twitches.', 'The bobber twitches. Something down there is nibbling.', 'A tiny ripple: only a nibble, so not yet.']), 'muted');
        return;
      }
      // the signpost for the zone's challenge: in the dark, a glowfish sometimes comes up to look and turns away
      if (!f._force && !lampLit(z, b.x, b.y) && !G.hasAbility('glowbob') && !f.glowLook && Math.random() < 0.22) {
        f.glowLook = true; f.t = G.rand(1.5, 3);
        for (let k = 1; k <= 3; k++) z.float(b.x + (k - 2), b.y + 1, '·', '#5fd0e0', 0.5 + k * 0.25, true);
        W.log(G.pick(['A pale blue glow comes up under the bobber, hangs there in the dark water, and sinks away again.', 'Something glowing swims up to your bobber, doesn\'t like the dark around it, and turns back down.']), 'c-acc');
        console.log('[lake] a glowfish looked at an unlit bobber');
        return;
      }
      f.phase = 'bite'; f.catchId = f._force || rollCatch(z, b.x, b.y); f.t = fishWindow(f.catchId);
      b.glyph = '!'; b._rgb = W.rgb('#fff0a0');
      z.float(b.x, b.y, '!', '#ffe07a', Math.min(1, f.t));
      W.log('The bobber goes under! (!) Pull!', 'c-ff');
      console.log('[lake] bite', f.catchId, 'window', f.t.toFixed(2) + 's');
      return;
    }
    if (f.phase === 'bite') {
      b.glyph = (f.bobT * 8 % 2) < 1 ? '!' : '◉';
      if (f.t <= 0) {
        f.phase = 'wait'; f.t = G.rand(3, 6); f.nibbles = G.irand(0, 2);
        b.glyph = '◦';
        W.log(G.pick(['It got away, and took the worm with it.', 'It\'s gone, and the water goes flat again.', 'You\'re too slow. Something big turns over down there and swims off.']), 'c-bad');
      }
    }
  }

  // ======================================================================
  // the map (176 x 64 fine cells). Built from a fixed seed: never changes between loads.
  // ======================================================================
  const MW = 176, MH = 64;
  // landmarks (fine cells); entities below use these so the map and the entities stay together
  const P = {
    road: { x: 175, y: 33 }, east: { x: 172, y: 33 },
    dock: { x0: 126, x1: 152, y0: 18, y1: 20 },        // Tobble's dock (north-east)
    jetty: { x0: 140, x1: 158, y0: 40, y1: 42 },       // the ferry jetty (east)
    pier: { x0: 95, x1: 97, y0: 46, y1: 58 }, pierEnd: { x0: 92, x1: 100, y0: 43, y1: 45 },   // the long pier (south)
    chapel: { x0: 61, x1: 79, y0: 25, y1: 33 },        // the ruined chapel (island)
    mooring: { x0: 84, x1: 92, y0: 29, y1: 31 },       // the island mooring jetty
    sun: { x: 96, y: 37 },                              // the drowned sun (centre of the gold ring)
    nest: { x: 66, y: 5 },                               // the geese's nest (north beach)
    sandbar: { x: 40, y: 44 },
  };
  // Dree's moorings (the boat's middle cell; the dock cell you step off onto)
  const MOOR = { main: { x: 138, y: 41, dockX: 140 }, island: { x: 94, y: 30, dockX: 92 } };   // the boat's near end touches the jetty's last plank
  function buildMap() {
    const K = G.mapkit.grid(MW, MH, ',', 7);
    const CX = 86, CY = 32;
    K.disc(CX, CY, 68, 23, '~');
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + K.r() * 0.2;
      K.disc(CX + Math.cos(a) * 64, CY + Math.sin(a) * 21, 6 + K.r() * 6, 2 + K.r() * 2, '~');
    }
    // keep a walkable ring round the water
    K.rect(0, 0, MW - 1, 6, ',', (o) => o === '~'); K.rect(0, 58, MW - 1, MH - 1, ',', (o) => o === '~');
    K.rect(0, 0, 11, MH - 1, ',', (o) => o === '~'); K.rect(162, 0, MW - 1, MH - 1, ',', (o) => o === '~');
    // the island
    K.disc(70, 29, 16, 7, ','); K.disc(62, 33, 8, 4, ','); K.disc(80, 27, 8, 3.5, ',');
    // the sandbar (south-west), reached through shallows (wellies)
    K.disc(P.sandbar.x, P.sandbar.y, 3.5, 1.6, '.');
    const water = (x, y) => K.get(x, y) === '~';
    const near = (x, y, rx, ry) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if (water(x + i, y + j)) return true; return false; };
    const sand = [];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (K.get(x, y) === ',' && near(x, y, 3, 1)) sand.push([x, y]);
    for (const [x, y] of sand) K.set(x, y, '.');
    // willow clumps and bushes on the grass
    for (let i = 0; i < 46; i++) {
      const x = 6 + Math.floor(K.r() * (MW - 12)), y = 4 + Math.floor(K.r() * (MH - 8));
      const ch = K.r() < 0.6 ? 'T' : '%';
      K.disc(x, y, 1 + K.r() * 2.2, 0.6 + K.r() * 0.9, ch, (o) => o === ',');
    }
    // flat-pebble beach (west) and reed beds
    K.disc(16, 30, 7, 12, 'p', (o) => o === '.');
    K.disc(13, 20, 6, 4, '"', (o) => o === ',' || o === '.' || o === 'T' || o === '%'); K.disc(14, 44, 7, 4, '"', (o) => o === ',' || o === '.' || o === 'T' || o === '%');
    K.disc(120, 6, 9, 2.2, '"', (o) => o === ',' || o === '.'); K.disc(150, 52, 7, 3, '"', (o) => o === ',' || o === 'T' || o === '%');
    K.disc(44, 57, 8, 2, '"', (o) => o === ',' || o === 'T' || o === '%');
    // shallows: the heron's (north-east) and the wade out to the sandbar (south-west)
    K.disc(108, 9, 6, 1.6, '≈', (o) => o === '~' || o === '.');
    K.walk(33, 50, P.sandbar.x - 2, P.sandbar.y + 1, { ch: '≈', width: 2, wiggle: 0.2, keep: (o) => o !== '~' });
    // the road in from the village
    K.rect(160, P.road.y - 1, MW - 1, P.road.y + 1, ':');
    K.walk(160, P.road.y, 153, 21, { ch: ':', width: 2, wiggle: 0.25, keep: (o) => o === '~' });
    K.walk(160, P.road.y, 159, 39, { ch: ':', width: 2, wiggle: 0.2, keep: (o) => o === '~' });
    // the docks, the jetty, the pier and the island mooring (planks over water)
    const D = P.dock, J = P.jetty, Pi = P.pier, Pe = P.pierEnd, M = P.mooring;
    K.rect(D.x0, D.y0, D.x1, D.y1, '='); K.rect(J.x0, J.y0, J.x1, J.y1, '=');
    K.rect(Pi.x0, Pi.y0, Pi.x1, Pi.y1, '='); K.rect(Pe.x0, Pe.y0, Pe.x1, Pe.y1, '='); K.rect(M.x0, M.y0, M.x1, M.y1, '=');
    // open water round the moorings so the boat has room
    K.rect(MOOR.main.x - 3, MOOR.main.y - 1, J.x0 - 1, MOOR.main.y + 1, '~');
    K.rect(M.x1 + 1, MOOR.island.y - 1, MOOR.island.x + 3, MOOR.island.y + 1, '~');
    // the chapel ruins: broken walls round a flagstone floor, the altar at the north end
    const C = P.chapel;
    K.rect(C.x0, C.y0, C.x1, C.y1, 'f');
    for (let x = C.x0; x <= C.x1; x++) { K.set(x, C.y0, '#'); K.set(x, C.y1, '#'); }
    for (let y = C.y0; y <= C.y1; y++) { K.set(C.x0, y, '#'); K.set(C.x1, y, '#'); }
    // gaps where the walls fell: the door (east), and two breaches
    for (const [x, y] of [[C.x1, 29], [C.x1, 30], [C.x1, 31], [66, C.y1], [67, C.y1], [C.x0, 27], [C.x0, 28], [74, C.y0]]) K.set(x, y, 'f');
    // fallen stones inside
    for (const [x, y] of [[64, 31], [76, 27], [75, 31]]) K.set(x, y, '^');
    // willows round the edge
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const d = Math.min(x, y * 2, MW - 1 - x, (MH - 1 - y) * 2);
      if (d <= 2 || (d <= 4 && K.r() < 0.45)) K.set(x, y, 'T');
    }
    K.rect(165, P.road.y - 1, MW - 1, P.road.y + 1, ':');
    return K.rows();
  }
  const MAP = buildMap();

  // ---------------------------------------------------------------- the ferry
  // boat path between the moorings: a straight run across open water (checked on load)
  function ferryPath(from) {
    const a = from === 'main' ? MOOR.main : MOOR.island, b = from === 'main' ? MOOR.island : MOOR.main;
    const pts = [], n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    for (let i = 1; i <= n; i++) pts.push([Math.round(a.x + (b.x - a.x) * i / n), Math.round(a.y + (b.y - a.y) * i / n)]);
    return pts;
  }
  for (const [x, y] of ferryPath('main')) for (const dx of [-1, 0, 1]) if (MAP[y][x + dx] !== '~') throw new Error('[lake] the ferry path crosses "' + MAP[y][x + dx] + '" at ' + (x + dx) + ',' + y);
  const ferrySide = (z) => z.data.ferryAt || 'main';
  function placeBoat(z, x, y, riding) {
    const d = z.find('dree'), l = z.find('boat_l'), r = z.find('boat_r');
    if (!d || !l || !r) throw new Error('[lake] the ferry entities are missing');
    l.x = x - 1; l.y = y;
    if (riding) { d.x = x + 1; d.y = y; r.hidden = true; r.x = x + 1; r.y = y; }
    else { d.x = x; d.y = y; r.hidden = false; r.x = x + 1; r.y = y; }
  }
  const RIDE_LINES = [
    'Dree rows, and the oars don\'t make a sound.',
    'The lantern on its pole sways, and its reflection sways with it.',
    '"Don\'t lean," says Dree, though you weren\'t leaning.',
    'Something long and pale turns over under the boat.',
  ];
  function startRide(z) {
    const from = ferrySide(z);
    const path = ferryPath(from);
    z.ride = { path, i: 0, t: 0, from, line: 0 };
    const m = MOOR[from];
    W.teleport(m.x, m.y);
    const dest = MOOR[from === 'main' ? 'island' : 'main']; G.state.pos = { x: dest.dockX, y: dest.y };
    placeBoat(z, m.x, m.y, true);
    W.log('The boat pushes off. (It glides across by itself: just wait.)', 'muted');
    console.log('[lake] ferry from', from, 'steps', path.length);
  }
  function rideFrame(z, dt) {
    const r = z.ride; if (!r) return;
    r.t += dt;
    const STEP = 0.12;
    while (r.t >= STEP && r.i < r.path.length) {
      r.t -= STEP;
      const [x, y] = r.path[r.i++];
      // the save keeps the destination dock, never open water (a reload mid-ride lands you there)
      const dest = MOOR[r.from === 'main' ? 'island' : 'main'];
      z.player.x = x; z.player.y = y; G.state.pos = { x: dest.dockX, y: dest.y };
      placeBoat(z, x, y, true);
      if (r.i % 12 === 6 && r.line < RIDE_LINES.length) W.log(RIDE_LINES[(r.line++ + G.count('ferry.rides')) % RIDE_LINES.length], 'muted');
    }
    if (r.i >= r.path.length && r.t >= 0.3) {
      const to = r.from === 'main' ? 'island' : 'main', m = MOOR[to];
      z.data.ferryAt = to;
      z.ride = null;
      placeBoat(z, m.x, m.y, false);
      W.teleport(m.dockX, m.y);
      G.addCount('ferry.rides');
      W.log(to === 'island' ? 'The boat bumps the island jetty. "Here\'s the island," says Dree.' : 'The boat bumps the shore. "Here\'s the shore," says Dree.', 'c-acc');
      if (to === 'island') G.discover('n_island');
      console.log('[lake] ferry arrived', to);
    }
  }
  function dreeTalk(e, z) {
    if (z.ride) return;
    G.meet('dree'); G.discover('n_dree');
    if (G.flag('dawn')) return G.ui.say('Dree', 'Look at that. The water\'s got a sky in it again. I\'d forgotten it was blue under there.', [
      { label: 'ride across', fn: () => startRide(z) }, ...(G.market ? G.market.ferry(z) : []), { label: 'not now', fn: () => {} }]);
    const side = ferrySide(z);
    const bellTale = () => G.ui.say('Dree', G.flag('bellRung')
      ? 'I heard the village bell from out on the water, and I felt it in the oars. That clapper was down there for a hundred years. Thank you for that.'
      : 'Which one? The chapel bell went under with the chapel, and it\'s still down there. The village bell lost its clapper to the lake a hundred years back. They say a big fish ate it. Fish will eat anything.\n\nMy gran said that when the chapel bell still rang, every fish in the lake went stiff for a moment and floated up. She used to row out at noon and pick them up.');
    if (!G.flag('ferryPaid')) {
      const intro = G.flag('dreeMet') ? 'It\'s still two hundred.' : 'I row the ferry out to the island, and it costs two hundred fireflies.\n\nOnly the first trip is two hundred. After that I take you for nothing, because I\'d be going anyway.';
      G.setFlag('dreeMet');
      const pay = (how) => {
        if (how === 'ff' && !G.spend(200)) return G.ui.say('Dree', 'That\'s not two hundred. I can count.');
        if (how === 'fish' && !G.take('fish', 5)) return;
        G.setFlag('ferryPaid');
        console.log('[lake] ferry paid with', how);
        G.ui.say('Dree', how === 'fish' ? 'Five fish is fair. Sit in the middle, and don\'t lean.' : 'Good. Sit in the middle, and don\'t lean.', null, () => startRide(z));
      };
      return G.ui.say('Dree', intro, [
        { label: 'pay (200 fireflies)', cls: G.canAfford(200) ? 'ffbtn' : 'cant', fn: () => pay('ff') },
        { label: 'pay in fish (5)', if: () => G.qty('fish') >= 5, fn: () => pay('fish') },
        { label: 'what is on the island?', fn: () => G.ui.say('Dree', 'That\'s the old chapel. It used to have a bell, but the bell went under, and most of the chapel went with it.\n\nSomething big lives down there now. It bumps the boat when I row over it, so I row around it.\n\nYou\'d need to breathe water to go and look. They say Mags in the village brews something for that, out of river weed, a frog and something from this lake that glows.') },
        { label: 'ask about the bell', fn: bellTale },
        { label: 'not now', fn: () => {} },
      ]);
    }
    const says = side === 'main' && G.market && G.market.dree(), lines = says ? [says] : side === 'main'
      ? ['Island?', 'You\'re back again. Are you going to the island?', G.flag('pikeDead') ? 'They say the big one\'s gone. I still row around where it was, out of habit. Are you going to the island?' : 'Island?']
      : [G.flag('pikeDead') ? 'You did something down there, because the big one\'s stopped bumping the boat. Back to the shore?' : 'Shore?', 'Shore?'];
    G.ui.say('Dree', G.pick(lines), [
      { label: side === 'main' ? 'to the island' : 'to the shore', fn: () => startRide(z) },
      ...(G.market && side === 'main' ? G.market.ferry(z) : []),
      { label: 'ask about the bell', fn: bellTale },
      { label: 'not now', fn: () => {} },
    ]);
  }

  // ---------------------------------------------------------------- the heron
  // the heron is one cell, like every talking creature: 'ʃ' (neck and beak); it turns boot-brown once booted
  // (not ¦ or |: those are the water's reflection glyphs, see REFL_NEAR)
  function heronTalk(e, z) {
    G.meet('heron'); G.discover('n_heron');
    if (G.flag('dawn')) return G.ui.say('the heron', G.flag('heronBooted') ? 'The sun is back. Hm. It may stay, because it shows off the boot.' : 'The sun is back. Hm. It may stay, but it may not look at my leg.');
    // the right boot (south-east reeds): the heron knows where it is and wants nothing to do with it
    const rightBootOut = !G.has('rightboot') && !G.has('lakeboots') && !(G.zoneData('lake').taken || {}).lake_rightboot;
    if (G.flag('heronBooted') && rightBootOut && G.addCount('heron.rightBootTold') === 1) return G.ui.say('the heron', 'There is a RIGHT boot in the reeds on the south shore, east of the long pier. I have looked at it. I would never wear it, because it is the wrong foot.');
    if (G.flag('heronBooted')) return G.ui.say('the heron', G.pick(['I have two legs again. Two legs! I had forgotten how the world looks from two legs. It looks the same, but I look better.', 'Do not mention that it is the wrong foot. It is perfect.', 'The fish respect me again. I can tell. They are avoiding me with more care.']));
    const c = G.addCount('heron.talks');
    const first = c === 1 ? 'Yes, you. Do not look at the leg.\n\nI am standing on one leg because I CHOOSE to. That is the official position.' :
      G.pick(['I am not waiting for anything. I am standing.', 'The lake took my boot. My LEFT boot. I would like it back. Not that I wear boots. I am a heron.', 'If you see a left boot in the lake, I am not asking. I am only mentioning it.']);
    G.ui.say('the heron', first, [
      { label: 'give it the old boot', if: () => G.has('oldboot'), fn: () => {
        G.take('oldboot'); G.setFlag('heronBooted'); G.gain(150);
        const h = z.find('heron'); if (h) { h.color = '#c8a878'; h._rgb = W.rgb(h.color); }
        G.findSecret('lake_heron');
        console.log('[lake] heron got its boot');
        G.ui.dialog([{ who: 'the heron', text: 'That is a boot!\n\nIt is the wrong foot. It is PERFECT.\n\nHere. I have been standing on these for a while. (+150 fireflies)' },
          ...(rightBootOut ? [{ who: 'the heron', text: 'There is a RIGHT boot in the reeds on the south shore, east of the long pier. I have looked at it. I would never wear it, because it is the wrong foot.' }] : [])]);
        G.addCount('heron.rightBootTold');
      } },
      { label: 'leave the heron to it', fn: () => {} },
    ]);
  }

  // ---------------------------------------------------------------- the white sand (the hourglass)
  // Wen's hourglass is sold empty (js/content/village.js owns its def); bump the white sand holding it and the old
  // bucket to fill it: sets W.HOURGLASS_FLAG, which the engine's `slow` verb needs.
  function whiteSand() {
    if (G.flag(W.HOURGLASS_FLAG)) return W.log('The sand here is as fine as flour. Your hourglass is full of it.', 'muted');
    const glass = G.has('hourglass'), bucket = G.has('bucket');
    if (glass && bucket) {
      G.setFlag(W.HOURGLASS_FLAG);
      console.log('[lake] filled the hourglass from the white sand (flag ' + W.HOURGLASS_FLAG + ')');
      return G.ui.dialog([{ who: 'the white sand', text: 'You fill the old bucket with the white sand and pour it into the hourglass a little at a time, through the crack. It runs through the neck as smoothly as water, and when both ends are full you tip the bucket out.' }]);
    }
    if (glass) return W.log('The sand is as fine as flour and runs straight out between your fingers. You\'d need something to carry it in.', 'muted');
    if (bucket) return W.log('You could fill the bucket with this sand, but you have nothing that wants sand in it.', 'muted');
    W.log('A bar of white sand, finer than any other sand on the lake. It runs through your fingers like water.', 'muted');
  }

  // ---------------------------------------------------------------- stones, sun, signs
  function skipStone(z, dx, dy) {
    // carrying the flattest stone (a keepsake) the stones you throw go further
    const n = G.pick(G.has('skimstone') ? [1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7] : [0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 7]);
    G.addCount('lake.skipsTried');
    if (n === 0) return W.log('Plunk. The stone goes straight down.', 'muted');
    W.log('You skip a flat stone: ' + 'plip '.repeat(n).trim() + '. ' + (n >= 7 ? 'SEVEN skips, all the way out.' : n + ' ' + G.pl(n, 'skip', 'skips') + '.'), n >= 7 ? 'c-ff' : 'muted');
    // little rings marching out over the water, the way you threw
    const sx = dx || 0, sy = dy || 0;
    for (let k = 1; k <= n; k++) { const x = z.player.x + sx * k * 4, y = z.player.y + sy * k * 2; if (z.inside(x, y) && W2.isWater(z, x, y)) z.float(x, y, 'o', '#9ab8d0', 0.4 + k * 0.12, true); }
    if (n >= 7) G.findSecret('lake_skip');
  }
  const LAMP_IDS = ['lake_dock_lamp', 'lake_ferry_lamp', 'lake_pier_lamp', 'lake_island_lamp'];
  function drownedSun(z) {
    if (z.data.sunSeen && Math.random() < 0.5) return;
    if (!LAMP_IDS.every((id) => z.data.lit && z.data.lit[id])) return;
    const cx = P.sun.x, cy = P.sun.y;
    for (let a = 0; a < 360; a += 8) {
      const r = a * Math.PI / 180, x = Math.round(cx + Math.cos(r) * 10), y = Math.round(cy + Math.sin(r) * 4);
      if (z.inside(x, y) && W2.isWater(z, x, y)) z.float(x, y, 'o', '#f4c95e', 6, true);
    }
    for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 6; x <= cx + 6; x++) if (Math.random() < 0.6 && W2.isWater(z, x, y)) z.float(x, y, G.pick(['~', '≈', '·']), '#e8b04a', 6, true);
    if (!z.data.sunSeen) {
      z.data.sunSeen = true;
      G.findSecret('lake_sun');
      console.log('[lake] the sun in the lake');
      if (G.flag('dawn')) W.log(G.sky.sunUp() ? 'With every lamp on the lake lit, you can see the sun far down in the water, reflected from the one in the sky.' : 'With every lamp on the lake lit, you can see the sun far down in the water. It\'s night up here, but down there it\'s still shining.', 'c-ff');
      else {
        W.log('With every lamp on the lake lit, you see something far down in the water, under the stars: the reflection of a sun that isn\'t in the sky.', 'c-ff');
        W.log('It\'s curled up, and it might be asleep.', 'c-ff');
      }
    } else W.log(G.flag('dawn') ? (G.sky.sunUp() ? 'The sun shines up out of the water, the same as the one in the sky.' : 'The sun is still shining down in the water, though it\'s night up here.') : 'The sun is still down there in the water, curled up and glowing faintly.', 'c-ff');
  }
  function keepnetBump() {
    if (!G.has('keepnet')) return W.log('An empty hook on a post. Tobble would know what goes on it.', 'muted');
    const n = G.econ.collectKeepnet();
    if (!n) return W.log('You pull up the keep net. It\'s empty, so you let it back down.', 'muted');
    W.log('You pull up the keep net and tip ' + (n === 1 ? 'a fish' : n + ' fish') + ' into your satchel.', 'c-good');
  }
  function dockBoard() {
    const n = G.count('fish.caught'), boots = G.count('fish.oldboot');
    return 'TOBBLE\'S DOCK. No swimming. No splashing. No telling the fish.\n\n' +
      'HOW TO FISH, by T.\n 1. Cast (walk into the water, holding a rod)\n 2. Wait\n 3. Wait more. A twitch is not a bite\n 4. When it goes UNDER, pull (walk into the bobber)\n 5. Lie about the size\n\n' +
      'P.S. Fish like a light. Glowfish like it more. Glowfish won\'t look at a bobber in the dark at ALL, the snobs.\n\n' +
      (G.has('fishgloves') ? '' : 'LOST: my grippy gloves, somewhere in the reeds on the north shore, near that heron. Finder may borrow them. - T.\n\n') +
      'Caught off this dock (in chalk, by you): ' + n + (boots ? ' (' + boots + ' of them ' + G.pl(boots, 'a boot', 'boots') + ')' : '') + '\n' +
      'Biggest ever (in chalk, by T.): "The one that got away. It was THIS big."';
  }

  // ======================================================================
  // creatures
  // ======================================================================
  // --- geese: 3x2 (a head over a body; the head turns with them). They guard their nest by the wreck.
  // One goose at a time hisses with its wings up while the straight line it will run is telegraphed,
  // then runs it and knocks you back. Between runs they waddle home and peck if you stand next to them.
  const GOOSE_R = [' o,', '(g)'], GOOSE_L = [',o ', '(g)'], GOOSE_HISS = ['\\o/', '(g)'];
  const GOOSE_A = { x: 1, y: 1 };
  const NEST_R = 18;   // fine cells: how close to the nest you can come before the gaggle minds
  // T3 bands (52-enemy-behaviour.md 2a, 3.4): the run is heavy (36 raw) and knocks you back a scale-1 cell (2 fine,
  // as built) along it; the peck (atk) is a bite (19). The run line stays the zone's one square tell.
  const GOOSE_RUN = 36, GOOSE_KNOCK = 1;
  function gooseLine(e, z, tx, ty) {
    let dx = Math.sign(tx - e.x), dy = Math.sign(ty - e.y);
    // a mostly-sideways or mostly-vertical offset runs straight, otherwise diagonal
    if (Math.abs(tx - e.x) > Math.abs(ty - e.y) * 2.5) dy = 0; else if (Math.abs(ty - e.y) * 2.5 > Math.abs(tx - e.x) * 2) dx = 0;
    if (!dx && !dy) dx = 1;
    const cells = [], body = { x: e.x, y: e.y, sprite: GOOSE_HISS, spriteAnchor: GOOSE_A };
    for (let i = 1; i <= W.S(7); i++) {
      const cs = W.spriteCells({ x: e.x + dx * i, y: e.y + dy * i, sprite: body.sprite, spriteAnchor: GOOSE_A });
      if (cs.some((c) => !z.inside(c.x, c.y) || z.tileSolid(c.x, c.y, { swims: false }) || z.entitiesAt(c.x, c.y).some((o) => o !== e && o.solid && o.kind !== 'enemy'))) break;
      for (const c of cs) cells.push(c);
    }
    return { dx, dy, cells, len: cells.length / 6 | 0 };
  }
  function gooseAI(e, z, dt) {
    const p = z.player, nest = P.nest;
    const near = Math.abs(p.x - nest.x) / 2 + Math.abs(p.y - nest.y) <= NEST_R / 2 + 2;
    if (e.run) {   // running the line
      if (e.moveCd > 0) return;
      const r = e.run;
      if (r.left-- <= 0 || !W.ai.canStep(e, z, r.dx, r.dy)) {
        // blocked by the player? that is the hit. By a planted scarecrow (a decoy): it hits that instead
        const hitP = W.spriteCells(e).some((c) => c.x + r.dx === p.x && c.y + r.dy === p.y);
        const hitD = !hitP && W.decoys(z).find((d) => W.spriteCells(e).some((c) => W.occupies(d, c.x + r.dx, c.y + r.dy)));
        if (hitP && !r.hit) gooseHit(e, z, r);
        else if (hitD && !r.hit) { r.hit = true; W.hurtDecoy(hitD, 16, e, z); W.logOnce('goosedecoy', 'The goose runs full tilt into the scarecrow.', 'muted'); }
        e.run = null; e.restT = G.rand(0.8, 1.4); e.sprite = r.dx < 0 ? GOOSE_L : GOOSE_R; return;
      }
      e.x += r.dx; e.y += r.dy; e.moveCd = 0.03;
      return;
    }
    if (e.hissT > 0) {
      e.hissT -= dt;
      if (e.hissT <= 0) { e.run = { dx: e.aim.dx, dy: e.aim.dy, left: e.aim.len }; e.sprite = e.aim.dx < 0 ? GOOSE_L : GOOSE_R; }
      return;
    }
    if (e.restT > 0) e.restT -= dt;
    if (!near) {   // nobody at the nest: waddle home and settle
      e.engaged = false;
      if (Math.abs(e.x - e.home.x) + Math.abs(e.y - e.home.y) > 2) gooseStep(e, z, e.home.x, e.home.y);
      return;
    }
    e.engaged = true;
    if (!z.data.gooseSeen) { z.data.gooseSeen = true; G.discover('n_goose'); W.log('A goose stands up on the beach and stares at you. Then another one does.', 'c-bad'); }
    if (W.ai.melee(e, z)) return;
    // a planted scarecrow it can see draws its runs for a few seconds (W.targetFor: the decoy, else you)
    const tg = W.targetFor(e, z);
    // the gaggle takes turns: one goose runs at a time
    z._gooseCd = (z._gooseCd == null ? 0.8 : z._gooseCd);
    const d = Math.abs(tg.x - e.x) + Math.abs(tg.y - e.y);
    if (z._gooseCd <= 0 && !(e.restT > 0) && d <= W.S(9) && d > 2) {
      const L = gooseLine(e, z, tg.x, tg.y);
      if (L.len >= 3) {
        z._gooseCd = G.rand(1.3, 1.9);   // longer than a hiss and a run (~1.1 s), so one goose goes at a time
        e.aim = L; e.hissT = 0.6; e.sprite = GOOSE_HISS;
        z.float(e.x, e.y - 2, 'HSSS', '#f0e8d0', 0.6);
        W2.telegraph(z, L.cells, 0.6, () => {}, '#f0c080');
        W.logOnce('goosehiss', 'The goose puts its wings up and hisses. It\'s going to run at you.', 'c-bad');
        return;
      }
    }
    // otherwise drift between you and the nest
    if (e.moveCd <= 0) {
      const gx = Math.round((p.x + nest.x * 2) / 3), gy = Math.round((p.y + nest.y * 2) / 3);
      gooseStep(e, z, gx + (e.home.x - nest.x), gy + (e.home.y - nest.y));
    }
  }
  function gooseStep(e, z, tx, ty) {
    const dx = Math.sign(tx - e.x), dy = Math.sign(ty - e.y);
    for (const [ax, ay] of [[dx, dy], [dx, 0], [0, dy]]) {
      if ((ax || ay) && W.ai.step(e, z, ax, ay)) { if (ax) e.sprite = ax < 0 ? GOOSE_L : GOOSE_R; return true; }
    }
    return false;
  }
  function gooseHit(e, z, r) {
    r.hit = true;
    // knocked back along its run (W.knock through W.hurtPlayer: x G.knockScale(), so the diving helmet's `brass` keeps you put)
    const kn = G.knockScale() > 0;
    W.log(kn ? G.pick(['The goose hits you like a door and knocks you flat.', 'WHUMP. A goose runs straight into you.']) : 'WHUMP. A goose runs straight into you, and you stay on your feet.', 'c-bad');
    hurt(GOOSE_RUN, 'a goose', { knock: { dx: r.dx, dy: r.dy, n: GOOSE_KNOCK } });
    strawBite(e, z);
  }
  G.registerEnemy({ id: 'goose', name: 'goose', glyph: 'g', color: '#d8d4c8', hp: 44, atk: 19, def: 2, speed: 2.2, attackSpeed: 1.2, sight: 9,
    sprite: GOOSE_R, spriteAnchor: GOOSE_A, footprint: true,
    spriteColor: (ch, i, j, e) => (ch === ',' ? '#e8a040' : ch === 'o' ? '#f4f0e4' : e.hissT > 0 ? '#fff4e0' : '#d8d4c8'),
    drops: { fireflies: [5, 9] }, desc: 'A goose. It has decided you are a problem.', ai: gooseAI });

  // Gourdon's coat (`straw`): the engine dazes a creature whose melee hits you (enemyMelee); a crayfish's pinch
  // is this file's own blow, so it does the same here (W.STRAW_DAZE once per W.STRAW_EVERY s)
  function strawBite(e, z) {
    if (e.dead || e.boss || e._strawT > z.t - W.STRAW_EVERY || !G.hasAbility('straw')) return;
    e._strawT = z.t; W.daze(e, W.STRAW_DAZE);
    W.logOnce('straw:' + e.enemy, W.theName(e.name) + ' gets a mouthful of straw.', 'c-acc');
  }
  // --- crayfish: 3x1 '{ö}'. Only walks left and right; the claws only reach left and right.
  // A pinch that lands holds you (52-enemy-behaviour.md 3.4: grab, W.grab 'grabber'): CRAY_HOLD s, CRAY_SQUEEZE raw a
  // second while it holds; press directions to twist free (half the presses with `slippery`), or hit it (it's the only
  // thing you can hit while it holds you). Pinch 19 raw (atk, T3 bite).
  const CRAY = ['{ö}'], CRAY_OPEN = ['}ö{'], CRAY_HOLDING = ['}ö{'];
  const CRAY_HOLD = 1.2, CRAY_SQUEEZE = 8;
  function crayAI(e, z, dt) {
    const p = z.player;
    if (e.holding) {
      if (W.status.has('held') && W.status.get('held').by === e) return;
      e.holding = false; e.sprite = CRAY; e.pinchCd = 0.9;
      return;
    }
    if (e.pinchT > 0) {
      e.pinchT -= dt;
      if (e.pinchT <= 0) {
        e.sprite = CRAY;
        if (p.y === e.y && Math.abs(p.x - e.x) === 2) {
          hurt(e.atk, 'a crayfish'); strawBite(e, z);
          if (e.stun > 0) { e.pinchCd = 0.9; return; }   // Gourdon's coat: a mouthful of straw, and it lets go
          W.log('The crayfish pinches you.', 'c-bad');
          e.holding = true; e.sprite = CRAY_HOLDING;
          W.grab(e, { hold: CRAY_HOLD, perSecond: CRAY_SQUEEZE, attack: 'grabber', name: 'the crayfish' });
          G.addCount('crayHeld');
        } else W.logOnce('craymiss', 'The crayfish snaps its claws at the air where you were.', 'muted');
        e.pinchCd = 0.9;
      }
      return;
    }
    if (e.pinchCd > 0) e.pinchCd -= dt;
    const d = Math.abs(p.x - e.x) + Math.abs(p.y - e.y);
    if (d <= W.S(6) && z.los[e.y * z.w + e.x] === 1) { e.engaged = true; G.discover('n_crayfish'); }
    if (p.y === e.y && Math.abs(p.x - e.x) === 2 && !(e.pinchCd > 0)) {
      e.pinchT = 0.35; e.sprite = CRAY_OPEN; return;
    }
    if (e.moveCd > 0) return;
    if (e.engaged && p.y === e.y) { const dx = Math.sign(p.x - e.x); if (Math.abs(p.x - e.x) > 2 && Math.abs(e.x + dx - e.home.x) <= W.S(5)) W.ai.step(e, z, dx, 0); return; }
    // sidle about near home
    const dx = Math.random() < 0.5 ? -1 : 1;
    if (Math.abs(e.x + dx - e.home.x) <= W.S(3)) W.ai.step(e, z, dx, 0); else e.moveCd = 0.4;
  }
  G.registerEnemy({ id: 'crayfish', name: 'crayfish', glyph: 'ö', color: '#c0604a', hp: 24, atk: 19, def: 4, speed: 1.4, sight: 6, swims: true,
    sprite: CRAY, spriteAnchor: { x: 1, y: 0 }, footprint: true,
    spriteColor: (ch, i, j, e) => (ch === 'ö' ? '#e08a6a' : e.pinchT > 0 || e.holding ? '#ffb090' : '#c0604a'),
    drops: { fireflies: [4, 8] }, desc: 'A crayfish as long as your arm, walking sideways with its claws out.', ai: crayAI,
    // a blow that lands on it while it holds you makes it let go (52 section 2d: "hit the grabber")
    onDamage(e, amount) { if (e.holding && W.status.has('held') && W.status.get('held').by === e) W.endGrab('dazed'); return amount; } });

  // ---------------------------------------------------------------- tiles
  const lakeWater = {
    tile: '~', name: 'the lake', color: ['#2e5878', '#33617f', '#2a5170'], frames: '~~~~~~~≈', wave: true, fps: 0.45,
    desc: () => (G.flag('dawn') ? 'Stillwater, calm enough to hold the sky and too deep to see the bottom.' : 'Stillwater, calm enough to hold the stars and too dark to see into.'),
    onBump(z, x, y) {
      if (z.ride) return;
      if (castAt(z, x, y)) return;
      if (z.tileAt(z.player.x, z.player.y).ch === 'p') return skipStone(z, x - z.player.x, y - z.player.y);
      W.logOnce('water', G.pick([G.flag('dawn') ? 'The water is deep and cold, and you\'re not going in.' : 'The water is black and cold, and you\'re not going in.', 'You dip a toe in. The lake is freezing.']), 'muted');
    },
  };
  const LEGEND = {
    '~': lakeWater,
    '≈': { tile: '≈', name: 'the shallows', color: ['#4a7a96', '#5486a2', '#44708c'], desc: 'Knee-deep water over stones, cold enough to make your teeth hurt.' },
    '.': { tile: '.', name: 'sand', color: ['#8a8068', '#827860', '#918670'], desc: 'Cold sand.' },
    'p': { tile: '.', name: 'flat pebbles', glyphs: '°.°.,', color: ['#9a9a98', '#8a8a88', '#a8a49a'], desc: 'Flat grey pebbles, good for skipping.' },
    '"': { tile: '"', name: 'reeds', color: ['#7a8a4a', '#6e7f44', '#86955a'], desc: 'Tall reeds that rustle when you pass.' },
    '=': { tile: '=', name: 'a wooden dock', color: ['#8a6844', '#7d5f3e'], desc: 'Old planks on old posts, which creak when you stand on them.' },
    // willows: ♣, not the letter T (letters mean creatures)
    'T': { tile: 'T', name: 'a willow', glyphs: '♣', color: ['#6aa46e', '#76ae78', '#5f9a66'], desc: 'A willow, leaning out over the water.' },
    '%': { tile: '%', name: 'a bush', desc: 'A thick bush of bog myrtle. It smells of resin.' },
    '#': { tile: '#', name: 'chapel wall', color: ['#6d7a70', '#64705f', '#7a8576'], desc: 'Mossy chapel stones.' },
    'f': { tile: '.', name: 'flagstones', glyphs: '.,.', color: ['#7a8078', '#727870', '#828a80'], desc: 'The chapel floor, with grass coming up between the stones.' },
    '^': { tile: '^', name: 'a fallen stone', color: ['#7d8a80', '#6d7a70'], desc: 'A block of the chapel wall that fell in.' },
  };

  // ---------------------------------------------------------------- entities
  const D = P.dock, J = P.jetty, Pe = P.pierEnd;
  const ENTS = [
    { kind: 'exit', id: 'lake_to_village', x: P.road.x, y: P.road.y, to: 'village', at: 'west', glyph: '>', name: 'the road back to the village' },
    // tobble's dock
    { kind: 'sign', id: 'lake_dock_sign', x: D.x1 + 2, y: D.y0 - 2, name: 'a chalkboard on a post', text: dockBoard, desc: 'A chalkboard covered in notes about fish.' },
    { kind: 'lamp', id: 'lake_dock_lamp', x: D.x0 + 1, y: D.y0, cost: 40, name: 'a dock lantern', desc: 'A lantern on a post at the end of the dock.', litMsg: 'The dock lantern catches, and its light spreads across the water.' },
    { kind: 'thing', id: 'lake_bait', x: D.x1 + 2, y: D.y1 + 2, glyph: '◘', color: '#8a7a5a', name: "tobble's bait tin", desc: 'A rusty tin labelled WORMS. There\'s one worm left inside.' },
    // the ferry
    { kind: 'lamp', id: 'lake_ferry_lamp', x: J.x1 + 1, y: J.y0 - 1, cost: 40, name: 'a ferry lantern', desc: 'A tall lantern, so the ferry can find the shore.' },
    { kind: 'sign', id: 'lake_ferry_sign', x: J.x1 + 1, y: J.y1 + 1, name: 'a sign', text: 'FERRY\n\nFirst trip: 200\nAfter that: free\nLeaning: no', desc: 'A sign about the ferry.' },
    // Dree sits in her boat (one ☻ cell, like every person). The boat ends (boat_l/boat_r, moved by
    // placeBoat) are what you bump from the dock; they talk to her and are not listed on their own.
    { kind: 'npc', id: 'dree', x: MOOR.main.x, y: MOOR.main.y, name: 'Dree', glyph: '☻', color: '#5a6a80', desc: 'The ferrywoman, sitting in a flat black boat and concentrating hard on not falling in.',
      light: { radius: 3.5, color: '#ffcf80', intensity: 0.85, flicker: 0.12 }, talk: dreeTalk },
    { kind: 'thing', id: 'boat_l', x: MOOR.main.x - 1, y: MOOR.main.y, glyph: '\\', color: '#6a5038', name: "dree's boat", desc: 'A flat black boat that has never sunk.', verb: null, onBump: (e, z) => dreeTalk(e, z) },
    { kind: 'thing', id: 'boat_r', x: MOOR.main.x + 1, y: MOOR.main.y, glyph: '/', color: '#6a5038', name: "dree's boat", desc: 'A flat black boat that has never sunk.', verb: null, onBump: (e, z) => dreeTalk(e, z) },
    // the long pier
    { kind: 'lamp', id: 'lake_pier_lamp', x: Pe.x0, y: Pe.y0, cost: 80, name: 'a lantern at the end of the pier', desc: 'A lantern at the end of the long pier, where you can see the whole lake.' },
    { kind: 'pickup', id: 'lake_pier_penny', x: Pe.x1, y: Pe.y1, item: 'penny', glyph: '°', color: '#7a9a6a', name: 'a penny between the planks',
      text: 'A green penny, wedged between two planks at the very end of the pier. Somebody wished on the lake.' },
    // Tobble's keep net (bought from him for fish, js/content/economy.js): a fish every 150 s, up to 20
    { kind: 'thing', id: 'lake_keepnet', x: D.x1 + 4, y: D.y1 + 2, glyph: '¥', color: '#8a9a7a', name: 'a net post', onBump: keepnetBump,
      verb: () => (G.has('keepnet') ? 'empty the net' : 'look'),
      desc: () => (!G.has('keepnet') ? 'A post at the edge of the dock with an empty hook on it, the right size for a net.'
        : G.econ.keepnetWaiting() ? 'Your keep net hangs off the post into the water. There ' + (G.econ.keepnetWaiting() === 1 ? 'is a fish' : 'are ' + G.econ.keepnetWaiting() + ' fish') + ' in it.' : 'Your keep net hangs off the post into the water. Nothing in it yet.') },
    // the heron: a talking creature, one cell, standing in the shallows; you talk to it from the sand
    { kind: 'npc', id: 'heron', x: 106, y: 9, name: 'the heron', glyph: 'ʃ', color: '#b8bcc8',
      desc: () => (G.flag('heronBooted') ? 'A heron in the shallows, standing on two legs, one of them in an old boot.' : 'A heron standing on one leg in the shallows. It says it\'s doing that on purpose.'), talk: heronTalk },
    // north beach: the wreck, the sea chest, the diver's locker and the geese's nest
    { kind: 'thing', id: 'lake_wreck', x: 58, y: 9, glyph: '◡', color: '#5a4630', name: 'a sunken rowboat', sprite: ['\\_|_/'], spriteAnchor: { x: 2, y: 0 }, footprint: true,
      desc: 'A rowboat, mostly underwater. DIVER is painted on the side, and someone has crossed it out and written IDIOT.' },
    { kind: 'chest', id: 'lake_wreck_chest', x: 52, y: 7, name: 'a sea chest', fireflies: 60, items: [{ id: 'riverweed', q: 2 }, { id: 'penny' }, 'flare'],
      text: 'You open a sea chest from the wreck. It\'s full of lake water, river weed and fireflies, and in the bottom there\'s a green penny and a ship\'s flare in a tin that kept it dry.',
      onOpen: () => { G.setFlag('lakeFlareBackfill'); console.log('[lake] opened the sea chest (the flare)'); } },
    // the gaggle nests round the locker: while any goose is near it, one sits on the lid
    { kind: 'chest', id: 'lake_diver_locker', x: 70, y: 4, name: 'a diver\'s locker', items: [{ id: 'flippers', q: 1 }], fireflies: 40,
      requires: (e, z) => !z.entities.some((q) => q.enemy === 'goose' && !q.dead && Math.abs(q.x - e.x) + Math.abs(q.y - e.y) <= W.S(7) && !(G.market && G.market.asleep(q))),
      lockedText: 'A goose is sitting on the locker. It hisses when you touch the lid, and it isn\'t getting off while its friends are about.',
      text: 'The locker says DIVER on the lid. Inside are a pair of green rubber flippers, some fireflies and a note: "Gone down after the bell. Back by noon. Don\'t touch my flippers."',
      onOpen: () => G.discover('n_flippers') },
    { kind: 'thing', id: 'lake_nest', x: P.nest.x, y: P.nest.y, glyph: '◎', color: '#a08a60', name: 'a goose nest', verb: null, desc: 'A heap of reeds, feathers and somebody\'s lost scarf, with four big eggs in the middle.' },
    { kind: 'enemy', enemy: 'goose', id: 'lake_goose1', x: 61, y: 5 },
    { kind: 'enemy', enemy: 'goose', id: 'lake_goose2', x: 72, y: 7 },
    { kind: 'enemy', enemy: 'goose', id: 'lake_goose3', x: 66, y: 8 },
    { kind: 'enemy', enemy: 'goose', id: 'lake_goose4', x: 72, y: 4 },
    // west beach: crayfish in the reeds, Tobble's lost tackle box behind them
    { kind: 'enemy', enemy: 'crayfish', id: 'lake_cray1', x: 14, y: 18 },
    { kind: 'enemy', enemy: 'crayfish', id: 'lake_cray2', x: 12, y: 22 },
    { kind: 'enemy', enemy: 'crayfish', id: 'lake_cray3', x: 15, y: 41 },
    { kind: 'enemy', enemy: 'crayfish', id: 'lake_cray4', x: 11, y: 45 },
    { kind: 'enemy', enemy: 'crayfish', id: 'lake_cray5', x: 17, y: 47 },
    { kind: 'chest', id: 'lake_tackle', x: 9, y: 43, name: 'a tackle box', fireflies: 80, items: [{ id: 'riverweed', q: 2 }, { id: 'penny' }],
      text: 'A tackle box with T. scratched on the lid, lost in the reeds. There are fireflies in the hooks compartment, a penny in the weights compartment and river weed in all the others.' },
    // the sandbar (wellies): a bottle with a letter in it
    { kind: 'pickup', id: 'lake_bottle', x: P.sandbar.x, y: P.sandbar.y, fireflies: 50, item: 'penny', name: 'a bottle', light: { radius: 1.5, color: '#f4d35e', intensity: 0.45, flicker: 0.25 },
      text: '+50. There are fireflies in the bottle, and a letter: "To whoever finds this. The bell has gone under with the chapel, but I rang it every noon for forty years, and I can tell you one thing about it. Every fish in this lake goes stiff when it rings, the big one too. The big one most of all. It has the village\'s clapper in its belly, and it rings along. - the sexton"' },
    // the white sand on the sandbar fills Wen's empty hourglass (Items v2 4b: `slow`), carried in Gulp's old bucket
    { kind: 'thing', id: 'lake_whitesand', x: P.sandbar.x + 2, y: P.sandbar.y, glyph: '░', color: '#f0ece0', name: 'a bar of white sand',
      verb: () => (G.has('hourglass') && G.has('bucket') && !G.flag(W.HOURGLASS_FLAG) ? 'fill the hourglass' : 'look'),
      desc: 'A bar of white sand, finer than any other sand on the lake. It runs through your fingers like water.', onBump: whiteSand },
    // finds along the shore (docs/wiki/32-gear.md): Tobble's gloves in the north reeds, the right boot in
    // the south-east reeds, the flattest stone on the west pebbles
    { kind: 'pickup', id: 'lake_fishgloves', x: 120, y: 6, item: 'fishgloves', glyph: '∞', color: '#c0784a', name: 'a pair of gloves in the reeds',
      text: 'A pair of fishing gloves, hung on a reed stem to dry a long time ago. There\'s a T. inked inside each cuff.', onTake: () => console.log('[lake] took Tobble\'s gloves') },
    { kind: 'pickup', id: 'lake_rightboot', x: 150, y: 52, item: 'rightboot', glyph: '┘', color: '#8a6a44', name: 'a boot in the reeds',
      text: 'A boot, stuck upside down on a reed. It\'s a right one.', onTake: () => console.log('[lake] took the right boot') },
    { kind: 'pickup', id: 'lake_skimstone', x: 12, y: 30, item: 'skimstone', glyph: '•', color: '#d8d8d4', name: 'a very flat stone',
      text: 'The flattest stone on the beach, by a long way. You put it in your pocket instead of throwing it.', onTake: () => console.log('[lake] took the flattest stone') },
    // the island
    { kind: 'lamp', id: 'lake_island_lamp', x: P.chapel.x1 + 3, y: 28, cost: 60, name: 'a chapel lantern', desc: 'An iron lantern on a crooked post. It used to light the way to evening bells.' },
    { kind: 'sign', id: 'lake_altar', x: 70, y: P.chapel.y0 + 1, name: 'a carved stone', text: 'HERE HUNG THE BELL OF STILLWATER\nthat rang the hours.\n\nWhen the hours stopped, the bell stopped with them.\nServices cancelled until further notice.', desc: 'An altar stone with words carved on it.' },
    { kind: 'exit', id: 'lake_to_bell', x: 70, y: P.chapel.y0 + 3, to: 'bell1', at: 'top', glyph: '>', color: '#6fc3e8', name: 'steps down into black water',
      desc: () => (G.flag('dawn') ? 'Stone steps going down into deep water. They keep going after the water starts.' : 'Stone steps going down into black water. They keep going after the water starts.'),
      // open (owner: no "you just can't" gates, 50-pilot-redesign.md "Gates"): without the potion you go
      // down on a held breath and drown (bell.js gives the held breath when you arrive from here)
    },
  ];

  // Every entity spec on ground it can stand on (all sprite cells for footprints), checked on load.
  function checkPlaced(map, ents) {
    const solid = new Set(['T', '#', '^', ' ']);
    for (const s of ents) {
      const def = s.kind === 'enemy' ? Object.assign({}, G.data.enemies[s.enemy], s) : s;
      const cells = def.sprite && def.footprint ? W.spriteCells(def) : [{ x: s.x, y: s.y }];
      for (const c of cells) {
        const ch = (map[c.y] || '')[c.x];
        const wet = ch === '~' || ch === '≈';
        const ok = ch != null && !solid.has(ch) && (!wet || def.swims || s.kind === 'npc' || s.kind === 'thing' || s.id === 'lake_to_bell');
        if (!ok) throw new Error('[lake] entity ' + (s.id || s.kind) + ' cell ' + c.x + ',' + c.y + ' is on "' + ch + '"');
      }
    }
  }
  checkPlaced(MAP, ENTS);

  // ---------------------------------------------------------------- flippers under water
  const UNDERWATER = { bell1: true, bell2: true };
  G.on('stats', (st) => {
    if (!G.state || !G.hasAbility('strongswim')) return;
    const z = W.zone;
    if (z && UNDERWATER[z.id]) st.speed = (st.speed || 1) + 0.25;
  });

  // ---------------------------------------------------------------- zone
  G.registerZone({
    id: 'lake', name: 'stillwater', scale: 2, ambient: 0.27, ambientColor: '#7f90c8',
    // 'nearby' hint on a dock next to open water: fishing has no entity to highlight until you cast
    // (a playtester had the rod and could not find out how to use it)
    nearbyHints(z) {
      const px = z.player.x, py = z.player.y;
      if (z.fish || z.ride || z.tileAt(px, py).ch !== '=') return [];
      const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => z.inside(px + dx, py + dy) && z.tileAt(px + dx, py + dy).ch === '~');
      if (!wet) return [];
      return [{ name: 'the water', verb: G.has('rod') ? 'fish (walk into it)' : 'you need a rod to fish' }];
    },
    spawn: { x: P.east.x, y: P.east.y },
    entries: { east: { x: P.east.x, y: P.east.y }, island: { x: 70, y: P.chapel.y0 + 4 } },
    travel: { name: 'Stillwater', x: 12, y: 9, at: 'east', links: ['village'] },
    map: MAP,
    legend: LEGEND,
    entities: ENTS,
    onEnter(z) {
      if (G.flag('dawn')) z.ambient = 1;
      G.discover('n_lake');
      z.fish = null; z.ride = null;
      // A save from the old scale-1 lake keeps an old position: put the player at the entry on the side
      // of the lake they were on (the old island was x 25-41, y 11-21). `oldMap` is set at load (below).
      if (z.data.oldMap) {
        const E = z.def.entries, at = (n) => z.player.x === E[n].x && z.player.y === E[n].y;
        const p = G.state.pos || z.player;
        if (!at('east') && !at('island')) {
          const side = p.x >= 24 && p.x <= 42 && p.y >= 10 && p.y <= 22 ? 'island' : 'east';
          console.log('[lake] old (scale-1) save at', p.x + ',' + p.y, '-> entry', side);
          W.teleport(E[side].x, E[side].y);
        }
        delete z.data.oldMap;
      }
      // Reloaded (or left the tab) mid-ferry ride: the saved position is out on the water. Finish the
      // crossing for them: put them on the dock on the side they were heading to.
      if (z.tileSolid(z.player.x, z.player.y)) {
        const to = z.player.x < (MOOR.main.x + MOOR.island.x) / 2 ? 'island' : 'main', m = MOOR[to];
        console.log('[lake] player was on the water at', z.player.x, z.player.y, '(reload mid-ride); landing at', to);
        W.teleport(m.dockX, m.y); z.data.ferryAt = to;
        W.log('You blink, and the boat is moored. You must have dozed off for the last bit.', 'muted');
      }
      if ((z.data.opened || {}).lake_wreck_chest && !G.flag('lakeFlareBackfill')) {
        G.setFlag('lakeFlareBackfill');
        if (!G.has('flare')) { G.give('flare'); W.log('Wedged under the sea chest from the wreck you find a ship\'s flare in a dry tin. You must have missed it.', 'c-acc'); console.log('[lake] old save: the flare from the opened sea chest'); }
      }
      if (G.flag('heronBooted')) { const h = z.find('heron'); if (h) { h.color = '#c8a878'; h._rgb = W.rgb(h.color); } }
      // dree is always moored on your side of the lake (she rows over while you are elsewhere)
      const mySide = onIsland(z.player.x, z.player.y) ? 'island' : 'main';
      z.data.ferryAt = mySide;
      placeBoat(z, MOOR[mySide].x, MOOR[mySide].y, false);
      z._gooseCd = 0.4;
      console.log('[lake] enter at', z.player.x + ',' + z.player.y, '; ferry at', ferrySide(z), 'paid', !!G.flag('ferryPaid'));
    },
    onExit(z) { if (z.fish) endFishing(z); z.ride = null; },
    onFrame(z, dt) {
      rideFrame(z, dt);
      fishFrame(z, dt);
      if (z._gooseCd > 0) z._gooseCd -= dt;
      W2.shimmer(z, dt);
      // the end of the pier
      const p = z.player;
      if (p.y >= Pe.y0 && p.y <= Pe.y1 && p.x >= Pe.x0 && p.x <= Pe.x1) {
        if (!z._onPierEnd) { z._onPierEnd = true; drownedSun(z); }
      } else z._onPierEnd = false;
    },
  });
  // Saves from before the scale-2 rebuild: the zone memory still has the old map's width (100) at load,
  // before the engine re-enters the zone and forgets the old fog. Mark them so onEnter moves the player.
  G.on('load', () => {
    const m = G.state.zoneMemory && G.state.zoneMemory.lake;
    if (m && m.w && m.w !== MW) { G.zoneData('lake').oldMap = true; console.log('[lake] save from the old map (width ' + m.w + ')'); }
  });
  // the island: inside its bounding box and not on the mainland (the moorings' midpoint splits them)
  const onIsland = (x, y) => x >= 50 && x <= MOOR.island.x + 2 && y >= 20 && y <= 40;

  // ---------------------------------------------------------------- test hooks
  G.lake = {
    fishing: () => (W.zone && W.zone.fish ? { phase: W.zone.fish.phase, t: +W.zone.fish.t.toFixed(2), catch: W.zone.fish.catchId || null } : null),
    // make the current cast bite now with a given catch (debug only; never used by the game)
    forceBite: (id = 'fish') => { const f = W.zone && W.zone.fish; if (!f) throw new Error('not fishing'); f.nibbles = 0; f.spook = 0; f.t = 0; f._force = id; return id; },
    // one roll of the catch table for a bobber at (x, y) in the current zone (tests: the glow bobber)
    rollCatch: (x, y) => rollCatch(W.zone, x, y),
    P, MOOR,
  };
})();
