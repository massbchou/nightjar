// THE POST-GAME (daylight). Spec: docs/wiki/40-ending.md; implementation notes: docs/wiki/41-summit.md.
// - Daylight: once G.flag('dawn') is set, every zone is entered fully lit (ambient 1, warm white).
// - The moth: too bright for her now. Hooked by wrapping G.openShop (the shop lives in attic.js).
// - A daylight-only secret that is not tied to one zone (the summit holds two more, see summit.js).
// The Nightjar's post-game lines live with its zone in summit.js.
(function () {
  const W = G.world;

  // ---------------------------------------------------------------- daylight
  const DAY_COLOR = [1, 0.97, 0.9];
  // A pickup for one of an unbeaten boss's items, on a free cell near where it lived. Stable id, so it
  // is not duplicated and stays until taken (pickups record 'taken' in zone data).
  function leaveLoot(z, e, it) {
    const id = 'day_' + (e.id || e.kind) + '_' + it.id;
    if (z.find(id)) return;
    for (let r = 0; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = e.x + dx, y = e.y + dy;
      if (!z.inside(x, y) || z.tileSolid(x, y) || z.entitiesAt(x, y).some((o) => o !== e)) continue;
      const p = z.spawn({ kind: 'pickup', id, x, y, item: it.id, q: it.q || 1, text: G.item(it.id).name + ', lying where ' + (e.name || 'something') + ' used to be.' });
      if (p) console.log('[postgame] left', it.id, 'from', e.id || e.kind, 'in', z.id, 'at', x + ',' + y);
      return;
    }
    throw new Error('[postgame] no free cell near ' + (e.id || e.kind) + ' in ' + z.id + ' to leave ' + it.id);
  }
  function daylight(z) {
    if (!z || !G.flag('dawn')) return;
    // `dayDark: true` on a zone def keeps it dark by day (a cellar with no windows: the works' undercroft); its
    // hostiles are still cleared below
    // `sky: false` on a zone def keeps its own light at every hour (the twilight glade, twilight.js). Outdoor zones
    // (G.sky.outdoors) follow the time of day when drawn (z.sunlit; js/content/sky.js); indoors stays lit
    if (!(z.def && (z.def.dayDark || z.def.sky === false))) { z.ambient = 1; z.ambC = DAY_COLOR.slice(); z.sunlit = G.sky.outdoors(z.def); }
    // The night's creatures are gone by day: every hostile is removed on entry (an enemy def can opt
    // out with `dayOk: true`). The post-game is for walking around in the sun, not for fighting.
    // Night-only controllers (`nightOnly: true`, e.g. the Stag's 'stagbrain') go too. An unbeaten boss
    // leaves what it carried lying where it lived (`dayDrops`, else its `drops.items`), so reaching dawn
    // with a dungeon undone (only 3 of 4 shards are needed) never loses its item for the post-game.
    // A bot fight showed the Stag could never be beaten by day: its controller survived the cleanup.
    const foes = z.entities.filter((e) => !e.dead && ((e.kind === 'enemy' && !e.dayOk) || e.nightOnly));
    for (const e of foes) {
      const loot = e.dayDrops || (e.boss && e.drops && e.drops.items) || [];
      for (const it of loot) leaveLoot(z, e, it);
      z.remove(e);
    }
    if (foes.length && !z.data.dayQuiet) {
      z.data.dayQuiet = true;
      console.log('[postgame] daylight cleared', foes.length, 'enemies from', z.id);
      W.log(G.pick(['It\'s quiet. Whatever lived in the dark here has gone.', 'Nothing lives here now. There\'s nowhere dark enough.', 'The shadows here are ordinary shadows now.']), 'muted');
    }
  }
  // 'zone' fires after the zone's own onEnter, so this wins over any per-zone night setting.
  G.on('zone', (id, z) => daylight(z));
  // The moment the sun comes back, re-enter wherever the player is so that zone rebuilds in the
  // day (dawn-only entities appear, the night's ones go away).
  G.on('dawn', (kind) => {
    console.log('[postgame] dawn (' + kind + '): the world is lit');
    if (W.zone) {
      const z = W.zone, p = G.state.pos || z.player;
      try { G.enterZone(z.id, p.x, p.y); }
      catch (e) { console.error('[postgame] could not re-enter', z.id, 'after dawn', e); throw e; }
    }
  });

  // ---------------------------------------------------------------- daylight secret: a flash at noon
  G.registerSecret('day_flash', 'a flash in broad daylight');
  G.on('flash', (z) => {
    if (!G.sky.isDay() || !(z && z.sunlit)) return;   // broad daylight only: not at sunset or night, nor in a zone with its own light
    if (G.findSecret('day_flash')) W.log('You open the jar a crack in broad daylight, and the flash is lost in the sunshine.', 'muted');
  });

  // ---------------------------------------------------------------- the moth
  if (!G.data.cast.moth) G.registerCast({ id: 'moth', name: 'the moth', role: 'the merchant', order: 10,
    get line() { return G.flag('mothJar') ? 'Lives in your jar now. It\'s the right amount of light for her.' : 'Never understood credit, but understood jars.'; } });

  // permanent (docs/wiki/33-items-v2.md 4a): it works by being carried, from anywhere
  G.registerItem({ id: 'mothbell', name: 'a tiny brass bell', color: '#d9b45a', carried: true, does: 'ring for the moth from anywhere and buy from her',
    desc: 'The moth\'s bell. Ring it and she answers from inside the jar, muffled, ready to sell you something.',
    use: () => { console.log('[postgame] moth bell rung'); G.openShop('moth'); } });

  // Line `art` on purpose: the moth squinting in daylight, and later inside the jar (her usual
  // portrait is registered in js/scenes/attic.js).
  const MOTH_ART = [
    "  .--.            .--.",
    " (    '.   \\ /  .'    )",
    "  '.    '.(--).'    .'",
    "   .'   .'(  )'.   '.",
    "  (   .'  /\\/\\  '.   )",
    "   '-'            '-'",
  ].join('\n');
  const MOTH_JAR = [
    "      __________",
    "     |__________|",
    "     |  \\ \\/ /  |",
    "     | (\\(oo)/) |",
    "     |  ' /\\ '  |",
    "     |  .    .  |",
    "     '----------'",
  ].join('\n');
  const IN_JAR = [
    '(muffled, from inside the jar) Hello! Yes! Still open!',
    '(from the jar) I can see everything from in here, and none of it is too bright. Buy something, or don\'t. I\'m comfortable.',
    '(from the jar) Business is good. Rent is cheap in here.',
  ];
  const openShop = G.openShop;
  // true while the player browses her wares in daylight (shop.js reopens the shop without a
  // message after "look at the wares"; that must not restart her daylight speech)
  let shopping = false;
  const sh = G.data.shops.moth, bye = sh.bye;
  sh.bye = () => { shopping = false; return typeof bye === 'function' ? bye() : bye; };
  // her shop face follows where she is: in the jar, squinting in daylight, else her portrait (attic.js)
  sh.art = () => (G.flag('mothJar') ? MOTH_JAR : G.flag('dawn') && G.sky.sunUp() ? MOTH_ART : null);
  // the shop dialog can also end without "leave" (another dialog, a tab change); don't stay "shopping"
  G.on('tab', () => { shopping = false; });
  G.openShop = (id, msg) => {
    if (id === 'moth') G.meet('moth');
    if (id !== 'moth' || msg || !G.flag('dawn')) return openShop(id, msg);
    if (shopping && !G.flag('mothJar')) return openShop('moth', G.sky.sunUp() ? 'I\'m squinting, but I\'m still open.' : 'Still open, and it\'s still lovely and dark.');
    if (G.flag('mothJar')) return openShop('moth', G.pick(IN_JAR));
    return mothInTheLight();
  };
  function mothInTheLight() {
    // at night (js/content/sky.js) she isn't dazzled: it got dark again, as the player may have promised her. The jar
    // is offered by day only
    if (!G.sky.sunUp()) {
      return G.ui.dialog([{ who: 'the moth', text: G.pick([
        'It got dark! Properly dark, with a moon to fly at. I\'d forgotten the moon. I\'ve been flying at it all evening.',
        'It\'s night again, the ordinary kind, and I can see! Do you want to buy something while I can see what I\'m selling?',
      ]) }], [   // no jar at night: its scene is about the light being too much (giveJar)
        { label: 'shop', fn: () => { shopping = true; openShop('moth', 'Business, yes. Everything is easy to find in the dark.'); } },
        { label: 'leave her be', fn: () => {} },
      ]);
    }
    const first = !G.flag('mothSawDay');
    G.setFlag('mothSawDay');
    const lines = first ? [
      { who: 'the moth', art: MOTH_ART, text: 'It\'s so BRIGHT. Why is everything so BRIGHT? I can\'t see a thing. Everything is shiny, and I\'ve been looking at all of it at once for an hour.' },
      { who: 'the moth', art: MOTH_ART, text: 'Moths go toward the light. Everybody knows that. But it\'s EVERYWHERE now. Which way is toward?' },
    ] : [{ who: 'the moth', art: MOTH_ART, text: G.pick(['It\'s still bright, and it\'s still everywhere. I\'ve flown into the window four times. On purpose, I think.', 'Is it ever going to stop? The morning? Is this just how it is now?']) }];
    G.ui.dialog(lines, [
      { label: 'give her the jar', fn: giveJar },
      { label: '"it will get dark again tonight"', fn: () => G.ui.dialog([{ who: 'the moth', art: MOTH_ART, text: 'Will it? Promise? I\'ll hold you to that, with all six legs.' }]) },
      { label: 'shop', fn: () => { shopping = true; openShop('moth', 'Business, yes. Business will take my mind off it. I\'m squinting, but I\'m open.'); } },
      { label: 'leave her be', fn: () => {} },
    ]);
  }
  function giveJar() {
    console.log('[postgame] the moth moves into the jar');
    G.setFlag('mothJar');
    G.setFlag('mothHere', false); G.setFlag('mothDue', false);
    G.give('mothbell', 1, true);
    G.ui.updateCounter();
    G.ui.dialog([
      { who: '', text: 'You hold out the jar. The moth goes still, then crawls in over the rim between the fireflies and folds her wings.' },
      { who: 'the moth', art: MOTH_JAR, text: '(muffled) Oh.\n\nOh, this is the right amount.' },
      { who: 'the moth', art: MOTH_JAR, text: 'A bit of dark and a bit of light. You had the right amount in here the whole time. No wonder they kept coming to you.' },
      { who: 'the moth', art: MOTH_JAR, text: 'I\'m going to stay, just until tonight. There will be a tonight now, won\'t there? Now that the sun is up, it has to go down sometime.' },
      { who: 'the moth', art: MOTH_JAR, text: 'Here, for the rent. Ring if you want anything. I\'ll be right here in the jar.' },
    ], null, () => G.ui.toast('+ a tiny brass bell'));
  }
  // The jar's counter says who else lives in it now.
  const prevCounter = G.counterText;
  G.counterText = (n) => {
    const prev = prevCounter && prevCounter(n);
    if (prev) return prev;
    if (!G.flag('mothJar')) return null;
    return 'You have <b class="ff">' + G.fmt(n) + '</b> ' + G.pl(n, 'firefly', 'fireflies') + ' <span class="muted">(and a moth)</span>.';
  };
  // attic.js puts the moth back on the sill at boot whenever the window is open; once she lives
  // in the jar she is not on the sill any more. ('boot' listeners run in load order: this is later.)
  // attic.js would bring her back to the sill (mothDue -> mothArrives) on the next release
  G.on('flag', (name, v) => { if (G.flag('mothJar') && v && (name === 'mothHere' || name === 'mothDue')) G.setFlag(name, false); });
  G.on('boot', () => { if (G.flag('mothJar')) { G.setFlag('mothHere', false); G.setFlag('mothDue', false); } });
})();
