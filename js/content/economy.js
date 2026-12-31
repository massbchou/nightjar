// The economy: creature drops, secondary currencies and their shops, the late firefly sinks.
// Design and numbers: docs/wiki/51-bosses-economy.md sections 2-5 (and "Economy table" there for what the
// full-run bot measured). Loaded after every zone file (index.html), so every creature and item is registered.
//
// What lives here:
//   - Creature drops (section 2): G.data.enemies[id].drops for ORDINARY creatures only (never a boss; boss
//     files set their own boss drops and their adds' drops). Each override is logged at load.
//   - Wishes (section 3a): shop 'wishes', little Old Gulp, priced in pennies (`penny`, js/content/items-shared.js).
//     js/content/well.js opens it from his talk once gulpDead. Effects read G.econ.wished(key).
//   - The Hollowmere Improvement Fund (section 4): shop 'fund', opened from the mayor's talk (js/content/village.js).
//     'fund' in js/core/income.js: a passive percentage, the sum of the projects'.
//   - Tempering (section 4): G.econ.temperItems() gives Brannoch's shop its two services (weapon, armour);
//     G.state.temper[itemId] = level (read by G.stats(), js/core/player.js, through G.TEMPER_STAT).
//   - Items sold for secondary currencies or as new sinks: toadring, lamppie, Tobble's tackle (smokedfish,
//     glowbobber, keepnet, luckyfloat). The shops that sell them are in js/content/village.js.
// Every shop here uses js/core/shop.js `cost`/`service` (mixed prices: fireflies + materials + pennies + fish).
(function () {
  const W = G.world;
  const log = (...a) => console.log('[economy]', ...a);
  const I = G.registerItem;

  // ======================================================================
  // 1. creature drops (section 2). fireflies: [min, max]; items: chances (lucky float doubles them).
  // ======================================================================
  // The design's rule: a kill pays ~1.5 x (zone par income) x (seconds the kill takes at par), so fighting
  // roughly doubles income. Tuned by the full-run bot (51-bosses-economy.md "Economy table").
  const DROPS = {
    // well (~6 ff/s)
    rat: { fireflies: [14, 22], items: [{ id: 'penny', chance: 0.05 }] },
    bat: { fireflies: [22, 32] },
    wellfrog: { fireflies: [14, 22], items: [{ id: 'frogleg', chance: 0.6 }] },
    drip: { fireflies: [30, 42] },
    shade: { fireflies: [30, 42] },
    // forest + Hollow Tree (~22 ff/s)
    wolfshade: { fireflies: [110, 150] },
    stump: { fireflies: [140, 190] },
    owl: { fireflies: [140, 190], items: [{ id: 'owlfeather', chance: 0.5 }] },
    barkmite: { fireflies: [26, 40] },
    // meadow (~22 ff/s); a crow also gives back what it stole (meadow.js)
    crow: { fireflies: [110, 150], items: [{ id: 'mothdust', chance: 0.06 }, { id: 'penny', chance: 0.12 }] },
    puffball: { fireflies: [50, 80] },
    wasps: { fireflies: [90, 130] },   // a swarm takes ~4 s of flash work at par; its nest (G.meadow.NEST_FF, once per nest) is the real prize
    // lake, Sunken Bell (~31 ff/s)
    goose: { fireflies: [200, 260] },
    crayfish: { fireflies: [160, 210] },
    eel: { fireflies: [160, 210] },
    jelly: { fireflies: [120, 160] },
    angler: { fireflies: [200, 260], items: [{ id: 'glowfish', chance: 0.3 }] },
    // hills, mine (~31 ff/s)
    rockling: { fireflies: [240, 320], items: [{ id: 'ironstone', chance: 0.4 }, { id: 'crystal', chance: 0.15 }] },
    gust: { fireflies: [80, 110] },
    moleman: { fireflies: [200, 260], items: [{ id: 'ironstone', chance: 0.2 }, { id: 'penny', chance: 0.1 }] },
    batswarm: { fireflies: [120, 160] },
    curlew: { fireflies: [160, 220], items: [{ id: 'penny', chance: 0.08 }] },   // ~4-5 s at par (spot it, flash, then a quick kill)
    golem: { fireflies: [330, 420], items: [{ id: 'crystal', chance: 0.7 }, { id: 'ironstone', chance: 0.5 }] },
    // summit (~60 ff/s design target)
    rimeimp: { fireflies: [240, 300], items: [{ id: 'frozensandwich', chance: 0.12 }] },
    summitshade: { fireflies: [400, 500] },
    // summoned by the Nightjar without limit during her fight: they pay nothing, so the fight can't be farmed
    nightmoth: { fireflies: [0, 0] },
  };
  G.econ = { DROPS };
  const dropsFor = (id, spec) => ({ fireflies: spec.fireflies.slice(), items: (spec.items || []).map((x) => Object.assign({}, x)) });
  for (const id in DROPS) {
    const def = G.data.enemies[id];
    if (!def) throw new Error('[economy] the drop table names creature "' + id + '", which is not registered');
    if (def.boss) throw new Error('[economy] ' + id + ' is a boss; boss drops belong to its own file');
    const was = JSON.stringify(def.drops || {});
    def.drops = dropsFor(id, DROPS[id]);
    log('drops', id, was, '->', JSON.stringify({ fireflies: DROPS[id].fireflies, items: DROPS[id].items || [] }));
  }
  // At boot every item a drop names must exist (ironstone and the boss materials come from other files).
  // Zone specs that set their own `drops` for one of these creatures win over the def: those belong to
  // their zone's owner (the well's shade spec, boss adds), so they are listed here, not changed.
  G.on('boot', () => {
    const errs = [];
    for (const id in DROPS) for (const it of DROPS[id].items || []) if (!G.data.items[it.id]) errs.push(id + ' drops unknown item "' + it.id + '"');
    if (errs.length) setTimeout(() => { throw new Error('[economy] ' + errs.join('; ')); });
    for (const zid in G.data.zones) {
      const ents = G.data.zones[zid].authored || G.data.zones[zid].entities;   // (authored: a zone whose beetles aren't placed yet, twilight-beetles.js)
      if (!Array.isArray(ents)) continue;
      for (const s of ents) if (s && s.kind === 'enemy' && DROPS[s.enemy] && s.drops) log('zone', zid, 'spec', s.id || s.enemy, 'sets its own drops', JSON.stringify(s.drops), '(its zone file owns it)');
    }
  });

  // Pennies lying about (section 3: about 50 across every zone, each placed by its zone's owner). A penny on
  // a thing you bump is taken once: G.econ.findPenny(key, text) gives it, logs it and remembers the key in
  // G.state.flags.pennies; it returns false if that one was already taken. Chests and pickups that hold a
  // penny just list it in their items.
  G.econ.findPenny = (key, text) => {
    const got = G.state.flags.pennies || (G.state.flags.pennies = {});
    if (key in got) return false;
    got[key] = G.state.playTime;
    G.give('penny', 1);
    log('penny found:', key);
    if (text) { if (W.zone && G.ui.tabs && G.state.tab === 'outside') W.log(text, 'c-acc'); else G.ui.toast(text); }
    return true;
  };
  G.econ.pennyTaken = (key) => key in (G.state.flags.pennies || {});
  // Saves from before pennies existed: a container that holds one but was opened back then (or a cairn already
  // stoned) gets its penny on load. Keys: 'chest:<zone>:<id>' for chests and pickups, the zone files' own keys otherwise.
  const OLD_PENNIES = [['village', 'bench_cobble'], ['forest', 'forest_chest_west'], ['forest', 'brook_box'], ['forest', 'bramble_nook'], ['forest', 'forest_hollow_secret'],
    ['lake', 'lake_wreck_chest'], ['lake', 'lake_tackle'], ['hills', 'hills_gran_trunk'], ['hills', 'hills_stones_chest']];
  G.on('load', () => {
    const zm = (zid) => (G.state.zoneMemory[zid] || {}).data || {};
    const back = [];
    // only for saves from before pennies (flag pennyEra): a newer save got these pennies from the containers themselves
    if (!G.flag('pennyEra')) {
      for (const [zid, id] of OLD_PENNIES) if ((zm(zid).opened || {})[id]) back.push(['old:' + zid + ':' + id]);
      if ((zm('lake').taken || {}).lake_bottle) back.push(['old:lake:lake_bottle']);
    }
    for (const c of ['cairn_n', 'cairn_e']) if (zm('hills')[c]) back.push(['hills_' + c]);
    for (const [key] of back) if (!G.econ.pennyTaken(key)) { const got = G.state.flags.pennies || (G.state.flags.pennies = {}); got[key] = G.state.playTime; G.state.inv.penny = (G.state.inv.penny || 0) + 1; log('penny for an old save:', key); }
    if (G.has('ironstone') && !G.flag('seenIronstone')) G.setFlag('seenIronstone');
    G.setFlag('pennyEra');
  });
  G.on('boot', () => { if (!G.flag('pennyEra')) G.setFlag('pennyEra'); });   // a new game: every container still holds its penny

  // ======================================================================
  // 2. wishes (section 3a): little Old Gulp, pennies only
  // ======================================================================
  // Every reader goes through G.econ.wished / G.econ.fundDone (late-bound), so one override switches them all.
  G.econ.wished = (key) => !!(G.state.flags.shop_wishes || {})[key];
  const wished = (key) => G.econ.wished(key);
  G.registerSecret('well_gulpwish', 'a wish for Old Gulp');
  const GULP = 'Old Gulp';
  // Prices (2026-11-28, 51-bosses-economy.md "Economy table"): 126 pennies in all against ~80 a thorough player
  // finds (placed, Old Gulp's 20, the Rook's 10, one pass of drops), so the wishes are a choice: about two thirds
  // of them. Was 86, which a thorough player could all buy. The wish for Gulp himself stays cheap.
  const WISHES = [
    { key: 'flash', pennies: 9, name: '"I wish my flash were cheaper."', desc: 'Your flash costs three quarters of what it did.',
      line: 'He swallows the pennies one at a time. "There. Your flash is cheaper. Don\'t ask me how, I\'m a toad."' },
    { key: 'light', pennies: 12, name: '"I wish I could see a bit further."', desc: 'Light +1, for good.',
      line: 'He swallows the pennies and blinks at you. "You look a bit brighter round the edges. That\'s it working."' },
    { key: 'luck', pennies: 9, name: '"I wish I were luckier."', desc: 'Four more blows in every hundred land a lucky double hit.',
      line: '"Lucky. Yes. I\'ve never been lucky, but I\'ve swallowed a lot of lucky pennies, so some of it must be in here."' },
    { key: 'hp', pennies: 15, name: '"I wish I were harder to hurt."', desc: 'Max hp +25, for good.',
      line: '"Harder to hurt." He thumps his own belly, which wobbles. "Like me."' },
    { key: 'breath', pennies: 9, name: '"I wish I could hold my breath longer."', desc: 'Every breathing potion you drink lasts a minute longer.',
      line: '"I can hold my breath for a week," he says. "I\'ve given you a bit of it. Don\'t waste it."' },
    { key: 'drops', pennies: 18, name: '"I wish things carried more fireflies."', desc: 'Creatures, chests and trips give you ' + G.knobPct('dropsWish') + ' more fireflies.',
      line: 'He swallows the pennies and burps. "There. Everything will be carrying a bit more now. I don\'t make the rules."' },
    { key: 'nets', pennies: 15, name: '"I wish more fireflies came to me."', desc: () => 'More fireflies come to your jar by themselves.' + (wished('nets') ? '' : ' (' + G.rateMore('percent', INCOME_KNOBS.netsWish) + ')'),
      line: '"More of them?" He shudders. "They give me hiccups. But a wish is a wish."' },
    { key: 'spells', pennies: 18, name: '"I wish spells cost less."', desc: 'Every spell costs 15% less (and Fennick\'s hat still takes its share off too).',
      line: '"Spells." He thinks about it. "The fireflies will grumble, but they\'ll do it for less."' },
    { key: 'regen', pennies: 15, name: '"I wish I got better quicker."', desc: 'You get your hp back a bit faster (regen +1).',
      line: '"Quicker." He licks his own eye, which is how toads get better. "There."' },
    { key: 'gulp', pennies: 6, name: '"I wish something nice for you."', desc: 'Nobody has ever wished anything for Old Gulp.',
      line: 'He goes very still. Then he sings, badly and loudly, a song about a toad and the moon, and the whole cistern rings with it.\n\n"Nobody ever wished anything for ME before."',
      onBuy: () => G.findSecret('well_gulpwish') },
  ];
  G.econ.WISHES = WISHES;
  G.registerShop({
    id: 'wishes', who: GULP,
    greet: () => (Object.keys(G.state.flags.shop_wishes || {}).length >= WISHES.length
      ? 'That\'s every wish I know. You can keep your pennies.'
      : G.qty('penny') ? 'Pennies, please. Fireflies give me hiccups, and pennies just go down. You\'ve got ' + G.qty('penny') + '.'
        : 'Pennies, please. Fireflies give me hiccups, and pennies just go down. You haven\'t got any, but people drop them all over the place.'),
    leave: 'not now', bye: 'Old Gulp settles back into the water until only his eyes show.',
    items: WISHES.map((w) => ({ service: true, once: true, key: w.key, verb: 'wish', name: w.name, desc: w.desc, cost: { items: { penny: w.pennies } }, line: w.line,
      onBuy: () => { log('wish granted:', w.key, 'for', w.pennies, 'pennies'); if (w.onBuy) w.onBuy(); G.ui.updateCounter(); } })),
  });
  // stat wishes (light, crit, hp, regen) go into G.stats() like any gear
  G.on('stats', (st) => {
    if (!G.state || !G.state.flags) return;
    if (wished('light')) st.light = (st.light || 0) + 1;
    if (wished('luck')) st.crit = (st.crit || 0) + 0.04;
    if (wished('hp')) st.maxHp += 25;
    if (wished('regen')) st.regen = (st.regen || 0) + 1;
  });
  // flash x0.75 (rounded up): the engine reads W.flashCost() for the cost, the prompt and the keys line
  const baseFlashCost = W.flashCost;
  W.flashCost = () => (wished('flash') ? Math.ceil(baseFlashCost() * 0.75) : baseFlashCost());
  G.addIncome('wishnets', 'percent', 'passive', () => (wished('nets') ? INCOME_KNOBS.netsWish : 0));
  G.addIncome('wishdrops', 'percent', 'active', () => (wished('drops') ? INCOME_KNOBS.dropsWish : 0));
  // spells x0.85 and breath +60 s: read by forest.js spellCost and cauldron.js's breathing potion
  G.econ.SPELL_WISH = 0.85;
  G.econ.BREATH_WISH = 60;

  // ======================================================================
  // 3. the Hollowmere Improvement Fund (section 4): the mayor's donation box
  // ======================================================================
  G.econ.fundDone = (key) => !!(G.state.flags.shop_fund || {})[key];
  const fundDone = (key) => G.econ.fundDone(key);
  const MAYOR = 'Mayor Ambrose Toll';
  const LAMP_PCT = 1;   // the society: +1% income per ordinary lamp lit
  // Ordinary lamps lit anywhere (G.zoneData(zid).lit), not counting lamps that are part of a fight (`fightLight`:
  // sconces, lures, the braziers' kin) or test zones ('_' ids). The fight set is read once from the zone specs.
  let fightLamps = null;
  G.econ.litLamps = () => {
    if (!fightLamps) { fightLamps = new Set(); for (const zid in G.data.zones) for (const sp of (G.data.zones[zid].authored || G.data.zones[zid].entities || [])) if (sp.kind === 'lamp' && sp.fightLight) fightLamps.add(zid + ':' + sp.id); }
    const zm = G.state.zoneMemory || {}; let n = 0;
    for (const zid in zm) {
      if (zid[0] === '_' || zid.startsWith('pt-')) continue;
      const lit = zm[zid] && zm[zid].data && zm[zid].data.lit; if (!lit) continue;
      for (const id in lit) if (lit[id] && !fightLamps.has(zid + ':' + id)) n++;
    }
    return n;
  };
  const FOUNDER_BASE = 1000000, FOUNDER_GROWTH = 1.1, FOUNDER_PCT = 5;
  const PROJECTS = [
    { key: 'roads', ff: 20000, pct: 10, name: 'lamps on the four roads', desc: () => 'Four lamp posts, one on each road out of the village. (' + more(10) + ')',
      line: 'Splendid! Citizens, from tonight nobody shall walk into the village in the dark, unless they want to, in which case, fine.\n\n(Four new lamp posts go up, one on each road, and they all light at once.)' },
    { key: 'oven', ff: 50000, pct: 0, name: 'a fourth oven for Pell', desc: 'Pell can bake twice as much. Honeycakes get cheaper, and she has an idea for a pie.',
      line: 'A fourth oven! Pell cried when I told her, and then she started on a pie.\n\n(Pell now sells honeycakes for 30, and lamplighter\'s pies.)' },
    { key: 'beacon', ff: 120000, pct: 25, name: 'a beacon on the bell tower', desc: () => 'A great lamp at the top of the tower, which they will see from the hills. (' + more(25) + ')',
      line: () => 'A beacon! On the tower! Visible from the hills, the lake, the wood and, I am told, the moon!\n\n(' + more(25) + '.)' },
    // swapped with the beacon and reworked (owner, 2026-12-07: '120k for maybe a 15-100 firefly discount at
    // lamps is kinda funny'; 'good incentive to light the lamps'): +1% income per ordinary lamp you've lit
    // (pct is a function: G.econ.litLamps), and the society collects every lamp's wax for you, twice as fast.
    { key: 'society', ff: 300000, pct: () => G.econ.litLamps() * LAMP_PCT, name: 'the lamplighters\' society', desc: () => 'Somebody looks after every lamp you\'ve lit and brings you its wax, and every lamp you\'ve lit brings in more fireflies. (' + more(G.econ.litLamps() * LAMP_PCT) + ' for the ' + G.econ.litLamps() + ' you\'ve lit)',
      line: () => 'I hereby found the Hollowmere Lamplighters\' Society, with myself as its president and you as its only member who lights lamps.\n\n(The lamps you\'ve lit bring in ' + more(G.econ.litLamps() * LAMP_PCT).slice(1) + ' now, and the society brings you their wax.)' },
    { key: 'clock', ff: 750000, pct: 50, if: () => G.flag('dawn'), name: 'mend the town clock', desc: () => 'It has said eleven fifty-nine for a hundred years. (' + more(50) + ')',
      line: () => 'The clock-mender climbs up, there is a lot of banging, and then for the first time in a hundred years the town clock strikes twelve.\n\nIt keeps going, too. It\'s two minutes past by the time the mayor stops clapping.\n\n(' + more(50) + '.)' },
    { key: 'fair', ff: 2000000, pct: 100, if: () => G.flag('dawn'), name: 'the firefly fair', desc: () => 'A fair in the square, by daylight, with everyone. (' + more(100) + ')',
      line: () => fairLine(), onBuy: () => G.findSecret('village_fair') },
  ];
  G.registerSecret('village_fair', 'the firefly fair');
  function fairLine() {
    // the village's own people (no bosses, no statue, no gnome), in the order you met them
    const FOLK = ['grandma', 'pell', 'ida', 'brannoch', 'wen', 'mags', 'tobble', 'twins', 'fennick', 'gourdon', 'dree', 'hester'];
    const met = G.metCast().filter((c) => FOLK.includes(c.id)).map((c) => c.name);
    const who = met.length > 2 ? met.slice(0, -1).join(', ') + ' and ' + met[met.length - 1] : met.join(' and ') || 'everyone';
    return 'The mayor opens the firefly fair with a speech, which nobody listens to, because the fair has started.\n\nThere are stalls all round the square' + (G.sky.sunUp() ? ' in the sunshine: ' : ', lit by every lamp post, and ') + who + ' all came.\n\nAt the end somebody opens a jar, and the fireflies go up ' + (G.sky.sunUp() ? 'into the daylight, where you can\'t see them at all.' : 'over the roofs, where you can see them for a long way.') + '\n\n(' + more(100) + '.)';
  }
  G.econ.PROJECTS = PROJECTS;
  G.econ.founderCost = () => Math.round(FOUNDER_BASE * Math.pow(FOUNDER_GROWTH, (G.state.flags.shop_fund || {}).founder || 0));
  // The projects' percents, added together: one passive percentage (js/core/income.js)
  G.econ.fundPct = () => {
    let p = 0;
    for (const pr of PROJECTS) if (fundDone(pr.key)) p += typeof pr.pct === 'function' ? pr.pct() : pr.pct;
    return p + FOUNDER_PCT * ((G.state.flags.shop_fund || {}).founder || 0);
  };
  G.addIncome('fund', 'percent', 'passive', () => G.econ.fundPct() / 100);
  // every win over the naga, the first too (owner, 2026-12-29: "a small firefly / sec gain. Like 0.5% or something per win"). It raises trips and
  // kills as well. It's the owner's one exception to "boss rematches should not pay for boss rematches", and far too small to pay for a lure
  G.addIncome('nagawins', 'general', 'both', () => (G.flag('twnagaDead') ? INCOME_KNOBS.nagaWin * G.rematch.wins('naga') : 0));
  G.addIncome('lichwins', 'general', 'both', () => (G.flag('twLichDead') ? INCOME_KNOBS.lichWin * G.rematch.wins('lich') : 0));
  const more = (pct) => G.rateMore('percent', pct / 100);
  G.registerShop({
    id: 'fund', who: MAYOR,
    greet: () => {
      const next = PROJECTS.find((p) => !fundDone(p.key));
      if (!next) return 'Every project is done! Now there is only the founder\'s fund, which goes on for ever, like my speeches.';
      if (next.if && !next.if()) return 'The fund has done all it can by lamplight. The next projects need daylight to build, and we haven\'t got any.';
      return 'The Hollowmere Improvement Fund! Every firefly goes on improvements, and none on me, apart from the hat. Next on the list: ' + next.name + '.';
    },
    poor: () => 'The fund thanks you for the thought, but the fund cannot build a thought.',
    leave: 'leave', bye: 'The mayor rattles the donation box after you.',
    items: PROJECTS.map((p, i) => ({ service: true, once: true, key: p.key, verb: 'donate', name: p.name, desc: p.desc, cost: { fireflies: p.ff },
      if: () => (i === 0 || fundDone(PROJECTS[i - 1].key)) && (!p.if || p.if()), line: p.line,
      onBuy: () => { log('fund project', p.key, 'done for', p.ff, '; income +' + G.econ.fundPct() + '% in all'); if (p.onBuy) p.onBuy(); showWorks(); } }))
      .concat([{ service: true, key: 'founder', verb: 'donate', name: 'the founder\'s fund', desc: () => 'For the village, for ever. (' + more(FOUNDER_PCT) + ', each time)',
        cost: () => ({ fireflies: G.econ.founderCost() }), if: () => fundDone('fair'),
        line: () => 'The mayor writes your name in the founder\'s book again. There is a whole page of it now. (' + more(FOUNDER_PCT) + '.)',
        onBuy: () => log('founder\'s fund #' + G.state.flags.shop_fund.founder, '; income +' + G.econ.fundPct() + '% in all') }]),
  });
  // The village's fund works (the road lamps, the beacon: village specs with ids fund_*, `when` a project is
  // done) appear at once if you are standing in the village when you pay for them.
  function showWorks() {
    const z = W.zone; if (!z || z.id !== 'village') return;
    for (const spec of G.data.zones.village.entities || []) {
      if (!spec.id || !spec.id.startsWith('fund_') || z.find(spec.id)) continue;
      if (z.spawn(spec)) { log('fund works appear:', spec.id); z.invalidate(); }
    }
  }
  // the lamplighters' society: wax twice as fast, and collected for you. Every game tick, each lamp's wax clock
  // (G.state.lampWax[zid + ':' + id], engine.js "Lamp wax") that has run a WAX_EVERY period pays one lump into
  // the satchel, while you're anywhere.
  // A lit ordinary lamp with no clock (lit before lamp wax existed, zone not visited since) gets one now.
  const WAX = W.WAX_EVERY;
  Object.defineProperty(W, 'WAX_EVERY', { configurable: true, get: () => (fundDone('society') ? WAX / 2 : WAX) });
  let waxToldOnce = false;
  G.on('tick', () => {
    if (!fundDone('society')) return;
    const book = G.state.lampWax || (G.state.lampWax = {}), now = G.state.playTime, every = W.WAX_EVERY;
    const zm = G.state.zoneMemory || {};
    if (G.econ.litLamps() > 0) {
      for (const zid in zm) {
        if (zid[0] === '_' || zid.startsWith('pt-')) continue;
        const lit = zm[zid] && zm[zid].data && zm[zid].data.lit; if (!lit) continue;
        for (const id in lit) if (lit[id] && !fightLamps.has(zid + ':' + id) && !noWaxLamp(zid, id) && book[zid + ':' + id] == null) { book[zid + ':' + id] = now; log('society: wax clock started for', zid + ':' + id); }
      }
    }
    let got = 0;
    // at most one lump a lamp per tick, the same 'one waiting' cap as without the society, so a lamp lit long
    // ago pays its one waiting lump and then keeps pace instead of dumping a backlog (a late save got 38 at once)
    for (const k in book) { const due = now - book[k]; if (due >= every) { got++; book[k] = due >= 2 * every ? now : book[k] + every; } }
    if (!got) return;
    G.give('lampwax', got, true);
    log('society: brought', got, 'lamp wax');
    if (!waxToldOnce && G.ui) { waxToldOnce = true; G.ui.toast('The lamplighters leave ' + (got === 1 ? 'a lump' : got + ' lumps') + ' of lamp wax in your satchel.'); }
  });
  // lamps that never grow wax (engine.js `noWax`, e.g. the house fireplace)
  const noWaxLamp = (zid, id) => { const z = G.data.zones[zid]; const sp = z && (z.entities || []).find(e => e.id === id); return !!(sp && sp.noWax); };

  // ======================================================================
  // 4. tempering (section 4): Brannoch, the piece you're wearing
  // ======================================================================
  // level -> {fireflies, ironstone}; +4 also needs the King's claw once (he keeps it as his whetstone);
  // +6..+10 only after dawn. Doubled 2026-11-28 (was 1,500 x2 per level to 768,000) so tempering is a real sink
  // in the hills and the summit and a long one after dawn (51-bosses-economy.md "Economy table").
  const TEMPER = [null, [3000, 1], [6000, 2], [12000, 3], [24000, 4], [48000, 5], [96000, 6], [192000, 7], [384000, 8], [768000, 9], [1536000, 10]];
  G.econ.TEMPER = TEMPER;
  const temperOf = (id) => ((G.state.temper || {})[id] || 0);
  G.econ.temperOf = temperOf;
  G.econ.temperCap = () => (G.flag('dawn') ? 10 : 5);
  // Every weapon and armour piece shows its temper in its name ("an iron sword +2"), wherever the name is used.
  G.on('boot', () => {
    for (const id in G.data.items) {
      const d = G.data.items[id];
      if (!d.slot || !G.TEMPER_STAT[d.slot] || id.startsWith('pt-') || id.startsWith('_t_')) continue;
      const base = d.name;
      d.baseName = base;
      Object.defineProperty(d, 'name', { configurable: true, enumerable: true, get: () => base + (G.state && temperOf(id) ? ' +' + temperOf(id) : '') });
    }
  });
  // When the iron sword becomes the sunblade, its temper goes with it (js/content/village.js calls this).
  G.econ.carryTemper = (from, to) => {
    const star = G.state.star; if (star && star[from] && !G.has(from)) { delete star[from]; star[to] = true; }   // star iron (js/content/far/prizes.js) goes on with it
    const t = G.state.temper || (G.state.temper = {});
    if (!t[from]) return;
    t[to] = Math.max(t[to] || 0, t[from]); delete t[from];
    log('temper carried from', from, 'to', to, '+' + t[to]);
  };
  // Brannoch's two tempering services. Shown once you have held ironstone (the counter seenIronstone).
  G.on('item', (id, q) => { if (id === 'ironstone' && q > 0 && !G.flag('seenIronstone')) G.setFlag('seenIronstone'); });
  let clawJustUsed = false;   // the thank-you line after the +4 that took the claw
  G.econ.temperItems = () => ['weapon', 'armor'].map((slot) => {
    const worn = () => G.state.equip[slot];
    const next = () => temperOf(worn()) + 1;
    const needsClaw = () => next() >= 4 && !G.flag('brannochWhetstone');
    return {
      service: true, key: 'temper_' + slot, verb: 'temper',
      if: () => G.flag('seenIronstone') && !!worn() && !G.data.items[worn()].graded && next() <= G.econ.temperCap(),   // what comes from the twilight realm has grades instead, priced by the place it's from (owner, 2026-12-30)
      name: () => G.data.items[worn()].baseName + ' to +' + next(),
      desc: () => 'Brannoch tempers ' + G.data.items[worn()].baseName.replace(/^(a|an) /, 'the ') + ' you\'re wearing: ' + G.TEMPER_STAT[slot] + ' +1 for each level' + (needsClaw() ? '. Past +3 he needs something harder than iron to put the edge on.' : '.'),
      cost: () => {
        const [ff, iron] = TEMPER[next()];
        const items = { ironstone: iron };
        if (needsClaw()) items.kingsclaw = 1;
        return { fireflies: ff, items };
      },
      check: () => (next() >= 4 && !G.flag('brannochWhetstone') && !G.has('kingsclaw')
        ? 'I can\'t put a better edge on it without something harder than iron.' : null),
      line: () => (clawJustUsed ? (clawJustUsed = false, 'That claw would do. ...I\'ll keep it, as my whetstone.')
        : G.pick(['(He hands it back. It rings when he taps it.)', 'Good.', '...Better.'])),
      onBuy: () => {
        const id = worn(), lv = next();
        if (lv >= 4 && !G.flag('brannochWhetstone')) { G.setFlag('brannochWhetstone'); clawJustUsed = true; log('Brannoch kept the kingsclaw as his whetstone'); }
        const t = G.state.temper || (G.state.temper = {});
        t[id] = lv;
        log('tempered', id, 'to +' + lv);
        G.emit('item', id, 0);   // stats changed
      },
    };
  });

  // ======================================================================
  // 5. items sold by the village for the new currencies and sinks (shops: js/content/village.js)
  // ======================================================================
  // Mags' tenth ring, set with Old Gulp's toadstone
  // a ring-slot piece since items v2 (docs/wiki/33-items-v2.md 3 "ring"; old saves move it there, js/core/state.js fitSlots)
  I({ id: 'toadring', name: 'Mags\' tenth ring', slot: 'ring', ability: 'slippery', color: '#8ab17d',
    does: 'grabs and pulls are half as strong',
    desc: 'A brass ring with Old Gulp\'s toadstone in it. It\'s damp.' });
  // Pell's fourth oven (fund project 2): a pie that heals and keeps healing
  I({ id: 'lamppie', name: 'a lamplighter\'s pie', heal: 150, color: '#d09050',
    desc: 'A big pie with a pastry lamp on the lid. It fills you up, and keeps you warm for a minute after. (heals 150, then regen +3 for 60 seconds)' });
  G.on('item', (id, q) => {
    if (id !== 'lamppie' || !(q < 0)) return;
    G.addBuff('pie', 60, { regen: 3 });
    log('lamplighter\'s pie eaten: regen +3 for 60 s');
  });
  G.buffNames.pie = 'the pie';
  // Tobble's tackle (paid in fish)
  I({ id: 'smokedfish', name: 'a smoked fish', plural: 'smoked fish', heal: 60, color: '#b07040',
    desc: 'Tobble smoked it in his chimney, which he says improves the fish and the chimney. (heals 60)' });
  I({ id: 'glowbobber', name: 'a glow bobber', key: true, ability: 'glowbob', needs: 'rod', does: 'fish for glowfish even where no lamp lights the water', color: '#5fd0e0',
    desc: 'A bobber with a glowfish scale glued on the top. It carries its own light, so a glowfish will look at it anywhere.' });
  I({ id: 'keepnet', name: 'a keep net', passive: true, color: '#8a9a7a',
    desc: 'A long net that hangs off Tobble\'s dock into the lake. Fish swim in and can\'t find the way out. (one every two and a half minutes, up to twenty; bump the net post on the dock to take them out)' });
  // permanent since items v2 (docs/wiki/33-items-v2.md 4a): you'd only ever swap it in for a chore
  I({ id: 'luckyfloat', name: 'Tobble\'s lucky float', key: true, ability: 'lucky', color: '#e07a5a',
    does: 'make creatures drop the things they carry twice as often',
    desc: 'A cork float painted red, which Tobble swears has never once come back empty.' });
  // Keep net (lake.js has the post): a fish lands in it every KEEPNET_EVERY s of play while you own it.
  const KEEPNET_EVERY = 150, KEEPNET_MAX = 20;
  G.econ.KEEPNET_EVERY = KEEPNET_EVERY; G.econ.KEEPNET_MAX = KEEPNET_MAX;
  G.econ.keepnetWaiting = () => {
    if (!G.has('keepnet')) return 0;
    const since = G.state.counters.keepnetSince;
    if (since == null) throw new Error('[economy] the keep net is owned but its clock (counters.keepnetSince) was never started');
    return Math.min(KEEPNET_MAX, Math.floor((G.state.playTime - since) / KEEPNET_EVERY));
  };
  G.econ.collectKeepnet = () => {
    const n = G.econ.keepnetWaiting();
    if (!n) return 0;
    const since = G.state.counters.keepnetSince;
    G.state.counters.keepnetSince = n >= KEEPNET_MAX ? G.state.playTime : since + n * KEEPNET_EVERY;
    G.give('fish', n, true);
    log('keep net emptied:', n, 'fish');
    return n;
  };
  G.registerSecret('lake_plaque', 'the one that got away');
  // Tobble's fish section, appended to his shop by js/content/village.js
  G.econ.tackleItems = () => [
    { id: 'smokedfish', cost: { items: { fish: 2 } } },
    { id: 'glowbobber', once: true, cost: { items: { fish: 8 } }, if: () => G.count('fish.glowfish') > 0,
      line: 'Glued a glowfish scale on the top. Now a glowfish will look at it anywhere, the snobs.' },
    { id: 'keepnet', once: true, cost: { items: { fish: 15 } }, onBuy: () => { G.state.counters.keepnetSince = G.state.playTime; log('keep net hung, clock starts at playTime', G.state.playTime); },
      line: 'I\'ll hang it off the dock for you. Fish go in, fish can\'t work out how to get out. Bump the post to empty it.' },
    { id: 'luckyfloat', once: true, cost: { items: { fish: 25 } }, line: 'My lucky float. Never came back empty. Well, once, but that was a Tuesday.' },
    { service: true, once: true, key: 'plaque', verb: 'buy', name: 'a fourth plaque for his wall', desc: 'Tobble has three plaques on his wall and room for a fourth. He says forty fish would pay for the brass, and he knows what it should say.',
      cost: { items: { fish: 40 } }, onBuy: () => G.findSecret('lake_plaque'),
      line: 'He screws the plaque onto the wall under nothing at all. It says THE ONE THAT GOT AWAY.\n\n"It was a pike, and it was THIS big. It took my rod, my hat and a whole afternoon, and it winked at me before it went under."' },
  ];

  // Brannoch's tempering goes just before the sunblade; Tobble's tackle after the rod (once you own one).
  // Both shops are registered by js/content/village.js, which loads before this file.
  {
    const bran = G.data.shops.brannoch, tob = G.data.shops.tobble;
    if (!bran || !tob) throw new Error('[economy] the village shops brannoch/tobble are not registered (js/content/village.js must load first)');
    const at = bran.items.findIndex((it) => it.id === 'sunblade');
    if (at < 0) throw new Error('[economy] Brannoch\'s shop has no sunblade to put tempering before');
    bran.items.splice(at, 0, ...G.econ.temperItems());
    const rodBought = () => !!(G.state.flags.shop_tobble || {}).rod;
    tob.items.push(...G.econ.tackleItems().map((it) => Object.assign({}, it, { if: () => rodBought() && (!it.if || it.if()) })));
  }

  // ======================================================================
  // 6. state
  // ======================================================================
  // Old saves have no temper map; G.stats() treats that as nothing tempered, and the first temper creates it.
  log('loaded:', Object.keys(DROPS).length, 'creature drop overrides,', WISHES.length, 'wishes,', PROJECTS.length, 'fund projects');
})();
