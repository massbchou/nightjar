// THE OLD MINE (zones `mine1`..`mine3`, all scale 2): dungeon 4, west of the Grey Hills behind the boulder.
// Phase-2 redesign (docs/wiki/50-pilot-redesign.md "Phase 2"; design record docs/wiki/20-world.md
// "mine1-mine3", par and bot results in 50-pilot-redesign.md "mine").
// The light rule: your lantern is too small down here. The mine's own light (env light: lamps, charged
// crystals, the flash) is what its rules read:
// - Crystals (custom kind `crystal`) STORE LIGHT: your lantern charges any crystal inside its radius (in
//   line of sight), a flash over-charges them; then they glow on their own and fade over `hold` seconds.
// - Bad air (legend `b`, looks like floor) chokes you, harder every half second (DAMP_*). It shows as a
//   green haze (`B`, remembered in zoneData.damp) wherever env light reaches it, or in your own light while
//   you wear the miner's helmet (ability `damplamp`). mine1's pillared stope and old gallery, mine2's
//   under-hall corridor.
// - Molemen tunnel: a dust trail comes towards you and they come up in the darkest cell next to you, but
//   never into env light. They teach the King's rule in miniature.
// - mine2: the echo room. Four echo crystals in narrow slots must ring in the order of the miners' song on
//   the wall (ember, moss, sky, rust) while all four still glow. Walking the hall rings every slot you pass,
//   so the route is the corridor under the hall. Opens note_la.
// - mine3: the Mole King ("Fire damp", docs/wiki/51-bosses-economy.md 1.5). He tunnels between coal seams,
//   his heap and lit lamps, never at you, and his fur stops everything. Set off the fire damp a seam
//   breathes round him (spark or flash, from outside it) and he is singed; drop the sagging roof on him and
//   his crown comes off. Either way blows land for a few seconds. See the block above `G.registerEnemy({ id:
//   'moleking'`.
// - ironstone veins (kind `vein`, mine1 6, mine2 8, mine3 4): chip each once with the pickaxe.
// Shared ids: docs/wiki/30-registry.md.
(function () {
  const W = G.world, W2 = G.w2;
  const man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  // a creature's blow: the armour floor (W.afterDef); a hit, so a pot lid can block it
  // fallHurt(raw, src): something that falls on you from above (the King's clods): x G.fallScale() after defence, and a
  // hazard, not a hit (a pot lid doesn't block it), like the meadow's falling stones
  const fallHurt = (raw, src) => W.hurtPlayer(Math.max(1, Math.round(W.afterDef(raw) * G.fallScale())), src);
  const hurt = (raw, src) => W.hurtPlayer(Math.max(1, Math.round(W.afterDef(raw))), src, { hit: true });
  // Mine timers that must slow with the hourglass (G.slowAll): every mine zone keeps a clock `z._clk` that its onFrame
  // advances by the (scaled) dt. Seams' cool-downs and the King's packed lamps read it; z.t (wall-clock) does not slow.
  const now = (z) => z._clk || 0;

  // ---------------------------------------------------------------- items, notes, secrets, cast
  // Items v2 (docs/wiki/33-items-v2.md; 2026-11-29): `crowned` (molemen bow, molemanAI and hills.js Hester), damplamp
  // broadened (bad air, the fire damp, and the frost under the Nightjar's shadow in js/content/summit.js), descriptions
  // that say what a piece is and does in general words, the mattock two-handed.
  G.registerItem({ id: 'crown', name: 'a tiny crown', slot: 'trinket', stats: { hp: 30, def: 2 }, ability: 'crowned',
    does: 'the Mole King\'s subjects bow to you instead of fighting',
    desc: 'The Mole King\'s crown. It\'s two sizes too small, so you wear it at an angle, and his subjects still bow to it.' });
  // Found gear (docs/wiki/32-gear.md): on the foreman's hook at the end of mine1's old gallery.
  G.ABILITIES.damplamp = 'air you shouldn\'t breathe shows in your own light: bad air, fire damp (js/content/mine.js dampFrame, gasFrame), the frost under the Nightjar\'s shadow (js/content/summit.js flyFrame), a swelling puffball\'s cloud (js/content/meadow.js)';
  G.registerItem({ id: 'minerhelm', name: 'a miner\'s helmet', slot: 'head', stats: { def: 1 }, ability: 'damplamp', color: '#d0a040',
    does: 'air you shouldn\'t breathe shows up in your own light',
    desc: 'A dented tin helmet with a little lamp on the front. The lamp burns green when the air isn\'t fit to breathe.' });
  // More finds (docs/wiki/32-gear.md "Item rework"; places in 20-world.md "mine1-mine3", "Finds"):
  // - key item `moleclaw` (ability `dig`): in the moleman den under mine2's south cavern. It digs through
  //   the falls of loose earth (`fall` doors below): mine1's dry (the donkey jacket), mine2's lamp room.
  // - light `crystallamp` (ability `crystalkeep`): mine2's lamp room. Crystals hold their glow twice as long.
  // - armor `donkeyjacket`: mine1's dry, behind the fall off the lower drift.
  // - keepsake `jorytin`: the bottom of the stope's clean west lane; its note points at `day_jory` (mine3, by day).
  G.ABILITIES.dig = 'you can dig through falls of loose earth (js/content/mine.js, `fall` doors)';
  G.registerItem({ id: 'moleclaw', name: 'a digging claw', key: true, ability: 'dig', color: '#a08060',
    does: 'dig through loose earth',
    desc: 'An iron digging claw on a leather strap, the kind the miners used for clearing falls of loose earth. A moleman stole it and kept it with the spoons. You pull the strap tight over your hand when there\'s digging to do.' });
  // crystalkeep's trail (the floor you walked keeps a faint glow) is the engine's (js/world/engine.js `z.trail`)
  G.ABILITIES.crystalkeep = 'crystals hold their glow twice as long once lit (js/content/mine.js, crystal onTick), and the floor you walk over keeps a faint glow (engine z.trail)';
  const CRYSTAL_KEEP = 2;   // crystalkeep: hold time multiplier
  G.registerItem({ id: 'crystallamp', name: 'a crystal lamp', slot: 'lantern', stats: { light: 2 }, ability: 'crystalkeep', color: '#b48cff',
    does: 'the light you leave on things lasts twice as long, and the ground you walk over glows faintly for a few seconds',
    desc: 'A miner\'s lamp with a cave crystal in it where the wick should be. It doesn\'t reach as far as your old lantern, and the light it leaves on things takes a long time to fade.' });
  G.registerItem({ id: 'donkeyjacket', name: 'a donkey jacket', slot: 'armor', stats: { def: 6, hp: 30 }, color: '#4a4a52',
    desc: 'A heavy work jacket with leather patches across the shoulders, where the roof drips. One pocket still has a hard-boiled egg in it.' });
  // Materials (docs/wiki/51-bosses-economy.md sections 3 and 5; Brannoch's tempering and scale coat use
  // them, js/content/village.js). The mine is ironstone's home, so its def lives here.
  G.registerItem({ id: 'ironstone', name: 'a lump of ironstone', plural: 'lumps of ironstone', color: '#b0603a',
    desc: 'A rusty, heavy stone. Brannoch says there\'s good iron in it.' });
  G.registerItem({ id: 'kingsclaw', name: 'the Mole King\'s claw', color: '#e0d8c0',
    desc: 'One of the Mole King\'s digging claws, which broke off in the coal. It\'s harder than iron, and it scratches your sword when you test the edge.' });
  // Found gear: mine2's south-east cavern, under a golem that sits on it (`m2_golem4`, `m2_mattock`).
  G.registerItem({ id: 'mattock', name: 'Jory\'s mattock', slot: 'weapon', twoHanded: true, stats: { atk: 17 }, attackMul: 1.25, ability: 'stonebreak', color: '#9a8a7a',
    does: 'your blows do double to anything made of stone, and anything propped up comes down at one blow',
    desc: 'A heavy mattock with JORY burnt into the handle. It\'s slow to swing. It cracks stone, and anything propped up comes down at one blow.' });
  // The coil spring (docs/wiki/33-items-v2.md 4b): pulled out of mine1's cage winch with the pickaxe. Held with the
  // vaulting pole, the vault reaches W.VAULT_SPRING (the engine reads G.has('coilspring')).
  G.registerItem({ id: 'coilspring', name: 'a coil spring', carried: true, color: '#a0a0a8',
    does: () => (G.has('vaultpole') ? 'vault twice as far' : ''),
    desc: () => 'A big iron coil spring out of the old cage winch, as long as your arm. ' + (G.has('vaultpole') ? 'Lashed to the bottom of a pole, this would send you a long way.' : 'It boings when you drop it, and it takes both hands to squash.') });
  G.registerItem({ id: 'jorytin', name: 'Jory\'s lunch tin', color: '#a8a8a0',
    desc: 'A tin lunch box with JORY scratched on the lid, and a dent in it about the size of a very big nose. Under a crust inside there\'s a note: "Wrote my name up on the wall over the shaft in the big hall, where his nibs can\'t reach. Can\'t read it myself in this dark, mind."' });

  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  N('n_mine', 'places', 'the Old Mine', 'Nobody has worked it since the night the sun didn\'t rise. The miners left in a hurry and took nothing with them, so the picks are still on the walls, the carts on the rails and the lamps on their hooks.\n\nThe lamps are cheap to light.');
  N('n_crystals', 'things', 'cave crystals', 'Crystals that **drink light**. Hold your lantern near one and it fills up; walk away and it keeps glowing on its own for a while, fading slowly.\n\nA {ff|flash} fills them past full.\n\nThings that hate the light stay away from them.');
  N('n_damp', 'things', 'bad air', () => 'Some galleries are full of bad air. You can\'t see it by your own light, but you can taste it, like pennies, and it gets worse every breath. Get out of it fast.' +
    (G.flag('dampSeenLamp') ? '\n\nIn lamplight it shows: a faint green haze lying over the floor. Once you\'ve seen where it is, you remember.' : '') +
    (G.flag('dampSeenFlash') ? '\n\nA {ff|flash} shows it too, for a moment.' : '') +
    (G.has('minerhelm') ? '\n\nThe miner\'s helmet\'s lamp burns green when it\'s near, so with the helmet on your own light shows it.' : '') +
    (G.flag('dampSeenFire') ? '\n\nThe coal in the king\'s hall breathes **fire damp** when he digs it: it shows yellow in the light, and it smells of struck matches.' : ''));
  N('n_echo', 'places', 'the echo room', 'Four crystals sit at the back of four narrow slots in the rock, and each one sings its own note when it\'s lit.\n\nThe miners scratched a song on the wall. {dim|Your lantern doesn\'t know the song. It lights whatever it looks at.}');
  N('n_moleman', 'creatures', 'moleman', () => 'A short, grumpy thing that is mostly claws. It digs under the floor towards you (watch the dust) and comes up next to you where it\'s darkest. It won\'t come up into lamplight, or crystal light.' +
    (G.flag('moleDead') ? '\n\nIt had a king, until you beat him.' : '\n\nIt has a king and will tell you about him.'));
  N('n_golem', 'creatures', 'crystal golem', () => 'A slow, heavy heap of walking crystal. When you get close it lifts its arms over its head, and then it brings them down on everything around it. {dim|Step back when the arms go up.}\n\nIt\'s hard to hurt, and sometimes it drops a piece of itself.' + (G.count('mine.golemDrank') ? '\n\nIt drinks light. If it gets its hands on a lit lamp or a glowing crystal it stops to drink, and mends itself, and the light goes out of it. Keep it away from the lights you need.' : ''));
  N('n_batswarm', 'creatures', 'bat swarm', 'A swarm of twenty bats that hangs asleep from the roof in the dark. They hear you: a pick on rock or a golem\'s slam nearby wakes them, and they come to see what the noise was, and then they come for you. Walking past doesn\'t wake them.\n\nThey won\'t fly into light, so a lamp or a glowing crystal is a safe place to stand, and a safe place to make a noise from.');
  N('n_moleking', 'creatures', 'the Mole King', () => {
    const dead = G.flag('moleDead');
    let t = (dead ? 'He was the king of the molemen, and he wore a tiny crown until you beat him and it rolled off.' : 'He\'s the king of the molemen, and he wears a tiny crown.') +
      '\n\n- He tunnels from coal seam to coal seam and back to his heap. Watch the dust: he never comes up near you.\n- **His fur stops everything.** Nothing you hit him with gets through it.';
    if (G.count('kingFlashed')) t += '\n- Your jar\'s flash only makes him blink.';
    if (G.count('kingLampsTaken')) t += '\n- He puts out any lit lamp he comes up near by stuffing it with earth.';
    if (G.count('kingSinged')) t += '\n- **Fire damp burns his fur off.** Singed, he comes after me, but everything lands.';
    if (G.count('kingCrownOff')) t += '\n- **The roof knocked his crown off**, and while he scrabbled after it everything landed.';
    if (G.count('kingCrownBack')) t += '\n- If he or one of his molemen gets to the crown first, it goes straight back on. Nobody can take it from under my feet.';
    if (G.count('kingClodHits')) t += '\n- He lobs clods of earth at my light, and they smother my lantern for a few seconds. He lifts each one over his head first and throws it at where I was standing.';
    // 20: the spark's range (js/content/forest.js, 10 scale-1 cells) in mine3's scale-2 steps
    if (G.count('kingSparkShort')) t += '\n- A spark only carries about 20 steps before it burns out.';
    if (G.count('kingSwats')) t += '\n- He remembers where my sparks come from. Spark him twice from the same side and he works the next seam facing that way, and bats the sparks away. A flash, or a spark from the other side, still sets it off.';
    return t;
  });
  N('n_lanternheap', 'things', 'the heap of lanterns', 'The Mole King hated the light so much he stole every lantern in the mine and sat on them. Every one of them still had fireflies in it.');

  G.registerSecret('mine_canary', 'the canary sings');
  G.registerSecret('mine_echo', 'the miners\' song');
  G.registerSecret('mine_majesty', 'your majesty');
  G.registerSecret('day_jory', 'Jory was here');

  G.registerCast({ id: 'moleking', name: 'the Mole King', role: 'lord of the under-dark', line: 'He hated the light so much that he sat on four hundred lanterns.' });
  G.registerCast({ id: 'canary', name: 'the canary', role: 'the mine\'s last canary', line: 'It stopped singing when the lamps went out, and if you light them it sings again.' });

  // ---------------------------------------------------------------- the mine's own light
  // the flash's share of env light at a cell (bad air says whether a flash or a lamp showed it), recomputed
  // the way the engine adds it (computeLight: burst kb^2 * 1.9, afterglow f.glow * kg^1.5) over the flash's own
  // cells (z.flash.idx/fall: a ring, or the funnel's beam; W.inFlash fills them in for a flash content set itself).
  function flashPart(z, x, y) {
    const f = z.flash; if (!f || !f.light || !W.inFlash(x, y, z)) return 0;
    const kb = Math.max(0, 1 - f.t / W.FLASH_BURST), kg = Math.max(0, 1 - f.t / f.life);
    const mul = Math.max(kb * kb * 1.9, (f.glow != null ? f.glow : W.FLASH_GLOW) * Math.pow(kg, 1.5));
    const k = f.idx.indexOf(y * z.w + x);
    return k < 0 ? 0 : Math.max(...f.light._c) * (f.light.intensity || 1) * mul * f.fall[k];
  }

  // ---------------------------------------------------------------- crystals (store light)
  const DIM = 0.12;
  function playerLightsCell(z, x, y) {
    const r = W.playerLightRadius(), dx = x - z.player.x, dy = y - z.player.y;
    return dx * dx + dy * dy <= r * r && z.los[y * z.w + x] === 1;
  }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  G.registerEntityKind('crystal', {
    layer: 2, remember: true,
    defaults: { glyph: '♦', color: '#5a5070', hue: '#b48cff', solid: true, hold: 9, name: 'a cave crystal',
      desc: 'A cave crystal. It drinks light, and when you walk away it keeps glowing for a while.' },
    init(e) { e.charge = 0; e._base = W.rgb(e.color); e._hue = W.rgb(e.hue); e._rb = -1; },
    // Light charges a crystal, not bumping; bumping only chips a shard (see onBump), so that is the verb.
    verb: (e, z) => (e.echo || (z.data.picked && z.data.picked[e.id]) || !G.has('pickaxe') ? null : 'chip a shard'),
    onBump(e, z) {
      const picked = z.data.picked || (z.data.picked = {});
      if (e.echo || picked[e.id] || !G.has('pickaxe')) return W.logOnce('crystal:' + e.id, e.charge > 0.2 ? 'The crystal is warm against your hand.' : 'The crystal is cold and dark, and it needs light.', 'muted');
      picked[e.id] = true;
      G.give('crystal', 1);
      W.log('You chip a shard off with the pickaxe.', 'c-acc');
      noise(z, e.x, e.y, 'a pick on a crystal');
    },
    onTick(e, dt, z) {
      const lit = playerLightsCell(z, e.x, e.y);
      if (e.drainT > 0) e.drainT -= dt;
      if (e.muted) { if (!lit) e.muted = false; }
      else if (e.drainT > 0) e.charge = 0;
      else if (lit) e.charge = Math.min(Math.max(e.charge, 1), e.charge + dt * 5);
      else e.charge = Math.max(0, e.charge - dt / (e.hold * (G.hasAbility('crystalkeep') ? CRYSTAL_KEEP : 1)));
      if (e.charge > 0.02 && !e.drained) firstCharge(z);
      const c = Math.min(1.3, e.charge);
      if (c < 0.03) { if (e.light) e.light = null; e._rb = -1; }
      else {
        const rb = Math.round((1 + 3.5 * c) * 2) / 2;
        if (rb !== e._rb || !e.light) { e._rb = rb; e.light = W.light({ radius: rb, color: e.hue, intensity: 0.2, flicker: 0.04 }); }
        e.light.intensity = 0.25 + 1.05 * c;
      }
      const k = Math.min(1, DIM + c * 0.95);
      e._rgb = mix(e._base, e._hue, k);
      e.glyph = e.drainT > 0 ? '◊' : c > 0.35 ? '♦' : '◊';
      // sparkle
      if (c > 0.4 && !G.flag('reduceFlicker') && Math.random() < dt * 2.2 * c) {
        const sx = e.x + G.irand(-2, 2), sy = e.y + G.irand(-1, 1);
        if (z.inside(sx, sy) && !z.opaqueAt(sx, sy) && z.canSee(sx, sy) && !W2.occupied(z, sx, sy)) z.float(sx, sy, G.pick(['·', '°', '·', '\'']), e.hue, 0.35, true);
      }
    },
  });
  function firstCharge(z) {
    if (G.flag('crystalSeen')) return;
    G.setFlag('crystalSeen'); G.discover('n_crystals');
    W.log('A crystal drinks up your light. When you step away, it keeps glowing on its own and fades slowly.', 'c-ff');
  }
  G.on('flash', (z) => {
    if (!/^mine/.test(z.id)) return;
    for (const e of z.entities) if (e.kind === 'crystal' && !e.dead && !e.muted && !(e.drainT > 0) && W.inFlash(e.x, e.y, z)) e.charge = Math.max(e.charge, 1.6);
  });

  // ---------------------------------------------------------------- ironstone veins
  // A rusty streak in the rock beside the floor. Chip it once with the pickaxe for a lump of ironstone
  // (zoneData(zone).picked[veinId], the crystals' record).
  G.registerEntityKind('vein', {
    layer: 2, remember: true,
    defaults: { glyph: '▒', color: '#b0603a', solid: true, name: 'a streak of ironstone',
      desc: 'A streak of rusty red stone in the rock wall.' },
    init(e, z) { if (z.data.picked && z.data.picked[e.id]) { e.color = '#5e4a3e'; e.glyph = '░'; } },
    verb: (e, z) => ((z.data.picked && z.data.picked[e.id]) || !G.has('pickaxe') ? null : 'chip it'),
    onBump(e, z) {
      const picked = z.data.picked || (z.data.picked = {});
      if (picked[e.id]) return W.logOnce('vein:' + e.id, 'There\'s nothing left in this streak but a dent where you chipped it.', 'muted');
      if (!G.has('pickaxe')) return W.logOnce('vein:' + e.id, 'A streak of rusty, heavy stone in the rock. You\'d need a pick to get any of it out.', 'muted');
      picked[e.id] = true;
      e.color = '#5e4a3e'; e._rgb = W.rgb(e.color); e.glyph = '░';
      G.give('ironstone', 1);
      W.log('You chip a lump of ironstone out of the rock with the pickaxe.', 'c-acc');
      noise(z, e.x, e.y, 'a pick on ironstone');
      console.log('[mine] ironstone vein', e.id, 'chipped in', z.id, '(now holding', (G.state.inv.ironstone || 0) + ')');
    },
  });

  // ---------------------------------------------------------------- bad air
  // Choking: DAMP_BASE of max hp after DAMP_TICK s, DAMP_GROW more each tick after, until DAMP_CLEAR s
  // of clean air. Escalating, so no amount of healing or armour makes it safe (50-pilot-redesign "Gates").
  const DAMP_TICK = 0.5, DAMP_BASE = 0.05, DAMP_GROW = 0.035, DAMP_CLEAR = 1.5;
  const DAMP_SHOW = 0.15;   // env light at a bad-air cell that shows its haze
  // bad air, or the King's fire damp (mine3: z._gasN, see gasAt below), which chokes the same way
  const isDamp = (z, x, y) => !!z.tileAt(x, y).damp || gasAt(z, x, y);
  function dampEnter(z) {
    z._dampT = 0; z._chokeK = 0; z._cleanT = 99;
    z._damp = [];
    for (let i = 0; i < z.w * z.h; i++) if (z.cells[i].damp) z._damp.push(i);
    if (!z._damp.length) return;
    const seen = z.data.damp || [];
    for (const i of seen) if (z.cells[i] && z.cells[i].damp) z.cells[i] = z.resolveTile('B');
    z._dampLeft = z._damp.filter((i) => z.cells[i].ch !== 'B');
  }
  function revealDamp(z, list, why) {
    if (!list.length) return;
    const B = z.resolveTile('B'), seen = z.data.damp || (z.data.damp = []);
    for (const i of list) { z.cells[i] = B; seen.push(i); }
    const set = new Set(list);
    z._dampLeft = z._dampLeft.filter((i) => !set.has(i));
    console.log('[mine] bad air shown in', z.id, ':', list.length, 'cells by', why, '(' + z._dampLeft.length + ' still hidden)');
    if (why === 'lamp' && !G.flag('dampSeenLamp')) { G.setFlag('dampSeenLamp'); G.discover('n_damp'); W.log('In the light a faint green haze shows, lying low over the floor. That\'s the bad air.', 'c-acc'); }
    if (why === 'flash' && !G.flag('dampSeenFlash')) { G.setFlag('dampSeenFlash'); G.discover('n_damp'); W.log('For a moment the flash shows a green haze lying low over the floor. That\'s the bad air.', 'c-acc'); }
    if (why === 'helmet') W.logOnce('helmdamp', 'The helmet\'s little lamp burns green, and in its light you can see the bad air lying over the floor.', 'c-acc');
  }
  // Bad air announces itself before it kills (a cold playtester walked south from mine1's mouth into the old
  // gallery and died with no warning): with unseen bad air within SMELL_S1 (scale-1) cells of you, in line of
  // sight, and you not in it yet, you taste it (once per SMELL_AGAIN s). It says it's near, not where.
  const SMELL_S1 = 2, SMELL_AGAIN = 15;
  function smellDamp(z) {
    const p = z.player, r = W.S(SMELL_S1);
    if (z.t - (z._smellT == null ? -99 : z._smellT) < SMELL_AGAIN || isDamp(z, p.x, p.y)) return;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = p.x + dx, y = p.y + dy;
      if (!z.inside(x, y)) continue;
      const i = y * z.w + x, c = z.cells[i];
      if (!c.damp || c.ch === 'B' || z.los[i] !== 1) continue;
      z._smellT = z.t;
      W.log('The air close by tastes of pennies. There\'s bad air close by, and your own light won\'t show you where.', 'c-bad');
      console.log('[mine] smelled hidden bad air at', x + ',' + y, 'from', p.x + ',' + p.y, 'in', z.id);
      return;
    }
  }
  function dampFrame(z, dt) {
    // show: every 0.15 s, the hidden cells that env light reaches (or your own light, with the helmet)
    z._dampScan = (z._dampScan || 0) - dt;
    if (z._damp && z._damp.length && z._dampScan <= 0 && z._dampLeft.length) {
      z._dampScan = 0.15;
      smellDamp(z);
      const helm = G.hasAbility('damplamp'), r = W.playerLightRadius(), p = z.player;
      const byEnv = [], byHelm = [];
      const flashOn = !!z.flash;
      for (const i of z._dampLeft) {
        const x = i % z.w, y = (i - x) / z.w;
        if (z.los[i] !== 1) continue;
        if (z.envLightAt(x, y) >= DAMP_SHOW) byEnv.push(i);
        else if (helm && (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y) <= r * r) byHelm.push(i);
      }
      if (byEnv.length) revealDamp(z, byEnv, flashOn && byEnv.every((i) => flashPart(z, i % z.w, (i - i % z.w) / z.w) >= DAMP_SHOW * 0.5) ? 'flash' : 'lamp');
      if (byHelm.length) revealDamp(z, byHelm, 'helmet');
    }
    // choke
    const p = z.player;
    if (z.dying) return;
    if (isDamp(z, p.x, p.y)) {
      z._cleanT = 0;
      z._dampT += dt;
      if (z._dampT >= DAMP_TICK) {
        z._dampT -= DAMP_TICK;
        const dmg = Math.ceil(G.stats().maxHp * (DAMP_BASE + DAMP_GROW * z._chokeK));
        z._chokeK++;
        W.hurtPlayer(dmg, 'bad air');
        if (z._chokeK === 1) {
          if (!G.flag('dampChoked')) { G.setFlag('dampChoked'); G.discover('n_damp'); console.log('[mine] first choke in', z.id, 'at', p.x + ',' + p.y); }
          if (gasAt(z, p.x, p.y)) {
            G.discover('n_damp');
            if (z.tileAt(p.x, p.y).ch === 'Y') W.hint('This air shimmers yellow in the light, and it smells of struck matches.');
            else W.log('The air here smells of struck matches, and it catches in your throat.', 'c-bad');
            W.logOnce('lanterngas', 'Your lantern\'s fireflies sit still behind the glass, and the gas doesn\'t catch.', 'muted');
          } else W.log(z.tileAt(p.x, p.y).ch === 'B' ? 'You walk into the green haze, and it catches in your throat.' : 'The air here is bad. It tastes of pennies, and your head swims. You can\'t see it by your own light.', 'c-bad');
        } else if (z._chokeK === 4) W.log('You\'re choking now, and it gets worse with every breath. Get out of it!', 'c-bad');
      }
    } else {
      z._cleanT += dt;
      if (z._cleanT >= DAMP_CLEAR) { z._chokeK = 0; z._dampT = 0; }
    }
  }

  // ---------------------------------------------------------------- burrowers (molemen and their king)
  // Underground a burrower is parked off the map (x/y = OFF) so nothing can hit it; its real position is
  // ux/uy, which moves straight through rock and floor towards you. Its dust shows where it is.
  const OFF = -9;
  function dust(z, x, y, big) {
    if (G.flag('reduceFlicker') || !z.inside(x, y)) return;
    const put = (a, b) => { if (z.inside(a, b) && z.los[b * z.w + a] === 1 && !z.opaqueAt(a, b) && !W2.occupied(z, a, b)) z.float(a, b, G.pick([':', '.', ',', ':', '∴']), '#b08a60', 0.6, true); };
    put(x, y);
    if (big) for (let k = 0; k < 4; k++) put(x + G.irand(-3, 3), y + G.irand(-1, 1));
  }
  function goUnder(e) {
    e.ux = e.x; e.uy = e.y; e.x = OFF; e.y = OFF;
    e.st = 'under'; e.hidden = true; e.solid = false;
  }
  function moveUnder(e, z, dt, cellsPerS) {
    const p = z.player;
    e.mv = (e.mv || 0) + dt * cellsPerS;
    while (e.mv >= 1) {
      e.mv -= 1;
      const dx = Math.sign(p.x - e.ux), dy = Math.sign(p.y - e.uy);
      if (Math.abs(p.x - e.ux) <= 1 && Math.abs(p.y - e.uy) <= 1) break;
      const nx = e.ux + dx, ny = e.uy + dy;
      if (nx > 0 && ny > 0 && nx < z.w - 1 && ny < z.h - 1) { e.ux = nx; e.uy = ny; }
    }
  }
  // the body cells of `e` if its anchor stood at (x, y)
  const bodyAt = (e, x, y) => (e.sprite && e.footprint ? W.spriteCells({ x, y, sprite: e.sprite, spriteAnchor: e.spriteAnchor }) : [{ x, y }]);
  function fitsAt(z, e, x, y) {
    const p = z.player;
    for (const c of bodyAt(e, x, y)) {
      if (!z.inside(c.x, c.y) || z.tileSolid(c.x, c.y, e)) return false;
      if (c.x === p.x && c.y === p.y) return false;
      if (z.entitiesAt(c.x, c.y).some((o) => o !== e && o.solid && !o.dead)) return false;
    }
    return true;
  }
  // every anchor where its body fits with one cell orthogonally next to you
  function spotsBeside(z, e, reach) {
    const p = z.player, out = [];
    for (let dy = -reach.y; dy <= reach.y; dy++) for (let dx = -reach.x; dx <= reach.x; dx++) {
      const x = p.x + dx, y = p.y + dy;
      const body = bodyAt(e, x, y);
      if (!body.some((c) => Math.abs(c.x - p.x) + Math.abs(c.y - p.y) === 1)) continue;
      if (fitsAt(z, e, x, y)) out.push({ x, y });
    }
    return out;
  }
  function ringCells(z, body, w) {
    const own = new Set(body.map((c) => c.x + ',' + c.y)), out = [];
    for (const c of body) for (let dy = -w; dy <= w; dy++) for (let dx = -w; dx <= w; dx++) {
      const x = c.x + dx, y = c.y + dy, k = x + ',' + y;
      if (own.has(k) || !z.inside(x, y) || z.tileSolid(x, y)) continue;
      own.add(k); out.push({ x, y });
    }
    return out;
  }

  // ---------------------------------------------------------------- creatures
  const crownOn = () => G.hasAbility('crowned');   // the Mole King's crown
  // --- molemen: <m> (3x1). Noticing you they dive; their dust comes at you; they come up in the darkest
  // cell next to you that is not lit (env light <= LIGHT_AVERSE_MAX), telegraphed; claw for a while; dive.
  const MOLE = ['<m>'], MOLE_DUCK = ['<n>'], MOLE_DUCK_T = 0.35;
  const MOLE_GRAB = { hold: 1, perSecond: 10 };   // the ankle grab (52-enemy-behaviour.md 3.6)
  function molemanAI(e, z, dt) {
    const p = z.player;
    if (e.fetch) { const cr = z.find('m3_crownroll'); if (cr) return moleFetch(e, z, dt, cr); e.fetch = false; }
    if (crownOn() && e.st !== 'under' && e.st !== 'rising') {
      e.engaged = false; e.angry = 0;
      if (man(e, p) <= W.S(4) && z.canSee(e.x, e.y) && !e.bowed) {
        e.bowed = true;
        z.float(e.x, e.y - 1, 'bow', '#e9c46a', 1.2);
        if (!G.flag('molemenBowed')) {
          G.setFlag('molemenBowed'); G.findSecret('mine_majesty');
          W.log('The moleman sees the crown and freezes. Then it bows low and mumbles "Your majesty."', 'c-ff');
        } else W.logOnce('bow', 'A moleman bows to your crown, and you nod back.', 'muted');
      }
      return W.ai.wander(e, z, 0.25);
    }
    if (e.st === 'under') {
      e.angry = 5; e.engaged = true;
      e.stT -= dt;
      moveUnder(e, z, dt, W.S(4.5));
      e.dustT = (e.dustT || 0) - dt;
      if (e.dustT <= 0) { e.dustT = 0.12; dust(z, e.ux, e.uy); }
      lookMark(e, z);
      if (e.stT > 0 || cheb({ x: e.ux, y: e.uy }, p) > 2) return;
      // the darkest unlit cell beside you where it fits
      const spots = spotsBeside(z, e, { x: 2, y: 1 }).map((s) => ({ ...s, l: z.envLightAt(s.x, s.y) })).filter((s) => s.l <= W.LIGHT_AVERSE_MAX).sort((a, b) => a.l - b.l);
      if (!spots.length) {
        e.stT = 0.4;
        if (z.envLightAt(p.x, p.y) > W.LIGHT_AVERSE_MAX) W.logOnce('molecircle', 'The dust circles round the edge of the light. Whatever is under there won\'t come up into it.', 'c-acc');
        return;
      }
      const s = spots[0];
      e.st = 'rising'; e.ux = s.x; e.uy = s.y;
      // the floor heaves where it will come up (H3 'ground', in its own earth colour)
      z.telegraph(bodyAt(e, s.x, s.y), 0.5, () => moleSurface(e, z), '#c08040', { style: 'ground', glyphs: '∩~∩' });
      return;
    }
    if (e.st === 'rising' || e.st === 'grab') return;
    if (e.st === 'up') {
      e.stT -= dt;
      // it ducks (MOLE_DUCK) a moment before it dives; next to you as it goes, it grabs your ankle (H4: held 1 s,
      // hit it or twist free) and only then goes down
      if (e.stT <= MOLE_DUCK_T && e.sprite !== MOLE_DUCK) e.sprite = MOLE_DUCK;
      if (e.stT <= 0 && !e.dead) {
        if (!crownOn() && W.spriteCells(e).some((c) => man(c, p) === 1)) {
          e.st = 'grab';
          W.grab(e, { hold: MOLE_GRAB.hold, perSecond: MOLE_GRAB.perSecond, attack: 'grabber', name: 'a moleman', onEnd: (zz, why) => { if (!e.dead && e.st === 'grab') moleDive(e, zz); } });
          W.logOnce('molegrab', 'The moleman ducks to dive and grabs your ankle on the way down.', 'c-bad');
          return;
        }
        return moleDive(e, z);
      }
      return W.ai.chase(e, z, dt);
    }
    // idle: wanders near home until it notices you, then dives
    if (e.engaged) {
      goUnder(e); e.stT = 0.3; dust(z, e.ux, e.uy);
      G.discover('n_moleman');
      W.logOnce('molefirst', 'The moleman squints at your lantern and dives into the floor. A little trail of dust comes towards you.', 'c-bad');
      return;
    }
    return W.ai.wander(e, z, 0.3);
  }
  // Looking through the hag stone (the `look` verb, W.looking()): a moleman under the floor shows as a heaving mound
  // where it really is, in your line of sight (its dust only trickles). Counter mine.lookMole grows n_hagstone.
  function lookMark(e, z) {
    if (!W.looking() || !z.inside(e.ux, e.uy) || z.los[e.uy * z.w + e.ux] !== 1 || z.opaqueAt(e.ux, e.uy)) return;
    z.float(e.ux, e.uy, '∩', '#f0c890', 0.12, true);
    if (!e.lookSeen) { e.lookSeen = true; G.addCount('mine.lookMole'); console.log('[mine] look: a moleman under the floor at', e.ux + ',' + e.uy, 'in', z.id); }
  }
  function moleDive(e, z) {
    e.sprite = MOLE; goUnder(e); e.stT = G.rand(1.0, 1.8); dust(z, e.ux, e.uy);
  }
  function moleSurface(e, z) {
    if (e.dead) return;
    if (!fitsAt(z, e, e.ux, e.uy)) { e.st = 'under'; e.stT = 0.3; return; }
    e.x = e.ux; e.y = e.uy; e.hidden = false; e.solid = true; e.sprite = MOLE;
    e.st = 'up'; e.stT = G.rand(3, 4.5); e.atkCd = 0.35;
    for (const c of bodyAt(e, e.x, e.y)) dust(z, c.x, c.y);
  }
  G.registerEnemy({ id: 'moleman', name: 'moleman', glyph: 'm', color: '#b08a6a', hp: 36, atk: 21, def: 3, speed: 2.1, attackSpeed: 1.1, ai: molemanAI, sight: 6, lightAverse: true,
    sprite: MOLE, spriteAnchor: { x: 1, y: 0 }, footprint: true, spriteColor: (ch) => (ch === 'm' ? '#b08a6a' : '#e0c8a0'),
    // drops: docs/wiki/51-bosses-economy.md section 2 (the King's fight molemen override this in their spawn spec)
    drops: { fireflies: [200, 260], items: [{ id: 'ironstone', chance: 0.2 }, { id: 'penny', chance: 0.1 }] }, desc: 'It\'s short and grumpy and mostly claws, and it squints at your lantern.' });

  // --- bat swarms: noise hunters (52-enemy-behaviour.md 3.6). They roost in the dark ('vwv', still) and never see you:
  // they HEAR you. A loud thing within BAT_HEAR (scale-1; x W.QUIET_SIGHT with `quiet`) wakes every roost in range
  // (noise(): a pick on rock, the winch's spring, a golem's slam): they stir BAT_STIR s ('^w^' flapping in place), fly
  // to where the noise was, then hunt you for BAT_HUNT s, then go back to roost. Walking and blows don't wake them (a
  // blow on a roost does). They won't fly into light (lightAverse).
  const BAT = [['^w^'], ['vwv']], BAT_HEAR = 8, BAT_STIR = 0.5, BAT_HUNT = 12;
  function batStep(e, z, t) {
    if (e.moveCd > 0) return;
    const dx = Math.sign(t.x - e.x), dy = Math.sign(t.y - e.y);
    W.ai.step(e, z, dx, dy) || (dx && W.ai.step(e, z, dx, 0)) || (dy && W.ai.step(e, z, 0, dy)) || (e.moveCd = 0.3);
  }
  function batAI(e, z, dt) {
    if (!e.st) { e.st = 'roost'; e.roost = { x: e.x, y: e.y }; }
    if (e.st === 'roost') { e.engaged = false; return; }
    if (e.st === 'stir') { e.engaged = false; if ((e.t -= dt) <= 0) { e.st = 'seek'; e.t = 6; } return; }
    if (e.st === 'seek') {
      e.engaged = true; e.angry = 2;
      if ((e.t -= dt) <= 0 || cheb(e, e.noise) <= 2 || cheb(e, z.player) <= W.S(3)) { e.st = 'hunt'; e.t = BAT_HUNT; return; }
      return batStep(e, z, e.noise);
    }
    if (e.st === 'hunt') {
      e.engaged = true; e.angry = 2;
      if ((e.t -= dt) <= 0) { e.st = 'home'; console.log('[mine] bats', e.id, 'give up and go back to roost'); return; }
      if (W.ai.melee(e, z)) return;
      return W.ai.chase(e, z, dt);
    }
    // home: back to the roost, and settle
    e.engaged = false;
    if (e.x === e.roost.x && e.y === e.roost.y) { e.st = 'roost'; return; }
    batStep(e, z, e.roost);
  }
  // a loud noise at (x, y): wakes every roosting (or homing) swarm within reach
  function noise(z, x, y, what, reach) {
    const r = W.S(reach || BAT_HEAR) * (G.hasAbility('quiet') ? W.QUIET_SIGHT : 1);
    let woke = 0;
    for (const b of z.entities) {
      if (b.enemy !== 'batswarm' || b.dead || (b.st && b.st !== 'roost' && b.st !== 'home') || cheb(b, { x, y }) > r) continue;
      if (!b.st) b.roost = { x: b.x, y: b.y };
      b.st = 'stir'; b.t = BAT_STIR; b.noise = { x, y }; woke++;
      z.float(b.x, b.y - 1, 'flap', '#c8a8c8', 0.7);
    }
    if (!woke) return;
    G.addCount('mine.batsWoken'); G.discover('n_batswarm');
    W.log(G.count('mine.batsWoken') > 1 ? 'The noise echoes down the tunnel, and bats come flapping out of the dark.' : 'The noise echoes down the tunnel, and somewhere in the dark something starts flapping.', 'c-bad');
    console.log('[mine] noise:', what, 'at', x + ',' + y, 'in', z.id, 'woke', woke, 'bat roost(s)' + (G.hasAbility('quiet') ? ' (quiet: reach x0.7)' : ''));
  }
  G.registerEnemy({ id: 'batswarm', name: 'bat swarm', glyph: 'w', color: '#9a7a9a', hp: 16, atk: 12, def: 0, speed: 4, attackSpeed: 1.4, ai: batAI, sight: 0, lightAverse: true,
    sprite: BAT[1], spriteAnchor: { x: 1, y: 0 }, footprint: true,
    drops: { fireflies: [120, 160] }, desc: 'A swarm of twenty bats hanging from the roof, fast asleep.',
    onTick(e, dt) { if (!e.st || e.st === 'roost') { if (e.sprite !== BAT[1]) e.sprite = BAT[1]; return; } e.flapT = (e.flapT || 0) + dt; const f = Math.floor(e.flapT / 0.14) % 2; if (e.sprite !== BAT[f]) e.sprite = BAT[f]; },
    // a blow on a roost wakes it (and only it)
    onDamage(e, amount, opts, z) { if (!e.st || e.st === 'roost' || e.st === 'home') { if (!e.st) e.roost = { x: e.x, y: e.y }; e.st = 'hunt'; e.t = BAT_HUNT; } return amount; } });

  // --- crystal golems: 3x2. Slow; within 2 cells it raises its arms (the cells round its front telegraphed
  // GOLEM_WIND s) and slams them down (24 raw, knocked back 3).
  const GOLEM = ['{♦}', '/ \\'], GOLEM_UP = ['\\♦/', '/ \\'], GOLEM_WIND = 0.8;
  const GOLEM_SLAM = 38;   // raw (T4 heavy, 52-enemy-behaviour.md 2a)
  const GOLEM_DRINK = { heal: 3, secs: 4, drained: 10 };
  function golemAI(e, z, dt) {
    const p = z.player;
    if (e.slamT > 0) {
      e.slamT -= dt;
      if (e.slamT > 0) return;
      e.sprite = GOLEM; e.slamCd = 2.2;
      z.float(e.x, e.y - 1, 'KRUNCH', '#c8b0ff', 0.8);
      if (e.slamCells.some((c) => c.x === p.x && c.y === p.y)) {
        // heavy (T4 38) and knocked back 3 fine cells (H10 knock: none through the diving helmet's brass)
        const kx = Math.sign(p.x - e.x), ky = Math.sign(p.y - e.y);
        W.hurtPlayer(Math.max(1, Math.round(W.afterDef(GOLEM_SLAM))), 'a crystal golem', { hit: true, by: e, knock: { dx: kx || (ky ? 0 : 1), dy: ky, n: 1.5 } });
        W.log('The golem brings its arms down on you.', 'c-bad');
      }
      noise(z, e.x, e.y, 'a golem slam');
      return;
    }
    if (e.slamCd > 0) e.slamCd -= dt;
    const body = W.spriteCells(e);
    const near = body.some((c) => Math.abs(c.x - p.x) <= 2 && Math.abs(c.y - p.y) <= 2);
    if (e.engaged && near && !(e.slamCd > 0)) {
      e.slamCells = ringCells(z, body, 2);
      e.slamT = GOLEM_WIND; e.sprite = GOLEM_UP;
      W2.telegraph(z, e.slamCells, GOLEM_WIND, () => {}, '#b48cff');
      G.discover('n_golem');
      W.logOnce('golemwind', 'The golem lifts its arms high over its head.', 'c-bad');
      return;
    }
    if (golemDrink(e, z, dt)) return;
    // a golem with `sits` stays on what it's sitting on (m2_golem4 and Jory's mattock)
    if (e.sits) return;
    return W.ai.chase(e, z, dt);
  }
  // It drinks light (52-enemy-behaviour.md 3.6): touching a lit lamp or a glowing crystal, it stops, turns to it and
  // drinks, healing GOLEM_DRINK.heal hp/s for at most GOLEM_DRINK.secs s (its own glow brightening), and the light goes
  // out of it: a crystal goes dark (drained for GOLEM_DRINK.drained s), a lamp goes out. Returns true while drinking.
  function golemDrink(e, z, dt) {
    const lightOf = (q) => (q.kind === 'lamp' && q.isLit) || (q.kind === 'crystal' && q.charge > 0.3 && !(q.drainT > 0) && !q.echo);
    if (!e.drink) {
      if (e.drinkCd > 0) { e.drinkCd -= dt; return false; }
      const body = W.spriteCells(e);
      const q = z.entities.find((o) => !o.dead && lightOf(o) && body.some((c) => Math.max(Math.abs(c.x - o.x), Math.abs(c.y - o.y)) <= 1));
      if (!q) return false;
      e.drink = { id: q.id, t: 0 }; e._light0 = e.light;
      e.light = W.light({ radius: 2.5, color: '#e0d0ff', intensity: 0.95, flicker: 0.2 });
      G.addCount('mine.golemDrank');
      W.logOnce('golemdrink', 'The golem turns to the light and lays its hands on it. Its crystals brighten as it drinks the light out.', 'c-bad');
      console.log('[mine] golem', e.id, 'drinks', q.id, 'hp', e.hp + '/' + e.maxHp);
    }
    const d = e.drink, q = z.find(d.id);
    d.t += dt;
    if (q && lightOf(q) && d.t < GOLEM_DRINK.secs) {
      if (e.hp < e.maxHp) { e.hp = Math.min(e.maxHp, e.hp + GOLEM_DRINK.heal * dt); d.healed = (d.healed || 0) + GOLEM_DRINK.heal * dt; }
      if (q.kind === 'crystal') q.charge = Math.max(0.31, q.charge - dt * 0.3);
      if (Math.random() < dt * 3) z.float(q.x, q.y - 1, G.pick(['°', '·', '\'']), '#e0d0ff', 0.4, true);
      return true;
    }
    // done: the light has gone out of it
    if (q && q.kind === 'crystal') { q.charge = 0; q.drainT = GOLEM_DRINK.drained; }
    else if (q && q.kind === 'lamp' && q.isLit) {
      q.isLit = false; q.light = null; q.color = q.unlitColor || q.color; q._rgb = W.rgb(q.unlitColor || '#6a5a48');
      if (z.data.lit) delete z.data.lit[q.id];
    }
    if (q) { z.float(q.x, q.y - 1, 'fft', '#8c86a8', 0.8); if (z.canSee(q.x, q.y)) W.logOnce('golemdrank:' + q.kind, q.kind === 'lamp' ? 'The lamp goes out under the golem\'s hands.' : 'The crystal goes dark under the golem\'s hands.', 'c-bad'); }
    if (d.healed > 0.5) z.float(e.x, e.y - 1, '+' + Math.round(d.healed), '#8fe08a', 0.8);
    console.log('[mine] golem', e.id, 'drank', d.id, 'for', d.t.toFixed(1), 's, healed', Math.round(d.healed || 0));
    e.light = e._light0 || null; e.drink = null; e.drinkCd = 1.5;
    return false;
  }
  G.registerEnemy({ id: 'golem', name: 'crystal golem', glyph: 'G', color: '#b0a0e0', hp: 96, atk: 21, def: 8, speed: 0.7, attackSpeed: 0.6, ai: golemAI, sight: 6,
    sprite: GOLEM, spriteAnchor: { x: 1, y: 0 }, footprint: true,
    spriteColor: (ch, i, j, e) => (ch === '♦' ? (e.slamT > 0 ? '#f0e0ff' : '#c8b0ff') : '#9a8ac8'),
    drops: { fireflies: [330, 420], items: [{ id: 'crystal', chance: 0.7 }, { id: 'ironstone', chance: 0.5 }] }, desc: 'A slow, heavy heap of walking crystal that\'s hard to hurt.', stone: true,
    light: { radius: 1.5, color: '#b0a0e0', intensity: 0.3, flicker: 0.1 },
    onNotice() { G.discover('n_golem'); } });

  // ---------------------------------------------------------------- shared legend + helpers
  const FLOOR_COL = ['#7c7266', '#72685c', '#857a6e'];
  const LEGEND = {
    '#': { tile: '#', name: 'mine rock', color: ['#7a6a5a', '#6e6050', '#857464'], desc: 'Rock with pick-marks in it.' },
    '.': { tile: '.', name: 'mine floor', color: FLOOR_COL, desc: 'Packed dirt and grit that crunches underfoot.' },
    '=': { tile: '=', name: 'rails', glyph: '=', color: ['#8a7a6a', '#7f7060'], desc: 'Mine rails, rusty but straight.' },
    'P': { tile: '#', name: 'a pit prop', glyph: '║', color: ['#8a6a48', '#7a5c3e'], desc: 'A tree trunk propping up the roof. Somebody has carved their initials in it, and somebody else has crossed them out.' },
    // bad air: looks exactly like the floor until light shows it (then 'B')
    'b': { tile: '.', name: 'mine floor', glyph: '.', color: FLOOR_COL, damp: true, desc: 'Packed dirt and grit that crunches underfoot.' },
    'B': { tile: '.', name: 'bad air', damp: true, frames: '~·~˙', fps: 1.2, color: ['#a8d878', '#98c86a', '#b4e084'], bg: ['#1e3318', '#22381a', '#1a2e14'], desc: 'Bad air lying low over the floor, faintly green. It smells of pennies.' },
  };
  // a map character 'c' is a crystal: placed as an entity with a stable id (zone_crN, in reading order)
  function crystalsFrom(zone, rows) {
    const out = [];
    let n = 0;
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === 'c') out.push({ kind: 'crystal', id: zone + '_cr' + (++n), x, y }); });
    return { rows: rows.map((r) => r.replace(/c/g, '.')), ents: out };
  }
  // every entity on ground it can stand on (all sprite cells for footprints): checked at load
  function checkPlaced(zoneId, map, ents) {
    for (const s of ents) {
      if (s.kind === 'exit') continue;
      const def = s.kind === 'enemy' ? Object.assign({}, G.data.enemies[s.enemy], s) : s;
      const cells = def.sprite && def.footprint ? W.spriteCells(def) : [{ x: s.x, y: s.y }];
      for (const c of cells) {
        const ch = (map[c.y] || '')[c.x];
        if (ch == null || ch === '#' || ch === 'P' || ch === ' ' || ch === 'H' || ch === 'O') throw new Error('[' + zoneId + '] entity ' + (s.id || s.enemy || s.kind) + ' cell ' + c.x + ',' + c.y + ' is on "' + ch + '"');
      }
    }
  }
  // m3 (the Mole King's hall) lamps are part of his fight (he buries them): fightLight keeps their radius, no wax
  const mineLamp = (id, x, y, cost, desc) => ({ kind: 'lamp', id, x, y, cost: cost || 8, fightLight: /^m3_/.test(id), name: 'a mine lamp', glyph: 'i', color: '#6a5a48', litColor: '#ffc870', lightColor: '#ffb04a', radius: /^m3_/.test(id) ? 5 : 4,
    staySolid: /^m3_/.test(id), unlitColor: '#6a5a48',
    desc: desc || 'A miner\'s lamp on a hook. It\'s cheap to light and stays lit.',
    prompt: 'A cold mine lamp on a hook. It takes ' + (cost || 8) + ' fireflies, the miners\' rate.\nLight it?', litMsg: 'The mine lamp catches with a pop, and the tunnel looks less grim.' });
  // A fall of loose earth blocking a crawl (a door that only opens with the digging claw, ability `dig`;
  // the pickaxe can't clear it, which its text says). Dug once, it stays open (door 'opened' record).
  const fall = (id, x, y) => ({ kind: 'door', id, x, y, name: 'a fall of loose earth', glyph: '%', color: '#8a6a48', openGlyph: '.', openColor: '#72685c',
    requires: () => G.hasAbility('dig'),
    verb: (e) => (e.open ? null : 'dig'),
    desc: 'Loose earth that came down from the roof and filled a crawl. There\'s a draught coming through it, so there\'s a space on the other side.',
    lockedText: 'You pick at the loose earth, and more slides down into the hole as fast as you dig. A pick is no good for this. You\'d need something that scoops.',
    openText: 'You dig into the earth with the claw. It scoops the earth out behind you instead of letting it slide back into the hole, and soon you\'re through.',
    onOpen: () => console.log('[mine] dug through', id) });
  // Saves from before the scale-2 rebuild: the zone memory still has the old map's width at load, before
  // the engine re-enters the zone and forgets the old fog. onEnter then moves the player to `top`.
  const OLD_W = { mine1: 64, mine2: 70, mine3: 52 };
  G.on('load', () => {
    for (const id of Object.keys(OLD_W)) {
      const m = G.state.zoneMemory && G.state.zoneMemory[id], def = G.data.zones[id];
      if (m && m.w && def && m.w !== def.map[0].length) { G.zoneData(id).oldMap = true; console.log('[mine] save from the old map of', id, '(width ' + m.w + ')'); }
    }
  });
  // Saves that beat the Mole King before the "Fire damp" rebuild (2026-11-28) never got his new drops:
  // grant them once (flag kingDropsBackfilled; a kill in the new fight sets it too, so this never doubles).
  // The fireflies make up the difference between the old drop (at most 850) and the new 10,000.
  const KING_BACKFILL = { fireflies: 9150, items: [['kingsclaw', 1], ['ironstone', 6]] };
  G.on('load', () => {
    if (!G.flag('moleDead') || G.flag('kingDropsBackfilled')) return;
    G.setFlag('kingDropsBackfilled');
    for (const [id, q] of KING_BACKFILL.items) G.give(id, q, true);
    G.gain(KING_BACKFILL.fireflies);
    W.log('Rummaging through your pockets you find something you took off the Mole King and forgot about: one of his claws, six lumps of ironstone and ' + KING_BACKFILL.fireflies + ' fireflies.', 'c-ff');
    console.log('[mine] backfilled the Mole King\'s new drops for a save that had already beaten him:', JSON.stringify(KING_BACKFILL));
  });
  function enterMine(z) {
    if (G.flag('dawn')) z.ambient = 0.5;
    if (z.data.oldMap) {
      const E = z.def.entries, onEntry = Object.keys(E).some((n) => E[n].x === z.player.x && E[n].y === z.player.y);
      if (!onEntry) { console.log('[mine] old (scale-1) save in', z.id, 'at', z.player.x + ',' + z.player.y, '-> top'); W.teleport(E.top.x, E.top.y); }
      delete z.data.oldMap;
    }
    dampEnter(z);
  }

  // ======================================================================
  // mine1: the workings (128 x 56)
  // ======================================================================
  const M1_TOP = { x: 8, y: 3 };
  const ENTRANCE = Object.assign({ zone: 'mine1' }, M1_TOP);
  const M1_LAMPS = ['m1_lamp1', 'm1_lamp2', 'm1_lamp3', 'm1_lamp4', 'm1_lamp5', 'm1_lamp6'];
  // The pillared stope: rock pillars (6x3) in a grid, lanes 4 wide and 3 tall between them. Nodes are lane
  // crossings: column i (x lanes 20-23, 30-33, ... 100-103), row j (y lanes 22-24, 28-30, 34-36, 40-42, 46-48).
  const SX = (i) => 20 + 10 * i, SY = (j) => 22 + 6 * j;
  // The clean way through (lane crossings, entry from the winze at (1,0), out at (8,4) to the lower drift),
  // past both stope lamps (m1_lamp4 at (3,2), m1_lamp5 at (6,2)); a clean dead end runs down the west wall.
  // Every other crossing is bad air, and a bad crossing fills the lanes half way to its neighbours.
  const STOPE_PATH = [[1, 0], [1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [4, 3], [5, 3], [5, 2], [6, 2], [7, 2], [7, 3], [7, 4], [8, 4]];
  const STOPE_CLEAN = STOPE_PATH.concat([[0, 0], [0, 1], [0, 2]]);
  const DAMP_NODES = [];
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) if (!STOPE_CLEAN.some(([a, b]) => a === i && b === j)) DAMP_NODES.push([i, j]);
  function buildWorkings() {
    const K = G.mapkit.grid(128, 56, '#', 71);
    // the mouth: the way out, the canary, the notice, the cart
    K.rect(6, 1, 10, 2, '.');
    K.rect(3, 3, 25, 12, '.');
    K.rect(3, 3, 4, 4, '#'); K.rect(24, 11, 25, 12, '#');
    // the main drift east, with rails
    K.rect(25, 7, 104, 11, '.'); K.rect(25, 9, 104, 9, '=');
    for (const x of [36, 52, 68, 84, 100]) { K.set(x, 7, 'P'); K.set(x, 11, 'P'); }
    // stopes north of the drift
    K.disc(46, 4, 9, 3, '.'); K.rect(43, 5, 49, 6, '.');
    K.disc(78, 4, 10, 3, '.'); K.rect(74, 5, 82, 6, '.');
    // the east chamber
    K.disc(114, 11, 10, 7.5, '.'); K.rect(104, 8, 108, 11, '.');
    // the old gallery: a dead end down the west side, bad air almost all the way, and the foreman's room
    // (a clean lane two cells wide zigzags from wall to wall down it; everything else is bad air)
    K.rect(3, 13, 13, 44, 'b');
    for (const [x0, y0, x1, y1] of [[12, 13, 13, 18], [3, 17, 13, 18], [3, 17, 4, 26], [3, 25, 13, 26], [12, 25, 13, 34], [3, 33, 13, 34], [3, 33, 4, 42], [3, 41, 13, 42], [12, 41, 13, 44]]) K.rect(x0, y0, x1, y1, '.');
    K.rect(3, 45, 16, 52, '.'); K.rect(13, 45, 16, 46, '#');
    // the winze down from the drift into the stope's north-west corner
    K.rect(30, 12, 33, 21, '.');
    // the stope
    K.rect(20, 22, 103, 48, '.');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) K.rect(SX(i) + 4, SY(j) + 3, SX(i) + 9, SY(j) + 5, '#');
    // bad air: each damp node fills its crossing and the lanes half way to its neighbours
    for (const [i, j] of DAMP_NODES) {
      const x0 = SX(i), y0 = SY(j);
      K.rect(x0 - 3, y0, x0 + 6, y0 + 2, 'b', (c) => c === '.');
      K.rect(x0, y0 - 2, x0 + 3, y0 + 4, 'b', (c) => c === '.');
    }
    // a way from the drift's east end down to the stope's north-east (also through bad air)
    K.rect(100, 12, 103, 21, '.');
    // the lower drift to the ladder (south-east)
    K.rect(104, 44, 124, 48, '.'); K.rect(114, 49, 124, 53, '.');
    K.rect(104, 46, 124, 46, '=');
    // the miners' dry (where they hung their wet things), south of the lower drift behind a fall (m1_fall, 107,49)
    K.rect(104, 50, 110, 53, '.'); K.set(107, 49, '.');
    // crystals: c marks
    for (const [x, y] of [[40, 2], [52, 3], [72, 2], [86, 3], [120, 7], [122, 14], [108, 17], [21, 23], [102, 47], [123, 52], [15, 51]]) K.set(x, y, 'c');
    for (let x = 0; x < 128; x++) { K.set(x, 0, '#'); K.set(x, 55, '#'); }
    for (let y = 0; y < 56; y++) { K.set(0, y, '#'); K.set(127, y, '#'); }
    return K.rows();
  }
  const M1 = crystalsFrom('mine1', buildWorkings());
  G.registerPortrait('the canary', [
    '       __/\\__',
    '     .\'  ||  \'.',
    '    |  | || |  |',
    '    |  | (o> | |',
    '    |  | //) | |',
    '    |  |_"_| | |',
    '    |__|_||__|_|',
    '   [____________]',
  ].join('\n'));
  function canaryTalk(e, z) {
    G.meet('canary');
    if (G.flag('dawn')) return G.ui.say('the canary', G.sky.sunUp() ? 'The canary sings at the sunlight coming down the shaft.' : 'The canary is asleep with its head under its wing, because it\'s night up top.');
    if (G.flag('canarySang')) return G.ui.say('the canary', G.pick(['The canary sings, so the mine is safe.', 'The canary hops along its perch and sings at the lamps.']));
    const lit = M1_LAMPS.filter((id) => z.data.lit && z.data.lit[id]).length;
    if (lit < M1_LAMPS.length) {
      return G.ui.say('the canary', lit === 0 ? 'A canary in a cage, fluffed up into a ball. It won\'t sing while the mine lamps in these workings are cold. (' + M1_LAMPS.length + ' of them)' :
        'The canary opens one eye and counts the lit lamps: ' + lit + ' of ' + M1_LAMPS.length + '. It closes the eye again. It wants all of them lit.');
    }
    // CANARY_FF: about half a minute of the hills' income (trimmed 2026-11-28 from 7500 with the mine's chests:
    // docs/wiki/51-bosses-economy.md "Economy table")
    G.setFlag('canarySang'); G.findSecret('mine_canary'); G.gain(CANARY_FF); G.give('crystal', 2);
    console.log('[mine] canary sang');
    G.ui.say('the canary', 'Every lamp in the workings is lit. The canary stands up, shakes out its feathers, and SINGS, loud enough to carry all the way down the tunnels and back.\n\nIt was sitting on two crystals and a pile of fireflies. (+' + CANARY_FF + ' fireflies, +2 crystals)');
  }
  const CANARY_FF = 1500;
  function winchBump(e, z) {
    if (z.data.springTaken) return W.logOnce('winch2', 'The winch is no use to anyone now.', 'muted');
    if (!G.has('pickaxe')) return W.logOnce('winch', 'You tug at the coil spring in the side of the winch. It\'s rusted in, and you\'d need something to lever it out with.', 'muted');
    z.data.springTaken = true;
    G.give('coilspring');
    W.log('You get the pickaxe behind the spring and lever. It comes out of the winch with a BOING that goes all the way down the tunnels.', 'c-good');
    noise(z, e.x, e.y, 'the winch spring', 20);
    console.log('[mine] took the coil spring from the cage winch');
  }
  const M1_ENTS = [
    { kind: 'exit', id: 'mine1_up', x: 8, y: 1, to: 'hills', at: 'mine', glyph: '<', color: '#cfd8ff', name: 'the way out', desc: 'The way back outside.' },
    { kind: 'exit', id: 'mine1_down', x: 119, y: 53, to: 'mine2', at: 'top', glyph: '>', color: '#c9a7ff', name: 'a ladder down', desc: 'A ladder going down into a faint violet glow.' },
    { kind: 'npc', id: 'canary', x: 13, y: 4, name: 'the canary', glyph: 'v', color: '#f4d35e', desc: () => (G.flag('canarySang') || G.flag('dawn') ? 'A canary in a small brass cage, singing.' : 'A canary in a small brass cage, fluffed up into a ball.'), talk: canaryTalk },
    { kind: 'sign', id: 'mine1_sign', x: 5, y: 6, name: 'a notice', glyph: '?', desc: 'A notice nailed to a beam.',
      text: 'NOTICE TO MINERS\n\n1. Light the lamps. They\'re cheap. You\'re not.\n2. If the canary stops singing, so do you.\n3. Mind the damp in the low galleries.\n4. Don\'t lick the crystals.\n5. We mean it about the crystals.\n6. The ladder to the lower workings is at the far south-east end, past the pillars.\n7. No sparks near the coal. We mean that one more than the crystals.\n8. The bats sleep light. Get a lamp lit before you swing a pick near them.' },
    // the old cage winch at the shaft head: the coil spring (Items v2), pulled out with the pickaxe
    { kind: 'thing', id: 'm1_winch', x: 12, y: 3, glyph: '¤', color: '#8a8478', name: 'the cage winch', onBump: winchBump,
      verb: (e, z) => (z.data.springTaken || !G.has('pickaxe') ? null : 'lever the spring out'),
      desc: (e) => (W.zone && W.zone.data.springTaken ? 'The cage winch at the head of the shaft, with a hole in its side where the spring was.' : 'The cage winch at the head of the shaft. Its drum is rusted solid, and a big coil spring is rusted into the side of it.') },
    { kind: 'thing', id: 'mine1_oldcage', x: 4, y: 12, glyph: '¤', color: '#8a7a50', name: 'an empty birdcage', verb: null,
      desc: 'An empty birdcage hanging at the mouth of the old gallery, with its door open. Somebody took the bird in there with them and didn\'t bring it back out.' },
    mineLamp('m1_lamp1', 18, 11), mineLamp('m1_lamp2', 60, 7), mineLamp('m1_lamp3', 115, 5),
    mineLamp('m1_lamp4', SX(3) + 1, SY(2) + 1), mineLamp('m1_lamp5', SX(6) + 1, SY(2) + 1), mineLamp('m1_lamp6', 112, 45),
    { kind: 'chest', id: 'm1_cart', x: 22, y: 4, name: 'an abandoned mine cart', fireflies: 1000, items: [{ id: 'healpotion', q: 1 }], text: 'You rummage in the abandoned cart. Under the coal there\'s a healing potion and a lunchbox full of fireflies.' },
    { kind: 'pickup', id: 'm1_helmet', x: 6, y: 51, item: 'minerhelm', name: 'a miner\'s helmet',
      text: 'A miner\'s helmet hangs on a hook at the end of the old gallery, with its little lamp still in it.' },
    { kind: 'sign', id: 'm1_foreman', x: 13, y: 47, name: 'a slate on the wall', glyph: '?', desc: 'A slate with chalk on it.',
      text: 'GALLERY SHUT\n\nToo much damp. Jory\'s bird keeled over twice.\nNobody goes past the cage without a lamp.\n\n- the foreman' },
    // finds (20-world.md "mine1-mine3", "Finds"): Jory's tin at the bottom of the stope's clean west lane;
    // the dry behind a fall off the lower drift (dig it with the claw from mine2's moleman den)
    { kind: 'pickup', id: 'm1_jorytin', x: 21, y: 36, item: 'jorytin', name: 'a lunch tin', glyph: '=', color: '#a8a8a0',
      text: 'At the bottom of the west lane, where the clean air stops, somebody has left their lunch tin.' },
    fall('m1_fall', 107, 49),
    { kind: 'pickup', id: 'm1_jacket', x: 105, y: 51, item: 'donkeyjacket', name: 'a jacket on a nail', glyph: '&', color: '#6a6a74',
      text: 'Behind the fall is the miners\' dry, where they hung their wet things to dry. One donkey jacket is still on its nail.' },
    { kind: 'pickup', id: 'm1_kneepads', x: 110, y: 50, item: 'kneepads', name: 'something leather on a hook', glyph: '"', color: '#a87850',
      text: 'A pair of knee pads, on the hook next to the door. They\'ve been mended more often than the bench has.' },
    { kind: 'thing', id: 'm1_drybench', x: 108, y: 52, glyph: '=', color: '#8a6a48', name: 'a bench', verb: null,
      desc: 'A long bench under a row of nails, with a game of noughts and crosses carved into it.' },
    // ironstone veins (51-bosses-economy.md section 3) and the mine's pennies
    { kind: 'vein', id: 'm1_vein1', x: 25, y: 5 }, { kind: 'vein', id: 'm1_vein2', x: 50, y: 2 }, { kind: 'vein', id: 'm1_vein3', x: 87, y: 4 },
    { kind: 'vein', id: 'm1_vein4', x: 123, y: 10 }, { kind: 'vein', id: 'm1_vein5', x: 16, y: 48 }, { kind: 'vein', id: 'm1_vein6', x: 124, y: 47 },
    { kind: 'pickup', id: 'm1_penny1', x: 109, y: 51, item: 'penny', glyph: 'o', color: '#7a9a6a', name: 'a penny',
      text: 'Under the bench in the dry there\'s a green penny with a hole in it. Somebody dropped it changing their boots.' },
    { kind: 'pickup', id: 'm1_penny2', x: 5, y: 12, item: 'penny', glyph: 'o', color: '#7a9a6a', name: 'a penny',
      text: 'Under the empty birdcage there\'s a green penny with a hole in it, the kind you leave for luck.' },
    { kind: 'enemy', enemy: 'moleman', id: 'm1_mole1', x: 62, y: 10 },
    { kind: 'enemy', enemy: 'moleman', id: 'm1_mole2', x: SX(3) + 2, y: SY(1) + 1 },
    { kind: 'enemy', enemy: 'moleman', id: 'm1_mole3', x: SX(7) + 2, y: SY(3) + 1 },
    { kind: 'enemy', enemy: 'moleman', id: 'm1_mole4', x: 112, y: 14 },
    { kind: 'enemy', enemy: 'batswarm', id: 'm1_bats1', x: 46, y: 4 },
    { kind: 'enemy', enemy: 'batswarm', id: 'm1_bats2', x: 78, y: 4 },
    { kind: 'enemy', enemy: 'batswarm', id: 'm1_bats3', x: 116, y: 15 },
    ...M1.ents,
  ];
  checkPlaced('mine1', M1.rows, M1_ENTS);
  G.registerZone({
    id: 'mine1', name: 'the old mine', music: 'old-mine', ambient: 0, scale: 2, respawn: ENTRANCE,
    spawn: M1_TOP,
    entries: { top: M1_TOP, bottom: { x: 119, y: 51 } },
    map: M1.rows,
    legend: LEGEND,
    entities: M1_ENTS,
    onEnter(z) {
      enterMine(z);
      G.discover('n_mine');
      console.log('[mine] enter mine1; lamps lit', M1_LAMPS.filter((id) => z.data.lit && z.data.lit[id]).length, 'bad air shown', (z.data.damp || []).length);
    },
    onFrame(z, dt) { z._clk = now(z) + dt; dampFrame(z, dt); },
  });

  // ======================================================================
  // mine2: the crystal caverns + the echo room (136 x 60)
  // ======================================================================
  const ORDER = ['ember', 'moss', 'sky', 'rust'];
  const ECHO = {
    sky: { hue: '#8ac8ff', name: 'a sky crystal', note: 'a high, clear note' },
    ember: { hue: '#ff9a4a', name: 'an ember crystal', note: 'a low, warm note' },
    rust: { hue: '#d06a4a', name: 'a rust crystal', note: 'a scratchy note, like a squeaky gate' },
    moss: { hue: '#7ad07a', name: 'a moss crystal', note: 'a soft, humming note' },
  };
  // slots north of the hall, left to right: sky, ember, rust, moss (x of the slot; the crystal sits at y 4)
  const SLOTS = { sky: 64, ember: 76, rust: 88, moss: 100 };
  const echoCrystal = (echo) => ({ kind: 'crystal', id: 'echo_' + echo, x: SLOTS[echo], y: 4, echo, hue: ECHO[echo].hue, hold: 18, name: ECHO[echo].name,
    desc: ECHO[echo].name + ', at the back of a narrow slot in the rock. When it\'s lit, it sings ' + ECHO[echo].note + '.' });
  const HIDDEN = { x: 117, y0: 16, y1: 20 };
  function echoFrame(z) {
    const cs = z.entities.filter((e) => e.echo && !e.dead);
    for (const e of cs) {
      if (e.charge < 0.15 && e.rang) e.rang = false;
      if (e.charge >= 0.85 && !e.rang) { e.rang = true; ring(z, e, cs); }
    }
  }
  function openWall(z) { for (let y = HIDDEN.y0; y <= HIDDEN.y1; y++) z.setTile(HIDDEN.x, y, '.'); }
  function ring(z, e, cs) {
    G.discover('n_echo');
    z.float(e.x, e.y + 1, '♪', e.hue, 1.2);
    if (z.data.echoSolved) return W.log(e.name.replace(/^an? /, 'The ') + ' sings ' + ECHO[e.echo].note + '.', 'muted');
    z.echoStep = z.echoStep || 0;
    const want = ORDER[z.echoStep];
    // a crystal already sung in this attempt just sings again (relighting it keeps the song going)
    if (ORDER.indexOf(e.echo) < z.echoStep) return W.log('The ' + e.echo + ' crystal sings its note again and keeps its place in the song.', 'muted');
    if (e.echo !== want) {
      for (const c of cs) { c.charge = 0; c.rang = false; c.light = null; }
      e.muted = true;
      z.echoStep = 0;
      W.log('The ' + e.echo + ' crystal sings out of turn. The others clash with it horribly, and all four go dark.', 'c-bad');
      console.log('[mine] echo wrong:', e.echo, 'wanted', want);
      return;
    }
    z.echoStep++;
    W.log('The ' + e.echo + ' crystal sings ' + ECHO[e.echo].note + '. (' + z.echoStep + ')', 'c-acc');
    if (z.echoStep < ORDER.length) return;
    const faded = cs.filter((c) => c.charge < 0.2);
    if (faded.length) {
      z.echoStep = 0;
      W.log('But the ' + faded.map((c) => c.echo).join(' and the ') + ' crystal has already gone quiet, and the song falls apart.', 'c-bad');
      return;
    }
    z.data.echoSolved = true;
    openWall(z);
    G.findSecret('mine_echo');
    console.log('[mine] echo puzzle solved');
    W.log('All four crystals sing at once, in a chord that makes your teeth itch.', 'c-ff');
    W.log('To the east, at the end of the hall, a section of wall slides aside in a puff of old dust.', 'c-ff');
  }
  function buildCaverns() {
    const K = G.mapkit.grid(136, 60, '#', 83);
    // arrival from the ladder, and the west cavern
    K.rect(7, 1, 13, 6, '.');
    K.disc(22, 19, 15, 11, '.'); K.rect(8, 6, 14, 10, '.');
    K.disc(14, 33, 8, 5, '.');
    // a passage from the west cavern east into the echo hall (the wrong way in: it rings sky first)
    K.rect(36, 16, 56, 19, '.');
    // the echo hall and its four slots
    K.rect(56, 14, 116, 22, '.');
    for (const x of Object.values(SLOTS)) K.rect(x, 4, x, 13, '.');
    // the humming wall and the room behind it
    K.rect(HIDDEN.x, HIDDEN.y0, HIDDEN.x, HIDDEN.y1, 'H'); K.rect(118, 14, 128, 22, '.');
    // the corridor under the hall, and its four passages up (one under each slot)
    K.rect(30, 30, 120, 32, '.');
    K.rect(30, 20, 33, 29, '.'); K.rect(48, 33, 52, 34, '.');   // a niche for the corridor's lamp
    for (const x of Object.values(SLOTS)) K.rect(x - 1, 23, x + 1, 29, '.');
    // bad air in the corridor's west half: pockets two rows deep, so one clean row winds between them
    for (const [x0, x1, top] of [[38, 44, true], [46, 50, false], [52, 56, true], [58, 62, false], [66, 70, true], [80, 86, false]]) K.rect(x0, top ? 30 : 31, x1, top ? 31 : 32, 'b');
    // caverns south
    K.disc(48, 44, 16, 8, '.'); K.disc(84, 46, 18, 8, '.'); K.disc(116, 42, 12, 7, '.');
    K.rect(44, 33, 48, 37, '.'); K.rect(110, 33, 114, 36, '.'); K.rect(62, 44, 68, 47, '.'); K.rect(100, 44, 106, 47, '.');
    K.rect(20, 37, 24, 44, '.'); K.rect(20, 44, 34, 47, '.');
    // the two-man door (Items v2, docs/wiki/33-items-v2.md 4b): the corridor under the hall runs on east past its
    // end to a stone door (PLATE_DOOR) with a pressure plate either side of the passage; behind it, the miners' store
    K.rect(121, 30, 126, 32, '.'); K.set(127, 31, '.');
    K.rect(128, 28, 133, 34, '.');
    // the shaft down (south-east)
    K.rect(122, 48, 132, 58, '.');
    // the lamp room, south of the west cavern's pocket behind a fall (m2_fall, 14,39)
    K.rect(6, 40, 17, 45, '.'); K.set(14, 39, '.');
    // the moleman den under the south cavern: a hole at 84,54 and a crawl down into it
    K.set(84, 54, '.'); K.set(84, 55, '.'); K.rect(76, 56, 92, 58, '.');
    // crystals
    for (const [x, y] of [[14, 12], [26, 9], [33, 16], [12, 25], [30, 27], [20, 30], [8, 34], [38, 40], [56, 49], [46, 51], [76, 40], [92, 52], [98, 42], [112, 37], [124, 45], [130, 56], [126, 20]]) K.set(x, y, 'c');
    for (let x = 0; x < 136; x++) { K.set(x, 0, '#'); K.set(x, 59, '#'); }
    for (let y = 0; y < 60; y++) { K.set(0, y, '#'); K.set(135, y, '#'); }
    return K.rows();
  }
  const M2 = crystalsFrom('mine2', buildCaverns());
  const PLATES = [{ id: 'm2_plate1', x: 122, y: 30 }, { id: 'm2_plate2', x: 125, y: 32 }];
  const PLATE_DOOR = { x: 127, y: 31 };
  // both plates pressed (W.pressed: the player or a `weight` such as the old scarecrow on each) -> the door opens for good
  function plateFrame(z) {
    if (z.data.plateDoor) return;
    const pl = PLATES.map((q) => z.find(q.id)); if (pl.some((q) => !q)) return;
    const down = pl.filter((q) => W.pressed(q, z)).length;
    if (down !== z._platesDown) { z._platesDown = down; if (down === 1) W.logOnce('plate1', 'A plate sinks into the floor with a clunk. Somewhere behind the wall a chain pulls tight, then goes slack again.', 'c-acc'); }
    if (down < pl.length) return;
    z.data.plateDoor = true;
    const d = z.find('m2_platedoor'); if (d) z.remove(d);
    z.invalidate();
    W.log('Both plates go down at once. The chains in the wall rattle, and the stone door grinds up into the roof.', 'c-good');
    console.log('[mine] the two-man door opened (plates', PLATES.map((q) => q.id).join(', '), 'held)');
  }
  const M2_ENTS = [
    { kind: 'exit', id: 'mine2_up', x: 10, y: 1, to: 'mine1', at: 'bottom', glyph: '<', color: '#cfd8ff', name: 'the ladder up' },
    { kind: 'exit', id: 'mine2_down', x: 128, y: 58, to: 'mine3', at: 'top', glyph: '>', color: '#e76f51', name: 'a dark shaft down', desc: 'A shaft going down. It smells of earth and old mole.' },
    echoCrystal('sky'), echoCrystal('ember'), echoCrystal('rust'), echoCrystal('moss'),
    { kind: 'sign', id: 'mine2_song', x: 58, y: 22, name: 'scratches on the wall', glyph: '?', color: '#c9a7ff', desc: 'Words a miner scratched into the rock with a nail.',
      text: 'THE MINERS\' SONG\n(scratched in with a nail)\n\nFirst the EMBER, for the cold,\nthen the MOSS, for the deep,\nthen the SKY, for the ones who went up,\nlast the RUST, for the picks we left behind.\n\nSing it all together and the hill will listen.\n\n(P.S. A crystal sings the moment your lantern can SEE it, even from across the room. So mind where you walk: let them see you one at a time, in the order of the song.)' },
    { kind: 'pickup', id: 'mine2_note_la', x: 126, y: 16, item: 'note_la', name: 'a flake of slate', glyph: '*', color: '#f4d35e', text: 'Behind the singing wall, propped against the rock, there\'s a flake of slate with "la" scratched into it. It rings when you tap it.',
      light: { radius: 2, color: '#f4d35e', intensity: 0.5, flicker: 0.2 } },
    { kind: 'chest', id: 'mine2_hidden', x: 122, y: 21, fireflies: 2000, items: [{ id: 'crystal', q: 3 }], text: 'A miner\'s strongbox, hidden behind the singing wall, with their savings in it: three good crystals and a lot of fireflies.' },
    // finds (20-world.md "mine1-mine3", "Finds"): the lamp room behind a fall off the west cavern's pocket;
    // the moleman den (the digging claw) down a hole in the south cavern's floor
    fall('m2_fall', 14, 39),
    { kind: 'sign', id: 'm2_lampbook', x: 10, y: 40, name: 'the lamp book', glyph: '?', desc: 'A ledger on a chain, swollen with damp.',
      text: 'LAMP BOOK\n\nJory: out\nJory: out\nJory: out\n(JORY, BRING THE LAMPS BACK)\n\nForeman: the crystal lamp. Trying it out. Fills a crystal and the crystal stays lit twice as long. DO NOT TAKE.' },
    { kind: 'pickup', id: 'm2_crystallamp', x: 7, y: 43, item: 'crystallamp', name: 'a lamp on a shelf', glyph: 'i', color: '#b48cff',
      light: { radius: 1.5, color: '#b48cff', intensity: 0.35, flicker: 0.05 },
      text: 'The lamp room\'s shelves are bare except for one lamp, which has a cave crystal in it instead of a wick.' },
    { kind: 'thing', id: 'm2_molehole', x: 84, y: 54, glyph: 'o', color: '#6a5040', name: 'a moleman hole', solid: false, verb: null,
      desc: 'A hole dug into the cavern floor, the right size for a moleman. There\'s a teaspoon lying in front of it.' },
    { kind: 'pickup', id: 'm2_moleclaw', x: 78, y: 57, item: 'moleclaw', name: 'a claw on a strap', glyph: '¥', color: '#a08060',
      text: 'The den is full of things the molemen took off the miners: a boot, a teapot with no lid and a great many spoons. Among them is an iron digging claw on a leather strap.' },
    { kind: 'thing', id: 'm2_spoons', x: 90, y: 57, glyph: '¤', color: '#a8a8a0', name: 'a heap of spoons', verb: null,
      desc: 'A heap of spoons the molemen took off the miners, polished and sorted by size.' },
    { kind: 'enemy', enemy: 'moleman', id: 'm2_mole4', x: 86, y: 57 },
    { kind: 'pickup', id: 'm2_penny1', x: 91, y: 57, item: 'penny', glyph: 'o', color: '#7a9a6a', name: 'a penny',
      text: 'Among the spoons there\'s a green penny with a hole in it. The molemen had polished it.' },
    { kind: 'pickup', id: 'm2_penny2', x: 16, y: 44, item: 'penny', glyph: 'o', color: '#7a9a6a', name: 'a penny',
      text: 'In the corner of the lamp room there\'s a green penny with a hole in it.' },
    { kind: 'vein', id: 'm2_vein1', x: 8, y: 16 }, { kind: 'vein', id: 'm2_vein2', x: 30, y: 10 }, { kind: 'vein', id: 'm2_vein3', x: 35, y: 15 },
    { kind: 'vein', id: 'm2_vein4', x: 56, y: 15 }, { kind: 'vein', id: 'm2_vein5', x: 116, y: 19 }, { kind: 'vein', id: 'm2_vein6', x: 38, y: 38 },
    { kind: 'vein', id: 'm2_vein7', x: 20, y: 45 }, { kind: 'vein', id: 'm2_vein8', x: 132, y: 52 },
    // Jory's mattock, under a golem that sits on it in the south-east cavern (it doesn't get up to chase)
    { kind: 'pickup', id: 'm2_mattock', x: 112, y: 45, item: 'mattock', name: 'a mattock', glyph: '/', color: '#9a8a7a',
      text: 'Where the golem sat there\'s a heavy mattock with JORY burnt into the handle.' },
    { kind: 'enemy', enemy: 'golem', id: 'm2_golem4', x: 112, y: 45, sits: true, desc: 'A crystal golem sitting on the floor. It\'s sitting on something with a handle.',
      onDeath(e, z) { const h = z.find('m2_handle'); if (h) z.remove(h); } },
    { kind: 'thing', id: 'm2_handle', x: 114, y: 46, glyph: '/', color: '#9a8a7a', solid: false, verb: null, name: 'a handle',
      when: () => !(G.zoneData('mine2').taken || {}).m2_mattock,
      desc: 'A wooden handle sticking out from under the golem. The golem is sitting on something with a handle.' },
    mineLamp('m2_lamp1', 12, 8), mineLamp('m2_lamp2', 50, 33), mineLamp('m2_lamp3', 84, 47), mineLamp('m2_lamp4', 124, 50),
    // the two-man door: both plates down at once and it opens for good (plateFrame). One person can't stand on both;
    // the old scarecrow (the `plant` verb, a `weight`) can hold one down.
    ...PLATES.map((pl) => ({ kind: 'thing', id: pl.id, x: pl.x, y: pl.y, plate: true, solid: false, glyph: '▫', color: '#8a8478', name: 'a pressure plate', verb: null,
      desc: 'An iron plate set into the floor. It sinks a little when you stand on it, and something behind the wall goes clunk.' })),
    { kind: 'thing', id: 'm2_platedoor', x: PLATE_DOOR.x, y: PLATE_DOOR.y, glyph: '▓', color: '#7a7064', solid: true, opaque: true, name: 'a stone door', verb: null,
      when: () => !G.zoneData('mine2').plateDoor,
      desc: 'A slab of stone in a groove, with no handle. Chains run from it into the wall on both sides.' },
    { kind: 'sign', id: 'm2_platesign', x: 126, y: 30, name: 'scratches on the wall', glyph: '?', desc: 'Words scratched into the rock beside the corridor.',
      text: 'TWO-MAN DOOR\n\nOne on each plate and it opens.\nIf you\'re on your own, go and get Bert.\n\n(Underneath, in another hand: "Bert says no.")' },
    { kind: 'chest', id: 'm2_store', x: 131, y: 31, name: 'the miners\' store', color: '#8a7a60',
      fireflies: 2500, items: [{ id: 'ironstone', q: 2 }, { id: 'healpotion', q: 1 }],
      text: 'The store behind the two-man door: a strongbox of the miners\' pay, two lumps of ironstone they never got round to selling, and a healing potion in a box marked FIRST AID (BERT).',
      onOpen: () => console.log('[mine] opened the miners\' store behind the two-man door') },
    { kind: 'enemy', enemy: 'golem', id: 'm2_golem1', x: 24, y: 22 }, { kind: 'enemy', enemy: 'golem', id: 'm2_golem2', x: 50, y: 44 }, { kind: 'enemy', enemy: 'golem', id: 'm2_golem3', x: 90, y: 46 },
    { kind: 'enemy', enemy: 'batswarm', id: 'm2_bats1', x: 84, y: 18 }, { kind: 'enemy', enemy: 'batswarm', id: 'm2_bats2', x: 116, y: 41 },
    { kind: 'enemy', enemy: 'moleman', id: 'm2_mole1', x: 20, y: 33 }, { kind: 'enemy', enemy: 'moleman', id: 'm2_mole2', x: 76, y: 49 }, { kind: 'enemy', enemy: 'moleman', id: 'm2_mole3', x: 110, y: 31 },
    ...M2.ents,
  ];
  checkPlaced('mine2', M2.rows, M2_ENTS);
  G.registerZone({
    id: 'mine2', name: 'the crystal caverns', music: ['crystal-caverns', 'old-mine'], ambient: 0, scale: 2, respawn: ENTRANCE,
    spawn: { x: 10, y: 3 },
    entries: { top: { x: 10, y: 3 }, bottom: { x: 128, y: 56 } },
    map: M2.rows,
    legend: Object.assign({}, LEGEND, {
      'H': { tile: '#', glyph: '#', name: 'mine rock', color: LEGEND['#'].color, desc: 'A wall that hums faintly. The rock sounds hollow behind it.' },
    }),
    entities: M2_ENTS,
    onEnter(z) {
      enterMine(z);
      z.echoStep = 0;
      if (z.data.echoSolved) openWall(z);
      console.log('[mine] enter mine2; echo solved', !!z.data.echoSolved);
    },
    onFrame(z, dt) { z._clk = now(z) + dt; echoFrame(z); dampFrame(z, dt); plateFrame(z); },
  });

  // ======================================================================
  // THE MOLE KING (mine3): "Fire damp" (docs/wiki/51-bosses-economy.md 1.5; built design in 20-world.md
  // "mine3"). One enemy with a 9x4 sprite and a footprint. Coordinates below are fine cells (scale 2);
  // tuning numbers named *_S1 are scale-1 cells and go through W.S().
  //   under:    parked off the map; his dust runs along a straight tunnel to his next GOAL (a coal seam,
  //             his heap, or a lit lamp), never at you. The last TRENCH_S1 cells of a tunnel crack and sink
  //             into trenches (tile '_': 10 and a second to climb out). From 60% a tunnel under a standing
  //             prop brings its roof section down; from 30% a tunnel that crosses another seam cuts it too.
  //   rising:   dust trickles from the ceiling over the spot for RISE_TELL s. He never comes up with any
  //             part of him within W.S(KEEP_S1) of you; if you stand there he goes somewhere else (a lamp
  //             goal: he pulls the lamp down from underneath instead).
  //   up:       at a seam he WORKS it (back to you) for WORK_SECS while the seam breathes fire damp round
  //             him; at the heap he counts his lanterns; at a lamp he grabs it. Claws if you're next to him,
  //             clods at you from range. His fur stops every blow, spell and projectile (0 damage).
  //   fire damp: a seam his tunnel cuts breathes a cloud (GAS_RX x GAS_RY scale-1 radii, grows GAS_GROW s,
  //             lasts GAS_LIFE s). Invisible except in env light or your own light with the miner's helmet
  //             (`damplamp`); breathing it chokes (bad air's rule). A spark that flies into it or a flash
  //             whose light reaches it sets it off: him inside -> BLAST_KING and SINGED (he stays up,
  //             chases you with a telegraphed claw cone, blows land in full); you inside -> BLAST_YOU of max
  //             hp. A blown seam is burnt out for the attempt; a seam that breathed and wasn't set off can
  //             breathe again SEAM_COOL s later.
  //   roof:     three sagging sections, each held by two props. Bump a prop PROP_HITS times with the
  //             pickaxe (once with `stonebreak`); ROOF_TELL s later the section falls: him under it ->
  //             ROOF_KING and CROWNLESS (he scrabbles after his crown, no attacks, blows land); you under
  //             it -> ROOF_YOU of max hp. Each section falls once per attempt.
  //   lamps:    he drags any lit lamp within W.S(GRAB_S1) of him down as he dives (LAMP_LOCK s before it
  //             takes a light again). Light never opens his fur (that was the old cheese).
  // Leaving the hall or dying rebuilds the zone: every prop, roof, seam, trench and cloud comes back and
  // he is at full hp. Lamps he stole stay out (zoneData.lit).
  // ======================================================================
  const KING_HP = 2200;
  const KING_DIG = 4.5;            // scale-1 cells/s underground (x1.35 from 30%)
  const KEEP_S1 = 3;               // he never comes up with any body cell within this (Chebyshev) of you
  const RISE_TELL = 1.0, RISE_TELL3 = 0.8;
  const WORK_SECS = 4, HEAP_SECS = 4.5, LAMP_SECS = 3.5;
  const GAS_RX = 4.5, GAS_RY = 2.5, GAS_GROW = 3, GAS_LIFE = 15, SEAM_COOL = 45, BURNT_COOL = 75, FUSE = 0.3;
  const BLAST_KING = 250, BLAST_YOUNG = 0.4, BLAST_YOU = 0.45, BLAST_DOWN = 1.2, SINGE_SECS = 5;   // BLAST_YOUNG: share of BLAST_KING a just-breathed cloud does
  // T4 bands (52-enemy-behaviour.md 2a, 4.5): claws heavy 38, clods and his melee bite 21
  // the tell is long enough to react (0.3-0.45 s) and take the two steps out (0.3 s): 0.55 s was not, and at 38 raw that
  // killed every careful bot (behaviour re-tune 2026-11-29)
  const CONE_EVERY = 1.3, CONE_TELL = 0.75, CONE_RAW = 38, CONE_SHOVE = 3;
  const ROOF_KING = 300, ROOF_YOU = 0.5, ROOF_TELL = 1.5, UNDERMINE_TELL = 2, CROWN_SECS = 5, PROP_HITS = 3;
  // clods: lobs at your cell (a 3x3 landing shadow, CLOD_TELL s of flight), and your lantern smothered (dark CLOD_DARK);
  // from 30% the second of each pair goes at the nearest lit lamp, which goes out for LAMP_LOCK s
  // CLOD_WIND: he holds it over his head this long first (the pose), and throws at where you stood when he lifted it
  const CLOD_RAW = 21, CLOD_TELL = 0.9, CLOD_EVERY = 1.7, CLOD_S1 = 14, CLOD_DARK = { n: 2, s: 4 }, CLOD_WIND = 0.45;
  // his habit (52 4.5): the last two blasts that singed him were sparked from the same side of him (west or east of
  // his x) -> he works his next seam facing that way, swatting any spark that comes at him from that side within
  // SWAT_S1 (scale-1) of him. A flash, the wand, the beam, the flare or a spark from elsewhere
  // still lights it.
  const HALL_MID = 58, SWAT_S1 = 5;
  const CROWN_DAZE = 2.5;   // s after the roof hits him before he (or a moleman) can put the crown back on
  // a moleman (from 60%) runs for his crown when the roof knocks it off; whoever gets there first puts it back on
  const FETCH_SPEED = 4.5;
  const TRENCH_RAW = 10, TRENCH_HOLD = 1, TRENCH_S1 = 8, CRACK_TELL = 1;
  const GRAB_S1 = 5, LAMP_LOCK = 8;
  const KING = ['  _www_  ', ".'~~~~~'.", '( o ▾ o )', " 'mm-mm' "];
  const KING_WORK = ['  _www_  ', ".'~~~~~'.", '(~~~~~~~)', " 'mm-mm' "];
  const KING_SINGED = ['  _www_  ', ".'^^^^^'.", '( > ▾ < )', " 'mm-mm' "];
  const KING_WATCH = ['  _www_  ', ".'~~~~~'.", '( o ▾ - )', " 'mW-Wm' "];   // working the coal facing out, one eye on you
  const KING_BARE = ['         ', ".'~~~~~'.", '( o ▴ o )', " 'mm-mm' "];
  const KING_BARE_SINGED = ['         ', ".'^^^^^'.", '( > ▴ < )', " 'mm-mm' "];
  const KA = { x: 4, y: 2 };
  // the hall's features (fine cells): seams are 10 x 2 bands of coal in the floor, two in each quarter;
  // roof sections are 20 x 10 (10 x 5 scale-1); props stand just outside a section's west and east ends,
  // so you knock one out from outside the roof it holds, far enough from his body at the section's middle
  // (his heap spot, lamps 5 and 6) that he still comes up while you wait there.
  const SEAMS = [
    { id: 'm3_seam1', x0: 30, y0: 10 }, { id: 'm3_seam2', x0: 45, y0: 13 },
    { id: 'm3_seam3', x0: 62, y0: 13 }, { id: 'm3_seam4', x0: 77, y0: 10 },
    { id: 'm3_seam5', x0: 30, y0: 37 }, { id: 'm3_seam6', x0: 38, y0: 40 },
    { id: 'm3_seam7', x0: 70, y0: 40 }, { id: 'm3_seam8', x0: 77, y0: 37 },
  ].map((s) => Object.assign(s, { x1: s.x0 + 9, y1: s.y0 + 1, cx: s.x0 + 4, cy: s.y0 + 0.5 }));
  // his anchors working a seam: the coal under his claws (body rows 3-4 or 2-3 over the seam's two rows)
  const seamSpots = (s) => [{ x: s.cx, y: s.y0 }, { x: s.cx, y: s.y0 + 1 }];
  const ROOFS = [
    { id: 'm3_roof1', x0: 28, y0: 20, x1: 47, y1: 29, props: [{ id: 'm3_prop1a', x: 27, y: 24 }, { id: 'm3_prop1b', x: 48, y: 24 }] },
    { id: 'm3_roof2', x0: 48, y0: 30, x1: 67, y1: 39, props: [{ id: 'm3_prop2a', x: 47, y: 34 }, { id: 'm3_prop2b', x: 68, y: 34 }] },
    { id: 'm3_roof3', x0: 69, y0: 20, x1: 88, y1: 29, props: [{ id: 'm3_prop3a', x: 68, y: 24 }, { id: 'm3_prop3b', x: 89, y: 24 }] },
  ];
  // where he comes up beside his heap (anchors; the north one is under roof 2)
  const HEAP_SPOTS = [{ x: 58, y: 38 }, { x: 47, y: 41 }, { x: 70, y: 38 }];
  const inRect = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  const kingBody = (e) => W.spriteCells(e);
  const keepOk = (z, e, x, y) => { const p = z.player, k = W.S(KEEP_S1); return bodyAt(e, x, y).every((c) => Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y)) > k); };
  const nearBody = (e, x, y) => kingBody(e).reduce((m, c) => Math.min(m, Math.max(Math.abs(c.x - x), Math.abs(c.y - y))), 1e9);

  // ---- the hall's tiles: z._base holds the logical tile char of every cell; paint() draws it, with the
  // fire damp over plain ground where it has been seen
  const GAS_OVER = new Set(['.', 'r', ':']);
  function hallInit(z) {
    z._base = z.def.map.join('').split('');
    z._gasN = new Uint8Array(z.w * z.h);
    z._gasSeen = new Uint8Array(z.w * z.h);
    z._clouds = [];
    z._seam = {}; for (const s of SEAMS) z._seam[s.id] = { burnt: false, lastBreath: -1e9 };
    z._roof = {}; for (const r of ROOFS) z._roof[r.id] = { down: false, falling: false };
    z._inTrench = false;
  }
  function paint(z, i) {
    const b = z._base[i];
    z.cells[i] = z.resolveTile(z._gasN[i] && z._gasSeen[i] && GAS_OVER.has(b) ? 'Y' : b);
  }
  function setBase(z, i, ch) { z._base[i] = ch; paint(z, i); }
  const gasAt = (z, x, y) => !!(z._gasN && z.inside(x, y) && z._gasN[y * z.w + x]);

  // ---- fire damp
  function seamOf(id) { return SEAMS.find((s) => s.id === id); }
  function seamCanBreathe(z, s) {
    const st = z._seam[s.id];
    // a burnt seam takes BURNT_COOL s to recover (the fight never runs out of fire damp, but no seam can be camped)
    if (st.burnt && now(z) - st.burntAt >= BURNT_COOL) {
      st.burnt = false;
      for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) setBase(z, y * z.w + x, 'S');
      console.log('[mine3] seam', s.id, 'has recovered from its blast');
    }
    return !st.burnt && now(z) - st.lastBreath >= SEAM_COOL;
  }
  function breathe(z, s, why) {
    const st = z._seam[s.id];
    st.lastBreath = now(z);
    const rx = W.S(GAS_RX), ry = W.S(GAS_RY), cells = [];
    // flood out from the seam's own cells over open ground inside the ellipse (rock and pillars stop it)
    const seen = new Set(), q = [];
    for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) { seen.add(y * z.w + x); q.push([x, y]); }
    while (q.length) {
      const [x, y] = q.shift(), i = y * z.w + x;
      const d = Math.hypot((x - s.cx) / rx, (y - s.cy) / ry);
      cells.push({ i, x, y, at: Math.min(1, d) * GAS_GROW });
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = ny * z.w + nx;
        if (seen.has(k) || !z.inside(nx, ny) || z.tileSolid(nx, ny) || Math.hypot((nx - s.cx) / rx, (ny - s.cy) / ry) > 1) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    const c = { seam: s, t: 0, cells, on: new Set(), fuse: 0 };
    z._clouds.push(c);
    console.log('[mine3] seam', s.id, 'breathes fire damp (' + why + '),', cells.length, 'cells');
  }
  function cloudAt(z, x, y) { const i = y * z.w + x; return z._clouds.find((c) => !c.fuse && c.on.has(i)); }
  function cloudOff(z, c) {
    for (const i of c.on) { z._gasN[i]--; if (!z._gasN[i]) { z._gasSeen[i] = 0; paint(z, i); } }
    c.on.clear();
    z._clouds.splice(z._clouds.indexOf(c), 1);
  }
  function ignite(z, c, how) {
    if (c.fuse) return;
    c.fuse = FUSE;
    console.log('[mine3] fire damp over', c.seam.id, 'set off by', how);
    for (const i of c.on) if (Math.random() < 0.35) z.float(i % z.w, Math.floor(i / z.w), G.pick(['*', '^', '"']), G.pick(['#ffb040', '#ff7a30', '#ffe08a']), 0.5, true);
  }
  function blast(z, c) {
    const p = z.player, cells = c.on;
    const inside = (x, y) => cells.has(y * z.w + x);
    const king = z.find('mole_king');
    for (const i of cells) if (Math.random() < 0.6) z.float(i % z.w, Math.floor(i / z.w), G.pick(['*', '#', '%', '&']), G.pick(['#ffb040', '#ff5a20', '#ffe08a', '#ff8a40']), G.rand(0.4, 0.9), true);
    z.float(c.seam.cx, c.seam.cy - 2, 'WHUMP', '#ffb040', 1.1);
    z._seam[c.seam.id].burnt = true; z._seam[c.seam.id].burntAt = now(z);
    for (let y = c.seam.y0; y <= c.seam.y1; y++) for (let x = c.seam.x0; x <= c.seam.x1; x++) setBase(z, y * z.w + x, 'X');
    let hit = false;
    if (king && !king.dead && !king.hidden && kingBody(king).some((b) => inside(b.x, b.y))) {
      hit = true;
      G.addCount('kingSinged');
      // a cloud set off before it has finished spreading burns less (let the gas build)
      const dmg = Math.round(BLAST_KING * (BLAST_YOUNG + (1 - BLAST_YOUNG) * Math.min(1, c.t / GAS_GROW)));
      W.damageEnemy(king, dmg, { src: 'fire damp', pierce: true });
      if (!king.dead) singe(king, z);
      // his habit: two singes in a row sparked from the same side and he watches that side next time
      const sides = king.sparkSides || (king.sparkSides = []);
      sides.push(c.by || null);
      const [a, b] = sides.slice(-2);
      if (a && a === b && !king.watch) { king.watch = a; king.sparkSides = []; console.log('[mine3] two blasts sparked from the', a === 'w' ? 'west' : 'east', ': he will watch that side'); }
      W.hint('The fire damp goes up with a WHUMP. When the smoke clears, the Mole King\'s fur is burnt down to the skin, and he\'s furious.');
    }
    for (const m of z.entities.filter((q) => q.enemy === 'moleman' && !q.dead && !q.hidden && W.spriteCells(q).some((b) => inside(b.x, b.y)))) W.damageEnemy(m, BLAST_KING, { src: 'fire damp', pierce: true });
    if (inside(p.x, p.y)) {
      // heatproof (the oven mitts): anything that burns you burns you half
      const heat = G.hasAbility('heatproof') ? 0.5 : 1;
      W.hurtPlayer(Math.ceil(G.stats().maxHp * BLAST_YOU * heat), 'fire damp');
      if (heat < 1) { G.addCount('kingBlastHeatproof'); console.log('[mine3] heatproof: the blast on the player halved'); }
      // it knocks you flat for a moment (x G.knockScale(): not through the diving helmet's brass)
      const down = BLAST_DOWN * G.knockScale();
      if (down > 0) { W.cd.move = Math.max(W.cd.move, down); W.cd.attack = Math.max(W.cd.attack, down); z._holdT = Math.max(z._holdT || 0, z.t + down); }
      W.log(down > 0 ? 'The fire damp goes up all round you, and it knocks you flat.' : 'The fire damp goes up all round you, but you keep your feet.', 'c-bad');
    } else if (!hit) W.log('The fire damp goes up with a WHUMP, but he wasn\'t in it, and the seam is burnt black for a while.', 'muted');
    console.log('[mine3] blast over', c.seam.id, hit ? 'singed the King' : 'missed the King', inside(p.x, p.y) ? '(the player was inside)' : '', 'king hp', king ? king.hp : '-');
    cloudOff(z, c);
  }
  function gasFrame(z, dt) {
    for (const c of z._clouds.slice()) {
      if (c.fuse) { c.fuse -= dt; if (c.fuse <= 0) blast(z, c); continue; }
      c.t += dt;
      if (c.t >= GAS_LIFE) { cloudOff(z, c); continue; }
      for (const q of c.cells) if (q.at <= c.t && !c.on.has(q.i)) { c.on.add(q.i); z._gasN[q.i]++; }
    }
    // show: gas cells that env light reaches in your line of sight, or your own light with the helmet
    z._gasScan = (z._gasScan || 0) - dt;
    if (z._gasScan > 0 || !z._clouds.length) return;
    z._gasScan = 0.15;
    const helm = G.hasAbility('damplamp'), r = W.playerLightRadius(), p = z.player;
    let shown = 0, byHelm = 0;
    for (const c of z._clouds) for (const i of c.on) {
      if (z._gasSeen[i] || z.los[i] !== 1) continue;
      const x = i % z.w, y = (i - x) / z.w;
      const env = z.envLightAt(x, y) >= DAMP_SHOW, own = helm && (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y) <= r * r;
      if (!env && !own) continue;
      z._gasSeen[i] = 1; paint(z, i); shown++; if (!env) byHelm++;
    }
    if (shown && !G.flag('dampSeenFire')) {
      G.setFlag('dampSeenFire');
      W.hint('Round the coal seam the air shimmers yellow in the light. It smells of struck matches.');
    }
    if (byHelm) W.logOnce('helmfire', 'The helmet\'s little lamp burns yellow, and in its light you can see the fire damp lying over the coal.', 'c-acc');
  }
  // The spark spell's own text (js/content/forest.js) is about light; down the mine, where it matters, the
  // first spark you throw says it is hot enough to light things.
  G.on('projectile', (p, z) => {
    if (!/^mine/.test(z.id) || !p.fromPlayer || p.name !== 'a spark' || G.flag('sparkHotSeen')) return;
    G.setFlag('sparkHotSeen');
    W.log('The spark spits and crackles as it flies, as hot as a struck match.', 'c-acc');
  });
  G.on('projectile', (p, z) => {
    if (z.id !== 'mine3' || !p.fromPlayer || !z._clouds) return;
    const king = z.find('mole_king');
    // where the spark came from: the first cell it entered (engine projectiles keep no origin), west or east of him
    if (p._ox == null) p._ox = p.x - p.dx;
    const spark = p.name === 'a spark' && !p.wand, side = p._ox < (king ? king.x : HALL_MID) ? 'w' : 'e';
    // facing out, he bats away a spark coming at him from the side he is watching
    if (spark && king && king.faceOut === side && king.st === 'up' && nearBody(king, p.x, p.y) <= W.S(SWAT_S1)) {
      p.stop = true;
      z.float(p.x, p.y, 'swat', '#e8d8b8', 0.7);
      G.addCount('kingSwats');
      W.log('He bats the spark out of the air.', 'c-bad');
      console.log('[mine3] the King swatted a spark from the', side === 'w' ? 'west' : 'east');
      return;
    }
    const c = cloudAt(z, p.x, p.y);
    if (c) { c.by = spark ? side : null; ignite(z, c, 'a ' + (p.name || 'projectile').replace(/^an? /, '')); p.stop = true; return; }
    // its last cell (the engine ends it once dist reaches range): a spark that burns out short shows where it died,
    // and says how far a spark carries when fire damp lay further along its line (cold playtest 2026-11-29: a spark
    // thrown from 24 cells "did nothing", and the range was written nowhere)
    if (spark && p.dist >= p.range) {
      z.float(p.x, p.y, 'fzz', '#ffe08a', 0.8);
      let short = false;
      for (let k = 1; k <= W.S(12) && !short; k++) { const x = p.x + p.dx * k, y = p.y + p.dy * k; if (!z.inside(x, y) || z.tileSolid(x, y)) break; if (cloudAt(z, x, y)) short = true; }
      if (short) {
        G.addCount('kingSparkShort');
        if (!z._shortT || z.t - z._shortT > 6) { z._shortT = z.t; W.hint('The spark burns out in the air short of the fire damp. A spark only carries about ' + p.range + ' steps.'); }
      }
    }
  });
  // the flash's own cells (W.inFlash: a ring, or the funnel's beam, which reaches gas from far outside it)
  function flashIgnite(z) {
    if (!z._clouds || !z._clouds.length) return;
    for (const c of z._clouds.slice()) if (!c.fuse && [...c.on].some((i) => W.inFlash(i % z.w, (i / z.w) | 0, z))) ignite(z, c, z.flash && z.flash.beam ? 'the flash (a beam)' : 'the flash');
  }
  // the ship's flare (the `flare` verb): everything in sight as bright as day, and it burns, so every cloud in sight goes up
  G.on('flare', (z) => {
    if (!z || z.id !== 'mine3' || !z._clouds) return;
    for (const c of z._clouds.slice()) if (!c.fuse && [...c.on].some((i) => z.flare.cells.has(i))) ignite(z, c, 'the flare');
  });

  // ---- trenches
  // 10 hp and a second to climb out; with `sure` (the hobnails) no time to climb out (still 10 hp)
  function trenchStep(z) {
    if (z._inTrench) return;   // walking along a trench costs once, when you drop in
    z._inTrench = true;
    W.hurtPlayer(TRENCH_RAW, 'a trench');
    if (G.hasAbility('sure')) { W.logOnce('trenchsure', 'You drop into a trench he dug, and your boots take you straight up the other side.', 'c-bad'); return; }
    W.cd.move = Math.max(W.cd.move, TRENCH_HOLD); z._holdT = Math.max(z._holdT || 0, z.t + TRENCH_HOLD);   // _holdT: for agent bots (agentStep resets W.cd)
    W.logOnce('trench', 'You drop into a trench he dug, and it takes you a moment to climb out.', 'c-bad');
  }
  const TRENCHABLE = new Set(['.', 'r']);
  function crack(z, cells) {
    const list = cells.filter((c) => z.inside(c.x, c.y) && TRENCHABLE.has(z._base[c.y * z.w + c.x]) && !z.entityAt(c.x, c.y, (o) => o.solid && o.kind !== 'enemy'));
    if (!list.length) return;
    // cracks spreading in the floor over his tunnel (H3 'ground')
    z.telegraph(list, CRACK_TELL, () => {
      for (const c of list) if (TRENCHABLE.has(z._base[c.y * z.w + c.x])) setBase(z, c.y * z.w + c.x, '_');
      const p = z.player;
      if (list.some((c) => c.x === p.x && c.y === p.y)) { z._inTrench = false; trenchStep(z); }
      W.logOnce('trenchform', 'The floor cracks along the line of his tunnel and sinks into a trench.', 'c-acc');
    }, '#b08a5c', { style: 'ground', glyphs: '╱╲' });
  }

  // ---- the roof
  function roofFall(z, r, delay, why) {
    const st = z._roof[r.id];
    if (st.down || st.falling) return;
    st.falling = true;
    for (const pr of r.props) { const e = z.find(pr.id); if (e) z.remove(e); }
    const cells = [];
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (!z.tileSolid(x, y)) cells.push({ x, y });
    console.log('[mine3] roof', r.id, 'coming down (' + why + ')');
    W2.telegraph(z, cells, delay, () => {
      st.down = true; st.falling = false;
      for (const c of cells) setBase(z, c.y * z.w + c.x, ':');
      for (const c of cells) if (Math.random() < 0.25) z.float(c.x, c.y, G.pick(['%', '#', '▓', ':']), '#8a7a6a', G.rand(0.5, 1), true);
      const p = z.player, king = z.find('mole_king');
      let hit = false;
      if (king && !king.dead && !king.hidden && kingBody(king).some((b) => inRect(r, b.x, b.y))) {
        hit = true;
        G.addCount('kingCrownOff');
        W.damageEnemy(king, ROOF_KING, { src: 'the roof', pierce: true });
        if (!king.dead) crownOff(king, z);
        W.hint('The roof comes down on the Mole King. His crown goes rolling across the floor, and he scrabbles after it.');
      }
      for (const m of z.entities.filter((q) => q.enemy === 'moleman' && !q.dead && !q.hidden && W.spriteCells(q).some((b) => inRect(r, b.x, b.y)))) W.damageEnemy(m, ROOF_KING, { src: 'the roof', pierce: true });
      if (inRect(r, p.x, p.y)) { W.hurtPlayer(Math.ceil(G.stats().maxHp * ROOF_YOU * G.fallScale()), 'the roof'); W.log('The roof comes down on top of you.', 'c-bad'); }
      else if (!hit) W.log('The roof comes down with a crash, and nobody was under it.', 'muted');
      console.log('[mine3] roof', r.id, 'down', hit ? 'on the King' : 'on nobody', inRect(r, p.x, p.y) ? '(and on the player)' : '', 'king hp', king ? king.hp : '-');
    }, '#c8a070');
  }
  function propBump(e, z) {
    const r = ROOFS.find((q) => q.props.some((pr) => pr.id === e.id));
    if (!G.has('pickaxe') && !G.hasAbility('stonebreak')) return W.logOnce('prop:' + e.id, 'You shove the prop and it creaks, but it won\'t come out with your bare hands. A pick would do it.', 'muted');
    e.hits = (e.hits || 0) + (G.hasAbility('stonebreak') ? PROP_HITS : 1);
    z.float(e.x, e.y - 1, 'thunk', '#c8a070', 0.6);
    // Every blow shows the whole section it holds up (dust over all the cracked floor) and counts down, so the
    // first one reads as a commitment and the size of the fall is known before it comes (cold playtest: "the
    // first prop hit is not clearly a commitment", "the collapse zone is huge and not telegraphed").
    sagDust(z, r);
    if (e.hits < PROP_HITS) return (e.hits === 1 ? W.hint : W.log)(e.hits === 1 ? 'You swing the pickaxe at the prop, and it splits further. Dust trickles down over the whole stretch of cracked floor beside it, which is the roof it holds up. Two more blows and it comes down.' : 'Another blow. The prop is nearly through, and the whole sagging roof groans. One more and it comes down.', e.hits === 1 ? undefined : 'c-acc');
    W.log((G.hasAbility('stonebreak') ? 'The mattock knocks the prop clean out in one blow.' : 'The prop cracks and falls out.') + ' The roof over the cracked floor starts to come down!' + (inRect(r, z.player.x, z.player.y) ? ' You\'re standing under it!' : ''), 'c-bad');
    roofFall(z, r, ROOF_TELL, 'prop ' + e.id + ' knocked out');
  }

  // dust falling from a sagging section's whole roof (its cracked floor), for about a second
  function sagDust(z, r) {
    if (G.flag('reduceFlicker')) return;
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
      if (Math.random() < 0.4 && z.los[y * z.w + x] === 1 && !z.tileSolid(x, y) && !W2.occupied(z, x, y)) z.float(x, y, G.pick(['\'', '\'', '.', ',']), '#d8b888', G.rand(0.8, 1.3), true);
    }
  }
  // the first time each visit you walk under a standing section, it says so
  function sagFrame(z) {
    if (z._sagSaid || !z._roof) return;
    const p = z.player, r = ROOFS.find((q) => inRect(q, p.x, p.y) && !z._roof[q.id].down);
    if (!r) return;
    z._sagSaid = true;
    W.log('The roof sags low overhead here, and the floor under it is cracked all the way across. Two rotten props hold it up, one at each end.', 'c-acc');
  }

  // ---- surfaced attacks
  function throwClod(e, z, n, aim) {
    const p = z.player, at = aim || { x: p.x, y: p.y };
    const from = { x: e.x, y: e.y - 2 };
    for (let k = 0; k < n; k++) {
      // the first at the cell you stood on when he lifted it; from 30% the second at the nearest lit lamp (else near it)
      let tx = at.x, ty = at.y, lamp = null;
      if (k) {
        lamp = z.entities.filter((l) => l.kind === 'lamp' && l.isLit && nearBody(e, l.x, l.y) <= W.S(CLOD_S1)).sort((a, b) => man(a, e) - man(b, e))[0] || null;
        if (lamp) { tx = lamp.x; ty = lamp.y; } else { tx = at.x + G.irand(-4, 4); ty = at.y + G.irand(-2, 2); }
      }
      const cells = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (z.inside(tx + dx, ty + dy) && !z.tileSolid(tx + dx, ty + dy)) cells.push({ x: tx + dx, y: ty + dy });
      if (!cells.length) continue;
      // a lob (H2/H3): its landing shadow grows over the flight; it falls (the umbrella halves it), a guard can
      // catch it (blockable), and it smothers your lantern (dark)
      W.lob(z, from, { x: tx, y: ty }, CLOD_TELL, { cells, damage: CLOD_RAW, falls: true, blockable: true, dark: CLOD_DARK, by: e, name: 'a clod of earth',
        glyph: 'o', color: '#b08a60', shadowColor: '#2a1c10',
        onLand: (zz, cs, hitYou) => {
          for (const c of cs) if (Math.random() < 0.4) dust(zz, c.x, c.y);
          if (hitYou) { G.addCount('kingClodHits'); W.logOnce('kingclodhit', 'A clod of earth smothers your lantern.', 'c-bad'); }
          if (lamp && lamp.isLit) { stealLamp(zz, lamp, 'clod'); }
        } });
    }
    W.logOnce('kingthrow', 'He lobs it at where you were standing.', 'c-bad');
  }
  // singed: a claw swipe at the side you're on (3 tall x 2 deep sideways, 5 wide x 2 deep up/down); a hit
  // knocks you CONE_SHOVE cells away, so standing in it costs blows as well as hp
  function claws(e, z) {
    const p = z.player, b = kingBody(e);
    const x0 = Math.min(...b.map((c) => c.x)), x1 = Math.max(...b.map((c) => c.x)), y0 = Math.min(...b.map((c) => c.y)), y1 = Math.max(...b.map((c) => c.y));
    const dx = p.x < x0 ? x0 - p.x : p.x > x1 ? p.x - x1 : 0, dy = p.y < y0 ? y0 - p.y : p.y > y1 ? p.y - y1 : 0;
    const cells = [];
    if (!dx && !dy) {
      // in a notch of his sprite (its empty corners): swipe everything round you, away from his middle
      const sx = Math.sign(p.x - e.x) || 1;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!W.occupies(e, p.x + i, p.y + j)) cells.push({ x: p.x + i, y: p.y + j, sx, sy: 0 });
    } else if (dx * W.VERT_STEP >= dy * 2) {
      const sx = p.x < x0 ? -1 : 1, bx = sx < 0 ? x0 : x1;
      for (let k = 1; k <= 2; k++) for (let y = p.y - 1; y <= p.y + 1; y++) cells.push({ x: bx + sx * k, y, sx, sy: 0 });
    } else {
      const sy = p.y < y0 ? -1 : 1, by = sy < 0 ? y0 : y1;
      for (let k = 1; k <= 2; k++) for (let x = p.x - 2; x <= p.x + 2; x++) cells.push({ x, y: by + sy * k, sx: 0, sy });
    }
    const ok = cells.filter((c) => z.inside(c.x, c.y) && !z.tileSolid(c.x, c.y));
    if (!ok.length) return;
    W2.telegraph(z, ok, CONE_TELL, () => {
      if (e.dead || e.hidden) return;
      const p = z.player, c = ok.find((q) => q.x === p.x && q.y === p.y);
      if (!c) return;
      hurt(CONE_RAW, 'the Mole King');
      // knocked flying (x G.knockScale(): not through the diving helmet's brass)
      shove(z, c.sx, c.sy, Math.round(CONE_SHOVE * G.knockScale()));
      W.logOnce('kingclaws', 'He swipes at you with both claws, furious, and knocks you flying.', 'c-bad');
    }, '#ff7a5c');
  }

  function shove(z, dx, dy, n) {
    const p = z.player;
    let x = p.x, y = p.y;
    for (let k = 0; k < n; k++) { const nx = x + dx, ny = y + dy; if (z.blocked(nx, ny)) break; x = nx; y = ny; }
    if (x !== p.x || y !== p.y) { W.teleport(x, y); if (z._base && z._base[y * z.w + x] === '_') { z._inTrench = false; trenchStep(z); } }
  }

  // ---- states
  function kingLook(e) {
    const bare = e.crownless > 0, burnt = e.singed > 0;
    e.sprite = bare ? (burnt ? KING_BARE_SINGED : KING_BARE) : burnt ? KING_SINGED : e.st === 'up' && e.purpose === 'seam' ? (e.faceOut ? KING_WATCH : KING_WORK) : KING;
    e.helpless = burnt ? 'singed' : bare ? 'crownless' : null;
    e.name = burnt ? 'Mole King, singed' : bare ? 'Mole King, crown off' : 'Mole King';   // the boss bar shows his state
  }
  function singe(e, z) {
    e.singed = SINGE_SECS; e.st = 'up'; e.coneT = 0.6;
    kingLook(e);
    G.discover('n_moleking');
  }
  function crownOff(e, z) {
    e.crownless = CROWN_SECS; e.st = 'up';
    kingLook(e);
    // the crown rolls off 9-13 cells away (was 6-10). He (or a moleman) can snatch it back only after CROWN_DAZE s, so
    // a window you leave alone lasts 2.5-5 s; one where you stand on the crown runs its full CROWN_SECS
    const old = z.find('m3_crownroll'); if (old) z.remove(old);
    for (let k = 0; k < 30; k++) {
      const a = Math.random() * Math.PI * 2, d = G.rand(9, 13), x = Math.round(e.x + Math.cos(a) * d), y = Math.round(e.y + Math.sin(a) * d / 2);
      if (z.inside(x, y) && !z.tileSolid(x, y) && !z.entityAt(x, y, (o) => o.solid) && !(x === z.player.x && y === z.player.y)) {
        z.spawn({ kind: 'thing', id: 'm3_crownroll', x, y, glyph: 'w', color: '#f4d35e', solid: false, verb: null, name: 'the Mole King\'s crown', desc: 'A tiny gold crown, lying on its side in the dirt.' });
        break;
      }
    }
    // from 60% the nearest moleman runs for it (a retriever, 52 4.5)
    if ((e.phase || 0) >= 1 && z.find('m3_crownroll')) {
      const cr = z.find('m3_crownroll');
      const m = z.entities.filter((q) => q.enemy === 'moleman' && !q.dead).sort((a, b) => man(a.st === 'under' ? { x: a.ux, y: a.uy } : a, cr) - man(b.st === 'under' ? { x: b.ux, y: b.uy } : b, cr))[0];
      if (m) { m.fetch = true; W.log('A moleman squeals and scrambles after the crown.', 'c-bad'); console.log('[mine3] moleman', m.id, 'runs for the crown'); }
    }
  }
  // the crown goes back on (the King or a moleman got to it first): the window ends
  function crownBack(e, z, who) {
    const cr = z.find('m3_crownroll'); if (cr) z.remove(cr);
    for (const m of z.entities) if (m.fetch) m.fetch = false;
    G.addCount('kingCrownBack');
    W.log(who === 'moleman' ? 'A moleman snatches up the crown and throws it to the Mole King, who jams it back on.' : 'The Mole King snatches up his crown and jams it back on.', 'c-bad');
    console.log('[mine3] the crown is back on (' + who + ') with', e.crownless.toFixed(1), 's of the window left');
    e.crownless = 0;
    if (!(e.singed > 0)) kingDive(e, z); else kingLook(e);
  }
  // a moleman running for the crown: under the floor straight at it, up beside it, then onto it. Kill it, daze it, or
  // stand on the crown yourself (nobody takes it from under you)
  function moleFetch(e, z, dt, cr) {
    const p = z.player, onCrown = p.x === cr.x && p.y === cr.y;
    // one that hadn't noticed you yet (idle, never dived) goes down after it
    if (!e.st) { goUnder(e); e.stT = 0; dust(z, e.ux, e.uy); }
    if (e.st === 'under') {
      e.mv = (e.mv || 0) + dt * W.S(FETCH_SPEED);
      while (e.mv >= 1) { e.mv -= 1; if (cheb({ x: e.ux, y: e.uy }, cr) <= 1) break; e.ux += Math.sign(cr.x - e.ux); e.uy += Math.sign(cr.y - e.uy); }
      e.dustT = (e.dustT || 0) - dt; if (e.dustT <= 0) { e.dustT = 0.1; dust(z, e.ux, e.uy); }
      if (cheb({ x: e.ux, y: e.uy }, cr) > 2) return;
      let best = null;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++) {
        const x = cr.x + dx, y = cr.y + dy;
        if (bodyAt(e, x, y).some((c) => c.x === cr.x && c.y === cr.y) || !bodyAt(e, x, y).some((c) => cheb(c, cr) <= 1) || !fitsAt(z, e, x, y)) continue;
        if (!best || man({ x, y }, cr) < man(best, cr)) best = { x, y };
      }
      if (!best) return;
      e.st = 'rising'; e.ux = best.x; e.uy = best.y;
      z.telegraph(bodyAt(e, best.x, best.y), 0.4, () => { moleSurface(e, z); e.stT = 6; }, '#c08040', { style: 'ground', glyphs: '∩~∩' });
      return;
    }
    if (e.st !== 'up') return;
    if (W.spriteCells(e).some((c) => cheb(c, cr) <= 1)) {
      if (onCrown) { W.logOnce('molecrownyou', 'The moleman paws at your feet, but you\'re standing on the crown.', 'c-good'); return W.ai.melee(e, z); }
      e.fetch = false;
      const k = z.find('mole_king');
      if (k && k.crownless > 0 && k.crownless <= CROWN_SECS - CROWN_DAZE) crownBack(k, z, 'moleman');
      return;
    }
    if (e.moveCd <= 0) { const dx = Math.sign(cr.x - e.x), dy = Math.sign(cr.y - e.y); W.ai.step(e, z, dx, dy) || (dx && W.ai.step(e, z, dx, 0)) || (dy && W.ai.step(e, z, 0, dy)); }
  }
  function nextGoal(e, z) {
    const p = z.player, from = { x: e.ux, y: e.uy };
    const lamps = z.entities.filter((l) => l.kind === 'lamp' && l.isLit && !(l.lockT > now(z)));
    e.trips = (e.trips || 0) + 1;
    if (lamps.length && e.lastGoal !== 'lamp' && Math.random() < 0.5) {
      const l = lamps.sort((a, b) => man(a, from) - man(b, from))[0];
      return { kind: 'lamp', lamp: l.id, spots: lampSpots(z, e, l) };
    }
    let seams = SEAMS.filter((s) => seamCanBreathe(z, s) && s.id !== e.lastSeam)
      .filter((s) => seamSpots(s).some((q) => keepOk(z, e, q.x, q.y)))
      .sort((a, b) => man({ x: a.cx, y: a.cy }, from) - man({ x: b.cx, y: b.cy }, from));
    // he is watching for sparks from one side (relative to him): he works the next seam facing that way
    if (e.watch && seams.length) { const w = seams[Math.min(seams.length - 1, G.irand(0, 2))]; return { kind: 'seam', seam: w.id, spots: seamSpots(w), watch: true }; }
    if (seams.length && (e.sinceHeap || 0) < 2) {
      const s = seams[Math.min(seams.length - 1, G.irand(0, 2))];
      return { kind: 'seam', seam: s.id, spots: seamSpots(s) };
    }
    return { kind: 'heap', spots: HEAP_SPOTS.slice() };
  }
  function lampSpots(z, e, l) {
    const out = [];
    for (let dy = -4; dy <= 4; dy++) for (let dx = -6; dx <= 6; dx++) {
      const x = l.x + dx, y = l.y + dy;
      if (bodyAt(e, x, y).some((c) => Math.max(Math.abs(c.x - l.x), Math.abs(c.y - l.y)) === 1)) out.push({ x, y });
    }
    return out.sort((a, b) => man(a, l) - man(b, l));
  }
  function planTunnel(e, z, goal) {
    // the first goal spot he fits at, away from you; the tunnel is a straight line to it
    const spot = goal.spots.find((s) => fitsAt(z, e, s.x, s.y) && keepOk(z, e, s.x, s.y)) || goal.spots[0];
    e.goal = goal; e.target = spot;
    const path = [], seg = (x0, y0, x1, y1) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let k = 1; k <= n; k++) path.push({ x: Math.round(x0 + (x1 - x0) * k / n), y: Math.round(y0 + (y1 - y0) * k / n) });
    };
    // from 30% his tunnels bend to pass right under where you stand (52 4.5); the floor over that stretch cracks
    // (underStep). He still never comes up within KEEP_S1 of you.
    const p = z.player;
    e.bendI = null;
    if ((e.phase || 0) >= 2 && z.inside(p.x, p.y) && !(p.x === e.ux && p.y === e.uy)) {
      seg(e.ux, e.uy, p.x, p.y); e.bendI = path.length - 1; seg(p.x, p.y, spot.x, spot.y);
    } else seg(e.ux, e.uy, spot.x, spot.y);
    e.path = path; e.pathI = 0;
    console.log('[mine3] the King tunnels to', goal.kind, goal.seam || goal.lamp || '', 'at', spot.x + ',' + spot.y, '(' + path.length + ' cells' + (e.bendI != null ? ', under the player at ' + p.x + ',' + p.y : '') + ')');
  }
  function kingDive(e, z) {
    // he takes any lit lamp near him down with him
    for (const l of z.entities.filter((q) => q.kind === 'lamp' && q.isLit && nearBody(e, q.x, q.y) <= W.S(GRAB_S1))) stealLamp(z, l, 'dive');
    e.singed = 0; e.crownless = 0;
    const cr = z.find('m3_crownroll'); if (cr) z.remove(cr);
    for (const m of z.entities) if (m.fetch) m.fetch = false;
    if (e.faceOut) { e.faceOut = null; e.watch = null; }
    e.st = 'under'; e.purpose = null; kingLook(e);
    goUnder(e);
    dust(z, e.ux, e.uy, true);
    W.logOnce('kingburrow', 'The Mole King dives into the floor, and a trail of dust heads off across the hall.', 'c-acc');
    planTunnel(e, z, nextGoal(e, z));
  }
  function stealLamp(z, l, how) {
    l.isLit = false; l.light = null; l.color = l.unlitColor; l._rgb = W.rgb(l.unlitColor); l.lockT = now(z) + LAMP_LOCK;
    if (z.data.lit) delete z.data.lit[l.id];
    z.float(l.x, l.y - 1, 'fwump', '#a08060', 1);
    G.addCount('kingLampsTaken');
    if (how === 'below') W.log('The lamp shakes, and earth spurts up into it from underneath. The light goes out.', 'c-bad');
    else if (how === 'clod') W.log('A clod of earth lands in the lamp, and the light goes out.', 'c-bad');
    else W.log('The Mole King grabs the lamp, stuffs a fistful of earth into it, and the light goes out.', 'c-bad');
    console.log('[mine3] the King took', l.id, '(' + how + ')');
  }
  function arrive(e, z) {
    const g = e.goal, s = e.target;
    const keep = keepOk(z, e, s.x, s.y);
    if (!fitsAt(z, e, s.x, s.y) || !keep) {
      // you're standing there (or something is): he won't come up beside you
      if (g.kind === 'lamp') { const l = z.find(g.lamp); if (l && l.isLit) stealLamp(z, l, 'below'); }
      if (!keep) W.logOnce('kingturns', 'The dust stops short of you, then turns away and heads off somewhere else.', 'c-acc');
      e.waitT = 0.4;
      return planTunnel(e, z, nextGoal(e, z));
    }
    e.lastGoal = g.kind;
    if (g.kind === 'seam') { e.lastSeam = g.seam; e.sinceHeap = (e.sinceHeap || 0) + 1; } else if (g.kind === 'heap') e.sinceHeap = 0;
    if (g.kind === 'seam') { const sm = seamOf(g.seam); if (seamCanBreathe(z, sm)) breathe(z, sm, 'his tunnel'); }
    e.st = 'rising'; e.riseT = (e.phase || 0) >= 2 ? RISE_TELL3 : RISE_TELL;
  }
  function surface(e, z) {
    const s = e.target, g = e.goal;
    if (!fitsAt(z, e, s.x, s.y) || !keepOk(z, e, s.x, s.y)) { e.st = 'under'; e.waitT = 0.3; return planTunnel(e, z, nextGoal(e, z)); }
    e.x = s.x; e.y = s.y; e.hidden = false; e.solid = true;
    e.st = 'up'; e.purpose = g.kind;
    e.faceOut = g.kind === 'seam' && g.watch && e.watch ? e.watch : null;
    if (e.faceOut) {
      G.addCount('kingWatched');
      W.log(G.count('kingWatched') > 1 ? 'He works the coal facing out again, watching for sparks.' : 'He works the coal with one eye on you.', 'c-bad');
      console.log('[mine3] the King works', g.seam, 'facing out (watching the', e.faceOut === 'w' ? 'west' : 'east', 'side for sparks)');
    }
    e.upT = g.kind === 'seam' ? WORK_SECS : g.kind === 'heap' ? HEAP_SECS : LAMP_SECS;
    // the first clod still lands as before the wind-up was added: lifted at 0.45 s, thrown at 0.9 s
    e.clodT = 0.9 - CLOD_WIND; e.atkCd = 0.6; e.sniffed = false; e.clodWind = 0;
    kingLook(e);
    for (const c of kingBody(e)) if (Math.random() < 0.4) dust(z, c.x, c.y);
    // which seam: said every time, as where it is from you (cold playtest 2026-11-29: "comes up on a coal seam" never
    // said which of them), with a sound word over him so a player who wasn't looking can find him
    if (g.kind === 'seam') {
      const where = fromYou(z.player, e.x, e.y);
      W.log(z._seamSaid ? 'He comes up on the coal seam ' + where + ' and starts digging.' : 'The Mole King comes up on the coal seam ' + where + ' and starts digging at it, with his back to you.', 'c-acc');
      z._seamSaid = true;
      z.float(e.x, e.y - 3, 'skrrt skrrt', '#e8d8b8', 1.2);
    }
    else if (g.kind === 'heap') W.logOnce('kingheap', 'The Mole King comes up beside his heap and counts his lanterns.', 'c-acc');
    else { const l = z.find(g.lamp); if (l && l.isLit) stealLamp(z, l, 'up'); }
    console.log('[mine3] the King is up at', s.x + ',' + s.y, '(' + g.kind + ')', 'hp', e.hp);
  }
  // where (x, y) is from you, in screen words: "up and to your left", "a long way off to your right", "right beside you"
  function fromYou(p, x, y) {
    const dx = x - p.x, dy = (y - p.y) * 2, d = Math.hypot(dx, dy);   // rows count double (a row is ~2 columns tall)
    if (d < 8) return 'right beside you';
    const h = Math.abs(dx) > Math.abs(dy) * 0.4 ? (dx < 0 ? 'to your left' : 'to your right') : '';
    const v = Math.abs(dy) > Math.abs(dx) * 0.4 ? (dy < 0 ? 'up' : 'down') : '';
    const dir = v && h ? v + ' and ' + h : v ? (v === 'up' ? 'above you' : 'below you') : h;
    return (d > 50 ? 'a long way off, ' : '') + dir;
  }
  // Where he is underground (cold playtest: "I could not tell which seam he was digging"): a mound of earth
  // `∩∩∩` heaving over his head (headMark, every frame he is under), a trail of turned earth `∴` that lasts
  // TRAIL_SECS behind him, and once he is within SHIVER_S1 (scale-1) cells of a seam he is heading for, that
  // seam's coal shivers. All drawn only where you have line of sight, never through rock.
  const TRAIL_SECS = 3, SHIVER_S1 = 8;
  function headMark(e, z) {
    const x = e.ux, y = e.uy;
    if (!z.inside(x, y) || z.los[y * z.w + x] !== 1 || z.opaqueAt(x, y)) return;
    z.float(x, y, '∩∩∩', '#f0c890', 0.12, true);
  }
  function shiverSeam(e, z) {
    const g = e.goal; if (!g || g.kind !== 'seam' || e.path.length - e.pathI > W.S(SHIVER_S1)) return;
    const s = seamOf(g.seam);
    for (let k = 0; k < 3; k++) {
      const x = G.irand(s.x0, s.x1), y = G.irand(s.y0, s.y1);
      if (z.los[y * z.w + x] === 1 && !W2.occupied(z, x, y)) z.float(x, y, '≈', '#d0d0e0', 0.2, true);
    }
    if (!z._shiverSaid) { z._shiverSaid = true; W.log('One of the coal seams starts to shiver. He\'s digging up under it.', 'c-acc'); }
  }
  function underStep(e, z, c) {
    const ph = e.phase || 0;
    e.ux = c.x; e.uy = c.y;
    if (Math.random() < 0.6) dust(z, c.x, c.y, true);
    if (z.los[c.y * z.w + c.x] === 1 && !z.opaqueAt(c.x, c.y)) z.float(c.x, c.y, '∴', '#a8865c', TRAIL_SECS, true);
    // from 60% his tunnels undermine the props they pass under
    if (ph >= 1) for (const r of ROOFS) if (!z._roof[r.id].down && !z._roof[r.id].falling && r.props.some((pr) => z.find(pr.id) && Math.abs(pr.x - c.x) <= 1 && Math.abs(pr.y + 0.5 - c.y) <= 2)) {
      W.log('He digs right under a prop, and it lurches. The roof over it is coming down!', 'c-bad');
      roofFall(z, r, UNDERMINE_TELL, 'undermined');
    }
    // from 30% a tunnel that crosses another seam cuts it too
    if (ph >= 2) for (const s of SEAMS) if (s.id !== (e.goal && e.goal.seam) && inRect(s, c.x, c.y) && seamCanBreathe(z, s)) breathe(z, s, 'crossed');
    // from 30%, the stretch that passes under you cracks too (the floor cracks spreading under your feet)
    const underYou = e.bendI != null && Math.abs(e.pathI - 1 - e.bendI) <= W.S(2);
    if (underYou && e.pathI - 1 === e.bendI) W.logOnce('kingunder', 'The floor cracks open right under your feet. He\'s tunnelling straight under you!', 'c-bad');
    // the last stretch before he comes up: the floor cracks and sinks
    if (underYou || e.path.length - e.pathI <= W.S(TRENCH_S1)) {
      const cells = [{ x: c.x, y: c.y }];
      if (ph >= 2) {
        // 2 wide: the second row or column across the tunnel's direction
        const a = e.path[0], b = e.path[e.path.length - 1];
        if (Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)) cells.push({ x: c.x, y: c.y + 1 }); else cells.push({ x: c.x + 1, y: c.y });
      }
      crack(z, cells);
    }
  }
  function kingAI(e, z, dt) {
    const p = z.player, ph = e.phase || 0;
    if (!e.st) {
      if (!e.engaged) return;
      e.st = 'speech'; e.upT = 2; e.purpose = 'heap';
      G.meet('moleking'); G.discover('n_moleking');
      kingLook(e);
      W.log('THE MOLE KING gets up from in front of his heap of stolen lanterns. "IT\'S TOO BRIGHT," he says. "PUT. IT. OUT."', 'c-bad');
      console.log('[mine3] the Mole King noticed the player');
      return;
    }
    e.engaged = true; e.angry = 5;
    if (e.st === 'speech') { e.upT -= dt; if (e.upT <= 0) kingDive(e, z); return; }
    // his body draws in the dark only while some of it is in your line of sight (spriteAlways alone ignores it)
    e.spriteAlways = W.spriteCells(e).some((c) => z.inside(c.x, c.y) && z.los[c.y * z.w + c.x] === 1);
    if (e.st === 'under') {
      headMark(e, z);
      e.shiverT = (e.shiverT || 0) - dt;
      if (e.shiverT <= 0) { e.shiverT = 0.12; shiverSeam(e, z); }
      if (e.waitT > 0) { e.waitT -= dt; return; }
      e.mv = (e.mv || 0) + dt * W.S(KING_DIG) * (ph >= 2 ? 1.35 : 1);
      while (e.mv >= 1 && e.st === 'under') {
        e.mv -= 1;
        if (e.pathI >= e.path.length) { arrive(e, z); break; }
        underStep(e, z, e.path[e.pathI++]);
      }
      return;
    }
    if (e.st === 'rising') {
      e.riseT -= dt;
      // dust trickles from the ceiling over where he'll come up
      e.dustT = (e.dustT || 0) - dt;
      if (e.dustT <= 0) {
        e.dustT = 0.08;
        const b = bodyAt(e, e.target.x, e.target.y), c = b[G.irand(0, b.length - 1)];
        if (z.inside(c.x, c.y) && z.los[c.y * z.w + c.x] === 1) z.float(c.x, c.y, G.pick(['\'', '\'', '.', ',']), '#c8a880', 0.5, true);
      }
      W.logOnce('kingrise', 'Dust trickles down from the ceiling over there. He\'s coming up under it.', 'c-acc');
      if (e.riseT <= 0) surface(e, z);
      return;
    }
    // up
    if (e.singed > 0 || e.crownless > 0) {
      if (e.singed > 0) e.singed -= dt;
      if (e.crownless > 0) e.crownless -= dt;
      kingLook(e);
      if (!(e.singed > 0) && !(e.crownless > 0)) {
        W.log(G.count('kingCrownOff') && e.purpose === 'crown' ? 'The Mole King jams his crown back on and dives.' : 'The Mole King pats out the last of the smoke and dives.', 'c-acc');
        return kingDive(e, z);
      }
      if (e.crownless > 0) {
        // scrabbling after his crown: no attacks; if he reaches it (and you aren't standing on it) it goes back on
        e.purpose = 'crown';
        const cr = z.find('m3_crownroll');
        // dazed by the fall for the first CROWN_DAZE s he can't pick it up; standing on it, he keeps his distance
        // (52 4.5: you aren't hitting him while you guard it) and the window runs its full length
        const onIt = cr && p.x === cr.x && p.y === cr.y;
        if (cr && !onIt && nearBody(e, cr.x, cr.y) <= 1 && e.crownless <= CROWN_SECS - CROWN_DAZE) return crownBack(e, z, 'king');
        if (onIt) { W.logOnce('kingcrownyou', 'He circles round you, glaring at his crown under your feet.', 'c-good'); if (nearBody(e, cr.x, cr.y) > 4 && e.moveCd <= 0) stepTowards(e, z, cr); return; }
        if (cr && e.moveCd <= 0) stepTowards(e, z, cr);
        return;
      }
      // singed and furious: after you, swiping
      e.coneT -= dt;
      if (e.coneT <= 0) { e.coneT = CONE_EVERY; claws(e, z); }
      if (e.moveCd <= 0 && nearBody(e, p.x, p.y) > 1) stepTowards(e, z, p);
      return;
    }
    e.upT -= dt;
    // a tell before he goes back down (cold playtest: sparks "arrived after he had dived")
    if (e.upT <= DIVE_TELL && !e.sniffed && e.purpose === 'seam') {
      e.sniffed = true;
      z.float(e.x, e.y - 3, 'sniff', '#e8d8b8', 0.9);
      if (!z._sniffSaid) { z._sniffSaid = true; W.log('He lifts his nose out of the coal and sniffs the air. He\'s about to go back down.', 'c-acc'); }
    }
    // fire damp already lit round him (the FUSE s) catches him before he can get down
    if (e.upT <= 0 && !fuseOn(z, e)) return kingDive(e, z);
    if (e.upT <= 0) return;
    // a clod: he digs it up and lifts it over his head first (the clod drawn over him, `hup`), and throws it at where
    // you stood when he lifted it: move when you see it go up and it misses (cold playtest 2026-11-29: clods "hit
    // without warning", one a second while you stood still). A lifted clod is always thrown on time, before any
    // melee: holding it while he swiped would throw it later with its tell long gone (review 2026-11-29)
    if (e.clodWind > 0) {
      e.clodWind -= dt;
      if (e.clodWind <= 0) throwClod(e, z, ph >= 2 ? 2 : 1, e.clodAim);
      return;
    }
    if (W.ai.melee(e, z)) return;
    e.clodT -= dt;
    if (e.clodT <= 0) {
      e.clodT = CLOD_EVERY;
      if (nearBody(e, p.x, p.y) <= W.S(CLOD_S1)) {
        e.clodWind = CLOD_WIND; e.clodAim = { x: p.x, y: p.y };
        z.float(e.x, e.y - 3, 'o', '#b08a60', CLOD_WIND);
        z.float(e.x + 3, e.y - 3, 'hup', '#e8d8b8', CLOD_WIND + 0.2);
        W.logOnce('kinglift', 'The Mole King digs up a clod of earth and lifts it over his head.', 'c-bad');
      }
    }
  }
  const DIVE_TELL = 1;   // s before he dives: he stops and sniffs
  const fuseOn = (z, e) => (z._clouds || []).some((c) => c.fuse > 0 && kingBody(e).some((b) => c.on.has(b.y * z.w + b.x)));
  function stepTowards(e, z, t) {
    let best = null, bv = nearBody(e, t.x, t.y);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!W.ai.canStep(e, z, dx, dy)) continue;
      const v = W.spriteCells(e).reduce((m, c) => Math.min(m, Math.max(Math.abs(c.x + dx - t.x), Math.abs(c.y + dy - t.y))), 1e9);
      if (v < bv) { bv = v; best = [dx, dy]; }
    }
    if (best) W.ai.step(e, z, best[0], best[1]);
  }
  G.registerEnemy({
    id: 'moleking', name: 'Mole King', glyph: 'M', color: '#c09a70', hp: KING_HP, atk: 21, def: 0, speed: 2.4, attackSpeed: 0.9,
    // spriteAlways: up, his whole body shows in the dark (dim where no light reaches), not only near a lamp
    // (cold playtest: "invisible boss: his sprite is only drawn when he is near or lit")
    sight: 18, boss: true, ai: kingAI, spriteAlways: true,
    sprite: KING, spriteAnchor: KA, footprint: true, spriteBg: '#1a120c',
    spriteColor: (ch, i, j, e) => (j === 0 && ch === 'w' ? '#f4d35e' : ch === 'o' ? '#e8d8c0' : ch === '>' || ch === '<' ? '#ff7a5c' : ch === '▾' || ch === '▴' ? '#e08a8a' : ch === 'm' ? '#e0c8a0'
      : e.singed > 0 ? (ch === '^' ? G.pick(['#ff7a30', '#ffb040', '#c05020']) : '#a06a48') : e.crownless > 0 ? '#d8b088' : '#c09a70'),
    drops: { fireflies: [10000, 10000], items: [{ id: 'sunshard', chance: 1 }, { id: 'crown', chance: 1 }, { id: 'kingsclaw', chance: 1 }, { id: 'ironstone', q: 6, chance: 1 }] },
    desc: 'A mole the size of a wardrobe, wearing a crown the size of an egg cup. His fur is so thick his claws only just stick out of it.',
    deathText: 'The Mole King sits down heavily on the floor. "Fine," he says. "FINE. Have your light." Then he goes still, and the tiny crown rolls off.',
    // his fur stops everything unless it's singed or his crown is off
    onDamage(e, amount, opts, z) {
      if (e.singed > 0 || e.crownless > 0 || (opts && (opts.src === 'fire damp' || opts.src === 'the roof'))) return amount;
      const at = (opts && opts.at) || { x: e.x, y: e.y };
      z.float(at.x, at.y, 'fluff', '#c8b8a0', 0.6);
      e.furT = (e.furT || 0) + 1;
      if (e.furT === 1) W.hint('Your blow sinks into his fur. It\'s as thick as a mattress, and nothing gets through it.');
      else if (e.furT % 12 === 0) W.log(G.pick(['Nothing gets through that fur.', 'Your blow sinks into his fur again.', 'He doesn\'t even notice.']), 'muted');
      return 0;
    },
    onFlash(e, z) {
      G.addCount('kingFlashed');
      if (e.st !== 'up') { if (e.st === 'under' || e.st === 'rising') W.logOnce('kingflashunder', 'The light flashes off the floor. The dust keeps going.', 'muted'); return; }
      // singed or crownless he's too busy to blink (a stun would also freeze those timers)
      if (e.singed > 0 || e.crownless > 0) return;
      e.flashes = (e.flashes || 0) + 1;
      e.stun = Math.max(0, 1.4 - 0.3 * (e.flashes - 1));
      W.log(e.flashes === 1 ? 'You flash the jar in the Mole King\'s face. He blinks and rubs his eyes. He has sat on four hundred lanterns, and a jar doesn\'t impress him.' : e.stun > 0 ? 'Another flash. He blinks, and gets over it sooner.' : '"I HAVE SEEN YOUR JAR," says the Mole King.', 'muted');
    },
    phases: [
      { at: 0.6, text: 'The Mole King is furious. "THOSE ARE MY LIGHTS, AND THIS IS MY DARK." He digs harder, and the props creak when he passes under them.', onEnter(e, z) {
        // two (was three): at their T4 bite (21 raw) and with the ankle grab three of them ambushing at once killed
        // every careful bot within seconds of this phase (behaviour re-tune 2026-11-29); they also run for his crown now
        // and their claws are 16 raw, not the mine's 21: on top of his clods, claws and trenches, two at 21 still killed
        // most careful bot runs within 15 s of this phase
        for (const [x, y] of [[36, 16], [80, 16]]) z.spawn({ kind: 'enemy', enemy: 'moleman', x, y, engaged: true, atk: 16, drops: { fireflies: [20, 26] } });
        W.log('Molemen pour out of the walls to defend their king.', 'c-bad');
      } },
      { at: 0.3, text: 'The Mole King digs faster now, and his tunnels tear wider trenches and cut through every seam they cross.' },
    ],
    onDeath(e, z) {
      G.setFlag('moleDead'); G.setFlag('kingDropsBackfilled'); G.meet('moleking');
      const cr = z.find('m3_crownroll'); if (cr) z.remove(cr);
      for (const c of (z._clouds || []).slice()) cloudOff(z, c);
      console.log('[mine3] the Mole King is dead (singed', G.count('kingSinged'), 'crown off', G.count('kingCrownOff'), 'lamps taken', G.count('kingLampsTaken') + ')');
      W.log('All through the mine, the digging stops.', 'c-ff');
    },
  });

  // The king takes mine3's lamps while he is alive, so "stays lit" is only true after he is beaten.
  const M3_LAMP_DESC = () => (G.flag('moleDead') ? 'A miner\'s safety lamp. It\'s cheap to light and stays lit.' : 'A miner\'s safety lamp, with claw marks on the base and dirt in the bottom of it.');
  // a stolen lamp is packed with earth for LAMP_LOCK s
  const m3Lamp = (id, x, y) => Object.assign(mineLamp(id, x, y, 20, M3_LAMP_DESC), {
    verb: (e, z) => (e.isLit || e.lockT > now(z) ? null : 'light it (' + W.lampCost(e, z) + ')'),
    onBump(e, z) {
      if (!e.isLit && e.lockT > now(z)) return W.logOnce('lamplock:' + e.id + ':' + Math.floor(e.lockT), 'The lamp is packed with earth. You shake it out, but it won\'t take a light for a few seconds yet.', 'muted');
      return W.kinds.lamp.onBump(e, z);
    },
  });
  function heapBump(e, z) {
    G.discover('n_lanternheap');
    if (!G.flag('moleDead')) return W.logOnce('heap', 'Hundreds of stolen lanterns are piled into a heap here, all of them dark. Something big has been sitting on it.', 'muted');
    if (z.data.heapOpened) return W.logOnce('heap2', 'The lanterns in the heap are all open now, and empty.', 'muted');
    z.data.heapOpened = true;
    G.gain(2000);
    W.modLight(4, 8);
    for (let k = 0; k < 40; k++) z.float(e.x + G.irand(-8, 8), e.y + G.irand(-4, 1), G.pick(['*', '.', '·', '+']), '#f4d35e', G.rand(0.6, 2), true);
    W.log('You open the lanterns one by one. Every one still has fireflies in it, trapped for years, and when they pour out most of them fly straight into your jar. (+2000 fireflies)', 'c-ff');
    console.log('[mine] lantern heap opened');
  }
  // four crystal grottos off the hall (bays, open towards the middle); each has a lamp just inside its mouth
  const GROTTOS = [
    { x0: 4, x1: 27, y0: 6, y1: 18, open: 'e' }, { x0: 89, x1: 112, y0: 6, y1: 18, open: 'w' },
    { x0: 4, x1: 27, y0: 30, y1: 42, open: 'e' }, { x0: 89, x1: 112, y0: 30, y1: 42, open: 'w' },
  ];
  function buildHall() {
    const K = G.mapkit.grid(116, 50, '#', 97);
    K.rect(55, 1, 61, 6, '.');
    K.disc(58, 25, 34, 19, '.');
    K.rect(28, 9, 88, 41, '.');
    for (const g of GROTTOS) {
      K.rect(g.x0, g.y0, g.x1, g.y1, '.');
      // the mouth: walls narrow it to 7 rows
      const mx = g.open === 'e' ? g.x1 : g.x0, my = Math.round((g.y0 + g.y1) / 2);
      K.rect(mx - 1, g.y0, mx + 1, my - 4, '#'); K.rect(mx - 1, my + 4, mx + 1, g.y1, '#');
      // crystals along its back and side walls
      const back = g.open === 'e' ? g.x0 : g.x1, side = g.open === 'e' ? 1 : -1;
      for (const [dx, y] of [[0, g.y0 + 1], [0, g.y1 - 1], [0, my - 3], [0, my + 3], [8, g.y0], [8, g.y1], [16, g.y0], [16, g.y1]]) K.set(back + side * dx, y, 'c');
    }
    // pillars out in the hall
    for (const [x, y] of [[42, 16], [72, 16], [42, 33], [72, 33]]) K.rect(x - 2, y - 1, x + 2, y + 1, '#');
    // the sagging roof (cracked floor under it), the coal seams, the old cave-in east of the heap
    for (const r of ROOFS) K.rect(r.x0, r.y0, r.x1, r.y1, 'r', (c) => c === '.');
    for (const s of SEAMS) K.rect(s.x0, s.y0, s.x1, s.y1, 'S');
    K.rect(65, 42, 69, 43, 'O'); K.set(64, 43, 'O'); K.set(70, 43, 'O');
    for (let x = 0; x < 116; x++) { K.set(x, 0, '#'); K.set(x, 49, '#'); }
    for (let y = 0; y < 50; y++) { K.set(0, y, '#'); K.set(115, y, '#'); }
    return K.rows();
  }
  const M3 = crystalsFrom('mine3', buildHall());
  const HEAP = ['   _¤¤¤_   ', ' _¤¤¤¤¤¤¤_ ', '¤¤¤¤¤¤¤¤¤¤¤'];
  const prop = (pr) => ({ kind: 'thing', id: pr.id, x: pr.x, y: pr.y, sprite: ['║', '║'], spriteAnchor: { x: 0, y: 0 }, footprint: true, glyph: '║', color: '#a07a50',
    spriteColor: (ch, i, j, e) => (e.hits ? '#d0a070' : '#a07a50'), name: 'a rotten prop',
    desc: 'A rotten pit prop holding up the sagging roof over the cracked floor beside it. It\'s split half way up, and it creaks when you lean on it.',
    verb: () => (G.has('pickaxe') || G.hasAbility('stonebreak') ? 'knock it out' : null), onBump: propBump });
  const vein = (id, x, y) => ({ kind: 'vein', id, x, y });
  const M3_ENTS = [
    { kind: 'exit', id: 'mine3_up', x: 58, y: 1, to: 'mine2', at: 'bottom', glyph: '<', color: '#cfd8ff', name: 'the shaft up' },
    { kind: 'sign', id: 'mine3_scratch', x: 56, y: 5, name: 'scratches by the shaft', glyph: '?', desc: 'Letters scratched deep into the rock.',
      text: 'THE COAL BREATHES WHEN HE DIGS IT, AND THAT AIR BURNS.\n\nIt showed yellow in the lamps. A spark off Bert\'s pick set it off right under him, and he ran off with his fur smoking.\n\nThe roof in the middle is held up with rotten props. Don\'t knock them out unless you mean it.' },
    // daylight only (the post-game): what Jory's lunch tin points at (secret day_jory)
    { kind: 'sign', id: 'mine3_jory', x: 60, y: 2, name: 'scratches high on the wall', glyph: '?', color: '#d9c8a0', when: () => G.sky.sunUp(),   // daylight down the shaft (built on entry)
      desc: 'Letters scratched high up on the rock over the shaft. You could never have read them in the dark.',
      text: () => { G.findSecret('day_jory'); return 'High up on the rock over the shaft, somebody has scratched:\n\n"JORY WAS HERE.\nHE CAME UP RIGHT NEXT TO ME, SO I HIT HIM ON THE NOSE WITH MY LUNCH TIN AND RAN.\nGOOD TIN, THAT."'; } },
    { kind: 'thing', id: 'lantern_heap', x: 58, y: 42, glyph: '¤', color: '#8a7a5a', name: 'a heap of stolen lanterns', desc: 'Hundreds of dark lanterns, piled up into a throne.', onBump: heapBump,
      sprite: HEAP, spriteAnchor: { x: 5, y: 2 }, footprint: true, spriteColor: (ch, i, j) => (j === 2 ? '#7a6a4a' : '#9a8a5a'),
      verb: (e, z) => (G.flag('moleDead') && !z.data.heapOpened ? 'open the lanterns' : null) },
    { kind: 'thing', id: 'm3_crushed', x: 66, y: 41, glyph: '¤', color: '#6a5a3a', name: 'a crushed lantern', verb: null,
      desc: 'A lantern squashed flat under an old fall of roof rock. The roof came down here once before.' },
    { kind: 'pickup', id: 'm3_penny', x: 70, y: 42, item: 'penny', glyph: 'o', color: '#7a9a6a', name: 'a penny',
      text: 'Wedged in the rubble of the old fall there\'s a green penny with a hole in it.' },
    m3Lamp('m3_lamp1', 25, 10), m3Lamp('m3_lamp2', 91, 10), m3Lamp('m3_lamp3', 25, 34), m3Lamp('m3_lamp4', 91, 34),
    m3Lamp('m3_lamp5', 37, 25), m3Lamp('m3_lamp6', 79, 25),
    // lamps 7-9 light the gas of the middle seams (2 and 3 between them; 6 and 7 by the heap)
    m3Lamp('m3_lamp7', 58, 11), m3Lamp('m3_lamp8', 36, 41), m3Lamp('m3_lamp9', 81, 41),
    ...ROOFS.reduce((a, r) => a.concat(r.props.map(prop)), []),
    vein('m3_vein1', 25, 22), vein('m3_vein2', 91, 22), vein('m3_vein3', 48, 43), vein('m3_vein4', 24, 25),
    { kind: 'enemy', enemy: 'moleking', id: 'mole_king', x: 58, y: 35 },
    ...M3.ents,
  ];
  checkPlaced('mine3', M3.rows, M3_ENTS);
  G.registerZone({
    id: 'mine3', name: 'the king\'s hall', music: ['kings-hall', 'old-mine'], ambient: 0, scale: 2, respawn: ENTRANCE,
    spawn: { x: 58, y: 3 },
    entries: { top: { x: 58, y: 3 } },
    map: M3.rows,
    legend: Object.assign({}, LEGEND, {
      'r': { tile: '.', name: 'cracked floor', glyph: ',', color: ['#6e6456', '#665c4e', '#76695a'], desc: 'The roof sags here. Two rotten props are holding it up.' },
      'S': { tile: '.', name: 'a coal seam', glyph: '≡', color: ['#3e3e44', '#46464c', '#38383e'], desc: 'A black seam of coal running through the floor, with fresh claw marks in it.' },
      'X': { tile: '.', name: 'a burnt seam', glyph: '≡', color: ['#2a201a', '#3a2418', '#241a14'], desc: 'A seam of coal, burnt black and still warm.' },
      '_': { tile: '.', name: 'a trench', glyph: '_', color: ['#4a3c30', '#54443a'], bg: ['#140e0a', '#18100c'], desc: 'A trench where the floor sank in over one of his tunnels.', onStep: (z) => trenchStep(z) },
      ':': { tile: '.', name: 'fallen roof', glyph: ':', color: ['#8a7a6a', '#7a6a5a', '#968676'], desc: 'Rubble from the roof, with the broken props sticking out of it.' },
      'O': { tile: '#', name: 'an old fall of roof rock', glyph: '▓', color: ['#6a5c4e', '#5e5244'], desc: 'An old fall of roof rock, piled higher than your head.' },
      'Y': { tile: '.', name: 'fire damp', frames: '~·~˙', fps: 1.2, color: ['#e8d070', '#d8c060', '#f0dc80'], bg: ['#2e2a10', '#332e12', '#28240e'], desc: 'Fire damp from the coal, shimmering yellow. It smells of struck matches.' },
    }),
    entities: M3_ENTS,
    onEnter(z) {
      enterMine(z);
      hallInit(z);
      console.log('[mine] enter mine3; king dead', !!G.flag('moleDead'));
    },
    onFrame(z, dt) {
      z._clk = now(z) + dt;
      gasFrame(z, dt);
      dampFrame(z, dt);
      sagFrame(z);
      const t = z.tileAt(z.player.x, z.player.y);
      z._inTrench = !!(t && t.ch === '_');
    },
  });
  G.on('flash', (z) => { if (z.id === 'mine3') flashIgnite(z); });

  // test hooks (scratch bots and tools/playtest.js)
  G.mine = {
    king: () => { const z = W.zone, e = z && z.find('mole_king'); return e ? { st: e.st, hp: e.hp, maxHp: e.maxHp, x: e.x, y: e.y, ux: e.ux, uy: e.uy, phase: e.phase || 0, singed: e.singed > 0 ? e.singed : 0, crownless: e.crownless > 0 ? e.crownless : 0, purpose: e.purpose || null, goal: e.goal ? { kind: e.goal.kind, seam: e.goal.seam, lamp: e.goal.lamp } : null, target: e.target || null, stun: e.stun || 0, faceOut: e.faceOut || null, watch: e.watch || null, sparkSides: (e.sparkSides || []).slice() } : null; },
    // active fire damp: [{seam, cells: [cell index], fuse}]
    clouds: () => { const z = W.zone; return z && z._clouds ? z._clouds.map((c) => ({ seam: c.seam.id, cells: [...c.on], fuse: c.fuse })) : []; },
    gasAt: (x, y) => gasAt(W.zone, x, y),
    seams: () => { const z = W.zone; return SEAMS.map((s) => Object.assign({}, s, z && z._seam ? z._seam[s.id] : {})); },
    roofs: () => { const z = W.zone; return ROOFS.map((r) => Object.assign({}, r, z && z._roof ? z._roof[r.id] : {})); },
    isDamp: (x, y) => isDamp(W.zone, x, y),
    // the zone's scaled clock (seams' cool-downs and packed lamps' lockT compare with it, not z.t)
    now: () => now(W.zone), PLATES, PLATE_DOOR,
    GROTTOS, SEAMS, ROOFS, SX, SY, DAMP_NODES, KEEP: () => W.S(KEEP_S1),
    // staging for screenshots and tests (mine3 only): make a seam breathe, bring him up at a goal, drop a roof
    stage: {
      breathe: (id) => breathe(W.zone, seamOf(id), 'staged'),
      // watch: 'w' or 'e' brings him up on a seam facing out, watching that side for sparks (his habit)
      up: (kind, id, watch) => {
        const z = W.zone, e = z.find('mole_king');
        if (e.st !== 'under') { goUnder(e); e.st = 'under'; }
        const goal = kind === 'seam' ? { kind, seam: id, spots: seamSpots(seamOf(id)) } : kind === 'lamp' ? { kind, lamp: id, spots: lampSpots(z, e, z.find(id)) } : { kind: 'heap', spots: HEAP_SPOTS.slice() };
        if (watch) { e.watch = watch; goal.watch = true; }
        planTunnel(e, z, goal); e.ux = e.target.x; e.uy = e.target.y; e.path = []; e.pathI = 0;
        arrive(e, z); surface(e, z);
      },
      roof: (id) => roofFall(W.zone, ROOFS.find((r) => r.id === id), ROOF_TELL, 'staged'),
    },
    // a loud noise at (x, y) in this zone (the bats' hearing; tools/lib/gear-hills-mine-summit.js)
    noise: (x, y, what, reach) => noise(W.zone, x, y, what || 'staged', reach),
  };
})();
