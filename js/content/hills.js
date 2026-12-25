// THE GREY HILLS (zone `hills`, scale 2): south of the village. Windy, rocky, cold. Phase-2 redesign
// (docs/wiki/50-pilot-redesign.md "Phase 2"; design record: docs/wiki/20-world.md "hills").
// - The wind: every WIND.every s a gust sweeps the hills west to east (a moving band of bent grass).
//   When it passes you, your lantern gutters (radius 1 for WIND.gutter s) unless you stand in the lee
//   of stone: a rock, cliff, wall, standing stone, cairn or the boulder directly west of you (shelterAt).
//   Rocklings never shelter you. Lamps don't gutter.
// - The challenge: the scree under the old mine. Rocklings look exactly like rocks and hold still while
//   a steady light is on them (your lantern while it isn't guttering, a lamp's pool, a flash). In the
//   dark they move, fast when close, and bite hard. Gusts (small wind creatures) dart at your lantern
//   and snuff it. Answer: the lee of real rocks when the wind comes, the miners' lamps up the track,
//   the flash when you're caught, and Hester's hag stone (shows which rocks have eyes).
// - Non-combat: Hester's three kids are stuck on rocks around the hills (the crags, the scree's edge,
//   a stack across the gorge). Lift them down; when all three are home she gives the hag stone.
// - The boulder blocks the Old Mine (js/content/mine.js) until you have the `pickaxe` (3 swings).
// - The summit road (east, over the gorge) is always open; it leads to summit1 (endgame). Before the
//   telescope reveal (summitOpen) the peak kills you (summit.js, fight state 'dark'), not a locked exit.
// - Secrets: the echo, the cairns, feeding Pudding. Shared ids: docs/wiki/30-registry.md.
// The map is built by buildMap() from a fixed seed with G.mapkit; checkMap() throws on load if an entity
// stands on a cell it can't, or if a place the zone needs can't be walked to from the village road.
(function () {
  // G.w2 (viewOrigin, occupied, lightRgb, telegraph) comes from js/content/lake.js, which loads before this file
  const W = G.world, W2 = G.w2;
  if (!W2 || !W2.viewOrigin) throw new Error('[hills] needs G.w2 from js/content/lake.js (load lake.js first)');
  const ZID = 'hills';
  // a creature's blow: the armour floor (W.afterDef), then this file's jitter; a hit, so a pot lid can block it
  const hurt = (raw, src) => W.hurtPlayer(Math.max(1, Math.round(W.afterDef(raw) * G.rand(0.9, 1.1))), src, { hit: true });
  const zd = () => G.zoneData(ZID);

  // ---------------------------------------------------------------- tuning (scale-1 units unless noted)
  const WIND = {
    first: 5, every: [5, 8],     // seconds to the first gust after entering, then between gusts
    speed: 30,                    // fine cells per second the band moves (crossing the view takes ~3 s)
    gutter: 2.8,                  // seconds your lantern is down to radius 1 after a gust catches you
    lee: 2,                       // fine cells west of you that count as shelter
  };
  const ROCK = {
    hp: 60, def: 4, atk: 36,      // raw bite (minus your def); a still rockling is stone (every blow does 1)
    freeze: 0.24,                 // light above the moonlight on any body cell that holds it still
    sense: 11,                    // it moves for you within this many cells (in the dark)
    creep: 1.5, lunge: 4.6, lungeR: 5,   // speed far / within lungeR cells
    beat: 0.25, every: 0.8,       // seconds next to you before the first bite / between bites
    leash: 26,                    // how far from home it follows
    screeSlow: 0.3,               // your speed on loose scree (not on the track)
  };
  // T4 bands (52-enemy-behaviour.md 3.5): a gust's hit is chip (12) and its cost is your light (snuff)
  const GUST = { hp: 16, atk: 12, sight: 9, whistle: 0.4, dart: 10, run: 6, snuff: 3.2, brush: 1.4, cd: [1.4, 2.6] };
  // curlews (52 3.5, new): spotters on the moor's edge over the scree. One that sees you within `sight` (scale-1) stops
  // and stretches its neck for `stretch` s, then cries: every rockling within `reach` of you that no lamp or flash is
  // holding shuffles `shuffle` cells toward you (your own lantern doesn't hold them for this: it is as if it
  // guttered), and those that end next to you bite. Then it flies off to the far end of its walk and lands.
  // At most `bites` of the shuffled rocks bite (beside the track a cry could otherwise land three or four bites at once:
  // ~100 of 137 hp at par in one second, seen in a screenshot run).
  const CURLEW = { hp: 10, sight: 6, stretch: 1.0, reach: 10, shuffle: 2, bites: 2, walk: 1.2, fly: 9, rest: 5, daze: 0.8 };

  // ---------------------------------------------------------------- items, abilities
  // Items v2 (docs/wiki/33-items-v2.md; built 2026-11-29). The hag stone is a verb item (key 0, `look`, the engine's
  // G.registerVerb in js/world/engine.js): while W.looking(), a still rockling in your sight shows its eyes. Red glass
  // (`redeye`, js/content/items-shared.js) shows them too, in your steady light. The old `stonesight` ability is gone.
  G.registerItem({ id: 'hagstone', name: 'a hag stone', carried: true, verb: 'look', color: '#b0b0bc',
    desc: 'A grey pebble on a string, with a hole the wind wore right through it. Hester says if you look through the hole, you see what\'s really there.' });
  // the tin weathercock (`windsense`): on the ridge of Hester's old byre, reached by vaulting over the dry-stone wall
  // that is the byre's west side (the byre's door is full of fallen roof). Gust warnings start W.WINDSENSE s earlier:
  // here a gust's whistle (the line it will dart along) shows for that much longer, and a band's arrival is felt
  // ahead of time; on the summit road the warning comes sooner (js/content/summit.js windFrame).
  G.registerItem({ id: 'weathercock', name: 'a tin weathercock', key: true, ability: 'windsense', color: '#9ab0a0',
    does: 'feel which way the wind is going to blow a moment before it does',
    desc: 'A tin cockerel on a spike, green with age. Even in your satchel it creaks round to face the wind before the wind gets there.' });
  // the white heather: max hp +25, carried (Candy Box 2's heart pendant). One white sprig in the heather on the east
  // moor, a few steps from gran's trunk.
  G.registerItem({ id: 'whiteheather', name: 'a sprig of white heather', passive: true, stats: { hp: 25 }, color: '#f0f0f0',
    desc: 'A sprig of white heather, which is supposed to be lucky. It\'s the only white sprig on the whole east moor, and with it in your pocket you feel harder to knock over.' });
  // Found things (docs/wiki/32-gear.md "Built: meadow, lake, bell, hills finds"): Hester's gran's coat
  // (armor, a plain upgrade over the smith's apron) in a tin trunk in the heather at the top of the east
  // moor, past the wall; the chewed letter that says so comes back up when you feed Pudding (puddingTalk).
  const GRAN_LETTER = 'Hester,\n\nI have put my good coat in the old tin trunk at the top of the east moor, in the heather past the wall, because your goat ate the last one. It\'s goat hair, so she might think it\'s a relative and leave it alone.\n\nIf a night ever comes that doesn\'t end, put it on and go up the mountain to see why. Somebody ought to.\n\nGran\n\n(The bottom corner has been chewed off.)';
  G.registerItem({ id: 'grancoat', name: 'Hester\'s gran\'s coat', slot: 'armor', stats: { def: 5, hp: 25 }, color: '#b8a88a',
    desc: 'A long coat of grey goat hair that comes down to your boots and smells strongly of goat. The wind doesn\'t get through it, and neither do most teeth.' });
  G.registerItem({ id: 'granletter', name: 'a chewed letter', color: '#d8cca8',
    desc: 'A letter from Hester\'s gran, damp and folded small. Pudding ate it and then, for you, un-ate it.',
    use: () => G.ui.dialog([{ who: 'a chewed letter', text: GRAN_LETTER }]) });

  // ---------------------------------------------------------------- notes, secrets, cast
  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  N('n_hills', 'places', 'the Grey Hills', () => 'Rock and heather and a lot of wind. It comes from the west in gusts you can see crossing the grass, and it knocks your lantern down to a bead unless you stand behind something solid.\n\nThe old mine is up the scree to the west, ' + (G.flag('mineOpen') ? 'open again now that the boulder is broken' : 'shut behind a boulder') + '. To the east, over the gorge, a road goes up into the clouds.');
  N('n_hester', 'people', 'Hester', () => (G.flag('dawn') ? 'A goatherd. For a while she had one goat left, Pudding. The rest went up the mountain the night the sun didn\'t come up, and came back down in the morning with sunburned noses.' : 'A goatherd with one goat left, Pudding, and three kids who tried to follow the others up the mountain and got stuck on the rocks. The rest went up the night the sun didn\'t come up.') + '\n\n"Goats always go up," she says. "It\'s the only direction they know."');
  N('n_pudding', 'creatures', 'Pudding', () => 'A goat who eats anything. She has eaten a fence, a hat, most of a cart, and a letter that Hester says was "probably important".\n\n' + (G.flag('puddingFed') ? '{dim|You fed her some sludge, and she loved it.}' : '{dim|Nobody has ever fed her anything disgusting on purpose. She would love that.}'));
  N('n_kids', 'creatures', 'Hester\'s kids', () => {
    const n = kidsHome();
    return 'Three young goats who tried to follow the herd up the mountain. They got up onto rocks they can\'t get down from, and now they stand there and bleat, so you can follow the noise.\n\n' + (n >= 3 ? '{dim|All three are back in the pen.}' : '{dim|' + n + ' of 3 back in the pen.}');
  });
  N('n_boulder', 'things', 'the boulder', () => (G.flag('mineOpen') ? 'A boulder the size of a cottage. It rolled into the mouth of the old mine the night the sun didn\'t rise.\n\nYou broke it up with a pickaxe, and now it\'s a heap of smaller rocks.' : 'A boulder the size of a cottage is sitting in the mouth of the old mine. It rolled down the night the sun didn\'t rise.\n\n{dim|You\'d need a pickaxe to break it.}'));
  N('n_curlew', 'creatures', 'curlew', 'A long-legged bird with a bill like a bent nail. It walks the edge of the scree, and when it sees you it stretches its neck up, and then it cries. When it cries, every rock on the scree that no lamp is holding shuffles towards you, as if your light had gone out.\n\n{dim|A flash while its neck is up startles it into flying off without a sound. It can\'t tell a still scarecrow from you, and it doesn\'t hear quiet feet.}');
  N('n_gust', 'creatures', 'gust', 'A small, angry bit of wind with grit in it. It whistles, then shoots at your lantern in a straight line and snuffs it to a bead for a few seconds. It hardly hurts.\n\nStep out of its line, or hit it before it gets to you.');
  N('n_rockling', 'creatures', 'rockling', 'A rock with eyes, on the scree under the old mine. It looks exactly like the other rocks.\n\nWhile a steady light is on it, it holds still and it\'s stone: a blow only chips it. When my lantern guttered, every rock near me moved at once, and they bite hard. They never leave the scree.\n\n{dim|Lamplight and a flash hold them too. A rockling gives no shelter from the wind.}');
  // grows with what the player has actually seen through it (counters set where content shows a pretender)
  N('n_hagstone', 'things', 'the hag stone', () => 'Hester\'s gran\'s stone, with a hole the wind wore through it. Hold it up and look through the hole, and for a moment you see what\'s really there.'
    + (G.count('hills.lookEyes') ? '\n\nThrough it, some of the rocks on the scree have eyes.' : '')
    + (G.count('mine.lookMole') ? '\n\nThrough it, a moleman under the floor shows where it is.' : ''));
  N('n_summitroad', 'places', 'the summit road', () => (G.flag('dawn') ? 'A road going up into the clouds, east of the gorge. Since the sun came back, the wind on it has dropped and the climb is easy.'
    : G.flag('summitOpen') ? 'A road going up into the clouds, east of the gorge. The wind comes down it hard. You know what\'s up there now.'
    : 'A road going up into the clouds, east of the gorge. The wind comes down it hard, and nobody from the village goes up it.\n\n{dim|Hester says something big is sitting on top. Old Wen might know what.}'));

  G.registerSecret('hills_echo', 'the echo goes to bed');
  G.registerSecret('hills_cairns', 'three stones for luck');
  G.registerSecret('hills_pudding', 'Pudding\'s finest meal');

  G.registerCast({ id: 'hester', name: 'Hester', role: 'a goatherd, mostly without goats', line: 'They always go up. It\'s the coming down they need help with.' });
  G.registerCast({ id: 'pudding', name: 'Pudding', role: 'a goat', line: '(eats the credits)' });

  // ---------------------------------------------------------------- the wind
  // gutter: knock the player's light down to radius 1 for `secs` (never shortens one already running)
  const gutterAdd = () => 1 - (W.BASE_LIGHT + (G.stats().light || 0));
  const guttering = (z) => !!(z.lightMod && z.lightMod.add < 0 && z.lightMod.t > 0);
  function gutter(z, secs) {
    const add = Math.min(gutterAdd(), 0);
    const left = guttering(z) ? z.lightMod.t : 0;
    W.modLight(add, Math.max(secs, left));
  }
  // In the lee: solid stone within WIND.lee cells directly west (upwind) of (x, y). Rocklings never count.
  function shelterAt(z, x, y) {
    for (let k = 1; k <= WIND.lee; k++) {
      const sx = x - k;
      if (!z.inside(sx, y)) return true;
      if (z.tileAt(sx, y).shelter) return true;
      if (z.entityAt(sx, y, (q) => q.shelter && !q.dead)) return true;
    }
    return false;
  }
  const WINDY = { ',': '/', '"': '~', 'x': "'", 't': "'", ':': '`', '=': '~' };
  function windFrame(z, dt) {
    if (G.flag('dawn')) return;
    z._gustT = (z._gustT == null ? WIND.first : z._gustT) - dt;
    if (!z.gust && z._gustT <= 0) {
      // the band starts west of the view, so it is always seen coming
      z.gust = { x: Math.min(-4, z.player.x - W.VIEW_W), hit: false };
      G.addCount('hills.gusts');
    }
    const g = z.gust; if (!g) return;
    g.x += WIND.speed * dt;
    const p = z.player;
    // windsense (the weathercock): you feel the band coming W.WINDSENSE s before it reaches you
    if (!g.sensed && !g.hit && g.x >= p.x - WIND.speed * W.WINDSENSE && G.hasAbility('windsense')) {
      g.sensed = true;
      z.float(p.x, p.y - 1, '~>', '#cfe0f0', 0.8);
      W.logOnce('hills:windsense', 'You feel the wind about to come across the grass from the west.', 'c-acc');
    }
    if (!g.hit && g.x >= p.x) {
      g.hit = true;
      if (shelterAt(z, p.x, p.y)) {
        W.logOnce('hills:lee', 'The gust goes over the stone in front of you, and your lantern hardly moves.', 'muted');
        console.log('[hills] gust: sheltered at', p.x + ',' + p.y);
      } else {
        gutter(z, WIND.gutter);
        G.addCount('hills.guttered');
        if (!z.data.windSeen) { z.data.windSeen = true; W.log('A gust comes across the hills and knocks your lantern flame down to a bead. It takes a couple of seconds to come back.', 'c-bad'); }
        console.log('[hills] gust: guttered at', p.x + ',' + p.y, 'on', z.tileAt(p.x, p.y).name);
        // the umbrella catches the wind (docs/wiki/33-items-v2.md 3, `brolly`'s drawback): a step east, unless `grip`
        if (G.hasAbility('brolly') && !G.hasAbility('grip') && !z.blocked(p.x + 1, p.y)) {
          W.teleport(p.x + 1, p.y);
          G.addCount('hills.brollyShoved');
          W.logOnce('hills:brolly', 'The gust gets under the umbrella and pulls you a step east.', 'c-bad');
          console.log('[hills] gust: the umbrella pulled the player east to', p.x + ',' + p.y);
        }
      }
    }
    if (g.x > z.w + 6) { z.gust = null; z._gustT = G.rand(WIND.every[0], WIND.every[1]); return; }
    // draw: bent grass in a band 5 cells wide, on visible cells
    const [ox, oy] = W2.viewOrigin(z);
    const front = Math.floor(g.x);
    if (front < ox - 4 || front > ox + W.VIEW_W + 4) return;
    const reduce = G.flag('reduceFlicker');
    for (let x = front - 4; x <= front; x++) {
      for (let y = oy; y < oy + W.VIEW_H; y++) {
        if (!z.inside(x, y) || !z.canSee(x, y) || W2.occupied(z, x, y)) continue;
        if (reduce ? (x !== front || y % 3) : Math.random() < 0.15) continue;
        const ch = z.tileAt(x, y).ch, wg = WINDY[ch]; if (!wg) continue;
        const L = W2.lightRgb(z, x, y), s = Math.min(1.2, Math.pow(Math.max(L[0], L[1], L[2]), 0.75)) * (x === front ? 1 : 0.7);
        z.float(x, y, wg, W.hex(190 * s + 50, 205 * s + 50, 225 * s + 55), 0.12, true);
      }
    }
  }

  // ---------------------------------------------------------------- rocklings
  // 2x1. Still: '^^', exactly a rock. Moving: eyes open. Through the hag stone, a still one in your
  // light shows its eyes. They only walk on scree (the moor's tiles are solid to anything `rockBound`).
  const ROCK_STILL = ['^^'], ROCK_EYES = ['°°'], ROCK_MOVE = ['öö'], ROCK_FLARE = ['ôô'];
  const ROCK_COL = '#878791';
  const ambOf = (z) => z.ambient * Math.max(z.ambC[0], z.ambC[1], z.ambC[2]);
  // Is a steady light on it? Your own lantern counts only while it isn't guttering.
  function rockLit(e, z) {
    const steady = !guttering(z), amb = ambOf(z);
    for (const c of W.spriteCells(e)) {
      const v = (steady ? z.lightAt(c.x, c.y) : z.envLightAt(c.x, c.y)) - amb;
      if (v >= ROCK.freeze) return true;
    }
    return false;
  }
  function rockDist(e, z) {
    let best = Infinity;
    for (const c of W.spriteCells(e)) best = Math.min(best, Math.abs(c.x - z.player.x) + Math.abs(c.y - z.player.y));
    return best;
  }
  // Does a still rockling show its eyes? 'look': you are looking through the hag stone (W.looking(), the verb) and it
  // is in your sight; 'red': you carry red glass (`redeye`) and it is in your steady lantern's reach and sight. Else null.
  function eyesShow(e, z) {
    const cells = W.spriteCells(e), los = (c) => z.los[c.y * z.w + c.x] === 1;
    if (W.looking() && cells.some((c) => los(c) && z.canSee(c.x, c.y))) return 'look';
    if (!G.hasAbility('redeye') || guttering(z)) return null;
    const r = W.playerLightRadius();
    return cells.some((c) => los(c) && Math.hypot(c.x - z.player.x, (c.y - z.player.y) * 1.9) <= r * 1.2) ? 'red' : null;
  }
  const EYES_DESC = { look: 'Through the hag stone this rock has two eyes, and they\'re watching you.', red: 'In your light this rock has two red eyes, and they\'re watching you.' };
  function rockStill(e, z) {
    const seen = eyesShow(e, z);
    if (e.st !== 'still' || e.seen !== seen) {
      if (e.st === 'move') G.addCount('hills.rockFroze');
      e.st = 'still'; e.seen = seen; e.sprite = seen ? ROCK_EYES : ROCK_STILL;
      e.name = seen ? 'a rockling (holding still)' : 'a rock';
      e.desc = seen ? EYES_DESC[seen] : 'A rock. You give it a hard look, and it holds still.';
      if (seen) G.discover('n_rockling');
      if (seen === 'look' && !e.lookSeen) { e.lookSeen = true; G.addCount('hills.lookEyes'); console.log('[hills] look: rockling', e.id, 'shows its eyes through the hag stone'); }
    }
    e.engaged = false; e.biteT = null;
  }
  function rockMove(e, z) {
    if (e.st === 'move') return;
    e.st = 'move'; e.sprite = ROCK_MOVE; e.name = 'rockling'; e.desc = 'A rock with eyes, and it\'s cross.';
    if (!z.data.rockMoved) {
      z.data.rockMoved = true;
      W.log(guttering(z) ? 'Your light gutters, and every rock near you gets up and comes for you.' : 'Out at the edge of your light, one of the rocks moves.', 'c-bad');
    } else W.logOnce('hills:rockmove', G.pick(['The scree crunches. Something is coming over it.', 'In the dark, the rocks shuffle towards you.']), 'c-bad');
  }
  function rockAI(e, z, dt) {
    if (G.flag('dawn')) return;
    if (rockLit(e, z)) return rockStill(e, z);
    const d = rockDist(e, z), home = Math.abs(e.x - e.home.x) + Math.abs(e.y - e.home.y);
    if (!e.awake && d > W.S(ROCK.sense)) { e.engaged = false; return; }
    if (d > W.S(ROCK.sense) * 1.6 || home > W.S(ROCK.leash)) {   // lost you: go back home
      e.awake = false; e.engaged = false;
      if (home > 0) { e.speed = ROCK.creep * z.scale; W.ai.step(e, z, Math.sign(e.home.x - e.x), Math.sign(e.home.y - e.y)); }
      return;
    }
    e.awake = true; e.engaged = true;
    rockMove(e, z);
    const adj = W.spriteCells(e).some((c) => Math.abs(c.x - z.player.x) + Math.abs(c.y - z.player.y) === 1);
    if (adj) {
      // its eyes flare for ROCK.beat s before the first bite (the tell, 52 3.5)
      if (e.biteT == null) { e.biteT = ROCK.beat; e.sprite = ROCK_FLARE; }
      if ((e.biteT -= dt) <= 0) {
        e.biteT = ROCK.every; e.lunge = 0.12; e.sprite = ROCK_MOVE;
        hurt(ROCK.atk, 'a rockling');
        G.addCount('hills.bites');
        G.discover('n_rockling');
        W.logOnce('hills:bite', 'The rock bites you. Its teeth are under the front edge, where you couldn\'t see them.', 'c-bad');
      }
      return;
    }
    e.biteT = null; if (e.sprite === ROCK_FLARE) e.sprite = ROCK_MOVE;
    e.speed = (d <= W.S(ROCK.lungeR) ? ROCK.lunge : ROCK.creep) * z.scale;
    W.ai.chase(e, z, dt);
  }
  G.registerEnemy({ id: 'rockling', name: 'a rock', glyph: '^', color: ROCK_COL, hp: ROCK.hp, atk: ROCK.atk, def: ROCK.def, speed: ROCK.creep, attackSpeed: 1,
    sight: 0, leash: ROCK.leash, rockBound: true, unique: false,
    sprite: ROCK_STILL, spriteAnchor: { x: 0, y: 0 }, footprint: true,
    spriteColor: (ch, i, j, e) => (e.sprite === ROCK_FLARE ? '#ffd070' : e.st === 'move' ? '#b4b4c2' : e.seen === 'red' ? '#e0503c' : e.seen ? '#c8b88a' : ROCK_COL),
    drops: { fireflies: [12, 20], items: [{ id: 'crystal', chance: 0.3 }] },
    desc: 'A rock. You give it a hard look, and it holds still.',
    deathText: 'The rockling cracks in half and stops moving.',
    ai: rockAI,
    onFlash(e, z) { e.stun = 0; W.logOnce('hills:flashrock', 'In the flash, the rocks round you hold still.', 'muted'); },
    onDamage(e, amount, opts, z) {
      if (e.st === 'move') return amount;
      // still: stone. A blow chips it, and it flinches (a careful player can test a rock this way)
      z.float(e.x, e.y - 1, '!', '#d8d0b0', 0.5);
      W.logOnce('hills:chip', 'You chip the rock, and it flinches away from you.', 'muted');
      // it shuffles a cell away from the blow if it can, so still rocks can never box you in
      const p = z.player, dx = Math.sign(e.x - p.x), dy = Math.sign(e.y - p.y);
      for (const [ax, ay] of [[dx, dy], [dx, 0], [0, dy], [dy, dx], [-dy, -dx]]) { if (!ax && !ay) continue; e.moveCd = 0; if (W.ai.step(e, z, ax, ay)) break; }
      return 1;
    } });

  // ---------------------------------------------------------------- gusts
  // 3 wide '~§~'. Drift about; when they see your light they whistle (the line they will take is
  // shown, pale, for GUST.whistle s), then shoot along it. If it reaches you: a small hit and your
  // lantern is snuffed to a bead for GUST.snuff s. Then they blow away and come round again.
  const GUST_SPR = ['~§~'], GUST_WHISTLE = ['≈§≈'];
  function gustLine(e, z) {
    const p = z.player, dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y);
    // eight-way: pick the direction nearest the player's bearing
    const ax = Math.abs(p.x - e.x), ay = Math.abs(p.y - e.y) * 1.9;
    const dir = ax > ay * 2 ? [dx, 0] : ay > ax * 2 ? [0, dy] : [dx, dy];
    const cells = []; let x = e.x, y = e.y;
    for (let k = 0; k < W.S(GUST.run) + 2; k++) { x += dir[0]; y += dir[1]; if (!z.inside(x, y) || z.tileSolid(x, y, e)) break; cells.push({ x, y }); }
    return { dx: dir[0], dy: dir[1], cells };
  }
  function gustAI(e, z, dt) {
    if (G.flag('dawn')) return;
    const p = z.player;
    if (e.dart) {
      if (e.moveCd > 0) return;
      const r = e.dart, nx = e.x + r.dx, ny = e.y + r.dy;
      if (nx === p.x && ny === p.y) {
        hurt(GUST.atk, 'a gust');
        gutter(z, GUST.snuff);
        G.addCount('hills.gustHits');
        G.discover('n_gust');
        W.logOnce('hills:gusthit', 'The gust goes straight through your lantern and snuffs it down to a bead.', 'c-bad');
        e.dart = null; e.fleeT = 1.4; e.cd = G.rand(GUST.cd[0], GUST.cd[1]) + 1; return;
      }
      if (r.left-- <= 0 || !W.ai.canStep(e, z, r.dx, r.dy)) { e.dart = null; e.cd = G.rand(GUST.cd[0], GUST.cd[1]); return; }
      e.x = nx; e.y = ny; e.moveCd = 1 / (GUST.dart * z.scale);
      // a near miss: it whips past right beside you and your flame still ducks (step well clear, or hit it)
      if (!r.brushed && Math.abs(nx - p.x) <= 1 && Math.abs(ny - p.y) <= 1) {
        r.brushed = true; gutter(z, GUST.brush); G.addCount('hills.gustBrush');
        W.logOnce('hills:gustbrush', 'The gust whips past right beside you, and your flame ducks anyway.', 'c-bad');
      }
      return;
    }
    if (e.whistleT > 0) {
      e.whistleT -= dt;
      if (e.whistleT <= 0) { e.sprite = GUST_SPR; e.dart = { dx: e.aim.dx, dy: e.aim.dy, left: e.aim.cells.length }; }
      return;
    }
    if (e.fleeT > 0) { e.fleeT -= dt; e.angry = 0; return W.ai.skittish(e, z, dt); }
    if (e.cd > 0) e.cd -= dt;
    const d = Math.abs(p.x - e.x) + Math.abs(p.y - e.y);
    if (e.engaged && !(e.cd > 0) && d <= W.S(GUST.run) && d > 2) {
      const L = gustLine(e, z);
      if (L.cells.some((c) => c.x === p.x && c.y === p.y)) {
        const tell = GUST.whistle;
        e.aim = L; e.whistleT = tell; e.sprite = GUST_WHISTLE;
        const upTo = L.cells.findIndex((c) => c.x === p.x && c.y === p.y);
        // the grass bends flat along the line it will take (H3 'ground', pale), and it whistles
        z.telegraph(L.cells.slice(0, upTo + 1), tell, () => {}, '#c8dcf0', { style: 'ground', glyphs: '/~/~' });
        z.float(e.x, e.y - 1, 'fweee', '#cfe0f0', 0.5);
        W.logOnce('hills:whistle', 'A gust whistles and lines itself up with your lantern.', 'c-bad');
        G.discover('n_gust');
        return;
      }
    }
    if (e.engaged) {   // circle in to a few cells away, with a lot of wobble
      if (e.moveCd > 0) return;
      const tx = p.x + Math.round(G.rand(-6, 6)), ty = p.y + Math.round(G.rand(-3, 3));
      W.ai.step(e, z, Math.sign(tx - e.x), Math.sign(ty - e.y)) || W.ai.step(e, z, Math.random() < 0.5 ? 1 : -1, 0);
      return;
    }
    W.ai.wander(e, z, 0.7);
  }
  G.registerEnemy({ id: 'gust', name: 'gust', glyph: '§', color: '#c8d8e8', hp: GUST.hp, atk: GUST.atk, def: 0, speed: 2.6, attackSpeed: 1, ai: gustAI, leash: 10, sight: GUST.sight,
    sprite: GUST_SPR, spriteAnchor: { x: 1, y: 0 },
    spriteColor: (ch, i, j, e) => (e.whistleT > 0 ? '#f0f8ff' : ch === '§' ? '#dce8f4' : '#9aaabf'),
    drops: { fireflies: [6, 10] }, desc: 'A small, angry bit of wind with grit in it. It\'s after your light.',
    deathText: 'The gust comes apart into a handful of grit and a cold breath.',
    onFlash(e) { e.stun = 0; W.logOnce('hills:flashgust', 'The flash goes straight through the gust, which is only air.', 'muted'); },
    onNotice() { G.discover('n_gust'); } });

  // ---------------------------------------------------------------- curlews
  // A spotter (52-enemy-behaviour.md 3.5): 2x1 walking ('‹c', bill to the way it faces), 2 tall stretching ('‹o' over
  // ' |'). It walks between the two ends of its beat (`walk`). Seeing you (curlewSees) it stops and stretches its neck
  // for CURLEW.stretch s (the tell), then cries (curlewCry) and flies to the landing spot (`land`) furthest from you,
  // resting CURLEW.rest s before it can cry again. A flier (H8): blows land only while it is on the ground. A flash
  // while it stretches startles it into flying off without a sound. It never attacks.
  const CURLEW_SPR = { L: ['‹c'], R: ['c›'], upL: ['‹o', ' |'], upR: ['o›', '| '] };
  function curlewPose(e, pose) {
    const L = (e.face || -1) < 0;
    if (pose === 'up') { e.sprite = L ? CURLEW_SPR.upL : CURLEW_SPR.upR; e.spriteAnchor = { x: L ? 1 : 0, y: 1 }; }
    else { e.sprite = L ? CURLEW_SPR.L : CURLEW_SPR.R; e.spriteAnchor = { x: L ? 1 : 0, y: 0 }; }
    e.pose = pose;
  }
  // it sees you: in your line of sight within its sight (x W.QUIET_SIGHT with `quiet`), and not while you stand still
  // in the straw hat (`scarecrow`: it takes you for one)
  function curlewSees(e, z) {
    const p = z.player;
    if (G.hasAbility('scarecrow') && W._stillT >= W.STILL_HIDE) return false;
    const r = W.S(CURLEW.sight) * (G.hasAbility('quiet') ? W.QUIET_SIGHT : 1);
    if (Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y)) > r) return false;
    return z.inside(e.x, e.y) && z.los[e.y * z.w + e.x] === 1;
  }
  // a rockling a lamp's pool or a flash is holding (env light only: the cry works as if your lantern had guttered)
  const rockHeld = (r, z) => W.spriteCells(r).some((c) => z.envLightAt(c.x, c.y) - ambOf(z) >= ROCK.freeze);
  function curlewCry(e, z) {
    const p = z.player;
    z.float(e.x, e.y - 2, 'COOR-LEE', '#f0d8a8', 1.3);
    G.addCount('hills.curlewCries'); G.discover('n_curlew');
    let moved = 0, bit = 0, held = 0;
    for (const r of z.entities) {
      if (r.enemy !== 'rockling' || r.dead || rockDist(r, z) > W.S(CURLEW.reach)) continue;
      if (rockHeld(r, z)) { held++; continue; }
      r.awake = true; rockMove(r, z);
      for (let k = 0; k < W.S(CURLEW.shuffle); k++) {
        r.moveCd = 0;
        const dx = Math.sign(p.x - r.x), dy = Math.sign(p.y - r.y);
        if (!(W.ai.step(r, z, dx, dy) || (dx && W.ai.step(r, z, dx, 0)) || (dy && W.ai.step(r, z, 0, dy)))) break;
      }
      moved++;
      if (bit < CURLEW.bites && W.spriteCells(r).some((c) => Math.abs(c.x - p.x) + Math.abs(c.y - p.y) === 1)) { r.biteT = ROCK.every; hurt(ROCK.atk, 'a rockling'); bit++; }
    }
    W.log(moved ? 'The curlew cries out, and all over the scree the rocks shuffle towards you.' + (bit ? ' The ones that end up next to you bite.' : '')
      : held ? 'The curlew cries out. The rocks in the lamplight stay where they are.' : 'The curlew cries out across the scree.', moved ? 'c-bad' : 'muted');
    console.log('[hills] curlew', e.id, 'cried at', p.x + ',' + p.y + ':', moved, 'rocklings moved,', held, 'held by lamplight,', bit, 'bit');
  }
  function curlewFly(e, z, why) {
    const p = z.player, spots = (e.land || []).concat(e.walk || []);
    let best = null, bd = -1;
    for (const s of spots) { const d = Math.abs(s.x - p.x) + Math.abs(s.y - p.y); if (d > bd) { bd = d; best = s; } }
    if (!best) return;
    e.st = 'fly'; e.fly = { tx: best.x, ty: best.y, fx: e.x, fy: e.y }; e.grounded = false; e.solid = false;
    e.face = best.x < e.x ? -1 : 1; curlewPose(e, 'walk');
    console.log('[hills] curlew', e.id, 'flies to', best.x + ',' + best.y, '(' + why + ')');
  }
  function curlewAI(e, z, dt) {
    if (G.flag('dawn')) return;
    if (!e.st) { e.st = 'walk'; e.grounded = true; e.leg = 1; e.rest = 0; curlewPose(e, 'walk'); }
    e.engaged = false;
    if (e.st === 'fly') {
      const F = e.fly, dx = F.tx - F.fx, dy = F.ty - F.fy, d = Math.hypot(dx, dy * 2), sp = W.S(CURLEW.fly) * dt;
      if (d <= sp) {
        // its spot is taken (you, a rock): the other landing spots, else circle until one frees up
        if (z.blocked(F.tx, F.ty, e) || W.spriteCells({ x: F.tx, y: F.ty, sprite: e.sprite, spriteAnchor: e.spriteAnchor }).some((c) => z.blocked(c.x, c.y, e))) {
          const alt = (e.land || []).concat(e.walk || []).find((q) => !z.blocked(q.x, q.y, e) && !(q.x === F.tx && q.y === F.ty));
          if (alt) { F.tx = alt.x; F.ty = alt.y; }
          return;
        }
        e.x = F.tx; e.y = F.ty; e.st = 'walk'; e.grounded = true; e.solid = true; e.rest = CURLEW.rest; curlewPose(e, 'walk');
        return;
      }
      F.fx += dx * sp / d; F.fy += dy * sp / d; e.x = Math.round(F.fx); e.y = Math.round(F.fy);
      return;
    }
    if (e.st === 'stretch') {
      e.t -= dt;
      if (e.t > 0) return;
      curlewCry(e, z);
      return curlewFly(e, z, 'after its cry');
    }
    if (e.rest > 0) e.rest -= dt;
    if (!(e.rest > 0) && !z.dying && curlewSees(e, z)) {
      e.st = 'stretch'; e.t = CURLEW.stretch; e.face = z.player.x < e.x ? -1 : 1; curlewPose(e, 'up');
      z.float(e.x, e.y - 2, '!', '#f0d8a8', 0.6);
      if (!z.data.curlewSeen) { z.data.curlewSeen = true; W.log('A curlew on the edge of the scree stops dead and stretches its neck up, looking straight at you.', 'c-bad'); }
      return;
    }
    // walk its beat, end to end
    const w = e.walk && e.walk[e.leg];
    if (!w) return;
    if (e.x === w.x && e.y === w.y) { e.leg = 1 - e.leg; e.rest = Math.max(e.rest || 0, 0.6); return; }
    const dx = Math.sign(w.x - e.x), dy = Math.sign(w.y - e.y);
    if (dx && dx !== e.face) { e.face = dx; curlewPose(e, 'walk'); }
    if (e.moveCd <= 0 && !(W.ai.step(e, z, dx, dy) || (dx && W.ai.step(e, z, dx, 0)) || (dy && W.ai.step(e, z, 0, dy)))) { e.moveCd = 0.5; e.leg = 1 - e.leg; }
  }
  G.registerEnemy({ id: 'curlew', name: 'a curlew', glyph: 'c', color: '#a07850', hp: CURLEW.hp, atk: 0, def: 0, speed: CURLEW.walk, sight: 0,
    flies: true, unique: false, ai: curlewAI,
    sprite: CURLEW_SPR.L, spriteAnchor: { x: 1, y: 0 }, footprint: true,
    spriteColor: (ch, i, j, e) => (ch === '‹' || ch === '›' ? '#c8a070' : e.pose === 'up' ? '#e8c890' : '#a07850'),
    onFlash(e, z) {
      if (e.st !== 'stretch') return;
      G.addCount('hills.curlewStartled');
      W.log('The flash startles the curlew, and it flies off without a sound.', 'c-good');
      curlewFly(e, z, 'startled by the flash');
    },
    desc: 'A long-legged brown bird with a bill like a bent nail, picking its way along the edge of the scree.',
    deathText: 'The curlew flops over in the heather.' });

  // ---------------------------------------------------------------- the boulder
  // A 6x3 sprite filling the mine mouth (footprint). Three swings with the pickaxe crack it and break it.
  const BOULDER = [
    [' .-""""-. ', '( .  :  .)', " '-.,,.-' "],
    [' .-""/"-. ', '( .  / ..)', " '-./,.-' "],
    [' .-"\\/"-. ', '( ./\\/ \\.)', " '/.\\/.\\' "],
  ];
  G.registerEntityKind('boulder', {
    layer: 2, remember: true,
    defaults: { glyph: '●', color: '#9a968c', solid: true, opaque: true, shelter: true, footprint: true, spriteAlways: true, name: 'a boulder', desc: 'A boulder the size of a cottage, wedged in the mouth of the mine.' },
    verb: () => (G.has('pickaxe') ? 'break' : 'push'),
    init(e, z) { if (z.data.boulderBroken) return false; e.cracks = 0; e.sprite = BOULDER[0]; e.spriteAnchor = { x: 4, y: 1 }; },
    onBump(e, z) {
      G.discover('n_boulder');
      if (!G.has('pickaxe')) {
        return W.logOnce('boulder', G.pick(['You push the boulder. It doesn\'t move.', 'You lean on the boulder with all your weight, and nothing happens.', 'There\'s a boulder in the mine mouth, and you\'d need a pickaxe to break it.']), 'muted');
      }
      e.cracks++;
      z.float(e.x, e.y - 2, e.cracks < 3 ? 'CHK' : 'CRACK', '#e8e0c8', 0.9);
      if (e.cracks < 3) { e.sprite = BOULDER[e.cracks]; W.log(e.cracks === 1 ? 'CHK. The pickaxe bites, and a crack runs across the boulder.' : 'CHK. The crack spreads.', 'c-acc'); return; }
      const cells = W.spriteCells(e);
      z.data.boulderBroken = true;
      z.remove(e); z.invalidate();
      G.setFlag('mineOpen');
      G.addCount('hills.boulder');
      for (let k = 0; k < 10; k++) { const c = G.pick(cells); z.float(c.x, c.y, G.pick(['.', ',', 'o', '°']), '#9a968c', 0.9, true); }
      W.log('CRACK. The boulder falls apart into a heap of smaller rocks, and cold air blows out of the mine.', 'c-good');
      console.log('[hills] boulder broken');
    },
  });

  // ---------------------------------------------------------------- the echo, the cairns
  const ECHO = [
    ['You shout "Hello!" into the gorge.', '...hello... hello... hello...'],
    ['You shout "Echo!"', '...echo... echo... echo...'],
    ['You shout your own name.', 'It comes back with the letters in the wrong order.'],
    ['You shout "Is anyone down there?"', '...there... there... there...'],
    ['You shout "Hello!" again.', () => (G.flag('dawn') ? '...It\'s early. Go back to bed.' : '...It\'s late. Go to bed.')],
  ];
  function gorgeBump(z) {
    const n = G.addCount('hills.echo');
    if (n <= ECHO.length) {
      W.log(ECHO[n - 1][0], 'muted'); W.log(W.txt(ECHO[n - 1][1]), n === ECHO.length ? 'c-acc' : 'muted');
      if (n === ECHO.length) { G.findSecret('hills_echo'); console.log('[hills] the echo went to bed'); }
    } else W.logOnce('echo', G.pick(['You shout into the gorge and nothing comes back. The echo has gone to bed.', 'You shout, and a small, sleepy "shh" comes back up.']), 'muted');
  }
  const CAIRNS = ['cairn_w', 'cairn_n', 'cairn_e'];
  const CAIRN_PENNY = ['cairn_n', 'cairn_e'];
  function cairnBump(e, z) {
    if (z.data[e.id]) return W.logOnce('cairn:' + e.id, 'Your stone is still on top.', 'muted');
    z.data[e.id] = true;
    e.glyph = '▲';
    // two of the hills' four wishing pennies (51-bosses-economy.md section 3) sit on cairns
    if (CAIRN_PENNY.includes(e.id)) G.econ.findPenny('hills_' + e.id, 'Somebody has wedged a green penny between the top stones. You take it and put your stone there instead.');
    const n = CAIRNS.filter((id) => z.data[id]).length;
    if (n < CAIRNS.length) return W.log('It\'s a cairn, and walkers add a stone to it for luck, so you add one. You feel ' + (n === 1 ? 'a little luckier' : 'luckier still') + '. (' + n + ' of the cairns you know about)', 'muted');
    G.setFlag('cairnLuck'); G.findSecret('hills_cairns');
    console.log('[hills] all cairns stoned');
    W.log('You add a stone to the last cairn, and now you really do feel lucky. (crit chance +3%)', 'c-ff');
  }
  const cairnVerb = (e, z) => (z.data[e.id] ? null : 'add a stone');
  G.on('stats', (st) => { if (G.flag('cairnLuck')) st.crit = (st.crit || 0) + 0.03; });
  // loose scree slows you (the miners' track is firm), unless your boots are `sure` (the hobnails)
  G.on('stats', (st) => {
    const z = W.zone;
    if (!G.state || !z || z.id !== ZID || G.flag('dawn')) return;
    if (z.tileAt(z.player.x, z.player.y).loose && !G.hasAbility('sure')) st.speed = (st.speed || 1) - ROCK.screeSlow;
  });

  // ---------------------------------------------------------------- the kids
  const KIDS = ['kid_crag', 'kid_scree', 'kid_stack'];
  const kidsData = () => { const d = zd(); return d.kids || (d.kids = {}); };
  const kidHome = (id) => !!kidsData()[id];
  const kidsHome = () => KIDS.filter(kidHome).length;
  const PEN = { kid_crag: [122, 40], kid_scree: [125, 43], kid_stack: [123, 45] };   // where each kid stands in the pen once home
  const KID_WHERE = { kid_crag: 'up on the crags', kid_scree: 'at the edge of the scree', kid_stack: 'over the gorge' };
  function kidBump(e, z) {
    if (kidHome(e.id)) return;
    G.discover('n_kids');
    kidsData()[e.id] = true;
    const n = kidsHome();
    z.remove(e);
    z.spawn(penKid(e.id, PEN[e.id][0], PEN[e.id][1]));
    W.log('You lift the kid down off the rock. It bleats in your ear, kicks you in the ribs and runs off home to Hester\'s pen.', 'c-good');
    if (n < 3) W.log('(' + n + ' of Hester\'s 3 kids home)', 'muted');
    else W.log('That\'s all three of Hester\'s kids back in the pen.', 'c-acc');
    console.log('[hills] kid rescued', e.id, n + '/3');
  }
  // you hear an unrescued kid before you see it
  function bleatFrame(z, dt) {
    if (G.flag('dawn')) return;
    z._bleatT = (z._bleatT || 0) - dt;
    if (z._bleatT > 0) return;
    z._bleatT = 1;
    const p = z.player;
    for (const id of KIDS) {
      if (kidHome(id)) continue;
      const k = z.find(id); if (!k) continue;
      const d = Math.hypot(k.x - p.x, (k.y - p.y) * 1.9);
      if (d > W.S(26) || (z._bleated || {})[id]) continue;
      (z._bleated = z._bleated || {})[id] = true;
      const dx = k.x - p.x, dy = (k.y - p.y) * 1.9;
      const ns = dy < -d * 0.38 ? 'north' : dy > d * 0.38 ? 'south' : '', ew = dx > d * 0.38 ? 'east' : dx < -d * 0.38 ? 'west' : '';
      const dir = ns && ew ? ns + '-' + ew : ns || ew || 'nearby';
      W.log('Somewhere to the ' + dir + ', a young goat is bleating.', 'c-acc');
      z.float(k.x, k.y - 1, 'meh', '#e8e0d0', 1.2);
      G.discover('n_kids');
    }
  }

  // ---------------------------------------------------------------- hester and pudding
  const crownOn = () => G.hasAbility('crowned');   // the Mole King's crown (js/content/mine.js)
  G.registerPortrait('Hester', [
    '      .-~~~~~~-.     __',
    '     / .-""""-. \\   /  \\',
    '    | / o    o \\ |  |  |',
    '    | \\   ~~   / |    |',
    '   /~\\ \'------\' /~\\   |',
    '  /~~~\\~~~~~~~~/~~~\\  |',
    ' |~~~~~|~~~~~~|~~~~~| |',
  ].join('\n'));
  G.registerPortrait('Pudding', [
    '   __           __',
    '  (  \\_.-"""-._/  )',
    '   \\_/         \\_/',
    '     |  O   O  |',
    '     |    _    |  _.-._',
    '      \\  (oo) /  (_hat_)',
    '       \'.\\##/.\'',
    '         \\/',
  ].join('\n'));
  function giveStone() {
    G.setFlag('hesterStone');
    G.give('hagstone');
    G.discover('n_hagstone');
    console.log('[hills] hester gave the hag stone');
  }
  // a rotating line about the byre (where the weathercock is) until you have it
  const BYRE_LINE = () => (G.has('weathercock') ? [] : ['Gran\'s old weathercock is still up on the byre, south of the hut. Nobody\'s been in there since the roof came down and filled the door. It still turns, though.']);
  function hesterTalk() {
    G.meet('hester'); G.discover('n_hester');
    if (G.flag('dawn')) return G.ui.say('Hester', 'They came down! All of them! They\'d been sitting up on the summit waiting for the sun, the daft things. Thirty goats, all with sunburned noses.');
    const n = kidsHome();
    // all three kids home: the hag stone, once, in one conversation
    if (n >= 3 && !G.flag('hesterStone')) {
      G.setFlag('hesterMet');
      return G.ui.dialog([
        { who: 'Hester', text: 'All three! Look at them, standing in the pen as if they\'d never been anywhere. Thank you. I\'d have gone up after them myself, but my knees say no and the rocks say no louder.' },
        { who: 'Hester', text: 'Here, have this. It was my gran\'s. It\'s a hag stone, a pebble the wind wore a hole through.\n\nGran used to say that if you look through a hag stone, you see what\'s really there. She said the stones on the scree only move when nobody\'s watching them, too. She said a lot of things. But she walked up to that mine every day for forty years and nothing ever bit her.' },
      ], null, () => { giveStone(); W.log('Hester gives you her gran\'s hag stone.', 'c-good'); });
    }
    const opts = [];
    let text;
    if (!G.flag('hesterMet')) {
      G.setFlag('hesterMet');
      text = 'Oh! A person, with a light! Come round this side, out of the wind. The wind always comes from the west here, so I built the hut with three walls and left the east side open. Nobody ever needs a wall on the east.\n\nI\'m Hester. I keep goats. Well, one goat. That\'s Pudding. Don\'t give her anything you want back.\n\n'
        + 'Three of my kids tried to follow the others up the mountain, and now they\'re stuck on rocks they can\'t get down off. One\'s up on the crags, one\'s at the edge of the scree under the old mine, and I think one got over the gorge. Bring them down for me and I\'ll find you something.';
      G.discover('n_kids');
    } else if (n < 3) {
      const left = KIDS.filter((id) => !kidHome(id)).map((id) => KID_WHERE[id]);
      text = (n ? 'That\'s ' + n + ' home and ' + (3 - n) + ' to go. ' : '') + 'I can still hear ' + (left.length === 1 ? 'one of them, ' + left[0] : 'them, ' + left.slice(0, -1).join(', ') + ' and ' + left[left.length - 1]) + '. Goats always go up. It\'s the coming down they need help with.';
    } else if (!G.flag('mineOpen')) text = G.pick(['The old mine\'s shut. A rock the size of a cottage rolled in front of it the night the sun didn\'t come up. You\'d want a pickaxe. Brannoch the smith makes them, if you can put up with him.', 'The miners used to keep their lanterns lit up the scree track, every one. They were very particular about it.', 'The wind\'s been blowing up the mountain ever since the dark came, like something up there is calling it.'].concat(BYRE_LINE()));
    else if (!G.flag('moleDead')) text = G.pick(['You opened the mine! I heard the crack from here. Pudding thought it was thunder and ate a fence.', 'They used to say there\'s a king down that mine, the king of the moles, and he hates light. Mind your lantern.', 'Gran said the miners were more scared of the fire damp than of the mole.'].concat(BYRE_LINE()));
    else text = G.pick([crownOn() ? 'You came back up, and with a crown on! It\'s a bit small for you, but it suits you.' : 'You came back up! Did you really beat the king of the moles down there?', 'The wind\'s still blowing up the mountain, like something\'s calling it.']);
    if (G.flag('summitOpen') && n >= 3) text = G.pick(['You\'re going up? The wind\'ll try to take your light up there. Stand behind the rocks when it blows.', 'If you see thirty goats up there, tell them their mother says come home.']);
    opts.push({ label: 'ask about the goats', fn: () => G.ui.say('Hester', 'They went up, all of them. The night the sun didn\'t come up, they took one look at the mountain and up they went.\n\nGoats always go up. It\'s the only direction they know. It\'s the coming down they need help with.') });
    opts.push({ label: 'ask about the scree', fn: () => G.ui.say('Hester', 'That\'s the old miners\' track, up to the mine. It goes back and forth up the scree, because the scree slides if you go straight at it.\n\nThe miners put lanterns on posts all the way up, and they were very particular about keeping them lit. Gran used to say the stones on the scree only move when nobody\'s watching them. Don\'t sit on any of the rocks up there.') });
    opts.push({ label: 'ask about the road east', fn: () => { G.discover('n_summitroad'); G.ui.say('Hester', 'The summit road goes over the gorge and up into the clouds. These days the wind comes down it like a wall.\n\nSomething big is sitting on top of that mountain. Old Wen in her observatory would know, the round tower on the north-west edge of the village. She knows about the big things.'); } });
    opts.push({ label: 'bye', fn: () => {} });
    G.ui.say('Hester', text, opts);
  }
  const VEINS = [[125, 6], [124, 9], [133, 8], [128, 10]];   // floor cells against the crag face, off the path to the kid
  function veinBump(e, z) {
    const got = z.data.veins || (z.data.veins = {});
    if (got[e.id]) return W.logOnce('vein:' + e.id, 'You\'ve already chipped this seam clean.', 'muted');
    if (!G.has('pickaxe')) return W.logOnce('vein:' + e.id, 'It\'s ironstone, and it\'s far too hard to break off by hand. A pickaxe would do it.', 'muted');
    got[e.id] = true; e.color = '#6a5a50'; e._rgb = W.rgb(e.color);
    G.give('ironstone', 1);
    console.log('[hills] chipped ironstone from', e.id);
    W.log('You swing the pickaxe, and a lump of ironstone breaks off the seam.', 'c-acc');
  }
  function puddingTalk(e) {
    G.meet('pudding'); G.discover('n_pudding');
    if (G.flag('dawn')) return G.ui.say('Pudding', G.sky.sunUp() ? 'Pudding is trying to eat a sunbeam, and she\'s happy about it.' : 'Pudding is asleep standing up, the way goats do.');
    const feed = { label: 'feed Pudding some sludge', if: () => G.has('sludge'), fn: () => {
      G.take('sludge'); G.gain(100);
      const first = !G.flag('puddingFed'); G.setFlag('puddingFed');
      if (first) { G.findSecret('hills_pudding'); console.log('[hills] pudding ate sludge'); }
      // the first meal brings up the last thing she ate: gran's letter (granletter, which points at gran's trunk)
      const letter = !G.flag('puddingLetter');
      if (letter) { G.setFlag('puddingLetter'); G.give('granletter'); console.log('[hills] pudding coughed up gran\'s letter'); }
      G.ui.dialog([{ who: 'Pudding', text: 'Pudding eats the sludge and chews it for a long time.\n\nThen she looks at you with a new respect, as if she has been waiting her whole life for someone to do that.' },
        { who: 'Hester', text: first ? 'Did she just eat that? Pudding, you\'ll be sick. She won\'t be sick. Here, have this. Nobody\'s ever fed her before, she usually helps herself to the fences. (+100 fireflies)' : 'Again? Oh, she LOVES it. (+100 fireflies)' },
        ...(letter ? [{ who: 'Pudding', text: 'Pudding coughs, and coughs again, and up comes a wet, folded letter. She drops it at your feet.' },
          { who: 'Hester', text: 'That\'s the letter she ate! It\'s from my gran. I never did find out what it said. You have it, you\'re the one she gave it to, and I can\'t read Gran\'s writing anyway.' }] : [])]);
    } };
    G.ui.say('Pudding', G.pick(['The goat looks at you, then at your satchel, and takes a step towards the satchel.', 'Pudding is chewing something that used to be a hat.', 'Pudding bleats loudly at you.']), [feed, { label: 'back away slowly', fn: () => {} }]);
  }

  // ======================================================================
  // the map (fine cells)
  // ======================================================================
  const MW = 184, MH = 72;
  const P = {
    road: { x0: 90, x1: 94 },                       // the road in from the village (north edge)
    north: { x: 92, y: 3 },
    junction: { x: 92, y: 24 },
    foot: { x: 64, y: 52 },                         // where the track leaves the moor
    mouth: { x0: 2, x1: 15, y0: 13, y1: 15 },       // the mine mouth tunnel in the west cliff
    boulder: { x: 10, y: 14 },                      // boulder sprite anchor (its 'o' row, 5th column)
    mineEntry: { x: 4, y: 14 },
    bridge: { x0: 135, x1: 149, y0: 43, y1: 45 },
    gorge: { x0: 138, x1: 146 },
    summit: { x: 180, y: 30 },
    stones: { x: 84, y: 56, rx: 12, ry: 6 },
    hut: { x0: 104, x1: 112, y0: 38, y1: 45 },
    pen: { x0: 118, x1: 130, y0: 37, y1: 47 },
    crag: { x: 129, y: 6 },                          // the crag ledge (kid)
    stack: { x: 163, y: 58 },                        // the rock stack over the gorge (kid)
    screeKid: { x: 56, y: 39 },
    // Items v2 (2026-11-29): Hester's old byre (the weathercock; vault in over the dry-stone wall from byreFrom),
    // the ledge across the gorge (a cache; vault across with the coil spring from ledgeFrom), the white heather
    byre: { x0: 103, x1: 109, y0: 50, y1: 55, door: { x: 106, y: 55 }, cock: { x: 106, y: 52 } },
    byreFrom: { x: 101, y: 52 },
    ledge: { x0: 147, y0: 62, y1: 64, cache: { x: 148, y: 63 } },
    ledgeFrom: { x: 137, y: 63 },
    heather: { x: 170, y: 9 },
  };
  // the miners' track: back and forth up the scree from the foot to the mine mouth
  const TRACK = [[P.foot.x, P.foot.y], [46, 59], [16, 59], [24, 50], [50, 45], [42, 37], [14, 33], [36, 25], [48, 17], [32, 9], [18, 14], [14, 14]];
  const SCREE_LAMPS = [[30, 57], [44, 39], [40, 19]];   // track lamps (fightLight, small pools)

  function buildMap() {
    const K = G.mapkit.grid(MW, MH, ',', 4242), R = K.r;
    const noise = (n) => Math.floor(R() * n);
    // cliffs round the edge
    for (let x = 0; x < MW; x++) {
      const t = 2 + noise(2) + (x < 60 ? 2 : 0), b = 2 + noise(2) + (x < 60 ? 2 : 0);
      for (let y = 0; y < t; y++) K.set(x, y, '#');
      for (let y = MH - b; y < MH; y++) K.set(x, y, '#');
    }
    for (let y = 0; y < MH; y++) {
      const l = 2 + noise(2), r = 3 + noise(2);
      for (let x = 0; x < l; x++) K.set(x, y, '#');
      for (let x = MW - r; x < MW; x++) K.set(x, y, '#');
    }
    // the scree basin (west): steep scree everywhere (solid to you, not to rocklings), walled off from
    // the moor by a crag ridge north of the foot. Loose scree (walkable, slow) is carved along the
    // miners' track below, so the way up is the track and its margins.
    for (let y = 4; y < MH - 4; y++) {
      const edge = 58 + noise(3) + (y > 40 ? 4 : 0);
      for (let x = 2; x <= edge; x++) if (K.get(x, y) !== '#') K.set(x, y, 'X');
    }
    for (let y = 4; y <= 40; y++) { const x0 = 57 + noise(2); for (let x = x0; x <= x0 + 3 + noise(2); x++) K.set(x, y, '#'); }
    // crag buttresses at the basin's edges
    K.disc(4, 34, 5, 6, '#'); K.disc(60, 18, 6, 6, '#'); K.disc(3, 50, 4, 5, '#');
    // loose margins either side of the track, wider at the corners; the foot and the kid's pocket
    for (let i = 1; i < TRACK.length; i++) line(TRACK[i - 1], TRACK[i], (x, y) => K.disc(x, y + 0.5, 4.5, 2.2, 'x', (o) => o === 'X'));
    for (const t of TRACK) K.disc(t.x, t.y + 0.5, 6.5, 3, 'x', (o) => o === 'X');
    K.disc(56, 52, 8, 8, 'x', (o) => o === 'X'); K.disc(P.screeKid.x - 1, P.screeKid.y, 6, 3, 'x', (o) => o === 'X');
    // real rocks on the loose scree: pairs and lumps (shelter, and what the rocklings pretend to be)
    const rockAt = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (K.get(x + i, y + j) === 'x') K.set(x + i, y + j, '^'); };
    const nearTrack = (x, y) => TRACK.some((t, i) => i && segDist(TRACK[i - 1], t, x, y) < 2.6);
    for (let i = 0; i < 100; i++) {
      const x = 6 + noise(56), y = 6 + noise(58);
      if (K.get(x, y) !== 'x' || K.get(x + 1, y) !== 'x' || nearTrack(x, y) || nearTrack(x + 1, y)) continue;
      const s = R(); rockAt(x, y, s < 0.6 ? 2 : 3, s < 0.85 ? 1 : 2);
    }
    // the moor: heather, rocks, dry-stone walls
    for (let i = 0; i < 26; i++) K.disc(66 + noise(110), 6 + noise(60), 3 + R() * 6, 1.2 + R() * 2.5, '"', (o) => o === ',');
    for (let i = 0; i < 70; i++) {
      const x = 66 + noise(112), y = 5 + noise(62), s = R();
      const w = s < 0.5 ? 2 : 3, h = s < 0.75 ? 1 : 2;
      for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) if (K.get(x + k, y + j) === ',' || K.get(x + k, y + j) === '"') K.set(x + k, y + j, '^');
    }
    // dry-stone walls running north-south (shelter on their east side), with gaps
    const wall = (x, y0, y1, gaps) => { for (let y = y0; y <= y1; y++) if (!gaps.some(([a, b]) => y >= a && y <= b) && K.get(x, y) !== '#') K.set(x, y, 'w'); };
    wall(76, 8, 34, [[20, 23]]); wall(102, 50, 66, [[57, 59]]); wall(158, 8, 24, [[15, 17]]);
    // the north crags (round the kid's ledge) with a path up into them
    K.disc(128, 6, 11, 5, '#');
    for (const c of K.walk(121, 20, P.crag.x - 1, P.crag.y + 1, { ch: ',', width: 2, wiggle: 0.25 })) K.disc(c.x, c.y, 2.4, 0.9, ',');
    K.disc(P.crag.x, P.crag.y + 1, 5, 2, ',');
    // the gorge (void) from top to bottom, with ragged edges
    for (let y = 2; y < MH - 2; y++) {
      const a = P.gorge.x0 + noise(2) - (y % 7 === 0 ? 1 : 0), b = P.gorge.x1 - noise(2) + (y % 5 === 0 ? 1 : 0);
      for (let x = a; x <= b; x++) K.set(x, y, 'g');
    }
    // the ledge across the gorge (P.ledge): a pocket in a crag on the east lip, open only to the gorge. The gorge is
    // 9 cells wide there (x 138-146), so only a vault with the coil spring (12 fine cells) crosses it.
    { const L = P.ledge;
      K.rect(L.x0, L.y0 - 3, L.x0 + 6, L.y1 + 3, '#');
      for (let y = L.y0; y <= L.y1; y++) { K.set(P.gorge.x0 - 1, y, ','); for (let x = P.gorge.x0; x <= P.gorge.x1; x++) K.set(x, y, 'g'); }
      K.rect(L.x0, L.y0, L.x0 + 2, L.y1, '.'); }
    // the stack over the gorge: a rock pillar with one way up (round its south side)
    K.disc(P.stack.x, P.stack.y, 6, 3, '^'); K.disc(P.stack.x, P.stack.y, 2.5, 1, '.');
    K.walk(P.stack.x, P.stack.y + 1, P.stack.x + 8, P.stack.y + 5, { ch: '.', width: 2, wiggle: 0 });
    // the standing stones (2x2 each) round the stone ring
    const S = P.stones;
    K.disc(S.x, S.y, S.rx + 2, S.ry + 1.5, ',');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const x = Math.round(S.x + Math.cos(a) * S.rx), y = Math.round(S.y + Math.sin(a) * S.ry);
      K.rect(x, y, x + 1, y + 1, '0');
    }
    // Hester's hut: three walls, open to the east (the lee side), and the pen east of it
    const H = P.hut;
    K.rect(H.x0 - 2, H.y0 - 1, H.x1 + 3, H.y1 + 1, ',');
    for (let y = H.y0; y <= H.y1; y++) { K.set(H.x0, y, 'H'); K.set(H.x0 + 1, y, 'H'); }
    for (let x = H.x0; x <= H.x1; x++) { K.set(x, H.y0, 'H'); K.set(x, H.y1, 'H'); }
    for (let y = H.y0 + 1; y < H.y1; y++) for (let x = H.x0 + 2; x <= H.x1; x++) K.set(x, y, '_');
    const Pn = P.pen;
    K.rect(Pn.x0 - 1, Pn.y0 - 1, Pn.x1 + 1, Pn.y1 + 1, ',');
    for (let x = Pn.x0; x <= Pn.x1; x++) { K.set(x, Pn.y0, 'w'); K.set(x, Pn.y1, 'w'); }
    for (let y = Pn.y0; y <= Pn.y1; y++) { K.set(Pn.x0, y, 'w'); K.set(Pn.x1, y, 'w'); }
    for (let y = 41; y <= 43; y++) K.set(Pn.x0, y, ',');   // the gate (open: goats only go up)
    // Hester's old byre (P.byre), south of the hut: tall stone on three sides, its door full of fallen roof, and the
    // dry-stone wall at x 102 for its west side. The wall is low (a vault clears it), so a vault from the moor west of it
    // lands inside, and one from inside lands back out. The weathercock is on what's left of the ridge.
    { const By = P.byre;
      K.rect(By.x0, By.y0, By.x1, By.y1, 'Y');
      K.rect(By.x0, By.y0 + 1, By.x1 - 1, By.y1 - 1, 'b');
      for (let y = By.y0; y <= By.y1; y++) K.set(By.x0 - 1, y, 'w');
      K.set(By.door.x, By.door.y, 'R');
      K.rect(By.x0 - 3, By.y0, By.x0 - 2, By.y1, ',');   // clear moor to take off from
    }
    // the roads
    const road = (pts, w = 2) => { for (let i = 1; i < pts.length; i++) line({ x: pts[i - 1][0], y: pts[i - 1][1] }, { x: pts[i][0], y: pts[i][1] }, (x, y) => { for (let j = 0; j < 2; j++) for (let k = 0; k < w + 1; k++) { const c = K.get(x + k - 1, y + j); if (c === ',' || c === '"' || c === '^' || c === 'w') K.set(x + k - 1, y + j, ':'); } }); };
    K.rect(P.road.x0, 0, P.road.x1, 4, ':');
    road([[92, 4], [92, 14], [P.junction.x, P.junction.y]], 3);
    road([[P.junction.x, P.junction.y], [80, 34], [70, 46], [P.foot.x + 2, P.foot.y]], 2);
    road([[P.junction.x, P.junction.y], [100, 34], [H.x1 + 3, 42]], 2);
    road([[P.junction.x, P.junction.y], [112, 28], [130, 33], [P.bridge.x0, 43]], 2);
    road([[P.bridge.x1, 43], [156, 40], [166, 34], [174, 31], [MW - 1, P.summit.y - 1]], 2);
    // the rope bridge
    for (let y = P.bridge.y0; y <= P.bridge.y1; y++) for (let x = P.bridge.x0; x <= P.bridge.x1; x++) K.set(x, y, '=');
    // the summit road's gap in the east cliff
    for (let y = P.summit.y - 1; y <= P.summit.y + 1; y++) for (let x = MW - 6; x < MW; x++) K.set(x, y, ':');
    // the miners' track (firm, 3 wide) up the scree
    for (let i = 1; i < TRACK.length; i++) line({ x: TRACK[i - 1][0], y: TRACK[i - 1][1] }, { x: TRACK[i][0], y: TRACK[i][1] }, (x, y) => {
      for (let j = 0; j < 2; j++) for (let k = -1; k <= 1; k++) { const c = K.get(x + k, y + j); if (c && c !== '#' && c !== 'g') K.set(x + k, y + j, 't'); }
    });
    // the mine mouth: a tunnel 3 rows tall in the west cliff
    const M = P.mouth;
    for (let y = M.y0 - 2; y <= M.y1 + 2; y++) for (let x = 0; x <= M.x1 - 4; x++) K.set(x, y, '#');
    for (let y = M.y0; y <= M.y1; y++) for (let x = 1; x <= M.x1; x++) K.set(x, y, x <= M.x1 - 4 ? 'm' : 't');
    // the scree kid's rock (a lump at the edge of the scree, near the foot)
    rockAt(P.screeKid.x - 1, P.screeKid.y - 1, 3, 1);
    K.set(P.screeKid.x, P.screeKid.y, 'x'); K.set(P.screeKid.x + 1, P.screeKid.y, 'x');
    return K.rows();
  }
  // distance (in columns, rows counted 1.9x) from (x, y) to the segment a-b
  function segDist(a, b, x, y) {
    const ax = a.x, ay = a.y * 1.9, bx = b.x, by = b.y * 1.9, px = x, py = y * 1.9;
    const L = (bx - ax) ** 2 + (by - ay) ** 2, u = L ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / L)) : 0;
    return Math.hypot(px - ax - u * (bx - ax), py - ay - u * (by - ay));
  }
  // a plain line between two points, calling f for every cell (no gaps, eight-way)
  function line(a, b, f) {
    const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) || 1;
    for (let i = 0; i <= n; i++) f(Math.round(a.x + (b.x - a.x) * i / n), Math.round(a.y + (b.y - a.y) * i / n));
  }
  if (!Array.isArray(TRACK[0])) throw new Error('[hills] TRACK must be [x, y] pairs');
  for (const t of TRACK) { t.x = t[0]; t.y = t[1]; }
  const MAP = buildMap();

  // ---------------------------------------------------------------- tiles
  const LEGEND = {
    ',': { tile: ',', name: 'hill grass', color: ['#6a7a5a', '#5e6e52', '#74826a'], desc: 'Thin grass, flattened by the wind.', solid: (z, x, y, ent) => !!(ent && ent.rockBound) },
    '"': { tile: '"', name: 'heather', color: ['#8a6a8e', '#7a5e82', '#94749a'], desc: 'Heather, which smells of honey.', solid: (z, x, y, ent) => !!(ent && ent.rockBound) },
    ':': { tile: ':', name: 'the road', color: ['#8a8270', '#7e7666'], desc: 'A stony road, rutted by carts.', solid: (z, x, y, ent) => !!(ent && ent.rockBound) },
    'x': { tile: '.', name: 'scree', glyphs: '.:.,.', loose: true, color: ['#8a8a8e', '#7e7e84', '#96969a'], desc: () => (G.flag('dawn') ? 'Loose stones that slide under your feet.' : 'Loose stones that slide under your feet. Some of them have eyes.') },
    'X': { tile: '.', name: 'steep scree', glyphs: '░░░▒',  color: ['#66666e', '#5c5c64', '#6e6e76'], solid: (z, x, y, ent) => !(ent && ent.rockBound),
      desc: 'Scree piled steep. Step on it and it slides away under you, so you keep to the track.',
      onBump() { W.logOnce('hills:steep', 'You put a foot on the steep scree and it slides away under you. You keep to the track.', 'muted'); } },
    // the track reads at a glance (a cold playtester couldn't tell it from the scree and walked into dead ends):
    // warmer, brighter glyphs on a packed-earth block (tile bg, js/world/engine.js)
    't': { tile: ':', name: 'the miners\' track', glyphs: '··:', color: ['#d8c49a', '#cbb88e'], bg: ['#3a3020', '#362c1d'], desc: 'A track of packed stones, going back and forth up the scree. It\'s firmer than the scree either side.' },
    '^': { tile: '^', name: 'a rock', color: ROCK_COL, shelter: true, desc: 'A rock. You give it a hard look, and it holds still.' },   // the same look and line as a still rockling, on purpose
    '#': { tile: '#', name: 'cliff', color: ['#7a7a80', '#6e6e76', '#84848a'], shelter: true, desc: () => (G.flag('dawn') ? 'Grey cliff, going up into the sky.' : 'Grey cliff, going up into the dark.') },
    // low: a vault (the vaulting pole) clears it; walking doesn't
    'w': { tile: '#', name: 'a dry-stone wall', glyph: '▒', color: ['#8a8676', '#7e7a6c'], shelter: true, low: true, desc: 'A wall of flat stones with no mortar, built across the wind. It comes up to your chest.' },
    'Y': { tile: '#', name: 'Hester\'s old byre', glyph: '█', color: ['#7a7468', '#6e685e'], shelter: true, desc: 'The walls of an old stone byre, twice your height. The roof fell in years ago.' },
    'R': { tile: '#', name: 'the byre door', glyph: '▓', color: ['#8a7a64'], shelter: true, desc: 'The byre\'s doorway, filled to the top with the slates and beams of its own roof.' },
    'b': { tile: '_', name: 'the byre floor', glyph: '.', color: ['#7a6e5c', '#6e6452'], desc: 'Straw and broken slates. Nobody has swept in here for a long time.' },
    'H': { tile: '#', name: 'Hester\'s hut', glyph: '█', color: ['#8a8070', '#7e7466'], shelter: true, desc: 'A stone hut with three walls. The fourth side faces east, where the wind never comes from.' },
    '_': { tile: '_', name: 'a flagstone floor', color: ['#6e665a'], desc: 'Swept flagstones, with a bit of straw for Pudding.' },
    'm': { tile: '.', name: 'the mine mouth', glyphs: '.,.', color: ['#5a5650', '#4e4a46'], desc: 'The mouth of the old mine, with cold air coming out of it.' },
    // gap: a vault clears it (the engine's vault: the coil spring's 12 cells cross its 7-11)
    'g': { tile: ' ', name: 'the gorge', glyphs: '    .   ', color: ['#2a3040', '#30384a'], solid: true, gap: true, desc: 'It\'s a long way down, and it echoes. You could shout something.',
      onBump(z) { gorgeBump(z); } },
    '0': { tile: '#', name: 'a standing stone', glyph: '0', color: ['#9a9aa8', '#8a8a98'], shelter: true, desc: 'One stone in a ring of standing stones. The wind has worn holes right through some of them.' },
    '=': { tile: '=', name: 'a rope bridge', color: ['#9a7a50', '#8a6a44'], desc: 'A rope bridge over the gorge. It sways, but it holds.' },
    '.': { tile: '.', name: 'bare rock', glyphs: '.,', color: ['#7a7a80', '#70707a'], desc: 'Bare rock, polished by goats.' },
  };

  // ---------------------------------------------------------------- entities
  const waymark = (id, x, y) => ({ kind: 'lamp', id, x, y, cost: 50, name: 'a waymarker lantern', radius: 6,
    desc: (e) => (e.isLit ? 'A stone post with a lantern on top, for travellers. It\'s built to stay lit in the wind.' : 'A stone post with a lantern on top, for travellers. The wind keeps blowing it out.'),
    litMsg: 'The waymarker lights, and this one is built to stay lit in the wind.' });
  // the miners' lamps up the track: small pools (part of the challenge, so no wax and no LAMP_GROW)
  const minerLamp = (id, x, y) => ({ kind: 'lamp', id, x, y, cost: 40, name: 'a miners\' lantern', radius: 4.5, fightLight: true, lightColor: '#ffc870',
    desc: (e) => (e.isLit ? 'A miners\' lantern on an iron post, beside the track. It\'s built to stay lit in the wind, and the rocks round it are very still.' : 'A miners\' lantern on an iron post, beside the track. It has been out for a long time.'),
    prompt: 'A miners\' lantern on an iron post. Someone has scratched a tally of days on the post.\nLight it with 40 fireflies?',
    litMsg: 'The miners\' lantern lights, and it doesn\'t so much as flicker in the wind.' });
  const kid = (id, x, y, desc) => ({ kind: 'thing', id, x, y, glyph: 'g', color: '#e8dcc0', name: 'a goat kid', desc, verb: 'lift it down',
    when: () => !kidHome(id) && !G.flag('dawn'), onBump: kidBump });
  const penKid = (id, x, y) => ({ kind: 'thing', id: 'pen_' + id, x, y, glyph: 'g', color: '#e8dcc0', name: 'one of Hester\'s kids', verb: null,
    desc: 'A young goat, back in the pen, eyeing the wall as if it might climb it.', when: () => kidHome(id) || G.flag('dawn') });
  const rocklingAt = (n, x, y) => ({ kind: 'enemy', enemy: 'rockling', id: 'rockling_' + n, x, y, when: () => !G.flag('dawn') });
  const gustAt = (n, x, y) => ({ kind: 'enemy', enemy: 'gust', id: 'gust_' + n, x, y, when: () => !G.flag('dawn') });
  const M = P.mouth, B = P.bridge;

  // rocklings: two-cell lumps of scree beside the track, deterministic. One beside every few cells of
  // track, a cell or three off it, so the track walks between real rocks and false ones.
  function placeRocklings(map) {
    const out = [], taken = new Set();
    const cell = (x, y) => (map[y] || '')[x];
    const scree = (c) => c === 'x' || c === 'X';
    const free = (x, y) => scree(cell(x, y)) && scree(cell(x + 1, y)) && !taken.has(x + ',' + y) && !taken.has((x + 1) + ',' + y) && !taken.has((x - 1) + ',' + y);
    const Rr = G.mapkit.rng(91);
    let n = 0, along = 0;
    for (let i = 1; i < TRACK.length; i++) {
      const a = TRACK[i - 1], b = TRACK[i], len = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      for (let s = 0; s <= len; s++) {
        if (++along % 7) continue;
        const x = Math.round(a.x + (b.x - a.x) * s / len), y = Math.round(a.y + (b.y - a.y) * s / len);
        const tries = [[0, -2], [0, 3], [-4, 0], [3, 0], [0, -3], [0, 4], [-5, -1], [4, 1]].sort(() => Rr() - 0.5);
        for (const [dx, dy] of tries) {
          const px = x + dx, py = y + dy;
          if (px < 6 || free(px, py) === false) continue;
          if (Math.hypot(px - P.mouth.x1, (py - P.mouth.y0) * 1.9) < 10) continue;   // keep the mine mouth clear
          taken.add(px + ',' + py); taken.add((px + 1) + ',' + py);
          out.push(rocklingAt(++n, px, py)); break;
        }
      }
    }
    // the scree kid's guards
    for (const [x, y] of [[50, 40], [52, 45], [58, 43]]) if (free(x, y)) { taken.add(x + ',' + y); out.push(rocklingAt(++n, x, y)); }
    return out;
  }

  const ENTS = [
    // the road back to the village (north edge, 5 wide)
    ...[0, 1, 2, 3, 4].map((i) => ({ kind: 'exit', id: i ? 'hills_to_village' + (i + 1) : 'hills_to_village', x: P.road.x0 + i, y: 0, to: 'village', at: 'south', glyph: '<', name: 'the road back to the village' })),
    waymark('hills_lamp_n', 96, 12),
    // at the bridge head: a second signpost and a lantern that's always lit, so the crossing shows from across
    // the moor (owner: after the telescope 'it says to go to the summit but I don't see the path from the
    // southern path'; the only signpost was up at the north junction)
    { kind: 'sign', id: 'hills_bridge_sign', x: P.bridge.x0 - 2, y: P.bridge.y0 - 2, name: 'a signpost', text: 'EAST: the summit road (over the bridge)\nWEST: Hester\'s, and the road back to the village', desc: 'A signpost at the end of the rope bridge.' },
    { kind: 'lamp', id: 'hills_bridge_lamp', x: P.bridge.x0 - 2, y: P.bridge.y1 + 2, lit: true, noWax: true, name: 'a bridge lantern', desc: 'A lantern on a post at the end of the rope bridge. Someone keeps it lit so nobody walks off the edge in the dark.' },
    { kind: 'sign', id: 'hills_road_sign', x: 96, y: 22, name: 'a signpost', text: 'WEST: the old mine (up the scree)\nEAST: the summit road (over the gorge)\nSOUTH: Hester\'s\nNORTH: the village\n\n(Someone has added, under SOUTH: "and the goats")', desc: 'A signpost at the fork, leaning away from the wind.' },
    // the mine (west): the boulder in the mouth, the exits at the back
    ...[0, 1, 2].map((i) => ({ kind: 'exit', id: i ? 'hills_to_mine' + (i + 1) : 'hills_to_mine', x: 1, y: M.y0 + i, to: 'mine1', at: 'top', glyph: '>', color: '#c9a7ff', name: 'the old mine', desc: 'The mouth of the old mine, with cold air coming out of it.' })),
    { kind: 'boulder', id: 'mine_boulder', x: P.boulder.x, y: P.boulder.y },
    { kind: 'sign', id: 'hills_mine_sign', x: 18, y: 12, name: 'a sign', text: () => (G.flag('mineOpen') ? 'OLD MINE\n\nClosed\n(by a rock)\n(not on purpose)\n\n(Someone has crossed out "Closed" and chalked "OPEN" next to it.)' : 'OLD MINE\n\nClosed\n(by a rock)\n(not on purpose)'), desc: 'A sign by the mine.' },
    { kind: 'sign', id: 'hills_track_sign', x: P.foot.x + 4, y: P.foot.y - 2, name: 'a miners\' board', text: 'MINERS\' TRACK\n\nKeep the lamps lit.\nKeep to the track.\nDON\'T SIT ON THE ROCKS.\nShoo the curlews.\n\n(Underneath, in someone else\'s chalk: "THEY DON\'T LIKE IT", and in pencil next to the curlews: "the rocks listen to them")', desc: 'A board at the foot of the scree, nailed up by miners.' },
    ...SCREE_LAMPS.map(([x, y], i) => minerLamp('hills_lamp_scree' + (i + 1), x, y)),
    // the summit road (east, over the gorge)
    ...[-1, 0, 1].map((dy, i) => ({ kind: 'exit', id: i ? 'hills_to_summit' + (i + 1) : 'hills_to_summit', x: MW - 1, y: P.summit.y + dy, to: 'summit1', at: 'bottom', glyph: '>', color: '#cfd8ff', name: 'the summit road',
      // always open: the owner doesn't want "you just can't" gates (50-pilot-redesign.md "Gates"); the peak is the danger
      desc: () => (G.flag('dawn') ? 'A road going up into the clouds. The wind on it has dropped.' : 'A road going up into the clouds, with the wind coming down it hard.') })),
    { kind: 'sign', id: 'hills_summit_sign', x: 176, y: 27, name: 'a weathered post', text: () => (G.flag('dawn') ? 'SUMMIT\n\n(The old scratching, "It\'s awake", has been crossed out. Underneath, fresh: "It is DAY.")' : G.flag('summitOpen') ? 'SUMMIT\n\n(Someone has scratched underneath: "It\'s awake. Well, asleep. But it\'s BIG.")' : 'SUMMIT\n\n(Someone has scratched underneath: "No.")'), desc: 'A post with a sign that points straight up.' },
    waymark('hills_lamp_bridge', B.x0 - 2, B.y0 - 3), waymark('hills_lamp_e', 166, 37),
    // Hester in the lee of her hut, Pudding by the pen gate, the pen
    { kind: 'npc', id: 'hester', x: 110, y: 41, name: 'Hester', glyph: '☻', color: '#d9b48a', desc: 'A goatherd in a lot of shawls, standing in the lee of her hut. She waves at you.', talk: hesterTalk },
    { kind: 'npc', id: 'pudding', x: 115, y: 44, name: 'Pudding', glyph: 'g', color: '#e8e0d0', desc: 'A goat, eating something as usual.', talk: puddingTalk },
    ...KIDS.map((id) => penKid(id, PEN[id][0], PEN[id][1])),
    kid('kid_crag', P.crag.x, P.crag.y, 'A goat kid on a ledge in the crags, bleating at the drop.'),
    kid('kid_scree', P.screeKid.x, P.screeKid.y, 'A goat kid standing on a rock at the edge of the scree, very pleased with itself and very stuck.'),
    kid('kid_stack', P.stack.x, P.stack.y, 'A goat kid on top of a rock stack, looking at the gorge as if it might jump it again.'),
    // cairns (shelter: they're solid stone piles)
    { kind: 'thing', id: 'cairn_w', x: 70, y: 13, glyph: '△', color: '#a8a8b0', shelter: true, name: 'a cairn', desc: 'A pile of stones that walkers add to for luck.', onBump: cairnBump, verb: cairnVerb },
    { kind: 'thing', id: 'cairn_n', x: P.crag.x + 3, y: P.crag.y + 1, glyph: '△', color: '#a8a8b0', shelter: true, name: 'a cairn', desc: 'A pile of stones that walkers add to for luck.', onBump: cairnBump, verb: cairnVerb },
    { kind: 'thing', id: 'cairn_e', x: 172, y: 62, glyph: '△', color: '#a8a8b0', shelter: true, name: 'a cairn', desc: 'A pile of stones that walkers add to for luck.', onBump: cairnBump, verb: cairnVerb },
    { kind: 'chest', id: 'hills_gran_trunk', x: 176, y: 12, name: 'a tin trunk in the heather', items: ['grancoat', 'penny'], color: '#8a8a90',
      text: 'An old tin trunk with GRAN painted on the lid and a big stone on top to keep goats out. Inside, wrapped in brown paper, is a long coat of grey goat hair, with a penny in one pocket.',
      onOpen: () => console.log('[hills] opened gran\'s trunk') },
    { kind: 'chest', id: 'hills_stones_chest', x: P.stones.x, y: P.stones.y, fireflies: 180, items: ['penny'], text: 'In the middle of the stone ring, under a flat stone, someone has left a tin box full of fireflies and a penny, with a note: "For whoever needs it. -H."' },
    // Items v2 finds (docs/wiki/33-items-v2.md 4a, 4b). `vaultFrom`: not reachable on foot, only by a vault from that
    // cell (checkMap checks the cell instead). The weathercock in the byre; the cache on the ledge across the gorge;
    // the white heather (on foot).
    { kind: 'pickup', id: 'hills_weathercock', x: P.byre.cock.x, y: P.byre.cock.y, item: 'weathercock', name: 'a weathercock', glyph: '†', color: '#9ab0a0', vaultFrom: P.byreFrom,
      text: 'On what\'s left of the byre\'s ridge beam sits a tin weathercock, still turning. You work it off its spike.',
      onTake: () => console.log('[hills] took the weathercock') },
    { kind: 'thing', id: 'hills_byre_beam', x: P.byre.cock.x + 1, y: P.byre.cock.y, glyph: '=', color: '#7a5c3c', name: 'a ridge beam', verb: null, vaultFrom: P.byreFrom,
      desc: 'The byre\'s ridge beam, fallen across the straw with one end still up on the wall.' },
    { kind: 'chest', id: 'hills_ledge_tin', x: P.ledge.cache.x, y: P.ledge.cache.y, name: 'a tin on a ledge', color: '#a8a8a0', vaultFrom: P.ledgeFrom,
      light: { radius: 1.5, color: '#d8d0b8', intensity: 0.35, flicker: 0.05 },
      fireflies: 2500, items: [{ id: 'ironstone', q: 2 }],
      text: 'Somebody jumped the gorge once. Wedged in a crack in the ledge is a miner\'s tin with fireflies in it, two lumps of ironstone and a note: "If you got here, you can get back. -J."',
      onOpen: () => console.log('[hills] opened the tin on the ledge across the gorge') },
    { kind: 'pickup', id: 'hills_heather', x: P.heather.x, y: P.heather.y, item: 'whiteheather', name: 'a white flower', glyph: '*', color: '#f4f4f4',
      text: 'In all that purple there\'s one sprig of white heather. You pick it.',
      onTake: () => console.log('[hills] picked the white heather') },
    // ironstone veins in the north crags (51-bosses-economy.md section 3): each chips once with the pickaxe
    ...VEINS.map(([x, y], i) => ({ kind: 'thing', id: 'hills_vein' + (i + 1), x, y, glyph: '▒', get color() { return (G.zoneData('hills').veins || {})['hills_vein' + (i + 1)] ? '#6a5a50' : '#a0603a'; }, name: 'a rusty seam in the rock', onBump: veinBump,
      verb: (e, z) => ((z.data.veins || {})[e.id] ? null : G.has('pickaxe') ? 'chip it' : 'look'),
      desc: (e) => (W.zone && (W.zone.data.veins || {})[e.id] ? 'A rusty scar in the rock where you chipped the ironstone out.' : 'A seam of rusty red stone in the crag. Brannoch would call it ironstone.') })),
    // curlews (52 3.5): one on the loose scree under the scree kid (it sees the foot of the track), one high up by the
    // top switchbacks; their sight doesn't overlap, so one cry at a time
    // (`land`: where it may fly to after a cry, the one furthest from you; far apart, so it really goes)
    { kind: 'enemy', enemy: 'curlew', id: 'curlew_1', x: 51, y: 17, walk: [{ x: 51, y: 17 }, { x: 53, y: 19 }], land: [{ x: 40, y: 26 }, { x: 66, y: 46 }], when: () => !G.flag('dawn') },
    { kind: 'enemy', enemy: 'curlew', id: 'curlew_2', x: 55, y: 46, walk: [{ x: 55, y: 46 }, { x: 59, y: 47 }], land: [{ x: 57, y: 50 }, { x: 44, y: 20 }], when: () => !G.flag('dawn') },
    // gusts: the moor, the crag path, the scree, over the gorge
    gustAt(1, 82, 20), gustAt(2, 112, 60), gustAt(3, 124, 16), gustAt(4, 160, 50), gustAt(5, 46, 59), gustAt(6, 24, 50), gustAt(8, 42, 37), gustAt(9, 36, 25), gustAt(10, 32, 9), gustAt(7, 150, 22),
  ];
  // clear loose rocks and heather from under (and right round) the fixed things, so a seeded rock
  // never lands on a lamp or a sign; the kids keep their rocks
  (function clearUnder() {
    const rows = MAP.map((r) => r.split(''));
    for (const s of ENTS) {
      if (s.enemy === 'rockling' || s.enemy === 'curlew' || s.kind === 'exit' || s.kind === 'boulder' || KIDS.includes(s.id)) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
        const r = rows[s.y + dy]; if (!r) continue;
        const c = r[s.x + dx];
        if (c === '^' || c === '"' || c === 'X') r[s.x + dx] = s.x + dx < 62 ? 'x' : ',';
      }
    }
    for (let y = 0; y < MAP.length; y++) MAP[y] = rows[y].join('');
  })();
  ENTS.push(...placeRocklings(MAP));

  // Every entity (every footprint cell) on a cell it can stand on, and every place the zone needs
  // reachable on foot from the village road (with the boulder broken, so the mine mouth counts).
  function checkMap(map, ents) {
    const at = (x, y) => (map[y] || '')[x];
    const solidCh = new Set(['#', '^', 'w', 'H', '0', 'g', 'X', ' ', 'Y', 'R']);
    for (const s of ents) {
      if (s.kind === 'boulder') continue;
      const def = s.kind === 'enemy' ? Object.assign({}, G.data.enemies[s.enemy], s) : s;
      const cells = def.sprite && def.footprint ? W.spriteCells(def) : [{ x: s.x, y: s.y }];
      for (const c of cells) {
        const ch = at(c.x, c.y);
        if (s.enemy === 'rockling' && ch === 'X') continue;   // rocklings may wait in the steep scree
        if (ch == null || solidCh.has(ch)) throw new Error('[hills] entity ' + (s.id || s.kind) + ' cell ' + c.x + ',' + c.y + ' is on "' + ch + '"');
        if (s.enemy === 'rockling' && ch !== 'x' && ch !== 't' && ch !== 'X') throw new Error('[hills] rockling ' + s.id + ' is off the scree at ' + c.x + ',' + c.y);
      }
    }
    const blocked = new Set(ents.filter((s) => s.kind !== 'enemy' && s.kind !== 'exit' && s.kind !== 'boulder').map((s) => s.x + ',' + s.y));
    const seen = new Set(['92,3']), q = [[P.north.x, P.north.y]];
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny, ch = at(nx, ny);
        if (seen.has(k) || ch == null || solidCh.has(ch) || blocked.has(k)) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    const near = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]].some(([dx, dy]) => seen.has((x + dx) + ',' + (y + dy)));
    for (const s of ents) {
      if (s.kind === 'enemy') continue;
      // a vault-only place: the take-off cell is reachable on foot, the place itself is not (or the vault gates nothing)
      if (s.vaultFrom) {
        if (!near(s.vaultFrom.x, s.vaultFrom.y)) throw new Error('[hills] ' + s.id + ': its vault take-off ' + s.vaultFrom.x + ',' + s.vaultFrom.y + ' cannot be reached from the village road');
        if (near(s.x, s.y)) throw new Error('[hills] ' + s.id + ' at ' + s.x + ',' + s.y + ' is meant to need a vault, but it can be walked to');
        continue;
      }
      if (!near(s.x, s.y)) throw new Error('[hills] ' + (s.id || s.kind) + ' at ' + s.x + ',' + s.y + ' cannot be reached from the village road');
    }
    for (const [n, c] of [['the summit entry', P.summit], ['the mine entry', P.mineEntry]]) if (!near(c.x, c.y)) throw new Error('[hills] ' + n + ' cannot be reached');
  }
  checkMap(MAP, ENTS);

  // ---------------------------------------------------------------- zone
  G.registerZone({
    id: ZID, name: 'the grey hills', scale: 2, ambient: 0.3, ambientColor: '#8a94b4',
    spawn: { x: P.north.x, y: P.north.y },
    entries: { north: { x: P.north.x, y: P.north.y }, mine: { x: P.mineEntry.x, y: P.mineEntry.y }, summit: { x: P.summit.x, y: P.summit.y } },
    travel: { name: 'the grey hills', x: 30, y: 15, at: 'north', links: ['village'] },
    map: MAP,
    legend: LEGEND,
    entities: ENTS,
    onEnter(z) {
      if (G.flag('dawn')) z.ambient = 1;
      G.discover('n_hills');
      // A save from the old scale-1 hills (92x42) arrives at the spawn (the road from the village):
      // tab-outside.js sends a save from a resized zone to def.spawn. Lit lamps, the stones chest, the
      // cairns and boulderBroken keep their ids.
      for (const id of CAIRNS) if (z.data[id]) { const c = z.find(id); if (c) c.glyph = '▲'; }
      // the engine logs an enemy's desc the first time you see one ("A rock: ..."), which would give a
      // still rockling away; its own lines say what it is when it moves
      if (!G.flag('saw.rockling')) G.setFlag('saw.rockling');
      z._bleated = {}; z._gustT = WIND.first; z.gust = null;
      console.log('[hills] enter at', z.player.x + ',' + z.player.y, '; boulder broken', !!z.data.boulderBroken, '; kids home', kidsHome(), '; summit open', !!G.flag('summitOpen'));
    },
    onFrame(z, dt) { windFrame(z, dt); bleatFrame(z, dt); },
  });
  // ---------------------------------------------------------------- test hooks (read-only)
  G.hills = {
    P, TRACK, WIND, ROCK, GUST, MW, MH,
    shelterAt: (x, y) => shelterAt(W.zone, x, y),
    guttering: () => !!(W.zone && guttering(W.zone)),
    kidsHome,
    gust: () => (W.zone && W.zone.gust ? { x: W.zone.gust.x, hit: W.zone.gust.hit } : null),
    nextGust: () => (W.zone ? W.zone._gustT : null),
  };
})();
