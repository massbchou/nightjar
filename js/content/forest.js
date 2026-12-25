// THE WHISPERING WOOD (zone `forest`, scale 2) + Fennick's hut (zone `forest_hut`, scale 2) + the four spells.
// Pilot redesign (docs/wiki/50-pilot-redesign.md): wide trails and real clearings on the fine grid,
// generated from a fixed seed with G.mapkit (js/content/mapkit.js). Ambient is near zero: you see
// what your lantern reaches. Trees are opaque.
// The wood's challenge is its ambushers:
//   eyes (kind `eyes`): most blink out when your light reaches them; one in four is real and lets out
//     two wolfshades (2-cell shadows), one from the eyes and one behind you. Ability `redeye` (`red_glass`, a carried
//     permanent from the twins in the village) or the hag stone's look (W.looking) shows real eyes red; a flash on real
//     eyes pins the wolfshades as they come out.
//   stumps (enemy `stump`): hidden among rows of real stumps (tiles u/U, same look); wake when you pass
//     next to one. A flash makes a live one flinch awake from afar.
// Also: owls (3-cell birds that dive the length of a clearing along a telegraphed line), wisps (kind
// `wisp`: orange ones lead to ambushes, the blue one to the glade; a flash pops orange ones).
// Fennick (hut) sells spells (spark/mend/ward/swarm; G.registerSpell), wants his spectacles back
// (the owls' nest, north-east), then reads you a riddle that gives note_fa (typed answer).
// Secrets: forest_glade (follow the blue wisp), forest_nightling (a pair of eyes that does not
// blink: give it a firefly). Design record: docs/wiki/20-world.md.
// The way in from the village is open at any light; below light 6 (no lens) `darkFrame` kills you in
// the wood ("something in the dark"), so the lens is still what lets you in.
// Found gear (docs/wiki/32-gear.md): the woodcutters' race (quickboots), the brook (wade), the brambles and the
// brazier (heatproof: a live coal from the village forge), live stumps glow under the wispjar (wisptrue), two
// `secret` caches. See RACE / BROOK / BRAMBLE above the map generator. Old Abe's jerkin hangs in the brambles' nook;
// ability `thrift` (Fennick's old hat, in hollow2) makes every spell cheaper (spellCost).
(function () {
  const W = G.world;
  const ZID = 'forest', FHUT = 'forest_hut';
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const sqrtCaught = () => Math.sqrt(G.state.totalCaught || 0);
  // ability `thrift` (Fennick's old hat, js/content/hollow.js): every spell costs THRIFT of its price, rounded up.
  // Every spell is registered here, so each cost below goes through spellCost.
  const THRIFT = 0.75;
  G.ABILITIES.thrift = 'spells cost ' + THRIFT + ' of their price, rounded up (js/content/forest.js spellCost)';
  // The wish "spells cost less" (js/content/economy.js, G.econ.SPELL_WISH) multiplies on top of thrift; rounded up once.
  const spellCost = (c) => Math.ceil(c * (G.hasAbility('thrift') ? THRIFT : 1) * (G.econ.wished('spells') ? G.econ.SPELL_WISH : 1));
  // Spell ranks (Fennick teaches them again, better; 51-bosses-economy.md section 4): rank 1 when learned,
  // rank 2 and 3 bought from him. RANK_MUL[rank] multiplies spark and swarm damage, mend's heal, and the ward's window and stagger.
  // Rank lives in G.state.counters['spellRank.<id>'] (absent = 1).
  const RANK_MUL = [0, 1, 1.4, 1.8];
  const spellRank = (id) => G.count('spellRank.' + id) || 1;
  const rankMul = (id) => RANK_MUL[spellRank(id)] * (id === 'ward' ? 1 : G.tune('spellPower', 1));   // tunes: js/core/craft.js

  // ======================================================================
  // spells (Fennick teaches them; costs come out of the jar)
  // ======================================================================
  G.registerSpell({
    id: 'spark', name: 'spark', key: '1', cooldown: 0.45,
    cost: () => spellCost(3 + Math.floor(sqrtCaught() / 80)),
    cast(z, p) {
      const dx = p.dx || 0, dy = p.dy || (p.dx ? 0 : 1);
      z.projectile({ x: p.x, y: p.y, dx, dy, speed: 18, range: 10, glyph: '*', color: '#ffe08a', name: 'a spark', bounces: G.hasAbility('sparkback') ? 2 : 0,
        damage: Math.round((6 + G.stats().atk) * rankMul('spark')), pierce: true, light: { radius: 2.5, color: '#ffd36b', intensity: 0.9, flicker: 0.25 } });
      W.logOnce('spell:spark', 'A spark leaps out of the jar and goes where you are looking.', 'c-ff');
    },
  });
  G.registerSpell({
    // Owner (2026-11-28): 'Mend is really strong, better than food once you get it.' It was an instant
    // 30 + 20% of max hp every 4 s. Now it heals over MEND_T seconds and a hit breaks it, so it's for the
    // quiet moments in a fight; food stays the instant heal when you're in trouble.
    id: 'mend', name: 'mend', key: '2', cooldown: 10,
    cost: () => spellCost(12 + Math.floor(sqrtCaught() / 30)),
    cast(z, p) {
      const st = G.stats(), missing = st.maxHp - G.state.hp;
      if (missing < 1) { W.logOnce('spell:mendfull', 'You\'re not hurt, so there\'s nothing to mend.', 'muted'); return false; }
      const total = Math.round(st.maxHp * MEND_FRAC * rankMul('mend'));
      G.state.counters.mendPer = Math.max(1, Math.round(total / MEND_T));
      G.addBuff('mend', MEND_T);
      z.float(p.x, p.y, '(mend)', '#8ab17d', 1.1);
      W.log('The fireflies settle on your scrapes and start to warm them. Keep out of trouble and they\'ll mend about ' + total + ' hp.', 'c-good');
    },
  });
  G.buffNames.mend = 'the mending';
  G.on('tick', () => {
    if (!G.buff('mend') || G.paused) return;
    const per = G.count('mendPer'), st = G.stats();
    if (per > 0 && G.state.hp < st.maxHp) { G.heal(per); const z = W.zone; if (z) z.float(z.player.x, z.player.y, '+' + per, '#8ab17d', 0.7); }
  });
  const MEND_T = 5, MEND_FRAC = 0.3;
  // A blow from a creature in this zone can be parried; hazards (water, wind, the dark, gas, cold, falls)
  // can't, so the ward never shrugs off a place's own danger.
  const fromCreature = (src) => {
    const z = W.zone; if (!z || !src) return null;
    const s0 = String(src).toLowerCase();
    return z.entities.find((e) => e.kind === 'enemy' && !e.dead && e.name && (s0.includes(String(e.name).toLowerCase()) || String(e.name).toLowerCase().includes(s0))) || null;
  };
  // ward: a short, well-timed parry (owner: 'Ward is also pretty useless, nothing hurts enough to use it,
  // though if it was a good enough block I do think you get to no sell most mechanics'). For WARD_T s the
  // first blow from a creature is caught completely and the creature staggers; hazards still get through.
  // wardHp lives in G.state.counters (not a module variable) so the saved ward buff still soaks after a reload
  const wardHpGet = () => G.count('wardHp');
  const wardHpSet = (v) => { G.state.counters.wardHp = v; };
  G.buffNames.ward = 'the ward';
  G.registerSpell({
    id: 'ward', name: 'ward', key: '3', cooldown: 7,
    cost: () => spellCost(10 + Math.floor(sqrtCaught() / 40)),
    cast(z, p) {
      if (G.buff('ward')) G.removeBuff('ward');
      wardHpSet(G.tune('wardBlows', 1));   // one blow, or two (a graft: longlog-crown.js)
      G.addBuff('ward', G.tune('wardTime', WARD_T * rankMul('ward')));   // ranks hold the ring up a little longer
      z.float(p.x, p.y, '(ward)', '#9ad1ff', 0.8);
      W.log('The fireflies snap into a ring around you, wing to wing.', 'c-water');
    },
  });
  const WARD_T = 1.2;
  G.on('playerHurt', (info) => {
    if (info.amount <= 0) return;
    const z = W.zone;
    if (wardHpGet() > 0 && G.buff('ward')) {
      // in the realm after the naga a blow says who gave it, whatever the blow is called (js/content/realm/core.js RL.hurt)
      // and what isn't a blow (a hazard, ground that wears you down) goes through, even if it's named for a creature
      const who = z && z.def.realm ? (info.hit ? (info.by && info.by.kind === 'enemy' && !info.by.dead ? info.by : fromCreature(info.src)) : null) : fromCreature(info.src);
      if (who) {
        console.log('[spell] ward caught', info.amount, 'from', info.src);
        info.amount = 0; const more = wardHpGet() - 1; if (more > 0) wardHpSet(more); else { wardHpSet(0); G.removeBuff('ward'); }
        G.emit('wardCaught', who, z, more);
        const reels = !(G.data.enemies[who.enemy] || {}).noReel && !(who.boss && z.def.realm);   // noReel: too big to be dazed by a ward (the naga)
        if (reels) who.stun = Math.max(who.stun || 0, 1.0 * rankMul('ward'));
        if (z) z.float(who.x, who.y - 1, '!', '#9ad1ff', 0.8);
        W.log(!reels ? 'The ring of fireflies catches the blow.' : 'The ring of fireflies catches the blow, and ' + (who.name ? (/^(a|an|the) /i.test(who.name) ? who.name.replace(/^(a|an) /i, 'the ') : 'the ' + who.name) : 'it') + ' reels back.', 'c-water');   // 'the bone warrior', not 'bone warrior'
        return;
      }
    }
    // a hit breaks a mend in progress
    if (G.buff('mend')) { G.removeBuff('mend'); W.log('The hit scatters the fireflies off your scrapes.', 'muted'); }
  });
  G.on('buff', (id, what) => { if (id === 'ward' && what === 'end') wardHpSet(0); });
  G.registerSpell({
    id: 'swarm', name: 'swarm', key: '4', cooldown: 3,
    cost: () => spellCost(20 + Math.floor(sqrtCaught() / 25)),
    cast(z, p) {
      const st = G.stats(), dmg = Math.round((10 + st.atk + 2 * (st.light || 0)) * rankMul('swarm')), R = W.S(4);   // R in this zone's cells (its projectiles scale themselves)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]])
        z.projectile({ x: p.x, y: p.y, dx, dy, speed: 14, range: 4 - (dx && dy ? 1 : 0), glyph: '·', color: '#ffe9a0', damage: 0,
          light: { radius: 2, color: '#ffd36b', intensity: 0.7, flicker: 0.3 }, onHit: () => true });
      let n = 0;
      const hit = new Set(); // a multi-part boss (body cells that redirect to one hp bar) is hit once
      for (const e of z.entities.slice()) {
        if (e.kind !== 'enemy' || e.dead) continue;
        const target = e.redirect ? (e.redirect() || e) : e;
        if (hit.has(target)) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d > R + W.scale() / 2 || z.los[e.y * z.w + e.x] !== 1) continue;
        hit.add(target);
        W.damageEnemy(e, dmg, { src: 'spell', pierce: true });
        // the stings daze it, unless the creature has nothing to sting (enemy def `noSting`: the twilight realm's bone
        // creatures, 2026-12-18: swarm every 3 s kept them dazed through every wind-up, a free win)
        const def = G.data.enemies[e.enemy];
        if (!(def && def.noSting)) e.stun = Math.max(e.stun || 0, 0.6);
        n++;
      }
      W.log(n ? 'The jar bursts open and the swarm goes for everything nearby. (' + n + ' hit)' : 'The swarm pours out, finds nothing to bite, and goes back into the jar.', 'c-ff');
    },
  });

  // ======================================================================
  // items
  // ======================================================================
  G.registerItem({ id: 'spectacles', name: 'a pair of spectacles', color: '#c8c8d0',
    desc: 'Round and thick, and they smell of owl. Someone has been looking for these.' });
  // the wispjar's identity (32-gear.md, ability `wisptrue`): it can't stand a liar, so in your light a live
  // stump hiding among the real ones shows its true colour (stump ai below)
  // Items v2 (docs/wiki/33-items-v2.md 3, neck): its light and regen are gone; in a fight the wisp comes out and joins in
  // (the engine's ally, js/world/engine.js wispFrame: it nips the nearest creature in your light, and its glow there
  // counts as lamplight, so a shadow it sits on takes your blows).
  G.registerItem({ id: 'wispjar', name: 'a wisp in a bottle', slot: 'trinket', ability: 'wisptrue', color: '#9ad1ff',
    does: 'anything in your light that is pretending to be harmless glows orange, and in a fight the wisp comes out, nips the nearest creature in your light and lights it up',
    desc: 'The honest wisp, who decided to come with you. It lives in a little bottle and giggles, and it can\'t stand a liar. When there\'s trouble it gets out of the bottle and joins in.' });
  // Old Abe's felling axe (51-bosses-economy.md section 5): sunk in the biggest stump in the woodcutters' yard
  G.registerItem({ id: 'fellingaxe', name: 'Old Abe\'s felling axe', slot: 'weapon', stats: { atk: 12 }, attackMul: 1.3, twoHanded: true, ability: 'woodsman', color: '#a08060',
    does: 'anything stuck, stunned, pinned or asleep takes half as much again from your blows',
    desc: 'A long, heavy axe that takes both hands and a while to swing. It bites deepest into something that can\'t get out of the way.' });
  // Items v2 (33-items-v2.md 3, hand): the hazel wand, sold by Fennick once he has his spectacles back (fennickWand).
  // Ability `wand` (engine wandFrame): in a fight a free homing spark every W.WAND_EVERY s at the nearest creature in your light.
  G.registerItem({ id: 'hazelwand', name: 'a hazel wand', slot: 'weapon', stats: { atk: 6 }, ability: 'wand', color: '#b0c070',
    does: 'in a fight, a spark leaves the wand every few seconds by itself and flies at the nearest creature in your light',
    desc: 'A forked hazel stick that Fennick has peeled and rubbed with something that smells of pepper. Fireflies like to sit in the fork, and every so often one gets thrown.' });
  // Items v2 (33-items-v2.md 4b): the vaulting pole (verb `vault`, key 5, engine), on the far bank of the brook's narrow
  // part (POLE). Its text changes once you hold the coil spring (js/content/mine.js), which sends a vault twice as far.
  G.registerItem({ id: 'vaultpole', name: 'a vaulting pole', carried: true, verb: 'vault', color: '#c0a070',
    does: () => (G.has('coilspring') ? 'vault a long way over anything low: water, a fence, a gap or a creature' : 'vault over anything low: water, a fence, a gap or a creature'),
    desc: () => 'A long ash pole, worn smooth where the hands go, with ABE cut into the top. The woodcutters used it for getting over things.' +
      (G.has('coilspring') ? ' With the coil spring lashed to its foot, it throws you twice as far.' : ' Something springy at the foot of it would send you a lot further.') });
  // found gear (32-gear.md): the running shoes, the prize of the woodcutters' race
  // more to find (32-gear.md "Item rework"): Old Abe's jerkin, hung up in the brambles' nook beside the locker
  G.registerItem({ id: 'jerkin', name: 'Old Abe\'s jerkin', slot: 'armor', stats: { def: 4, hp: 20 }, color: '#8a6a48',
    desc: 'A woodcutter\'s leather jerkin, stiff with sap and patched at both elbows. It\'s tougher than a smith\'s apron, and it smells of pine.' });
  G.registerItem({ id: 'quickboots', name: 'a pair of running shoes', slot: 'feet', stats: { speed: 0.15 }, color: '#e0d8c0',
    desc: 'Old Abe\'s running shoes, the woodcutters\' race prize. The laces are knotted together, and they\'re very light.' });

  // ======================================================================
  // creatures (all on the scale-2 grid; registry numbers are scale-1 units, see 11-world-engine.md "Scale")
  //   wolfshade: a 2-cell shadow that only comes out of 'real' eyes (an ambush). Needs light to hurt.
  //   owl: a 3-cell bird that perches, lines up with you and dives across a clearing (telegraphed).
  //   stump: a 2-cell stump among rows of real stumps; wakes when you pass next to it. A flash wakes it early.
  // ======================================================================
  // wolfshade: a blinking flanker (docs/wiki/52-enemy-behaviour.md 3.2). It doesn't walk up and bump: it blinks
  // (W.ai.blink: it fades, a faint glow shows where it will appear, then it is there) between dark spots WOLF_RING
  // scale-1 cells outside your light, working round to your back (the opposite of W.facing()), drops its head ('_w',
  // WOLF_SET_T s) and darts in. A bite from behind does WOLF_BEHIND x. With two near you, the second takes your side.
  // If you turn to face one while it waits or drops its head (within WOLF_FACED of your facing), it backs off and
  // blinks somewhere else. Nowhere dark to blink to (a lit lane, a tight corner): it walks up and bites, as it used to.
  // States (e.wst): wait (just arrived) -> set (head down) -> dart -> hunt (pick the next spot) -> blinking -> wait.
  const WOLF = ['~w'], WOLF_SET = ['_w'], WOLF_A = { x: 1, y: 0 };
  const WOLF_BITE = 18, WOLF_BEHIND = 1.5, WOLF_SET_T = 0.3, WOLF_RING = [2, 4], WOLF_DART_T = 2.5, WOLF_FACED = 0.6;
  const scr = (dx, dy) => [dx / Math.sqrt(W.CELL_ASPECT), dy * Math.sqrt(W.CELL_ASPECT)];   // a cell offset as it looks on screen
  const nextToBody = (e, z) => W.spriteCells(e).some((c) => Math.abs(c.x - z.player.x) + Math.abs(c.y - z.player.y) === 1);
  // you face it: it is ahead of you, within WOLF_FACED (a cosine) of the way you face, and near your light
  function wolfFaced(e, z) {
    const p = z.player, [fx, fy] = W.facing(), [vx, vy] = scr(e.x - p.x, e.y - p.y), [gx, gy] = scr(fx, fy);
    const L = Math.hypot(vx, vy) || 1, G2 = Math.hypot(gx, gy) || 1;
    return (vx * gx + vy * gy) / (L * G2) > WOLF_FACED && W.screenDist(e.x - p.x, e.y - p.y) <= W.playerLightRadius() + W.S(WOLF_RING[1] + 2);
  }
  function wolfSpot(e, z) {
    const p = z.player, R = W.playerLightRadius(), [fx, fy] = W.facing();
    let [ax, ay] = scr(-fx, -fy);
    // a second wolfshade near you already behind you: this one takes your side (the one further from the first)
    const other = z.entities.find((o) => o !== e && o.enemy === 'wolfshade' && !o.dead && !o.hidden && o.wst !== 'hunt' && W.screenDist(o.x - p.x, o.y - p.y) <= R + W.S(6));
    if (other) {
      const [ox, oy] = scr(other.x - p.x, other.y - p.y), oL = Math.hypot(ox, oy) || 1, aL = Math.hypot(ax, ay) || 1;
      if ((ox * ax + oy * ay) / (oL * aL) > 0.5) { const s1 = [-ay, ax], s2 = [ay, -ax]; [ax, ay] = (s1[0] * ox + s1[1] * oy) < (s2[0] * ox + s2[1] * oy) ? s1 : s2; }
    }
    const aL = Math.hypot(ax, ay) || 1, r0 = R + W.S(WOLF_RING[0]), r1 = R + W.S(WOLF_RING[1]);
    const bx = Math.ceil(r1 * Math.sqrt(W.CELL_ASPECT)) + 1, by = Math.ceil(r1 / Math.sqrt(W.CELL_ASPECT)) + 1;
    let best = null, bv = -Infinity;
    for (let y = p.y - by; y <= p.y + by; y++) for (let x = p.x - bx; x <= p.x + bx; x++) {
      const d = W.screenDist(x - p.x, y - p.y);
      if (d < r0 || d > r1 || !z.inside(x, y)) continue;
      const cells = W.spriteCells({ x, y, sprite: WOLF, spriteAnchor: WOLF_A });
      if (!cells.every((c) => z.inside(c.x, c.y) && !z.blocked(c.x, c.y, e) && z.lightAt(c.x, c.y) < 0.3)) continue;
      const [vx, vy] = scr(x - p.x, y - p.y), v = (vx * ax + vy * ay) / ((Math.hypot(vx, vy) || 1) * aL) + Math.random() * 0.15;
      if (v > bv) { bv = v; best = { x, y }; }
    }
    return best;
  }
  function wolfBite(e, z) {
    const p = z.player, [fx, fy] = W.facing();
    const behind = (e.x - p.x) * fx + (e.y - p.y) * fy < 0;
    const n = W.hurtPlayer(Math.max(1, Math.round(W.afterDef(WOLF_BITE * (behind ? WOLF_BEHIND : 1)) * G.rand(0.9, 1.1))), behind ? 'a wolfshade, from behind' : 'a wolfshade', { hit: true, by: e });
    e.lunge = 0.12; e.biteT = 1 / e.attackSpeed;
    if (behind && n > 0) W.logOnce('wolf:behind', 'A wolfshade bites you from behind.', 'c-bad');
    // straw (Gourdon's coat), as for any bite up close
    if (n > 0 && G.hasAbility('straw') && !(e._strawT > z.t - W.STRAW_EVERY)) { e._strawT = z.t; W.daze(e, W.STRAW_DAZE); console.log('[gear] straw: a wolfshade dazed'); }
  }
  function wolfAI(e, z, dt) {
    if (W.ai.blinking(e)) return;
    if (!e.engaged) return W.ai.wander(e, z, 0.25);
    e.biteT = (e.biteT || 0) - dt; e.atkCd = Math.max(e.atkCd || 0, 0.1);   // the engine's bump never runs: it bites in wolfBite
    if (!e.wst) { e.wst = 'wait'; e.wT = 0.25; }
    if (e.wst === 'blinking') { e.wst = 'wait'; e.wT = 0.15 + Math.random() * 0.3; }
    if ((e.wst === 'wait' || e.wst === 'set') && wolfFaced(e, z)) {
      e.wst = 'hunt'; e.wT = 0.35; e.sprite = WOLF;
      W.logOnce('wolf:faced', 'You turn to face the wolfshade, and it backs away into the dark.', 'muted');
      return;
    }
    e.wT -= dt;
    if (e.wst === 'wait') { if (e.wT <= 0) { e.wst = 'set'; e.wT = WOLF_SET_T; e.sprite = WOLF_SET; } return; }
    if (e.wst === 'set') { if (e.wT <= 0) { e.wst = 'dart'; e.wT = WOLF_DART_T; e.sprite = WOLF; } return; }
    if (e.wst === 'dart') {
      if (nextToBody(e, z)) { if (e.biteT <= 0) { wolfBite(e, z); e.wst = 'hunt'; e.wT = 0.5 + Math.random() * 0.5; } return; }
      if (e.wT <= 0) { e.wst = 'hunt'; e.wT = 0; return; }
      const mc = e.moveCd; W.ai.chase(e, z, dt); if (e.moveCd > mc && e.moveCd > 0) e.moveCd *= 0.7;   // it runs in faster than it walks
      return;
    }
    // hunt: blink to the next dark spot round your back, or walk up and bite if there is none
    if (e.wT > 0) return;
    const spot = wolfSpot(e, z);
    if (!spot) {
      if (nextToBody(e, z)) { if (e.biteT <= 0) wolfBite(e, z); return; }
      return W.ai.chase(e, z, dt);
    }
    e.sprite = WOLF; e.blinkColor = '#8f86c8';
    if (W.ai.blink(e, z, spot)) { e.wst = 'blinking'; W.logOnce('wolf:blink', 'A wolfshade melts into the dark, and something glows faintly somewhere else.', 'muted'); }
  }
  G.registerEnemy({ id: 'wolfshade', name: 'wolfshade', glyph: 'w', color: '#8f86c8', hp: 26, atk: WOLF_BITE, speed: 4, attackSpeed: 1.2, sight: 8, shadow: true,
    sprite: WOLF, spriteAnchor: WOLF_A, footprint: true, spriteColor: (ch) => (ch === '~' ? '#5a5490' : ch === '_' ? '#7a72b8' : '#b0a8ec'),
    drops: { fireflies: [4, 9] }, desc: 'A fast, wolf-shaped hole in the dark. Your blows pass through it unless it\'s standing in the light.', ai: wolfAI });

  // owl: perches; when you are in its row (or within its width of its column) and in range, it telegraphs
  // a dive along that line, then flies the whole line. After a dive it sits on the ground for a moment.
  const OWL_PERCH = ['{Ö}'], OWL_DIVE = ['\\Ö/'], OWL_GROUND = ['(o)'], OWL_A = { x: 1, y: 0 };
  const OWL_R = 9;   // dive reach, scale-1 cells
  const cellsOf = (e, x, y) => W.spriteCells({ x, y, sprite: e.sprite, spriteAnchor: e.spriteAnchor });
  // `p` is what the owl is after: you, or the planted scarecrow for its first seconds (W.targetFor).
  function owlPlan(e, z, p) {
    const R = W.S(OWL_R);
    let sx = 0, sy = 0;
    if (p.y === e.y && Math.abs(p.x - e.x) >= 2 && Math.abs(p.x - e.x) <= R) sx = Math.sign(p.x - e.x);
    else if (Math.abs(p.x - e.x) <= 1 && Math.abs(p.y - e.y) >= 2 && Math.abs(p.y - e.y) <= R) sy = Math.sign(p.y - e.y);
    else return null;
    const seen = new Set(), cells = [];
    let x = e.x, y = e.y, hit = false;
    for (let k = 0; k < R + 4; k++) {
      const nx = cellsOf(e, x + sx, y + sy);
      if (nx.some((c) => z.tileSolid(c.x, c.y, e) || z.entityAt(c.x, c.y, (q) => q.solid && q !== e && q !== p && q.kind !== 'enemy'))) break;
      x += sx; y += sy;
      for (const c of nx) { const key = c.x + ',' + c.y; if (!seen.has(key)) { seen.add(key); cells.push({ x: c.x, y: c.y }); } if (c.x === p.x && c.y === p.y) hit = true; }
    }
    return hit ? { cells, sx, sy, n: Math.round(cells.length / (sx ? 1 : 3)) + 1, at: p } : null;
  }
  // a flier (H8): up out of reach while it perches and dives; on the ground after a dive it can be hit (e.grounded)
  const OWL_DIVE_DMG = 34, OWL_DOWN = 0.8;
  function owlLand(e, crash) {
    e.st = 'ground'; e.t = crash ? 2.4 : 1.7; e.sprite = OWL_GROUND; e.color = '#8a7a5c'; e._rgb = W.rgb(e.color); e.grounded = true;
    W.logOnce('owl:land', 'The owl lands on the ground in a heap of feathers.', 'muted');
  }
  G.registerEnemy({
    id: 'owl', name: 'owl', glyph: 'Ö', color: '#c2ab84', hp: 26, atk: OWL_DIVE_DMG, speed: 2, sight: 9, flies: true,
    sprite: OWL_PERCH, spriteAnchor: OWL_A, footprint: true, spriteColor: (ch, i, j, e) => (ch === 'Ö' ? (e.st === 'aim' ? '#fff8d0' : '#f0dcae') : ch === 'o' ? '#f0dcae' : e.color),
    drops: { fireflies: [3, 7], items: [{ id: 'owlfeather', chance: 0.5 }] },
    desc: 'An owl that dives at anything lined up with it, so don\'t line up with it.',
    ai(e, z, dt) {
      e.st = e.st || 'perch';
      if (e.st === 'perch') {
        if (!e.engaged) return;
        e.aimT = (e.aimT == null ? 0.9 : e.aimT) - dt;
        if (e.aimT > 0) return;
        const tgt = W.targetFor(e, z);
        const plan = owlPlan(e, z, tgt);
        if (plan) {
          // the tell: wings spread, its eyes catch your light, and a pale line runs down the lane (H3 'lane')
          e.st = 'aim'; e.plan = plan; e.sprite = OWL_DIVE;
          z.float(e.x, e.y - 1, 'hoo', '#e8dcb0', 0.6);
          W.logOnce('owl:hoo', 'Hoo.', 'c-bad');
          z.telegraph(plan.cells, 0.6, () => { if (!e.dead && e.st === 'aim') { e.st = 'dive'; e.k = 0; e.diveT = 0; e.sprite = OWL_DIVE; } }, '#e8dcb0', { style: 'lane', tag: 'owldive' });
        } else {
          // sidle toward a line with you: into your row, or under/over you
          const p = tgt, ax = Math.abs(p.x - e.x), ay = Math.abs(p.y - e.y);
          if (ax <= ay) W.ai.step(e, z, ax > 1 ? Math.sign(p.x - e.x) : 0, 0) || W.ai.step(e, z, 0, ay > W.S(OWL_R) ? Math.sign(p.y - e.y) : 0);
          else W.ai.step(e, z, 0, Math.sign(p.y - e.y)) || W.ai.step(e, z, ax > W.S(OWL_R) ? Math.sign(p.x - e.x) : 0, 0);
          e.aimT = 0.3;
        }
      } else if (e.st === 'dive') {
        e.diveT -= dt;
        while (e.diveT <= 0 && e.st === 'dive') {
          e.diveT += 0.028;
          const { sx, sy } = e.plan, p = z.player;
          if (e.k++ > e.plan.n) { owlLand(e, false); break; }
          const next = cellsOf(e, e.x + sx, e.y + sy);
          if (next.some((c) => c.x === p.x && c.y === p.y)) {
            const n = W.hurtPlayer(Math.max(1, Math.round(W.afterDef(e.atk) * G.rand(0.9, 1.1))), 'an owl', { hit: true, by: e, down: OWL_DOWN });
            if (n > 0) W.logOnce('owl:down', 'The owl crashes into you and knocks you flat.', 'c-bad');
            owlLand(e, false); break;
          }
          const d = e.plan.at;
          if (d && d.decoy && !d.dead && next.some((c) => W.occupies(d, c.x, c.y) || (c.x === d.x && c.y === d.y))) {
            W.hurtDecoy(d, e.atk, e, z); W.logOnce('owl:decoy', 'The owl dives into the scarecrow and gets a beak full of straw.', 'muted');
            owlLand(e, true); break;
          }
          if (!W.ai.canStep(e, z, sx, sy)) { owlLand(e, true); break; }
          e.x += sx; e.y += sy;
        }
      } else if (e.st === 'ground') {
        e.t -= dt;
        if (e.t <= 0) { e.st = 'perch'; e.aimT = 1.1; e.sprite = OWL_PERCH; e.color = '#c2ab84'; e._rgb = W.rgb(e.color); e.grounded = false; }
      }
    },
  });

  // stump: looks exactly like the old stumps in the rows around it (same shape, same colour), until you
  // pass next to it. A flash makes a live one flinch and wake from afar. Deliberately disguised as
  // scenery (11-world-engine.md "Glyph grammar"): the rows of real stumps are tiles 'u' 'U'.
  const STUMP_SLEEP = ['▟▙'], STUMP_AWAKE = ['MM'], STUMP_A = { x: 0, y: 0 }, STUMP_COL = '#7a5c3e', STUMP_AWAKE_COL = '#d08850', STUMP_TELL_COL = '#e0782a';
  function stumpWake(e, why) {
    if (e.awake) return;
    e.awake = true; e.sight = W.S(8); e.engaged = true; e.name = 'stump with teeth'; e.desc = 'A stump with a mouth full of splinters.'; e.sprite = STUMP_AWAKE; e.color = STUMP_AWAKE_COL; e._rgb = W.rgb(e.color);
    if (why === 'flash') W.log('One of the stumps flinches from the flash and opens a mouth full of splinters.', 'c-acc');
    else if (!G.flag('stumpWoke')) { G.setFlag('stumpWoke'); W.log('The stump opens a mouth full of splinters.', 'c-bad'); }
    else W.logOnce('stump:wake', 'Another stump wakes up, grumbling.', 'c-bad');
    e.atkCd = Math.max(e.atkCd, why === 'flash' ? 0.2 : 0.5);
    console.log('[forest] stump woke (' + (why || 'near') + ') at', e.x + ',' + e.y);
  }
  const chebToBody = (e, p) => Math.min(...W.spriteCells(e).map((c) => Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y))));
  // Awake, a stump is a binder (docs/wiki/52-enemy-behaviour.md 3.2): every ROOT_EVERY s, with you within ROOT_RANGE
  // and not next to it, it sends a root under the floor in a straight line from its body toward where you stand (a
  // ridge of broken earth in its own orange, H3 'ground', creeping ROOT_SPEED cells/s). A root that reaches your cell
  // holds you (W.grab, attack 'any', ROOT_HOLD s): the root comes up beside you as a 1-hp creature (`stumproot`), so one
  // blow on it, a flash, or breaking free ends the hold; meanwhile the stump lurches in (ROOT_LURCH x its step time)
  // and bites. Otherwise it moves slowly, as before. Numbers are raw, the T2 band (52 section 2a).
  const STUMP_BITE = 18, ROOT_RANGE = 6, ROOT_SPEED = 4, ROOT_HOLD = 1.5, ROOT_EVERY = 3, ROOT_LURCH = 0.35;
  G.registerEnemy({ id: 'stumproot', name: 'a root', glyph: '∫', color: STUMP_TELL_COL, hp: 1, atk: 0, def: 0, speed: 0.001, sight: 0, drops: {},
    desc: 'A root as thick as your arm, come up out of the floor and wrapped round your ankle.', ai() {} });
  // a root's line: from the body cell nearest you, straight through where you stand, ROOT_RANGE long (on screen)
  function rootLine(e, z) {
    const p = z.player, from = W.spriteCells(e).sort((a, b) => W.screenDist(a.x - p.x, a.y - p.y) - W.screenDist(b.x - p.x, b.y - p.y))[0];
    const dx = p.x - from.x, dy = p.y - from.y, n = Math.max(Math.abs(dx), Math.abs(dy)) || 1, out = [];
    for (let i = 1; i <= 80; i++) {
      const x = from.x + Math.round(dx * i / n), y = from.y + Math.round(dy * i / n);
      if (W.screenDist(x - from.x, y - from.y) > W.S(ROOT_RANGE) + 1) break;
      if (out.length && out[out.length - 1].x === x && out[out.length - 1].y === y) continue;
      out.push({ x, y });
    }
    return out;
  }
  function rootEnd(e, z) {
    const r = e.root; if (!r) return;
    const i = z.telegraphs.indexOf(r.tg); if (i >= 0) z.telegraphs.splice(i, 1);
    e.root = null;
  }
  function rootGrab(e, z) {
    const p = z.player;
    // the root comes up on a free cell beside you, the one nearest the stump (a blow on it ends the hold)
    const at = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy })).filter((c) => z.inside(c.x, c.y) && !z.blocked(c.x, c.y))
      .sort((a, b) => W.screenDist(a.x - e.x, a.y - e.y) - W.screenDist(b.x - e.x, b.y - e.y))[0];
    z._rootN = (z._rootN || 0) + 1;
    const r = at ? z.spawn({ kind: 'enemy', enemy: 'stumproot', id: 'stump_root_' + z._rootN, x: at.x, y: at.y, engaged: true }) : null;
    G.addCount('stumpRootHeld');
    W.grab(r || e, { hold: ROOT_HOLD, attack: 'any', name: 'A root', onEnd: (zz) => { if (r && !r.dead) zz.remove(r); } });
    W.logOnce('stump:root', 'A root bursts up out of the floor and wraps round your ankle.', 'c-bad');
    e.lurchT = ROOT_HOLD;
    console.log('[forest] stump', e.id, 'root holds the player at', p.x + ',' + p.y);
  }
  function rootFrame(e, z, dt) {
    const r = e.root;
    if (r.done) { if ((r.linger -= dt) <= 0) rootEnd(e, z); return; }
    r.acc += dt * W.S(ROOT_SPEED);
    while (r.acc >= 1 && !r.done) {
      const c = r.line[r.i];
      const cost = r.i > 0 && c.y !== r.line[r.i - 1].y ? W.stepMul(c.x !== r.line[r.i - 1].x ? 1 : 0, 1) : 1;
      if (r.acc < cost) break;
      r.acc -= cost;
      if (!c || !z.inside(c.x, c.y) || z.tileSolid(c.x, c.y)) { r.done = true; r.linger = 0.3; break; }
      r.i++; r.tg.cells = r.line.slice(0, r.i);
      if (c.x === z.player.x && c.y === z.player.y) { r.done = true; r.linger = 0.5; rootGrab(e, z); break; }
      if (r.i >= r.line.length) { r.done = true; r.linger = 0.4; }
    }
  }
  G.registerEnemy({
    id: 'stump', name: 'old stump', glyph: 'n', color: STUMP_COL, hp: 40, atk: STUMP_BITE, def: 3, speed: 1.3, attackSpeed: 0.8, sight: 1,
    sprite: STUMP_SLEEP, spriteAnchor: STUMP_A, footprint: true,
    // no `desc` while asleep: the engine's first-sight line would give it away among the real stumps
    drops: { fireflies: [5, 10] },
    onFlash(e) { stumpWake(e, 'flash'); },
    ai(e, z, dt) {
      if (!e.awake) {
        if (chebToBody(e, z.player) <= W.S(1) || e.hp < e.maxHp || e.wake) stumpWake(e, e.wake ? 'wisp' : 'near');
        else {
          // wisptrue (the wispjar): a sleeping live stump in your light glows orange
          // or anything you can see while you look through the hag stone (W.looking)
          const p = z.player, inSight = z.los[e.y * z.w + e.x] === 1;
          const tell = inSight && ((G.hasAbility('wisptrue') && Math.hypot(e.x - p.x, e.y - p.y) <= W.playerLightRadius()) || (W.looking() && z.canSee(e.x, e.y)));
          const col = tell ? STUMP_TELL_COL : STUMP_COL;
          if (e.color !== col) { e.color = col; e._rgb = W.rgb(col); if (tell) console.log('[forest] live stump', e.id, 'shows orange (' + (W.looking() ? 'hag stone' : 'wisptrue') + ')'); }
          return;
        }
      }
      if (dist(e, z.player) > W.S(9) && !(e.angry > 0)) {
        e.sleepT = (e.sleepT || 0) + dt;
        if (e.sleepT > 5) { rootEnd(e, z); e.awake = false; e.wake = false; e.sleepT = 0; e.sight = W.S(1); e.name = 'old stump'; e.sprite = STUMP_SLEEP; e.color = STUMP_COL; e._rgb = W.rgb(e.color); return; }
      } else e.sleepT = 0;
      // its root (the binder): creeping, or sent now
      e.rootCd = (e.rootCd == null ? 1.2 : e.rootCd) - dt;
      if (e.root) rootFrame(e, z, dt);
      else if (e.rootCd <= 0 && !(e.lurchT > 0) && !W.status.has('held') && !nextToBody(e, z) && W.screenDist(z.player.x - e.x, z.player.y - e.y) <= W.S(ROOT_RANGE) + 2) {
        e.rootCd = ROOT_EVERY;
        const line = rootLine(e, z);
        if (line.length) {
          e.root = { line, i: 0, acc: 0, done: false, tg: z.telegraph([], 99, () => {}, STUMP_TELL_COL, { style: 'ground', glyphs: '∫', tag: 'root' }) };
          z.float(e.x, e.y - 1, 'krrk', STUMP_TELL_COL, 0.6);
          W.logOnce('stump:ridge', 'The floor cracks in a line from the stump toward you, as if something is tunnelling just under it.', 'c-bad');
        }
      }
      // held by its root, it lurches in to bite
      const mc = e.moveCd;
      W.ai.chase(e, z, dt);
      if (e.lurchT > 0) { e.lurchT -= dt; if (e.moveCd > mc && e.moveCd > 0) e.moveCd *= ROOT_LURCH; }
    },
    onDeath(e, z) { rootEnd(e, z); },
  });

  // ======================================================================
  // custom kinds: eyes, wisps, the nightling
  // ======================================================================
  // Eyes: pairs of eyes on the edge of the trees. Most blink out when your light reaches them. One in
  // four is real: when your light reaches it, two wolfshades come out (one from the eyes, one behind
  // you). Answers: `redeye` (the red glass, carried) shows real eyes red from far off; a flash on real eyes pins the
  // wolfshades as they come out (and makes harmless eyes blink away), so flashing ahead is the
  // careful-light answer without the glass.
  const EYE_LIGHT = { radius: 0.5, color: '#ff8a40', intensity: 0.18, flicker: 0 };
  const EYE_COL = '#ffa040', EYE_RED = '#ff2a2a';
  // Real eyes show red with `redeye` (the red glass, carried: 33-items-v2.md 4a) or while you look through the hag stone (W.looking).
  const redGlass = () => G.hasAbility('redeye') || W.looking();
  const eyeLight = (e) => W.light(Object.assign({}, EYE_LIGHT, e.real && redGlass() ? { color: '#ff2020', intensity: 0.3 } : null));
  G.registerEntityKind('eyes', {
    layer: 1,
    defaults: { glyph: '°', sprite: ['°°'], spriteAnchor: { x: 0, y: 0 }, color: EYE_COL, solid: false, name: 'eyes in the dark', desc: 'A pair of eyes low down in the trees, watching you and blinking now and then.' },
    init(e) { if (G.flag('dawn')) return false; e.light = Object.assign({}, EYE_LIGHT); },
    onTick(e, dt, z) {
      const p = z.player, d = dist(e, p);
      if (e.gone) {
        e.back -= dt;
        if (e.back <= 0 && d > W.S(12)) { e.gone = false; e.hidden = false; e._glass = null; }
        else return;
      }
      if (d > W.S(24)) return;   // cheap early out before the stats lookups below
      // red glass: real eyes show red (and a little brighter, so they read from further off)
      const glass = e.real && redGlass();
      if (glass !== e._glass) {
        e._glass = glass; e.color = glass ? EYE_RED : EYE_COL; e._rgb = W.rgb(e.color); e.light = eyeLight(e);
        e.name = glass ? 'red eyes in the dark' : 'eyes in the dark';
        e.desc = glass ? 'Through the red glass these eyes are red, and they don\'t blink.' : 'A pair of eyes low down in the trees, watching you and blinking now and then.';
      }
      // harmless eyes blink as soon as your light gets near; real ones hold still and let you come
      // closer (a pair that doesn't blink is the tell), which leaves room to flash them first
      const reach = e.real ? Math.max(W.S(3), W.playerLightRadius() - W.S(4)) : Math.max(W.S(2), W.playerLightRadius() - W.S(3));
      if (d > reach || z.los[e.y * z.w + e.x] !== 1) return;
      if (e.real) return ambush(z, e, false);
      blink(e);
      if (Math.random() < 0.5) W.logOnce('eyes:blink', G.pick(['The eyes blink and are gone.', 'The eyes blink out, and there\'s nothing there now.', 'The eyes blink and slip away into the trees.']), 'muted');
    },
  });
  function blink(e) { e.gone = true; e.hidden = true; e.light = null; e.back = 25 + Math.random() * 25; G.discover('n_eyes'); }
  // a free spot for a creature whose body is `sprite`, near (x, y), not touching the player
  function roomFor(z, x, y, sprite, anchor, rmax = 10) {
    const p = z.player;
    for (let r = 0; r <= rmax; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const X = x + i, Y = y + j;
      const cells = W.spriteCells({ x: X, y: Y, sprite, spriteAnchor: anchor });
      if (cells.every((c) => z.inside(c.x, c.y) && !z.blocked(c.x, c.y, { swims: false }) && Math.abs(c.x - p.x) + Math.abs(c.y - p.y) > 1)) return { x: X, y: Y };
    }
    return null;
  }
  // Real eyes: two wolfshades, one where the eyes were and one in the dark behind you.
  // pinned (a flash caught the eyes): they come out stunned and burning.
  function ambush(z, e, pinned) {
    z.remove(e);
    const p = z.player, bx = p.x - Math.sign(e.x - p.x) * W.S(4), by = p.y - Math.sign(e.y - p.y) * W.S(4);
    const spots = [roomFor(z, e.x, e.y, WOLF, WOLF_A), roomFor(z, bx, by, WOLF, WOLF_A)].filter(Boolean);
    const st = G.stats(), flashDmg = 6 + st.atk + 2 * (st.light || 0);
    for (const c of spots) {
      const w = z.spawn({ kind: 'enemy', enemy: 'wolfshade', x: c.x, y: c.y });
      if (!w) continue;
      w.engaged = true; w.atkCd = pinned ? 0 : 0.4;
      if (pinned) { w.stun = 2.5; W.damageEnemy(w, flashDmg, { src: 'flash' }); }
    }
    W.log(pinned ? 'The flash catches eyes that don\'t blink, and two wolfshades tumble out of the dark, burning.'
      : G.pick(['The eyes don\'t blink. They come closer, and something moves behind you.', 'These eyes don\'t go away. They get bigger, and there are more behind you.', 'The eyes stay, and two shapes come out of the dark at once.']), pinned ? 'c-good' : 'c-bad');
    G.discover('n_eyes');
    console.log('[forest] real eyes', e.id, pinned ? 'flashed' : 'sprang', '->', spots.length, 'wolfshades at', spots.map((c) => c.x + ',' + c.y).join(' '));
  }

  // wisp: a light that keeps ahead of you along `path` (cells). At the end it calls its trap/gift.
  const WISP_LIGHT = { orange: { radius: 3.5, color: '#ff9a40', intensity: 0.8, flicker: 0.3 }, blue: { radius: 3.5, color: '#8ac8ff', intensity: 0.8, flicker: 0.2 } };
  G.registerEntityKind('wisp', {
    layer: 2,
    defaults: { glyph: '∘', solid: false },
    init(e, z) {
      if (G.flag('dawn')) return false;
      if (z.data.wisps && z.data.wisps[e.id]) return false;   // popped or finished for good
      e.k = 0; e.moveT = 0;
      e.name = e.honest ? 'a blue wisp' : 'a wisp';
      e.color = e.honest ? '#bfe2ff' : '#ffc070';
      e.desc = e.honest ? 'A little blue light. It waits for you, then drifts on, as if it wants you to follow.' : 'A little orange light, bobbing about. It wants you to follow it, and it\'s in a hurry.';
      e.light = Object.assign({}, WISP_LIGHT[e.honest ? 'blue' : 'orange']);
    },
    onTick(e, dt, z) {
      e.glyph = Math.sin(z.t * 4 + e.k) > 0 ? '∘' : '˚';
      const d = dist(e, z.player);
      if (d <= W.S(1) && e.k >= e.path.length - 1) return finishWisp(e, z);
      e.moveT -= dt;
      if (e.moveT > 0) return;
      if (d <= W.S(5) && e.k < e.path.length - 1) {
        e.k++; const c = e.path[e.k]; e.x = c.x; e.y = c.y; e.moveT = 0.16 / W.scale();
        if (e.k === 1) G.discover('n_wisp');
      } else if (d <= W.S(2) && e.k >= e.path.length - 1) finishWisp(e, z);
    },
  });
  function bigStumpBump(e, z) {
    if (G.flag('gotFellingAxe')) return W.logOnce('bigstump', 'There\'s nothing left in the stump but the cut.', 'muted');
    const d = z.data, n = d.axePulls = (d.axePulls || 0) + 1;
    console.log('[forest] felling axe pull', n);
    if (n < 3) return W.log(n === 1 ? 'You heave on the handle. The axe moves a little, and the stump creaks loudly.' : 'You heave again. The axe comes up another inch with a loud creak, and somewhere in the yard something creaks back.', 'c-acc');
    G.setFlag('gotFellingAxe'); G.give('fellingaxe');
    W.log('With a crack the axe comes free, and every stump in the yard hears it.', 'c-bad');
    for (const s2 of z.entities) if (s2.kind === 'enemy' && s2.enemy === 'stump' && !s2.dead && String(s2.id).startsWith('stump_yard')) stumpWake(s2, 'axe');
  }
  function wispDone(z, e) { (z.data.wisps = z.data.wisps || {})[e.id] = true; }
  function finishWisp(e, z) {
    if (e.dead) return;
    z.remove(e);
    if (e.honest) {
      wispDone(z, e);
      console.log('[forest] honest wisp reached the glade');
      G.findSecret('forest_glade');
      G.discover('n_glade');
      G.give('wispjar');
      G.ui.dialog([
        { who: '', text: 'The blue wisp stops in the middle of the glade. Above it there\'s a gap in the trees, and moonlight comes straight down through it.' },
        { who: 'a blue wisp', text: 'It circles you twice and lands on the rim of your jar. It wants to come with you.' },
      ]);
      return;
    }
    // orange wisps: an ambush, then they are gone for this visit
    W.log('The wisp giggles and goes out, and something in the dark nearby wakes up.', 'c-bad');
    console.log('[forest] orange wisp', e.id, 'sprang its trap', e.trap);
    for (const s of z.entities) if (s.kind === 'enemy' && s.enemy === 'stump' && dist(s, e) <= W.S(10)) s.wake = true;
    if (e.trap === 'shades') for (let k = 0; k < 2; k++) {
      const c = roomFor(z, e.x + (k ? W.S(3) : -W.S(3)), e.y, WOLF, WOLF_A);
      if (c) { const w = z.spawn({ kind: 'enemy', enemy: 'wolfshade', x: c.x, y: c.y }); if (w) w.engaged = true; }
    }
  }
  G.on('flash', (z) => {
    if (!z || z.id !== ZID) return;
    for (const e of z.entities.slice()) {
      if (e.kind !== 'wisp' || e.dead || !W.inFlash(e.x, e.y, z)) continue;
      if (e.honest) { W.logOnce('wisp:blueflash', 'The blue wisp flinches from the flash, then waits for you.', 'muted'); continue; }
      z.remove(e); wispDone(z, e);
      const n = 60; G.gain(n); z.float(e.x, e.y, '+' + n, '#f4d35e', 1.2);   // 51-bosses-economy.md section 2
      W.log('The wisp pops. It was sixty fireflies clumped together. +' + n + '.', 'c-ff');
    }
    let blinked = 0;
    for (const e of z.entities.slice()) {
      if (e.kind !== 'eyes' || e.dead || e.gone || !W.inFlash(e.x, e.y, z)) continue;
      if (e.real) ambush(z, e, true);
      else { blink(e); e.back = 30; blinked++; }
    }
    if (blinked) W.logOnce('eyes:flash', 'Every pair of eyes in the flash blinks out at once.', 'muted');
  });

  // the nightling: a pair of eyes that does NOT blink away. It is scared of the dark.
  G.registerEntityKind('nightling', {
    layer: 2, remember: false,
    verb: (e) => (e.happy || !G.flag('nightlingMet') ? 'look' : 'give a firefly'),
    defaults: { solid: true, glyph: '¨', color: '#ffd070', name: 'eyes in the dark' },
    init(e, z) {
      e.happy = !!z.data.nightling;
      if (e.happy) { e.glyph = 'ö'; e.name = 'the nightling'; e.color = '#e8c890'; e.light = { radius: 3, color: '#ffd36b', intensity: 0.7, flicker: 0.2 }; e.desc = 'A small furry thing with enormous eyes and a firefly of its own. It has stopped shivering.'; }
      else { e.light = Object.assign({}, EYE_LIGHT, { color: '#ffc040' }); e.desc = 'These eyes don\'t blink away. They stay where they are, and they look worried.'; }
    },
    onTick(e, dt, z) {
      if (e.happy) return;
      const near = dist(e, z.player) <= W.S(2);
      // by day there is no dark to hide in: you can see the whole creature from anywhere
      const seen = near || G.flag('dawn');
      e.glyph = seen ? 'ö' : '¨'; e.name = seen ? 'a small, frightened thing' : 'eyes in the dark';
    },
    onBump(e, z) {
      if (e.happy) return G.ui.dialog([{ who: 'the nightling', text: G.flag('dawn') && G.sky.sunUp() ? 'The nightling is blinking at the daylight. It holds up its firefly to show it to the sun.' : G.pick(['The nightling holds up its firefly to show you. It\'s proud of it.', 'It chirps at you.', 'It has made a little nest around the firefly.']) }]);
      if (dist(e, z.player) > 1) return;
      if (!G.flag('nightlingMet')) { G.setFlag('nightlingMet'); return G.ui.dialog([{ who: '', text: G.flag('dawn') && G.sky.sunUp() ? 'A small furry thing, mostly eyes, pressed into a hollow between the roots. It\'s squinting in the daylight and staring at your jar.\n\nIt wants a light of its own.' : 'A small furry thing, mostly eyes, pressed into a hollow between the roots. It\'s shivering and staring at your lantern.\n\nIt wants a light of its own.' }]); }
      if (G.ff() < 1) return G.ui.dialog([{ who: '', text: 'It looks at your empty jar, then at you.' }]);
      G.ui.say('', 'The big eyes are looking at your jar.', [
        { label: 'give it a firefly', fn: () => {
          G.spend(1); z.data.nightling = true; e.happy = true;
          G.findSecret('forest_nightling'); G.discover('n_nightling');
          console.log('[forest] nightling given a firefly');
          e.glyph = 'ö'; e.name = 'the nightling'; e.color = '#e8c890'; e._rgb = W.rgb(e.color);
          e.light = W.light({ radius: 3, color: '#ffd36b', intensity: 0.7, flicker: 0.2 });
          const n = 180; G.gain(n);
          G.ui.dialog([{ who: '', text: 'You let one firefly drift down to it. The little thing catches it carefully in both paws and ' + (G.flag('dawn') ? 'holds it close' : 'stops shivering') + '.\n\nThen it scurries into the roots, comes back with an armful of fireflies it has been hoarding for a long time, and pushes all of them at you. +' + n + '.\n\nYou think it was saving up for a light of its own.' }]);
        } },
        { label: 'not now', fn: () => {} },
      ]);
    },
  });

  // ======================================================================
  // notes, secrets, cast
  // ======================================================================
  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  const gladeFound = () => !!(G.state.flags.secrets || {}).forest_glade;
  N('n_forest', 'places', 'the Whispering Wood', () => G.flag('dawn') ? 'The wood north of the village, where the trees are old and close together.\n\nIn the daytime enough light gets through them to see by.' : 'The wood north of the village, where the trees are old and close together and don\'t let light through. You can see as far as your lantern reaches, and no farther.\n\nThe trees whisper to each other, and it sounds a lot like complaining.');
  N('n_eyes', 'creatures', 'eyes in the dark', () => 'Pairs of eyes, low down between the trees, that blink and are gone when your light reaches them.\n\nMost of them do. {dim|The ones that don\'t blink are wolfshades, and they never come alone.}' + (G.hasAbility('redeye') ? '\n\nThrough the red glass, the ones that bite are red.' : ''));
  N('n_wolfshade', 'creatures', 'wolfshades', 'Wolf-shaped pieces of the dark that run fast. They wait behind eyes that look like all the other eyes, and they come out two at a time.\n\nLike every shadow, they shrug off your blows unless they\'re standing in the light. Close to your lantern counts, and a flash counts more.\n\nThey don\'t run at you from the front. One melts into the dark and comes out again just past your light, round behind you, and the place it\'s going glows faintly first. It drops its head, then comes in fast, and a bite from behind is the worst kind. If you turn and face it, it backs off. A wall at your back helps.');
  N('n_owl', 'creatures', 'owls', 'They sit still, up out of reach, and line you up. When you are in a straight line with one, it says "hoo", spreads its wings and dives the whole length of the clearing. A dive that hits you knocks you flat.\n\nAfter a dive they sit on the ground for a moment. That\'s when to hit them.\n\nThey drop {ff|owl feathers}, which are good in [[n_cauldron]].');
  N('n_stump', 'creatures', 'stumps', () => 'The woodcutters left rows of old stumps behind them.\n\n{dim|Some of them have teeth, and you only find out when you walk past. They hate a sudden light.}' +
    (G.count('stumpRootHeld') || G.flag('stumpWoke') ? '\n\nAn awake one sends a root at you under the floor, in a straight line, and the ground cracks along it. If the root reaches you it holds your ankle while the stump comes in to bite. Step off the line, or hit the root to let go.' : ''));
  N('n_wisp', 'creatures', 'wisps', () => 'Little lights that bob ahead of you between the trees and wait for you to follow. They move on when you get close.\n\nThe orange ones giggle at the end, and that\'s never good. A flash pops them.\n\n' + (gladeFound() ? 'Fennick said there was a blue one once. It lives with you now.' : 'Fennick says there was a blue one once.'));
  N('n_glade', 'places', 'the moonlit glade', 'A clearing deep in the east of the wood where the trees have opened a crack and let the moon in. The blue wisp lived here until it came away with you.');
  N('n_nightling', 'creatures', 'the nightling', 'A small furry creature, mostly eyes, that was afraid of the dark. You gave it a firefly, and it gave you every firefly it had.');
  N('n_hut', 'places', 'Fennick\'s hut', 'A hut in a clearing, with a lit window and a kettle that\'s always on. It\'s the only warm place in the wood. You can rest here; Fennick won\'t mind.');
  N('n_fennick', 'people', 'Fennick', 'An old man who lives alone in the wood. He knows a lot about light, and he teaches spells: favors the fireflies agree to do for you.\n\nHe loses his spectacles a lot.');
  N('n_spells', 'things', 'spells', 'Fennick\'s spells are things you ask the fireflies in your jar to do. They do it, and some of them don\'t come back, so every cast costs fireflies.\n\n' +
    '- **spark** [1]: A bolt of light where you are facing, as hot as a struck match. It hurts shadows anywhere.\n- **mend** [2]: The fireflies settle on your scrapes and heal them over a few seconds, if nothing hits you first.\n- **ward** [3]: A ring of fireflies for a heartbeat: it catches the next blow from a creature completely, and the creature reels.\n- **swarm** [4]: The jar bursts open and bites everything nearby, shadows too.');
  G.registerSecret('forest_glade', 'the honest wisp');
  G.registerSecret('forest_nightling', 'a light of its own');
  G.registerCast({ id: 'fennick', name: 'Fennick', role: 'the hermit of the Whispering Wood', order: 45,
    // the credits read this when they roll, so it counts what he really taught you
    get line() {
      const n = G.state.spells.filter((id) => ['spark', 'mend', 'ward', 'swarm'].includes(id)).length, riddle = G.flag('gotNoteFa');
      if (!n && !riddle) return 'Kept the kettle on for you.';
      const parts = [];
      if (n) parts.push(['one', 'two', 'three', 'four'][n - 1] + ' ' + G.pl(n, 'spell', 'spells'));
      if (riddle) parts.push('one riddle');
      return 'Taught you ' + parts.join(' and ') + '.';
    } });
  G.registerCast({ id: 'nettle', name: 'Nettle', role: 'Fennick\'s cat', line: 'Ignored you the entire time.', order: 46 });

  // ======================================================================
  // the forest map (scale 2: designed on the fine grid, see docs/wiki/20-world.md "forest")
  // Generated from a fixed seed with G.mapkit: wide trails (main trail 7 cells, side trails 5) carved by
  // stamping a disc along each wandering walk, real clearings for the owls and the stump rows, the
  // Hollow Tree in the north. Changing a seed, a waypoint or a radius moves things: entity ids stay
  // stable because every persistent entity has an explicit id.
  // ======================================================================
  const FW = 170, FH = 120;
  const P = {
    S: { x: 85, y: 113 }, A: { x: 76, y: 99 }, B: { x: 98, y: 85 }, C: { x: 78, y: 69 }, D: { x: 100, y: 52 }, E: { x: 82, y: 38 }, F: { x: 85, y: 27 },
    H: { x: 40, y: 77 },          // the hut clearing
    WL: { x: 28, y: 96 },         // the west loop clearing (an owl)
    WD: { x: 12, y: 106 },        // the west dead end (a chest)
    NL: { x: 14, y: 52 },         // the nightling's hollow
    YARD: { x: 142, y: 100 },     // the woodcutters' yard (stump rows, a chest; the east wisp's trap)
    NEST: { x: 140, y: 28 },      // the owls' nest (Fennick's spectacles)
    GLADE: { x: 150, y: 72 },     // the moonlit glade (the blue wisp)
    WW: { x: 46, y: 26 },         // the west wisp's clearing (an ambush, a chest)
  };
  const TREE = { x: 85, y: 10, rx: 21, ry: 9.6 };   // the Hollow Tree's trunk
  const TREE_DOOR_Y = 17;                           // exits on (84..86, 17)
  const HUT = { x0: 33, y0: 62, w: 16, h: 8 };      // hut stamp; door (40, 69) + (41, 69)
  const HUT_DOOR = { x: 40, y: HUT.y0 + HUT.h - 1 };
  const STUMP_ROWS = [];                            // scenery stump pairs [x, y] (left cell)
  // found gear (docs/wiki/32-gear.md), carved after every random step of the generator so the rest of
  // the wood keeps its shape:
  //   RACE: the woodcutters' race, a loop of trail west of the main trail. Ring the bell at the start,
  //     touch the far post before it stops ringing (RACE.secs), win `quickboots`.
  //   BROOK: a clearing east of the trail with a shallow brook ('≈', ability `wade`) across it and a box
  //     on the far bank.
  //   BRAMBLE: dead brambles ('j') closing a nook off the woodcutters' yard; light the woodcutters'
  //     brazier with a live coal (ability `heatproof`: Pell's mitts, Brannoch's forge) and they burn away.
  const RACE = { path: [{ x: 88, y: 49 }, { x: 80, y: 49 }, { x: 62, y: 43 }, { x: 44, y: 45 }, { x: 40, y: 53 }, { x: 58, y: 57 }, { x: 76, y: 55 }],
    bell: { x: 81, y: 47 }, post: { x: 78, y: 55 }, sign: { x: 84, y: 51 }, secs: 7, box: { x0: 36, y0: 40, x1: 82, y1: 60 },
    // Old Abe's record (Items v2, 33-items-v2.md 4c "the woodcutters' race"): at the far post within RECORD rings of the
    // bell, one every RING s of its clock (the first as you ring it). Timed 2026-11-29 on the bot's best line: plain 6.1 s
    // (8 rings), running shoes 5.3 s (7), shoes + a swift draught 7, the vault with the coil spring + shoes 6: nobody beats five on their feet. The
    // hourglass (G.slowAll halves the bell's clock for 4 s) with the shoes makes it 3.3 s (5); and the old scarecrow
    // planted beside the bell holds its rope (`rope: true`, W.pressed), so it hangs and stops counting while it stands.
    ring: 0.8, record: 5 };
  const BROOK = { way: [{ x: 108, y: 52 }, { x: 117, y: 53 }], glade: { x: 121, y: 54, rx: 6, ry: 4 }, water: { x0: 128, x1: 130, y0: 51, y1: 57 }, nook: { x: 134, y: 54, rx: 3.5, ry: 3 } };
  const BRAMBLE = { x0: 158, x1: 160, y0: 98, y1: 100, nook: { x0: 161, y0: 97, x1: 166, y1: 101 }, brazier: { x: 156, y: 101 } };
  // Items v2 (docs/wiki/33-items-v2.md 4b), carved into solid trees beside the brook clearing (map checked 2026-11-29):
  //   POLE: the brook runs on north of the clearing as a narrow channel (x129-130); a fallen log ('k') crosses it to a
  //     pocket on the far bank with the vaulting pole. Wading up the channel (wellies) also gets you there. A board on
  //     the near bank. The pocket is walled off from the brook box's nook by trees, so the box still needs a crossing.
  //   REACH: below the clearing the brook drops into a deep pool ('Q', solid; `gap`, so only the vault clears it) 6 rows
  //     tall, with a cache on the far side. Vault 3 (6 fine cells) can't clear it; vault 6 (the coil spring) can.
  const POLE = { bank: { x0: 123, y0: 47, x1: 128, y1: 50 }, channel: { x0: 129, x1: 130, y0: 46, y1: 50 }, log: 48, pocket: { x0: 131, y0: 46, x1: 135, y1: 48 },
    pole: { x: 133, y: 47 }, board: { x: 125, y: 48 } };
  const REACH = { bank: { x0: 118, x1: 124, y: 58 }, pool: { x0: 117, x1: 125, y0: 59, y1: 64 }, far: { x0: 118, x1: 124, y0: 65, y1: 66 }, box: { x: 123, y: 66 } };
  const NEW_OPEN = new Set();   // cells these two opened: the eyes ignore them, so every pair of eyes stays where it was
  const built = (function build() {
    const K = G.mapkit.grid(FW, FH, 'Y', 5813);
    const R = K.r;
    const widen = (path, r, ch = 'l') => { for (const c of path) K.disc(c.x, c.y, r, r, ch, (old) => old === 'Y' || old === 'l'); return path; };
    const trail = (pts, r, wiggle) => { let all = []; for (let i = 0; i + 1 < pts.length; i++) all = all.concat(K.walk(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, { ch: 'l', wiggle })); return widen(all, r); };
    const main = trail([P.S, P.A, P.B, P.C, P.D, P.E, P.F], 3, 0.35);
    K.disc(P.A.x, P.A.y, 10, 6, 'l'); K.disc(P.C.x, P.C.y, 10, 6.5, 'l'); K.disc(P.D.x, P.D.y, 9, 6, 'l'); K.disc(P.E.x, P.E.y, 9, 5.5, 'l');
    K.disc(P.B.x, P.B.y, 15, 8.5, 'l');                 // the old woodcutters' clearing, on the main trail
    // side ways
    trail([P.C, { x: 60, y: 73 }, { x: 44, y: 80 }], 2.2, 0.35);
    const west = trail([P.A, { x: 54, y: 104 }, P.WL, { x: 30, y: 86 }, { x: 36, y: 80 }], 2.2, 0.4);
    K.disc(P.WL.x, P.WL.y, 9, 6, 'l');
    trail([P.WL, P.WD], 2.2, 0.45); K.disc(P.WD.x, P.WD.y, 5, 4, 'l');
    const nl = trail([{ x: 30, y: 71 }, { x: 22, y: 64 }, P.NL], 2.2, 0.35); K.disc(P.NL.x, P.NL.y, 4, 3, 'l');
    const east = trail([P.B, { x: 120, y: 92 }, { x: 130, y: 98 }], 2.2, 0.35);
    K.disc(P.YARD.x, P.YARD.y, 16, 9, 'l');
    trail([P.D, { x: 120, y: 44 }, { x: 128, y: 34 }], 2.2, 0.35);
    K.disc(P.NEST.x, P.NEST.y, 18, 10, 'l');
    // the west wisp's way (carved, and walked by the wisp) and its clearing
    const wispW = trail([{ x: P.E.x - 6, y: P.E.y - 1 }, { x: 64, y: 33 }, P.WW], 2.2, 0.45);
    K.disc(P.WW.x, P.WW.y, 7, 5, 'l');
    // the east wisp follows the yard trail into the stump rows
    const wispE = east.concat(K.walk(130, 98, P.YARD.x - 4, P.YARD.y, { ch: 'l', wiggle: 0.1 }));
    // the blue wisp: east from the crossroads, then through a wall of bushes into the glade
    const blue = trail([{ x: P.C.x + 7, y: P.C.y - 2 }, { x: 108, y: 70 }, { x: 128, y: 72 }], 2.2, 0.35);
    const bush = K.walk(128, 72, 140, 72, { ch: '%', wiggle: 0 }); for (const c of bush) for (const dy of [-1, 0, 1]) K.set(c.x, c.y + dy, '%');
    K.disc(P.GLADE.x, P.GLADE.y, 11, 8, ',');
    K.disc(P.GLADE.x, P.GLADE.y, 2.5, 1.6, '"');
    const blueTail = K.walk(140, 72, P.GLADE.x, P.GLADE.y, { ch: ',', wiggle: 0 });
    // the hut clearing and the foot of the Hollow Tree
    K.disc(P.H.x, P.H.y, 15, 8, 'l');
    K.disc(P.F.x, P.F.y, 25, 8.5, 'l');
    // ragged edges: nibble trees that stand next to open ground, so trails read as woods, not tunnels
    const nib = [];
    for (let y = 2; y < FH - 2; y++) for (let x = 2; x < FW - 2; x++) {
      if (K.get(x, y) !== 'Y') continue;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => K.get(x + dx, y + dy) === 'l').length;
      if (n >= 1 && R() < 0.13 * n) nib.push([x, y]);
    }
    for (const [x, y] of nib) K.set(x, y, 'l');
    // lone trees standing in the big clearings (cover from owls, and something to look at)
    for (const [cx, cy, n] of [[P.F.x, P.F.y + 2, 7], [P.NEST.x, P.NEST.y, 6], [P.WL.x, P.WL.y, 2]]) {
      for (let k = 0; k < n; k++) { const x = cx - 16 + Math.floor(R() * 32), y = cy - 5 + Math.floor(R() * 10); if (Math.abs(x - cx) > 4 && K.get(x, y) === 'l') K.set(x, y, 'Y'); }
    }
    // the stump rows: in the woodcutters' clearing (on the trail) and in the yard. Pairs, 3-cell gaps.
    const rows = (cx, cy, rx, rowsY) => {
      for (const [ry, off] of rowsY) for (let x = cx - rx + off; x <= cx + rx - 2; x += 5) {
        if (K.get(x, cy + ry) === 'l' && K.get(x + 1, cy + ry) === 'l') { K.set(x, cy + ry, 'u'); K.set(x + 1, cy + ry, 'U'); STUMP_ROWS.push([x, cy + ry]); }
      }
    };
    rows(P.B.x, P.B.y, 12, [[-5, 0], [-1, 2], [3, 0], [6, 3]]);
    rows(P.YARD.x, P.YARD.y, 13, [[-6, 1], [-3, 3], [0, 0], [3, 2], [6, 4]]);
    // undergrowth
    for (let y = 1; y < FH - 1; y++) for (let x = 1; x < FW - 1; x++) {
      if (K.get(x, y) !== 'l') continue;
      const v = R();
      if (v < 0.05) K.set(x, y, '"'); else if (v < 0.08) K.set(x, y, ','); else if (v < 0.084) K.set(x, y, '&'); else if (v < 0.087) K.set(x, y, '%');
    }
    // the old path down the middle of the main trail
    main.forEach((c, i) => { if (i % 3 !== 2 && 'l",'.includes(K.get(c.x, c.y))) K.set(c.x, c.y, ':'); });
    // the way out to the village: a road 3 wide to the south edge
    for (let y = P.S.y; y < FH; y++) for (let x = P.S.x - 1; x <= P.S.x + 1; x++) K.set(x, y, ':');
    // the hut: a roof, plank walls, two windows (entities), a door two wide
    for (let j = 0; j < HUT.h; j++) for (let i = 0; i < HUT.w; i++) {
      const x = HUT.x0 + i, y = HUT.y0 + j;
      if (j < 3) { const inset = 2 - j; K.set(x, y, i < inset || i >= HUT.w - inset ? 'l' : i === inset ? '/' : i === HUT.w - 1 - inset ? '\\' : '^'); }
      else K.set(x, y, 'h');
    }
    K.set(HUT_DOOR.x, HUT_DOOR.y, '.'); K.set(HUT_DOOR.x + 1, HUT_DOOR.y, '.');
    for (let x = HUT.x0 - 1; x <= HUT.x0 + HUT.w; x++) if (K.get(x, HUT.y0 + HUT.h) === 'Y') K.set(x, HUT.y0 + HUT.h, 'l');
    // the Hollow Tree: an enormous trunk with shelf fungus climbing it and roots humped around its foot
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const dx = (x - TREE.x) / TREE.rx, dy = (y - TREE.y) / TREE.ry;
      if (dx * dx + dy * dy <= 1) K.set(x, y, 'B');
    }
    for (let y = 1; y < FH; y++) for (let x = 1; x < FW - 1; x++) {
      if (K.get(x, y) !== 'B') continue;
      const edge = [[1, 0], [-1, 0], [0, 1]].some(([dx, dy]) => K.get(x + dx, y + dy) !== 'B');
      if (edge && y % 3 === 1 && Math.abs(x - TREE.x) > 9) K.set(x, y, 'G');
    }
    for (let k = -4; k <= 4; k++) { if (!k) continue; const x0 = TREE.x + k * 4; for (let j = 0; j < 3; j++) { const x = x0 + Math.sign(k) * j, y = 19 + j; if (K.get(x, y) !== 'B') K.set(x, y, 'r'); } }
    for (let y = TREE_DOOR_Y; y <= 20; y++) for (let x = TREE.x - 1; x <= TREE.x + 1; x++) K.set(x, y, 'd');
    // ---- found gear (see RACE / BROOK / BRAMBLE above); no random numbers from here on ----
    const carve = (pts, rx, ry) => { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1); for (let k = 0; k <= n; k++) K.disc(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, rx, ry, 'l', (old) => old === 'Y'); } };
    carve(RACE.path, 2.2, 1.4);
    carve(BROOK.way, 2.2, 1.4);
    K.disc(BROOK.glade.x, BROOK.glade.y, BROOK.glade.rx, BROOK.glade.ry, 'l', (old) => old === 'Y');
    K.disc(BROOK.nook.x, BROOK.nook.y, BROOK.nook.rx, BROOK.nook.ry, 'l', (old) => old === 'Y');
    for (let y = BROOK.water.y0; y <= BROOK.water.y1; y++) for (let x = BROOK.water.x0; x <= BROOK.water.x1; x++) K.set(x, y, '≈');
    K.rect(BRAMBLE.nook.x0, BRAMBLE.nook.y0, BRAMBLE.nook.x1, BRAMBLE.nook.y1, 'l');
    for (let x = BRAMBLE.x0; x <= BRAMBLE.x1; x++) {
      for (const y of [BRAMBLE.y0 - 2, BRAMBLE.y0 - 1, BRAMBLE.y1 + 1, BRAMBLE.y1 + 2]) K.set(x, y, 'Y');   // the thicket is the only way in
      for (let y = BRAMBLE.y0; y <= BRAMBLE.y1; y++) K.set(x, y, 'j');
    }
    const open = (x, y, ch) => { if (K.get(x, y) === 'Y') NEW_OPEN.add(x + ',' + y); K.set(x, y, ch); };
    const area = (a, ch) => { for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) open(x, y, ch); };
    area(POLE.bank, 'l'); area(POLE.pocket, 'l'); area(POLE.channel, '≈');
    for (let x = POLE.channel.x0; x <= POLE.channel.x1; x++) open(x, POLE.log, 'k');
    for (let x = REACH.bank.x0; x <= REACH.bank.x1; x++) open(x, REACH.bank.y, 'l');
    area(REACH.pool, 'Q'); area(REACH.far, 'l');
    // keep everything enclosed
    for (let x = 0; x < FW; x++) { if (Math.abs(x - P.S.x) > 1) K.set(x, FH - 1, 'Y'); K.set(x, 0, 'Y'); }
    for (let y = 0; y < FH; y++) { K.set(0, y, 'Y'); K.set(FW - 1, y, 'Y'); }
    // a wisp walks its path cell by cell: cut out the loops the wandering carve made
    const unloop = (path) => { const out = [], at = new Map(); for (const c of path) { const k = c.x + ',' + c.y; if (at.has(k)) { const i = at.get(k); for (const d of out.splice(i + 1)) at.delete(d.x + ',' + d.y); } else { at.set(k, out.length); out.push(c); } } return out; };
    return { K, main, west, nl, wispW: unloop(wispW), wispE: unloop(wispE), blue: unloop(blue.concat(bush, blueTail)) };
  })();
  const K = built.K;
  // j brambles and ≈ the brook: walkable once burnt / with the wellies; k the fallen log; Q the deep pool, crossed by a vault
  const WALK = new Set(['l', ':', ',', '"', '%', '&', 'r', '.', 'd', 'j', 'a', '≈', 'k', 'Q']);
  // Fail loudly if the generator ever cuts something off: every walkable cell must be reachable from the village road.
  {
    const seen = new Set([P.S.x + ',' + P.S.y]), q = [P.S];
    for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = q[i].x + dx, y = q[i].y + dy, k = x + ',' + y;
      if (!seen.has(k) && WALK.has(K.get(x, y))) { seen.add(k); q.push({ x, y }); }
    }
    let lost = 0; K.c.forEach((row, y) => row.forEach((ch, x) => { if (WALK.has(ch) && !seen.has(x + ',' + y)) { lost++; K.set(x, y, 'Y'); } }));
    if (lost > 60) throw new Error('[forest] the map generator cut off ' + lost + ' walkable cells; a corridor was overwritten');
    if (lost) console.log('[forest] filled ' + lost + ' stray unreachable cells with trees');
  }
  // Entity placement: snap each spec to the nearest free cells where its whole body fits.
  const used = new Set();
  const reserve = (x, y) => used.add(x + ',' + y);
  const bodyAt = (x, y, spec) => (spec.sprite ? W.spriteCells({ x, y, sprite: spec.sprite, spriteAnchor: spec.spriteAnchor }) : [{ x, y }]);
  const SPRITES = { wolfshade: [WOLF, WOLF_A], owl: [OWL_PERCH, OWL_A], stump: [STUMP_SLEEP, STUMP_A] };
  const ents = [];
  const put = (spec, x, y) => {
    const look = spec.kind === 'enemy' ? { sprite: SPRITES[spec.enemy][0], spriteAnchor: SPRITES[spec.enemy][1] } : spec;
    const c = K.nearest(x, y, (ch, X, Y) => bodyAt(X, Y, look).every((b) => WALK.has(K.get(b.x, b.y)) && !'%j≈kQ'.includes(K.get(b.x, b.y)) && !used.has(b.x + ',' + b.y)));
    for (const b of bodyAt(c.x, c.y, look)) reserve(b.x, b.y);
    ents.push(Object.assign({ x: c.x, y: c.y }, spec));
    return c;
  };
  for (let y = P.S.y - 2; y < FH; y++) for (let x = P.S.x - 1; x <= P.S.x + 1; x++) reserve(x, y);
  for (let y = TREE_DOOR_Y; y <= 23; y++) for (let x = TREE.x - 1; x <= TREE.x + 1; x++) reserve(x, y);
  for (let y = HUT_DOOR.y; y <= HUT_DOOR.y + 2; y++) for (const x of [HUT_DOOR.x, HUT_DOOR.x + 1]) reserve(x, y);

  // ways out
  [-1, 0, 1].forEach((dx, k) => ents.push({ kind: 'exit', id: k === 1 ? 'forest_to_village' : 'forest_to_village_' + k, x: P.S.x + dx, y: FH - 1, to: 'village', at: 'north', glyph: '<', name: 'the way back to the village' }));
  [0, 1].forEach((dx) => ents.push({ kind: 'exit', id: dx ? 'forest_to_hut_2' : 'forest_to_hut', x: HUT_DOOR.x + dx, y: HUT_DOOR.y, to: FHUT, at: 'door', glyph: '+', color: '#d09050', name: 'the door of a hut' }));
  [-1, 0, 1].forEach((dx) => ents.push({ kind: 'exit', id: dx ? 'forest_to_hollow' + (dx < 0 ? '_w' : '_e') : 'forest_to_hollow', x: TREE.x + dx, y: TREE_DOOR_Y, to: 'hollow1', at: 'bottom', glyph: '>', color: '#c8a070', name: 'a doorway into the Hollow Tree' }));
  ents.push({ kind: 'thing', id: 'hut_window_l', x: HUT.x0 + 3, y: HUT.y0 + 5, glyph: '■', color: '#ffc870', name: 'a lit window', desc: 'Warm light comes out of it, and a smell of tea. Someone is home.', light: { radius: 5, color: '#ffb060', intensity: 1.0, flicker: 0.12 } });
  ents.push({ kind: 'thing', id: 'hut_window_r', x: HUT.x0 + HUT.w - 4, y: HUT.y0 + 5, glyph: '■', color: '#ffc870', name: 'a lit window', desc: 'A cat is sitting in this window, blocking most of the light.', light: { radius: 4, color: '#ffb060', intensity: 0.7, flicker: 0.12 } });
  ents.push({ kind: 'thing', id: 'glade_moon', x: P.GLADE.x, y: P.GLADE.y - 2, hidden: true, solid: false, name: 'moonlight', light: { radius: 6, color: '#b8c8ff', intensity: 0.75, flicker: 0.03 } });
  ents.push({ kind: 'sign', id: 'forest_sign', x: P.S.x + 3, y: P.S.y - 1, name: 'a mossy signpost', text: () => G.flag('dawn') ? 'THE WHISPERING WOOD\n\nSomeone has scratched out "whispering" and written "chatty". The chirping in the trees is birds.' : 'THE WHISPERING WOOD\n\nNo whispering back.' });
  K.set(P.S.x + 3, P.S.y - 1, 'l'); reserve(P.S.x + 3, P.S.y - 1);
  put({ kind: 'sign', id: 'hut_sign', name: 'a crooked arrow nailed to a tree', text: '<- FENNICK\n\nTea, spells and riddles.\nPlease knock.' }, P.C.x - 9, P.C.y + 2);
  // the felling axe in the biggest stump: three bumps pull it out, and the noise wakes the yard's live stumps
  put({ kind: 'thing', id: 'abe_bigstump', name: 'the biggest stump', sprite: [' / ', '▟█▙'], spriteAnchor: { x: 1, y: 1 }, footprint: true, glyph: '█', color: STUMP_COL,
    spriteColor: (ch) => (ch === '/' ? '#c0c0c8' : null),
    verb: () => (G.flag('gotFellingAxe') ? null : 'pull the axe'), onBump: bigStumpBump,
    desc: () => (G.flag('gotFellingAxe') ? 'The biggest stump in the yard, with a deep cut in the top where an axe was.'
      : 'The biggest stump in the yard. An axe is sunk in the top of it up to the head, and the handle has ABE burnt into it.') }, P.YARD.x, P.YARD.y - 6);
  put({ kind: 'sign', id: 'yard_sign', name: 'a board on a stump', text: () => 'WOODCUTTERS\' YARD\n\nSomeone has carved under it, smaller: "The stumps bite. We left."' }, P.YARD.x - 14, P.YARD.y + 1);
  // lamps along the trail: lanterns hung on branches, a real light-for-fireflies decision
  [[P.A, 40], [P.C, 60], [P.D, 80], [P.E, 100]].forEach(([c, cost], k) => put({ kind: 'lamp', id: 'forest_lamp_' + k, cost, name: 'an old lantern on a branch', radius: 6,
    prompt: 'An old lantern hanging from a branch, cold. Someone used to light these, a long time ago.\nLight it with ' + cost + ' fireflies?', litMsg: 'The lantern catches and lights up the trail around it.' }, c.x + 5, c.y - 3));
  // wisps
  ents.push({ kind: 'wisp', id: 'wisp_east', x: built.wispE[0].x, y: built.wispE[0].y, path: built.wispE.slice(6), trap: 'stumps' });
  ents[ents.length - 1].x = built.wispE[6].x; ents[ents.length - 1].y = built.wispE[6].y;
  ents.push({ kind: 'wisp', id: 'wisp_west', x: built.wispW[0].x, y: built.wispW[0].y, path: built.wispW, trap: 'shades' });
  ents.push({ kind: 'wisp', id: 'wisp_blue', honest: true, x: built.blue[0].x, y: built.blue[0].y, path: built.blue });
  // the nightling, at the back of its hollow
  put({ kind: 'nightling', id: 'nightling' }, P.NL.x - 2, P.NL.y - 2);
  // the owls' nest with Fennick's spectacles; owls perch around the big clearings
  put({ kind: 'pickup', id: 'spectacles', item: 'spectacles', glyph: '*', color: '#d8d8e0', name: 'something round and glinting', text: 'A pair of spectacles, in a nest of twigs and feathers.', when: () => !G.flag('fennickSpecs') }, P.NEST.x + 2, P.NEST.y);
  for (const [x, y, id] of [[P.NEST.x - 14, P.NEST.y - 6, 'owl_nest_w'], [P.NEST.x + 13, P.NEST.y - 7, 'owl_nest_e'], [P.NEST.x - 4, P.NEST.y + 8, 'owl_nest_s'],
    [P.F.x - 18, P.F.y - 3, 'owl_foot_w'], [P.F.x + 18, P.F.y + 2, 'owl_foot_e'], [P.WL.x - 6, P.WL.y - 4, 'owl_west']]) put({ kind: 'enemy', id, enemy: 'owl' }, x, y);
  // chests
  put({ kind: 'chest', id: 'forest_chest_east', fireflies: 220, items: [{ id: 'bun', q: 2 }, { id: 'glowcap', q: 2 }], text: 'A woodcutter\'s chest, left behind in a hurry.' }, P.YARD.x + 13, P.YARD.y - 1);
  put({ kind: 'chest', id: 'forest_chest_west', fireflies: 160, items: ['owlfeather', 'penny'], text: 'A chest at the end of a dead-end path.' }, P.WD.x - 2, P.WD.y);
  put({ kind: 'chest', id: 'forest_chest_wisp', fireflies: 220, text: 'A little chest, right where the wisp went out.' }, P.WW.x - 4, P.WW.y - 1);
  // found gear (32-gear.md): the race, the brook's box, the brambles' nook, and two secrets for Wen's goggles
  put({ kind: 'thing', id: 'race_bell', rope: true, glyph: 'Ω', color: '#c8a050', name: 'a bell on a post', verb: () => (W.zone && W.zone.race ? null : 'ring'), onBump: raceBell,
    desc: 'A brass bell on a post, with a rope running from it along the trees.' }, RACE.bell.x, RACE.bell.y);
  put({ kind: 'sign', id: 'race_sign', name: 'a board by the bell', text: 'THE WOODCUTTERS\' RACE\n\nRing the bell, then run the trail round to the far post. The cage on the post only opens while the bell is still ringing.\n\nPrize: Old Abe\'s running shoes. He says nobody will ever beat him.\n\nRECORD: Old Abe, at the far post before the bell\'s sixth ring. Do as well and the purse on the top shelf of the cage is yours.' }, RACE.sign.x, RACE.sign.y);
  put({ kind: 'thing', id: 'race_post', glyph: '‡', color: '#a08060', name: 'the far post', verb: () => (G.flag('raceWon') && G.flag('raceRecord') ? null : 'open the cage'), onBump: racePost,
    desc: () => (G.flag('raceWon') && G.flag('raceRecord') ? 'The far post of the woodcutters\' race, with an empty cage on it.'
      : (G.flag('raceWon') ? 'A post with a little cage on it.' : 'A post with a little cage on it, and a pair of running shoes inside.') + (G.flag('raceRecord') ? '' : ' On the top shelf of the cage there\'s a fat leather purse labelled RECORD.') + ' A rope runs from the cage\'s latch back along the trees.') }, RACE.post.x, RACE.post.y);
  put({ kind: 'chest', id: 'brook_box', fireflies: 150, items: [{ id: 'riverweed', q: 3 }, { id: 'penny' }], name: 'a tin box', desc: 'A tin box on the far bank of the brook.',
    text: 'A tin box somebody left on the far bank, where nobody in ordinary shoes would bother to go. It holds fireflies, some river weed and a green penny.' }, BROOK.nook.x + 1, BROOK.nook.y);
  put({ kind: 'pickup', id: 'vaultpole', item: 'vaultpole', glyph: '/', color: '#c0a070', name: 'a long pole in the grass',
    text: 'A long ash pole is lying in the grass on the far bank, with ABE cut into the top of it. One end is scuffed white from being planted in the brook.' }, POLE.pole.x, POLE.pole.y);
  put({ kind: 'sign', id: 'brook_board', name: 'a board on the bank', text: 'NO VAULTING OVER THE BROOK.\n\nAbe, this means you.' }, POLE.board.x, POLE.board.y);
  put({ kind: 'chest', id: 'reach_box', fireflies: 1500, items: [{ id: 'healpotion', q: 2 }], name: 'a tin box on the far side of the pool',
    desc: 'A tin box on the far side of the deep pool, where somebody once got across and left it.',
    text: 'Somebody got over the deep pool once and left this box on the far side. It holds fireflies and two healing potions, with a note: "If you got here, you owe me a pole. - Abe."' }, REACH.box.x, REACH.box.y);
  put({ kind: 'thing', id: 'brazier', glyph: 'Ш', name: 'the woodcutters\' brazier', onBump: brazierBump,
    color: '#6a6460',   // lit by burnBrambles (also on every entry once bramblesBurnt)
    verb: () => (G.zoneData(ZID).bramblesBurnt ? null : G.has('livecoal') ? 'light it with the coal' : 'look'),
    desc: () => (G.zoneData(ZID).bramblesBurnt ? 'The woodcutters\' brazier, burning away.' : 'An old iron brazier packed with dry brush, right up against a thicket of dead brambles.') }, BRAMBLE.brazier.x, BRAMBLE.brazier.y);
  put({ kind: 'chest', id: 'bramble_nook', fireflies: 250, items: [{ id: 'swiftdraught', q: 2 }, { id: 'owlfeather', q: 2 }, { id: 'penny' }], name: 'the woodcutters\' locker',
    text: 'The woodcutters\' locker, behind where the brambles were. Among the fireflies and owl feathers are two swift draughts with a label in Old Abe\'s writing: "FOR RACE DAY."' }, BRAMBLE.nook.x0 + 3, BRAMBLE.nook.y0 + 2);
  put({ kind: 'pickup', id: 'abe_jerkin', item: 'jerkin', glyph: '¥', color: '#8a6a48', name: 'a jerkin on a nail',
    text: 'Old Abe\'s leather jerkin, hanging on a nail behind the locker where the brambles kept it dry. The name ABE is burnt into the collar.' }, BRAMBLE.nook.x0 + 1, BRAMBLE.nook.y0);
  put({ kind: 'chest', id: 'forest_hollow_secret', secret: true, glyph: '▫', color: '#8a7a5a', openGlyph: '_', name: 'a hollow in a root', fireflies: 90, items: [{ id: 'glowcap', q: 2 }, { id: 'penny' }],
    revealText: 'Through the goggles, a hollow under a root has been stuffed with leaves on purpose.',
    text: 'Under the leaves in the root hollow, somebody has hidden a handful of fireflies, two glowcaps and a penny.' }, P.H.x - 13, P.H.y - 5);
  put({ kind: 'chest', id: 'forest_stone_secret', secret: true, glyph: '▫', color: '#8a8a80', openGlyph: '_', name: 'a flat stone', fireflies: 120, items: [{ id: 'bun' }],
    revealText: 'With the goggles on, one flat stone by the trail stands out: it\'s the only one without moss on top.',
    text: 'Under the flat stone is a woodcutter\'s tin with fireflies and a bun in it.' }, P.E.x - 7, P.E.y + 3);
  // live stumps hidden in the rows (they replace a scenery pair, so they stand exactly in line)
  {
    const live = (cx, cy, picks, tag) => {
      const mine = STUMP_ROWS.filter(([x, y]) => Math.abs(x - cx) <= 16 && Math.abs(y - cy) <= 9);
      picks.forEach((k, n) => {
        const [x, y] = mine[k % mine.length]; K.set(x, y, 'l'); K.set(x + 1, y, 'l');
        reserve(x, y); reserve(x + 1, y);
        ents.push({ kind: 'enemy', id: 'stump_' + tag + n, enemy: 'stump', x, y });
      });
    };
    live(P.B.x, P.B.y, [3, 11], 'trail');
    live(P.YARD.x, P.YARD.y, [2, 8, 13, 19], 'yard');
  }
  // eyes: on tree cells bordering the open wood, away from the entrance, the hut and the glade
  {
    const Rr = G.mapkit.rng(991), spots = [];
    for (let y = 4; y < FH - 10; y++) for (let x = 2; x < FW - 2; x++) {
      // the cells NEW_OPEN carved still count as the trees they were, so the list (and the seeded picks) match the old map
      if (K.get(x, y) !== 'Y' && !NEW_OPEN.has(x + ',' + y)) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => 'l:,"'.includes(K.get(x + dx, y + dy)) && !NEW_OPEN.has((x + dx) + ',' + (y + dy)))) continue;
      if (dist({ x, y }, P.GLADE) < 20 || dist({ x, y }, P.H) < 18 || dist({ x, y }, P.S) < 14) continue;
      if (x >= RACE.box.x0 && x <= RACE.box.x1 && y >= RACE.box.y0 && y <= RACE.box.y1) continue;   // a race, not an ambush
      spots.push({ x, y });
    }
    const placed = [];
    for (let k = 0; placed.length < 44 && spots.length && k < 4000; k++) {
      const s = spots.splice(Math.floor(Rr() * spots.length), 1)[0];
      if (placed.some((o) => dist(o, s) < 9)) continue;
      placed.push(s);
      ents.push({ kind: 'eyes', id: 'eyes_' + placed.length, x: s.x, y: s.y, real: placed.length % 4 === 0 });
    }
  }

  const WHISPERS = ['The trees are whispering, and one of them says your name.', 'Two trees are arguing in whispers about whose roots are whose.', 'The whispering stops when you stop walking, and starts again when you do.',
    'An owl hoots somewhere nearby.', 'You hear the words "the jar" in the leaves, then nothing.', 'A tree whispers that it hasn\'t seen the sun in years.',
    'You\'re fairly sure the trees are complaining about the dark.', 'A tree whispers, quite clearly, "Mind my roots."'];

  // ---- the dark past a small lantern ----
  // The north road from the village is open (it used to refuse you below light 6; owner's rule, 2026-11-28:
  // no "you just can't" gates, docs/wiki/50-pilot-redesign.md "Gates"). Instead, with light < 6 something out
  // past the edge of your light hunts you once you are more than DARK.safe (scale-1) cells from the road: a
  // tell, then a hit every DARK.every s for a growing share of max hp (DARK.frac, ignores defence), so you are
  // dead in about four hits whatever you carry. Back by the road it stops; after DARK.calm s there it forgets
  // you. At light >= 6 (lantern + Wen's lens) or by day it never runs: the wood is exactly as it was.
  const DARK = { safe: 7, first: 1.8, every: 2.6, frac: [0.2, 0.3, 0.45, 0.7, 1], calm: 6 };
  N('n_forestdark', 'creatures', 'something in the dark', 'Something big lives in the dark between the trees, out past the edge of your light. It hits hard, and you never see it.\n\n{dim|It never comes close enough for a small lantern to show it.}');
  function darkFrame(z, dt) {
    const d = z.dark || (z.dark = { on: false, t: 0, hits: 0, calmT: 0 });
    if (G.flag('dawn') || G.stats().light >= 6) return;
    if (dist(z.player, P.S) <= W.S(DARK.safe)) {
      if (d.on && (d.calmT += dt) >= DARK.calm) { d.on = false; d.hits = 0; console.log('[forest] dark: the thing in the dark loses interest (player back by the road)'); }
      return;
    }
    d.calmT = 0;
    if (!d.on) {
      d.on = true; d.t = DARK.first;
      W.log('Something big moves between the trees, out past the edge of your light.', 'c-bad');
      console.log('[forest] dark: light', G.stats().light, '< 6; something hunts the player at', z.player.x + ',' + z.player.y);
      return;
    }
    if ((d.t -= dt) > 0) return;
    const frac = DARK.frac[Math.min(d.hits, DARK.frac.length - 1)];
    d.hits++; d.t = DARK.every;
    G.discover('n_forestdark');
    W.log(d.hits === 1 ? 'Something hits you from out of the dark, past the edge of your light, and is gone before you can turn round.'
      : G.pick(['It comes out of the dark again, from the other side.', 'Something heavy hits you from behind and is gone.', 'You hear it coming this time, but you still can\'t see it.']), 'c-bad');
    const n = Math.ceil(G.stats().maxHp * frac);
    console.log('[forest] dark: hit', d.hits, 'for', n, 'hp (' + Math.round(frac * 100) + '% of max), hp before', G.state.hp, 'at', z.player.x + ',' + z.player.y);
    // a lethal hit wakes you by the road (inside the safe edge), not at a respawn point deeper in the
    // wood: a player who got in on a light buff and set their respawn at Fennick's hut would otherwise
    // die walking out, wake in the hut, and loop
    if (n >= G.state.hp) {
      const s = G.data.zones.forest.entries.south;
      G.state.respawn = { zone: 'forest', x: s.x, y: s.y };
      console.log('[forest] dark: lethal hit; respawn set to the road edge', s.x + ',' + s.y);
    }
    W.hurtPlayer(n, 'something in the dark');
  }

  // ---- the woodcutters' race (32-gear.md: quickboots). The bell's rope runs to the cage's latch on the far
  // post, so the cage is open only while the bell rings (RACE.secs). z.race lives for this visit only.
  // r.t is the bell's own clock: it counts the zone's dt (so the hourglass slows it) and stops while something heavy
  // stands beside the bell holding its rope (W.pressed). r.rings: how many times it has rung (one every RACE.ring s).
  const RECORD_PURSE = { fireflies: 2500, items: { swiftdraught: 2 } };
  const timesWord = (n) => ['once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times'][n - 1] || n + ' times';
  function raceBell(e, z) {
    if (z.race) return;
    if (G.flag('raceWon') && G.flag('raceRecord')) { W.logOnce('race:done', 'You ring the bell for old times\' sake. There\'s nothing left in the cage.', 'muted'); return; }
    z.race = { t: 0, next: RACE.ring, rings: 1, held: false };   // ringing it is the first ring
    W.log('You ring the bell, and it keeps on ringing by itself. Run!', 'c-acc');
    console.log('[forest] race: bell rung at', z.player.x + ',' + z.player.y, '(', RACE.secs, 's to reach the far post; record', RACE.record, 'rings)');
  }
  function raceFrame(z, dt) {
    const r = z.race; if (!r) return;
    const bell = z.find('race_bell'), held = !!bell && W.pressed(bell, z);
    if (held !== r.held) {
      r.held = held;
      console.log('[forest] race: the bell rope is', held ? 'held down' : 'let go', 'at', r.t.toFixed(2), 's,', r.rings, 'rings');
      if (held) W.log('With the rope held down, the bell swings up and hangs there, humming, and the latch stays up.', 'c-acc');
    }
    if (held) return;
    r.t += dt;
    if ((r.next -= dt) <= 0) { r.next += RACE.ring; r.rings++; z.float(z.player.x, z.player.y, '♪', '#e8d8a0', 0.6); }
    if (r.rings === 1 && !r.floated) { r.floated = true; z.float(z.player.x, z.player.y, '♪', '#e8d8a0', 0.6); }
    if (r.t >= RACE.secs) { z.race = null; W.log('The bell stops ringing, and far off the latch on the cage drops shut.', 'muted'); console.log('[forest] race: lost, the bell stopped at', z.player.x + ',' + z.player.y); }
  }
  function racePost(e, z) {
    const shoes = G.flag('raceWon'), record = G.flag('raceRecord');
    if (shoes && record) return W.logOnce('race:post', 'The cage on the post is empty.', 'muted');
    if (!z.race) return W.logOnce('race:post', 'The latch on the cage is down, and it won\'t lift. The rope from it runs back along the trees towards the start.', 'muted');
    const { t, rings } = z.race; z.race = null;
    const beat = !record && rings <= RACE.record;
    console.log('[forest] race: at the post in', t.toFixed(2), 's of bell time,', rings, 'rings (record', RACE.record + ')', beat ? '- RECORD' : '');
    const lines = [];
    if (!shoes) { G.setFlag('raceWon'); G.give('quickboots'); lines.push('You reach the post with the bell still ringing behind you, and the latch is up. You pull Old Abe\'s running shoes out of the cage before it drops.'); }
    if (beat) {
      G.setFlag('raceRecord'); G.gain(RECORD_PURSE.fireflies); for (const id in RECORD_PURSE.items) G.give(id, RECORD_PURSE.items[id]); G.ui.updateCounter();
      lines.push('The bell has only rung ' + timesWord(rings) + '. That\'s as good as Old Abe ever did. You reach up to the top shelf and take the purse marked RECORD: ' + G.fmt(RECORD_PURSE.fireflies) + ' fireflies and two swift draughts.');
    } else if (!record) lines.push(shoes ? 'The latch is up, but the bell has rung ' + timesWord(rings) + ', and the purse on the top shelf is for getting here before its sixth ring. It\'s tied on.' : 'The purse on the top shelf is tied on. The bell had rung ' + timesWord(rings) + ', and Old Abe got here before its sixth.');
    G.ui.dialog(lines.map((text) => ({ who: '', text })));
  }
  // ---- the brambles and the brazier (32-gear.md: heatproof). A live coal from Brannoch's forge lights it.
  function burnBrambles(z) {
    // runs on every entry too (onEnter): the brazier spec's getters were read once at load, so its lit look is set here
    for (let y = BRAMBLE.y0; y <= BRAMBLE.y1; y++) for (let x = BRAMBLE.x0; x <= BRAMBLE.x1; x++) z.setTile(x, y, 'a');
    const b = z.find('brazier');
    if (b) { b.color = '#ffa040'; b._rgb = W.rgb(b.color); b.light = W.light({ radius: 5, color: '#ff9040', intensity: 1.1, flicker: 0.25 }); }
  }
  function brazierBump(e, z) {
    if (z.data.bramblesBurnt) return W.logOnce('brazier', 'The brazier is burning steadily.', 'muted');
    if (!G.has('livecoal')) return W.logOnce('brazier', 'An old iron brazier, packed with dry brush. Firefly light isn\'t hot, so it won\'t catch from your jar. It wants a live coal.', 'muted');
    G.take('livecoal');
    z.data.bramblesBurnt = true;
    burnBrambles(z);
    console.log('[forest] brazier lit with a live coal; the brambles burned away');
    G.ui.dialog([{ who: '', text: 'You drop the coal into the brush. It smokes, then catches, and sparks jump from the brazier into the dead brambles behind it. They go up with a roar and burn down to ash in a few seconds.\n\nBehind where they were there\'s a little clearing with a locker in it.' }]);
  }

  G.registerZone({
    id: ZID, name: 'the whispering wood', scale: 2, ambient: 0.035, ambientColor: '#6a74a8',
    map: K.rows(),
    legend: {
      Y: { tile: 'T', glyph: '♣', color: ['#4c8048', '#467844', '#538a4e', '#40703f'], name: 'an old tree', desc: 'An old tree, standing so close to the others that no light gets through.' },
      l: { tile: '.', glyphs: ".,.'.`", color: ['#4a4030', '#433a2c', '#3e4a30'], name: 'leaf litter', desc: 'Dead leaves that crunch when you walk on them.' },
      B: { tile: '#', glyphs: '#█▓#', color: ['#6e5236', '#634a30', '#77593a'], name: 'the Hollow Tree', desc: 'The trunk is as wide as a house, and the bark goes straight up.' },
      G: { tile: '#', glyph: '&', color: ['#7ff5dc', '#6fe0c8'], name: 'shelf fungus on the Hollow Tree', desc: 'Glowcaps the size of dinner plates, growing up the bark like steps. Something climbs this tree.', light: { radius: 4, color: '#4fd1b5', intensity: 0.7, flicker: 0.05 } },
      r: { tile: '.', glyph: '~', color: ['#6e5236', '#5a442c'], name: 'roots', desc: 'Thick roots, humped up out of the ground.' },
      d: { tile: '.', glyph: '.', color: '#3a2a1c', name: 'the doorway of the Hollow Tree', desc: 'A split in the bark, tall enough to walk through.' },
      u: { tile: '^', glyph: '▟', color: STUMP_COL, name: 'an old stump', desc: 'An old stump. Someone cut this tree down a long time ago.' },
      U: { tile: '^', glyph: '▙', color: STUMP_COL, name: 'an old stump', desc: 'An old stump. Someone cut this tree down a long time ago.' },
      j: { tile: '^', glyph: '‰', color: ['#8a6a4a', '#7a5e40', '#94744e'], name: 'dead brambles', desc: 'Dead brambles, dry as paper, grown right across the gap. Something is back there.' },
      a: { tile: '.', glyphs: ',.\'', color: ['#4a4644', '#55504c'], name: 'ash', desc: 'Grey ash, where the brambles burned.' },
      '≈': { tile: '≈', name: 'a brook', desc: 'A shallow brook, running fast over stones.' },
      k: { tile: '=', glyph: '=', color: ['#7a5a3a', '#6e5032'], name: 'a fallen log', desc: 'A tree that fell across the brook, worn flat on top by boots.' },
      // the deep pool below the clearing (REACH): solid to walk and swim, `gap` so a vault can clear it
      Q: { tile: '^', glyphs: '~', color: ['#1e3a52', '#22425c', '#1a3448'], gap: true, name: 'a deep pool', desc: 'The brook drops into a pool here, black and much too deep to wade, and the current would take you if you tried to swim.' },
      h: { tile: '#', glyphs: '#', color: ['#7a5a3a', '#6e5032'], name: 'a hut wall', desc: 'A wall of planks and moss.' },
      '/': { tile: '#', glyph: '/', color: '#5a4a3a', name: 'a roof', desc: 'A mossy roof, with smoke coming out of a crooked chimney.' },
      '\\': { tile: '#', glyph: '\\', color: '#5a4a3a', name: 'a roof', desc: 'A mossy roof.' },
      '^': { tile: '#', glyph: '^', color: '#5a4a3a', name: 'a roof', desc: 'A mossy roof.' },
    },
    spawn: { x: P.S.x, y: P.S.y + 2 },
    entries: { south: { x: P.S.x, y: FH - 3 }, hut: { x: HUT_DOOR.x, y: HUT_DOOR.y + 2 }, hollow: { x: TREE.x, y: TREE_DOOR_Y + 5 } },
    travel: { name: 'the whispering wood', x: 30, y: 3, at: 'south', links: ['village'] },
    entities: ents,
    onEnter(z) {
      z.ambient = G.flag('dawn') ? 1 : 0.035;
      if (z.data.bramblesBurnt) burnBrambles(z);
      G.discover('n_forest');
      z.whisperT = 18;
      if (!G.flag('forestArrived')) { G.setFlag('forestArrived'); W.log(G.flag('dawn') && G.sky.sunUp() ? 'The trees close in behind you, and the sun comes down between them in patches.' : 'The trees close in behind you. You can only see as far as your lantern reaches.', 'muted'); }
    },
    onTick(z) {
      if (G.flag('dawn')) return;
      if (dist(z.player, P.S) > W.S(10) && !G.inCombat && --z.whisperT <= 0) { z.whisperT = 30 + Math.floor(Math.random() * 30); W.log(G.pick(WHISPERS), 'muted'); }
      if (dist(z.player, P.H) <= W.S(9)) G.discover('n_hut');
      if (dist(z.player, P.YARD) <= W.S(9) || dist(z.player, P.B) <= W.S(7)) G.discover('n_stump');
    },
    onFrame(z, dt) { darkFrame(z, dt); raceFrame(z, dt); },
  });
  // first-sight notes for the creatures
  G.on('flag', (name) => {
    const m = { 'saw.wolfshade': 'n_wolfshade', 'saw.owl': 'n_owl', stumpWoke: 'n_stump' };
    if (m[name]) G.discover(m[name]);
  });

  // ======================================================================
  // Fennick's hut
  // ======================================================================
  const SPELLS = [
    { id: 'spark', price: 300, pitch: 'Spark, a bolt of light you throw wherever you\'re looking. It\'s hot, like a struck match, and shadows hate it.', learn: 'Here\'s spark. Hold the light in your hand like a pebble, then throw it. Not at me.\n\nIt goes whichever way you\'re facing.' },
    { id: 'mend', price: 600, pitch: 'Mend, where the fireflies sit on your bruises and keep them warm until they\'re gone, as long as nothing knocks them off.', learn: 'Here\'s mend. Fireflies are warm already, so you ask them nicely to be warm on purpose.\n\nUse it when you\'re hurt. It costs more than a spark.' },
    { id: 'ward', price: 1000, pitch: 'Ward, a ring of fireflies, wing to wing, that takes the hits for you for a few seconds.', learn: 'Here\'s ward. It\'s a ring of light that catches the next thing that swings at you, all of it, and it only lasts a heartbeat.\n\nCall it up just as the blow comes, not before.' },
    { id: 'swarm', price: 2000, pitch: 'Swarm, where you open the jar and let them go for everything nearby, shadows too.', learn: 'Here\'s swarm. This one isn\'t really a spell. You open the jar and let them go.\n\nSave it for when you\'re surrounded, because it bites everything close by. Most of them come back.' },
  ];
  // Spell ranks: Fennick's shop 'fennick' (services, js/core/shop.js). Rank 2 costs RANK_COST[2] x the spell's
  // price + 2 owl feathers; rank 3 (once the old mine is open) 8x + 4 owl feathers + 1 crystal.
  const RANK_COST = { 2: { x: 3, items: { owlfeather: 2 } }, 3: { x: 8, items: { owlfeather: 4, crystal: 1 } } };
  const rankOpen = (id) => { const r = spellRank(id); return r < 2 || (r === 2 && G.flag('mineOpen')); };
  const RANK_WHAT = { spark: 'sparks hit harder', mend: 'mend heals more', ward: 'the ward holds a little longer', swarm: 'the swarm bites harder' };
  G.registerShop({
    id: 'fennick', who: 'Fennick', art: () => fenArt(),
    greet: 'Practice? Good. A spell you ask for a hundred times, the fireflies start to like. They\'ll do more for you, but they want feathers to line the jar with, and I want fireflies for teaching.',
    leave: 'that\'s all', bye: 'Fennick goes back to his tea.',
    poor: () => 'Hm. Not enough fireflies for that lesson.',
    items: SPELLS.map((sp) => ({
      service: true, key: 'rank_' + sp.id, verb: 'practise',
      if: () => G.state.spells.includes(sp.id) && rankOpen(sp.id),
      name: () => sp.id + ', to rank ' + (spellRank(sp.id) + 1),
      desc: () => 'Rank ' + (spellRank(sp.id) + 1) + ': ' + RANK_WHAT[sp.id] + ' (x' + RANK_MUL[spellRank(sp.id) + 1] + ' of rank 1).',
      cost: () => { const c = RANK_COST[spellRank(sp.id) + 1]; return { fireflies: sp.price * c.x, items: c.items }; },
      line: () => 'There. ' + sp.id[0].toUpperCase() + sp.id.slice(1) + ' will come easier now. The fireflies have taken a liking to you.',
      onBuy: () => { const r = spellRank(sp.id) + 1; G.state.counters['spellRank.' + sp.id] = r; console.log('[forest] spell', sp.id, 'now rank', r); },
    })),
  });
  // His portrait squints until you bring his spectacles back; after that his lines carry the
  // spectacled one as their own `art` (a line's art wins over the registered portrait).
  const FEN_FACE = (eyes) => [
    '    .-~~~~~~~~~-.',
    '   /  ~ ~ ~ ~ ~  \\',
    '  |' + eyes + '|',
    '  |       ^       |',
    '   \\  \\_______/  /',
    '   /|||||||||||||\\',
    '  / ||||||||||||| \\',
    '     \'|||||||||\'',
  ].join('\n');
  const FEN_SQUINT = FEN_FACE('    -     -    '), FEN_SPECS = FEN_FACE('   (o)---(o)   ');
  G.registerPortrait('Fennick', FEN_SQUINT);
  const fenArt = () => (G.flag('fennickSpecs') ? FEN_SPECS : undefined);
  const fen = (t) => ({ who: 'Fennick', text: t, art: fenArt() });
  function fennick() {
    G.addCount('fennickVisits'); // 'Back again?' only from the second visit on
    G.meet('fennick'); G.discover('n_fennick');
    if (G.flag('dawn') && !G.sky.sunUp()) return G.ui.dialog([fen('It\'s dark again, but it\'s the ordinary kind of dark that ends in the morning. I don\'t mind it.'), fen('The kettle\'s on, if you want tea.')], fenMenu());
    if (G.flag('dawn')) return G.ui.dialog([fen('So this is what the wood looks like in daylight. I\'d forgotten how green it is.'), fen('I\'ll need new spectacles. The kettle\'s on, if you want tea.')], fenMenu());
    if (!G.flag('fennickMet')) {
      G.setFlag('fennickMet');
      return G.ui.dialog([
        fen('Ah, a visitor with a lantern. Come in, come in, mind the cat.'),
        fen('I\'m Fennick. I\'ve lived in this wood since before it went dark, and that was a long time ago.'),
        fen('You\'ve got a whole jar of fireflies. Do you know what you can ask them to do? No? Hm.\n\nThey\'re crumbs of the sun, you know. A crumb of the sun will do a lot of things if you ask it the right way. I could teach you how to ask. The price is fireflies.'),
      ], fenMenu());
    }
    // without his spectacles he can't tell you from the cat; with them he can
    G.ui.dialog([fen(G.pick([...(G.count('fennickVisits') > 1 ? ['Back again? The kettle\'s on.'] : []), G.flag('fennickSpecs') ? 'Hm? Oh, it\'s you. Come in.' : 'Hm? Oh, it\'s you. I thought you were the cat.', 'Sit, sit. Don\'t sit on the cat.']))], fenMenu());
  }
  function fenMenu() {
    const unlearned = SPELLS.filter((s) => !G.state.spells.includes(s.id));
    return [
      { label: 'learn a spell', if: () => unlearned.length > 0, fn: spellMenu },
      { label: 'practise a spell', if: () => G.state.spells.some((id) => rankOpen(id)), fn: () => G.openShop('fennick') },
      { label: 'give him the spectacles', if: () => G.has('spectacles'), fn: giveSpecs },
      { label: 'the hazel wand', if: () => G.flag('fennickSpecs') && !G.has('hazelwand') && !G.has('graftwand'), fn: fennickWand },
      { label: 'the riddle', if: () => !G.flag('gotNoteFa'), fn: riddleTopic },
      { label: 'about the wood', fn: aboutWood },
      { label: 'goodbye', fn: () => {} },
    ];
  }
  function spellMenu() {
    const unlearned = SPELLS.filter((s) => !G.state.spells.includes(s.id));
    G.ui.dialog([fen('Which one? I know four. I used to know five, but I\'ve forgotten the fifth.\n\n' + unlearned.map((s) => '- ' + s.pitch).join('\n'))],
      unlearned.map((s) => ({ label: s.id + ' (' + G.fmt(s.price) + ')', cls: G.canAfford(s.price) ? 'ffbtn' : 'cant', fn: () => {
        if (!G.spend(s.price)) return G.ui.dialog([fen('Hm. You don\'t have enough for that one. It\'s ' + G.fmt(s.price) + ' fireflies. Come back when you have more.')], fenMenu());
        G.state.spells.push(s.id);
        console.log('[forest] learned spell', s.id, 'for', s.price);
        G.discover('n_spells'); G.ui.updateCounter();
        G.ui.dialog([fen(s.learn)], fenMenu());
      } })).concat([{ label: 'not yet', fn: () => G.ui.dialog([fen('Take your time. I\'ve had nothing but.')], fenMenu()) }]));
  }
  function giveSpecs() {
    G.take('spectacles'); G.setFlag('fennickSpecs');
    console.log('[forest] spectacles returned');
    const n = 300; G.gain(n);
    G.ui.dialog([
      fen('My spectacles! Where were they? An owl? Of course it was an owl. They take them to look clever.'),
      fen('Oh, I can see! There you are. You\'re younger than you sounded. And there\'s the cat, and my notebook.\n\nHere, for your trouble. ' + n + ' fireflies. I had them in a teapot.'),
      fen('Now, there was a riddle in here. I wrote it down so I wouldn\'t forget it, and then I couldn\'t read it.'),
    ], fenMenu());
  }
  // The hazel wand (Items v2, 33-items-v2.md 3): once he can see again he can make one, for fireflies and owl feathers.
  const WAND_COST = { fireflies: 1500, items: { owlfeather: 3 } };
  function fennickWand() {
    const cost = G.costOf({ cost: WAND_COST });
    G.ui.dialog([
      fen('Now that I can see what I\'m doing, I can make you a wand. Hazel, with a fork at the end for the fireflies to sit in.'),
      fen('I can\'t teach you to throw sparks all day, but this can. It throws them by itself, at whatever\'s nearest you in your light, as long as there\'s a fight on.\n\nIt\'s ' + G.costText(cost) + '. The feathers go round the handle, so it doesn\'t slip.'),
    ], [
      { label: 'buy: a hazel wand (' + G.costText(cost) + ')', cls: G.canPay(cost) ? 'ffbtn' : 'cant', fn: () => {
        if (!G.pay(cost)) return G.ui.dialog([fen('Hm. ' + G.missingText(G.missingFor(cost)) + ' Owls drop feathers, if you can get one to sit still.')], fenMenu());
        G.give('hazelwand'); G.ui.updateCounter();
        console.log('[forest] bought the hazel wand from Fennick');
        G.ui.dialog([fen('There. Hold it by the feathers. If it starts throwing sparks at the cat, put it down.')], fenMenu());
      } },
      { label: 'not now', fn: () => G.ui.dialog([fen('It\'ll keep. So will I.')], fenMenu()) },
    ]);
  }
  function aboutWood() {
    const day = G.flag('dawn');
    const hints = [
      day ? 'The trees have stopped whispering. It was the dark they were complaining about, and now it\'s gone.' : 'The trees in this wood are older than the dark, and they don\'t like it either. That\'s what the whispering is. They\'re complaining.',
      day ? 'No eyes between the trees any more. Whatever they were, they didn\'t care for the sun coming back.' : 'Most of the eyes in the dark are only eyes, and they go away when your light gets to them. The ones that don\'t go away are wolfshades, and wolfshades hunt in pairs. My mother used to say you could tell them apart through red glass.',
      day ? 'The wisps have all gone out. Marsh-light can\'t stand the sun.' + (gladeFound() ? ' Except yours, in that bottle.' : '')
        : 'Wisps are little liars made of marsh-light. The orange ones lead you into trouble and giggle about it. A flash pops them. ' + (gladeFound() ? 'And you followed the blue one! I never did. My knees aren\'t up to it.' : 'There was a blue one once, east of the trail. I never followed it. My knees aren\'t up to it.'),
      'Don\'t stand in a straight line with an owl. That\'s all the advice anyone needs about owls.',
      day ? 'The stumps in the old woodcutters\' yard are only stumps today.' : 'There\'s the old woodcutters\' yard, east of the trail. Not every stump there is a stump. The live ones can\'t stand a sudden light.',
      'Shadows can\'t be hurt in the dark. You know that. But a flash will pin most things for a moment, and a moment is plenty if you\'re standing close.',
      G.flag('stagDead') ? 'The stag is gone? The wood feels lighter already.' : 'The Hollow Tree is up north, and something with a crown of branches lives at the top. Out in the dark its hide is like bark, but it can\'t abide a lamp. And it runs at things with its head down without looking at what\'s behind them.',
      G.flag('fennickSpecs') ? 'I can see the cat now. I\'m not sure that\'s an improvement.' : G.has('spectacles') ? 'Are those my spectacles you\'ve got? Give them here, then.' : 'My spectacles. An owl took them, I\'m sure of it. Try north-east of the trail, where the owls nest.',
      // Fennick's old hat (32-gear.md: fennickhat) is on an owls' ledge in hollow2
      G.has('fennickhat') ? 'Is that my old hat? Keep it. It never sat right on me after the owl, and it suits you.' : 'Owls took my good hat too, years ago, and flew it right up inside the Hollow Tree. I never went up after it, and my spells have cost me more ever since.',
    ];
    // Everything he knows about the wood in one sitting (no counter-rotated hints); afterwards a short
    // reminder of whatever matters most right now, with a choice to hear all of it again.
    const all = () => G.ui.dialog(hints.map(fen), fenMenu());
    if (!G.flag('fennickWoodTold')) { G.setFlag('fennickWoodTold'); return all(); }
    const short = !day && !G.flag('fennickSpecs') && !G.has('spectacles') ? hints[7] : !day && !G.flag('stagDead') ? hints[6] : hints[0];
    G.ui.dialog([fen(short)], [{ label: 'tell me all of it again', fn: all }].concat(fenMenu().filter((c) => c.fn !== aboutWood)));
  }
  const RIDDLE = 'I am born when you light a lamp,\nand I die when you blow it out.\nI follow you everywhere, but only from behind.\nThe brighter you shine, the darker I get.\n\nWhat am I?';
  function riddleTopic() {
    if (!G.flag('fennickSpecs')) return G.ui.dialog([fen('A riddle? Yes, I have a good one. I wrote it down in my notebook.\n\n(He opens the notebook and holds it close to his nose, then far away.)\n\nI can\'t read it without my spectacles. ' + (G.has('spectacles') ? 'Wait, are those my spectacles you\'ve got?' : 'An owl took them, I think. Somewhere north-east.'))], fenMenu());
    const tries = G.count('riddleTries');
    const hint = tries === 0 ? '' : '\n\n(' + ['Look behind you. No, not at the cat.', 'Everyone has one. Even me, and I\'m mostly beard.', 'It\'s the opposite of what you keep in that jar.'][Math.min(2, tries - 1)] + ')';
    G.ui.dialog([{ who: 'Fennick', art: fenArt(), html: G.esc('(He reads slowly from the notebook.)\n\n' + RIDDLE + hint) + '\n\n<input id="fen-riddle" type="text" autocomplete="off" spellcheck="false" placeholder="your answer" style="font:inherit;background:transparent;color:inherit;border:none;border-bottom:1px solid #555;outline:none;width:18em;">' }],
      [{ label: 'answer', fn: () => judgeRiddle((document.getElementById('fen-riddle') || {}).value || '') }, { label: 'let me think', fn: () => G.ui.dialog([fen('Take your time. The tea is free while you think.')], fenMenu()) }]);
    const inp = document.getElementById('fen-riddle');
    if (inp) {
      inp.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Enter') { const b = document.querySelector('#dialog .dlg-choices .btn'); if (b) b.click(); } });
      setTimeout(() => inp.focus(), 0);
    }
  }
  function judgeRiddle(raw) {
    const a = raw.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(a|an|the|my|your|its|it s|it is|is it) /, '');
    console.log('[forest] riddle answer:', JSON.stringify(a));
    if (/\bshadows?\b/.test(a) || /\bshades?\b/.test(a)) {
      G.setFlag('gotNoteFa');
      const shade = !/\bshadows?\b/.test(a);
      console.log('[forest] riddle solved; note_fa given');
      G.give('note_fa');
      return G.ui.dialog([
        fen((shade ? 'A shade? Close enough.' : 'A shadow. Yes.') + '\n\nThe brighter you shine, the darker it gets. ' + (G.flag('dawn') ? 'There\'ll be a lot more of them now the sun\'s back.' : 'There are plenty of those in this wood.')),
        fen('Here. This was folded inside the riddle page. I\'ve had it for years and I don\'t know what it\'s for. One note of a song, I think.'),
      ], fenMenu());
    }
    G.addCount('riddleTries');
    const wrong = { moth: 'A moth? No, though they follow lamps around too. Ask one sometime. They won\'t stop talking.', fire: 'Fire? No, fire is the lamp. I am the other thing.', light: 'Light? No, the opposite.', '': 'Nothing? Not quite nothing, but close.', dark: 'The dark? That\'s close. Think smaller, and more personal.', darkness: 'Darkness? That\'s close. Think smaller, and more personal.', night: 'Night? No, night doesn\'t follow anybody.', cat: 'The cat? The cat doesn\'t follow anybody.', fennick: 'Me? I don\'t follow anyone. I barely follow the conversation.' };
    G.ui.dialog([fen(wrong[a] || G.pick(['No, but it was a good try.', 'Hm. No. (He shakes his head slowly.)', 'Not that. Try again when you\'ve thought about lamps some more.']))], fenMenu());
  }

  G.registerPortrait('Nettle', [
    '    /\\_/\\',
    '   ( -.- )',
    '    > ^ <',
    '   /     \\',
    '  (  | |  )__',
    '   ""   ""',
  ].join('\n'));
  G.registerPortrait('the nightling', [
    '    .-""""""-.',
    '   / (O)  (O) \\',
    '  |     ..     |',
    '   \\   \\__/   /',
    '   /\'   *    \'\\',
    '  \'------------\'',
  ].join('\n'));
  // Fennick's hut (scale 2): one warm room. Fennick is a small sprite (head and robe), Nettle a cat
  // with a tail; the lanes around both stay wide.
  const HUT_W = 44, HUT_H = 18, HUT_DOOR_X = 21;
  const hutMap = [];
  for (let y = 0; y < HUT_H; y++) {
    let row = '';
    for (let x = 0; x < HUT_W; x++) {
      let c = '.';
      if (x === 0 || y === 0 || x === HUT_W - 1 || y === HUT_H - 1) c = '#';
      else if (y === 1 && (x <= 9 || x >= HUT_W - 10)) c = 'b';
      else if (y === 1 && x >= 20 && x <= 23) c = 'F';
      else if (y >= 7 && y <= 8 && x >= 4 && x <= 9) c = 't';
      else if (y >= 12 && y <= 14 && x >= 34 && x <= 40) c = 'z';
      else if (y >= 10 && y <= 13 && x >= 16 && x <= 27) c = 'r';
      row += c;
    }
    hutMap.push(row);
  }
  hutMap[HUT_H - 1] = hutMap[HUT_H - 1].slice(0, HUT_DOOR_X) + '..' + hutMap[HUT_H - 1].slice(HUT_DOOR_X + 2);
  const FEN_SPRITE = [' ☻ ', '/▒\\'];
  G.registerZone({
    id: FHUT, name: 'fennick\'s hut', scale: 2, ambient: 0.14, ambientColor: '#c09060', music: ['fennicks-hut', 'indoors', 'whispering-wood'],
    map: hutMap,
    legend: {
      '#': { tile: '#', color: ['#7a5a3a', '#6e5032'], name: 'a plank wall', desc: 'Planks and moss, with a drawing of the sun pinned to them.' },
      '.': '_',
      b: { tile: '#', opaque: false, glyph: '≡', color: ['#a07850', '#8a6844'], name: 'a bookshelf', desc: 'Books about light, though half of them are about tea.' },
      F: { tile: '#', opaque: false, glyph: '▲', color: '#e08040', name: 'the fireplace', desc: 'A small fire with a kettle hanging over it, always on.', light: { radius: 7, color: '#ff9a50', intensity: 1.3, flicker: 0.18 } },
      t: { tile: '#', opaque: false, glyph: '╥', color: '#a07850', name: 'a table', desc: 'A table with two cups on it. One is for guests, and it hasn\'t been used in forty years.' },
      z: { tile: '#', opaque: false, glyph: '▒', color: ['#8a5a6a', '#6a7a9a', '#9a8a5a'], name: 'a bed', desc: 'A narrow bed under a patchwork quilt. The cat sleeps on the good end.' },
      r: { tile: '_', glyph: '░', color: ['#7a4a3a', '#6a5a3a'], name: 'a rug', desc: 'A round rag rug, worn through where someone paces.' },
    },
    spawn: { x: HUT_DOOR_X, y: HUT_H - 3 },
    entries: { door: { x: HUT_DOOR_X, y: HUT_H - 3 } },
    entities: [
      { kind: 'npc', id: 'fennick', x: 22, y: 5, name: 'Fennick', glyph: '☻', color: '#d8c8a0',
        sprite: FEN_SPRITE, spriteAnchor: { x: 1, y: 0 }, footprint: true, spriteColor: (ch) => (ch === '☻' ? '#e8dcc0' : '#8a7ab0'),
        desc: () => G.flag('fennickSpecs') ? 'An old man with a long beard, peering at you kindly through thick spectacles.' : 'An old man with a long beard, squinting at you kindly.', talk: fennick },
      { kind: 'npc', id: 'nettle', x: 12, y: 12, name: 'Nettle the cat', glyph: 'c', color: '#9a9a8a', desc: 'A grey cat who is ignoring you.',
        sprite: ['c~'], spriteAnchor: { x: 0, y: 0 }, footprint: true,
        talk: () => { G.meet('nettle'); G.ui.dialog([{ who: 'Nettle', text: G.flag('dawn') && G.sky.sunUp() ? 'Nettle is lying in a patch of sunlight with all four paws in the air.' : G.pick(['The cat looks at you, then looks away.', 'Nettle lets you pat her once, then moves to sit somewhere else.', 'Nettle is asleep on Fennick\'s spare scarf. It\'s her scarf now.']) }]); } },
      { kind: 'exit', id: 'hut_to_forest', x: HUT_DOOR_X, y: HUT_H - 1, to: ZID, at: 'hut', glyph: '+', color: '#d09050', name: 'the door out into the wood' },
      { kind: 'exit', id: 'hut_to_forest_2', x: HUT_DOOR_X + 1, y: HUT_H - 1, to: ZID, at: 'hut', glyph: '+', color: '#d09050', name: 'the door out into the wood' },
    ],
    onEnter(z) {
      z.ambient = G.flag('dawn') ? 1 : 0.14;
      G.discover('n_hut');
      W.setRespawn(FHUT, HUT_DOOR_X, HUT_H - 4);
      if (!G.flag('hutArrived')) { G.setFlag('hutArrived'); W.log('It\'s warm in here.', 'c-ff'); }
    },
  });
})();
