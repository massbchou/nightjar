// WHERE FIREFLIES COME FROM, AND EVERYTHING THAT CHANGES HOW MANY (docs/wiki/77-income.md). The owner's design, 2026-12-29.
//
//   income = (base x (1 + all percentages) + flat) x (1 + all generals)          once for `passive`, once for `active`
//
//   passive: comes in by itself, every second (nets, glowcaps, the Mayor's hedge, the candle wheel). active: for doing something (what a
//            creature leaves, a chest, a random area's trip). A present, a refund, a purse somebody hands you is neither, and nothing changes it.
//   base:       what a source is worth by itself, with its SPECIFIC bonuses already on it: the ones that touch only that source (owner: "specific
//               bonuses ... Glowcap dusting. Harder Trips. Those affect themselves really"). Its own file puts them on: moth dust on a plot
//               (meadow.js), a harder trip and a trip's finished job (far/trip.js). Only its own source ever knows about them.
//   percentage: they are added to each other, then multiply the base. Strong late on.
//   flat:       added after the percentages (owner), so only generals touch it. Strong early on.
//   general:    added to each other, and multiply everything else at the end. Keep them small and few.
// Players see none of this, only what they really get (G.rateText). G.income.table() in the console prints every knob and what it's at.
(function () {
  // THE KNOBS. The fund's percentages are beside their prices: economy.js PROJECTS
  const KNOB = window.INCOME_KNOBS = {
    fullField: 0.5,    // percentage, passive: all 24 glowcap plots grown at once, ever
    netsWish: 0.25,    // percentage, passive: Old Gulp's wish for more fireflies
    dropsWish: 0.25,   // percentage, active: his wish for things to carry more
    nagaWin: 0.0075,   // general, both: every time you beat the naga, the first too
    lichWin: 0.01,     // general, both: every time you beat the lich, the first too (owner, 2026-12-29: "Lets do 1%")
    // specific: each touches its own source and nothing else
    dust: 2,           // x a glowcap plot with moth dust on it
    tripJob: 2,        // x what you found on a trip, materials as well, once its job is done
    tripHarder: 0.07,  // more of everything on a trip for each step harder it is
  };
  const STACKS = ['percent', 'flat', 'general'], ON = ['passive', 'active', 'both'], KINDS = ['base', 'flat', 'own', 'story'];
  const mods = {}, kind = {}, bad = (t) => { throw new Error('[income] ' + t); };
  const val = (what, fn) => { try { const v = fn() || 0; if (!isFinite(v)) bad('"' + what + '" gives ' + v); return v; } catch (e) { console.error('[income]', what, 'threw', e); return 0; } };

  // ---------------------------------------------------------------- what comes in every second
  // kind: 'base' (if you don't say), 'flat', 'own' (prices of its own, so only generals touch it: the works), 'story' (nothing touches it: inside the bird)
  G.rateSources = {};
  G.addRateSource = (name, fn, k = 'base') => { if (!KINDS.includes(k)) bad('source "' + name + '" is a ' + JSON.stringify(k) + '; it can be ' + KINDS.join(', ')); G.rateSources[name] = fn; kind[name] = k; };
  const sum = (k) => { let r = k === 'base' ? G.state.rate : 0; for (const n in G.rateSources) if (kind[n] === k) r += val(n, G.rateSources[n]); return r; };
  // ---------------------------------------------------------------- what changes it
  // G.addIncome('founder', 'percent', 'passive', () => 0.05). percent and general: 0.05 is 5%. flat: fireflies, a second (passive) or each time (active)
  G.addIncome = (name, stack, on, fn) => { if (!STACKS.includes(stack) || !ON.includes(on)) bad('"' + name + '" is ' + stack + ', ' + on + '; it can be ' + STACKS.join(', ') + ' and ' + ON.join(', ')); if (mods[name]) bad('"' + name + '" is there twice'); mods[name] = { stack, on, fn }; };
  const mod = (stack, on) => { let r = 0; for (const n in mods) if (mods[n].stack === stack && (mods[n].on === on || mods[n].on === 'both')) r += val(n, mods[n].fn); return r; };

  const I = G.income = {
    mod, KNOB,
    base: () => sum('base'),
    // what n fireflies a second, of a source of this kind, really bring
    real: (n, k = 'base') => (k === 'story' ? n : (k === 'base' ? n * (1 + mod('percent', 'passive')) : n) * (1 + mod('general', 'passive'))),
    // what a payout of n for something you did comes to. T: percentages, flat and generals as they were when a trip began (I.active())
    active: () => ({ pct: mod('percent', 'active'), flat: mod('flat', 'active'), gen: mod('general', 'active') }),
    pay: (n, T = I.active()) => (n > 0 ? Math.round((n * (1 + T.pct) + T.flat) * (1 + T.gen) + 1e-9) : n),
    // what one more percentage (0.05) or general would add to the passive side now
    another: (stack, x) => (stack === 'percent' ? sum('base') * x * (1 + mod('general', 'passive')) : (I.real(sum('base')) + I.real(sum('flat') + mod('flat', 'passive') + sum('own'), 'own')) / (1 + mod('general', 'passive')) * x),
    table() { const L = []; for (const n in G.rateSources) L.push({ what: n, on: 'passive', stack: kind[n], now: val(n, G.rateSources[n]) }); for (const n in mods) L.push({ what: n, on: mods[n].on, stack: mods[n].stack, now: val(n, mods[n].fn) }); console.table(L); return L; },
  };
  G.totalRate = () => I.real(sum('base')) + I.real(sum('flat') + mod('flat', 'passive') + sum('own'), 'own') + sum('story');
  // the plain sum with nothing on it. The ending is tuned on it (js/scenes/ending.js)
  G.totalRateBase = () => sum('base') + sum('flat');

  // ---------------------------------------------------------------- what the player is told
  // Owner, 2026-12-29: "if you orig would get 100 and some mult brings it to 150, it should say 150"; whole numbers, never decimals. Any text that
  // gives fireflies a second prints G.rateText(n, kind): n is the source's own number, and out comes what really arrives. What would round to
  // nothing is 'less than 1'. G.rateFF: with the word, '1 firefly', '17 more fireflies'.
  G.rateNum = (n) => (n > 0 && n < 0.5 ? 'less than 1' : G.fmt(Math.round(n)));
  G.rateText = (n, k) => G.rateNum(I.real(n, k));
  G.knobPct = (k) => +(KNOB[k] * 100).toFixed(2) + '%';   // a knob as text, '0.75%': texts print this, never a typed number
  const word = (t) => (t === '1' || t === 'less than 1' ? 'firefly' : 'fireflies');
  G.rateFF = (n, more, k) => { const t = G.rateText(n, k); return t + (more ? ' more ' : ' ') + word(t); };
  G.rateMore = (stack, x) => { const t = G.rateNum(I.another(stack, x)); return '+' + t + ' ' + word(t) + ' a second'; };   // what another 5% brings
  // comes in by itself but is paid somewhere else (what Ida sells for the works): counted in the total by the jar
  const sidelines = []; G.addSideline = (fn) => sidelines.push(fn);
  G.shownRate = () => sidelines.reduce((a, f) => a + (f() || 0), G.totalRate());
})();
