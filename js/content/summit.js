// THE SUMMIT (endgame, both zones `scale: 2`): summit1, the summit road; summit2, the Nightjar's peak and the boss fight.
// Phase-2 redesign (docs/wiki/50-pilot-redesign.md "Phase 2"; design record docs/wiki/20-world.md "summit1 + summit2";
// how this file implements it, tuning and fixtures: docs/wiki/41-summit.md; the ending's intent: 40-ending.md).
// - summit1: the wind. Gusts from the east or west blow your lantern down and shove you downwind unless a rock
//   or cliff is right against your windward side; a shove over the edge of the ridge, the goat spur or the rope
//   bridge is a fall (FALL). Rime imps ride the gusts along your row; tall shades wait in the lee of rocks.
//   Grandpa's camp (end of the goat spur) has his crampons (key item, ability `grip`: no shove) and his journal.
// - summit2: the Nightjar. Phase 1: its shadow puts out braziers; all four lit at once and it must land; a flash
//   under the shadow knocks it off a lit brazier. Phase 2: it sings and leans down to see if you are asleep;
//   keep still and it brings its face down and shuts its eyes; flash them then and its face is open.
//   Before the telescope reveal (no `summitOpen`) the peak is the dark peak (DARK): it kills you, the fight can't start.
// Hands off to js/scenes/ending.js: G.ending.lullaby(onFail) and G.ending.startInside().
// Also adds `note_ti` and honeycake to the moth's shop (the shop itself lives in js/scenes/attic.js).
(function () {
  const W = G.world;
  const NOTES = ['note_do', 'note_re', 'note_mi', 'note_fa', 'note_sol', 'note_la', 'note_ti'];
  const hasAllNotes = () => NOTES.every((n) => G.data.items[n] && G.has(n));
  // a creature's blow: the armour floor (W.afterDef); a hit, so a pot lid can block it
  const hurt = (raw, src) => W.hurtPlayer(Math.max(1, Math.round(W.afterDef(raw))), src, { hit: true });
  // something that falls on you from above (the feathers, the notes of night): x G.fallScale() after defence (half
  // through the umbrella), and a hazard, not a hit (a pot lid doesn't block it), like the meadow's falling stones
  const fallHurt = (raw, src) => W.hurtPlayer(Math.max(1, Math.round(W.afterDef(raw) * G.fallScale())), src);
  const dawn = () => G.flag('dawn');

  // ======================================================================
  // items, gear, notes, secrets, cast
  // ======================================================================
  // Items v2 (docs/wiki/33-items-v2.md; 2026-11-29): light removed, `nightkin` (the engine's: shadows notice you at
  // half their sight). Descriptions drop their stat brackets (the satchel prints the stat and `does` lines).
  G.registerItem({ id: 'nightfeather', name: 'a feather of night', slot: 'charm', stats: { def: 3, regen: 2 }, ability: 'nightkin', color: '#3a3470',
    does: 'things made of shadow have to come much closer before they notice you',
    desc: 'In daylight it\'s the darkest blue you\'ve ever seen, with tiny stars in it. It makes a patch of cool shade wherever you hold it.' });
  G.registerItem({ id: 'frozensandwich', name: 'a frozen sandwich', heal: 60, color: '#d8e4f0',
    desc: 'Cheese and pickle, frozen solid by the mountain air. (heals 60)' });
  // Found key item (docs/wiki/32-gear.md "Key items"; works while carried, never worn): grandpa's camp at the end of the goat spur.
  G.ABILITIES.grip = 'the wind on the summit road and the Nightjar\'s wingbeats can\'t shove you (js/content/summit.js windFrame, takeOff)';
  G.registerItem({ id: 'crampons', name: 'grandpa\'s crampons', key: true, ability: 'grip', color: '#9aa4b8',
    does: 'keep your feet when the wind tries to shove you',
    desc: 'Iron spikes on leather straps, for tying under your boots. Grandpa scratched his initial on the heel plate. You tie them on when the wind gets up, and then it can blow your lantern about but it can\'t move your feet.' });
  // The ice axe (docs/wiki/33-items-v2.md 4a): `iceclimb` (engine: the frozen fall tile W.FROZENFALL is passable), only
  // while you also hold the crampons (`needs`). In a crevice below the shelf, beside the top of the rope bridge.
  G.registerItem({ id: 'iceaxe', name: 'an ice axe', carried: true, ability: 'iceclimb', needs: 'crampons', color: '#b8c8d8',
    does: () => (G.has('crampons') ? 'climb anything frozen' : ''),
    desc: () => 'A short axe with a pick on one side and an adze on the other, and a loop of leather for your wrist. ' + (G.has('crampons') ? 'With the crampons on, you could climb anything frozen.' : 'If you had something on your boots that bit into ice, you could climb with this.') });
  // More finds (docs/wiki/32-gear.md "Item rework"; places in 20-world.md "summit1 + summit2", "Finds"):
  // the walking club's kite (the foot) and bobble hat (the lookout), grandpa's socks (his camp), and the
  // cairn-builder's lamp at the end of the east ledge off the shelf (still lit: you see it from the shelf).
  G.registerItem({ id: 'cairnlamp', name: 'the cairn-builder\'s lamp', slot: 'lantern', stats: { light: 5 }, color: '#ffd27a', lightColor: '#ffe2a8',
    desc: 'A square iron lamp with thick glass on all four sides, made by whoever built the cairns on the summit road. It throws its light further than any other lamp.' });
  G.registerItem({ id: 'bobblehat', name: 'a blue bobble hat', slot: 'head', stats: { def: 2, hp: 25 }, color: '#5a8ad0',
    desc: 'A thick blue woolly hat with a bobble on top and DOT knitted into the brim.' });
  G.registerItem({ id: 'grandpasocks', name: 'grandpa\'s spare socks', slot: 'feet', stats: { hp: 25, regen: 1.5 }, color: '#9a9aa0',
    desc: 'Two thick grey socks that grandma knitted for grandpa, with a darn in each heel in a different colour. You pull them on over your shoes, and the cold stays out of your feet.' });
  G.registerItem({ id: 'kite', name: 'a paper kite', color: '#e07a5a',
    desc: 'A paper kite with a long tail of knotted rags, frozen stiff. Somebody painted on it in big letters: "HOLLOWMERE WALKING CLUB. Lost on the mountain: this kite, Dot\'s blue bobble hat and the picnic. If found, eat the picnic."' });

  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  N('n_summit1', 'places', 'the summit road', () => 'A goat track up the side of the mountain: a basin of snow at the foot, three ledges cut into the face, a bare ridge, a rope bridge over a notch, a shelf under the top cliffs and a gully to the peak. '
    + (dawn() ? 'The wind up here never let up while it was dark. Since the sun came back, it has dropped.' : 'The wind up here never lets up.')
    + '\n\nOld stone **cairns** stand along the way. Somebody built them so that nobody would have to climb this in the dark.');
  N('n_wind', 'things', 'the wind', () => (dawn()
    ? 'Since the sun came back, the wind on the summit road has dropped.\n\nWhile it was dark it came in gusts, from the east or the west. Out in the open it blew your lantern down to a coal and shoved you along, and on the ridge and the bridge it could shove you right over the edge. With a rock or a cliff hard against the windy side of you, it went round.\n\n{dim|The calm straight after a gust was the time to cross anything open.}'
    : 'It comes in gusts, from the east or the west, and you hear it picking up a moment before it hits. Out in the open it blows your lantern down to a coal and **shoves you along**, and on the ridge or the bridge it can shove you right over the edge.\n\nWith a rock or a cliff hard against the windy side of you, it goes round you.\n\n{dim|The calm straight after a gust is the time to cross anything open.}'));
  N('n_cairn', 'things', 'lamp cairns', () => 'A heap of flat stones with a hollow in the middle, the right size for a handful of [[fireflies]]. Lit, it burns through any wind, and it is bright enough to fight a shade by.\n\n'
    + (G.zoneData('summit2').metNightjar ? 'If the dark takes you on the mountain, you wake up at the top of the road now, below the peak.' : 'If the dark takes you on the mountain, you wake up beside the highest one you lit.'));
  N('n_summitshade', 'creatures', 'tall shades', () => (dawn()
    ? 'Tall shades that lived up on the mountain while it was dark. They faded when the sun came back.\n\nThey sat in the lee of the rocks, which was exactly where you wanted to shelter, and when you came close they stood up and pushed you back out into the wind. Blows went through them unless they stood in strong light. A flash always hurt them.'
    : 'Tall shades that live up on the mountain. They sit in the lee of the rocks, which is exactly where you want to shelter, and when you come close they stand up and push you back out into the wind.\n\nBlows go through them unless they stand in strong light, like a lit cairn. A flash always hurts them, and you can see their eyes in your light before you get close.'));
  N('n_rimeimp', 'creatures', 'rime imps', () => (dawn()
    ? 'Small, fast creatures made of frost. They melted when the sun came back.\n\nIn a calm they poked about in the snow. When a gust came they rode it, straight along the slope, and bit whatever was in the way. A rock between you and them was the end of them.'
    : 'Small, fast creatures made of frost. In a calm they poke about in the snow and nip at your ankles.\n\nWhen a gust comes they ride it, straight along the slope, and bite whatever is in the way. They aren\'t shadows, so you can hit them in the dark, best while they lie dazed after a ride.'));
  N('n_gcamp', 'places', 'grandpa\'s camp', 'A lean-to of flat stones at the end of the goat spur, with a cold fire pit and a tin box. Grandpa camped here on his way up to the bird.');
  N('n_summit2', 'places', 'the peak', 'The top of the world, flat and bare and cold. Four old **braziers** stand about the peak, black from old fires, and something huge has been sitting up here for a long time.');
  // n_nightjar is registered once, in village.js (it is first discovered at the observatory).
  N('n_braziers', 'things', 'the braziers', () => (dawn()
    ? 'Four old braziers on the peak. Nobody needs to light them now that the sun comes up every morning.\n\nIn the fight, the Nightjar\'s shadow flew to the nearest lit brazier and put it out. With **all four** lit at once the peak was too bright for it to stay up there, and it had to land.\n\n{dim|A flash under the shadow made it recoil off a fire, and burned it.}'
    : 'While the Nightjar is in the air, its shadow flies to the nearest lit brazier and puts it out.\n\nLight **all four** at once and the peak is too bright for it to stay up there. It has to land, and then you can reach it.\n\nWith every brazier cold, it hunts you instead, and the cold gets into you. The longer they all stay out, the worse it gets, and it lets go when a fire is burning again. Its shadow is bitterly cold too, wherever it falls.\n\n{dim|Light the ones behind it while it is busy with one. A flash under the shadow makes it recoil off the fire.}'
      + (G.count('nightjarRepels') ? '\n\nA flash that knocks the shadow off a fire burns it, and afterwards it keeps away from that fire for a while and comes after you instead.' : '')
      + (G.count('nightjarDips') ? '\n\nWhen its shadow puts a fire out it dips down low over the brazier to scoop up the embers, and for a moment you can hit it there.' : '')
      + (G.count('nightjarEmbers') ? '\n\nThen it throws the embers at you. A blow just as one reaches you knocks it back up into the shadow, and it burns. One that misses and lands against a cold brazier lights it.' : '')
      + (G.count('nightjarMoths') ? '\n\nIt calls up moths that go for the nearest fire, and three on one brazier smother it. A flash kills every moth it reaches, and one blow kills a moth that has settled.' : '')));
  // n_song grows with what the player has seen in phase 2 (counters set by the fight below). It never says
  // to keep still before the player has seen it work, and it never teaches the flash (the flash wakes it).
  N('n_song', 'things', 'the song of night', () => (dawn()
    ? 'The Nightjar\'s song, from the night of the fight. As it sang the dark got darker, your lantern shrank, and the song put the braziers out one by one.\n\nAfter each verse it leaned down to see whether you were asleep. If you kept still it put its face down on the stones and dozed off, and then your blows landed on its face. A flash woke it straight up.'
    : 'It sings, and the dark gets darker with every verse. Your lantern shrinks, and the song puts out one more brazier each verse.\n\nAfter each verse it stops and leans down to see whether you are asleep yet. It sees you if you move.'
      + (G.count('nightjarDozed') ? '\n\nIf you keep still, it puts its face down on the stones and dozes off. While it dozes, its face is open to blows.' : '')
      + (G.count('nightjarWoken') ? '\n\nA flash wakes it straight up, and it doesn\'t like that at all.' : '')
      + (G.count('nightjarSearches') ? '\n\nSometimes it looks for you instead, with a band of moonlight that crosses the peak from one side and then from the other. Behind a brazier or a boulder, it can\'t see you.' : '')
      + (G.count('nightjarDrowsy') ? '\n\nStanding still in the song makes you sleepy, and the notes that walk off hum along with it. Moving about keeps you awake. If you nod off, it bites.' : '')
      + (G.count('nightjarListened') ? '\n\nSometimes it leans down with its eyes shut and listens instead. Then you can move, but it hears a blow, a bite of food, a flash or a spell. If it hears nothing, it dozes off.' : '')
      + (G.count('nightjarRemembered') ? '\n\nIt remembers where you hid from its moonlight, and lights that spot first the next time.' : '')
      + (G.count('nightjarFaltered') ? '\n\nWith all four braziers burning at the end of a verse, it loses the tune.' : '')
      + (G.count('nightjarDeepNight') ? '\n\nIf the song goes on long enough, the night itself starts to ache, and no fire helps with that. It gets worse with every verse.' : '')
      + '\n\nIts notes come floating out of its beak at you. One that misses lies on the stones as a patch of night for a few seconds, and some of them get up and walk off on their own. Those are shadows: in this dark, only a flash or the swarm will touch them.'));

  G.registerSecret('summit_picnic', 'a picnic on top of the world');
  G.registerSecret('summit_view', 'the view from the ledge');
  G.registerSecret('nightjar_lullaby', 'a lullaby for a very big bird');

  // Credits: the line is read when the credits roll, after the ending flag is set.
  G.registerCast({ id: 'nightjar', name: 'the Nightjar', role: 'the night, mostly', order: 900,
    get line() {
      return G.flag('endingLullaby') ? 'It just liked the quiet, and it still does. It has agreed to share it.'
        : 'It would like it known that it was a perfectly good night, and that it isn\'t cross.';
    } });

  // ======================================================================
  // the moth sells the last note (the shop is defined in attic.js; we add an item at load time)
  // ======================================================================
  // "Holds 3 or more shards": count shards already placed in the telescope too, since placing
  // them may take them out of the inventory.
  const shardsFound = () => G.qty('sunshard') + G.count('shardsPlaced');
  if (!G.data.shops.moth) throw new Error('[summit] the moth shop (attic.js) must load before summit.js');
  G.data.shops.moth.items.push({
    id: 'note_ti', price: 4000, once: true,
    if: () => shardsFound() >= 3 && !G.has('note_ti') && !dawn(),
    line: 'It fell off a very big bird. Don\'t ask how I got it. I have long legs.',
  });
  // The attic tab is reachable from anywhere, so the moth is the one shop you can visit mid-climb or
  // mid-fight. Cold playtests ran out of food in phase 2 with no way to restock.
  G.data.shops.moth.items.push({
    id: 'honeycake', price: 90,
    if: () => (G.flag('summitOpen') || G.flag('summitClimbed')) && !dawn(),
    line: 'Honeycake. Pell leaves them on the sill for me, but I have no mouth to eat them with.',
  });

  // ======================================================================
  // helpers
  // ======================================================================
  const man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  // Nearest free cell to (x, y) for whoever needs to get out of the way (BFS on walkable cells).
  function nearestFree(z, x, y, isBad) {
    const seen = new Set([x + ',' + y]), q = [[x, y]];
    for (let h = 0; h < q.length && h < 8000; h++) {
      const [cx, cy] = q[h];
      if (!isBad(cx, cy) && !z.blocked(cx, cy) && !(cx === z.player.x && cy === z.player.y && h > 0)) return { x: cx, y: cy };
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy, k = nx + ',' + ny;
        if (seen.has(k) || !z.inside(nx, ny) || z.tileSolid(nx, ny)) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    return null;
  }
  // a rectangle of cells (inclusive), clipped to the map and to open floor (no void, no solid tile)
  function box(z, x0, y0, x1, y1, ok) {
    const out = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (z.inside(x, y) && !z.tileSolid(x, y) && (!ok || ok(x, y))) out.push({ x, y });
    return out;
  }
  const onCells = (cells, x, y) => cells.some((c) => c.x === x && c.y === y);
  // A small map grid (rect, ellipse, set): js/content/mapkit.js loads after this file, so the summit has its own.
  function grid(w, h, fill) {
    const c = []; for (let y = 0; y < h; y++) c.push(new Array(w).fill(fill));
    const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
    const K = { set: (x, y, ch) => { if (inside(x, y)) c[y][x] = ch; } };
    K.rect = (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) K.set(x, y, ch); };
    K.disc = (cx, cy, rx, ry, ch, pred) => {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1 && (!pred || pred(inside(x, y) ? c[y][x] : null, x, y))) K.set(x, y, ch);
      }
    };
    K.rows = () => c.map((r) => r.join(''));
    return K;
  }

  // ======================================================================
  // enemies
  // ======================================================================
  // ---- rime imp: rides the gust along your row (summit1 windFrame tells it when) ----
  // T5 bands (52-enemy-behaviour.md 3.7): the ride bites (27) and shoves you 2 cells on downwind; melee 18 (chip)
  const IMP = { tell: 0.5, speed: 45, range: 34, bite: 27, shove: 2, daze: 1.5, crash: 20 };
  G.registerEnemy({ id: 'rimeimp', name: 'rime imp', glyph: 'ж', color: '#cfefff', hp: 40, atk: 18, def: 2, speed: 2.2, sight: 4,
    // drops: 51-bosses-economy.md section 2 (summit row, ~60 ff/s target: a kill pays ~1.5x par income x its effort)
    drops: { fireflies: [240, 300], items: [{ id: 'frozensandwich', chance: 0.12 }] },
    desc: 'A small, fast creature made of frost. It nips at ankles, and when the wind blows it goes wherever the wind goes, teeth first.',
    onNotice: () => G.discover('n_rimeimp'),
    ai: impAi });
  function impAi(e, z, dt) {
    if (e.dash) return impDash(e, z, dt);
    if (e.daze > 0) { e.daze -= dt; return; }
    if (e.tellT > 0) return;   // its lane is being telegraphed (windFrame)
    if (e.engaged) { if (W.ai.melee(e, z)) return; W.ai.chase(e, z, dt); }
  }
  function impDash(e, z, dt) {
    const d = e.dash;
    d.acc += dt * W.S(IMP.speed);
    while (d.acc >= 1 && e.dash) {
      d.acc -= 1;
      const nx = e.x + d.dx;
      if (z.player.x === nx && z.player.y === e.y && !d.bit) {
        d.bit = true; hurt(IMP.bite, 'a rime imp');
        W.log('A rime imp comes down the wind and bites you on its way past, and the wind behind it shoves you along.', 'c-bad');
        // its pass shoves you on downwind (H10: brass stops it); a shove into the drop is a fall
        knockToward(z, d.dx, 0, IMP.shove);
        if (W.zone !== z) return;
      }
      // a rock, a cliff, the edge or anything solid ends the ride
      if (!z.inside(nx, e.y) || z.tileSolid(nx, e.y) || z.entityAt(nx, e.y, (o) => o.solid && o !== e && !(nx === z.player.x && e.y === z.player.y))) {
        const rock = z.inside(nx, e.y) && z.tileAt(nx, e.y).shelter;
        e.dash = null; e.daze = IMP.daze;
        if (rock) { W.damageEnemy(e, IMP.crash, { src: 'wind', pierce: true }); z.float(e.x, e.y, 'crack', '#cfefff', 0.6); if (z.canSee(e.x, e.y)) W.logOnce('imp-crash', 'A rime imp smashes into the rock and lies there in pieces, putting itself back together.', 'c-good'); }
        break;
      }
      if (nx === z.player.x && e.y === z.player.y) { d.n++; continue; }   // passes through your cell (it bit you on the way)
      e.x = nx; d.n++;
      if (d.n >= W.S(IMP.range)) { e.dash = null; e.daze = IMP.daze; break; }
    }
  }
  // launch: called by windFrame when a gust starts. Every imp upwind of the player, within reach of the
  // player's row, hops onto that row and rides the wind along it (lane telegraphed IMP.tell s first).
  function launchImps(z, from) {
    const p = z.player;
    for (const e of z.entities) {
      if (e.enemy !== 'rimeimp' || e.dead || e.dash || e.daze > 0) continue;
      const ahead = (e.x - p.x) * from;   // > 0: upwind of the player
      if (ahead <= 0 || ahead > W.S(24) || Math.abs(e.y - p.y) > W.S(2)) continue;
      // hop onto the player's row if that cell is free
      if (e.y !== p.y) {
        // no hopping through rock: every cell between it and your row must be open
        let clear = !z.blocked(e.x, p.y, e);
        for (let y = Math.min(e.y, p.y) + 1; clear && y < Math.max(e.y, p.y); y++) if (z.tileSolid(e.x, y)) clear = false;
        if (!clear) continue;
        e.y = p.y;
      }
      const cells = [];
      for (let k = 1, x = e.x - from; k <= W.S(IMP.range); k++, x -= from) {
        if (!z.inside(x, e.y) || z.tileSolid(x, e.y)) break;
        cells.push({ x, y: e.y });
      }
      if (!cells.length) continue;
      e.tellT = IMP.tell; e.engaged = true;
      // frost creeps along the line it will ride (H3 'ground'), and it goes white and still, hunched into the wind
      e._rgb = W.rgb('#ffffff');
      z.telegraph(cells, IMP.tell, () => { e.tellT = 0; e._rgb = W.rgb('#cfefff'); if (!e.dead) e.dash = { dx: -from, acc: 0, n: 0, bit: false }; }, '#bfe6ff', { style: 'ground', glyphs: '*\u00b7*.' });
    }
  }

  // ---- tall shade: waits in the lee of a rock; stands up when you come close, grabs, shoves you out ----
  // T5 bands (52 3.7): the grab is heavy (48) and holds you SHADE.hold s before the shove (break free or daze it);
  // melee 27
  const SHADE = { notice: 2, rise: 0.5, grab: 48, hold: 0.6, shove: 2, follow: 4 };
  const SHADE_SPR = { crouch: ['ö'], stand: ['Ö', '║'], reach: ['Ö', '╫'] };
  G.registerEnemy({ id: 'summitshade', name: 'tall shade', glyph: 'Ö', color: '#8c7ee0', hp: 80, atk: 27, def: 2, speed: 1.8, sight: 7,
    shadow: true, drops: { fireflies: [400, 500] },
    desc: 'A tall shade that climbed all the way up here and found a sheltered spot. It ignores blows unless it stands in strong light.',
    onNotice: () => G.discover('n_summitshade'),
    ai: shadeAi });
  function shadePose(e, pose) {
    e.pose = pose;
    e.sprite = SHADE_SPR[pose]; e.spriteAnchor = { x: 0, y: SHADE_SPR[pose].length - 1 };
  }
  function shadeAi(e, z, dt) {
    const p = z.player;
    if (!e.pose) shadePose(e, 'crouch');
    e.st = e.st || 'wait';
    if (e.st === 'wait') {
      e.engaged = false;
      if (Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y)) <= W.S(SHADE.notice) && !z.dying) {
        e.st = 'rise'; e.t = SHADE.rise; shadePose(e, 'stand'); e.engaged = true;
        G.discover('n_summitshade');
        W.log(z.canSee(e.x, e.y) ? 'The shade in the lee of the rock stands up.' : 'Something in the lee of the rock stands up.', 'c-bad');
      }
      return;
    }
    if (e.st === 'rise') {
      e.t -= dt; if (e.t > 0) return;
      e.st = 'follow'; e.t = SHADE.follow;
      if (Math.abs(p.x - e.x) <= 1 && Math.abs(p.y - e.y) <= 1) {
        hurt(SHADE.grab, 'a tall shade');
        // it holds you for SHADE.hold s (H4: break free with the direction keys, or daze it), then shoves you away
        // from the shade (and its rock), along the bigger axis
        const dx = Math.sign(p.x - e.x) || (Math.random() < 0.5 ? 1 : -1), dy = Math.abs(p.y - e.y) > Math.abs(p.x - e.x) ? Math.sign(p.y - e.y) : 0;
        shadePose(e, 'reach'); e.st = 'hold';
        W.grab(e, { hold: SHADE.hold, attack: 'grabber', name: 'a tall shade', onEnd: (zz, why) => {
          if (e.dead) return;
          shadePose(e, 'stand'); e.st = 'follow'; e.t = SHADE.follow;
          if (why !== 'time' || W.zone !== zz) { console.log('[summit1] shade', e.id, 'let go (' + why + ') before the shove'); return; }
          W.log('It pushes you out of its shelter with cold hands.', 'c-bad');
          const r = knockToward(zz, dy ? 0 : dx, dy, SHADE.shove);
          console.log('[summit1] shade', e.id, 'shoved the player', r, 'cells');
        } });
        W.log('It grabs you with cold hands.', 'c-bad');
      }
      return;
    }
    if (e.st === 'hold') return;
    if (e.st === 'follow') {
      e.t -= dt;
      if (W.ai.melee(e, z)) return;
      if (e.t > 0) { W.ai.chase(e, z, dt); return; }
      e.st = 'home';
    }
    if (e.st === 'home') {
      e.engaged = false;
      if (e.x === e.home.x && e.y === e.home.y) { e.st = 'wait'; shadePose(e, 'crouch'); return; }
      const dx = Math.sign(e.home.x - e.x), dy = Math.sign(e.home.y - e.y);
      if (!W.ai.step(e, z, dx, dy) && !W.ai.step(e, z, dx, 0) && !W.ai.step(e, z, 0, dy) && e.moveCd <= 0) {
        // stuck (the player stands in the way): wait a moment, then try again
        e.moveCd = 0.4;
      }
    }
  }

  // a faint violet glow so the notes can be seen coming in the full dark of phase 2
  G.registerEnemy({ id: 'songshade', name: 'note of night', glyph: 's', color: '#a99cff', hp: 60, atk: 24, def: 0, speed: 2.2, sight: 30,
    light: { radius: 1.6, color: '#8c7ee0', intensity: 0.7, flicker: 0.3 },
    shadow: true, drops: { fireflies: [40, 50] },   // a boss add: a tenth of a summit shade (51-bosses-economy.md section 2)
    desc: 'A scrap of the song that walked off on its own. It\'s a shadow, so it needs strong light or a flash.' });

  // ======================================================================
  // tiles (zone legends)
  // ======================================================================
  const ROCKY = {
    // a crevice: the drop, but narrow enough that a vault clears it (`gap`); a shove into it is a fall like the drop
    C: { tile: ' ', glyph: ' ', name: 'a crevice', drop: true, gap: true, desc: () => (dawn() ? 'A crack in the mountain, narrower than the drop either side, and a long way down.' : 'A crack in the mountain, narrower than the drop either side, and a long way down into the dark.') },
    X: { tile: '#', glyph: '#', name: 'cliff', shelter: true, color: ['#6f7486', '#666b7c', '#787d90'], desc: 'A cliff, which is a good thing to have between you and the wind.' },
    v: { tile: ' ', glyph: ' ', name: 'the drop', drop: true, desc: () => (dawn() ? 'A long way down.' : 'A long way down into the dark.') },
    '.': { tile: '.', name: 'snow', glyphs: '....,', color: ['#c7cedd', '#b9c1d2', '#d3d9e6'], desc: 'Old snow, packed hard enough to squeak underfoot.' },
    ',': { tile: '.', name: 'scree', glyphs: ",.'", color: ['#8c8f99', '#7f838e'], desc: 'Loose stones that slide underfoot.' },
    ':': { tile: '.', name: 'loose scree', slow: 0.45, loose: true, glyphs: ",;'.", color: ['#9a9ca6', '#8a8d98', '#7a7e88'], desc: 'Loose stones on a steep, narrow ridge. They slide under every step, so you have to go slowly.' },
    '^': { tile: '^', name: 'a big rock', opaque: true, shelter: true, color: ['#8e93a3', '#7f8494'], desc: 'A boulder the size of a cart. Stand hard against its windy side and the wind goes round you.' },
    '%': { tile: '%', name: 'snowdrift', color: ['#e3e8f2', '#d6dce8'], bg: null, desc: 'A snowdrift. You could push into it, and it would be cold, but it might be worth it.' },
    '=': { tile: '=', name: 'rope bridge', slow: 0.5, color: ['#9a7148', '#8d6740'], desc: 'A bridge of planks and rope over a long drop. It sways, so you have to take it slowly, and there is nothing on it to hide behind.' },
  };

  // ======================================================================
  // summit1: the summit road (80 x 150, scale 2)
  // ======================================================================
  // Built from fixed rectangles and ellipses (grid() above) (deterministic: fog and positions stay valid).
  // Bottom to top: the foot, the switchbacks (ledges A, B, C), the ridge (with the saddle west to the goat
  // spur and grandpa's camp), the rope bridge, the shelf, the chimney. 'v' is the drop.
  const S1W = 80, S1H = 150;
  const S1_ROCKS = [
    // the foot
    [24, 133, 2, 2], [34, 138, 3, 2], [48, 132, 2, 2], [56, 140, 3, 2], [20, 141, 2, 2],
    // ledge A, B, C
    [24, 119, 2, 2], [40, 118, 3, 2], [54, 120, 2, 2],
    [22, 110, 2, 2], [36, 109, 3, 2], [52, 111, 2, 2],
    [34, 99, 2, 2], [50, 99, 3, 2], [62, 101, 2, 2],
    // the ridge: one in the middle every dozen rows (stand on whichever side the wind is coming from)
    [41, 63, 3, 2], [41, 75, 3, 2], [41, 87, 3, 2],
    // the goat spur: one boulder two thirds of the way up; one in grandpa's camp
    [19, 52, 3, 2], [19, 34, 2, 2],
    // the shelf
    [34, 26, 2, 2], [46, 24, 3, 2], [58, 29, 2, 2], [66, 25, 2, 2], [38, 31, 3, 2],
    // the chimney
    [44, 12, 2, 2], [39, 7, 2, 2],
  ];
  function buildSummit1() {
    const K = grid(S1W, S1H, 'v');
    // the mountain face (switchbacks and foot) and the cliffs under the peak
    K.rect(6, 95, 76, S1H - 1, 'X');
    K.rect(24, 14, 76, 20, 'X');
    K.rect(28, 0, 56, 20, 'X');
    // the chimney: a gully up to the peak, wider at the top
    K.rect(37, 2, 47, 21, '.'); K.rect(35, 2, 49, 6, '.'); K.set(42, 1, '.');
    // the shelf under the top cliffs
    K.disc(50, 28, 22, 8, '.', (c, x, y) => y >= 21);
    for (const [x, y] of [[31, 30], [32, 31], [62, 33], [63, 33], [55, 22]]) K.set(x, y, ',');
    // the east ledge off the shelf (the cairn-builder's lamp at the top, 77,21): east along the shelf's edge,
    // then up a 2-wide strip of loose scree with the drop on both sides
    K.rect(70, 28, 78, 29, ',');
    K.rect(77, 21, 78, 27, ':');
    // the rope bridge over the notch
    K.rect(41, 36, 43, 61, '=');
    // the ridge (a free-standing arete) down to the switchbacks
    K.rect(39, 62, 45, 97, '.');
    // the saddle west to the goat spur, the spur (loose scree), grandpa's camp
    K.rect(22, 81, 38, 84, '.');
    K.rect(18, 40, 22, 84, ':');
    K.disc(15, 35, 9, 5.2, '.');
    K.rect(6, 29, 9, 34, 'X'); K.rect(6, 29, 14, 30, 'X');   // the lean-to (stacked flat stones)
    // the switchbacks: ledge C (top), B, A, joined by ramps; the picnic nook; the lookout balcony
    K.rect(12, 98, 70, 103, '.');
    K.rect(8, 99, 11, 102, '.'); K.rect(6, 97, 7, 104, 'v');
    K.rect(64, 104, 70, 108, '.');
    K.rect(12, 108, 70, 113, '.');
    K.rect(46, 105, 56, 106, '.'); K.rect(46, 107, 56, 107, '%');
    K.rect(12, 113, 18, 117, '.');
    K.rect(12, 117, 68, 122, '.');
    K.rect(54, 122, 60, 129, '.');
    // the foot: a snow basin, and the road in from the hills
    K.disc(40, 136, 28, 10, '.');
    K.rect(38, 145, 42, S1H - 2, '.');
    for (const [x, y] of [[28, 131], [29, 131], [50, 143], [51, 143], [44, 128]]) K.set(x, y, ',');
    for (const [x, y, w, h] of S1_ROCKS) K.rect(x, y, x + w - 1, y + h - 1, '^');
    // ---- Items v2 (docs/wiki/33-items-v2.md 4a, 4b; 2026-11-29) ----
    // Frozen falls (W.FROZENFALL, passable with the ice axe + crampons): a straight way up the face from ledge A to
    // ledge B to ledge C at x S1X.fallX (skipping two switchback ramps), and one up the cliff above the shelf to a
    // niche with the cairn-builder's tin (S1X.niche).
    for (const [y0, y1] of S1X.fallRows) for (let y = y0; y <= y1; y++) K.set(S1X.fallX, y, W.FROZENFALL);
    const N = S1X.niche; K.rect(N.x0, N.y0, N.x1, N.y1, '.'); for (let y = N.y1 + 1; y <= N.fallTo; y++) K.set(N.fallX, y, W.FROZENFALL);
    // the ice axe's crevice: a cleft two rows below the shelf's south edge, east of the top of the bridge
    K.rect(S1X.cleft.x0, S1X.cleft.y0, S1X.cleft.x1, S1X.cleft.y1, '.');
    // the pinnacle: a stack of rock out in the drop between the goat spur and the ridge, with a crevice (C: the drop,
    // but a vault can clear it) either side, 6 and 7 cells wide, so only a vault with the coil spring gets there
    const Pn = S1X.pinnacle;
    for (let y = Pn.y0; y <= Pn.y1; y++) { for (let x = 23; x <= 38; x++) K.set(x, y, 'C'); for (let x = Pn.x0; x <= Pn.x1; x++) K.set(x, y, '.'); }
    K.set(Pn.rock.x, Pn.rock.y, '^');
    return K.rows();
  }
  // Items v2 places on the summit road (fine cells): see buildSummit1
  const S1X = {
    fallX: 30, fallRows: [[114, 116], [104, 107]],
    niche: { x0: 60, x1: 64, y0: 15, y1: 16, fallX: 62, fallTo: 21, cache: { x: 61, y: 15 } },
    cleft: { x0: 52, x1: 55, y0: 36, y1: 38 }, axe: { x: 54, y: 38 },
    pinnacle: { x0: 29, x1: 31, y0: 68, y1: 70, rock: { x: 31, y: 68 }, cache: { x: 30, y: 69 } },
  };
  const S1_MAP = buildSummit1();
  // Points (fine cells). Catch points: where a fall puts you back (the foot of the stretch you fell from).
  const S1P = {
    bottom: { x: 40, y: S1H - 4 }, exitDown: { x: 40, y: S1H - 2 },
    top: { x: 42, y: 3 }, exitUp: { x: 42, y: 1 },
    sign: { x: 37, y: S1H - 5 },
    look: { x: 8, y: 100 },
    catchBridge: { x: 42, y: 66 }, catchRidge: { x: 42, y: 100 }, catchSpur: { x: 20, y: 83 },
    catchLedge: { x: 66, y: 28 }, lamp: { x: 77, y: 21 },
    camp: { crampons: { x: 12, y: 34 }, journal: { x: 17, y: 32 }, fire: { x: 15, y: 36 } },
  };
  // where a fall from (x, y) puts you: the goat spur (west), the bridge (above the ridge), else the ridge
  function catchPoint(x, y) {
    if (x < 27 && y < 95) return S1P.catchSpur;   // the goat spur and grandpa's camp (not the lookout below them)
    if (x >= 70 && y < 36) return S1P.catchLedge;   // the east ledge: back onto the shelf
    if (y < 62) return S1P.catchBridge;
    return S1P.catchRidge;
  }
  const CAIRN_COST = { 1: 150, 2: 300, 3: 450 };
  const CAIRN_AT = { 1: { x: 52, y: 130 }, 2: { x: 47, y: 34 }, 3: { x: 40, y: 4 } };
  const cairn = (n) => {
    const { x, y } = CAIRN_AT[n];
    return {
      kind: 'lamp', id: 'cairn' + n, x, y, name: 'a lamp cairn', glyph: 'i', color: '#6f7380', litColor: '#ffd27a',
      cost: CAIRN_COST[n], radius: 6, intensity: 1.5, flicker: 0.06,
      desc: 'Flat stones stacked round a little hollow, built a long time ago to hold a light.',
      prompt: () => 'An old cairn with a hollow for a light. Someone built it here so nobody would have to climb this in the dark.\n\nLight it with ' + CAIRN_COST[n] + ' fireflies?' + (G.zoneData('summit2').metNightjar ? '' : ' (If the dark takes you on the mountain, you\'ll wake up here.)'),
      litMsg: 'The fireflies settle into the cairn, and it burns on in the wind.',
      litText: () => (G.zoneData('summit2').metNightjar ? 'The cairn is burning, and the wind can\'t touch it.' : 'The cairn is burning. You could wake up here, if it came to that.'),
      // the respawn rule lives in summit1Respawn (after meeting the bird: the top of the road, not this cairn)
      onLit: () => { G.discover('n_cairn'); const r = summit1Respawn(); W.setRespawn(r.zone, r.x, r.y); console.log('[summit1] cairn', n, 'lit, respawn', r.x + ',' + r.y); },
    };
  };
  const rockAt = (rx, ry) => S1_ROCKS.find(([x, y]) => x === rx && y === ry);
  // a shade waits in the lee of a rock: side -1 = just west of it, +1 = just east
  const shadeAt = (id, rx, ry, side) => {
    const r = rockAt(rx, ry); if (!r) throw new Error('[summit1] no rock at ' + rx + ',' + ry + ' for ' + id);
    const x = side < 0 ? r[0] - 1 : r[0] + r[2], y = r[1];
    return { kind: 'enemy', enemy: 'summitshade', id, x, y, home: { x, y }, when: () => !dawn() };
  };
  const imp = (id, x, y) => ({ kind: 'enemy', enemy: 'rimeimp', id, x, y, when: () => !dawn() });
  const penny = (id, x, y, text) => ({ kind: 'pickup', id, x, y, item: 'penny', q: 1, name: 'a green penny', glyph: 'o', color: '#6fae7a', text });
  const S1_ENTS = [
    { kind: 'exit', id: 's1_down', x: S1P.exitDown.x, y: S1P.exitDown.y, to: 'hills', at: 'summit', glyph: '<', name: 'the road down', desc: 'Back down to the hills, where the air is warmer.' },
    { kind: 'exit', id: 's1_up', x: S1P.exitUp.x, y: S1P.exitUp.y, to: 'summit2', at: 'bottom', glyph: '>', name: 'the last stretch',
      desc: () => (dawn() && G.flag('endingFight') ? 'The top, where the nightjar is now a lot smaller than it was.' : 'The top of the mountain. Something up there is breathing slowly.') },
    cairn(1), cairn(2), cairn(3),
    { kind: 'sign', id: 's1_sign', x: S1P.sign.x, y: S1P.sign.y, name: 'a weathered sign',
      text: () => (dawn() ? 'THE SUMMIT ROAD\n\nSomeone has added, in fresh chalk: "It was worth it."'
        : 'THE SUMMIT ROAD\n\nMind the wind.\n\n(Below, scratched in by a different hand: "No refunds.")') },
    { kind: 'chest', id: 's1_picnic', x: 54, y: 105, name: 'a picnic basket', color: '#c89a5a', openColor: '#6a5a40',
      // chest values: 51-bosses-economy.md "Economy table" (trimmed 2026-11-28 from 9000 / 7200 / 7200 to about half
      // a minute of the summit's income each: the bot showed them covering the summit's whole kit)
      fireflies: 2000, items: [{ id: 'frozensandwich', q: 3 }],
      text: 'A picnic basket tucked behind the drift. Someone tried to have a picnic on top of the world, and the sandwiches have frozen solid. The note says "Too windy. Back next year."',
      onOpen: () => G.findSecret('summit_picnic') },
    { kind: 'pickup', id: 's1_ff_drift', x: 48, y: 105, name: 'fireflies', fireflies: 1500 },
    // the goggles show a crevice in the chimney wall (gear ability `reveal`)
    { kind: 'chest', id: 's1_crevice', x: 48, y: 15, secret: true, glyph: '▫', color: '#8a8ea0', openGlyph: '_', name: 'a crevice in the rock',
      fireflies: 2000, items: [{ id: 'healpotion', q: 1 }],
      revealText: 'Through the goggles, a dark crack in the gully wall turns out to go back a long way.',
      text: 'Wedged deep in the crack is a small tin with a G scratched on the lid. Inside, wrapped in a sock, are a healing potion and a fistful of fireflies.' },
    // grandpa's camp (end of the goat spur)
    { kind: 'pickup', id: 's1_crampons', x: S1P.camp.crampons.x, y: S1P.camp.crampons.y, item: 'crampons', q: 1, name: 'something on a strap', glyph: '*', color: '#9aa4b8',
      text: 'Under the lean-to, hanging from a peg, is a pair of iron crampons. There is a G scratched on the heel plate.',
      onTake: () => { G.discover('n_gcamp'); console.log('[summit1] took the crampons'); } },
    { kind: 'sign', id: 's1_journal', x: S1P.camp.journal.x, y: S1P.camp.journal.y, name: 'a tin box', glyph: '?', color: '#b8a070',
      desc: 'A flat tin box weighted down with a stone.',
      text: () => { G.discover('n_gcamp'); return 'A tin box with a notebook in it, in grandpa\'s handwriting. Most of the pages are about the weather. The last few aren\'t.\n\n"I got to the top. The thing is asleep, mostly. When it flies, its shadow puts every fire out, and I could not get it to come down until all four of the old fire bowls were going at once. Then it had to land, because it was too bright up there for it."\n\n"When its shadow put a fire out, it came right down low over the bowl to scoop up the coals, and a moment later it threw them at me. I knocked one back up into it with my stick, and it did not like that at all. One that missed me landed against a cold bowl and lit it, which was handy."\n\n"It called up moths as well, big pale ones, and they sat on the fire bowls until the fires went out. A flash of the jar burned them up."\n\n"It sang at me until my legs went heavy, and standing still in that song was the worst of it, so I kept walking about. A sniff of Mags\' smelling salts kept me on my feet. With all four fires going it couldn\'t keep the tune."\n\n"Then it put its head right down to see if I was asleep. I lay as still as I have ever lain, and it came so close I could see myself in its eye. Then it shut its eyes and began to snore. When I lifted my lamp to see it better, it opened its eyes at once. Other times it put its head down with its eyes shut and just listened, so I held my breath and didn\'t eat my sandwich."\n\n"Once it went looking for me with a light like the moon coming up, first from one side of the peak and then from the other. I sat behind a fire bowl until it had gone past. The next time, it looked at that fire bowl first."\n\n"I did not hit it. I sang to it, mostly in tune."'; } },
    { kind: 'thing', id: 's1_firepit', x: S1P.camp.fire.x, y: S1P.camp.fire.y, name: 'a cold fire pit', glyph: '░', color: '#6a6060', verb: null,
      desc: 'A ring of stones round old ash. Somebody sat here a long time ago and looked up at the peak.' },
    // finds (20-world.md "summit1 + summit2", "Finds")
    { kind: 'pickup', id: 's1_socks', x: 10, y: 32, item: 'grandpasocks', name: 'a pair of socks', glyph: 'u', color: '#9a9aa0',
      text: 'On a flat stone inside the lean-to, grandpa left a pair of socks to dry, and they froze into the shape of his feet.' },
    { kind: 'pickup', id: 's1_kite', x: 59, y: 140, item: 'kite', name: 'a kite', glyph: '◊', color: '#e07a5a',
      text: 'A paper kite is caught on the rock, with its tail wrapped round it twice.' },
    { kind: 'pickup', id: 's1_bobblehat', x: 9, y: 102, item: 'bobblehat', name: 'a woolly hat', glyph: 'n', color: '#5a8ad0',
      text: 'A blue bobble hat has blown into the corner of the ledge and frozen to the rock.' },
    { kind: 'sign', id: 's1_ledge_sign', x: 71, y: 30, name: 'scratches on a stone', glyph: '?', color: '#d9c8a0',
      desc: 'A flat stone with words scratched into it.',
      text: 'CAIRN WORK.\n\nMy lamp is on the peg at the end of the ledge, where I can see it from the shelf.\nKeep off the ledge when the wind is up. There\'s a drop on both sides.' },
    { kind: 'pickup', id: 's1_cairnlamp', x: S1P.lamp.x, y: S1P.lamp.y, item: 'cairnlamp', name: 'a lamp on a peg', glyph: 'i', color: '#ffd27a',
      light: { radius: 3, color: '#ffd27a', intensity: 1.1, flicker: 0.04 },
      text: 'The lamp hangs on an iron peg at the end of the ledge, still burning on the last few fireflies somebody left in it.',
      onTake: () => console.log('[summit1] took the cairn-builder\'s lamp') },
    // the summit's four wishing pennies (51-bosses-economy.md section 3; the `penny` item is the economy agent's,
    // in js/content/items-shared.js). Off the walked routes: the lookout's corner, behind the lean-to at grandpa's
    // camp, the end of the picnic nook, the top corner of the chimney.
    penny('s1_penny1', 8, 99, 'A green penny is frozen into the ice in the corner of the ledge. Somebody wished on the view.'),
    penny('s1_penny2', 8, 37, 'Under a flat stone behind the lean-to there is a green penny. Grandpa must have wished on it.'),
    penny('s1_penny3', 56, 106, 'A green penny lies in the snow at the end of the nook, where the wind can\'t reach it.'),
    penny('s1_penny4', 48, 5, 'A green penny is wedged in a crack at the top of the gully.'),
    // daylight only: grandpa's carving by the top of the chimney
    { kind: 'sign', id: 's1_carving', x: 38, y: 3, name: 'words in the rock', glyph: '?', color: '#d9c8a0',
      when: () => dawn() && G.sky.sunUp(),   // daylight only (built on entry)
      desc: 'Letters cut into the cliff. You could never have read them in the dark.',
      text: () => { G.findSecret('day_grandpa'); return 'Cut into the rock, worn soft by the wind, in handwriting you know:\n\n"CAME UP TO HAVE A WORD WITH THE BIRD.\nIT WAS ASLEEP. DID NOT HAVE THE HEART.\nSOMEBODY BRAVER, PLEASE.\n- G."\n\nUnderneath, much smaller: "P.S. bring a jar."'; } },
    // Items v2 finds (docs/wiki/33-items-v2.md 4a, 4b): the ice axe in the cleft below the shelf (its head catches your
    // light from the bridge); the cairn-builder's tin up the frozen fall above the shelf (ice axe + crampons); the tin
    // on the pinnacle between the goat spur and the ridge (a vault with the coil spring)
    { kind: 'pickup', id: 's1_iceaxe', x: S1X.axe.x, y: S1X.axe.y, item: 'iceaxe', name: 'something in a crack', glyph: '†', color: '#b8c8d8',
      light: { radius: 1.5, color: '#cfe0f0', intensity: 0.45, flicker: 0.04 },
      text: 'Wedged in a crack below the shelf is an ice axe, with its pick frozen into the rock. It takes a good tug to get it out.',
      onTake: () => console.log('[summit1] took the ice axe') },
    { kind: 'chest', id: 's1_niche', x: S1X.niche.cache.x, y: S1X.niche.cache.y, name: 'a tin in a niche', color: '#a8a8a0',
      fireflies: 2500, items: [{ id: 'healpotion', q: 1 }],
      text: 'At the top of the frozen fall there\'s a niche in the cliff, and in it a square tin with a cairn scratched on the lid: the cairn-builder\'s spare fireflies, for topping up the cairns, and a healing potion.',
      onOpen: () => console.log('[summit1] opened the cairn-builder\'s tin up the frozen fall') },
    { kind: 'chest', id: 's1_pinnacle', x: S1X.pinnacle.cache.x, y: S1X.pinnacle.cache.y, name: 'a tin under a stone', color: '#a8a8a0',
      fireflies: 3000, items: [{ id: 'frozensandwich', q: 2 }],
      text: 'Somebody got out onto this pinnacle once. Under a flat stone on top there\'s a tin with fireflies in it, two frozen sandwiches and a note in grandpa\'s writing: "Goats can\'t do this. -G."',
      onOpen: () => console.log('[summit1] opened the tin on the pinnacle') },
    // creatures (the night's creatures are gone in daylight: shades fade, imps melt)
    imp('s1_imp1', 30, 130), imp('s1_imp2', 52, 137),
    imp('s1_imp3', 30, 121), imp('s1_imp4', 28, 112), imp('s1_imp5', 60, 110),
    imp('s1_imp6', 52, 33), imp('s1_imp7', 64, 30), imp('s1_imp8', 30, 28),
    shadeAt('s1_shade1', 40, 118, 1), shadeAt('s1_shade2', 36, 109, -1), shadeAt('s1_shade3', 50, 99, 1),
    shadeAt('s1_shade4', 34, 26, 1), shadeAt('s1_shade5', 58, 29, -1), shadeAt('s1_shade6', 44, 12, 1),
  ];
  checkPlaced('summit1', S1_MAP, S1_ENTS, ROCKY);
  // Throws on load if an entity stands on a solid cell (or the void): positions are hand-placed.
  function checkPlaced(zid, map, ents, legend) {
    for (const s of ents) {
      if (s.secret) continue;   // secrets may sit in a wall cell (32-gear.md)
      const ch = (map[s.y] || '')[s.x];
      const L = legend[ch];
      const solid = ch == null || ch === 'v' || ch === 'X' || ch === '^' || (L && L.tile === ' ');
      if (solid) throw new Error('[' + zid + '] entity ' + (s.id || s.kind) + ' at ' + s.x + ',' + s.y + ' is on "' + ch + '"');
    }
  }
  const CAIRNS = [1, 2, 3].map((n) => ({ id: 'cairn' + n, at: CAIRN_AT[n] }));
  // Once you have reached the peak and woken the bird (`metNightjar`), the top of the road, one step from the
  // peak: a cold playtester who died in phase 2 was sent back to the foot (no cairn lit) and had the whole climb
  // to do again for every attempt. Before that, the highest lit cairn, else the bottom of the road.
  function summit1Respawn() {
    if (G.zoneData('summit2').metNightjar) return { zone: 'summit1', x: S1P.top.x, y: S1P.top.y };
    const lit = G.zoneData('summit1').lit || {};
    for (let i = CAIRNS.length - 1; i >= 0; i--) if (lit[CAIRNS[i].id]) return { zone: 'summit1', x: CAIRNS[i].at.x, y: CAIRNS[i].at.y + 1 };
    return { zone: 'summit1', x: S1P.bottom.x, y: S1P.bottom.y };
  }

  // ---- the wind ----
  // Gusts come from the east (+1) or the west (-1). You are sheltered if the cell on the windy side of
  // you is a cliff, a big rock or a solid thing (an unlit cairn, a sign, a basket; lit lamps are walk-through). Unsheltered: the lantern
  // gutters once per gust, and every GUST.push s you are shoved a cell downwind (not with `grip`).
  // A shove into the drop is a fall (FALL).
  const GUST = { calm: [6, 9], first: [3, 5], warn: 1.6, gust: 3.0, out: 6, push: 0.15, slow: 0.75 };
  const FALL = { frac: 0.4 };
  function sheltered(z, from) {
    const x = z.player.x + from, y = z.player.y;
    if (!z.inside(x, y)) return false;
    if (z.tileAt(x, y).shelter) return true;
    return !!z.entityAt(x, y, (e) => e.solid && e.kind !== 'enemy');
  }
  function windStreaks(z, from, n, slow) {
    for (let k = 0; k < n; k++) {
      const y = z.player.y + G.irand(-W.S(9), W.S(9));
      if (y < 0 || y >= z.h) continue;
      let x = G.clamp(z.player.x + from * G.irand(W.S(16), W.S(22)), 0, z.w - 1);
      while (x !== z.player.x && z.opaqueAt(x, y) && z.tileSolid(x, y)) x -= from;
      z.projectile({ x, y, dx: -from, dy: 0, speed: slow ? 22 : 38, range: 44,
        glyph: slow ? '-' : G.pick(['~', '-', '~']), color: slow ? '#5d6a86' : '#a9bde0', fromPlayer: false, damage: 0, name: 'the wind',
        onHit: () => true });
    }
  }
  // Move the player up to n cells along (dx, dy), stopping at anything solid. A step into the drop is a
  // fall (summit1). Returns the number of cells moved.
  function shovePlayer(z, dx, dy, n) {
    let moved = 0;
    for (let k = 0; k < n; k++) {
      const nx = z.player.x + dx, ny = z.player.y + dy;
      if (!z.inside(nx, ny)) break;
      if (z.tileAt(nx, ny).drop && z.id === 'summit1') { fall(z); return moved; }
      if (z.blocked(nx, ny)) break;
      W.teleport(nx, ny); moved++;
    }
    return moved;
  }
  // A creature's shove (H10 W.knock: n scale-1 cells, x G.knockScale(), so brass stops it). On the summit road a shove
  // stopped by the drop is a fall. Returns the cells moved.
  function knockToward(z, dx, dy, n) {
    const r = W.knock(dx, dy, n);
    if (z.id === 'summit1' && W.zone === z && r.stop && r.stop.tile && r.stop.tile.drop && G.knockScale() > 0) { fall(z); return r.moved; }
    return r.moved;
  }
  function fall(z) {
    const from = { x: z.player.x, y: z.player.y }, c = catchPoint(from.x, from.y);
    G.addCount('summitFalls');
    console.log('[summit1] fall from', from.x + ',' + from.y, '-> caught at', c.x + ',' + c.y);
    const n = Math.ceil(G.stats().maxHp * FALL.frac);
    W.log('The wind takes your feet out from under you and you go over the edge. You land in deep snow a long way down, and climb back up, bruised all over.', 'c-bad');
    const p = nearestFree(z, c.x, c.y, () => false);
    if (p) W.teleport(p.x, p.y);
    if (z.wind) { z.wind.blew = true; z.wind.fell = true; }   // no more shoving for the rest of this gust
    W.hurtPlayer(n, 'the fall');
  }
  function windFrame(z, dt) {
    const w = z.wind || (z.wind = { st: 'calm', t: G.rand(GUST.first[0], GUST.first[1]), len: 99, from: 1, acc: 0, n: 0 });
    w.t -= dt;
    // windsense (the weathercock): the warning starts W.WINDSENSE s sooner (the calm ends that much earlier, so the
    // gusts keep their rhythm; you just know sooner)
    const sense = G.hasAbility('windsense') ? W.WINDSENSE : 0;
    if (w.st === 'calm' && w.t <= sense) {
      w.st = 'warn'; w.t = GUST.warn + Math.max(0, w.t); w.from = Math.random() < 0.5 ? 1 : -1;
      W.log((sense ? 'You feel the wind turning before it comes. It\'s going to come from the ' : 'The wind is picking up. It\'s coming from the ') + (w.from > 0 ? 'east (right)' : 'west (left)') + '.', 'c-acc');
      if (sense) { G.addCount('summitWindsense'); console.log('[summit1] windsense: warning', w.t.toFixed(2), 's ahead of the gust'); }
      if (G.count('summitGusts') >= 1) G.discover('n_wind');
    } else if (w.st === 'warn') {
      w.acc += dt * 6; while (w.acc >= 1) { w.acc -= 1; windStreaks(z, w.from, 1, true); }
      if (w.t <= 0) {
        w.st = 'gust'; w.t = GUST.gust; w.hitT = 0; w.blew = false; w.fell = false; w.safeSaid = false; w.pushT = 0; w.pushed = 0; w.n++;
        G.addCount('summitGusts');
        launchImps(z, w.from);
      }
    } else if (w.st === 'gust') {
      w.acc += dt * 18; while (w.acc >= 1) { w.acc -= 1; windStreaks(z, w.from, 1, false); }
      if (z.dying) return;
      w.exposed = false;
      if (sheltered(z, w.from)) {
        w.hitT = 0;
        if (!w.safeSaid && !w.blew) { w.safeSaid = true; W.log('You press up against the rock, and the wind howls past.', 'c-good'); }
      } else {
        w.hitT += dt;
        w.exposed = w.hitT > 0.25 && !G.hasAbility('grip');
        if (!w.blew && w.hitT > 0.25) {
          w.blew = true;
          W.modLight(1 - (W.BASE_LIGHT + (G.stats().light || 0)), GUST.out);
          W.hurtPlayer(4, 'the wind');
          G.addCount('summitBlownOut');
          W.log('The gust tears at your lantern, and it gutters down to a coal.', 'c-bad');
          console.log('[summit1] blown out at', z.player.x + ',' + z.player.y);
        }
        if (w.hitT > 0.25 && !G.hasAbility('grip') && !w.fell) {
          w.pushT += dt;
          while (w.pushT >= GUST.push && !z.dying) {
            w.pushT -= GUST.push;
            // the umbrella catches the wind (`brolly`'s drawback, docs/wiki/33-items-v2.md 3): the first shove of a gust
            // takes you a cell further
            const extra = !w.pushed && G.hasAbility('brolly') ? 1 : 0;
            if (extra) { G.addCount('summitBrollyShoved'); W.logOnce('brollywind', 'The wind gets under the umbrella and drags you along with it.', 'c-bad'); }
            const n = shovePlayer(z, -w.from, 0, 1 + extra);
            if (n && !w.pushed++) W.log('The wind shoves you ' + (w.from > 0 ? 'west' : 'east') + '. You can\'t stand up straight in it.', 'c-bad');
            if (W.zone !== z || !n) break;
          }
        } else if (w.hitT > 0.25 && G.hasAbility('grip')) W.logOnce('grip', 'The crampons bite into the snow, and the wind can\'t move your feet.', 'c-good');
      }
      if (w.t <= 0) { w.exposed = false; w.st = 'calm'; w.t = w.len = G.rand(GUST.calm[0], GUST.calm[1]); if (w.blew) W.log('The wind drops, and your lantern takes a moment to recover.', 'muted'); }
    }
  }
  // Slow going (a `stats` listener): the rope bridge and the loose scree on the goat spur (the tile you stand
  // on), and a gust that has caught you in the open (you can hardly move in it, so you can't walk out of it or
  // step back against the shove: the shelter has to be reached during the warning). `grip` (the crampons) stops
  // the gust slow-down (w.exposed is never set with it), not the slow tiles.
  G.on('stats', (st) => {
    const z = W.zone; if (!z || z.id !== 'summit1' || !z.player || dawn()) return;
    const t = z.inside(z.player.x, z.player.y) && z.tileAt(z.player.x, z.player.y);
    // `sure` (the hobnails): loose scree doesn't slow you (the goat spur, the east ledge); the rope bridge sways, so it still does
    if (t && t.slow && !(t.loose && G.hasAbility('sure'))) st.speed = (st.speed || 1) - t.slow;
    if (z.wind && z.wind.st === 'gust' && z.wind.exposed) st.speed = (st.speed || 1) - GUST.slow;
    if (st.speed < 0.2) st.speed = 0.2;   // the engine reads a speed of 0 as 1
  });

  G.registerZone({
    id: 'summit1', name: 'the summit road', scale: 2, music: 'summit', ambient: 0.12, ambientColor: '#7f8cc4',
    map: S1_MAP, legend: ROCKY, entities: S1_ENTS,
    spawn: { x: S1P.bottom.x, y: S1P.bottom.y },
    entries: { bottom: { x: S1P.bottom.x, y: S1P.bottom.y }, top: { x: S1P.top.x, y: S1P.top.y } },
    // on the world map once you know where it is (heardIf), so you can see it lies east of the hills; you
    // can travel here only after walking up once (owner couldn't find the way after the telescope)
    travel: { name: 'the summit road', x: 52, y: 13, at: 'bottom', links: ['hills'], heardIf: () => !!G.flag('summitOpen') },
    onEnter(z) {
      G.discover('n_summit1');
      G.setFlag('summitClimbed');   // the moth restocks honeycake for anyone who has been up here
      // a save from the old scale-1 road keeps an old position (or the engine already moved it to the spawn): start
      // by the highest lit cairn, or at the foot (`oldMap` is set at load, below)
      if (z.data.oldMap) {
        const r = summit1Respawn(); console.log('[summit1] old (scale-1) save at', z.player.x + ',' + z.player.y, '->', r.x + ',' + r.y); W.teleport(r.x, r.y);
        delete z.data.oldMap;
      }
      const r = summit1Respawn(); W.setRespawn(r.zone, r.x, r.y);
      z.look = 0;
      if (dawn()) W.log('The wind has dropped, and the road is easy now.', 'muted');
      console.log('[summit1] enter at', z.player.x + ',' + z.player.y, 'respawn', r.x + ',' + r.y, 'grip', G.hasAbility('grip'));
    },
    onFrame(z, dt) {
      if (!dawn()) windFrame(z, dt);
      // the lookout ledge: stand there a few seconds
      if (z.player.x === S1P.look.x && z.player.y === S1P.look.y) {
        z.look += dt;
        if (z.look > 3 && !z.lookDone) {
          z.lookDone = true;
          const lamps = G.count('lamps');
          const text = dawn()
            ? 'You look down. The whole valley is green and gold and full of chimney smoke. Hollowmere is waking up. Somebody down there is shaking out a rug.'
            : 'You look down. The valley is dark from one end to the other, except for ' + (lamps > 0 ? lamps + ' little ' + G.pl(lamps, 'light', 'lights') : 'one little light') + ', far below.\n\n' + (lamps > 0 ? 'Those are your lamps.' : 'It might be your own jar, reflected in a puddle.');
          G.findSecret('summit_view');
          G.ui.dialog([{ who: 'the ledge', text }]);
        }
      } else z.look = 0;
    },
  });

  // ======================================================================
  // summit2: the Nightjar (87 x 30, scale 2: fits the 89 x 31 view)
  // ======================================================================
  // Sprites (41 wide). In every pose the anchor (the entity's x, y) is the beak, where the swallowed sun
  // leaks out. 'o' cells are the eyes. `lean` (eyes open, peering) and `doze` (eyes shut) are the phase 2
  // lean, one shape with two faces.
  const LEAN = (eyes) => [
    "  _.--~~~-._  .-~~~~~~~~~-.  _.-~~~--._  ",
    ".' *  .   . \\/  .  * *  .  \\/ .   .  * '.",
    "/  .   *  .  '. *  . .  * .'  .  *   .  \\",
    "\\ * .  .--~~~-._'.  .  .'_.-~~~--.  . * /",
    " '-._.'         '-.   .-'         '._.-' ",
    "                  /   \\                  ",
    "                 (" + eyes + " v " + eyes + ")                 ",
    "                   \\_/                   ",
  ];
  const POSE = {
    sleep: [
      "                _.-----._                ",
      "            _.-'         '-._            ",
      "  _.--~~~-._/  .'(-) (-)'.  \\_.-~~~--._  ",
      ".' *  .   . \\  :    v    :  / .   .  * '.",
      "/  .   *  .  '. '. ,:, .' .'  .  *   .  \\",
      "\\ * .  .--~~~-._'-.___.-'_.-~~~--.  . * /",
      " '-._.'         '-.|||.-'         '._.-' ",
      "                 _/|||\\_                 ",
    ],
    stand: [
      "                _.-----._                ",
      "            _.-'         '-._            ",
      "  _.--~~~-._/  .'(o) (o)'.  \\_.-~~~--._  ",
      ".' *  .   . \\  :    v    :  / .   .  * '.",
      "/  .   *  .  '. '. ,:, .' .'  .  *   .  \\",
      "\\ * .  .--~~~-._'-.___.-'_.-~~~--.  . * /",
      " '-._.'         '-.|||.-'         '._.-' ",
      "                 _/|||\\_                 ",
    ],
    sing: [
      "                _.-----._                ",
      "            _.-'         '-._            ",
      "  _.--~~~-._/  .'(-) (-)'.  \\_.-~~~--._  ",
      ".' *  .   . \\  :   /O\\   :  / .   .  * '.",
      "/  .   *  .  '. '. \\_/ .' .'  .  *   .  \\",
      "\\ * .  .--~~~-._'-.___.-'_.-~~~--.  . * /",
      " '-._.'         '-.|||.-'         '._.-' ",
      "                 _/|||\\_                 ",
    ],
    lean: LEAN('o'), doze: LEAN('-'),
    // the listen (52 4.6): the head down with its eyes squeezed shut, drawn pale (nightjarColor), the song stopped
    listen: LEAN('='),
    // the searching verse's lead-in after you hid (it remembers where): its eyes turned to the west or the east
    lookW: [
      "                _.-----._                ",
      "            _.-'         '-._            ",
      "  _.--~~~-._/  .(o) (o)''.  \\_.-~~~--._  ",
      ".' *  .   . \\  :    v    :  / .   .  * '.",
      "/  .   *  .  '. '. ,:, .' .'  .  *   .  \\",
      "\\ * .  .--~~~-._'-.___.-'_.-~~~--.  . * /",
      " '-._.'         '-.|||.-'         '._.-' ",
      "                 _/|||\\_                 ",
    ],
    lookE: [
      "                _.-----._                ",
      "            _.-'         '-._            ",
      "  _.--~~~-._/  .''(o) (o).  \\_.-~~~--._  ",
      ".' *  .   . \\  :    v    :  / .   .  * '.",
      "/  .   *  .  '. '. ,:, .' .'  .  *   .  \\",
      "\\ * .  .--~~~-._'-.___.-'_.-~~~--.  . * /",
      " '-._.'         '-.|||.-'         '._.-' ",
      "                 _/|||\\_                 ",
    ],
    // landed, about to peck: eyes narrowed, the beak drawn back
    peck: [
      "                _.-----._                ",
      "            _.-'         '-._            ",
      "  _.--~~~-._/  .'(>) (<)'.  \\_.-~~~--._  ",
      ".' *  .   . \\  :   (v)   :  / .   .  * '.",
      "/  .   *  .  '. '. ,:, .' .'  .  *   .  \\",
      "\\ * .  .--~~~-._'-.___.-'_.-~~~--.  . * /",
      " '-._.'         '-.|||.-'         '._.-' ",
      "                 _/|||\\_                 ",
    ],
    // low over a brazier it has just put out, scooping up the embers (25 x 4, solid: blows land)
    dip: [
      "  _.-~~~-.__ __.-~~~-._  ",
      ".'  *   .  (v)  .   *  '.",
      "'-._   .  '.:.'  .   _.-'",
      "    '--.___\\_/___.--'    ",
    ],
    // seen from below, high up: a wide shadow (49 x 7, outline closed so the shadow is solid)
    fly: [
      "                  _.-----------._                  ",
      "  ____.----~~~~--./  o     o  \\.--~~~~----.____  ",
      " \\     *     .   '.     v     .'   .     *     / ",
      "  '-._    .    *  '.  ': :'  .'  *    .    _.-'  ",
      "      '--._   .    '. ':':' .'    .   _.--'      ",
      "           '--.___. '.\\ | /.' .___.--'           ",
      "                  '--._\\_/_.--'                  ",
    ],
  };
  // anchor = the beak ('v', or the open mouth 'O' when singing)
  const anchorOf = (lines) => {
    for (let j = 0; j < lines.length; j++) { const i = lines[j].indexOf('v'); if (i >= 0 && lines[j][i - 1] !== '\\') return { x: i, y: j }; }
    for (let j = 0; j < lines.length; j++) { const i = lines[j].indexOf('O'); if (i >= 0) return { x: i, y: j }; }
    throw new Error('[summit] pose without a beak');
  };
  // landed, one wing raised to sweep (the pose that goes with the wing's squares): that wing's outer half, past the
  // chest strip (T.chest), has its feathers drawn standing up ('/' or '\'). Only '.' and '*' change, so the silhouette
  // (and the footprint) is the stand pose's.
  const raiseWing = (side) => {
    const ax = anchorOf(POSE.stand).x;
    return POSE.stand.map((row) => row.split('').map((c, i) => ((side < 0 ? i < ax - 8 : i > ax + 8) && (c === '.' || c === '*') ? (side < 0 ? '\\' : '/') : c)).join(''));
  };
  POSE.wingL = raiseWing(-1); POSE.wingR = raiseWing(1);
  const ANCHOR = {};
  for (const k in POSE) ANCHOR[k] = anchorOf(POSE[k]);
  // the face row of the lean poses: the eyes ('o', '-' or '*') sit on it, two columns each side of the beak
  const FACE = { row: ANCHOR.lean.y, eyes: [-2, 2] };

  // Fight tuning (scale-1 units unless noted; W.S() converts). Total hp HP: phase 1 (the shadow) takes it to
  // P2_HP, phase 2 (the song) to 0. Attack damage is raw (defence is taken off): `DMG`.
  const HP = 3000, P2_HP = 1500;
  const SWALLOWED_FF = 10000;   // fireflies it swallowed over the years, into your jar as it swallows you
  const T = {
    brazierCost: 250,          // fireflies to relight a brazier (the jar is the fuel); W.lampCost applies `lampsale`
    flySpeed: 3.0,             // columns per second (rows count double), heading for a lit brazier
    huntSpeed: 2.6,            // the same, following you when it has no brazier to go for
    speedUp: 0.35,             // flySpeed and huntSpeed gained at each takeoff
    snuffTime: 2.2,            // seconds the shadow must cover a lit brazier to put it out
    snuffMin: 1.4, snuffDown: 0.25,   // ... shortened by snuffDown at each takeoff, to snuffMin
    snuffRest: 2.4,            // seconds it wheels back toward the middle after putting a brazier out
    repelRest: 2.0,            // seconds it wheels away after a flash knocks it off a fire
    repelCooldown: 6,          // seconds after a repel during which a flash does nothing to it
    repelBurn: 60,             // a repel singes it (phase 1's second damage route) ...
    repelWary: 0.7,            // ... x this for every earlier repel since it last landed (60, 42, 29, 21...): it gets
                               // wary of the flash, so flashing it off one fire forever can't win phase 1
    sourTime: 12,              // seconds it keeps off a fire it was flashed off (it hunts you if no other fire burns)
    chill: 0.035,              // fraction of max hp per second while standing in the shadow
    featherEvery: 3.4, featherTell: 1.0,
    stoopEvery: 5.0, stoopTell: 0.9,   // with no fire to go for it stoops at you along a lane
    // no brazier lit for coldAfter s: a drain (fraction of max hp / s) that keeps growing to coldMax, which is more
    // than mend and food can keep up with on the summit's income: brute force in the dark dies instead of stalling
    coldAfter: 6, coldBase: 0.01, coldGrow: 0.005, coldMax: 0.25,
    landedTimes: [14, 12, 10], // seconds on the ground: the first landing, the second, every later one
    // wingReach was 5 (10 fine cells out from the body): a cold playtester found the sweeps "effectively undodgeable";
    // at 4 the way out is 8 cells sideways or 5 rows, and the zone stops short of the far half (landedFrame)
    // owner (2026-11-28): the wing was 'so big you can't escape it once it starts if you're whacking it in
    // the first phase'. From hard against its body, 8 fine cells in 1.0 s left no margin after reacting.
    // Now 6 cells in 1.3 s: stepping out always works if you move when it raises the wing.
    // Cold playtest 2026-11-29 (after the behaviour rebuild): from the pockets under the wings the sweep still covered
    // half the peak and the beak box was 7 wide, so neither was escaped. Now the attack is picked by where you stand:
    // within `chest` (scale-1) columns of the beak the beak strikes a 5-wide lane down (or up) your column; further out
    // the wing on your side sweeps wingReach round its outer half and never the chest strip (landedFrame).
    landedAttackEvery: 1.9, wingReach: 3, wingTell: 1.3, beakTell: 0.9, chest: 4,   // pace 2.4 until 2026-11-29 (the answer bot at 0.45 s lost 19-54% hp, under the 40-80% band). wingTell stays 1.3: from the cells against the wing tip the way out is 6 steps (0.71 s at a human 0.118 s a step), so 1.1 left a 0.45 s player no time (review)
    landedMul: 1.5,            // blows on the landed body (nightjarDamaged)
    wingShove: 3, beakDown: 1.0, beakAfter: 0.8,   // a wing hit flings you wingShove (scale-1) cells outward; the beak knocks you flat
    shove: 3,                  // cells (scale 1) the takeoff wingbeat shoves you
    verseTime: 8, leanWarn: 1.2, peerTime: 2.2, dozeTime: 3.5, snapTell: 0.45, rearTell: 0.9,
    verseDark: 1,              // your light radius shrinks by this much a verse (never below 1)
    // The lullaby (52-enemy-behaviour.md 4.6): from verse drowsyFrom the song fills the engine's `drowsy` meter by
    // `lullaby` a second while you stand still (attacking counts as still); moving drains it (engine, 10/s). Each note
    // shade within humRange (scale-1) adds `hum` a second. At 100 you nod off (engine: down 2.5 s) and it snaps.
    drowsyFrom: 2, lullaby: 8, hum: 4, humRange: 6,
    // notes of night: slow bolts out of the beak at you (scale-1 cells/s), in a fan; a miss lies on the floor as a
    // patch of night (dark -1 while you stand in it) for notePatch s; in every even verse the first two that miss get up
    // as note shades instead (at most 4 alive)
    noteEvery: 2.6, noteMin: 1.6, noteDown: 0.15, noteSpeed: 5, notePatch: 4,
    // the listen (every second lean): eyes shut, head cocked, the song stops; a blow, eating, a flash or a spell
    // makes it snap; silence for listenTime s and it dozes as after a peer
    listenTime: 2.2,
    // Phase 1, stolen fire. When its shadow puts a brazier out it dips low over it for dipTime s to scoop up the
    // embers (solid then: blows land, at most dipCap a dip), then emberDelay s after the dip it flares and flings
    // emberCount embers at you emberGap s apart (bolts, emberSpeed scale-1 cells/s, reflectable). A missed ember burns
    // on the floor for fireTime s, or relights a cold brazier it lands against.
    dipTime: 1.0, dipCap: 150, emberDelay: 1.2, emberGap: 0.3, emberCount: 3, emberSpeed: 6, emberRange: 18, fireTime: 3,
    // moths (summoner adds): every mothEvery s aloft it churrs and mothCount moths come up over the rim (at most
    // mothMax alive). They fly to the nearest lit brazier within mothReach (scale-1), else at your lantern; `smother`
    // moths sitting on one lit brazier for smotherTime s put it out. A moth beside you bites every mothBite s.
    mothEvery: 9, mothFirst: 5, mothCount: 3, mothMax: 9, mothSpeed: 4, mothReach: 20, smother: 3, smotherTime: 1.0, mothBite: 1.4,
    // from verse deepAfter+1 the night itself hurts: deep x (verse - deepAfter) of max hp per second while it sings.
    // By verse 9 that is more than mend can heal (~61 hp per 4 s), so the song can't be waited out or out-healed;
    // a plan that works ends by verse 5-6 (bots: 50-pilot-redesign.md "summit")
    deepAfter: 5, deep: 0.03,
    leanCap: 360,              // face damage per doze before it jerks its head away
    falter: 100,               // damage when a verse ends with all four braziers burning (it loses the tune)
    // the searching verse (after every even verse): a curtain of moonlight `searchWidth` columns thick sweeps the
    // whole peak from one side, then from the other (scale-1 units; W.S() converts). Anything solid on the peak
    // (a boulder, a brazier) shades the `searchShade` cells behind it in its row. Caught in the light: a snap.
    // searchTell: seconds from the line naming the side to the light reaching the first floor column (was 1.2; a cold
    // playtester "didn't know where to hide from the moonlight" in time)
    searchSpeed: 6, searchWidth: 3, searchShade: 3, searchTell: 2.0, searchTurn: 1.0,
  };
  // T5 bands (52-enemy-behaviour.md 2a: chip 18, bite 27, heavy 48, punish 68): embers bite + burn, the stoop, wing
  // and rear heavy, the landing, beak and snap punish; feathers and notes as built (above their bands)
  const DMG = { feather: 34, stoop: 48, landing: 68, wing: 48, beak: 68, takeoff: 8, note: 32, snap: 68, rear: 48, leanDown: 30,
    ember: 27, emberBack: 40, fire: 9, moth: 18 };
  // Before the telescope reveal (no `summitOpen`) the peak is the dark peak (fight state 'dark'): the bird
  // can't be seen, woken or hurt, the braziers won't take fire, and once you walk up (row <= WAKE_Y) it
  // breathes on you every DARK.every s for a growing share of your max hp (frac), so anyone dies in
  // about four breaths whatever their kit. The reveal is what makes the fight possible: no sequence break.
  // Owner's rule (docs/wiki/50-pilot-redesign.md "Gates"): open ways, deadly until you are ready.
  const DARK = { first: 1.6, every: 3.2, warn: 1.2, frac: [0.3, 0.45, 0.65, 1] };
  const S2W = 87, S2H = 30;
  const PERCH = { x: 43, y: 6 };      // beak when standing on the north rim (pose stand/sing/sleep)
  const LAND_AT = { x: 43, y: 15 };   // beak when landed in the middle (pose stand)
  const LEAN_AT = { x: 43, y: 14 };   // beak when leaning down from the perch (lean poses)
  const S2_ARRIVE = { x: 43, y: 26 }, S2_EXIT = { x: 43, y: 28 };
  const WAKE_Y = S2_ARRIVE.y - 2;     // walk up to this row and the bird wakes (or, on the dark peak, breathes)
  // Placed just clear of the bird's poses (x 23-63), not at the rim: a cold playtester found relighting four
  // corner braziers every landing a slog ("a lot of repeated corner-to-corner braziers"). West to east is 46
  // columns (was 66), and the two south ones are near the middle, where they also shade you from the searching
  // verse's moonlight.
  const BRAZIERS = [{ id: 'braz_nw', x: 19, y: 8 }, { id: 'braz_ne', x: 67, y: 8 }, { id: 'braz_sw', x: 21, y: 22 }, { id: 'braz_se', x: 65, y: 22 }];

  G.registerEnemy({
    id: 'nightjar', name: 'Nightjar', glyph: 'v', color: '#6d63b8', hp: HP, atk: 0, def: 0, speed: 1,
    boss: true, unique: false, sight: 0, ai: () => {},   // engagement is managed by the fight (fightFrame)
    onFlash: () => {},   // the 'flash' listener below says what a flash did to it (it is never just dazed)
    desc: 'A bird made of night, with the stars still in it. The sun is somewhere inside it.',
  });

  // ---- the night moths (phase 1 adds, 52-enemy-behaviour.md 4.6): a flier (H8) that goes for the nearest lit
  // brazier within T.mothReach (scale-1) and sits on it with the others (three smother it: smotherFrame), else at your
  // lantern (a bite, and your light dims). Hittable (`grounded`, solid) only while it sits on a fire or on you; a
  // flash kills every moth it reaches; one blow kills one. Its own movement: it flies over boulders and the rim.
  G.registerEnemy({ id: 'nightmoth', name: 'a night moth', glyph: 'x', color: '#e8dcc0', hp: 6, atk: DMG.moth, def: 0, speed: 1, sight: 0,
    flies: true, unique: false, ai: mothAI,
    onFlash: (e) => { W.damageEnemy(e, e.hp, { src: 'flash', pierce: true }); },
    deathText: 'The moth drops out of the air.',
    desc: 'A pale moth the size of your hand, with dust on its wings. It wants the nearest fire.' });
  function mothLift(m) { m.on = null; m.grounded = false; m.solid = false; m.pickT = 0; }
  function mothTarget(m, z) {
    let best = null, bd = W.S(T.mothReach);
    for (const b of braziersOf(z)) {
      if (!b.isLit) continue;
      const d = Math.abs(b.x - m.x) + Math.abs(b.y - m.y);
      if (d <= bd) { bd = d; best = b; }
    }
    return best;
  }
  // a free cell beside the brazier for this moth (none taken by another moth, you, or anything solid)
  function mothSlot(z, b, m) {
    let best = null, bd = 1e9;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = b.x + dx, y = b.y + dy;
      if (!z.inside(x, y) || z.tileSolid(x, y) || (x === z.player.x && y === z.player.y)) continue;
      if (z.entities.some((o) => o !== m && !o.dead && o.x === x && o.y === y && (o.solid || o.enemy === 'nightmoth'))) continue;
      const d = Math.abs(x - m.x) + Math.abs(y - m.y);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    return best;
  }
  function mothAI(e, z, dt) {
    const f = z.fight; if (!f) return;
    const p = z.player;
    e.flapT = (e.flapT || 0) + dt;
    e.glyph = Math.floor(e.flapT / 0.15) % 2 ? '×' : 'x';
    if (e.fx == null) { e.fx = e.x; e.fy = e.y; }
    // sitting on a fire: stay until it goes out
    if (e.on) {
      const b = z.find(e.on);
      if (b && b.isLit) return;
      mothLift(e);
    }
    e.pickT = (e.pickT || 0) - dt;
    if (e.pickT <= 0) { e.pickT = 0.5; e.tgt = mothTarget(e, z); }
    const b = e.tgt && e.tgt.isLit ? e.tgt : null;
    let gx = p.x, gy = p.y, slot = null;
    if (b) { slot = mothSlot(z, b, e); if (slot) { gx = slot.x; gy = slot.y; } }
    // beside you: it bites at your lantern
    if (!b && Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= 1 && !(e.x === p.x && e.y === p.y)) {
      e.grounded = true; e.solid = true;
      e.biteT = (e.biteT == null ? 0.35 : e.biteT) - dt;
      if (e.biteT <= 0) {
        e.biteT = T.mothBite;
        W.hurtPlayer(Math.max(1, Math.round(W.afterDef(DMG.moth))), 'a night moth', { hit: true, by: e, dark: { n: 1, s: 3 } });
        W.logOnce('nj-mothbite', 'A moth batters at your lantern and bites, and your light dims.', 'c-bad');
      }
      return;
    }
    e.biteT = null;
    if (e.grounded) { e.grounded = false; e.solid = false; }
    // fly (a flutter: a little sideways wobble)
    const dx = gx - e.fx, dy = gy - e.fy, d = Math.hypot(dx, dy * 2);
    const sp = W.S(T.mothSpeed) * dt;
    if (d <= Math.max(0.6, sp)) {
      e.fx = gx; e.fy = gy;
      if (slot && b) { e.on = b.id; e.grounded = true; e.solid = true; W.logOnce('nj-mothsit', 'A moth settles on a burning brazier, and the flame shrinks under its wings.', 'c-bad'); }
    } else {
      const k = sp / d, wob = Math.sin(e.flapT * 9) * 0.25;
      e.fx += dx * k - dy * 2 * k * wob; e.fy += dy * k + dx * k * wob * 0.5;
    }
    const nx = Math.round(e.fx), ny = Math.round(e.fy);
    // never on your cell, never off the map
    if (z.inside(nx, ny) && !(nx === p.x && ny === p.y)) { e.x = nx; e.y = ny; } else { e.fx = e.x; e.fy = e.y; }
  }

  // A brazier's price goes through W.lampCost (e.cost = T.brazierCost), so the lampfish charm (`lampsale`) halves it
  // like any lamp: a deliberate strategy piece for the fight's fuel economy (51-bosses-economy.md 1.6).
  const brazierCost = (e, z) => W.lampCost(e, z);
  G.registerEntityKind('brazier', {
    layer: 2, remember: true,
    verb: (e, z) => (e.isLit || dawn() ? null : 'light it (' + brazierCost(e, z) + ')'),
    defaults: { glyph: '¥', color: '#5d5850', solid: true, isLit: false, cost: T.brazierCost, name: 'a brazier', desc: (e) => (e.isLit ? 'An iron bowl on three legs, full of roaring fire.' : 'An iron bowl on three legs, black with old fire.') },
    onBump(e, z) {
      const f = z.fight, cost = brazierCost(e, z);
      // a lit brazier is solid: say so every time you walk into it (at most every 2 s), not once (a cold playtester
      // kept pressing into one under falling feathers and read the silence as being trapped)
      if (e.isLit) { if (z.fight) hint(z, 'braz:' + e.id, 'The brazier roars in your way. Go round it.', 'c-ff'); else W.logOnce('braz:' + e.id, 'The brazier roars.', 'c-ff'); return; }
      if (dawn()) { W.logOnce('braz:' + e.id, 'It doesn\'t need lighting now that the sun comes up every morning.', 'muted'); return; }
      if (f && f.st === 'dark') { W.logOnce('braz:' + e.id, 'You hold a firefly to the brazier. It catches, then goes straight out, as if something had breathed on it.', 'c-bad'); return; }
      if (f && f.st === 'sleep') { W.logOnce('braz:' + e.id, 'A cold brazier. It would take ' + cost + ' fireflies to light, but best not wake anything yet.', 'muted'); return; }
      if (f && f.st === 'fly' && f.shadowOn && f.shadowOn.has(e.id)) { W.hint('Not while the shadow is on it. The fire would go straight out.', 'braz:' + e.id); return; }
      if (!G.spend(cost)) { W.log('The brazier wants ' + cost + ' fireflies, and you don\'t have enough.', 'c-bad'); return; }
      if (cost !== T.brazierCost) console.log('[summit2] brazier', e.id, 'lit for', cost, 'instead of', T.brazierCost, '(lampsale)');
      lightBrazier(e, z, true, cost);
    },
  });
  function lightBrazier(e, z, byPlayer, cost) {
    e.isLit = true; e.glyph = '¥'; e._rgb = W.rgb('#ffb347');
    e.light = W.light({ radius: 6, color: '#ffb05a', intensity: 1.5, flicker: 0.14 });
    if (byPlayer) {
      G.discover('n_braziers'); G.addCount('braziersLit');
      if (z.fight) z.fight.coldT = 0;
      const n = z.entities.filter((b) => b.kind === 'brazier' && b.isLit).length;
      W.log('You tip ' + cost + ' fireflies into the brazier, and it catches with a WHUMP. (' + n + ' of 4 lit)', 'c-ff');
      console.log('[summit2] brazier lit', e.id, n + '/4', 'fight state', z.fight && z.fight.st);
    }
  }
  function snuffBrazier(e, z, why) {
    if (!e.isLit) return;
    e.isLit = false; e.glyph = '¥'; e.solid = true; /* cold again: solid, so it can be bumped and relit */ e._rgb = W.rgb('#5d5850'); e.light = null;
    if (why) W.log(why, 'c-bad');
    z.float(e.x, e.y, 'fft', '#8c86a8', 0.8);
  }

  // Map: an oval peak with a rim of rocks. Daylight-only: the hollow where the bird sat (tile 'h').
  // Four boulders near the rim (tile 'B', ids s2_rock1-4 in the registry): shelter from the searching verse's
  // moonlight (searchShaded). One between each pair of braziers round the ring; the north pair has the bird
  // between it, so its boulder became a second one in the south. [id, x, y, w, h] in fine cells.
  const S2_ROCKS = [['s2_rock1', 6, 15, 3, 2], ['s2_rock2', 78, 15, 3, 2], ['s2_rock3', 28, 24, 3, 2], ['s2_rock4', 57, 24, 3, 2]];
  function buildSummit2() {
    const K = grid(S2W, S2H, 'v');
    K.disc(43, 15, 42.5, 14.6, '^');
    K.disc(43, 15, 40.5, 13.2, '.');
    for (const [x, y] of [[20, 13], [21, 13], [22, 14], [64, 13], [65, 14], [66, 14], [26, 24], [27, 24], [60, 24], [61, 25], [12, 15], [74, 16]]) K.set(x, y, ',');
    K.rect(42, S2_ARRIVE.y, 44, S2_EXIT.y, '.');
    const open = K.rows();
    for (const [id, x, y, w, h] of S2_ROCKS) {
      for (let j = y - 1; j <= y + h; j++) for (let i = x - 1; i <= x + w; i++) {
        // each boulder must stand on open floor with a walkable ring round it
        if (open[j][i] !== '.' && open[j][i] !== ',') throw new Error('[summit2] boulder ' + id + ' at ' + x + ',' + y + ' needs open floor round it (' + i + ',' + j + ')');
      }
      K.rect(x, y, x + w - 1, y + h - 1, 'B');
    }
    return K.rows();
  }
  const S2_MAP = buildSummit2();
  const HOLLOW = [];
  for (let y = 6; y <= 10; y++) for (let x = 35; x <= 51; x++) if (((x - 43) / 8) ** 2 + ((y - 8) / 2.4) ** 2 <= 1) HOLLOW.push({ x, y });
  const S2_ENTS = BRAZIERS.map((b) => ({ kind: 'brazier', id: b.id, x: b.x, y: b.y })).concat([
    { kind: 'exit', id: 's2_down', x: S2_EXIT.x, y: S2_EXIT.y, to: 'summit1', at: 'top', glyph: '<', name: 'the road down', desc: 'Back down the mountain.' },
  ]);
  checkPlaced('summit2', S2_MAP, S2_ENTS, ROCKY);
  for (const pose of ['sleep', 'stand']) for (const at of pose === 'sleep' ? [PERCH] : [PERCH, LAND_AT]) {
    for (const c of W.spriteCells({ x: at.x, y: at.y, sprite: POSE[pose], spriteAnchor: ANCHOR[pose] })) {
      const ch = S2_MAP[c.y] && S2_MAP[c.y][c.x];
      if (ch !== '.' && ch !== ',') throw new Error('[summit2] the ' + pose + ' pose at ' + at.x + ',' + at.y + ' covers "' + ch + '" at ' + c.x + ',' + c.y);
    }
  }

  // ---- the boss entity ----
  function bossSpec() {
    return {
      kind: 'enemy', enemy: 'nightjar', id: 'nightjar', x: PERCH.x, y: PERCH.y,
      when: () => !G.flag('nightjarDown') && !dawn(),
      sprite: POSE.sleep, spriteAnchor: ANCHOR.sleep, footprint: true, spriteAlways: true,
      light: { radius: 2.5, color: '#ffcf6b', intensity: 0.55, flicker: 0.2 },
      spriteColor: nightjarColor, onDamage: nightjarDamaged,
    };
  }
  function nightjarColor(c, i, j, e) {
    const f = e.zoneFight;
    const lean = e.sprite === POSE.lean || e.sprite === POSE.doze || e.sprite === POSE.listen;
    if (lean && j === FACE.row && (c === 'o' || c === '-' || c === '=')) return e.sprite === POSE.lean ? '#ffe27a' : e.sprite === POSE.listen ? '#e8ecff' : '#7c74b8';
    // listening: the whole face pale and cold (it is all ears)
    if (e.sprite === POSE.listen && (j === FACE.row || j === FACE.row + 1) && Math.abs(i - ANCHOR.listen.x) <= FACE.eyes[1] + 2 && c !== ' ') return '#b8c0e8';
    // low over a brazier with the embers: smouldering orange; aloft carrying them, the whole shadow glows
    if (e.sprite === POSE.dip) return c === 'v' ? '#ffd08a' : ['#c0603a', '#a8502e', '#d0703e'][(i + j) % 3];
    if (e.sprite === POSE.fly && e.carrying) return c === 'o' ? '#ffd08a' : '#8a5040';
    if (e.sprite === POSE.peck && (c === '>' || c === '<')) return '#ff7a5c';
    // a raised wing: its outer half pale and bright, so the side about to sweep stands out from the rest of the body
    if ((e.sprite === POSE.wingL && i < ANCHOR.wingL.x - 8) || (e.sprite === POSE.wingR && i > ANCHOR.wingR.x + 8)) return c === '/' || c === '\\' ? '#e8ecff' : '#a8a0e8';
    // dozing: the face (what blows can hurt, onFace) is drawn warm and bright against the cold feathers
    if (e.sprite === POSE.doze && (j === FACE.row || j === FACE.row + 1) && Math.abs(i - ANCHOR.doze.x) <= FACE.eyes[1] + 2 && c !== ' ') return '#f2c27a';
    if (c === 'o' && f && f.st === 'search') return '#eef2ff';   // the searching eyes, wide open and moon-pale
    if (c === 'o' || (c === '-' && e.sprite === POSE.sleep && j === 2)) return e.sprite === POSE.sleep ? '#4a4470' : '#c9a45a';
    if (c === 'O') return '#ffcf6b';
    if (c === 'v' || c === ',' || c === ':') return '#e0a25a';
    if (c === '*') return '#cfd6ff';
    if (c === '.' && e.sprite !== POSE.fly) return '#8f98d8';
    if (c === '|' || c === '_') return '#4c4580';
    return e.sprite === POSE.fly ? '#4a4290' : '#7064c4';
  }
  function setPose(e, z, pose, at) {
    e.sprite = POSE[pose]; e.spriteAnchor = ANCHOR[pose]; e.pose = pose;
    if (at) { e.x = at.x; e.y = at.y; }
    e.footprint = pose !== 'fly';
    e.solid = pose !== 'fly';
    e.spriteBg = pose === 'fly' ? '#07060f' : pose === 'dip' ? '#1a0c08' : null;
  }
  // The face of a lean pose on the map: the eye-and-beak row and the chin under it, within 2 columns of an eye
  // (e.x-4..e.x+4), i.e. every bird cell of "(o v o)" and "\_/". The chin counts because it is what you bump
  // from straight below the beak, and the beak is the offset the boss is listed at: a cold playtester walked
  // there, hit the chin, was told it was body, and "lost the exact position of the bird's hitbox".
  const onFace = (e, at) => !!at && (at.y === e.y || at.y === e.y + 1) && Math.abs(at.x - e.x) <= FACE.eyes[1] + 2 && W.occupies(e, at.x, at.y);
  const eyeCells = (e) => FACE.eyes.map((dx) => ({ x: e.x + dx, y: e.y }));

  // Damage gate. Phase 1: only while landed (a flash repel's burn and the faltered song bypass it: hurtBird).
  // Phase 2: only while it dozes, only on the face, double, at most T.leanCap a doze; damage without a hit cell
  // (`opts.at`, e.g. the swarm) counts during a doze at normal damage. A spark into the face is a blow, not a flash.
  // A refusal line that repeats, at most every 2 s per key, instead of once: a blow that does nothing has to keep
  // saying why, or a player who missed the first line only sees silent misses (a cold playtester "found no way
  // to damage the bird in phase 2").
  // Steady drains (its shadow, the cold with every fire out, the deep night) land once a second as one hit
  // named after their cause, with a word floating over you. They used to land as many 1-hp ticks, and the engine
  // logs one hit per source a second, so the log said "-1 hp: the cold." while 30+ hp a second went: the owner
  // couldn't tell what was taking "a ton of damage at a rapid pace".
  function drain(z, dt, key, perSec, src, word, color) {
    const f = z.fight, d = f.drain || (f.drain = {}), r = d[key] || (d[key] = { acc: 0, t: 0 });
    r.acc += perSec * dt; r.t += dt;
    if (r.t < 1) return;
    r.t -= 1;
    const n = Math.floor(r.acc); r.acc -= n;
    if (n < 1) return;
    W.hurtPlayer(n, src);
    z.float(z.player.x, z.player.y - 2, word, color, 0.9);
  }
  // pin: also pin it as a clue (W.hint), for the lines that say how to beat it, not every 'out of reach'
  function hint(z, key, msg, cls, every, pin) {
    const f = z.fight, t = f.hintT || (f.hintT = {});
    if (t[key] != null && z.t - t[key] < (every || 2)) return;
    t[key] = z.t; if (pin) W.hint(msg); else W.log(msg, cls || 'muted');
  }
  function nightjarDamaged(e, amount, opts, z) {
    const f = z.fight; if (!f) return 0;
    if (f.st === 'dark') { W.logOnce('nj-darkpeak', 'Your blow sinks into something soft and cold, and you can\'t see where it ends.', 'muted'); return 0; }
    const at = opts.at;
    // phase 1: low over a fire it just put out (the dip), anything that hits its body lands, at most T.dipCap a dip
    if (f.st === 'fly' && f.dip && at) {
      amount = Math.min(amount, T.dipCap - f.dip.dmg, Math.max(0, e.hp - P2_HP));
      if (!(amount > 0)) { hint(z, 'dipcap', 'It hunches up out of reach over the embers.'); return 0; }
      f.dip.dmg += amount;
      if (e.hp - amount <= P2_HP) f.toPhase2 = true;
      if (!f.dipHitSaid) { f.dipHitSaid = true; W.log('You catch it low over the fire, and the blow lands.', 'c-ff'); }
      return amount;
    }
    // the listen: it hears the blow (and snaps), and its feathers take nothing
    if (f.st === 'listen') { f.noise = f.noise || 'a blow'; return 0; }
    if (f.st === 'landed') {
      // on the ground its feathers are thin: blows (with a hit cell) land x T.landedMul, so a par player brings
      // phase 1 down in about three landings, not ten (cold playtest 2026-11-29: 100-250 a landing)
      if (at) amount = Math.round(amount * T.landedMul);
      if (e.hp - amount <= P2_HP) { amount = Math.max(0, e.hp - P2_HP); f.toPhase2 = true; }
      if (opts.src === 'melee' && Math.random() < 0.18) W.log(G.pick(['Feathers of night burst from it and turn back into dark.', 'The Nightjar shrieks.', 'You hit it, and it flinches.']), 'c-ff');
      return amount;
    }
    if (f.st === 'dozing') {
      if (at && !onFace(e, at)) { hint(z, 'body', 'Your blow sinks into feathers made of night. Only its face is soft enough to hurt: the eyes and the beak, down on the stones.', undefined, undefined, true); return 0; }
      if (!at && opts.src !== 'spell') return 0;
      if (at) amount *= 2;
      amount = Math.min(amount, T.leanCap - f.leanDmg);
      if (!(amount > 0)) return 0;
      if (e.hp - amount <= 1) { amount = e.hp - 1; f.toSwallow = true; }
      f.leanDmg += amount;
      if (!f.dozeHit) { f.dozeHit = true; G.addCount('nightjarDozeHits'); }
      if (Math.random() < 0.25) W.log(G.pick(['It snores through it, and stars fall out of its feathers.', 'A direct hit. It mumbles a long, low note in its sleep.', 'Its face twitches, but its eyes stay shut.']), 'c-ff');
      return amount;
    }
    if (f.st === 'peer' || f.st === 'leanWarn') { hint(z, 'peer', 'It pulls its face back out of reach. It was watching you the whole time.'); return 0; }
    if (f.st === 'rear' || f.st === 'snap') { hint(z, 'rear', 'It\'s wide awake, and its face is already going back up out of reach.'); return 0; }
    if (f.st === 'sing' || f.st === 'search') { hint(z, 'sing', 'It\'s up on the rim, out of reach.'); return 0; }
    hint(z, 'high', 'It\'s far above you, out of reach.');
    return 0;
  }
  // Damage that doesn't come from a blow (a repel's burn, the faltered song): straight off its hp, with the
  // same limits as blows (phase 1 stops at P2_HP; it is never killed, only brought to the swallow).
  function hurtBird(z, e, n, color) {
    const f = z.fight, floor = f.songStarted ? 1 : P2_HP;
    n = Math.max(0, Math.min(n, e.hp - floor));
    if (!n) return 0;
    e.hp -= n; e.hitT = 0.14;
    z.float(e.x, e.y, String(n), color || '#f4d35e', 0.8);
    if (e.hp <= floor) { if (f.songStarted) f.toSwallow = true; else f.toPhase2 = true; }
    return n;
  }

  // ---- fight state machine (zone.fight is rebuilt on every enter; progress checkpoints in zone.data) ----
  function freshFight(z) {
    const p2 = !!z.data.checkpoint2;
    return { st: !G.flag('summitOpen') ? 'dark' : p2 ? 'p2start' : (z.data.metNightjar ? 'wake' : 'sleep'), t: 0, songStarted: false, verse: 0,
      shadowOn: new Set(), snuffT: {}, feather: T.featherEvery, stoop: T.stoopEvery, coldT: 0, coldAcc: 0, takeoffs: 0, repelUntil: 0, rest: 0,
      attackT: 0, target: null, lullabyOffered: false, singFails: 0, declined: 0, fx: PERCH.x, fy: PERCH.y, leanDmg: 0,
      sour: {}, landings: 0, clock: 0,
      // behaviour rebuild (52-enemy-behaviour.md 4.6): the dip and its embers, the floor fires, the moths' call and
      // what they are smothering; phase 2's leans (every second one is a listen), the shades still to raise from
      // missed notes this verse, the patches of night, the hiding place it remembers, the stillness the lullaby reads
      dip: null, emberT: 0, emberQ: [], fires: [], mothT: T.mothFirst, smother: {}, lastTgt: null,
      leans: 0, shadesToRaise: 0, patches: [], lastHide: null, stillFor: 0, lastPos: null };
  }
  function braziersOf(z) { return z.entities.filter((b) => b.kind === 'brazier'); }
  // Fight dialogs: their callbacks only act if the player is still in this very zone instance
  // (a load or a zone change while the dialog was open must not start a fight somewhere else).
  function say(z, lines, choices, onDone) {
    const live = (fn) => fn && (() => { if (W.zone === z) fn(); else console.log('[summit2] dialog callback dropped: zone changed'); });
    G.ui.dialog(lines, choices && choices.map((c) => Object.assign({}, c, { fn: live(c.fn) })), live(onDone));
  }

  const ART_SLEEP = POSE.sleep.slice(0, 7).join('\n');
  const ART_AWAKE = POSE.stand.slice(0, 7).join('\n');
  const ART_SING = POSE.sing.slice(0, 7).join('\n');
  const ART_OPEN = [
    "              .-~~~~~~~~-.               ",
    "           .-'   (o) (o)  '-.            ",
    "         .'   .-'''''''''-.  '.          ",
    "        /   .'   *    .    '.  \\         ",
    "       |   /   .   ( @ )  *  \\  |        ",
    "        \\  '.    .     .    .'  /        ",
    "         '.  '-._________.-'  .'         ",
  ].join('\n');

  function startPhase1(z, e, again) {
    const f = z.fight;
    f.st = 'rise'; f.t = 1.2;
    setPose(e, z, 'stand');
    // a new attempt (after a death or leaving) says so, so the line doesn't read as the same event logged twice
    W.log(again ? 'The Nightjar opens its eyes again.' : 'The Nightjar opens its eyes.', 'c-bad');
    console.log('[summit2] fight: phase 1 (the shadow)');
  }
  const flySpeed = (f) => T.flySpeed + T.speedUp * f.takeoffs;
  const huntSpeed = (f) => T.huntSpeed + T.speedUp * f.takeoffs;
  const snuffTime = (f) => Math.max(T.snuffMin, T.snuffTime - T.snuffDown * f.takeoffs);
  function takeOff(z, e, quiet) {
    const f = z.fight;
    if (!quiet) {
      // the wingbeat: every brazier out, and a shove away from it (not with crampons)
      const p = z.player, dx = Math.sign(p.x - e.x) || 1, dy = Math.sign(p.y - e.y);
      if (G.hasAbility('grip')) W.log('Its wingbeat comes down like a wall. The crampons hold, and you stay where you are.', 'c-good');
      // the umbrella catches the wingbeat too: a cell further (brolly's drawback)
      // through W.knock (knockToward), so brass holds you too; the umbrella catches it (half a cell further)
      else { const n = knockToward(z, Math.abs(p.x - e.x) > W.S(4) ? dx : 0, Math.abs(p.x - e.x) > W.S(4) ? 0 : (dy || 1), T.shove + (G.hasAbility('brolly') ? 0.5 : 0)); if (n) hurt(DMG.takeoff, 'its wingbeat'); }
      f.takeoffs++;
    }
    setPose(e, z, 'fly');
    f.fx = e.x; f.fy = e.y - 2; e.y = Math.round(f.fy);
    f.st = 'fly'; f.t = 0; f.target = null; f.feather = T.featherEvery; f.stoop = T.stoopEvery; f.shadowOn = new Set(); f.snuffT = {}; f.sour = {}; f.coldT = 0;
    f.dip = null; dropEmbers(z, e); f.mothT = Math.min(f.mothT, T.mothFirst);
    for (const b of braziersOf(z)) snuffBrazier(b, z);
    if (!quiet) W.hint('It beats its enormous wings and goes up into the dark, and the gust puts out every brazier.');
    console.log('[summit2] takeoff', f.takeoffs, 'hp', e.hp);
  }
  function shadowCovers(e, x, y, cells) {
    for (const c of cells || W.spriteCells(e)) if (c.x === x && c.y === y) return true; return false;
  }
  // a lane from (x0, y0) through (x1, y1) and on past it, 3 cells wide across the lane
  function lane(z, x0, y0, x1, y1, past) {
    const dx = x1 - x0, dy = (y1 - y0) * 2, len = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / len, uy = dy / len / 2, cells = new Map();
    const total = len + W.S(past);
    const side = Math.abs(ux) > Math.abs(uy) * 2 ? [0, 1] : [1, 0];
    for (let s = 0; s <= total; s += 0.5) {
      const cx = Math.round(x0 + ux * s), cy = Math.round(y0 + uy * s);
      for (const k of [-1, 0, 1]) {
        const x = cx + side[0] * k, y = cy + side[1] * k;
        if (z.inside(x, y) && !z.tileSolid(x, y)) cells.set(x + ',' + y, { x, y });
      }
    }
    return [...cells.values()];
  }
  // a fire the shadow was flashed off is sour for T.sourTime: it neither goes for it nor puts it out
  const isSour = (f, z, b) => (f.sour[b.id] || 0) > f.clock;
  function flyFrame(z, e, dt) {
    const f = z.fight;
    if (f.toPhase2) { f.toPhase2 = false; return beginPhase2(z, e); }
    const all = braziersOf(z), lit = all.filter((b) => b.isLit);
    if (lit.length === 4) {
      if (f.dip) endDip(z, e);
      dropEmbers(z, e);
      f.st = 'descend'; f.t = 0; f.shadowOn = new Set(); f.snuffT = {};
      W.hint('The peak blazes from four sides, and the Nightjar can\'t stay up in this light. It\'s coming down!');
      console.log('[summit2] all four braziers lit: landing');
      return;
    }
    // the dip: low over the fire it has just put out, scooping up the embers (it doesn't move; blows land)
    if (f.dip) {
      f.dip.t -= dt;
      if (f.dip.t <= 0) endDip(z, e);
      coldFrame(z, f, lit, dt);
      return;
    }
    emberFrame(z, e, dt);
    mothCall(z, e, dt);
    // pick a target: the lit brazier nearest to the shadow that isn't sour, else the player. Two about as near: the one
    // it went for last (so it never hangs halfway between two fires, 52 4.6 "dumb behaviour")
    let tgt = null, best = 1e9;
    for (const b of lit) {
      if (isSour(f, z, b)) continue;
      const d = Math.abs(b.x - f.fx) + Math.abs(b.y - f.fy) * 2;
      if (d < best - 1 || (d <= best + 1 && b.id === f.lastTgt)) { best = Math.min(best, d); tgt = b; }
    }
    if (tgt) f.lastTgt = tgt.id;
    if (!tgt && lit.length && !f.sourSaid) { f.sourSaid = true; W.hint('It keeps its shadow well away from that fire, and comes looking for you instead.'); }
    if (tgt) f.sourSaid = false;
    // after putting a brazier out (or being flashed off one) it wheels back toward the middle for a moment
    const goal = f.rest > 0 ? { x: LAND_AT.x, y: LAND_AT.y - W.S(3) } : tgt ? { x: tgt.x, y: tgt.y } : { x: z.player.x, y: z.player.y - 1 };
    if (f.rest > 0) f.rest -= dt;
    const sp = W.S(f.rest > 0 || tgt ? flySpeed(f) : huntSpeed(f));
    const dx = goal.x - f.fx, dy = goal.y - f.fy, d = Math.hypot(dx, dy * 2);
    if (d > 0.3) { const k = Math.min(1, (sp * dt) / d); f.fx += dx * k; f.fy += dy * k; }
    f.fx = G.clamp(f.fx, 2, z.w - 3); f.fy = G.clamp(f.fy, 2, z.h - 3);
    e.x = Math.round(f.fx); e.y = Math.round(f.fy);
    // the shadow eats light (not a sour fire's)
    const cover = new Set(), cells = W.spriteCells(e);
    for (const b of all) if (shadowCovers(e, b.x, b.y, cells)) cover.add(b.id);
    f.shadowOn = cover;
    for (const b of all) {
      if (!b.isLit || !cover.has(b.id) || isSour(f, z, b)) { f.snuffT[b.id] = 0; continue; }
      f.snuffT[b.id] = (f.snuffT[b.id] || 0) + dt;
      if (f.snuffT[b.id] >= snuffTime(f)) {
        snuffBrazier(b, z, 'The shadow passes over a brazier, and the fire goes out.'); f.rest = T.snuffRest;
        // it takes the fire with it (unless it is still carrying the last lot)
        if (!e.carrying && !f.emberQ.length) return takeEmbers(z, e, b);
      }
    }
    // damplamp (the miner's helmet): the frost under the shadow (its chill area) shows in your own light
    if (G.hasAbility('damplamp')) {
      f.frostT = (f.frostT || 0) - dt;
      if (f.frostT <= 0) {
        f.frostT = 0.2;
        const r = W.playerLightRadius(), p = z.player; let n = 0;
        for (const c of cells) {
          if (!z.inside(c.x, c.y) || z.los[c.y * z.w + c.x] !== 1 || (c.x - p.x) ** 2 + ((c.y - p.y) * 2) ** 2 > r * r || Math.random() > 0.35) continue;
          z.float(c.x, c.y, G.pick(['*', '·', '*']), '#cfe8ff', 0.3, true); n++;
        }
        if (n && !f.frostSaid) { f.frostSaid = true; W.log('The helmet\'s little lamp burns blue, and in its light you can see frost forming on the stones under the shadow.', 'c-acc'); }
      }
    }
    // standing in the shadow is cold and dark
    if (shadowCovers(e, z.player.x, z.player.y, cells)) {
      drain(z, dt, 'chill', T.chill * G.stats().maxHp, 'the cold of its shadow', 'brr', '#9ad1ff');
      f.inShadow = true;
      W.modLight(Math.min(0, 2 - W.BASE_LIGHT - (G.stats().light || 0)), 0.3);
      hint(z, 'chill', 'You\'re in its shadow, and it\'s bitterly cold. Out from under it, the cold lets go.', 'c-bad', 8);
    } else f.inShadow = false;
    // feathers fall around the player: lobs, each landing spot's shadow growing as it falls (W.lob)
    f.feather -= dt;
    if (f.feather <= 0) {
      f.feather = T.featherEvery * G.rand(0.8, 1.2);
      const cx = z.player.x + G.irand(-2, 2), cy = z.player.y + G.irand(-1, 1);
      const cs = box(z, cx - 2, cy - 1, cx + 2, cy + 1);
      W.lob(z, { x: e.x, y: e.y }, { x: cx, y: cy }, T.featherTell, { cells: cs, damage: DMG.feather, falls: true, name: 'a falling feather', by: e,
        glyph: '/', color: '#8c86d8', shadowColor: '#1e1a34', onLand: () => z.float(cx, cy, '\\|/', '#8c86d8', 0.6) });
      if (!f.featherSaid) { f.featherSaid = true; W.log('Feathers of night fall out of the sky, heavy as slates. Their shadows grow on the stones as they come down.', 'muted'); }
    }
    // no fire to go for: it hunts you (stoops); with no fire lit at all the cold gets in too
    if (!tgt) {
      f.stoop -= dt;
      if (f.stoop <= 0 && f.rest <= 0) {
        f.stoop = T.stoopEvery * G.rand(0.85, 1.15);
        const cs = lane(z, e.x, e.y, z.player.x, z.player.y, 6);
        // the eyeline: a pale line down the lane it will come along, and its cry
        z.telegraph(cs, T.stoopTell, (c2) => {
          if (onCells(c2, z.player.x, z.player.y)) hurt(DMG.stoop, 'its talons');
        }, '#c0a0ff', { style: 'lane' });
        z.float(e.x, e.y - 2, 'KREEE', '#d8c8ff', 0.8);
        W.log('Its shadow tilts, its eyes find you, and it stoops!', 'c-bad');
      }
    } else f.stoop = Math.max(f.stoop, 1.5);
    coldFrame(z, f, lit, dt);
  }
  // with no brazier lit for coldAfter s the cold of the peak grows (named drain)
  function coldFrame(z, f, lit, dt) {
    if (!lit.length) {
      const was = f.coldT;
      f.coldT += dt;
      if (was < 1 && f.coldT >= 1) W.hint('Every fire on the peak is out, and the cold is coming for you.');
      if (f.coldT > T.coldAfter) {
        const k = Math.min(T.coldMax, T.coldBase + T.coldGrow * (f.coldT - T.coldAfter));
        f.coldRate = k;
        drain(z, dt, 'cold', k * G.stats().maxHp, 'the cold, with every fire out', '*cold*', '#cfe8ff');
        hint(z, 'cold', 'With every fire out, the cold of the peak gets into your bones, and it gets worse the longer they stay out.', 'c-bad', 8, true);
      }
    } else { if (f.coldT > T.coldAfter) W.log('The fire takes the edge off the cold.', 'c-good'); f.coldT = 0; f.coldRate = 0; }
  }

  // ---- stolen fire (phase 1): the dip, the embers it throws back at you, the fires a miss leaves ----
  function takeEmbers(z, e, b) {
    const f = z.fight;
    f.dip = { b: b.id, t: T.dipTime, dmg: 0 };
    W.steal(e, { carry: 'embers', glow: '#ff9a40' });
    setPose(e, z, 'dip', { x: b.x, y: b.y - 1 });
    clearFootprint(z, e, 0);
    z.float(b.x, b.y - 3, 'hhhff', '#ffb060', 0.9);
    G.addCount('nightjarDips');
    if (!f.dipSaid) { f.dipSaid = true; W.log('The shadow dips down low over the brazier and scoops up its embers. It\'s close enough to hit.', 'c-acc'); }
    else hint(z, 'dip', 'It dips low over the dead fire for the embers.', 'c-acc', 6);
    console.log('[summit2] dip over', b.id, 'hp', e.hp);
  }
  function endDip(z, e) {
    const f = z.fight;
    console.log('[summit2] dip over', f.dip && f.dip.b, 'ends;', f.dip && f.dip.dmg, 'damage in it');
    f.dip = null;
    setPose(e, z, 'fly'); f.fx = e.x; f.fy = e.y;
    f.emberT = T.emberDelay;
  }
  function dropEmbers(z, e) {
    const f = z.fight;
    f.emberT = 0; f.emberQ = [];
    if (e.carrying) W.dropCarried(e, z);
  }
  // within a few seconds of taking the embers it flares and flings them at you, one at a time
  function emberFrame(z, e, dt) {
    const f = z.fight;
    if (f.emberT > 0) {
      f.emberT -= dt;
      if (f.emberT <= 0) {
        f.emberQ = []; for (let k = 0; k < T.emberCount; k++) f.emberQ.push(k * T.emberGap);
        z.float(e.x, e.y - 2, 'FWOOSH', '#ffb040', 0.9);
        W.log(G.count('nightjarEmbers') ? 'The shadow flares orange and flings the fire at you!' : 'The shadow flares orange, and it flings the embers it took straight back at you!', 'c-bad');
        G.addCount('nightjarEmbers');
      }
    }
    if (!f.emberQ.length) return;
    for (let k = 0; k < f.emberQ.length; k++) f.emberQ[k] -= dt;
    while (f.emberQ.length && f.emberQ[0] <= 0) {
      f.emberQ.shift();
      throwEmber(z, e);
      if (!f.emberQ.length) W.dropCarried(e, z);
    }
  }
  // Projectiles move in whole cells along a row, a column or a diagonal, so a bolt "at you" starts from a cell of the
  // shadow that lines up with you (the one nearest its middle that is at least 3 scale-1 cells off). Returns
  // {x, y, dx, dy, n} or null.
  function alignedFrom(z, cells, tx, ty, mid, minD) {
    let best = null, bd = 1e9;
    for (const c of cells) {
      const ox = tx - c.x, oy = ty - c.y;
      if (!ox && !oy) continue;
      if (ox && oy && Math.abs(ox) !== Math.abs(oy)) continue;
      if (!z.inside(c.x, c.y) || z.tileSolid(c.x, c.y)) continue;
      const n = Math.max(Math.abs(ox), Math.abs(oy));
      if (n < minD) continue;
      const d = Math.abs(c.x - mid.x) + Math.abs(c.y - mid.y) * 2;
      if (d < bd) { bd = d; best = { x: c.x, y: c.y, dx: Math.sign(ox), dy: Math.sign(oy), n }; }
    }
    return best;
  }
  function throwEmber(z, e) {
    const p = z.player;
    // the shadow's own cells (aloft it has no footprint: the sprite's cells), plus the ring round it
    const cells = W.spriteCells(e);
    const o = alignedFrom(z, cells, p.x, p.y, { x: e.x, y: e.y }, W.S(3)) || alignedFrom(z, cells, p.x, p.y, { x: e.x, y: e.y }, 2);
    if (!o) { console.log('[summit2] an ember found no line to the player from the shadow at', e.x + ',' + e.y, '- thrown wide'); }
    const from = o || { x: e.x, y: e.y, dx: Math.sign(p.x - e.x), dy: Math.sign(p.y - e.y) || 1 };
    z.projectile({ x: from.x, y: from.y, dx: from.dx, dy: from.dy, speed: T.emberSpeed, range: T.emberRange, glyph: '•', color: '#ffe0a0',
      damage: DMG.ember, fromPlayer: false, name: 'an ember', burns: true, blockable: true, by: e, reflect: true, reflectTo: e, ember: true,
      light: { radius: 1.4, color: '#ff9a40', intensity: 1.1, flicker: 0.3 },
      onHit: (target, zz, q) => {
        if (target === 'player') { q.hitYou = true; W.logOnce('nj-emberhit', 'An ember hits you and burns.', 'c-bad'); return false; }
        if (target === e) {
          const n = hurtBird(zz, e, DMG.emberBack, '#ffb040');
          G.addCount('nightjarEmbersBack');
          W.log(n ? 'The ember flies back up into the shadow and burns it.' : 'The ember flies back up into the shadow.', 'c-ff');
          console.log('[summit2] an ember knocked back burned it for', n, 'hp', e.hp);
          return true;
        }
        return false;
      },
      onReflect: () => { G.addCount('nightjarReflects'); },
      onEnd: (zz, q) => { if (!q.hitYou && !q.reflected && zz === W.zone && zz.fight) landEmber(zz, q); } });
  }
  // a missed ember: against a cold brazier it lights it; anywhere else it burns on the floor for T.fireTime s
  function landEmber(z, q) {
    const f = z.fight;
    if (!f || f.songStarted) return;
    const b = braziersOf(z).find((bz) => !bz.isLit && Math.max(Math.abs(bz.x - q.x), Math.abs(bz.y - q.y)) <= 1);
    if (b) {
      lightBrazier(b, z, false); f.coldT = 0;
      G.addCount('nightjarEmberLit');
      z.float(b.x, b.y - 1, 'WHUMP', '#ffb040', 0.8);
      W.log('The ember lands against the cold brazier, and it catches. (' + braziersOf(z).filter((x) => x.isLit).length + ' of 4 lit)', 'c-ff');
      console.log('[summit2] a missed ember lit', b.id);
      return;
    }
    if (!z.inside(q.x, q.y) || z.tileSolid(q.x, q.y)) return;
    const fire = z.spawn({ kind: 'thing', id: 'nj-fire-' + Math.round(f.clock * 100) + '-' + q.x + '-' + q.y, x: q.x, y: q.y, glyph: '"', color: '#ff9a40', solid: false, verb: null,
      name: 'burning embers', desc: 'Embers burning on the bare stone.', light: { radius: 1.6, color: '#ff8a30', intensity: 0.9, flicker: 0.35 } });
    if (fire) f.fires.push({ e: fire, t: T.fireTime });
  }
  // the floor fires burn out; standing in one burns (a hazard, halved with heatproof)
  function firesFrame(z, dt) {
    const f = z.fight, p = z.player;
    let on = false;
    for (const r of f.fires.slice()) {
      r.t -= dt;
      if (r.e.glyph) r.e.glyph = Math.floor(f.clock * 6 + r.e.x) % 2 ? '"' : '\'';
      if (r.t <= 0) { z.remove(r.e); f.fires.splice(f.fires.indexOf(r), 1); continue; }
      if (r.e.x === p.x && r.e.y === p.y) on = true;
    }
    if (on) {
      drain(z, dt, 'fire', DMG.fire * (G.hasAbility('heatproof') ? 0.5 : 1), 'the burning embers', 'hot', '#ffb040');
      hint(z, 'fire', 'You\'re standing in the embers, and they burn.', 'c-bad', 6);
    }
  }
  // phase 2 starts: the dip, the embers, the floor fires and the moths go
  function endPhase1Things(z, e) {
    const f = z.fight;
    f.dip = null; dropEmbers(z, e);
    for (const m of z.entities.filter((q) => q.enemy === 'nightmoth')) z.remove(m);
    for (const r of f.fires) z.remove(r.e);
    f.fires = [];
    z.projectiles = z.projectiles.filter((q) => !q.ember);
  }
  // ---- the moths: it calls them up over the rim; they smother the fires ----
  function mothCall(z, e, dt) {
    const f = z.fight;
    f.mothT -= dt;
    if (f.mothT > 0) return;
    f.mothT = T.mothEvery;
    const alive = z.entities.filter((m) => m.enemy === 'nightmoth' && !m.dead).length;
    const n = Math.min(T.mothCount, T.mothMax - alive);
    z.float(e.x, e.y - 2, 'churrrr', '#d8cca8', 1.0);
    if (n <= 0) return;
    for (let k = 0; k < n; k++) {
      // a cell just inside the rim, anywhere round the oval
      for (let tries = 0; tries < 20; tries++) {
        const a = Math.random() * Math.PI * 2, x = Math.round(43 + Math.cos(a) * 39), y = Math.round(15 + Math.sin(a) * 12);
        if (!z.inside(x, y) || z.tileSolid(x, y) || W.occupies(e, x, y) || man({ x, y }, z.player) < W.S(6)) continue;
        const m = z.spawn({ kind: 'enemy', enemy: 'nightmoth', x, y });
        if (m) { m.fx = x; m.fy = y; m.engaged = true; }
        break;
      }
    }
    G.addCount('nightjarMoths');
    if (!f.mothSaid) { f.mothSaid = true; W.log('The shadow ripples and churrs, and pale moths come fluttering up over the rim, heading for the fires.', 'c-bad'); }
    else hint(z, 'moths', 'It churrs, and more moths come up over the rim.', 'c-bad', 8);
  }
  // three moths sitting on one lit brazier for T.smotherTime smother it
  function smotherFrame(z, dt) {
    const f = z.fight;
    for (const b of braziersOf(z)) {
      const on = z.entities.filter((m) => m.enemy === 'nightmoth' && !m.dead && m.on === b.id);
      if (!b.isLit || on.length < T.smother) { f.smother[b.id] = 0; continue; }
      f.smother[b.id] = (f.smother[b.id] || 0) + dt;
      if (f.smother[b.id] >= T.smotherTime) {
        f.smother[b.id] = 0;
        snuffBrazier(b, z, 'The moths cover the brazier, and it goes out.');
        G.addCount('nightjarSmothered');
        for (const m of on) mothLift(m);
        console.log('[summit2] moths smothered', b.id);
      }
    }
  }
  // A flash under the shadow while it covers a lit brazier it was going to put out: it recoils off the fire,
  // burns (T.repelBurn), and keeps off that fire for T.sourTime (then it is ready for a flash for T.repelCooldown).
  function repel(z, e) {
    const f = z.fight;
    if (f.st !== 'fly') return;
    const litUnder = braziersOf(z).filter((b) => b.isLit && f.shadowOn.has(b.id) && !isSour(f, z, b));
    if (!litUnder.length) return;
    // the flash's own cells (W.inFlash: a ring, or the funnel's beam, which reaches a far brazier)
    if (!W.spriteCells(e).some((c) => W.inFlash(c.x, c.y, z))) return;
    if (f.clock < f.repelUntil) { W.log('The shadow ripples, but it doesn\'t lift off the fire this time.', 'muted'); return; }
    f.repelUntil = f.clock + T.repelCooldown; f.rest = T.repelRest; f.snuffT = {};
    for (const b of litUnder) f.sour[b.id] = f.clock + T.sourTime;
    G.addCount('nightjarRepels');
    const n = hurtBird(z, e, Math.round(T.repelBurn * Math.pow(T.repelWary, f.flightRepels || 0)), '#ffe08a');
    f.flightRepels = (f.flightRepels || 0) + 1;
    W.hint('The flash bursts up into the shadow, and it lifts off the fire as if it had been stung, smoking at the edges.');
    console.log('[summit2] flash repelled the shadow off', litUnder.map((b) => b.id).join(','), 'burn', n, 'hp', e.hp);
  }
  // Move whatever stands inside the boss's footprint (the player, shades) to the nearest free cell.
  function clearFootprint(z, e, raw) {
    const bad = (x, y) => W.occupies(e, x, y);
    if (bad(z.player.x, z.player.y)) {
      const p = nearestFree(z, z.player.x, z.player.y, bad);
      if (p) W.teleport(p.x, p.y);
      if (raw) hurt(raw, 'the Nightjar');
    }
    for (const s of z.entities) {
      if (s === e || s.dead || s.kind !== 'enemy' || !bad(s.x, s.y)) continue;
      const p = nearestFree(z, s.x, s.y, bad); if (p) { s.x = p.x; s.y = p.y; }
    }
  }
  function descendFrame(z, e, dt) {
    const f = z.fight;
    if (!f.landingTold) {
      // fly to the landing spot, then telegraph the footprint
      const dx = LAND_AT.x - f.fx, dy = LAND_AT.y - f.fy, d = Math.hypot(dx, dy);
      if (d > 0.6) { const k = Math.min(1, (W.S(14) * dt) / d); f.fx += dx * k; f.fy += dy * k; e.x = Math.round(f.fx); e.y = Math.round(f.fy); return; }
      f.t = 1.5; f.landingTold = true;
      const ghost = { x: LAND_AT.x, y: LAND_AT.y, sprite: POSE.stand, spriteAnchor: ANCHOR.stand };
      // its own shadow on the stones, growing as it comes down (H3 'shadow')
      z.telegraph(W.spriteCells(ghost).map((c) => ({ x: c.x, y: c.y })), 1.5, () => {}, '#14102a', { style: 'shadow' });
      W.log('Its shadow grows and grows on the stones. Get out from under it!', 'c-bad');
      return;
    }
    f.t -= dt;
    if (f.t <= 0) {
      setPose(e, z, 'stand', LAND_AT);
      clearFootprint(z, e, DMG.landing);
      z.float(e.x, e.y + 5, 'THOOM', '#c8c0ff', 1.0);
      f.st = 'landed'; f.t = T.landedTimes[Math.min(f.landings, T.landedTimes.length - 1)]; f.landings++; f.flightRepels = 0;
      f.attackT = 1.6; f.lastAttack = null; f.landingTold = false;
      G.addCount('nightjarLandings');
      W.log('The Nightjar lands, and the whole peak shudders. Hit it while it\'s down here!', 'c-acc');
      console.log('[summit2] landed; hp', e.hp);
    }
  }
  function landedFrame(z, e, dt) {
    const f = z.fight;
    if (f.toPhase2) { f.toPhase2 = false; return beginPhase2(z, e); }
    f.t -= dt; f.attackT -= dt;
    if (f.attackT <= 0) {
      f.attackT = T.landedAttackEvery;
      const p = z.player, left = p.x < e.x;
      // Where you stand picks the attack, and each one's way out is the other one's ground (cold playtest
      // 2026-11-29: the old sweep covered half the peak from the pockets under the wings, and the old beak box
      // was 7 wide, so a 1-4 step sidestep stayed in it):
      //  - in close, in front of or behind its chest (within W.S(T.chest) columns of the beak): the beak strikes
      //    down (or up) the 5-column lane through YOUR column: a short step sideways gets you out;
      //  - further out along a wing: that wing sweeps everything round its outer half but never the chest strip:
      //    step in under its chest (at most a few steps from any cell it covers) or out past its reach.
      const chest = W.S(T.chest), inChest = Math.abs(p.x - e.x) <= chest;
      const kind = inChest ? 'beak' : 'wing';
      f.lastAttack = kind;
      let cells = [];
      if (kind === 'wing') {
        // every open cell within wingReach steps of the wing's outer half on the player's side, the chest strip left clear
        const reach = W.S(T.wingReach), near = new Map();
        let front = W.spriteCells(e).filter((c) => (left ? c.x < e.x - chest : c.x > e.x + chest)).map((c) => [c.x, c.y]);
        for (const [x, y] of front) near.set(x + ',' + y, 0);
        for (let d = 1; d <= reach; d++) {
          const next = [];
          for (const [x, y] of front) for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
            const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
            if (near.has(k) || !z.inside(nx, ny) || z.tileSolid(nx, ny) || W.occupies(e, nx, ny)) continue;
            if (Math.abs(nx - e.x) <= chest) continue;
            // the reach is shorter up and down (a row is about two columns tall)
            if (dy && d > Math.ceil(reach * 0.6)) continue;
            near.set(k, d); next.push([nx, ny]); cells.push({ x: nx, y: ny });
          }
          front = next;
        }
        W.log('It raises its ' + (left ? 'left' : 'right') + ' wing to sweep the stones on that side.', 'c-bad');
        setPose(e, z, left ? 'wingL' : 'wingR');
        z.float(left ? e.x - chest - W.S(5) : e.x + chest + W.S(5), e.y - 4, 'fwump', '#c8c0ff', T.wingTell);
        z.telegraph(cells, T.wingTell, (cs) => {
          if (z.fight && z.fight.st === 'landed' && (e.pose === 'wingL' || e.pose === 'wingR')) setPose(e, z, 'stand');
          if (!onCells(cs, z.player.x, z.player.y)) return;
          // knocked about (52 2c): flung out along the wing, away from the body you were hitting (brass: no shove)
          W.hurtPlayer(Math.max(1, Math.round(W.afterDef(DMG.wing))), 'a wing', { hit: true, knock: { dx: left ? -1 : 1, dy: 0, n: T.wingShove } });
          // failure points at the answer (52 rule 9): the strip under its chest is never swept
          hint(z, 'winghit', 'The wing sweeps everything on its side of the peak except right in under its chest.', 'c-bad', 20);
        });
      } else {
        // the beak's lane: your column +-2, from its body out to W.S(6) rows on your side (below it, or above it)
        const down = p.y >= e.y, px = Math.max(e.x - chest, Math.min(e.x + chest, p.x));
        cells = box(z, px - 2, down ? e.y + 1 : e.y - W.S(6), px + 2, down ? e.y + W.S(6) : e.y - 1, (x, y) => !W.occupies(e, x, y));
        W.log('It narrows its eyes at you and draws its head back.', 'c-bad');
        // the head drawn back (pose) and its eyeline down your column (H3 'lane')
        setPose(e, z, 'peck');
        z.telegraph(cells, T.beakTell, (cs) => {
          z.float(px, down ? e.y + 5 : e.y - 5, 'KRAK', '#ffcf6b', 0.7);
          if (z.fight && z.fight.st === 'landed' && e.pose === 'peck') setPose(e, z, 'stand');
          if (!onCells(cs, z.player.x, z.player.y)) return;
          // knocked down (52 2c): flat on the stones for T.beakDown s (brass: not knocked down)
          W.hurtPlayer(Math.max(1, Math.round(W.afterDef(DMG.beak))), 'its beak', { hit: true, down: T.beakDown });
          // no chain while you're down: its next attack starts no sooner than T.beakAfter s after you're up, so the next
          // tell always begins with you on your feet (cold playtest 2026-11-29: three beaks in a row from 156 to 4)
          if (z.fight) z.fight.attackT = Math.max(z.fight.attackT, T.beakDown + T.beakAfter);
          hint(z, 'beakhit', 'The beak comes straight down the line you were standing on. A few steps to one side and it misses.', 'c-bad', 20);
        }, '#b8b0ff', { style: 'lane' });
      }
    }
    if (f.t <= 0) takeOff(z, e);
  }

  // ---- phase 2: the song ----
  function beginPhase2(z, e) {
    const f = z.fight;
    z.data.checkpoint2 = true;
    f.songStarted = true; f.shadowOn = new Set(); f.snuffT = {}; f.sour = {};
    endPhase1Things(z, e);
    for (const b of braziersOf(z)) snuffBrazier(b, z);
    setPose(e, z, 'sing', PERCH);
    clearFootprint(z, e, 0);
    f.st = 'p2intro'; f.t = 0;
    console.log('[summit2] fight: phase 2 (the song); hp', e.hp);
    G.discover('n_song');
    say(z, [
      { who: 'the Nightjar', art: ART_SING, text: 'It hops back up onto the top of the peak and shakes out its feathers.\n\nThen it opens its beak and *sings*.' },
      { who: 'the Nightjar', art: ART_SING, text: 'The song is low and slow and very old. Every brazier on the peak goes out, and your lantern shrinks.' },
      { who: 'the Nightjar', art: ART_SING, text: '"Hush now, small one. Lie down. It is late, and it is going to stay late."' },
    ], null, () => offerLullaby(z, e, 'first'));
  }
  // The lullaby offer (all 7 notes). 'first' (phase 2 starts) begins verse 1 itself; later offers come from
  // nextVerse, after it has started the verse. The song goes on while the choice is up (walking away answers
  // nothing and must not stall the fight), and neither choice changes the verse count: the verse's parity
  // decides whether it ends in a peer or a search.
  function offerLullaby(z, e, why) {
    const f = z.fight;
    if (why === 'first') { f.verse = 1; verseStarts(z, e); }
    if (!hasAllNotes()) return;
    f.lullabyOffered = true;
    const text = why === 'first'
      ? 'The seven scraps of sheet music rustle in your pocket: do, re, mi, fa, sol, la, ti.\n\nIt\'s singing the night to sleep. Somebody could sing *it* to sleep.'
      : why === 'retry' ? 'The scraps of music are still in your pocket. The Nightjar is still singing. You could try again.'
        : 'The scraps of music rustle in your pocket again.';
    say(z, [{ who: '', art: ART_SING, text }], [
      { label: 'fight', fn: () => { f.declined++; } },
      { label: 'sing (the lullaby)', fn: () => sing(z, e) },
    ]);
  }
  function sing(z, e) {
    const f = z.fight;
    console.log('[summit2] the player sings in verse', f.verse);
    W.frozen = true;
    f.st = 'lullaby';
    G.ending.lullaby(() => {
      W.frozen = false;
      f.singFails++;
      f.st = 'sing'; f.t = T.verseTime; f.attackT = 1.5;   // the same verse, sung again from the start
      W.log('The Nightjar shakes its head and sings louder.', 'c-bad');
      console.log('[summit2] lullaby failed; fight resumes in verse', f.verse);
    });
  }
  function darkness(z, f) {
    // each verse: the arena gets darker and your light shrinks by T.verseDark, never below radius 1
    // (lightMod is re-applied every frame)
    // steadylight (the sanctuary lamp): the song dims your light half as much (a point every second verse)
    const v = Math.min(f.verse, 4), own = W.BASE_LIGHT + (G.stats().light || 0);
    const dim = G.hasAbility('steadylight') ? Math.floor(f.verse / 2) : f.verse;
    z.ambient = Math.max(0, 0.1 - v * 0.03);
    z.lightMod = { add: -Math.min(T.verseDark * dim, Math.max(0, own - 1)), t: 1 };
  }
  // A missed note of night: in an even verse the first two get up as note shades (at most 4 alive; they hum along,
  // see lullaby()); every other miss lies on the floor as a patch of night for T.notePatch s (patchFrame)
  function noteLands(z, x, y) {
    const f = z.fight; if (!f || !f.songStarted) return;
    if (!z.inside(x, y) || z.tileSolid(x, y)) return;
    const alive = z.entities.filter((s) => s.enemy === 'songshade' && !s.dead).length;
    const e = z.find('nightjar');
    if (f.shadesToRaise > 0 && alive < 4) {
      const p = nearestFree(z, x, y, (cx, cy) => (e && W.occupies(e, cx, cy)));
      const s = p && z.spawn({ kind: 'enemy', enemy: 'songshade', x: p.x, y: p.y });
      if (s) {
        s.engaged = true; f.shadesToRaise--;
        G.addCount('nightjarShadesRaised');
        z.float(p.x, p.y - 1, '♪', '#b0a6ff', 0.9);
        hint(z, 'shade', 'A note that missed you gets up off the stones and walks toward you, humming.', 'c-bad', 6);
        return;
      }
    }
    f.patches.push({ x, y, t: T.notePatch });
  }
  // patches of night: drawn as dark specks; standing in one dims your light a point (the `dark` status)
  function patchFrame(z, dt) {
    const f = z.fight, p = z.player;
    let on = false;
    for (const r of f.patches.slice()) {
      r.t -= dt;
      if (r.t <= 0) { f.patches.splice(f.patches.indexOf(r), 1); continue; }
      for (let dx = -1; dx <= 1; dx++) {
        const x = r.x + dx;
        if (!z.inside(x, r.y) || z.tileSolid(x, r.y)) continue;
        if (x === p.x && r.y === p.y) on = true;
        else if (z.los[r.y * z.w + x] === 1) z.float(x, r.y, dx ? '·' : '♪', '#4a4080', Math.min(0.12, r.t), true);
      }
    }
    f.patchDarkT = (f.patchDarkT || 0) - dt;
    // one stack at a time (it runs out just as the next is added), so a patch is -1, not -2
    if (on && f.patchDarkT <= 0) {
      f.patchDarkT = 0.62;
      W.status.add('dark', { n: 1, s: 0.6 });
      W.logOnce('nj-patch', 'You step into a patch of night where a note fell, and your light shrinks.', 'c-bad');
    }
  }
  // The lullaby: from verse T.drowsyFrom the song fills your drowsy meter (the engine's `drowsy`, which moving drains)
  // while you stand still, and each note shade within T.humRange hums along. Nodding off (the engine: down 2.5 s) and
  // it snaps at you where you lie.
  function lullaby(z, e, dt) {
    const f = z.fight, p = z.player;
    const moved = !f.lastPos || f.lastPos.x !== p.x || f.lastPos.y !== p.y;
    f.lastPos = { x: p.x, y: p.y };
    f.stillFor = moved ? 0 : f.stillFor + dt;
    if (f.verse < T.drowsyFrom) return;
    let gain = f.stillFor >= 0.4 ? T.lullaby : 0;
    const humming = z.entities.filter((s) => s.enemy === 'songshade' && !s.dead && man(s, p) <= W.S(T.humRange)).length;
    gain += T.hum * humming;
    if (!gain) return;
    const before = W.status.has('drowsy') ? W.status.get('drowsy').n : 0;
    if (G.buff('alert')) { if (gain >= T.lullaby) W.hint('The song washes over you, but the smelling salts keep your head clear.', 'nj-alert'); return; }
    const after = W.status.add('drowsy', { n: gain * dt });
    if (before < W.DROWSY_SLOW_AT && after >= W.DROWSY_SLOW_AT && f.drowsySaid !== f.verse) {
      f.drowsySaid = f.verse; G.addCount('nightjarDrowsy');
      W.hint(humming ? 'The song and the humming are getting into you. Your eyelids are heavy, and your legs are slow.' : 'The song gets into you while you stand still. Your eyelids are heavy, and your legs are slow.');
    }
    if (before > W.DROWSY_AFTER + 10 && after <= W.DROWSY_AFTER + 1 && W.status.has('down')) {
      G.addCount('nightjarNodded');
      console.log('[summit2] the player nodded off in verse', f.verse);
      W.log('"There. Asleep at last." Its head comes down at you.', 'c-bad');
      const px = p.x, py = p.y;
      z.telegraph(box(z, px - 3, py - 2, px + 3, py + 2, (x, y) => !W.occupies(e, x, y)), T.snapTell + 0.3, (cs) => {
        if (onCells(cs, z.player.x, z.player.y)) hurt(DMG.snap, 'its beak');
        z.float(px, py, 'SNAP', '#ffcf6b', 0.6);
      }, '#e76f51');
    }
  }
  // A new verse begins: from the second verse the song puts out one more brazier (the lit one furthest from
  // you, so keeping all four going is a walk). In every even verse the first two notes that miss you get up as
  // note shades (noteLands).
  function verseStarts(z, e) {
    const f = z.fight;
    f.st = 'sing'; f.t = T.verseTime; f.attackT = 1.5;
    if (f.verse >= 2) {
      const lit = braziersOf(z).filter((b) => b.isLit);
      if (lit.length) {
        const b = lit.sort((p, q) => man(q, z.player) - man(p, z.player))[0];
        snuffBrazier(b, z, 'The song rolls over a brazier, and the fire goes out.');
        console.log('[summit2] verse', f.verse, 'snuffs', b.id);
      }
    }
    f.shadesToRaise = f.verse >= 2 && f.verse % 2 === 0 ? 2 : 0;
  }
  // The notes of one volley: slow bolts out of the beak (from the cell of the bird that lines up with where each is
  // aimed, nearest the beak), one at you and the rest at cells beside you, a fan.
  function singNotes(z, e) {
    const f = z.fight, p = z.player;
    const count = f.verse >= 6 ? 4 : f.verse >= 3 ? 3 : 2;
    const cells = W.spriteCells(e);
    const offs = [0, W.S(3), -W.S(3), W.S(6), -W.S(6)];
    let n = 0;
    for (let k = 0; k < count; k++) {
      const tx = p.x + offs[k], ty = p.y;
      const o = alignedFrom(z, cells, tx, ty, { x: e.x, y: e.y }, W.S(3));
      if (!o) continue;
      z.projectile({ x: o.x, y: o.y, dx: o.dx, dy: o.dy, speed: T.noteSpeed, range: Math.ceil(o.n / z.scale) + 6, glyph: '♪', color: '#c8beff',
        damage: DMG.note, fromPlayer: false, name: 'a note of night', by: e, note: true,
        light: { radius: 1.2, color: '#8c7ee0', intensity: 0.7, flicker: 0.2 },
        onHit: (target, zz, q) => { if (target === 'player') q.hitYou = true; return false; },
        onEnd: (zz, q) => { if (!q.hitYou && zz === W.zone) noteLands(zz, q.x, q.y); } });
      n++;
    }
    if (n) z.float(e.x, e.y + 1, '♪ ♪', '#c8beff', 0.7);
    if (!f.notesSaid) { f.notesSaid = true; W.log('Notes of night drift out of its beak and come floating at you.', 'muted'); }
  }
  function singFrame(z, e, dt) {
    const f = z.fight;
    if (f.toSwallow) return swallow(z, e);
    darkness(z, f);
    lullaby(z, e, dt);
    f.t -= dt; f.attackT -= dt;
    // a long song: the night gets so deep that it hurts (so the fight can't be waited out)
    if (f.verse > T.deepAfter) {
      drain(z, dt, 'deep', T.deep * (f.verse - T.deepAfter) * G.stats().maxHp, 'the deep night', '~night~', '#8c7ee0');
      if (f.deepSaid !== f.verse) { f.deepSaid = f.verse; if (f.verse === T.deepAfter + 1) G.addCount('nightjarDeepNight'); W.log(f.verse === T.deepAfter + 1 ? 'The song has gone on so long that the night itself aches, firelight or no. Every verse it sings will make it deeper.' : 'Another verse, and the night aches deeper. The fires don\'t touch it.', 'c-bad'); }
    }
    if (f.attackT <= 0) {
      f.attackT = Math.max(T.noteMin, T.noteEvery - T.noteDown * f.verse);
      singNotes(z, e);
    }
    if (f.t > 0) return;
    // the verse ends. All four fires burning: it loses the tune (damage) and goes straight to the lean.
    const lit = braziersOf(z).filter((b) => b.isLit).length;
    if (lit === 4) {
      G.addCount('nightjarFaltered');
      const n = hurtBird(z, e, T.falter, '#ffb347');
      W.hint('With all four fires burning, it loses the tune and stops on a sour note.');
      console.log('[summit2] verse', f.verse, 'ends with all four lit: the song falters,', n, 'damage, hp', e.hp);
      if (f.toSwallow) return swallow(z, e);
      return leanDown(z, e);
    }
    // after an even verse it searches for you with its eyes; after an odd one it leans down
    if (f.verse % 2 === 0) return startSearch(z, e);
    leanDown(z, e);
  }
  // Every lean: its head's footprint shown as a shadow growing on the stones (H3 'shadow'). Every second lean is a
  // listen (eyes shut, the song stops: keep quiet) instead of a peer (eyes open: keep still).
  function leanDown(z, e) {
    const f = z.fight;
    f.st = 'leanWarn'; f.t = T.leanWarn;
    f.leans++; f.listenNext = f.leans % 2 === 0;
    if (e.pose !== 'sing') setPose(e, z, 'sing', PERCH);
    const ghost = { x: LEAN_AT.x, y: LEAN_AT.y, sprite: POSE.lean, spriteAnchor: ANCHOR.lean };
    z.telegraph(W.spriteCells(ghost).filter((c) => !W.occupies(e, c.x, c.y)).map((c) => ({ x: c.x, y: c.y })), T.leanWarn, () => {}, '#14102a', { style: 'shadow' });
    W.log(f.listenNext ? 'The song stops. It shuts its eyes tight and leans down, listening.' : 'The song stops, and it leans down to see whether you are asleep yet.', 'c-acc');
  }

  // ---- the searching verse: a curtain of moonlight sweeps the peak, once from each side ----
  // Shade: a boulder or a brazier blocks the light for the T.searchShade cells behind it (downstream of the
  // curtain) in its own rows. The curtain is drawn as a telegraph with the shaded cells left out, so the safe
  // pockets read at a glance; a fainter band shows where it is about to be.
  function searchBlockers(z) {
    const out = [];
    for (const [id, x, y, w, h] of S2_ROCKS) for (let j = y; j < y + h; j++) out.push({ id, x0: x, x1: x + w - 1, y: j, cx: x + (w - 1) / 2 });
    for (const b of braziersOf(z)) out.push({ id: b.id, x0: b.x, x1: b.x, y: b.y, brazier: true, cx: b.x });
    return out;
  }
  // the blocker that shades (x, y) from a curtain moving in dir, or null
  function shadeOf(z, x, y, dir) {
    const L = W.S(T.searchShade);
    for (const o of z.fight.searchBlock) {
      if (o.y !== y) continue;
      if (dir > 0 ? x > o.x1 && x <= o.x1 + L : x < o.x0 && x >= o.x0 - L) return o;
    }
    return null;
  }
  function searchShaded(z, x, y, dir) { return !!shadeOf(z, x, y, dir); }
  // It remembers where you hid (habit, 52 4.6): the search after one where you hid behind a boulder or a brazier
  // starts from the side that lights that spot, and its eyes turn to it during the lead-in.
  function startSearch(z, e) {
    const f = z.fight;
    f.st = 'search'; f.searchPass = 0; f.searchDir = Math.random() < 0.5 ? 1 : -1;
    f.searchBlock = searchBlockers(z); f.searchFound = false; f.hidThisSearch = null;
    const mem = f.lastHide; f.lastHide = null; f.searchLookT = 0;
    if (mem) {
      f.searchDir = -mem.dir;
      f.searchLookT = T.searchTell;
      G.addCount('nightjarRemembered');
      console.log('[summit2] the search starts from the', f.searchDir > 0 ? 'west' : 'east', 'to light', mem.id, 'where the player hid last time');
    }
    beginPass(z);
    setPose(e, z, mem ? (mem.x < PERCH.x ? 'lookW' : 'lookE') : 'stand', PERCH);
    G.addCount('nightjarSearches');
    W.hint('The song stops. It opens its eyes wide and looks for you, and cold white moonlight comes across the peak from the ' + (f.searchDir > 0 ? 'west (left)' : 'east (right)') + '. The boulders and the braziers throw long shadows away from it.');
    if (mem) W.log(G.count('nightjarRemembered') > 1 ? 'It looks at the ' + mem.what + ' you hid behind last time.' : 'It looks straight at the ' + (mem.what === 'boulder' ? 'rock' : mem.what) + ' you hid behind last time.', 'c-bad');
    console.log('[summit2] searching verse after verse', f.verse, 'from', f.searchDir > 0 ? 'west' : 'east');
  }
  function beginPass(z) {
    const f = z.fight;
    // the curtain's leading column starts off the peak, T.searchTell s of travel away from the first floor column
    const lead = W.S(T.searchSpeed) * T.searchTell;
    f.searchX = f.searchDir > 0 ? 2 - lead : z.w - 3 + lead;
    f.searchCaught = false; f.searchPause = 0; f.passHid = null; f.passCrossed = false;
  }
  function clearBand(z, f) {
    for (const k of ['bandTg', 'bandWarn']) { const i = z.telegraphs.indexOf(f[k]); if (i >= 0) z.telegraphs.splice(i, 1); f[k] = null; }
  }
  function searchFrame(z, e, dt) {
    const f = z.fight, dir = f.searchDir, w = W.S(T.searchWidth), p = z.player;
    darkness(z, f);
    clearBand(z, f);
    if (f.searchLookT > 0 && (f.searchLookT -= dt) <= 0) setPose(e, z, 'stand', PERCH);
    if (f.searchPause > 0) {
      f.searchPause -= dt;
      if (f.searchPause <= 0) beginPass(z);
      return;
    }
    f.searchX += dir * W.S(T.searchSpeed) * dt;
    const lead = Math.round(f.searchX);
    const lit = [], warn = [];
    for (let k = 0; k < w; k++) {
      const x = lead - dir * k;
      if (x < 0 || x >= z.w) continue;
      for (let y = 0; y < z.h; y++) if (!z.tileSolid(x, y) && !W.occupies(e, x, y) && !searchShaded(z, x, y, dir)) lit.push({ x, y });
    }
    for (let k = 1; k <= W.S(2); k++) {
      const x = lead + dir * k;
      if (x < 0 || x >= z.w) continue;
      for (let y = 0; y < z.h; y++) if (!z.tileSolid(x, y) && !W.occupies(e, x, y) && !searchShaded(z, x, y, dir)) warn.push({ x, y });
    }
    // real moonlight (H3 'light'), the shaded cells left out; a fainter band ahead of it
    if (lit.length) f.bandTg = z.telegraph(lit, 99, () => {}, '#eef2ff', { style: 'light', light: { color: '#dfe6ff', intensity: 1.0 } });
    if (warn.length) f.bandWarn = z.telegraph(warn, 99, () => {}, '#8f9ad0', { style: 'light', light: { color: '#8f9ad0', intensity: 0.35 } });
    // caught in the moonlight: it snaps at you (once a pass); the search goes on
    if (!f.searchCaught && onCells(lit, p.x, p.y)) {
      f.searchCaught = true; f.searchFound = true;
      G.addCount('nightjarSawYou');
      console.log('[summit2] the searching light found the player at', p.x + ',' + p.y);
      searchSnap(z, e);
      W.hint(caughtWhy(z, p, dir));
    }
    // once the curtain has gone past you unseen: where you hid (for next time)
    if (!f.passCrossed && (dir > 0 ? lead - w >= p.x : lead + w <= p.x)) {
      f.passCrossed = true;
      if (!f.searchCaught) { const o = shadeOf(z, p.x, p.y, dir); if (o) f.hidThisSearch = { id: o.id, dir, x: o.cx, what: o.brazier ? 'brazier' : 'boulder' }; }
    }
    const past = dir > 0 ? lead - w > z.w - 2 : lead + w < 1;
    if (!past) return;
    clearBand(z, f);
    f.searchPass++;
    if (f.searchPass >= 2) {
      if (!f.searchFound) { f.lastHide = f.hidThisSearch; return leanDown(z, e); }
      // it found you: it knows you're awake, so there's no peer (and no doze) this time, and the song skips a
      // verse ahead (the night deepens sooner: darkness, drowsiness and the deep night all count verses). The
      // skip keeps the verse even, so the next verse ends in a search too: once it knows you're awake it keeps
      // looking until a search misses you. Bots: a player who never hides dies (50-pilot-redesign.md "summit").
      W.log('It knows you\'re awake now. It doesn\'t bother leaning down, and starts the next verse louder.', 'c-bad');
      console.log('[summit2] the search found the player: no peer after verse', f.verse, '- the song skips a verse');
      f.verse++;
      return nextVerse(z, e);
    }
    f.searchDir = -dir; f.searchPause = T.searchTurn;
    W.hint('It turns its head, and the moonlight comes back from the ' + (f.searchDir > 0 ? 'west (left)' : 'east (right)') + '. The shadows swing round to the ' + (f.searchDir > 0 ? 'east' : 'west') + ' side of everything.');
  }
  // What the searching light caught you doing (failure shows what was missing): beside something solid but on its
  // moonlit side, or out in the open.
  function caughtWhy(z, p, dir) {
    const side = dir > 0 ? 'west' : 'east', away = dir > 0 ? 'east' : 'west';
    for (const o of z.fight.searchBlock) {
      if (o.y !== p.y) continue;   // the same rows searchShaded shades
      const upstream = dir > 0 ? p.x < o.x0 && p.x >= o.x0 - W.S(T.searchShade) : p.x > o.x1 && p.x <= o.x1 + W.S(T.searchShade);
      if (upstream) return 'You were on the ' + side + ' side of the ' + (o.brazier ? 'brazier' : 'boulder') + ', where the moonlight hits it. Its shadow falls ' + away + ' of it.';
    }
    return 'Out in the open, there is nothing between you and the moonlight.';
  }
  // a snap during the search: the same bite as a peer's snap, but the search carries on afterwards
  function searchSnap(z, e) {
    W.log(G.pick(['"There you are."', '"I see you, small one."']) + ' Its head snaps toward you!', 'c-bad');
    const px = z.player.x, py = z.player.y;
    z.telegraph(box(z, px - 3, py - 2, px + 3, py + 2, (x, y) => !W.occupies(e, x, y)), T.snapTell, (cs) => {
      if (onCells(cs, z.player.x, z.player.y)) hurt(DMG.snap, 'its beak');
      z.float(px, py, 'SNAP', '#ffcf6b', 0.6);
    }, '#e76f51');
  }

  // the bird snaps at where you stand, then rears up
  function snapAt(z, e, why) {
    const f = z.fight;
    f.st = 'snap'; f.t = T.snapTell + 0.2;
    if (why) W.log(why, 'c-bad');
    const px = z.player.x, py = z.player.y;
    z.telegraph(box(z, px - 3, py - 2, px + 3, py + 2, (x, y) => !W.occupies(e, x, y)), T.snapTell, (cs) => {
      if (onCells(cs, z.player.x, z.player.y)) hurt(DMG.snap, 'its beak');
      z.float(px, py, 'SNAP', '#ffcf6b', 0.6);
    }, '#e76f51');
  }
  function leanFrame(z, e, dt) {
    const f = z.fight;
    darkness(z, f);
    // the song has stopped while it listens: no lullaby then (you may move about)
    if (f.st !== 'listen') lullaby(z, e, dt);
    f.t -= dt;
    const p = z.player;
    if (f.st === 'leanWarn') {
      if (f.t > 0) return;
      setPose(e, z, f.listenNext ? 'listen' : 'lean', LEAN_AT);
      clearFootprint(z, e, DMG.leanDown);
      if (f.listenNext) {
        // the listen: eyes shut, so you may move, but it hears a blow, food, a flash or a spell (W.habit and the
        // meleeHit listener below set f.noise)
        f.st = 'listen'; f.t = T.listenTime; f.noise = null;
        f.noiseBase = { eat: W.habit.count('eat'), cast: W.habit.count('cast'), flash: W.habit.count('flash') };
        G.addCount('nightjarListened');
        z.float(e.x, e.y - 3, '. . .', '#e8ecff', 1.2);
        W.log(G.count('nightjarListened') > 1 ? 'Its eyes are shut, and it\'s listening.' : 'Its eyes are shut tight, and it holds its breath, listening for you.', 'c-acc');
        return;
      }
      f.st = 'peer'; f.t = T.peerTime; f.still = { x: p.x, y: p.y };
      say0(z, e);
      return;
    }
    if (f.st === 'listen') {
      const b = f.noiseBase;
      const heard = f.noise || (W._eat && 'food') || (W.habit.count('eat') > b.eat && 'food') || (W.habit.count('cast') > b.cast && 'a spell') || (W.habit.count('flash') > b.flash && 'the flash');
      if (heard) {
        G.addCount('nightjarHeardYou');
        console.log('[summit2] it heard', heard, 'while listening');
        return snapAt(z, e, (heard === 'food' ? 'It hears you eating, ' : heard === 'a spell' ? 'It hears the spell, ' : heard === 'the flash' ? 'It hears the jar go off, ' : 'It hears the blow, ') + 'and its head snaps toward the sound!' + (G.count('nightjarHeardYou') > 1 ? ' "Sleeping things are quiet, small one."' : ''));
      }
      if (f.t > 0) return;
      setPose(e, z, 'doze', LEAN_AT);
      f.st = 'dozing'; f.t = T.dozeTime; f.leanDmg = 0; f.dozeHit = false;
      e.helpless = 'dozing';
      G.addCount('nightjarDozed');
      W.log('It hears nothing at all. Its face sinks onto the stones, and it starts to snore.', 'c-acc');
      console.log('[summit2] dozing after a quiet listen; hp', e.hp);
      return;
    }
    if (f.st === 'peer') {
      if (p.x !== f.still.x || p.y !== f.still.y) {
        G.addCount('nightjarSawYou');
        f.peerSnaps = (f.peerSnaps || 0) + 1;
        console.log('[summit2] the player moved while it peered: snap', f.peerSnaps);
        // from the second time it says what gave you away (failure shows what was missing, 51-bosses-economy.md rule 5)
        return snapAt(z, e, 'It sees you move, and its head snaps toward you!' + (f.peerSnaps > 1 ? ' "Sleeping things don\'t move, small one."' : ''));
      }
      if (f.t > 0) return;
      // kept still: it dozes off with its face on the stones. Blows to the face land double (nightjarDamaged).
      setPose(e, z, 'doze', LEAN_AT);
      f.st = 'dozing'; f.t = T.dozeTime; f.leanDmg = 0; f.dozeHit = false;
      e.helpless = 'dozing';   // the felling axe's `woodsman` reads it
      G.addCount('nightjarDozed');
      W.log('Its great face comes right down onto the stones, close enough to touch. Its eyes slide shut, and it starts to snore.', 'c-acc');
      console.log('[summit2] dozing; hp', e.hp);
      return;
    }
    if (f.st === 'dozing') {
      if (f.toSwallow) return swallow(z, e);
      f.zzz = (f.zzz || 0) - dt;
      if (f.zzz <= 0) { f.zzz = 0.9; z.float(e.x + 6, e.y - 2, 'z', '#9a92d8', 0.9); }
      if (f.leanDmg >= T.leanCap) { W.log('It snorts, half wakes, and jerks its head away!', 'c-ff'); return rear(z, e); }
      if (f.t > 0) return;
      W.log('It wakes up with a start.', 'c-bad');
      console.log('[summit2] doze over;', f.leanDmg, 'face damage this doze');
      return rear(z, e);
    }
    if (f.st === 'snap' && f.t <= 0) return rear(z, e);
    if (f.st === 'rear' && f.t <= 0) nextVerse(z, e);
  }
  // back up on the rim, and the next verse (with the lullaby offer when it is due)
  function nextVerse(z, e) {
    const f = z.fight;
    setPose(e, z, 'sing', PERCH);
    clearFootprint(z, e, 0);
    f.verse++;
    verseStarts(z, e);
    if (hasAllNotes()) {
      // after a failed song: every 2nd verse; after choosing to fight: once more, on verse 4
      const due = f.singFails > 0 ? f.verse % 2 === 0 : f.declined === 1 && f.verse === 4;
      if (due) offerLullaby(z, e, f.singFails > 0 ? 'retry' : 'again');
    }
  }
  function say0(z) {
    W.log(G.pick(['"Are you asleep yet, small one?"', '"Hush. Is it sleeping?"', '"There. Nearly asleep, I think."']), 'c-acc');
  }
  function rear(z, e) {
    const f = z.fight;
    f.st = 'rear'; f.t = T.rearTell; e.helpless = false;
    if (e.pose !== 'lean') setPose(e, z, 'lean', LEAN_AT);
    // the head's shadow on the stones as it rears up and comes down again (H3 'shadow')
    z.telegraph(box(z, e.x - W.S(3), e.y + 1, e.x + W.S(3), e.y + W.S(3)), T.rearTell, (cs) => { if (onCells(cs, z.player.x, z.player.y)) hurt(DMG.rear, 'its beak'); }, '#14102a', { style: 'shadow' });
    W.log('It snaps its beak and rears back up!', 'c-bad');
  }
  function swallow(z, e) {
    const f = z.fight;
    f.st = 'swallow';
    console.log('[summit2] nightjar at 0 hp: swallowing the player');
    for (const s of z.entities) if (s.enemy === 'songshade') s.dead = true;
    z.entities = z.entities.filter((s) => !s.dead);
    say(z, [
      { who: 'the Nightjar', art: ART_AWAKE, text: 'The Nightjar sways. Stars are falling out of its feathers like snow.\n\nIt\'s too big to fall over, though.' },
      { who: 'the Nightjar', art: ART_OPEN, text: 'It looks at you for a long time. Then it opens its beak wider and wider.\n\nInside, a long way down, something is glowing.' },
      { who: '', text: 'It swallows you whole.\n\nOn the way down you fall through a cloud of fireflies it must have swallowed years ago, and they all crowd into your jar.' },
    ], null, () => {
      // its drop (51-bosses-economy.md 1.6): the fireflies it had swallowed, which count toward the sun inside
      G.gain(SWALLOWED_FF); G.setFlag('nightjarHoardGiven');
      console.log('[summit2] swallowed: +' + SWALLOWED_FF + ' fireflies into the jar, now', G.ff());
      G.setFlag('nightjarDown');
      G.addCount('nightjarSwallowed');
      z.data.swallowed = true;
      e.dead = true; z.entities = z.entities.filter((x) => x !== e);
      G.ending.startInside();
    });
  }

  // The dark peak (no reveal yet): see DARK.
  function darkFrame(z, e, dt) {
    const f = z.fight;
    e.engaged = false;   // no target bar; its breath keeps you 'in combat' (no regen) by itself
    if (!f.breathing) {
      if (z.player.y > WAKE_Y) return;
      f.breathing = true; f.t = DARK.first; f.breaths = 0; f.warned = false;
      W.log('Something huge is breathing in the dark ahead of you, slow and deep. You can\'t see where it ends.', 'c-bad');
      console.log('[summit2] dark peak (no summitOpen): it starts breathing on the player at', z.player.x + ',' + z.player.y);
    }
    f.t -= dt;
    if (!f.warned && f.t <= DARK.warn) { f.warned = true; W.log('The dark draws in a long breath, and the air pulls past you toward it.', 'c-acc'); }
    if (f.t > 0) return;
    const frac = DARK.frac[Math.min(f.breaths, DARK.frac.length - 1)];
    f.breaths++; f.t = DARK.every; f.warned = false;
    W.modLight(1 - (W.BASE_LIGHT + (G.stats().light || 0)), 2);
    W.log(f.breaths === 1 ? 'It breathes out. The cold of it blows your lantern down to a coal and goes right through you.' : 'It breathes out again, colder.', 'c-bad');
    const n = Math.ceil(G.stats().maxHp * frac);
    console.log('[summit2] dark peak: breath', f.breaths, 'for', n, 'hp (' + Math.round(frac * 100) + '% of max), hp before', G.state.hp);
    W.hurtPlayer(n, 'its breath');
  }

  // What the bird is doing, and any steady drain on you, on its bar (the HUD and the fight strip under the map
  // show e.name), so damage that isn't a telegraphed hit always has a name where you are looking. The drain
  // comes first so the HUD's 22 columns keep it. Old Gulp does the same with his wetness.
  function statusName(z, f, e) {
    const pc = (k) => Math.round(k * 100) + '%/s';
    const lit = braziersOf(z).filter((b) => b.isLit).length;
    switch (f.st) {
      case 'fly':
        if (f.coldRate) return 'Nightjar · COLD ' + pc(f.coldRate) + ' (every fire out)';
        if (f.inShadow) return 'Nightjar · ITS SHADOW: cold ' + pc(T.chill);
        if (f.dip) return 'Nightjar · LOW over a fire';
        if (!lit) return 'Nightjar · every fire out';
        if (e && e.carrying) return 'Nightjar · carrying fire (' + lit + ' of 4 lit)';
        return 'Nightjar · aloft (' + lit + ' of 4 fires)';
      case 'rise': return 'Nightjar · aloft';
      case 'descend': return 'Nightjar · coming down';
      case 'landed': return 'Nightjar · landed';
      case 'sing': case 'p2intro':
        if (f.verse > T.deepAfter) return 'Nightjar · DEEP NIGHT ' + pc(T.deep * (f.verse - T.deepAfter)) + ' (verse ' + f.verse + ')';
        return 'Nightjar · singing, verse ' + f.verse;
      case 'search': return 'Nightjar · searching';
      case 'leanWarn': return f.listenNext ? 'Nightjar · leaning down, eyes shut' : 'Nightjar · peering';
      case 'peer': return 'Nightjar · peering (eyes open)';
      case 'listen': return 'Nightjar · LISTENING (eyes shut)';
      case 'dozing': return 'Nightjar · dozing';
      case 'snap': case 'rear': return 'Nightjar · awake';
      default: return 'Nightjar';
    }
  }
  function fightFrame(z, dt) {
    const f = z.fight; if (!f) return;
    const e = z.find('nightjar'); if (!e) return;
    e.zoneFight = f;
    if (f.st !== 'dark') e.name = statusName(z, f, e);
    e.engaged = !['sleep', 'intro', 'dark'].includes(f.st); e.lostT = 0;   // keeps G.inCombat (no regen) for the whole fight
    if (G.ui.dialogOpen && G.ui.dialogOpen()) return;
    // the fight's own clock: the onFrame dt, which the hourglass (G.slowAll) slows; sour fires and the repel cool-down
    // count on it, so they slow with the bird
    f.clock += dt;
    switch (f.st) {
      case 'dark': darkFrame(z, e, dt); break;
      case 'sleep':
        if (z.player.y <= WAKE_Y) {
          z.data.metNightjar = true;
          { const r = summit1Respawn(); W.setRespawn(r.zone, r.x, r.y); console.log('[summit2] met the Nightjar: respawn at the top of the road', r.x + ',' + r.y); }
          G.meet('nightjar'); G.discover('n_nightjar');
          f.st = 'intro';
          say(z, [
            { who: '', art: ART_SLEEP, text: 'There it is.\n\nThe Nightjar is sitting on the very top of the world with its wings spread over the peak like a blanket. It\'s bigger than a barn.' },
            { who: '', art: ART_SLEEP, text: 'It\'s asleep. Every time it breathes out, gold light leaks from the corner of its beak, and the fireflies in your jar all turn to look.' },
            { who: 'the Nightjar', art: ART_AWAKE, text: 'Mm.\n\nOh. It is a small one, with a jar.\n\nYou have come to take it back, haven\'t you. You are all so LOUD about the morning.' },
            { who: 'the Nightjar', art: ART_AWAKE, text: 'No. It is quiet now. It is finally quiet. Go home, small one. Go to sleep. Everyone else has.' },
          ], null, () => startPhase1(z, e));
        }
        break;
      case 'wake':
        G.meet('nightjar');
        say(z, [{ who: 'the Nightjar', art: ART_AWAKE, text: G.pick(['You again. You are very persistent for something so small.', 'Back again? The night is patient.', 'Still awake? Hm.']) }], null, () => startPhase1(z, e, true));
        f.st = 'intro';
        break;
      case 'p2start':
        G.meet('nightjar');
        f.songStarted = true;
        for (const b of braziersOf(z)) snuffBrazier(b, z);
        setPose(e, z, 'sing', PERCH);
        clearFootprint(z, e, 0); // a saved position under the sing sprite would trap the player inside the bird
        f.st = 'p2intro';
        say(z, [{ who: 'the Nightjar', art: ART_SING, text: 'The Nightjar is already singing when you reach the top. It doesn\'t stop, or even look at you.' }], null, () => offerLullaby(z, e, 'first'));
        break;
      case 'rise':
        f.t -= dt;
        if (f.t <= 0) { takeOff(z, e, true); W.hint('It lifts off the peak. Its shadow sweeps across the stones, and any light it passes over goes out.'); G.discover('n_braziers'); }
        break;
      case 'fly': flyFrame(z, e, dt); break;
      case 'descend': descendFrame(z, e, dt); break;
      case 'landed': landedFrame(z, e, dt); break;
      case 'sing': singFrame(z, e, dt); break;
      case 'search': searchFrame(z, e, dt); break;
      case 'leanWarn': case 'peer': case 'listen': case 'dozing': case 'snap': case 'rear': leanFrame(z, e, dt); break;
      default: break;
    }
    if (W.zone !== z || !z.fight) return;
    // what the fight leaves lying about: phase 1's floor fires and smothered braziers, phase 2's patches of night;
    // the embers' sparks behind them
    if (f.fires.length) firesFrame(z, dt);
    if (!f.songStarted && ['fly', 'descend', 'landed'].includes(f.st)) smotherFrame(z, dt);
    if (f.patches.length) patchFrame(z, dt);
    for (const q of z.projectiles) if (q.ember && !G.flag('reduceFlicker') && Math.random() < dt * 14) {
      const sx = q.x - q.dx, sy = q.y - q.dy;
      if (z.inside(sx, sy) && z.los[sy * z.w + sx] === 1) z.float(sx, sy, G.pick(['\'', '`', ',', '.']), G.pick(['#ffb040', '#ff7a30', '#ffe08a']), 0.3, true);
    }
  }
  // the listen: any blow you strike is a noise it hears (hitting its own face is handled in nightjarDamaged)
  G.on('meleeHit', (info) => {
    const z = info && info.z;
    if (z && z.id === 'summit2' && z.fight && z.fight.st === 'listen') z.fight.noise = z.fight.noise || 'a blow';
  });
  // The flash: in phase 1 it knocks the shadow off a lit brazier (repel). In phase 2 it is the wrong tool: while
  // it peers it shuts its eyes in time and snaps; while it dozes a flash that reaches its eyes wakes it, and it
  // rears (a rule against the habit every earlier boss rewarded, 51-bosses-economy.md 1.6).
  G.on('flash', (z) => {
    if (!z || z.id !== 'summit2' || !z.fight) return;
    const e = z.find('nightjar'); if (!e) return;
    e.stun = 0;   // it does not get dazed; it is the night
    const f = z.fight;
    if (f.st === 'fly') return repel(z, e);
    if (f.st !== 'dozing' && f.st !== 'peer') return;
    if (!eyeCells(e).some((c) => W.inFlash(c.x, c.y, z))) return;
    if (f.st === 'peer') { G.addCount('nightjarSawYou'); return snapAt(z, e, 'It squeezes its eyes shut before the light gets there, and snaps at you!'); }
    G.addCount('nightjarWoken');
    console.log('[summit2] a flash woke it from its doze; face damage this doze', f.leanDmg);
    W.hint('It opens one eye. "That\'s not sleeping, small one."');
    rear(z, e);
  });
  G.registerZone({
    id: 'summit2', name: 'the peak', scale: 2, music: ['peak', 'summit'], ambient: 0.1, ambientColor: '#7a80c0',
    map: S2_MAP, legend: Object.assign({}, ROCKY, {
      '^': { tile: '^', name: 'the rim', color: ['#8e93a3', '#7f8494'], desc: 'The edge of the peak, with a long drop beyond it.' },
      B: { tile: '^', glyph: '#', name: 'a boulder', opaque: true, shelter: true, color: ['#a3a8b8', '#969bab'], desc: 'A boulder the size of a cart, frozen to the stones. There\'s room to crouch behind it.' },
      h: { tile: '.', name: 'a nightjar-shaped hollow', color: ['#2a2548', '#241f40'], glyphs: '.:',
        desc: 'The stone is worn smooth here, and it\'s still cool and dim.',
        onStep: () => {
          if (!G.sky.sunUp()) return W.logOnce('hollow_night', 'The hollow is as dark as everything else on the mountain tonight.', 'muted');   // its secret is by day
          if (G.findSecret('day_hollow')) G.ui.dialog([{ who: '', text: 'You sit down in the hollow. It\'s cool and a bit dark, the only dark place left on the mountain.\n\nIt was made for a bird the size of a barn, so there\'s a lot of room.' }]);
        } } }),
    entities: S2_ENTS.concat([
      bossSpec(),
      // post-game: the Nightjar as a friend (lullaby ending), or a much smaller nightjar (fight ending)
      { kind: 'npc', id: 'nightjar_friend', x: PERCH.x, y: PERCH.y, name: 'the Nightjar', glyph: 'v', color: '#6d63b8',
        when: () => dawn() && G.flag('endingLullaby'),
        sprite: POSE.sleep, spriteAnchor: ANCHOR.sleep, footprint: true, spriteColor: (c, i, j, e) => nightjarColor(c, i, j, e),
        talk: (e) => friendTalk(e) },
      { kind: 'npc', id: 'nightjar_small', x: 60, y: 4, name: 'a nightjar (small now)', glyph: 'v', color: '#7d74c0',
        when: () => dawn() && G.flag('endingFight'),
        desc: 'An ordinary-sized nightjar, sulking on a rock at the edge of the peak.',
        talk: (e) => smallTalk(e) },
    ]),
    spawn: { x: S2_ARRIVE.x, y: S2_ARRIVE.y },
    entries: { bottom: { x: S2_ARRIVE.x, y: S2_ARRIVE.y } },
    onEnter(z) {
      G.discover('n_summit2');
      W.frozen = false;
      // a save from the old scale-1 peak keeps an old position: start at the top of the road (`oldMap` is set at load, below)
      if (z.data.oldMap) {
        if (z.player.x !== S2_ARRIVE.x || z.player.y !== S2_ARRIVE.y) { console.log('[summit2] old (scale-1) save at', z.player.x + ',' + z.player.y, '-> bottom'); W.teleport(S2_ARRIVE.x, S2_ARRIVE.y); }
        delete z.data.oldMap;
      }
      if (dawn()) { daylightPeak(z); return; }
      const e = z.find('nightjar');
      if (!e) return;
      z.fight = freshFight(z);
      // dark peak: no gold thread from the beak, no starlight (ambient 0: the night's ambient light would show the
      // whole bird), so it is drawn only where your own light falls on it
      // and nothing names it yet: no first-sight line, no 'Nightjar' over a boss bar (the reveal names it)
      if (z.fight.st === 'dark') { e.light = null; e.spriteAlways = false; z.ambient = 0; e.name = 'something in the dark'; e.desc = null; e.boss = false; }
      else if (z.data.checkpoint2) e.hp = P2_HP;
      if (z.data.metNightjar) { const r = summit1Respawn(); W.setRespawn(r.zone, r.x, r.y); }
      e.zoneFight = z.fight;
      console.log('[summit2] entered; fight state', z.fight.st, 'hp', e.hp);
    },
    onExit(z) {
      W.frozen = false;
      if (z.fight && z.fight.st !== 'sleep' && z.fight.st !== 'swallow') console.log('[summit2] left mid-fight in state', z.fight.st);
    },
    onFrame(z, dt) { if (!dawn()) fightFrame(z, dt); },
  });

  // Saves from before the scale-2 rebuild: the zone memory still has the old map's width at load, before the
  // engine re-enters the zone and forgets the old fog. The respawn point may also be an old summit1 cell.
  G.on('load', () => {
    let old1 = false;
    for (const [id, w] of [['summit1', S1W], ['summit2', S2W]]) {
      const m = G.state.zoneMemory && G.state.zoneMemory[id];
      if (!(m && m.w && m.w !== w)) continue;
      if (id === 'summit1') old1 = true;
      // only a save made in this zone has an old position to fix; arriving later by an exit uses the new entries
      if (G.state.zone === id) { G.zoneData(id).oldMap = true; console.log('[summit] save made on the old map of', id, '(width ' + m.w + ')'); }
    }
    const r = G.state.respawn;
    if (r && r.zone === 'summit1' && (old1 || !W.standable(G.data.zones.summit1, r.x, r.y))) {
      const n = summit1Respawn(); G.state.respawn = n;
      console.log('[summit] old summit1 respawn', r.x + ',' + r.y, '->', n.x + ',' + n.y);
    }
  });

  // Backfill (once): saves that won the fight before the rebuild never got the swallowed fireflies. Recorded by
  // the flag `nightjarHoardGiven` (also set by swallow()), so it never repeats.
  G.on('load', () => {
    if (!G.flag('nightjarDown') || G.flag('nightjarHoardGiven')) return;
    G.gain(SWALLOWED_FF); G.setFlag('nightjarHoardGiven');
    console.log('[summit] backfill: an old save past the fight gets the', SWALLOWED_FF, 'fireflies the Nightjar had swallowed; jar now', G.ff());
    setTimeout(() => G.ui && G.ui.toast(G.fmt(SWALLOWED_FF) + ' fireflies the Nightjar swallowed long ago find their way into your jar.', 6000), 500);
  });

  // ---- daylight (post-game) bits that live on the peak ----
  G.registerSecret('day_grandpa', 'words in the rock');
  G.registerSecret('day_hollow', 'where the night used to sit');
  function daylightPeak(z) {
    // the hollow where the bird sat for a thousand years: still a little dark
    for (const c of HOLLOW) z.setTile(c.x, c.y, 'h');
    // never start the day standing inside a bird
    const big = z.find('nightjar_friend');
    if (big && W.occupies(big, z.player.x, z.player.y)) { const p = nearestFree(z, z.player.x, z.player.y, (x, y) => W.occupies(big, x, y)); if (p) W.teleport(p.x, p.y); }
  }
  G.registerPortrait('a nightjar', [
    '       .-""""-.',
    '     .\'  -  -  \'.',
    '    /  ==\\__/==  \\',
    '   |  *   .   *   |__',
    '    \\   .   *    /--\'',
    '     \'-.______.-\'',
    '   ^^^^^^^^^^^^^^^^',
  ].join('\n'));
  G.registerPortrait('the ledge', [
    '         .      /\\',
    '   /\\   /\\  /\\ /  \\  /\\',
    '  /  \\_/  \\/  \\    \\/  \\',
    '        .   ,    .',
    '    .  ,  .   ,   .  ,',
    '  __.__ .__.  __.__ .__',
  ].join('\n'));
  function friendTalk(e) {
    const n = G.addCount('nightjarFriendTalks');
    const lines = [
      ['The Nightjar opens one enormous eye.', '"Oh. It\'s you. The one who sang."', '"I just liked the quiet, you know. That\'s all it ever was. Everybody was always so loud about the morning."'],
      ['"It is very bright now. I am getting used to it. The sun says hello. It says it from the sky, very loudly, all day."'],
      ['"I will still come out at night, but only a normal amount. I have been told a normal amount is fine."', '"You may visit. Bring the jar. Do not sing too much, though."'],
      ['"Mm. I was having a lovely dream. You were in it. You were singing very badly."', 'It goes back to sleep, smiling.'],
    ];
    const pick = lines[Math.min(n - 1, lines.length - 1)].map((t) => ({ who: 'the Nightjar', text: t, art: ART_SLEEP }));
    G.meet('nightjar');
    if (!G.flag('gotNightfeather')) {
      pick.push({ who: 'the Nightjar', art: ART_SLEEP, text: 'It shakes itself, and a single feather drifts down into your hands. "This is for the jar, so it has somewhere dark to sit when it wants."' });
      G.setFlag('gotNightfeather'); G.give('nightfeather'); // given now, not after the dialog
    }
    G.ui.dialog(pick);
  }
  function smallTalk(e) {
    const n = G.addCount('nightjarSmallTalks');
    const lines = [
      ['"Hmph."', 'The nightjar is about the size of a loaf of bread now. Most of it was the sun, it turns out.', '"You hit me. And then you went inside me. We are not friends."'],
      ['"It was a very nice night, you know. It was quiet."', '"I suppose the day is also fine. It is very yellow."'],
      ['"I will come back at dusk, but only a small dusk. Do not make a fuss."'],
      ['"Still here? Hmph." It shuffles over on its rock, to leave you room. "We could be friends eventually. Do not push it."'],
    ];
    const pick = lines[Math.min(n - 1, lines.length - 1)].map((t) => ({ who: 'a nightjar', text: t }));
    if (n >= 4 && !G.flag('gotNightfeather')) {
      pick.push({ who: 'a nightjar', text: 'It plucks one feather out of its own wing, wincing, and drops it at your feet. "Do not make it a thing."' });
      G.setFlag('gotNightfeather'); G.give('nightfeather'); // given now, not after the dialog
    }
    G.ui.dialog(pick);
  }

  // The world freezes for the lullaby; never leave it frozen across a load or the dawn.
  G.on('reset', () => { W.frozen = false; });
  G.on('dawn', () => { W.frozen = false; });

  // Lullaby success: a secret, and the moth shop stops selling the last note after dawn anyway.
  G.on('flag', (name, v) => { if (name === 'endingLullaby' && v) G.findSecret('nightjar_lullaby'); });

  // Test hooks (playtests and scratch bots): the fight state and a way to read it; the wind on the road.
  G.summit = {
    fight: () => { const z = W.zone; return z && z.id === 'summit2' && z.fight ? Object.assign({ hp: (z.find('nightjar') || {}).hp }, z.fight, { shadowOn: [...(z.fight.shadowOn || [])] }) : null; },
    wind: () => { const z = W.zone; return z && z.id === 'summit1' && z.wind ? Object.assign({}, z.wind) : null; },
    BRAZIERS, S2_ROCKS, T, DMG, GUST, HP, P2_HP, POSE, PERCH, LAND_AT, LEAN_AT, WAKE_Y, S1P, CAIRN_AT, S1X,
    shaded: (x, y, dir) => { const z = W.zone; return !!(z && z.fight && z.fight.searchBlock && searchShaded(z, x, y, dir)); },
    // staging for tests and screenshots (summit2 only): put the fight in a state and make the bird do one thing
    stage: {
      // aloft at (x, y) (the beak), every timer pushed back so nothing else happens unless asked
      fly: (x, y) => {
        const z = W.zone, e = z.find('nightjar'), f = z.fight;
        for (let i = 0; i < 20 && G.ui.dialogOpen(); i++) G.ui.closeDialog();
        z.data.metNightjar = true; setPose(e, z, 'fly', { x, y }); f.st = 'fly'; f.fx = x; f.fy = y; f.rest = 0;
        f.feather = 1e9; f.stoop = 1e9; f.mothT = 1e9; f.dip = null; f.emberT = 0; f.emberQ = []; f.repelUntil = 0;
        e.zoneFight = f; return f.st;
      },
      ember: () => { const z = W.zone; throwEmber(z, z.find('nightjar')); },
      dip: (id) => { const z = W.zone; takeEmbers(z, z.find('nightjar'), z.find(id)); },
      moths: (n, x, y) => { const z = W.zone, out = []; for (let k = 0; k < n; k++) { const m = z.spawn({ kind: 'enemy', enemy: 'nightmoth', x: x + k, y }); if (m) { m.fx = m.x; m.fy = m.y; out.push(m.id); } } return out; },
      light: (id) => { const z = W.zone; lightBrazier(z.find(id), z, false); },
      // phase 2 at verse v, leaning down now (a listen if `listen`)
      lean: (v, listen) => {
        const z = W.zone, e = z.find('nightjar'), f = z.fight;
        for (let i = 0; i < 20 && G.ui.dialogOpen(); i++) G.ui.closeDialog();
        f.songStarted = true; f.verse = v; f.leans = listen ? 1 : 0; leanDown(z, e); return f.st;
      },
      sing: (v) => { const z = W.zone, e = z.find('nightjar'), f = z.fight; for (let i = 0; i < 20 && G.ui.dialogOpen(); i++) G.ui.closeDialog(); f.songStarted = true; f.verse = v; setPose(e, z, 'sing', PERCH); verseStarts(z, e); f.attackT = 1e9; return f.st; },
    },
  };
})();
