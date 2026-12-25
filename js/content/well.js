// THE WELL: zones well1..well3 (dungeon 1) and the boss Old Gulp. Design: docs/wiki/20-world.md
// ("well1-well3") and docs/wiki/50-pilot-redesign.md ("well"). All three floors are `scale: 2`.
// Entry: the village well's rope (after flag wellOpen) -> well1 `top`. Respawn: well1 top, or
// well3 top after dying on the bottom floor.
//   well1 the shaft: rats (packs, scatter from a flash), bats (flutter, then a telegraphed swoop in a
//     straight line), well frogs (skittish; a flash gives them hiccups and they sit still). Echo stone
//     secret (well_echo).
//   well2 the cisterns: the dark room of shades (blows pass through them unless lit: the lamp or a
//     flash), drips (hang on the ceiling, drop on you with a telegraph), the sluice: three wheels and
//     three flooded basins, drain all three to reach the grate with `well_iron`. Loose brick secret
//     (well_re, note_re).
//   well3 the bottom: Old Gulp. His wet hide makes blows slide off. When he opens wide to swallow the
//     light, a flash into his open mouth (or a lit lamp next to it) gives him hiccups: stunned, dry,
//     blows land in full. Unanswered, he swallows your light and heals.
//   Gear (docs/wiki/32-gear.md): the wellies (well2 grate alcove, after the sluice) wade the shallow ford
//     '≈' to the frog pool's island box (well1); `secret` chests for Wen's goggles: w1_ledge, w3_nook.
//     Also: grandpa's umbrella (ability `brolly`, js/content/house.js) keeps falling drips off; Old Gulp,
//     afterwards, coughs up the bull's-eye lantern (`bullseye`, ability `dazzle`); a wishing coin (w1_coin).
// Maps are carved with G.mapkit from fixed seeds (deterministic). checkPlaced() throws on load if an
// entity sits on a wall, so moving map features cannot silently bury something.
(function () {
  const W = G.world;
  const dawn = () => G.flag('dawn');
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  // A creature's blow: armour with its floor (W.afterDef), marked as a hit so a blocking piece (the pot lid) can halve it.
  const hurt = (raw, src) => W.hurtPlayer(W.afterDef(raw), src, { hit: true });
  const man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  // What a flash did to a creature here is logged from the engine's 'flash' event, after its "You open the jar"
  // line: logged from onFlash it came first, and the engine then added "Nothing here minds the light." under it
  // (a frog with the hiccups, Old Gulp with the hiccups). Rate-limited on game time, not W.logOnce's wall clock,
  // so a step-by-step player sees it every time too.
  const flashLines = [];
  const flashSay = (key, msg, cls, every = 3) => flashLines.push({ key, msg, cls, every });
  const flashHint = (key, msg, every = 3) => flashLines.push({ key, msg, every, hint: true });   // a clue: pinned by W.hint
  G.on('flash', (z) => {
    if (!z || !/^well/.test(z.id)) { flashLines.length = 0; return; }
    const saidAt = z._flashSaidAt || (z._flashSaidAt = {});   // per zone build: z.t starts again on every visit
    for (const l of flashLines.splice(0)) {
      if (l.key && z.t < (saidAt[l.key] || -1e9) + l.every) continue;
      if (l.key) saidAt[l.key] = z.t;
      if (l.hint) W.hint(l.msg); else W.log(l.msg, l.cls);
    }
  });

  G.registerItem({ id: 'bucket', name: 'the old bucket', color: '#8a8a8a',
    desc: 'The well\'s original bucket, which Old Gulp swallowed years ago. It\'s dented, but it still holds water.' });
  // found gear (docs/wiki/32-gear.md): the wellies wait in the grate alcove behind the sluice basins (well2),
  // so you get them by draining the basins; they let you wade the shallow ford to the frog pool's island (well1)
  // A key item (docs/wiki/32-gear.md "Key items"): it works while carried, it is never worn.
  G.registerItem({ id: 'wellies', name: 'a pair of wellies', key: true, ability: 'wade', color: '#5a8a5a',
    does: 'wade through shallow water',
    desc: 'Green rubber boots, a size too big. You pull them on over your shoes whenever there\'s shallow water to cross, and your feet stay dry.' });
  // more to find (32-gear.md "Item rework"): the lamp Old Gulp swallowed (the well3 sign says so), which he
  // coughs up when you talk to him afterwards (smallGulpTalk; a light with ability `dazzle`, engine W.flash:
  // ordinary creatures stay dazzled longer), and an old wishing coin in the bats' chimney (a keepsake
  // pointing at the well's wish).
  G.registerItem({ id: 'bullseye', name: 'a bull\'s-eye lantern', slot: 'lantern', stats: { light: 3 }, ability: 'dazzle', color: '#e0c070', lightColor: '#ffe2a0',
    does: 'a flash leaves ordinary creatures dazzled for much longer',
    desc: 'A tin lantern with a thick round lens in its door, a bit slimy from Old Gulp. It lights as far as grandpa\'s lantern, and when you open the jar beside it the lens throws the flash straight into things\' eyes.' });
  // Items v2 (docs/wiki/33-items-v2.md 3, "other hand"): the pot lid, from the rats' nest of rags in well1's
  // north-west passage. Ability `block` (engine: the first hit in any BLOCK_EVERY s is halved).
  G.registerItem({ id: 'potlid', name: 'a pot lid', slot: 'offhand', stats: { def: 1 }, ability: 'block', color: '#b8b0a0',
    does: 'the first blow that lands on you in any few seconds is halved',
    desc: 'A dented tin lid with a wooden knob, which the rats dragged down the well because it was shiny. You can hold it up by the knob.' });
  // Old Gulp's unique material (docs/wiki/51-bosses-economy.md 1.1 drops, section 5: Mags sets it in her tenth
  // ring, the toad ring `toadring`, sold in js/content/village.js by the economy)
  G.registerItem({ id: 'toadstone', name: 'a toadstone', color: '#7fa86a',
    desc: 'A smooth green stone, still warm, that grew inside Old Gulp over a hundred years. It\'s the size of a bead, and there\'s a hole right through it.' });
  G.registerItem({ id: 'wellcoin', name: 'a wishing coin', color: '#c8a050',
    desc: 'An old copper coin from the days when people threw coins down the well instead of fireflies. Someone has scratched on the back, very small: "ONE WISH = 1000".' });

  // Wishing pennies (51-bosses-economy.md section 3; the well has 8: well1 2, well2 3, well3 3). `penny` is the
  // economy's item (js/content/items-shared.js): until it is registered, taking one throws.
  const PENNY = (id, x, y, text) => ({ kind: 'pickup', id, x, y, item: 'penny', glyph: '°', color: '#7fa070', name: 'a green penny', text });
  // Chest and pile values (51-bosses-economy.md "Economy table", well par income ~6-8 ff/s): a plain pile holds
  // about 15 s of it, a cache behind a challenge (a puzzle, the dark room, the wellies, the goggles) about 30 s;
  // the caches' items (pennies, buns, a potion, glowcaps) are most of their worth. Trimmed 2026-11-28 from
  // 720 / 1440 (13,680 in the well in all): the full-run bot showed the well's chests alone paying for the whole
  // forest stage before it opened.
  const PILE = 100, CACHE = 200;

  // ---------- notes ----------
  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  N('n_welldeep', 'places', 'down the well', () =>
    'The walls are wet stone and moss, and the well goes down much further than a well should.\n\n' +
    (G.flag('gulpDead') ? 'Something at the bottom used to eat the fireflies people threw in. That was Old Gulp, and he\'s given them all back.'
      : 'Something at the bottom has been eating the fireflies people throw in. It has a long tongue.'));
  N('n_rat', 'creatures', 'well rats', () => 'Wet rats that come in packs. They hate bright light: a flash sends the whole pack squealing into the dark for a moment.' +
    (G.count('ratFood') ? '\n\nA rat that bites you while you have food on you grabs the smallest bite and runs off to its nest with it. Catch it on the way, or flash it so it drops it. Once it reaches the nest, the food is gone.' : ''));
  N('n_bat', 'creatures', 'bats', 'Bats flap about at random, up out of reach. When one goes still and screeches, it is about to swoop at you along a straight line, so step out of the line. A swoop that catches you knocks you back along it.\n\nAfter a swoop the bat hangs where it stopped for a moment, wings folded, and that\'s when you can hit it.');
  N('n_drip', 'creatures', 'drips', 'A lump of slime that hangs on the ceiling and drops on whoever walks under it. You can hear it go plip before it falls, and it hurts. On the floor it\'s slow and takes a lot of hits, and it leaves a trail of slime that slows you down if you step in it.\n\nIt lands on your head, so anything that keeps the rain off your head would keep a drip off too. Good boots would keep you steady on the slime.');
  N('n_shade', 'creatures', 'shades',
    'A piece of the dark that got ideas. Your blows pass straight through it unless something brighter than your lantern is shining on it.\n\nA lit lamp is bright enough. Opening the jar (**F**, a flash) burns them and pins them for a moment, for a few fireflies.\n\nA shade rears up before it touches you, and its touch shoves you away from the nearest lamp and leaves you slow. Fight them close to the lamp, where a shove still leaves you in its light.');
  N('n_wellfrog', 'creatures', 'well frogs', 'Small frogs that stare at your lantern with their mouths open, and your light goes dim while they do. If you let one finish, it bites a mouthful out of your light, and everything stays darker for a few seconds. They can\'t help snapping at a bright light, so a flash first gives them the hiccups instead, and they sit there, pale, until it passes.\n\nFrog legs are good in Mags\'s cauldron.');
  N('n_gulp', 'creatures', 'Old Gulp', () => (G.flag('gulpDead')
    ? 'He used to be an enormous toad at the bottom of the well. He ate the bucket, Old Wen\'s lens, every firefly anyone ever threw down the well, and something warm and gold besides. You beat him, and he coughed it all back up.\n\nHis hide was so wet that blows slid off it, except while he had the hiccups.'
    : 'An enormous toad at the bottom of the well. He ate the bucket, Old Wen\'s lens, every firefly anyone ever threw down the well, and something warm and gold besides.\n\nHis hide is so wet that blows slide off it. Watch his tongue (a straight line), his belly flop (he lands where you are standing), and his mouth: he opens it wide to swallow the light.' +
      (G.count('gulpHics') ? '\n\nYou have seen him with the hiccups. He went pale and dry, and your blows landed.' : '') +
      (G.count('gulpSoaked') ? ' He\'s only slippery while he\'s wet, and a puddle is enough to wet him, even the one his own belly flop left under him.' : '') +
      (G.count('gulpWaterHop') ? ' While he hiccups he hops toward your light if it\'s close to his mouth, and toward the nearest water if it isn\'t.' : '') +
      (G.count('gulpSpat') ? '\n\nIf you keep your distance he puffs his cheeks and spits at you, and the spit lands as a puddle.' : '') +
      (G.count('gulpTongueFF') ? ' His tongue takes a mouthful of fireflies out of your jar as well. He\'s keeping them in there.' : '') +
      (G.count('gulpFed') ? '\n\nHis frogs carry the light they bite back to him, and he eats them for it.' : '') +
      (G.count('gulpFake') ? '\n\nHe has noticed the jar. Sometimes he opens his mouth with nothing shining in his throat, to make you waste a flash.' : '')));
  N('n_gulp_small', 'people', 'Old Gulp, afterwards',
    'Without all the things he swallowed, Old Gulp is an ordinary toad, if a large one. He\'s embarrassed about the whole business.\n\nHe still lives at the bottom of the well. He says the fireflies were "very nice, and crunchy."');
  N('n_sluice', 'places', 'the sluice', 'There are three wheels on a ledge above three flooded basins, and each wheel opens or shuts more than one gate. Somebody kept iron behind the last basin.');

  G.registerCast({ id: 'oldgulp', name: 'Old Gulp', role: 'a toad, formerly enormous', order: 30,
    line: 'He swallowed a bucket, a lens and a piece of the sun, and eats flies now.' });

  // ---------- portraits (dialog; G.registerPortrait in js/core/ui.js) ----------
  G.registerPortrait('OLD GULP', [
    '  .---.         .---.',
    ' ( (O) )_______( (O) )',
    '/  `---`       `---`  \\',
    '|                     |',
    '| \\______\\_U_/______/ |',
    ' \\___________________/',
    '  /_/_/         \\_\\_\\',
  ].join('\n'));
  G.registerPortrait('Old Gulp', [
    '    .-.     .-.',
    '   ( o )___( o )',
    '  /  `-`   `-`  \\',
    ' |  //       //  |',
    ' |    `-----`    |',
    '  \\_____________/',
    '   /_/       \\_\\',
  ].join('\n'));
  G.registerPortrait('the echo stone', [
    ' ####\\ ######',
    ' #####\\ #####',
    ' ####/  ( ( (   .---.',
    ' ###/  ( ( (   /     \\',
    ' ###\\   ( ( (  \\     /',
    ' ####\\ ######   `---`',
    ' #####\\ #####',
  ].join('\n'));

  G.registerSecret('well_echo', 'the echo stone');
  G.registerSecret('well_re', 'the wiggly brick');
  G.registerSecret('well_gulpbun', 'a bun for Old Gulp');
  G.buffNames.gulpslime = 'dripping with slime';   // old saves only: a tongue grab is now the `slowed` status (52-enemy-behaviour.md 2d)

  // ======================================================================
  // creatures. Stats are scale-1 units (the engine doubles speed/sight in these scale-2 zones);
  // distances computed here use W.S().
  // ======================================================================
  const NOTE_FOR = { rat: 'n_rat', bat: 'n_bat', drip: 'n_drip', shade: 'n_shade', wellfrog: 'n_wellfrog' };

  // --- rats: two cells (head and tail). Packs: one notices you, the pack comes. A flash scatters them.
  // Food thieves (docs/wiki/52-enemy-behaviour.md 3.1): a rat whose bite lands while you carry food takes your smallest
  // food (W.steal) and runs for its zone's nest with it in its mouth (sprite 'or~' / '~ro'); one carrier per zone at a
  // time. Killed on the way it drops the food; dazed (a flash, the straw coat, the hand bell) the engine drops it beside
  // it; once it reaches the nest the food is gone.
  const RAT_SPR = { L: ['r~'], R: ['~r'], CL: ['or~'], CR: ['~ro'] };
  const RAT_ANC = { L: { x: 0, y: 0 }, R: { x: 1, y: 0 }, CL: { x: 1, y: 0 }, CR: { x: 1, y: 0 } };
  const RAT_BITE = 6;
  // each zone's rats' nest, the anchor cell a carrier runs to: well1 the rags in the north-west passage (where the pot
  // lid was), well2 the rag pile on the sluice ledge (entity w2_ratnest)
  const RAT_NEST = { well1: { x: 26, y: 12 }, well2: { x: 15, y: 26 } };
  // its sprite for the way it faces (e.face, -1 left / 1 right) and whether it has food in its mouth; kept as it was
  // if the new shape doesn't fit where it stands
  function ratSprite(e, z, dx) {
    if (dx) e.face = Math.sign(dx);
    const key = (e.carrying && e.carrying.food ? 'C' : '') + ((e.face || -1) < 0 ? 'L' : 'R');
    if (e.sprite === RAT_SPR[key]) return;
    const cells = W.spriteCells({ x: e.x, y: e.y, sprite: RAT_SPR[key], spriteAnchor: RAT_ANC[key] });
    if (cells.some((q) => z.tileSolid(q.x, q.y, e) || (q.x === z.player.x && q.y === z.player.y) || z.entitiesAt(q.x, q.y).some((o) => o !== e && o.solid))) return;
    e.sprite = RAT_SPR[key]; e.spriteAnchor = RAT_ANC[key];
  }
  // steps from every floor cell to the zone's nest (4-way, tiles only), built once per zone visit
  function ratNestMap(z) {
    const nest = RAT_NEST[z.id];
    if (!nest) return null;
    if (z._nestMap) return z._nestMap;
    const d = new Int32Array(z.w * z.h).fill(-1), q = [nest.y * z.w + nest.x];
    d[q[0]] = 0;
    for (let i = 0; i < q.length; i++) {
      const k = q[i], x = k % z.w, y = (k / z.w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, nk = ny * z.w + nx;
        if (!z.inside(nx, ny) || d[nk] >= 0 || z.tileSolid(nx, ny)) continue;
        d[nk] = d[k] + 1; q.push(nk);
      }
    }
    return (z._nestMap = d);
  }
  function ratSteal(e, z) {
    if (!RAT_NEST[z.id] || z.entities.some((o) => o.enemy === 'rat' && !o.dead && o.carrying)) return;   // one carrier at a time
    const c = W.steal(e, { food: true, glow: '#e8dcb0' });
    if (!c) return;
    G.addCount('ratFood'); G.discover('n_rat');
    console.log('[well] rat', e.id, 'took', c.item, 'and runs for the nest in', z.id);
  }
  function ratRunHome(e, z) {
    const d = ratNestMap(z), here = d ? d[e.y * z.w + e.x] : -1;
    if (!d) throw new Error('[well] rat ' + e.id + ' carries food in ' + z.id + ', which has no nest (RAT_NEST)');
    if (here >= 0 && here <= 2) {
      const what = G.data.items[e.carrying.item];
      W.dropCarried(e, z, true); e.fleeT = 2;
      W.log('The rat drags ' + (what ? what.name.replace(/^(a|an|some) /, 'your ') : 'your food') + ' into its nest, and that\'s the last of it.', 'c-bad');
      console.log('[well] rat', e.id, 'reached its nest with the food; it is gone');
      return;
    }
    if (e.moveCd > 0) return;
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ dx, dy, v: z.inside(e.x + dx, e.y + dy) ? d[(e.y + dy) * z.w + e.x + dx] : -1 }))
      .filter((o) => o.v >= 0 && (here < 0 || o.v < here)).sort((a, b) => a.v - b.v);
    for (const o of opts) if (W.ai.step(e, z, o.dx, o.dy)) return;
  }
  G.registerEnemy({ id: 'rat', name: 'well rat', glyph: 'r', color: '#b08f6a', hp: 8, atk: RAT_BITE, speed: 2, sight: 6, lightAverse: true,
    sprite: RAT_SPR.L, spriteAnchor: RAT_ANC.L, footprint: true,
    spriteColor: (ch) => (ch === '~' ? '#8a6f55' : ch === 'o' ? '#e8c890' : '#c9a27a'),
    drops: { fireflies: [1, 3] }, desc: 'A wet rat with a long tail. They come in packs.',
    onNotice(e, z) { for (const o of z.entities) if (o.enemy === 'rat' && !o.dead && man(o, e) <= W.S(8)) o.engaged = true; },
    onFlash(e, z) { e.fleeT = 3; e.angry = 0;   // skittish chases while angry (set by any hit): a flash must win
      z.float(e.x, e.y - 1, '!', '#f0e0a0', 0.6); flashSay('ratflee', 'The rats squeal and scatter from the light.', 'c-acc'); },
    ai(e, z, dt) {
      const x0 = e.x;
      // a rat carrying food stops minding light and runs straight home (tuned this way). Its carry glow is not
      // lamplight to the engine any more (light.noEnv), so this is a behaviour choice, not a workaround
      e.lightAverse = !e.carrying;
      if (e.carrying) ratRunHome(e, z);
      else if (e.fleeT > 0) { e.fleeT -= dt; e.engaged = true; W.ai.skittish(e, z, dt); }
      else {
        const hp0 = G.state.hp;
        if (W.ai.melee(e, z)) { if (G.state.hp < hp0) ratSteal(e, z); }
        else W.ai.chase(e, z, dt);
      }
      ratSprite(e, z, e.x - x0);
    } });

  // --- bats: three cells, wings flap. Fliers (H8): up out of reach while they flutter at random. Lined up with you they
  // go still and screech, wings folded, and a pale line runs along where they will swoop (H3 'lane'); then they swoop
  // along it. A swoop that hits knocks you BAT_KNOCK cells along its line. Wherever a swoop ends, the bat clings there
  // BAT_CLING s (grounded: blows land), then takes off.
  const BAT_UP = ['\\b/'], BAT_DN = ['/b\\'], BAT_HANG = ['^b^'];
  const BAT_SWOOP = 12, BAT_KNOCK = 2, BAT_CLING = 0.8, BAT_TELL = 0.5;
  function batCling(e, z) {
    e.dive = null; e.clingT = BAT_CLING; e.grounded = true; e.sprite = BAT_HANG;
    W.logOnce('bat:cling', 'The bat stops where its swoop ended and hangs there with its wings folded.', 'muted');
  }
  function batHit(e, z, d) {
    e.swoopCd = 2.5;
    const n = W.hurtPlayer(W.afterDef(BAT_SWOOP), 'a swooping bat', { hit: true, by: e, knock: { dx: d.dx, dy: d.dy, n: BAT_KNOCK } });
    // straw (Gourdon's coat), as for a bite: a bat that hits you gets a mouthful of straw
    if (n > 0 && G.hasAbility('straw') && !(e._strawT > z.t - W.STRAW_EVERY)) { e._strawT = z.t; W.daze(e, W.STRAW_DAZE); console.log('[gear] straw: a bat dazed'); }
    batCling(e, z);
  }
  function batLane(e, z, dx, dy) {
    const cells = [], seen = new Set();
    for (let k = 1; k <= W.S(7); k++) {
      const cs = W.spriteCells({ x: e.x + dx * k, y: e.y + dy * k, sprite: e.sprite });
      if (cs.some((c) => !z.inside(c.x, c.y) || z.tileSolid(c.x, c.y, e))) break;
      for (const c of cs) { const key = c.x + ',' + c.y; if (!seen.has(key)) { seen.add(key); cells.push(c); } }
    }
    return cells;
  }
  G.registerEnemy({ id: 'bat', name: 'bat', glyph: 'b', color: '#a07a9a', hp: 6, atk: BAT_SWOOP, speed: 3, sight: 7, flies: true,
    sprite: BAT_UP, footprint: true, spriteColor: (ch) => (ch === 'b' ? '#c098b8' : '#7a5a74'),
    drops: { fireflies: [1, 2] }, desc: 'A bat that flaps about at random, up out of reach. When it goes still, it is about to swoop.',
    onTick(e, dt) { e.flapT = (e.flapT || 0) + dt; if (!e.dive && !(e.aimT > 0) && !(e.clingT > 0)) e.sprite = Math.floor(e.flapT * 6) % 2 ? BAT_UP : BAT_DN; },
    ai(e, z, dt) {
      if (e.clingT > 0) {
        if ((e.clingT -= dt) <= 0) { e.grounded = false; e.sprite = BAT_UP; e.swoopCd = Math.max(e.swoopCd || 0, 1.2); }
        return;
      }
      if (!e.engaged) return W.ai.wander(e, z, 0.7);
      e.swoopCd = (e.swoopCd == null ? 1 : e.swoopCd) - dt;
      if (e.aimT > 0) {   // the tell: hanging still, screeching, its line showing
        if ((e.aimT -= dt) <= 0) { e.dive = { dx: e.aim.dx, dy: e.aim.dy, left: W.S(7) }; }
        return;
      }
      if (e.dive) {
        if (e.moveCd > 0) return;
        const d = e.dive;
        if (W.spriteCells(e).some((c) => c.x + d.dx === z.player.x && c.y + d.dy === z.player.y)) { batHit(e, z, d); return; }
        if (d.left-- <= 0 || !W.ai.canStep(e, z, d.dx, d.dy)) { batCling(e, z); return; }
        e.x += d.dx; e.y += d.dy; e.moveCd = 0.035;
        return;
      }
      const px = z.player.x - e.x, py = z.player.y - e.y;
      const inLine = (px === 0 && Math.abs(py) <= W.S(6)) || (py === 0 && Math.abs(px) <= W.S(6));
      if (inLine && e.swoopCd <= 0 && Math.abs(px) + Math.abs(py) > 1) {
        e.aim = { dx: Math.sign(px), dy: Math.sign(py) }; e.aimT = BAT_TELL; e.sprite = BAT_UP;
        z.float(e.x, e.y - 1, 'skree', '#ff9a7a', 0.5);
        z.telegraph(batLane(e, z, e.aim.dx, e.aim.dy), BAT_TELL, () => {}, '#c8b0d8', { style: 'lane', tag: 'swoop' });
        W.logOnce('batscreech', 'A bat goes still and screeches at you.', 'c-bad');
        return;
      }
      if (e.moveCd > 0) return;
      // flutter: mostly random, drifting toward you
      const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
      const d = Math.random() < 0.45 ? [Math.sign(px) || (Math.random() < 0.5 ? 1 : -1), 0] : Math.random() < 0.5 ? [0, Math.sign(py) || 1] : dirs[Math.floor(Math.random() * 4)];
      if (!W.ai.step(e, z, d[0], d[1])) e.moveCd = 0.1;
    } });

  // --- well frogs: three cells, kin of Old Gulp. Light thieves (52-enemy-behaviour.md 3.1): a frog that has noticed
  // you comes within a couple of cells and gapes at your lantern for FROG_GAPE_T s (mouth open, and your light circle
  // shrinks a step while it gapes: the tell), then bites a mouthful of your light (FROG_BITE and `dark` -FROG_DARK for
  // FROG_DARK_T s; stacks to the engine's DARK_MAX). A flash gives them the hiccups instead (they sit still, pale and
  // dry, which teaches Old Gulp). They go for the brightest light near them (W.brightestNear): a lure or a mirror's
  // glint beats your lantern, and they gulp that instead. Old Gulp's own frogs (gulpAdd 'frog') carry the light they
  // bit back to him (frogFeed).
  const FROG = ['°f°'], FROG_GAPE = ['°O°'], FROG_HIC = ['-f-'];
  const FROG_BITE = 6, FROG_DARK = 2, FROG_DARK_T = 5, FROG_GAPE_T = 0.9, FROG_FEED = 15;
  const FROG_LOOK = 6;   // scale-1 cells
  G.registerEnemy({ id: 'wellfrog', name: 'well frog', glyph: 'f', color: '#8ab17d', hp: 7, atk: FROG_BITE, speed: 2.4, sight: 5, swims: true,
    sprite: FROG, footprint: true,
    spriteColor: (ch, i, j, e) => (e.hicT > 0 ? '#b8b48a' : e.carrying ? (ch === 'f' ? '#ffe08a' : '#e8e0a0') : ch === '°' ? '#e8e0a0' : ch === 'O' ? '#e07a8a' : '#8ab17d'),
    drops: { fireflies: [1, 2], items: [{ id: 'frogleg', chance: 0.6 }] }, desc: 'A frog that stares at your lantern with its mouth open.',
    onFlash(e, z) {
      e.hicT = 4; e.sprite = FROG_HIC; e.hadHic = true; e.gapeT = 0;
      G.addCount('frogHics');
      if (e.carrying) { W.dropCarried(e, z); flashSay('frogdrop', 'The frog hiccups, and the light it was carrying goes out of it.', 'c-good'); }
      flashHint('froghic', 'The frog snaps at the flash and gulps down a mouthful of light. Now it has the hiccups, and it sits there, pale and dry.');
    },
    ai: frogAI });
  function frogHic(e, z, dt) {
    e.hicT -= dt; e.hicFx = (e.hicFx || 0) - dt;
    if (e.hicFx <= 0) { e.hicFx = 0.9; z.float(e.x, e.y - 1, 'hic', '#d8d0a0', 0.6); }
    if (e.hicT <= 0) e.sprite = FROG;
  }
  // One step toward the nearest deep water within 10 cells; true while it is on its way. In the water it
  // logs the line once (if you can see it) and forgets the hiccups.
  function frogToWater(e, z) {
    if (z.tileAt(e.x, e.y).ch === '~') {
      e.hadHic = false;
      if (z.canSee(e.x, e.y)) W.hint('The frog plops back into the pool, and when it climbs out it\'s shiny again.', 'frogshiny');
      return false;
    }
    if (e.moveCd > 0) return true;
    let best = null, bd = Infinity;
    for (let y = e.y - 6; y <= e.y + 6; y++) for (let x = e.x - 10; x <= e.x + 10; x++) {
      if (z.tileAt(x, y).ch !== '~') continue;
      const d = Math.abs(x - e.x) + Math.abs(y - e.y);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    if (!best) { e.hadHic = false; return false; }
    const dx = Math.sign(best.x - e.x), dy = Math.sign(best.y - e.y);
    if (!(dx && W.ai.step(e, z, dx, 0)) && !(dy && W.ai.step(e, z, 0, dy))) { e.hadHic = false; return false; }
    return true;
  }
  const nearPlayer = (e, z, n) => W.spriteCells(e).some((c) => Math.abs(c.x - z.player.x) + Math.abs(c.y - z.player.y) <= n);
  const nearSpot = (e, t, n) => W.spriteCells(e).some((c) => Math.abs(c.x - t.x) + Math.abs(c.y - t.y) <= n);
  function frogBiteOther(e, z, t) {
    z.float(e.x, e.y - 1, 'gulp', '#9ab86a', 0.7);
    if (t.kind === 'lure') W.takeLure(e);
    else { z.remove(t.e); W.log('The frog snaps up the spot of light, and it goes out.', 'muted'); }
    console.log('[well] a frog took the', t.kind, 'instead of your lantern');
  }
  function frogBite(e, z) {
    const n = W.hurtPlayer(W.afterDef(FROG_BITE), 'a well frog', { hit: true, by: e, dark: { n: FROG_DARK, s: FROG_DARK_T } });
    if (!(n > 0)) return;
    z.float(e.x, e.y - 1, 'gulp', '#9ab86a', 0.7);
    W.log('The frog gulps down a mouthful of your lantern light, and everything goes dimmer.', 'c-bad');
    G.discover('n_wellfrog');
    // Old Gulp's own frogs take it back to him (feeders, 52-enemy-behaviour.md 4.1)
    if (e.gulpAdd === 'frog' && liveGulp(z)) {
      W.steal(e, { carry: 'light', glow: '#ffe08a' }); e.fleeT = 0;
      W.logOnce('gulpfrog:carry', 'The frog turns round with your light glowing in its throat and hops off toward Old Gulp.', 'c-bad');
      console.log('[well3] a Gulp frog bit the player\'s light and carries it to him');
    }
  }
  function frogAI(e, z, dt) {
    if (e.hicT > 0) { e.gapeT = 0; return frogHic(e, z, dt); }   // a flash mid-gape cancels the bite
    if (e.carrying) return frogFeed(e, z);
    if (e.hadHic && !e.gulpAdd && frogToWater(e, z)) return;
    e.atkCd = Math.max(e.atkCd || 0, 0.1);   // frogs never bump: they only bite light
    if (!e.engaged) return W.ai.skittish(e, z, dt);
    e.biteCd = (e.biteCd || 0) - dt;
    const t = W.brightestNear(e.x, e.y, W.S(FROG_LOOK));
    if (e.gapeT > 0) {
      if (t.kind === 'player' && nearPlayer(e, z, W.S(2) + 1)) W.modLight(-1, 0.15);   // your light shrinks a step while it gapes
      if ((e.gapeT -= dt) <= 0) {
        e.sprite = FROG; e.biteCd = 4; e.fleeT = 1.5;
        if (t.kind !== 'player' && nearSpot(e, t, W.S(2))) frogBiteOther(e, z, t);
        else if (nearPlayer(e, z, W.S(2))) frogBite(e, z);
      }
      return;
    }
    if (e.fleeT > 0) { e.fleeT -= dt; W.ai.skittish(e, z, dt); return; }
    const gape = () => { e.gapeT = FROG_GAPE_T; e.sprite = FROG_GAPE; z.float(e.x, e.y - 1, 'O', '#e07a8a', 0.6); };
    if (t.kind !== 'player') {
      if (e.biteCd <= 0 && nearSpot(e, t, W.S(1) + 1)) return gape();
      const dx = Math.sign(t.x - e.x), dy = Math.sign(t.y - e.y);
      if (!(dx && W.ai.step(e, z, dx, 0))) dy && W.ai.step(e, z, 0, dy);
      return;
    }
    if (e.biteCd <= 0 && nearPlayer(e, z, W.S(1) + 1)) return gape();
    if (nearPlayer(e, z, W.S(1) + 1)) return;   // close enough: waits for its bite to come round
    W.ai.chase(e, z, dt);
  }
  // A Gulp frog with your light in its throat hops back to him; next to him he swallows it (+FROG_FEED). Flash it (the
  // hiccups make it lose the light) or kill it first.
  function frogFeed(e, z) {
    const g = liveGulp(z);
    if (!g) { W.dropCarried(e, z); return; }
    if (g.state !== 'air' && !g.hidden) {
      const gb = W.spriteCells(g);
      if (W.spriteCells(e).some((c) => gb.some((b) => Math.abs(b.x - c.x) + Math.abs(b.y - c.y) <= 2))) {
        const n = Math.min(FROG_FEED, g.maxHp - g.hp);
        g.hp += n; G.addCount('gulpFed');
        z.float(g.x, g.y - 1, '+' + n, '#8fe08a', 0.9);
        W.log('The frog hops into Old Gulp\'s mouth with your light still in it. He swallows it whole and looks better for it.', 'c-bad');
        console.log('[well3] Old Gulp ate a frog carrying light: +' + n + ' hp, now', g.hp);
        e.drops = {}; z.remove(e);
        return;
      }
    }
    if (e.moveCd > 0) return;
    const dx = Math.sign(g.x - e.x), dy = Math.sign(g.y + 3 - e.y);
    if (!(dy && W.ai.step(e, z, 0, dy)) && !(dx && W.ai.step(e, z, dx, 0))) for (const [sx, sy] of [[dx || 1, dy], [-(dx || 1), 0], [0, -(dy || 1)]]) if (W.ai.step(e, z, sx, sy)) break;
  }

  // --- drips: hang hidden on the ceiling (a wet stain and a plip below them), drop on you with a
  // telegraph (the well's one squares creature, 52-enemy-behaviour.md 1), then ooze after you slowly, leaving a trail of
  // slime (SLIME_T s) that leaves you `slowed` SLIME_SLOW s while you stand in it (not with `sure`, the hobnailed boots).
  // A flash shakes them loose early. Old Gulp's shaken drips fall for e.fallDmg (13), the zone's for DRIP_FALL.
  const DRIP = ['(d)'];
  const DRIP_FALL = 26, DRIP_OOZE = 12, SLIME_T = 12, SLIME_SLOW = 2;
  function laySlime(z, cells) {
    const S = z._slime || (z._slime = new Map());
    for (const c of cells) if (z.inside(c.x, c.y) && !z.tileSolid(c.x, c.y)) S.set(c.y * z.w + c.x, z.t + SLIME_T);
  }
  // per frame (well2, well3): old slime dries; the slime is drawn on the floor by one 'ground' telegraph that never fires
  // (tg.slime marks it for bots); standing in it slows you
  function slimeFrame(z) {
    const S = z._slime; if (!S) return;
    let changed = false;
    for (const [k, u] of S) if (u <= z.t) { S.delete(k); changed = true; }
    let tg = z._slimeTg;
    if (!tg || !z.telegraphs.includes(tg)) {
      if (!S.size) return;
      tg = z._slimeTg = z.telegraph([], 1e9, () => {}, '#6f9e5a', { style: 'ground', glyphs: ':' }); tg.slime = true; changed = true;
    }
    if (changed || tg.n !== S.size) { tg.cells = [...S.keys()].map((k) => ({ x: k % z.w, y: (k / z.w) | 0 })); tg.n = S.size; }
    const p = z.player;
    if (!S.has(p.y * z.w + p.x)) return;
    if (G.hasAbility('sure')) { if (!z._sureSaid) { z._sureSaid = true; console.log('[gear] sure: drip slime does not slow the player'); } return; }
    if (!W.status.has('slowed')) W.logOnce('dripslime', 'Your feet slide about in the drip\'s slime.', 'c-bad');
    W.status.add('slowed', { s: SLIME_SLOW });
  }
  function dripFall(e, z, delay) {
    e.falling = true;
    const cells = [];
    for (let y = e.y - 1; y <= e.y + 1; y++) for (let x = e.x - 2; x <= e.x + 2; x++) if (z.inside(x, y) && !z.tileSolid(x, y)) cells.push({ x, y });
    W.logOnce('dripfall', 'Something lets go of the ceiling above you.', 'c-bad');
    z.telegraph(cells, delay, (cs) => {
      if (e.dead) return;
      e.hidden = false; e.solid = true; e.engaged = true; e.awake = true;
      z.float(e.x, e.y - 1, 'SPLAT', '#9fce8a', 0.8);
      if (cs.some((c) => c.x === z.player.x && c.y === z.player.y)) {
        // anything that falls on you from above: x G.fallScale() (grandpa's umbrella, `brolly`). A drip is all
        // slime and no weight, so under the umbrella it does nothing at all (33-items-v2.md 3, umbrella).
        if (G.fallScale() < 1) { z.float(z.player.x, z.player.y, '0', '#9ad1ff', 0.6); W.log('The drip lands on your umbrella with a slap and slides off.', 'c-good'); console.log('[well] a drip fell on the player and slid off the umbrella (brolly)'); }
        else hurt(e.fallDmg || DRIP_FALL, 'a falling drip');
      }
      // it lands beside you, never around you: slide its body off the player's cell if needed
      if (W.occupies(e, z.player.x, z.player.y)) {
        for (const [dx, dy] of [[2, 0], [-2, 0], [0, 1], [0, -1], [3, 0], [-3, 0]]) {
          const cells = W.spriteCells({ x: e.x + dx, y: e.y + dy, sprite: e.sprite });
          if (cells.every((c) => !z.blocked(c.x, c.y, e) && !(c.x === z.player.x && c.y === z.player.y))) { e.x += dx; e.y += dy; break; }
        }
      }
      laySlime(z, W.spriteCells(e));
    }, '#7fae6a');
  }
  G.registerEnemy({ id: 'drip', name: 'drip', glyph: 'd', color: '#7fae6a', hp: 22, atk: DRIP_OOZE, def: 1, speed: 0.7, attackSpeed: 0.6, sight: 7,
    sprite: DRIP, footprint: true, hidden: true, solid: false,
    drops: { fireflies: [3, 5] }, desc: 'A lump of slime that was on the ceiling a moment ago. It leaves a trail.',
    onFlash(e, z) { if (!e.awake && !e.falling) dripFall(e, z, 0.5); },
    ai(e, z, dt) {
      if (!e.awake) {
        e.engaged = false;
        if (e.falling) return;
        const d = man(e, z.player);
        e.plipT = (e.plipT || 0) - dt;
        if (d <= W.S(7) && e.plipT <= 0) { e.plipT = 1.1; z.float(e.x, e.y, '\'', '#8fc6a0', 0.5, true); }
        if (d <= W.S(2) + 1) dripFall(e, z, 0.85);
        return;
      }
      const at = W.spriteCells(e);
      W.ai.chase(e, z, dt);
      if (W.spriteCells(e).some((c, i) => c.x !== at[i].x || c.y !== at[i].y)) laySlime(z, at);   // the cells it oozed off
    } });

  // --- shades: 2x2, two pale eyes over a smear of dark. Need light to be hurt (the dark room; the zone's one
  // light-needing kind). Next to you a shade rears up (SHADE_REAR, 0.4 s: the tell), then touches you: SHADE_TOUCH and
  // a shove SHADE_SHOVE cells away from the nearest lit lamp (out of the light you need; away from the shade if no lamp
  // is lit nearby), and `slowed` SHADE_SLOW s.
  const SHADE_SPR = ['°°', 'ss'], SHADE_REAR = ['°°', 'SS'];
  const SHADE_TOUCH = 12, SHADE_REAR_T = 0.4, SHADE_SHOVE = 2, SHADE_SLOW = 2;
  G.registerEnemy({ id: 'shade', name: 'shade', glyph: 's', color: '#9a82e0', hp: 30, atk: SHADE_TOUCH, speed: 1.4, sight: 7, shadow: true,
    sprite: SHADE_SPR, spriteAnchor: { x: 0, y: 1 }, footprint: true,
    drops: { fireflies: [4, 7] }, desc: 'A piece of the dark that got ideas. Your blows pass through it unless a lamp or a flash lights it up. (F: flash)' });
  // The well's shades fix their own stats, in case another zone registers `shade` too.
  // The dark room's rule (the zone's challenge): your own lantern is NOT enough, even point blank
  // (the engine's `shadow` check counts the player's light, which at scale 2 passes when adjacent).
  // A blow lands only where other light reaches the shade: the lamp, or a flash's burst.
  const SHADE_ENV_MIN = 0.35;
  function shadeDamage(e, amount, opts, z) {
    if (opts.src === 'flash' || opts.pierce) return amount;
    const lit = W.spriteCells(e).some((c) => z.envLightAt(c.x, c.y) >= SHADE_ENV_MIN);
    if (lit) return amount;
    z.float(e.x, e.y, '~', '#8c86a8', 0.6);
    W.logOnce('shadelantern', 'Your blow passes straight through the shade, because your lantern isn\'t enough light for it.', 'muted');
    return 0;
  }
  const nextTo = (e, z) => W.spriteCells(e).some((c) => Math.abs(c.x - z.player.x) + Math.abs(c.y - z.player.y) === 1);
  function shadeTouch(e, z) {
    const p = z.player;
    let lamp = null, bd = Infinity;
    for (const l of z.entities) if (l.kind === 'lamp' && l.isLit) { const d = Math.hypot(l.x - p.x, l.y - p.y); if (d < bd) { bd = d; lamp = l; } }
    const from = lamp && bd <= W.S(12) ? lamp : { x: e.x, y: e.y };
    let dx = Math.sign(p.x - from.x), dy = Math.sign(p.y - from.y);
    if (!dx && !dy) dx = Math.sign(p.x - e.x) || 1;
    const n = W.hurtPlayer(Math.max(1, Math.round(W.afterDef(SHADE_TOUCH) * G.rand(0.9, 1.1))), 'a shade', { hit: true, by: e, knock: { dx, dy, n: SHADE_SHOVE } });
    if (!(n > 0)) return;
    W.status.add('slowed', { s: SHADE_SLOW });
    if (from === lamp) W.logOnce('shade:shove', 'The shade\'s touch shoves you away from the lamp, and your legs go heavy.', 'c-bad');
    else W.logOnce('shade:shove0', 'The shade\'s touch shoves you back, and your legs go heavy.', 'c-bad');
  }
  function shadeAI(e, z, dt) {
    if (e.rearT > 0) {
      if ((e.rearT -= dt) > 0) return;
      e.sprite = SHADE_SPR;
      if (nextTo(e, z)) shadeTouch(e, z);
      return;
    }
    if (!e.engaged) return W.ai.wander(e, z, 0.25);
    if (nextTo(e, z)) {   // never the engine's bump: it rears up first
      if (!(e.atkCd > 0)) { e.rearT = SHADE_REAR_T; e.sprite = SHADE_REAR; e.atkCd = 1 / e.attackSpeed; z.float(e.x, e.y - 2, '!', '#d8ccff', 0.4); W.logOnce('shade:rear', 'A shade rears up over you.', 'c-bad'); }
      return;
    }
    W.ai.chase(e, z, dt);
  }
  const SHADE = { kind: 'enemy', enemy: 'shade', name: 'shade', hp: 30, atk: SHADE_TOUCH, def: 0, speed: 1.4, sight: 7, shadow: true, onDamage: shadeDamage, ai: shadeAI,
    sprite: SHADE_SPR, spriteAnchor: { x: 0, y: 1 }, footprint: true, spriteColor: (ch) => (ch === '°' ? '#d8ccff' : '#6a58a8'), drops: { fireflies: [30, 42] } };   // 51-bosses-economy.md section 2

  // ======================================================================
  // OLD GULP (design: docs/wiki/51-bosses-economy.md 1.1 "What goes down"; as built: 20-world.md "well3").
  // One enemy with a 15x6 sprite and a footprint (hit any part of him). The anchor is the middle of his
  // mouth. He never walks: he moves by belly flops, and by hops while he has the hiccups.
  //   e.state: idle (picks tongue | flop | gape every `cycle` s) | gape | tongue | air (mid flop) | hic.
  //   e.wet: soaked (75% of blows slide off, the rest do 1) | damp (half damage) | dry (full damage).
  //     Hiccups make him dry; when they end he is damp for DAMP_T s, then soaked. LANDING in water (a flop
  //     or a hop: puddle under his belly, or any of him against the deep pool) soaks him at once.
  //   gape: at the end he swallows the brightest light within LIGHT_REACH cells of his mouth: a lit drowned
  //     lamp he hasn't swallowed in the last SOUR_T s beats your lantern (hiccups + LAMP_BURN; the lamp goes
  //     out). A flash with his mouth in its light first: hiccups + FLASH_BURN. Neither: he swallows your
  //     light (dark, heals GULP_HEAL, his next tongue shows only the cells by his mouth).
  //   hic: every HOP_EVERY s he hops toward you (footprint + ring telegraphed HOP_TELL s, HOP_DMG raw).
  //   Every flop leaves a puddle (his silhouette, PUDDLE_T s) drawn with the legend tile 'q', a floor
  //   tile that looks like water. Not '≈': that is the wade tile, which blocks players without wellies
  //   and would break landFree for his own landings.
  //   50%: he coughs up three frogs that bite your light. 25%: every flop shakes two drips off the roof.
  // His wants (docs/wiki/52-enemy-behaviour.md 4.1, behaviour step 2):
  //   spit: you stand more than SPIT_FAR from his mouth and he isn't gaping: SPIT_CHANCE of his turns he puffs his
  //     cheeks (GULP_PUFF, SPIT_WIND s), PTOO, and lobs a glob (W.lob, SPIT_T s, landing shadow) at where you stood; it
  //     lands as a SPIT_W x SPIT_H puddle (his 'q' puddles) and does SPIT_DMG if you are under it (falls, blockable).
  //   water: while hiccuping, a hop goes toward you only if you are within HOP_PULL of his mouth (the light pulls him);
  //     otherwise toward the nearest water (pool edge or puddle), his eyes turned to it (GULP_HIC_L / _R).
  //   tongue: a grab also swallows TONGUE_FF of the jar (at most TONGUE_FF_MAX; z.data.gulpAteFF, kept across resets)
  //     and heals TONGUE_HEAL; he gives every one back when he dies.
  //   frogs (50%): a frog that bit your light carries it back to him and he eats it (+FROG_FEED; frogFeed above).
  //   fake gape (25%): after FAKE_AFTER gapes in a row answered with a flash, his next gape is a fake (GULP_FAKE: no
  //     glow in his throat). FAKE_T s in, or at a flash, it snaps shut and he tongues at once (FAKE_TONGUE s tell). A
  //     lamp he swallows, a gape you let pass, or the fake itself resets the count.
  //   turn moment: entering a phase he stops for TURN_T s (no attacks) with its line.
  // Squares (52 rule 1, two): the tongue lane and the flop silhouette. Hop landings, the flop's splash ring and the
  // spit are landing shadows.
  // A reset (leave well3, or die) rebuilds the zone: full hp, puddles gone, lamps as you left them.
  // ======================================================================
  const GULP_IDLE = [
    '   .-.   .-.   ',
    '  ( o )-( o )  ',
    ' /           \\ ',
    '(   `-----\'   )',
    ' \\___________/ ',
    '  /_/     \\_\\  '];
  const GULP_GAPE = [
    '   .-.   .-.   ',
    '  ( O )-( O )  ',
    ' / .-------. \\ ',
    '( (  * * *  ) )',
    ' \\ `-------\' / ',
    '  /_/     \\_\\  '];
  const GULP_TONGUE = [
    '   .-.   .-.   ',
    '  ( o )-( o )  ',
    ' /(         )\\ ',
    '(   `=====`   )',
    ' \\___________/ ',
    '  /_/     \\_\\  '];
  const GULP_HIC = [
    '   .-.   .-.   ',
    '  ( - )-( - )  ',
    ' /           \\ ',
    '(     `o\'     )',
    ' \\___________/ ',
    '  /_/     \\_\\  '];
  // hiccuping, his eyes turned to the water on that side (he hops toward it next)
  const GULP_HIC_L = GULP_HIC.map((r, j) => (j === 1 ? '  (-  )-(-  )  ' : r));
  const GULP_HIC_R = GULP_HIC.map((r, j) => (j === 1 ? '  (  -)-(  -)  ' : r));
  // the fake gape: mouth wide, nothing shining in his throat
  const GULP_FAKE = GULP_GAPE.map((r, j) => (j === 3 ? '( (         ) )' : r));
  // cheeks puffed, about to spit
  const GULP_PUFF = [
    '   .-.   .-.   ',
    '  ( o )-( o )  ',
    ' (( )     ( )) ',
    '((   `-o-\'   ))',
    ' \\___________/ ',
    '  /_/     \\_\\  '];
  const GA = { x: 7, y: 3 };
  const WET = '#7fb06a', DAMP = '#9aa874', DRY = '#b4ab7c';
  const GULP_HP = 420;
  const LIGHT_REACH = 22;          // fine cells, mouth to lamp: from the middle (GULP_AT) both drowned lamps (~18) are in reach, from a side only the near one
  // The flash and the lamps are the setup, blows while he's dry the damage (coordinator retune, behaviour step: at 25 / 40
  // the burns did ~90% of his hp in every bot fight, so a standing flasher and the dance were a few burns apart).
  // DRY_MUL: a blow on him while he's dry lands for this much more (the hiccups jerk him about, his hide is pale and cracked).
  const FLASH_BURN = 10, LAMP_BURN = 15, GULP_HEAL = 30, DRY_MUL = 2;
  const SOUR_T = 30;               // s a swallowed lamp is left alone
  const DAMP_T = 6;                // s damp after the hiccups, then soaked
  const PUDDLE_T = 18;             // s a flop's puddle lasts
  const BELLY_WET = 0.25;          // share of his belly (bottom two rows) on puddle cells that soaks him
  const HOP_FIRST = 1.0, HOP_EVERY = 1.7, HOP_TELL = 0.75, HOP_DMG = 14;   // first 0.6 -> 1.0, every 1.25 -> 1.7 (coordinator retune: room for blows between hops)   // tell 0.45 -> 0.75, every 1.1 -> 1.25 (behaviour step: a stuck Gulp no longer sits still to be hit, so the dance has to dodge every hop)
  const HOP_LEN = [1.5, 2];        // scale-1 cells (the design's 2-3 left no time to hit between hops: tuning in 50-pilot-redesign.md)
  const SWALLOW_DARK = -3, SWALLOW_T = 6;
  // his wants (see the header): numbers are raw, the T1 band (52 section 2a)
  const SPIT_FAR = 6, SPIT_CHANCE = 0.4, SPIT_WIND = 0.4, SPIT_T = 1.0, SPIT_DMG = 12, SPIT_W = 5, SPIT_H = 3;   // SPIT_FAR scale-1 cells
  const HOP_PULL = 6;              // scale-1 cells: your light this close to his mouth pulls a hiccup hop toward you
  const TONGUE_FF = 0.03, TONGUE_FF_MAX = 60, TONGUE_HEAL = 10, CHEW_DMG = 12;
  const FLOP_DMG = 42, SPLASH_DMG = 12, SLAP_DMG = 12;
  const FAKE_AFTER = 3, FAKE_T = 0.8, FAKE_TONGUE = 0.6, TURN_T = 1.3;
  const GULP_FF = 1500, GULP_PENNIES = 20;
  const WET_NAME = { soaked: 'OLD GULP (soaked)', damp: 'OLD GULP (damp)', dry: 'OLD GULP (dry)' };
  function gulpColor(ch, i, j, e) {
    if ((e.state === 'gape' || e.state === 'fake') && j >= 2 && j <= 4 && i >= 2 && i <= 12) return ch === '*' ? '#ffd860' : '#e07a8a';
    if (ch === 'o' || ch === 'O' || ch === '-' && j === 1) return e.wet === 'dry' ? '#d8d0b0' : '#eee6a8';
    if (e.state === 'tongue' && ch === '=') return '#e07a9a';
    return e.wet === 'dry' ? DRY : e.wet === 'damp' ? DAMP : (e.color || WET);
  }
  const cellsAt = (ax, ay, pose) => W.spriteCells({ x: ax, y: ay, sprite: pose || GULP_IDLE, spriteAnchor: GA });
  function landFree(z, e, ax, ay) {
    for (const c of cellsAt(ax, ay)) {
      if (!z.inside(c.x, c.y) || z.tileSolid(c.x, c.y, { swims: false })) return false;
      // his own frogs and drips don't stop a landing: he squashes them (squashAdds)
      if (z.entitiesAt(c.x, c.y).some((o) => o !== e && !o.gulpAdd && (o.solid || o.kind === 'lamp' || o.kind === 'exit' || o.kind === 'sign'))) return false;
    }
    return true;
  }
  const onPlayer = (cells, z) => cells.some((c) => c.x === z.player.x && c.y === z.player.y);
  const adjToBody = (e, z) => W.spriteCells(e).some((c) => Math.abs(c.x - z.player.x) + Math.abs(c.y - z.player.y) === 1);
  const ringAround = (z, body) => {
    const key = new Set(body.map((c) => c.x + ',' + c.y)), ring = [];
    for (const c of body) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = c.x + dx, y = c.y + dy, k = x + ',' + y;
      if (key.has(k) || !z.inside(x, y) || z.tileSolid(x, y, { swims: true })) continue;
      key.add(k); ring.push({ x, y });
    }
    return ring;
  };

  // ---- water: puddles (map 'p', and his flops' 'q') and the deep pool ----
  const isPuddle = (z, x, y) => { const ch = z.tileAt(x, y).ch; return ch === 'p' || ch === 'q'; };
  const byPool = (z, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => z.tileAt(x + dx, y + dy).ch === '~');
  // 'pool' | 'puddle' (a map puddle) | 'flop' (mostly one of his own flop puddles, 'q') | null for his body
  // landing with its anchor at (ax, ay)
  // `skip` (a Set of 'x,y'): puddle cells that don't count (a hop ignores the puddle he hops out of)
  function waterUnder(z, ax, ay, skip) {
    const body = cellsAt(ax, ay);
    if (body.some((c) => byPool(z, c.x, c.y))) return 'pool';
    const belly = body.filter((c) => c.y >= ay + 1), wet = belly.filter((c) => isPuddle(z, c.x, c.y) && !(skip && skip.has(c.x + ',' + c.y)));
    if (wet.length < BELLY_WET * belly.length) return null;
    return wet.filter((c) => z.tileAt(c.x, c.y).ch === 'q').length * 2 > wet.length ? 'flop' : 'puddle';
  }
  function addPuddle(z, cells) {
    const P = z._puddles || (z._puddles = new Map());
    let n = 0;
    for (const c of cells) {
      const k = c.y * z.w + c.x, p = P.get(k);
      if (p) { p.until = z.t + PUDDLE_T; continue; }
      const ch = z.tileAt(c.x, c.y).ch;
      if (ch !== '.' && ch !== 'm' && ch !== 'u') continue;   // already water ('p'), or not plain floor
      P.set(k, { ch, until: z.t + PUDDLE_T });
      z.cells[k] = z.resolveTile('q'); n++;
    }
    if (n) z.invalidate();   // one rebuild for the whole puddle (setTile would rebuild per cell)
  }
  function dryPuddles(z) {
    const P = z._puddles; if (!P || !P.size) return;
    let n = 0;
    for (const [k, p] of P) if (p.until <= z.t) { P.delete(k); z.cells[k] = z.resolveTile(p.ch); n++; }
    if (n) z.invalidate();
  }

  G.registerEnemy({
    id: 'oldgulp', name: 'OLD GULP', glyph: 'w', color: WET, hp: GULP_HP, atk: SLAP_DMG, def: 1, speed: 0, attackSpeed: 0.8, sight: 9, boss: true,
    sprite: GULP_IDLE, spriteAnchor: GA, footprint: true, spriteColor: gulpColor, spriteBg: '#14241a',
    // the piece of sun inside him leaks a little light, so he is a faint shape in the dark
    light: { radius: 3, color: '#ffcf6a', intensity: 0.55, flicker: 0.2 },
    drops: { items: [{ id: 'lens' }, { id: 'sunshard' }, { id: 'bucket' }, { id: 'frogleg', q: 2 }, { id: 'toadstone' }] },
    deathText: 'OLD GULP starts coughing, harder and harder.',
    desc: 'An enormous toad the size of a cart, shiny with slime. There\'s a bucket handle stuck in his teeth.',
    cycle: 2.2, gapeEvery: 8, gapeTime: 1.7, hicTime: 5, tongueDmg: 26, flopTime: 1.3, tongueTime: 0.75,
    phases: [
      { at: 0.5, cycle: 1.8, gapeEvery: 7, flopTime: 1.15, tongueTime: 0.65, color: '#8fc060', text: 'Old Gulp puffs up with rage and starts moving faster.', onEnter: (e, z) => { phaseTurn(e, z); coughFrogs(e, z); } },
      { at: 0.25, cycle: 1.5, gapeEvery: 6, gapeTime: 1.5, hicTime: 4.5, flopTime: 1.05, tongueTime: 0.6, color: '#a0c858', text: 'Old Gulp is wheezing now, and every time he lands, bits of the roof come down. He looks at your jar for a long moment.', onEnter: phaseTurn },
    ],
    onNotice(e, z) {
      if (e.greeted) return;   // the engine re-notices after 3 s out of sight; greet once per fight
      e.greeted = true;
      if (z.data.gulpMet) { W.log('OLD GULP: "YOU AGAIN."', 'c-bad'); return; }
      z.data.gulpMet = true;
      G.discover('n_gulp');
      console.log('[well3] Old Gulp noticed the player');
      G.ui.dialog([
        { who: '', text: 'Something in the dark opens two eyes the size of dinner plates.' },
        { who: 'OLD GULP', text: 'YOU.\n\nYes, YOU.\n\nYOU\'RE the one who keeps THROWING THINGS.' },
        { who: 'OLD GULP', text: 'Do you know what it\'s like, to sit at the bottom of a well, minding your own business, and get rained on by little lights? EVERY DAY?\n\nI can\'t leave them alone. Anything that shines, I have to swallow it. They give me the most terrible hiccups. That\'s not the point.' },
        { who: '', text: 'He shifts his enormous, shining bulk. Somewhere inside him, something goes "clank", and something else glows. He\'s staring at your lantern.' },
      ]);
    },
    onFlash(e, z) {
      e.stun = 0;   // the engine dazes every flashed creature 0.8 s; a flash does nothing to him but the hiccups
      if (e.state === 'air') return;
      if (e.state === 'gape') { hiccup(e, z, 'flash'); burn(e, z, FLASH_BURN); return; }
      if (e.state === 'fake') { snapShut(e, z, true); return; }
      // said on every wasted flash (a few seconds apart, on game time: logOnce runs on the wall clock, so a
      // step-by-step player saw it once and never again). It's the failure line for the flash route.
      if (e.state !== 'hic') flashHint('gulpshut', 'Old Gulp blinks at the flash with his mouth shut tight.');
    },
    onDamage(e, amount, opts, z) {
      if (e.state === 'air') return 0;
      if (opts.src === 'burn') return amount;
      if (e.wet === 'dry') return amount * DRY_MUL;
      if (e.wet === 'damp') {
        W.hint('His hide is going slimy again, and your blows only half land.', 'gulpdamp');
        return Math.max(1, amount * 0.5);
      }
      // soaked: most blows slide off
      e.slides = (e.slides || 0) + 1;
      const at = opts.at || { x: e.x, y: e.y };
      if (Math.random() < 0.75) {
        z.float(at.x, at.y, 'slip', '#9ad1c0', 0.6);
        if (e.slides === 1) W.hint('Your blow slides off his wet hide.');
        else if (e.slides % 12 === 0) W.log(G.pick(['He\'s too slick to hurt, and the slime just closes over.', 'Your blows skid off his wet hide.', 'Nothing sticks to him while he\'s this wet.']), 'muted');
        return 0;
      }
      return 1;
    },
    onTick: gulpTimers,
    ai: gulpAI,
    onDeath: gulpDeath,
  });

  // his pose, and everything that shows how wet he is (colour, body tint, the name on the boss bar)
  function setPose(e, pose) { if (pose) e.sprite = pose; paint(e); }
  function paint(e) {
    if (!e.wet) e.wet = 'soaked';
    e.name = WET_NAME[e.wet];
    e.spriteBg = e.wet === 'dry' ? '#2c2818' : e.wet === 'damp' ? '#1f2618' : '#14241a';
    e.helpless = e.state === 'hic' ? 'hiccuping' : null;   // gear ability `woodsman`
  }
  function soak(e, z, why) {
    if (e.wet === 'soaked') return;
    e.wet = 'soaked'; e.dampT = 0; paint(e);
    G.addCount('gulpSoaked');
    console.log('[well3] Old Gulp landed in water (' + why + ') and is soaked again');
    W.hint(why === 'pool' ? 'Old Gulp lands against the pool, splashes himself, and comes up shining wet again.'
      : why === 'flop' ? 'Old Gulp comes down in the puddle his own belly flop left, and comes up shining wet again.'
      : 'Old Gulp flops into the puddle and comes up shining wet again.');
    z.float(e.x, e.y - 4, 'SPLOSH', '#9ad1ff', 0.9);
  }
  function burn(e, z, n) { if (!e.dead) W.damageEnemy(e, n, { src: 'burn' }); }
  function hiccup(e, z, why) {
    e.state = 'hic'; e.hicT = e.hicTime; e.hopT = HOP_FIRST; e.hopping = false; e.wet = 'dry'; e.dampT = 0;
    e.flashStreak = why === 'flash' ? (e.flashStreak || 0) + 1 : 0;   // the fake gape reads this (FAKE_AFTER)
    setPose(e, GULP_HIC);
    G.addCount('gulpHics');
    console.log('[well3] Old Gulp hiccups (' + why + ')');
    if (why === 'lamp') W.hint('Old Gulp gulps the flame right out of the lamp, and the lamp goes dark. HIC! His whole body jerks, and his hide goes pale and dry.');
    else flashHint(null, 'The flash goes straight down his open throat. HIC! His whole body jerks, and his hide goes pale and dry.');
  }
  // the light he would swallow now: the nearest lit, shining drowned lamp in reach that isn't sour, else
  // null (your lantern)
  function gapeLamp(e, z, sourToo) {
    let best = null, bd = Infinity;
    for (const l of z.entities) {
      if (l.kind !== 'lamp' || !l.isLit || !l.light || l.dead) continue;
      if (!sourToo && (e.sour[l.id] || 0) > z.t) continue;
      const d = Math.hypot(l.x - e.x, l.y - e.y);
      if (d <= LIGHT_REACH && d < bd) { best = l; bd = d; }
    }
    return best;
  }
  function gape(e, z) {
    e.lastGape = z.t;
    // the fake (25%): he has seen the jar every time lately, so he opens up with nothing shining in his throat
    if (e.phase >= 2 && (e.flashStreak || 0) >= FAKE_AFTER) {
      e.state = 'fake'; e.gapeT = FAKE_T; e.flashStreak = 0; setPose(e, GULP_FAKE);
      z.float(e.x, e.y - 4, 'HHHHNNNGGG', '#9ab86a', 1.0);
      G.addCount('gulpFake');
      if (!z.data.gulpFakeSeen) { z.data.gulpFakeSeen = true; W.log('Old Gulp opens his mouth wide and leans toward your light, but nothing shines in his throat.', 'c-bad'); }
      else W.log('Old Gulp opens his mouth wide and leans toward your light.', 'c-bad');
      console.log('[well3] Old Gulp fakes a gape (the last', FAKE_AFTER, 'gapes were answered with a flash)');
      return;
    }
    e.state = 'gape'; e.gapeT = e.gapeTime;
    setPose(e, GULP_GAPE);
    z.float(e.x, e.y - 4, 'HHHHNNNGGG', '#9ab86a', 1.4);
    W.log(gapeLamp(e, z) ? 'Old Gulp opens his mouth wide and leans toward the lit lamp. There\'s a glow deep down his throat.'
      : 'Old Gulp opens his mouth wide and leans toward your light. There\'s a glow deep down his throat.', 'c-bad');
  }
  function swallow(e, z) {
    const lamp = gapeLamp(e, z);
    if (lamp) {
      lamp.isLit = false; lamp.light = null; lamp.color = '#5d5850'; lamp._rgb = hexRgb('#5d5850');
      if (z.data.lit) delete z.data.lit[lamp.id];
      (z.data.gulpAte || (z.data.gulpAte = {}))[lamp.id] = true;   // said again when you come back (well3 onEnter)
      if (!(z.player.x === lamp.x && z.player.y === lamp.y)) lamp.solid = true;
      e.sour[lamp.id] = z.t + SOUR_T;
      console.log('[well3] Old Gulp swallowed', lamp.id, '(sour for', SOUR_T, 's)');
      hiccup(e, z, 'lamp'); burn(e, z, LAMP_BURN);
      return;
    }
    // a lamp he swallowed lately is lit and in reach, and he won't touch it: say so, it's why he went for you
    if (gapeLamp(e, z, true)) W.log('Old Gulp looks at the lamp he swallowed and shudders. He won\'t touch that one again for a while.', 'muted');
    e.state = 'idle'; setPose(e, GULP_IDLE);
    W.log('GULP. He swallows the light out of your lantern and looks better for it.', 'c-bad');
    // the failure line for the flash route: a lantern's glow only feeds him. It echoes grandpa's scratches in
    // well1 ("If you need light all at once, open the jar a crack"), without naming the jar.
    e.missed = (e.missed || 0) + 1;
    if (e.missed <= 2 || e.missed % 4 === 0) W.hint('A lantern\'s glow only feeds him. It would take a lot of light all at once to upset his stomach.');
    W.status.add('dark', { n: -SWALLOW_DARK, s: SWALLOW_T });
    e.flashStreak = 0;
    e.hp = Math.min(e.maxHp, e.hp + GULP_HEAL);
    z.float(e.x, e.y - 1, '+' + GULP_HEAL, '#9ab86a', 0.9);
    e.darkTongue = true;   // his next tongue: only the cells by his mouth show
    console.log('[well3] Old Gulp swallowed the player\'s light, healed to', e.hp);
    if (e.light) { e.light = W.light({ radius: 4, color: '#ffcf6a', intensity: 1.3, flicker: 0.2 }); e._glowBack = SWALLOW_T; }
    for (const l of z.entities) if (l.kind === 'lamp' && l.isLit && l.light) { l._savedLight = l.light; l.light = null; l._lightBack = SWALLOW_T; }
  }
  // timers that must run even while the engine's stun (from a flash) skips the AI
  // A lamp he swallowed lately is 'sour' to him for SOUR_T s and he won't take it again: show it (a cold
  // playtester: 'the lamp does not show whether it is on cooldown'). A sickly green wisp rises off a sour
  // lamp now and then, and its description says so (see the lamp specs' desc).
  // (Until 2026-11-28 this looked for enemy 'gulp' instead of 'oldgulp', so no wisp ever showed.)
  const liveGulp = (z) => z && z.entities.find((q) => q.enemy === 'oldgulp' && !q.dead);
  function sourTells(z) {
    const g = liveGulp(z); if (!g || !g.sour) return;
    if (z.t < (z._sourAt || 0)) return; z._sourAt = z.t + 1.2;
    for (const id in g.sour) {
      if (g.sour[id] <= z.t) continue;
      const l = z.find(id); if (l && z.los[l.y * z.w + l.x] === 1) z.float(l.x, l.y - 1, '~', '#9ab86a', 0.9);   // in sight, lit or not: the wisp shows in the dark
    }
  }
  // Sitting in water shows: his puddle is hidden under his body, so ripples ('~') come out round his feet
  // while his belly sits in a puddle (waterUnder at his own spot). A cold playtester 'never found a spot where
  // he stayed dry': his own flop puddle was invisible under him, and a sideways hop lands back in it.
  function seatTells(z) {
    const g = liveGulp(z); if (!g || g.state === 'air' || g.hidden) return;
    if (z.t < (z._seatAt || 0)) return; z._seatAt = z.t + 0.7;
    if (!waterUnder(z, g.x, g.y)) return;
    for (const [dx, dy] of [[-8, 1], [-8, 2], [8, 1], [8, 2], [-3, 3], [0, 3], [3, 3]]) {
      const x = g.x + dx, y = g.y + dy;
      if (z.inside(x, y) && !z.tileSolid(x, y) && z.los[y * z.w + x] === 1 && !W.occupies(g, x, y)) z.float(x, y, '~', '#7ab8e0', 0.6, true);
    }
  }
  const lampSourLeft = (z, id) => { const g = liveGulp(z); return g && g.sour && g.sour[id] > z.t ? Math.ceil(g.sour[id] - z.t) : 0; };
  function initGulp(e) { if (!e.sour) { e.sour = {}; e.wet = e.wet || 'soaked'; paint(e); } }
  function gulpTimers(e, dt, z) {
    initGulp(e);
    for (const l of z.entities) if (l._lightBack > 0 && (l._lightBack -= dt) <= 0) { if (l.isLit) l.light = l._savedLight; l._savedLight = null; }
    if (e._glowBack > 0 && (e._glowBack -= dt) <= 0) e.light = W.light({ radius: 3, color: '#ffcf6a', intensity: 0.55, flicker: 0.2 });
    if (e.wet === 'damp' && e.state !== 'hic' && (e.dampT -= dt) <= 0) {
      e.wet = 'soaked'; paint(e);
      W.log('Old Gulp\'s hide is slick and shining again.', 'muted');
    }
    if (e.state === 'hic') {
      e.hicT -= dt; e.hopT -= dt;
      if (e.hopT <= 0 && !e.hopping && e.hicT > HOP_TELL) { e.hopT = HOP_EVERY; hop(e, z); }
      if (e.gaveUp) { e.gaveUp = false; return; }
      if (e.hicT <= 0 && !e.hopping) {
        e.state = 'idle'; e.cd = e.cycle;
        if (e.wet === 'dry') { e.wet = 'damp'; e.dampT = DAMP_T; }
        setPose(e, GULP_IDLE);
        W.log(e.wet === 'damp' ? 'Old Gulp swallows the last hiccup and jumps at you. His hide is already going slimy again.' : 'Old Gulp swallows the last hiccup and jumps at you.', 'c-bad');
        // he comes out of the hiccups angry: a quicker flop at whoever was hitting him
        const ft = e.flopTime; e.flopTime = ft * 0.8; flop(e, z); e.flopTime = ft;
      }
    }
    if (e.turnT > 0) e.turnT -= dt;   // a phase's turn moment counts down whatever he is doing; gulpAI holds his attacks
    if (e.state === 'gape') {
      e.gapeT -= dt;
      if (e.gapeT <= 0) swallow(e, z);
    }
    if (e.state === 'fake' && (e.gapeT -= dt) <= 0) snapShut(e, z, false);
    if (e.state === 'spit' && (e.spitT -= dt) <= 0) throwSpit(e, z);
  }
  // the fake gape ends: on a flash or after FAKE_T s he snaps his mouth shut and tongues at once
  function snapShut(e, z, flashed) {
    e.state = 'idle'; setPose(e, GULP_IDLE); e.cd = e.cycle;
    if (flashed) flashSay(null, 'He shuts his mouth on the flash.', 'c-bad');
    else W.log('He snaps his mouth shut.', 'c-bad');
    console.log('[well3] fake gape over (' + (flashed ? 'flashed' : 'not flashed') + '): tongue at once');
    if (!tongue(e, z, FAKE_TONGUE)) { e.state = 'idle'; setPose(e, GULP_IDLE); }
  }
  // spit (his wants, see the header): the wind-up is the puffed-cheeks pose for SPIT_WIND s, then the lob
  function spit(e, z) {
    e.state = 'spit'; e.spitT = SPIT_WIND; e.spitAt = { x: z.player.x, y: z.player.y }; setPose(e, GULP_PUFF);
    z.float(e.x, e.y - 4, 'mmf', '#9ab86a', 0.5);
  }
  function throwSpit(e, z) {
    e.state = 'idle'; setPose(e, GULP_IDLE);
    const to = e.spitAt, cells = [];
    for (let y = to.y - (SPIT_H >> 1); y <= to.y + (SPIT_H >> 1); y++) for (let x = to.x - (SPIT_W >> 1); x <= to.x + (SPIT_W >> 1); x++) if (z.inside(x, y) && !z.tileSolid(x, y)) cells.push({ x, y });
    z.float(e.x, e.y - 4, 'PTOO', '#c0e0a0', 0.8);
    G.addCount('gulpSpat');
    W.logOnce('gulp:spit', 'Old Gulp puffs out his cheeks and spits a glob of slime at you. PTOO.', 'c-bad');
    W.lob(z, { x: e.x, y: e.y + 2 }, to, SPIT_T, { cells, damage: SPIT_DMG, falls: true, blockable: true, name: 'Old Gulp\'s spit', by: e, glyph: 'o', color: '#a8d890', shadowColor: '#24404e',
      onLand: (zz, cs, hit) => { addPuddle(zz, cs); if (hit) W.logOnce('gulp:spithit', 'The spit lands on you with a splat, and the floor round you is a puddle now.', 'c-bad'); } });
    console.log('[well3] Old Gulp spat at', to.x + ',' + to.y);
  }
  // entering a phase: he stops for TURN_T s with its line, so you see the rules change (52 rule 7)
  function phaseTurn(e, z) { e.turnT = TURN_T; console.log('[well3] Old Gulp phase', e.phase, 'turn'); }
  // anything of his own (a frog, a fallen drip) that wandered under him while he was in the air is squashed
  function squashAdds(e, z, body) {
    const under = new Set(body.map((c) => c.x + ',' + c.y));
    for (const o of z.entities.slice()) {
      if (!o.gulpAdd || o.dead || o.hidden || !W.spriteCells(o).concat([{ x: o.x, y: o.y }]).some((c) => under.has(c.x + ',' + c.y))) continue;
      W.logOnce('gulpsquash', 'Old Gulp lands on one of his own ' + (o.gulpAdd === 'frog' ? 'frogs' : 'drips') + ' and squashes it flat.', 'muted');
      o.drops = {};   // squashed by him, not killed by you: no fireflies or frogleg
      W.damageEnemy(o, 999, { src: 'burn', pierce: true });
    }
  }
  // push the player out from under his body to the nearest free cell
  function squeezeOut(e, z) {
    const P = z.player;
    for (let r = 1; r <= 8; r++) {
      const free = [];
      for (let y = P.y - r; y <= P.y + r; y++) for (let x = P.x - r; x <= P.x + r; x++)
        if (Math.abs(x - P.x) + Math.abs(y - P.y) === r && z.inside(x, y) && !z.blocked(x, y) && !W.occupies(e, x, y)) free.push({ x, y });
      if (free.length) { W.teleport(free[0].x, free[0].y); return; }
    }
  }
  // a hiccup hop: HOP_LEN scale-1 cells toward you on screen (3-4 fine cells across, ~2 rows down),
  // shorter if something is in the way. He stays where he is (and can be hit) until he lands.
  // where a hiccup hop goes: toward you if you're within HOP_PULL of his mouth (your light pulls him, as the gape
  // does), else toward the nearest water from his mouth (a pool-edge or puddle cell), with his eyes turned to it
  function hopGoal(e, z) {
    const P = z.player;
    if (W.screenDist(P.x - e.x, P.y - e.y) <= W.S(HOP_PULL)) return { x: P.x, y: P.y, you: true };
    let best = null, bd = Infinity;
    for (let y = e.y - 18; y <= e.y + 18; y++) for (let x = e.x - 34; x <= e.x + 34; x++) {
      if (!z.inside(x, y) || W.occupies(e, x, y) || z.tileSolid(x, y) || !(isPuddle(z, x, y) || byPool(z, x, y))) continue;
      const d = W.screenDist(x - e.x, y - e.y);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    return best || { x: P.x, y: P.y, you: true };
  }
  function hop(e, z) {
    const P = hopGoal(e, z), K = W.CELL_ASPECT;
    console.log('[well3] hiccup hop toward', P.you ? 'you' : 'the water at ' + P.x + ',' + P.y, '(you are ' + (W.screenDist(z.player.x - e.x, z.player.y - e.y) / W.scale()).toFixed(1) + ' cells from his mouth; the pull reaches ' + HOP_PULL + ')');
    if (!P.you) {
      setPose(e, P.x < e.x ? GULP_HIC_L : GULP_HIC_R);
      G.addCount('gulpWaterHop');
      if (!e.saidWater) { e.saidWater = true; W.log('Old Gulp looks over at the ' + (byPool(z, P.x, P.y) ? 'pool' : 'puddle') + '.', 'c-bad'); }
    } else setPose(e, GULP_HIC);
    const sx = P.x - e.x, sy = (P.y - e.y) * K, len = Math.hypot(sx, sy) || 1, h = W.S(G.rand(HOP_LEN[0], HOP_LEN[1]));
    const dx = sx / len * h, dy = sy / len * h / K;
    // straight at you, else (against a wall or a fallen block) along whichever axis is still open. A hop stops short of
    // landing right on top of you when it can (it lands beside you: one step out of the splash ring dodges it; a
    // 15x6 body coming down on you couldn't be dodged in its tell), and only lands on you when nothing shorter fits.
    let to = null;
    for (const short of [true, false]) for (const [mx, my] of [[1, 1], [1, 0], [0, 1]]) for (const k of [1, 0.7, 0.4]) {
      const ax = e.x + Math.round(dx * mx * k), ay = e.y + Math.round(dy * my * k);
      if (!to && (ax !== e.x || ay !== e.y) && landFree(z, e, ax, ay) && !(short && onPlayer(cellsAt(ax, ay), z))) to = { ax, ay };
    }
    z.float(e.x, e.y - 4, 'HIC!', '#e8e0a0', 0.7);
    // blocked the way he wants to go: any other way with room, at the same length
    if (!to) for (const k of [1, 0.6, 0.3]) for (const [mx, my] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ax = e.x + Math.round(mx * h * k * (my ? 0.7 : 1)), ay = e.y + Math.round(my * h * k / K * (mx ? 0.7 : 1));
      if (!to && (ax !== e.x || ay !== e.y) && landFree(z, e, ax, ay)) { to = { ax, ay }; console.log('[well3] hiccup hop: blocked toward the goal, hops', mx + ',' + my, 'x' + k, 'instead'); }
    }
    // wedged (a wall or a fallen block every way): he gives the hiccups up and flops instead, so a stuck Gulp never
    // sits there being hit (52 4.1: the corner hugger)
    if (!to) {
      console.log('[well3] hiccup hop: no room toward', P.you ? 'the player' : 'the water', 'from', e.x + ',' + e.y, '- he gives up the hiccups and flops');
      e.hicT = 0; e.state = 'idle'; e.wet = 'damp'; e.dampT = DAMP_T; setPose(e, GULP_IDLE);
      W.log('Old Gulp swallows the last hiccup, wriggles round and jumps at you.', 'c-bad');
      e.gaveUp = true;   // gulpTimers: the hiccups are over, don't end them a second time (the angry flop) this frame
      if (!flop(e, z)) e.cd = 0.5;
      return;
    }
    e.hopping = true;
    const body = cellsAt(to.ax, to.ay), ring = ringAround(z, body);
    // a hop out of a puddle splashes it out from under him: the puddle he takes off from doesn't wet his landing (the
    // one he lands back in later does). Without this, his first hop off his own flop puddle soaked him almost every time.
    const from = new Set(cellsAt(e.x, e.y).map((c) => c.x + ',' + c.y));
    // the warning shows where he lands (bright) apart from the ring he splashes (dim), and its colour says
    // whether that spot is wet (blue: he'll come up slick again) or dry (gold)
    const wetLanding = !!waterUnder(z, to.ax, to.ay, from);
    z.telegraph(ring, HOP_TELL, () => {}, wetLanding ? '#2c4658' : '#4a4026', { style: 'shadow' });
    z.telegraph(body, HOP_TELL, () => {
      e.hopping = false;
      if (e.dead || e.state !== 'hic') return;
      e.x = to.ax; e.y = to.ay;
      z.float(to.ax, to.ay - 4, 'flomp', '#d8d0a0', 0.6);
      squashAdds(e, z, body);
      if (onPlayer(body, z)) { hurt(HOP_DMG, 'Old Gulp hopping'); W.logOnce('gulphop', 'He hiccups so hard he hops, and he comes down on you.', 'c-bad'); squeezeOut(e, z); }
      else if (onPlayer(ring, z)) hurt(HOP_DMG, 'Old Gulp hopping');
      const w = waterUnder(z, to.ax, to.ay, from);
      if (w) soak(e, z, w);
    }, wetLanding ? '#20506e' : '#5a4818', { style: 'shadow' });
  }
  // the edge of the deep pool nearest his mouth, where he spits out whatever his tongue caught
  function spitSpot(e, z) {
    let best = null, bd = Infinity;
    for (let y = GULP_AT.y - 14; y <= GULP_AT.y; y++) for (let x = GULP_AT.x - 24; x <= GULP_AT.x + 24; x++) {
      if (!z.inside(x, y) || z.blocked(x, y) || W.occupies(e, x, y) || !byPool(z, x, y)) continue;
      const d = Math.hypot(x - e.x, y - e.y);
      if (d < bd) { best = { x, y }; bd = d; }
    }
    return best;
  }
  function tongueGrab(e, z) {
    hurt(e.tongueDmg, 'Old Gulp\'s tongue');
    if (z.dying) return;
    // gear ability `slippery` (Mags' toad ring): the tongue can't get a grip, so it's only the hit
    if (G.pullScale() < 1) {
      W.log('THWAP. The tongue gets you, but it slides straight off and can\'t get a grip.', 'c-bad');
      console.log('[well3] tongue grab broken (slippery)');
      return;
    }
    hurt(CHEW_DMG, 'Old Gulp chewing');
    if (z.dying) return;
    const spot = spitSpot(e, z);
    if (spot) W.teleport(spot.x, spot.y);
    W.status.add('slowed', { s: 3 });
    W.log('THWAP. The tongue wraps round you and yanks you into his mouth. He chews, makes a face, and spits you out by the pool, dripping with slime.', 'c-bad');
    // his tongue eats light: a mouthful of the jar goes down with you, and he keeps it (given back when he dies)
    const n = Math.min(TONGUE_FF_MAX, Math.floor(G.ff() * TONGUE_FF));
    if (n > 0) {
      G.spend(n); z.data.gulpAteFF = (z.data.gulpAteFF || 0) + n; G.addCount('gulpTongueFF');
      z.float(e.x, e.y - 1, '-' + n, '#f4d35e', 1.0);
      W.log('He keeps ' + n + ' of your fireflies. You can see them glowing through his cheeks.', 'c-bad');
    }
    const h = Math.min(TONGUE_HEAL, e.maxHp - e.hp); e.hp += h; if (h > 0) z.float(e.x, e.y - 3, '+' + h, '#9ab86a', 0.9);
    console.log('[well3] tongue grab: chewed, spat out at', spot && spot.x + ',' + spot.y, '; swallowed', n, 'ff (held', z.data.gulpAteFF || 0, '), healed', h);
  }
  function tongue(e, z, tell) {
    const px = z.player.x - e.x, py = z.player.y - e.y;
    const dir = Math.abs(px) > Math.abs(py) * 1.5 ? (px < 0 ? 'left' : 'right') : (py < 0 ? 'up' : 'down');
    const cells = [], len = W.S(9);
    const lanes = dir === 'down' || dir === 'up' ? [-1, 0, 1] : [0, 1];
    for (const k of lanes) {
      for (let i = 0; i < len; i++) {
        const x = dir === 'left' ? e.x - 8 - i : dir === 'right' ? e.x + 8 + i : e.x + k;
        const y = dir === 'down' ? e.y + 3 + i : dir === 'up' ? e.y - 4 - i : e.y + k;
        if (!z.inside(x, y) || z.tileSolid(x, y, { swims: true })) break;
        cells.push({ x, y, i });
      }
    }
    if (!cells.length) return false;
    // after he swallowed your light, the telegraph shows only the cells by his mouth (the lane still hits)
    const shown = e.darkTongue ? cells.filter((c) => c.i === 0) : cells;
    e.darkTongue = false;
    e.state = 'tongue'; setPose(e, GULP_TONGUE);
    W.log('Old Gulp\'s cheeks bulge. He\'s aiming his tongue ' + (dir === 'down' ? 'down' : dir === 'up' ? 'up' : 'to the ' + dir) + '.', 'c-bad');
    z.telegraph(shown, tell || e.tongueTime, () => {
      if (e.dead || e.state !== 'tongue') return;
      e.state = 'idle'; setPose(e, GULP_IDLE);
      for (const c of cells) z.float(c.x, c.y, '~', '#e07a9a', 0.35, true);
      if (onPlayer(cells, z)) tongueGrab(e, z);
    }, '#e07a9a');
    return true;
  }
  function flop(e, z) {
    const P = z.player, cand = [];
    for (let ay = P.y - 3; ay <= P.y + 4; ay++) for (let ax = P.x - 6; ax <= P.x + 6; ax++) {
      if (!landFree(z, e, ax, ay)) continue;
      const hit = onPlayer(cellsAt(ax, ay), z);
      cand.push({ ax, ay, s: (hit ? 0 : 20) + Math.abs(ax - P.x) + Math.abs(ay - P.y) + Math.random() * 2 });
    }
    if (!cand.length) return false;
    cand.sort((a, b) => a.s - b.s);
    const { ax, ay } = cand[0];
    // a 1-cell splash ring (was 2: with 1 s of warning a sideways dodge from the middle was nearly
    // impossible; cold playtest pW was flattened after moving 6 cells sideways)
    const body = cellsAt(ax, ay), ring = ringAround(z, body);
    W.log('Old Gulp crouches and LEAPS. Watch where his shadow falls.', 'c-bad');
    e.state = 'air'; e.hidden = true; e.solid = false; e._airLight = e.light; e.light = null;   // no glow left behind at takeoff
    // his shadow (where the belly lands, 24) bright; the splash ring (9) dim, so the worst of it reads at a glance
    // (a cold playtester found one solid block of '!' 'huge and hard to read')
    z.telegraph(ring, e.flopTime, () => {}, '#3a4420', { style: 'shadow' });
    z.telegraph(body, e.flopTime, () => {
      if (e.dead) return;
      e.state = 'idle'; e.hidden = false; e.solid = true; e.x = ax; e.y = ay; setPose(e, GULP_IDLE);
      if (e._airLight && !e.light) e.light = e._airLight; e._airLight = null;
      z.float(ax, ay - 4, 'FLOMP', '#c0d080', 0.9);
      squashAdds(e, z, body);
      if (onPlayer(body, z)) {
        hurt(FLOP_DMG, 'Old Gulp\'s belly');
        W.log('FLOMP. He lands right on you.', 'c-bad');
        squeezeOut(e, z);
      } else if (onPlayer(ring, z)) { hurt(SPLASH_DMG, 'the splash'); W.log('The splash knocks you sideways.', 'c-bad'); }
      const w = waterUnder(z, ax, ay);
      if (w) soak(e, z, w);
      addPuddle(z, body);   // after the check: his own splash doesn't count until he lands again
      if (e.phase >= 2) shakeDrips(e, z);
    }, '#b0c060');
    return true;
  }
  // 25%: every landing shakes two drips off the roof near you (dripFall: telegraphed, then they ooze)
  function shakeDrips(e, z) {
    const P = z.player, live = z.entities.filter((o) => o.gulpAdd === 'drip' && !o.dead).length;
    if (live >= 6) return;
    for (let n = 0; n < 2; n++) {
      for (let tries = 0; tries < 30; tries++) {
        const x = P.x + G.irand(-W.S(n ? 4 : 1), W.S(n ? 4 : 1)), y = P.y + G.irand(-(n ? 3 : 1), n ? 3 : 1);
        const cells = [{ x: x - 1, y }, { x, y }, { x: x + 1, y }];
        if (cells.some((c) => !z.inside(c.x, c.y) || z.blocked(c.x, c.y) || W.occupies(e, c.x, c.y))) continue;
        z._addN = (z._addN || 0) + 1;
        // his shaken drips stay as built (52 4.1): a 13 fall and a 7 ooze; only the zone's drips rose to the T1 band
        const d = z.spawn({ kind: 'enemy', enemy: 'drip', id: 'gulp_drip' + z._addN, x, y, gulpAdd: 'drip', fallDmg: 13, atk: 7, drops: { fireflies: [3, 4] } });
        if (d) dripFall(d, z, 0.85);
        break;
      }
    }
  }
  // 50%: three well frogs that bite your light and carry it back to him (frogAI, frogFeed)
  function coughFrogs(e, z) {
    W.log('Old Gulp coughs, and three well frogs tumble out of his mouth. They stare at your lantern.', 'c-bad');
    console.log('[well3] Old Gulp coughed up three frogs');
    let made = 0;
    for (const [dx, dy] of [[-5, 4], [0, 5], [5, 4], [-8, 6], [8, 6], [0, 7], [-3, 8], [3, 8]]) {
      if (made >= 3) break;
      const x = e.x + dx, y = e.y + dy;
      if ([-1, 0, 1].some((k) => !z.inside(x + k, y) || z.blocked(x + k, y) || W.occupies(e, x + k, y))) continue;
      z._addN = (z._addN || 0) + 1;
      z.spawn({ kind: 'enemy', enemy: 'wellfrog', id: 'gulp_frog' + z._addN, x, y, gulpAdd: 'frog', engaged: true,
        drops: { fireflies: [1, 2], items: [{ id: 'frogleg', chance: 0.6 }] } });
      made++;
    }
  }
  function gulpAI(e, z, dt) {
    initGulp(e);
    if (!e.state) e.state = 'idle';
    if (e.lastGape == null) e.lastGape = z.t - e.gapeEvery + 4;   // first gape about 4 s after he starts acting (sooner if you took a while to reach him)
    if (!e.engaged || e.state !== 'idle') return;
    if (e.turnT > 0) return;   // a phase's turn moment: no attacks, not even the slap
    // a cold, damp foot for anything standing next to him
    e.slapCd = (e.slapCd || 0) - dt;
    if (adjToBody(e, z)) {
      if (!e.wasNear) { e.wasNear = true; e.slapCd = Math.max(e.slapCd, 0.4); }
      if (e.slapCd <= 0) { e.slapCd = 1 / e.attackSpeed; hurt(e.atk, 'Old Gulp'); W.logOnce('gulpslap', 'Old Gulp slaps you with a cold, damp foot.', 'c-bad'); }
    } else e.wasNear = false;
    if (e.turnT > 0) return;   // a phase's turn moment: no attacks
    e.cd = (e.cd == null ? 1.4 : e.cd) - dt;
    if (e.cd > 0) return;
    e.cd = e.cycle;
    if (z.t - e.lastGape >= e.gapeEvery) return gape(e, z);
    // standing off: he may spit instead (his wants, see the header)
    if (W.screenDist(z.player.x - e.x, z.player.y - e.y) > W.S(SPIT_FAR) && Math.random() < SPIT_CHANCE) return spit(e, z);
    const d = man(e, z.player);
    if (d > W.S(9) && flop(e, z)) return;
    if (Math.random() < 0.55 ? tongue(e, z) : flop(e, z)) return;
    tongue(e, z) || flop(e, z);
  }
  function gulpDeath(e, z) {
    for (const l of z.entities) if (l._lightBack > 0) { if (l.isLit) l.light = l._savedLight; l._savedLight = null; l._lightBack = 0; }
    W.status.clear('dark');
    for (const o of z.entities.slice()) if (o.gulpAdd && !o.dead) z.remove(o);   // his frogs and drips go with him
    G.setFlag('gulpDead'); G.setFlag('gulpBackfill');   // won with the new drops: nothing to backfill
    // everything his tongue took from the jar comes back too (z.data.gulpAteFF, kept across resets)
    const ate = z.data.gulpAteFF || 0; z.data.gulpAteFF = 0;
    const thrown = Math.max(80, G.count('wellThrown')), total = GULP_FF + thrown + ate;
    G.gain(total); G.ui.updateCounter();
    z.float(e.x, e.y - 1, '+' + G.fmt(total), '#f4d35e', 2);
    console.log('[well3] Old Gulp defeated; returned', total, 'fireflies (' + GULP_FF + ' + thrown ' + thrown + ' + tongued ' + ate + '); hiccups', G.count('gulpHics'), 'soaked', G.count('gulpSoaked'));
    G.meet('oldgulp');
    z.data.gulpAt = { x: e.x, y: e.y };
    z.spawn(SMALL_GULP(e.x, e.y));
    G.ui.dialog([
      { who: '', text: 'Out comes a bucket, clang, then a big round lens, still sticky. Then come the fireflies: every one that was ever thrown down the well, and every one that flew too close to the top of it. ' + G.fmt(total) + ' of them swirl around you and dive into your jar.' },
      { who: '', text: 'Then come ' + GULP_PENNIES + ' green old pennies, from back when people threw pennies down the well to make a wish, and a smooth green stone, still warm.' },
      { who: '', text: 'Last of all, carefully, he coughs up something small, warm and gold: a sliver of the sun.' },
      { who: '', text: 'When he\'s done, Old Gulp is much smaller: an ordinary toad, if a large one, sitting in a puddle and looking embarrassed.' },
      { who: 'Old Gulp', text: 'Sorry about the fireflies.\n\nThey were very nice.\n\nThey were crunchy.' },
    ], null, () => W.log('The way back up is the rope, three floors up, and Old Wen will want her lens.', 'c-ff'));
    // last: `penny` is registered by the economy (js/content/items-shared.js); without it this throws, loudly
    G.give('penny', GULP_PENNIES);
  }
  // Afterwards he is a talking creature: a small 3-wide sprite, placed where the boss's mouth was.
  const SMALL_GULP = (x, y) => ({ kind: 'npc', id: 'gulp_small', x, y, glyph: 'w', color: '#8ab17d', name: 'Old Gulp (smaller)',
    sprite: ['°w°'], spriteAnchor: { x: 1, y: 0 }, footprint: true,
    spriteColor: (ch) => (ch === '°' ? '#e8e0a0' : '#8ab17d'),
    desc: 'Old Gulp, toad-sized now and looking happier.', talk: smallGulpTalk });
  // `wishes` is the economy's shop (js/content/economy.js); G.openShop throws until it is registered.
  const WISH = { label: 'make a wish', fn: () => { console.log('[well3] make a wish: opening the wishes shop'); G.openShop('wishes'); } };
  // G.gossip.gulpAsk: things other content lets you ask him for, [when(), { label, fn }] (js/content/works-iron-world.js)
  const asks = () => ((G.gossip || {}).gulpAsk || []).filter(([f]) => f()).map(([, c]) => c);
  function smallGulpTalk(e, z) {
    G.meet('oldgulp'); G.discover('n_gulp_small');
    // the lamp from the well3 sign ("He gulped down my lamp"): still inside him, by day or night
    if (!G.flag('gulpLamp')) {
      G.setFlag('gulpLamp'); G.give('bullseye');   // before the dialog: a reload mid-dialog must not lose it
      console.log('[well3] Old Gulp coughed up the bull\'s-eye lantern');
      return G.ui.dialog([
        { who: 'Old Gulp', text: 'Hold on. There\'s one more thing in here. It\'s been sitting on my stomach since a man with a stick came down and waved it at me.\n\n(He coughs, and coughs, and a tin lantern rolls out across the floor.)' },
        { who: 'Old Gulp', text: 'It has a big glass eye in the front. Every time somebody opened their jar near me, it lit my whole insides up. Take it, please.' },
      ]);
    }
    if (dawn()) return G.ui.say('Old Gulp', 'Somebody fixed the sun. I can feel it all the way down here, and the water is warm. I am having a lovely time.', [...asks(), WISH, { label: 'leave', fn: () => {} }]);
    if (!G.flag('gulpBun') && G.has('bun')) {
      return G.ui.say('Old Gulp', G.pick(['Is that a bun?', 'You smell of bakery.', 'Is that a BUN? In your pocket?']), [
        { label: 'give him a bun', fn: () => {
          G.take('bun'); G.setFlag('gulpBun'); G.findSecret('well_gulpbun');
          G.gain(150); G.ui.updateCounter();
          console.log('[well3] gave Old Gulp a bun (+150)');
          G.ui.dialog([
            { who: 'Old Gulp', text: '(He eats it in one gulp, then sits still while his eyes go shiny.)\n\nNobody has ever thrown me a BUN.' },
            { who: 'Old Gulp', text: 'Here. I was saving these for a rainy day. It\'s been a rainy day down here for a hundred years, so.\n\n(He coughs up 150 fireflies, one at a time.)' },
          ]);
        } },
        { label: 'keep it', fn: () => G.ui.say('Old Gulp', 'That\'s fair. I ate your fireflies, so I understand.') },
        ...asks(), WISH,
      ]);
    }
    // G.gossip.oldgulp: lines other content gives him, [when(), text] (js/content/works-damper.js)
    const more = ((G.gossip || {}).oldgulp || []).filter(([f]) => f()).map(([, t]) => t);
    G.ui.say('Old Gulp', more.length && Math.random() < 0.6 ? G.pick(more) : G.pick([
      'I\'m eating flies now, just the small ones. It\'s going well.',
      'Tell the old lady with the telescope I\'m sorry about her lens. It was a very good lens. I could see my stomach from the inside.',
      'The shiny gold bit fell down here long ago, from the sky. I thought it was a very big firefly. I\'m not very bright.',
      'I haven\'t had the hiccups since I gave it all back.',
      'People used to throw pennies down here and wish on them. I swallowed the wishes too. They\'re still in me somewhere, if you have a penny.',
    ]), [...asks(), WISH, { label: 'leave', fn: () => {} }]);
  }

  // ======================================================================
  // maps: carved from fixed seeds. room = an organic cave, tunnel = a wide passage (5 cells across,
  // 3 rows tall), box = a built rectangle, splash = decoration on floor only.
  // ======================================================================
  function carve(w, h, seed, fn) {
    const K = G.mapkit.grid(w, h, '#', seed);
    const room = (cx, cy, rx, ry, bumps = 5) => {
      K.disc(cx, cy, rx, ry, '.');
      for (let i = 0; i < bumps; i++) { const a = (i / bumps + K.r() * 0.15) * Math.PI * 2; K.disc(cx + Math.cos(a) * rx * 0.75, cy + Math.sin(a) * ry * 0.75, rx * 0.4, ry * 0.45, '.'); }
    };
    const tunnel = (pts, rx = 2.6, ry = 1.6) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
        for (let s = 0; s <= n; s++) K.disc(ax + (bx - ax) * s / n, ay + (by - ay) * s / n, rx, ry, '.', (o) => o === '#');
      }
    };
    const splash = (cx, cy, rx, ry, ch) => K.disc(cx, cy, rx, ry, ch, (o) => o === '.');
    const box = (x0, y0, x1, y1, ch = '.') => K.rect(x0, y0, x1, y1, ch);
    fn({ K, room, tunnel, splash, box });
    for (let x = 0; x < w; x++) { K.set(x, 0, '#'); K.set(x, h - 1, '#'); }
    for (let y = 0; y < h; y++) { K.set(0, y, '#'); K.set(w - 1, y, '#'); }
    return K.rows();
  }
  // Every entity spec on walkable ground (all sprite cells for footprints), checked on registration.
  function checkPlaced(zoneId, map, legend, entities) {
    const solidCh = new Set(['#', 'c', 'n', 'x', '~', '^', 'g', 'o']);
    for (const s of entities) {
      const def = s.kind === 'enemy' ? Object.assign({}, G.data.enemies[s.enemy], s) : s;
      const cells = def.sprite && def.footprint ? W.spriteCells(def) : [{ x: s.x, y: s.y }];
      for (const c of cells) {
        const ch = (map[c.y] || '')[c.x];
        if (ch == null || (solidCh.has(ch) && !(def.swims && ch === '~'))) throw new Error('[' + zoneId + '] entity ' + (s.id || s.kind) + ' cell ' + c.x + ',' + c.y + ' is on "' + ch + '"');
      }
    }
  }
  const sawNotes = (z) => { for (const e of z.entities) if (e.kind === 'enemy' && !e.hidden && NOTE_FOR[e.enemy] && z.canSee(e.x, e.y)) G.discover(NOTE_FOR[e.enemy]); };
  const LEGEND = {
    '#': { tile: '#', name: 'wet stone', color: ['#5f6a5c', '#566152', '#687360', '#5a5f58'], desc: 'Wet stone.' },
    '.': { tile: '.', name: 'wet floor', glyphs: '....,', color: ['#545a50', '#4d5349', '#5a5f55'], desc: 'A wet stone floor, slippery underfoot.' },
    p: { tile: '.', name: 'a puddle', glyphs: '~', color: ['#36566e', '#3d6078'], desc: 'A cold puddle, ankle deep.' },
    // where Old Gulp landed: floor that looks like water, for PUDDLE_T s (see "OLD GULP" above)
    q: { tile: '.', name: 'a fresh puddle', glyphs: '~', color: ['#3e6a86', '#467490'], desc: 'Slime and water, splashed out of the pool where Old Gulp landed. It\'s soaking away.' },
    m: { tile: '.', name: 'moss', glyphs: '"\';', color: ['#4f7a3f', '#5a8a45'], desc: 'Soft, cold moss.' },
    '~': { tile: '~', name: 'deep water', color: ['#24425a', '#2a4a66', '#203c52'], desc: 'Deep black water. You can\'t see the bottom.' },
    '^': { tile: '^', name: 'a fallen block', color: ['#6a6a62', '#73736a'], desc: 'A block of stone that fell from the roof a long time ago.' },
    c: { tile: '#', name: 'a crack in the wall', glyph: '%', color: '#3e423c', desc: 'A deep crack in the wall, with a cold draught and an echo coming out of it.' },
    n: { tile: '#', name: 'wet stone', color: ['#5f6a5c'], desc: 'Wet stone.' },
    x: { tile: '#', name: 'wet stone', color: ['#5f6a5c'], desc: 'Wet stone. One brick here sits a bit proud of the others.', onBump: (z, x, y) => brickBump(z, x, y) },
    o: { tile: '#', glyph: '‖', color: ['#7a6a58', '#6e604e'], name: 'an overflow gate', desc: 'A small iron gate in the wall, rusted shut. A chain runs from its top along the ledge.' },
    u: { tile: '.', name: 'mud', glyphs: '.,', color: ['#5a4e3c', '#4e4434'], desc: 'Wet mud where the water was.' },
  };

  // ======================================================================
  // well1: the shaft
  // ======================================================================
  const W1_MAP = carve(84, 44, 101, ({ K, room, tunnel, splash }) => {
    room(12, 8, 8, 4.5);                                      // rope landing
    tunnel([[19, 9], [27, 12], [31, 15]]);
    room(42, 16, 12, 6.5); room(50, 11, 6, 4);                // the rats' gallery
    splash(14, 10, 2, 1, 'm'); splash(33, 13, 2, 1, 'm');
    tunnel([[54, 10], [61, 9]]);
    room(68, 14, 7, 9);                                       // the bat chimney
    tunnel([[68, 22], [68, 30]]);
    room(66, 35, 9, 5);                                       // the hole down
    tunnel([[36, 22], [30, 27], [26, 30]]);
    room(20, 34, 13, 6);                                      // the frog pool
    splash(21, 35, 9, 3.6, 'm');
    K.disc(21, 35, 6, 2.4, '~');
    // the frog pool's island and the shallow ford to it from the south shore (wade: the wellies)
    K.set(21, 35, 'm'); K.set(22, 35, 'm');
    for (const [x, y] of [[21, 36], [22, 36], [21, 37], [22, 37]]) K.set(x, y, '≈');
    tunnel([[33, 36], [45, 38], [57, 36]]);
    splash(37, 19, 4, 1.5, 'p'); splash(46, 20, 3, 1, 'p'); splash(64, 37, 3, 1, 'p');
    for (let y = 34; y <= 36; y++) { K.set(5, y, 'c'); for (let x = 2; x <= 4; x++) K.set(x, y, 'n'); } // crack + hidden niche
  });
  const ECHO_NICHE = [];
  for (let y = 34; y <= 36; y++) for (let x = 2; x <= 5; x++) ECHO_NICHE.push({ x, y });
  const NICHE_CHEST = { kind: 'chest', id: 'echo_niche', x: 3, y: 35, fireflies: CACHE, items: [{ id: 'frogleg' }, { id: 'penny' }], name: 'a dry niche', glyph: '$',
    text: 'Someone hid a small stash in this niche a long time ago.', when: (z) => !!z.data.echoOpen };
  const W1_ENTS = [
    { kind: 'exit', id: 'rope', x: 11, y: 5, glyph: '<', color: '#c8a070', name: 'the rope', desc: 'The rope, back up to the village.', to: 'village', at: 'well',
      text: 'You climb the rope hand over hand, up into the cool air.' },
    { kind: 'exit', id: 'down1', x: 70, y: 36, glyph: '>', color: '#7a90a8', name: 'a hole in the floor', desc: 'A hole in the floor with iron rungs going down.', to: 'well2', at: 'top' },
    { kind: 'thing', id: 'echostone', x: 7, y: 33, glyph: '⊚', color: '#a0a8b0', name: 'the echo stone', verb: 'shout at', desc: 'A smooth round stone beside a deep crack. It echoes back anything you say near it.', onBump: echoStone },
    NICHE_CHEST,
    { kind: 'sign', id: 'w1sign', x: 16, y: 5, name: 'scratches on the wall', desc: 'Scratches on the wall.',
      text: 'Scratched into the stone, in grandpa\'s handwriting:\n\n"Down here, the dark has teeth. Keep the lantern up. If you need light all at once, open the jar a crack. Rats can\'t stand it."\n\nAnd under it, smaller: "The frogs go funny when you do. Leave the frogs alone."\n\n(F opens the jar.)' },
    { kind: 'pickup', id: 'w1_ff1', x: 45, y: 15, fireflies: PILE, text: '+' + PILE + '. The rats were sitting on these.' },
    { kind: 'pickup', id: 'w1_ff2', x: 70, y: 6, fireflies: PILE },
    { kind: 'pickup', id: 'w1_coin', x: 64, y: 6, item: 'wellcoin', glyph: '°', color: '#c8a050', name: 'something small and coppery',
      text: 'An old copper coin, green at the edges, lying in the bat droppings at the top of the chimney. Coins thrown down the well must bounce all the way here.' },
    { kind: 'pickup', id: 'w1_bun', x: 26, y: 39, item: 'bun', text: 'A bun wrapped in a cloth, with a note: "For emergencies. - Pell".' },
    { kind: 'chest', id: 'w1_island', x: 21, y: 35, name: 'a box on the island', glyph: '$', fireflies: CACHE, items: [{ id: 'glowcap', q: 2 }, { id: 'penny' }],
      desc: 'A little wooden box on an island of moss in the middle of the frog pool.',
      text: 'Somebody left this box on the island, where the rats can\'t get at it. There are fireflies, two glowcaps and a green penny in it.' },
    // a secret (32-gear.md, ability `reveal`): a dry ledge up in the bats' chimney
    { kind: 'chest', id: 'w1_ledge', x: 73, y: 8, secret: true, glyph: '▬', color: '#8a8a80', openGlyph: '_', name: 'a dry ledge', fireflies: CACHE, items: [{ id: 'bun' }],
      revealText: 'Your goggles pick out a dry ledge in the chimney wall that the bats keep well away from.',
      text: 'Tucked onto the dry ledge is somebody\'s old lunch tin, with fireflies and a bun in it.' },
    // the pot lid (33-items-v2.md 3): rats drag off anything shiny, and the lid's glint shows through their rags
    { kind: 'pickup', id: 'w1_potlid', x: 26, y: 12, item: 'potlid', glyph: '§', color: '#8a7a60', name: 'a nest of rags',
      desc: 'A rats\' nest of old rags and string in the side of the passage. Something round and shiny is glinting through it.',
      light: { radius: 0.8, color: '#e8e0c0', intensity: 0.3, flicker: 0.3 },
      text: 'You pull the rags apart. The rats have been sleeping on a pot lid, polished bright by all their fur.' },
    // the nest itself stays when the lid is gone: where a rat runs with food it stole (RAT_NEST)
    { kind: 'thing', id: 'w1_ratnest', x: 26, y: 12, glyph: '∷', color: '#8a7a60', solid: false, name: 'a nest of rags', when: () => G.has('potlid'),
      desc: 'A rats\' nest of old rags and string in the side of the passage. There are crumbs in it.' },
    { kind: 'enemy', enemy: 'rat', id: 'w1_rat5', x: 24, y: 11 },
    { kind: 'enemy', enemy: 'rat', id: 'w1_rat1', x: 41, y: 15 }, { kind: 'enemy', enemy: 'rat', id: 'w1_rat2', x: 46, y: 18 },
    { kind: 'enemy', enemy: 'rat', id: 'w1_rat3', x: 48, y: 14 }, { kind: 'enemy', enemy: 'rat', id: 'w1_rat4', x: 43, y: 19 },
    { kind: 'enemy', enemy: 'bat', id: 'w1_bat1', x: 66, y: 9 }, { kind: 'enemy', enemy: 'bat', id: 'w1_bat2', x: 70, y: 15 }, { kind: 'enemy', enemy: 'bat', id: 'w1_bat3', x: 65, y: 19 },
    { kind: 'enemy', enemy: 'wellfrog', id: 'w1_frog1', x: 12, y: 31 }, { kind: 'enemy', enemy: 'wellfrog', id: 'w1_frog2', x: 29, y: 33 },
    { kind: 'enemy', enemy: 'wellfrog', id: 'w1_frog3', x: 15, y: 38 }, { kind: 'enemy', enemy: 'wellfrog', id: 'w1_frog4', x: 27, y: 37 },
  ];
  G.registerZone({
    id: 'well1', name: 'the well: the shaft', scale: 2, music: 'well',
    get ambient() { return dawn() ? 0.5 : 0; },
    spawn: { x: 11, y: 7 }, entries: { top: { x: 11, y: 7 }, up: { x: 67, y: 36 } },
    map: W1_MAP, legend: LEGEND, entities: W1_ENTS,
    onEnter(z) {
      G.discover('n_welldeep');
      if (z.data.echoOpen) for (const c of ECHO_NICHE) z.setTile(c.x, c.y, '.');
      W.setRespawn('well1', 11, 7);
      if (!G.flag('well1Intro')) { G.setFlag('well1Intro'); W.log(dawn() ? 'You reach the bottom of the rope. It\'s wet down here, and something is squeaking.' : 'You reach the bottom of the rope. It\'s dark and wet down here, and something is squeaking.', 'c-acc'); }
    },
    onTick: sawNotes,
  });

  // ---------- secrets: the echo stone (well1) and the wiggly brick (well2) ----------
  function echoStone(e, z) {
    if (z.data.echoOpen) return G.ui.say('the echo stone', 'The echo stone is still muttering "...stop that... stop that..." to itself.');
    G.ui.say('the echo stone', 'A smooth, round stone set in the wall beside a deep crack. Anything you say near it comes back out of the crack a moment later.', [
      { label: 'shout "hello"', fn: () => G.ui.say('the echo stone', '"Hello... hello... hel... ...yellow?"\n\nThe echo gets the last one wrong.') },
      { label: 'shout "is anyone there?"', fn: () => G.ui.say('the echo stone', '"...anyone there... anyone... nobody here but us stones..."\n\nThat last part wasn\'t an echo. Far below, something big hiccups, once.') },
      { label: 'shout "STOP THAT"', if: () => G.flag('wellOpen'), fn: () => {
        z.data.echoOpen = true;
        G.findSecret('well_echo');
        for (const c of ECHO_NICHE) z.setTile(c.x, c.y, '.');
        z.spawn(Object.assign({}, NICHE_CHEST));
        console.log('[well1] echo niche opened');
        G.ui.dialog([
          { who: 'the echo stone', text: '"STOP THAT... STOP THAT... STOP THAT... STOP THAT..."\n\nThe echo gets louder instead of quieter, until the crack itself is shouting.' },
          { who: '', text: 'With a crunch, the crack beside the stone gives way. Behind it is a small dry niche with something glinting in it.' },
        ]);
      } },
      { label: 'leave it', fn: () => {} },
    ]);
  }
  function brickBump(z, x, y) {
    if (!z.data.brickWiggle) {
      z.data.brickWiggle = true;
      return W.log('This brick is loose, and it wiggles when you push it.', 'c-acc');
    }
    z.setTile(x, y, '.');
    z.data.brickOut = true;
    console.log('[well2] loose brick removed');
    W.log('You wiggle the brick right out, and it drops with a plop. Behind it there\'s a draught and a little room.', 'c-acc');
  }

  // ======================================================================
  // well2: the cisterns. The dark room (shades, a lamp) stands between you and the stair down. The
  // sluice (south of the walkway): three wheels, three basins; drain all three to reach the grate.
  // ======================================================================
  const BASINS = [{ x0: 12, x1: 18 }, { x0: 22, x1: 28 }, { x0: 32, x1: 38 }].map((b) => Object.assign(b, { y0: 31, y1: 36 }));
  // wheel i toggles these basins (0 = left, 1 = middle, 2 = right). From all-full, only wheels 2 + 3
  // together drain all three.
  const WHEELS = [[0, 1], [1, 2], [0]];
  const W2_MAP = carve(96, 46, 202, ({ K, room, tunnel, splash, box }) => {
    room(9, 7, 6, 4);                                          // the rungs land here
    tunnel([[14, 9], [26, 10], [42, 11]]);                     // the walkway
    box(46, 4, 82, 24);                                        // the dark room
    for (const [x, y] of [[54, 8], [72, 8], [54, 19], [72, 19], [63, 13]]) box(x, y, x + 3, y + 1, '#');
    tunnel([[46, 11], [42, 11]]);
    tunnel([[82, 20], [87, 21]]);
    room(89, 22, 4.5, 4, 3);                                   // the stair down
    tunnel([[24, 12], [24, 24]], 2.2, 1.6);                    // down to the sluice
    box(10, 25, 40, 28);                                       // the wheel ledge
    for (const b of BASINS) box(b.x0, b.y0, b.x1, b.y1, '~');
    box(14, 29, 16, 30); box(19, 33, 21, 35); box(29, 33, 31, 35); box(39, 33, 43, 35);
    box(44, 31, 51, 37);                                       // the grate alcove
    box(32, 5, 37, 7);                                         // the brick room
    box(3, 25, 9, 27); for (let y = 25; y <= 27; y++) K.set(8, y, 'o');   // the overflow alcove, behind its gate (OVERFLOW)
    K.set(34, 8, 'x');
    splash(30, 11, 4, 1, 'p'); splash(62, 22, 5, 1.5, 'p'); splash(50, 6, 2, 1, 'm');
  });
  const basinFull = (z) => z.data.sluice || (z.data.sluice = [1, 1, 1]);
  function paintBasins(z) {
    const s = basinFull(z);
    BASINS.forEach((b, i) => { for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
      // never refill under the player or a creature (they would stand frozen on deep water)
      if (s[i] && ((z.player.x === x && z.player.y === y) || z.entitiesAt(x, y).length)) continue;
      z.setTile(x, y, s[i] ? '~' : 'u');
    } });
  }
  function wheel(i) {
    const names = ['the left wheel', 'the middle wheel', 'the right wheel'];
    return { kind: 'thing', id: 'w2_wheel' + (i + 1), x: [20, 27, 34][i], y: 28, glyph: '¤', color: '#a08060', name: names[i], verb: 'turn',
      desc: () => 'A rusty iron wheel on a pipe. The pipe splits and runs down to ' + (WHEELS[i].length > 1 ? 'two basins.' : 'one basin.'),
      onBump(e, z) {
        const s = basinFull(z);
        const before = s.slice();
        for (const b of WHEELS[i]) s[b] = s[b] ? 0 : 1;
        paintBasins(z);
        G.discover('n_sluice');
        const st = s.map((v) => (v ? 'full' : 'empty')).join(', ');
        console.log('[well2] wheel', i + 1, 'turned; basins', st);
        const side = ['left', 'middle', 'right'], said = WHEELS[i].map((b) => 'the ' + side[b] + ' basin ' + (before[b] ? 'drains' : 'fills up'));
        W.log('You heave ' + names[i] + ' round, and gates clank below: ' + said.join(' and ') + '. (left, middle, right: ' + st + ')', 'c-acc');
        if (!s[0] && !s[1] && !s[2]) W.log('All three basins drain to mud, and there\'s a way across now.', 'c-good');
      } };
  }
  // The overflow (33-items-v2.md 4b, the old scarecrow's "stand here and there at once"): a gate at the west end of
  // the wheel ledge lifts while BOTH flagstones are held down at the same moment, one at each end of the ledge, too
  // far apart for one person (W.pressed: the player or a `weight`, the planted scarecrow). Once up it stays up.
  const OVERFLOW = { gate: [[8, 25], [8, 26], [8, 27]], plates: ['w2_flag_w', 'w2_flag_e'] };
  function overflowOpen(z) { for (const [x, y] of OVERFLOW.gate) z.setTile(x, y, '.'); }
  function overflowFrame(z) {
    if (z.data.overflow) return;
    const held = OVERFLOW.plates.map((id) => { const p = z.find(id); return !!p && W.pressed(p, z); });
    if (held[0] && held[1]) {
      z.data.overflow = true; overflowOpen(z);
      console.log('[well2] overflow: both flagstones held; the gate is up');
      W.log('Both flagstones are down at once. Chains rattle the length of the ledge, and the overflow gate grinds up into the roof and stays there.', 'c-good');
    } else if (held[0] || held[1]) W.logOnce('overflow:one', 'The flagstone sinks under the weight, and a chain rattles off along the ledge, but nothing else happens.', 'muted');
  }
  const FLAG = (id, x, y) => ({ kind: 'thing', id, x, y, plate: true, solid: false, glyph: '▫', color: '#7a8478', name: 'a loose flagstone', verb: () => null,
    desc: 'A flagstone that rocks when you step on it. A chain runs out from under it along the ledge.' });
  const W2_ENTS = [
    // the rats' nest on the sluice ledge: where a rat runs with food it stole (RAT_NEST)
    { kind: 'thing', id: 'w2_ratnest', x: 15, y: 26, glyph: '∷', color: '#8a7a60', solid: false, name: 'a pile of rags',
      desc: 'A pile of old rags and string that the rats have dragged up onto the ledge. There are crumbs in it.' },
    FLAG('w2_flag_w', 11, 25), FLAG('w2_flag_e', 39, 25),
    { kind: 'sign', id: 'w2_oversign', x: 10, y: 27, name: 'scratches by the gate', desc: 'Scratches on the wall.',
      text: 'Scratched beside the little gate, in two different hands:\n\n"OVERFLOW. It takes two of us. Alf stands on the far flagstone, I stand on this one, and up she comes."\n\n"Alf has a bad back. The overflow is stuck shut until further notice."' },
    { kind: 'chest', id: 'w2_overflow', x: 5, y: 26, fireflies: 400, items: [{ id: 'healpotion' }, { id: 'penny' }], name: 'the sluicemen\'s box',
      text: 'A dry box behind the overflow gate, where the sluicemen kept their pay. There are fireflies, a healing potion and a green penny in it.' },
    { kind: 'exit', id: 'up2', x: 8, y: 5, glyph: '<', color: '#7a90a8', name: 'iron rungs up', desc: 'Iron rungs, going back up.', to: 'well1', at: 'up' },
    { kind: 'exit', id: 'down2', x: 91, y: 24, glyph: '>', color: '#7a90a8', name: 'a steep stair down', desc: 'A stair cut into the rock, going down, with a smell of toad coming up it.', to: 'well3', at: 'top' },
    { kind: 'lamp', id: 'shade_lamp', x: 64, y: 17, cost: 15, radius: 7, fightLight: true, name: 'an old cistern lamp', desc: 'An old iron lamp, bolted to the floor.',
      prompt: 'An old lamp in the middle of the dark room. The shadows here keep well away from it.\nLight it with 15 fireflies?',
      litMsg: 'The lamp catches, and the shades flinch. Anything standing in its light can be hit now.' },
    { kind: 'sign', id: 'w2sign', x: 47, y: 9, name: 'a scratched warning', desc: 'Scratches on the wall.',
      text: 'Scratched into the stone:\n\n"THE DARK ROOM. Your stick goes right through them.\nThere\'s a lamp in the middle, if you can get to it.\nThey hate the jar. Open it and hit them while they burn."' },
    { kind: 'pickup', id: 'note_re', x: 33, y: 6, item: 'note_re', name: 'a scrap of paper',
      text: 'Someone tucked a soggy scrap of sheet music into this dry crack on purpose. It has one note on it: "re".',
      onTake: () => { G.setFlag('gotNoteRe'); G.findSecret('well_re'); console.log('[well2] note_re found'); } },
    { kind: 'pickup', id: 'w2_ff4', x: 36, y: 6, fireflies: CACHE, text: '+' + CACHE + ', tucked behind the brick with the music.' },
    PENNY('w2_penny1', 35, 6, 'A green penny with a hole in it, pushed into the crack beside the music.'),
    { kind: 'pickup', id: 'w2_ff1', x: 46, y: 32, fireflies: CACHE, text: '+' + CACHE + ', dry, on a shelf above the old waterline.' },
    PENNY('w2_penny2', 49, 32, 'A green penny, caught in the grate when the water still ran through it.'),
    { kind: 'pickup', id: 'wellies', x: 47, y: 36, item: 'wellies', glyph: '*', color: '#6a9a6a', name: 'a pair of wellies',
      text: 'A pair of green wellies, standing upside down on a dry ledge to drain. Whoever worked the sluice left them here.' },
    { kind: 'pickup', id: 'w2_ff2', x: 90, y: 19, fireflies: PILE },
    { kind: 'pickup', id: 'w2_ff3', x: 80, y: 23, fireflies: CACHE, text: '+' + CACHE + '. The shades were guarding these.' },
    { kind: 'chest', id: 'w2_chest', x: 80, y: 5, fireflies: CACHE, items: [{ id: 'bun' }, { id: 'penny' }], name: 'a rusty strongbox' },
    wheel(0), wheel(1), wheel(2),
    { kind: 'thing', id: 'w2_grate', x: 51, y: 34, glyph: '≡', color: '#9a7a5a', name: 'a rusted grate', verb: () => (G.flag('gotWellIron') ? null : 'pull a bar'),
      desc: () => (G.flag('gotWellIron') ? 'The old grate, one bar short.' : 'An old grate over a drain. One bar is loose in its socket, and under the rust it looks like good iron.'),
      onBump() {
        if (G.flag('gotWellIron')) return W.log('The grate is one bar short, and the rest are rusted solid.', 'muted');
        G.setFlag('gotWellIron'); G.give('well_iron');
        console.log('[well2] well_iron taken from the grate');
        G.ui.say('a rusted grate', 'You brace a foot on the wall and pull. The loose bar comes out of its socket with a screech. It\'s heavy, and where your hands rubbed the rust off, it shines.\n\n(You have a bar of good iron.)');
      } },
    { kind: 'enemy', enemy: 'drip', id: 'w2_drip1', x: 20, y: 9 }, { kind: 'enemy', enemy: 'drip', id: 'w2_drip2', x: 33, y: 10 },
    { kind: 'enemy', enemy: 'drip', id: 'w2_drip3', x: 86, y: 21 },
    { kind: 'enemy', enemy: 'rat', id: 'w2_rat1', x: 30, y: 26 }, { kind: 'enemy', enemy: 'rat', id: 'w2_rat2', x: 33, y: 27 }, { kind: 'enemy', enemy: 'rat', id: 'w2_rat3', x: 37, y: 26 },
    { ...SHADE, id: 'w2_shade1', x: 52, y: 6 }, { ...SHADE, id: 'w2_shade2', x: 76, y: 6 }, { ...SHADE, id: 'w2_shade3', x: 58, y: 16 },
    { ...SHADE, id: 'w2_shade4', x: 70, y: 16 }, { ...SHADE, id: 'w2_shade5', x: 66, y: 22 }, { ...SHADE, id: 'w2_shade6', x: 78, y: 21 },
  ];
  G.registerZone({
    id: 'well2', name: 'the well: the cisterns', scale: 2, music: 'well',
    get ambient() { return dawn() ? 0.5 : 0; },
    spawn: { x: 9, y: 7 }, entries: { top: { x: 9, y: 7 }, up: { x: 89, y: 23 } },
    map: W2_MAP, legend: LEGEND, entities: W2_ENTS,
    onFrame(z) { overflowFrame(z); slimeFrame(z); },
    onEnter(z) {
      if (z.data.brickOut) z.setTile(34, 8, '.');
      if (z.data.overflow) overflowOpen(z);
      paintBasins(z);
      if (!G.flag('well2Intro')) { G.setFlag('well2Intro'); W.log('You come out in the cisterns. Some of the dark in here moves on its own.', 'c-acc'); }
    },
    onTick: sawNotes,
  });

  // ======================================================================
  // well3: the bottom. A winding stair, the frog pool, then Old Gulp's cistern.
  // ======================================================================
  const W3_MAP = carve(100, 50, 303, ({ K, room, tunnel, splash }) => {
    room(9, 6, 6, 4);
    tunnel([[14, 8], [24, 9], [30, 14], [30, 20]]);
    room(24, 26, 9, 5);                                        // the frog pool
    K.disc(21, 27, 4, 1.6, '~');
    tunnel([[32, 27], [42, 28]]);                              // the mouth of the cistern
    room(68, 27, 25, 14, 8);                                   // Old Gulp's cistern
    K.disc(68, 14.5, 11, 2.6, '~');
    for (const [x, y] of [[52, 31], [84, 31], [68, 37]]) K.disc(x, y, 2.6, 1.3, '^');
    splash(60, 29, 4, 1.5, 'p'); splash(77, 25, 3, 1, 'p'); splash(68, 33, 5, 1.2, 'p'); splash(25, 23, 3, 1, 'm');
    splash(50, 24, 4, 1.6, 'p'); splash(86, 24, 4, 1.6, 'p');   // the drowned lamps stand in puddles (Old Gulp lands wet there)
    for (const [x, y] of [[20, 28], [21, 28], [20, 27], [21, 27]]) K.set(x, y, '≈');   // the frog pool's shallows (wade: the wellies), a penny on the bottom
  });
  const GULP_AT = { x: 68, y: 23 };
  const W3_ENTS = [
    { kind: 'exit', id: 'up3', x: 8, y: 3, glyph: '<', color: '#7a90a8', name: 'the stair up', desc: 'The stair, back up to the cisterns.', to: 'well2', at: 'up' },
    { kind: 'lamp', id: 'gulp_lamp1', x: 50, y: 24, cost: 25, radius: 7, fightLight: true, name: 'a drowned lamp', desc: (e) => 'A rusty old lamp, half in a puddle. The glass has big toothmarks on it.' + (lampSourLeft(G.world.zone, e.id) ? ' Old Gulp swallowed this one a moment ago, and the taste of it is still turning his stomach.' : ''),
      onLit: (e, z) => { if (z.data.gulpAte) delete z.data.gulpAte[e.id]; } },
    { kind: 'lamp', id: 'gulp_lamp2', x: 86, y: 24, cost: 25, radius: 7, fightLight: true, name: 'a drowned lamp', desc: (e) => 'A rusty old lamp, half in a puddle. The glass has big toothmarks on it.' + (lampSourLeft(G.world.zone, e.id) ? ' Old Gulp swallowed this one a moment ago, and the taste of it is still turning his stomach.' : ''),
      onLit: (e, z) => { if (z.data.gulpAte) delete z.data.gulpAte[e.id]; } },
    { kind: 'sign', id: 'w3sign', x: 37, y: 26, name: 'scratches on the wall', desc: 'Scratches.',
      text: 'Scratched very large, in a shaky hand:\n\n"BIG TOAD. Too slimy to hurt. My stick slid right off him.\nWatch the TONGUE (straight lines)\nWatch the BELLY (he lands where you stand)\nWatch your LIGHT (he swallows it)\n\nHe gulped down my lamp, flame and all, and hiccuped till he went pale and dry. I ran. Should have hit him, and kept him out of the water."' },
    { kind: 'pickup', id: 'w3_bun', x: 30, y: 23, item: 'bun', text: 'Another of Pell\'s emergency buns.' },
    PENNY('w3_penny1', 21, 27, 'There\'s a green penny on the bottom of the frog pool, in the shallows. You fish it out with your wellies on.'),
    PENNY('w3_penny2', 92, 30, 'A green penny, stuck to the wall of the cistern with old slime, where something spat it out.'),
    // a secret (32-gear.md, ability `reveal`): a nook off the winding stair
    { kind: 'chest', id: 'w3_nook', x: 12, y: 10, secret: true, glyph: '▬', color: '#8a8a80', openGlyph: '_', name: 'a loose stone', fireflies: CACHE, items: [{ id: 'healpotion' }, { id: 'penny' }],
      revealText: 'In the goggles, one stone in the nook beside the stair sits crooked, where somebody pushed it back in a hurry.',
      text: 'Behind the loose stone is a hole with a healing potion and some fireflies in it. A scratched note says: "For the way back up. - G."' },
    { kind: 'enemy', enemy: 'drip', id: 'w3_drip1', x: 22, y: 9 }, { kind: 'enemy', enemy: 'drip', id: 'w3_drip2', x: 30, y: 16 },
    { kind: 'enemy', enemy: 'wellfrog', id: 'w3_frog1', x: 18, y: 23 }, { kind: 'enemy', enemy: 'wellfrog', id: 'w3_frog2', x: 29, y: 29 }, { kind: 'enemy', enemy: 'wellfrog', id: 'w3_frog3', x: 24, y: 30 },
    { kind: 'enemy', enemy: 'oldgulp', id: 'old_gulp', x: GULP_AT.x, y: GULP_AT.y, when: () => !G.flag('gulpDead') },
    { ...SMALL_GULP(GULP_AT.x, GULP_AT.y), when: () => G.flag('gulpDead') },
  ];
  G.registerZone({
    id: 'well3', name: 'the well: the bottom', scale: 2, music: 'well',
    get ambient() { return dawn() ? 0.5 : 0; },
    spawn: { x: 9, y: 6 }, entries: { top: { x: 9, y: 6 }, gate: { x: 36, y: 28 } },
    respawn: { x: 9, y: 6 },
    map: W3_MAP, legend: LEGEND, entities: W3_ENTS,
    onEnter(z) {
      // little Gulp sits where the boss died. A position saved on the old scale-1 map may be inside a wall now: then he stays at GULP_AT.
      const at = z.data.gulpAt, g = G.flag('gulpDead') && at && z.find('gulp_small');
      if (g && W.spriteCells({ x: at.x, y: at.y, sprite: g.sprite, spriteAnchor: g.spriteAnchor }).every((c) => z.inside(c.x, c.y) && !z.tileSolid(c.x, c.y))) { g.x = at.x; g.y = at.y; }
      if (!G.flag('well3Intro')) { G.setFlag('well3Intro'); W.log('This is the bottom of the well, and it smells strongly of toad.', 'c-acc'); }
      // a lamp he swallowed stays out (a reset relights nothing): say so on the way back in, because the lamps are
      // far from the stair and a cold playtester thought a death had put them out
      const ate = !G.flag('gulpDead') && z.data.gulpAte ? Object.keys(z.data.gulpAte).filter((id) => { const l = z.find(id); return l && !l.isLit; }) : [];
      if (ate.length) W.log((ate.length > 1 ? 'Both drowned lamps are' : 'The drowned lamp on the ' + (ate[0] === 'gulp_lamp1' ? 'west' : 'east') + ' side of the cistern is') + ' still dark, the way Old Gulp left ' + (ate.length > 1 ? 'them' : 'it') + ' when he swallowed the flame.', 'muted');
    },
    onTick: sawNotes,
    onFrame(z) { dryPuddles(z); sourTells(z); seatTells(z); slimeFrame(z); },   // Old Gulp's fight: his puddles, sour lamps, ripples when he sits in water; drips' slime
  });

  // One-time backfill for saves that beat Old Gulp before the rebuild (2026-11-28): his new drops (the toadstone,
  // his 20 pennies) and the pennies now in caches the player had already opened. Flag `gulpBackfill` records it, so
  // it never repeats; a save that wins the fight now gets the flag at once and nothing extra.
  const PENNY_CACHES = [['well1', 'echo_niche'], ['well1', 'w1_island'], ['well2', 'w2_chest'], ['well3', 'w3_nook']];
  function gulpBackfill() {
    if (!G.flag('gulpDead') || G.flag('gulpBackfill')) return;
    G.setFlag('gulpBackfill');
    const opened = PENNY_CACHES.filter(([zid, id]) => (((((G.state.zoneMemory || {})[zid] || {}).data || {}).opened) || {})[id]).length;
    const pennies = GULP_PENNIES + opened;
    G.give('toadstone', 1, true); G.give('penny', pennies, true);
    console.log('[well] backfill for a save that beat Old Gulp before the rebuild: toadstone +', pennies, 'pennies (' + opened + ' from opened caches)');
    const msg = 'Something was still stuck in your satchel from the bottom of the well: a toadstone and ' + pennies + ' green pennies.';
    // after the load has rebuilt the UI and the world log
    setTimeout(() => { G.ui.toast(msg); W.log(msg, 'c-acc'); }, 0);
  }
  G.on('load', gulpBackfill);
  G.on('boot', gulpBackfill);

  checkPlaced('well1', W1_MAP, LEGEND, W1_ENTS.filter((s) => s !== NICHE_CHEST)); // the niche is wall until the echo opens it
  checkPlaced('well2', W2_MAP, LEGEND, W2_ENTS);
  checkPlaced('well3', W3_MAP, LEGEND, W3_ENTS);
})();
