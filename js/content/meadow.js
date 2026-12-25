// GLIMMERFIELD (zone `meadow`, scale 2): the firefly farm east of the village, and the rookery.
// Phase-2 redesign (docs/wiki/50-pilot-redesign.md "Phase 2"; design record: docs/wiki/20-world.md "meadow").
// The farm (unchanged in function): 24 plots in a 6x4 grid. Planting costs fireflies (the fireflies ARE the
// seed), escalating PLANT_BASE * (planted + 1)^PLANT_POW. A plot grows through 4 stages on game ticks (also
// while you are elsewhere) and gives fireflies/sec through G.addRateSource('glowcaps'). Full caps get
// +NEIGHBOR_BONUS per full grid neighbour; moth dust doubles a plot forever; picking a full cap gives a
// `glowcap` and knocks the plot back to stage 2 (unless the gardening gloves are worn: ability `forager`).
// Full field (24 full caps, once) -> +25% forever. State: G.zoneData('meadow').plots = {[i]: {age, dust, pickT}}.
// The challenge: the Rook (the rookery, north-east). While she is up nothing reaches her; when she comes
// down she keeps her wings up (blows, spells and the flash do nothing) and is gone in a second. Answer:
// the farmer's straw hat (ability `scarecrow`, from the heart of the corn maze): stand still in it while
// her landing is locked in and she perches on your arm with her wings folded, and blows land.
// Creatures: crows (circle, caw, dart in, snatch fireflies and flee; with the hat on and standing still
// they land beside you instead), puffballs (swell when you come near, then burst: 7x3 cloud, drowsy).
// Also: Gourdon (note_mi at 6 planted), the fairy ring (thimble), the crows' hoard (spoon), the maze.
(function () {
  const W = G.world;
  const ZID = 'meadow';
  const man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  // Armour with its floor (W.afterDef, docs/wiki/33-items-v2.md 1b), then the jitter. Creature blows pass
  // `{hit: true}` so the pot lid's `block` can halve them; `hazard` (a falling stone, a puffball's spores)
  // passes no opts, so nothing blocks it.
  // `extra`: what the hit costs besides hp (52-enemy-behaviour.md 2c: knock, down, dark), passed to W.hurtPlayer.
  const hurt = (raw, src, hazard, extra) => W.hurtPlayer(Math.max(1, Math.round(W.afterDef(raw) * G.rand(0.9, 1.1))), src, Object.assign(hazard ? {} : { hit: true }, extra || {}));

  // gear abilities this zone reads (G.hasAbility throws on ids it doesn't know: js/core/player.js)
  G.ABILITIES.scarecrow = 'while you stand still: field crows land beside you, the Rook perches on your arm (js/content/meadow.js), and after W.STILL_HIDE s creatures that have not noticed you do not (engine updateEnemy) (the farmer\'s straw hat)';
  G.ABILITIES.forager = 'picking a full glowcap leaves it full; that plot can be picked again after PICK_REST s (js/content/meadow.js)';

  // ---------- farm tuning ----------
  const PLOTS_X = 6, PLOTS_Y = 4, NPLOTS = PLOTS_X * PLOTS_Y;
  // Plot n costs PLANT_BASE * n^PLANT_POW (n = 1..24: 200, 985, 2500, 4850, 8100, 12,500 ... 24,000 for the
  // 8th ... ~300,000 for the last; the whole field ~2.3M). Retuned 2026-11-28 from 100 * 1.35^n (whole field
  // ~380k): every plot pays ~4-5 ff/s, so cheap plots compounded, and a player who reinvested had all 24 by the
  // lake at ~200 ff/s, with nothing left to buy. Now the field fills slowly across the whole game and into the
  // post-game (docs/wiki/51-bosses-economy.md "Economy table").
  const PLANT_BASE = 200, PLANT_POW = 2.3;
  const STAGE_AGE = [0, 30, 90, 165];          // age (s) at which stage 0..3 begins
  const STAGE_OUT = [0, 0.3, 0.8, 1.5];        // fireflies/sec per stage
  const NEIGHBOR_BONUS = 0.25;                 // per fully grown neighbour, for fully grown caps
  const PICK_AGE = STAGE_AGE[2];               // picking a full cap sets its age back to this
  const PICK_REST = STAGE_AGE[3] - STAGE_AGE[2];   // with the gloves: seconds before the same plot can be picked again
  const FULL_FIELD_MULT = 1.25;

  const data = () => G.zoneData(ZID);
  const plots = () => { const d = data(); return d.plots || (d.plots = {}); };
  const planted = () => Object.keys(plots()).length;
  const stageOf = (p) => (!p ? -1 : p.age >= STAGE_AGE[3] ? 3 : p.age >= STAGE_AGE[2] ? 2 : p.age >= STAGE_AGE[1] ? 1 : 0);
  const nice = (n) => (n < 1000 ? Math.round(n / 5) * 5 : n < 10000 ? Math.round(n / 50) * 50 : Math.round(n / 500) * 500);
  const plantCost = () => nice(PLANT_BASE * Math.pow(planted() + 1, PLANT_POW));
  function neighbours(i) {
    const x = i % PLOTS_X, y = (i / PLOTS_X) | 0, out = [];
    if (x > 0) out.push(i - 1); if (x < PLOTS_X - 1) out.push(i + 1);
    if (y > 0) out.push(i - PLOTS_X); if (y < PLOTS_Y - 1) out.push(i + PLOTS_X);
    return out;
  }
  function fullNeighbours(i) { const P = plots(); return neighbours(i).filter((k) => stageOf(P[k]) === 3).length; }
  function plotOut(i) {
    const p = plots()[i]; const st = stageOf(p); if (st < 0) return 0;
    let o = STAGE_OUT[st];
    if (st === 3) o += NEIGHBOR_BONUS * fullNeighbours(i);
    if (p.dust) o *= 2;
    if (data().fullDone) o *= FULL_FIELD_MULT;
    return o;
  }
  function farmRate() { let r = 0; for (const k in plots()) r += plotOut(+k); return r; }
  const r1 = (n) => (Math.round(n * 10) / 10).toString();
  G.addRateSource('glowcaps', farmRate);
  G.meadow = { farmRate, plantCost, planted, plotOut, stageOf: (i) => stageOf(plots()[i]), NEST_FF: 1300 }; // read-only helpers (hollow.js lookout, tests); NEST_FF: an empty wasp nest's fireflies (economy.js may change it)

  // Growth runs on game ticks everywhere (not only while you stand in the field).
  G.on('tick', () => {
    if (G.paused) return;
    const P = plots(); let any = false;
    for (const k in P) { if (P[k].age < STAGE_AGE[3]) { P[k].age += 1; any = true; } }
    if (any || !data().fullDone) checkFullField();
  });
  function checkFullField() {
    const d = data();
    if (d.fullDone || planted() < NPLOTS) return;
    for (let i = 0; i < NPLOTS; i++) if (stageOf(plots()[i]) !== 3) return;
    d.fullDone = true;
    G.findSecret('meadow_full');
    console.log('[meadow] the whole field is grown; resonance on');
    G.ui.toast('The whole of Glimmerfield is glowing.', 6000);
    if (W.zone && W.zone.id === ZID) W.log('All twenty-four glowcaps sing the same note at once and the ground goes warm under your feet. Every cap glows brighter from now on.', 'c-ff');
  }

  // ---------- items ----------
  // Items v2 (docs/wiki/33-items-v2.md): the thimble is a ring now (crit 6%, its def went); the gardening gloves
  // are permanent (carried, `key`: you'd only ever swap them in for a chore). Descriptions say what a thing is
  // and does in general words; numbers live in the stat line and the `does` line (section 5).
  G.registerItem({ id: 'thimble', name: 'a thimble', slot: 'ring', stats: { crit: 0.06 }, color: '#d8d0c0',
    desc: 'The fairies gave you this thimble as a hat. You wear it on one finger, and it makes you feel lucky.' });
  G.registerItem({ id: 'spoon', name: 'a shiny spoon', color: '#d8dde8',
    desc: 'The crows polished it until you can see your face in it, upside down.' });
  G.registerItem({ id: 'strawhat', name: 'the farmer\'s straw hat', slot: 'head', ability: 'scarecrow', color: '#e0c070',
    does: 'stand still for a moment and anything that hasn\'t noticed you yet won\'t, for as long as you keep still',
    desc: 'A wide straw hat with a hole in the brim where a crow went through it. Stand still in it and you look like part of a field.' });
  G.registerItem({ id: 'fieldgloves', name: 'the farmer\'s gardening gloves', key: true, ability: 'forager', color: '#7fa060',
    does: 'pick a full glowcap so gently that it stays full (that plot needs a minute or so before it gives you another)',
    desc: 'Thick green gloves with soil still in the fingers. The farmer picked her caps in these so gently that the caps never noticed.' });
  // Found gear (docs/wiki/32-gear.md "Built: meadow, lake, bell, hills finds"). The lamp is a light-slot
  // sidegrade: dimmer than the old lantern, but its mirror throws the flash further (ability `wideflash`,
  // read by the engine's W.flashRadius; registered in js/core/player.js). On the reed island in the pond,
  // reached over a shallow ford (the wellies). The corn dolly is a plain charm upgrade over the scarf, in
  // the corn maze's dead end furthest from the way in.
  G.registerItem({ id: 'farmlamp', name: 'the farmer\'s lamp', slot: 'lantern', stats: { light: 2 }, ability: 'wideflash', color: '#ffc870', lightColor: '#ffcf7a',
    does: 'your flash reaches further',
    desc: 'A carriage lamp with a curved mirror behind the flame. It\'s dimmer than your old lantern, but when you open the jar the mirror throws the flash a long way further.' });
  G.registerItem({ id: 'corndolly', name: 'a corn dolly', slot: 'trinket', stats: { hp: 20, regen: 1 }, color: '#d8b860',
    desc: 'A little woman plaited out of the last sheaf of corn, with a ribbon round her waist. The farmer made one every harvest for luck, and this one has kept well.' });
  // Items v2 new pieces (docs/wiki/33-items-v2.md sections 3 and 4b):
  // - Gourdon's spare coat (body, `straw`: the engine's enemyMelee dazes a creature that bites you): Gourdon
  //   gives it once the Rook is beaten (gourdon(), flag gourdonCoatGiven).
  // - the mayor's signet ring (ring, `stagger`: a crit dazes): in the Rook's nest (NEST_SPEC; old saves that
  //   opened the nest get it once on entering, flag meadowSignetBackfill).
  // - the old scarecrow (a verb item: `plant`, key 7, registered by the engine): fold up rook_oldcrow once
  //   the Rook is beaten (or by day).
  G.registerItem({ id: 'strawcoat', name: 'Gourdon\'s spare coat', slot: 'armor', stats: { def: 3, hp: 15 }, ability: 'straw', color: '#d8b860',
    does: 'anything but the very biggest that bites you up close gets a mouthful of straw and stops to spit it out',
    desc: 'A patched farm coat that Gourdon kept for windy nights. It\'s stuffed so full of straw that it comes out at the cuffs whenever anything takes hold of you.' });
  G.registerItem({ id: 'signet', name: 'the mayor\'s signet ring', slot: 'ring', stats: { crit: 0.03 }, ability: 'stagger', color: '#e8c860',
    does: 'a good hit knocks the sense out of anything but the very biggest for a moment',
    desc: 'A heavy gold ring with the village seal cut into it. The Rook took it off a windowsill, and the mayor has been complaining about it ever since.' });
  G.registerItem({ id: 'scarecrow', name: 'the old scarecrow', carried: true, verb: 'plant', color: '#a08a60',
    desc: 'The farmer\'s first scarecrow, from the rookery. It folds up like a deck chair, and its arms are still white with droppings.' });
  // the Rook's unique material (docs/wiki/51-bosses-economy.md section 5: Ida's black net needs 3), from her nest
  G.registerItem({ id: 'rookfeather', name: 'a rook feather', color: '#7a7aa8',
    desc: 'A black flight feather from the Rook, as long as your arm. You can blow on it as hard as you like and it won\'t bend.' });

  // ---------- notes, secrets, cast ----------
  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  N('n_meadow', 'places', 'Glimmerfield', () => 'A wide field east of the village, under a lot of sky.\n\n' +
    (planted() ? 'There are rows of furrows, with your glowcaps coming up in them, and a fence that someone looked after once.' : 'There are rows of empty furrows and a fence that someone looked after once.') +
    ' The farmer\'s corn maze is in the south-east, and the rookery is behind the hedge in the north-east.');
  N('n_glowfarm', 'things', 'the glowcap farm', 'You press a few {ff|fireflies} into a plot and, slowly, the earth gives them back as a glowcap.\n\n' +
    '- A cap grows in four stages (spore, sprout, button, **full**) and glows more at each one. Caps keep growing while you\'re away.\n' +
    '- Each new plot costs more than the last.\n' +
    '- A full cap glows brighter for every full neighbour it has (left, right, above, below).\n' +
    '- A pinch of **moth dust** doubles a plot for good.\n' +
    '- You can pick a full cap for the [[n_cauldron]]. It shrinks back to a button and grows again.');
  N('n_gourdon', 'people', 'Gourdon', 'The scarecrow of Glimmerfield. His job is scaring crows, and he isn\'t good at it.\n\nHe\'s loud, because of the straw in his ears, and he\'s kind.');
  N('n_crow', 'creatures', 'crows', () => G.flag('dawn')
    ? 'Crows are black and clever. They used to hang around the edges of the field and steal from anyone whose jar shone. They cleared off when the sun came up.'
    : 'Crows are black and clever. They circle you, caw, then dart in, peck you and fly off with a few fireflies from your jar. Hit one before it gets away and you get them back.' +
      (G.flag('meadowPerched') ? '\n\nWhile you stood still in the farmer\'s hat, they landed beside you and left your jar alone.' : '') +
      (G.flag('rookDead') ? '\n\nSince the Rook was beaten they sit on the fences and behave.' : ''));
  N('n_fairyring', 'things', 'a fairy ring', () => 'A ring of plain, pale mushrooms in the corner of the field. People say fairies dance in rings like this.\n\n' + (data().ringDone ? 'You stood in the middle of this one and waited, and the fairies sang for you.' : 'It would be rude to stand in the middle of one and wait. {dim|Nobody would stop you, though.}')
    + (G.flag('twilightFound') ? '\n\nAt sunset it glows pink, and standing in the middle takes me through to [[n_twilight]].' : G.flag('dawn') ? '\n\nThere are sunsets again now. I wonder what the ring does at one.' : ''));
  N('n_maze', 'places', 'the corn maze', 'The farmer grew her corn in a maze. It\'s over your head, it\'s dark, and every turning looks like the last one.');
  N('n_puffball', 'creatures', 'puffballs', 'Fat white mushrooms that grow in the corn. One swells up when you come near and bursts a moment later, and the spores make you drowsy and slow.\n\nSet one off, step back out of the cloud, and walk past once it has burst. Hitting one bursts it straight in your face.');
  N('n_wasps', 'creatures', 'wasps', () => 'Wasps nest in grey paper balls in the hedges and trees round the field. Poke a nest, or flash near one, and the swarm comes out after you.\n\n' +
    'A swarm follows whatever moves and stings while it is on you. Swinging at it does nothing, but the flash scorches it. It gives up after a while and goes home.' +
    (G.count('wasps.lost.hat') ? '\n\nWhen you stood still in the farmer\'s hat, they buzzed round you and went home. They took you for a scarecrow.' : '') +
    (G.count('wasps.lost.ford') ? '\n\nThey lost you when you waded into the pond.' : '') +
    (G.count('wasps.lost.lost') ? '\n\nThey lost you once they couldn\'t see you any more.' : '') +
    (G.count('wasps.killed') ? '\n\nAn empty nest is worth breaking open.' : ''));
  N('n_rookery', 'places', 'the rookery', 'A stubble field behind a hawthorn hedge, round a dead oak. Nobody farms it, because of what lives in the oak.');
  N('n_rook', 'creatures', 'the Rook', () => G.flag('rookDead')
    ? 'The biggest crow in the county. She lived in the dead oak and came down on anything that moved. ' +
      (G.flag('rookDeadByHat') || !G.count('rookDrowsy') ? 'You stood still in the farmer\'s hat, she took you for a scarecrow, and that was the end of her.' : 'The puffballs in the stubble put her to sleep often enough that you wore her down.')
    : 'The biggest crow in the county, with wings as wide as a cart. She lives in the dead oak in the rookery and owns the sky over it. While she is up there nothing reaches her.\n\n' +
      'She comes down on anything that moves: her shadow finds you, stops and goes dark, and she lands. On the ground she keeps her wings up, so nothing you swing gets through, and she is back in the air a moment later.\n\n' +
      'Gourdon says she lands on him every night and has never once knocked him over.' +
      (G.flag('rookBounced') ? '\n\nShe keeps her wings up whenever you\'re moving near her.' : '') +
      (G.count('rookRested') ? '\n\nShe folds her wings for the old scarecrow.' : '') +
      (G.count('rookDrowsy') ? '\n\nA puffball burst over her once, and her wings drooped. Your blows went straight in.' : '') +
      (G.count('rookPerched') ? '\n\nIn the farmer\'s hat, standing still, you had her land on your arm. Her wings were folded, and your blows went in.' : '') +
      (G.count('rookCarried') ? '\n\nOnce she was angry she stopped knocking you down and carried you off to the hedge instead. Her talons showed in her shadow first.' : '') +
      (G.count('rookNestCaw') ? '\n\nThe crows by the dead oak shout for her when you go near her nest.' : '') +
      (G.count('rookHatStolen') ? '\n\nOne of her crows had straw in its wings, and it pulled the hat off your head. Hitting it makes it drop the hat.' : ''));
  G.registerSecret('meadow_ring', 'the fairies\' encore');
  G.registerSecret('meadow_hoard', 'the crows\' hoard');
  G.registerSecret('meadow_full', 'a field full of light');
  G.registerSecret('meadow_perch', 'three crows on your hat');
  G.registerCast({ id: 'gourdon', name: 'Gourdon', role: 'scarecrow of Glimmerfield', line: 'Scared no crows, but he tried hard.', order: 40 });
  G.registerCast({ id: 'rook', name: 'the Rook', role: 'the biggest crow in the county', line: 'Took you for a scarecrow, which was her mistake.', order: 41 });

  // stillness: the time of the player's last step in this zone (crows and the Rook watch it)
  function trackMove(z) {
    const m = z._move || (z._move = { x: z.player.x, y: z.player.y, t: z.t });
    if (m.x !== z.player.x || m.y !== z.player.y) { m.x = z.player.x; m.y = z.player.y; m.t = z.t; }
    return m;
  }
  const stillFor = (z) => z.t - trackMove(z).t;
  const scarecrowNow = (z, secs) => G.hasAbility('scarecrow') && stillFor(z) >= secs;

  // ======================================================================
  // creatures (all on the scale-2 grid; registry numbers are scale-1 units, see 11-world-engine.md "Scale")
  // ======================================================================
  // --- crows: two cells. Circle you at a distance; caw (the tell), dart in, peck and snatch a few
  // fireflies, then flee with them (kill it to get them back). With the straw hat on and standing still,
  // they land beside you and leave your jar alone. `mob` crows (the Rook's last phase) ignore the hat.
  const CROW_L = ['~v'], CROW_R = ['v~'], CROW_AL = { x: 1, y: 0 }, CROW_AR = { x: 0, y: 0 };
  const CROW_SIT_L = ['.v'], CROW_SIT_R = ['v.'];
  const CROW_CAW_L = ['^v'], CROW_CAW_R = ['v^'];   // the caw: wings back, head down (52 section 3.3: a pose with the sound word)
  function crowFace(e, z, dx) {
    if (!dx) return;
    const right = dx > 0, sit = e.st === 'perch', caw = e.st === 'caw';
    const want = right ? (sit ? CROW_SIT_R : caw ? CROW_CAW_R : CROW_R) : (sit ? CROW_SIT_L : caw ? CROW_CAW_L : CROW_L);
    if (e.sprite === want) return;
    const old = { sprite: e.sprite, spriteAnchor: e.spriteAnchor };
    e.sprite = want; e.spriteAnchor = right ? CROW_AR : CROW_AL;
    if (W.spriteCells(e).some((c) => z.tileSolid(c.x, c.y, e) || (c.x === z.player.x && c.y === z.player.y) || z.entitiesAt(c.x, c.y).some((o) => o !== e && o.solid))) { e.sprite = old.sprite; e.spriteAnchor = old.spriteAnchor; }
  }
  const crowAdj = (e, z) => W.spriteCells(e).some((c) => man(c, z.player) === 1);
  const crowBeside = (e, z) => W.spriteCells(e).some((c) => Math.max(Math.abs(c.x - z.player.x), Math.abs(c.y - z.player.y)) <= 2);   // sitting near you counts, corners included
  function crowStep(e, z, score) {   // step to the open neighbour with the lowest score
    if (e.moveCd > 0) return false;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].sort(() => Math.random() - 0.5);
    let best = null, bv = Infinity;
    for (const [dx, dy] of dirs) { if (!W.ai.canStep(e, z, dx, dy)) continue; const v = score(e.x + dx, e.y + dy); if (v < bv) { bv = v; best = [dx, dy]; } }
    if (!best) { e.moveCd = 0.2; return false; }
    const x0 = e.x;
    const moved = W.ai.step(e, z, best[0], best[1]);
    if (moved) crowFace(e, z, e.x - x0);
    return moved;
  }
  // Gourdon's coat (`straw`): the engine dazes a creature whose melee hits you (enemyMelee); a crow's peck is this
  // file's own blow, so it does the same here (same numbers, W.STRAW_DAZE once per W.STRAW_EVERY s)
  function strawBite(e, z) {
    if (e.dead || e.boss || e._strawT > z.t - W.STRAW_EVERY || !G.hasAbility('straw')) return;
    e._strawT = z.t; W.daze(e, W.STRAW_DAZE);
    W.logOnce('straw:' + e.enemy, W.theName(e.name) + ' gets a mouthful of straw.', 'c-acc');
  }
  function crowSnatch(e, z) {
    const n = Math.max(1, Math.min(15, Math.floor(G.ff() * 0.01)));
    hurt(e.atk, 'a crow');
    strawBite(e, z);
    if (G.spend(n)) {
      e.carry = (e.carry || 0) + n;
      z.float(e.x, e.y, '-' + n + ' ff', '#f4d35e', 1);
      W.logOnce('crowsnatch', 'The crow pecks you, snatches a beakful of fireflies out of the jar and flaps off with them.', 'c-bad');
      G.ui.updateCounter();
    }
    e.st = 'flee'; e.fleeT = 3.5; e.angry = 0; e.speed = e.baseSpeed;
  }
  // The Rook's hat crow (52-enemy-behaviour.md 4.3 point 3, the lead's decision: it may take the worn straw hat
  // mid-fight). One of the murder (phase 3). While you wear the hat it darts straight at you and pulls it off
  // (W.steal: the hat leaves its slot, so she can't perch on you); then it flies to the dead oak, sits HAT_SIT s and
  // circles the field with it. Kill it, or daze it (the hand bell, Gourdon's coat), and it drops the hat (the engine:
  // W.steal / W.dropCarried); a reset or leaving the zone always gives it back (rookReset, the engine). Without the hat
  // on it is one more of the murder. Returns true when it acted.
  const HAT_SIT = 4, OAK_PERCH = { x: 174, y: 15 };
  function hatThiefAI(e, z, dt) {
    const p = z.player;
    if (e.carrying) {
      if (e.st === 'hatSit') { if ((e.hatT -= dt) <= 0) { e.st = 'hatCircle'; e.ang = Math.random() * 6.3; } return true; }
      if (e.st === 'hatCircle') {
        e.ang += dt * 0.5;
        const tx = Math.round((ARENA.x0 + ARENA.x1) / 2 + Math.cos(e.ang) * 24), ty = Math.round((ARENA.y0 + ARENA.y1) / 2 + Math.sin(e.ang) * 10);
        crowStep(e, z, (x, y) => Math.abs(x - tx) + Math.abs(y - ty) * 2 + Math.random());
        return true;
      }
      // off to the oak with it
      e.st = 'hatOak'; e.speed = e.baseSpeed * 1.6;
      if (Math.abs(e.x - OAK_PERCH.x) + Math.abs(e.y - OAK_PERCH.y) <= 2 || (e.hatOakT = (e.hatOakT || 0) + dt) > 6) {
        e.st = 'hatSit'; e.hatT = HAT_SIT; e.speed = e.baseSpeed; e.hatOakT = 0;
        W.logOnce('rook:hatsit', 'The crow sits in the dead oak with the hat and looks down at you.', 'c-bad');
        return true;
      }
      crowStep(e, z, (x, y) => Math.abs(x - OAK_PERCH.x) + Math.abs(y - OAK_PERCH.y) * 2 + Math.random() * 0.5);
      return true;
    }
    if (G.state.equip.head !== 'strawhat' || G.flag('rookDead')) {
      if (e.st && String(e.st).startsWith('hat')) { e.st = null; e.speed = e.baseSpeed; }   // one more of the murder (review)
      return false;
    }
    // the hat it wants: straight at your head, hat or no stillness
    e.engaged = true; e.st = 'hatDart'; e.speed = e.baseSpeed * 2;
    if (crowAdj(e, z)) {
      if (e.atkCd > 0) return true;
      e.atkCd = 0.6;
      hurt(e.atk, 'a crow');
      strawBite(e, z);
      if (e.stun > 0) return true;   // Gourdon's coat: it gets a mouthful of straw instead of the hat
      const got = W.steal(e, { item: 'strawhat', glow: '#e0c070', text: 'A crow pulls the hat off your head and flies off with it.' });
      if (got) {
        G.addCount('rookHatStolen');
        z.float(e.x, e.y - 1, 'hat!', '#e0c070', 0.9);
        console.log('[meadow] the hat crow took the straw hat (hp', (rookBrain(z) || {}).hp + ')');
        e.st = 'hatOak';
      }
      return true;
    }
    const x0 = e.x; W.ai.chase(e, z, dt); crowFace(e, z, e.x - x0);
    return true;
  }
  // She minds her nest (52 section 4.3 point 4): a lookout that sees you within NEST_MIND scale-1 cells of the dead oak
  // caws, and she stoops at once (with the short shadow). Any phase, while the lookout lives. Returns true when it acted.
  const NEST_MIND = 4;
  let OAK_CELLS = null;
  const nearOak = (x, y) => {
    if (!OAK_CELLS) { OAK_CELLS = []; K.c.forEach((row, yy) => row.forEach((ch, xx) => { if (ch === 'O') OAK_CELLS.push({ x: xx, y: yy }); })); }
    return OAK_CELLS.some((c) => Math.max(Math.abs(c.x - x), Math.abs(c.y - y) * 2) <= W.S(NEST_MIND));
  };
  function lookoutMindsNest(e, z, dt) {
    const b = rookBrain(z), p = z.player;
    if (!b || b.st !== 'aloft' || !inArena(p) || !nearOak(p.x, p.y)) return false;
    if (z.t < (b.nestCawT || 0) || z.los[e.y * z.w + e.x] !== 1) return false;
    b.nestCawT = z.t + 4;
    z.float(e.x, e.y, 'CAW', '#ff9a7a', 0.7);
    // the stoop it calls is a strike, never a perch (standing still in the hat by her oak isn't a short cut: review)
    b.t = 0; b.quickShadow = true; b.nestCall = true;
    G.addCount('rookNestCaw');
    W.logOnce('rook:nestcaw', 'A crow by the dead oak caws at you, and the Rook drops out of the dark straight at you.', 'c-bad');
    console.log('[meadow] a lookout saw the player at the oak: the Rook stoops now');
    return true;
  }
  // atk 10: T2 chip (52-enemy-behaviour.md 2a; was 4). The hat crow (`hatThief`, the Rook's murder) has a straw wisp
  // for wings, and carries the hat on its back once it has it.
  G.registerEnemy({ id: 'crow', name: 'crow', glyph: 'v', color: '#8a8aa0', hp: 7, atk: 10, speed: 2.6, sight: 6,
    sprite: CROW_L, spriteAnchor: CROW_AL, footprint: true,
    spriteColor: (ch, i, j, e) => (ch === 'v' ? '#c8c8e0' : e && e.hatThief ? '#e0c070' : '#6a6a88'),
    drops: { fireflies: [2, 5], items: [{ id: 'mothdust', chance: 0.06 }] },
    desc: 'A crow that isn\'t scared of the scarecrow. It likes shiny things, and that includes your jar.',
    onDeath(e, z) {
      if (e.carry) { G.state.fireflies += e.carry; G.ui.updateCounter(); z.float(e.x, e.y - 1, '+' + e.carry + ' back', '#f4d35e', 1.2); W.log('The fireflies it stole spill out and fly back into the jar. (+' + e.carry + ')', 'c-ff'); }
    },
    ai(e, z, dt) {
      if (e.baseSpeed == null) { e.baseSpeed = e.speed; e.cd = 1 + Math.random() * 2; }
      const p = z.player, d = man(e, p);
      if (e.hatThief && hatThiefAI(e, z, dt)) return;
      if (e.lookout && lookoutMindsNest(e, z, dt)) return;
      // the scarecrow trick: sit beside a still player in the hat
      // the Rook's lookouts (`lookout`) stop falling for it once she is below 60%: they caw her down on you instead
      const lookoutOn = e.lookout && lookoutsUp(z);
      if (!e.mob && !lookoutOn && (e.engaged || (d <= W.S(12) && z.los[e.y * z.w + e.x] === 1)) && scarecrowNow(z, 0.9)) {   // they come to look at a new scarecrow
        if (e.st !== 'perch') {
          const crowded = e.st === 'toPerch' && (e.stuckT || 0) > 1.2 && W.spriteCells(e).some((c) => Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y)) <= 4);   // the near spots are taken: sit where it is
          if (crowBeside(e, z) || crowded) { e.st = 'perch'; e.speed = e.baseSpeed; crowFace(e, z, p.x > e.x ? 1 : -1); z.float(e.x, e.y, 'caw?', '#a8a8c0', 0.7); W.logOnce('crowperch', 'The crow lands beside you, looks you up and down, and decides you\'re a scarecrow.', 'c-good'); G.setFlag('meadowPerched');
            for (const o of z.entities) if (o.enemy === 'crow' && !o.dead && !o.mob && man(o, e) <= W.S(16)) o.engaged = true; }   // its friends come to look too
          else { e.st = 'toPerch'; e.engaged = true; const x0 = e.x, y0 = e.y; W.ai.chase(e, z, dt); crowFace(e, z, e.x - x0); e.stuckT = e.x === x0 && e.y === y0 ? (e.stuckT || 0) + dt : 0; }   // never adjacent here, so chase only walks
        }
        return;
      }
      if (G.flag('rookDead') && !e.mob) { if (e.st) e.st = null; return; }   // polite now: they sit where they are and watch
      if (e.st === 'perch' || e.st === 'toPerch') { e.st = 'flee'; e.fleeT = 0.8; z.float(e.x, e.y, '!', '#ff9a7a', 0.5); }
      if (!e.engaged) return W.ai.wander(e, z, 0.5);
      if (e.st === 'flee') {
        if ((e.fleeT -= dt) <= 0) { e.st = null; e.cd = 1.5 + Math.random() * 2; }
        else { const x0 = e.x; e.angry = 0; W.ai.skittish(e, z, dt); crowFace(e, z, e.x - x0); return; }
      }
      if (e.st === 'caw') { if ((e.cawT -= dt) <= 0) { e.st = 'dart'; e.dartT = 2.2; e.speed = e.baseSpeed * 2.2; crowFace(e, z, p.x > e.x ? 1 : -1); } return; }
      if (e.st === 'dart') {
        if (crowAdj(e, z)) { if (e.atkCd <= 0) { e.atkCd = 0.6; crowSnatch(e, z); } return; }
        if ((e.dartT -= dt) <= 0) { e.st = null; e.speed = e.baseSpeed; e.cd = 1.5; return; }
        const x0 = e.x; W.ai.chase(e, z, dt); crowFace(e, z, e.x - x0);
        return;
      }
      // circling at a distance, then the caw
      e.cd -= dt;
      if (e.cd <= 0 && d <= W.S(9) && z.los[e.y * z.w + e.x] === 1) {
        e.st = 'caw'; e.cawT = 0.45; e.cd = 2.2 + Math.random() * 1.6;
        crowFace(e, z, p.x > e.x ? 1 : -1);
        z.float(e.x, e.y, 'caw', '#ff9a7a', 0.5);
        if (lookoutOn) {
          const b = rookBrain(z);
          if (b && inArena(p)) { b.quickShadow = true; W.logOnce('rook:lookout', 'A lookout crow caws over you, and up in the dark the Rook turns your way.', 'c-bad'); }
        } else W.logOnce('crowcaw', 'A crow caws at you and drops its head.', 'c-bad');
        return;
      }
      const lo = W.S(3), hi = W.S(6);
      crowStep(e, z, (x, y) => { const dd = Math.abs(x - p.x) + Math.abs(y - p.y); return (dd < lo ? (lo - dd) * 3 : dd > hi ? dd - hi : 0) + Math.random() * 1.5; });
    } });

  // --- puffballs: never move. When you come near they swell (their cloud telegraphed), then burst.
  const PUFF = ['(o)'], PUFF_BIG = ['(O)'];
  // spores: PUFF_HIT raw (T2 bite, 52-enemy-behaviour.md 3.3; was 12) and PUFF_DROWSY on the engine's drowsy meter
  // (W.status, H5: over 50 you're slow, at 100 you nod off; moving drains it; the smelling salts' `alert` stops it).
  // Was a 4 s `drowsy` buff.
  const PUFF_HIT = 18, PUFF_DROWSY = 60;
  G.buffNames.drowsy = 'drowsiness';
  function puffCells(e) {
    const out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++) out.push({ x: e.x + dx, y: e.y + dy });
    return out;
  }
  function puffBurst(e, z, cells) {
    if (e.dead) return;
    const p = z.player;
    z.float(e.x, e.y, 'POOF', '#e8e4d0', 0.9);
    if (cells.some((c) => c.x === p.x && c.y === p.y)) {
      hurt(PUFF_HIT, 'a puffball', true);   // spores: a hazard, not a blow
      W.status.add('drowsy', { n: PUFF_DROWSY });   // (no gain under the smelling salts' `alert`: the engine)
      W.logOnce('puffhit', 'The puffball bursts all over you. The spores make you yawn, and your legs go heavy.', 'c-bad');
    } else W.logOnce('puffmiss', 'The puffball bursts with a soft pop, and the spores settle on the ground.', 'muted');
    // the Rook's second route: spores on her make her drowsy (her controller, below)
    if (z.id === ZID) {
      const body = rookBody(z), inCloud = new Set(cells.map((c) => c.x + ',' + c.y));
      if (body && W.spriteCells(body).some((c) => inCloud.has(c.x + ',' + c.y))) rookSpores(z, body);
    }
    G.discover('n_puffball');
    e.burst = true;
    W.damageEnemy(e, 999, { src: 'puff', pierce: true });
  }
  function puffSwell(e, z, secs) {
    if (e.st || e.dead) return;
    e.st = 'swell'; e.sprite = PUFF_BIG;
    z.telegraph(puffCells(e), secs, (cs) => puffBurst(e, z, cs), '#d8d0a0');
  }
  G.registerEnemy({ id: 'puffball', name: 'puffball', glyph: 'o', color: '#e8e4d0', hp: 6, atk: 0, speed: 0.05, sight: 3,
    sprite: PUFF, footprint: true, spriteColor: (ch, i, j, e) => (ch === 'o' || ch === 'O' ? (e.st === 'swell' ? '#fff0c0' : '#e8e4d0') : '#a8a490'),
    light: { radius: 1.2, color: '#e8e4d0', intensity: 0.3, flicker: 0.05 },
    drops: { fireflies: [1, 2] },
    desc: 'A fat white mushroom the size of a cabbage. It swells up when anyone comes near, and then it bursts.',
    deathText: 'All that is left of the puffball is a ring of spores on the ground.',
    onDamage(e, amount, opts, z) {
      if (e.burst || opts.src === 'puff') return amount;
      puffBurst(e, z, puffCells(e));   // hit it and it bursts at once, on you
      return 0;
    },
    onFlash(e, z) { e.stun = 0; puffSwell(e, z, 0.35); },
    // the miner's helmet (`damplamp`: air you shouldn't breathe shows in your own light): the cells its spores
    // would cover show as a faint green haze wherever your own light reaches them, before it goes off
    onTick(e, dt, z) {
      if (e.dead || e.burst || !G.hasAbility('damplamp')) return;   // (also with calmer visuals: it's a cue, and the haze doesn't flicker)
      if ((e._hazeT = (e._hazeT || 0) - dt) > 0) return;
      e._hazeT = 0.2;
      const p = z.player, r = W.playerLightRadius();
      let shown = 0;
      for (const c of puffCells(e)) {
        if (!z.inside(c.x, c.y) || z.tileSolid(c.x, c.y) || z.los[c.y * z.w + c.x] !== 1) continue;
        if ((c.x - p.x) * (c.x - p.x) + (c.y - p.y) * (c.y - p.y) > r * r) continue;
        if ((c.x === p.x && c.y === p.y) || z.entityAt(c.x, c.y)) continue;
        z.float(c.x, c.y, '░', e.st === 'swell' ? '#c8e090' : '#7f9a6a', 0.25, true);
        shown++;
      }
      if (shown && !e._hazeLogged) { e._hazeLogged = true; W.logOnce('puffhaze', 'The lamp on your helmet shows a faint green haze round the puffball, where its spores would go.', 'muted'); console.log('[meadow] damplamp: showing', e.id, 'spore cloud'); }
    },
    ai(e, z) {
      if (e.st) return;
      if (e.arena) {
        // the rookery's puffballs (`rook_puff1-4`) go off when something MOVES near them: you walking up,
        // or the Rook landing (her controller calls puffSwell). Stand still nearby and they leave you be.
        const p = z.player;
        if (Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y)) <= W.S(ROOK.puffNearYou) + 1 && stillFor(z) < 0.25) {
          W.logOnce('puffswell', 'A puffball swells up in front of you.', 'c-bad');
          puffSwell(e, z, 0.9);
        }
        return;
      }
      if (!e.engaged) return;
      W.logOnce('puffswell', 'A puffball swells up in front of you.', 'c-bad');
      puffSwell(e, z, 0.9);
    } });

  // --- wasps (52-enemy-behaviour.md 3.3: the meadow's swarm that follows movement). Three paper nests (`meadow_nest1-3`,
  // kind `waspnest`, 2x1) against the hedges and trees. A bump on a nest or a flash within NEST_WAKE scale-1 cells wakes
  // it (crows don't): it bulges for NEST_BULGE s, then a swarm (enemy `wasps`, one 3x2 cloud of `z` specks, not solid)
  // comes out and follows you, stinging SWARM.sting raw a second while it is over you. Blows pass through it (it isn't
  // solid, and onDamage turns melee away); the flash burns it (6 + 2 x your light) and scatters it SWARM.scatter s;
  // spells hit it. It loses you if you stand still SWARM.still s in the straw hat (it can't tell you from a scarecrow),
  // stand in the pond's ford, or are out of its sight (corn, a hedge, a wall) for SWARM.lose s; otherwise it goes home
  // after SWARM.chase s. A nest whose swarm is dead can be broken open for NEST_FF fireflies (about a minute of the
  // meadow's income; js/content/economy.js may set it, see `G.meadow.NEST_FF`); a broken nest stays broken
  // (zoneData.nestBroken). Everything counts the dt it is given (rule 8).
  const NEST = ['{}'], NEST_BULGE_SPR = ['()'];
  const NEST_WAKE = 4, NEST_BULGE = 0.6, NEST_BUZZ = 6;
  const SWARM = { sting: 6, everyS: 1, speed: 15, still: 1, lose: 3, chase: 8, scatter: 3, burn: 6, burnPerLight: 2, homeMax: 4 };
  const SWARM_FR = [['z z', ' z '], [' z ', 'z z'], ['zz ', ' zz'], [' zz', 'zz ']], SWARM_A = { x: 1, y: 0 };
  const nestBroken = (id) => !!(data().nestBroken || {})[id];
  const swarmOf = (z, nest) => z.entities.find((q) => q.enemy === 'wasps' && !q.dead && q.nestId === nest.id) || null;
  function wakeNest(nest, z, why) {
    if (nest.bulge > 0 || nest.out || nest.empty) return;
    nest.bulge = NEST_BULGE; nest.sprite = NEST_BULGE_SPR;
    z.float(nest.x, nest.y - 1, 'BZZZ', '#e8c050', 0.8);
    W.logOnce('nestwake', 'The nest bulges, and the buzzing inside it gets very loud.', 'c-bad');
    console.log('[meadow] wasp nest', nest.id, 'woken by', why);
  }
  function releaseSwarm(nest, z) {
    nest.sprite = NEST;
    const p = z.player, spots = [[0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].map(([dx, dy]) => ({ x: nest.x + dx, y: nest.y + dy }));
    const at = spots.find((c) => swarmFits(z, c.x, c.y)) || { x: nest.x, y: nest.y + 1 };
    const w = z.spawn({ kind: 'enemy', enemy: 'wasps', id: 'wasps@' + nest.id, x: at.x, y: at.y, nestId: nest.id });
    if (!w) throw new Error('[meadow] no room for the swarm from ' + nest.id);
    w.solid = false; w.engaged = true; w.chaseT = 0; w.unseenT = 0; w.stingT = 0.3; w.scatterT = 0; w.mv = 0;
    nest.out = true;
    G.discover('n_wasps');
    W.log('A swarm of wasps pours out of the nest and comes after you.', 'c-bad');
    console.log('[meadow] swarm out of', nest.id, 'at', at.x + ',' + at.y, '(player at', p.x + ',' + p.y + ')');
  }
  // a swarm flies over water and low things, not through walls, corn or hedges
  // its 3x2 box (the specks move about inside it, so the box, not the sprite's cells, is what it covers)
  const swarmBox = (x, y) => { const out = []; for (let dy = 0; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.push({ x: x + dx, y: y + dy }); return out; };
  const swarmFits = (z, x, y) => swarmBox(x, y).every((c) => z.inside(c.x, c.y) && !z.tileSolid(c.x, c.y, { flies: true, swims: true }));
  function swarmStep(e, z, tx, ty, dt, speed) {
    e.mv = (e.mv || 0) + dt * speed;
    while (e.mv >= 1) {
      e.mv -= 1;
      const dx = Math.sign(tx - e.x), dy = Math.sign(ty - e.y);
      if (!dx && !dy) return true;
      let ok = false;
      for (const [ax, ay] of [[dx, dy], [dx, 0], [0, dy]]) if ((ax || ay) && swarmFits(z, e.x + ax, e.y + ay)) { e.x += ax; e.y += ay; ok = true; break; }
      if (!ok) { e.mv = 0; return false; }
    }
    return false;
  }
  function swarmHome(e, z, why) {
    if (e.st === 'home') return;
    e.st = 'home';
    const lines = { hat: 'The wasps buzz round your hat, decide you\'re a scarecrow and go home.', ford: 'The wasps lose you over the water and drift back to their nest.',
      lost: 'The wasps lose sight of you and go back to their nest.', tired: 'The wasps give up and go back to their nest.' };
    W.log(lines[why], why === 'tired' ? 'muted' : 'c-good');
    if (why !== 'tired') G.addCount('wasps.lost.' + why);
    console.log('[meadow] swarm', e.id, 'goes home:', why);
  }
  G.registerEnemy({ id: 'wasps', name: 'wasps', glyph: 'z', color: '#e8c050', hp: 20, atk: SWARM.sting, def: 0, speed: 1, sight: 20, flies: true,
    sprite: SWARM_FR[0], spriteAnchor: SWARM_A, spriteAlways: true,
    spriteColor: (ch, i, j, e) => (e.st === 'scatter' ? '#a89040' : '#e8c050'),
    // overridden by js/content/economy.js DROPS.wasps (51-bosses-economy.md section 2)
    drops: { fireflies: [60, 90] },
    desc: 'A cloud of angry wasps. They follow whatever moves.',
    deathText: 'The last of the wasps drop out of the air, singed.',
    onDamage(e, amount, opts) {
      if (opts.src === 'melee') { W.logOnce('wasps:blow', 'Your blow goes straight through the swarm, and the wasps don\'t even notice.', 'muted'); return 0; }
      return amount;
    },
    onFlash(e) { e.stun = 0; },   // the meadow's flash listener burns and scatters it
    onDeath(e, z) {
      const nest = z.find(e.nestId);
      if (nest) { nest.out = false; nest.empty = true; nest.color = '#8a7a58'; nest._rgb = W.rgb(nest.color); }
      (data().nestEmpty || (data().nestEmpty = {}))[e.nestId] = true;   // it stays empty (no new swarm to farm)
      G.addCount('wasps.killed');
      console.log('[meadow] swarm', e.id, 'killed; its nest is empty');
    },
    ai(e, z, dt) {
      const p = z.player;
      e.sprite = SWARM_FR[Math.floor(z.t * 7) % SWARM_FR.length];
      if (e.st === 'home') {
        const nest = z.find(e.nestId);
        // (a way home blocked by a hedge corner: after SWARM.homeMax s it is back in the nest anyway, review 2026-11-29)
        if ((e.homeT = (e.homeT || 0) + dt) > SWARM.homeMax || !nest || swarmStep(e, z, nest.x, nest.y + 1, dt, SWARM.speed * 0.7) || (Math.abs(e.x - nest.x) <= 1 && Math.abs(e.y - nest.y) <= 2)) {
          if (nest) nest.out = false;
          z.remove(e);
        }
        return;
      }
      if (e.st === 'scatter') {
        if ((e.scatterT -= dt) <= 0) e.st = null;
        else if (e.scatterTo) swarmStep(e, z, e.scatterTo.x, e.scatterTo.y, dt, SWARM.speed * 0.5);
        return;
      }
      e.chaseT += dt;
      // what loses it: the hat and stillness, the pond's ford, being out of its sight
      if (scarecrowNow(z, SWARM.still)) return swarmHome(e, z, 'hat');
      if (z.tileAt(p.x, p.y).ch === '≈') return swarmHome(e, z, 'ford');
      e.unseenT = z.los[e.y * z.w + e.x] === 1 ? 0 : e.unseenT + dt;
      if (e.unseenT >= SWARM.lose) return swarmHome(e, z, 'lost');
      if (e.chaseT >= SWARM.chase) return swarmHome(e, z, 'tired');
      const over = swarmBox(e.x, e.y).some((c) => c.x === p.x && c.y === p.y);
      if (over) {
        if ((e.stingT -= dt) <= 0) {
          e.stingT = SWARM.everyS;
          hurt(SWARM.sting, 'the wasps');
          z.float(p.x, p.y - 1, 'bzz', '#e8c050', 0.4);
          W.logOnce('wasps:sting', 'The wasps are all over you, stinging. They follow anything that moves.', 'c-bad');
        }
      } else e.stingT = Math.min(e.stingT, 0.4);
      // it hovers over you: aim its middle at your cell
      swarmStep(e, z, p.x, p.y, dt, SWARM.speed);
    } });
  G.registerEntityKind('waspnest', {
    layer: 2,
    verb: (e) => (e.empty ? 'break it open' : 'poke it'),
    defaults: { solid: true, glyph: '{', color: '#b8a878', name: 'a wasps\' nest', sprite: NEST, spriteAnchor: { x: 0, y: 0 }, footprint: true,
      spriteColor: (ch, i, j, e) => (e.bulge > 0 ? '#ffe080' : e.color),
      desc: (e) => (e.empty ? 'A grey paper nest with nothing buzzing in it any more. There\'s something waxy and glowing inside the cells.' : 'A grey paper nest the size of a loaf, with something buzzing inside.') },
    init(e) {
      if (nestBroken(e.id)) return false;
      e.bulge = 0; e.out = false; e.empty = !!(data().nestEmpty || {})[e.id]; e.buzzT = Math.random();
      if (e.empty) e.color = '#8a7a58';
    },
    onTick(e, dt, z) {
      if (e.bulge > 0 && (e.bulge -= dt) <= 0) { e.bulge = 0; releaseSwarm(e, z); return; }
      if (e.empty || e.out) return;
      if ((e.buzzT -= dt) > 0) return;
      e.buzzT = 1.6;
      const p = z.player;
      if (Math.abs(p.x - e.x) + Math.abs(p.y - e.y) * 2 <= W.S(NEST_BUZZ) * 2 && z.canSee(e.x, e.y)) {
        z.float(e.x, e.y - 1, 'bzzz', '#c8b070', 0.7);
        W.logOnce('nestbuzz', 'Something in the hedge is buzzing.', 'muted');
      }
    },
    onBump(e, z) {
      if (e.empty) {
        if (!data().nestBroken) data().nestBroken = {};
        data().nestBroken[e.id] = true;
        const n = G.meadow.NEST_FF;
        G.gain(n); G.ui.updateCounter();
        z.float(e.x, e.y - 1, '+' + G.fmt(n), '#f4d35e', 1.2);
        W.log('You break the empty nest open. The cells are full of old wax with fireflies stuck in it, and they wriggle free into your jar. (+' + G.fmt(n) + ')', 'c-ff');
        console.log('[meadow] broke open', e.id, '+' + n);
        z.remove(e);
        return;
      }
      if (e.out) return W.logOnce('nestout', 'The nest is quiet. Everything that lived in it is out looking for you.', 'muted');
      W.log('You poke the nest.', 'muted');
      wakeNest(e, z, 'bump');
    },
  });

  // --- the Rook (boss). The body is an enemy spawned only while she is on the ground; the controller
  // (kind `rookbrain`) is the bird in the sky, her shadow, and the fight's timing. Tuning below.
  const ROOK_HP = 720;
  const ROOK = {
    aloft: [[3.2, 4.6], [2.6, 3.8], [1.9, 2.9]],   // seconds in the air between stoops, per phase
    shadow: [0.8, 1.1, 1.1],                        // her shadow tracks you (phase 2+: long enough to dodge a stone first)
    lock: [0.75, 0.75, 0.6],                        // the landing area is locked (red) for this long
    // numbers by the T2 bands (52-enemy-behaviour.md 2a, 4.3): strike 50 punish, buffet 18, stones 18, pecks 10
    strike: 50, snatch: 0.04, snatchMax: 300,       // raw damage and the share of your jar she takes, landing on you
    mantle: 1.4,                                    // on the ground with her wings up (nothing gets through)
    buffet: 18, buffetAt: 0.3, buffetT: 0.5,        // mantled, she beats her wings at anyone within 2 (telegraphed ring: her one square attack)
    perch: [4.5, 4.5, 3.5], perchDef: 2,            // perched on your arm, wings folded
    // while perched she pecks at the hat (and the ear under it): the first peck `peckFirst` s after she lands, then every
    // `peckEvery` (about one a perch: at 1.1 s a perch the scarecrow bot lost 200 hp to pecks alone at 10 raw, 2026-11-29)
    peck: 10, peckFirst: 1.5, peckEvery: 3.5,
    stone: 18, stoneT: 0.6, stones: [1, 2, 3],      // stones dropped as her shadow comes (one on you, the rest near): falling lobs (W.lob, landing shadows)
    // from 60% a stone also falls on the cell where she last perched, landing just after the lock starts (so
    // the same spot can't be used twice in a row); any stone that hits you during the lock makes you flinch
    leave: 6,                                       // seconds outside the rookery before she gives up and mends
    // the demonstration (phase 1 only): after every `restEvery` stoops she glides to the old scarecrow
    // (`rook_oldcrow`) and sits on its arm with her wings folded for `rest` s. Moving within `restFlush`
    // (scale-1 cells) of her flushes her; one blow lands (def `perchDef`) and sends her up.
    restEvery: 3, rest: 2.5, restFlush: 4,
    // the second route: a rookery puffball (`rook_puff1-4`) bursting over her makes her drowsy: wings down,
    // no buffet, can't take off, def 0, for `drowsy` s. Burst puffballs grow back after `puffRegrow` s.
    // `puffNear` (scale-1): her mantled landing this close to a puffball sets it off; a moving player this close too.
    drowsy: 3, puffRegrow: 60, puffNear: 3, puffNearYou: 2,
    lookoutShadow: 0.5,                             // from 60%, a lookout crow cawing at you makes her next shadow this short
    perchStoneLate: 0.15,                           // the last-perch stone lands this long after the lock starts
    // from 60% a strike that lands grabs you (52 section 4.3 point 2): she carries you `carry` scale-1 cells toward the
    // nearest hedge (or a puffball, if one is nearer on the way) and drops you: the hawthorn holds you `thornHold` s and
    // does `thorns` raw; a puffball bursts on you. `slippery` slips her grip after W.CARRY_SLIP cells (the engine).
    carry: 10, thorns: 8, thornHold: 1,
  };
  const R_ALOFT = ['.__    ,v,    __.', '   `~--(°)--~`   '], R_ALOFT_A = { x: 8, y: 1 };
  const R_ROOST = [' ,v, ', '(###)'], R_ROOST_A = { x: 2, y: 1 };
  const R_SHADOW = ['░░░░░░░', '░░░░░░░', '░░░░░░░'];
  const R_MANTLE = [' /\\  ,v,  /\\ ', '/##\\_(°)_/##\\', '|###\\###/###|', ' \\__/^^^\\__/ '], R_MANTLE_A = { x: 6, y: 1 };   // wings up round her, 13x4 (closed outline)
  const R_PERCH_L = ['  _.--. ', '~~(###°)', '   ^  ^ '], R_PERCH_LA = { x: 7, y: 1 };   // she sits on your left, facing you
  const R_PERCH_R = [' .--._  ', '(°###)~~', ' ^  ^   '], R_PERCH_RA = { x: 0, y: 1 };   // on your right
  const R_DROWSY = ['   ,v,   ', ' _(-.)_  ', '/_/###\\_\\'], R_DROWSY_A = { x: 4, y: 1 };   // spores: eyes shut, wings hanging (fits inside the mantle's cells)
  const OLDCROW = ['  ^', '─┼─', ' ╱ '], OLDCROW_A = { x: 1, y: 1 };   // the farmer's first scarecrow, leaning
  const ROOK_COL = { body: '#7a7aa8', wing: '#9a9acc', eye: '#ffffff', beak: '#e0c870', calm: '#a8a8d0', sky: '#8888b8', drowsy: '#b8b49a' };
  G.registerEnemy({
    id: 'rook', name: 'the Rook', glyph: 'R', color: ROOK_COL.body, hp: ROOK_HP, atk: 1, def: 0, speed: 0.01, sight: 60, boss: true,
    sprite: R_MANTLE, spriteAnchor: R_MANTLE_A, footprint: true, spriteAlways: true, scaled: false,
    spriteColor: (ch, i, j, e) => (ch === '°' ? ROOK_COL.eye : ch === 'v' ? ROOK_COL.beak : e.pose === 'drowsy' ? ROOK_COL.drowsy : e.pose !== 'mantle' ? ROOK_COL.calm : ch === '/' || ch === '\\' || ch === '|' || ch === '_' ? ROOK_COL.wing : ROOK_COL.body),
    drops: { fireflies: [0, 0] },
    desc: 'The biggest crow you have ever seen, with wings as wide as a cart. Everything shiny in the county is in her nest.',
    deathText: 'The Rook comes down one last time, folds her wings and keels over in the stubble.',
    onFlash(e) { e.stun = 0; },   // the engine's daze doesn't apply; her own flash rules are in the 'flash' listener
    ai() {},                      // moved by her controller (kind `rookbrain`)
    // Poses (set by the controller): 'mantle' (wings up: everything bounces), 'perch' (on your arm),
    // 'rest' (on the old scarecrow's arm: one blow lands and sends her up), 'drowsy' (a puffball's spores).
    onDamage(e, amount, opts, z) {
      const b = rookBrain(z);
      if (e.pose === 'mantle') {
        // The owner, 2026-11-28: "the Rook doesn't take damage, even if you flash stun it. It's not intuitive
        // what I'm supposed to do". So the bounce says why (she keeps her wings up against movement), shows
        // a grey tuft of feathers instead of a number, and after a run of bounces points at the scarecrows.
        if (b && !b.hintMantle) { b.hintMantle = true; G.setFlag('rookBounced'); W.hint('Your blow hits a wall of black feathers. She keeps her wings up against anything that moves.'); console.log('[meadow] rook: first bounce'); }
        else W.hint('Nothing gets through her wings while she holds them up like that.', 'rook:mantle2');
        if (b) {
          b.bounced = (b.bounced || 0) + 1;
          if (b.bounced === 8) { W.hint('She only ever folds her wings to perch, the way the crows out in the field settle on a scarecrow.'); console.log('[meadow] rook: bounce hint shown'); }
        }
        const at = opts.at || e;
        z.float(at.x, at.y, '~', '#8a8aa0', 0.6);
        return 0;
      }
      if (e.pose === 'rest') {
        if (b) b.restHit = true;   // the controller sends her up on its next tick
        W.log('Your blow goes straight in, because her wings are folded. She screeches and flaps up off the old scarecrow.', 'c-good');
        return amount;
      }
      if (e.pose === 'drowsy') { W.logOnce('rook:drowsyhit', 'Her wings are hanging down, and your blows go straight in.', 'c-good'); return amount; }
      W.logOnce('rook:perchhit', 'She is so sure you\'re a scarecrow that she doesn\'t even look round.', 'c-good');
      return amount;
    },
    onDeath(e, z) {
      G.setFlag('rookDead');
      const b = rookBrain(z);
      if (b && b.perches) G.setFlag('rookDeadByHat');   // n_rook's defeated text: the hat, or the puffballs
      console.log('[meadow] the Rook is dead (fight time', Math.round(z.t - ((b && b.t0) || z.t)) + 's, perches ' + ((b && b.perches) || 0) + ', drowsy ' + ((b && b.drowsies) || 0) + ', rests ' + ((b && b.rests) || 0) + ')');
      if (b) z.remove(b);
      z.telegraphs.length = 0;
      for (const c of z.entities.slice()) if (c.kind === 'enemy' && c.mob) { z.float(c.x, c.y, '~', '#8a8aa0', 0.8); z.remove(c); }
      W.returnStolen('the Rook is beaten');   // the hat crow flew off with the others: the hat comes back
      if (!z.find('rook_nest')) {
        if (z.player.x === NEST_SPEC.x && z.player.y === NEST_SPEC.y) W.teleport(NEST_SPEC.x, NEST_SPEC.y + 1);   // the nest lands where you stand: step off it
        z.spawn(NEST_SPEC);
      }
      W.log('Her nest drops out of the dead oak with a crash, and shiny things roll out of it into the stubble.', 'c-ff');
      G.ui.toast('The Rook is beaten.', 5000);
    },
  });
  const rookBrain = (z) => z.entities.find((e) => e.kind === 'rookbrain' && !e.dead) || null;
  const rookBody = (z) => z.entities.find((e) => e.kind === 'enemy' && e.enemy === 'rook' && !e.dead) || null;

  // ======================================================================
  // the map (scale 2: designed on the fine grid; see docs/wiki/20-world.md "meadow")
  // ======================================================================
  const MW = 200, MH = 84;
  const ROAD = { y0: 40, y1: 43 };                                   // the road in from the village (west edge)
  const FARM = { x0: 44, y0: 18, x1: 112, y1: 66 };                  // the fence
  const PX = (i) => 51 + 11 * i, PY = [24, 34, 49, 59];               // plot centres
  const GOURDON = { x: 78, y: 41 };
  const RING_C = { x: 22, y: 12 };
  const POND = { x: 24, y: 67 };
  const HOARD = { x: 96, y: 76 };
  const ROOKERY = { x0: 128, y0: 3, x1: 194, y1: 38, gapY0: 25, gapY1: 30 };   // the hedge; a gap on its west side
  const ARENA = { x0: 130, y0: 5, x1: 192, y1: 36 };                  // inside the hedge
  const OAK = { x: 166, y: 12 };
  const MAZE = { x0: 128, y0: 48, cols: 8, rows: 6, seed: 4471, entryRow: 1 };   // cell pitch 7 x 4 (lane 5 x 3, wall 2 x 1)
  const MZ = { x1: MAZE.x0 + 7 * MAZE.cols + 1, y1: MAZE.y0 + 4 * MAZE.rows };
  const laneX = (i) => MAZE.x0 + 2 + 7 * i, laneY = (j) => MAZE.y0 + 1 + 4 * j;
  const MID_I = 3, MID_J = 2;                                           // the clearing at its heart: cells 3-4 x 2-3
  const inMid = (i, j) => i >= MID_I && i <= MID_I + 1 && j >= MID_J && j <= MID_J + 1;
  const MAZE_MID = { x: laneX(MID_I) + 6, y: laneY(MID_J) + 3 };
  const RING = [];
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; RING.push([RING_C.x + Math.round(6 * Math.cos(a)), RING_C.y + Math.round(3 * Math.sin(a))]); }
  if (new Set(RING.map((c) => c.join(','))).size !== 10) throw new Error('[meadow] the fairy ring has overlapping mushrooms');

  const built = (function build() {
    const K = G.mapkit.grid(MW, MH, ',', 7031);
    const R = K.r;
    // ragged tree border
    for (let x = 0; x < MW; x++) {
      const t = 2 + (R() < 0.6 ? 1 : 0) + (R() < 0.25 ? 1 : 0), b = 2 + (R() < 0.6 ? 1 : 0) + (R() < 0.25 ? 1 : 0);
      for (let y = 0; y < t; y++) K.set(x, y, 'Y');
      for (let y = 0; y < b; y++) K.set(x, MH - 1 - y, 'Y');
    }
    for (let y = 0; y < MH; y++) {
      const l = 2 + (R() < 0.5 ? 1 : 0), r = 2 + (R() < 0.6 ? 1 : 0) + (R() < 0.3 ? 1 : 0);
      for (let x = 0; x < l; x++) K.set(x, y, 'Y');
      for (let x = 0; x < r; x++) K.set(MW - 1 - x, y, 'Y');
    }
    // tall grass along the edges (crow country), bushes, lone trees in the open field
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
      if (K.get(x, y) !== ',') continue;
      const edge = Math.min(y - 3, MH - 4 - y);
      if (edge < 6 && R() < 0.55 - edge * 0.08) K.set(x, y, '"');
      else if (R() < 0.006) K.set(x, y, '%');
    }
    // the pond (south-west), with reeds round it
    K.disc(POND.x, POND.y, 11, 5, '"');
    K.disc(POND.x, POND.y, 9, 4, '~');
    // a reed island in the middle, where the farmer's lamp still burns; a shallow ford (wellies) from the south bank
    K.disc(POND.x, POND.y - 1, 2.6, 1.2, 'r');
    K.rect(POND.x - 1, POND.y + 1, POND.x + 1, POND.y + 4, '≈');
    // the road in from the village, and the cart track on to the rookery and the maze
    for (let x = 0; x <= FARM.x0; x++) for (let y = ROAD.y0; y <= ROAD.y1; y++) K.set(x, y, ':');
    // the farm: fence, dirt, furrows, four gates, crossing paths
    K.rect(FARM.x0, FARM.y0, FARM.x1, FARM.y1, 'd');
    for (let x = FARM.x0; x <= FARM.x1; x++) { K.set(x, FARM.y0, '-'); K.set(x, FARM.y1, '-'); }
    for (let y = FARM.y0; y <= FARM.y1; y++) { K.set(FARM.x0, y, '|'); K.set(FARM.x1, y, '|'); }
    for (let y = ROAD.y0; y <= ROAD.y1; y++) { K.set(FARM.x0, y, 'd'); K.set(FARM.x1, y, 'd'); }
    for (let x = GOURDON.x - 2; x <= GOURDON.x + 3; x++) { K.set(x, FARM.y0, 'd'); K.set(x, FARM.y1, 'd'); }
    for (const y of PY) for (let x = FARM.x0 + 3; x <= FARM.x1 - 3; x++) K.set(x, y, 'f');
    for (let x = FARM.x0; x <= FARM.x1; x++) for (let y = ROAD.y0; y <= ROAD.y1; y++) if (K.get(x, y) === 'd') K.set(x, y, ':');
    for (let y = FARM.y0; y <= FARM.y1; y++) for (let x = GOURDON.x - 1; x <= GOURDON.x + 2; x++) if (K.get(x, y) === 'd') K.set(x, y, ':');
    // the cart track east from the farm, forking north to the rookery and south to the maze
    for (let x = FARM.x1 + 1; x <= 124; x++) for (let y = ROAD.y0; y <= ROAD.y1; y++) K.set(x, y, ':');
    for (let y = ROOKERY.gapY0; y <= ROAD.y1; y++) for (let x = 121; x <= 124; x++) K.set(x, y, ':');
    for (let x = 121; x <= ROOKERY.x0 + 3; x++) for (let y = ROOKERY.gapY0 + 1; y <= ROOKERY.gapY1 - 1; y++) K.set(x, y, ':');
    for (let y = ROAD.y0; y <= laneY(MAZE.entryRow) + 2; y++) for (let x = 121; x <= 124; x++) K.set(x, y, ':');
    for (let x = 121; x <= MAZE.x0 + 1; x++) for (let y = laneY(MAZE.entryRow); y <= laneY(MAZE.entryRow) + 2; y++) K.set(x, y, ':');
    // the fairy ring's clearing (north-west, past the fence)
    K.disc(RING_C.x, RING_C.y, 9, 4.5, ',');
    // the crows' hoard: a dense clump of bushes south of the farm
    K.disc(HOARD.x, HOARD.y, 4.6, 2.3, '%');
    K.set(HOARD.x, HOARD.y, ',');
    // the rookery: a hawthorn hedge round a stubble field and a dead oak, a few hay bales
    K.rect(ROOKERY.x0, ROOKERY.y0, ROOKERY.x1, ROOKERY.y1, 'H');
    K.rect(ARENA.x0, ARENA.y0, ARENA.x1, ARENA.y1, 's');
    for (let y = ROOKERY.gapY0; y <= ROOKERY.gapY1; y++) { K.set(ROOKERY.x0, y, 's'); K.set(ROOKERY.x0 + 1, y, 's'); }
    K.disc(OAK.x, OAK.y + 2, 7, 3, 'b');
    K.disc(OAK.x, OAK.y, 3.5, 1.6, 'O');
    for (const [bx, by] of [[146, 18], [181, 26], [152, 31], [184, 10], [140, 9]]) K.rect(bx, by, bx + 3, by + 1, 'B');
    // the corn maze: a perfect maze from a fixed seed; lanes 3 wide, 2 tall
    K.rect(MAZE.x0, MAZE.y0, MZ.x1, MZ.y1, 'C');
    const Rm = G.mapkit.rng(MAZE.seed), seen = new Set(), stack = [[0, 0]];
    const openCell = (i, j) => K.rect(laneX(i), laneY(j), laneX(i) + 4, laneY(j) + 2, 'm');
    const openWall = (i, j, ni, nj) => {
      if (ni !== i) { const x = MAZE.x0 + 7 * Math.max(i, ni); K.rect(x, laneY(j), x + 1, laneY(j) + 2, 'm'); }
      else { const y = MAZE.y0 + 4 * Math.max(j, nj); K.rect(laneX(i), y, laneX(i) + 4, y, 'm'); }
    };
    seen.add('0,0'); openCell(0, 0);
    while (stack.length) {
      const [i, j] = stack[stack.length - 1];
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [i + dx, j + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < MAZE.cols && b < MAZE.rows && !seen.has(a + ',' + b));
      if (!nb.length) { stack.pop(); continue; }
      const [ni, nj] = nb[Math.floor(Rm() * nb.length)];
      seen.add(ni + ',' + nj); openCell(ni, nj); openWall(i, j, ni, nj); stack.push([ni, nj]);
    }
    K.rect(laneX(MID_I), laneY(MID_J), laneX(MID_I + 1) + 4, laneY(MID_J + 1) + 2, 'm');     // the clearing at its heart
    K.rect(MAZE.x0, laneY(MAZE.entryRow), MAZE.x0 + 1, laneY(MAZE.entryRow) + 2, 'm');   // the way in (west side)
    // dead ends (for the chest and the puffballs): cells with exactly one opening
    const deadEnds = [];
    for (let j = 0; j < MAZE.rows; j++) for (let i = 0; i < MAZE.cols; i++) {
      if (inMid(i, j)) continue;
      let open = 0;
      if (K.get(laneX(i) - 1, laneY(j)) === 'm') open++;
      if (K.get(laneX(i) + 5, laneY(j)) === 'm') open++;
      if (K.get(laneX(i), laneY(j) - 1) === 'm') open++;
      if (K.get(laneX(i), laneY(j) + 3) === 'm') open++;
      if (open === 1) deadEnds.push({ i, j });
    }
    // a few lone trees out in the open grass, away from the farm, the rookery and the maze
    for (let k = 0; k < 26; k++) {
      const x = 4 + Math.floor(R() * (MW - 8)), y = 5 + Math.floor(R() * (MH - 10));
      const nearThings = (x >= FARM.x0 - 4 && x <= FARM.x1 + 4 && y >= FARM.y0 - 3 && y <= FARM.y1 + 3) || x >= ROOKERY.x0 - 6 || (Math.abs(x - RING_C.x) < 12 && Math.abs(y - RING_C.y) < 7) || (y >= ROAD.y0 - 3 && y <= ROAD.y1 + 3);
      if (!nearThings && K.get(x, y) === ',') K.set(x, y, 'Y');
    }
    return { K, deadEnds };
  })();
  const K = built.K;
  const WALK = new Set([',', '"', ':', 'd', 'f', '%', 'r', 's', 'b', 'm', '≈']);   // '≈': the pond's ford (wade)
  const ENTRY = { x: 3, y: 41 };
  // Fail loudly if the generator ever cuts something off: every walkable cell must be reachable from the road.
  {
    const seen = new Set([ENTRY.x + ',' + ENTRY.y]), q = [ENTRY];
    for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = q[i].x + dx, y = q[i].y + dy, k = x + ',' + y;
      if (!seen.has(k) && WALK.has(K.get(x, y))) { seen.add(k); q.push({ x, y }); }
    }
    let lost = 0; K.c.forEach((row, y) => row.forEach((ch, x) => { if (WALK.has(ch) && !seen.has(x + ',' + y)) { lost++; K.set(x, y, 'Y'); } }));
    if (lost > 25) throw new Error('[meadow] the map generator cut off ' + lost + ' walkable cells; a wall was drawn across a way through');
    if (lost) console.log('[meadow] filled ' + lost + ' stray unreachable cells with trees');
  }

  // ======================================================================
  // the plots
  // ======================================================================
  const LOOK = [
    { glyph: '•', color: '#7fae9a', name: 'a planted spore', light: null },
    { glyph: '⌠', color: '#86d8b4', name: 'a glowcap sprout', light: { radius: 1, color: '#4fd1b5', intensity: 0.25, flicker: 0.05 } },
    { glyph: '∩', color: '#8fe8cf', name: 'a button glowcap', light: { radius: 2, color: '#4fd1b5', intensity: 0.42, flicker: 0.05 } },
    { glyph: '♠', color: '#7ff5dc', name: 'a full glowcap', light: { radius: 3.5, color: '#4fd1b5', intensity: 0.78, flicker: 0.06 } },
  ];
  const DUST_LIGHT = { radius: 4, color: '#9f8cff', intensity: 0.92, flicker: 0.07 };
  const DESC = ['A freshly planted spore.', 'A pale new sprout.', 'A small glowcap, about the size of a thumbnail.', 'A fat, fully grown glowcap.'];
  const PLOT_SPR = {};   // one sprite array per glyph (the engine caches silhouettes per array)
  const plotSprite = (g) => PLOT_SPR[g] || (PLOT_SPR[g] = ['(' + g + ')']);

  function refresh(e) {
    const p = plots()[e.pi], st = stageOf(p);
    e.stage = st; e.dusted = !!(p && p.dust);
    if (st < 0) {
      e.glyph = '○'; e.color = '#6e5a40'; e.name = 'an empty plot'; e.desc = 'A patch of soft, dark earth, ready for planting.'; e.light = null;
    } else {
      const L = LOOK[st];
      e.glyph = L.glyph; e.name = L.name + (e.dusted ? ' (dusted)' : '');
      e.color = e.dusted && st >= 2 ? '#c6a8ff' : L.color;
      e.desc = DESC[st] + ' (' + r1(plotOut(e.pi)) + ' fireflies a second)';
      const li = e.dusted && st === 3 ? DUST_LIGHT : L.light;
      e.light = li ? W.light(li) : null;
    }
    e.sprite = plotSprite(e.glyph);
    e._rgb = W.rgb(e.color);
  }

  // plot glyphs (○ • ⌠ ∩ ♠) are used by nothing else in the game (glyph grammar, 11-world-engine.md "Readability")
  G.registerEntityKind('glowplot', {
    layer: 2, remember: true,
    verb: (e) => (e.stage < 0 ? 'plant' : e.stage === 3 ? 'pick' : 'check'),
    defaults: { solid: true, glyph: '○', color: '#6e5a40', name: 'an empty plot', sprite: plotSprite('○'), spriteAnchor: { x: 1, y: 0 }, footprint: true,
      spriteColor: (ch, i, j, e) => (i === 1 ? e.color : '#6a5236') },
    init(e) { refresh(e); },
    onTick(e, dt, z) {
      const st = stageOf(plots()[e.pi]);
      if (st !== e.stage) {
        const was = e.stage; refresh(e);
        if (st === 3 && was === 2) {
          if (!(z.t - (z._capFloatT || -9) < 0.7)) { z._capFloatT = z.t; z.float(e.x, e.y, '+' + r1(plotOut(e.pi)) + '/s', '#7ff5dc', 1.6); }
          W.logOnce('meadow:grown', G.pick(['A glowcap finishes growing.', 'Another cap is fully grown.', 'A glowcap opens all the way and glows bright.']), 'c-ff');
        }
      } else if ((e._descT = (e._descT || 0) + dt) > 1) { e._descT = 0; if (st >= 0) e.desc = DESC[st] + ' (' + r1(plotOut(e.pi)) + ' fireflies a second)'; }
    },
    onBump(e, z) { plotDialog(e, z); },
  });

  function fieldLine() { return 'All your glowcaps together add ' + r1(farmRate()) + ' fireflies a second to the jar.'; }
  function plotDialog(e, z) {
    G.discover('n_glowfarm');
    const P = plots(), p = P[e.pi], st = stageOf(p);
    if (st < 0) {
      if (planted() >= NPLOTS) return;
      const cost = plantCost();
      const first = planted() === 0;
      G.ui.dialog([{ who: 'an empty plot', text: (first
        ? 'A patch of soft, dark earth, raked into a little mound.\n\nIf you pressed a few fireflies into it, you\'d get the feeling the ground would give back more than you put in.'
        : 'More soft, dark earth, ready for another glowcap.') + '\n\nPlant a glowcap: ' + G.fmt(cost) + ' fireflies.' }], [
        { label: 'plant it (' + G.fmt(cost) + ')', cls: G.canAfford(cost) ? 'ffbtn' : 'cant', fn: () => {
          if (!G.spend(cost)) { W.log('You don\'t have ' + G.fmt(cost) + ' fireflies to plant.', 'c-bad'); return; }
          P[e.pi] = { age: 0, dust: false };
          G.addCount('glowcapsPlanted');
          console.log('[meadow] planted plot', e.pi, 'for', cost, '- planted', planted());
          refresh(e); z.float(e.x, e.y, '-' + G.fmt(cost), '#f4d35e', 1);
          W.log(planted() === 1 ? 'You press the fireflies into the earth, and far down, something glows back.' : G.pick(['You press the fireflies into the soil.', 'You tuck the fireflies in and pat the soil flat.', 'You plant another spore.']), 'c-ff');
          G.ui.updateCounter();
        } },
        { label: 'not now', fn: () => {} },
      ]);
      return;
    }
    const out = plotOut(e.pi);
    const lines = [DESC[st].charAt(0).toUpperCase() + DESC[st].slice(1), 'It gives ' + r1(out) + ' fireflies a second' + (st === 3 && fullNeighbours(e.pi) ? ' (it likes its ' + fullNeighbours(e.pi) + ' ' + G.pl(fullNeighbours(e.pi), 'neighbour', 'neighbours') + ')' : '') + (p.dust ? ', and it\'s dusted.' : '.')];
    if (st < 3) { const left = STAGE_AGE[3] - p.age; lines.push('Fully grown in about ' + (left < 60 ? Math.max(5, Math.ceil(left / 5) * 5) + ' seconds.' : Math.ceil(left / 60 * 2) / 2 + ' minutes.')); }
    const gloves = G.hasAbility('forager'), rest = gloves && p.pickT != null ? PICK_REST - (G.state.playTime - p.pickT) : 0;
    if (st === 3 && rest > 0) lines.push('You picked this one a moment ago. It will have another cap ready in about ' + Math.ceil(rest) + ' seconds.');
    lines.push(fieldLine());
    const choices = [];
    if (st === 3 && !(rest > 0)) choices.push({ label: gloves ? 'pick it gently (a glowcap; it stays full)' : 'pick it (a glowcap for the cauldron)', fn: () => {
      const d = data(); d.picked = (d.picked || 0) + 1;
      const two = Math.random() < 0.08;
      G.give('glowcap', two ? 2 : 1);
      if (gloves) {
        p.pickT = G.state.playTime;
        console.log('[meadow] picked plot', e.pi, 'with the gloves (stays full)', two ? '(double)' : '');
        W.log(two ? 'You ease the cap off with the gloves and a second one comes with it. The plot is still full.' : 'You ease the cap off with the gloves. Another one is already showing underneath, and the plot stays full.', 'c-acc');
      } else {
        p.age = PICK_AGE;
        console.log('[meadow] picked plot', e.pi, two ? '(double)' : '');
        W.log(two ? 'You pick the cap and a second one comes up with it, so you get two glowcaps. The plot shrinks back to a button.' : G.pick(['You pick the cap. The plot shrinks back to a button and starts growing again.', 'You pick the cap, and the little stump starts growing again.', 'You pick it gently, and it squeaks.']), 'c-acc');
      }
      refresh(e);
    } });
    if (!p.dust && G.has('mothdust')) choices.push({ label: 'sprinkle moth dust (x2, for good)', cls: 'ffbtn', fn: () => {
      G.take('mothdust'); p.dust = true;
      console.log('[meadow] dusted plot', e.pi);
      refresh(e);
      W.log('You sprinkle the moth dust on it. The glowcap shivers, goes violet at the edges, and glows twice as bright as before.', 'c-ff');
    } });
    else if (!p.dust && st >= 0 && !G.flag('meadowDustHint')) { G.setFlag('meadowDustHint'); lines.push('(The farmer used to dust her caps with something that sparkled. This one hasn\'t been.)'); }
    choices.push({ label: 'leave it be', fn: () => {} });
    G.ui.dialog([{ who: LOOK[st].name, text: lines.join('\n') }], choices);
  }

  // ======================================================================
  // Gourdon
  // ======================================================================
  G.registerPortrait('Gourdon', [
    '        ,v,',
    '      __|_|__',
    '     (  @ @  )',
    '      \\ xxx /',
    '  ~~-==|###|==-~~',
    '       |###|',
    '        | |',
  ].join('\n'));
  const GOURDON_SPR = [' v ', '-☻-', ' ║ '], GOURDON_DAY = [' ^ ', '-☻-', ' ║ '];
  function gourdon(e) {
    G.meet('gourdon'); G.discover('n_gourdon');
    const g = (t) => ({ who: 'Gourdon', text: t });
    const n = planted();
    if (G.flag('dawn') && n >= 6 && !G.flag('gotNoteMi')) {
      // note_mi must still be reachable after dawn
      G.setFlag('gotNoteMi'); G.give('note_mi');
      console.log('[meadow] Gourdon gives note_mi (after dawn)');
      return G.ui.dialog([g('Six glowcaps, and the sun on top. The farmer said to give this to whoever brought the field back.\n\nIt\'s a little paper with a song on it.')]);
    }
    if (G.flag('dawn') && G.flag('rookDead') && !G.flag('gourdonCoatGiven')) {
      G.setFlag('gourdonRookTold'); G.setFlag('gourdonCoatGiven'); G.give('strawcoat');
      console.log('[meadow] Gourdon gives his spare coat (strawcoat, after dawn)');
      return G.ui.dialog([g('With the Rook gone and the sun back, nobody needs to hang on to me any more. Take my spare coat. It\'s stuffed with the best straw I had.')]);
    }
    // the farmer's trousers (js/content/legwear.js): once you have her hat; whatever else he has for you comes first
    if (G.has('strawhat') && (G.flag('metGourdon') || G.flag('dawn')) && !G.flag('gourdonTrousers') && !(n >= 6 && !G.flag('gotNoteMi')) && !(G.flag('rookDead') && !G.flag('gourdonCoatGiven'))) {
      const hat = !G.flag('gourdonHatSeen'); G.setFlag('gourdonHatSeen'); G.setFlag('gourdonTrousers'); G.give('farmtrousers');
      console.log('[meadow] Gourdon gives the farmer\'s trousers');
      return G.ui.dialog([
        g(hat ? 'That\'s her HAT. The farmer\'s hat! Where did you find it? No, don\'t tell me, I can\'t go there anyway. She used to stand so still in it that the crows sat on her arms.' : 'You look just like me in that hat, apart from the legs.'),
        g((hat ? 'You\'d look just like me in it, apart from the legs. ' : '') + 'I can do something about the legs. The farmer hung her second-best trousers on my arm to dry, and then she went to sleep, so they\'re dry.'),
        g('She used to run at the crows in them. She\'d get one, and she\'d be off after the next one before it had finished squawking.')]);
    }
    if (G.flag('dawn') && !G.sky.sunUp()) return G.ui.dialog([g('IT WENT DOWN. I scared it off. I scared the SUN off.'), g('It will be back in the morning, and I\'ll be here, because I\'m on a pole.')]);
    if (G.flag('dawn')) return G.ui.dialog([g('THE SUN. I am scaring it. Is it working? It isn\'t going away.'), g('BOO. Still there. Good, stay there. I will keep an eye on it. I have two, and they are buttons.')]);
    // the Rook's idea in one place (owner and two cold playtesters couldn't connect 'nobody but scarecrows',
    // the still scarecrow and the hat): what he knows, not what to do. Said in the first talk too (owner,
    // 2026-12-07: it used to wait for the third talk's 'ask about the Rook').
    const rookLines = (opener) => [
      g(opener),
      g('She can\'t abide anything that moves. The farmer used to stand out there in her own straw hat, still as a post, and the Rook would sit on her arm like a hen.'),
      g('Then one windy night the hat blew off into the corn, right into the middle of that maze, and the farmer never went in after it. She said the corn had it now.'),
      g('Keep away from her oak. The crows that sit round it shout for her the moment anyone comes near her nest. And mind your hat: the crows took it off the farmer once, and she had to chase them round the field with a rake.'),
    ];
    if (!G.flag('metGourdon')) {
      G.setFlag('metGourdon');
      console.log('[meadow] gourdon: first talk (with the Rook lines)');
      return G.ui.dialog([
        g('HALT. Who goes there? State your business LOUDLY, I have straw in my ears.'),
        g('I\'m Gourdon, scarecrow of this field. I scare crows.\n\n(A crow lands on his hat and settles down.)\n\nWell. I try to.'),
        g('The farmer went to sleep when the sun did. She said, "Mind the field, Gourdon." So I mind it. Look how much I\'m minding it.'),
        g('The plots want planting. You press a few fireflies into the ground and they come back up as glowcaps, and glowcaps make more fireflies. It goes round in a circle. I drew it once.'),
        g('And keep out of the rookery, behind the hedge up in the corner. The Rook lives in the dead oak there. She\'s the biggest crow you ever saw, and she comes down on anything that moves.'),
        ...rookLines('Except me. She comes down on me every night and sits on my hat with her wings folded, and she has never once knocked me over, because I keep very still.'),
      ]);
    }
    if (n >= 6 && !G.flag('gotNoteMi')) {
      G.setFlag('gotNoteMi'); G.give('note_mi');
      console.log('[meadow] Gourdon gives note_mi');
      return G.ui.dialog([
        g('SIX. There are six. I counted on my fingers. I have four fingers, so I counted twice and hoped.'),
        g('The farmer left me a thing. She said, "Give it to whoever brings the field back." It\'s a little paper with a song on it.\n\nI tried to sing it once and the crows left. It was the best day of my life.'),
      ]);
    }
    // the Rook beaten: his news, and his spare coat (Items v2: `strawcoat`, once; saves that heard the news
    // before the coat existed get the coat on their next talk)
    if (G.flag('rookDead') && (!G.flag('gourdonRookTold') || !G.flag('gourdonCoatGiven'))) {
      const news = !G.flag('gourdonRookTold');
      G.setFlag('gourdonRookTold'); G.setFlag('gourdonCoatGiven');
      G.give('strawcoat');
      console.log('[meadow] Gourdon gives his spare coat (strawcoat)');
      const coat = g('I kept a spare coat for windy nights, so she had something to hang on to when she sat on me. I won\'t need it now. Take it. It\'s stuffed with the best straw I had.');
      return G.ui.dialog(news ? [g('You beat the Rook! The crows are sitting on the fence in a row, being polite. I have never seen a polite crow.'), g('I would shake your hand, but my arms are a broom handle. Consider it shaken.'), coat] : [coat]);
    }
    const news = ((G.gossip || {}).gourdon || []).find(([f, t], k) => f() && !G.flag('gourdonNews' + k)), nk = news ? G.gossip.gourdon.indexOf(news) : -1;   // once each, from other content (works-market.js)
    if (news) { G.setFlag('gourdonNews' + nk); return G.ui.dialog([g(news[1])]); }
    const tips = [
      'The glowcaps like company. A full one with four full neighbours glows the brightest. I like company too, but the crows don\'t count.',
      'The moth sells a dust. The farmer used to sprinkle it on the caps and they went all violet and glowed twice as much.',
      'You can pick a fat one for your pot, if you have a pot. It shrinks, then it grows back.',
      'The more caps glow, the more fireflies come to your jar. I couldn\'t tell you how many. I\'m a scarecrow, not an abacus.',
      'Up in the corner past the fence there\'s a circle of little white mushrooms. The farmer never stood in the middle, because she said it was rude. She said it LOUDLY, for me.',
      'The Rook comes down on me every night and sits on my hat. She has never once knocked me over, and that\'s because I keep very still. I\'m very good at it. It\'s the only thing I\'m good at.',
      'The farmer had a hat like mine. She used to stand in the rows in it, quite still, and the crows would come and sit on her arms as if she were me. It blew off in the wind the night she went to sleep. I watched it go away south-east, over the corn. I couldn\'t chase it, because I\'m on a stick.',
      'There are wasps in the hedges. They have never once stung me, because they can\'t tell me from a post. The farmer used to stand still in her hat and let them go by, or wade into the pond, which they won\'t fly over for long.',
      'On summer nights the farmer used to wade out to the little island in the pond and read. She left her lamp out there the night she went to sleep, and it\'s still burning, because it was a very good lamp.',
      'Every harvest she plaited a corn dolly out of the last sheaf and hid it in the maze for luck, as far from the way in as she could walk. ' + (G.has('corndolly') ? 'You found last year\'s, so she\'d be pleased.' : 'Nobody has found last year\'s.'),
    ];
    const all = () => G.ui.dialog(tips.map(g));
    const rookTalk = () => { console.log('[meadow] gourdon: asked about the Rook'); G.ui.dialog(rookLines('The Rook? She comes down on me every night and sits on my hat with her wings folded. She has never once knocked me over, because I keep very still.')); };
    // offered on every later talk until she's beaten (the full field's talk used to drop it)
    const rookOpt = { label: 'ask about the Rook', fn: rookTalk, if: () => !G.flag('rookDead') };
    if (data().fullDone) return G.ui.dialog([g(G.pick(['The whole field is glowing. The farmer would cry. I would cry too, but I\'m stuffed with straw and it would be a mess.', 'Look at it. LOOK at it. I have never minded a field this much.', 'The crows are sitting still. I think they\'re moved.']))], [{ label: 'tell me the farmer\'s tips again', fn: all }, rookOpt, { label: 'bye', fn: () => {} }]);
    if (!G.flag('gourdonTipsTold')) { G.setFlag('gourdonTipsTold'); return all(); }
    if (n === 0) return G.ui.dialog([g('The soil is waiting, and so am I. I\'m good at waiting, because I have no legs.')], [{ label: 'tell me the farmer\'s tips again', fn: all }, rookOpt, { label: 'bye', fn: () => {} }]);
    if (n < 6) return G.ui.dialog([g('There ' + (n === 1 ? 'is one glowcap' : 'are ' + n + ' glowcaps') + ' planted in the field now, and the field is getting its glow back. The farmer said that when six are growing, I should give the traveller the thing. I think she said six.')], [{ label: 'tell me the farmer\'s tips again', fn: all }, rookOpt, { label: 'bye', fn: () => {} }]);
    G.ui.dialog([g('The more caps you grow, the more they glow. The farmer\'s tricks were the moth\'s dust, good neighbours, and that ring of white mushrooms up past the fence. And her hat, for the crows.')],
      [{ label: 'tell me the farmer\'s tips again', fn: all }, rookOpt, { label: 'bye', fn: () => {} }]);
  }

  // ======================================================================
  // the fairy ring
  // ======================================================================
  G.registerEntityKind('ringcap', {
    layer: 1,
    verb: () => null,   // scenery: the ring is a secret you find by standing in it
    defaults: { glyph: '♤', color: '#cfc6ad', solid: false, name: 'a pale mushroom', desc: 'A plain pale mushroom, one of a ring of them.' },
    onStep() { W.logOnce('ringcap', 'You step carefully over a pale mushroom.', 'muted'); },
  });
  function ringGlow(z, n) {
    const caps = z.entities.filter((e) => e.kind === 'ringcap');
    caps.forEach((e, k) => {
      const on = k < n;
      if (on && !e.on) { e.on = true; e.light = W.light({ radius: 1.5, color: '#e8f0ff', intensity: 0.5, flicker: 0.15 }); e.color = '#f0f4ff'; e._rgb = W.rgb(e.color); }
      if (!on && e.on) { e.on = false; e.light = null; e.color = '#cfc6ad'; e._rgb = W.rgb(e.color); }
    });
  }
  // Sunset after the ending (js/content/sky.js; owner, 2026-12-09): the ring glows pink and is the way into the twilight
  // glade (js/content/twilight.js). Standing in the middle for two ticks takes you through. The song above waits for
  // another time of day. Coming back lands you at the meadow entry `ring`, beside the middle, not on it.
  const DUSK = { color: '#d02c90', light: { radius: 1.5, color: '#ff60b8', intensity: 0.3, flicker: 0.1 } };
  function ringDusk(z, on) {
    for (const e of z.entities.filter((c) => c.kind === 'ringcap')) {
      if (on) { e.on = true; e.dusk = true; e.light = W.light(DUSK.light); e.color = DUSK.color; e._rgb = W.rgb(e.color); }
      else if (e.dusk) { e.dusk = false; e.on = false; e.light = null; e.color = '#cfc6ad'; e._rgb = W.rgb(e.color); }
    }
    if (!on) ringGlow(z, z.data.ringDone ? 10 : 0);
  }
  function ringTick(z) {
    const p = z.player, here = p.x === RING_C.x && p.y === RING_C.y;
    if (man(p, RING_C) <= W.S(6)) G.discover('n_fairyring');
    const dusk = G.sky.portalOpen();
    if (dusk !== !!z.ringDusk) {
      z.ringDusk = dusk; z.ringT = 0; z.portalT = 0; ringDusk(z, dusk);
      console.log('[meadow] fairy ring', dusk ? 'open: sunset' : 'closed');
      if (dusk) W.log('The mushrooms in the fairy ring are glowing pink.', 'muted');
    }
    if (dusk) {
      if (!here) { z.portalT = 0; return; }
      z.portalT = (z.portalT || 0) + 1;
      if (z.portalT === 1) W.log('You stand in the middle of the pink ring, and the ground goes soft under your feet.', 'muted');
      if (z.portalT >= 2) {
        z.portalT = 0;
        const to = G.data.zones.twilight.entries.ring;
        console.log('[meadow] through the fairy ring to the twilight glade at', G.sky.clockText());
        G.ringFx.through();
        W.goto('twilight', to.x, to.y);
      }
      return;
    }
    if (z.data.ringDone) { if (here) W.logOnce('ringdone', 'The ring stays dark, because the fairies have already sung for you.', 'muted'); return; }
    if (!here) { if (z.ringT) { z.ringT = 0; ringGlow(z, 0); W.log('You step out, and the ring goes dark again.', 'muted'); } return; }
    z.ringT = (z.ringT || 0) + 1;
    ringGlow(z, z.ringT);
    if (z.ringT === 1) W.log('You stand in the middle of the ring, and one of the mushrooms lights up.', 'muted');
    if (z.ringT === 5) W.log('Five of them are glowing now, and you can hear tiny footsteps.', 'muted');
    if (z.ringT >= 10) {
      z.data.ringDone = true; z.ringT = 0; G.give('thimble');
      console.log('[meadow] fairy ring done');
      G.findSecret('meadow_ring');
      G.ui.dialog([
        { who: '', text: 'All ten mushrooms are glowing, and tiny voices start to sing.\n\nIt\'s the worst song you\'ve ever heard. Nobody is in tune and somebody is making up the words, but they mean every word of it.' },
        { who: '', text: 'When it ends there\'s a patter of tiny applause, and something small lands on your head.\n\nIt\'s a thimble. You think it was meant as a hat.' },
      ]);
    }
  }

  // ======================================================================
  // the Rook's controller: the bird in the sky, her shadow, the stoop, the perch
  // ======================================================================
  const inArena = (p) => p.x >= ARENA.x0 && p.x <= ARENA.x1 && p.y >= ARENA.y0 && p.y <= ARENA.y1;
  const phaseOf = (hp) => (hp / ROOK_HP <= 0.3 ? 2 : hp / ROOK_HP <= 0.6 ? 1 : 0);
  const fitsAt = (z, sprite, anchor, x, y, self) => W.spriteCells({ x, y, sprite, spriteAnchor: anchor }).every((c) => z.inside(c.x, c.y) && !z.tileSolid(c.x, c.y) && !(c.x === z.player.x && c.y === z.player.y) && !z.entityAt(c.x, c.y, (q) => q.solid && q !== self));
  function rookSpot(z, sprite, anchor, cx, cy, maxR) {
    for (let r = 0; r <= maxR; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (fitsAt(z, sprite, anchor, cx + dx, cy + dy)) return { x: cx + dx, y: cy + dy };
    }
    return null;
  }
  function setBrain(b, sprite, anchor, x, y) { b.sprite = sprite; b.spriteAnchor = anchor; b.x = x; b.y = y; b.hidden = false; }
  function rookAloft(b, z, t) {
    b.st = 'aloft'; b.t = t != null ? t : G.rand(...ROOK.aloft[b.phase]);
    b.ang = Math.random() * Math.PI * 2;
    setBrain(b, R_ALOFT, R_ALOFT_A, z.player.x, z.player.y - 8);
  }
  // pose: 'mantle' | 'perchL' | 'perchR' (on your arm) | 'restL' | 'restR' (on the old scarecrow's arm)
  function rookManifest(b, z, pose, x, y) {
    const left = pose === 'perchL' || pose === 'restL';
    const sprite = pose === 'mantle' ? R_MANTLE : left ? R_PERCH_L : R_PERCH_R;
    const anchor = pose === 'mantle' ? R_MANTLE_A : left ? R_PERCH_LA : R_PERCH_RA;
    const e = z.spawn({ kind: 'enemy', enemy: 'rook', id: 'rook', x, y, sprite, spriteAnchor: anchor });
    if (!e) throw new Error('[meadow] could not spawn the Rook at ' + x + ',' + y);
    e.hp = b.hp; e.engaged = true;
    e.pose = pose === 'mantle' ? 'mantle' : pose.startsWith('rest') ? 'rest' : 'perch';
    e.def = e.pose === 'mantle' ? 0 : ROOK.perchDef;
    e.helpless = e.pose === 'mantle' ? null : e.pose === 'rest' ? 'resting' : 'perched';   // the felling axe (`woodsman`) reads it
    b.hidden = true;
    return e;
  }
  function rookTakeoff(b, z, how) {
    const body = rookBody(z);
    if (body) { b.hp = body.hp; z.remove(body); }
    if (how === 'startled') W.log('You move, and the Rook leaps off your arm with a screech.', 'c-bad');
    else if (how === 'flash') W.log('The flash startles the Rook off your arm.', 'c-bad');
    else if (how === 'perch') W.logOnce('rook:perchend', 'The Rook flaps off your arm, back up into the dark.', 'muted');
    else if (how === 'restflash') W.log('The flash startles the Rook off the old scarecrow.', 'muted');
    else if (how === 'flush') W.log('The Rook sees you coming and flaps up off the old scarecrow.', 'muted');
    else if (how === 'rest') W.logOnce('rook:restend', 'The Rook stretches her wings and goes back up off the old scarecrow.', 'muted');
    else if (how === 'wake') W.log('The Rook shakes the spores out of her feathers and goes back up into the dark.', 'muted');
    else if (how !== 'resthit') W.logOnce('rook:up', 'The Rook beats her wings and goes back up into the dark.', 'muted');
    // phase 3: straight back down after a perch or a drowsy spell
    rookAloft(b, z, b.phase >= 2 && (how === 'perch' || how === 'startled' || how === 'flash' || how === 'wake') ? 0.9 : null);
  }
  // her mantled landing sets off any rookery puffball near her (it swells, and bursts 0.9 s later)
  function rookPuffsNear(z, body) {
    const own = W.spriteCells(body), r = W.S(ROOK.puffNear);
    for (const e of z.entities) {
      if (e.kind !== 'enemy' || e.enemy !== 'puffball' || !e.arena || e.dead || e.st) continue;
      if (!own.some((c) => Math.max(Math.abs(c.x - e.x), Math.abs(c.y - e.y)) <= r)) continue;
      W.hint('She lands so hard beside a puffball that it swells up.', 'rook:puffswell');
      puffSwell(e, z, 0.9);
    }
  }
  // a rookery puffball burst over her (puffBurst calls this): wings down, no buffet, can't take off, def 0
  function rookSpores(z, body) {
    const b = rookBrain(z); if (!b || body.dead) return;
    if (b.st === 'drowsy') { b.t = Math.max(b.t, ROOK.drowsy); return; }
    if (body.pose === 'mantle') { body.sprite = R_DROWSY; body.spriteAnchor = R_DROWSY_A; }   // fits inside the mantle's cells
    body.pose = 'drowsy'; body.def = 0; body.helpless = 'drowsy';
    b.st = 'drowsy'; b.t = ROOK.drowsy;
    b.drowsies = (b.drowsies || 0) + 1; G.addCount('rookDrowsy');
    if (b.drowsies === 1) W.hint('The puffball bursts all over the Rook. Her eyes close and her wings droop into the stubble.');
    else W.log('The spores get the Rook, and her wings droop.', 'c-good');
    console.log('[meadow] rook drowsy (' + b.drowsies + ') hp', body.hp);
  }
  // the demonstration: she glides to the old scarecrow and sits on its arm, the side nearer you if both fit
  function rookRest(b, z) {
    const sc = z.find('rook_oldcrow');
    // taken by day in the post-game before she was beaten (oldcrowFree): she has nowhere to rest, so she stoops
    if (!sc && data().oldcrowTaken) return false;
    if (!sc) throw new Error('[meadow] the old scarecrow rook_oldcrow is missing from the rookery');
    const L = fitsAt(z, R_PERCH_L, R_PERCH_LA, sc.x - 2, sc.y), R = fitsAt(z, R_PERCH_R, R_PERCH_RA, sc.x + 2, sc.y);
    if (!L && !R) { console.log('[meadow] rook: no room on the old scarecrow (player at ' + z.player.x + ',' + z.player.y + '), she stoops instead'); return false; }
    const useL = L && (!R || z.player.x < sc.x);
    rookManifest(b, z, useL ? 'restL' : 'restR', useL ? sc.x - 2 : sc.x + 2, sc.y);
    b.st = 'rest'; b.t = ROOK.rest; b.restHit = false; b.sinceRest = 0;
    b.rests = (b.rests || 0) + 1; G.addCount('rookRested');
    W.hint('The Rook glides down, folds her wings and settles on the old scarecrow\'s arm.');
    console.log('[meadow] rook rests on the old scarecrow (' + b.rests + ')');
    return true;
  }
  // the rookery's puffballs grow back ROOK.puffRegrow s after bursting, on clear ground
  // (counted in dt, which the hourglass slows, not z.t: gone[id] is the seconds it has been gone)
  function rookPuffRegrow(b, z, dt) {
    const gone = b.puffGone || (b.puffGone = {});
    for (const spec of ROOK_PUFFS) {
      if (z.entities.some((e) => e.id === spec.id && !e.dead)) { delete gone[spec.id]; continue; }
      if (gone[spec.id] == null) { gone[spec.id] = 0; continue; }
      gone[spec.id] += dt;
      if (gone[spec.id] < ROOK.puffRegrow || !fitsAt(z, PUFF, LOOKS.puffball.spriteAnchor, spec.x, spec.y)) continue;
      if (!z.spawn(Object.assign({}, spec))) throw new Error('[meadow] could not regrow ' + spec.id);
      delete gone[spec.id];
      console.log('[meadow] ' + spec.id + ' grew back');
    }
  }
  const lookoutsUp = (z) => { const b = rookBrain(z); return !!b && b.st !== 'roost' && b.phase >= 1; };
  function rookPhase(b, z) {
    const ph = phaseOf(b.hp);
    if (ph <= b.phase) return;
    b.phase = ph;
    if (ph === 1) { W.log('The Rook circles low over the hay, and she has a stone in each foot.', 'c-bad'); console.log('[meadow] rook phase 2'); }
    if (ph === 2) {
      W.log('The Rook calls out, and crows come over the hedge from every side of the field.', 'c-bad');
      console.log('[meadow] rook phase 3');
      const spots = [[ARENA.x0 + 4, ARENA.y0 + 3], [ARENA.x1 - 4, ARENA.y0 + 3], [ARENA.x0 + 4, ARENA.y1 - 2], [ARENA.x1 - 4, ARENA.y1 - 2]];
      spots.forEach(([x, y], k) => {
        const c = K.nearest(x, y, (ch, X, Y) => ch === 's' && ch === K.get(X - 1, Y) && !z.blocked(X, Y) && !z.blocked(X - 1, Y) && man({ x: X, y: Y }, z.player) > 3);
        // the first of them is the hat crow (hatThiefAI): it goes for the straw hat on your head
        const cr = z.spawn({ kind: 'enemy', enemy: 'crow', id: 'rook_mob_' + k, x: c.x, y: c.y, mob: true, hatThief: k === 0, drops: ADD_CROW_DROPS });
        if (!cr) throw new Error('[meadow] no room for the Rook\'s crow ' + k);
        cr.engaged = true;
      });
      if (G.state.equip.head === 'strawhat') W.log('One of the crows has straw in its wings, and it is looking at your hat.', 'c-bad');
    }
  }
  function rookStoop(b, z) {
    b.st = 'shadow'; b.t = b.quickShadow ? ROOK.lookoutShadow : ROOK.shadow[b.phase];
    b.quickShadow = false;
    setBrain(b, R_SHADOW, { x: 3, y: 1 }, z.player.x, z.player.y);
    W.logOnce('rook:shadow', 'Her shadow comes over you.', 'c-bad');
    const n = ROOK.stones[b.phase];
    // a stone is a falling lob (W.lob: its landing shadow grows under it, the stone drawn coming down): a fall from
    // above (`falls`: the umbrella halves it) and a hazard (no block)
    const stone = (cx, cy, secs) => {
      const cells = [];
      for (let dy = 0; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (z.inside(cx + dx, cy + dy) && !z.tileSolid(cx + dx, cy + dy)) cells.push({ x: cx + dx, y: cy + dy });
      if (!cells.length) return;
      W.lob(z, { x: cx, y: cy - 6 }, { x: cx, y: cy }, secs, { cells, damage: ROOK.stone, falls: true, hazard: true, name: 'a falling stone',
        glyph: '0', color: '#c0b090', shadowColor: '#3a3428', tag: 'rookstone',   // '0' = a stone (as the hills' standing stones); 'o' is a puffball here
        onLand(zz, cs, hitYou) {
          zz.float(cs[0].x + 1, cs[0].y, 'THUD', '#c0b090', 0.7);
          // a stone on your head while her landing is locked makes you flinch, and she sees it (counts as moving)
          if (hitYou && rookBrain(zz) === b && b.st === 'lock') {
            trackMove(zz).t = zz.t;
            W.log('The stone makes you flinch, and she sees you move.', 'c-bad');
            console.log('[meadow] rook: a stone made the player flinch during the lock');
          }
        } });
    };
    for (let k = 0; k < n; k++) {
      const cx = k === 0 ? z.player.x : z.player.x + Math.round(G.rand(-W.S(4), W.S(4))), cy = k === 0 ? z.player.y : z.player.y + Math.round(G.rand(-W.S(2), W.S(2)));
      if (k === 0) W.logOnce('rook:stone', 'She lets go of a stone right over you.', 'c-bad');
      stone(cx, cy, ROOK.stoneT);
    }
    // from 60%: one more on the cell where she last sat on you, landing just after her landing locks, so
    // standing there through the lock means a stone on your head and a flinch (no perch)
    if (b.phase >= 1 && b.lastPerch) {
      W.logOnce('rook:perchstone', 'She drops a stone on the spot where she last sat on you.', 'c-bad');
      stone(b.lastPerch.x, b.lastPerch.y, b.t + ROOK.perchStoneLate);
    }
  }
  // The lock shows in her shadow (52 section 4.3 point 1; was red squares): the shadow stops drifting and darkens over the
  // lock time (H3 'shadow'), with KRAAK. From 60% her talons show in the middle of it: this landing grabs.
  function rookLock(b, z, delay) {
    b.st = 'lock'; b.t = delay || ROOK.lock[b.phase]; b.lockT0 = z.t; b.hidden = true; b.flashLock = !!b.nestCall; b.nestCall = false;
    const cx = z.player.x, cy = z.player.y, cells = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++) if (z.inside(cx + dx, cy + dy) && !z.tileSolid(cx + dx, cy + dy)) cells.push({ x: cx + dx, y: cy + dy });
    b.lockAt = { x: cx, y: cy };
    z.float(cx, cy - 2, 'KRAAK', '#c8c8e8', Math.min(0.9, b.t + 0.2));
    const perchy = !b.flashLock && G.hasAbility('scarecrow') && stillFor(z) >= 0.3;   // a still scarecrow gets a perch, not talons
    if (b.phase >= 1 && !perchy) z.float(cx, cy + 1, '\\|/', '#e0c870', b.t, true);   // her talons, open: this landing grabs
    W.logOnce('rook:lock', 'KRAAK. Her shadow stops moving and goes dark: she is coming down.', 'c-bad');
    z.telegraph(cells, b.t, (cs) => { if (rookBrain(z) === b && b.st === 'lock') rookLand(b, z, cs); }, '#1a1626', { style: 'shadow', tag: 'rooklock' });
  }
  function rookLand(b, z, cells) {
    const p = z.player, inArea = cells.some((c) => c.x === p.x && c.y === p.y);
    const still = trackMove(z).t <= b.lockT0;
    b.stoops = (b.stoops || 0) + 1; b.sinceRest = (b.sinceRest || 0) + 1;
    if (inArea && still && !b.flashLock && G.hasAbility('scarecrow')) {
      // she takes you for a scarecrow and sits on your arm, wings folded
      const left = fitsAt(z, R_PERCH_L, R_PERCH_LA, p.x - 1, p.y), right = fitsAt(z, R_PERCH_R, R_PERCH_RA, p.x + 1, p.y);
      if (left || right) {
        const useL = left && (!right || Math.random() < 0.5);
        rookManifest(b, z, useL ? 'perchL' : 'perchR', useL ? p.x - 1 : p.x + 1, p.y);
        b.st = 'perch'; b.t = ROOK.perch[b.phase]; b.peckT = ROOK.peckFirst; b.perchT0 = z.t; b.lastPerch = { x: p.x, y: p.y };
        b.perches = (b.perches || 0) + 1; G.addCount('rookPerched');
        W.log(b.perches === 1 ? 'The Rook comes down, takes you for a scarecrow and settles on your arm with her wings folded. She starts pecking at the hat.' : 'The Rook lands on your arm again, wings folded.', 'c-good');
        console.log('[meadow] rook perched (' + b.perches + ') hp', b.hp);
        return;
      }
      W.log('There\'s no room beside you for her to sit, so she comes down hard instead.', 'c-bad');
      console.log('[meadow] rook wanted to perch but had no room beside the player at', p.x + ',' + p.y);
    }
    if (inArea) {
      hurt(ROOK.strike, 'the Rook');
      if (b.phase >= 1 && rookCarry(b, z)) return;
      const n = Math.min(ROOK.snatchMax, Math.floor(G.ff() * ROOK.snatch));
      const took = n > 0 && G.spend(n);
      if (took) { data().rookStolen = (data().rookStolen || 0) + n; z.float(p.x, p.y - 1, '-' + n + ' ff', '#f4d35e', 1.1); G.ui.updateCounter(); }
      b.strikes = (b.strikes || 0) + 1;
      (b.strikes === 1 ? W.hint : W.log)(b.strikes === 1 ? 'She hits you like a sack of coal' + (took ? ' and snatches a beakful of fireflies out of the jar' : '') + '. Gourdon says she has never once knocked him over.'
        : b.strikes === 2 || b.strikes % 4 === 0 ? 'The Rook knocks you flat' + (took ? ', snatches a beakful of fireflies out of the jar' : '') + ' and is back in the air before you\'re up. She has never done that to Gourdon.' : 'The Rook comes down on you hard.', b.strikes === 1 ? undefined : 'c-bad');
      const s = rookSpot(z, R_MANTLE, R_MANTLE_A, b.lockAt.x, b.lockAt.y - 2, W.S(3));
      if (s) { rookManifest(b, z, 'mantle', s.x, s.y); b.st = 'down'; b.t = 0.6; }   // gone again before a puffball could burst: no rookPuffsNear
      else rookAloft(b, z);
      return;
    }
    const s = rookSpot(z, R_MANTLE, R_MANTLE_A, b.lockAt.x, b.lockAt.y, W.S(3));
    if (!s) { rookAloft(b, z); return; }
    rookPuffsNear(z, rookManifest(b, z, 'mantle', s.x, s.y));
    b.st = 'down'; b.t = ROOK.mantle; b.buffetIn = ROOK.buffetAt;
    W.logOnce('rook:miss', 'The Rook hits the stubble where you were and holds her wings up round her like a wall.', 'muted');
  }
  // From 60%: a strike that lands grabs you and carries you off (52 section 4.3 point 2). She flies you ROOK.carry scale-1
  // cells toward the nearest hedge, or to a whole puffball if one is nearer, and drops you there. The engine moves you
  // (W.grab carryTo) and slips you out early with `slippery`; the brain is drawn over you while she carries you. Returns
  // false (she strikes as in phase 1) only if there is nowhere to take you.
  function rookCarry(b, z) {
    const p = z.player, reach = W.S(ROOK.carry);
    const standable = (x, y) => inArena({ x, y }) && !z.blocked(x, y);
    let best = null;
    for (let y = ARENA.y0; y <= ARENA.y1; y++) for (let x = ARENA.x0; x <= ARENA.x1; x++) {
      if (!standable(x, y)) continue;
      const d = Math.max(Math.abs(x - p.x), Math.abs(y - p.y) * 2);
      if (d > reach * 1.3 || d < W.S(3)) continue;
      const hedge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => K.get(x + dx, y + dy) === 'H');
      const puff = !hedge && z.entities.find((q) => q.enemy === 'puffball' && q.arena && !q.dead && !q.st && Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) <= 2 && !(q.x === x && q.y === y));
      if (!hedge && !puff) continue;
      // a puffball wins over a hedge at the same distance; otherwise the nearest
      const v = d - (puff ? 3 : 0);
      if (!best || v < best.v) best = { x, y, v, kind: puff ? 'puff' : 'hedge', puff };
    }
    if (!best) { console.log('[meadow] rook: nowhere to carry the player from', p.x + ',' + p.y); return false; }
    const n = Math.min(ROOK.snatchMax, Math.floor(G.ff() * ROOK.snatch));
    if (n > 0 && G.spend(n)) { data().rookStolen = (data().rookStolen || 0) + n; z.float(p.x, p.y - 1, '-' + n + ' ff', '#f4d35e', 1.1); G.ui.updateCounter(); }
    b.st = 'carry'; b.carries = (b.carries || 0) + 1; G.addCount('rookCarried');
    setBrain(b, R_ALOFT, R_ALOFT_A, p.x, p.y - 1);
    if (b.carries === 1) W.log('The Rook grabs you in her feet and lifts you off the stubble.', 'c-bad');
    console.log('[meadow] rook carries the player from', p.x + ',' + p.y, 'to the', best.kind, 'at', best.x + ',' + best.y);
    const dest = best;
    W.grab(b, { hold: 3, attack: 'none', carryTo: { x: dest.x, y: dest.y }, name: 'the Rook', breakPresses: 99,
      onEnd: (zz, why) => rookDrop(b, zz, why, dest) });
    return true;
  }
  function rookDrop(b, z, why, dest) {
    if (rookBrain(z) !== b || b.st !== 'carry') return;
    const p = z.player;
    if (why === 'slipped') W.log('You slip out of her feet and drop into the stubble.', 'c-good');
    else if (why === 'carried' || why === 'time') {
      const hedge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => K.get(p.x + dx, p.y + dy) === 'H');
      // (being carried in counts as moving, so it may already be swelling: it goes off now either way)
      const puff = dest.kind === 'puff' && dest.puff && !dest.puff.dead && !dest.puff.burst && Math.max(Math.abs(dest.puff.x - p.x), Math.abs(dest.puff.y - p.y)) <= 3 ? dest.puff : null;
      if (puff) {
        W.log('She lets go of you right on top of a puffball.', 'c-bad');
        puffBurst(puff, z, puffCells(puff));
      } else if (hedge) {
        W.log(G.count('rookCarried') === 1 ? 'She drops you into the hawthorn hedge, and the thorns hang on to you.' : 'She drops you in the hawthorn again.', 'c-bad');
        hurt(ROOK.thorns, 'the hawthorn', true);
        W.grab(null, { hold: ROOK.thornHold, attack: 'any', name: 'the hawthorn' });
      }
    }
    rookAloft(b, z);
  }
  // mantled on the ground, she beats her wings at anyone who comes close: a ring 2 cells round her body
  function rookBuffet(b, z, body) {
    const own = W.spriteCells(body), ownK = new Set(own.map((c) => c.x + ',' + c.y)), ring = new Map();
    for (const c of own) for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = c.x + dx, y = c.y + dy, k = x + ',' + y;
      if (!ownK.has(k) && z.inside(x, y) && !z.tileSolid(x, y)) ring.set(k, { x, y });
    }
    const cells = [...ring.values()];
    if (!cells.some((c) => man(c, z.player) <= 2)) return;   // nobody close enough to bother with
    W.logOnce('rook:buffet', 'She hunches behind her wings, ready to beat them at you.', 'c-bad');
    z.telegraph(cells, ROOK.buffetT, (cs) => {
      if (rookBody(z) !== body || body.dead || body.pose !== 'mantle') return;   // spores got her first: no buffet
      z.float(body.x, body.y - 2, 'WHUMP', '#c8c8e8', 0.6);
      if (cs.some((c) => c.x === z.player.x && c.y === z.player.y)) hurt(ROOK.buffet, 'the Rook\'s wings');
    }, '#b8b8e0');
  }
  function rookReset(b, z) {
    const body = rookBody(z); if (body) z.remove(body);
    for (const c of z.entities.slice()) if (c.kind === 'enemy' && c.mob) z.remove(c);
    z.telegraphs.length = 0;
    W.returnStolen('the Rook reset');   // the hat crow's hat (the engine also gives it back on leaving the zone)
    b.st = 'roost'; b.hp = ROOK_HP; b.phase = 0; b.outT = 0;
    b.sinceRest = 0; b.lastPerch = null; b.quickShadow = false; b.restHit = false;
    // nothing comes back for free, and nothing stays gone: the lookouts and the puffballs return with her
    for (const spec of ROOK_LOOKOUTS.concat(ROOK_PUFFS)) {
      if (z.entities.some((e) => e.id === spec.id && !e.dead)) continue;
      if (!z.spawn(Object.assign({}, spec))) throw new Error('[meadow] could not restore ' + spec.id + ' on the Rook\'s reset');
    }
    b.puffGone = {};
    setBrain(b, R_ROOST, R_ROOST_A, OAK.x, OAK.y - 2);
    W.log('Behind you, the Rook goes back to her oak to mend her feathers.', 'muted');
    console.log('[meadow] the player left the rookery; the Rook reset to full hp');
  }
  G.registerEntityKind('rookbrain', {
    layer: 1,
    // nightOnly: by day the post-game removes her (no loot lying about: the nest appears by day instead)
    defaults: { nightOnly: true, dayDrops: [], solid: false, glyph: ' ', color: ROOK_COL.body, name: 'the Rook', verb: null,
      desc: 'A huge black bird, high up.', sprite: R_ROOST, spriteAnchor: R_ROOST_A, spriteAlways: true,
      spriteColor: (ch, i, j, e) => (e.st === 'shadow' ? '#5a5a7a' : ch === '°' ? ROOK_COL.eye : ch === 'v' ? ROOK_COL.beak : ROOK_COL.sky) },
    init(e) {
      if (G.flag('rookDead')) return false;
      e.st = 'roost'; e.hp = ROOK_HP; e.phase = 0; e.t = 0; e.outT = 0;
    },
    onTick(b, dt, z) {
      const p = z.player;
      trackMove(z);
      rookPuffRegrow(b, z, dt);
      if (b.st === 'roost') {
        if (!inArena(p)) return;
        b.t0 = z.t; b.phase = 0;
        G.meet('rook'); G.discover('n_rook'); G.discover('n_rookery');
        W.log('Something big drops out of the dead oak and goes up into the dark. A shadow as wide as a cart sweeps over the stubble.', 'c-bad');
        console.log('[meadow] the Rook is up (scarecrow:', G.hasAbility('scarecrow') + ')');
        for (const c of z.entities) if (c.kind === 'enemy' && c.enemy === 'crow' && c.id.startsWith('rook_crow')) c.engaged = true;
        rookAloft(b, z, 2.2);
        return;
      }
      if (inArena(p) || rookBody(z)) z.combatT = Math.max(z.combatT, 1);   // no regen while she hunts you
      if (!inArena(p)) { if ((b.outT += dt) >= ROOK.leave) { rookReset(b, z); return; } } else b.outT = 0;
      const body = rookBody(z);
      if (body) b.hp = body.hp;
      rookPhase(b, z);
      if (b.st === 'aloft') {
        // circling high over you
        b.ang += dt * 0.9;
        b.x = Math.max(9, Math.min(MW - 10, Math.round(p.x + Math.cos(b.ang) * W.S(7))));
        b.y = Math.max(2, Math.min(MH - 3, Math.round(p.y + Math.sin(b.ang) * W.S(2.5)) - 2));
        if ((b.t -= dt) <= 0) {
          if (!inArena(p)) b.t = 0.4;   // she only comes down over the rookery
          else if (!(b.phase === 0 && (b.sinceRest || 0) >= ROOK.restEvery && rookRest(b, z))) rookStoop(b, z);
        }
        return;
      }
      if (b.st === 'rest') {
        if (!body) { rookAloft(b, z); return; }
        if (b.restHit) { rookTakeoff(b, z, 'resthit'); return; }
        const near = W.spriteCells(body).some((c) => Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y)) <= W.S(ROOK.restFlush));
        if (near && stillFor(z) < 0.3) { rookTakeoff(b, z, 'flush'); return; }
        if ((b.t -= dt) <= 0) rookTakeoff(b, z, 'rest');
        return;
      }
      if (b.st === 'drowsy') {
        if (!body) { rookAloft(b, z); return; }
        if ((b.t -= dt) <= 0) rookTakeoff(b, z, 'wake');
        return;
      }
      if (b.st === 'shadow') {
        if (!inArena(p)) { rookAloft(b, z, 1); return; }
        b.x = p.x; b.y = p.y; if ((b.t -= dt) <= 0) rookLock(b, z); return;
      }
      if (b.st === 'lock') return;   // the telegraph lands her
      if (b.st === 'carry') {   // drawn over you while she carries you (W.grab moves you; rookDrop ends it)
        setBrain(b, R_ALOFT, R_ALOFT_A, p.x, p.y - 1);
        if (!W.status.has('held')) rookAloft(b, z);
        return;
      }
      if (b.st === 'down') {
        if (body && b.buffetIn > 0 && (b.buffetIn -= dt) <= 0) rookBuffet(b, z, body);
        if ((b.t -= dt) <= 0) rookTakeoff(b, z, 'miss');
        return;
      }
      if (b.st === 'perch') {
        if (!body) { rookAloft(b, z); return; }
        if (trackMove(z).t > b.perchT0) { rookTakeoff(b, z, 'startled'); return; }
        if ((b.peckT -= dt) <= 0) { b.peckT = ROOK.peckEvery; z.float(body.x, body.y - 2, 'peck', '#c0b070', 0.5); hurt(ROOK.peck, 'the Rook\'s beak'); }
        if ((b.t -= dt) <= 0) rookTakeoff(b, z, 'perch');
      }
    },
  });
  // wasps: a flash within NEST_WAKE of a nest wakes it; a swarm in the flash burns (6 + 2 x your light) and scatters
  G.on('flash', (z) => {
    if (!z || z.id !== ZID) return;
    const p = z.player;
    for (const n of z.entities.filter((q) => q.kind === 'waspnest' && !q.dead)) if (W.screenDist(n.x - p.x, n.y - p.y) <= W.screenDist(W.S(NEST_WAKE), 0)) wakeNest(n, z, 'flash');
    for (const e of z.entities.filter((q) => q.enemy === 'wasps' && !q.dead && q.st !== 'home')) {
      if (!swarmBox(e.x, e.y).some((c) => W.inFlash(c.x, c.y, z))) continue;
      const n = SWARM.burn + SWARM.burnPerLight * (G.stats().light || 0);
      W.damageEnemy(e, n, { src: 'flash', pierce: true });
      if (e.dead) { W.log('The flash burns the wasps out of the air.', 'c-good'); continue; }
      e.st = 'scatter'; e.scatterT = SWARM.scatter;
      e.scatterTo = { x: e.x + (e.x >= p.x ? 1 : -1) * W.S(4), y: e.y + (e.y >= p.y ? 1 : -1) * W.S(1) };   // a few cells off, then back at you
      W.logOnce('wasps:flash', 'The flash scorches the swarm, and the wasps scatter for a moment.', 'c-good');
    }
  });
  G.on('flash', (z) => {
    if (!z || z.id !== ZID) return;
    const b = rookBrain(z); if (!b || b.st === 'roost') return;
    if ((b.st === 'aloft' || b.st === 'shadow') && inArena(z.player)) {
      // the wrong tool: anything that flashes is the shiniest thing in the field. She is up in the sky
      // watching you, so this one needs no cell check: a ring, a pinhole or a beam pointed anywhere all show.
      W.logOnce('rook:flash', 'The flash bounces off her feathers, and she drops out of the sky straight at you.', 'c-bad');
      b.nestCall = true; rookLock(b, z, 0.5);   // a flash-called landing is never a perch (rookLock reads nestCall)
      return;
    }
    // on the ground, only a flash that reaches her startles her (W.inFlash: a funnel's beam pointed away doesn't)
    const body = rookBody(z);
    if (!body || !W.spriteCells(body).some((c) => W.inFlash(c.x, c.y, z))) return;
    if (b.st === 'perch') rookTakeoff(b, z, 'flash');
    if (b.st === 'rest') rookTakeoff(b, z, 'restflash');
  });

  // ======================================================================
  // entities
  // ======================================================================
  const used = new Set();
  const ROOK_PUFFS = [], ROOK_LOOKOUTS = [];                                   // the rookery puffballs' specs (rookPuffRegrow)
  const ADD_CROW_DROPS = { fireflies: [11, 15] };          // crows in the Rook's fight are adds: a tenth of a field crow
  const reserve = (x, y) => used.add(x + ',' + y);
  const bodyAt = (x, y, spec) => (spec.sprite ? W.spriteCells({ x, y, sprite: spec.sprite, spriteAnchor: spec.spriteAnchor }) : [{ x, y }]);
  const LOOKS = { crow: { sprite: CROW_L, spriteAnchor: CROW_AL }, puffball: { sprite: PUFF, spriteAnchor: { x: 1, y: 0 } } };
  const ents = [];
  // snap a spec to the nearest cells where its whole body stands on open ground (not in a bush)
  const put = (spec, x, y, ok) => {
    const look = spec.kind === 'enemy' ? LOOKS[spec.enemy] : spec;
    const c = K.nearest(x, y, (ch, X, Y) => bodyAt(X, Y, look).every((q) => WALK.has(K.get(q.x, q.y)) && K.get(q.x, q.y) !== '%' && !used.has(q.x + ',' + q.y) && (!ok || ok(K.get(q.x, q.y)))));
    for (const q of bodyAt(c.x, c.y, look)) reserve(q.x, q.y);
    ents.push(Object.assign({ x: c.x, y: c.y }, spec));
    return c;
  };
  // wishing pennies (item `penny`, registered in js/content/items-shared.js; spent on little Old Gulp's wishes)
  const penny = (id, text) => ({ kind: 'pickup', id, item: 'penny', glyph: '*', color: '#7a9a6a', name: 'a green penny', text });
  // keep the road, the gate, the ring and the maze's way in clear
  for (let x = 0; x <= 8; x++) for (let y = ROAD.y0; y <= ROAD.y1; y++) reserve(x, y);
  RING.forEach(([x, y]) => reserve(x, y)); reserve(RING_C.x, RING_C.y);

  // ways out (cell 0 of the road rows); entry `west` is next to them
  for (let y = ROAD.y0; y <= ROAD.y1; y++) ents.push({ kind: 'exit', id: y === ROAD.y0 + 1 ? 'meadow_to_village' : 'meadow_to_village_' + (y - ROAD.y0), x: 0, y, to: 'village', at: 'east', glyph: '<', name: 'the road to the village' });
  // the plots
  for (let j = 0; j < PLOTS_Y; j++) for (let i = 0; i < PLOTS_X; i++) {
    const pi = j * PLOTS_X + i, x = PX(i), y = PY[j];
    for (let dx = -1; dx <= 1; dx++) reserve(x + dx, y);
    ents.push({ kind: 'glowplot', id: 'plot_' + pi, pi, x, y });
  }
  RING.forEach(([x, y], k) => ents.push({ kind: 'ringcap', id: 'ringcap_' + k, x, y }));
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) reserve(GOURDON.x + dx, GOURDON.y + dy);
  ents.push({ kind: 'npc', id: 'gourdon', x: GOURDON.x, y: GOURDON.y, name: 'Gourdon the scarecrow', glyph: '☻', color: '#d9b860',
    sprite: GOURDON_SPR, spriteAnchor: { x: 1, y: 1 }, footprint: true,
    spriteColor: (ch) => (ch === 'v' ? '#8a8aa0' : ch === '^' ? '#e0c070' : ch === '☻' ? '#e8c870' : '#a08050'),
    desc: () => G.flag('dawn') ? (G.sky.sunUp() ? 'A scarecrow, glaring at the sun. There are no crows on him today.' : 'A scarecrow, glaring at the place where the sun went down.') : 'A scarecrow on a pole, with a crow sitting on his hat.', talk: gourdon });
  put({ kind: 'sign', id: 'meadow_sign', name: 'a weathered notice',
    text: () => 'GLIMMERFIELD\n\nGlowcaps grow from fireflies.\nFireflies grow from glowcaps.\nPlant some.\n\nPlease do not feed the scarecrow.\n- The Management' + (G.flag('dawn') ? '\n\n(Someone has added, in fresh paint: "THE SUN IS BACK. You may now feed the scarecrow.")' : '') }, 30, ROAD.y0 - 2);
  K.set(FARM.x0 - 2, ROAD.y0 - 2, ','); K.set(FARM.x0 - 2, ROAD.y1 + 2, ',');
  ents.push({ kind: 'lamp', id: 'meadow_gate_n', x: FARM.x0 - 2, y: ROAD.y0 - 2, cost: 30, name: 'a farm lantern on a post', litMsg: 'The farm lantern flickers on and lights up the gate.' });
  ents.push({ kind: 'lamp', id: 'meadow_gate_s', x: FARM.x0 - 2, y: ROAD.y1 + 2, cost: 30, name: 'a farm lantern on a post', litMsg: 'The second lantern lights up the other side of the gate.' });
  reserve(FARM.x0 - 2, ROAD.y0 - 2); reserve(FARM.x0 - 2, ROAD.y1 + 2);
  // chest values: docs/wiki/51-bosses-economy.md "Economy table" (trimmed 2026-11-28 from 2-3 minutes of the act-2
  // income to about 15-30 s: chests are seasoning, and the full-run bot showed them flooding the jar)
  ents.push({ kind: 'chest', id: 'crow_hoard', x: HOARD.x, y: HOARD.y, name: 'a crows\' nest', fireflies: 600, items: ['spoon', { id: 'penny', q: 3 }], color: '#9a8a6a',
    text: 'Deep in the bushes is a crows\' nest, full of bottle caps, a ring pull, three buttons and a marble.',
    onOpen: () => { G.findSecret('meadow_hoard'); console.log('[meadow] crows hoard found'); } });
  reserve(HOARD.x, HOARD.y);
  // the rookery: the sign at the gap, the lookouts, the Rook, her nest (after she is beaten, or by day)
  put({ kind: 'sign', id: 'rookery_sign', name: 'a sign nailed to the hedge',
    text: () => G.flag('rookDead') ? 'ROOKERY\n\nNobody but scarecrows past this point.\n\nUnderneath, in chalk, a big tick.' : 'ROOKERY\n\nNobody but scarecrows past this point.\n\nUnderneath, smaller: "I mean it. - the farmer"' }, ROOKERY.x0 - 3, ROOKERY.gapY0 - 1);
  ents.push({ kind: 'rookbrain', id: 'rook_brain', x: OAK.x, y: OAK.y - 2 });
  const NEST_SPEC = { kind: 'chest', id: 'rook_nest', x: OAK.x, y: OAK.y + 3, name: 'the Rook\'s nest', fireflies: 5000,
    items: [{ id: 'mothdust', q: 3 }, 'fieldgloves', 'signet', { id: 'rookfeather', q: 3 }, { id: 'penny', q: 10 }], color: '#b0a070',
    when: () => G.flag('rookDead') || G.flag('dawn'),
    text: 'The Rook\'s nest is the size of a cartwheel and full of everything shiny in the county: spoons, buckles, a doorknob, half a lantern, a gold ring with a seal on it, and a pair of green gloves somebody must have been wearing.',
    onOpen: (e, z) => {
      G.setFlag('rookNestV2'); G.setFlag('meadowSignetBackfill');   // this nest had the signet in it
      const n = data().rookStolen || 0;
      if (n) { G.state.fireflies += n; data().rookStolen = 0; z.float(e.x, e.y - 1, '+' + n, '#f4d35e', 1.3); W.log('Everything she snatched from your jar is in there too. (+' + n + ' fireflies)', 'c-ff'); G.ui.updateCounter(); }
      console.log('[meadow] the Rook\'s nest opened (returned', n, 'stolen fireflies)');
    } };
  ents.push(NEST_SPEC); reserve(NEST_SPEC.x, NEST_SPEC.y);
  // the lookouts: from 60% they ignore the hat and caw the Rook down on you (`lookout`, read by the crow ai)
  put({ kind: 'enemy', id: 'rook_crow_1', enemy: 'crow', lookout: true, drops: ADD_CROW_DROPS }, OAK.x - 14, OAK.y + 6, (ch) => ch === 's');
  put({ kind: 'enemy', id: 'rook_crow_2', enemy: 'crow', lookout: true, drops: ADD_CROW_DROPS }, OAK.x + 12, OAK.y + 12, (ch) => ch === 's');
  ROOK_LOOKOUTS.push(ents[ents.length - 2], ents[ents.length - 1]);
  // the old scarecrow (south-west of the field): the Rook rests on its arm in her first phase, wings folded
  // Once the Rook is beaten (or by day) you can pull it up and fold it: the `scarecrow` verb item (plant, key 7).
  // It stays gone after that (zoneData.oldcrowTaken); the Rook's rest needs it only while she is alive.
  const oldcrowFree = () => G.flag('rookDead') || G.flag('dawn');
  put({ kind: 'thing', id: 'rook_oldcrow', name: 'an old scarecrow', glyph: '┼', color: '#a08a60', sprite: OLDCROW, spriteAnchor: OLDCROW_A, footprint: true, solid: true,
    spriteColor: (ch) => (ch === '─' ? '#e8e4dc' : ch === '^' ? '#c8a850' : '#8a7450'),
    when: () => !data().oldcrowTaken,
    verb: () => (oldcrowFree() ? 'pull it up' : 'look'),
    onBump(e, z) {
      if (!oldcrowFree()) return W.log('It\'s planted deep in the stubble, and the Rook watches it from the oak as if it were hers.', 'muted');
      data().oldcrowTaken = true;
      z.remove(e);
      G.give('scarecrow');
      console.log('[meadow] took the old scarecrow (verb item `scarecrow`)');
      G.ui.dialog([{ who: 'the old scarecrow', text: 'You work the old scarecrow loose and pull it out of the stubble. The pole has hinges in it, and the whole thing folds up like a deck chair and goes under your arm.' }]);
    },
    desc: 'An old scarecrow the farmer put up in the rookery before she knew better. It leans over, and its arms are white with droppings.' }, 143, 31, (ch) => ch === 's');
  // room for her to sit on either arm (rookRest needs one side)
  {
    const oc = ents[ents.length - 1], free = (x0, x1) => { for (let x = x0; x <= x1; x++) for (let y = oc.y - 1; y <= oc.y + 1; y++) if (!WALK.has(K.get(x, y)) || used.has(x + ',' + y)) return false; return true; };
    if (!free(oc.x - 9, oc.x - 2) && !free(oc.x + 2, oc.x + 9)) throw new Error('[meadow] no room beside the old scarecrow for the Rook to sit');
    for (let x = oc.x - 9; x <= oc.x + 9; x++) for (let y = oc.y - 1; y <= oc.y + 1; y++) reserve(x, y);
  }
  // the rookery's puffballs (the second route): they grow back ROOK.puffRegrow s after bursting
  [[148, 21], [180, 21], [165, 30], [154, 10]].forEach(([x, y], k) => {
    put({ kind: 'enemy', id: 'rook_puff' + (k + 1), enemy: 'puffball', arena: true, drops: { fireflies: [5, 8] } }, x, y, (ch) => ch === 's' || ch === 'b');
    ROOK_PUFFS.push(ents[ents.length - 1]);
  });
  // the maze: the sign, the hat at its heart, a chest in a dead end, puffballs in the lanes
  put({ kind: 'sign', id: 'maze_sign', name: 'a painted board on a stake',
    text: 'THE CORN MAZE\n\nIn at your own risk. Out at your own risk too.\n\nSomeone has scratched underneath: "the white mushrooms pop."' }, MAZE.x0 - 3, laneY(MAZE.entryRow) - 2);
  ents.push({ kind: 'pickup', id: 'strawhat', x: MAZE_MID.x, y: MAZE_MID.y, item: 'strawhat', glyph: '*', color: '#e0c070', name: 'a straw hat',
    text: 'A wide straw hat, caught on a stalk in the middle of the maze. It must be the farmer\'s.', onTake: () => { G.discover('n_maze'); console.log('[meadow] took the straw hat'); } });
  reserve(MAZE_MID.x, MAZE_MID.y);
  {
    const ends = built.deadEnds.slice().sort((a, b) => (Math.abs(b.i - 3.5) + Math.abs(b.j - 2.5)) - (Math.abs(a.i - 3.5) + Math.abs(a.j - 2.5)));
    if (ends.length < 2) throw new Error('[meadow] the maze has only ' + ends.length + ' dead ends; the chest needs one away from the way in');
    const ch = ends.find((d) => d.i > 1) || (() => { throw new Error('[meadow] no maze dead end east of the way in for the chest'); })();
    ents.push({ kind: 'chest', id: 'maze_chest', x: laneX(ch.i) + 2, y: laneY(ch.j) + 1, fireflies: 1200, items: [{ id: 'glowcap', q: 2 }, 'bun'], text: 'An old seed box, pushed into the corn at the end of a dead end.' });
    reserve(laneX(ch.i) + 2, laneY(ch.j) + 1);
    // the corn dolly: in the dead end with the longest walk from the way in (not the seed box's)
    let dollyEnd = null;
    {
      const start = { x: MAZE.x0, y: laneY(MAZE.entryRow) + 1 }, dist = new Map([[start.x + ',' + start.y, 0]]), q = [start];
      for (let k = 0; k < q.length; k++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = q[k].x + dx, y = q[k].y + dy, key = x + ',' + y;
        if (!dist.has(key) && K.get(x, y) === 'm') { dist.set(key, dist.get(q[k].x + ',' + q[k].y) + 1); q.push({ x, y }); }
      }
      const far = built.deadEnds.filter((d) => !(d.i === ch.i && d.j === ch.j))
        .map((d) => ({ i: d.i, j: d.j, x: laneX(d.i) + 2, y: laneY(d.j) + 1 })).filter((c) => dist.has(c.x + ',' + c.y))
        .sort((a, b) => dist.get(b.x + ',' + b.y) - dist.get(a.x + ',' + a.y))[0];
      if (!far) throw new Error('[meadow] no maze dead end left for the corn dolly');
      dollyEnd = far;
      ents.push({ kind: 'pickup', id: 'corndolly', x: far.x, y: far.y, item: 'corndolly', glyph: '♀', color: '#d8b860', name: 'a corn dolly',
        text: 'A corn dolly, tucked into the corn at the end of the furthest dead end, with a ribbon round her waist.', onTake: () => console.log('[meadow] took the corn dolly at', far.x + ',' + far.y) });
      reserve(far.x, far.y);
    }
    // a wishing penny in a third dead end (docs/wiki/51-bosses-economy.md section 3: the meadow's 4)
    {
      const pe = built.deadEnds.find((d) => !(d.i === ch.i && d.j === ch.j) && !(d.i === dollyEnd.i && d.j === dollyEnd.j) && !(d.i <= 1 && d.j === MAZE.entryRow));
      if (!pe) throw new Error('[meadow] no third maze dead end for the penny');
      // in the lane's far corner, clear of where a puffball may stand (the lane's middle row)
      ents.push(Object.assign({ x: laneX(pe.i) + 4, y: laneY(pe.j) + 2 }, penny('meadow_penny_maze', 'A green penny half buried in the path at the end of a dead end.')));
      reserve(laneX(pe.i) + 4, laneY(pe.j) + 2);
    }
    // puffballs: in lane cells along the way, never in the first cell past the entrance or in the clearing
    const Rp = G.mapkit.rng(313), lanes = [];
    for (let j = 0; j < MAZE.rows; j++) for (let i = 0; i < MAZE.cols; i++) {
      if (inMid(i, j) || (i <= 1 && j === MAZE.entryRow) || (i === ch.i && j === ch.j)) continue;
      lanes.push({ i, j });
    }
    let made = 0;
    for (let k = 0; made < 5 && k < 200 && lanes.length; k++) {
      const c = lanes.splice(Math.floor(Rp() * lanes.length), 1)[0];
      const px = laneX(c.i) + 2, py = laneY(c.j) + 1;
      if (c.i === dollyEnd.i && c.j === dollyEnd.j) continue;   // the dolly's dead end (skipped here, so the other puffballs keep their places)
      if (ents.some((e) => e.enemy === 'puffball' && Math.abs(e.x - px) + Math.abs(e.y - py) < 16)) continue;
      ents.push({ kind: 'enemy', id: 'maze_puff_' + made, enemy: 'puffball', x: px, y: py });
      for (let dx = -1; dx <= 1; dx++) reserve(px + dx, py);
      made++;
    }
    if (made < 5) throw new Error('[meadow] placed only ' + made + ' of 5 maze puffballs');
  }
  // the farmer's lamp, still burning on the reed island in the pond (its glow shows across the water)
  ents.push({ kind: 'pickup', id: 'farmlamp', x: POND.x, y: POND.y - 1, item: 'farmlamp', glyph: '¤', color: '#ffc870', name: 'a lamp on the island',
    light: { radius: 3, color: '#ffc870', intensity: 0.9, flicker: 0.12 },
    desc: 'A lamp burning on a little island of reeds in the middle of the pond.',
    text: 'The farmer\'s lamp is sitting on an upturned bucket on the island, next to a book that the pond has got into. It\'s still burning.',
    onTake: () => console.log('[meadow] took the farmer\'s lamp') });
  reserve(POND.x, POND.y - 1);
  put({ kind: 'enemy', id: 'pond_puff_0', enemy: 'puffball' }, POND.x + 12, POND.y - 3, (ch) => ch !== ':');
  put({ kind: 'enemy', id: 'pond_puff_1', enemy: 'puffball' }, POND.x - 10, POND.y - 5, (ch) => ch !== ':');
  // the other wishing pennies: the pond's reeds, the fork in the cart track, behind a hay bale in the rookery
  put(penny('meadow_penny_pond', 'A green penny in the mud among the reeds, a long throw short of the water.'), POND.x + 10, POND.y + 1, (ch) => ch === '"');
  put(penny('meadow_penny_track', 'A green penny pressed into a cart rut, where the track forks for the rookery and the maze.'), 122, ROAD.y0 - 3, (ch) => ch === ':');
  put(penny('meadow_penny_rookery', 'A green penny in the stubble behind a hay bale, with a peck mark on it.'), 188, 11, (ch) => ch === 's');
  // crows: groups along the field edges
  [[24, 30, 2], [62, 8, 3], [104, 8, 2], [48, 76, 3], [124, 74, 2], [10, 56, 2]].forEach(([x, y, n], g) => {
    for (let k = 0; k < n; k++) put({ kind: 'enemy', id: 'crow_' + g + '_' + k, enemy: 'crow' }, x + k * 5, y + (k % 2) * 2);
  });
  // the wasps' nests (52-enemy-behaviour.md 3.3): against the rookery hedge's south side, the trees by the pond's south
  // shore (the ford is close: one way to lose them) and the tree line north of the fairy ring. Each must touch a hedge or
  // a tree, so it reads as hanging off it.
  {
    const grass = (X, Y) => { const ch = K.get(X, Y); return (ch === ',' || ch === '"') && !used.has(X + ',' + Y); };
    const hangs = (X, Y) => [[X, Y], [X + 1, Y]].some(([qx, qy]) => [[0, -1], [0, 1]].some(([dx, dy]) => 'HY'.includes(K.get(qx + dx, qy + dy))));
    [['meadow_nest1', 150, 39], ['meadow_nest2', 36, 79], ['meadow_nest3', 44, 3]].forEach(([id, x, y]) => {
      const c = K.nearest(x, y, (ch, X, Y) => grass(X, Y) && grass(X + 1, Y) && hangs(X, Y));
      if (!c || Math.abs(c.x - x) + Math.abs(c.y - y) > 12) throw new Error('[meadow] no hedge or tree for wasp nest ' + id + ' near ' + x + ',' + y);
      reserve(c.x, c.y); reserve(c.x + 1, c.y);
      ents.push({ kind: 'waspnest', id, x: c.x, y: c.y });
    });
  }

  // ---------- checks: nothing stands in a wall ----------
  for (const e of ents) {
    const look = e.kind === 'enemy' ? LOOKS[e.enemy] : e;
    for (const q of bodyAt(e.x, e.y, look)) {
      const ch = K.get(q.x, q.y);
      if (!WALK.has(ch)) throw new Error('[meadow] ' + e.id + ' has a cell on a solid tile "' + ch + '" at ' + q.x + ',' + q.y);
    }
  }

  G.registerZone({
    id: ZID, name: 'glimmerfield', scale: 2, ambient: 0.2, ambientColor: '#7f8fc4',
    map: K.rows(),
    legend: {
      Y: { tile: 'T', glyph: '♣', color: ['#4c7a48', '#467044', '#537e4e'], name: 'a tree', desc: 'A tree at the edge of the field, leaning away from the wind.' },
      d: { tile: '.', glyphs: '..,.', name: 'farm dirt', color: ['#5a4a36', '#54452f'], desc: 'Tilled earth, soft and dark.' },
      f: { tile: '.', glyph: '=', name: 'a furrow', color: ['#4a3b2a', '#463725'], desc: 'A furrow, raked straight.' },
      r: { tile: '"', glyph: '|', color: ['#6a8a5a', '#5e7e50'], name: 'reeds', desc: 'Reeds at the edge of the pond, taller than you.' },
      H: { tile: '#', glyphs: '#', color: ['#3e6a3a', '#386236', '#44723e'], name: 'a hawthorn hedge', desc: 'A thick hawthorn hedge, much too prickly to push through.' },
      s: { tile: '.', glyphs: '\'.,`', color: ['#8a7a4a', '#7e6e42', '#94844e'], name: 'stubble', desc: 'Stubble from a crop nobody came back for.' },
      O: { tile: '#', glyphs: '█▓', color: ['#6a6058', '#5e544c'], name: 'the dead oak', desc: 'A huge dead oak, grey and bare, with a nest in it the size of a cartwheel.' },
      b: { tile: '.', glyph: '~', color: ['#5a5048', '#4e4640'], name: 'roots', desc: 'The dead oak\'s roots, humped up out of the stubble.' },
      B: { tile: '^', glyph: '▒', color: ['#c8a850', '#b89840'], name: 'a hay bale', desc: 'An old hay bale, gone grey on top. Crows have pulled bits out of it.' },
      C: { tile: 'T', glyphs: '¦|¦', color: ['#8a9a40', '#7e8e3a', '#94a448'], name: 'tall corn', desc: 'Corn well over your head, packed too tight to see through.' },
      m: { tile: '.', glyphs: '.,\'.', color: ['#4a4030', '#433a2c'], name: 'a path through the corn', desc: 'A trodden path between walls of corn.' },
    },
    spawn: ENTRY,
    entries: { west: ENTRY, ring: { x: RING_C.x + 2, y: RING_C.y } },   // ring: back from the twilight glade, beside the middle
    travel: { name: 'Glimmerfield', x: 46, y: 9, at: 'west', links: ['village'] },
    entities: ents,
    onEnter(z) {
      z.ambient = G.flag('dawn') ? 1 : 0.2;
      G.discover('n_meadow');
      if (z.data.ringDone) ringGlow(z, 10);
      // saves that opened the nest before the boss rebuild (450 ff, no feathers) get the rest of it once
      if ((z.data.opened || {}).rook_nest && !G.flag('rookNestV2')) {
        G.setFlag('rookNestV2');
        G.gain(4550); G.give('rookfeather', 3); G.give('penny', 10);
        W.log('Digging through the Rook\'s old nest again, you find more you missed: three of her feathers, ten green pennies and a lot of loose fireflies. (+4,550)', 'c-ff');
        console.log('[meadow] old save: topped up the Rook\'s nest (4550 ff, 3 rookfeather, 10 penny)');
      }
      // saves that opened the nest before Items v2 put the mayor's signet in it get the ring once
      if ((z.data.opened || {}).rook_nest && !G.flag('meadowSignetBackfill')) {
        G.setFlag('meadowSignetBackfill');
        if (!G.has('signet')) {
          G.give('signet');
          W.log('In the bottom of the Rook\'s old nest there\'s a heavy gold ring you missed before, with the village seal on it.', 'c-acc');
          console.log('[meadow] old save: the signet from the opened nest');
        }
      }
      const gd = z.find('gourdon'); if (gd && G.flag('dawn')) gd.sprite = GOURDON_DAY;
      if (!G.flag('meadowArrived')) { G.setFlag('meadowArrived'); W.log(G.flag('dawn') ? 'A wide field under a wide sky, with rows of empty furrows. Somewhere in the middle, someone is shouting at the ' + (G.sky.sunUp() ? 'sun.' : 'sky.') : 'A wide field under a wide sky, with rows of empty furrows. Somewhere in the middle, someone is shouting at a bird.', 'muted'); }
    },
    onTick(z) {
      ringTick(z);
      const p = z.player;
      if (p.x >= MAZE.x0 - 2 && p.x <= MZ.x1 && p.y >= MAZE.y0 && p.y <= MZ.y1) G.discover('n_maze');
      if (man(p, { x: ROOKERY.x0, y: ROOKERY.gapY0 }) <= W.S(8)) G.discover('n_rookery');
    },
    onFrame(z, dt) {
      trackMove(z);
      // the open ring at sunset: sparks, a wave round the caps and a pink tint while you stand in the middle (ring-fx.js)
      const caps = z.entities.filter((e) => e.kind === 'ringcap');
      if (z.ringDusk && z.player.x === RING_C.x && z.player.y === RING_C.y) { z.rfxStood = (z.rfxStood || 0) + dt; G.ringFx.frame(z, caps, z.rfxStood, dt); }
      else if (z.rfxStood != null || z.ringDusk) { z.rfxStood = null; G.ringFx.idle(z, caps, DUSK.light.intensity); }
      // three crows sitting beside you at once, in the hat
      if (!G.flag('meadowPerchSecret') && G.hasAbility('scarecrow')) {
        const n = z.entities.filter((e) => e.kind === 'enemy' && e.enemy === 'crow' && e.st === 'perch' && !e.dead).length;
        if (n >= 3) { G.setFlag('meadowPerchSecret'); G.findSecret('meadow_perch'); W.log('Three crows sit round you in a row, the way they sit on Gourdon.', 'c-good'); console.log('[meadow] three crows perched on the player'); }
      }
    },
  });
  G.on('flag', (name) => { if (name === 'saw.crow') G.discover('n_crow'); if (name === 'saw.puffball') G.discover('n_puffball'); });
})();
