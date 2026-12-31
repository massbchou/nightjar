// The new lantern works: the rules, with no drawing and no G (docs/wiki/55-works-revamp.md). The game (hall.js, trade.js,
// dark.js) and tools/works-hall-model.js both run this file. Numbers: works-hall-tuning.js.
// State h (G.state.hall): { v, seed, pillars, bays, tiles: { 'c,r': machine }, held, goods, posts, orders, away, keep, ... }
//   machine: { t: 'bed'|'hive'|'bench'|'chest'|'pipe', lv, form?, load?, paid }
// Actions take inv { ff } (a copy of the jar) and return { ok, why? }. Time always moves in whole seconds inside H.step, so
// sixty steps of 1 s, one of 60 s and a night away give the same result.
(function (root) {
  const T = root.HALL_TUNING, H = {};
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const id = (c, r) => c + ',' + r, cr = (i) => i.split(',').map(Number);
  H.id = id; H.cr = cr; H.MACHINES = ['bed', 'hive', 'bench', 'pot', 'glazier', 'forge', 'fitter', 'cup', 'sil', 'chest'];
  H.GOODS = ['caps', 'giant', 'wax', 'fine', 'sand', 'brass', 'coal', 'glass', 'ore', 'iron', 'night'];
  const MAKES = new Set(['bed', 'hive', 'bench', 'pot', 'glazier', 'forge', 'fitter', 'cup', 'sil']), makes = (t) => MAKES.has(t.t);   // everything else on the floor only stands there
  H.makes = makes;
  const GLOWS = new Set(['bench', 'pot', 'glazier', 'forge', 'fitter']), nightly = (t) => t.t === 'cup' || t.t === 'sil';   // nightly: gas and heat are nothing to them
  H.STOCK = { pipe: 'pipes', queen: 'queens', moon: 'moons' };   // things you're given and lay for nothing: how many you own, in h
  const no = (why) => ({ ok: false, why });
  function rng(a) { a = a >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------------------------------------------------------------- the floor
  H.bayOf = (c, r) => (r < 3 ? (c < 5 ? 'a' : 'b') : (c < 5 ? 'c' : 'd'));
  const ALL = []; for (let r = 0; r < T.ROWS; r++) for (let c = 0; c < T.COLS; c++) ALL.push(id(c, r));
  H.ALL = ALL;
  // tiles that touch by a side. The corridor between rows 2 and 3 keeps the upper and lower bays apart
  const NB = {};
  for (const i of ALL) { const [c, r] = cr(i); NB[i] = DIRS.map(([x, y]) => [c + x, r + y]).filter(([x, y]) => x >= 0 && y >= 0 && x < T.COLS && y < T.ROWS && !(x === c && ((r === 2 && y === 3) || (r === 3 && y === 2)))).map(([x, y]) => id(x, y)); }
  H.nb = (i) => NB[i];
  H.fresh = (seed) => {
    const R = rng(seed || 1), pillars = [];
    for (const b of ['a', 'b', 'c', 'd']) {
      const own = ALL.filter((i) => H.bayOf(...cr(i)) === b && !T.OUTLETS.includes(i));
      let n = 0;
      while (n < T.PILLARS) { const i = own[Math.floor(R() * own.length)]; if (pillars.includes(i) || NB[i].some((j) => pillars.includes(j))) continue; pillars.push(i); n++; }
    }
    return {
      v: 1, seed: seed || 1, pillars, bays: { a: true }, tiles: {}, held: null,
      goods: { caps: 0, giant: 0, wax: 0, fine: 0, sand: 0, brass: 0, coal: 0, glass: 0, ore: 0, iron: 0, night: 0 }, light: T.START.light, keep: 'next',
      posts: {}, orders: {}, sentAway: [], pell: false, off: false, recipes: {}, pipes: T.START.pipes, queens: 0, square: 0, caller: null, calls: 0, sights: 0, callAt: 0, lamps: T.START.lamps,
      rate: { made: 0, sold: 0 }, best: 0, total: { made: 0, sold: 0, ff: 0, burned: 0 }, secs: 0, moves: [],
    };
  };
  H.lit = (h, i) => !!h.bays[H.bayOf(...cr(i))];
  H.pillar = (h, i) => h.pillars.includes(i);
  H.usable = (h, i) => NB[i] !== undefined && H.lit(h, i) && !H.pillar(h, i);
  H.tile = (h, i) => h.tiles[i] || null;
  H.count = (h, t) => { let n = 0; for (const i in h.tiles) if (h.tiles[i].t === t) n++; if (h.held && h.held.t === t) n++; return n; };
  H.machines = (h) => H.count(h, 'bed') + H.count(h, 'hive') + H.count(h, 'bench') + H.count(h, 'pot') + H.count(h, 'glazier') + H.count(h, 'forge') + H.count(h, 'fitter') + H.count(h, 'cup') + H.count(h, 'sil');

  // ---------------------------------------------------------------- what stands beside what
  H.power = (lv) => lv * Math.pow(2, T.MARKS.filter((m) => lv >= m).length);
  // pipes joined to the outlet, as a set of tile ids
  H.piped = (h) => {
    const on = new Set(), q = [];
    for (const o of T.OUTLETS) if (h.tiles[o] && h.tiles[o].t === 'pipe') { on.add(o); q.push(o); }
    while (q.length) for (const j of NB[q.pop()]) if (!on.has(j) && h.tiles[j] && h.tiles[j].t === 'pipe') { on.add(j); q.push(j); }
    return gasOn(h, on);
  };
  // gas: a post that sends it sends enough for so many machines. Whatever stands beside joined pipe takes a share (a safety
  // fitter takes none); past that all of them get less (`press`, 0 to 1). `ends`: which forge has which open end of the pipe,
  // one to an end. An end is a joined length with one other beside it (the cap in the wall counts as one)
  const casting = (h) => !!(h.posts.e2 && h.posts.e2.on && !(h.posts.e2.warm > 0));
  H.gas = (h) => T.GAS.room * (h.gasRooms || 0) + (h.gulpGas ? T.GAS.gulp : 0) + (casting(h) ? T.GAS.cast : 0);
  // lengths of pipe behind an end: back along its own branch to the nearest fork, or to the cap
  const runOf = (on, e) => { let n = 1, a = e, was = null; for (;;) { const next = NB[a].filter((x) => on.has(x) && x !== was); if (next.length !== 1 || (a !== e && T.OUTLETS.includes(a))) return n; const b = next[0]; if (NB[b].filter((x) => on.has(x)).length + (T.OUTLETS.includes(b) ? 1 : 0) > 2) return n; n++; was = a; a = b; } };
  const gasOn = (h, on) => {
    on.users = 0; on.press = 1; on.ends = {}; on.run = {}; if (!on.size) return on; const taken = new Set();
    for (const i of ALL) { const t = h.tiles[i]; if (!t || !makes(t) || nightly(t) || !NB[i].some((j) => on.has(j))) continue; if (!(t.t === 'fitter' && t.form === 'covered')) on.users++;
      if (t.t === 'forge') { const e = NB[i].find((j) => on.has(j) && !taken.has(j) && NB[j].filter((x) => on.has(x)).length + (T.OUTLETS.includes(j) ? 1 : 0) <= 1); if (e) { taken.add(e); on.ends[i] = e; on.run[i] = runOf(on, e); } } }
    if (h.three) on.press = on.users ? Math.min(1, H.gas(h) / on.users) : 1; return on;
  };
  // the squares the queen can see (she hurries on whatever stands there with no other machine beside it): along her row and column, up to a pillar or a dark bay
  H.queenSees = (h) => {
    const on = new Set(); H.rivals = false; for (const q in h.tiles) if (h.tiles[q].t === 'queen') for (const [x, y] of DIRS) { let [c, r] = cr(q); for (;;) { c += x; r += y; const i = id(c, r); if (!NB[i] || !H.usable(h, i)) break; on.add(i); } }
    if ([...on].some((i) => h.tiles[i] && h.tiles[i].t === 'queen')) { H.rivals = true; on.clear(); }   // two queens in sight of each other do nothing but glare
    return on;
  };
  // squares a pot heats: the ones beside it, and for a big fire the next ones in a straight line too
  H.hot = (h) => {
    const on = new Map(), add = (i, d) => { if (NB[i] && !(on.get(i) <= d)) on.set(i, d); };
    for (const i in h.tiles) { const t = h.tiles[i]; if (t.t !== 'pot') continue; for (const j of NB[i]) add(j, 1); if (t.form === 'big') for (const j of NB[i]) { const [a, b] = cr(i), [c, r] = cr(j); if (NB[j].includes(id(2 * c - a, 2 * r - b))) add(id(2 * c - a, 2 * r - b), 1); } }
    return on;
  };
  // the dark: which squares no light reaches, and how they join up. at: { square: number of its dark }, size: [squares in each, the
  // small moon counted], cups: [has it a cupboard in it]. A joined pipe lights its own square only
  H.darks = (h, piped) => {
    const P = piped || H.piped(h), lit = new Set(), D = { at: {}, size: [], cups: [] };
    for (const i in h.tiles) { const t = h.tiles[i]; if (GLOWS.has(t.t)) { lit.add(i); for (const j of NB[i]) lit.add(j); } else if (P.has(i)) lit.add(i); }
    for (const i in h.tiles) if (h.tiles[i].form === 'curtain') for (const j of NB[i].concat(i)) if (!(h.tiles[j] && GLOWS.has(h.tiles[j].t)) && !P.has(j)) lit.delete(j);
    for (const i of ALL) {
      if (lit.has(i) || D.at[i] !== undefined || !H.usable(h, i)) continue; const n = D.size.length, q = [i]; D.size.push(0); D.cups.push(false); D.at[i] = n;
      while (q.length) { const a = q.pop(), t = h.tiles[a]; D.size[n] += t && t.t === 'moon' ? 1 + T.DARK.moon : 1; if (t && t.t === 'cup') D.cups[n] = true; for (const b of NB[a]) if (!lit.has(b) && D.at[b] === undefined && H.usable(h, b)) { D.at[b] = n; q.push(b); } }
    }
    return D;
  };
  // how many squares of dark a silverer on square i has beside it (the biggest dark with a cupboard in it), or 0
  H.edge = (h, i, D) => (D.at[i] !== undefined ? 0 : NB[i].reduce((n, j) => (D.at[j] !== undefined && D.cups[D.at[j]] ? Math.max(n, D.size[D.at[j]]) : n), 0));
  // Two of a kind that have become different things help each other (LIKE.pair): two forges, each at an end of the pipe; two fitters side by side; two
  // cupboards in the same dark; two silverers on the edge of the same dark. It's worth something to what each makes, not to how fast, so a second
  // machine is worth having even when the first could do all the work (docs/wiki/75-works-goals.md)
  const edgeOf = (h, i, D) => (D.at[i] !== undefined ? -1 : NB[i].reduce((n, j) => (D.at[j] !== undefined && D.cups[D.at[j]] && (n < 0 || D.size[D.at[j]] > D.size[n]) ? D.at[j] : n), -1));
  // the partner has to be working too: `gas` is whether a fitter could work on square j
  H.pairOf = (h, i, t, P, D, HT) => {
    if (!PAIRED.has(t.t) || !t.form) return null; const gas = (u, j) => (u.form === 'covered' || (P.press > 0 && NB[j].some((x) => P.has(x)))) && !(HT || (HT = H.hot(h))).has(j);
    if (t.t === 'forge' ? !(P.press > 0) : t.t === 'fitter' && !gas(t, i)) return null; const at = t.t === 'cup' ? D.at[i] : t.t === 'sil' ? edgeOf(h, i, D) : 0; if (at === undefined || at < 0) return null;
    const L = t.t === 'fitter' ? NB[i] : Object.keys(h.tiles);
    return L.find((j) => { const u = h.tiles[j]; if (!u || u === t || j === i || u.t !== t.t || !u.form || u.form === t.form) return false; return t.t === 'forge' ? !!P.ends[j] : t.t === 'fitter' ? gas(u, j) : t.t === 'cup' ? D.at[j] === at : edgeOf(h, j, D) === at; }) || null;
  };
  const PAIRED = new Set(['forge', 'fitter', 'cup', 'sil']);
  // how much a machine t would make on tile i, as a multiplier, with the reasons. `stop` when it can't work there
  H.fit = (h, i, t, piped, queen, heat, darks) => {
    const why = []; let m = 1, stop = null;
    const near = NB[i].map((j) => ({ j, u: h.tiles[j] && h.tiles[j] !== t ? h.tiles[j] : null }));
    const n = (f) => near.filter(f).length;
    const add = (k, v) => { if (v) { m += v; why.push([k, v]); } };
    if (t.t === 'bed') {
      add('hive', T.LIKE.bedHive * n((x) => x.u && x.u.t === 'hive'));
      add('carpet', T.LIKE.carpet * n((x) => x.u && x.u.t === 'bed' && x.u.form === 'carpet'));
      if (t.form === 'giant' && !n((x) => !x.u && H.usable(h, x.j))) stop = 'space';
      if (n((x) => x.u && x.u.form === 'hammer')) stop = 'shake';
    } else if (t.t === 'hive') {
      const others = n((x) => x.u && x.u.t === 'hive');
      if (t.form === 'gourd') { add('gourd', T.LIKE.gourd); if (others) stop = 'crowd'; } else add('hives', T.LIKE.hiveHive * others);
      if (n((x) => x.u && x.u.form === 'hammer')) stop = 'shake';
    }
    else if (t.t === 'bench') add('pillar', T.LIKE.benchPillar * n((x) => H.pillar(h, x.j)));
    else if (t.t === 'pot') add('pots', T.LIKE.potPot * n((x) => x.u && x.u.t === 'pot'));
    // heat: a bed grows more in it, wax melts in it (hives and benches stop), and lamps crack in it, but cool best one square further out
    if (nightly(t)) { const D = darks || H.darks(h, piped); if (t.t === 'cup') { if (D.at[i] === undefined) stop = 'lit'; } else if (!H.edge(h, i, D)) stop = D.at[i] !== undefined ? 'dark' : 'edge'; }
    else if (t.t !== 'pot' && t.t !== 'forge') { const H1 = heat || H.hot(h), here = H1.has(i); if (here) { if (t.t === 'bed') add('warm', T.LIKE.warm); else if (makes(t)) stop = 'heat'; } else if (t.t === 'glazier' && NB[i].some((j) => H1.has(j))) add('cool', T.LIKE.cool); }
    // coloured lamps want company: glaziers beside them that make another kind
    if (t.t === 'glazier' && t.form === 'colour') add('colour', T.LIKE.colour * n((x) => x.u && x.u.t === 'glazier' && x.u.form !== 'colour'));
    const seen = makes(t) && (queen || H.queenSees(h)).has(i), alone = !near.some((x) => x.u && makes(x.u));
    if (seen && alone) { m *= 1 + T.LIKE.queen; why.push(['queen', T.LIKE.queen]); }
    if (makes(t) && !nightly(t)) {
      const P = piped || H.piped(h), on = near.some((x) => P.has(x.j));
      if (t.t === 'forge') { if (!P.ends[i]) stop = stop || 'end'; else m *= P.press; }   // a forge and a fitter need gas to work at all, so they get what there is and no more
      else if (t.t === 'fitter') { if (t.form !== 'covered') { if (!on) stop = stop || 'pipe'; else m *= P.press; } }
      else if (on) { const v = T.LIKE.pipe * P.press; m *= 1 + v; why.push(['pipe', v]); }
    }
    let pair = 1; if (!stop && PAIRED.has(t.t)) { const P = piped || H.piped(h); if (H.pairOf(h, i, t, P, nightly(t) ? darks || H.darks(h, P) : null, heat)) { pair += T.LIKE.pair; why.push(['pair', T.LIKE.pair]); } }
    return { m: stop ? 0 : m, why, stop, seen, alone, pair };
  };
  // section 5: the evening round (h.walk, once Oswin's board is hung; docs/wiki/72-works-twilight.md). The beetles walk every empty lit square
  // they can get to from the walkway, and call on each kind of machine that's working beside their way, once each. Every kind called on makes
  // all the works' light worth ROUND.per more. on: the squares they can reach; calls: { kind: a machine called on }; n: how many kinds
  // The wood's half adds two things. h.hooks: how many hooks are filled in the far workshop. While there are any, the round also calls on a
  // second machine of each kind beside the way, and that's worth ROUND.first, and ROUND.hook more for every hook after the first (H.second). So two of everything is worth having, and
  // more so with every place finished in the realm. h.along: lamps lit along the road the round takes, out past the ring (works-farshop.js counts
  // them). Each adds ROUND.lamp. again: { kind: the second machine called on }
  H.KINDS = ['bed', 'hive', 'bench', 'pot', 'glazier', 'forge', 'fitter', 'cup', 'sil'];
  H.round = (h, plan) => {
    const p = plan || H.plan(h), open = (i) => H.usable(h, i) && !h.tiles[i] && p.dark.at[i] === undefined, on = new Map(), q = [], calls = {};
    for (let c = 0; c < T.COLS; c++) for (const r of [2, 3]) if (open(id(c, r))) { on.set(id(c, r), null); q.push(id(c, r)); }
    for (let k = 0; k < q.length; k++) for (const j of NB[q[k]]) if (!on.has(j) && open(j)) { on.set(j, q[k]); q.push(j); }   // on: each square, and the one it's reached from (null: the walkway)
    const again = {};
    for (const i of q) for (const j of NB[i]) { const t = h.tiles[j]; if (!t || !makes(t) || !p.tiles[j] || p.tiles[j].f.stop) continue; if (!calls[t.t]) calls[t.t] = { from: i, at: j }; else if (h.hooks && calls[t.t].at !== j && !again[t.t]) again[t.t] = { from: i, at: j }; }
    return { on, calls, again, n: Object.keys(calls).length, twice: Object.keys(again).length };
  };
  // beside an empty square nobody will walk on because it's dark, and on no other
  H.darkOnly = (h, i, p) => { const D = (p || H.plan(h)).dark; return NB[i].some((j) => H.usable(h, j) && !h.tiles[j] && D.at[j] !== undefined); };
  H.roundWorth = (r, h) => 1 + T.ROUND.per * r.n + H.second(h) * r.twice + T.ROUND.lamp * (h.along || 0);
  H.second = (h, n) => { const k = n == null ? h.hooks || 0 : n; return k ? T.ROUND.first + T.ROUND.hook * (k - 1) : 0; };
  H.cap = (h) => { let n = T.SHELF; for (const i in h.tiles) if (h.tiles[i].t === 'chest') n += T.CHEST.room * H.power(h.tiles[i].lv); return n; };
  // what every machine can make a minute with everything it needs (the plan of the floor, before shortages)
  H.plan = (h) => {
    const blow = H.blowing(h) ? T.BLOW.x : 1, P = H.piped(h), Q = H.queenSees(h), HT = H.hot(h), DK = H.darks(h, P), p = { dark: DK, night: 0, sils: [], caps: 0, giant: 0, eats: 0, benches: [], glass: 0, coal: 0, glaziers: [], iron: 0, forges: [], fitters: [], tiles: {}, cap: H.cap(h) };
    for (const i in h.tiles) {
      const t = h.tiles[i]; if (!makes(t)) continue;
      const f = H.fit(h, i, t, P, Q, HT, DK), k = H.power(t.lv) * f.m * blow, q = { f, k };
      if (t.t === 'bed') { q.out = T.BED.caps * k / (t.form === 'giant' ? T.BED.giantDiv : 1); p[t.form === 'giant' ? 'giant' : 'caps'] += q.out; }
      else if (t.t === 'hive') { q.eats = T.HIVE.eats * k; p.eats += q.eats; }
      else if (t.t === 'pot') { const F = T.POT[t.form] || { out: 1, coal: T.POT.coal }; q.out = T.POT.glass * k * F.out; q.per = F.coal * (NB[i].some((j) => P.has(j)) && h.three ? 1 - P.press : 1); q.coal = q.out * q.per; q.t = t; p.glass += q.out; p.coal += q.coal; }
      else if (t.t === 'glazier') { q.out = T.GLAZIER.lamps * k; q.t = t; p.glaziers.push(q); }
      else if (t.t === 'forge') { const F = T.FORGE[t.form] || { out: 1, coal: T.FORGE.coal }; q.out = T.FORGE.iron * k * F.out; q.coalPer = F.coal; q.each = (1 + T.LIKE.run * ((P.run[i] || 1) - 1)) * f.pair; p.iron += q.out * q.each; p.forges.push(q); }
      else if (t.t === 'cup') { q.out = T.CUP.night * k * ((T.CUP[t.form] || {}).out || 1) * f.pair; p.night += q.out; }
      else if (t.t === 'sil') { const F = T.SIL[t.form || 'plain']; q.out = T.SIL.lamps * k; q.dark = H.edge(h, i, DK); q.each = (1 + T.DARK.per * q.dark) * F.x * f.pair; q.per = F.night; p.sils.push(q); }
      else if (t.t === 'fitter') { q.out = T.FITTER.lamps * k * ((T.FITTER[t.form] || {}).out || 1); q.t = t; p.fitters.push(q); }
      else { q.out = T.BENCH.candles * k * (t.form === 'quick' ? T.BENCH.quick : 1); q.t = t; p.benches.push(q); }
      p.tiles[i] = q;
    }
    p.x = 1; if (h.walk) { p.round = H.round(h, p); p.x = H.roundWorth(p.round, h); }
    return p;
  };

  // who gets the wax, best use first, so a better bench never takes wax from one that makes more of it: [good, light for one,
  // which benches, does it use sand]. Moulds get the plain wax they have sand for; everybody else follows
  const isMould = (b) => b.t.form === 'mould', isPlain = (b) => !isMould(b);
  const USES = [['fine', T.BENCH.fineLight, isPlain], ['wax', T.BENCH.mould, isMould, true], ['wax', 1, isPlain], ['wax', 1, isMould]];
  // give goods {fine, wax, sand} out to benches [{t, n: how many it can still do}]; returns the light made
  const share = (benches, g) => {
    let light = 0;
    for (const [k, worth, who, sandy] of USES) for (const b of benches) {
      if (!who(b)) continue; const x = Math.min(b.n, g[k], sandy ? g.sand : Infinity); if (!(x > 0)) continue;
      b.n -= x; g[k] -= x; if (sandy) g.sand -= x; light += x * worth;
    }
    return light;
  };
  // the works with its beds, hives and benches turned up or down by these factors and `x` of the hives' appetite given to giant caps
  const settleAt = (p, sand, bed, hive, bench, x) => {
    const eats = p.eats * hive, D = T.BED.giantDiv, fine = Math.min(p.giant * bed, x / D);
    let caps = Math.min(p.caps * bed, eats - fine * D); const more = Math.min(p.giant * bed - fine, Math.max(0, eats - fine * D - caps) / D);
    const g = { fine: fine + more, sand, wax: caps * T.HIVE.wax / T.HIVE.eats }, L = p.benches.map((b) => ({ t: b.t, n: b.out * bench })), light = share(L, g);
    return { light, idle: L.reduce((n, b) => n + b.n, 0), g, x };
  };
  // when the hives can't eat everything they eat whatever makes the most light, so a bed that grows more doesn't lower it.
  // light(x) is straight pieces with flat ones among them, so: the best of 24 even steps, then thirds either side of it
  const settle = (p, sand, bed, hive, bench) => {
    const most = Math.min(p.giant * bed * T.BED.giantDiv, p.eats * hive); if (!(most > 0) || p.caps * bed + p.giant * bed * T.BED.giantDiv <= p.eats * hive) return settleAt(p, sand, bed, hive, bench, most);
    const at = (x) => settleAt(p, sand, bed, hive, bench, x), N = 24; let top = at(0); for (let n = 1; n <= N; n++) { const r = at(most * n / N); if (r.light > top.light) top = r; }
    let a = Math.max(0, top.x - most / N), b = Math.min(most, top.x + most / N); for (let n = 0; n < 10; n++) { const m = a + (b - a) / 3, k = b - (b - a) / 3; if (at(m).light < at(k).light) a = m; else b = k; }
    const r = at((a + b) / 2); return r.light > top.light ? r : top;
  };
  // put new candles behind glass: glaziers [{k: plain|storm|fairy, n: lamps they can still do}]. Returns { light added, glass used }.
  // Whichever kind makes the most of what's short goes first
  const glaze = (L, glass, light) => {
    const go = (order) => { let g = glass, c = light, up = 0, worth = 0; for (const k of order) { const d = T.GLAZIER[k]; for (const x of L) { if (x.k !== k) continue; const n = Math.min(x.n, g / d.glass, c / d.candles); if (n > 0) { g -= n * d.glass; c -= n * d.candles; up += n * (d.light - d.candles); worth += n * d.light; } } } return { light: up, glass: glass - g, worth }; };
    const a = go(['fairy', 'colour', 'storm', 'plain']), b = go(['storm', 'colour', 'plain', 'fairy']); return b.light > a.light ? b : a;
  };
  // finished lamps into gas lamps: fitters [{k, n: gas lamps they can still do}], iron, and the light of the lamps made. Returns { light added, iron used }
  const ORDERS6 = [['street', 'plain', 'covered'], ['plain', 'covered', 'street'], ['street', 'covered', 'plain'], ['plain', 'street', 'covered'], ['covered', 'street', 'plain'], ['covered', 'plain', 'street']];
  const fitUp = (L, iron, worth) => {
    const go = (order) => { let g = iron, w = worth, up = 0, did = 0; for (const k of order) { const d = T.FITTER[k]; for (const x of L) { if (x.k !== k) continue; const n = Math.min(x.n, g / d.iron, w / T.FITTER.takes); if (n > 0) { g -= n * d.iron; w -= n * T.FITTER.takes; up += n * T.FITTER.takes * (d.x * x.pair - 1); did += n * T.FITTER.takes * d.x * x.pair; } } } return { light: up, iron: iron - g, worth: did }; };
    let best = null; for (const o of ORDERS6) { const r = go(o); if (!best || r.light > best.light + 1e-9) best = r; } return best || go(['plain']);   // whichever goes first at the iron and the lamps, so a level can't lose light
  };
  H.fitUp = fitUp;   // for the tests
  // night behind gas lamps: silverers (from the plan; f: how much of a minute), night, and the light of the gas lamps made. The ones on
  // the biggest dark go first. Returns { light added, night used }
  // the brightest lamps first, or the most light out of each night, whichever makes more: when nights are short, one that takes four times as many can lose light
  const BRIGHT = (a, b) => b.each - a.each || a.per - b.per, THRIFTY = (a, b) => (b.each - 1) / b.per - (a.each - 1) / a.per || BRIGHT(a, b);
  const silver = (p, f, night, worth) => { let best = null; for (const by of p.sils.length > 1 ? [BRIGHT, THRIFTY] : [BRIGHT]) { let g = night, w = worth, up = 0; for (const q of p.sils.slice().sort(by)) { const n = Math.min(q.out * f, g / q.per, w / T.SIL.takes); if (n > 0) { g -= n * q.per; w -= n * T.SIL.takes; up += n * T.SIL.takes * (q.each - 1); } } if (!best || up > best.light + 1e-9) best = { light: up, night: night - g }; } return best || { light: 0, night: 0 }; };
  H.silver = silver;   // for the tests
  const fits = (p, f) => p.fitters.map((x) => ({ k: x.t.form || 'plain', n: x.out * f, pair: x.f.pair })).sort((a, b) => b.pair - a.pair);
  // iron the forges can make from this much ore and charcoal. `out` is what a forge can melt, `each` the iron it gets out of one ore,
  // which grows with the pipe behind it; the ones that get most out of it have first call
  const byForge = (a, b) => b.each - a.each || a.coalPer - b.coalPer;
  const smelt = (p, f, ore, coal) => { let made = 0, o = ore, c = coal; for (const q of p.forges.slice().sort(byForge)) { const n = Math.min(q.out * f, o / T.FORGE.ore, q.coalPer ? c / q.coalPer : Infinity); if (n > 0) { made += n * q.each; o -= n * T.FORGE.ore; c -= n * q.coalPer; } } return { iron: made, ore: ore - o, coal: coal - c }; };
  const pots = (p) => Object.values(p.tiles).filter((q) => q.per !== undefined && q.out > 0).sort((a, b) => a.per - b.per);
  const kinds = (p, f) => p.glaziers.map((x) => ({ k: x.t.form || 'plain', n: x.out * f }));
  // the whole works, glass and all, a minute. Pots take what sand they need before the moulds do
  const whole = (p, ...a) => { const r = made0(p, ...a); r.light *= p.x; return r; };   // p.x: what the round adds, to everything
  const made0 = (p, sand, coal, bed, hive, bench, pot = 1, glazier = 1, ore = 0, forge = 1, fitter = 1, night = 0, sil = 1) => {
    if (!p.glaziers.length || !p.glass) return Object.assign(settle(p, sand, bed, hive, bench), { lamps: 0, glass: 0 });
    const own = p.fitters.length ? Math.min(coal / 2, p.forges.reduce((n, q) => n + q.out * forge * q.coalPer, 0)) : 0;   // the forges have first call on half the charcoal
    const L = kinds(p, glazier); let out = 0, left = coal - own;   // slow fires get the charcoal first: they make most of it
    for (const q of pots(p)) { const n = Math.min(q.out * pot, q.per > 0 ? left / q.per : Infinity); out += n; left -= n * q.per; }
    const most = Math.min(sand / T.POT.sand, out); let use = Math.min(most, L.reduce((n, x) => n + x.n * T.GLAZIER[x.k].glass, 0)), r = null, z = null;
    for (let n = 0; n < 3; n++) { r = settle(p, sand - use * T.POT.sand, bed, hive, bench); z = glaze(L, use, r.light); if (z.glass > use - 1e-6) break; use = z.glass; }
    const m = p.fitters.length ? smelt(p, forge, ore, left + own) : { iron: 0 }, y = p.fitters.length ? fitUp(fits(p, fitter), m.iron, z.worth) : { light: 0, iron: 0, worth: 0 }, v = p.sils.length ? silver(p, sil, night, y.worth) : { light: 0, night: 0 };
    return { light: r.light + z.light + y.light + v.light, silver: v.light, night: v.night, worth: y.worth, idle: r.idle, g: r.g, x: r.x, lamps: z.light, glass: z.glass, most, gasLamps: y.light, iron: y.iron, smelt: m.iron };
  };
  const nightRate = (h) => Object.keys(h.posts).reduce((n, k) => n + (h.posts[k].on && T.POSTS[k].good === 'night' ? H.postSends(h, k) : 0), 0);
  const oreRate = (h) => Object.keys(h.posts).reduce((n, k) => n + (h.posts[k].on && T.POSTS[k].good === 'ore' ? H.postSends(h, k) : 0), 0);
  const coalRate = (h) => Object.keys(h.posts).reduce((n, k) => n + (h.posts[k].on && T.POSTS[k].good === 'coal' ? H.postSends(h, k) : 0), 0);
  const sandRate = (h) => Object.keys(h.posts).reduce((n, k) => n + (h.posts[k].on && T.POSTS[k].good === 'sand' ? H.postSends(h, k) : 0), 0);
  // the machines beside square i that would stop if t stood there
  H.stops = (h, i, t) => {
    const k = Object.assign({}, h, { tiles: Object.assign({}, h.tiles, { [i]: t }) });
    const near = t.t === 'pot' || GLOWS.has(t.t) || t.t === 'pipe' ? ALL.filter((j) => j !== i) : NB[i];   // a big fire's heat reaches further than the squares beside it
    return near.filter((j) => h.tiles[j] && makes(h.tiles[j]) && !H.fit(h, j, h.tiles[j]).stop && H.fit(k, j, h.tiles[j]).stop).map((j) => h.tiles[j]);
  };

  // how many candles Ida leaves on the shelf. 'next': enough for the open order, the next bay, turning a post up (all H.mustKeep)
  // and the dearest next level. While the shelf fills from the first to the second she goes on selling half of what's made
  H.mustKeep = (h) => {
    if (h.keep !== 'next') return h.keep;
    let n = T.KEEP_LEAST; for (const o of T.ORDERS) if (ready(h, o) && !h.sentAway.includes(o.id)) n = Math.max(n, H.need(h, o).light || 0);
    if (!h.bays.b) n = Math.max(n, T.BAYS.b.light); else if (h.bays.c && !h.bays.d && h.best > T.BAYS.d.light / 4) n = Math.max(n, T.BAYS.d.light);   // the last bay once it's within a few minutes' reach
    for (const k in T.POSTS) if (H.canTurn(h, k)) n = Math.max(n, H.toTurn(k, h));
    if (h.caller) n = Math.max(n, h.caller.light);
    return n;
  };
  H.keepOf = (h) => {
    if (h.keep !== 'next') return h.keep;
    let n = H.mustKeep(h);
    for (const t of Object.values(h.tiles).concat(h.held || [])) if (!H.STOCK[t.t]) n = Math.max(n, H.levelCost(t).light || 0);
    return n;
  };
  // what one light fetches. It goes by the most the works has ever made (or makes now, if that's more), never by what's on the shelf, so there's nothing to
  // gain by hoarding or stopping: a bigger works always earns more, and a little less for each candle
  // While Bellows blew it used to sell at the old price, and the pay fell to a third once the best caught up: a blind player thought it was a bug
  H.price = (h, b = Math.max(h.best, h.rate ? h.rate.made : 0)) => T.PRICE * (b <= T.EASY ? 1 : Math.pow(T.EASY / Math.min(b, T.EASY2), T.EASE)) * (b <= T.EASY2 ? 1 : Math.pow(T.EASY2 / (h.three ? Math.min(b, T.EASY3) : b), T.EASE2)) * (h.three && b > T.EASY3 ? Math.pow(T.EASY3 / (h.four ? Math.min(b, T.EASY4) : b), T.EASE3) : 1) * (h.four && b > T.EASY4 ? Math.pow(T.EASY4 / (h.walk ? Math.min(b, T.EASY5) : b), T.EASE4) : 1) * (h.walk && b > T.EASY5 ? Math.pow(T.EASY5 / b, T.EASE5) : 1);
  // lamps on the roof (T.ROOF): h.roof = { n: rows up, at: light put by for the next, on: whether what Ida would sell goes there }
  H.roofOpen = (h) => !!(h.orders || {}).corks; H.roofCost = (h) => T.ROOF.light * Math.pow(T.ROOF.grow, (h.roof || {}).n || 0); H.roofPays = (h) => T.ROOF.ff * ((h.roof || {}).n || 0);
  H.setRoof = (h, on) => { if (!H.roofOpen(h)) return no('order'); h.roof = Object.assign({ n: 0, at: 0 }, h.roof, { on: !!on }); return { ok: true }; };
  // Bellows, fed with charcoal, blows up through the hatch: every machine works T.BLOW.x times as fast until h.blowTill
  H.blowing = (h) => (h.blowTill || 0) > h.secs;
  H.blow = (h) => { if (!h.posts.c3) return no('dark'); if (h.secs < (h.blowNext || 0)) return no('wait'); if (h.goods.coal < T.BLOW.coal) return no('coal'); h.goods.coal -= T.BLOW.coal; h.blowTill = h.secs + T.BLOW.secs; h.blowNext = h.secs + T.BLOW.every; return { ok: true }; };
  // ---------------------------------------------------------------- time
  H.postOn = (h, k) => !!(h.posts[k] && h.posts[k].on);
  H.burning = (h) => Object.keys(h.posts).reduce((n, k) => n + (h.posts[k].on ? H.postLight(h, k) : 0), 0);
  // the pump under the tank: while its post burns, all the others send double
  const pumping = (h) => Object.keys(h.posts).some((k) => T.POSTS[k].pump && h.posts[k].on && !(h.posts[k].warm > 0));
  const blowing = (h) => Object.keys(h.posts).some((k) => T.POSTS[k].bellows && h.posts[k].on && !(h.posts[k].warm > 0));
  const turn = (h, k) => Math.pow(2, (h.posts[k] && h.posts[k].up) || 0);
  H.postLight = (h, k) => T.POSTS[k].light * turn(h, k); H.postSends = (h, k) => (!T.POSTS[k].sends ? 0 : T.POSTS[k].sends * turn(h, k) * (pumping(h) ? 2 : 1) * (T.POSTS[k].good === 'ore' && casting(h) ? 2 : 1) * (T.POSTS[k].branch === 'coal' && blowing(h) ? 2 : 1));
  H.turnPost = (h, k, by) => { const q = h.posts[k], n = q && (q.up || 0) + by; if (!q || !q.won || n < 0 || n > (q.max || 0)) return no('dark'); q.up = n; return { ok: true }; };
  // run whole seconds. Returns what happened: made, sold, ff, burned, got {goods}, short {what: seconds}, dimmed [posts]
  H.step = (h, secs) => {
    if (H.blowing(h) && h.blowTill - h.secs < secs) {   // the blow stops part of the way through: two steps, added up
      const n = h.blowTill - h.secs, a = H.step(h, n), b = H.step(h, secs - n);
      for (const k of ['made', 'sold', 'ff', 'burned', 'roof', 'rows']) b[k] += a[k]; for (const k of ['got', 'short', 'full']) for (const x in a[k]) b[k][x] = (b[k][x] || 0) + a[k][x];
      b.dimmed = a.dimmed.concat(b.dimmed); if (a.pipe) b.pipe = (b.pipe || 0) + a.pipe; b.caller = b.caller || a.caller; return b;
    }
    const g = h.goods, out = { made: 0, sold: 0, ff: 0, burned: 0, roof: 0, rows: 0, got: {}, short: {}, dimmed: [], full: {} };
    let settled = null;   // what this floor makes once the shelves have run down (H.flow), worked out when it's wanted
    let p, floor, forgeList, burns, potList, cast0;   // the plan of the floor. The casting floor's gas can come on or go off part of the way through a step: worked out again then
    const plan = () => { settled = null; cast0 = casting(h); p = H.plan(h); floor = [p.caps, p.giant, p.eats].concat(p.benches.map((b) => b.out)).join(); forgeList = p.forges.filter((q) => q.out > 0).sort(byForge); burns = forgeList.reduce((n, q) => n + q.out * q.coalPer, 0) / 60; potList = pots(p); }; plan();
    const put = (k, n) => { const a = Math.min(n, Math.max(0, p.cap - g[k])); g[k] += a; out.got[k] = (out.got[k] || 0) + a; if (a < n - 1e-9) out.full[k] = (out.full[k] || 0) + 1; return a; };
    const short = (k) => { out.short[k] = (out.short[k] || 0) + 1; };
    // h.split: how much of the hives' appetite giant caps get first go at, a second. Worked out again every half minute of
    // works time (the sand on the shelf runs down) and when the floor changes, so one long step and many short ones agree
    const a = 1 - Math.exp(-1 / T.EMA); let keep = H.keepOf(h), must = H.mustKeep(h);
    const open = H.order(h), asked = open ? H.need(h, open) : {}, sandLeft = Math.max(T.SAND_LEFT, asked.sand || 0), aside = asked.glass || 0, coalLeft = asked.coal || 0;   // what somebody has asked for isn't used up, but half of whatever arrives still goes to work
    const far = (asked.rate || 0) > h.best, sells = h.two && keep !== null; let always = 0;   // while a big job's steady light is out of reach, fireflies to build with are worth more than its candles
    for (let s = 0; s < secs; s++) {
      if (sells) always = far && asked.rate > h.best ? T.ALWAYS_SHORT : T.ALWAYS;
      if (casting(h) !== cast0) plan();
      const had = h.light;
      let sandFor = Math.max(g.sand - sandLeft, asked.sand ? Math.min(g.sand, sandRate(h) / 120) : 0, 0), coalFor = Math.max(g.coal - coalLeft, coalLeft ? Math.min(g.coal, coalRate(h) / 120) : 0, 0);   // what may be used this second
      if (p.giant > 0 && (!h.split || h.split.floor !== floor || h.secs % 30 === 0)) h.split = { floor, x: settle(p, sandRate(h) + Math.max(0, g.sand - sandLeft), 1, 1, 1).x / 60 };
      put('caps', p.caps / 60); put('giant', p.giant / 60); if (p.night > 0) put('night', p.night / 60);
      if (p.eats > 0) {   // hives: giant caps up to h.split.x, then ordinary ones, then more giant ones; nothing eaten when the wax has nowhere to go
        let hunger = p.eats / 60;
        const giants = (most) => { const n = Math.min(g.giant, most / T.BED.giantDiv, Math.max(0, p.cap - g.fine)); g.giant -= n; put('fine', n); hunger -= n * T.BED.giantDiv; };
        giants(Math.min(hunger, h.split ? h.split.x : 0));
        const per = T.HIVE.wax / T.HIVE.eats, c = Math.min(g.caps, hunger, Math.max(0, p.cap - g.wax) / per); g.caps -= c; put('wax', c * per);
        hunger -= c; if (hunger > 1e-9 && g.giant > 0) giants(hunger);
        if (hunger > 1e-9 && g.wax < p.cap - 1e-9) short('caps');
      }
      let made = 0, blown = 0, cast = 0, loose = 0; const setBy = (asked.iron || 0) + (h.wantPipe ? H.pipeCost(h).iron : 0);   // iron put by for an order and for pipe
      if (forgeList.length) {   // forges: half of any charcoal that may be used is theirs first
        let oreFor = Math.max(g.ore - (asked.ore || 0), asked.ore ? Math.min(g.ore, oreRate(h) / 120) : 0, 0), own = potList.length ? Math.min(burns, coalFor / 2) : coalFor;
        const over = setBy >= p.cap - 1 && h.rate.made > 0 ? p.fitters.reduce((n, q) => n + q.out * T.FITTER[q.t.form || 'plain'].iron, 0) / 60 : 0;   // the whole shelf is put by: what's cast now goes straight to the fitters, or nothing would ever be made again
        for (const q of forgeList) { const n = q.out / 60, a = Math.max(0, Math.min(n, oreFor / T.FORGE.ore, q.coalPer ? own / q.coalPer : Infinity, (p.cap - g.iron + over) / q.each)); if (a < n - 1e-9 && g.iron < p.cap - 1e-9) short(oreFor < n * T.FORGE.ore ? 'ore' : 'coal'); if (a > 0) { g.ore -= a * T.FORGE.ore; oreFor -= a * T.FORGE.ore; g.coal -= a * q.coalPer; own -= a * q.coalPer; coalFor -= a * q.coalPer; cast += a * q.each; loose += Math.max(0, a * q.each - put('iron', a * q.each)); } }
      }
      if (p.glass > 0) for (const q of potList) { const n = q.out / 60, a = Math.min(n, sandFor / T.POT.sand, q.per > 0 ? Math.max(0, coalFor) / q.per : Infinity, Math.max(0, p.cap - g.glass)); if (a < n - 1e-9 && g.glass < p.cap - 1e-9) short(sandFor < n * T.POT.sand ? 'sand' : 'coal'); if (a > 0) { g.sand -= a * T.POT.sand; g.coal -= a * q.per; sandFor -= a * T.POT.sand; coalFor -= a * q.per; blown += a; put('glass', a); } }
      if (!h.off) {
        const L = [];
        for (const b of p.benches) { const n = h.pell ? b.out / 60 : Math.min(b.out / 60, b.t.load || 0); if (n > 0) L.push({ t: b.t, n, want: n }); }
        const sandy = L.reduce((n, b) => n + (isMould(b) ? b.n : 0), 0); const spare = Math.max(0, sandFor), pot = { fine: g.fine, wax: g.wax, sand: spare };
        if (sandy > spare + 1e-9) short('sand');
        made = share(L, pot); g.fine = pot.fine; g.wax = pot.wax; g.sand -= spare - pot.sand;
        for (const b of L) { if (!h.pell) b.t.load = Math.max(0, b.t.load - (b.want - b.n)); if (b.n > 1e-9) short('wax'); }
      }
      if (made > 0 && p.glaziers.length && g.glass > 0) { const z = glaze(kinds(p, 1 / 60), Math.min(g.glass, Math.max(g.glass - aside, blown / 2)), made); g.glass -= z.glass; made += z.light;
        if (p.fitters.length && g.iron > 0 && z.worth > 0) { const y = fitUp(fits(p, 1 / 60), loose + Math.min(g.iron, Math.max(g.iron - setBy, cast / 2)), z.worth); g.iron -= Math.max(0, y.iron - loose); made += y.light; out.gasLamps = (out.gasLamps || 0) + y.light; if (y.light > 0) h.gasMade = true;
          if (p.sils.length && g.night > 0 && y.worth > 0) { const v = silver(p, 1 / 60, Math.min(g.night, Math.max(g.night - (asked.night || 0), (p.night + nightRate(h)) / 120)), y.worth); g.night -= v.night; made += v.light; out.silver = (out.silver || 0) + v.light; if (v.light > 0) h.silvered = true; } } }
      made *= p.x; h.light += made; out.made += made;
      for (const k in T.POSTS) {
        const q = h.posts[k]; if (!q || !q.on) continue;
        const need = H.postLight(h, k) / 60;
        // it burns low for half a minute before it goes dark, so sending off everything on the shelf doesn't cost you a post
        if (h.light < need) { q.low = (q.low || 0) + 1; if (q.low > T.LOW) { q.on = false; q.dim = true; q.low = 0; settled = null; out.dimmed.push(k); continue; } out.burned += h.light; h.light = 0; }
        else { q.low = 0; h.light -= need; out.burned += need; }
        if (q.warm > 0) q.warm--; else if (T.POSTS[k].good) put(T.POSTS[k].good, H.postSends(h, k) / 60);
      }
      let sold = 0;
      if (keep !== null) { sold = Math.max(h.light - keep - (h.gift || 0), Math.min((h.light - had) / 2, h.light - must), (h.light - had) * always, 0); h.light -= sold; if (h.gift) h.gift = Math.max(0, Math.min(h.gift, h.light - keep)); }   // h.gift: candles a quest paid that are still on the shelf. Ida leaves them there
      let up = 0; if (h.roof && h.roof.on && sold > 0) { up = sold; sold = 0; out.roof += up; h.roof.at += up; for (let c; h.roof.at >= (c = H.roofCost(h));) { h.roof.at -= c; h.roof.n++; out.rows++; } }
      if (h.roof) h.rate.roof = (h.rate.roof || 0) + (up * 60 - (h.rate.roof || 0)) * a;
      out.sold += sold; out.ff += sold * H.price(h);
      h.rate.made += (made * 60 - h.rate.made) * a; h.rate.sold += (sold * 60 - h.rate.sold) * a;
      if (h.rate.made > h.best && !(h.blowTill && h.secs < h.blowTill + 120)) { if (settled === null) settled = H.flow(h).light; h.best = Math.max(h.best, Math.min(h.rate.made, settled)); }   // the most it has kept up: neither a blow from Bellows nor a few minutes on what was saved up counts, because orders and Ida's price go by the best
      if (h.wantPipe && H.buyPipe(h).ok) out.pipe = (out.pipe || 0) + 1;
      h.secs++;
      if (h.posts.e1 && h.posts.e1.on && !(h.posts.e1.warm > 0) && (h.lumps || 0) < T.LUMP.max) { h.lumpT = (h.lumpT || 0) + (casting(h) ? 2 : 1); if (h.lumpT >= T.LUMP.secs) { h.lumpT -= T.LUMP.secs; h.lumps = (h.lumps || 0) + 1; } }
      if (h.square >= 2 && !h.caller && h.secs >= h.callAt) { h.caller = H.newCaller(h); out.caller = h.caller; keep = H.keepOf(h); must = H.mustKeep(h); }   // what the caller wants is kept from now on, however long the step
    }
    h.total.made += out.made; h.total.sold += out.sold; h.total.ff += out.ff; h.total.burned += out.burned;
    return out;
  };

  // the light a minute this floor settles at, with the posts now lit: what the greedy player in the model maximises, and
  // what the floor shows while you carry something ("+4 light a minute here"). Shelves are ignored. `weak`: the bottleneck
  H.flow = (h, sandIn) => {
    const p = H.plan(h), sand = sandIn == null ? sandRate(h) : sandIn, coal = coalRate(h), ore = oreRate(h), night = p.night + nightRate(h);
    const r = whole(p, sand, coal, 1, 1, 1, 1, 1, ore, 1, 1, night), dry = p.benches.some((b) => b.t.form === 'mould') && r.g.sand <= 1e-6;
    return { light: r.light, idle: r.idle, dry, lamps: r.lamps, glass: r.glass, gasLamps: r.gasLamps || 0, iron: r.iron || 0, smelt: r.smelt || 0, silver: r.silver || 0, night, nightUsed: r.night || 0, worth: r.worth || 0,   // dry: the moulds could use more sand than arrives
      // what's holding it back: whichever kind would add most if there were a tenth more of it
      get weak() {
        const w = (o) => whole(p, sand, coal * (o.coal || 1), o.bed || 1, o.hive || 1, o.bench || 1, o.pot || 1, o.glazier || 1, ore * (o.ore || 1), o.forge || 1, o.fitter || 1, night * (o.cup || 1), o.sil || 1).light - r.light;
        const up = ['bed', 'hive', 'bench', 'pot', 'glazier', 'forge', 'fitter'].concat(p.fitters.length ? ['ore', 'coal'] : [], p.sils.length ? ['cup', 'sil'] : []).map((k) => [k, w({ [k]: 1.1 })]).sort((a, b) => b[1] - a[1]);
        if (up[0][1] > 1e-6) return up[0][0];
        if (p.fitters.length && !(r.gasLamps > 0) && r.light > 1e-6) return !p.glaziers.length ? 'glazier' : !(r.glass > 1e-6) ? 'pot' : p.forges.some((q) => q.out > 0) ? (ore > 0 ? 'coal' : 'ore') : 'forge';
        return !p.benches.length || r.g.wax + r.g.fine > 0.5 ? 'bench' : p.eats < p.caps + p.giant * T.BED.giantDiv - 0.5 ? 'hive' : 'bed';
      },
      // and of that kind, the form that would add most ('mould' when dipping benches would only take their wax), or null
      get form() {
        const k = this.weak, L = k === 'bench' ? p.benches : k === 'glazier' ? p.glaziers : []; let best = null, most = 1e-6;
        for (const f of new Set(L.map((q) => q.t.form).filter(Boolean))) { const x = whole(Object.assign({}, p, { [k === 'bench' ? 'benches' : 'glaziers']: L.map((q) => (q.t.form === f ? Object.assign({}, q, { out: q.out * 1.1 }) : q)) }), sand, coal, 1, 1, 1, 1, 1, ore, 1, 1, night).light - r.light; if (x > most) { most = x; best = f; } }
        return best;
      } };
  };

  // ---------------------------------------------------------------- building and moving
  const spec = (t) => T[t.toUpperCase()];
  H.buildCost = (h, t) => (H.STOCK[t] ? 0 : Math.round(spec(t).ff * Math.pow(spec(t).grow, H.count(h, t))));
  H.left = (h, t) => (h[H.STOCK[t]] || 0) - H.count(h, t);
  H.pipesLeft = (h) => H.left(h, 'pipe');
  // five more lengths, once Brannoch has shown you how: iron and brass, dearer each time. Fitters use iron up as it's made, so you ask
  // for the pipe (h.wantPipe) and half the iron is put by until there's enough; it's delivered by itself, also while you're away
  H.pipeCost = (h) => ({ iron: Math.round(T.PIPE.iron * Math.pow(T.PIPE.grow, h.pipeBuys || 0)), brass: T.PIPE.brass });
  H.askPipe = (h, on) => { if (!(h.orders || {}).forge) return no('order'); h.wantPipe = on !== false; return { ok: true }; };
  H.buyPipe = (h) => { const c = H.pipeCost(h); if (!(h.orders || {}).forge) return no('order'); for (const k in c) if (h.goods[k] < c[k]) return no(k); for (const k in c) h.goods[k] -= c[k]; h.pipes += T.PIPE.n; h.pipeBuys = (h.pipeBuys || 0) + 1; h.wantPipe = false; return { ok: true }; };
  H.build = (h, i, t, inv) => {
    if (!H.usable(h, i)) return no('floor');
    if (h.tiles[i]) return no('taken');
    if (H.STOCK[t] && H.left(h, t) < 1) return no('pipes');
    const ff = H.buildCost(h, t); if (inv.ff < ff) return no('ff');
    inv.ff -= ff; h.tiles[i] = H.STOCK[t] ? { t } : { t, lv: 1, paid: ff };
    return { ok: true, ff, t: h.tiles[i] };
  };
  const log = (h, t, from, to) => { h.moves.push({ s: h.secs, t: t.t, from, to, pipes: h.pipes > 0 }); if (h.moves.length > 200) h.moves.shift(); };
  H.pickUp = (h, i) => { if (h.held) return no('hands'); const t = h.tiles[i]; if (!t) return no('empty'); delete h.tiles[i]; h.held = t; h.heldFrom = i; return { ok: true, t }; };
  H.putDown = (h, i) => {
    if (!h.held) return no('hands'); if (!H.usable(h, i)) return no('floor'); if (h.tiles[i]) return no('taken');
    const t = h.held; h.tiles[i] = t; h.held = null;
    if (h.heldFrom !== i) log(h, t, h.heldFrom, i);
    return { ok: true, t };
  };
  // what you're carrying changes places with what stands there
  H.swap = (h, i) => { const u = h.tiles[i]; if (!h.held || !u) return no('empty'); const t = h.held, from = h.heldFrom; h.tiles[i] = t; h.held = u; h.heldFrom = i; log(h, t, from, i); return { ok: true, t: u }; };
  H.refund = (h, t) => Math.floor((h.four ? 1 : T.REFUND) * (t.paid || 0));   // all of it from section 4 on, when the floor is full and has to be turned round
  H.takeDown = (h, i, inv) => { const t = h.tiles[i]; if (!t) return no('empty'); const ff = H.refund(h, t); inv.ff += ff; delete h.tiles[i]; return { ok: true, ff }; };

  // ---------------------------------------------------------------- levels
  H.levelCost = (t) => {
    const L = T.LEVEL, n = t.lv;   // the price of going from level n to n + 1
    // beds, hives and benches get dearer faster than the rest up to level W.to, so past level 5 or so another machine is the cheaper way up
    const W = ['bed', 'hive', 'bench'].includes(t.t) ? L.WAX : null, steep = W ? Math.min(n, W.to) : 0;
    const c = { ff: Math.round(spec(t.t).ff * L.ff * (W ? Math.pow(W.grow, steep - 1) * Math.pow(L.grow, n - steep) * Math.pow(2, Math.max(0, Math.min(W.times, n - W.rich + 1))) : Math.pow(L.grow, n - 1))) };
    if (n >= L.lightFrom) c.light = Math.round(L.light * (spec(t.t).light || 1) * (W ? Math.pow(W.lightGrow, Math.max(0, steep - L.lightFrom)) * Math.pow(L.lightGrow, n - Math.max(steep, L.lightFrom)) : Math.pow(L.lightGrow, n - L.lightFrom)));
    if (n >= L.brassFrom) c.brass = Math.round(L.brass * Math.pow(L.brassGrow, n - L.brassFrom));
    return c;
  };
  H.lacks = (h, c, inv) => (inv.ff < (c.ff || 0) ? 'ff' : h.light < (c.light || 0) ? 'light' : (h.goods.brass < (c.brass || 0) ? 'brass' : null));
  const pay = (h, c, inv) => { inv.ff -= c.ff || 0; h.light -= c.light || 0; h.goods.brass -= c.brass || 0; };
  H.FORMS = { bed: ['carpet', 'giant'], bench: ['quick', 'mould'], pot: ['big', 'slow'], glazier: ['storm', 'fairy'], forge: ['hammer', 'hearth'], fitter: ['street', 'covered'], cup: ['deep', 'curtain'], sil: ['mirror', 'black'] };
  H.formsOf = (h, t) => (H.FORMS[t.t] || []).concat(t.t === 'glazier' && h.recipes.colour ? ['colour'] : t.t === 'hive' && h.recipes.gourd && t.lv >= T.MARKS[0] ? ['gourd'] : []);
  H.mustChoose = (t) => !!(H.FORMS[t.t] && t.lv + 1 === T.MARKS[0] && !t.form);
  H.level = (h, i, inv, form) => {
    const t = h.tiles[i]; if (!t || H.STOCK[t.t]) return no('empty');
    if (H.mustChoose(t) && !H.formsOf(h, t).includes(form)) return no('choose');
    const c = H.levelCost(t), k = H.lacks(h, c, inv); if (k) return no(k);
    pay(h, c, inv); t.lv++; t.paid = (t.paid || 0) + c.ff; if (H.FORMS[t.t] && t.lv === T.MARKS[0]) t.form = form;
    return { ok: true, cost: c, doubled: T.MARKS.includes(t.lv) };
  };
  H.rebuildCost = (t) => ({ ff: Math.round(T.REBUILD * H.levelCost({ t: t.t, lv: Math.max(1, t.lv - 1) }).ff) });
  // a bed or bench past the first mark with nothing chosen (an old save's) may choose for free
  H.unchosen = (t) => !!(H.FORMS[t.t] && t.lv >= T.MARKS[0] && !t.form && t.t !== 'hive');
  H.changeCost = (t) => (H.unchosen(t) ? { ff: 0 } : H.rebuildCost(t));
  H.rebuild = (h, i, inv, form) => { const t = h.tiles[i]; if (!t || (t.form || null) === form || !(H.formsOf(h, t).includes(form) || (form === null && t.t === 'hive'))) return no('choose'); const c = H.changeCost(t); if (inv.ff < c.ff) return no('ff'); pay(h, c, inv); if (form) t.form = form; else delete t.form; return { ok: true, cost: c }; };

  // ---------------------------------------------------------------- benches by hand, bays, posts, orders
  H.load = (h, i) => { const t = h.tiles[i]; if (!t || t.t !== 'bench') return no('empty'); t.load = T.BENCH.load * H.power(t.lv); return { ok: true, n: t.load }; };
  H.lightBay = (h, b) => {
    const c = T.BAYS[b]; if (h.bays[b]) return no('lit'); if (c.order) return no('order');
    if (h.light < (c.light || 0)) return no('light'); if (h.goods.brass < (c.brass || 0)) return no('brass');
    pay(h, c, { ff: 0 }); h.bays[b] = true; return { ok: true };
  };
  // the first lighting is won underground (dark.js); after that a post is turned on and off from anywhere
  // winning it again turns it up one more (H.canTurn), and from then on it can be set anywhere up to that from the order book
  H.canTurn = (h, k) => !!(!T.POSTS[k].fixed && h.posts[k] && h.posts[k].won && (h.posts[k].max || 0) < T.TURNS);
  H.winPost = (h, k) => { const q = h.posts[k], max = q && q.won ? Math.min(T.TURNS, (q.max || 0) + 1) : 0; h.posts[k] = { won: true, on: true, warm: 0, dim: false, up: max, max }; };
  H.toStart = (k, h) => Math.ceil((h ? H.postLight(h, k) : T.POSTS[k].light) * T.WARM / 60);   // candles on the shelf before a post will catch
  H.toTurn = (k, h) => 2 * Math.ceil(T.POSTS[k].light * Math.pow(2, (h.posts[k] && h.posts[k].max) || 0) * T.WARM / 60);   // and before it can be turned up one more
  H.setPost = (h, k, on) => {
    const q = h.posts[k]; if (!q || !q.won) return no('dark');
    if (on && !q.on) { if (h.light < H.toStart(k, h)) return no('light'); q.warm = T.WARM; q.dim = false; }
    q.on = on; if (!on) q.dim = false; return { ok: true };
  };
  const ready = (h, o) => !h.orders[o.id] && !(o.two && !h.two) && !(o.three && !h.three) && !(o.four && !h.four) && !(o.gas && !H.gas(h)) && !(o.flag && !(h.flags || {})[o.flag]) && !(o.machines && H.machines(h) < o.machines) && !(o.bay && !h.bays[o.bay]) && !(o.after && !h.orders[o.after]) && !(o.post && !h.posts[o.post]);
  H.order = (h) => T.ORDERS.find((o) => ready(h, o) && !h.sentAway.includes(o.id)) || null;
  // the next order of sections 3 and 4 that nobody has sent yet, and what it's waiting for
  H.held3 = (h) => { if (!h.three) return null; const o = T.ORDERS.find((x) => (x.three || (x.four && h.four)) && !h.orders[x.id] && (!x.after || h.orders[x.after])); if (!o || ready(h, o)) return null; return { id: o.id, why: o.gas && !H.gas(h) ? 'gas' : o.post && !h.posts[o.post] ? 'post' : 'flag' }; };
  H.awayOrders = (h) => T.ORDERS.filter((o) => !h.orders[o.id] && h.sentAway.includes(o.id));
  // what an order asks for: the same for everybody. It never goes by what the works makes (owner, 2026-12-28), or growing buys nothing
  H.need = (h, o) => o.need;
  H.orderLacks = (h, o) => { const n = H.need(h, o); return n.rate && h.best < n.rate ? 'rate' : h.light < (n.light || 0) ? 'light' : ['brass', 'sand', 'coal', 'glass', 'ore', 'iron', 'night'].find((k) => (h.goods[k] || 0) < (n[k] || 0)) || (n.heart && !h.heart ? 'heart' : null) || (n.keeper && !h.keeper ? 'keeper' : null) || (n.sea && !Object.keys(h.sea || {}).length ? 'sea' : null); };
  H.fill = (h, oid) => {
    const o = T.ORDERS.find((x) => x.id === oid); if (!o || h.orders[oid]) return no('done');
    const k = H.orderLacks(h, o), need = H.need(h, o); if (k) return no(k);
    pay(h, need, { ff: 0 }); for (const k of ['sand', 'coal', 'glass', 'ore', 'iron', 'night']) h.goods[k] -= need[k] || 0; if (need.heart) h.heart = false; h.orders[oid] = h.secs || 1; h.sentAway = h.sentAway.filter((x) => x !== oid);
    if (o.gives === 'pell') h.pell = true; else if (o.gives === 'gourd') h.recipes.gourd = true; else if (o.gives === 'bay') h.bays.c = true; else if (o.gives === 'pipes') h.pipes += T.PIPES; else if (o.gives === 'queen') h.queens++; else if (o.gives === 'beacon') h.beacon = (h.beacon || 0) + 1; else if (o.gives === 'winch') h.winch = (h.winch || 0) + 1; else if (o.gives === 'evening') h.evening = true; else if (o.gives === 'nightkey') h.nightKey = true; else if (o.gives === 'dark') h.darkSky = (h.darkSky || 0) + 1; else if (['pot', 'glazier', 'bottle', 'forge', 'fitter', 'cup'].includes(o.gives)) h.recipes[o.gives] = true;
    if (o.gives === 'hook') h.hookMore = (h.hookMore || 0) + 1;
    if (o.gives === 'cup') h.recipes.sil = true, h.goods.night += T.FIRST_NIGHT;
    if (o.gives === 'square' || o.gives === 'market') { h.square++; if (h.square === 2) h.callAt = h.secs + T.CALL.first; }
    return { ok: true, gives: o.gives };
  };
  H.sendAway = (h, oid) => { if (!h.sentAway.includes(oid)) h.sentAway.push(oid); };
  // the steady lights that big jobs not done yet are waiting for, met or not: [order, light a minute], nearest first. Only of sections that are open
  H.ahead = (h) => T.ORDERS.filter((o) => !h.orders[o.id] && o.need.rate && !(o.two && !h.two) && !(o.three && !h.three) && !(o.four && !h.four) && !(o.flag === 'farshop' && !(h.flags || {}).farshop)).map((o) => [o, o.need.rate]).sort((a, b) => a[1] - b[1]);
  H.paired = (h, ...kinds) => { const P = H.piped(h), D = H.darks(h, P); return Object.keys(h.tiles).filter((i) => PAIRED.has(h.tiles[i].t) && (!kinds.length || kinds.includes(h.tiles[i].t)) && H.fit(h, i, h.tiles[i], P, null, null, D).pair > 1).length; };
  // an old save: sizes used to be kept as they were first asked, and somebody may be at the door wanting minutes of the best
  H.settleOld = (h) => { delete h.asked; delete h.prices; delete h.walkBest; if (h.caller) h.caller.light = Math.min(h.caller.light, H.callWants(h)); };
  H.askBack = (h, oid) => { h.sentAway = h.sentAway.filter((x) => x !== oid); };
  // ---------------------------------------------------------------- callers and the market
  // what they want and pay is settled when they call, from how many have called before. `sight`: which one, from 0
  H.callWants = (h) => T.ORDERS.reduce((n, o) => (h.orders[o.id] && o.need.rate ? Math.max(n, o.need.rate * C0.mins) : n), C0.least); const C0 = T.CALL;
  H.newCaller = (h) => {
    const C = T.CALL, n = h.calls; let pay = C.pays[n % C.pays.length]; if (pay === 'sight' && h.sights >= T.SIGHTS) pay = 'level';
    const brass = ['b1', 'b2'].reduce((x, k) => x + (H.postOn(h, k) ? H.postSends(h, k) : 0), 0);
    return { n, light: H.callWants(h), pay, amount: pay === 'brass' ? Math.max(C.brass, Math.round(C.brassMins * brass)) : pay === 'iron' ? (h.two ? C.iron2 : C.iron) : pay === 'sight' ? h.sights : 1 };
  };
  const nextCall = (h) => { h.caller = null; h.calls++; h.callAt = h.secs + T.CALL.every; };
  // i: the machine a day's work goes to. The game hands over baskets and ironstone. Brass can go over what the shelf holds
  H.serve = (h, i) => {
    const c = h.caller; if (!c) return no('done'); if (h.light < c.light) return no('light');
    const t = c.pay === 'level' ? h.tiles[i] : null; if (c.pay === 'level' && (!t || H.STOCK[t.t] || H.mustChoose(t))) return no('choose');
    h.light -= c.light; if (t) t.lv++; if (c.pay === 'brass') h.goods.brass += c.amount; if (c.pay === 'sight') h.sights++;
    nextCall(h); return { ok: true, pay: c.pay, amount: c.amount };
  };
  H.dismiss = (h) => { if (h.caller) nextCall(h); };
  H.marketPrice = (h, k) => T.MARKET[k].light;
  H.buyAt = (h, k) => { const p = H.marketPrice(h, k); if (h.square < 3) return no('shut'); if (h.light < p) return no('light'); h.light -= p; return { ok: true, light: p }; };
  root.HALL_CORE = H;
})(typeof window !== 'undefined' ? window : globalThis);
