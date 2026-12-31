// THE POST-GAME SKY: a day/night cycle that runs only after the ending (G.flag('dawn')). Spec: docs/wiki/42-twilight.md.
// The main game is one long night and never sees this; `dawn` still means "the ending happened", never "it is daytime".
// - Time: G.state.skySec, seconds into a DAY_LEN-second day (owner, 2026-12-09: a 20-minute day). It starts at noon,
//   the moment the sun came back (the clocks read 12:00), and saves without the field start at noon too. It advances
//   on the 1/s tick, not while G.paused.
// - Light: draw-only. G.sky.light() is an [r, g, b] multiplier for the daylight; W.drawAmb (engine.js) applies it to
//   zones lit by the post-game daylight (z.sunlit, set in postgame.js). z.ambient and every gameplay light check
//   (envLightAt, lightAt, light-averse creatures, puzzles) keep the full daylight, so nothing that worked by day
//   changes at night; nights are dark but peaceful (owner: no creatures come back).
// - The page: body.night (css/style.css) uses the dark palette while it is dark out, and in the twilight glade.
// - Sunset, 18:00 to 20:30 (about two minutes), opens the fairy ring in Glimmerfield (meadow.js). Grandma's cuckoo
//   clock tells the time and sets any hour (house.js).
// - G.emit('sky', phase) when the phase changes: 'dawn' | 'day' | 'sunset' | 'night'.
(function () {
  const DAY_LEN = 1200, HOUR = DAY_LEN / 24;
  const NOON = 12, SUNSET_FROM = 18, SUNSET_TO = 20.5;
  // the sky's colour over the day: [hour, [r, g, b] multiplier of the daylight]
  // NIGHT's brightest channel must stay above W.SEE_MIN (0.06) after the soft-daylight cap (x 0.55): compose decides
  // what is visible, and so what the map remembers, from the drawn light. 0.16 x 0.55 = 0.088.
  const NIGHT = [0.07, 0.08, 0.16], DAY = [1, 1, 1];
  const KEYS = [
    [0, NIGHT], [4.5, NIGHT], [5.5, [0.6, 0.45, 0.45]], [6.5, DAY],
    [17.5, DAY], [18.5, [0.95, 0.6, 0.4]], [19.7, [0.5, 0.3, 0.45]], [20.5, NIGHT], [24, NIGHT],
  ];
  const S = G.sky = { DAY_LEN, HOUR, SUNSET_FROM, SUNSET_TO };

  S.on = () => !!G.flag('dawn');
  S.sec = () => { const v = G.state.skySec; return Number.isFinite(v) ? v : NOON * HOUR; };
  S.hour = () => S.sec() / HOUR;

  let cacheSec = null, cacheRgb = DAY;
  S.light = () => {
    const sec = S.sec();
    if (sec === cacheSec) return cacheRgb;
    const h = sec / HOUR;
    let k = 0; while (k < KEYS.length - 2 && KEYS[k + 1][0] <= h) k++;
    const [h0, a] = KEYS[k], [h1, b] = KEYS[k + 1], f = h1 > h0 ? (h - h0) / (h1 - h0) : 0;
    cacheSec = sec; cacheRgb = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * f);
    return cacheRgb;
  };
  S.phase = () => {
    const h = S.hour();
    if (h >= SUNSET_FROM && h < SUNSET_TO) return 'sunset';
    if (h >= 4.5 && h < 6.5) return 'dawn';
    if (h >= 6.5 && h < SUNSET_FROM) return 'day';
    return 'night';
  };
  S.portalOpen = () => S.on() && S.phase() === 'sunset';
  // Which zones are under the sky: these follow the time of day (postgame.js marks them z.sunlit). Indoors and
  // underground keep the post-game daylight at every hour, and hear no sunset line. A new outdoor zone sets
  // `outdoors: true` on its def; `outdoors: false` takes one off this list.
  const OUTDOORS = new Set(['village', 'forest', 'meadow', 'lake', 'hills', 'summit1', 'summit2']);
  S.outdoors = (def) => !!def && (def.outdoors != null ? !!def.outdoors : OUTDOORS.has(def.id));
  // broad daylight: for things that only make sense in the sun (a flash lost in the sunshine)
  S.isDay = () => S.on() && S.phase() === 'day';
  const dark = () => { const l = S.light(); return (l[0] + l[1] + l[2]) / 3 < 0.35; };
  // light out: for text that says so ("in the sun"). The same test that switches the page palette (dark()), so the
  // words never say sunshine on a dark screen.
  S.sunUp = () => S.on() && !dark();

  // what it's like out, for a clock or a window: one sentence by phase
  S.timeLine = () => (G.quiet && G.quiet.on() ? 'It\'s dark outside, whatever the clock says.' : { day: 'It\'s daytime outside.', sunset: 'The sun is setting outside.', dawn: 'The sun is coming up outside.', night: 'It\'s night outside.' }[S.phase()]);
  // what a clock face says: "6:05"
  S.clockText = () => {
    const m = Math.floor(S.sec() / HOUR * 60) % (24 * 60), h = Math.floor(m / 60) % 12 || 12, mm = m % 60;
    return h + ':' + (mm < 10 ? '0' : '') + mm;
  };

  // dark page while it is dark out, and in a zone with its own light at every hour (the twilight glade: sky: false)
  const ownLight = () => { const z = G.world && G.world.zone; return !!(z && z.def && z.def.sky === false); };
  function page() { document.body.classList.toggle('night', S.on() && (dark() || ownLight())); }
  let last = null;
  function changed(why) {
    const ph = S.on() ? S.phase() : null;
    page();
    if (ph === last) return;
    const was = last; last = ph;
    if (!ph || was == null) return;   // the first look after loading is not a change
    console.log('[sky]', was, '->', ph, 'at', S.clockText(), '(' + why + ')');
    if (G.world.zone && G.world.zone.sunlit && G.state.tab === 'outside' && !(G.quiet && G.quiet.on())) {   // nobody would see it in the quiet hour
      if (ph === 'sunset') G.world.log('The sun is going down.', 'muted');
      if (ph === 'dawn') G.world.log('The sun is coming up.', 'muted');
    }
    G.emit('sky', ph);
  }
  // set the time of day (hours, 0-24). why: for the log
  S.set = (hour, why) => {
    if (!(hour >= 0 && hour < 24)) throw new Error('[sky] set: hour must be 0 to 24, got ' + hour);
    G.state.skySec = Math.round(hour * HOUR);
    console.log('[sky] time set to', S.clockText(), '(' + (why || 'set') + ')');
    changed(why || 'set');
  };

  G.on('tick', () => {
    if (!S.on() || G.paused) return;
    G.state.skySec = (S.sec() + 1) % DAY_LEN;
    changed('tick');
  });
  G.on('boot', () => { last = null; changed('boot'); });
  G.on('reset', () => { last = null; page(); });
  G.on('zone', () => page());
  // the ending: the sun comes back at noon (the clocks say 12:00)
  G.on('dawn', () => { if (!Number.isFinite(G.state.skySec)) G.state.skySec = NOON * HOUR; last = S.phase(); page(); console.log('[sky] the day starts at', S.clockText()); });
})();
