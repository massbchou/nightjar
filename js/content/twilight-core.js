// The twilight wood's code, as plain functions (docs/wiki/43-twilight-wood.md "The wood: the code"). No world, no G:
// the game (js/content/twilight-wood.js) and the model (tools/twilight-model.js) both run these.
// Sides are 'n' 'e' 's' 'w'. You go into the wood from the back gate walking north, so the first clearing's back side
// is 's'. Leaving by a side lands you at the opposite side of the next clearing, which is that clearing's back side.
// Leaving by the back side takes you out. Any CODE_LEN steps that aren't a place's code take you out too.
(function (root) {
  const T = root.TWILIGHT_TUNING;
  const SIDES = ['n', 'e', 's', 'w'];
  const OPP = { n: 's', s: 'n', e: 'w', w: 'e' };
  const NAME = { n: 'north', e: 'east', s: 'south', w: 'west' };
  const ENTRY_BACK = 's';
  // mulberry32: a small seeded PRNG, so a save's codes come from its saved seed alone
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // every valid walk of n steps from the gate: no step leaves by the back side of the clearing it's in
  function walks(n) {
    const out = [];
    const go = (path, back) => {
      if (path.length === n) { out.push(path.slice()); return; }
      for (const s of SIDES) if (s !== back) { path.push(s); go(path, OPP[s]); path.pop(); }
    };
    go([], ENTRY_BACK);
    return out;
  }
  const ALL = walks(T.CODE_LEN);   // 81 for 4 steps (3 choices each)
  // the save's codes: every walk, shuffled by the seed (Fisher-Yates); place k gets the k-th. Adding a place to the end
  // of T.PLACES never changes an earlier place's code.
  function codes(seed) {
    const r = rng(seed), list = ALL.map((p) => p.slice());
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = list[i]; list[i] = list[j]; list[j] = t; }
    const out = {};
    // the roost keeps the first walk, whatever it is (saves have it already); every later place takes the next walk that
    // isn't a square, so a square always brings you back where you began (docs/wiki/44 "The blue plate")
    let k = 1; T.PLACES.forEach((pl, i) => { if (!i) out[pl] = list[0]; else { while (isSquare(list[k])) k++; out[pl] = list[k++]; } });
    return out;
  }
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  // one step: leave the clearing you're in (whose back side is `back`, with `path` walked so far) by `side`
  function step(seed, path, back, side) {
    if (side === back) return { to: 'out', why: 'back' };
    const p = path.concat([side]);
    const c = codes(seed);
    for (const pl of T.PLACES) if (same(c[pl], p)) return { to: pl, path: p };
    if (p.length >= T.CODE_LEN) return { to: 'out', why: 'lost', path: p };
    return { to: 'wood', path: p, back: OPP[side] };
  }
  // a square: a whole walk that ends where it began (its steps cancel out). Six of the 81 are.
  const isSquare = (p) => p.length === T.CODE_LEN && p.filter((s) => s === 'n').length === p.filter((s) => s === 's').length && p.filter((s) => s === 'e').length === p.filter((s) => s === 'w').length;
  // the punt: which reachable place a failed code comes out at, or null. `roll` and `pick` are 0..1; a place not yet
  // found (`found(place)`) comes first. late: the naga is dead; then an unfound place that can only be found by getting
  // lost (`only(place)`, RL.place's `lost: true`) comes before all the others.
  function punt(roll, pick, found, late, only) {
    const fresh = T.REACHABLE.filter((p) => !found(p));
    if (!(roll < (late && fresh.length ? T.PUNT_LATE : T.PUNT))) return null;
    const best = fresh.filter((p) => (late ? !!only && only(p) : T.FIRST.includes(p))), from = best.length ? best : fresh.length ? fresh : T.REACHABLE;
    return from[Math.min(from.length - 1, Math.floor(pick * from.length))];
  }
  // the clearing after `cur` (never the same one twice running)
  function nextWood(cur) { const W = T.WOODS, i = W.indexOf(cur); return W[(i + 1) % W.length]; }
  const words = (p) => p.map((s) => NAME[s]).join(', ');
  // The raven's stone (docs/wiki/43 "The raven's stone"): a guess is a whole walk of CODE_LEN clearings that came out
  // lost. Scored as in mastermind: `right` turnings in their place, `near` turnings in the code but in another place
  // (each turning of the code counted once).
  function score(code, guess) {
    let right = 0; const cc = {}, gc = {};
    for (let i = 0; i < code.length; i++) {
      if (code[i] === guess[i]) right++;
      else { cc[code[i]] = (cc[code[i]] || 0) + 1; gc[guess[i]] = (gc[guess[i]] || 0) + 1; }
    }
    let near = 0; for (const k in gc) near += Math.min(gc[k], cc[k] || 0);
    return { right, near };
  }
  // the walks still possible after these scored guesses ([{ guess, right, near }])
  function consistent(tries) { return ALL.filter((c) => tries.every((t) => { const r = score(c, t.guess); return r.right === t.right && r.near === t.near; })); }
  root.TWILIGHT_CORE = { SIDES, OPP, NAME, ENTRY_BACK, rng, walks, ALL, codes, step, nextWood, words, score, consistent, isSquare, punt };
})(typeof window !== 'undefined' ? window : globalThis);
