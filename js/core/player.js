// Economy, inventory, equipment, derived stats, field notes.
(function () {
  const S = () => G.state;

  // ---- fireflies ----
  G.ff = () => Math.floor(S().fireflies);
  G.gain = (n) => { S().fireflies += n; if (n > 0) S().totalCaught += n; G.emit('fireflies', n); };
  G.canAfford = (n) => S().fireflies >= n;
  G.spend = (n) => {
    if (S().fireflies < n) return false;
    S().fireflies -= n; G.emit('fireflies', -n); return true;
  };

  // what comes in and what changes it: js/core/income.js

  // ---- inventory ----
  G.item = (id) => {
    const d = G.data.items[id];
    if (!d) throw new Error('Unknown item id "' + id + '"');
    return d;
  };
  G.has = (id, q = 1) => (S().inv[id] || 0) >= q;
  G.qty = (id) => S().inv[id] || 0;
  G.give = (id, q = 1, quiet) => {
    const d = G.item(id);
    S().inv[id] = (S().inv[id] || 0) + q;
    // more than one: '+ 3 gloaming beetles' (it read '+ 3 a gloaming beetle'); G.qtyName is in shop.js, loaded before any give
    if (!quiet && G.ui) G.ui.toast('+ ' + (q > 1 && G.qtyName ? G.qtyName(id, q) : d.name));
    // the first time you ever get a piece of gear, a tool, a carried item or a keepsake, it gets a moment of
    // its own (owner: finds 'just appear at the bottom with no fanfare', e.g. the crampons on the bell tower)
    const ever = S().everHad || (S().everHad = {});
    if (!ever[id]) { ever[id] = 1; if (G.ui && G.ui.found) G.ui.found(id); }
    if (d.onGet) d.onGet(q);
    G.emit('item', id, q);
    // a pickup goes on by itself only into an empty slot, and never puts down what you hold: no piece into
    // the other hand while a two-hander is in hand, no two-hander while the other hand holds something
    // It says so, with what changed (blind playtest 2026-12-18: max hp rose on picking up the felt boots with no message).
    if (d.slot && G.ui && !G.wornIn(id) && !G.state.equip[G.slotFor(d)] && !G.handsClash(d)) {
      G.equip(id);
      const LBL = { atk: 'attack', def: 'defense', hp: 'max hp', light: 'light', speed: 'speed', regen: 'healing', crit: 'crit' };
      const parts = Object.keys(d.stats || {}).filter((k) => LBL[k] && d.stats[k]).map((k) => LBL[k] + ' ' + (d.stats[k] > 0 ? '+' : '') + d.stats[k]);
      const line = 'You put on ' + d.name + (parts.length ? '. ' + parts.join(', ').replace(/^./, (c) => c.toUpperCase()) + '.' : '.');
      console.log('[gear] wore', id, 'on pickup (empty slot)', JSON.stringify(d.stats || {}));
      if (G.world && G.world.zone && G.world.log) G.world.log(line, 'c-acc'); else G.ui.toast(line);
    }
    if (!G.tabUnlocked('satchel') && G.ui) G.ui.unlockTab('satchel');
  };
  // saves from before find cards: everything they already hold counts as found
  const seedEver = () => { if (!S().everHad) { S().everHad = {}; for (const id in S().inv) S().everHad[id] = 1; for (const sl in S().equip) if (S().equip[sl]) S().everHad[S().equip[sl]] = 1; } };
  if (G.on) { G.on('boot', seedEver); G.on('load', seedEver); }
  G.take = (id, q = 1) => {
    if (!G.has(id, q)) return false;
    S().inv[id] -= q; if (S().inv[id] <= 0) delete S().inv[id];
    for (const sl in S().equip) if (S().equip[sl] === id && !G.has(id)) S().equip[sl] = null;
    G.emit('item', id, -q); return true;
  };
  // Equipment slots, in the order the satchel's gear screen lists them (docs/wiki/33-items-v2.md section 2):
  // weapon (hand), offhand (other hand), head, armor (body), legs, hands, feet, charm (NECK on the screen: the id is
  // from before there was a charm slot), trinket (CHARM on the screen), ring, ring2 (other ring), lantern (light),
  // jar (the jar's lid). A new slot also needs a key in G.defaultState().equip (js/core/state.js), an entry in SLOTS
  // in js/scenes/satchel.js and a card in .sx-doll (css/style.css).
  // An item's `slot` is a KIND of slot: all but ring2 and trinket2 are their own kind, and those take the ring and trinket kinds. So a piece
  // never says `slot: 'ring2'`. A piece is worn in one place at a time: the same ring can't be on two fingers.
  G.SLOTS = ['weapon', 'offhand', 'head', 'armor', 'legs', 'hands', 'feet', 'charm', 'trinket', 'ring', 'ring2', 'lantern', 'jar', 'trinket2'];
  const KIND = { ring2: 'ring', trinket2: 'trinket' };
  // Slots you don't have to begin with: shown and worn in once this says so.
  const LATER = { trinket2: () => G.has('farthread') };   // the mother's own thread (js/content/far/prizes.js)
  G.slotOpen = (sl) => !LATER[sl] || LATER[sl]();
  G.slotKind = (sl) => KIND[sl] || sl;
  // The slot this item is worn in, or null.
  G.wornIn = (id) => { const eq = S().equip; for (const sl in eq) if (eq[sl] === id) return sl; return null; };
  // The slot a piece would go in if you put it on now: the first empty one of its kind, else the first of its kind.
  G.slotFor = (d) => { const all = G.SLOTS.filter((sl) => G.slotKind(sl) === d.slot && G.slotOpen(sl)); return all.find((sl) => !S().equip[sl]) || all[0] || d.slot; };
  // Permanent items work just by being carried and are never worn (the satchel's collection):
  // `key: true` (an ability + `does`), `passive: true` (stats or a rate source) or `carried: true` (works by
  // being carried with no ability of its own, e.g. the pickaxe, or a verb item: `verb`, docs/wiki/33-items-v2.md 4b).
  G.isPermanent = (d) => !!(d && (d.key || d.passive || d.carried));
  // Two-handed weapons (`twoHanded: true`, weapon slot only: the felling axe, the boathook, the mattock) leave
  // the other hand empty. G.handsClash(def) -> the id of the piece wearing `def` would put down, or null.
  G.handsClash = (d) => {
    const eq = S().equip, w = eq.weapon && G.data.items[eq.weapon];
    if (d.slot === 'offhand' && w && w.twoHanded) return eq.weapon;
    if (d.twoHanded && eq.offhand) return eq.offhand;
    return null;
  };
  // Static checks on a wearable def (also run for every def at boot by G.validateKeyItems).
  const slotDefErrors = (id, d) => {
    const errs = [];
    if (!G.SLOTS.includes(d.slot) || G.slotKind(d.slot) !== d.slot) errs.push(id + ' has unknown slot "' + d.slot + '" (slots: ' + G.SLOTS.filter((sl) => G.slotKind(sl) === sl).join(', ') + ')');
    if (d.twoHanded && d.slot !== 'weapon') errs.push(id + ' is twoHanded but its slot is "' + d.slot + '" (only weapons take both hands)');
    if (d.ability && !G.ABILITIES[d.ability]) errs.push(id + ' has unknown ability "' + d.ability + '" (see G.ABILITIES in js/core/player.js)');
    return errs;
  };
  // `slot`: which of the places of its kind (a ring: 'ring' or 'ring2'); left out, where it is worn already or G.slotFor.
  G.equip = (id, slot) => {
    const d = G.item(id);
    if (d.key) throw new Error(id + ' is a key item: it works while you carry it and is never worn (docs/wiki/32-gear.md "Key items")');
    if (d.passive || d.carried) throw new Error(id + ' is a permanent item: it works while you carry it and is never worn (docs/wiki/33-items-v2.md section 4)');
    if (!d.slot) throw new Error(id + ' is not equippable');
    const errs = slotDefErrors(id, d); if (errs.length) throw new Error('[gear] ' + errs.join('; '));
    G.checkAttackMul(id, d);
    const was = G.wornIn(id); if (!slot) slot = was || G.slotFor(d);
    if (!G.slotOpen(slot)) throw new Error('[gear] the ' + slot + ' slot isn\'t open yet (' + id + ')');
    if (G.slotKind(slot) !== d.slot) throw new Error('[gear] ' + id + ' does not go in the ' + slot + ' slot');
    // a two-hander and the other hand: wearing either takes the other off (it stays in the satchel)
    const clash = G.handsClash(d);
    if (clash) {
      const from = d.slot === 'offhand' ? 'weapon' : 'offhand';
      S().equip[from] = null;
      console.log('[gear] took', clash, 'out of the', from, 'slot:', d.twoHanded ? id + ' takes both hands' : id + ' goes in the other hand and ' + clash + ' takes both');
    }
    if (was && was !== slot) S().equip[was] = S().equip[slot];   // from one finger to the other: what was there changes places with it
    S().equip[slot] = id; G.emit('item', id, 0);
    if (clash) G.emit('item', clash, 0);
  };
  G.equipped = (slot) => { const id = S().equip[slot]; return id ? G.data.items[id] : null; };

  // ---- gear abilities (docs/wiki/32-gear.md) ----
  // A piece with an identity carries `ability: '<id>'` on its item def. G.hasAbility(id) is true while any
  // worn piece has it, or while you hold a key item (`key: true`, no `slot`) that has it: key items are the
  // things that let you go somewhere (wellies, flippers, crampons) and work for as long as you carry them.
  // Every id must be listed here with what reads it, so a typo fails loudly.
  G.ABILITIES = {
    quiet: 'creatures notice you at W.QUIET_SIGHT of their sight (engine updateEnemy)',
    quickhands: 'melee attack time x W.QUICK_HANDS (engine attackTime)',
    wade: 'you can walk on shallow water, tile "≈" (engine)',
    reveal: '`secret: true` entities show within your light (engine updateSecrets)',
    heatproof: 'you can pick up and carry `hot: true` items (here, and the zones that hand them out); a creature\'s projectile or lob with `burns` does half (engine W.hostileHit)',
    wisptrue: 'disguised creatures show their true colour in your light (forest stumps)',
    lampsale: 'lamps cost half, rounded up (engine W.lampCost)',
    wideflash: 'your flash reaches W.WIDE_FLASH (scale-1) cells further (engine W.flashRadius; the farmer\'s lamp, js/content/meadow.js)',
    dazzle: 'a flash leaves ordinary creatures (no onFlash of their own) dazzled W.DAZZLE_STUN s instead of 0.8 (engine W.flash; the bull\'s-eye lantern, js/content/well.js)',
    // Step 0 of the boss and economy rebuild (docs/wiki/51-bosses-economy.md section 6). The pieces that
    // carry them are built by the zone and economy agents; the hooks are here and in the engine.
    reach: 'your melee blow reaches W.REACH (2, scale-1) cells along the way you face: pressing towards a creature that far off, with nothing solid between, hits it instead of stepping (engine W.move; the sexton\'s boathook)',
    woodsman: 'melee blows on a creature whose `helpless` field is truthy deal x W.WOODSMAN (1.5); boss files set e.helpless during their windows (engine W.attack; Old Abe\'s felling axe)',
    stonebreak: 'melee blows on a creature with `stone: true` deal x W.STONEBREAK (2); content props and boulders read G.hasAbility(\'stonebreak\') themselves (engine W.attack; Jory\'s mattock)',
    slippery: 'pulls and grabs hold you half as hard: content multiplies its pull by G.pullScale() (G.SLIPPERY_PULL 0.5 with it, else 1); W.grab needs half the presses to break and a carry slips after W.CARRY_SLIP cells (engine) (Mags\' toad ring)',
    lucky: 'creature item drops with a chance below 1 are twice as likely, capped at 1 (engine killEnemy, W.LUCKY; Tobble\'s lucky float)',
    glowbob: 'your bobber carries its own light, so glowfish bite anywhere (read by js/content/lake.js; the glow bobber)',
    // Items v2 (docs/wiki/33-items-v2.md sections 3, 4 and 8). The engine hooks are in js/world/engine.js and
    // js/core/loop.js; the pieces that carry them are built by the zone agents. Ids read only by content
    // (redeye, steadylight, crowned, windsense, sure) are listed here so zone files can switch to them.
    eyespots: 'the first time each creature (not a boss) notices you, it stops dead W.EYESPOTS_STUN s (engine updateEnemy; the moth-wing cloak)',
    nightkin: 'shadow creatures notice you at W.NIGHTKIN_SIGHT of their sight (engine updateEnemy; the feather of night)',
    straw: 'a creature (not a boss) that hits you up close is dazed W.STRAW_DAZE s, once per creature every W.STRAW_EVERY s (engine enemyMelee; Gourdon\'s spare coat)',
    stagger: 'a good hit (crit) dazes an ordinary creature (not a boss) for W.STAGGER_DAZE s (engine W.attack; the mayor\'s signet ring)',
    block: 'the first hit you take in any `blockEvery` s (the piece\'s field, else W.BLOCK_EVERY 4) is halved after def; hits only, not hazards (engine playerHurt listener; the pot lid, the buckler)',
    poultice: 'while you are fighting you heal G.POULTICE hp a second (js/core/loop.js tick; Mags\' herb gloves)',
    leech: 'every melee blow that lands heals you W.LEECH of its damage, fractions carried in G.state.counters.leechCarry (engine W.attack; a drowned ring)',
    ring: 'at most every W.RING_EVERY s, a swing at a creature rings it: ordinary creatures within W.RING_RANGE cells are dazed W.RING_DAZE s; not in an `underwater` zone (engine W.attack; the ringers\' hand bell)',
    ringlong: 'bells ring longer for you: the hand bell\'s daze x W.RING_LONG; content reads it for its own bells (the ringers\' tuning fork)',
    wand: 'in a fight, every W.WAND_EVERY s a spark leaves by itself and homes on the nearest creature in your light: 4 + 2 x light, pierces, free (engine W.update; a hazel wand)',
    lure: 'a small light bobs W.LURE_AHEAD cells ahead of you; W.brightestNear() returns it first; W.takeLure() darkens it W.LURE_DARK s (engine; an angler\'s lure)',
    pinhole: 'the flash costs half (rounded up) and reaches W.PINHOLE_RADIUS instead of W.FLASH_RADIUS (engine W.flash; the pin lid)',
    beam: 'the flash is a beam W.BEAM_WIDTH cells wide and W.BEAM_LENGTH long the way you face, not a ring (engine W.flash, W.inFlash; a tin funnel)',
    longglow: 'the flash\'s afterglow lasts W.LONGGLOW_LIFE s and starts at W.LONGGLOW_GLOW (engine W.flash; the moth\'s lid)',
    burnflash: 'ordinary creatures in the flash burn for half its shadow damage instead of being dazzled; flash cooldown W.BURNFLASH_CD s (engine W.flash; a lid with a burning glass)',
    redeye: 'in your light the eyes of anything that means to bite you show red (read by forest, hollow and hills content; a piece of red glass)',
    steadylight: 'water and song dim your light half as much (read by bell and summit content; the sanctuary lamp); creatures\' `dark` status stacks are halved, rounded down, at least 1 (engine W.status)',
    crowned: 'molemen bow to you (read by mine and hills content; a tiny crown)',
    windsense: 'gust warnings start W.WINDSENSE s earlier on the hills and the summit road (read by hills and summit content; a tin weathercock)',
    sure: 'loose or slippery ground doesn\'t slow you and climbing out of a trench takes no time (read by hills, mine and summit content; hobnailed boots)',
    iceclimb: 'you can climb frozen falls (tile W.FROZENFALL, engine; an ice axe, which needs the crampons)',
  };
  // `needs: '<item id>'` on a def: its ability only counts while you also hold that item (the ice axe needs the
  // crampons, the glow bobber the rod). Its `does`/`desc` may be functions so the text changes once you do.
  const counts = (d) => !d.needs || G.has(d.needs);
  G.hasAbility = (id) => {
    if (!G.ABILITIES[id]) throw new Error('[gear] unknown ability "' + id + '" (known: ' + Object.keys(G.ABILITIES).join(', ') + ')');
    const eq = S().equip;
    for (const sl in eq) { const d = eq[sl] && G.data.items[eq[sl]]; if (d && d.ability === id && counts(d)) return true; }
    return G.permanentItems().some(d => d.ability === id && counts(d)) || !!(G.grantedBy && G.grantedBy(id));   // or a graft gives it (js/core/craft.js)
  };
  // The worn or carried def that gives ability `id` right now (for a piece's own numbers, e.g. `blockEvery`), or null.
  G.abilitySource = (id) => {
    if (!G.hasAbility(id)) return null;
    const eq = S().equip;
    for (const sl in eq) { const d = eq[sl] && G.data.items[eq[sl]]; if (d && d.ability === id && counts(d)) return d; }
    return G.permanentItems().find(d => d.ability === id && counts(d)) || G.grantedBy(id);
  };
  // `does` text: a string, or a function returning one (so it can change with what you hold).
  G.doesText = (d) => (typeof d.does === 'function' ? d.does() : d.does) || '';
  // brolly (grandpa's umbrella): content multiplies damage from anything falling on you from above by this.
  G.FALL_BROLLY = 0.5;
  G.fallScale = () => G.tune('fallScale', G.hasAbility('brolly') ? G.FALL_BROLLY : 1);
  // brass (the diving helmet): content multiplies knockback, shoves and pins by this (0: nothing moves you). The engine's
  // W.knock and W.hurtPlayer's opts.knock / opts.down use it too.
  G.knockScale = () => (G.hasAbility('brass') ? 0 : G.hasAbility('kneepads') || G.hasAbility('planted') ? 0.5 : 1);   // planted: the founder's clogs (js/content/works-bloom.js), which halve drags too
  G.POULTICE = 1;   // hp a second while fighting, ability `poultice` (js/core/loop.js)
  // slippery (Mags' toad ring): content that pulls or grabs the player (Gulp's tongue, the Pike's suction,
  // a shade's shove, the Nightjar's takeoff) multiplies its pull strength or distance by this.
  G.SLIPPERY_PULL = 0.5;
  G.pullScale = () => (G.hasAbility('slippery') ? G.SLIPPERY_PULL : 1) * (G.hasAbility('planted') ? 0.5 : 1);
  // `attackMul` on an item def (a slow, heavy weapon: the felling axe 1.3, the mattock 1.25) multiplies
  // melee attack time while worn (engine W.attackTime). Not the `speed` stat, which also moves you.
  G.checkAttackMul = (id, d) => {
    if (d.attackMul != null && !(typeof d.attackMul === 'number' && isFinite(d.attackMul) && d.attackMul > 0)) throw new Error('[gear] ' + id + ' has attackMul ' + JSON.stringify(d.attackMul) + ': it must be a number above 0 (attack time multiplier)');
  };
  // Key items you hold right now (item defs), in inventory order.
  G.keyItems = () => Object.keys(S().inv).filter(k => S().inv[k] > 0).map(k => G.data.items[k]).filter(d => d && d.key);
  // Every permanent item you hold (key, passive or carried), in inventory order.
  G.permanentItems = () => Object.keys(S().inv).filter(k => S().inv[k] > 0).map(k => G.data.items[k]).filter(G.isPermanent);
  // Boot checks on item defs. Errors (thrown at boot):
  //  - key items: no slot, a known ability, and `does` (a string or a function returning one: what the ability
  //    lets you do, in plain words written to follow "You can ..."; the satchel's collection shows it);
  //  - passive / carried items: no slot; a carried item with an ability needs `does` too;
  //  - wearable defs: a known slot, `twoHanded` only on weapons, a known ability;
  //  - `needs` names a registered item.
  // Abilities are added to G.ABILITIES by content files at load, so this runs at boot; it throws from a timer
  // like the other boot checks (errors inside G.emit listeners are only logged).
  const hasDoes = (d) => (typeof d.does === 'string' && !!d.does) || typeof d.does === 'function';
  const isFixtureId = (id) => id.startsWith('pt-') || id.startsWith('_t_');
  G.validateKeyItems = () => {
    const errs = [];
    for (const id of Object.keys(G.data.items)) {
      const d = G.data.items[id];
      if (d.needs != null && !G.data.items[d.needs]) errs.push(id + ' needs "' + d.needs + '", which is not a registered item');
      if (d.slot && !G.isPermanent(d)) errs.push(...slotDefErrors(id, d));
      if (!G.isPermanent(d)) continue;
      const what = d.key ? 'a key item' : d.passive ? 'a passive item' : 'a carried item';
      if (d.slot) errs.push(id + ' is ' + what + ' but has slot "' + d.slot + '" (permanent items are carried, never worn)');
      if (d.key && !d.ability) errs.push(id + ' is a key item with no ability');
      if (d.ability && !G.ABILITIES[d.ability]) errs.push(id + ' has unknown ability "' + d.ability + '" (see G.ABILITIES in js/core/player.js)');
      if ((d.key || d.ability) && !hasDoes(d)) errs.push(id + ' is ' + what + ' with no `does` text (what its ability lets you do, to follow "You can ...")');
    }
    return errs;
  };
  // Worn pieces with an ability must say what it does (`does`, shown as "While you wear it: ..."). Until the
  // zone agents of docs/wiki/33-items-v2.md step 2 have written theirs this is a warning list, logged at boot;
  // set G.DOES_REQUIRED = true (here) to make it an error.
  G.DOES_REQUIRED = true;   // every zone agent has landed (Items v2 step 2, 2026-11-29)
  G.gearDoesWarnings = () => Object.keys(G.data.items).filter(id => { const d = G.data.items[id]; return d.slot && d.ability && !hasDoes(d) && !isFixtureId(id); })
    .map(id => id + ' is worn with ability "' + G.data.items[id].ability + '" and has no `does` text');
  G.on('boot', () => {
    const warn = G.gearDoesWarnings();
    const errs = G.validateKeyItems().concat(G.DOES_REQUIRED ? warn : []);
    if (warn.length && !G.DOES_REQUIRED) console.log('[items] ' + warn.length + ' worn piece(s) with an ability have no `does` yet: ' + warn.map(w => w.split(' ')[0]).join(', '));
    if (errs.length) setTimeout(() => { throw new Error('[items] ' + errs.join('; ')); });
  });
  // Hot things (`hot: true`, e.g. a live coal) can only be held while something heatproof is worn: taking
  // the mitts off drops them (they are gone; you can fetch another).
  G.on('item', () => {
    if (!S() || G.hasAbility('heatproof')) return;
    for (const id of Object.keys(S().inv)) {
      const d = G.data.items[id];
      if (!d || !d.hot || !G.has(id)) continue;
      const n = G.qty(id);
      G.take(id, n);
      console.log('[gear] dropped', n, id, '(hot) because nothing heatproof is worn');
      const msg = 'Without something heatproof on your hands, ' + d.name.replace(/^(a|an) /, 'the ') + ' is far too hot to hold. You drop it, and it goes out.';
      if (G.world && G.world.zone) G.world.log(msg, 'c-bad'); else if (G.ui) G.ui.toast(msg);
    }
  });

  // ---- derived stats ----
  // Item defs may carry stats: { atk, def, hp, light, speed, regen }
  // Max hp from warming ('hold them close' in the attic): diminishing, capped at WARM_CAP. It used to be
  // +1 per firefly with no cap, which a playtester found outstripped every other source of hp (one
  // tester warmed 16,574). The bosses are balanced with almost no warming (the full chain warmed 10),
  // so this is a cushion worth about one armor upgrade at most. 10 -> +6, 50 -> +27, 100 -> +45, 300 -> +73.
  G.WARM_CAP = 80; G.WARM_SCALE = 120;
  G.TEMPER_STAT = { weapon: 'atk', armor: 'def' };   // what one temper level adds, by the slot the piece is worn in
  G.warmBonus = (w) => Math.floor(G.WARM_CAP * (1 - Math.exp(-(w || 0) / G.WARM_SCALE)));
  // what a piece's own card says it gives: its numbers and whatever has been worked into it (star iron). Tempering is written in its name
  G.pieceStats = (id) => { const s = Object.assign({}, G.data.items[id].stats); G.emit('pieceStats', id, s); return s; };
  G.stats = () => {
    const st = { atk: 1, def: 0, maxHp: 100 + G.warmBonus(S().warmed), light: 0, speed: 1, regen: 0.5, crit: 0 };
    for (const sl in S().equip) {
      const id = S().equip[sl]; if (!id) continue;
      const s = G.data.items[id] && G.data.items[id].stats; if (!s) continue;
      for (const k in s) st[k === 'hp' ? 'maxHp' : k] = (st[k === 'hp' ? 'maxHp' : k] || 0) + s[k];
    }
    // Tempering (Brannoch; docs/wiki/51-bosses-economy.md section 4): G.state.temper[itemId] = level, a
    // whole number >= 0, set by the smith's service (js/content/economy.js). While that piece is worn it
    // adds +level to G.TEMPER_STAT[slot] (weapon: atk, armor: def). Old saves have no temper map, which
    // means nothing has been tempered. A temper on a worn piece in any other slot is a bug and throws.
    const tm = S().temper;
    if (tm) for (const sl in S().equip) {
      const id = S().equip[sl]; if (!id || tm[id] == null) continue;
      const lv = tm[id], stat = G.TEMPER_STAT[sl];
      if (!stat) throw new Error('[gear] G.state.temper has ' + id + ' at +' + lv + ', but only ' + Object.keys(G.TEMPER_STAT).join(' and ') + ' pieces can be tempered (it is worn as ' + sl + ')');
      if (!(Number.isInteger(lv) && lv >= 0)) throw new Error('[gear] G.state.temper.' + id + ' is ' + JSON.stringify(lv) + ': a temper level must be a whole number >= 0');
      st[stat] += lv;
    }
    // permanent items (`key`, `passive` or `carried`) apply their stats while held
    for (const id in S().inv) {
      const d = G.data.items[id]; if (!G.isPermanent(d) || !d.stats || !(S().inv[id] > 0)) continue;
      for (const k in d.stats) st[k === 'hp' ? 'maxHp' : k] = (st[k === 'hp' ? 'maxHp' : k] || 0) + d.stats[k];
    }
    G.emit('stats', st);
    st.maxHp = Math.round(st.maxHp);   // a grade, a perk or a buff can add a fraction, and it is shown as it is (30/29.400000000000002)
    return st;
  };
  // Gear or buffs that raised maxHp can be removed; current hp never stays above the new max.
  const clampHp = () => { const m = G.stats().maxHp; if (S().hp > m) S().hp = m; };
  G.on('item', clampHp); G.on('buff', clampHp); G.on('load', clampHp); // load: a save from before the warming cap may hold more hp than the max now allows
  G.heal = (n) => { S().hp = Math.min(G.stats().maxHp, S().hp + n); };

  // ---- field notes (in-game wiki) ----
  G.discover = (id) => {
    if (S().notes[id]) return false;
    if (!G.data.notes[id]) { console.warn('[notes] unknown note', id); return false; }
    S().notes[id] = Date.now();
    console.log('[notes] discovered', id);
    G.emit('note', id);
    if (G.ui) {
      if (!G.tabUnlocked('notes')) G.ui.unlockTab('notes');
      G.ui.toast('new field note: ' + G.data.notes[id].title);
    }
    return true;
  };

  G.tabUnlocked = (id) => S().tabsUnlocked.includes(id);
})();
